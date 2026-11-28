import { describe, expect, it } from 'vitest';

import {
  checksFinishedNotice,
  finalNotice,
  githubUnauthorizedNotice,
  noticeSummary,
  resumedNotice,
  stoppedNotice,
  trackingNotice,
} from './notice.ts';
import type { OpenPullRequest } from './pull-request.ts';

const pullRequest: OpenPullRequest = {
  number: 74,
  title: 'Avisar de cada PR lista para revisar',
  url: 'https://github.com/7daysofrain/mood-table-v2/pull/74',
  author: '7daysofrain',
  baseBranch: 'main',
  draft: false,
  headSha: 'a1b2c3d',
  labels: [],
};

describe('el aviso de que el sistema sigue una PR', () => {
  it('identifica la PR por su número, su título y su URL', () => {
    expect(trackingNotice(pullRequest)).toEqual({
      type: 'tracking',
      pullRequest: {
        number: 74,
        title: 'Avisar de cada PR lista para revisar',
        url: 'https://github.com/7daysofrain/mood-table-v2/pull/74',
      },
    });
  });

  it('dice que el sistema la sigue y espera a que terminen sus comprobaciones', () => {
    expect(noticeSummary(trackingNotice(pullRequest))).toMatch(
      /^La sigo: espero a que terminen sus comprobaciones\./,
    );
  });

  it('termina diciendo cómo detener su seguimiento: con la etiqueta babysitter:stop', () => {
    expect(noticeSummary(trackingNotice(pullRequest))).toMatch(
      /Para detenerla, ponle la etiqueta `babysitter:stop`\.$/,
    );
  });
});

describe('el aviso de que el sistema ha detenido el seguimiento de una PR', () => {
  it('identifica la PR y dice cómo reanudarlo: quitando la etiqueta babysitter:stop', () => {
    const notice = stoppedNotice(pullRequest);

    expect(notice).toEqual({
      type: 'stopped',
      pullRequest: {
        number: 74,
        title: 'Avisar de cada PR lista para revisar',
        url: 'https://github.com/7daysofrain/mood-table-v2/pull/74',
      },
    });
    expect(noticeSummary(notice)).toBe(
      'Detengo su seguimiento. Para reanudarlo, quítale la etiqueta `babysitter:stop`.',
    );
  });
});

describe('el aviso de que el sistema ha reanudado el seguimiento de una PR', () => {
  it('identifica la PR y dice que lo reanuda', () => {
    const notice = resumedNotice(pullRequest);

    expect(notice).toEqual({
      type: 'resumed',
      pullRequest: {
        number: 74,
        title: 'Avisar de cada PR lista para revisar',
        url: 'https://github.com/7daysofrain/mood-table-v2/pull/74',
      },
    });
    expect(noticeSummary(notice)).toBe('Reanudo su seguimiento.');
  });
});

describe('el aviso de que han terminado las comprobaciones', () => {
  it('identifica la PR y dice que espera a la revisión', () => {
    const notice = checksFinishedNotice(pullRequest);

    expect(notice).toEqual({
      type: 'checksFinished',
      pullRequest: {
        number: 74,
        title: 'Avisar de cada PR lista para revisar',
        url: 'https://github.com/7daysofrain/mood-table-v2/pull/74',
      },
    });
    expect(noticeSummary(notice)).toBe('Han terminado sus comprobaciones: espero a la revisión.');
  });
});

describe('el aviso del estado final', () => {
  it('identifica la PR y lleva el estado', () => {
    expect(finalNotice(pullRequest, { status: 'readyToMerge' })).toEqual({
      type: 'final',
      pullRequest: {
        number: 74,
        title: 'Avisar de cada PR lista para revisar',
        url: 'https://github.com/7daysofrain/mood-table-v2/pull/74',
      },
      state: { status: 'readyToMerge' },
    });
  });

  it('lista para integrar: lo dice y deja de seguirla', () => {
    expect(noticeSummary(finalNotice(pullRequest, { status: 'readyToMerge' }))).toBe(
      'Lista para integrar. Dejo de seguirla.',
    );
  });

  it('necesita intervención: da cada motivo', () => {
    const notice = finalNotice(pullRequest, {
      status: 'needsIntervention',
      reasons: [
        { kind: 'checksFailed', checks: ['e2e'] },
        { kind: 'checksUnfinished', checks: ['test'] },
        { kind: 'reviewFindings', pushes: 'last' },
      ],
    });

    expect(noticeSummary(notice)).toBe(
      'Necesita intervención: falla e2e; no ha terminado test; el revisor tiene hallazgos. ' +
        'Dejo de seguirla.',
    );
  });

  it.each([
    ['last', 'el revisor tiene hallazgos'],
    ['earlier', 'el revisor tiene hallazgos de un push anterior'],
    ['both', 'el revisor tiene hallazgos de este push y de uno anterior'],
  ] as const)('necesita intervención: los hallazgos del revisor dicen de qué push son (%s)', (pushes, reason) => {
    const notice = finalNotice(pullRequest, {
      status: 'needsIntervention',
      reasons: [{ kind: 'reviewFindings', pushes }],
    });

    expect(noticeSummary(notice)).toBe(`Necesita intervención: ${reason}. Dejo de seguirla.`);
  });

  it('necesita intervención: varias comprobaciones van en plural y en una lista', () => {
    const notice = finalNotice(pullRequest, {
      status: 'needsIntervention',
      reasons: [
        { kind: 'checksFailed', checks: ['lint', 'e2e'] },
        { kind: 'checksUnfinished', checks: ['test', 'SonarCloud Code Analysis', 'sonar-issues'] },
        { kind: 'reviewUnfinished' },
      ],
    });

    expect(noticeSummary(notice)).toBe(
      'Necesita intervención: fallan lint y e2e; no han terminado test, SonarCloud Code Analysis ' +
        'y sonar-issues; la revisión no ha terminado. Dejo de seguirla.',
    );
  });
});

