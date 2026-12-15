/**
 * Servidor del motor: sirve el build del panel (decisión 12) y abre el WebSocket del visor, una
 * conexión por navegador (decisión 10), en la dirección y el puerto de la configuración (decisión
 * 13). Cada tira tiene su salida del visor, que codifica cada frame con el protocolo de
 * `@moodtable/shared` y lo envía a todos los navegadores conectados. Por la misma conexión, cada
 * navegador recibe la fuente de audio al conectarse y su nivel y la posición del fichero en cada
 * pulso. Con la tarjeta de sonido, también su estado: al conectarse y cada vez que cambia
 * (decisión 3 del change soundcard-reconnect). Y las tiras con su efecto activo, también al
 * conectarse y cada vez que cambia el de una (decisión 3 del change strip-effect-switch). Y la
 * intensidad del instrumento, también al conectarse y cada vez que cambia (decisión 5 del change
 * instrument-intensity). Con un fichero como fuente, lo sirve en `/audio` para que el panel lo oiga
 * (decisión 6 del change panel-audio-playback).
 *
 * Es también el adaptador *API HTTP* (decisiones 2 y 6 del change strip-effect-switch): por HTTP
 * llegan los mandos, validados con los esquemas de `@moodtable/shared`, y el OpenAPI se genera de
 * esos mismos esquemas. `buildServer` monta todo sin escuchar, para los tests y `pnpm openapi`.
 *
 * Sin contramedida para un navegador que no recibe (riesgo aceptado en el design): sus mensajes se
 * acumulan en su conexión hasta que se da por muerta.
 */
import { existsSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { networkInterfaces } from 'node:os';
import { join } from 'node:path';

import fastifyStatic from '@fastify/static';
import fastifySwagger from '@fastify/swagger';
import {
  type TypeBoxTypeProvider,
  TypeBoxValidatorCompiler,
} from '@fastify/type-provider-typebox';
import fastifyWebsocket from '@fastify/websocket';
import {
  ApiErrorSchema,
  EFFECT_CATALOG,
  encodeFrame,
  encodeIntensity,
  encodeLevel,
  encodePosition,
  encodeSource,
  encodeSourceStatus,
  encodeStrips,
  SetEffectBodySchema,
  SetEffectResponseSchema,
  SetIntensityBodySchema,
  SetIntensityResponseSchema,
  SetValuesBodySchema,
  SetValuesResponseSchema,
  type SourceMessage,
  type SourceStatus,
  type StripsMessage,
  type StripState,
} from '@moodtable/shared';
import Fastify, {
  type FastifyError,
  type FastifyInstance,
  type FastifyReply,
  type FastifyRequest,
} from 'fastify';
import Type from 'typebox';

import type { Commands } from '../core/control.ts';
import type { LevelOutput, LightOutput, PositionOutput } from '../core/frame-loop.ts';

/** Las tiras del instrumento: la API cambia su efecto, y cada panel recibe la foto. */
export interface PanelStrips extends Pick<Commands, 'setEffect' | 'setValues'> {
  /** Las tiras, en el orden del fichero, con el efecto que pinta cada una. */
  snapshot(): StripsMessage;
  /** Avisa cada vez que cambia el efecto de una tira. Devuelve cómo dejar de escuchar. */
  watch(listener: () => void): () => void;
}

/**
 * La intensidad del instrumento (decisión 8 del change instrument-intensity): la API la cambia, y
 * cada panel la recibe. Va aparte de `PanelStrips` porque no es de ninguna tira.
 */
export interface PanelIntensity extends Pick<Commands, 'setIntensity'> {
  /** La intensidad con que pintan todas las tiras, de 0 a 1. */
  intensity(): number;
  /** Avisa cada vez que cambia la intensidad. Devuelve cómo dejar de escuchar. */
  watchIntensity(listener: () => void): () => void;
}

/** Lo que necesita la app del motor, sin la dirección en la que escucha. */
export interface AppOptions {
  /** Carpeta del build del panel (`packages/panel/dist`). */
  panelDir: string;
  /** La fuente de audio que se anuncia a cada panel al conectarse. Por defecto, ninguna. */
  source?: SourceMessage;
  /**
   * Los bytes del fichero de audio que leyó el motor al arrancar, que se sirven en `/audio`. Sin
   * ellos, `/audio` no existe.
   */
  audioBytes?: Uint8Array;
  /**
   * Cómo enterarse del estado de la tarjeta de sonido: da el actual al momento y después cada
   * cambio, y devuelve cómo dejar de escucharlo, que se llama al cerrar. Sin él, como con un
   * fichero o sin fuente, no se envía ningún mensaje de estado.
   */
  watchSourceStatus?: (listener: (status: SourceStatus) => void) => () => void;
  /** Las tiras, con sus mandos. Sin ellas, la API no conoce ninguna tira. */
  strips?: PanelStrips;
  /**
   * La intensidad, con su mando. El motor siempre la tiene; sin ella (el OpenAPI, tests que no la
   * miran), ningún panel la recibe y la ruta, que existe para el OpenAPI, es un fallo del motor.
   */
  intensity?: PanelIntensity;
}

export interface ServerOptions extends AppOptions {
  host: string;
  port: number;
}

/** El motor sin escuchar: la app de Fastify, con sus rutas, y las salidas del visor. */
export interface EngineApp {
  app: FastifyInstance;
  /** La salida del visor de la tira que ocupa `stripIndex` en el fichero de configuración. */
  viewerOutput(stripIndex: number): LightOutput;
  /** La salida del nivel de la fuente de audio: lo envía a todos los navegadores conectados. */
  levelOutput: LevelOutput;
  /** La salida de la posición del fichero de audio: la envía a todos los navegadores conectados. */
  positionOutput: PositionOutput;
  close(): Promise<void>;
}

export interface EngineServer extends Omit<EngineApp, 'app'> {
  /** Dirección del panel, por ejemplo `http://127.0.0.1:8080`. */
  url: string;
}

/** Ruta del WebSocket del visor (`docs/instructions/viewer-protocol.md`). */
export const VIEWER_PATH = '/ws';

/** Ruta del fichero de audio. Fija y sin el nombre: la ruta en disco no sale del motor (D51). */
export const AUDIO_PATH = '/audio';

/** Ruta del OpenAPI de la API, generado de los esquemas de sus rutas. */
export const OPENAPI_PATH = '/api/openapi.json';

/**
 * Lo que se dice de un efecto reactivo sin fuente de audio. Lo mismo que dice el fichero al arrancar
 * (decisión 5), pero en inglés: la API está en inglés y el arranque en español (D150).
 */
const NEEDS_AUDIO_SOURCE = 'needs an audio source';

/** Lo que se dice de un cuerpo que no es `{ "effect": "<id>" }`. */
const BAD_BODY = 'the body must be a JSON object with the `effect` field and no other';

/** Lo que se dice de un cuerpo de la ruta de valores que no es JSON. */
const BAD_VALUES_BODY = 'the body must be a JSON object with all the values of the active effect';

/** La ruta de los valores de una tira (decisión 4 del change strip-effect-values). */
const VALUES_ROUTE = '/api/strips/:stripId/values';

/** La ruta de la intensidad (decisión 4 del change instrument-intensity). */
const INTENSITY_ROUTE = '/api/intensity';

/** Lo que se dice de un cuerpo que no es `{ "intensity": <0..1> }`. */
const BAD_INTENSITY_BODY =
  'the body must be a JSON object with the `intensity` field, a number from 0 to 1, and no other';

/** Lo que se dice de un cuerpo con un tipo que no es JSON (`415`). */
const UNSUPPORTED_BODY = 'the body must be JSON (Content-Type: application/json)';

/** Lo que se dice de un cuerpo de más de 1 MiB, el límite de Fastify por defecto (`413`). */
const BODY_TOO_LARGE = 'the body is larger than 1 MiB';

/** Si `path`, una ruta sin la *query*, es de la API: `/api` o lo que cuelga de `/api/`. */
function isApiPath(path: string): boolean {
  return path === '/api' || path.startsWith('/api/');
}

/** Lo que se dice de un cuerpo que no es JSON aunque lo diga su `Content-Type`. */
const INVALID_JSON = 'the body is not valid JSON';

/** Lo que se dice de una URL mal codificada, como `/api/strips/%zz/effect`. */
const BAD_URL = 'the URL is not valid';

/** La ruta de una petición, sin la *query*. */
function pathOf(request: FastifyRequest): string {
  const [path = ''] = request.url.split('?');
  return path;
}

/** El mensaje de un `4xx` de la API que no escribe ninguna ruta: el de Fastify, en nuestras palabras. */
function clientErrorMessage(error: FastifyError): string {
  if (error.statusCode === 413) return BODY_TOO_LARGE;
  if (error.statusCode === 415) return UNSUPPORTED_BODY;
  if (error.code === 'FST_ERR_BAD_URL') return BAD_URL;
  // `String`: un error que no es de Fastify puede no traer `code`.
  if (String(error.code).startsWith('FST_ERR_CTP_')) return INVALID_JSON;
  return error.message;
}

/**
 * Los `4xx` de la API que no llegan al manejador de su plugin, o que este deja subir: el `413` y el
 * `415`, y los de una ruta que no existe, cuyo cuerpo Fastify lee antes de saber que no existe
 * (decisiones 2 y 5 del change api-error-contract). Lo que no es API y los `5xx` siguen al manejador
 * por defecto.
 */
function apiError(error: FastifyError, request: FastifyRequest, reply: FastifyReply): void {
  const status = error.statusCode ?? 500;
  if (!isApiPath(pathOf(request)) || status < 400 || status >= 500) throw error;
  void reply.code(status).send({ message: clientErrorMessage(error) });
}

/**
 * Los errores de Fastify antes de buscar la ruta, como una URL mal codificada (decisión 6 del change
 * api-error-contract). No pasan por los manejadores de errores: los de la API responden aquí, con
 * `{ message }`, y los demás, como Fastify por defecto.
 */
function frameworkError(error: FastifyError, request: FastifyRequest, reply: FastifyReply): void {
  if (isApiPath(pathOf(request))) {
    void reply.code(error.statusCode ?? 400).send({ message: clientErrorMessage(error) });
    return;
  }
  void reply.send(error);
}

/**
 * El `404` de una ruta que no existe. Va en la raíz y no en el plugin de la API: el comodín del
 * panel (`@fastify/static`) se queda con los `GET` que no son de nadie y, si no hay fichero, los
 * manda aquí (decisión 1 del change api-error-contract). Lo que no es API responde como Fastify por
 * defecto.
 */
function notFound(request: FastifyRequest, reply: FastifyReply): void {
  const path = pathOf(request);
  if (isApiPath(path)) {
    void reply.code(404).send({ message: `the API has no route ${request.method} ${path}` });
    return;
  }
  void reply.code(404).send({
    message: `Route ${request.method}:${request.url} not found`,
    error: 'Not Found',
    statusCode: 404,
  });
}

/**
 * El mensaje de un `400`: si el cuerpo tiene la forma buena, lo que falla es el efecto, y se dicen
 * los que hay, como en el fichero de configuración.
 */
function describeBadRequest(body: unknown): string {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) return BAD_BODY;
  const fields = Object.entries(body);
  const [field] = fields;
  if (fields.length !== 1 || field?.[0] !== 'effect' || typeof field[1] !== 'string') {
    return BAD_BODY;
  }
  const allowed = EFFECT_CATALOG.map((effect) => `\`${effect.id}\``).join(', ');
  return `"${field[1]}" is not an effect (available: ${allowed})`;
}

