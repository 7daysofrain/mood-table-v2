/**
 * El aviso de dominio (change pr-tracking, decisión 2): qué tiene que saber el mantenedor, sin nada
 * del canal. El adaptador del canal decide a quién menciona, dónde lo publica y con qué formato;
 * aquí solo se decide qué se dice.
 */
import { FIX_FAILURES, type NotFixedItem, notFixedLine } from './fix.ts';
import { type OpenPullRequest, STOP_LABEL } from './pull-request.ts';
import type { FinalState, FindingPushes, InterventionReason } from './tracking.ts';

/** La PR de la que habla un aviso: lo justo para identificarla. */
export interface NoticePullRequest {
  number: number;
  title: string;
  url: string;
}

/** El sistema sigue la PR y espera a que terminen sus comprobaciones. */
export interface TrackingNotice {
  type: 'tracking';
  pullRequest: NoticePullRequest;
}

/** Han terminado las comprobaciones del último push: el sistema espera a la revisión. */
export interface ChecksFinishedNotice {
  type: 'checksFinished';
  pullRequest: NoticePullRequest;
}

/** El estado final del último push: el sistema deja de seguir la PR. */
export interface FinalNotice {
  type: 'final';
  pullRequest: NoticePullRequest;
  state: FinalState;
}

/**
 * El sistema ha subido arreglos al último push y algunos hallazgos se han quedado sin arreglar, cada
 * uno con su motivo (change pr-fixer, decisión 10). Sigue la PR: el push del arreglo tendrá su aviso.
 */
export interface NotFixedNotice {
  type: 'notFixed';
  pullRequest: NoticePullRequest;
  items: NotFixedItem[];
}

/** Alguien ha detenido el seguimiento de la PR: el sistema no avanza en ella (change pr-stop). */
export interface StoppedNotice {
  type: 'stopped';
  pullRequest: NoticePullRequest;
}

/** Alguien ha reanudado el seguimiento de la PR (change pr-stop). */
export interface ResumedNotice {
  type: 'resumed';
  pullRequest: NoticePullRequest;
}

/** GitHub rechaza el token: un aviso del sistema, no de una PR (decisión 3). */
export interface GitHubUnauthorizedNotice {
  type: 'githubUnauthorized';
}

export type PullRequestNotice =
  | TrackingNotice
  | ChecksFinishedNotice
  | FinalNotice
  | NotFixedNotice
  | StoppedNotice
  | ResumedNotice;
export type SystemNotice = GitHubUnauthorizedNotice;
export type Notice = PullRequestNotice | SystemNotice;

function noticePullRequest({ number, title, url }: OpenPullRequest): NoticePullRequest {
  return { number, title, url };
}

export function trackingNotice(pullRequest: OpenPullRequest): TrackingNotice {
  return { type: 'tracking', pullRequest: noticePullRequest(pullRequest) };
}

export function checksFinishedNotice(pullRequest: OpenPullRequest): ChecksFinishedNotice {
  return { type: 'checksFinished', pullRequest: noticePullRequest(pullRequest) };
}

export function finalNotice(pullRequest: OpenPullRequest, state: FinalState): FinalNotice {
  return { type: 'final', pullRequest: noticePullRequest(pullRequest), state };
}

export function notFixedNotice(pullRequest: OpenPullRequest, items: NotFixedItem[]): NotFixedNotice {
  return { type: 'notFixed', pullRequest: noticePullRequest(pullRequest), items };
}

export function stoppedNotice(pullRequest: OpenPullRequest): StoppedNotice {
  return { type: 'stopped', pullRequest: noticePullRequest(pullRequest) };
}

export function resumedNotice(pullRequest: OpenPullRequest): ResumedNotice {
  return { type: 'resumed', pullRequest: noticePullRequest(pullRequest) };
}

export function githubUnauthorizedNotice(): GitHubUnauthorizedNotice {
  return { type: 'githubUnauthorized' };
}

/** Si el aviso es de una PR. Los demás van al issue buzón (decisión 2). */
export function isPullRequestNotice(notice: Notice): notice is PullRequestNotice {
  return 'pullRequest' in notice;
}

/** Qué dice el aviso, en una frase en español y sin datos de la PR (los pone el canal). */
export function noticeSummary(notice: Notice): string {
  switch (notice.type) {
    case 'tracking':
      // Cómo detenerla, para que la etiqueta se descubra sin leer la documentación (pr-stop, 3).
      return (
        'La sigo: espero a que terminen sus comprobaciones. ' +
        `Para detenerla, ponle la etiqueta \`${STOP_LABEL}\`.`
      );
    case 'checksFinished':
      return 'Han terminado sus comprobaciones: espero a la revisión.';
    case 'final':
      return `${finalSummary(notice.state)} Dejo de seguirla.`;
    case 'notFixed':
      return (
        'He subido arreglos al último push; quedan sin arreglar ' +
        `${list(notice.items.map(notFixedLine))}. Sigo la PR.`
      );
    case 'stopped':
      return `Detengo su seguimiento. Para reanudarlo, quítale la etiqueta \`${STOP_LABEL}\`.`;
    case 'resumed':
      return 'Reanudo su seguimiento.';
    case 'githubUnauthorized':
      return 'No puedo leer GitHub: rechaza el token. Lo vuelvo a intentar cada vuelta.';
  }
}

function finalSummary(state: FinalState): string {
  if (state.status === 'readyToMerge') return 'Lista para integrar.';
  return `Necesita intervención: ${state.reasons.map(reasonSummary).join('; ')}.`;
}

function reasonSummary(reason: InterventionReason): string {
  switch (reason.kind) {
    case 'checksFailed':
      return `${reason.checks.length === 1 ? 'falla' : 'fallan'} ${list(reason.checks)}`;
    case 'checksUnfinished':
      return `${reason.checks.length === 1 ? 'no ha' : 'no han'} terminado ${list(reason.checks)}`;
    case 'checksNotRun':
      return `${reason.checks.length === 1 ? 'no ha' : 'no han'} llegado a ejecutarse ${list(reason.checks)}`;
    case 'reviewFindings':
      return `el revisor tiene hallazgos${FINDING_PUSHES[reason.pushes]}`;
    case 'reviewUnfinished':
      return 'la revisión no ha terminado';
    case 'rerunRejected':
      return `no he podido relanzar ${list(reason.checks)}`;
    case 'notCausedByPr':
      return `no arreglo ${list(reason.checks)}, que no causa la PR`;
    case 'fixBudgetSpent':
      return 'se ha agotado el tope de gasto del arreglo';
    case 'fixRoundsSpent':
      return `he subido ${reason.rounds} ${reason.rounds === 1 ? 'arreglo seguido' : 'arreglos seguidos'} y no arreglo más hasta un push tuyo`;
    case 'sameCheckTwice':
      return `${list(reason.checks)} ${reason.checks.length === 1 ? 'vuelve' : 'vuelven'} a fallar tras dos arreglos: no arreglo más hasta un push tuyo`;
    case 'fixFailed':
      return reason.unfixed.length === 0
        ? FIX_FAILURES[reason.reason]
        : `${FIX_FAILURES[reason.reason]}: sin arreglar ${list(reason.unfixed)}`;
  }
}

/** De qué push son los hallazgos del revisor (change pr-unresolved-threads, decisión 2). */
const FINDING_PUSHES: Record<FindingPushes, string> = {
  last: '',
  earlier: ' de un push anterior',
  both: ' de este push y de uno anterior',
};

/** «a», «a y b», «a, b y c». */
function list(items: string[]): string {
  return items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} y ${items.at(-1)}`;
}
