import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { certificado, curso, evaluacion, intentoEvaluacion, modulo, progreso, usuario } from "@/lib/db/schema";
import { sembrar } from "@/lib/db/seed/sembrar";
import { bdPruebasDisponible, crearBdPrueba, type BdPrueba } from "@/lib/db/test-utils";
import { CURSO_DEMO_SLUG } from "@/lib/usuario-demo";
import type { UsuarioSesion } from "@/server/auth/roles";
import { cargarClaves, generarClavePrivada, verificar } from "./firma";
import { emitirCertificado, estadoDelCertificado, listarMisCertificados, verificarCertificado } from "./servicio";

const hayBd = await bdPruebasDisponible();

describe.skipIf(!hayBd)("certificados de curso completado (con BBDD real)", () => {
  let bd: BdPrueba;
  const claves = cargarClaves(generarClavePrivada());
  const deps = { claves: () => claves };
  const sesion = async (email: string): Promise<UsuarioSesion> =>
    (
      await bd.db
        .select({ id: usuario.id, nombre: usuario.nombre, email: usuario.email, rol: usuario.rol, emailVerificado: usuario.emailVerificado })
        .from(usuario)
        .where(eq(usuario.email, email))
    )[0];

  /** Marca todos los módulos del curso de demo como completados (o todos menos uno). */
  const completarCurso = async (u: UsuarioSesion, { menosUno = false } = {}) => {
    const modulos = await bd.db
      .select({ id: modulo.id })
      .from(modulo)
      .innerJoin(curso, eq(curso.id, modulo.cursoId))
      .where(eq(curso.slug, CURSO_DEMO_SLUG));
    const filas = (menosUno ? modulos.slice(1) : modulos).map((m) => ({ usuarioId: u.id, moduloId: m.id, estado: "completado" as const }));
    await bd.db.delete(progreso).where(eq(progreso.usuarioId, u.id));
    await bd.db.insert(progreso).values(filas);
  };

  /** Un intento aprobado (o suspendido) del examen final del curso de demo. */
  const hacerExamen = async (u: UsuarioSesion, aprobado = true) => {
    const [c] = await bd.db.select({ id: curso.id }).from(curso).where(eq(curso.slug, CURSO_DEMO_SLUG));
    let [ex] = await bd.db.select({ id: evaluacion.id }).from(evaluacion).where(eq(evaluacion.tipo, "examen"));
    ex ??= (await bd.db.insert(evaluacion).values({ cursoId: c.id, tipo: "examen", titulo: "Examen final", notaAprobado: 7 }).returning({ id: evaluacion.id }))[0];
    await bd.db.insert(intentoEvaluacion).values({ usuarioId: u.id, evaluacionId: ex.id, respuestas: {}, nota: aprobado ? 8 : 4, aprobado });
  };
  /** Completa el curso y aprueba su examen final. */
  const aprobarCurso = async (u: UsuarioSesion) => {
    await completarCurso(u);
    await hacerExamen(u);
  };

  beforeAll(async () => {
    bd = await crearBdPrueba();
    await sembrar(bd.db);
    await bd.db.insert(usuario).values({ nombre: "Sin Curso", email: "sincurso.cert@demo.test", emailVerificado: true, seudonimo: "alumno_sincurso_cert" });
  });
  afterAll(async () => {
    await bd?.borrar();
  });
  beforeEach(async () => {
    await bd.db.delete(certificado);
    await bd.db.delete(intentoEvaluacion);
  });

  it("sin completar todos los módulos no hay examen ni certificado (403)", async () => {
    const carmen = await sesion("carmen@demo.test");
    await completarCurso(carmen, { menosUno: true });

    await expect(emitirCertificado(carmen, CURSO_DEMO_SLUG, bd.db, deps)).rejects.toMatchObject({ codigo: "PROHIBIDO" });
    expect(await bd.db.select().from(certificado)).toEqual([]);
    expect(await estadoDelCertificado(carmen, CURSO_DEMO_SLUG, bd.db)).toEqual({ completado: false, certificado: null });
  });

  it("con los módulos completados pero sin APROBAR el examen final, tampoco (403)", async () => {
    const carmen = await sesion("carmen@demo.test");
    await completarCurso(carmen);
    await hacerExamen(carmen, false);

    await expect(emitirCertificado(carmen, CURSO_DEMO_SLUG, bd.db, deps)).rejects.toMatchObject({
      codigo: "PROHIBIDO",
      message: expect.stringMatching(/examen/),
    });
    expect(await bd.db.select().from(certificado)).toEqual([]);
    expect(await estadoDelCertificado(carmen, CURSO_DEMO_SLUG, bd.db)).toEqual({ completado: true, certificado: null });
  });

  it("al aprobar el examen final emite un certificado firmado a nombre del usuario de la SESIÓN", async () => {
    const carmen = await sesion("carmen@demo.test");
    await aprobarCurso(carmen);

    const c = await emitirCertificado(carmen, CURSO_DEMO_SLUG, bd.db, deps);

    expect(c.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(c).toMatchObject({ nombre: "Carmen López", emisor: "480 Academy", algoritmo: "Ed25519" });
    const [cursoDemo] = await bd.db.select({ titulo: curso.titulo }).from(curso).where(eq(curso.slug, CURSO_DEMO_SLUG));
    expect(c.curso).toBe(cursoDemo.titulo);
    expect(verificar(c, c.firma, claves.publica)).toBe(true);
    const [fila] = await bd.db.select().from(certificado);
    expect(fila).toMatchObject({ id: c.id, usuarioId: carmen.id, firma: c.firma });
    expect(await estadoDelCertificado(carmen, CURSO_DEMO_SLUG, bd.db)).toEqual({ completado: true, certificado: { id: c.id } });
  });

  it("pedirlo otra vez devuelve el mismo certificado (uno por alumno y curso)", async () => {
    const carmen = await sesion("carmen@demo.test");
    await aprobarCurso(carmen);

    const primero = await emitirCertificado(carmen, CURSO_DEMO_SLUG, bd.db, deps);
    const segundo = await emitirCertificado(carmen, CURSO_DEMO_SLUG, bd.db, deps);

    expect(segundo).toEqual(primero);
    expect(await bd.db.select().from(certificado)).toHaveLength(1);
  });

  it("sin el curso: 403; un curso que no existe: 404", async () => {
    await expect(emitirCertificado(await sesion("sincurso.cert@demo.test"), CURSO_DEMO_SLUG, bd.db, deps)).rejects.toMatchObject({
      codigo: "PROHIBIDO",
    });
    await expect(emitirCertificado(await sesion("carmen@demo.test"), "no-existe", bd.db, deps)).rejects.toMatchObject({ codigo: "NO_ENCONTRADO" });
  });

  it("cada alumno ve solo SUS certificados", async () => {
    const carmen = await sesion("carmen@demo.test");
    const lucia = await sesion("lucia@demo.test");
    await aprobarCurso(carmen);
    const c = await emitirCertificado(carmen, CURSO_DEMO_SLUG, bd.db, deps);

    expect((await listarMisCertificados(carmen, bd.db)).map((x) => x.id)).toEqual([c.id]);
    expect(await listarMisCertificados(lucia, bd.db)).toEqual([]);
  });

  it("la verificación pública enseña lo mínimo y dice si la firma es válida", async () => {
    const carmen = await sesion("carmen@demo.test");
    await aprobarCurso(carmen);
    const c = await emitirCertificado(carmen, CURSO_DEMO_SLUG, bd.db, deps);

    const publico = await verificarCertificado(c.id, bd.db, deps);
    expect(publico).toEqual({ ...c, valido: true });
    expect(JSON.stringify(publico)).not.toContain("carmen@demo.test");
    expect(JSON.stringify(publico)).not.toContain(carmen.id);
  });

  it("si alguien cambia el certificado en la BBDD, la verificación lo detecta", async () => {
    const carmen = await sesion("carmen@demo.test");
    await aprobarCurso(carmen);
    const c = await emitirCertificado(carmen, CURSO_DEMO_SLUG, bd.db, deps);
    await bd.db.update(certificado).set({ nombre: "Otra Persona" }).where(eq(certificado.id, c.id));

    expect(await verificarCertificado(c.id, bd.db, deps)).toMatchObject({ nombre: "Otra Persona", valido: false });
  });

  it("un código que no existe o que no tiene forma de código: 404", async () => {
    await expect(verificarCertificado("8f3c2a1e-0b4d-4e7a-9c11-2f5e6d7a8b90", bd.db, deps)).rejects.toMatchObject({ codigo: "NO_ENCONTRADO" });
    await expect(verificarCertificado("1", bd.db, deps)).rejects.toMatchObject({ codigo: "NO_ENCONTRADO" });
  });
});
