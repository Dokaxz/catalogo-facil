import { esSimple, type Producto } from "../modelo.js";
import { aCsv, type Celda } from "./csv.js";
import type { Exportador } from "./tipos.js";

/**
 * CSV de importación de productos de Shopify.
 * Usa los encabezados clásicos (Handle, Body (HTML), Variant Price...), que Shopify
 * sigue aceptando por compatibilidad: https://help.shopify.com/es/manual/products/import-export/using-csv
 */
const ENCABEZADOS = [
  "Handle",
  "Title",
  "Body (HTML)",
  "Vendor",
  "Type",
  "Tags",
  "Published",
  "Option1 Name",
  "Option1 Value",
  "Option2 Name",
  "Option2 Value",
  "Option3 Name",
  "Option3 Value",
  "Variant SKU",
  "Variant Grams",
  "Variant Inventory Tracker",
  "Variant Inventory Qty",
  "Variant Inventory Policy",
  "Variant Fulfillment Service",
  "Variant Price",
  "Variant Compare At Price",
  "Variant Requires Shipping",
  "Variant Taxable",
  "Variant Barcode",
  "Image Src",
  "Image Position",
  "Image Alt Text",
  "Gift Card",
  "SEO Title",
  "SEO Description",
  "Variant Image",
  "Variant Weight Unit",
  "Cost per item",
  "Status",
];

function filas(p: Producto): Record<string, Celda>[] {
  const resultado: Record<string, Celda>[] = [];
  const simple = esSimple(p);
  const publicado = p.estado === "publicado";
  const tipo = p.categoria?.split(" > ").at(-1);

  p.variantes.forEach((v, i) => {
    const fila: Record<string, Celda> = {
      Handle: p.id,
      "Option1 Value": simple ? "Default Title" : v.valores[0],
      "Option2 Value": v.valores[1],
      "Option3 Value": v.valores[2],
      "Variant SKU": v.sku,
      "Variant Grams": v.pesoKg !== undefined ? Math.round(v.pesoKg * 1000) : 0,
      "Variant Inventory Tracker": v.stock !== undefined ? "shopify" : "",
      "Variant Inventory Qty": v.stock,
      "Variant Inventory Policy": "deny",
      "Variant Fulfillment Service": "manual",
      "Variant Price": v.precio,
      "Variant Compare At Price": v.precioAntes,
      "Variant Requires Shipping": p.fisico ? "TRUE" : "FALSE",
      "Variant Taxable": "TRUE",
      "Variant Barcode": v.codigoBarras,
      "Variant Image": v.imagen,
      "Variant Weight Unit": "kg",
      "Cost per item": v.costo,
    };
    if (i === 0) {
      Object.assign(fila, {
        Title: p.nombre,
        "Body (HTML)": p.descripcion,
        Vendor: p.marca,
        Type: tipo,
        Tags: p.etiquetas.join(", "),
        Published: publicado ? "TRUE" : "FALSE",
        "Option1 Name": simple ? "Title" : p.opciones[0],
        "Option2 Name": p.opciones[1],
        "Option3 Name": p.opciones[2],
        "Image Src": p.imagenes[0],
        "Image Position": p.imagenes[0] ? 1 : undefined,
        "Image Alt Text": p.imagenes[0] ? p.nombre : undefined,
        "Gift Card": "FALSE",
        "SEO Title": p.tituloSeo,
        "SEO Description": p.descripcionSeo,
        Status: publicado ? "active" : "draft",
      });
    }
    resultado.push(fila);
  });

  // Imágenes adicionales: una fila cada una, solo con Handle y los datos de la imagen.
  p.imagenes.slice(1).forEach((url, i) => {
    resultado.push({ Handle: p.id, "Image Src": url, "Image Position": i + 2, "Image Alt Text": p.nombre });
  });
  return resultado;
}

export const shopify: Exportador = {
  id: "shopify",
  nombre: "Shopify",
  exportar(productos) {
    const avisos: string[] = [];
    const conCategoria = productos.filter((p) => p.categoria).length;
    if (conCategoria) {
      avisos.push(
        "La categoría se guardó en «Tipo de producto». La «Categoría de producto» de Shopify usa su propia lista; puedes asignarla después desde el panel.",
      );
    }
    return {
      nombreArchivo: "shopify-productos.csv",
      contenido: aCsv(ENCABEZADOS, productos.flatMap(filas)),
      avisos,
      instrucciones: [
        "En Shopify, ve a Productos > Importar.",
        "Sube shopify-productos.csv.",
        "Si ya tenías productos con el mismo identificador, marca «Sobrescribir productos con el mismo identificador».",
        "Revisa la vista previa y haz clic en «Importar productos».",
      ],
    };
  },
};
