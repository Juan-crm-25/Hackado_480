import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { AccionesCertificado } from "@/components/certificados/acciones-certificado";
import { TarjetaCertificado } from "@/components/certificados/tarjeta-certificado";
import { EstadoCargando, EstadoError, EstadoVacio } from "@/components/estado";
import { buttonVariants } from "@/components/ui/button";
import { ErrorApp } from "@/server/compartido/errores";
import { verificarCertificado, type CertificadoVerificado } from "@/server/certificados/servicio";

// Página pública, pero solo para quien tiene el enlace: que no salga en buscadores.
export const metadata: Metadata = { title: "Verificar certificado", robots: { index: false, follow: false } };

/**
 * Verificación PÚBLICA de un certificado (/verificar/<código>): no pide sesión. Solo la abre quien tiene el enlace,
 * porque el código es aleatorio y no hay listados. Enseña lo mínimo (nombre, curso y fecha) y si la firma cuadra.
 */
export default function VerificarCertificado({ params }: PageProps<"/verificar/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-6 md:max-w-2xl lg:px-8">
      <Suspense fallback={<EstadoCargando texto="Comprobando el certificado…" />}>
        <Certificado params={params} />
      </Suspense>
    </main>
  );
}

type Resultado = { estado: "ok"; certificado: CertificadoVerificado } | { estado: "no-existe" } | { estado: "error" };

async function comprobar(id: string): Promise<Resultado> {
  try {
    return { estado: "ok", certificado: await verificarCertificado(id) };
  } catch (error) {
    if (error instanceof ErrorApp && error.codigo === "NO_ENCONTRADO") return { estado: "no-existe" };
    console.error("[verificar] No se pudo comprobar el certificado:", error);
    return { estado: "error" };
  }
}

async function Certificado({ params }: { params: PageProps<"/verificar/[id]">["params"] }) {
  await connection(); // se comprueba en cada visita, nunca en el build
  const { id } = await params;
  const resultado = await comprobar(id);

  if (resultado.estado === "no-existe") {
    return (
      <EstadoVacio
        acciones={
          <Link href="/verificar" className={buttonVariants({ variant: "outline" })}>
            Consultar otro código
          </Link>
        }
      >
        No existe ningún certificado con este código. Revisa que el enlace esté completo.
      </EstadoVacio>
    );
  }
  if (resultado.estado === "error") {
    return <EstadoError>No se ha podido comprobar el certificado. Inténtalo de nuevo en un momento.</EstadoError>;
  }

  const { certificado } = resultado;
  return (
    <>
      <TarjetaCertificado certificado={certificado} />
      {certificado.valido && <AccionesCertificado id={certificado.id} />}
      <details className="rounded-lg border p-4 text-sm">
        <summary className="min-h-11 cursor-pointer content-center font-medium">¿Cómo se comprueba que es auténtico?</summary>
        <div className="mt-2 flex max-w-prose flex-col gap-2 text-muted-foreground">
          <p>
            480 Academy firma cada certificado con su <strong>clave privada</strong>, que solo tiene ella. Esta página comprueba
            la firma con la <strong>clave pública</strong>: si alguien cambia el nombre, el curso o la fecha, deja de cuadrar.
          </p>
          <p>
            También puedes comprobarlo por tu cuenta: el fichero descargado lleva los datos y la firma (Ed25519), y la clave
            pública está en{" "}
            <Link href="/api/certificados/clave-publica" prefetch={false} className="rounded-sm underline underline-offset-4">
              /api/certificados/clave-publica
            </Link>
            . Lo firmado es el JSON <code className="font-mono">{"{v, emisor, id, nombre, curso, emitido}"}</code> en ese orden.
          </p>
          <p>
            ¿Tienes el código de otro certificado?{" "}
            <Link href="/verificar" className="rounded-sm font-medium text-foreground underline underline-offset-4">
              Consúltalo aquí
            </Link>
            .
          </p>
        </div>
      </details>
    </>
  );
}
