import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BurbujaMensaje, ChatTutor, DudasConTutor } from "./chat-tutor";

describe("BurbujaMensaje", () => {
  it("marca con texto, no solo con color, la respuesta fuera del temario", () => {
    const html = renderToStaticMarkup(
      <BurbujaMensaje mensaje={{ rol: "tutor", texto: "Eso no está en el módulo.", fueraDeTemario: true }} videos={[]} />,
    );
    expect(html).toContain("Fuera del temario");
  });

  it("no añade la marca a una respuesta normal", () => {
    const html = renderToStaticMarkup(<BurbujaMensaje mensaje={{ rol: "tutor", texto: "Hola" }} videos={[]} />);
    expect(html).not.toContain("Fuera del temario");
  });
});

describe("tutor humano (H9) en el chat", () => {
  const respuesta = { rol: "tutor" as const, texto: "Por la especificidad", preguntaId: "p1" };

  it("debajo de una respuesta del tutor IA ofrece pasar la duda a un tutor humano", () => {
    const html = renderToStaticMarkup(<BurbujaMensaje mensaje={respuesta} videos={[]} onPasarATutor={() => {}} />);
    expect(html).toContain("¿No te sirve? Pregunta a tu profesor");
  });

  it("no lo ofrece en los errores ni si la pregunta no se guardó", () => {
    expect(renderToStaticMarkup(<BurbujaMensaje mensaje={{ rol: "tutor", texto: "Hola" }} videos={[]} onPasarATutor={() => {}} />)).not.toContain(
      "Pregunta a tu profesor",
    );
    expect(
      renderToStaticMarkup(<BurbujaMensaje mensaje={{ ...respuesta, error: true }} videos={[]} onPasarATutor={() => {}} />),
    ).not.toContain("Pregunta a tu profesor");
  });

  it("una vez enviada, lo confirma en vez del botón", () => {
    const html = renderToStaticMarkup(<BurbujaMensaje mensaje={{ ...respuesta, pasada: "enviada" }} videos={[]} onPasarATutor={() => {}} />);
    expect(html).toContain("Enviada a tu profesor");
    expect(html).not.toContain("¿No te sirve?");
  });

  it("lista las dudas pasadas con su estado en texto y la respuesta del profesor", () => {
    const html = renderToStaticMarkup(
      <DudasConTutor
        dudas={[
          { id: "d1", preguntaId: "p1", pregunta: "¿Un id gana?", moduloId: "m2-css", creada: "2026-11-26T10:00:00Z", estado: "respondida", respuesta: "Sí, siempre.", respondida: "2026-11-26T11:00:00Z" },
          { id: "d2", preguntaId: "p2", pregunta: "¿Y !important?", moduloId: "m2-css", creada: "2026-11-26T12:00:00Z", estado: "pendiente" },
        ]}
      />,
    );
    expect(html).toContain("Tus preguntas a tu profesor");
    expect(html).toContain("Respondido por tu profesor");
    expect(html).toContain("Sí, siempre.");
    expect(html).toContain("Pendiente");
  });

  it("sin dudas pasadas no pinta nada", () => {
    expect(renderToStaticMarkup(<DudasConTutor dudas={[]} />)).toBe("");
  });
});

describe("formato de las respuestas del tutor", () => {
  it("las negritas y las listas en markdown se ven con formato, sin asteriscos", () => {
    const html = renderToStaticMarkup(
      <BurbujaMensaje mensaje={{ rol: "tutor", texto: "El **ID** gana.\n- `#id`: 100\n- `.clase`: 10" }} videos={[]} />,
    );
    expect(html).toContain("<strong>ID</strong>");
    expect(html).not.toContain("**");
    expect(html).toMatch(/<ul[^>]*><li><code/);
  });
});

describe("ChatTutor", () => {
  it("arriba del chat está el avatar animado del tutor, con su estado en texto", () => {
    const html = renderToStaticMarkup(<ChatTutor moduloId="m2-css" videos={[]} sugerencias={[]} />);
    expect(html).toMatch(/role="img"[^>]*aria-label="Tu tutor: Listo para ayudarte"|aria-label="Tu tutor: Listo para ayudarte"[^>]*role="img"/);
    expect(html.indexOf("Tu tutor")).toBeLessThan(html.indexOf("Conversación con el tutor"));
  });

  it("el botón Enviar va en la misma fila que la caja de texto: el contador de preguntas no lo descoloca", () => {
    const html = renderToStaticMarkup(<ChatTutor moduloId="m2-css" videos={[]} sugerencias={[]} />);
    expect(html).toMatch(/<\/textarea><button[^>]*type="submit"/);
  });
});

