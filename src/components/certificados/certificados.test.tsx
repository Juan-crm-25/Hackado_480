import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { fechaCertificado } from "@/lib/formato";
import { ObtenerCertificado } from "./obtener-certificado";
import { TarjetaCertificado } from "./tarjeta-certificado";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const certificado = {
  id: "8f3c2a1e-0b4d-4e7a-9c11-2f5e6d7a8b90",
  nombre: "Carmen López",
  curso: "Desarrollo web",
  emitido: "2026-11-30T10:15:00.000Z",
  firma: "x".repeat(86),
  emisor: "480 Academy" as const,
  algoritmo: "Ed25519" as const,
};

describe("TarjetaCertificado", () => {
  it("dice a quién, de qué curso y cuándo, y que la firma es válida (con texto, no solo color)", () => {
    const html = renderToStaticMarkup(<TarjetaCertificado certificado={{ ...certificado, valido: true }} />);
    expect(html).toContain("Carmen López");
    expect(html).toContain("Desarrollo web");
    expect(html).toContain("30 de noviembre de 2026");
    expect(html).toContain("Firma válida");
    expect(html).toContain(certificado.id);
    expect(html).not.toContain("role=\"alert\"");
  });

  it("si la firma no cuadra, avisa de que no es válido", () => {
    const html = renderToStaticMarkup(<TarjetaCertificado certificado={{ ...certificado, valido: false }} />);
    expect(html).toContain("role=\"alert\"");
    expect(html).toContain("no es válido");
    expect(html).not.toContain("Firma válida");
  });
});

describe("ObtenerCertificado (pantalla del curso)", () => {
  it("si ya lo tiene, enlaza a su certificado", () => {
    const html = renderToStaticMarkup(<ObtenerCertificado curso="desarrollo-web" certificadoId={certificado.id} />);
    expect(html).toContain(`href="/verificar/${certificado.id}"`);
    expect(html).toContain("Ver tu certificado");
    expect(html).not.toContain("<button");
  });

  it("si aún no lo tiene, muestra el botón para obtenerlo", () => {
    const html = renderToStaticMarkup(<ObtenerCertificado curso="desarrollo-web" certificadoId={null} />);
    expect(html).toMatch(/<button[^>]*>.*Obtener tu certificado/);
    expect(html).toContain("Has completado el curso");
  });
});

describe("fechaCertificado", () => {
  it("escribe la fecha en español, en hora de Madrid", () => {
    expect(fechaCertificado("2026-11-30T10:15:00.000Z")).toBe("30 de noviembre de 2026");
    expect(fechaCertificado("2026-11-30T23:30:00.000Z")).toBe("1 de diciembre de 2026");
  });
});
