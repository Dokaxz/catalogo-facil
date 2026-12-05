import { proveedorClaude } from "./claude.js";
import { proveedorCompatibleOpenAI } from "./compatible-openai.js";
import type { ProveedorIa } from "./tipos.js";

export interface ConfigIa {
  /** "claude" (por defecto) o "openai" para cualquier servicio compatible: OpenAI, Ollama, OpenRouter, Groq... */
  proveedor?: string;
  modelo?: string;
  apiKey?: string;
  /** Solo para "openai": dirección del servicio. Ollama local: http://localhost:11434/v1 */
  url?: string;
}

export function crearProveedor(config: ConfigIa = {}): ProveedorIa {
  const tipo = (config.proveedor ?? process.env.CATALOGO_IA ?? "claude").toLowerCase();
  if (tipo === "claude" || tipo === "anthropic") {
    return proveedorClaude({ apiKey: config.apiKey, modelo: config.modelo ?? process.env.CATALOGO_IA_MODELO });
  }
  if (tipo === "openai" || tipo === "ollama" || tipo === "compatible") {
    const url = config.url ?? process.env.CATALOGO_IA_URL ?? (tipo === "ollama" ? "http://localhost:11434/v1" : "https://api.openai.com/v1");
    const modelo = config.modelo ?? process.env.CATALOGO_IA_MODELO;
    if (!modelo) throw new Error("Indica el modelo con --modelo (por ejemplo, llama3.1 en Ollama).");
    return proveedorCompatibleOpenAI({ urlBase: url, modelo, apiKey: config.apiKey ?? process.env.CATALOGO_IA_KEY ?? process.env.OPENAI_API_KEY });
  }
  throw new Error(`Proveedor de IA desconocido: «${tipo}». Usa claude, openai u ollama.`);
}
