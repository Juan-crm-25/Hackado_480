# examen

Examen final del curso. Se abre al completar todos los módulos y, al aprobarlo con un **7 sobre 10**, emite el certificado firmado (`src/server/certificados`).

- **Tablas:** lee `ejercicio` (banco aprobado con `uso = examen` de cada módulo) y `progreso`; guarda en `evaluacion` (una «examen» por curso, sin módulo, creada al primer intento), `intento_evaluacion` e `intento`.
- **Endpoints:** `GET /api/cursos/:slug/examen` (empezar) y `POST /api/cursos/:slug/examen` (entregar).
- **Pantallas:** el aviso «Examen final disponible» en `/dashboard/<curso>` y el examen en `/dashboard/<curso>/examen`.

## Cómo funciona

- **Preguntas (`src/lib/examen.ts`):** hasta 10, repartidas por turnos entre todos los módulos, en orden aleatorio. Sin solución ni rúbrica.
- **Firma de la selección:** como en el test del módulo, el servidor firma (HMAC) las preguntas que le han salido; al entregar solo valen esas (400 si no).
- **Corrección:** la del test del módulo (`src/lib/agentes/corrector.ts`): test y respuesta corta con código; abiertas y de código con la IA, que gastan del límite diario (si no quedan consultas, no se abre: 429).
- **Repetir:** sin esperar; cada vez salen preguntas en otro orden y, si hay banco suficiente, otras.
- **Al aprobar:** se emite el certificado (uno por alumno y curso; si ya lo tenía, el mismo) y la respuesta trae su código.

Patrón y reglas: [docs/arquitectura.md](../../../docs/arquitectura.md).
