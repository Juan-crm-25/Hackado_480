/**
 * Agente tutor del módulo (issue #1). Instrucciones en agents/tutor.md.
 *
 * Flujo: temario del módulo + pregunta FILTRADA → modelo (JSON) → validación de la respuesta.
 * Ningún dato identificable del alumno llega a la IA.
 */
import { completar as completarIA, type MensajeIA } from "../ai/cliente";
import { contenidoDelCurso, filtrarTexto } from "../ai/privacidad";
import { temarioDelModulo } from "./temario";
import type { Curso, Mensaje, Modulo, ReferenciaVideo } from "../types";
import { leerInstrucciones, rellenar } from "./instrucciones";
import { quitarBloqueCodigo, validarFuentes } from "./validacion";

/** Cuántos mensajes anteriores se envían como contexto. Más mensajes = más tokens. */
export const MAX_HISTORIAL = 6;
const MAX_FUENTES = 3;

export interface EntradaTutor {
  curso: Curso;
  modulo: Modulo;
  pregunta: string;
  historial?: Mensaje[];
  /** Nombres que hay que ocultar antes de enviar nada (el del alumno, como mínimo). */
  nombresOcultos: string[];
}

export interface SalidaTutor {
  mensaje: Mensaje;
  fueraDeTemario: boolean;
  simulado: boolean;
  /** No hay respuesta útil (sin transcripciones o el modelo no respondió): no gasta una pregunta del alumno. */
  sinRespuesta?: boolean;
}

/** Dependencias inyectables para los tests. */
export interface DependenciasTutor {
  completar: typeof completarIA;
  /** El temario del módulo; el real lo lee de la BBDD (`documento`, #39). */
  temario: (modulo: Modulo) => string | Promise<string>;
}

const dependenciasReales: DependenciasTutor = { completar: completarIA, temario: (m) => temarioDelModulo(m) };

export async function preguntarAlTutor(
  entrada: EntradaTutor,
  deps: DependenciasTutor = dependenciasReales,
): Promise<SalidaTutor> {
  const { curso, modulo, nombresOcultos } = entrada;

  const temario = await deps.temario(modulo);
  if (!temario) {
    // Sin transcripciones el tutor no tiene de dónde responder: ni se llama a la IA.
    return {
      mensaje: {
        rol: "tutor",
        texto: `Todavía no tengo el contenido de los vídeos del módulo «${modulo.titulo}», así que no puedo responder dudas sobre él. ¡Pronto estará disponible!`,
        fuentes: [],
      },
      fueraDeTemario: false,
      simulado: false,
      sinRespuesta: true,
    };
  }

  const sistema = rellenar(leerInstrucciones("tutor"), {
    modulo: modulo.titulo,
    curso: curso.titulo,
    otros_modulos:
      curso.modulos
        .filter((m) => m.id !== modulo.id)
        .map((m) => `- «${m.titulo}»: ${m.conceptos.map((c) => c.nombre).join(", ")}`)
        .join("\n") || "(ninguno)",
    temario,
  });

  const mensajes: MensajeIA[] = [{ rol: "sistema", contenido: contenidoDelCurso(sistema) }];
  // El historial llega del navegador: se filtra entero, también lo que dijo el tutor.
  for (const m of (entrada.historial ?? []).slice(-MAX_HISTORIAL)) {
    mensajes.push({
      rol: m.rol === "alumno" ? "usuario" : "asistente",
      contenido: filtrarTexto(m.texto, nombresOcultos).texto,
    });
  }
  mensajes.push({ rol: "usuario", contenido: filtrarTexto(entrada.pregunta, nombresOcultos).texto });

  const r = await deps.completar({ modelo: "tutor", mensajes, formatoJson: true, maxTokens: 600, temperatura: 0.2 });

  if (r.simulado) {
    return {
      mensaje: {
        rol: "tutor",
        texto: `[Modo simulado] Soy el tutor del módulo «${modulo.titulo}». Configura la IA en .env.local para recibir respuestas reales.`,
        fuentes: [],
      },
      fueraDeTemario: false,
      simulado: true,
    };
  }

  const { respuesta, fueraDeTemario, fuentes } = interpretarRespuesta(r.texto, modulo);
  const salida: SalidaTutor = { mensaje: { rol: "tutor", texto: respuesta, fuentes }, fueraDeTemario, simulado: false };
  if (respuesta === RESPUESTA_VACIA) salida.sinRespuesta = true;
  return salida;
}

/** Lo que se enseña cuando el modelo no devuelve ninguna respuesta. */
export const RESPUESTA_VACIA = "No he podido generar una respuesta. Prueba a reformular la pregunta.";

/**
 * Valida lo que devuelve el modelo: nunca se confía en él a ciegas.
 * - Acepta JSON con o sin bloque ```json alrededor.
 * - Si no es JSON, usa el texto tal cual (sin fuentes); si es JSON roto o el modelo entró en bucle, nunca enseña la basura.
 * - Descarta fuentes de vídeos que no son del módulo y ajusta los segundos a la duración.
 */
