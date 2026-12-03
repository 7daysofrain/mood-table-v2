/**
 * El token de la GitHub App del PR Babysitter como proveedor del cliente de GitHub (change
 * pr-app-identity, decisión 3; D136): con él, el babysitter publica el resumen del triaje y relanza
 * las comprobaciones a nombre de la App.
 *
 * El token dura una hora: se guarda hasta cinco minutos antes de que caduque, para no pedir uno por
 * escritura, y dos escrituras a la vez comparten la misma petición. Un fallo no se guarda: la vez
 * siguiente se vuelve a pedir. Si GitHub rechaza la petición (la App no está instalada, la clave no
 * vale), el error es `GitHubRequestRejectedError` (decisión 2), y la escritura se trata como hoy un
 * rechazo, sin caer al PAT.
 */
import {
  installationToken,
  type GitHubApp,
  type InstallationToken,
} from '../github-app/installation-token.ts';

/** Cuánto antes de que caduque se deja de usar un token: el que se pide ahora tiene una hora. */
const MARGIN_MS = 5 * 60_000;

export interface AppTokenProviderOptions {
  app: GitHubApp;
  /** El repo en el que está instalada la App (`owner/name`). */
  repository: string;
  /** Para los tests; por defecto, el `fetch` de Node. */
  fetch?: typeof globalThis.fetch;
  /** Para los tests; por defecto, la hora del sistema. */
  now?: () => Date;
}

export interface AppTokenProvider {
  /** El token de instalación: el guardado si le quedan más de cinco minutos, o uno nuevo. */
  token: () => Promise<string>;
  /** Olvida el token guardado: lo usa el cliente tras un 401, para que la siguiente pida otro. */
  invalidate: () => void;
}

export function createAppTokenProvider({
  app,
  repository,
  fetch = globalThis.fetch,
  now = () => new Date(),
}: AppTokenProviderOptions): AppTokenProvider {
  let cached: InstallationToken | null = null;
  let pending: Promise<InstallationToken> | null = null;

  const fresh = (token: InstallationToken) =>
    new Date(token.expiresAt).getTime() - MARGIN_MS > now().getTime();

  return {
    async token() {
      if (cached && fresh(cached)) return cached.token;
      pending ??= installationToken(fetch, app, repository, now()).finally(() => {
        pending = null;
      });
      cached = await pending;
      return cached.token;
    },
    invalidate() {
      cached = null;
    },
  };
}
