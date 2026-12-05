// Copia los archivos estáticos de la app web a dist/ después de compilar.
import { copyFile, mkdir } from "node:fs/promises";
await mkdir("dist/web", { recursive: true });
await copyFile("src/web/index.html", "dist/web/index.html");
