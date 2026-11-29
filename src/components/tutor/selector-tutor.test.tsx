import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SelectorTutor } from "./selector-tutor";

const cursos = [
  { slug: "desarrollo-web", titulo: "Desarrollo web", bannerUrl: "https://img.test/web.png" },
  { slug: "python-desde-cero", titulo: "Python desde cero", bannerUrl: null },
];
const modulos = [
  { id: "m1-html", titulo: "HTML", descripcion: "Estructura" },
  { id: "m2-css", titulo: "CSS", descripcion: "Estilo" },
];
const pinta = (inicial: string | null) =>
  renderToStaticMarkup(<SelectorTutor cursos={cursos} cursoConTutor="desarrollo-web" modulos={modulos} inicial={inicial} />);

describe("SelectorTutor", () => {
  it("enseña todos los cursos del alumno con su color normal; solo se puede pulsar el que tiene tutor", () => {
    const html = pinta(null);
    expect(html).toContain("Desarrollo web");
    expect(html).toContain("Python desde cero");
    expect(html.match(/<button/g)).toHaveLength(1);
    expect(html).toMatch(/<button[^>]*aria-pressed="false"[^>]*>/);
    expect(html).not.toContain("grayscale");
    expect(html).not.toContain("disponible");
  });

  it("sin elegir curso no salen los módulos ni el avatar", () => {
    const html = pinta(null);
    expect(html).not.toContain("/modulos/");
    expect(html).not.toContain("aa-");
  });

  it("elegido el curso: los demás se apagan, el avatar pregunta y salen sus módulos hacia el chat", () => {
    const html = pinta("desarrollo-web");
    expect(html).toMatch(/<button[^>]*aria-pressed="true"[^>]*>/);
    expect(html.match(/grayscale/g)).toHaveLength(1);
    expect(html).toContain("aa-happy");
    expect(html).toContain('href="/modulos/m1-html/tutor"');
    expect(html).toContain('href="/modulos/m2-css/tutor"');
  });

  it("un curso preelegido que no tiene tutor no abre nada", () => {
    expect(pinta("python-desde-cero")).not.toContain("/modulos/");
  });
});