/** La tira `stripId` como la ven los paneles. Solo se pide de una tira que el búfer conoce. */
function stripState(strips: PanelStrips | undefined, stripId: string): StripState {
  const strip = strips?.snapshot().strips.find((each) => each.id === stripId);
  if (!strip) throw new Error(`La tira «${stripId}» no está en la foto de las tiras`);
  return strip;
}

const PANEL_NOT_BUILT =
  'El panel no está construido. Constrúyelo con `pnpm --filter @moodtable/panel build` y recarga, ' +
  'o abre el panel de desarrollo que arranca `pnpm dev` en http://localhost:5173.';

/**
 * La dirección con la que se abre el panel. Si el motor escucha en toda la red (`0.0.0.0` o `::`),
 * esa dirección no se puede abrir: se da la IP de esta máquina en la red local, como en la mesa.
 */
function panelHost({ address, family }: AddressInfo): string {
  if (address === '0.0.0.0' || address === '::') {
    const lan = Object.values(networkInterfaces())
      .flat()
      .find((network) => network?.family === 'IPv4' && !network.internal);
    return lan?.address ?? '127.0.0.1';
  }
  return family === 'IPv6' ? `[${address}]` : address;
}

/** El mensaje de un `400`, según la ruta. */
function badRequestMessage(route: string | undefined, body: unknown): string {
  if (route === VALUES_ROUTE) return BAD_VALUES_BODY;
  if (route === INTENSITY_ROUTE) return BAD_INTENSITY_BODY;
  return describeBadRequest(body);
}

