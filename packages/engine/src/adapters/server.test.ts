import { copyFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  decodeFrame,
  decodeIntensity,
  decodeLevel,
  decodePosition,
  decodeSource,
  decodeSourceStatus,
  decodeStrips,
  type FrameMessage,
  type LevelMessage,
  type PositionMessage,
  type SourceMessage,
  type SourceStatus,
  type StripConfig,
  type StripsMessage,
  type StripState,
} from '@moodtable/shared';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { type ControlBuffer, createControl } from '../core/control.ts';
import { createFrameLoop, type FrameLoopOptions, type LoopStrip } from '../core/frame-loop.ts';
import { MemoryAudioSource } from './memory-audio-source.ts';
import {
  buildServer,
  type EngineApp,
  type EngineServer,
  type PanelStrips,
  startServer,
} from './server.ts';

const GOLPES = fileURLToPath(new URL('../../test/fixtures/golpes.wav', import.meta.url));

/** Los bytes del fichero de golpes, como los lee el motor al arrancar. */
async function golpes(): Promise<Uint8Array> {
  return new Uint8Array(await readFile(GOLPES));
}

const strip = {
  id: 'demo',
  name: 'demo',
  output: { type: 'virtual' as const },
  ledCount: 60,
  effect: 'breathing' as const,
};

/** El bucle a 60 fps con su búfer de control, como lo monta la raíz de composición. */
function loopOf(strips: LoopStrip[], options: FrameLoopOptions = {}) {
  const control = createControl({
    strips: strips.map((each) => each.config),
    hasAudioSource: options.audioSource !== undefined,
  });
  return createFrameLoop(strips, control, 60, options);
}

let panelDir: string;
let server: EngineServer | undefined;
const apps: EngineApp[] = [];
const clients: WebSocket[] = [];

beforeEach(async () => {
  panelDir = await mkdtemp(join(tmpdir(), 'moodtable-panel-'));
  await writeFile(join(panelDir, 'index.html'), '<!doctype html><title>Mood Table</title>');
});

afterEach(async () => {
  for (const client of clients.splice(0)) client.close();
  for (const each of apps.splice(0)) await each.close();
  await server?.close();
  server = undefined;
  await rm(panelDir, { recursive: true, force: true });
});

/** Lo que recibe un navegador, por tipo de mensaje. */
interface Received {
  frames: FrameMessage[];
  sources: SourceMessage[];
  levels: LevelMessage[];
  positions: PositionMessage[];
  statuses: SourceStatus[];
  strips: StripsMessage[];
  intensities: number[];
  /** El tipo de cada mensaje (su primer byte), en el orden en que llega. */
  types: number[];
}

/** Un navegador conectado al WebSocket del motor, que guarda los mensajes que recibe. */
async function connectAll(url: string): Promise<Received> {
  const received: Received = {
    frames: [],
    sources: [],
    levels: [],
    positions: [],
    statuses: [],
    strips: [],
    intensities: [],
    types: [],
  };
  const client = new WebSocket(`${url.replace('http', 'ws')}/ws`);
  client.binaryType = 'arraybuffer';
  client.addEventListener('message', (event) => {
    const message = new Uint8Array(event.data as ArrayBuffer);
    received.types.push(message[0] ?? -1);
    const frame = decodeFrame(message);
    if (frame) received.frames.push({ ...frame, colors: frame.colors.slice() });
    const source = decodeSource(message);
    if (source) received.sources.push(source);
    const level = decodeLevel(message);
    if (level) received.levels.push(level);
    const position = decodePosition(message);
    if (position) received.positions.push(position);
    const status = decodeSourceStatus(message);
    if (status) received.statuses.push(status);
    const strips = decodeStrips(message);
    if (strips) received.strips.push(strips);
    const intensity = decodeIntensity(message);
    if (intensity !== undefined) received.intensities.push(intensity);
  });
  clients.push(client);
  await new Promise((resolve, reject) => {
    client.addEventListener('open', resolve);
    client.addEventListener('error', reject);
  });
  return received;
}

/** Los frames que recibe un navegador conectado. */
async function connect(url: string): Promise<FrameMessage[]> {
  return (await connectAll(url)).frames;
}

