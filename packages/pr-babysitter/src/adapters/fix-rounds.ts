/**
 * Las vueltas del arreglo, leídas de los commits de la rama de la PR (change pr-fixer, decisión 7).
 * Un commit del sistema es uno de la App; sus *trailers* dicen qué arregla (`Babysitter-Fix`) y de qué
 * push (`Babysitter-Push`): así se agrupan en push sin estado propio, aunque dos push del sistema vayan
 * seguidos.
 */
import type { FixRoundCount, FixRounds } from '../core/ports.ts';

/** Un commit de la PR, con lo que hace falta para contar las vueltas. */
export interface PullRequestCommit {
  sha: string;
  /** El login del autor en GitHub; `null` si GitHub no lo asocia a ninguna cuenta. */
  author: string | null;
  message: string;
}

function trailers(message: string, key: string): string[] {
  const prefix = `${key}: `;
  return message
    .split('\n')
    .filter((line) => line.startsWith(prefix))
    .map((line) => line.slice(prefix.length).trim());
}

/**
 * Cuenta las vueltas: los push del sistema desde el último commit ajeno, y las comprobaciones que
 * arreglaron los dos últimos. Un commit del sistema sin el *trailer* del push cuenta como un push suyo.
 */
export function fixRoundsOf(commits: PullRequestCommit[], appLogin: string): FixRoundCount {
  const lastForeign = commits.findLastIndex(({ author }) => author !== appLogin);
  const ours = commits.slice(lastForeign + 1);
  const pushes = new Map<string, Set<string>>();
  for (const { sha, message } of ours) {
    // El trailer es el SHA del push que se arregla, que puede ser el de un commit suyo anterior: la
    // clave de un commit sin trailer no puede chocar con él.
    const push = trailers(message, 'Babysitter-Push')[0] ?? `commit ${sha}`;
    const checks = pushes.get(push) ?? new Set<string>();
    for (const fix of trailers(message, 'Babysitter-Fix')) {
      if (fix.startsWith('check:')) checks.add(fix.slice('check:'.length));
    }
    pushes.set(push, checks);
  }
  const [previous, last] = [...pushes.values()].slice(-2);
  const repeatedChecks = previous && last ? [...last].filter((check) => previous.has(check)) : [];
  return { pushes: pushes.size, repeatedChecks };
}

export interface FixRoundsOptions {
  /** El login de la App que sube los arreglos (`mood-table-pr-babysitter[bot]`). */
  appLogin: string;
  /** Los commits de la PR, del primero al último. */
  listCommits: (pullRequestNumber: number) => Promise<PullRequestCommit[]>;
}

export function createFixRounds({ appLogin, listCommits }: FixRoundsOptions): FixRounds {
  return {
    async read(pullRequestNumber) {
      return fixRoundsOf(await listCommits(pullRequestNumber), appLogin);
    },
  };
}
