import { describe, expect, it } from "vitest";
import { animoTest, animoTutor, ultimaRespuesta } from "./animo-tutor";

const base = { escribiendo: false, enviando: false, ultima: null, celebrando: false, sinPreguntas: false } as const;

describe("animoTutor: la cara del tutor según lo que pasa en el chat", () => {
  it("sin nada que hacer, espera (parpadea y mira alrededor)", () => {
    expect(animoTutor(base)).toBe("idle");
  });

  it("mientras el alumno escribe, escucha", () => {
    expect(animoTutor({ ...base, escribiendo: true })).toBe("listening");
  });

  it("mientras espera la respuesta, piensa (aunque el alumno siga escribiendo)", () => {
    expect(animoTutor({ ...base, enviando: true, escribiendo: true })).toBe("thinking");
  });

  it("justo al responder, se alegra un momento", () => {
    expect(animoTutor({ ...base, ultima: "respuesta", celebrando: true })).toBe("happy");
  });

  it("si la pregunta está fuera del temario, se queda confundido", () => {
    expect(animoTutor({ ...base, ultima: "fuera" })).toBe("confused");
  });

  it("si algo falla, pide perdón", () => {
    expect(animoTutor({ ...base, ultima: "error" })).toBe("sorry");
  });

  it("sin preguntas para hoy, le entra el sueño", () => {
    expect(animoTutor({ ...base, sinPreguntas: true })).toBe("drowsy");
  });

  it("escribir de nuevo le despierta del todo: escuchar va antes que el sueño o el error", () => {
    expect(animoTutor({ ...base, escribiendo: true, ultima: "error" })).toBe("listening");
  });
});

describe("ultimaRespuesta", () => {
  it("mira solo el último mensaje del tutor", () => {
    expect(ultimaRespuesta([])).toBeNull();
    expect(ultimaRespuesta([{ rol: "alumno" }])).toBeNull();
    expect(ultimaRespuesta([{ rol: "tutor" }, { rol: "alumno" }])).toBeNull();
    expect(ultimaRespuesta([{ rol: "alumno" }, { rol: "tutor" }])).toBe("respuesta");
    expect(ultimaRespuesta([{ rol: "tutor", fueraDeTemario: true }])).toBe("fuera");
    expect(ultimaRespuesta([{ rol: "tutor", error: true }])).toBe("error");
  });
});

describe("animoTest: la cara del tutor al comprobar un test", () => {
  const base = { comprobando: false, superado: false, fallado: false };

  it("piensa mientras se corrige, se alegra si lo superas y pide ánimo si fallas", () => {
    expect(animoTest({ ...base, comprobando: true })).toBe("thinking");
    expect(animoTest({ ...base, superado: true })).toBe("happy");
    expect(animoTest({ ...base, fallado: true })).toBe("sorry");
    expect(animoTest(base)).toBe("idle");
  });

  it("corregir de nuevo va antes que el resultado anterior", () => {
    expect(animoTest({ comprobando: true, superado: false, fallado: true })).toBe("thinking");
  });
});
