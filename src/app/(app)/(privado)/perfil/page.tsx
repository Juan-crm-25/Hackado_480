import { Award } from "lucide-react";
import Link from "next/link";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { iniciales } from "@/components/navegacion/avatar-usuario";
import { Suspense } from "react";
import { EstadoCargando, EstadoError, EstadoVacio } from "@/components/estado";
import { BarraPremios } from "@/components/premios/barra-premios";
import { fechaCertificado } from "@/lib/formato";
import type { UsuarioSesion } from "@/server/auth/roles";
import { requerirUsuarioActual } from "@/server/auth/usuario-actual";
import { listarMisCertificados, type CertificadoFirmado } from "@/server/certificados/servicio";
import { obtenerSaldoPremios, type SaldoPremios } from "@/server/recompensas/servicio";

/** Perfil del usuario de la sesión. De momento solo lectura. */
export default function Perfil() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-6 md:max-w-3xl lg:max-w-5xl lg:px-8">
      <h1 className="text-2xl leading-tight font-bold">Tu perfil</h1>
      <Suspense fallback={<EstadoCargando texto="Cargando tu perfil…" />}>
        <DatosPerfil />
      </Suspense>
    </main>
  );
}

async function DatosPerfil() {
  const usuario = await requerirUsuarioActual();
  const [saldo, certificados] = await Promise.all([leerSaldo(usuario.id), leerCertificados(usuario)]);

  return (
    <>
      <Card className="max-w-xl">
        <CardContent className="flex items-center gap-4">
          <Avatar className="size-16" aria-hidden>
            <AvatarFallback className="bg-accent text-xl font-bold text-accent-foreground">
              {iniciales(usuario.nombre)}
            </AvatarFallback>
          </Avatar>
          <div className="flex min-w-0 flex-col">
            <p className="text-xl font-bold">{usuario.nombre}</p>
            <p className="truncate text-sm text-muted-foreground">{usuario.email}</p>
          </div>
        </CardContent>
      </Card>

      {/* Puntos y premios en un solo cajón: el total, de dónde sale y la barra de canje. */}
      {saldo ? (
        <BarraPremios saldoInicial={saldo} />
      ) : (
        <EstadoError className="max-w-xl">No se han podido cargar tus puntos ni tus premios.</EstadoError>
      )}

      <section aria-labelledby="certificados" className="flex max-w-xl flex-col gap-3">
        <h2 id="certificados" className="text-xl font-bold">
          Tus certificados
        </h2>
        {certificados === null ? (
          <EstadoError>No se han podido cargar tus certificados.</EstadoError>
        ) : certificados.length === 0 ? (
          <EstadoVacio>Cuando completes todos los módulos de un curso, podrás obtener aquí su certificado.</EstadoVacio>
        ) : (
          <ul className="flex flex-col gap-2">
            {certificados.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/verificar/${c.id}`}
                  className="flex min-h-11 items-center gap-3 rounded-lg border p-3 transition-colors duration-150 ease-in-out hover:bg-muted"
                >
                  <Award className="size-5 shrink-0" aria-hidden />
                  <span className="flex min-w-0 flex-col">
                    <span className="font-medium">{c.curso}</span>
                    <span className="text-sm text-muted-foreground">Emitido el {fechaCertificado(c.emitido)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="max-w-prose text-sm text-muted-foreground">Pronto podrás editar tu perfil.</p>
    </>
  );
}

/** Saldo de puntos de los premios (foro + demo − canjes); si la BBDD falla, el perfil se sigue viendo con el aviso. */
async function leerSaldo(usuarioId: string): Promise<SaldoPremios | null> {
  try {
    return await obtenerSaldoPremios(usuarioId);
  } catch (error) {
    console.error("[perfil] No se pudo leer el saldo de los premios:", error);
    return null;
  }
}

/** Certificados del usuario; si la BBDD falla, el perfil se sigue viendo con el aviso. */
async function leerCertificados(usuario: UsuarioSesion): Promise<CertificadoFirmado[] | null> {
  try {
    return await listarMisCertificados(usuario);
  } catch (error) {
    console.error("[perfil] No se pudieron leer los certificados:", error);
    return null;
  }
}
