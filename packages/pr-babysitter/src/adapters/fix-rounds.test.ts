import { describe, expect, it } from 'vitest';

import { createFixRounds, fixRoundsOf, type PullRequestCommit } from './fix-rounds.ts';

const APP = 'mood-table-pr-babysitter[bot]';

/** Un commit del mantenedor. */
const theirs = (sha: string): PullRequestCommit => ({ sha, author: '7daysofrain', message: `feat: ${sha}` });

/** Un commit del sistema: arregla `fix` en el push `push` (los *trailers* de `design.md` decisiones 6 y 7). */
const ours = (sha: string, push: string, fix: string): PullRequestCommit => ({
  sha,
  author: APP,
  message: `fix: arreglar ${fix}\n\nBabysitter-Fix: ${fix}\nBabysitter-Push: ${push}\n`,
});

describe('las vueltas se cuentan desde los commits de la PR (design.md decisión 7)', () => {
  it('sin commits del sistema, ninguna vuelta', () => {
    expect(fixRoundsOf([theirs('a1'), theirs('a2')], APP)).toEqual({ pushes: 0, repeatedChecks: [] });
  });

  it('cuenta los push del sistema desde el último commit ajeno, no sus commits', () => {
    const commits = [
      theirs('a1'),
      ours('b1', 'a1', 'check:lint'),
      ours('b2', 'a1', 'sonar:typescript:S3358 src/b.ts:12'),
      ours('c1', 'b2', 'check:typecheck'),
    ];

    expect(fixRoundsOf(commits, APP).pushes).toBe(2);
  });

  it('un push del mantenedor pone la cuenta a cero', () => {
    const commits = [
      theirs('a1'),
      ours('b1', 'a1', 'check:lint'),
      ours('c1', 'b1', 'check:lint'),
      theirs('d1'),
      ours('e1', 'd1', 'check:test'),
    ];

    expect(fixRoundsOf(commits, APP)).toEqual({ pushes: 1, repeatedChecks: [] });
  });

  it('las comprobaciones que arreglaron los dos últimos push del sistema', () => {
    const commits = [
      theirs('a1'),
      ours('b1', 'a1', 'check:lint'),
      ours('b2', 'a1', 'check:typecheck'),
      ours('c1', 'b2', 'check:typecheck'),
      ours('c2', 'b2', 'thread:src/a.ts:7'),
    ];

    expect(fixRoundsOf(commits, APP)).toEqual({ pushes: 2, repeatedChecks: ['typecheck'] });
  });

  it('solo cuentan los dos últimos push: una comprobación de uno anterior no se repite', () => {
    const commits = [
      theirs('a1'),
      ours('b1', 'a1', 'check:lint'),
      ours('c1', 'b1', 'check:test'),
      ours('d1', 'c1', 'check:lint'),
    ];

    expect(fixRoundsOf(commits, APP)).toEqual({ pushes: 3, repeatedChecks: [] });
  });

  it('un commit del sistema sin el trailer del push cuenta como un push suyo', () => {
    const old: PullRequestCommit = { sha: 'b1', author: APP, message: 'fix: arreglar `lint`\n\nBabysitter-Fix: check:lint\n' };

    expect(fixRoundsOf([theirs('a1'), old, ours('c1', 'b1', 'check:lint')], APP)).toEqual({
      pushes: 2,
      repeatedChecks: ['lint'],
    });
  });

  it('un commit sin autor en GitHub es ajeno', () => {
    const anonymous: PullRequestCommit = { sha: 'c1', author: null, message: 'chore: c1' };

    expect(fixRoundsOf([ours('b1', 'a1', 'check:lint'), anonymous], APP).pushes).toBe(0);
  });
});

describe('el adaptador lee los commits de la PR', () => {
  it('pide los commits de esa PR y los cuenta', async () => {
    const asked: number[] = [];
    const rounds = createFixRounds({
      appLogin: APP,
      listCommits: (pullRequestNumber) => {
        asked.push(pullRequestNumber);
        return Promise.resolve([theirs('a1'), ours('b1', 'a1', 'check:lint')]);
      },
    });

    expect(await rounds.read(74)).toEqual({ pushes: 1, repeatedChecks: [] });
    expect(asked).toEqual([74]);
  });
});