async function until(condition: () => boolean): Promise<void> {
  const deadline = Date.now() + 2000;
  while (!condition()) {
    if (Date.now() > deadline) throw new Error('No ha pasado a tiempo');
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
}

describe('el servidor del motor', () => {
  it('escucha en la dirección y el puerto de la configuración', async () => {
    server = await startServer({ host: '127.0.0.1', port: 0, panelDir });

    expect(server.url).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
  });

  it('con una dirección IPv6, la pone entre corchetes', async () => {
    server = await startServer({ host: '::1', port: 0, panelDir });

    expect(server.url).toMatch(/^http:\/\/\[::1\]:\d+$/);
    expect((await fetch(`${server.url}/`)).status).toBe(200);
  });

  it('si escucha en toda la red, da la IP de esta máquina y no 0.0.0.0', async () => {
    server = await startServer({ host: '0.0.0.0', port: 0, panelDir });

    expect(server.url).not.toContain('0.0.0.0');
    expect((await fetch(`${server.url}/`)).status).toBe(200);
  });

  it('sin el build del panel, explica cómo construirlo en lugar de dar un 404', async () => {
    server = await startServer({ host: '127.0.0.1', port: 0, panelDir: join(panelDir, 'no') });

    const response = await fetch(`${server.url}/`);

    expect(response.status).toBe(503);
    expect(await response.text()).toContain('pnpm --filter @moodtable/panel build');
  });

  it('sin navegadores conectados, la salida del visor no envía nada ni falla', async () => {
    server = await startServer({ host: '127.0.0.1', port: 0, panelDir });

    expect(() => {
      server?.viewerOutput(0).write(new Uint8Array(180), { seq: 0, time: 0 });
    }).not.toThrow();
  });

  it('sin navegadores conectados, la salida de nivel no envía nada ni falla', async () => {
    server = await startServer({ host: '127.0.0.1', port: 0, panelDir });

    expect(() => {
      server?.levelOutput.write(0.5, { seq: 0, time: 0 });
    }).not.toThrow();
  });

  it('sin navegadores conectados, la salida de la posición no envía nada ni falla', async () => {
    server = await startServer({ host: '127.0.0.1', port: 0, panelDir });

    expect(() => {
      server?.positionOutput.write(1.5, { seq: 0, time: 0 });
    }).not.toThrow();
  });

  it('sirve el index.html del build del panel en /', async () => {
    server = await startServer({ host: '127.0.0.1', port: 0, panelDir });

    const response = await fetch(`${server.url}/`);

    expect(response.status).toBe(200);
    expect(await response.text()).toContain('<title>Mood Table</title>');
  });

  it('con dos navegadores, los dos reciben los mismos frames: uno por pulso y tira', async () => {
    server = await startServer({ host: '127.0.0.1', port: 0, panelDir });
    const first = await connect(server.url);
    const second = await connect(server.url);
    const loop = loopOf([{ config: strip, outputs: [server.viewerOutput(0)] }]);

    for (let pulse = 0; pulse < 5; pulse++) loop.tick((pulse * 1000) / 60);
    await until(() => first.length === 5 && second.length === 5);

    expect(first.map((frame) => frame.seq)).toEqual([0, 1, 2, 3, 4]);
    expect(first.every((frame) => frame.stripIndex === 0 && frame.colors.length === 180)).toBe(
      true,
    );
    expect(second).toEqual(first);
  });

  it('cada tira envía su índice', async () => {
    server = await startServer({ host: '127.0.0.1', port: 0, panelDir });
    const frames = await connect(server.url);
    const loop = loopOf(
      [
        { config: strip, outputs: [server.viewerOutput(0)] },
        { config: { ...strip, id: 'corta', ledCount: 10 }, outputs: [server.viewerOutput(1)] },
      ],
    );

    loop.tick(0);
    await until(() => frames.length === 2);

    expect(frames.map((frame) => [frame.seq, frame.stripIndex, frame.colors.length])).toEqual([
      [0, 0, 180],
      [0, 1, 30],
    ]);
  });

  it('al conectarse, cada navegador recibe la fuente de audio: el fichero, con su nombre', async () => {
    const source = { kind: 'file' as const, name: 'golpes.wav' };
    server = await startServer({ host: '127.0.0.1', port: 0, panelDir, source });
    const first = await connectAll(server.url);
    const second = await connectAll(server.url);

    await until(() => first.sources.length === 1 && second.sources.length === 1);

    expect(first.sources).toEqual([source]);
    expect(second.sources).toEqual([source]);
  });

  it('sin fuente de audio, cada navegador recibe que no hay ninguna', async () => {
    server = await startServer({ host: '127.0.0.1', port: 0, panelDir });
    const received = await connectAll(server.url);

    await until(() => received.sources.length === 1);

    expect(received.sources).toEqual([{ kind: 'none' }]);
  });

  it('en cada pulso, los dos navegadores reciben el mismo nivel, con el seq de los frames', async () => {
    server = await startServer({
      host: '127.0.0.1',
      port: 0,
      panelDir,
      source: { kind: 'file', name: 'tono.wav' },
    });
    const first = await connectAll(server.url);
    const second = await connectAll(server.url);
    const tone = Float32Array.from({ length: 44_100 }, (_, index) =>
      Math.sin((2 * Math.PI * 1000 * index) / 44_100),
    );
    const loop = loopOf([{ config: strip, outputs: [server.viewerOutput(0)] }], {
      audioSource: new MemoryAudioSource(tone, 44_100),
      levelOutputs: [server.levelOutput],
    });

    for (let pulse = 0; pulse < 3; pulse++) loop.tick((pulse * 1000) / 60);
    // El nivel de un pulso sale antes que sus frames: se esperan los dos.
    await until(
      () => first.levels.length === 3 && second.levels.length === 3 && first.frames.length === 3,
    );

    expect(first.levels.map(({ seq }) => seq)).toEqual(first.frames.map(({ seq }) => seq));
    expect(first.levels.every(({ level }) => Math.abs(level - Math.SQRT1_2) < 0.01)).toBe(true);
    expect(second.levels).toEqual(first.levels);
  });

  it('sin fuente de audio, ningún mensaje de nivel', async () => {
    server = await startServer({ host: '127.0.0.1', port: 0, panelDir });
    const received = await connectAll(server.url);
    const loop = loopOf([{ config: strip, outputs: [server.viewerOutput(0)] }], {
      levelOutputs: [server.levelOutput],
    });

    for (let pulse = 0; pulse < 3; pulse++) loop.tick((pulse * 1000) / 60);
    await until(() => received.frames.length === 3);

    expect(received.levels).toEqual([]);
  });

  it('en cada pulso, los dos navegadores reciben la misma posición, con el seq de los frames', async () => {
    server = await startServer({
      host: '127.0.0.1',
      port: 0,
      panelDir,
      source: { kind: 'file', name: 'rampa.wav' },
    });
    const first = await connectAll(server.url);
    const second = await connectAll(server.url);
    // Un fichero de 1 s a 60 Hz: la posición de cada pulso es su instante.
    const loop = loopOf([{ config: strip, outputs: [server.viewerOutput(0)] }], {
      audioSource: new MemoryAudioSource(new Float32Array(60), 60),
      positionOutputs: [server.positionOutput],
    });

    for (let pulse = 0; pulse < 3; pulse++) loop.tick((pulse * 1000) / 60);
    // La posición de un pulso sale antes que sus frames: se esperan los dos.
    await until(
      () =>
        first.positions.length === 3 && second.positions.length === 3 && first.frames.length === 3,
    );

    expect(first.positions.map(({ seq }) => seq)).toEqual(first.frames.map(({ seq }) => seq));
    expect(first.positions.map(({ position }) => position)).toEqual([0, 1 / 60, 2 / 60]);
    expect(second.positions).toEqual(first.positions);
  });

  it('sin fuente de audio, ningún mensaje de posición', async () => {
    server = await startServer({ host: '127.0.0.1', port: 0, panelDir });
    const received = await connectAll(server.url);
    const loop = loopOf([{ config: strip, outputs: [server.viewerOutput(0)] }], {
      positionOutputs: [server.positionOutput],
    });

    for (let pulse = 0; pulse < 3; pulse++) loop.tick((pulse * 1000) / 60);
    await until(() => received.frames.length === 3);

    expect(received.positions).toEqual([]);
  });
});

/** El estado de una tarjeta de sonido falsa: el test decide cuándo cambia. */
class FakeSoundcardStatus {
  private status: SourceStatus;
  private listeners: ((status: SourceStatus) => void)[] = [];

  constructor(status: SourceStatus) {
    this.status = status;
  }

  /** Como `onStatus` del adaptador: el estado actual al momento, después cada cambio, y la baja. */
  watch = (listener: (status: SourceStatus) => void): (() => void) => {
    this.listeners.push(listener);
    listener(this.status);
    return () => {
      this.listeners = this.listeners.filter((each) => each !== listener);
    };
  };

  get watchers(): number {
    return this.listeners.length;
  }

  set(status: SourceStatus): void {
    this.status = status;
    for (const listener of this.listeners) listener(status);
  }
}

const SOUNDCARD = { kind: 'soundcard' as const, name: 'Mixer de la mesa' };

describe('el estado de la tarjeta de sonido', () => {
  it.each(['connected', 'lost'] as const)(
    'al conectarse, un panel recibe la fuente y después el estado (%s)',
    async (status) => {
      const card = new FakeSoundcardStatus(status);
      server = await startServer({
        host: '127.0.0.1',
        port: 0,
        panelDir,
        source: SOUNDCARD,
        watchSourceStatus: card.watch,
      });
      const received = await connectAll(server.url);

      await until(() => received.statuses.length === 1);

      expect(received.sources).toEqual([SOUNDCARD]);
      expect(received.statuses).toEqual([status]);
      expect(received.types).toEqual([2, 5]);
    },
  );

  it('un panel que se conecta tras perderla recibe que está perdida', async () => {
    const card = new FakeSoundcardStatus('connected');
    server = await startServer({
      host: '127.0.0.1',
      port: 0,
      panelDir,
      source: SOUNDCARD,
      watchSourceStatus: card.watch,
    });

    card.set('lost');
    const received = await connectAll(server.url);
    await until(() => received.statuses.length === 1);

    expect(received.statuses).toEqual(['lost']);
  });

  it('cada cambio llega a todos los paneles conectados', async () => {
    const card = new FakeSoundcardStatus('lost');
    server = await startServer({
      host: '127.0.0.1',
      port: 0,
      panelDir,
      source: SOUNDCARD,
      watchSourceStatus: card.watch,
    });
    const first = await connectAll(server.url);
    const second = await connectAll(server.url);
    await until(() => first.statuses.length === 1 && second.statuses.length === 1);

    card.set('connected');
    await until(() => first.statuses.length === 2 && second.statuses.length === 2);

    expect(first.statuses).toEqual(['lost', 'connected']);
    expect(second.statuses).toEqual(['lost', 'connected']);
  });

  it('al cerrar el servidor, deja de escuchar el estado de la tarjeta', async () => {
    const card = new FakeSoundcardStatus('connected');
    const closing = await startServer({
      host: '127.0.0.1',
      port: 0,
      panelDir,
      source: SOUNDCARD,
      watchSourceStatus: card.watch,
    });
    expect(card.watchers).toBe(1);

    await closing.close();

    expect(card.watchers).toBe(0);
  });

  it('si no puede escuchar, falla y deja de escuchar el estado de la tarjeta', async () => {
    server = await startServer({ host: '127.0.0.1', port: 0, panelDir });
    const busy = Number(new URL(server.url).port);
    const card = new FakeSoundcardStatus('connected');

    await expect(
      startServer({ host: '127.0.0.1', port: busy, panelDir, watchSourceStatus: card.watch }),
    ).rejects.toThrow();
    expect(card.watchers).toBe(0);
  });

  it.each([
    ['con un fichero', { kind: 'file' as const, name: 'golpes.wav' }],
    ['sin fuente', undefined],
  ])('%s, ningún mensaje de estado', async (_name, source) => {
    server = await startServer({ host: '127.0.0.1', port: 0, panelDir, source });
    const received = await connectAll(server.url);
    const loop = loopOf([{ config: strip, outputs: [server.viewerOutput(0)] }]);

    loop.tick(0);
    await until(() => received.frames.length === 1);

    expect(received.statuses).toEqual([]);
    expect(received.types).toEqual([2, 1]);
  });
});

/** Las cabeceras y el cuerpo de una respuesta, juntos, para buscar en ellos la ruta del fichero. */
async function everythingIn(response: Response): Promise<string> {
  return [...response.headers.entries()].flat().join('\n') + (await response.text());
}

/**
 * Que el cuerpo de `response` sea, byte a byte, `expected`. Con `Buffer.equals` y no con `toEqual`,
 * que recorre los bytes uno a uno: con un WAV de 345 KB tardaba segundos en la CI con cobertura.
 */
async function expectBytes(response: Response, expected: Uint8Array): Promise<void> {
  const received = Buffer.from(await response.arrayBuffer());
  expect(
    received.equals(expected),
    `los bytes no coinciden (${received.length} recibidos, ${expected.length} esperados)`,
  ).toBe(true);
}

describe('el fichero de audio en /audio', () => {
  it('con un fichero como fuente, es el fichero, byte a byte, como audio WAV', async () => {
    server = await startServer({ host: '127.0.0.1', port: 0, panelDir, audioBytes: await golpes() });

    const response = await fetch(`${server.url}/audio`);

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('audio/wav');
    await expectBytes(response, await readFile(GOLPES));
  });

  it('las cabeceras no dicen dónde está el fichero en el disco', async () => {
    server = await startServer({ host: '127.0.0.1', port: 0, panelDir, audioBytes: await golpes() });

    const response = await fetch(`${server.url}/audio`);
    const headers = [...response.headers.entries()].flat().join('\n');
    await response.arrayBuffer();

    expect(headers).not.toContain('fixtures');
  });

  it('sin fuente de audio, responde que no existe, sin rutas del disco', async () => {
    server = await startServer({ host: '127.0.0.1', port: 0, panelDir });

    const response = await fetch(`${server.url}/audio`);

    expect(response.status).toBe(404);
    expect(await everythingIn(response)).not.toContain(panelDir);
  });

  it('sirve los bytes que recibió al arrancar, aunque el fichero cambie o se borre en el disco', async () => {
    const audioFile = join(panelDir, 'cambia.wav');
    await copyFile(GOLPES, audioFile);
    // Los bytes que leyó el motor al arrancar, los mismos que analiza.
    const audioBytes = new Uint8Array(await readFile(audioFile));
    server = await startServer({ host: '127.0.0.1', port: 0, panelDir, audioBytes });

    await writeFile(audioFile, 'otro fichero');
    const changed = await fetch(`${server.url}/audio`);
    await rm(audioFile);
    const removed = await fetch(`${server.url}/audio`);

    for (const response of [changed, removed]) {
      expect(response.status).toBe(200);
      await expectBytes(response, audioBytes);
    }
  });
});

const demo: StripConfig = {
  id: 'demo',
  name: 'Tira de prueba',
  output: { type: 'virtual' },
  ledCount: 60,
  effect: 'energy',
};

/** Los valores por defecto de cada efecto, con los que empieza cada tira. */
const DEFAULT_VALUES = { breathing: { color: '#FFA957', period: 4 }, energy: {} } as const;

/** Las tiras de `control` como las recibe el servidor: sus mandos, su foto y su aviso. */
function panelStripsOf(strips: StripConfig[], control: ControlBuffer): PanelStrips {
  return {
    ...control,
    snapshot: () => ({
      strips: strips.map(({ id, name, ledCount, output }, index) => {
        const { effect, values } = control.slot(index);
        return { id, name, ledCount, output, effect, values } as StripState;
      }),
    }),
  };
}

/** La app del motor, sin escuchar, con un búfer de control real para una tira. */
async function apiWith(strip: StripConfig, hasAudioSource: boolean) {
  const control = createControl({ strips: [strip], hasAudioSource });
  const built = await buildServer({ panelDir, strips: panelStripsOf([strip], control) });
  apps.push(built);
  return { app: built.app, control };
}

/** `PUT /api/strips/{stripId}/effect` con `body` tal cual, como texto JSON. */
function putEffect(app: EngineApp['app'], stripId: string, body: string) {
  return app.inject({
    method: 'PUT',
    url: `/api/strips/${stripId}/effect`,
    headers: { 'content-type': 'application/json' },
    payload: body,
  });
}

describe('la API: cambiar el efecto de una tira', () => {
  it('responde 200 con la tira, su efecto nuevo y sus valores, y la tira cambia', async () => {
    const { app, control } = await apiWith(demo, true);

    const response = await putEffect(app, 'demo', '{"effect":"breathing"}');

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      ...demo,
      effect: 'breathing',
      values: DEFAULT_VALUES.breathing,
    });
    expect(control.slot(0).effect).toBe('breathing');
  });

  it('responde 200 también si la tira ya tenía ese efecto', async () => {
    const { app } = await apiWith(demo, true);

    const response = await putEffect(app, 'demo', '{"effect":"energy"}');

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ ...demo, values: {} });
  });

  it('con una tira que no existe, responde 404 con un mensaje que la nombra', async () => {
    const { app } = await apiWith(demo, true);

    const response = await putEffect(app, 'luces', '{"effect":"breathing"}');

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ message: 'strip "luces" does not exist' });
  });

  it('con un efecto que no existe, responde 400 con { message } y la tira no cambia', async () => {
    const { app, control } = await apiWith(demo, true);

    const response = await putEffect(app, 'demo', '{"effect":"strobe"}');

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      message: '"strobe" is not an effect (available: `breathing`, `spectrum`, `scroll`, `energy`)',
    });
    expect(control.slot(0).effect).toBe('energy');
  });

  it.each([
    ['que no es JSON', '{"effect":'],
    ['sin efecto', '{}'],
    ['con campos de más', '{"effect":"breathing","speed":2}'],
    ['que no es un objeto', '"breathing"'],
  ])('con un cuerpo %s, responde 400 con { message } y la tira no cambia', async (_name, body) => {
    const { app, control } = await apiWith(demo, true);

    const response = await putEffect(app, 'demo', body);

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      message: 'the body must be a JSON object with the `effect` field and no other',
    });
    expect(control.slot(0).effect).toBe('energy');
  });

  it.each(['energy', 'scroll', 'spectrum'] as const)(
    'sin fuente de audio, %s, que es reactivo, responde 409 y la tira sigue igual',
    async (effect) => {
      const { app, control } = await apiWith({ ...demo, effect: 'breathing' }, false);

      const response = await putEffect(app, 'demo', JSON.stringify({ effect }));

      expect(response.statusCode).toBe(409);
      expect(response.json()).toEqual({
        message: `strip "demo", effect \`${effect}\`: needs an audio source`,
      });
      expect(control.slot(0).effect).toBe('breathing');
    },
  );

  it.each(['scroll', 'spectrum'] as const)(
    'con %s, que no tiene parámetros, responde 200 con valores {} y la tira lo pinta',
    async (effect) => {
      const { app, control } = await apiWith(demo, true);

      const response = await putEffect(app, 'demo', JSON.stringify({ effect }));

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({ ...demo, effect, values: {} });
      expect(control.slot(0).effect).toBe(effect);
    },
  );

  it('sin tiras, toda tira responde 404', async () => {
    const built = await buildServer({ panelDir });
    apps.push(built);

    const response = await putEffect(built.app, 'demo', '{"effect":"breathing"}');

    expect(response.statusCode).toBe(404);
  });
});

