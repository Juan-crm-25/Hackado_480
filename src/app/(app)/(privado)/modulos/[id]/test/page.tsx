import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { CabeceraPantalla } from "@/components/cabecera-pantalla";
import { EstadoError } from "@/components/estado";
import { PantallaTestModulo } from "@/components/test-modulo/pantalla-test";
import { cargarCursoDelModulo } from "@/server/catalogo/servicio";

/**
 * Test del módulo (#3): entre 5 y 8 preguntas de su banco, corrección con la nota y el minuto del vídeo que hay que
 * repasar. El módulo (de cualquier curso) se lee de la BBDD en cada petición; las preguntas las pide el navegador a
 * `/api/modulos/:id/test` al empezar.
 */
export default function TestModuloPage({ params }: PageProps<"/modulos/[id]/test">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col md:max-w-2xl">
      {/* Mientras carga aún no se sabe de qué curso es el módulo: «atrás» lleva a «Tus cursos». */}
      <Suspense
        fallback={
          <CabeceraPantalla seccion="Test del módulo" titulo="Cargando…" volver={{ href: "/dashboard", texto: "Tus cursos", etiqueta: "Volver a tus cursos" }} />
        }
      >
        <ContenidoTest params={params} />
      </Suspense>
    </main>
  );
}

async function ContenidoTest({ params }: { params: PageProps<"/modulos/[id]/test">["params"] }) {
  await connection(); // el módulo se lee en cada petición, nunca durante el build
  const { id } = await params;
  const resultado = await cargarCursoDelModulo(id);
  if (resultado.estado === "no-encontrado") notFound();
  if (resultado.estado === "error") {
    return (
      <>
        <CabeceraPantalla seccion="Test del módulo" titulo="Sin datos" />
        <div className="px-4 py-6">
          <EstadoError>No se ha podido cargar el módulo. Comprueba que la base de datos está arrancada.</EstadoError>
        </div>
      </>
    );
  }
  const { modulo } = resultado;

  return (
    <>
      <CabeceraPantalla seccion="Test del módulo" titulo={modulo.titulo} cursoSlug={resultado.curso.id} />
      <PantallaTestModulo moduloId={modulo.id} videos={modulo.clases.map((c) => ({ id: c.id, titulo: c.titulo, youtubeId: c.youtubeId ?? "" }))} />
    </>
  );
}
