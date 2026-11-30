import "server-only";
import { and, count, desc, eq, inArray, isNull } from "drizzle-orm";
import type { Db } from "@/lib/db/client";
import { certificado, evaluacion, intentoEvaluacion, modulo, progreso, type Certificado, type NuevoCertificado } from "@/lib/db/schema";
import { ESTADOS_COMPLETADOS } from "@/lib/progreso";

/** ¿Ha completado el usuario TODOS los módulos del curso? Un curso sin módulos no se completa nunca. */
export async function haCompletadoElCurso(usuarioId: string, cursoId: string, db: Db): Promise<boolean> {
  const [{ total }] = await db.select({ total: count() }).from(modulo).where(eq(modulo.cursoId, cursoId));
  if (total === 0) return false;
  const [{ hechos }] = await db
    .select({ hechos: count() })
    .from(progreso)
    .innerJoin(modulo, eq(modulo.id, progreso.moduloId))
    .where(and(eq(progreso.usuarioId, usuarioId), eq(modulo.cursoId, cursoId), inArray(progreso.estado, [...ESTADOS_COMPLETADOS])));
  return hechos >= total;
}

/** ¿Tiene el usuario algún intento APROBADO del examen final del curso (evaluación «examen» sin módulo)? */
export async function haAprobadoElExamen(usuarioId: string, cursoId: string, db: Db): Promise<boolean> {
  const [fila] = await db
    .select({ id: intentoEvaluacion.id })
    .from(intentoEvaluacion)
    .innerJoin(evaluacion, eq(evaluacion.id, intentoEvaluacion.evaluacionId))
    .where(
      and(
        eq(intentoEvaluacion.usuarioId, usuarioId),
        eq(intentoEvaluacion.aprobado, true),
        eq(evaluacion.cursoId, cursoId),
        eq(evaluacion.tipo, "examen"),
        isNull(evaluacion.moduloId),
      ),
    )
    .limit(1);
  return Boolean(fila);
}

export async function leerCertificado(id: string, db: Db): Promise<Certificado | null> {
  const [fila] = await db.select().from(certificado).where(eq(certificado.id, id)).limit(1);
  return fila ?? null;
}

export async function leerCertificadoDe(usuarioId: string, cursoId: string, db: Db): Promise<Certificado | null> {
  const [fila] = await db
    .select()
    .from(certificado)
    .where(and(eq(certificado.usuarioId, usuarioId), eq(certificado.cursoId, cursoId)))
    .limit(1);
  return fila ?? null;
}

/** Los certificados del usuario, del más reciente al más antiguo. */
export async function listarCertificadosDe(usuarioId: string, db: Db): Promise<Certificado[]> {
  return db.select().from(certificado).where(eq(certificado.usuarioId, usuarioId)).orderBy(desc(certificado.emitido));
}

/** Inserta el certificado; si ya había uno de ese alumno y curso (dos peticiones a la vez), no hace nada. */
export async function insertarCertificado(fila: NuevoCertificado, db: Db): Promise<void> {
  await db.insert(certificado).values(fila).onConflictDoNothing({ target: [certificado.usuarioId, certificado.cursoId] });
}
