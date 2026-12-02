/**
 * El token de la GitHub App del PR Babysitter (D128, D136): un JWT firmado con su clave privada, la
 * instalación del repo y un token de instalación (dura 1 h), limitado a ese repo. Lo usan el *fixer*,
 * para subir los arreglos, y el babysitter, para publicar el resumen del triaje y relanzar (change
 * pr-app-identity, decisión 2). Un *ruleset* sobre `main` le impide integrar o actualizar `main`.
 */
import { createSign } from 'node:crypto';

import * as z from 'zod';

export const GITHUB_API = 'https://api.github.com';

const INSTALLATION = z.object({ id: z.number().int().positive() });

/** Lo que identifica a la App: su *client ID* y su clave privada en PEM. */
export interface GitHubApp {
  clientId: string;
  privateKey: string;
}

export interface InstallationToken {
  token: string;
  expiresAt: string;
}

function base64url(value: string | Buffer): string {
  return Buffer.from(value).toString('base64url');
}

/**
 * El JWT con el que la App se presenta a GitHub: RS256, con la App como emisor. Vale de un minuto
 * antes (por si el reloj de GitHub va por detrás) a nueve después: GitHub admite diez como mucho.
 */
export function appJwt(app: GitHubApp, now: Date): string {
  const seconds = Math.floor(now.getTime() / 1000);
  const header = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const payload = base64url(JSON.stringify({ iat: seconds - 60, exp: seconds + 9 * 60, iss: app.clientId }));
  const signer = createSign('RSA-SHA256');
  signer.update(`${header}.${payload}`);
  return `${header}.${payload}.${signer.sign(app.privateKey, 'base64url')}`;
}

/** Las cabeceras de una petición a la API de GitHub con `bearer` (el JWT o un token de instalación). */
export function githubHeaders(bearer: string): Record<string, string> {
  return {
    authorization: `Bearer ${bearer}`,
    accept: 'application/vnd.github+json',
    'x-github-api-version': '2022-11-28',
  };
}

/**
 * Un token de instalación de la App limitado a `repository` (`owner/name`). Lanza si la App no está
 * instalada en el repo o si GitHub rechaza la petición; el mensaje nunca lleva el JWT.
 */
export async function installationToken(
  fetch: typeof globalThis.fetch,
  app: GitHubApp,
  repository: string,
  now: Date,
): Promise<InstallationToken> {
  const jwt = appJwt(app, now);
  const installation = await fetch(`${GITHUB_API}/repos/${repository}/installation`, {
    headers: githubHeaders(jwt),
  });
  if (installation.status === 404) {
    throw new Error(`La App del PR Babysitter no está instalada en ${repository}`);
  }
  if (!installation.ok) {
    throw new Error(`GitHub no da la instalación de la App en ${repository}: ${installation.status}`);
  }
  // El id va en la ruta de la siguiente petición: solo un entero positivo.
  const parsed = INSTALLATION.safeParse(await installation.json());
  if (!parsed.success) {
    throw new Error(`GitHub da una instalación de la App sin un id válido en ${repository}`);
  }
  const { id } = parsed.data;

  const name = repository.split('/')[1];
  const response = await fetch(`${GITHUB_API}/app/installations/${id}/access_tokens`, {
    method: 'POST',
    headers: githubHeaders(jwt),
    body: JSON.stringify({ repositories: [name] }),
  });
  if (!response.ok) {
    throw new Error(`GitHub no da el token de instalación de la App: ${response.status}`);
  }
  const body = (await response.json()) as { token: string; expires_at: string };
  return { token: body.token, expiresAt: body.expires_at };
}