/** `PUT /api/strips/{stripId}/values` con `body` tal cual, como texto JSON. */
function putValues(app: EngineApp['app'], stripId: string, body: string) {
  return app.inject({
    method: 'PUT',
    url: `/api/strips/${stripId}/values`,
    headers: { 'content-type': 'application/json' },
    payload: body,
  });
}

describe('la API: cambiar los valores de una tira', () => {
  const breathingDemo: StripConfig = { ...demo, effect: 'breathing' };

  it('responde 200 con la tira, su efecto y sus valores nuevos, y la tira cambia', async () => {
    const { app, control } = await apiWith(breathingDemo, false);

    const response = await putValues(app, 'demo', '{"color":"#2040FF","period":7}');

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ ...breathingDemo, values: { color: '#2040FF', period: 7 } });
    expect(control.slot(0).values).toEqual({ color: '#2040FF', period: 7 });
  });

  it.each([
    [
      'un periodo fuera de rango',
      breathingDemo,
      '{"color":"#FFA957","period":25}',
      'strip "demo", effect `breathing`: `period` must be <= 20',
    ],
    [
      'un campo de más',
      breathingDemo,
      '{"color":"#FFA957","period":7,"speed":2}',
      'strip "demo", effect `breathing`: unknown `speed`',
    ],
    [
      'los valores de la respiración en una tira con energía',
      demo,
      '{"color":"#FFA957","period":7}',
      'strip "demo", effect `energy`: unknown `color`, `period`',
    ],
  ])('con %s, responde 400 con { message } y la tira no cambia', async (_name, strip, body, message) => {
    const { app, control } = await apiWith(strip, true);
    const before = control.slot(0).values;

    const response = await putValues(app, 'demo', body);

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ message });
    expect(control.slot(0).values).toBe(before);
  });

  it('con un cuerpo que no es JSON, responde 400 con { message }', async () => {
    const { app } = await apiWith(breathingDemo, false);

    const response = await putValues(app, 'demo', '{"period":');

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      message: 'the body must be a JSON object with all the values of the active effect',
    });
  });

  it('con una tira que no existe, responde 404 con un mensaje que la nombra', async () => {
    const { app } = await apiWith(breathingDemo, false);

    const response = await putValues(app, 'luces', '{"color":"#FFA957","period":7}');

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ message: 'strip "luces" does not exist' });
  });

  it('al volver a la respiración, el cambio de efecto responde 200 con los valores que dejó', async () => {
    const { app } = await apiWith(breathingDemo, true);
    await putValues(app, 'demo', '{"color":"#2040FF","period":7}');
    await putEffect(app, 'demo', '{"effect":"energy"}');

    const response = await putEffect(app, 'demo', '{"effect":"breathing"}');

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ ...breathingDemo, values: { color: '#2040FF', period: 7 } });
  });
});

