import { ruta } from "@/server/compartido/http";
import { esquemaEmitirCertificado } from "@/server/certificados/esquemas";
import { emitirCertificado, listarMisCertificados } from "@/server/certificados/servicio";

/** Certificados del usuario de la sesión (nunca los de otro). */
export const GET = ruta({ acceso: "usuario" }, ({ usuario }) => listarMisCertificados(usuario));

/** Emite el certificado del curso si el usuario de la sesión lo ha completado (403 si no). Si ya lo tiene, el mismo. */
export const POST = ruta({ acceso: "usuario", cuerpo: esquemaEmitirCertificado }, ({ usuario, cuerpo }) =>
  emitirCertificado(usuario, cuerpo.curso),
);
