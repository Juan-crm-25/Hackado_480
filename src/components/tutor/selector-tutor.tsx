"use client";

import { ChevronRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { AvatarMarca } from "./avatar-marca";
import { FRASES_TUTOR, elegirFrase } from "./frases-tutor";

export interface CursoSelector {
  slug: string;
  titulo: string;
  bannerUrl: string | null;
}

export interface ModuloSelector {
  id: string;
  titulo: string;
  descripcion: string;
}

/** Banner del curso (o su título si no tiene), igual para el que se puede pulsar y para los demás. */
function Banner({ curso }: { curso: CursoSelector }) {
  return curso.bannerUrl ? (
    <Image
      src={curso.bannerUrl}
      alt={curso.titulo}
      width={1376}
      height={768}
      sizes="(min-width: 768px) 320px, 100vw"
      className="aspect-video w-full rounded-lg object-cover"
    />
  ) : (
    <span className="flex aspect-video w-full items-center justify-center rounded-lg bg-muted p-4 text-center text-lg font-bold">
      {curso.titulo}
    </span>
  );
}

/**
 * «Tutor (IA)»: los cursos del alumno por su banner. El tutor de la demo solo existe para un curso (`cursoConTutor`):
 * los demás se ven igual pero no se pueden pulsar. Al elegirlo, los demás pasan a gris, el avatar saluda con una frase
 * al azar (sin IA) y salen sus módulos, que llevan al chat.
 */
export function SelectorTutor({
  cursos,
  cursoConTutor,
  modulos,
  inicial,
}: {
  cursos: CursoSelector[];
  cursoConTutor: string;
  modulos: ModuloSelector[];
  /** Curso ya elegido al llegar (desde «Atrás» en el chat). */
  inicial: string | null;
}) {
  const [elegido, setElegido] = useState(inicial === cursoConTutor ? inicial : null);
  // La primera frase es fija para que el servidor y el navegador pinten lo mismo; al pulsar, una al azar.
  const [frase, setFrase] = useState<string>(FRASES_TUTOR[0]);

  // Tras pulsar (no al llegar ya elegido), baja hasta el avatar: en el móvil los banners ocupan toda la pantalla.
  const [pulsado, setPulsado] = useState(0);
  const modulosRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (pulsado === 0) return;
    const reducir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    modulosRef.current?.scrollIntoView({ behavior: reducir ? "auto" : "smooth", block: "start" });
  }, [pulsado]);

  function elegir(slug: string) {
    setElegido(slug);
    setFrase((actual) => elegirFrase(actual));
    setPulsado((n) => n + 1);
  }

  return (
    <div className="flex flex-col gap-6">
      <ul className="grid gap-4 sm:grid-cols-2">
        {cursos.map((curso) => {
          const apagado = elegido !== null && curso.slug !== elegido;
          const clase = cn("block w-full motion-safe:transition-[filter] motion-safe:duration-300", apagado && "grayscale");
          return (
            <li key={curso.slug}>
              {curso.slug === cursoConTutor ? (
                <button
                  type="button"
                  aria-pressed={elegido === curso.slug}
                  aria-label={curso.titulo}
                  onClick={() => elegir(curso.slug)}
                  className={cn(
                    clase,
                    "rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring",
                    elegido === curso.slug && "ring-3 ring-brand",
                  )}
                >
                  <Banner curso={curso} />
                </button>
              ) : (
                <div className={clase}>
                  <Banner curso={curso} />
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {elegido && (
        <section ref={modulosRef} aria-labelledby="tutor-modulos" className="flex scroll-mt-4 flex-col gap-4">
          <div className="flex items-center gap-3 motion-safe:animate-in motion-safe:fade-in">
            <AvatarMarca mood="happy" size={56} />
            <p id="tutor-modulos" aria-live="polite" className="text-lg leading-tight font-bold">
              {frase}
            </p>
          </div>
          <ul className="flex flex-col divide-y rounded-lg border">
            {modulos.map((modulo) => (
              <li key={modulo.id}>
                <Link
                  href={`/modulos/${modulo.id}/tutor`}
                  className="flex min-h-11 items-center justify-between gap-3 rounded-sm px-4 py-3 transition-colors duration-150 ease-in-out outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
                >
                  <span className="flex min-w-0 flex-col">
                    <span className="text-base font-bold">{modulo.titulo}</span>
                    <span className="truncate text-sm text-muted-foreground">{modulo.descripcion}</span>
                  </span>
                  <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
