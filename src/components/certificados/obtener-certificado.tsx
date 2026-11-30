"use client";

import { Award } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { EstadoError } from "@/components/estado";
import { Button, buttonVariants } from "@/components/ui/button";
import { leerRespuesta, mensajeDeError } from "@/lib/peticiones";
import type { CertificadoFirmado } from "@/server/certificados/servicio";

/**
 * Aviso de la pantalla del curso cuando el alumno ha completado todos los módulos: el enlace a su certificado o,
 * si aún no lo tiene, el botón para obtenerlo (POST /api/certificados). Al obtenerlo, va a /verificar/<id>.
 */
export function ObtenerCertificado({ curso, certificadoId }: { curso: string; certificadoId: string | null }) {
  const router = useRouter();
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function obtener() {
    if (enviando) return;
    setEnviando(true);
    setError(null);
    try {
      const res = await fetch("/api/certificados", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ curso }),
      });
      const certificado = await leerRespuesta<CertificadoFirmado>(res);
      router.push(`/verificar/${certificado.id}`);
    } catch (e) {
      setError(mensajeDeError(e));
      setEnviando(false);
    }
  }

  return (
    <section aria-labelledby="certificado" className="flex flex-col gap-3 rounded-lg border p-5">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id="certificado" className="flex items-center gap-2 text-lg font-bold">
            <Award className="size-5" aria-hidden />
            Has completado el curso
          </h2>
          <p className="text-sm text-muted-foreground">
            Tu certificado lleva la firma digital de 480 Academy: cualquiera puede comprobar que es auténtico con su enlace,
            y solo lo ve quien lo tenga.
          </p>
        </div>
        {certificadoId ? (
          <Link href={`/verificar/${certificadoId}`} className={buttonVariants({ variant: "accent", size: "lg" })}>
            Ver tu certificado
          </Link>
        ) : (
          <Button variant="accent" size="lg" onClick={obtener} disabled={enviando}>
            {enviando ? "Preparando…" : "Obtener tu certificado"}
          </Button>
        )}
      </div>
      {error && <EstadoError>{error}</EstadoError>}
    </section>
  );
}
