/**
 * Adaptador del resumen del triaje (change pr-shadow-triage, decisión 7): lo publica como un
 * comentario de la PR a nombre de la GitHub App del PR Babysitter (change pr-app-identity, D136), y
 * sabe si ya está el de un push por su marca.
 *
 * Solo cuentan las marcas de los comentarios de la App y del mantenedor, que publicaba los resúmenes
 * antes del cambio (change pr-app-identity, decisión 5): el repo es público, y una copiada por otra
 * cuenta haría que el sistema no publicara nunca el resumen de ese push (BE6).
 */
import type { TriageSummaries } from '../core/ports.ts';
import { summaryMarks } from '../core/triage-summary.ts';
import type { PullRequestComment } from './github.ts';

export interface TriageSummariesOptions {
  /** La cuenta de GitHub del mantenedor: sus resúmenes, de antes del cambio, cuentan. */
  maintainer: string;
  /** El login de la GitHub App del PR Babysitter (`…[bot]`), que publica los resúmenes. */
  app: string;
  listComments: (pullRequestNumber: number) => Promise<PullRequestComment[]>;
  createComment: (pullRequestNumber: number, body: string) => Promise<void>;
}

export function createTriageSummaries({
  maintainer,
  app,
  listComments,
  createComment,
}: TriageSummariesOptions): TriageSummaries {
  const authors = new Set([maintainer, app]);
  return {
    async published(pullRequestNumber, sha) {
      return (await listComments(pullRequestNumber))
        .filter((comment) => authors.has(comment.author))
        .some((comment) => summaryMarks(comment.body).includes(sha));
    },

    async publish(pullRequestNumber, _sha, text) {
      await createComment(pullRequestNumber, text);
    },
  };
}
