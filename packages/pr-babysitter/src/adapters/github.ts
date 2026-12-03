/**
 * Adaptador de GitHub (change pr-tracking, decisiones 3, 4 y 6), con octokit. Lee, también los
 * hallazgos que tría el sistema (change pr-shadow-triage, decisión 2), y solo escribe comentarios en
 * una PR, para pedir la revisión y publicar el resumen del triaje (change pr-review-request, decisión
 * 2), y relanzamientos de los *jobs* fallidos de un run (change pr-check-rerun, decisión 2): el token
 * tiene escritura en *Issues*, *Pull requests* y *Actions*, y *Contents* solo en lectura (D117), así
 * que no puede
 * subir commits ni integrar (D64).
 *
 * Las comprobaciones exigidas salen de las reglas de la rama base, no de los *check runs* que haya:
 * justo después de un push aún no hay ninguno, y con «todos los que haya» una lista vacía daría las
 * comprobaciones por terminadas.
 *
 * El token lo da un proveedor en cada petición, no un valor fijo. Hay dos clientes (change
 * pr-app-identity, decisión 3; D136): el del PAT del `.env`, que lee y pide la revisión, y el de la
 * GitHub App del PR Babysitter, que publica el resumen del triaje y relanza. Sin reintentos ni esperas
 * por el límite de la API: si una lectura falla, el driver se salta la vuelta y lo intenta en la
 * siguiente.
 */
import { Octokit, RequestError } from 'octokit';
import * as z from 'zod';

import {
  GitHubRequestRejectedError,
  GitHubUnauthorizedError,
  type GitHubReader,
} from '../core/ports.ts';
import type { Check, OpenPullRequest } from '../core/pull-request.ts';
import type { PullRequestCommit } from './fix-rounds.ts';

/** Un comentario de una PR: quién lo escribe y qué dice. */
export interface PullRequestComment {
  /** Login de GitHub de la cuenta que lo escribe. */
  author: string;
  body: string;
}

/**
 * Un hilo de revisión de una PR (change pr-unresolved-threads, decisión 1): si está resuelto y el
 * comentario que lo abre, el único que se mira; las respuestas no.
 */
export interface ReviewThread {
  isResolved: boolean;
  comment: {
    /**
     * Login de GitHub de la cuenta que lo escribe, como en REST: el de un bot lleva `[bot]`, que
     * GraphQL no pone. Un usuario no puede tener `[bot]` en su login, así que no se puede suplantar.
     */
    author: string;
    body: string;
    /**
     * El push sobre el que se hizo (`originalCommit`). No el `commit`, que GitHub mueve al push
     * siguiente si la línea no cambia (la #88). `null` si GitHub ya no da ese commit (tras un *force
     * push*): el hilo sigue ahí, y es de un push anterior (change pr-unresolved-threads, decisión 1).
     */
    originalSha: string | null;
    path: string;
    /** La línea en ese push, o `null` si el comentario es del fichero entero. */
    originalLine: number | null;
    /**
     * La línea en el último push, que GitHub sigue mientras el código de alrededor no cambia, o
     * `null` si ya no la sabe (el comentario está *outdated*).
     */
    line: number | null;
    diffHunk: string | null;
  };
}

/** El *check run* de una comprobación en un push. */
export interface CheckRun {
  /** En GitHub Actions es también el id del *job*, el que pide su log. */
  id: number;
  /** El `slug` de la app que la ejecuta (`github-actions`, `sonarqubecloud`), o `null` si no lo da. */
  app: string | null;
  /** Cómo acabó (`failure`, `timed_out`, `cancelled`…), o `null` si no ha terminado. */
  conclusion: string | null;
  /** Lo que publica la comprobación; un *job* de GitHub Actions no publica nada. */
  output: { title: string | null; summary: string | null };
}

/** Una anotación de un *check run*: lo que deja un paso sobre una línea de un fichero. */
export interface CheckAnnotation {
  path: string;
  line: number;
  /** `failure`, `warning` o `notice`. */
  level: string;
  title: string | null;
  message: string;
}

