# certificados

Certificado de curso completado, **firmado** por 480 Academy para que nadie pueda falsificarlo ni cambiarlo.

- **Tabla:** certificado (uno por alumno y curso; guarda lo que se firmó: nombre, curso y fecha)
- **Endpoints:** `GET /api/certificados` y `POST /api/certificados` (usuario de la sesión), `GET /api/certificados/:id` y `GET /api/certificados/clave-publica` (públicos)
- **Pantallas:** el aviso «Has completado el curso» en `/dashboard/<curso>`, «Tus certificados» en `/perfil` y la verificación pública `/verificar/<código>`

## Cómo funciona

- **Cuándo:** al completar **todos** los módulos del curso (estado `completado` en `progreso`). El alumno pulsa «Obtener tu certificado»; pedirlo otra vez devuelve el mismo.
- **Firma (`firma.ts`):** Ed25519 con `node:crypto`, sin librerías. Se firma el JSON `{v, emisor, id, nombre, curso, emitido}` en ese orden. La clave **privada** solo está en el servidor (`CERTIFICADOS_CLAVE_PRIVADA`, se genera con `npm run certificados:clave`); la **pública** se publica. Si cambia una letra, la firma deja de cuadrar. El certificado no se cifra: se lee tal cual.
- **Privacidad:** el código (`id`) es un UUID aleatorio y hace de enlace: solo ve el certificado quien lo tiene. No hay listados ni búsquedas públicas, la página no se indexa y solo enseña nombre, curso y fecha (nada de email ni ids internos). Cada alumno solo lista los suyos.
- **La clave no se cambia:** si cambia `CERTIFICADOS_CLAVE_PRIVADA`, los certificados ya emitidos dejan de verificarse. Una por entorno (local y Vercel).
- La IA no interviene.

Patrón y reglas: [docs/arquitectura.md](../../../docs/arquitectura.md).
