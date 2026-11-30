import { describe, expect, it } from "vitest";
import { codigoDeCertificado } from "./codigo-certificado";

const ID = "4134821c-fe90-468b-a0b5-74a6ba187116";

describe("codigoDeCertificado", () => {
  it("acepta el código tal cual, con espacios alrededor o en mayúsculas", () => {
    expect(codigoDeCertificado(ID)).toBe(ID);
    expect(codigoDeCertificado(`  ${ID.toUpperCase()} `)).toBe(ID);
  });

  it("acepta el enlace de verificación entero (lo que suele pegar quien lo recibe)", () => {
    expect(codigoDeCertificado(`https://480academy.app/verificar/${ID}`)).toBe(ID);
    expect(codigoDeCertificado(`/verificar/${ID}?x=1`)).toBe(ID);
  });

  it("devuelve null si no hay un código válido", () => {
    for (const texto of ["", "   ", "abc", "4134821c-fe90-468b-a0b5", `${ID}0`, null, undefined]) {
      expect(codigoDeCertificado(texto)).toBeNull();
    }
  });
});
