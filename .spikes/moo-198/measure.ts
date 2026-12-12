// Medición desechable de MOO-198 (change pr-sonar-issue-context, design.md decisión 4): tría las
// 32 incidencias etiquetadas con los adaptadores de la rama (`createFindings`, `createSonarRules` y
// `createDecisionModel`), en una variante y unas pasadas. Parte de `.spikes/moo-76/sonar.ts`
// (34604d1). GitHub de verdad para el código y la PR; las anotaciones de `sonar-issues`, escritas
// por fila con su contrato, porque las de las PR viejas ya no se pueden leer.
// Uso: node .spikes/moo-198/measure.ts <V0|V1> <pasadas> [--dry]
import { appendFileSync, readFileSync } from 'node:fs';

import { createDecisionModel } from '../../packages/pr-babysitter/src/adapters/decision-model.ts';
import { createFindings } from '../../packages/pr-babysitter/src/adapters/findings.ts';
import { type CheckAnnotation, createGitHubReader } from '../../packages/pr-babysitter/src/adapters/github.ts';
import { createSonarRules } from '../../packages/pr-babysitter/src/adapters/sonar-rules.ts';
import { classify } from '../../packages/pr-babysitter/src/core/triage.ts';

const dir = new URL('.', import.meta.url).pathname;
const [variant = 'V0', passesArg = '3'] = process.argv.slice(2);
const passes = Number(passesArg);
const dry = process.argv.includes('--dry');
const env = Object.fromEntries(
  readFileSync(new URL('../../packages/pr-babysitter/.env', import.meta.url), 'utf8')
    .split('\n')
    .filter((l) => l.includes('=') && !l.startsWith('#'))
    .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]),
);

