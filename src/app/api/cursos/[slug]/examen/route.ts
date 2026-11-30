import { ruta } from "@/server/compartido/http";
import { esquemaEntregaExamen } from "@/server/examen/esquemas";
import { empezarExamen, entregarExamen } from "@/server/examen/servicio";
import { esquemaParamsCurso } from "@/server/matriculas/esquemas";

/** El examen final del curso: hasta 10 preguntas de todos los módulos. Solo si ha completado todos los módulos (403). */
export const GET = ruta({ acceso: "usuario", params: esquemaParamsCurso }, ({ usuario, params }) => empezarExamen(usuario, params.slug));

/** Corrige el examen y, si aprueba (7 o más), emite el certificado firmado. */
export const POST = ruta({ acceso: "usuario", params: esquemaParamsCurso, cuerpo: esquemaEntregaExamen }, ({ usuario, params, cuerpo }) =>
  entregarExamen(usuario, params.slug, cuerpo),
);
