import "server-only";
import { createPrivateKey, createPublicKey, generateKeyPairSync, sign, verify, type KeyObject } from "node:crypto";

/**
 * Firma digital de los certificados con Ed25519 (incluido en Node, sin librerías).
 * 480 Academy FIRMA con su clave privada, que solo está en el servidor (variable CERTIFICADOS_CLAVE_PRIVADA);
 * cualquiera VERIFICA con la clave pública, que se publica en /api/certificados/clave-publica.
 * El certificado no se cifra: se lee tal cual y lleva la firma. Si cambia una letra, la firma deja de cuadrar.
 */

export const EMISOR = "480 Academy";

/** Lo que dice el certificado y se firma. */
export type DatosCertificado = { id: string; nombre: string; curso: string; emitido: string };

export type Claves = { privada: KeyObject; publica: KeyObject; publicaPem: string };

/** El texto exacto que se firma: JSON con las claves siempre en el mismo orden y la versión del formato. */
export function datosFirmados({ id, nombre, curso, emitido }: DatosCertificado): string {
  return JSON.stringify({ v: 1, emisor: EMISOR, id, nombre, curso, emitido });
}

/** Firma en base64url (64 bytes). */
export function firmar(datos: DatosCertificado, privada: KeyObject): string {
  return sign(null, Buffer.from(datosFirmados(datos)), privada).toString("base64url");
}

/** ¿Es la firma de estos datos con la clave privada de 480 Academy? Nunca lanza: una firma rota es «no». */
export function verificar(datos: DatosCertificado, firma: string, publica: KeyObject): boolean {
  try {
    const bytes = Buffer.from(firma, "base64url");
    if (bytes.length !== 64) return false;
    return verify(null, Buffer.from(datosFirmados(datos)), publica, bytes);
  } catch {
    return false;
  }
}

/** Una clave privada nueva en una sola línea (PKCS#8 en base64), lista para la variable de entorno. */
export function generarClavePrivada(): string {
  return generateKeyPairSync("ed25519").privateKey.export({ format: "der", type: "pkcs8" }).toString("base64");
}

/** Carga la clave privada (base64 de PKCS#8) y saca de ella la pública. */
export function cargarClaves(base64: string | undefined): Claves {
  if (!base64?.trim()) {
    throw new Error("Falta CERTIFICADOS_CLAVE_PRIVADA en el entorno. Genera una con `npm run certificados:clave`.");
  }
  let privada: KeyObject;
  try {
    privada = createPrivateKey({ key: Buffer.from(base64.trim(), "base64"), format: "der", type: "pkcs8" });
  } catch {
    throw new Error("CERTIFICADOS_CLAVE_PRIVADA no es una clave válida. Genera una con `npm run certificados:clave`.");
  }
  if (privada.asymmetricKeyType !== "ed25519") {
    throw new Error("CERTIFICADOS_CLAVE_PRIVADA tiene que ser una clave Ed25519. Genera una con `npm run certificados:clave`.");
  }
  const publica = createPublicKey(privada);
  return { privada, publica, publicaPem: publica.export({ format: "pem", type: "spki" }).toString() };
}

let clavesDelEntorno: Claves | undefined;

/** Las claves de CERTIFICADOS_CLAVE_PRIVADA, cargadas una vez. Lanza si falta: sin clave no se emite ni verifica nada. */
export function clavesDelServidor(): Claves {
  clavesDelEntorno ??= cargarClaves(process.env.CERTIFICADOS_CLAVE_PRIVADA);
  return clavesDelEntorno;
}
