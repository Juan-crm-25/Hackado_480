# API — contrato

Todos los endpoints viven en `src/app/api/` y usan los tipos de [`src/lib/types.ts`](../src/lib/types.ts).
Hoy devuelven **datos de prueba** (`src/lib/datos-prueba.ts`). Cada bloque los sustituye por la implementación real **sin cambiar la forma de las respuestas**.

Los errores siempre tienen la forma `{ "error": "mensaje" }` (`ErrorApi`).

| Método y ruta | Devuelve | Estado | Issue que lo completa |
|---|---|---|---|
| `GET /api/catalogo` | `Curso` | ✅ Real (lee `data/catalog.json`) | #11 rellena el contenido |
| `GET /api/modulos/:id` | `Modulo` | ✅ Real | — |
| `GET /api/modulos/:id/ejercicios` | `EjercicioPublico[]` (sin solución ni rúbrica) | 🧪 Prueba. El banco ya se genera en la tabla `ejercicio` (#4, `npm run generar:ejercicios`); falta que el endpoint lea los aprobados | #3 selección |
| `GET /api/modulos/:id/test` | `TestModulo` | ✅ Real (#3): entre 5 y 8 preguntas al azar del banco del módulo (aprobadas, `uso = modulo`; al menos una por concepto), **sin solución ni rúbrica**, y la `firma` para entregarlo. Necesita el curso (401 sin sesión, 403 sin el curso); 404 si el módulo no tiene banco aprobado; **429 si no le quedan consultas de IA** para sus preguntas abiertas o de código (no gasta nada) | #3 |
| `GET /api/modulos/:id/tests-videos` | `TestsVideos` | ✅ Real (#3): las preguntas aprobadas de vídeo (`uso = video`, 2 por vídeo, en el orden del vídeo), **sin solución**, agrupadas por el id del vídeo. Necesita el curso (401 sin sesión, 403 sin el curso); 404 si el módulo no existe. Un vídeo sin preguntas no aparece y no bloquea el siguiente | #3 |
| `POST /api/modulos/:id/tests-videos` | `ResultadoTestVideo` | ✅ Real (#3): corrige con código (sin IA) las respuestas a TODAS las preguntas de un vídeo y las guarda en `intento`; si el alumno no había empezado el módulo, lo pasa a «en curso». `superado` si están todas bien (el navegador desbloquea el siguiente vídeo). 400 si no son justo las preguntas de ese vídeo | #3 |
| `POST /api/modulos/:id/test` | `ResultadoTestModulo` | ✅ Real (#3): corrige el test (test y respuesta corta con código; abiertas y de código con IA, 1 consulta cada una, aunque pase del límite), guarda cada respuesta en `intento`, el test en `intento_evaluacion` y el `progreso` (aprobado con un 7 → módulo completado; cuenta el mejor intento). 400 si las respuestas no son del test que se le dio (firma) | #3 |
| `POST /api/intentos` | `Intento` | 🧪 Test corregido por código; abiertas pendientes | #3 corrector, #13 guardar |
| `GET /api/progreso?alumnoId=` | `Progreso[]` | 🧪 Prueba | #13 |
| `POST /api/tutor` | `RespuestaTutor` | ✅ Real (IA). El alumno es el **usuario de la sesión** (401 sin sesión, 403 sin el curso); `alumnoId` ya no se usa. Límite diario en `uso_ia` (429). Guarda cada pregunta y respuesta, ya filtradas, en `conversacion` y `mensaje` (para el Radar) y devuelve `preguntaId` | #1, #5 |
| `GET /api/radar?curso=<slug>` | `InformeRadar` | ✅ Real: alumnos atascados o inactivos, conceptos más fallados y dudas frecuentes, calculado con código (sin IA). Solo el profesor de ese curso o un admin (403 si no). Pantalla: `/radar` | #5 |
| `GET /api/radar/resumen?curso=<slug>` | `RespuestaResumenDudas` | ✅ Real (IA, agente analista): resumen de las dudas al tutor para el profesor. Mismos permisos que el Radar. Caché de 1 hora por curso; 502 si la IA falla (el resto del Radar sigue) | #5 |
| `POST /api/tutor/humano` | `DudaHumana` | ✅ El alumno pasa **su** pregunta (`preguntaId` de `POST /api/tutor`) a su profesor (H9). Ajena o inexistente: 404. Pasarla dos veces no la duplica | H9 |
| `GET /api/tutor/humano?modulo=<slug>` | `DudaHumana[]` | ✅ Las dudas que el alumno ha pasado en ese módulo, con la respuesta del profesor cuando la hay | H9 |
| `GET /api/radar/dudas?curso=<slug>` | `DudaHumanaProfesor[]` | ✅ Para el Radar: pendientes y respondidas en los últimos 7 días. Solo el profesor de ese curso o un admin | H9 |
| `POST /api/radar/dudas/[id]/respuesta` | `DudaHumanaProfesor` | ✅ El profesor responde (sin IA, máximo 2.000 caracteres). Ya respondida: 409 | H9 |
| `GET /api/modulos/:id/material` | `MaterialComun` (resumen + tarjetas) | ✅ Real (tabla `material_clase`; no llama a la IA): lo **revisado** de los vídeos del módulo, en orden. Necesita el curso (401 sin sesión, 403 sin el curso); 404 si aún no hay nada revisado | #2, #15 |
| `POST /api/material-personal` | `RespuestaMaterialPersonal` | ✅ Real (IA). El alumno es el **usuario de la sesión** (401 sin sesión, 403 sin el curso); `alumnoId` ya no se usa. Cuenta para su límite diario (429). Si no se puede generar con esas indicaciones o el módulo no tiene transcripciones: 400; si falla la IA: 502 | #2 |
| `GET /api/material-personal?moduloId=` | `MaterialPersonal[]` | ✅ Real (tabla `material_personal`): **solo el material del usuario de la sesión** | #2 |
| `GET /api/modulos/:id/videos/:video/estudio` | `EstudioVideo` | ✅ Real (#39; no llama a la IA): el panel de estudio de un vídeo. Su transcripción (tabla `documento`, en bloques de ~30 s) y su resumen, tarjetas e infografía, solo lo **revisado**. Necesita el curso (401 sin sesión, 403 sin el curso); 404 si el módulo o el vídeo no existen. Sin nada todavía, listas vacías | #39 |
| `GET /api/modulos/:id/infografias` | `InfografiasModulo` | ✅ Real (tabla `material_clase`; no llama a la IA): una por vídeo, solo las **revisadas**. Necesita el curso (401 sin sesión, 403 sin el curso); 404 si aún no hay ninguna revisada | #7, #15 |
| `GET /api/cursos/:slug/examen` | `ExamenCurso` | ✅ Real (sin IA). El examen final: hasta 10 preguntas del banco de examen de todos los módulos, sin soluciones, con su firma. Solo si el usuario de la sesión ha completado todos los módulos (403). 429 si no le quedan consultas para las preguntas que corrige la IA | Certificados |
| `POST /api/cursos/:slug/examen` | `ResultadoExamen` | ✅ Corrige el examen (firma: 400 si no es el que se le dio). Se aprueba con un 7: entonces emite el certificado **firmado** (Ed25519) y devuelve su código en `certificadoId`. Se puede repetir sin esperar | Certificados |
| `GET /api/certificados` | `CertificadoFirmado[]` | ✅ Solo los certificados del usuario de la sesión (se emiten al aprobar el examen final) | Certificados |
| `GET /api/certificados/:id` | `CertificadoVerificado` | ✅ **Público** (sin sesión): el certificado de ese código (nombre, curso, fecha y firma) y `valido`. Sin email ni ids internos. Código que no existe: 404. Pantalla: `/verificar/:id` | Certificados |
| `GET /api/certificados/clave-publica` | `{ emisor, algoritmo, clavePublica }` | ✅ **Público**: la clave pública (PEM) para comprobar las firmas por tu cuenta | Certificados |

## Ejemplos

### `POST /api/modulos/:id/test`

```json
// Petición (PeticionTestModulo): la firma de GET /api/modulos/:id/test y una respuesta por pregunta
{ "firma": "…", "respuestas": [{ "ejercicioId": "…", "respuesta": 1 }, { "ejercicioId": "…", "respuesta": "margin" }] }

// Respuesta (ResultadoTestModulo)
{
  "nota": 7.5, "aprobado": true, "notaAprobado": 7, "mejorNota": 7.5, "estado": "completado",
  "resultados": [
    { "ejercicioId": "…", "correcto": false, "puntuacion": 0, "feedback": "No es correcto. Repasa este momento del vídeo.",
      "repasar": { "videoId": "v04", "segundo": 206 }, "revisionHumana": false }
  ]
}
```

### `POST /api/intentos`

```json
// Petición (PeticionIntento)
{ "alumnoId": "a1", "ejercicioId": "e-m2-1", "respuesta": 0 }

// Respuesta (Intento)
{
  "id": "…",
  "alumnoId": "a1",
  "ejercicioId": "e-m2-1",
  "respuesta": 0,
  "correcto": false,
  "puntuacion": 0,
  "feedback": "No es correcto. Repasa este momento del vídeo.",
  "repasar": { "videoId": "v04", "segundo": 0 },
  "fecha": "2026-11-24T10:00:00.000Z"
}
```

### `POST /api/tutor`

```json
// Petición (PeticionTutor)
// Con la cookie de sesión: el alumno sale de ella.
{ "moduloId": "m2-css", "mensaje": "¿Qué es la especificidad?", "historial": [] }

// Respuesta (RespuestaTutor)
{
  "mensaje": { "rol": "tutor", "texto": "…", "fuentes": [{ "videoId": "v04", "segundo": 125 }] },
  "fueraDeTemario": false,
  "consultasRestantes": 29,
  "preguntaId": "…"
}
```

Errores: `400` (pregunta vacía o de más de 1.000 caracteres), `401` (sin sesión), `403` (no tiene el curso), `404` (módulo), `429` (límite diario alcanzado), `502` (la IA no responde). El mensaje de `error` se puede mostrar al alumno tal cual.
Detalle del agente: [agents/tutor.md](../agents/tutor.md).

## Reglas

- **Privacidad:** ningún endpoint envía a la IA el nombre, el email ni la edad del alumno. Todo pasa por la capa de privacidad (#9).
- **Ejercicios:** la solución y la rúbrica nunca se envían al cliente.
- **Integración futura:** cuando exista la BBDD, cada intento y cada consulta al tutor se guardarán también como evento xAPI (SPEC, apartado 5).
- **Cambios en el contrato:** si cambias un tipo o la forma de una respuesta, actualiza este fichero y avisa por WhatsApp antes de fusionar.
