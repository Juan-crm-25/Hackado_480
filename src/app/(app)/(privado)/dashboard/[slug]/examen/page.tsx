import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { CabeceraPantalla } from "@/components/cabecera-pantalla";
import { EstadoError } from "@/components/estado";
import { PantallaExamen } from "@/components/examen/pantalla-examen";
import { getModulos } from "@/lib/catalogo";
import { cargarCursoPorSlug } from "@/server/catalogo/servicio";

/**
 * Examen final del curso (/dashboard/<curso>/examen): se abre al completar todos los módulos y, al aprobarlo con un
 * 7, da el certificado firmado. Las preguntas y la corrección las da la API (`/api/cursos/:slug/examen`), que
 * comprueba la sesión, el curso y que estén todos los módulos completados.
 */
export default function ExamenPage({ params }: PageProps<"/dashboard/[slug]/examen">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col md:max-w-2xl">
      <Suspense fallback={<CabeceraPantalla seccion="Examen final" titulo="Cargando…" />}>
        <ContenidoExamen params={params} />
      </Suspense>
    </main>
  );
}

async function ContenidoExamen({ params }: { params: PageProps<"/dashboard/[slug]/examen">["params"] }) {
  await connection(); // el curso se lee en cada petición, nunca durante el build
  const { slug } = await params;
  const resultado = await cargarCursoPorSlug(slug);
  if (resultado.estado === "no-encontrado") notFound();
  if (resultado.estado === "error") return <EstadoError className="m-4">No se ha podido cargar el curso.</EstadoError>;

  // Los vídeos de todos los módulos, para los enlaces «Repasa» de la corrección.
  const videos = getModulos().flatMap((m) => m.videos.map((v) => ({ id: v.id, titulo: v.titulo, youtubeId: v.youtubeId })));
  return (
    <>
      <CabeceraPantalla
        seccion="Examen final"
        titulo={resultado.curso.titulo}
        volver={{ href: `/dashboard/${slug}`, texto: "Curso", etiqueta: "Volver al curso" }}
      />
      <PantallaExamen curso={slug} videos={videos} />
    </>
  );
}
