import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/**
 * Formulario público para consultar un certificado por su código. Es un GET a /verificar (funciona sin JavaScript):
 * la página comprueba el código y lleva a /verificar/<código>, que enseña el alumno, el curso y la fecha.
 * Con `error`, conserva lo escrito y avisa de que el código no es válido.
 */
export function ConsultarCertificado({ codigo = "", error = false }: { codigo?: string; error?: boolean }) {
  return (
    <form action="/verificar" method="get" className="flex flex-col gap-3">
      <Label htmlFor="codigo-certificado">Código del certificado</Label>
      <div className="flex flex-col gap-3 md:flex-row">
        <Input
          id="codigo-certificado"
          name="codigo"
          required
          defaultValue={codigo}
          autoComplete="off"
          spellCheck={false}
          placeholder="Ej.: 4134821c-fe90-468b-a0b5-74a6ba187116"
          aria-invalid={error || undefined}
          aria-describedby={error ? "codigo-certificado-error" : "codigo-certificado-ayuda"}
          className="font-mono"
        />
        <Button type="submit" variant="accent" className="md:shrink-0">
          <Search aria-hidden />
          Consultar
        </Button>
      </div>
      {error ? (
        <p id="codigo-certificado-error" role="alert" className="text-sm text-destructive">
          Ese código no es válido. Copia el código completo del certificado o pega su enlace de verificación.
        </p>
      ) : (
        <p id="codigo-certificado-ayuda" className="text-sm text-muted-foreground">
          Está al pie del certificado. También puedes pegar su enlace de verificación entero.
        </p>
      )}
    </form>
  );
}
