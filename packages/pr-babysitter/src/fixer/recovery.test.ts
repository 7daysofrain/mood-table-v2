import { describe, expect, it } from 'vitest';

import { fixJob } from './fixtures.ts';
import { recoverJobs } from './recovery.ts';
import { JobStore } from './store.ts';

/** Un trabajo que estaba en marcha cuando el *fixer* se cayó, tras `attempts` intentos. */
function interruptedJob(store: JobStore, attempts: number, sha = 'abc123') {
  store.enqueue(fixJob({ number: 12, sha }));
  for (let attempt = 0; attempt < attempts; attempt += 1) store.start(12, sha);
}

describe('un trabajo interrumpido se reintenta una vez (design.md decisión 9)', () => {
  it('en su primer intento y con la PR en su SHA, vuelve a la cola, desde cero', async () => {
    const store = new JobStore(':memory:');
    interruptedJob(store, 1);

    await recoverJobs(store, () => Promise.resolve(true));

    expect(store.status(12, 'abc123')).toEqual({ state: 'queued' });
    expect(store.next()).toMatchObject({ number: 12, sha: 'abc123' });
  });

  it('en el segundo intento queda interrumpido, y el grafo avisa', async () => {
    const store = new JobStore(':memory:');
    interruptedJob(store, 2);

    await recoverJobs(store, () => Promise.resolve(true));

    expect(store.status(12, 'abc123')).toEqual({ state: 'interrupted' });
    expect(store.next()).toBeUndefined();
  });

  it('con la PR cambiada (otra cabeza, cerrada o detenida), queda obsoleto sin reintentar', async () => {
    const store = new JobStore(':memory:');
    interruptedJob(store, 1);

    await recoverJobs(store, () => Promise.resolve(false));

    expect(store.status(12, 'abc123')).toEqual({ state: 'obsolete' });
    expect(store.next()).toBeUndefined();
  });

  it('pregunta por la PR y el SHA de cada trabajo en marcha, y no toca los demás', async () => {
    const store = new JobStore(':memory:');
    interruptedJob(store, 1, 'abc123');
    store.enqueue(fixJob({ number: 30, sha: 'queued' }));
    const asked: [number, string][] = [];

    await recoverJobs(store, (number, sha) => {
      asked.push([number, sha]);
      return Promise.resolve(true);
    });

    expect(asked).toEqual([[12, 'abc123']]);
    expect(store.status(30, 'queued')).toEqual({ state: 'queued' });
  });

  it('si no puede leer la PR, lo deja en marcha y lo dice en el log', async () => {
    const store = new JobStore(':memory:');
    interruptedJob(store, 1);
    const lines: string[] = [];

    await recoverJobs(store, () => Promise.reject(new Error('GitHub no contesta')), (line) => lines.push(line));

    expect(store.status(12, 'abc123')).toEqual({ state: 'running' });
    expect(lines.join('\n')).toMatch(/PR #12.*GitHub no contesta/);
  });
});
