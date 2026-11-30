import { beforeEach, describe, expect, it, vi } from "vitest";
import { COOKIE_SESION } from "@/server/auth/cookie";
import { usuarioDeToken } from "@/server/auth/servicio";
import { noEncontrado, prohibido } from "@/server/compartido/errores";
import { emitirCertificado, listarMisCertificados, verificarCertificado } from "@/server/certificados/servicio";
import { GET as listar, POST as emitir } from "./route";
import { GET as verificar } from "./[id]/route";
import { GET as clavePublica } from "./clave-publica/route";

vi.mock("@/server/auth/servicio", () => ({ usuarioDeToken: vi.fn() }));
vi.mock("@/server/certificados/servicio", () => ({
  emitirCertificado: vi.fn(),
  listarMisCertificados: vi.fn(),
  verificarCertificado: vi.fn(),
}));
vi.mock("@/server/certificados/firma", () => ({
  EMISOR: "480 Academy",
  clavesDelServidor: () => ({ publicaPem: "-----BEGIN PUBLIC KEY-----\nAAA\n-----END PUBLIC KEY-----\n" }),
}));

const carmen = { id: "u-carmen", nombre: "Carmen López", email: "carmen@demo.test", rol: "alumno" as const, emailVerificado: true };
const sinParams = { params: Promise.resolve({}) };
const cabeceras = (conSesion = true) => ({ "content-type": "application/json", ...(conSesion ? { cookie: `${COOKIE_SESION}=tok` } : {}) });
const URL_BASE = "http://localhost/api/certificados";

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(usuarioDeToken).mockResolvedValue(carmen);
});

describe("/api/certificados", () => {
  it("GET lista los certificados del usuario de la SESIÓN; sin sesión, 401", async () => {
    vi.mocked(listarMisCertificados).mockResolvedValue([]);
    expect((await listar(new Request(URL_BASE, { headers: cabeceras() }), sinParams)).status).toBe(200);
    expect(listarMisCertificados).toHaveBeenCalledWith(carmen);
    expect((await listar(new Request(URL_BASE, { headers: cabeceras(false) }), sinParams)).status).toBe(401);
  });

  it("POST emite el certificado del curso para el usuario de la SESIÓN", async () => {
    vi.mocked(emitirCertificado).mockResolvedValue({ id: "c1" } as never);
    const res = await emitir(new Request(URL_BASE, { method: "POST", headers: cabeceras(), body: JSON.stringify({ curso: "desarrollo-web" }) }), sinParams);
    expect(res.status).toBe(200);
    expect(emitirCertificado).toHaveBeenCalledWith(carmen, "desarrollo-web");
  });

  it("POST sin curso: 400; sin completar el curso: 403; sin sesión: 401", async () => {
    const post = (cuerpo: unknown, conSesion = true) =>
      emitir(new Request(URL_BASE, { method: "POST", headers: cabeceras(conSesion), body: JSON.stringify(cuerpo) }), sinParams);
    expect((await post({})).status).toBe(400);
    expect((await post({ curso: "desarrollo-web" }, false)).status).toBe(401);
    vi.mocked(emitirCertificado).mockRejectedValue(prohibido("Todavía no has completado todos los módulos del curso"));
    expect((await post({ curso: "desarrollo-web" })).status).toBe(403);
  });
});

describe("/api/certificados/[id] (público)", () => {
  it("verifica sin sesión; un código que no existe: 404", async () => {
    vi.mocked(usuarioDeToken).mockResolvedValue(null);
    vi.mocked(verificarCertificado).mockResolvedValue({ id: "c1", valido: true } as never);
    const res = await verificar(new Request(`${URL_BASE}/c1`), { params: Promise.resolve({ id: "c1" }) });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ valido: true });
    expect(verificarCertificado).toHaveBeenCalledWith("c1");

    vi.mocked(verificarCertificado).mockRejectedValue(noEncontrado());
    expect((await verificar(new Request(`${URL_BASE}/x`), { params: Promise.resolve({ id: "x" }) })).status).toBe(404);
  });
});

describe("/api/certificados/clave-publica (público)", () => {
  it("publica la clave pública para que cualquiera pueda comprobar las firmas", async () => {
    vi.mocked(usuarioDeToken).mockResolvedValue(null);
    const res = await clavePublica(new Request(`${URL_BASE}/clave-publica`), sinParams);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      emisor: "480 Academy",
      algoritmo: "Ed25519",
      clavePublica: "-----BEGIN PUBLIC KEY-----\nAAA\n-----END PUBLIC KEY-----\n",
    });
  });
});
