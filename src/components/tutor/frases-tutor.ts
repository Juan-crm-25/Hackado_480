/** Saludos del tutor al elegir un curso en «Tutor (IA)». Salen al azar, sin llamar a la IA: solo es presentación. */
export const FRASES_TUTOR = [
  "¿Qué quieres saber de este curso?",
  "¿Dónde están tus dudas? Elige un módulo.",
  "¡Hola! ¿En qué módulo te ayudo hoy?",
  "Cuéntame qué se te resiste y lo vemos juntos.",
  "¿Repasamos algo? Elige por dónde empezar.",
] as const;

/** Una frase al azar, distinta de la que ya se ve (`aleatorio` devuelve un número en [0, 1), como Math.random). */
export function elegirFrase(actual: string | null, aleatorio: () => number = Math.random): string {
  const candidatas = FRASES_TUTOR.filter((f) => f !== actual);
  return candidatas[Math.min(Math.floor(aleatorio() * candidatas.length), candidatas.length - 1)];
}
