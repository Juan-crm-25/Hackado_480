import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { EjercicioPublico, ExamenCurso, ResultadoExamen } from "@/lib/types";
import { mensajeExamen, PantallaExamen, ResultadoDelExamen } from "./pantalla-examen";

vi.mock("@/components/tutor/avatar-marca", () => ({ AvatarMarca: () => null }));

const pregunta: EjercicioPublico = {
  id: "p1",
  moduloId: "m2-css",
  conceptoId: "css-caja",
  tipo: "test",
  enunciado: "¿Qué gana?",
  opciones: ["a", "b"],
  referencia: { videoId: "v04", segundo: 60 },
};
const examen: ExamenCurso = { curso: "desarrollo-web", preguntas: [pregunta], firma: "f", notaAprobado: 7 };
const resultado = (aprobado: boolean): ResultadoExamen => ({
  nota: aprobado ? 8 : 4,
  aprobado,
  notaAprobado: 7,
  mejorNota: aprobado ? 8 : 4,
  resultados: [{ ejercicioId: "p1", correcto: aprobado, puntuacion: aprobado ? 1 : 0, feedback: "F", revisionHumana: false }],
  certificadoId: aprobado ? "8f3c2a1e-0b4d-4e7a-9c11-2f5e6d7a8b90" : null,
});

describe("PantallaExamen", () => {
  it("al entrar explica el examen (se aprueba con un 7 y da el certificado) y ofrece empezarlo", () => {
    const html = renderToStaticMarkup(<PantallaExamen curso="desarrollo-web" videos={[]} />);
    expect(html).toContain("Examen final");
    expect(html).toContain("Se aprueba con un 7");
    expect(html).toContain("certificado");
    expect(html).toMatch(/<button[^>]*>Empezar el examen/);
  });
});

describe("ResultadoDelExamen", () => {
  it("si aprueba, enlaza a su certificado", () => {
    const html = renderToStaticMarkup(
      <ResultadoDelExamen examen={examen} respuestas={{ p1: 1 }} resultado={resultado(true)} videos={[]} onRepetir={() => {}} />,
    );
    expect(html).toContain("Aprobado");
    expect(html).toContain(`href="/verificar/8f3c2a1e-0b4d-4e7a-9c11-2f5e6d7a8b90"`);
    expect(html).toContain("Ver tu certificado");
  });

  it("si suspende, puede repetirlo enseguida y no hay certificado", () => {
    const html = renderToStaticMarkup(
      <ResultadoDelExamen examen={examen} respuestas={{ p1: 0 }} resultado={resultado(false)} videos={[]} onRepetir={() => {}} />,
    );
    expect(html).toContain("Suspendido");
    expect(html).toMatch(/<button[^>]*>.*Repetir el examen/);
    expect(html).not.toContain("/verificar/");
  });

  it("el mensaje bajo la nota", () => {
    expect(mensajeExamen(resultado(true))).toMatch(/certificado/);
    expect(mensajeExamen(resultado(false))).toMatch(/Necesitas un 7/);
  });
});