export interface GitHubReaderOptions {
  owner: string;
  repo: string;
  /** Solo se leen las PR contra esta rama. */
  baseBranch: string;
  /** Da el token de cada petición. */
  token: () => string | Promise<string>;
  /**
   * Solo en el cliente de la App (change pr-app-identity, decisión 3): con él, un 401 no es el token
   * del mantenedor caducado (D71) sino una petición rechazada, y se llama para que el proveedor
   * olvide el token y la petición siguiente pida otro.
   */
  onUnauthorized?: () => void;
  /** Para los tests; por defecto, el `fetch` de Node. */
  fetch?: typeof globalThis.fetch;
}

/** Lo que se lee de cada commit de `GET /repos/{owner}/{repo}/pulls/{n}/commits`. */
const pullCommitSchema = z.object({
  sha: z.string(),
  author: z.object({ login: z.string() }).nullable(),
  commit: z.object({ message: z.string() }),
});

/** Lo que se lee de cada PR de `GET /repos/{owner}/{repo}/pulls`. */
const pullSchema = z.object({
  number: z.number(),
  title: z.string(),
  html_url: z.string(),
  user: z.object({ login: z.string() }),
  draft: z.boolean(),
  head: z.object({ sha: z.string() }),
  base: z.object({ ref: z.string() }),
  labels: z.array(z.object({ name: z.string() })),
});

/** Lo que se lee de cada comentario de `GET /repos/{owner}/{repo}/issues/{number}/comments`. */
const commentSchema = z.object({
  user: z.object({ login: z.string() }),
  body: z.string(),
});

/** Lo que se lee de una PR de `GET /repos/{owner}/{repo}/pulls/{number}`, para el triaje. */
const pullTextSchema = z.object({ title: z.string(), body: z.string().nullable() });

/**
 * Los hilos de revisión de una PR, de 100 en 100, con el comentario que abre cada uno (change
 * pr-unresolved-threads, decisión 1). REST no dice si un hilo está resuelto.
 */
const REVIEW_THREADS_QUERY = `
  query ($owner: String!, $repo: String!, $number: Int!, $cursor: String) {
    repository(owner: $owner, name: $repo) {
      pullRequest(number: $number) {
        reviewThreads(first: 100, after: $cursor) {
          pageInfo {
            hasNextPage
            endCursor
          }
          nodes {
            isResolved
            comments(first: 1) {
              nodes {
                author {
                  __typename
                  login
                }
                body
                path
                originalLine
                line
                diffHunk
                originalCommit {
                  oid
                }
              }
            }
          }
        }
      }
    }
  }
`;

/** Lo que se lee de cada página de `REVIEW_THREADS_QUERY`. */
const reviewThreadsSchema = z.object({
  repository: z.object({
    pullRequest: z.object({
      reviewThreads: z.object({
        pageInfo: z.object({ hasNextPage: z.boolean(), endCursor: z.string().nullable() }),
        nodes: z.array(
          z.object({
            isResolved: z.boolean(),
            comments: z.object({
              nodes: z.array(
                z.object({
                  // Una cuenta borrada no tiene autor.
                  author: z.object({ __typename: z.string(), login: z.string() }).nullable(),
                  body: z.string(),
                  path: z.string(),
                  originalLine: z.number().nullable(),
                  line: z.number().nullable(),
                  diffHunk: z.string().nullable(),
                  // Un commit que ya no existe (*force push*) puede no tener objeto.
                  originalCommit: z.object({ oid: z.string() }).nullable(),
                }),
              ),
            }),
          }),
        ),
      }),
    }),
  }),
});

/** Lo que se lee de cada regla de `GET /repos/{owner}/{repo}/rules/branches/{branch}`. */
const ruleSchema = z.object({
  type: z.string(),
  parameters: z.unknown().optional(),
});

const requiredStatusChecksSchema = z.object({
  required_status_checks: z.array(z.object({ context: z.string() })),
});

