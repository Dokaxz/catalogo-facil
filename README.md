# Catálogo Fácil

**Sube tu catálogo desde un Excel a Shopify, Tiendanube y WooCommerce, con descripciones y SEO hechos por IA.**

Cargar productos uno por uno le quita horas a cualquier emprendedor. Catálogo Fácil lo resuelve en cuatro pasos:

1. **Llena una plantilla de Excel** con instrucciones claras y ejemplos. Lo único obligatorio es el ID, el nombre y el precio.
2. **Revisa el archivo**: te dice fila por fila qué arreglar, en palabras simples ("Fila 12: falta el precio").
3. **Completa con IA** lo que dejaste vacío: descripción, categoría, etiquetas, título y descripción para Google. La IA **no inventa**: si le falta un dato (material, medidas, cuidados), **te pregunta**.
4. **Descarga los archivos** listos para importar en tu tienda.

Funciona en tu computador: tus datos y tu API key no pasan por ningún servidor nuestro.

## Instalación

Necesitas [Node.js](https://nodejs.org) 20 o superior.

```bash
git clone https://github.com/NeroMC-maker/catalogo-facil.git
cd catalogo-facil
npm install
npm run build
```

## Uso con la app web

```bash
node dist/cli/index.js web
```

Abre <http://localhost:4321>, descarga la plantilla, súbela llena y sigue los pasos.

## Uso desde la terminal

```bash
# 1. Crear la plantilla
node dist/cli/index.js plantilla mis-productos.xlsx

# 2. Revisar el Excel
node dist/cli/index.js revisar mis-productos.xlsx

# 3. Completar con IA (te hace las preguntas en la terminal)
node dist/cli/index.js ia mis-productos.xlsx --tono "cercano y divertido" --mercado "Colombia"

# 4. Exportar para las tres plataformas (o una: --a tiendanube)
node dist/cli/index.js exportar mis-productos-completado.xlsx
```

Los archivos quedan en la carpeta `salida/`.

## Servicios de IA

| Servicio | Cómo usarlo |
|---|---|
| **Claude** (por defecto) | Define `ANTHROPIC_API_KEY` o pega la key en la app web. Crea una en [platform.claude.com](https://platform.claude.com). Modelo por defecto: `claude-opus-5-5`; para catálogos grandes puedes usar uno más económico con `--modelo claude-haiku-5-5`. |
| **Ollama** (gratis, local) | Instala [Ollama](https://ollama.com), descarga un modelo (`ollama pull llama3.1`) y usa `--proveedor ollama --modelo llama3.1`. |
| **OpenAI u otro compatible** | `--proveedor openai --modelo <modelo>` con `OPENAI_API_KEY`. Para OpenRouter, Groq u otros, agrega `--url <dirección>/v1`. |

Lo que tú escribiste nunca se reemplaza, salvo que uses `--sobrescribir`.

## Qué hace con cada plataforma

| | Shopify | Tiendanube | WooCommerce |
|---|---|---|---|
| Variantes (hasta 3 opciones) | ✓ | ✓ | ✓ (producto variable) |
| Precio de oferta | Compare at price | Precio + Precio promocional | Regular + Sale price |
| Imágenes | ✓ por URL | ✗ la planilla no lo permite: súbelas en el panel | ✓ por URL |
| SEO | ✓ | ✓ | ✓ Yoast y Rank Math |
| Categoría | Como "Tipo de producto" | ✓ con subcategorías | ✓ con subcategorías |

## Usar como librería

```ts
import { importarArchivo, completarCatalogo, proveedorClaude, tiendanube } from "catalogo-facil";

const catalogo = await importarArchivo(buffer, "productos.xlsx");
await completarCatalogo(catalogo.productos, proveedorClaude(), { mercado: "Perú" });
const { contenido } = tiendanube.exportar(catalogo.productos);
```

## Próximas versiones

- **v0.2**: publicar directo por API en las tres plataformas (incluidas las imágenes en Tiendanube) y feed para Google Merchant Center (aparecer gratis en Google Shopping).
- Más plataformas: Mercado Libre, VTEX, Jumpseller, PrestaShop, Wix.
- Plantillas por rubro (ropa, cosmética, alimentos) y traducción de la interfaz al portugués.

¿Quieres ayudar? Lee [CONTRIBUTING.md](CONTRIBUTING.md).

## Licencia

MIT
