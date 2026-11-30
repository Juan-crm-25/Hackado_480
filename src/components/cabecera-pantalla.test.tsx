import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CabeceraPantalla } from "./cabecera-pantalla";

describe("CabeceraPantalla", () => {
  it("el enlace «Curso» vuelve al curso del alumno, no a la página pública ni a la lista", () => {
    const html = renderToStaticMarkup(<CabeceraPantalla seccion="Módulo" titulo="CSS" />);
    expect(html).toContain('href="/dashboard/desarrollo-web"');
    expect(html).not.toContain('href="/"');
  });

  it("con «cursoSlug», «Curso» vuelve a ESE curso (p. ej. desde un módulo o un test de matemáticas)", () => {
    const html = renderToStaticMarkup(<CabeceraPantalla seccion="Test del módulo" titulo="Sumas y restas" cursoSlug="matematicas-basicas" />);
    expect(html).toContain('href="/dashboard/matematicas-basicas"');
    expect(html).not.toContain("desarrollo-web");
  });

  it("el título va centrado, en su propio bloque y no pegado a la flecha", () => {
    const html = renderToStaticMarkup(<CabeceraPantalla seccion="Módulo" titulo="CSS" />);
    expect(html).toMatch(/<div class="[^"]*text-center[^"]*"><p[^>]*>Módulo<\/p><h1[^>]*>CSS<\/h1><\/div>/);
  });

  it("sin la prop «compartir» no hay botones de redes", () => {
    const html = renderToStaticMarkup(<CabeceraPantalla seccion="Módulo" titulo="CSS" />);
    expect(html).not.toContain("Compartir en");
    expect(html).not.toContain("<button");
  });

  it("con «compartir» muestra LinkedIn, X y WhatsApp como botones sin acción", () => {
    const html = renderToStaticMarkup(<CabeceraPantalla seccion="Módulo" titulo="CSS" compartir />);
    for (const red of ["LinkedIn", "X", "WhatsApp"]) {
      expect(html).toMatch(new RegExp(`<button[^>]*type="button"[^>]*aria-label="Compartir en ${red}"`));
    }
    expect(html.match(/<button/g)).toHaveLength(3);
    expect(html).not.toContain("<a href=\"https");
  });

  it("se puede cambiar el enlace de volver y añadir uno a la derecha (chat del tutor: Atrás e Ir al curso)", () => {
    const html = renderToStaticMarkup(
      <CabeceraPantalla
        seccion="Tutor del módulo"
        titulo="CSS"
        volver={{ href: "/tutor?curso=desarrollo-web", texto: "Atrás", etiqueta: "Volver a elegir módulo" }}
        irA={{ href: "/dashboard/desarrollo-web", texto: "Ir al curso" }}
      />,
    );
    expect(html).toMatch(/<a[^>]*href="\/tutor\?curso=desarrollo-web"[^>]*>.*Atrás<\/a>/);
    expect(html).toMatch(/<a[^>]*href="\/dashboard\/desarrollo-web"[^>]*>Ir al curso<svg.*?<\/a>/);
    expect(html).not.toContain(">Curso<");
  });
});