/** Lo que se lee de cada *check run* de `GET /repos/{owner}/{repo}/commits/{ref}/check-runs`. */
const checkRunSchema = z.object({
  id: z.number(),
  name: z.string(),
  status: z.string(),
  conclusion: z.string().nullable(),
  /** La app que la ejecuta: solo las de GitHub Actions son un *job* con log. */
  app: z.object({ slug: z.string() }).nullable().optional(),
  output: z
    .object({
      title: z.string().nullable().optional(),
      summary: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
});

/** Lo que se lee de un *job* de `GET /repos/{owner}/{repo}/actions/jobs/{job_id}`. */
const jobSchema = z.object({ run_id: z.number(), run_attempt: z.number() });

/** Lo que se lee de `GET /repos/{owner}/{repo}/actions/runs/{id}`: si el run ha terminado. */
const workflowRunSchema = z.object({ status: z.string().nullable() });

/** Lo que se lee de cada anotación de `GET /repos/{owner}/{repo}/check-runs/{id}/annotations`. */
const annotationSchema = z.object({
  path: z.string(),
  start_line: z.number(),
  annotation_level: z.string().nullable(),
  title: z.string().nullable().optional(),
  message: z.string().nullable(),
});

/** La app de GitHub Actions: sus *check runs* son *jobs*, con log, intento y run. */
const ACTIONS_APP = 'github-actions';

/**
 * El *check run* más reciente de una comprobación: GitHub ya da solo ese (`filter=latest`), pero un
 * relanzamiento deja dos del mismo nombre si se piden todos, y el más reciente tiene el id mayor.
 */
function latest<Run extends { id: number; name: string }>(runs: Run[], name: string) {
  return runs
    .filter((run) => run.name === name)
    .reduce<Run | undefined>(
      (newest, run) => (newest && newest.id > run.id ? newest : run),
      undefined,
    );
}

/** Las conclusiones que cuentan como superadas (`sonar-issues` se salta: `linear.md` §7). */
const PASSING_CONCLUSIONS = new Set(['success', 'neutral', 'skipped']);

export function createGitHubReader({
  owner,
  repo,
  baseBranch,
  token,
  onUnauthorized,
  fetch,
}: GitHubReaderOptions): GitHubReader & {
  /** Los comentarios de una PR, del primero al último. Para el adaptador del revisor. */
  listComments(pullRequestNumber: number): Promise<PullRequestComment[]>;
  /** Publica un comentario en una PR. Para la petición de revisión. */
  createComment(pullRequestNumber: number, body: string): Promise<void>;
  /**
   * Relanza los *jobs* fallidos de un run de GitHub Actions, y los que dependen de ellos (change
   * pr-check-rerun, decisión 2). Si GitHub lo rechaza, lanza `GitHubRequestRejectedError`.
   */
  rerunFailedJobs(runId: number): Promise<void>;
  /** El título y la descripción de una PR. Para el triaje. */
  getPullRequest(pullRequestNumber: number): Promise<{ title: string; body: string }>;
  /** Los commits de una PR, del primero al último. Para contar las vueltas del arreglo. */
  listPullRequestCommits(pullRequestNumber: number): Promise<PullRequestCommit[]>;
  /**
   * Los hilos de revisión de una PR, con el comentario que abre cada uno, por GraphQL. Para el
   * revisor y el triaje (change pr-unresolved-threads, decisión 1).
   */
  listReviewThreads(pullRequestNumber: number): Promise<ReviewThread[]>;
  /**
   * El *check run* más reciente de una comprobación en un commit, o `null` si no hay ninguno con
   * ese nombre. Para el contexto de una comprobación que falla.
   */
  checkRun(sha: string, checkName: string): Promise<CheckRun | null>;
  /** Las anotaciones de un *check run*, o `null` si GitHub no las da (un 4xx que no se arregla solo). */
  annotations(checkRunId: number): Promise<CheckAnnotation[] | null>;
  /**
   * El log entero de un *job* de GitHub Actions, o `null` si GitHub no lo da (caducado, borrado o
   * sin permiso).
   */
  jobLog(jobId: number): Promise<string | null>;
  /**
   * El texto de un fichero en un commit, o `null` si GitHub no lo da (no existe en ese commit, o
   * falta el permiso). Para el código de una incidencia de SonarQube (D117).
   */
  fileAt(sha: string, path: string): Promise<string | null>;
} {
  const octokit = new Octokit({
    request: fetch ? { fetch } : {},
    retry: { enabled: false },
    throttle: { enabled: false },
  });
  octokit.hook.before('request', async (options) => {
    options.headers.authorization = `token ${await token()}`;
  });

  /** El error de un 401: el token del mantenedor rechazado o, en el cliente de la App, un rechazo. */
  const unauthorized = (error: RequestError): Error => {
    if (!onUnauthorized) return new GitHubUnauthorizedError(error.message, { cause: error });
    onUnauthorized();
    return new GitHubRequestRejectedError(error.message, { cause: error });
  };
  const read = <T>(request: () => Promise<T>) => readRequest(request, unauthorized);
  const readable = <T>(request: () => Promise<T>) => readableRequest(request, unauthorized);
  const write = <T>(request: () => Promise<T>) => writeRequest(request, unauthorized);

  /**
   * El *job* de un *check run* de GitHub Actions, que tiene su mismo id, o `null` si GitHub no lo da
   * (un 4xx que no se arregla solo): la comprobación se queda sin intento, y no se relanza.
   */
  async function jobOf(jobId: number) {
    const response = await readable(() =>
      octokit.rest.actions.getJobForWorkflowRun({ owner, repo, job_id: jobId }),
    );
    return response && jobSchema.parse(response.data);
  }

  /** Si el run ha terminado; si GitHub no lo da (4xx), se cuenta como no terminado. */
  async function runFinished(runId: number) {
    const response = await readable(() =>
      octokit.rest.actions.getWorkflowRun({ owner, repo, run_id: runId }),
    );
    return response !== null && workflowRunSchema.parse(response.data).status === 'completed';
  }

  async function checkRuns(sha: string) {
    const runs = await read(() =>
      octokit.paginate(octokit.rest.checks.listForRef, {
        owner,
        repo,
        ref: sha,
        per_page: 100,
      }),
    );
    return z.array(checkRunSchema).parse(runs);
  }

  return {
    async listOpenPullRequests(): Promise<OpenPullRequest[]> {
      const pulls = await read(() =>
        octokit.paginate(octokit.rest.pulls.list, {
          owner,
          repo,
          state: 'open',
          base: baseBranch,
          per_page: 100,
        }),
      );
      return z
        .array(pullSchema)
        .parse(pulls)
        .map((pull) => ({
          number: pull.number,
          title: pull.title,
          url: pull.html_url,
          author: pull.user.login,
          baseBranch: pull.base.ref,
          draft: pull.draft,
          headSha: pull.head.sha,
          labels: pull.labels.map((label) => label.name),
        }));
    },

    async requiredChecks(): Promise<string[]> {
      const rules = await read(() =>
        octokit.paginate(octokit.rest.repos.getBranchRules, {
          owner,
          repo,
          branch: baseBranch,
          per_page: 100,
        }),
      );
      const names = z
        .array(ruleSchema)
        .parse(rules)
        .filter((rule) => rule.type === 'required_status_checks')
        .flatMap((rule) =>
          requiredStatusChecksSchema
            .parse(rule.parameters)
            .required_status_checks.map((check) => check.context),
        );
      // Varios *rulesets* pueden exigir la misma comprobación.
      return [...new Set(names)];
    },

    async checks(sha: string, required: string[]): Promise<Check[]> {
      const runs = await checkRuns(sha);
      return Promise.all(
        required.map(async (name): Promise<Check> => {
          const run = latest(runs, name);
          // Sin check run no ha empezado; en cola o en curso, pendiente (change pr-checks-not-run,
          // decisión 1). GitHub crea el check run en cola en cuanto encola el job.
          if (!run) return { name, status: 'notStarted', conclusion: null };
          if (run.status !== 'completed') return { name, status: 'pending', conclusion: null };
          const { conclusion } = run;
          if (PASSING_CONCLUSIONS.has(conclusion ?? '')) {
            return { name, status: 'passed', conclusion };
          }
          // El intento solo hace falta para relanzar: el de una de Actions que falla (decisión 3).
          const job = run.app?.slug === ACTIONS_APP ? await jobOf(run.id) : null;
          if (!job) return { name, status: 'failed', conclusion };
          return {
            name,
            status: 'failed',
            conclusion,
            attempt: job.run_attempt,
            runId: job.run_id,
            runFinished: await runFinished(job.run_id),
          };
        }),
      );
    },

    async listComments(pullRequestNumber: number): Promise<PullRequestComment[]> {
      const comments = await read(() =>
        octokit.paginate(octokit.rest.issues.listComments, {
          owner,
          repo,
          issue_number: pullRequestNumber,
          per_page: 100,
        }),
      );
      return z
        .array(commentSchema)
        .parse(comments)
        .map((comment) => ({ author: comment.user.login, body: comment.body }));
    },

    async createComment(pullRequestNumber: number, body: string): Promise<void> {
      await write(() =>
        octokit.rest.issues.createComment({ owner, repo, issue_number: pullRequestNumber, body }),
      );
    },

    async rerunFailedJobs(runId: number): Promise<void> {
      await write(() =>
        octokit.rest.actions.reRunWorkflowFailedJobs({ owner, repo, run_id: runId }),
      );
    },

    async getPullRequest(pullRequestNumber: number) {
      const { data } = await read(() =>
        octokit.rest.pulls.get({ owner, repo, pull_number: pullRequestNumber }),
      );
      const pull = pullTextSchema.parse(data);
      return { title: pull.title, body: pull.body ?? '' };
    },

    async listPullRequestCommits(pullRequestNumber: number) {
      const data = await read(() =>
        octokit.paginate(octokit.rest.pulls.listCommits, {
          owner,
          repo,
          pull_number: pullRequestNumber,
          per_page: 100,
        }),
      );
      return z
        .array(pullCommitSchema)
        .parse(data)
        .map(({ sha, author, commit }) => ({ sha, author: author?.login ?? null, message: commit.message }));
    },

    async listReviewThreads(pullRequestNumber: number): Promise<ReviewThread[]> {
      const threads: ReviewThread[] = [];
      let cursor: string | null = null;
      do {
        const variables = { owner, repo, number: pullRequestNumber, cursor };
        const data: unknown = await read(() => octokit.graphql(REVIEW_THREADS_QUERY, variables));
        const { reviewThreads } = reviewThreadsSchema.parse(data).repository.pullRequest;
        for (const { isResolved, comments } of reviewThreads.nodes) {
          const [first] = comments.nodes;
          // Un hilo cuyo comentario se ha borrado no dice nada.
          if (first === undefined) continue;
          threads.push({
            isResolved,
            comment: {
              author: loginOf(first.author),
              body: first.body,
              originalSha: first.originalCommit?.oid ?? null,
              path: first.path,
              originalLine: first.originalLine,
              line: first.line,
              diffHunk: first.diffHunk,
            },
          });
        }
        cursor = reviewThreads.pageInfo.hasNextPage ? reviewThreads.pageInfo.endCursor : null;
      } while (cursor !== null);
      return threads;
    },

    async checkRun(sha: string, checkName: string): Promise<CheckRun | null> {
      const run = latest(await checkRuns(sha), checkName);
      if (!run) return null;
      return {
        id: run.id,
        app: run.app?.slug ?? null,
        conclusion: run.conclusion,
        output: { title: run.output?.title ?? null, summary: run.output?.summary ?? null },
      };
    },

    async annotations(checkRunId: number): Promise<CheckAnnotation[] | null> {
      const annotations = await readable(() =>
        octokit.paginate(octokit.rest.checks.listAnnotations, {
          owner,
          repo,
          check_run_id: checkRunId,
          per_page: 100,
        }),
      );
      if (annotations === null) return null;
      return z
        .array(annotationSchema)
        .parse(annotations)
        .map((annotation) => ({
          path: annotation.path,
          line: annotation.start_line,
          level: annotation.annotation_level ?? 'notice',
          // Sin título, GitHub da una cadena vacía.
          title: annotation.title?.trim() ? annotation.title : null,
          message: annotation.message ?? '',
        }));
    },

    async jobLog(jobId: number): Promise<string | null> {
      const response = await readable(() =>
        octokit.rest.actions.downloadJobLogsForWorkflowRun({ owner, repo, job_id: jobId }),
      );
      if (response === null) return null;
      return typeof response.data === 'string' ? response.data : String(response.data);
    },

    async fileAt(sha: string, path: string): Promise<string | null> {
      // En crudo: el texto tal cual, sin el JSON con el contenido en base64.
      const response = await readable(() =>
        octokit.rest.repos.getContent({
          owner,
          repo,
          path,
          ref: sha,
          mediaType: { format: 'raw' },
        }),
      );
      if (response === null) return null;
      // Los tipos de octokit no conocen el formato crudo: dicen el JSON, pero llega el texto.
      const data: unknown = response.data;
      return typeof data === 'string' ? data : null;
    },
  };
}

/**
 * El login de una cuenta de GraphQL como lo da REST: el de un bot, con `[bot]`. Una cuenta borrada
 * es `ghost`, como en REST.
 */
function loginOf(author: { __typename: string; login: string } | null): string {
  if (author === null) return 'ghost';
  return author.__typename === 'Bot' ? `${author.login}[bot]` : author.login;
}

/** Convierte un `RequestError` 401 en su error: el de token rechazado (decisión 3) o un rechazo. */
type Unauthorized = (error: RequestError) => Error;

/** Hace una lectura y convierte un 401 con `unauthorized` (decisión 3). */
async function readRequest<T>(request: () => Promise<T>, unauthorized: Unauthorized): Promise<T> {
  try {
    return await request();
  } catch (error) {
    if (error instanceof RequestError && error.status === 401) throw unauthorized(error);
    throw error;
  }
}

/**
 * Hace una lectura que GitHub puede no dar: un 4xx que no se arregla solo (caducado, borrado o sin
 * permiso) es `null`. La red, un 5xx o el límite de la API lanzan, y se reintentan.
 */
async function readableRequest<T>(
  request: () => Promise<T>,
  unauthorized: Unauthorized,
): Promise<T | null> {
  try {
    return await readRequest(request, unauthorized);
  } catch (error) {
    if (error instanceof RequestError && isRejection(error)) return null;
    throw error;
  }
}

/**
 * Hace una escritura. Como una lectura, un 401 es el token rechazado; otro 4xx que no sea el
 * límite de la API es una petición rechazada, que no se arregla sola (change pr-review-request,
 * decisión 6).
 */
async function writeRequest<T>(request: () => Promise<T>, unauthorized: Unauthorized): Promise<T> {
  try {
    return await readRequest(request, unauthorized);
  } catch (error) {
    if (error instanceof RequestError && isRejection(error)) {
      throw new GitHubRequestRejectedError(error.message, { cause: error });
    }
    throw error;
  }
}

/** Un 4xx que no es el token ni el límite de la API (GitHub lo da con 429, o con 403 y cabeceras). */
function isRejection({ status, response }: RequestError): boolean {
  if (status < 400 || status >= 500 || status === 401 || status === 429) return false;
  const headers = response?.headers ?? {};
  const limited = headers['x-ratelimit-remaining'] === '0' || headers['retry-after'] !== undefined;
  return !(status === 403 && limited);
}
