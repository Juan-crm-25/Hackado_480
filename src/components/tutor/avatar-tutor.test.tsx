import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AvatarTutor } from "./avatar-tutor";

const pinta = (props: Partial<Parameters<typeof AvatarTutor>[0]> = {}) =>
  renderToStaticMarkup(<AvatarTutor escribiendo={false} enviando={false} mensajes={[]} sinPreguntas={false} {...props} />);

describe("AvatarTutor", () => {
  it("presenta al tutor con su estado en texto (no solo con la animación)", () => {
    const html = pinta();
    expect(html).toContain("Tu tutor");
    expect(html).toContain("Listo para ayudarte");
  });

  it("el avatar tiene un nombre accesible que dice cómo está", () => {
    expect(pinta({ enviando: true })).toMatch(/aria-label="Tu tutor: Pensando…"/);
  });

  it("usa los colores de la marca (tokens): cuerpo verde y ojos carbón, por encima del color de la librería", () => {
    const html = pinta();
    expect(html).toContain("[&amp;_.aa-body]:bg-brand!");
    expect(html).toContain("[&amp;_.aa-eye]:bg-surface-dark!");
  });

  it("cambia de cara con lo que pasa: escucha mientras el alumno escribe y se confunde fuera del temario", () => {
    expect(pinta({ escribiendo: true })).toContain("Te escucho");
    expect(pinta({ mensajes: [{ rol: "tutor", fueraDeTemario: true }] })).toContain("Eso no está en este módulo");
  });
});
