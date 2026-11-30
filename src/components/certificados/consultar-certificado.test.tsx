import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ConsultarCertificado } from "./consultar-certificado";

describe("ConsultarCertificado", () => {
  it("es un formulario GET a /verificar con un campo «codigo» etiquetado (funciona sin JavaScript)", () => {
    const html = renderToStaticMarkup(<ConsultarCertificado />);
    expect(html).toMatch(/<form[^>]*action="\/verificar"[^>]*method="get"|<form[^>]*method="get"[^>]*action="\/verificar"/);
    const input = html.match(/<input[^>]*name="codigo"[^>]*>/)?.[0] ?? "";
    expect(input).toContain("required");
    const id = input.match(/id="([^"]+)"/)?.[1];
    expect(html).toContain(`for="${id}"`);
    expect(html).toContain("Consultar");
    expect(html).not.toContain('role="alert"');
  });

  it("con un código no válido lo conserva en el campo y avisa con un mensaje accesible", () => {
    const html = renderToStaticMarkup(<ConsultarCertificado codigo="abc" error />);
    expect(html).toMatch(/<input[^>]*value="abc"/);
    expect(html).toMatch(/<input[^>]*aria-invalid="true"/);
    expect(html).toMatch(/role="alert"[^>]*>[^<]*código/);
  });
});
