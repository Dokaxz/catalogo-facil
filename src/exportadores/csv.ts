export type Celda = string | number | boolean | undefined | null;

export interface OpcionesCsv {
  separador?: string;
  /** Marca UTF-8 al inicio: ayuda a que Excel y algunas plataformas lean bien las tildes y la ñ. */
  bom?: boolean;
}

function celda(v: Celda, sep: string): string {
  if (v === undefined || v === null) return "";
  const s = typeof v === "number" ? formatearNumero(v) : String(v);
  return /["\n\r]/.test(s) || s.includes(sep) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Números con punto decimal y sin notación científica ni ceros sobrantes. */
export function formatearNumero(n: number): string {
  return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(4)));
}

export function aCsv(encabezados: string[], filas: Record<string, Celda>[], opciones: OpcionesCsv = {}): string {
  const sep = opciones.separador ?? ",";
  const lineas = [encabezados.map((h) => celda(h, sep)).join(sep)];
  for (const f of filas) lineas.push(encabezados.map((h) => celda(f[h], sep)).join(sep));
  return (opciones.bom ? "\uFEFF" : "") + lineas.join("\n") + "\n";
}

/** Escapa comas y «>» dentro de un nombre de categoría (formato de Tiendanube y WooCommerce). */
export function escaparCategoria(ruta: string): string {
  return ruta
    .split(" > ")
    .map((parte) => parte.replace(/\\/g, "\\\\").replace(/,/g, "\\,").replace(/>/g, "\\>"))
    .join(" > ");
}
