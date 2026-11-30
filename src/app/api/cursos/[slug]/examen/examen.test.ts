import { beforeEach, describe, expect, it, vi } from "vitest";
import { COOKIE_SESION } from "@/server/auth/cookie";
import { usuarioDeToken } from "@/server/auth/servicio";
import { prohibido } from "@/server/compartido/errores";
import { empezarExamen, entregarExamen } from "@/server/examen/servicio";
import { GET, POST } from "./route";

vi.mock("@/server/auth/servicio", () => ({ usuarioDeToken: vi.fn() }));
vi.mock("@/server/examen/servicio", () => ({ empezarExamen: vi.fn(), entregarExamen: vi.fn() }));

const contexto = { params: Promise.resolve({ slug: "desarrollo-web" }) };
const carmen = { id: "u-carmen", nombre: "Carmen López", email: "carmen@demo.test", rol: "alumno" as const, emailVerificado: true };
const URL_EXAMEN = "http://localhost/api/cursos/desarrollo-web/examen";
const ID = "8f3c2a1e-0b4d-4e7a-9c11-2f5e6d7a8b90";

function peticion(metodo: "GET" | "POST", cuerpo?: unknown, conSesion = true) {
  return new Request(URL_EXAMEN, {
    method: metodo,
    headers: { "content-type": "application/json", ...(conSesion ? { cookie: `${COOKIE_SESION}=tok` } : {}) },
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(usuarioDeToken).mockResolvedValue(carmen);
});

describe("/api/cursos/[slug]/examen", () => {
  it("GET da el examen del usuario de la SESIÓN; sin sesión, 401; sin completar el curso, 403", async () => {
    vi.mocked(empezarExamen).mockResolvedValue({ curso: "desarrollo-web", preguntas: [], firma: "f", notaAprobado: 7 });
    expect((await GET(peticion("GET"), contexto)).status).toBe(200);
    expect(empezarExamen).toHaveBeenCalledWith(carmen, "desarrollo-web");
    expect((await GET(peticion("GET", undefined, false), contexto)).status).toBe(401);
    vi.mocked(empezarExamen).mockRejectedValue(prohibido("El examen final se abre cuando completes todos los módulos del curso"));
    expect((await GET(peticion("GET"), contexto)).status).toBe(403);
  });

  it("POST entrega las respuestas con su firma; mal formadas, 400 sin corregir", async () => {
    vi.mocked(entregarExamen).mockResolvedValue({ nota: 8, aprobado: true } as never);
    const cuerpo = { firma: "f", respuestas: [{ ejercicioId: ID, respuesta: 1 }] };
    expect((await POST(peticion("POST", cuerpo), contexto)).status).toBe(200);
    expect(entregarExamen).toHaveBeenCalledWith(carmen, "desarrollo-web", cuerpo);

    vi.mocked(entregarExamen).mockClear();
    expect((await POST(peticion("POST", { firma: "f", respuestas: [] }), contexto)).status).toBe(400);
    expect((await POST(peticion("POST", { respuestas: [{ ejercicioId: ID, respuesta: 1 }] }), contexto)).status).toBe(400);
    expect(entregarExamen).not.toHaveBeenCalled();
  });
});
