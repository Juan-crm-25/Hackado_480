import "server-only";
import { z } from "zod";

/** GET /api/certificados/:id: el código de verificación (el servicio comprueba su forma y da 404 si no vale). */
export const esquemaParamsCertificado = z.object({ id: z.string().trim().min(1).max(100) });
