"use client";

import { Check, Copy, Download } from "lucide-react";
import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";

/** Copiar el enlace de verificación y descargar el certificado firmado (JSON con los datos y la firma). */
export function AccionesCertificado({ id }: { id: string }) {
  const [copiado, setCopiado] = useState<"si" | "error" | null>(null);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/verificar/${id}`);
      setCopiado("si");
    } catch {
      setCopiado("error");
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button variant="outline" size="lg" onClick={copiar}>
          {copiado === "si" ? <Check aria-hidden /> : <Copy aria-hidden />}
          {copiado === "si" ? "Enlace copiado" : "Copiar el enlace"}
        </Button>
        <a href={`/api/certificados/${id}`} download={`certificado-480-${id}.json`} className={buttonVariants({ variant: "outline", size: "lg" })}>
          <Download aria-hidden />
          Descargar firmado (.json)
        </a>
      </div>
      <p role="status" className="text-sm text-muted-foreground">
        {copiado === "error" ? "No se ha podido copiar. Copia la dirección de la barra del navegador." : ""}
      </p>
    </div>
  );
}
