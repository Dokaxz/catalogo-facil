import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { ErrorIa, ResultadoIaSchema, type PedidoIa, type ProveedorIa, type ResultadoIa } from "./tipos.js";

export interface OpcionesClaude {
  /** Si no se entrega, el SDK usa ANTHROPIC_API_KEY o la sesión de `ant auth login`. */
  apiKey?: string;
  modelo?: string;
}

export const MODELO_CLAUDE_POR_DEFECTO = "claude-opus-5-5";

export function proveedorClaude(opciones: OpcionesClaude = {}): ProveedorIa {
  const cliente = new Anthropic(opciones.apiKey ? { apiKey: opciones.apiKey } : {});
  const modelo = opciones.modelo ?? MODELO_CLAUDE_POR_DEFECTO;

  return {
    nombre: `Claude (${modelo})`,
    async completar(pedido: PedidoIa): Promise<ResultadoIa> {
      try {
        const respuesta = await cliente.beta.messages.parse({
          model: modelo,
          max_tokens: 16000,
          // Si el modelo rechaza la solicitud, la API la reintenta con otro modelo.
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          output_config: { effort: "medium", format: betaZodOutputFormat(ResultadoIaSchema) },
          system: pedido.system,
          messages: [{ role: "user", content: pedido.usuario }],
        });
        if (respuesta.stop_reason === "refusal") {
          throw new ErrorIa("La IA no quiso procesar este producto. Revisa el nombre y las notas.");
        }
        if (respuesta.stop_reason === "max_tokens" || !respuesta.parsed_output) {
          throw new ErrorIa("La respuesta de la IA llegó incompleta. Vuelve a intentarlo.", true);
        }
        return respuesta.parsed_output;
      } catch (error) {
        if (error instanceof ErrorIa) throw error;
        if (error instanceof Anthropic.AuthenticationError) {
          throw new ErrorIa("La API key de Claude no es válida. Revísala en platform.claude.com.", false, true);
        }
        if (error instanceof Anthropic.PermissionDeniedError) {
          throw new ErrorIa("Tu cuenta de Claude no tiene permiso para este modelo.", false, true);
        }
        if (error instanceof Anthropic.NotFoundError) {
          throw new ErrorIa(`El modelo «${modelo}» no existe o no está disponible en tu cuenta.`, false, true);
        }
        if (error instanceof Anthropic.PaymentRequiredError) {
          throw new ErrorIa("Tu cuenta de Claude no tiene saldo. Agrega créditos en platform.claude.com.", false, true);
        }
        if (error instanceof Anthropic.RateLimitError) {
          throw new ErrorIa("Se alcanzó el límite de uso de la API de Claude. Espera un momento y vuelve a intentarlo.", true);
        }
        if (error instanceof Anthropic.BadRequestError) {
          throw new ErrorIa(`La API de Claude rechazó la solicitud: ${error.message}`);
        }
        if (error instanceof Anthropic.APIError) {
          throw new ErrorIa(`Error de la API de Claude (${error.status ?? "sin conexión"}). Vuelve a intentarlo.`, true);
        }
        if (error instanceof Anthropic.AnthropicError) {
          // Error antes de enviar la solicitud: casi siempre, que no hay credenciales.
          throw new ErrorIa(
            "Falta la API key de Claude. Pégala en el campo «API key» o define la variable ANTHROPIC_API_KEY. Puedes crear una en platform.claude.com.",
            false,
            true,
          );
        }
        throw error;
      }
    },
  };
}
