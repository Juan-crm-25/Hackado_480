import { generateKeyPairSync } from "node:crypto";
import { describe, expect, it } from "vitest";
import { cargarClaves, datosFirmados, firmar, generarClavePrivada, verificar, type DatosCertificado } from "./firma";

const datos: DatosCertificado = {
  id: "8f3c2a1e-0b4d-4e7a-9c11-2f5e6d7a8b90",
  nombre: "Carmen López",
  curso: "Desarrollo web con HTML, CSS y JavaScript",
  emitido: "2026-11-30T10:15:00.000Z",
};

describe("firma de los certificados (Ed25519)", () => {
  const claves = cargarClaves(generarClavePrivada());

  it("lo que se firma es un texto fijo con el emisor y los datos, siempre en el mismo orden", () => {
    const texto = datosFirmados(datos);
    expect(JSON.parse(texto)).toEqual({ v: 1, emisor: "480 Academy", ...datos });
    expect(datosFirmados({ emitido: datos.emitido, curso: datos.curso, nombre: datos.nombre, id: datos.id })).toBe(texto);
  });

  it("un certificado firmado se verifica con la clave pública", () => {
    const firma = firmar(datos, claves.privada);
    expect(firma).toMatch(/^[A-Za-z0-9_-]{86}$/); // 64 bytes en base64url
    expect(verificar(datos, firma, claves.publica)).toBe(true);
  });

  it("si se cambia cualquier dato, la firma ya no cuadra", () => {
    const firma = firmar(datos, claves.privada);
    expect(verificar({ ...datos, nombre: "Carmen Lopez" }, firma, claves.publica)).toBe(false);
    expect(verificar({ ...datos, curso: "Otro curso" }, firma, claves.publica)).toBe(false);
    expect(verificar({ ...datos, emitido: "2026-11-29T10:15:00.000Z" }, firma, claves.publica)).toBe(false);
    expect(verificar({ ...datos, id: "00000000-0000-4000-8000-000000000000" }, firma, claves.publica)).toBe(false);
  });

  it("una firma hecha con otra clave privada, o una firma basura, no vale", () => {
    const otra = cargarClaves(generarClavePrivada());
    expect(verificar(datos, firmar(datos, otra.privada), claves.publica)).toBe(false);
    expect(verificar(datos, "no-es-una-firma", claves.publica)).toBe(false);
    expect(verificar(datos, "", claves.publica)).toBe(false);
  });

  it("la clave pública se publica en PEM y la privada se carga desde una línea en base64", () => {
    expect(claves.publicaPem).toMatch(/^-----BEGIN PUBLIC KEY-----\n[\s\S]+\n-----END PUBLIC KEY-----\n$/);
    expect(generarClavePrivada()).toMatch(/^[A-Za-z0-9+/]+=*$/);
  });

  it("sin clave, o con una que no es Ed25519, explica qué falta", () => {
    expect(() => cargarClaves(undefined)).toThrow(/CERTIFICADOS_CLAVE_PRIVADA/);
    expect(() => cargarClaves("esto no es una clave")).toThrow(/CERTIFICADOS_CLAVE_PRIVADA/);
    const rsa = generateKeyPairSync("rsa", { modulusLength: 1024 }).privateKey.export({ format: "der", type: "pkcs8" }).toString("base64");
    expect(() => cargarClaves(rsa)).toThrow(/Ed25519/);
  });
});
