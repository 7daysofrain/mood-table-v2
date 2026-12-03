/**
 * El proveedor del token de la GitHub App del PR Babysitter (change pr-app-identity, decisión 3), con
 * un `fetch` falso que da la instalación del repo y tokens de una hora.
 */
import { generateKeyPairSync } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { fakeFetch, json } from '../../test/fake-github.ts';
import { GitHubRequestRejectedError } from '../core/ports.ts';
import { createAppTokenProvider } from './app-token.ts';

const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const app = {
  clientId: 'Iv23liPrBabysitter',
  privateKey: privateKey.export({ type: 'pkcs1', format: 'pem' }).toString(),
};

const INSTALLATION = 'https://api.github.com/repos/7daysofrain/mood-table-v2/installation';
const ACCESS_TOKENS = 'https://api.github.com/app/installations/4242/access_tokens';
const MINUTE = 60_000;

/** GitHub con la App instalada: cada token que da caduca una hora después de `clock`. */
function github(clock: { now: Date }) {
  let issued = 0;
  return fakeFetch(({ method, url }) => {
    if (method === 'GET' && url === INSTALLATION) return json('{"id":4242}');
    if (method === 'POST' && url === ACCESS_TOKENS) {
      issued += 1;
      const expiresAt = new Date(clock.now.getTime() + 60 * MINUTE).toISOString();
      return json(JSON.stringify({ token: `ghs_${issued}`, expires_at: expiresAt }), 201);
    }
    return json('{"message":"Not Found"}', 404);
  });
}

function provider(fetch: typeof globalThis.fetch, clock: { now: Date }) {
  return createAppTokenProvider({
    app,
    repository: '7daysofrain/mood-table-v2',
    fetch,
    now: () => clock.now,
  });
}

const tokenRequests = (calls: { url: string }[]) => calls.filter(({ url }) => url === ACCESS_TOKENS);

describe('el token de la App (change pr-app-identity, decisión 3)', () => {
  it('lo pide la primera vez y lo reutiliza mientras le quedan más de cinco minutos', async () => {
    const clock = { now: new Date('2026-12-02T10:00:00Z') };
    const { fetch, calls } = github(clock);
    const appToken = provider(fetch, clock);

    await expect(appToken.token()).resolves.toBe('ghs_1');
    clock.now = new Date(clock.now.getTime() + 54 * MINUTE);
    await expect(appToken.token()).resolves.toBe('ghs_1');

    expect(tokenRequests(calls)).toHaveLength(1);
  });

  it('a cinco minutos de que caduque, pide otro', async () => {
    const clock = { now: new Date('2026-12-02T10:00:00Z') };
    const { fetch, calls } = github(clock);
    const appToken = provider(fetch, clock);

    await appToken.token();
    clock.now = new Date(clock.now.getTime() + 55 * MINUTE);

    await expect(appToken.token()).resolves.toBe('ghs_2');
    expect(tokenRequests(calls)).toHaveLength(2);
  });

  it('dos peticiones a la vez comparten una sola petición del token', async () => {
    const clock = { now: new Date('2026-12-02T10:00:00Z') };
    const { fetch, calls } = github(clock);
    const appToken = provider(fetch, clock);

    const tokens = await Promise.all([appToken.token(), appToken.token()]);

    expect(tokens).toEqual(['ghs_1', 'ghs_1']);
    expect(tokenRequests(calls)).toHaveLength(1);
  });

  it('tras invalidarlo, pide uno nuevo', async () => {
    const clock = { now: new Date('2026-12-02T10:00:00Z') };
    const { fetch, calls } = github(clock);
    const appToken = provider(fetch, clock);

    await appToken.token();
    appToken.invalidate();

    await expect(appToken.token()).resolves.toBe('ghs_2');
    expect(tokenRequests(calls)).toHaveLength(2);
  });

  it('si GitHub no lo da, lanza su error y no lo guarda: la vez siguiente lo vuelve a pedir', async () => {
    const clock = { now: new Date('2026-12-02T10:00:00Z') };
    let installed = false;
    const { fetch, calls } = fakeFetch(({ method, url }) => {
      if (url === INSTALLATION) return installed ? json('{"id":4242}') : json('{}', 404);
      if (method === 'POST' && url === ACCESS_TOKENS) {
        return json('{"token":"ghs_1","expires_at":"2026-12-02T11:00:00Z"}', 201);
      }
      return json('{}', 404);
    });
    const appToken = provider(fetch, clock);

    await expect(appToken.token()).rejects.toBeInstanceOf(GitHubRequestRejectedError);
    installed = true;

    await expect(appToken.token()).resolves.toBe('ghs_1');
    expect(calls.filter(({ url }) => url === INSTALLATION)).toHaveLength(2);
  });
});
