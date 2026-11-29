import Link from "next/link";
import { Suspense } from "react";
import { AyudaBd } from "@/components/cursos/ayuda-bd";
import { EstadoCargando, EstadoError, EstadoVacio } from "@/components/estado";
import { SelectorTutor } from "@/components/tutor/selector-tutor";
import { buttonVariants } from "@/components/ui/button";
import { getModulos } from "@/lib/catalogo";
import { CURSO_DEMO_SLUG } from "@/lib/usuario-demo";
import { requerirUsuarioActual } from "@/server/auth/usuario-actual";
import { cargarCursosDelUsuario } from "@/server/matriculas/servicio";

/**
 * Tutor (IA): el alumno elige uno de sus cursos por el banner y luego el módulo (el tutor responde por módulo).
 * En la demo el tutor solo existe para el curso de la demo; los demás cursos se ven, pero no se pueden pulsar.
 * `?curso=slug` llega ya elegido (desde «Atrás» en el chat).
 */
export default function TutorInicio({ searchParams }: PageProps<"/tutor">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-6 md:max-w-2xl">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl leading-tight font-bold">Tutor (IA)</h1>
        <p className="text-base text-muted-foreground">
          Elige un curso y después un módulo. El tutor solo responde con lo que se explica en sus vídeos y te dice en qué
          minuto está.
        </p>
      </header>
      <Suspense fallback={<EstadoCargando texto="Cargando tus cursos…" />}>
        <CursosDelTutor searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function CursosDelTutor({ searchParams }: { searchParams: PageProps<"/tutor">["searchParams"] }) {
  const usuario = await requerirUsuarioActual();
  const { curso } = await searchParams;
  const resultado = await cargarCursosDelUsuario(usuario.id);
  if (resultado.estado === "error") {
    return (
      <EstadoError>
        No se han podido cargar tus cursos. <AyudaBd />
      </EstadoError>
    );
  }
  if (resultado.estado === "vacio") {
    return (
      <EstadoVacio
        acciones={
          <Link href="/" className={buttonVariants({ variant: "accent" })}>
            Explorar cursos
          </Link>
        }
      >
        Todavía no tienes ningún curso. Elige uno y el tutor te ayudará con sus vídeos.
      </EstadoVacio>
    );
  }
  return (
    <SelectorTutor
      cursos={resultado.cursos.map(({ slug, titulo, bannerUrl }) => ({ slug, titulo, bannerUrl }))}
      cursoConTutor={CURSO_DEMO_SLUG}
      modulos={getModulos().map(({ id, titulo, descripcion }) => ({ id, titulo, descripcion }))}
      inicial={typeof curso === "string" ? curso : null}
    />
  );
}
