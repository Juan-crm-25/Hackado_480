import "server-only";
import { z } from "zod";
import { PREGUNTAS_EXAMEN } from "@/lib/examen";

/** POST /api/cursos/:slug/examen: una respuesta por pregunta del examen que se le dio, con su firma. */
export const esquemaEntregaExamen = z.object({
  firma: z.string().min(1).max(200),
  respuestas: z
    .array(
      z.object({
        ejercicioId: z.uuid(),
        respuesta: z.union([z.string().max(4000), z.number().int().min(0).max(20)]),
      }),
    )
    .min(1)
    .max(PREGUNTAS_EXAMEN),
});

export type DatosEntregaExamen = z.output<typeof esquemaEntregaExamen>;
