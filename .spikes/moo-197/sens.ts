// MOO-197: análisis de sensibilidad posterior a la medición (no es el método fijado). Umbral de confianza 0,9 / 0,8 / 0,7 / sin umbral.
// Uso: node .spikes/moo-197/sens.ts > .spikes/moo-197/out/umbrales.txt
import { readFileSync } from 'node:fs';
import { classify } from '../../packages/pr-babysitter/src/core/triage.ts';
const dir = new URL('.', import.meta.url).pathname;
const rows = readFileSync(`${dir}data/rows.jsonl`, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
function p(samples: any[], key: string, t: number) {
  const a = samples.map((s) => s.answers?.[key] ?? null);
  if (a.length < 5 || !a.every((x) => x && (x.answer === 'YES' || x.answer === 'NO'))) return 0.5;
  if (!a.every((x) => x.answer === a[0].answer)) return 0.5;
  if (!a.every((x) => x.confidence >= t)) return 0.5;
  return a[0].answer === 'YES' ? 1 : 0;
}
function v(row: any, s: any[], t: number) {
  const k = Object.keys(row.request.questions);
  if (row.question === 'rule') return classify(row.finding, { kind: 'answered', probability: p(s, k[0]!, t) }, 0.8).class;
  const i = k.find((x) => x.endsWith('_inside'))!, o = k.find((x) => x.endsWith('_outside'))!;
  return classify(row.finding, { kind: 'scope', inside: p(s, i, t), outside: p(s, o, t) }, 0.8).class;
}
for (const m of ['gpt-oss-120b', 'deepseek-v4-pro', 'haiku-5-5']) for (const t of [0.9, 0.8, 0.7, 0]) {
  const out: string[] = [];
  for (const run of [1, 2]) {
    const by = new Map<string, any[]>();
    for (const l of readFileSync(`${dir}out/${m}-run${run}.jsonl`, 'utf8').trim().split('\n')) { const s = JSON.parse(l); by.set(s.id, [...(by.get(s.id) ?? []), s]); }
    let bs = 0, br = 0, bo = 0, be = 0, cOk = 0, cE = 0; const errs: string[] = [];
    for (const r of rows) { const c = v(r, by.get(r.id)!, t);
      if (r.group === 'band') { if (c === 'valid') { bs++; r.source === 'sonarIssue' ? bo++ : br++; } if (c === 'notApplicable') { be++; errs.push(r.id); } }
      else { if (c === 'notApplicable') cOk++; if (c === 'valid') { cE++; errs.push('ctl:' + r.id); } } }
    out.push(`run${run}: banda ${bs} (rev ${br}, sonar ${bo}) err ${be} | control ${cOk} err ${cE}${errs.length ? ' [' + errs.join(', ') + ']' : ''}`);
  }
  console.log(m, 't=' + t, '\n  ' + out.join('\n  '));
}
