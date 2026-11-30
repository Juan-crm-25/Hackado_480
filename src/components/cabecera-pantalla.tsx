import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { enlaceCursoDelAlumno } from "@/lib/enlaces";
import { CURSO_DEMO_SLUG } from "@/lib/usuario-demo";
import { Button } from "@/components/ui/button";

/*
 * Logotipos de LinkedIn, X y WhatsApp (Simple Icons, CC0) en un solo color (`currentColor`), como en
 * `auth/botones-sociales.tsx`: la guía no admite colores hex y en monocromo encajan en claro y oscuro.
 */
const REDES = [
  {
    nombre: "LinkedIn",
    path: "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z",
  },
  {
    nombre: "X",
    path: "M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z",
  },
  {
    nombre: "WhatsApp",
    path: "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z",
  },
];

/**
 * Cabecera de las pantallas de un módulo: enlace para volver al curso del módulo (`cursoSlug`; por defecto, el de la demo)
 * a la izquierda, sección y título
 * centrados y, con `compartir`, botones de «compartir en redes» a la derecha.
 * Móvil (360 px): la flecha y las redes en la primera fila y el título centrado debajo, para que quepa;
 * desde `md:` las tres piezas en una fila, con columnas laterales iguales para que el título quede en el centro.
 */
export function CabeceraPantalla({
  seccion,
  titulo,
  compartir = false,
  volver,
  irA,
  cursoSlug = CURSO_DEMO_SLUG,
}: {
  seccion: string;
  titulo: string;
  /** Curso al que vuelve «Curso» (su panel del alumno). Por defecto, el de la demo. */
  cursoSlug?: string;
  /** Enlace de la izquierda; por defecto, «Curso» al curso `cursoSlug`. */
  volver?: { href: string; texto: string; etiqueta?: string };
  /** Enlace a la derecha (en lugar de las redes), p. ej. «Ir al curso» en el chat del tutor. */
  irA?: { href: string; texto: string };
  /** Botones de LinkedIn, X y WhatsApp. SOLO DECORACIÓN en la demo: `type="button"` sin acción. */
  compartir?: boolean;
}) {
  return (
    <header className="grid grid-cols-2 items-center gap-x-1 gap-y-1 border-b px-2 py-2 md:grid-cols-[1fr_minmax(0,auto)_1fr]">
      <Link
        href={volver?.href ?? enlaceCursoDelAlumno(cursoSlug)}
        aria-label={volver?.etiqueta ?? "Volver al curso"}
        className="inline-flex min-h-11 shrink-0 items-center gap-1 justify-self-start rounded-sm px-2 text-sm font-medium text-muted-foreground transition-colors duration-150 ease-in-out hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        {volver?.texto ?? "Curso"}
      </Link>
      <div className="col-span-2 row-start-2 min-w-0 px-2 text-center md:col-span-1 md:col-start-2 md:row-start-1">
        <p className="text-xs font-semibold text-muted-foreground">{seccion}</p>
        <h1 className="truncate text-xl leading-tight font-bold">{titulo}</h1>
      </div>
      {irA && (
        <Link
          href={irA.href}
          className="col-start-2 row-start-1 inline-flex min-h-11 items-center gap-1 justify-self-end rounded-sm px-2 text-sm font-medium text-muted-foreground transition-colors duration-150 ease-in-out hover:text-foreground md:col-start-3"
        >
          {irA.texto}
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      )}
      {compartir && !irA && (
        <div className="col-start-2 row-start-1 flex justify-self-end md:col-start-3">
          {REDES.map(({ nombre, path }) => (
            <Button
              key={nombre}
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Compartir en ${nombre}`}
              title={`Compartir en ${nombre}`}
              className="text-muted-foreground hover:text-foreground"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" className="size-4" aria-hidden>
                <path d={path} />
              </svg>
            </Button>
          ))}
        </div>
      )}
    </header>
  );
}