describe('el OpenAPI de la API', () => {
  it('en /api/openapi.json describe la ruta con su cuerpo y sus respuestas 200, 400, 404 y 409', async () => {
    const { app } = await apiWith(demo, true);

    const response = await app.inject({ method: 'GET', url: '/api/openapi.json' });
    const document = response.json<{
      paths: Record<string, Record<string, { requestBody?: unknown; responses: object }>>;
    }>();
    const route = document.paths['/api/strips/{stripId}/effect']?.put;

    expect(response.statusCode).toBe(200);
    expect(route?.requestBody).toBeDefined();
    expect(Object.keys(route?.responses ?? {}).sort()).toEqual(['200', '400', '404', '409']);
  });

  it('solo describe la API, no el panel, el visor ni el fichero de audio', async () => {
    const { app } = await apiWith(demo, true);

    const document = (await app.inject({ method: 'GET', url: '/api/openapi.json' })).json<{
      paths: object;
    }>();

    expect(Object.keys(document.paths)).toEqual([
      '/api/strips/{stripId}/effect',
      '/api/strips/{stripId}/values',
      '/api/intensity',
    ]);
  });

  it('describe la ruta de los valores con su cuerpo, el rango del periodo y sus respuestas', async () => {
    const { app } = await apiWith(demo, true);

    const document = (await app.inject({ method: 'GET', url: '/api/openapi.json' })).json<{
      paths: Record<string, Record<string, { requestBody?: unknown; responses: object }>>;
    }>();
    const route = document.paths['/api/strips/{stripId}/values']?.put;

    expect(JSON.stringify(route?.requestBody)).toContain('"period":{"type":"number","minimum":1,"maximum":20');
    expect(Object.keys(route?.responses ?? {}).sort()).toEqual(['200', '400', '404']);
  });

  it('describe la ruta de la intensidad con su cuerpo, el rango de 0 a 1 y sus respuestas', async () => {
    const { app } = await apiWith(demo, true);

    const document = (await app.inject({ method: 'GET', url: '/api/openapi.json' })).json<{
      paths: Record<string, Record<string, { requestBody?: unknown; responses: object }>>;
    }>();
    const route = document.paths['/api/intensity']?.put;

    expect(JSON.stringify(route?.requestBody)).toContain(
      '"intensity":{"type":"number","minimum":0,"maximum":1}',
    );
    expect(Object.keys(route?.responses ?? {}).sort()).toEqual(['200', '400']);
  });
});

