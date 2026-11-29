/**
 * Qué cara pone el avatar del tutor (@jamesalmeida/agent-avatars) según lo que pasa en el chat. Sin React, para probarlo.
 * Orden de prioridad: pensar (esperando la respuesta) → escuchar (el alumno escribe) → alegrarse (acaba de responder)
 * → sueño (sin preguntas hoy) → perdón (error) → confusión (fuera del temario) → esperar.
 * Dormirse por inactividad lo hace la propia librería (`sleepAfter`).
 */
export type AnimoTutor = "idle" | "listening" | "thinking" | "happy" | "confused" | "sorry" | "drowsy";

export type UltimaRespuesta = "respuesta" | "fuera" | "error" | null;

export function animoTutor({
  escribiendo,
  enviando,
  ultima,
  celebrando,
  sinPreguntas,
}: {
  escribiendo: boolean;
  enviando: boolean;
  ultima: UltimaRespuesta;
  celebrando: boolean;
  sinPreguntas: boolean;
}): AnimoTutor {
  if (enviando) return "thinking";
  if (escribiendo) return "listening";
  if (celebrando) return "happy";
  if (sinPreguntas) return "drowsy";
  if (ultima === "error") return "sorry";
  if (ultima === "fuera") return "confused";
  return "idle";
}

/** Cómo fue la última respuesta del tutor; null si el último mensaje no es suyo (o no hay mensajes). */
export function ultimaRespuesta(mensajes: readonly { rol: string; fueraDeTemario?: boolean; error?: boolean }[]): UltimaRespuesta {
  const ultimo = mensajes.at(-1);
  if (!ultimo || ultimo.rol !== "tutor") return null;
  if (ultimo.error) return "error";
  if (ultimo.fueraDeTemario) return "fuera";
  return "respuesta";
}

/** Cara del tutor al comprobar un test: piensa mientras se corrige, se alegra si se supera y se apena si no. */
export function animoTest({
  comprobando,
  superado,
  fallado,
}: {
  comprobando: boolean;
  superado: boolean;
  fallado: boolean;
}): Extract<AnimoTutor, "idle" | "thinking" | "happy" | "sorry"> {
  if (comprobando) return "thinking";
  if (superado) return "happy";
  if (fallado) return "sorry";
  return "idle";
}

/** Texto para lectores de pantalla y para el rótulo bajo el avatar. */
export const TEXTO_ANIMO: Record<AnimoTutor, string> = {
  idle: "Listo para ayudarte",
  listening: "Te escucho",
  thinking: "Pensando…",
  happy: "¡Aquí tienes!",
  confused: "Eso no está en este módulo",
  sorry: "Algo ha fallado",
  drowsy: "Sin preguntas por hoy",
};
