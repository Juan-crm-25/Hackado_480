import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AvatarMarca, IconoTutor } from "./avatar-marca";

describe("AvatarMarca", () => {
  it("usa los colores de la marca (tokens) y la cara pedida", () => {
    const html = renderToStaticMarkup(<AvatarMarca mood="happy" size={40} label="Tu tutor" />);
    expect(html).toContain("[&amp;_.aa-body]:bg-brand!");
    expect(html).toContain("[&amp;_.aa-eye]:bg-surface-dark!");
    expect(html).toContain("aa-happy");
    expect(html).toContain('aria-label="Tu tutor"');
  });
});

describe("IconoTutor", () => {
  it("es el avatar en pequeño y decorativo (la etiqueta del destino ya lo nombra)", () => {
    const html = renderToStaticMarkup(<IconoTutor className="size-5" aria-hidden />);
    expect(html).toContain("aa-idle");
    expect(html).not.toContain("aria-label");
    expect(html).toContain("size-5");
  });
});
