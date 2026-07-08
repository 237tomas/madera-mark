"use server";

import { z } from "zod";
import { requireAdmin } from "@/lib/admin-auth";
import { responderPregunta, type MensajeChat } from "@/lib/chatbot/agente";
import { hasOpenAIEnv } from "@/lib/chatbot/openai";

const mensajeSchema = z.object({
  rol: z.enum(["user", "assistant"]),
  contenido: z.string().trim().min(1).max(4000),
});

const entradaSchema = z.object({
  pregunta: z.string().trim().min(1).max(1000),
  historial: z.array(mensajeSchema).max(20).optional(),
});

export type RespuestaChat =
  | { ok: true; respuesta: string }
  | { ok: false; error: string };

export async function preguntar(entrada: unknown): Promise<RespuestaChat> {
  // El proxy es defensa en profundidad; esta acción es alcanzable por POST directo,
  // así que verificamos el admin aquí también.
  await requireAdmin();

  if (!hasOpenAIEnv()) {
    return {
      ok: false,
      error:
        "El asistente aún no está configurado. Falta la variable OPENAI_API_KEY.",
    };
  }

  const parsed = entradaSchema.safeParse(entrada);
  if (!parsed.success) {
    return { ok: false, error: "La pregunta no es válida." };
  }

  try {
    // Sin historial persistente en esta versión: la memoria de la conversación
    // vive solo en el cliente y se envía como contexto en cada consulta.
    const historial: MensajeChat[] = parsed.data.historial ?? [];
    const respuesta = await responderPregunta(parsed.data.pregunta, historial);
    return { ok: true, respuesta };
  } catch (error) {
    console.error("[chatbot] Error al responder:", error);
    return {
      ok: false,
      error: "Hubo un problema al procesar tu consulta. Intenta nuevamente.",
    };
  }
}
