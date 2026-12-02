/**
 * Raíz de composición del PR Babysitter (change pr-tracking, decisión 5): el único módulo que
 * conoce a la vez el núcleo y los adaptadores. Lee la configuración del entorno, monta GitHub,
 * Linear, el modelo de decisión del triaje, el *fixer* si lo hay y el driver, y da vueltas hasta que el contenedor lo pare. Si la configuración no vale,
 * dice qué variable falla y termina con código 1. Sin persistencia: al reiniciar, el estado se
 * reconstruye desde GitHub (`MemorySaver` hasta BE7, D73).
 */
import { setTimeout as sleep } from 'node:timers/promises';

import { MemorySaver } from '@langchain/langgraph';

import {
  createCodexReviewReader,
  createCodexReviewRequests,
  parseCodexFinding,
} from './adapters/codex-review.ts';
import { loadConfig } from './adapters/config.ts';
import { createDecisionModel } from './adapters/decision-model.ts';
import { createFindings } from './adapters/findings.ts';
import { createFixRounds } from './adapters/fix-rounds.ts';
import { createFixerClient } from './adapters/fixer-client.ts';
import { createGitHubReader } from './adapters/github.ts';
import { createLinearNotifier } from './adapters/linear.ts';
import { createTriageSummaries } from './adapters/triage-summary.ts';
import { createDriver, runDriver } from './core/driver.ts';

const OWNER = '7daysofrain';
const REPO = 'mood-table-v2';
const BASE_BRANCH = 'main';

const loaded = loadConfig(process.env);
if (!loaded.ok) {
  console.error(loaded.error);
  process.exit(1);
}
const { config } = loaded;
const log = (line: string) => console.error(line);

const github = createGitHubReader({
  owner: OWNER,
  repo: REPO,
  baseBranch: BASE_BRANCH,
  token: () => config.githubToken,
});

const driver = createDriver({
  github,
  reviewer: createCodexReviewReader({
    reviewer: config.githubReviewer,
    listComments: (number) => github.listComments(number),
    listReviewThreads: (number) => github.listReviewThreads(number),
  }),
  reviewRequests: createCodexReviewRequests({
    maintainer: config.githubMaintainer,
    listComments: (number) => github.listComments(number),
    createComment: (number, body) => github.createComment(number, body),
  }),
  checkReruns: { rerun: (runId) => github.rerunFailedJobs(runId) },
  notifier: createLinearNotifier({
    clientId: config.linearClientId,
    clientSecret: config.linearClientSecret,
    maintainerProfileUrl: config.linearMaintainerProfileUrl,
    inboxIssueId: config.linearInboxIssueId,
    log,
  }),
  findings: createFindings({
    reviewer: { login: config.githubReviewer, name: 'Codex', parse: parseCodexFinding },
    sonarIssuesCheck: config.triageSonarIssuesCheck,
    github,
  }),
  decisionModel: createDecisionModel({
    baseUrl: config.decisionModelBaseUrl,
    model: config.decisionModel,
    apiKey: config.decisionModelApiKey,
  }),
  summaries: createTriageSummaries({
    maintainer: config.githubMaintainer,
    app: config.fix?.appLogin ?? 'mood-table-pr-babysitter[bot]',
    listComments: (number) => github.listComments(number),
    createComment: (number, body) => github.createComment(number, body),
  }),
  triage: {
    threshold: config.triageThreshold,
    budget: {
      capUsd: config.triageBudgetUsd,
      inputPricePerMTok: config.decisionModelInputPricePerMTok,
    },
    ruleChecks: config.triageRuleChecks,
    sonarIssuesCheck: config.triageSonarIssuesCheck,
  },
  checkpointer: new MemorySaver(),
  policy: { maintainer: config.githubMaintainer, baseBranch: BASE_BRANCH },
  timeoutMs: config.trackingTimeoutMs,
  rerunChecks: config.rerunChecks,
  notRunMarginMs: config.trackingNotRunMarginMs,
  // Sin FIXER_URL, el sistema no arregla y avisa como antes (change pr-fixer, decisión 3).
  ...(config.fix && {
    fixer: createFixerClient({ baseUrl: config.fix.url }),
    fixRounds: createFixRounds({
      appLogin: config.fix.appLogin,
      listCommits: (pullRequestNumber) => github.listPullRequestCommits(pullRequestNumber),
    }),
    fix: {
      enabled: config.fix.enabled,
      budgetUsd: config.fix.budgetUsd,
      timeoutMs: config.fix.timeoutMs,
      maxRounds: config.fix.maxRounds,
    },
  }),
  log,
});

const running = runDriver(driver, {
  cadenceMs: config.pollIntervalMs,
  clock: Date.now,
  sleep: (ms) => sleep(ms),
});
const fixOff = config.fix?.enabled ? '' : ' (apagado)';
const fixNote = config.fix ? `Arregla con el fixer de ${config.fix.url}${fixOff}.` : 'No arregla.';
console.log(
  `PR Babysitter en marcha: sigue las PR de ${config.githubMaintainer} y de Dependabot contra ${BASE_BRANCH} en ` +
    `${OWNER}/${REPO}, cada ${config.pollIntervalMs / 1000} s. ${fixNote}`,
);

// Docker para el contenedor con SIGTERM, y Node, como PID 1, no termina solo con esa señal.
for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.once(signal, () => {
    running.stop();
    process.exit(0);
  });
}