describe('el aviso del estado final con el relanzamiento rechazado (change pr-check-rerun)', () => {
  it('dice qué no ha podido relanzar', () => {
    const notice = finalNotice(pullRequest, {
      status: 'needsIntervention',
      reasons: [
        { kind: 'checksFailed', checks: ['lint', 'e2e'] },
        { kind: 'rerunRejected', checks: ['e2e'] },
      ],
    });

    expect(noticeSummary(notice)).toBe(
      'Necesita intervención: fallan lint y e2e; no he podido relanzar e2e. Dejo de seguirla.',
    );
  });
});

describe('el aviso de que el sistema no puede leer GitHub', () => {
  it('no es de ninguna PR y dice que GitHub rechaza el token y que lo vuelve a intentar', () => {
    const notice = githubUnauthorizedNotice();
    expect(notice).toEqual({ type: 'githubUnauthorized' });
    expect(noticeSummary(notice)).toBe(
      'No puedo leer GitHub: rechaza el token. Lo vuelvo a intentar cada vuelta.',
    );
  });
});

describe('el aviso del estado final con las que no van a ejecutarse (change pr-checks-not-run)', () => {
  it('dice qué falla y cuál no ha llegado a ejecutarse, sin decir que no ha terminado', () => {
    const notice = finalNotice(pullRequest, {
      status: 'needsIntervention',
      reasons: [
        { kind: 'checksFailed', checks: ['test'] },
        { kind: 'checksNotRun', checks: ['SonarCloud Code Analysis'] },
      ],
    });

    expect(noticeSummary(notice)).toBe(
      'Necesita intervención: falla test; no ha llegado a ejecutarse SonarCloud Code Analysis. ' +
        'Dejo de seguirla.',
    );
  });

  it('varias van en plural y en una lista', () => {
    const notice = finalNotice(pullRequest, {
      status: 'needsIntervention',
      reasons: [
        { kind: 'checksFailed', checks: ['test'] },
        { kind: 'checksNotRun', checks: ['SonarCloud Code Analysis', 'sonar-issues'] },
      ],
    });

    expect(noticeSummary(notice)).toBe(
      'Necesita intervención: falla test; no han llegado a ejecutarse SonarCloud Code Analysis y ' +
        'sonar-issues. Dejo de seguirla.',
    );
  });
});

describe('el aviso del estado final cuando las vueltas del arreglo no acaban (change pr-fixer, decisión 7)', () => {
  it.each([
    [1, 'he subido 1 arreglo seguido'],
    [3, 'he subido 3 arreglos seguidos'],
  ])('con %i vueltas, concuerda en número', (rounds, text) => {
    const notice = finalNotice(pullRequest, {
      status: 'needsIntervention',
      reasons: [{ kind: 'checksFailed', checks: ['lint'] }, { kind: 'fixRoundsSpent', rounds }],
    });

    expect(noticeSummary(notice)).toBe(
      `Necesita intervención: falla lint; ${text} y no arreglo más hasta un push tuyo. Dejo de seguirla.`,
    );
  });

  it('la misma comprobación tras dos arreglos dice cuál', () => {
    const notice = finalNotice(pullRequest, {
      status: 'needsIntervention',
      reasons: [
        { kind: 'checksFailed', checks: ['typecheck'] },
        { kind: 'sameCheckTwice', checks: ['typecheck'] },
      ],
    });

    expect(noticeSummary(notice)).toBe(
      'Necesita intervención: falla typecheck; typecheck vuelve a fallar tras dos arreglos: no arreglo más ' +
        'hasta un push tuyo. Dejo de seguirla.',
    );
  });
});