type Label = 'real' | 'noAplica';
// [pr, push, regla, fichero:línea, etiqueta, severidad del título, mensaje?]. El mensaje de las de
// D124 sale del log; el de las demás, de las anotaciones de su push.
type Row = [number, string, string, string, Label, string?, string?];
const D124: Row[] = [
  [69, '820c79c', 'typescript:S7747', 'packages/pr-babysitter/src/core/driver.ts:54', 'real'],
  [69, '820c79c', 'typescript:S7747', 'packages/pr-babysitter/src/core/driver.ts:110', 'real'],
  [69, '820c79c', 'typescript:S9382', 'packages/pr-babysitter/src/core/driver.ts:111', 'real'],
  [69, '820c79c', 'typescript:S9382', 'packages/pr-babysitter/src/core/driver.ts:116', 'real'],
  [83, '', 'typescript:S7763', 'packages/shared/src/commands.ts:18', 'real'],
  [96, '', 'typescript:S2871', 'packages/panel/src/engine/strip-requests.ts:22', 'real'],
  [96, '', 'typescript:S2925', 'e2e/controls.spec.ts:119', 'real'],
  [96, '', 'typescript:S6819', 'packages/panel/src/controls/ControlList.tsx:89', 'real'],
  [101, 'a5c2133', 'typescript:S1994', 'packages/pr-babysitter/src/core/triage.ts:169', 'real'],
  [101, 'a5c2133', 'typescript:S8786', 'packages/pr-babysitter/src/adapters/codex-review.ts:132', 'real'],
  [101, 'a5c2133', 'typescript:S8786', 'packages/pr-babysitter/src/core/triage.ts:149', 'real'],
  [101, 'addd7e1', 'typescript:S9382', 'packages/pr-babysitter/src/adapters/decision-model.ts:83', 'noAplica'],
  [116, '', 'typescript:S2925', 'e2e/effects.spec.ts:183', 'real'],
  [119, '', 'typescript:S5976', 'packages/engine/src/adapters/server.test.ts:642', 'real'],
  [122, '', 'typescript:S7718', 'packages/engine/src/adapters/sqlite-state-store.ts:82', 'real'],
  [124, '', 'typescript:S6759', 'packages/panel/src/layout/Zone.tsx:19', 'real'],
  [148, '', 'typescript:S8786', 'packages/pr-babysitter/src/adapters/check-context.ts:159', 'real'],
  [164, '', 'typescript:S6959', 'tooling/ci/sonar-issues.ts:156', 'real'],
  [166, '', 'typescript:S8786', 'packages/pr-babysitter/src/adapters/sonar-issues.ts:44', 'real'],
  [172, '4104949', 'typescript:S9382', 'packages/pr-babysitter/src/adapters/github.ts:443', 'noAplica'],
];
const AWAIT = 'Unexpected `await` inside a loop.';
const S9382 = 'LOW · Promises should not be awaited sequentially in a loop';
const NEW: Row[] = [
  // #209, push d4f63ca: las 8 que quedaron en «exige criterio».
  [209, 'd4f63ca34c87cdbcb0d1fb5f1e9a2ae1a8d2971d', 'typescript:S9382', 'packages/pr-babysitter/src/fixer/worker.ts:30', 'noAplica', S9382, AWAIT],
  [209, 'd4f63ca34c87cdbcb0d1fb5f1e9a2ae1a8d2971d', 'typescript:S9382', 'packages/pr-babysitter/src/fixer/worker.ts:45', 'noAplica', S9382, AWAIT],
  [209, 'd4f63ca34c87cdbcb0d1fb5f1e9a2ae1a8d2971d', 'typescript:S9382', 'packages/pr-babysitter/src/fixer/worker.ts:52', 'noAplica', S9382, AWAIT],
  [209, 'd4f63ca34c87cdbcb0d1fb5f1e9a2ae1a8d2971d', 'typescript:S9382', 'packages/pr-babysitter/src/fixer/job.ts:108', 'noAplica', S9382, AWAIT],
  [209, 'd4f63ca34c87cdbcb0d1fb5f1e9a2ae1a8d2971d', 'typescript:S5332', 'packages/pr-babysitter/src/fixer/server.ts:50', 'noAplica', 'LOW · Clear-text protocols should not be used', 'Using http protocol is insecure. Use https instead.'],
  [209, 'd4f63ca34c87cdbcb0d1fb5f1e9a2ae1a8d2971d', 'typescript:S4782', 'packages/pr-babysitter/src/core/driver.ts:86', 'real', "MEDIUM · Optional property declarations should not use both '?' and 'undefined' syntax", "Consider removing 'undefined' type or '?' specifier, one of them is redundant."],
  [209, 'd4f63ca34c87cdbcb0d1fb5f1e9a2ae1a8d2971d', 'tssecurity:S7044', 'packages/pr-babysitter/src/fixer/github-app.ts:70', 'real', 'MEDIUM · Server-side requests should not be vulnerable to traversing attacks', 'API Traversal via unsanitized user input'],
  [209, 'd4f63ca34c87cdbcb0d1fb5f1e9a2ae1a8d2971d', 'tssecurity:S8476', 'packages/pr-babysitter/src/fixer/github-app.ts:70', 'real', 'HIGH · Client-side requests should not be vulnerable to forging attacks', 'Client-Side Request Forgery via unsanitized user input'],
  // #209, push 46cf308: las 3 reales que salieron bien.
  [209, '46cf308a465078f33b44adc9eb99577ce56f0b36', 'typescript:S3863', 'packages/pr-babysitter/src/fixer/prompt.ts:6', 'real', 'LOW · Imports from the same module should be merged', "'/home/runner/work/mood-table-v2/mood-table-v2/packages/pr-babysitter/src/core/triage.ts' imported multiple times."],
  [209, '46cf308a465078f33b44adc9eb99577ce56f0b36', 'typescript:S3863', 'packages/pr-babysitter/src/fixer/prompt.ts:7', 'real', 'LOW · Imports from the same module should be merged', "'/home/runner/work/mood-table-v2/mood-table-v2/packages/pr-babysitter/src/core/triage.ts' imported multiple times."],
  [209, '46cf308a465078f33b44adc9eb99577ce56f0b36', 'typescript:S3358', 'packages/pr-babysitter/src/main.ts:110', 'real', 'MEDIUM · Ternary operators should not be nested', 'Extract this nested ternary operation into an independent statement.'],
  // #229 (MOO-206): su primer push con la incidencia.
  [229, '43c211ee9e2cbd9751b69a0c73b2e6d7a16b4bcf', 'typescript:S9382', 'packages/pr-babysitter/src/fixer/job.ts:139', 'noAplica', S9382, AWAIT],
];

// El push completo y el mensaje de cada fila de D124, del log de `sonar-issues`.
const log = readFileSync(`${dir}data/sonar-log-lines.tsv`, 'utf8')
  .trim()
  .split('\n')
  .map((l) => l.split('\t'));
