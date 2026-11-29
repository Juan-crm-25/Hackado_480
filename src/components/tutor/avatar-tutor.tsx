"use client";

import { useGesture } from "@jamesalmeida/agent-avatars";
import { useEffect, useState } from "react";
import { animoTutor, TEXTO_ANIMO, ultimaRespuesta } from "./animo-tutor";
import { AvatarMarca } from "./avatar-marca";

/** Lo que se usa de cada mensaje del chat para decidir la cara del tutor. */
type MensajeChat = { rol: string; fueraDeTemario?: boolean; error?: boolean };

/** Cuánto dura la alegría tras responder, y a partir de cuánto rato sin usarlo se duerme (solo en reposo). */
const ALEGRIA_MS = 2500;
const DORMIR_TRAS_MS = 60_000;

const esRespuesta = (m: MensajeChat) => m.rol === "tutor" && !m.error && !m.fueraDeTemario;

/**
 * Avatar animado del tutor (IA), con @jamesalmeida/agent-avatars (MIT, sin dependencias; versión fijada).
 * Escucha mientras el alumno escribe, piensa mientras espera, asiente y se alegra al responder, se confunde fuera del
 * temario, pide perdón si falla, tiene sueño sin preguntas para hoy y se duerme tras un minuto sin uso.
 * La librería respeta «reducir movimiento». El estado también va en texto, para quien no ve la animación.
 */
export function AvatarTutor({
  escribiendo,
  enviando,
  mensajes,
  sinPreguntas,
}: {
  escribiendo: boolean;
  enviando: boolean;
  mensajes: readonly MensajeChat[];
  sinPreguntas: boolean;
}) {
  const [gesto, jugar] = useGesture();
  const respuestas = mensajes.filter(esRespuesta).length;
  const [vistas, setVistas] = useState(respuestas);
  const [celebrando, setCelebrando] = useState(false);

  // Una respuesta nueva: asiente y se alegra un momento (se ajusta al pintar, sin esperar a un efecto).
  if (respuestas !== vistas) {
    setVistas(respuestas);
    if (respuestas > vistas) {
      setCelebrando(true);
      jugar("nod");
    }
  }
  useEffect(() => {
    if (!celebrando) return;
    const temporizador = setTimeout(() => setCelebrando(false), ALEGRIA_MS);
    return () => clearTimeout(temporizador);
  }, [celebrando]);

  const animo = animoTutor({ escribiendo, enviando, ultima: ultimaRespuesta(mensajes), celebrando, sinPreguntas });
  const texto = TEXTO_ANIMO[animo];

  return (
    <div className="flex items-center gap-3 border-b px-4 py-2">
      <AvatarMarca mood={animo} gesture={gesto} size={52} sleepAfter={DORMIR_TRAS_MS} label={`Tu tutor: ${texto}`} />
      <div className="flex min-w-0 flex-col">
        <p className="font-semibold">Tu tutor</p>
        <p className="text-sm text-muted-foreground">{texto}</p>
      </div>
    </div>
  );
}
