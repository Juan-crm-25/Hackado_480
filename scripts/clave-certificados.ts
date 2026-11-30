/**
 * Genera la clave privada con la que 480 Academy firma los certificados (Ed25519) y la imprime lista para
 * pegarla en .env.local o en las variables de entorno de Vercel. Se genera UNA vez por entorno: si cambia,
 * los certificados ya emitidos dejan de verificarse. Nunca se sube al repositorio.
 *
 *   npm run certificados:clave
 */
import { cargarClaves, generarClavePrivada } from "../src/server/certificados/firma";

const privada = generarClavePrivada();
console.log("Añade esta línea a .env.local (o a las variables de entorno de Vercel). Es SECRETA:\n");
console.log(`CERTIFICADOS_CLAVE_PRIVADA=${privada}\n`);
console.log("Su clave pública (se publica sola en /api/certificados/clave-publica):\n");
console.log(cargarClaves(privada).publicaPem);
