// MOO-197: filas del revisor con la petición de Clef (pregunta de alcance, D116). Parte de
// `.spikes/moo-76/reviewer.ts` (34604d1): las 11 que Clef dejó entre 0,20 y 0,80 y los 2 casos de la
// #209 de la issue. Uso: node .spikes/moo-197/build-reviewer.ts
import { appendFileSync, readFileSync } from 'node:fs';

import { parseCodexFinding } from '../../packages/pr-babysitter/src/adapters/codex-review.ts';
import { createDecisionModel } from '../../packages/pr-babysitter/src/adapters/decision-model.ts';
import type { Finding } from '../../packages/pr-babysitter/src/core/triage.ts';

const dir = new URL('.', import.meta.url).pathname;
let captured: unknown = null;
const model = createDecisionModel({
  baseUrl: 'https://ollama.com',
  model: 'clef:27b',
  apiKey: 'none',
  maxRetries: 0,
  fetch: async (_input, init) => {
    captured = JSON.parse(String(init?.body));
    throw new Error('capturada');
  },
});
async function capture(context: any, finding: Finding) {
  captured = null;
  await model.ask(context, finding, 'scope').catch(() => undefined);
  if (captured === null) throw new Error('Sin petición');
  return captured;
}

const clef = new Map(
  readFileSync(`${dir}base/reviewer.jsonl`, 'utf8')
    .trim()
    .split('\n')
    .map((l) => JSON.parse(l))
    .filter((r) => r.variant === 'scope' && r.answer.inside > 0.2 && r.answer.inside < 0.8)
    .map((r) => [r.id, r.answer]),
);
if (clef.size !== 11) throw new Error(`Son ${clef.size} filas, no 11`);

function finding(first: any, thread: any): Finding {
  return {
    source: 'reviewer',
    reviewer: 'Codex',
    ...parseCodexFinding(first.body),
    file: thread.path,
    line: thread.originalLine,
    diffHunk: first.diffHunk,
    earlierPush: null,
  };
}
function write(id: string, answer: unknown, request: unknown, f: Finding) {
  const row = { id, source: 'reviewer', question: 'scope', group: 'band', label: 'real', clef: answer, request, finding: f };
  appendFileSync(`${dir}data/rows.jsonl`, JSON.stringify(row) + '\n');
  console.log(id);
}

const prs = readFileSync(`${dir}data/prs.jsonl`, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
for (const pr of prs.filter((p) => p.state === 'MERGED')) {
  const threads = pr.reviewThreads.nodes.filter(
    (t: any) => t.comments.nodes[0]?.author?.login === 'chatgpt-codex-connector',
  );
  for (const [index, thread] of threads.entries()) {
    const id = `${pr.number}.${index}`;
    if (!clef.has(id)) continue;
    const f = finding(thread.comments.nodes[0], thread);
    write(`reviewer ${id}`, clef.get(id), await capture({ title: pr.title, description: pr.body ?? '' }, f), f);
  }
}

// Los 2 casos de la issue: #209, push 46cf308, analizados a mano como reales.
const pr209 = JSON.parse(readFileSync(`${dir}data/pr209.json`, 'utf8')).data.repository.pullRequest;
const ISSUE: Record<string, { inside: number; outside: number }> = {
  'packages/pr-babysitter/src/core/graph.ts': { inside: 0.77, outside: 0.18 },
  'packages/pr-babysitter/src/fixer/worker.ts': { inside: 0.43, outside: 0.37 },
};
for (const thread of pr209.reviewThreads.nodes) {
  const f = finding(thread.comments.nodes[0], thread);
  write(`reviewer 209 ${thread.path.split('/').at(-1)}:${thread.originalLine}`, { kind: 'scope', ...ISSUE[thread.path] }, await capture({ title: pr209.title, description: pr209.body ?? '' }, f), f);
}