describe('las tiras que recibe cada panel', () => {
  const second: StripConfig = { ...demo, id: 'barra', name: 'Barra', ledCount: 30 };

  /** El motor escuchando, con las tiras «demo» (energía) y «barra» (energía) en un búfer real. */
  /** Lo que el mensaje cuenta de `strip`, sin su efecto ni sus valores. */
  function stateOf({ id, name, ledCount, output }: StripConfig) {
    return { id, name, ledCount, output };
  }

  async function startWithStrips(
    options: { source?: SourceMessage; card?: FakeSoundcardStatus } = {},
  ) {
    const strips = [demo, second];
    const control = createControl({ strips, hasAudioSource: true });
    server = await startServer({
      host: '127.0.0.1',
      port: 0,
      panelDir,
      ...(options.source ? { source: options.source } : {}),
      ...(options.card ? { watchSourceStatus: options.card.watch } : {}),
      strips: panelStripsOf(strips, control),
    });
    return { url: server.url, control };
  }

  it('al conectarse, un panel recibe las tiras en el orden del fichero, tras la fuente', async () => {
    const { url } = await startWithStrips();

    const received = await connectAll(url);
    await until(() => received.strips.length === 1);

    expect(received.types).toEqual([2, 6]);
    expect(received.strips[0]?.strips.map((strip) => strip.id)).toEqual(['demo', 'barra']);
  });

  it('con la tarjeta de sonido, las recibe después de la fuente y de su estado', async () => {
    const { url } = await startWithStrips({
      source: SOUNDCARD,
      card: new FakeSoundcardStatus('connected'),
    });

    const received = await connectAll(url);
    await until(() => received.strips.length === 1);

    expect(received.types).toEqual([2, 5, 6]);
  });

  it('el mensaje lleva solo el id, el nombre, los LEDs, la salida, el efecto y los valores de cada tira', async () => {
    const { url } = await startWithStrips();

    const received = await connectAll(url);
    await until(() => received.strips.length === 1);

    expect(received.strips[0]).toEqual({
      strips: [
        { ...stateOf(demo), effect: 'energy', values: {} },
        { ...stateOf(second), effect: 'energy', values: {} },
      ],
    });
  });

  it('un cambio de efecto llega a todos los paneles conectados', async () => {
    const { url, control } = await startWithStrips();
    const first = await connectAll(url);
    const other = await connectAll(url);
    await until(() => first.strips.length === 1 && other.strips.length === 1);

    control.setEffect('barra', 'breathing');
    await until(() => first.strips.length === 2 && other.strips.length === 2);

    for (const received of [first, other]) {
      expect(received.strips[1]?.strips.map((strip) => strip.effect)).toEqual([
        'energy',
        'breathing',
      ]);
    }
  });

  it('un cambio de valores llega a todos los paneles conectados, con los valores nuevos', async () => {
    const { url, control } = await startWithStrips();
    const first = await connectAll(url);
    const other = await connectAll(url);
    await until(() => first.strips.length === 1 && other.strips.length === 1);
    control.setEffect('barra', 'breathing');
    await until(() => first.strips.length === 2 && other.strips.length === 2);

    control.setValues('barra', { color: '#2040FF', period: 7 });
    await until(() => first.strips.length === 3 && other.strips.length === 3);

    for (const received of [first, other]) {
      expect(received.strips[2]?.strips[1]?.values).toEqual({ color: '#2040FF', period: 7 });
    }
  });

  it('al volver a un efecto, llegan los valores con que la tira lo dejó', async () => {
    const { url, control } = await startWithStrips();
    control.setEffect('barra', 'breathing');
    control.setValues('barra', { color: '#2040FF', period: 7 });
    control.setEffect('barra', 'energy');
    const received = await connectAll(url);
    await until(() => received.strips.length === 1);

    control.setEffect('barra', 'breathing');
    await until(() => received.strips.length === 2);

    expect(received.strips[1]?.strips[1]).toEqual({
      ...stateOf(second),
      effect: 'breathing',
      values: { color: '#2040FF', period: 7 },
    });
  });

  it('un panel que se conecta tras un cambio recibe el efecto que pinta el motor', async () => {
    const { url, control } = await startWithStrips();

    control.setEffect('demo', 'breathing');
    const received = await connectAll(url);
    await until(() => received.strips.length === 1);

    expect(received.strips[0]?.strips[0]?.effect).toBe('breathing');
  });

  it('al cerrar el servidor, deja de escuchar los cambios de las tiras', async () => {
    const strips = [demo];
    const control = createControl({ strips, hasAudioSource: true });
    let watching = 0;
    const closing = await startServer({
      host: '127.0.0.1',
      port: 0,
      panelDir,
      strips: {
        ...panelStripsOf(strips, control),
        watch: (listener) => {
          watching++;
          const unwatch = control.watch(listener);
          return () => {
            watching--;
            unwatch();
          };
        },
      },
    });
    expect(watching).toBe(1);

    await closing.close();

    expect(watching).toBe(0);
  });
});

