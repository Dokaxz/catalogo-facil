# Cómo contribuir

¡Gracias por querer ayudar! Catálogo Fácil existe para ahorrarle horas a los emprendedores de Latinoamérica, y cada plataforma o mejora que agregues llega a muchas tiendas.

## Preparar el entorno

```bash
npm install
npm test          # pruebas
npm run dev -- web   # app web sin compilar
```

## Cómo está organizado

| Carpeta | Qué hace |
|---|---|
| `src/modelo.ts` | El formato común de producto. Todo pasa por aquí. |
| `src/plantilla/` | Columnas, plantilla de Excel y ejemplos. |
| `src/importador/` | Lee .xlsx y .csv, valida y arma los mensajes de error. |
| `src/ia/` | Prompt, proveedores de IA (Claude, compatibles con OpenAI) y el proceso de completar. |
| `src/exportadores/` | Un archivo por plataforma. |
| `src/web/` | Servidor local y la página. |
| `src/cli/` | Comandos de terminal. |

## Tareas ideales para empezar

- **Nueva plataforma**: crea `src/exportadores/<plataforma>.ts` implementando `Exportador`, agrégala en `src/exportadores/index.ts` y suma una prueba. Buscamos Mercado Libre, VTEX, Jumpseller, PrestaShop, Wix y Shopline.
- **Nuevo proveedor de IA**: implementa `ProveedorIa` (por ejemplo, Gemini) en `src/ia/`.
- **Plantillas por rubro**: ejemplos y notas sugeridas para ropa, cosmética, alimentos o artesanía.
- **Traducciones**: interfaz y plantilla en portugués para Brasil (Nuvemshop).
- **Validaciones**: códigos de barras (dígito verificador EAN), imágenes que no cargan, precios sospechosos.

## Reglas

- Mensajes para el usuario en español neutro, tratando de «tú», en palabras simples. Nada de jerga técnica en los errores.
- Cada cambio en un exportador necesita su prueba.
- Si cambias un formato de importación, enlaza la documentación oficial de la plataforma en el código.
