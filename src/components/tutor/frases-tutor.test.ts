import { describe, expect, it } from "vitest";
import { FRASES_TUTOR, elegirFrase } from "./frases-tutor";

describe("elegirFrase: el saludo del tutor al elegir curso (sin IA)", () => {
  it("elige una frase de la lista según el número al azar", () => {
    expect(elegirFrase(null, () => 0)).toBe(FRASES_TUTOR[0]);
    expect(elegirFrase(null, () => 0.999)).toBe(FRASES_TUTOR.at(-1));
  });

  it("no repite la frase que ya se estaba viendo", () => {
    expect(elegirFrase(FRASES_TUTOR[0], () => 0)).not.toBe(FRASES_TUTOR[0]);
  });
});
