import { pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { curso } from "./catalogo";
import { id } from "./columnas";
import { usuario } from "./usuarios";

/**
 * Certificado de curso completado, firmado por 480 Academy con su clave privada (Ed25519).
 * - `id` es aleatorio (UUID v4) y hace de código de verificación: la página pública /verificar/<id> solo la
 *   abre quien tenga el enlace. Nunca hay listados ni búsquedas públicas de certificados.
 * - `nombre`, `curso` y `emitido` son lo que se firma, copiado al emitirlo: si el alumno cambia de nombre o el curso
 *   de título, el certificado sigue siendo el mismo y su firma sigue cuadrando.
 * - Uno por alumno y curso. La firma la pone el código (src/server/certificados); la IA no interviene.
 */
export const certificado = pgTable(
  "certificado",
  {
    id: id(),
    usuarioId: uuid("usuario_id")
      .notNull()
      .references(() => usuario.id, { onDelete: "cascade" }),
    cursoId: uuid("curso_id")
      .notNull()
      .references(() => curso.id, { onDelete: "cascade" }),
    /** Nombre del alumno al emitirlo. */
    nombre: text("nombre").notNull(),
    /** Título del curso al emitirlo. */
    curso: text("curso").notNull(),
    emitido: timestamp("emitido", { withTimezone: true, precision: 3 }).notNull(),
    /** Firma Ed25519 de los datos del certificado, en base64url. */
    firma: text("firma").notNull(),
  },
  // El índice único también sirve para buscar los certificados de un alumno (empieza por usuario_id).
  (t) => [unique("certificado_usuario_curso_unique").on(t.usuarioId, t.cursoId)],
);

export type Certificado = typeof certificado.$inferSelect;
export type NuevoCertificado = typeof certificado.$inferInsert;
