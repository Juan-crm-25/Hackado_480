import { ruta } from "@/server/compartido/http";
import { listarMisCertificados } from "@/server/certificados/servicio";

/** Certificados del usuario de la sesión (nunca los de otro). Se emiten al aprobar el examen final del curso. */
export const GET = ruta({ acceso: "usuario" }, ({ usuario }) => listarMisCertificados(usuario));
