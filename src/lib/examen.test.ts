import { describe, expect, it } from "vitest";
import { elegirPreguntasExamen, NOTA_APROBADO_EXAMEN, PREGUNTAS_EXAMEN } from "./examen";

const banco = (modulos: Record<string, number>) =>
  Object.entries(modulos).flatMap(([moduloSlug, n]) => Array.from({ length: n }, (_, i) => ({ id: `${moduloSlug}-${i}`, moduloSlug })));

const porModulo = (preguntas: { moduloSlug: string }[]) =>
  preguntas.reduce<Record<string, number>>((acc, p) => ({ ...acc, [p.moduloSlug]: (acc[p.moduloSlug] ?? 0) + 1 }), {});

describe("examen final del curso", () => {
  it("se aprueba con un 7 y tiene 10 preguntas como mucho", () => {
    expect(NOTA_APROBADO_EXAMEN).toBe(7);
    expect(PREGUNTAS_EXAMEN).toBe(10);
  });

  it("reparte las preguntas entre todos los módulos (ninguno se queda sin ellas)", () => {
    const elegidas = elegirPreguntasExamen(banco({ m1: 3, m2: 3, m3: 3, m4: 3 }));
    expect(elegidas).toHaveLength(10);
    const cuenta = porModulo(elegidas);
    expect(Object.keys(cuenta).sort()).toEqual(["m1", "m2", "m3", "m4"]);
    for (const n of Object.values(cuenta)) expect(n).toBeGreaterThanOrEqual(2);
    expect(new Set(elegidas.map((p) => p.id)).size).toBe(10);
  });

  it("con menos preguntas que el máximo, salen todas; sin banco, ninguna", () => {
    expect(elegirPreguntasExamen(banco({ m1: 2, m2: 3 }))).toHaveLength(5);
    expect(elegirPreguntasExamen([])).toEqual([]);
  });

  it("el orden cambia con el azar, pero el reparto no", () => {
    const b = banco({ m1: 3, m2: 3, m3: 3, m4: 3 });
    const a = elegirPreguntasExamen(b, () => 0.1).map((p) => p.id);
    const c = elegirPreguntasExamen(b, () => 0.9).map((p) => p.id);
    expect(a).not.toEqual(c);
    expect(Object.values(porModulo(elegirPreguntasExamen(b, () => 0.9))).every((n) => n >= 2)).toBe(true);
  });
});
