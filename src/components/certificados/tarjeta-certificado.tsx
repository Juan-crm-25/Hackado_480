import { Award, ShieldAlert, ShieldCheck } from "lucide-react";
import { fechaCertificado } from "@/lib/formato";
import type { CertificadoVerificado } from "@/server/certificados/servicio";

/**
 * El certificado tal como se ve en /verificar/<id>: quién, qué curso y cuándo, y si la firma digital de 480 Academy
 * cuadra. El estado de la firma va con icono y texto, nunca solo con color.
 */
export function TarjetaCertificado({ certificado }: { certificado: CertificadoVerificado }) {
  return (
    <article aria-labelledby="titulo-certificado" className="flex flex-col gap-6 rounded-lg border bg-card p-6 text-card-foreground md:p-10">
      <header className="flex flex-col items-center gap-3 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-brand text-surface-dark">
          <Award className="size-8" aria-hidden />
        </span>
        <p className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">{certificado.emisor}</p>
        <h1 id="titulo-certificado" className="text-2xl leading-tight font-bold md:text-3xl">
          Certificado de curso completado
        </h1>
      </header>

      <div className="flex flex-col items-center gap-2 text-center">
        <p className="text-muted-foreground">Certifica que</p>
        <p className="text-3xl leading-tight font-bold md:text-4xl">{certificado.nombre}</p>
        <p className="text-muted-foreground">ha completado todos los módulos del curso</p>
        <p className="text-xl font-bold">{certificado.curso}</p>
        <p className="text-sm text-muted-foreground">el {fechaCertificado(certificado.emitido)}</p>
      </div>

      {certificado.valido ? (
        <p role="status" className="flex items-start gap-2 rounded-lg bg-muted p-3 text-sm">
          <ShieldCheck className="mt-0.5 size-5 shrink-0" aria-hidden />
          <span>
            <strong>Firma válida.</strong> Este certificado lo ha emitido {certificado.emisor} y nadie lo ha modificado desde
            entonces.
          </span>
        </p>
      ) : (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <ShieldAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
          <span>
            <strong>Este certificado no es válido.</strong> Su firma no cuadra con los datos: se ha modificado después de
            emitirlo.
          </span>
        </p>
      )}

      <dl className="grid gap-1 text-xs text-muted-foreground">
        <dt className="font-semibold">Código de verificación</dt>
        <dd className="font-mono break-all">{certificado.id}</dd>
      </dl>
    </article>
  );
}
