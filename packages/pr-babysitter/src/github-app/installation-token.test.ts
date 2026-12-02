import { createVerify, generateKeyPairSync } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { GitHubRequestRejectedError } from '../core/ports.ts';

import { appJwt, installationToken } from './installation-token.ts';

const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const privateKeyPem = privateKey.export({ type: 'pkcs1', format: 'pem' }).toString();

const app = { clientId: 'Iv23liPrBabysitter', privateKey: privateKeyPem };
const now = new Date('2026-11-27T10:00:00Z');

function decode(part: string): unknown {
  return JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));
}

describe('el JWT de la App (design.md decisión 2)', () => {
  it('va firmado con RS256 por la clave privada, con la App como emisor', () => {
    const [header, payload, signature] = appJwt(app, now).split('.') as [string, string, string];

    expect(decode(header)).toEqual({ alg: 'RS256', typ: 'JWT' });
    const verify = createVerify('RSA-SHA256');
    verify.update(`${header}.${payload}`);
    expect(verify.verify(publicKey, signature, 'base64url')).toBe(true);
    expect(decode(payload)).toMatchObject({ iss: 'Iv23liPrBabysitter' });
  });

  it('vale de un minuto antes a nueve después, dentro de los diez que admite GitHub', () => {
    const payload = decode(appJwt(app, now).split('.')[1] as string) as { iat: number; exp: number };
    const seconds = now.getTime() / 1000;

    expect(payload.iat).toBe(seconds - 60);
    expect(payload.exp).toBe(seconds + 9 * 60);
  });
});

interface Call {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: unknown;
}

interface FakeResponse {
  status: number;
  body: unknown;
  headers?: Record<string, string>;
}

function fakeFetch(responses: Record<string, FakeResponse>) {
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
    return Promise.resolve(
      new Response(JSON.stringify(response.body), {
        status: response.status,
        ...(response.headers ? { headers: response.headers } : {}),
      }),
    );
  }) as typeof globalThis.fetch;
  return { fetch, calls };
}

describe('el token de instalación', () => {
  it('busca la instalación del repo y pide un token limitado a ese repo, con el JWT', async () => {
    const { fetch, calls } = fakeFetch({
      'GET https://api.github.com/repos/7daysofrain/mood-table-v2/installation': {
        status: 200,
        body: { id: 4242 },
      },
      'POST https://api.github.com/app/installations/4242/access_tokens': {
        status: 201,
        body: { token: 'ghs_token', expires_at: '2026-11-27T11:00:00Z' },
      },
    });

    const token = await installationToken(fetch, app, '7daysofrain/mood-table-v2', now);

    expect(token).toEqual({ token: 'ghs_token', expiresAt: '2026-11-27T11:00:00Z' });
    expect(calls).toHaveLength(2);
    for (const call of calls) {
      expect(call.headers.authorization).toMatch(/^Bearer [\w-]+\.[\w-]+\.[\w-]+$/);
      expect(call.headers.accept).toBe('application/vnd.github+json');
    }
    expect(calls[1]?.body).toEqual({ repositories: ['mood-table-v2'] });
  });

  it('si la App no está instalada en el repo, lo dice', async () => {
    const { fetch } = fakeFetch({
      'GET https://api.github.com/repos/7daysofrain/mood-table-v2/installation': {
        status: 404,
        body: { message: 'Not Found' },
      },
    });

    await expect(installationToken(fetch, app, '7daysofrain/mood-table-v2', now)).rejects.toThrow(
      /no está instalada en 7daysofrain\/mood-table-v2/,
    );
  });

  it('si GitHub no da un id de instalación entero, lanza sin pedir el token', async () => {
    const { fetch, calls } = fakeFetch({
      'GET https://api.github.com/repos/7daysofrain/mood-table-v2/installation': {
        status: 200,
        body: { id: '../../user' },
      },
    });

    await expect(installationToken(fetch, app, '7daysofrain/mood-table-v2', now)).rejects.toThrow(
      /instalación/,
    );
    expect(calls).toHaveLength(1);
  });

  it('si GitHub rechaza el token, lanza con su estado y sin el JWT', async () => {
    const { fetch } = fakeFetch({
      'GET https://api.github.com/repos/7daysofrain/mood-table-v2/installation': {
        status: 200,
        body: { id: 4242 },
      },
      'POST https://api.github.com/app/installations/4242/access_tokens': {
        status: 401,
        body: { message: 'A JSON web token could not be decoded' },
      },
    });

    const attempt = installationToken(fetch, app, '7daysofrain/mood-table-v2', now);

    await expect(attempt).rejects.toThrow(/401/);
    await expect(attempt).rejects.not.toThrow(/Bearer/);
  });
});

