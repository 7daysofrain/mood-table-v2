import { describe, expect, it } from 'vitest';

import { isCurrent, pullRequestBranch, pullRequestState } from './github-app.ts';

interface Call {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: unknown;
}

function fakeFetch(responses: Record<string, { status: number; body: unknown }>) {
  const calls: Call[] = [];
  const fetch = ((input: string | URL | Request, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : input.toString();
    const method = init?.method ?? 'GET';
    calls.push({
      url,
      method,
      headers: init?.headers as Record<string, string>,
      body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined,
    });
    const response = responses[`${method} ${url}`];
    if (!response) return Promise.reject(new Error(`petición inesperada: ${method} ${url}`));
    return Promise.resolve(new Response(JSON.stringify(response.body), { status: response.status }));
  }) as typeof globalThis.fetch;
  return { fetch, calls };
}

describe('la rama de la PR', () => {
  it('la lee de GitHub con el token de instalación', async () => {
    const { fetch, calls } = fakeFetch({
      'GET https://api.github.com/repos/7daysofrain/mood-table-v2/pulls/12': {
        status: 200,
        body: { head: { ref: '7daysofrain/moo-193-arreglar', sha: 'abc123' } },
      },
    });

    const branch = await pullRequestBranch(fetch, 'ghs_token', '7daysofrain/mood-table-v2', 12);

    expect(branch).toBe('7daysofrain/moo-193-arreglar');
    expect(calls[0]?.headers.authorization).toBe('Bearer ghs_token');
  });

  it('si GitHub no la da, lanza con su estado y sin el token', async () => {
    const { fetch } = fakeFetch({
      'GET https://api.github.com/repos/7daysofrain/mood-table-v2/pulls/12': { status: 404, body: {} },
    });

    const attempt = pullRequestBranch(fetch, 'ghs_token', '7daysofrain/mood-table-v2', 12);

    await expect(attempt).rejects.toThrow(/404/);
    await expect(attempt).rejects.not.toThrow(/ghs_token/);
  });
});

describe('el estado de la PR antes del push (design.md decisión 6)', () => {
  const pull = (state: string, labels: string[], sha: string) => ({
    'GET https://api.github.com/repos/7daysofrain/mood-table-v2/pulls/12': {
      status: 200,
      body: { state, head: { ref: 'rama', sha }, labels: labels.map((name) => ({ name })) },
    },
  });

  it('lee si está abierta, si está detenida y su cabeza, con el token de instalación', async () => {
    const { fetch, calls } = fakeFetch(pull('open', ['babysitter:stop'], 'abc123'));

    const state = await pullRequestState(fetch, 'ghs_token', '7daysofrain/mood-table-v2', 12);

    expect(state).toEqual({ open: true, stopped: true, headSha: 'abc123' });
    expect(calls[0]?.headers.authorization).toBe('Bearer ghs_token');
  });

  it.each([
    ['abierta, sin detener y en el SHA del trabajo', { open: true, stopped: false, headSha: 'abc123' }, true],
    ['cerrada o integrada', { open: false, stopped: false, headSha: 'abc123' }, false],
    ['detenida', { open: true, stopped: true, headSha: 'abc123' }, false],
    ['con otra cabeza', { open: true, stopped: false, headSha: 'def456' }, false],
  ])('%s', (_, state, expected) => {
    expect(isCurrent(state, 'abc123')).toBe(expected);
  });
});

