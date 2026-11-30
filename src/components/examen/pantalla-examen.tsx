"use client";

import { Award, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { EstadoError } from "@/components/estado";
import type { VideoResumen } from "@/components/fuente-video";
import { type Respuestas, peticionEntrega } from "@/components/test-modulo/logica";
import { Preguntas, ResultadoDelTest } from "@/components/test-modulo/pantalla-test";
import { Button, buttonVariants } from "@/components/ui/button";
import { leerRespuesta, mensajeDeError } from "@/lib/peticiones";
import type { ExamenCurso, ResultadoExamen } from "@/lib/types";

type Fase =
  | { tipo: "inicio"; error?: string }
  | { tipo: "respondiendo"; examen: ExamenCurso; error?: string }
  | { tipo: "corrigiendo"; examen: ExamenCurso }
  | { tipo: "resultado"; examen: ExamenCurso; resultado: ResultadoExamen };

/** La frase bajo la nota del examen. */
export function mensajeExamen(r: ResultadoExamen): string {
  if (r.aprobado) return "¡Enhorabuena! Has aprobado el examen final y ya tienes tu certificado firmado.";
  return `Necesitas un ${r.notaAprobado} para obtener el certificado. Repasa los momentos de los vídeos que te indicamos y vuelve a intentarlo cuando quieras.`;
}

/**
 * Examen final del curso: presentación → preguntas → nota. Si aprueba (7 o más), la API emite el certificado y aquí se
 * enlaza. Reutiliza las preguntas y la corrección del test del módulo. Se puede repetir sin esperar.
 */
export function PantallaExamen({ curso, videos }: { curso: string; videos: VideoResumen[] }) {
  const [fase, setFase] = useState<Fase>({ tipo: "inicio" });
  const [respuestas, setRespuestas] = useState<Respuestas>({});
  const [cargando, setCargando] = useState(false);
  const url = `/api/cursos/${encodeURIComponent(curso)}/examen`;

  const arriba = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (fase.tipo === "respondiendo" || fase.tipo === "resultado") arriba.current?.scrollIntoView({ block: "start" });
  }, [fase.tipo]);

  async function empezar() {
    setCargando(true);
    try {
      const examen = await leerRespuesta<ExamenCurso>(await fetch(url));
      setRespuestas({});
      setFase({ tipo: "respondiendo", examen });
    } catch (e) {
      setFase({ tipo: "inicio", error: mensajeDeError(e) });
    } finally {
      setCargando(false);
    }
  }

  async function entregar(examen: ExamenCurso) {
    setFase({ tipo: "corrigiendo", examen });
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(peticionEntrega(examen, respuestas)),
      });
      setFase({ tipo: "resultado", examen, resultado: await leerRespuesta<ResultadoExamen>(res) });
    } catch (e) {
      setFase({ tipo: "respondiendo", examen, error: mensajeDeError(e) });
    }
  }

  return (
    <div ref={arriba} className="scroll-mt-20">
      {fase.tipo === "inicio" ? (
        <div className="flex flex-col gap-4 px-4 py-6">
          <Presentacion />
          {fase.error && <EstadoError>{fase.error}</EstadoError>}
          <Button variant="accent" onClick={empezar} disabled={cargando} className="self-start">
            {cargando ? "Preparando tu examen…" : fase.error ? "Volver a intentarlo" : "Empezar el examen"}
          </Button>
        </div>
      ) : fase.tipo === "resultado" ? (
        <ResultadoDelExamen
          examen={fase.examen}
          respuestas={respuestas}
          resultado={fase.resultado}
          videos={videos}
          cargando={cargando}
          onRepetir={empezar}
        />
      ) : (
        <Preguntas
          que="examen"
          test={fase.examen}
          respuestas={respuestas}
          corrigiendo={fase.tipo === "corrigiendo"}
          error={fase.tipo === "respondiendo" ? fase.error : undefined}
          onCambiar={(id, r) => setRespuestas((antes) => ({ ...antes, [id]: r }))}
          onEntregar={() => void entregar(fase.examen)}
        />
      )}
    </div>
  );
}

function Presentacion() {
  return (
    <section className="flex flex-col gap-2 rounded-lg border bg-card p-4">
      <h2 className="text-lg leading-tight font-bold">Examen final del curso</h2>
      <ul className="flex list-disc flex-col gap-1 pl-5 text-sm">
        <li>Hasta 10 preguntas de todos los módulos, un poco más difíciles que las de cada test.</li>
        <li>Se aprueba con un 7 y obtienes tu certificado firmado por 480 Academy.</li>
        <li>Si no llegas, te decimos qué repasar y puedes repetirlo enseguida: las preguntas cambian.</li>
        <li>Las preguntas abiertas y de código las corrige la IA y cuentan como una consulta de tu límite diario.</li>
      </ul>
    </section>
  );
}

/** La nota del examen, el enlace al certificado si aprueba (o repetirlo si no) y la corrección de cada pregunta. */
export function ResultadoDelExamen({
  examen,
  respuestas,
  resultado,
  videos,
  cargando = false,
  onRepetir,
}: {
  examen: ExamenCurso;
  respuestas: Respuestas;
  resultado: ResultadoExamen;
  videos: VideoResumen[];
  cargando?: boolean;
  onRepetir: () => void;
}) {
  return (
    <ResultadoDelTest
      test={examen}
      respuestas={respuestas}
      resultado={resultado}
      videos={videos}
      mensaje={mensajeExamen(resultado)}
      acciones={
        <div className="flex flex-wrap gap-3">
          {resultado.certificadoId ? (
            <Link href={`/verificar/${resultado.certificadoId}`} className={buttonVariants({ variant: "accent" })}>
              <Award aria-hidden />
              Ver tu certificado
            </Link>
          ) : (
            <Button variant="accent" onClick={onRepetir} disabled={cargando}>
              <RotateCcw aria-hidden />
              {cargando ? "Preparando tu examen…" : "Repetir el examen"}
            </Button>
          )}
          <Link href={`/dashboard/${examen.curso}`} className={buttonVariants({ variant: "outline" })}>
            Volver al curso
          </Link>
        </div>
      }
    />
  );
}
