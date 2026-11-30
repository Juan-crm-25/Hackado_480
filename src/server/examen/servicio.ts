import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { corregir as corregirConAgente, necesitaIA } from "@/lib/agentes/corrector";
import { consultasRestantes, descontarConsultas } from "@/lib/ai/limite";
import { getDb, type Db } from "@/lib/db/client";
import { elegirPreguntasExamen, NOTA_APROBADO_EXAMEN } from "@/lib/examen";
import { calcularNota } from "@/lib/test-modulo";
import type { EjercicioPublico, ExamenCurso, ResultadoExamen } from "@/lib/types";
import type { UsuarioSesion } from "../auth/roles";
import { clavesDelServidor, type Claves } from "../certificados/firma";
import { haCompletadoElCurso } from "../certificados/repositorio";
import { emitirCertificado } from "../certificados/servicio";
import { datosInvalidos, limiteSuperado, noEncontrado, prohibido } from "../compartido/errores";
import { leerCursoPorSlug } from "../matriculas/repositorio";
import { tieneElCurso } from "../matriculas/servicio";
import type { DatosEntregaExamen } from "./esquemas";
import { guardarExamen, leerBancoDelExamen, type PreguntaDeExamen } from "./repositorio";

/** El curso, si el usuario lo tiene (403) y ha completado todos sus módulos (403); si no existe, 404. */
async function cursoConExamen(usuario: UsuarioSesion, slug: string, db: Db) {
  const curso = await leerCursoPorSlug(slug, db);
  if (!curso) throw noEncontrado("No existe ese curso");
  if (!(await tieneElCurso(usuario.id, slug, () => db))) throw prohibido("Necesitas tener este curso");
  if (!(await haCompletadoElCurso(usuario.id, curso.id, db))) {
    throw prohibido("El examen final se abre cuando completes todos los módulos del curso");
  }
  return curso;
}

/** Firma de las preguntas que le han salido a un alumno: al entregar, solo valen ESAS (como en el test del módulo). */
function firmar(usuarioId: string, slug: string, ids: string[]): string {
  const secreto = process.env.BETTER_AUTH_SECRET || process.env.AI_SEUDONIMO_SAL || "secreto-solo-para-desarrollo";
  return createHmac("sha256", secreto).update(`examen|${usuarioId}|${slug}|${[...ids].sort().join(",")}`).digest("base64url");
}

function firmaValida(firma: string, esperada: string): boolean {
  const [a, b] = [Buffer.from(firma), Buffer.from(esperada)];
  return a.length === b.length && timingSafeEqual(a, b);
}

const publica = (p: PreguntaDeExamen): EjercicioPublico => ({
  id: p.id,
  moduloId: p.moduloSlug,
  conceptoId: p.conceptoId,
  tipo: p.tipo,
  enunciado: p.enunciado,
  ...(p.opciones ? { opciones: p.opciones } : {}),
  referencia: p.referencia,
});

/**
 * GET /api/cursos/:slug/examen: hasta 10 preguntas del banco de examen, repartidas entre todos los módulos, sin
 * solución ni rúbrica, y la firma para entregarlo. Solo si ha completado todos los módulos (403). Sin banco: 404.
 * Si no le quedan consultas de IA para corregir las abiertas o de código, no se abre (429) y no gasta nada.
 */
export async function empezarExamen(
  usuario: UsuarioSesion,
  slug: string,
  db: Db = getDb(),
  deps: { azar?: () => number } = {},
): Promise<ExamenCurso> {
  const curso = await cursoConExamen(usuario, slug, db);
  const preguntas = elegirPreguntasExamen(await leerBancoDelExamen(curso.id, db), deps.azar);
  if (preguntas.length === 0) throw noEncontrado("Este curso todavía no tiene examen");

  const necesarias = preguntas.filter((p) => necesitaIA(p.tipo)).length;
  if (necesarias > 0) {
    const quedan = await consultasRestantes(usuario.id, db);
    if (quedan < necesarias) {
      throw limiteSuperado(
        `Hoy no te quedan consultas suficientes para el examen: necesita ${necesarias} y te ${quedan === 1 ? "queda" : "quedan"} ${quedan}. Vuelve mañana.`,
      );
    }
  }

  return {
    curso: curso.slug,
    preguntas: preguntas.map(publica),
    firma: firmar(usuario.id, curso.slug, preguntas.map((p) => p.id)),
    notaAprobado: NOTA_APROBADO_EXAMEN,
  };
}

/**
 * POST /api/cursos/:slug/examen: corrige el examen que se le dio (lo comprueba con la firma: 400 si no coincide),
 * descuenta una consulta por cada respuesta corregida con IA, guarda el intento y, si aprueba (7 o más), emite el
 * certificado firmado. Se puede repetir sin esperar.
 */
export async function entregarExamen(
  usuario: UsuarioSesion,
  slug: string,
  entrega: DatosEntregaExamen,
  db: Db = getDb(),
  deps: { corregir?: typeof corregirConAgente; claves?: () => Claves } = {},
): Promise<ResultadoExamen> {
  const corregir = deps.corregir ?? corregirConAgente;
  const curso = await cursoConExamen(usuario, slug, db);

  const ids = entrega.respuestas.map((r) => r.ejercicioId);
  const noEsElExamen = datosInvalidos(undefined, "Estas respuestas no son del examen que se te dio. Vuelve a empezarlo.");
  if (new Set(ids).size !== ids.length || !firmaValida(entrega.firma, firmar(usuario.id, curso.slug, ids))) throw noEsElExamen;
  const banco = new Map((await leerBancoDelExamen(curso.id, db)).map((p) => [p.id, p]));
  const preguntas = ids.map((id) => banco.get(id));
  if (preguntas.some((p) => !p)) throw noEsElExamen;

  const resultados = await Promise.all(
    entrega.respuestas.map(async ({ respuesta }, i) => {
      const pregunta = preguntas[i] as PreguntaDeExamen;
      return { pregunta, respuesta, correccion: await corregir(pregunta, respuesta, { nombresOcultos: [usuario.nombre] }) };
    }),
  );
  const conIA = resultados.filter((r) => necesitaIA(r.pregunta.tipo) && String(r.respuesta).trim()).length;
  await descontarConsultas(usuario.id, conIA, db);

  const nota = calcularNota(resultados.map((r) => r.correccion.puntuacion));
  const aprobado = nota >= NOTA_APROBADO_EXAMEN;
  const { mejorNota } = await guardarExamen({ usuarioId: usuario.id, cursoId: curso.id, nota, aprobado, resultados }, db);
  const certificado = aprobado
    ? await emitirCertificado(usuario, curso.slug, db, { claves: deps.claves ?? clavesDelServidor })
    : null;

  return {
    nota,
    aprobado,
    notaAprobado: NOTA_APROBADO_EXAMEN,
    mejorNota,
    resultados: resultados.map(({ pregunta, correccion }) => ({
      ejercicioId: pregunta.id,
      correcto: correccion.correcto,
      puntuacion: correccion.puntuacion,
      feedback: correccion.feedback,
      ...(correccion.repasar ? { repasar: correccion.repasar } : {}),
      revisionHumana: correccion.revisionHumana,
    })),
    certificadoId: certificado?.id ?? null,
  };
}
