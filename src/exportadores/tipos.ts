import type { Producto } from "../modelo.js";

export interface ResultadoExportacion {
  nombreArchivo: string;
  contenido: string;
  /** Cosas que el emprendedor debe saber (por ejemplo, que las imágenes se suben aparte). */
  avisos: string[];
  /** Pasos para importar el archivo en la plataforma. */
  instrucciones: string[];
}

export interface Exportador {
  id: string;
  nombre: string;
  exportar(productos: Producto[]): ResultadoExportacion;
}
