import { z } from "zod";
import { ErrorIa, ResultadoIaSchema, type PedidoIa, type ProveedorIa, type ResultadoIa } from "./tipos.js";

/**
 * Proveedor para servicios que exponen la API de chat de OpenAI:
 * OpenAI, Ollama (IA local y gratis), OpenRouter, Groq, LM Studio, etc.
 */
export interface OpcionesCompatibleOpenAI {
  urlBase: string;
  modelo: string;
  apiKey?: string;
}

const ejemploJson = JSON.stringify(z.toJSONSchema(ResultadoIaSchema));

export function proveedorCompatibleOpenAI(opciones: OpcionesCompatibleOpenAI): ProveedorIa {
  const url = `${opciones.urlBase.replace(/\/+$/, "")}/chat/completions`;
  return {
    nombre: `${opciones.modelo} (${new URL(opciones.urlBase).host})`,
    async completar(pedido: PedidoIa): Promise<ResultadoIa> {
      let respuesta: Response;
      try {
        respuesta = await fetch(url, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            ...(opciones.apiKey ? { authorization: `Bearer ${opciones.apiKey}` } : {}),
          },
          body: JSON.stringify({
            model: opciones.modelo,
            response_format: { type: "json_object" },
            messages: [
              { role: "system", content: `${pedido.system}\n\nResponde solo con un objeto JSON que cumpla este esquema:\n${ejemploJson}` },
              { role: "user", content: pedido.usuario },
            ],
          }),
        });
      } catch {
        throw new ErrorIa(`No se pudo conectar con ${opciones.urlBase}. ¿Está encendido el servicio?`, false, true);
      }
      if (respuesta.status === 401 || respuesta.status === 403) throw new ErrorIa("La API key no es válida.", false, true);
      if (respuesta.status === 429) throw new ErrorIa("Se alcanzó el límite de uso. Espera un momento.", true);
      if (!respuesta.ok) throw new ErrorIa(`El servicio de IA respondió con error ${respuesta.status}.`, respuesta.status >= 500);

      const cuerpo = (await respuesta.json()) as { choices?: { message?: { content?: string } }[] };
      const contenido = cuerpo.choices?.[0]?.message?.content ?? "";
      try {
        return ResultadoIaSchema.parse(JSON.parse(contenido));
      } catch {
        throw new ErrorIa("La IA respondió en un formato inesperado. Prueba con un modelo más capaz.", true);
      }
    },
  };
}
