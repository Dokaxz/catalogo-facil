/** API pública de Catálogo Fácil, para usarlo como librería. */
export * from "./modelo.js";
export { COLUMNAS } from "./plantilla/columnas.js";
export { crearPlantilla, escribirCatalogo } from "./plantilla/excel.js";
export { importarArchivo, importarTabla, leerCsv } from "./importador/index.js";
export * from "./ia/index.js";
export * from "./exportadores/index.js";
