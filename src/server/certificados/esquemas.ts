import "server-only";
import { z } from "zod";

/** POST /api/certificados: el curso (slug) del que se pide el certificado. El alumno sale de la sesión. */
export const esquemaEmitirCertificado = z.object({ curso: z.string().trim().min(1).max(100) });

/** GET /api/certificados/:id: el código de verificación (el servicio comprueba su forma y da 404 si no vale). */
export const esquemaParamsCertificado = z.object({ id: z.string().trim().min(1).max(100) });
