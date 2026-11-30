import { BadgeCheck } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ConsultarCertificado } from "@/components/certificados/consultar-certificado";
import { codigoDeCertificado } from "@/lib/codigo-certificado";

export const metadata: Metadata = {
  title: "Consultar un certificado",
  description: "Comprueba si un certificado de 480 Academy es auténtico con su código de verificación.",
};

/**
 * Consulta PÚBLICA de certificados (/verificar): sin sesión. Quien recibe un certificado escribe o pega su código y
 * llega a /verificar/<código>, que enseña el alumno, el curso, la fecha y si la firma es válida.
 * El formulario es un GET a esta misma página (funciona sin JavaScript): con un código válido redirige; si no, avisa.
 */
export default function ConsultarCertificadoPage({ searchParams }: PageProps<"/verificar">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-6 md:max-w-2xl lg:px-8">
      <header className="flex flex-col gap-3">
        <span className="flex size-12 items-center justify-center rounded-full bg-brand text-surface-dark">
          <BadgeCheck className="size-7" aria-hidden />
        </span>
        <h1 className="text-3xl leading-tight font-bold md:text-4xl">Consultar un certificado</h1>
        <p className="max-w-prose text-base text-muted-foreground">
          Escribe el código de verificación y verás a quién se emitió, de qué curso y en qué fecha, y si es auténtico.
        </p>
      </header>

      <section aria-label="Buscar por código" className="rounded-lg border bg-card p-4 md:p-6">
        {/* El formulario lee ?codigo= (dinámico): dentro de <Suspense> (Cache Components). Mientras, el formulario vacío. */}
        <Suspense fallback={<ConsultarCertificado />}>
          <Formulario searchParams={searchParams} />
        </Suspense>
      </section>

      <section aria-labelledby="como-funciona" className="flex flex-col gap-2 text-sm text-muted-foreground">
        <h2 id="como-funciona" className="text-base font-bold text-foreground">
          ¿Cómo se comprueba?
        </h2>
        <p className="max-w-prose">
          480 Academy firma digitalmente cada certificado. Al consultarlo, comprobamos esa firma: si alguien hubiera cambiado
          el nombre, el curso o la fecha, te avisaremos de que no es válido. Solo se muestra el nombre, el curso y la fecha.
        </p>
      </section>
    </main>
  );
}

async function Formulario({ searchParams }: { searchParams: PageProps<"/verificar">["searchParams"] }) {
  const { codigo } = await searchParams;
  const texto = typeof codigo === "string" ? codigo : "";
  if (!texto.trim()) return <ConsultarCertificado />;

  const id = codigoDeCertificado(texto);
  if (id) redirect(`/verificar/${id}`);
  return <ConsultarCertificado codigo={texto} error />;
}
