/**
 * Modelo común de producto. Todo el kit trabaja con este formato:
 * el importador lo produce, la IA lo completa y cada exportador lo traduce
 * al CSV de su plataforma.
 */

export type Estado = "publicado" | "borrador";

export interface Variante {
  /** Valores de las opciones, en el mismo orden que `Producto.opciones`. */
  valores: string[];
  precio: number;
  precioAntes?: number;
  costo?: number;
  sku?: string;
  codigoBarras?: string;
  stock?: number;
  pesoKg?: number;
  /** Imagen propia de la variante (por ejemplo, la foto del color rojo). */
  imagen?: string;
  /** Fila del Excel de donde salió, para los mensajes de error. */
  fila?: number;
}

export interface Pregunta {
  campo: string;
  pregunta: string;
}

export interface Producto {
  /** Código que agrupa las filas de un mismo producto. También se usa como URL. */
  id: string;
  nombre: string;
  descripcion?: string;
  descripcionCorta?: string;
  marca?: string;
  /** Jerarquía separada por " > ", por ejemplo "Ropa > Poleras". */
  categoria?: string;
  etiquetas: string[];
  /** Nombres de las opciones, por ejemplo ["Talla", "Color"]. Máximo 3. */
  opciones: string[];
  variantes: Variante[];
  imagenes: string[];
  estado: Estado;
  fisico: boolean;
  tituloSeo?: string;
  descripcionSeo?: string;
  /** Datos que el emprendedor le da a la IA: material, medidas, público, beneficios. */
  notasIa?: string;
  /** Preguntas pendientes que dejó la IA porque le faltaba información. */
  preguntasIa: Pregunta[];
  /** Primera fila del Excel donde aparece el producto. */
  fila?: number;
}

export interface Problema {
  nivel: "error" | "aviso";
  fila?: number;
  producto?: string;
  mensaje: string;
}

export interface Catalogo {
  productos: Producto[];
  problemas: Problema[];
}

/** Convierte un texto en un identificador apto para URL: "Polera Básica" -> "polera-basica". */
export function aSlug(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Un producto "simple" es el que no tiene opciones (una sola variante sin valores). */
export function esSimple(p: Producto): boolean {
  return p.opciones.length === 0;
}