const INSTALLATION_URL = 'GET https://api.github.com/repos/7daysofrain/mood-table-v2/installation';
const TOKEN_URL = 'POST https://api.github.com/app/installations/4242/access_tokens';
const installed = { [INSTALLATION_URL]: { status: 200, body: { id: 4242 } } };

/** El error con el que acaba `installationToken`, para mirarlo entero. */
async function failure(fetch: typeof globalThis.fetch): Promise<Error> {
  try {
    await installationToken(fetch, app, '7daysofrain/mood-table-v2', now);
  } catch (error) {
    return error as Error;
  }
  throw new Error('installationToken no ha lanzado');
}

describe('los fallos del token de la App (change pr-app-identity, decisión 2)', () => {
  it.each<[string, Record<string, FakeResponse>]>([
    ['la App no está instalada en el repo (404)', { [INSTALLATION_URL]: { status: 404, body: {} } }],
    ['GitHub no da la instalación (403 sin límite de la API)', { [INSTALLATION_URL]: { status: 403, body: {} } }],
    ['GitHub rechaza el JWT al pedir el token (401)', { ...installed, [TOKEN_URL]: { status: 401, body: {} } }],
    ['GitHub rechaza la petición del token (422)', { ...installed, [TOKEN_URL]: { status: 422, body: {} } }],
  ])('%s: no se arregla solo, es una petición rechazada', async (_, responses) => {
    const error = await failure(fakeFetch(responses).fetch);

    expect(error).toBeInstanceOf(GitHubRequestRejectedError);
  });

  it.each<[string, Record<string, FakeResponse>]>([
    ['un 5xx al pedir la instalación', { [INSTALLATION_URL]: { status: 502, body: {} } }],
    ['un 5xx al pedir el token', { ...installed, [TOKEN_URL]: { status: 503, body: {} } }],
    ['el límite de la API (429)', { [INSTALLATION_URL]: { status: 429, body: {} } }],
    [
      'el límite de la API (403 sin peticiones restantes)',
      { [INSTALLATION_URL]: { status: 403, body: {}, headers: { 'x-ratelimit-remaining': '0' } } },
    ],
    [
      'el límite secundario de la API (403 con retry-after)',
      { ...installed, [TOKEN_URL]: { status: 403, body: {}, headers: { 'retry-after': '60' } } },
    ],
  ])('%s: se arregla solo, lanza el error tal cual para reintentarlo', async (_, responses) => {
    const error = await failure(fakeFetch(responses).fetch);

    expect(error).not.toBeInstanceOf(GitHubRequestRejectedError);
    expect(error.message).toMatch(/\d{3}/);
  });

  it('un error de red llega tal cual, para reintentarlo', async () => {
    const network = new TypeError('fetch failed');
    const fetch = (() => Promise.reject(network)) as typeof globalThis.fetch;

    await expect(failure(fetch)).resolves.toBe(network);
  });

  it.each<[string, Record<string, FakeResponse>]>([
    ['la App no está instalada', { [INSTALLATION_URL]: { status: 404, body: {} } }],
    ['GitHub rechaza la instalación', { [INSTALLATION_URL]: { status: 403, body: {} } }],
    ['GitHub rechaza el token', { ...installed, [TOKEN_URL]: { status: 401, body: {} } }],
    ['un 5xx', { [INSTALLATION_URL]: { status: 500, body: {} } }],
  ])('si %s, el mensaje no lleva el JWT', async (_, responses) => {
    const { fetch, calls } = fakeFetch(responses);

    const error = await failure(fetch);

    const jwt = calls[0]?.headers.authorization?.replace('Bearer ', '') ?? '';
    expect(jwt).not.toBe('');
    for (const part of jwt.split('.')) expect(error.message).not.toContain(part);
    expect(error.message).not.toMatch(/Bearer/);
  });
});
