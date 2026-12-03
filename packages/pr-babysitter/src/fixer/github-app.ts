/**
 * Lo que el *fixer* lee de la PR con el token de instalación de la App del PR Babysitter (change
 * pr-fixer, decisión 2; D128). El token lo da `src/github-app/` (change pr-app-identity, decisión 2).
 */
import * as z from 'zod';

import { STOP_LABEL } from '../core/pull-request.ts';
import { GITHUB_API, githubHeaders as headers } from '../github-app/installation-token.ts';

/** La rama de la PR, leída de GitHub con el token de instalación. El mensaje de error no lleva el token. */
export async function pullRequestBranch(
  fetch: typeof globalThis.fetch,
  token: string,
  repository: string,
  pullRequestNumber: number,
): Promise<string> {
  const response = await fetch(`${GITHUB_API}/repos/${repository}/pulls/${pullRequestNumber}`, {
    headers: headers(token),
  });
  if (!response.ok) {
    throw new Error(`GitHub no da la PR #${pullRequestNumber} de ${repository}: ${response.status}`);
  }
  const body = (await response.json()) as { head: { ref: string } };
  return body.head.ref;
}

/** Lo que el *fixer* mira de la PR antes del push y al arrancar (decisiones 6 y 9). */
export interface PullRequestState {
  open: boolean;
  /** Si tiene la etiqueta que detiene el seguimiento (`babysitter:stop`). */
  stopped: boolean;
  headSha: string;
}

const PULL_STATE = z.object({
  state: z.string(),
  head: z.object({ sha: z.string() }),
  labels: z.array(z.object({ name: z.string() })),
});

/** El estado de la PR, leído de GitHub con el token de instalación. El mensaje de error no lleva el token. */
export async function pullRequestState(
  fetch: typeof globalThis.fetch,
  token: string,
  repository: string,
  pullRequestNumber: number,
): Promise<PullRequestState> {
  const response = await fetch(`${GITHUB_API}/repos/${repository}/pulls/${pullRequestNumber}`, {
    headers: headers(token),
  });
  if (!response.ok) {
    throw new Error(`GitHub no da la PR #${pullRequestNumber} de ${repository}: ${response.status}`);
  }
  const pull = PULL_STATE.parse(await response.json());
  return {
    open: pull.state === 'open',
    stopped: pull.labels.some(({ name }) => name === STOP_LABEL),
    headSha: pull.head.sha,
  };
}

/** Si la PR sigue como el trabajo la encontró: abierta, sin detener y con la cabeza en su SHA. */
export function isCurrent(state: PullRequestState, sha: string): boolean {
  return state.open && !state.stopped && state.headSha === sha;
}

