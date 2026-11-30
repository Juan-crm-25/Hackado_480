import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { and, eq, isNull } from "drizzle-orm";
import type { Correccion } from "@/lib/agentes/corrector";
import { certificado, clase, concepto, curso, ejercicio, evaluacion, intento, intentoEvaluacion, modulo, progreso, usoIa, usuario } from "@/lib/db/schema";
import { EJERCICIOS_SEED } from "@/lib/db/seed/datos";
import { sembrar } from "@/lib/db/seed/sembrar";
import { bdPruebasDisponible, crearBdPrueba, type BdPrueba } from "@/lib/db/test-utils";
import { CURSO_DEMO_SLUG } from "@/lib/usuario-demo";
import type { UsuarioSesion } from "@/server/auth/roles";
import { cargarClaves, generarClavePrivada } from "@/server/certificados/firma";
import { empezarExamen, entregarExamen } from "./servicio";

const hayBd = await bdPruebasDisponible();

describe.skipIf(!hayBd)("examen final del curso (con BBDD real)", () => {
  let bd: BdPrueba;
  const claves = cargarClaves(generarClavePrivada());
  const sesion = async (email: string): Promise<UsuarioSesion> =>
    (
      await bd.db
        .select({ id: usuario.id, nombre: usuario.nombre, email: usuario.email, rol: usuario.rol, emailVerificado: usuario.emailVerificado })
        .from(usuario)
        .where(eq(usuario.email, email))
    )[0];

  const modulosDelCurso = () =>
    bd.db
      .select({ id: modulo.id, slug: modulo.slug })
      .from(modulo)
      .innerJoin(curso, eq(curso.id, modulo.cursoId))
      .where(eq(curso.slug, CURSO_DEMO_SLUG));

  const completarCurso = async (u: UsuarioSesion, { menosUno = false } = {}) => {
    const modulos = await modulosDelCurso();
    await bd.db.delete(progreso).where(eq(progreso.usuarioId, u.id));
    await bd.db
      .insert(progreso)
      .values((menosUno ? modulos.slice(1) : modulos).map((m) => ({ usuarioId: u.id, moduloId: m.id, estado: "completado" as const })));
  };

  /** Corrector simulado: todas bien o todas mal. */
  const corrector = (bien: boolean) =>
    vi.fn(async (): Promise<Correccion> => ({ puntuacion: bien ? 1 : 0, correcto: bien, feedback: bien ? "Bien" : "Mal", revisionHumana: false }));

  beforeAll(async () => {
    bd = await crearBdPrueba();
    await sembrar(bd.db);
    // Banco de examen: 3 preguntas de test aprobadas por módulo, y una en borrador que nunca debe salir.
    for (const m of await modulosDelCurso()) {
      const [c] = await bd.db.select().from(concepto).where(eq(concepto.moduloId, m.id)).limit(1);
      const [v] = await bd.db.select().from(clase).where(eq(clase.moduloId, m.id)).limit(1);
      const fila = (n: number, estado: "aprobado" | "borrador" = "aprobado") => ({
        moduloId: m.id,
        conceptoId: c.id,
        claseId: v.id,
        segundoReferencia: 10 + n,
        tipo: "test" as const,
        enunciado: `Examen ${m.slug} ${n}`,
        opciones: ["a", "b"],
        solucion: 1,
        uso: "examen" as const,
        estado,
      });
      await bd.db.insert(ejercicio).values([fila(0), fila(1), fila(2), fila(3, "borrador")]);
    }
  });
  afterAll(async () => {
    await bd?.borrar();
  });
  beforeEach(async () => {
    await bd.db.delete(certificado);
    await bd.db.delete(intentoEvaluacion);
    await bd.db.delete(intento);
    await bd.db.delete(usoIa);
  });

  it("no se abre hasta completar todos los módulos (403)", async () => {
    const carmen = await sesion("carmen@demo.test");
    await completarCurso(carmen, { menosUno: true });
    await expect(empezarExamen(carmen, CURSO_DEMO_SLUG, bd.db)).rejects.toMatchObject({ codigo: "PROHIBIDO" });
  });

  it("da 10 preguntas aprobadas de todos los módulos, sin soluciones, firmadas, y se aprueba con un 7", async () => {
    const carmen = await sesion("carmen@demo.test");
    await completarCurso(carmen);

    const examen = await empezarExamen(carmen, CURSO_DEMO_SLUG, bd.db);

    expect(examen).toMatchObject({ curso: CURSO_DEMO_SLUG, notaAprobado: 7 });
    expect(examen.firma).toEqual(expect.any(String));
    expect(examen.preguntas).toHaveLength(10);
    expect(new Set(examen.preguntas.map((p) => p.moduloId)).size).toBe(4);
    expect(examen.preguntas.every((p) => !p.enunciado.endsWith(" 3"))).toBe(true);
    for (const p of examen.preguntas) {
      expect(p).not.toHaveProperty("solucion");
      expect(p).not.toHaveProperty("rubrica");
    }
  });

  it("al aprobar, guarda el examen y emite el certificado firmado", async () => {
    const carmen = await sesion("carmen@demo.test");
    await completarCurso(carmen);
    const examen = await empezarExamen(carmen, CURSO_DEMO_SLUG, bd.db);
    const respuestas = examen.preguntas.map((p) => ({ ejercicioId: p.id, respuesta: 1 }));

    const r = await entregarExamen(carmen, CURSO_DEMO_SLUG, { firma: examen.firma, respuestas }, bd.db, {
      corregir: corrector(true),
      claves: () => claves,
    });

    expect(r).toMatchObject({ nota: 10, aprobado: true, notaAprobado: 7, mejorNota: 10 });
    expect(r.resultados).toHaveLength(10);
    expect(r.certificadoId).toMatch(/^[0-9a-f-]{36}$/);
    const [cert] = await bd.db.select().from(certificado);
    expect(cert).toMatchObject({ id: r.certificadoId, usuarioId: carmen.id, nombre: "Carmen López" });
    const [examenBd] = await bd.db.select().from(evaluacion).where(and(eq(evaluacion.tipo, "examen"), isNull(evaluacion.moduloId)));
    expect(examenBd.notaAprobado).toBe(7);
    const [intentoBd] = await bd.db.select().from(intentoEvaluacion).where(eq(intentoEvaluacion.evaluacionId, examenBd.id));
    expect(intentoBd).toMatchObject({ usuarioId: carmen.id, nota: 10, aprobado: true });
    expect(await bd.db.select().from(intento)).toHaveLength(10);
  });

  it("si suspende, no hay certificado y puede volver a hacerlo enseguida", async () => {
    const carmen = await sesion("carmen@demo.test");
    await completarCurso(carmen);
    const examen = await empezarExamen(carmen, CURSO_DEMO_SLUG, bd.db);
    const respuestas = examen.preguntas.map((p) => ({ ejercicioId: p.id, respuesta: 0 }));

    const r = await entregarExamen(carmen, CURSO_DEMO_SLUG, { firma: examen.firma, respuestas }, bd.db, {
      corregir: corrector(false),
      claves: () => claves,
    });

    expect(r).toMatchObject({ nota: 0, aprobado: false, certificadoId: null });
    expect(await bd.db.select().from(certificado)).toEqual([]);
    await expect(empezarExamen(carmen, CURSO_DEMO_SLUG, bd.db)).resolves.toMatchObject({ notaAprobado: 7 });
  });

  it("solo valen las preguntas que se le dieron (firma): si no, 400 y no se guarda nada", async () => {
    const carmen = await sesion("carmen@demo.test");
    const lucia = await sesion("lucia@demo.test");
    await completarCurso(carmen);
    const examen = await empezarExamen(carmen, CURSO_DEMO_SLUG, bd.db);
    const respuestas = examen.preguntas.map((p) => ({ ejercicioId: p.id, respuesta: 1 }));
    const deps = { corregir: corrector(true), claves: () => claves };

    await expect(
      entregarExamen(carmen, CURSO_DEMO_SLUG, { firma: examen.firma, respuestas: respuestas.slice(1) }, bd.db, deps),
    ).rejects.toMatchObject({ codigo: "DATOS_INVALIDOS" });
    await expect(entregarExamen(carmen, CURSO_DEMO_SLUG, { firma: "otra", respuestas }, bd.db, deps)).rejects.toMatchObject({
      codigo: "DATOS_INVALIDOS",
    });
    // El examen de Carmen no le vale a Lucía (y Lucía, además, no ha completado el curso).
    await completarCurso(lucia);
    await expect(entregarExamen(lucia, CURSO_DEMO_SLUG, { firma: examen.firma, respuestas }, bd.db, deps)).rejects.toMatchObject({
      codigo: "DATOS_INVALIDOS",
    });
    expect(deps.corregir).not.toHaveBeenCalled();
    expect(await bd.db.select().from(intentoEvaluacion)).toEqual([]);
    expect(await bd.db.select().from(certificado)).toEqual([]);
  });

  it("si las preguntas necesitan la IA y no le quedan consultas, no se abre (429)", async () => {
    const carmen = await sesion("carmen@demo.test");
    await completarCurso(carmen);
    await bd.db.update(ejercicio).set({ tipo: "codigo", opciones: null, solucion: null, rubrica: "R" }).where(eq(ejercicio.uso, "examen"));
    await bd.db.insert(usoIa).values({ usuarioId: carmen.id, dia: new Date().toISOString().slice(0, 10), total: 30 });
    try {
      await expect(empezarExamen(carmen, CURSO_DEMO_SLUG, bd.db)).rejects.toMatchObject({ codigo: "LIMITE_SUPERADO" });
    } finally {
      await bd.db.update(ejercicio).set({ tipo: "test", opciones: ["a", "b"], solucion: 1, rubrica: null }).where(eq(ejercicio.uso, "examen"));
    }
  });
});

