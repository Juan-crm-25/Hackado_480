import { Award, GraduationCap } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

/**
 * Aviso de la pantalla del curso cuando el alumno ha completado todos los módulos: el enlace al examen final o, si ya
 * lo ha aprobado, a su certificado firmado. El certificado solo se obtiene aprobando el examen (con un 7).
 */
export function ExamenFinal({ curso, certificadoId }: { curso: string; certificadoId: string | null }) {
  const aprobado = certificadoId !== null;
  const Icono = aprobado ? Award : GraduationCap;
  return (
    <section aria-labelledby="examen-final" className="flex flex-col gap-4 rounded-lg border p-5 md:flex-row md:items-center md:justify-between">
      <div className="flex min-w-0 flex-col gap-1">
        <h2 id="examen-final" className="flex items-center gap-2 text-lg font-bold">
          <Icono className="size-5" aria-hidden />
          {aprobado ? "Has aprobado el examen final" : "Examen final disponible"}
        </h2>
        <p className="text-sm text-muted-foreground">
          {aprobado
            ? "Tu certificado lleva la firma digital de 480 Academy: cualquiera puede comprobar que es auténtico con su enlace, y solo lo ve quien lo tenga."
            : "Has completado todos los módulos. Aprueba el examen final con un 7 y obtendrás tu certificado firmado por 480 Academy."}
        </p>
      </div>
      <Link
        href={aprobado ? `/verificar/${certificadoId}` : `/dashboard/${curso}/examen`}
        className={buttonVariants({ variant: "accent", size: "lg" })}
      >
        {aprobado ? "Ver tu certificado" : "Hacer el examen"}
      </Link>
    </section>
  );
}
