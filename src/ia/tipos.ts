import { z } from "zod";

/** Lo que la IA devuelve para cada producto. */
export const ResultadoIaSchema = z.object({
  descripcionHtml: z.string().describe("Descripción del producto en HTML simple (<p>, <ul>, <li>, <strong>)."),
  descripcionCorta: z.string().describe("Una o dos frases para listados y vista previa."),
  categoria: z.string().describe("Ruta de categoría separada por ' > ', por ejemplo 'Ropa > Poleras'."),
  etiquetas: z.array(z.string()).describe("Entre 3 y 8 etiquetas en minúscula."),
  tituloSeo: z.string().describe("Máximo 60 caracteres."),
  descripcionSeo: z.string().describe("Máximo 155 caracteres."),
  preguntas: z
    .array(z.object({ campo: z.string(), pregunta: z.string() }))
    .describe("Datos que faltan y que un comprador querría saber. Vacío si no falta nada importante."),
});

export type ResultadoIa = z.infer<typeof ResultadoIaSchema>;

export interface PedidoIa {
  system: string;
  /** Datos del producto ya serializados para el modelo. */
  usuario: string;
}

/** Cualquier servicio de IA que sepa devolver un ResultadoIa. Agregar uno nuevo es implementar esto. */
export interface ProveedorIa {
  nombre: string;
  completar(pedido: PedidoIa): Promise<ResultadoIa>;
}

/** Error con un mensaje pensado para el emprendedor, no para el programador. */
export class ErrorIa extends Error {
  constructor(
    mensaje: string,
    public readonly reintentable = false,
    /** Afecta a todos los productos (por ejemplo, API key inválida): no sirve seguir. */
    public readonly detenerTodo = false,
  ) {
    super(mensaje);
  }
}
