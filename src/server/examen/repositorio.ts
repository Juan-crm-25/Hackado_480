import "server-only";
import { and, asc, eq, isNull, max } from "drizzle-orm";
import { getDb, type Db } from "@/lib/db/client";
import { evaluacion, intento, intentoEvaluacion, modulo } from "@/lib/db/schema";
import { NOTA_APROBADO_EXAMEN } from "@/lib/examen";
import { filasIntento, leerBancoAprobado, type PreguntaDelBanco, type TestCorregido } from "../aprendizaje/repositorio";

export type PreguntaDeExamen = PreguntaDelBanco & { moduloSlug: string };

/** Las preguntas aprobadas del banco de examen (`uso = examen`) de todos los módulos del curso, con su módulo. */
export async function leerBancoDelExamen(cursoId: string, db: Db = getDb()): Promise<PreguntaDeExamen[]> {
  const modulos = await db
    .select({ id: modulo.id, slug: modulo.slug })
    .from(modulo)
    .where(eq(modulo.cursoId, cursoId))
    .orderBy(asc(modulo.ordenSugerido), asc(modulo.slug));
  const bancos = await Promise.all(
    modulos.map(async (m) => (await leerBancoAprobado(m.id, "examen", db)).map((p) => ({ ...p, moduloSlug: m.slug }))),
  );
  return bancos.flat();
}

/** La evaluación «examen final» del curso (sin módulo); se crea la primera vez que alguien lo entrega. */
async function evaluacionDelExamen(cursoId: string, db: Pick<Db, "select" | "insert">): Promise<string> {
  const [hay] = await db
    .select({ id: evaluacion.id })
    .from(evaluacion)
    .where(and(eq(evaluacion.cursoId, cursoId), eq(evaluacion.tipo, "examen"), isNull(evaluacion.moduloId)))
    .limit(1);
  if (hay) return hay.id;
  const [nueva] = await db
    .insert(evaluacion)
    .values({ cursoId, tipo: "examen", titulo: "Examen final del curso", notaAprobado: NOTA_APROBADO_EXAMEN })
    .returning({ id: evaluacion.id });
  return nueva.id;
}

/**
 * Guarda un intento del examen: cada respuesta en `intento` (también las ve el Radar) y el examen entero en
 * `intento_evaluacion`. Devuelve la mejor nota de todos sus intentos. No toca el progreso de los módulos.
 */
export async function guardarExamen(
  examen: { usuarioId: string; cursoId: string; nota: number; aprobado: boolean; resultados: TestCorregido["resultados"] },
  db: Db = getDb(),
): Promise<{ mejorNota: number }> {
  return db.transaction(async (tx) => {
    const evaluacionId = await evaluacionDelExamen(examen.cursoId, tx);
    if (examen.resultados.length > 0) await tx.insert(intento).values(filasIntento(examen.usuarioId, examen.resultados));
    await tx.insert(intentoEvaluacion).values({
      usuarioId: examen.usuarioId,
      evaluacionId,
      respuestas: Object.fromEntries(examen.resultados.map((r) => [r.pregunta.id, r.respuesta])),
      nota: examen.nota,
      aprobado: examen.aprobado,
    });
    const [mejor] = await tx
      .select({ nota: max(intentoEvaluacion.nota) })
      .from(intentoEvaluacion)
      .where(and(eq(intentoEvaluacion.usuarioId, examen.usuarioId), eq(intentoEvaluacion.evaluacionId, evaluacionId)));
    return { mejorNota: Number(mejor?.nota ?? examen.nota) };
  });
}
