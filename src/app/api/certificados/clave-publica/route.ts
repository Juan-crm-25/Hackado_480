import { ruta } from "@/server/compartido/http";
import { clavesDelServidor, EMISOR } from "@/server/certificados/firma";

/** Clave pública de 480 Academy (PEM), para que cualquiera compruebe las firmas de los certificados. */
export const GET = ruta({ acceso: "publico" }, () => ({ emisor: EMISOR, algoritmo: "Ed25519", clavePublica: clavesDelServidor().publicaPem }));
