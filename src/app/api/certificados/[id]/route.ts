import { ruta } from "@/server/compartido/http";
import { esquemaParamsCertificado } from "@/server/certificados/esquemas";
import { verificarCertificado } from "@/server/certificados/servicio";

/** Verificación PÚBLICA de un certificado por su código: los datos firmados, la firma y si es válida. */
export const GET = ruta({ acceso: "publico", params: esquemaParamsCertificado }, ({ params }) => verificarCertificado(params.id));