export function interpretarRespuesta(
  texto: string,
  modulo: Modulo,
): { respuesta: string; fueraDeTemario: boolean; fuentes: ReferenciaVideo[] } {
  const datos = leerJsonTolerante(quitarBloqueCodigo(texto));

  const bruto = typeof datos.respuesta === "string" ? datos.respuesta : "";
  // gemma a veces escribe la marca DENTRO del texto («fuera_de_temario: true, …») y la explicación en otro campo.
  const marcaEnTexto = MARCA_FUERA.test(bruto);
  const limpio = limpiarTexto(bruto) || limpiarTexto(otroTexto(datos));
  // Lo que viene de una salida en bucle no se enseña nunca al alumno.
  const sinCampos = pareceDegenerado(limpio) ? "" : limpio;
  const fueraDeTemario = datos.fuera_de_temario === true || marcaEnTexto;
  const respuesta = sinCampos
    ? sinCampos.charAt(0).toUpperCase() + sinCampos.slice(1)
    : fueraDeTemario
      ? `Eso no se trata en este módulo («${modulo.titulo}»). Prueba a preguntarlo en el módulo que lo explique.`
      : RESPUESTA_VACIA;

  const fuentes = fueraDeTemario ? [] : validarFuentes(datos.fuentes, modulo, MAX_FUENTES);

  return { respuesta, fueraDeTemario, fuentes };
}

type DatosModelo = { respuesta?: unknown; fuera_de_temario?: unknown; fuentes?: unknown; [campo: string]: unknown };

const MARCA_FUERA = /^\s*"?fuera_de_temario"?\s*:\s*true/i;

/** El primer texto no vacío de un campo que no es de los esperados (p. ej. "explicacion"), o "". */
function otroTexto(datos: DatosModelo): string {
  for (const [campo, valor] of Object.entries(datos)) {
    if (!["respuesta", "fuera_de_temario", "fuentes"].includes(campo) && typeof valor === "string" && valor.trim()) return valor;
  }
  return "";
}

/**
 * El modelo a veces devuelve JSON mal formado. Se intenta, por orden:
 * JSON completo → el primer {...} del texto → sacar "respuesta" con una expresión regular → el texto tal cual.
 */
function leerJsonTolerante(texto: string): DatosModelo {
  const intentos = [texto, texto.slice(texto.indexOf("{"), texto.lastIndexOf("}") + 1)];
  for (const candidato of intentos) {
    try {
      const datos = JSON.parse(candidato);
      if (datos && typeof datos === "object") return datos as DatosModelo;
    } catch {
      // siguiente intento
    }
  }
  // La marca puede venir como campo o dentro del texto, con las comillas escapadas o no.
  const fuera = /fuera_de_temario\\?"?\s*:\s*(true|false)/i.exec(texto)?.[1] === "true";
  const respuesta = /"respuesta"\s*:\s*"((?:[^"\\]|\\.)*)"/.exec(texto)?.[1];
  if (respuesta !== undefined) {
    return { respuesta: JSON.parse(`"${respuesta}"`), fuera_de_temario: fuera };
  }
  // JSON roto sin cierre (p. ej. todo con \" y luego basura en bucle): solo se rescata una explicación entre comillas.
  if (texto.trimStart().startsWith("{")) {
    const explicacion = /explicaci[oó]n\\?"\s*:\s*\\?"((?:(?!\\?")[^])+)/i.exec(texto)?.[1];
    return { respuesta: explicacion ?? "", fuera_de_temario: fuera };
  }
  return { respuesta: texto, fuera_de_temario: fuera };
}

/** Señales de que el modelo ha entrado en bucle: etiquetas HTML sueltas o un trozo repetido muchas veces seguidas. */
function pareceDegenerado(texto: string): boolean {
  return /<\/?(?:html|body|div)\b/i.test(texto) || /([^]{4,40}?)\1{9,}/.test(texto);
}

/**
 * Quita restos de formato que el modelo cuela a veces en el texto para el alumno:
 * nombres de campos ("fuera_de_temario: true, ...", "\"explicación\": \"...\"}") y comillas o llaves sueltas.
 */
function limpiarTexto(texto: string): string {
  return texto
    .replace(/^\s*"?fuera_de_temario"?\s*:\s*(true|false)\s*[.,;:]?\s*/i, "")
    .replace(/^\s*\{?\s*"[\p{L}_ ]{1,30}"\s*:\s*"/u, "")
    .replace(/"\s*\.?\s*\}?\s*$/u, (m) => (m.includes(".") ? "." : ""))
    .replace(/«([^»"\n]*)"/gu, "«$1»") // «Maquetación responsive" → «Maquetación responsive»
    .replace(/«([^»\n]*?)(\.?)$/u, "«$1»$2") // «Maquetación responsive. → «Maquetación responsive».
    // Las marcas del temario ([v04 @95], (v04 @95) o [v04 @95, v04 @120]) son para el modelo: al alumno le llegan como enlaces al minuto.
    .replace(/\s*[[(]\s*v\d+\s*@\s*\d+(?:\s*[,;]\s*v\d+\s*@\s*\d+)*\s*[\])]/g, "")
    .trim();
}