/** La app del motor, sin escuchar, con un búfer de control real que da la intensidad. */
async function intensityApi() {
  const control = createControl({ strips: [demo], hasAudioSource: true });
  const built = await buildServer({
    panelDir,
    strips: panelStripsOf([demo], control),
    intensity: control,
  });
  apps.push(built);
  return { app: built.app, control };
}

/** `PUT /api/intensity` con `body` tal cual, como texto JSON. */
function putIntensity(app: EngineApp['app'], body: string) {
  return app.inject({
    method: 'PUT',
    url: '/api/intensity',
    headers: { 'content-type': 'application/json' },
    payload: body,
  });
}

// specs/intensity; decisión 4 del change instrument-intensity.
describe('la API: cambiar la intensidad', () => {
  it('responde 200 con la intensidad aplicada, y el búfer la tiene', async () => {
    const { app, control } = await intensityApi();

    const response = await putIntensity(app, '{"intensity":0.4}');

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ intensity: 0.4 });
    expect(control.intensity()).toBe(0.4);
  });

  it('responde 200 también si ya era la intensidad', async () => {
    const { app } = await intensityApi();

    const response = await putIntensity(app, '{"intensity":1}');

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ intensity: 1 });
  });

  it.each([
    ['por encima de 1', '{"intensity":1.5}'],
    ['por debajo de 0', '{"intensity":-0.1}'],
    ['que no es un número', '{"intensity":"alta"}'],
    ['sin intensidad', '{}'],
    ['con un campo de más', '{"intensity":0.5,"strip":"demo"}'],
    ['que no es JSON', '{"intensity":'],
    ['que no es un objeto', '0.5'],
  ])('con un cuerpo %s, responde 400 con { message } y no la cambia', async (_name, body) => {
    const { app, control } = await intensityApi();
    control.setIntensity(0.4);

    const response = await putIntensity(app, body);

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      message: 'the body must be a JSON object with the `intensity` field, a number from 0 to 1, and no other',
    });
    expect(control.intensity()).toBe(0.4);
  });
});

