/**
 * Reglas del examen final del curso, sin BBDD ni IA. Se abre al completar todos los módulos y, al aprobarlo, se
 * emite el certificado. Las preguntas salen del banco de examen de cada módulo (ejercicios aprobados, `uso = examen`).
 */

export const PREGUNTAS_EXAMEN = 10;
/** Nota sobre 10 para aprobar el examen y obtener el certificado. */
export const NOTA_APROBADO_EXAMEN = 7;

/**
 * Elige hasta PREGUNTAS_EXAMEN preguntas repartidas por igual entre los módulos (por turnos: una de cada módulo, luego
 * otra de cada uno…), para que el examen recorra todo el curso, y las devuelve en orden aleatorio.
 */
export function elegirPreguntasExamen<T extends { id: string; moduloSlug: string }>(banco: T[], azar: () => number = Math.random): T[] {
  const porModulo = new Map<string, T[]>();
  for (const p of barajar(banco, azar)) porModulo.set(p.moduloSlug, [...(porModulo.get(p.moduloSlug) ?? []), p]);

  const colas = [...porModulo.values()];
  const elegidas: T[] = [];
  while (elegidas.length < PREGUNTAS_EXAMEN && colas.some((c) => c.length > 0)) {
    for (const cola of colas) {
      const siguiente = cola.shift();
      if (siguiente && elegidas.length < PREGUNTAS_EXAMEN) elegidas.push(siguiente);
    }
  }
  return barajar(elegidas, azar);
}

function barajar<T>(lista: T[], azar: () => number): T[] {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}
