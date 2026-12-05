import { readFile } from "node:fs/promises";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { fileURLToPath } from "node:url";
import { EXPORTADORES } from "../exportadores/index.js";
import { crearProveedor, type ConfigIa } from "../ia/configurar.js";
import { completarCatalogo, type Idioma } from "../ia/index.js";
import { importarArchivo } from "../importador/index.js";
import type { Producto } from "../modelo.js";
import { crearPlantilla, escribirCatalogo } from "../plantilla/excel.js";

const LIMITE = 25 * 1024 * 1024;
const HTML = fileURLToPath(new URL("./index.html", import.meta.url));
const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

async function leerCuerpo(req: IncomingMessage): Promise<Buffer> {
  const partes: Buffer[] = [];
  let total = 0;
  for await (const parte of req) {
    total += (parte as Buffer).length;
    if (total > LIMITE) throw new Error("El archivo es demasiado grande (máximo 25 MB).");
    partes.push(parte as Buffer);
  }
  return Buffer.concat(partes);
}

const json = (res: ServerResponse, estado: number, datos: unknown) => {
  res.writeHead(estado, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(datos));
};

interface PedidoIaWeb {
  productos: Producto[];
  config: ConfigIa & { tono?: string; idioma?: Idioma; mercado?: string };
  soloIds?: string[];
  sobrescribir?: boolean;
}

async function manejar(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url ?? "/", "http://localhost");
  const ruta = `${req.method} ${url.pathname}`;

  if (ruta === "GET /") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end(await readFile(HTML));
    return;
  }

  if (ruta === "GET /api/plantilla") {
    res.writeHead(200, { "content-type": XLSX, "content-disposition": 'attachment; filename="plantilla-catalogo.xlsx"' });
    res.end(await crearPlantilla());
    return;
  }

  if (ruta === "POST /api/importar") {
    const nombre = decodeURIComponent(String(req.headers["x-nombre-archivo"] ?? "productos.xlsx"));
    json(res, 200, await importarArchivo(await leerCuerpo(req), nombre));
    return;
  }

  if (ruta === "POST /api/ia") {
    const pedido = JSON.parse((await leerCuerpo(req)).toString("utf8")) as PedidoIaWeb;
    const proveedor = crearProveedor(pedido.config);
    // Respuesta en NDJSON: una línea por producto terminado, para mostrar el avance.
    res.writeHead(200, { "content-type": "application/x-ndjson; charset=utf-8" });
    const resumen = await completarCatalogo(pedido.productos, proveedor, {
      tono: pedido.config.tono || undefined,
      idioma: pedido.config.idioma,
      mercado: pedido.config.mercado || undefined,
      soloIds: pedido.soloIds,
      sobrescribir: pedido.sobrescribir,
      alAvanzar: ({ producto, hechos, total, error }) => {
        res.write(`${JSON.stringify({ tipo: "avance", hechos, total, error, producto })}\n`);
      },
    });
    res.end(`${JSON.stringify({ tipo: "fin", resumen })}\n`);
    return;
  }

  if (ruta === "POST /api/exportar") {
    const { productos, plataforma } = JSON.parse((await leerCuerpo(req)).toString("utf8")) as { productos: Producto[]; plataforma: string };
    const exp = EXPORTADORES[plataforma];
    if (!exp) return json(res, 400, { error: `Plataforma desconocida: ${plataforma}` });
    json(res, 200, exp.exportar(productos));
    return;
  }

  if (ruta === "POST /api/excel") {
    const { productos } = JSON.parse((await leerCuerpo(req)).toString("utf8")) as { productos: Producto[] };
    res.writeHead(200, { "content-type": XLSX, "content-disposition": 'attachment; filename="catalogo-completado.xlsx"' });
    res.end(await escribirCatalogo(productos));
    return;
  }

  json(res, 404, { error: "No encontrado" });
}

/** Servidor local: solo escucha en este computador, así la API key nunca sale de aquí salvo hacia el servicio de IA. */
export function iniciarServidor(puerto: number): Promise<void> {
  const servidor = createServer((req, res) => {
    manejar(req, res).catch((e) => {
      const mensaje = e instanceof Error ? e.message : String(e);
      if (res.headersSent) res.end(`${JSON.stringify({ tipo: "error", error: mensaje })}\n`);
      else json(res, 400, { error: mensaje });
    });
  });
  return new Promise((ok, falla) => {
    servidor.once("error", falla);
    servidor.listen(puerto, "127.0.0.1", () => ok());
  });
}
