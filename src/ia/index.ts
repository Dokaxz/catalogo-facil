import type { Producto } from "../modelo.js";
import { armarPedido, type OpcionesPrompt } from "./prompt.js";
import { ErrorIa, type ProveedorIa, type ResultadoIa } from "./tipos.js";

export { proveedorClaude, MODELO_CLAUDE_POR_DEFECTO } from "./claude.js";
export { proveedorCompatibleOpenAI } from "./compatible-openai.js";
export { armarPedido } from "./prompt.js";
export type { Idioma, OpcionesPrompt } from "./prompt.js";
export { ErrorIa, ResultadoIaSchema } from "./tipos.js";
export type { ProveedorIa, ResultadoIa, PedidoIa } from "./tipos.js";

export interface OpcionesCompletar extends OpcionesPrompt {
  /** Reemplaza también lo que el emprendedor ya escribió. Por defecto, solo se completa lo vacío. */
  sobrescribir?: boolean;
  /** Productos que se procesan a la vez. */
  simultaneos?: number;
  /** Solo procesa estos IDs (por ejemplo, los que tenían preguntas pendientes). */
  soloIds?: string[];
  alAvanzar?: (evento: { producto: Producto; hechos: number; total: number; error?: string }) => void;
}

export interface ResumenIa {
  completados: number;
  conPreguntas: number;
  errores: { id: string; mensaje: string }[];
}

/** ¿A este producto le falta algo que la IA puede completar? */
export function necesitaIa(p: Producto): boolean {
  return !p.descripcion || !p.categoria || p.etiquetas.length === 0 || !p.tituloSeo || !p.descripcionSeo;
}

/** Copia el resultado al producto, sin pisar lo que el emprendedor ya escribió (salvo que se pida). */
export function aplicarResultado(p: Producto, r: ResultadoIa, sobrescribir = false): void {
  const poner = <K extends keyof Producto>(campo: K, valor: Producto[K]) => {
    const actual = p[campo];
    const vacio = actual === undefined || actual === "" || (Array.isArray(actual) && actual.length === 0);
    if (sobrescribir || vacio) p[campo] = valor;
  };
  poner("descripcion", r.descripcionHtml.trim());
  poner("descripcionCorta", r.descripcionCorta.trim());
  poner("categoria", r.categoria.trim());
  poner("etiquetas", [...new Set(r.etiquetas.map((e) => e.trim().toLowerCase()).filter(Boolean))].slice(0, 8));
  poner("tituloSeo", recortar(r.tituloSeo.trim(), 70));
  poner("descripcionSeo", recortar(r.descripcionSeo.trim(), 160));
  p.preguntasIa = r.preguntas.slice(0, 3);
}

function recortar(texto: string, max: number): string {
  if (texto.length <= max) return texto;
  const corte = texto.slice(0, max - 1);
  return `${corte.slice(0, Math.max(corte.lastIndexOf(" "), max / 2))}…`;
}

/** Completa con IA los productos a los que les falta información. Modifica los productos en el lugar. */
export async function completarCatalogo(
  productos: Producto[],
  proveedor: ProveedorIa,
  opciones: OpcionesCompletar = {},
): Promise<ResumenIa> {
  const pendientes = productos.filter((p) =>
    opciones.soloIds ? opciones.soloIds.includes(p.id) : opciones.sobrescribir || necesitaIa(p) || p.preguntasIa.length > 0,
  );
  const resumen: ResumenIa = { completados: 0, conPreguntas: 0, errores: [] };
  let hechos = 0;
  let siguiente = 0;

  let detenido = false;
  const trabajar = async () => {
    while (siguiente < pendientes.length && !detenido) {
      const p = pendientes[siguiente++];
      let error: string | undefined;
      for (let intento = 1; intento <= 3; intento++) {
        try {
          const r = await proveedor.completar(armarPedido(p, opciones));
          aplicarResultado(p, r, opciones.sobrescribir);
          resumen.completados++;
          if (p.preguntasIa.length) resumen.conPreguntas++;
          error = undefined;
          break;
        } catch (e) {
          error = e instanceof Error ? e.message : String(e);
          if (e instanceof ErrorIa && e.detenerTodo) {
            if (detenido) return; // otro trabajador ya informó el mismo problema
            detenido = true;
            resumen.errores.push({ id: p.id, mensaje: error });
            opciones.alAvanzar?.({ producto: p, hechos: pendientes.length, total: pendientes.length, error });
            return;
          }
          const reintentar = e instanceof ErrorIa && e.reintentable && intento < 3;
          if (!reintentar) break;
          await new Promise((r) => setTimeout(r, 2000 * intento));
        }
      }
      if (error) resumen.errores.push({ id: p.id, mensaje: error });
      hechos++;
      opciones.alAvanzar?.({ producto: p, hechos, total: pendientes.length, error });
    }
  };

  const n = Math.max(1, Math.min(opciones.simultaneos ?? 3, pendientes.length));
  await Promise.all(Array.from({ length: n }, trabajar));
  return resumen;
}

/** Agrega la respuesta del emprendedor a las notas, para que la IA la use en la siguiente pasada. */
export function responderPregunta(p: Producto, pregunta: string, respuesta: string): void {
  const r = respuesta.trim();
  if (!r) return;
  p.notasIa = [p.notasIa, `${pregunta.replace(/\?*$/, "")}: ${r}`].filter(Boolean).join("\n");
  p.preguntasIa = p.preguntasIa.filter((q) => q.pregunta !== pregunta);
}
