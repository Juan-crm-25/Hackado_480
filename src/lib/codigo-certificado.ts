/**
 * Código de verificación de un certificado (un UUID) a partir de lo que escribe o pega quien lo consulta: el código
 * solo o el enlace /verificar/<código> entero. En minúsculas. null si no hay un código válido.
 */
const UUID = /(?:^|[^0-9a-f])([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?![0-9a-f])/i;

export function codigoDeCertificado(texto: string | null | undefined): string | null {
  const coincide = (texto ?? "").trim().match(UUID);
  return coincide ? coincide[1].toLowerCase() : null;
}
