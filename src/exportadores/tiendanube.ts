import { type Producto } from "../modelo.js";
import { aCsv, escaparCategoria, type Celda } from "./csv.js";
import type { Exportador } from "./tipos.js";

/**
 * CSV de «Carga masiva de productos» de Tiendanube / Nuvemshop.
 * Reglas: https://ayuda.tiendanube.com/es_AR/122710-importar-y-exportar-productos/como-completar-el-excel-de-carga-masiva-de-productos
 */
const ENCABEZADOS = [
  "Identificador de URL",
  "Nombre",
  "Categorías",
  "Nombre de propiedad 1",
  "Valor de propiedad 1",
  "Nombre de propiedad 2",
  "Valor de propiedad 2",
  "Nombre de propiedad 3",
  "Valor de propiedad 3",
  "Precio",
  "Precio promocional",
  "Peso (kg)",
  "Alto (cm)",
  "Ancho (cm)",
  "Profundidad (cm)",
  "Stock",
  "SKU",
  "Código de barras",
  "Mostrar en tienda",
  "Envío sin cargo",
  "Descripción",
  "Tags",
  "Título para SEO",
  "Descripción para SEO",
  "Marca",
  "Producto Físico",
  "MPN (Número de pieza del fabricante)",
  "Sexo",
  "Rango de edad",
  "Costo",
];

function filas(p: Producto): Record<string, Celda>[] {
  return p.variantes.map((v, i) => {
    // En Tiendanube, «Precio» es el precio normal y «Precio promocional» el de oferta.
    const enOferta = v.precioAntes !== undefined;
    const fila: Record<string, Celda> = {
      "Identificador de URL": p.id,
      "Precio": enOferta ? v.precioAntes : v.precio,
      "Precio promocional": enOferta ? v.precio : undefined,
      "Peso (kg)": v.pesoKg,
      Stock: v.stock,
      SKU: v.sku,
      "Código de barras": v.codigoBarras,
      Costo: v.costo,
    };
    // Las propiedades van en todas las filas de variantes.
    p.opciones.forEach((nombre, j) => {
      fila[`Nombre de propiedad ${j + 1}`] = nombre;
      fila[`Valor de propiedad ${j + 1}`] = v.valores[j];
    });
    if (i === 0) {
      Object.assign(fila, {
        Nombre: p.nombre,
        "Categorías": p.categoria ? escaparCategoria(p.categoria) : undefined,
        "Mostrar en tienda": p.estado === "publicado" ? "SI" : "NO",
        "Envío sin cargo": "NO",
        "Descripción": p.descripcion,
        Tags: p.etiquetas.join(", "),
        "Título para SEO": p.tituloSeo,
        "Descripción para SEO": p.descripcionSeo,
        Marca: p.marca,
        "Producto Físico": p.fisico ? "SI" : "NO",
      });
    }
    return fila;
  });
}

export const tiendanube: Exportador = {
  id: "tiendanube",
  nombre: "Tiendanube / Nuvemshop",
  exportar(productos) {
    const avisos: string[] = [];
    const conImagenes = productos.filter((p) => p.imagenes.length || p.variantes.some((v) => v.imagen)).length;
    if (conImagenes) {
      avisos.push(
        `Tiendanube no permite cargar imágenes con la planilla. Las fotos de ${conImagenes} producto(s) hay que subirlas desde el panel (la publicación directa por API llega en la próxima versión).`,
      );
    }
    const filasTotales = productos.reduce((n, p) => n + p.variantes.length, 0);
    if (filasTotales > 20000) avisos.push("Tiendanube acepta máximo 20.000 filas por archivo: divide el catálogo en varias partes.");
    return {
      nombreArchivo: "tiendanube-productos.csv",
      contenido: aCsv(ENCABEZADOS, productos.flatMap(filas), { bom: true }),
      avisos,
      instrucciones: [
        "En Tiendanube, ve a Productos > Carga masiva (Importar/Exportar).",
        "Elige «Importar» y sube tiendanube-productos.csv.",
        "Revisa la vista previa de columnas y confirma.",
        "La carga masiva no está disponible en el plan gratuito.",
      ],
    };
  },
};