// specs/intensity; decisión 5 del change instrument-intensity.
describe('la intensidad que recibe cada panel', () => {
  async function startWithIntensity() {
    const control = createControl({ strips: [demo], hasAudioSource: true });
    server = await startServer({
      host: '127.0.0.1',
      port: 0,
      panelDir,
      strips: panelStripsOf([demo], control),
      intensity: control,
    });
    return { url: server.url, control };
  }

  it('al conectarse, un panel recibe la intensidad actual, después de las tiras', async () => {
    const { url, control } = await startWithIntensity();
    control.setIntensity(0.4);

    const received = await connectAll(url);
    await until(() => received.intensities.length === 1);

    expect(received.types).toEqual([2, 6, 7]);
    expect(received.intensities).toEqual([0.4]);
  });

  it('un cambio llega a todos los paneles conectados, sin volver a enviar las tiras', async () => {
    const { url, control } = await startWithIntensity();
    const first = await connectAll(url);
    const other = await connectAll(url);
    await until(() => first.intensities.length === 1 && other.intensities.length === 1);

    control.setIntensity(0.25);
    await until(() => first.intensities.length === 2 && other.intensities.length === 2);

    for (const received of [first, other]) {
      expect(received.intensities).toEqual([1, 0.25]);
      expect(received.strips).toHaveLength(1);
    }
  });

  it('un cambio por la API también llega a los paneles', async () => {
    const { url } = await startWithIntensity();
    const received = await connectAll(url);
    await until(() => received.intensities.length === 1);

    await fetch(`${url}/api/intensity`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: '{"intensity":0.07}',
    });
    await until(() => received.intensities.length === 2);

    expect(received.intensities).toEqual([1, 0.07]);
  });

  it('una intensidad que no cambia no envía nada', async () => {
    const { url, control } = await startWithIntensity();
    const received = await connectAll(url);
    await until(() => received.intensities.length === 1);

    control.setIntensity(1);
    control.setIntensity(0.3);
    await until(() => received.intensities.length === 2);

    expect(received.intensities).toEqual([1, 0.3]);
  });

  it('al cerrar el servidor, deja de escuchar los cambios de la intensidad', async () => {
    const control = createControl({ strips: [demo], hasAudioSource: true });
    let watching = 0;
    const closing = await startServer({
      host: '127.0.0.1',
      port: 0,
      panelDir,
      intensity: {
        ...control,
        watchIntensity: (listener) => {
          watching++;
          const unwatch = control.watchIntensity(listener);
          return () => {
            watching--;
            unwatch();
          };
        },
      },
    });
    expect(watching).toBe(1);

    await closing.close();

    expect(watching).toBe(0);
  });
});