const severities = new Map<string, Promise<string>>();
function severityOf(key: string) {
  if (!severities.has(key)) {
    severities.set(
      key,
      fetch(`https://sonarcloud.io/api/rules/show?key=${key}&organization=7daysofrain`)
        .then((r) => r.json())
        .then((j: any) => {
          const high = (j.rule.impacts ?? []).some((i: any) => i.severity === 'HIGH' || i.severity === 'BLOCKER');
          return `${high ? 'HIGH' : 'LOW'} · ${j.rule.name}`;
        }),
    );
  }
  return severities.get(key)!;
}
interface Issue { pr: number; sha: string; rule: string; file: string; line: number; label: Label; title: string; message: string }
const issues: Issue[] = [];
for (const [pr, push, rule, where, label, title, message] of D124) {
  const found = log.find(
    ([p, sha, text]) => Number(p) === pr && sha!.startsWith(push) && text!.startsWith(`${rule} · ${where} · `),
  );
  if (!found) throw new Error(`Sin línea de log: ${pr} ${rule} ${where}`);
  const [file, n] = where.split(':');
  issues.push({
    pr, sha: found[1]!, rule, file: file!, line: Number(n), label,
    title: `${rule} · ${title ?? (await severityOf(rule))}`,
    message: message ?? found[2]!.split(' · ')[2]!,
  });
}
for (const [pr, sha, rule, where, label, title, message] of NEW) {
  const [file, n] = where.split(':');
  issues.push({ pr, sha, rule, file: file!, line: Number(n), label, title: `${rule} · ${title}`, message: message! });
}
if (issues.length !== 32) throw new Error(`Son ${issues.length} filas, no 32`);

const reader = createGitHubReader({
  owner: '7daysofrain',
  repo: 'mood-table-v2',
  baseBranch: 'main',
  token: () => env.GITHUB_TOKEN!,
});
const sonarRules = createSonarRules({
  url: 'https://sonarcloud.io',
  organization: '7daysofrain',
  token: variant === 'V0' ? null : env.SONAR_TOKEN!,
  log: (line) => console.error(line),
});
const model = createDecisionModel({
  baseUrl: env.DECISION_MODEL_BASE_URL || 'https://ollama.com',
  model: env.DECISION_MODEL || 'clef:27b',
  apiKey: env.DECISION_MODEL_API_KEY!,
});

function whole(text: string, line: number): string {
  return text
    .replace(/\r?\n$/, '')
    .split(/\r?\n/)
    .map((content, index) => `${index + 1 === line ? '>>' : '  '} ${String(index + 1).padStart(4)} | ${content}`)
    .join('\n');
}

/** El triaje de una fila como en producción: `findings.read` con su anotación y sin hilos. */
async function read(issue: Issue) {
  const annotation: CheckAnnotation = {
    path: issue.file, line: issue.line, level: 'failure', title: issue.title, message: issue.message,
  };
  const findings = createFindings({
    reviewer: { login: 'nadie', name: 'Codex', parse: () => { throw new Error('sin hilos'); } },
    sonarIssuesCheck: 'sonar-issues',
    sonarRules,
    github: {
      ...reader,
      checkRun: async () => ({ id: 1, app: 'github-actions', conclusion: 'failure', output: { title: null, summary: null } }),
      annotations: async () => [annotation],
      listReviewThreads: async () => [],
    },
  });
  const { context, findings: [finding] } = await findings.read(issue.pr, issue.sha, ['sonar-issues']);
  if (finding?.source !== 'sonarIssue') throw new Error(`Sin incidencia: ${issue.file}:${issue.line}`);
  // Apaño de V3, antes de MOO-218: el fichero entero, numerado y con `>>` en su línea.
  if (variant === 'V3') {
    const text = await reader.fileAt(issue.sha, issue.file);
    if (text !== null) finding.code = whole(text, issue.line);
  }
  return { context, finding };
}

const triaged = [];
for (const issue of issues) triaged.push({ issue, ...(await read(issue)) });

for (let pass = 1; pass <= passes; pass += 1) {
  for (const { issue, context, finding } of triaged) {
    const row = { variant, pass, pr: issue.pr, sha: issue.sha.slice(0, 7), rule: issue.rule, where: `${issue.file}:${issue.line}`, label: issue.label, severity: finding.severity, hasCode: finding.code !== null, hasDescription: finding.ruleDescription !== null };
    if (dry) {
      console.log(JSON.stringify({ ...row, estimate: model.estimate(context, finding, 'rule') }));
      continue;
    }
    if (finding.code === null) {
      appendFileSync(`${dir}out/${variant}.jsonl`, JSON.stringify({ ...row, verdict: { class: 'needsJudgment', reason: 'noContext' }, inputTokens: 0 }) + '\n');
      continue;
    }
    const { answer, inputTokens } = await model.ask(context, finding, 'rule');
    const verdict = classify(finding, answer, 0.8);
    appendFileSync(`${dir}out/${variant}.jsonl`, JSON.stringify({ ...row, answer, verdict, inputTokens }) + '\n');
    console.log(variant, pass, issue.rule, row.where, issue.label, JSON.stringify(answer), verdict.class);
  }
}
