import { esSimple, type Producto } from "../modelo.js";
import { aCsv, escaparCategoria, type Celda } from "./csv.js";
import type { Exportador } from "./tipos.js";

/**
 * CSV del importador de productos que trae WooCommerce.
 * Esquema: https://github.com/woocommerce/woocommerce/wiki/Product-CSV-Import-Schema
 */
const ENCABEZADOS = [
  "ID",
  "Type",
  "SKU",
  "Name",
  "Published",
  "Is featured?",
  "Visibility in catalog",
  "Short description",
  "Description",
  "Tax status",
  "In stock?",
  "Stock",
  "Weight (kg)",
  "Sale price",
  "Regular price",
  "Categories",
  "Tags",
  "Images",
  "Parent",
  "Attribute 1 name",
  "Attribute 1 value(s)",
  "Attribute 1 visible",
  "Attribute 1 global",
  "Attribute 2 name",
  "Attribute 2 value(s)",
  "Attribute 2 visible",
  "Attribute 2 global",
  "Attribute 3 name",
  "Attribute 3 value(s)",
  "Attribute 3 visible",
  "Attribute 3 global",
  "Meta: _yoast_wpseo_title",
  "Meta: _yoast_wpseo_metadesc",
  "Meta: rank_math_title",
  "Meta: rank_math_description",
];

const escaparValor = (v: string) => v.replace(/,/g, "\\,");

function precios(precio: number, precioAntes?: number): Record<string, Celda> {
  // En WooCommerce, «Regular price» es el normal y «Sale price» el de oferta.
  return precioAntes !== undefined
    ? { "Regular price": precioAntes, "Sale price": precio }
    : { "Regular price": precio };
}

function filas(p: Producto): Record<string, Celda>[] {
  const simple = esSimple(p);
  const publicado = p.estado === "publicado" ? 1 : -1;
  const comunes: Record<string, Celda> = {
    Name: p.nombre,
    Published: publicado,
    "Is featured?": 0,
    "Visibility in catalog": "visible",
    "Short description": p.descripcionCorta,
    Description: p.descripcion,
    "Tax status": "taxable",
    Categories: p.categoria ? escaparCategoria(p.categoria) : undefined,
    Tags: p.etiquetas.map(escaparValor).join(", "),
    Images: p.imagenes.join(", "),
    "Meta: _yoast_wpseo_title": p.tituloSeo,
    "Meta: _yoast_wpseo_metadesc": p.descripcionSeo,
    "Meta: rank_math_title": p.tituloSeo,
    "Meta: rank_math_description": p.descripcionSeo,
  };
  const tipoBase = (t: string) => (p.fisico ? t : `${t}, virtual`);

  if (simple) {
    const v = p.variantes[0];
    return [
      {
        ...comunes,
        Type: tipoBase("simple"),
        SKU: v.sku,
        "In stock?": v.stock === 0 ? 0 : 1,
        Stock: v.stock,
        "Weight (kg)": v.pesoKg,
        ...precios(v.precio, v.precioAntes),
      },
    ];
  }

  // Producto variable: una fila padre con todos los valores y una fila por variante.
  const skuPadre = p.id;
  const padre: Record<string, Celda> = { ...comunes, Type: "variable", SKU: skuPadre, "In stock?": 1 };
  p.opciones.forEach((nombre, j) => {
    padre[`Attribute ${j + 1} name`] = nombre;
    padre[`Attribute ${j + 1} value(s)`] = [...new Set(p.variantes.map((v) => v.valores[j]))].map(escaparValor).join(", ");
    padre[`Attribute ${j + 1} visible`] = 1;
    padre[`Attribute ${j + 1} global`] = 0;
  });

  const hijas = p.variantes.map((v) => {
    const fila: Record<string, Celda> = {
      Type: p.fisico ? "variation" : "variation, virtual",
      SKU: v.sku,
      Name: `${p.nombre} - ${v.valores.join(", ")}`,
      Published: 1,
      "Tax status": "taxable",
      "In stock?": v.stock === 0 ? 0 : 1,
      Stock: v.stock,
      "Weight (kg)": v.pesoKg,
      Images: v.imagen,
      Parent: skuPadre,
      ...precios(v.precio, v.precioAntes),
    };
    p.opciones.forEach((nombre, j) => {
      fila[`Attribute ${j + 1} name`] = nombre;
      fila[`Attribute ${j + 1} value(s)`] = v.valores[j];
      fila[`Attribute ${j + 1} global`] = 0;
    });
    return fila;
  });
  return [padre, ...hijas];
}

export const woocommerce: Exportador = {
  id: "woocommerce",
  nombre: "WooCommerce",
  exportar(productos) {
    const avisos: string[] = [];
    if (productos.some((p) => !esSimple(p))) {
      avisos.push(
        "Los productos con variantes usan el ID del producto como SKU del producto padre. Si tu WooCommerce es anterior a la versión 11.1, importa el archivo dos veces para que se creen las variantes.",
      );
    }
    if (productos.some((p) => p.tituloSeo || p.descripcionSeo)) {
      avisos.push("El SEO se guarda para Yoast y Rank Math. En el paso «Mapeo de columnas», deja las columnas «Meta:» como «Importar como meta».");
    }
    return {
      nombreArchivo: "woocommerce-productos.csv",
      contenido: aCsv(ENCABEZADOS, productos.flatMap(filas), { bom: true }),
      avisos,
      instrucciones: [
        "En WordPress, ve a Productos > Todos los productos > Importar.",
        "Sube woocommerce-productos.csv y haz clic en «Continuar».",
        "Revisa el mapeo de columnas y haz clic en «Ejecutar el importador».",
        "Las imágenes se descargan desde sus enlaces: deben ser públicos.",
      ],
    };
  },
};
