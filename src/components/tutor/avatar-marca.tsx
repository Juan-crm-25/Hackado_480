"use client";

import { AgentAvatar, type AgentAvatarProps } from "@jamesalmeida/agent-avatars";
import { cn } from "@/lib/utils";

/**
 * El avatar del tutor con la forma y los colores de la marca, el mismo en el chat, la navegación y los tests.
 * La librería solo admite sus colores o un hex: los tokens de la marca se ponen desde nuestro CSS, con prioridad.
 */
export function AvatarMarca({ className, ...props }: Omit<AgentAvatarProps, "shape" | "eyes">) {
  return (
    <AgentAvatar
      shape="blob"
      eyes="curious"
      className={cn("[&_.aa-body]:bg-brand! [&_.aa-eye]:bg-surface-dark!", className)}
      {...props}
    />
  );
}

/** El avatar como icono del destino «Tutor (IA)»: pequeño, decorativo (la etiqueta ya lo nombra) y sin dormirse. */
export function IconoTutor({ className }: { className?: string; "aria-hidden"?: boolean | "true" | "false" }) {
  return <AvatarMarca mood="idle" size={20} className={cn("shrink-0", className)} />;
}