/**
 * La API: cambiar el efecto de una tira (decisión 6), sus valores (decisión 4 del change
 * strip-effect-values) y la intensidad (decisión 4 del change instrument-intensity). Va en su
 * propio plugin, así que su validador y su forma de responder los errores no tocan las demás
 * rutas. Valida con TypeBox, como `Value.Check`: el AJV de Fastify quitaría en silencio los campos
 * de más (`removeAdditional`), y el esquema los rechaza.
 */
function apiPlugin(strips: PanelStrips | undefined, intensity: PanelIntensity | undefined) {
  return (plugin: FastifyInstance, _options: unknown, done: () => void): void => {
    const api = plugin
      .setValidatorCompiler(TypeBoxValidatorCompiler)
      .withTypeProvider<TypeBoxTypeProvider>();
    // Los 400 de una ruta (un JSON roto o que no cumple el esquema) responden `{ message }`, con lo
    // que pide esa ruta. Lo demás sube al manejador de la raíz, `apiError` (decisión 2 del change
    // api-error-contract).
    api.setErrorHandler((error: FastifyError, request, reply) => {
      if (error.statusCode !== 400) throw error;
      const message = badRequestMessage(request.routeOptions.url, request.body);
      void reply.code(400).send({ message });
    });
    api.put(
      '/api/strips/:stripId/effect',
      {
        schema: {
          summary: 'Cambia el efecto de una tira',
          description:
            'La tira pasa a pintarse con el efecto desde el pulso siguiente, con un corte ' +
            'seco, y todos los paneles reciben las tiras por el WebSocket del visor. Elegir el ' +
            'efecto que ya tiene no lo reinicia.',
          tags: ['tiras'],
          params: Type.Object({ stripId: Type.String({ description: 'El `id` de la tira' }) }),
          body: SetEffectBodySchema,
          response: {
            200: {
              description: 'La tira, con su efecto activo y sus valores',
              ...SetEffectResponseSchema,
            },
            400: { description: 'El cuerpo no es válido o el efecto no existe', ...ApiErrorSchema },
            404: { description: 'La tira no existe', ...ApiErrorSchema },
            409: { description: 'El efecto necesita fuente de audio y no hay', ...ApiErrorSchema },
          },
        },
      },
      (request, reply) => {
        const { stripId } = request.params;
        const { effect } = request.body;
        const result = strips?.setEffect(stripId, effect) ?? 'unknown-strip';
        if (result === 'unknown-strip') {
          void reply.code(404).send({ message: `strip "${stripId}" does not exist` });
          return;
        }
        if (result === 'needs-audio-source') {
          const message = `strip "${stripId}", effect \`${effect}\`: ${NEEDS_AUDIO_SOURCE}`;
          void reply.code(409).send({ message });
          return;
        }
        void reply.send(stripState(strips, stripId));
      },
    );
    api.put(
      VALUES_ROUTE,
      {
        // El esquema del cuerpo es la unión de los de todos los efectos, para el OpenAPI. Lo que
        // decide es el esquema del efecto activo, que solo conoce el búfer: Fastify no rechaza
        // nada aquí, y el `400` dice qué falla con el efecto que tiene la tira.
        attachValidation: true,
        schema: {
          summary: 'Cambia los valores de una tira',
          description:
            'Todos los valores del efecto activo de la tira, que la pinta con ellos desde el ' +
            'pulso siguiente, sin reiniciar el efecto. Todos los paneles reciben las tiras por ' +
            'el WebSocket del visor. Unos valores iguales a los que tiene no cambian nada.',
          tags: ['tiras'],
          params: Type.Object({ stripId: Type.String({ description: 'El `id` de la tira' }) }),
          body: SetValuesBodySchema,
          response: {
            200: {
              description: 'La tira, con su efecto activo y sus valores nuevos',
              ...SetValuesResponseSchema,
            },
            400: {
              description: 'Los valores no cumplen el esquema del efecto activo',
              ...ApiErrorSchema,
            },
            404: { description: 'La tira no existe', ...ApiErrorSchema },
          },
        },
      },
      (request, reply) => {
        const { stripId } = request.params;
        const result = strips?.setValues(stripId, request.body) ?? 'unknown-strip';
        if (result === 'unknown-strip') {
          void reply.code(404).send({ message: `strip "${stripId}" does not exist` });
          return;
        }
        const strip = stripState(strips, stripId);
        if (typeof result === 'object') {
          const message = `strip "${stripId}", effect \`${strip.effect}\`: ${result.invalid}`;
          void reply.code(400).send({ message });
          return;
        }
        void reply.send(strip);
      },
    );
    api.put(
      INTENSITY_ROUTE,
      {
        schema: {
          summary: 'Cambia la intensidad de todas las tiras',
          description:
            'Un máster de brillo para todo el instrumento, sea cual sea el efecto de cada tira: ' +
            'cada canal de cada LED vale lo que pinta el efecto por la intensidad, redondeado. ' +
            'Se aplica desde el pulso siguiente, y todos los paneles la reciben por el WebSocket ' +
            'del visor. El motor arranca con 1, el máximo, y no la guarda.',
          tags: ['instrumento'],
          body: SetIntensityBodySchema,
          response: {
            200: { description: 'La intensidad aplicada', ...SetIntensityResponseSchema },
            400: {
              description: 'El cuerpo no es un número de 0 a 1 en el campo `intensity`',
              ...ApiErrorSchema,
            },
          },
        },
      },
      (request, reply) => {
        if (!intensity) throw new Error('El motor no tiene intensidad');
        // El esquema ya ha validado el cuerpo; el búfer vuelve a validar, por si llega otro mando.
        if (intensity.setIntensity(request.body.intensity) === 'invalid') {
          void reply.code(400).send({ message: BAD_INTENSITY_BODY });
          return;
        }
        void reply.send({ intensity: intensity.intensity() });
      },
    );
    done();
  };
}

