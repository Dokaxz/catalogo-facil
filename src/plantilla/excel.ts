import ExcelJS from "exceljs";
import type { Producto } from "../modelo.js";
import { COLUMNAS, NOMBRE_HOJA_PRODUCTOS, type ClaveColumna } from "./columnas.js";
import { EJEMPLOS } from "./ejemplos.js";

const COLOR_OBLIGATORIA = "FFF4B183";
const COLOR_IA = "FFC6E0B4";
const COLOR_NORMAL = "FFD9E1F2";

type Fila = Partial<Record<ClaveColumna, string | number>>;

/** Convierte un producto en filas de la plantilla: la primera lleva los datos del producto. */
export function filasDeProducto(p: Producto): Fila[] {
  return p.variantes.map((v, i) => {
    const fila: Fila = {
      id: p.id,
      opcion1Valor: v.valores[0],
      opcion2Valor: v.valores[1],
      opcion3Valor: v.valores[2],
      precio: v.precio,
      precioAntes: v.precioAntes,
      costo: v.costo,
      sku: v.sku,
      codigoBarras: v.codigoBarras,
      stock: v.stock,
      pesoKg: v.pesoKg,
      imagenVariante: v.imagen,
    };
    if (i === 0) {
      Object.assign(fila, {
        nombre: p.nombre,
        descripcion: p.descripcion,
        marca: p.marca,
        categoria: p.categoria,
        etiquetas: p.etiquetas.join(", "),
        opcion1Nombre: p.opciones[0],
        opcion2Nombre: p.opciones[1],
        opcion3Nombre: p.opciones[2],
        imagenes: p.imagenes.join(", "),
        estado: p.estado === "publicado" ? "Publicado" : "Borrador",
        fisico: p.fisico ? "Sí" : "No",
        notasIa: p.notasIa,
        tituloSeo: p.tituloSeo,
        descripcionSeo: p.descripcionSeo,
        preguntasIa: p.preguntasIa.map((q) => `• ${q.pregunta}`).join("\n"),
      } satisfies Fila);
    }
    return fila;
  });
}

function agregarHojaProductos(libro: ExcelJS.Workbook, nombre: string, productos: Producto[], filasVacias: number) {
  const hoja = libro.addWorksheet(nombre, { views: [{ state: "frozen", xSplit: 2, ySplit: 1 }] });
  hoja.columns = COLUMNAS.map((c) => ({
    header: c.obligatoria ? `${c.titulo} *` : c.titulo,
    key: c.clave,
    width: c.ancho,
  }));

  const encabezado = hoja.getRow(1);
  encabezado.height = 32;
  COLUMNAS.forEach((c, i) => {
    const celda = encabezado.getCell(i + 1);
    celda.font = { bold: true };
    celda.alignment = { vertical: "middle", wrapText: true };
    celda.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: c.obligatoria ? COLOR_OBLIGATORIA : c.ia ? COLOR_IA : COLOR_NORMAL },
    };
    celda.note = c.ayuda;
  });

  for (const p of productos) for (const fila of filasDeProducto(p)) hoja.addRow(fila);

  const ultima = Math.max(hoja.rowCount, 1) + filasVacias;
  COLUMNAS.forEach((c, i) => {
    const columna = hoja.getColumn(i + 1);
    for (let f = 2; f <= ultima; f++) {
      const celda = hoja.getCell(f, i + 1);
      celda.alignment = { vertical: "top", wrapText: c.ancho >= 28 };
      if (c.lista) {
        celda.dataValidation = {
          type: "list",
          allowBlank: true,
          formulae: [`"${c.lista.join(",")}"`],
          showErrorMessage: true,
          errorTitle: c.titulo,
          error: `Elige una opción de la lista: ${c.lista.join(" o ")}.`,
        };
      } else if (["precio", "precioAntes", "costo", "pesoKg"].includes(c.clave)) {
        celda.dataValidation = {
          type: "decimal",
          operator: "greaterThanOrEqual",
          allowBlank: true,
          formulae: [0],
          showErrorMessage: true,
          errorTitle: c.titulo,
          error: "Escribe solo un número, sin símbolo de moneda ni puntos de miles.",
        };
      } else if (c.clave === "stock") {
        celda.dataValidation = {
          type: "whole",
          operator: "greaterThanOrEqual",
          allowBlank: true,
          formulae: [0],
          showErrorMessage: true,
          errorTitle: "Stock",
          error: "Escribe un número entero (0 o más).",
        };
      }
    }
    void columna;
  });
  hoja.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: COLUMNAS.length } };
  return hoja;
}