describe.skipIf(!hayBd)("examen final de matemáticas básicas, con el banco del seed (con BBDD real)", () => {
  let bd: BdPrueba;
  const claves = cargarClaves(generarClavePrivada());

  beforeAll(async () => {
    bd = await crearBdPrueba();
    await sembrar(bd.db);
  });
  afterAll(async () => {
    await bd?.borrar();
  });

  it("Lucía completa los 2 módulos, hace el examen con las respuestas del seed, aprueba con un 10 y recibe su certificado", async () => {
    const [lucia] = await bd.db
      .select({ id: usuario.id, nombre: usuario.nombre, email: usuario.email, rol: usuario.rol, emailVerificado: usuario.emailVerificado })
      .from(usuario)
      .where(eq(usuario.email, "lucia@demo.test"));
    const modulos = await bd.db
      .select({ id: modulo.id })
      .from(modulo)
      .innerJoin(curso, eq(curso.id, modulo.cursoId))
      .where(eq(curso.slug, "matematicas-basicas"));
    await bd.db.insert(progreso).values(modulos.map((m) => ({ usuarioId: lucia.id, moduloId: m.id, estado: "completado" as const })));

    const examen = await empezarExamen(lucia, "matematicas-basicas", bd.db);
    expect(examen.preguntas).toHaveLength(10);
    const solucion = new Map(EJERCICIOS_SEED.filter((e) => e.uso === "examen").map((e) => [e.enunciado, e.solucion]));
    const respuestas = examen.preguntas.map((p) => ({ ejercicioId: p.id, respuesta: solucion.get(p.enunciado)! }));

    // Sin corrector simulado: test y respuesta corta se corrigen sin IA.
    const r = await entregarExamen(lucia, "matematicas-basicas", { firma: examen.firma, respuestas }, bd.db, { claves: () => claves });

    expect(r).toMatchObject({ nota: 10, aprobado: true });
    expect(r.certificadoId).toMatch(/^[0-9a-f-]{36}$/);
    expect(await bd.db.select().from(usoIa)).toEqual([]);
  });
});
