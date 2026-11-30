import "server-only";
import type { CursoCatalogo, CursoPublico, CursoResumen, ModuloCatalogo } from "@/lib/catalogo-bd";
import { getDb, type Db } from "@/lib/db/client";
import { leerCursoPrincipal, leerCursoPublicado, leerCursosPublicados, leerModuloPorSlug } from "./repositorio";

export type ResultadoCurso = { estado: "ok"; curso: CursoCatalogo } | { estado: "vacio" } | { estado: "error" };

/**
 * Curso principal para las pantallas. Nunca lanza: si no hay BBDD (sin DATABASE_URL o sin conexión)
 * devuelve `error`, y si la BBDD está vacía, `vacio`; la pantalla muestra el estado que toque.
 * `obtenerDb` se pasa como función porque getDb() ya lanza cuando falta DATABASE_URL.
 */
export async function cargarCursoPrincipal(obtenerDb: () => Db = getDb): Promise<ResultadoCurso> {
  try {
    const curso = await leerCursoPrincipal(obtenerDb());
    return curso ? { estado: "ok", curso } : { estado: "vacio" };
  } catch (error) {
    console.error("[catalogo] No se pudo leer el curso de la BBDD:", error);
    return { estado: "error" };
  }
}

export type ResultadoCursoPorSlug = { estado: "ok"; curso: CursoCatalogo } | { estado: "no-encontrado" } | { estado: "error" };

/**
 * Un curso concreto con sus módulos y clases, para la pantalla del curso del alumno. Nunca lanza.
 * leerCursoPrincipal cae al primer curso si el slug no existe; aquí eso es «no-encontrado».
 */
export async function cargarCursoPorSlug(slug: string, obtenerDb: () => Db = getDb): Promise<ResultadoCursoPorSlug> {
  try {
    const curso = await leerCursoPrincipal(obtenerDb(), slug);
    return curso?.id === slug ? { estado: "ok", curso } : { estado: "no-encontrado" };
  } catch (error) {
    console.error("[catalogo] No se pudo leer el curso de la BBDD:", error);
    return { estado: "error" };
  }
}

export type ResultadoCursoDelModulo =
  | { estado: "ok"; curso: CursoCatalogo; modulo: ModuloCatalogo }
  | { estado: "no-encontrado" }
  | { estado: "error" };

/**
 * El curso entero (módulos, conceptos y vídeos) al que pertenece un módulo, y ese módulo, para las pantallas
 * de módulo y de test, que solo tienen el slug del módulo en la URL. Vale para cualquier curso. Nunca lanza.
 */
export async function cargarCursoDelModulo(moduloSlug: string, obtenerDb: () => Db = getDb): Promise<ResultadoCursoDelModulo> {
  try {
    const db = obtenerDb();
    const ubicacion = await leerModuloPorSlug(moduloSlug, db);
    const curso = ubicacion ? await leerCursoPrincipal(db, ubicacion.cursoSlug) : null;
    const modulo = curso?.id === ubicacion?.cursoSlug ? curso?.modulos.find((m) => m.id === moduloSlug) : undefined;
    return curso && modulo ? { estado: "ok", curso, modulo } : { estado: "no-encontrado" };
  } catch (error) {
    console.error("[catalogo] No se pudo leer el módulo de la BBDD:", error);
    return { estado: "error" };
  }
}

export type ResultadoCursos = { estado: "ok"; cursos: CursoResumen[] } | { estado: "vacio" } | { estado: "error" };

/** Cursos publicados para la home pública. Nunca lanza (igual que cargarCursoPrincipal). */
export async function cargarCursosPublicados(obtenerDb: () => Db = getDb): Promise<ResultadoCursos> {
  try {
    const cursos = await leerCursosPublicados(obtenerDb());
    return cursos.length > 0 ? { estado: "ok", cursos } : { estado: "vacio" };
  } catch (error) {
    console.error("[catalogo] No se pudieron leer los cursos de la BBDD:", error);
    return { estado: "error" };
  }
}

export type ResultadoCursoPublico = { estado: "ok"; curso: CursoPublico } | { estado: "no-encontrado" } | { estado: "error" };

/** Página pública de un curso por su slug. Nunca lanza: `no-encontrado` si no existe o no está publicado. */
export async function cargarCursoPublico(slug: string, obtenerDb: () => Db = getDb): Promise<ResultadoCursoPublico> {
  try {
    const curso = await leerCursoPublicado(slug, obtenerDb());
    return curso ? { estado: "ok", curso } : { estado: "no-encontrado" };
  } catch (error) {
    console.error("[catalogo] No se pudo leer el curso de la BBDD:", error);
    return { estado: "error" };
  }
}

/** Módulo del curso por su id (el slug de la URL, p. ej. "m2-css"). */
export function buscarModulo(curso: CursoCatalogo, id: string): ModuloCatalogo | undefined {
  return curso.modulos.find((m) => m.id === id);
}