export async function buildServer({
  panelDir,
  source = { kind: 'none' },
  audioBytes,
  watchSourceStatus,
  strips,
  intensity,
}: AppOptions): Promise<EngineApp> {
  const app = Fastify({ frameworkErrors: frameworkError });
  // El OpenAPI solo describe las rutas con etiqueta: la API, no el panel, el visor ni el audio.
  await app.register(fastifySwagger, {
    openapi: {
      openapi: '3.1.0',
      info: {
        title: 'Mood Table · API del motor',
        description:
          'Los mandos del instrumento. El estado (las tiras, su efecto activo y sus valores, los ' +
          'frames) llega por el WebSocket del visor: docs/instructions/viewer-protocol.md.',
        version: '1.0.0',
      },
    },
    hideUntagged: true,
  });
  await app.register(fastifyWebsocket);
  if (existsSync(join(panelDir, 'index.html'))) {
    await app.register(fastifyStatic, { root: panelDir });
  } else {
    app.get('/', (_request, reply) => reply.code(503).type('text/plain').send(PANEL_NOT_BUILT));
  }
  // El navegador solo recibe. Al conectarse, la fuente de audio, que no cambia mientras el motor
  // corre (decisión 5 del change virtual-strip-audio-file), el último estado de la tarjeta, si lo
  // hay, las tiras con el efecto que pinta cada una y, la última, la intensidad; los frames y el
  // nivel, en cada pulso.
  const sourceMessage = encodeSource(source);
  let statusMessage: Uint8Array | undefined;
  let stripsMessage = strips && encodeStrips(strips.snapshot());
  let intensityMessage = intensity && encodeIntensity(intensity.intensity());
  app.get(VIEWER_PATH, { websocket: true }, (socket) => {
    socket.send(sourceMessage);
    if (statusMessage) socket.send(statusMessage);
    if (stripsMessage) socket.send(stripsMessage);
    if (intensityMessage) socket.send(intensityMessage);
  });
  // El fichero entero, tal cual: el panel lo pide una vez por conexión. Son los bytes que el motor
  // leyó al arrancar, no el disco de ahora, así que se oye lo mismo que se analiza aunque el
  // fichero cambie (decisión 6). La respuesta no lleva la ruta en disco.
  app.get(AUDIO_PATH, (_request, reply) => {
    if (!audioBytes) return reply.code(404).type('text/plain').send('Sin fichero de audio');
    const body = Buffer.from(audioBytes.buffer, audioBytes.byteOffset, audioBytes.byteLength);
    return reply.type('audio/wav').send(body);
  });
  app.setNotFoundHandler(notFound);
  app.setErrorHandler(apiError);
  await app.register(apiPlugin(strips, intensity));
  app.get(OPENAPI_PATH, () => app.swagger());

  const browsers = app.websocketServer.clients;

  /** Envía `message` a todos los navegadores conectados. */
  function broadcast(message: Uint8Array): void {
    for (const browser of browsers) {
      if (browser.readyState === browser.OPEN) browser.send(message);
    }
  }

  const unwatchSourceStatus = watchSourceStatus?.((status) => {
    statusMessage = encodeSourceStatus(status);
    broadcast(statusMessage);
  });
  // Siempre la foto completa, venga el cambio del mando que venga (decisión 2).
  const unwatchStrips = strips?.watch(() => {
    stripsMessage = encodeStrips(strips.snapshot());
    broadcast(stripsMessage);
  });
  // Por su propio aviso: un cambio de intensidad no rehace la foto de las tiras (decisión 5 del
  // change instrument-intensity).
  const unwatchIntensity = intensity?.watchIntensity(() => {
    intensityMessage = encodeIntensity(intensity.intensity());
    broadcast(intensityMessage);
  });

  return {
    app,
    viewerOutput: (stripIndex) => ({
      write(frame, tick) {
        if (browsers.size === 0) return;
        // Un mensaje nuevo por frame: la conexión puede guardarlo hasta enviarlo, y el frame es
        // del bucle y cambia en el pulso siguiente.
        broadcast(encodeFrame(tick.seq, stripIndex, frame));
      },
    }),
    levelOutput: {
      write(level, tick) {
        if (browsers.size === 0) return;
        broadcast(encodeLevel(tick.seq, level));
      },
    },
    positionOutput: {
      write(position, tick) {
        if (browsers.size === 0) return;
        broadcast(encodePosition(tick.seq, position));
      },
    },
    close() {
      unwatchSourceStatus?.();
      unwatchStrips?.();
      unwatchIntensity?.();
      return app.close();
    },
  };
}

export async function startServer({
  host,
  port,
  ...options
}: ServerOptions): Promise<EngineServer> {
  const { app, ...engine } = await buildServer(options);
  try {
    await app.listen({ host, port });
  } catch (error) {
    await engine.close();
    throw error;
  }
  const address = app.server.address() as AddressInfo;
  return { url: `http://${panelHost(address)}:${address.port}`, ...engine };
}