// Requisito «Todos los errores de la API responden `{ message }`» del change api-error-contract.
describe('el contrato de errores de la API', () => {
  it.each([
    ['PUT', '/api/strips', 'the API has no route PUT /api/strips'],
    // El comodín del panel (`@fastify/static`) atrapa los GET antes que la API: decisión 1.
    ['GET', '/api/nada?x=1', 'the API has no route GET /api/nada'],
  ] as const)('%s %s responde 404 con solo { message }', async (method, url, message) => {
    const { app } = await intensityApi();

    const response = await app.inject({ method, url });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ message });
  });

  it('un cuerpo que no es JSON responde 415 con solo { message } y la tira no cambia', async () => {
    const { app, control } = await apiWith(demo, true);

    const response = await app.inject({
      method: 'PUT',
      url: '/api/strips/demo/effect',
      headers: { 'content-type': 'application/xml' },
      payload: '<effect>breathing</effect>',
    });

    expect(response.statusCode).toBe(415);
    expect(response.json()).toEqual({
      message: 'the body must be JSON (Content-Type: application/json)',
    });
    expect(control.slot(0).effect).toBe('energy');
  });

  it('un cuerpo de más de 1 MiB responde 413 con solo { message } y no cambia nada', async () => {
    const { app, control } = await intensityApi();
    control.setIntensity(0.4);

    const response = await putIntensity(app, JSON.stringify({ intensity: 1, x: 'x'.repeat(2 ** 20) }));

    expect(response.statusCode).toBe(413);
    expect(response.json()).toEqual({ message: 'the body is larger than 1 MiB' });
    expect(control.intensity()).toBe(0.4);
  });

  it.each([
    ['un JSON roto', '{bad', 400, 'the body is not valid JSON'],
    ['de más de 1 MiB', JSON.stringify({ x: 'x'.repeat(2 ** 20) }), 413, 'the body is larger than 1 MiB'],
  ] as const)(
    'una ruta de la API que no existe, con un cuerpo %s, responde con solo { message }',
    async (_name, payload, status, message) => {
      const { app } = await intensityApi();

      const response = await app.inject({
        method: 'PUT',
        url: '/api/nada',
        headers: { 'content-type': 'application/json' },
        payload,
      });

      expect(response.statusCode).toBe(status);
      expect(response.json()).toEqual({ message });
    },
  );

  it('una URL de la API mal codificada responde 400 con solo { message }', async () => {
    const { app, control } = await apiWith(demo, true);

    const response = await putEffect(app, '%zz', '{"effect":"breathing"}');

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ message: 'the URL is not valid' });
    expect(control.slot(0).effect).toBe('energy');
  });

  it('lo que no es la API no cambia: una URL mal codificada da el 400 de Fastify', async () => {
    const { app } = await intensityApi();

    const response = await app.inject({ method: 'GET', url: '/%zz' });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({ code: 'FST_ERR_BAD_URL', statusCode: 400 });
  });

  it('lo que no es la API no cambia: /audio sin fichero sigue en texto plano', async () => {
    const { app } = await intensityApi();

    const response = await app.inject({ method: 'GET', url: '/audio' });

    expect(response.statusCode).toBe(404);
    expect(response.headers['content-type']).toMatch(/^text\/plain/);
  });

  it('lo que no es la API no cambia: una ruta del panel que no existe da el 404 de Fastify', async () => {
    const { app } = await intensityApi();

    const response = await app.inject({ method: 'GET', url: '/nada.js' });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({
      message: 'Route GET:/nada.js not found',
      error: 'Not Found',
      statusCode: 404,
    });
  });
});