function agregarInstrucciones(libro: ExcelJS.Workbook) {
  const hoja = libro.addWorksheet("Instrucciones", { properties: { tabColor: { argb: "FF2F75B5" } } });
  hoja.getColumn(1).width = 26;
  hoja.getColumn(2).width = 100;

  const titulo = hoja.addRow(["Catálogo Fácil: cómo llenar esta plantilla"]);
  titulo.font = { bold: true, size: 16 };
  hoja.addRow([]);

  const pasos: [string, string][] = [
    ["1. Una fila por variante", "Si tu polera viene en S, M y L, son 3 filas con el mismo «ID producto». Si el producto no tiene variantes, es 1 sola fila."],
    ["2. Datos del producto", "Nombre, descripción, categoría, imágenes y notas van solo en la PRIMERA fila de cada producto. En las filas siguientes basta con el ID y los datos de la variante."],
    ["3. Lo obligatorio", "Columnas naranjas: ID producto, Nombre y Precio. Con eso ya se puede subir."],
    ["4. Lo que hace la IA", "Columnas verdes: si las dejas vacías, la IA las completa (descripción, categoría, etiquetas y SEO). Lo que tú escribas no se toca."],
    ["5. Notas para la IA", "Escribe todo lo que sepas: material, medidas, para quién es, beneficios. La IA NO inventa: si le falta un dato, te lo pregunta en «Preguntas de la IA»."],
    ["6. Precios", "Solo números, sin $ ni puntos de miles: 45000, no $45.000. Para decimales usa punto: 19.90."],
    ["7. Imágenes", "Enlaces públicos que empiecen con https://. Puedes subirlas a tu tienda, Google Drive (público) o cualquier hosting. Varias se separan con coma."],
    ["8. Estado", "Vacío = Borrador. Así revisas todo en tu tienda antes de mostrarlo."],
    ["9. Revisa la hoja «Ejemplos»", "Tiene 3 productos de muestra: uno con tallas, uno simple y uno digital."],
    ["10. Sube el archivo", "Ábrelo en Catálogo Fácil. Te mostrará los errores por fila, completará lo que falte con IA y te dará los archivos para Shopify, Tiendanube y WooCommerce."],
  ];
  for (const [a, b] of pasos) {
    const fila = hoja.addRow([a, b]);
    fila.getCell(1).font = { bold: true };
    fila.getCell(2).alignment = { wrapText: true, vertical: "top" };
    fila.height = 34;
  }

  hoja.addRow([]);
  const leyenda = hoja.addRow(["Colores de las columnas"]);
  leyenda.font = { bold: true, size: 13 };
  const colores: [string, string, string][] = [
    ["Naranja", "Obligatoria", COLOR_OBLIGATORIA],
    ["Verde", "La IA la completa si la dejas vacía", COLOR_IA],
    ["Azul", "Opcional", COLOR_NORMAL],
  ];
  for (const [nombre, desc, color] of colores) {
    const fila = hoja.addRow([nombre, desc]);
    fila.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: color } };
  }

  hoja.addRow([]);
  const detalle = hoja.addRow(["Qué va en cada columna"]);
  detalle.font = { bold: true, size: 13 };
  for (const c of COLUMNAS) {
    const fila = hoja.addRow([c.obligatoria ? `${c.titulo} *` : c.titulo, c.ayuda]);
    fila.getCell(2).alignment = { wrapText: true, vertical: "top" };
  }
}

/** Crea la plantilla vacía con instrucciones y ejemplos. */
export async function crearPlantilla(): Promise<Buffer> {
  const libro = new ExcelJS.Workbook();
  libro.creator = "Catálogo Fácil";
  agregarInstrucciones(libro);
  agregarHojaProductos(libro, NOMBRE_HOJA_PRODUCTOS, [], 300);
  agregarHojaProductos(libro, "Ejemplos", EJEMPLOS, 0);
  libro.views = [{ activeTab: 0, x: 0, y: 0, width: 10000, height: 20000, firstSheet: 0, visibility: "visible" }];
  return Buffer.from(await libro.xlsx.writeBuffer());
}

/** Escribe un catálogo (por ejemplo, ya completado por la IA) con el mismo formato de la plantilla. */
export async function escribirCatalogo(productos: Producto[]): Promise<Buffer> {
  const libro = new ExcelJS.Workbook();
  libro.creator = "Catálogo Fácil";
  agregarInstrucciones(libro);
  agregarHojaProductos(libro, NOMBRE_HOJA_PRODUCTOS, productos, 50);
  libro.views = [{ activeTab: 1, x: 0, y: 0, width: 10000, height: 20000, firstSheet: 0, visibility: "visible" }];
  return Buffer.from(await libro.xlsx.writeBuffer());
}
