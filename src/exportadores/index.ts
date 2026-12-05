import type { Catalogo, Producto } from "../modelo.js";
import { shopify } from "./shopify.js";
import { tiendanube } from "./tiendanube.js";
import type { Exportador } from "./tipos.js";
import { woocommerce } from "./woocommerce.js";

export type { Exportador, ResultadoExportacion } from "./tipos.js";
export { shopify, tiendanube, woocommerce };

/** Plataformas disponibles. Para agregar una nueva, implementa `Exportador` y súmala aquí. */
export const EXPORTADORES: Record<string, Exportador> = { shopify, tiendanube, woocommerce };

/** Productos sin errores, listos para exportar. Los que tienen errores se dejan fuera. */
export function productosExportables(catalogo: Catalogo): { listos: Producto[]; omitidos: Producto[] } {
  const conError = new Set(catalogo.problemas.filter((x) => x.nivel === "error" && x.producto).map((x) => x.producto));
  return {
    listos: catalogo.productos.filter((p) => !conError.has(p.id)),
    omitidos: catalogo.productos.filter((p) => conError.has(p.id)),
  };
}
