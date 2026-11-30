import { Marca } from "@/components/marca";
import Link from "next/link";
import type { ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { consultarCertificado } from "./destinos";

/**
 * Barra superior. En móvil y tableta: marca centrada y avatar a la derecha (rejilla de tres columnas, la
 * primera vacía, para que la marca quede en el centro real de la pantalla).
 * En web la marca está en la barra lateral, así que solo queda el avatar a la derecha.
 * `usuario` es la zona del usuario (avatar o «Entrar»), que depende de la sesión.
 * En web, a su izquierda, «Consultar certificado» (público); en móvil y tableta está en el menú «Más».
 */
export function BarraSuperior({ usuario }: { usuario: ReactNode }) {
  return (
    <header className="grid h-14 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-2 border-b bg-background px-4 lg:flex lg:justify-end lg:gap-3 lg:px-8">
      <span aria-hidden className="lg:hidden" />
      <Link
        href="/"
        className="inline-flex min-h-11 items-center justify-self-center rounded-sm text-lg font-bold outline-none focus-visible:ring-3 focus-visible:ring-ring lg:hidden"
      >
        <Marca />
      </Link>
      {/* Oculto (display: none) en móvil y tableta, así no ocupa ninguna celda de la rejilla. */}
      <Link href={consultarCertificado.href} className={cn(buttonVariants({ variant: "outline" }), "hidden lg:inline-flex")}>
        <consultarCertificado.icono aria-hidden />
        {consultarCertificado.etiqueta}
      </Link>
      <div className="flex justify-self-end">{usuario}</div>
    </header>
  );
}
