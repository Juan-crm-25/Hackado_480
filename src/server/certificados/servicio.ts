import "server-only";
import { randomUUID } from "node:crypto";
import { getDb, type Db } from "@/lib/db/client";
import type { Certificado } from "@/lib/db/schema";
import type { UsuarioSesion } from "../auth/roles";
import { noEncontrado, prohibido } from "../compartido/errores";
import { leerCursoPorSlug } from "../matriculas/repositorio";
import { tieneElCurso } from "../matriculas/servicio";
import { clavesDelServidor, EMISOR, firmar, verificar, type Claves, type DatosCertificado } from "./firma";
import { haAprobadoElExamen, haCompletadoElCurso, insertarCertificado, leerCertificado, leerCertificadoDe, listarCertificadosDe } from "./repositorio";

/** Certificado tal como se enseña y se descarga: los datos firmados, la firma y cómo comprobarla. */
export type CertificadoFirmado = DatosCertificado & { firma: string; emisor: typeof EMISOR; algoritmo: "Ed25519" };

/** Lo que devuelve la verificación pública: el certificado y si su firma cuadra. Sin email ni ids internos. */
export type CertificadoVerificado = CertificadoFirmado & { valido: boolean };

export type EstadoCertificado = { completado: boolean; certificado: { id: string } | null };

type Dependencias = { claves: () => Claves };
const dependenciasReales: Dependencias = { claves: clavesDelServidor };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function aFirmado(fila: Certificado): CertificadoFirmado {
  return {
    id: fila.id,
    nombre: fila.nombre,
    curso: fila.curso,
    emitido: fila.emitido.toISOString(),
    firma: fila.firma,
    emisor: EMISOR,
    algoritmo: "Ed25519",
  };
}

/** El curso, si el usuario lo tiene. Curso que no existe: 404. Sin matrícula: 403. */
async function cursoDelAlumno(usuario: UsuarioSesion, slug: string, db: Db) {
  const curso = await leerCursoPorSlug(slug, db);
  if (!curso) throw noEncontrado("No existe ese curso");
  if (!(await tieneElCurso(usuario.id, slug, () => db))) throw prohibido("Necesitas tener este curso");
  return curso;
}

/**
 * Emite el certificado del curso al usuario de la SESIÓN, si ha completado todos sus módulos y APROBADO el examen
 * final (lo llama el examen al aprobar; POST /api/certificados lo devuelve si ya lo tiene).
 * Se crea una sola vez: si ya lo tiene, devuelve el mismo. El id es aleatorio (código de verificación) y
 * lo que se firma es el nombre y el título del curso de ese momento.
 */
export async function emitirCertificado(
  usuario: UsuarioSesion,
  slug: string,
  db: Db = getDb(),
  deps: Dependencias = dependenciasReales,
): Promise<CertificadoFirmado> {
  const curso = await cursoDelAlumno(usuario, slug, db);
  const existente = await leerCertificadoDe(usuario.id, curso.id, db);
  if (existente) return aFirmado(existente);
  if (!(await haCompletadoElCurso(usuario.id, curso.id, db))) {
    throw prohibido("Todavía no has completado todos los módulos del curso");
  }
  if (!(await haAprobadoElExamen(usuario.id, curso.id, db))) {
    throw prohibido("Para obtener el certificado tienes que aprobar el examen final del curso");
  }

  const datos: DatosCertificado = { id: randomUUID(), nombre: usuario.nombre, curso: curso.titulo, emitido: new Date().toISOString() };
  const firma = firmar(datos, deps.claves().privada);
  await insertarCertificado({ ...datos, emitido: new Date(datos.emitido), firma, usuarioId: usuario.id, cursoId: curso.id }, db);

  // Si otra petición lo creó a la vez, gana la suya: se devuelve el que quedó guardado.
  const guardado = await leerCertificadoDe(usuario.id, curso.id, db);
  if (!guardado) throw new Error("[certificados] No se ha guardado el certificado");
  return aFirmado(guardado);
}

/** Para la pantalla del curso: ¿ha completado los módulos (se abre el examen)? ¿tiene ya el certificado? Nunca emite nada. */
export async function estadoDelCertificado(usuario: UsuarioSesion, slug: string, db: Db = getDb()): Promise<EstadoCertificado> {
  const curso = await leerCursoPorSlug(slug, db);
  if (!curso) return { completado: false, certificado: null };
  const existente = await leerCertificadoDe(usuario.id, curso.id, db);
  if (existente) return { completado: true, certificado: { id: existente.id } };
  return { completado: await haCompletadoElCurso(usuario.id, curso.id, db), certificado: null };
}

/** Los certificados del usuario de la SESIÓN. Nunca los de otro. */
export async function listarMisCertificados(usuario: UsuarioSesion, db: Db = getDb()): Promise<CertificadoFirmado[]> {
  return (await listarCertificadosDe(usuario.id, db)).map(aFirmado);
}

/**
 * Verificación pública: quien tenga el código ve el certificado y si la firma es de 480 Academy.
 * No hay forma de listar ni buscar certificados; un código que no existe (o mal escrito) da 404.
 */
export async function verificarCertificado(
  id: string,
  db: Db = getDb(),
  deps: Dependencias = dependenciasReales,
): Promise<CertificadoVerificado> {
  if (!UUID.test(id)) throw noEncontrado("No existe ningún certificado con ese código");
  const fila = await leerCertificado(id.toLowerCase(), db);
  if (!fila) throw noEncontrado("No existe ningún certificado con ese código");
  const firmado = aFirmado(fila);
  return { ...firmado, valido: verificar(firmado, firmado.firma, deps.claves().publica) };
}
