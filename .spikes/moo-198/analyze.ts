// La puerta de la medición (design.md decisión 4) sobre out/<base>.jsonl y out/<nueva>.jsonl, y la
// tabla por fila para design.md. Uso: node .spikes/moo-198/analyze.ts V0 V1
import { readFileSync } from 'node:fs';

const dir = new URL('.', import.meta.url).pathname;
const [base = 'V0', next = 'V1'] = process.argv.slice(2);
const PRICE = 0.24 / 1_000_000;

interface Result {
  variant: string; pass: number; pr: number; rule: string; where: string; label: 'real' | 'noAplica';
  severity: string; answer?: { probability: number }; verdict: { class: string; reason: string }; inputTokens: number;
}
const load = (v: string): Result[] =>
  readFileSync(`${dir}out/${v}.jsonl`, 'utf8').trim().split('\n').map((l) => JSON.parse(l) as Result);
const results = { [base]: load(base), [next]: load(next) };
const id = (r: Result) => `${r.rule} ${r.where}`;
const rows = [...new Map(results[base]!.map((r) => [id(r), r])).values()];
const passes = [...new Set(results[base]!.map((r) => r.pass))];
const of = (v: string, row: Result) => results[v]!.filter((r) => id(r) === id(row) && r.pr === row.pr);
const short = (r: Result) => `${r.rule.split(':')[1]} ${r.where.split('/').at(-1)}`;
const good = (r: Result) =>
  (r.label === 'real' && r.verdict.class === 'valid') || (r.label === 'noAplica' && r.verdict.class === 'notApplicable');
const confidentError = (r: Result) =>
  r.answer !== undefined &&
  ((r.label === 'noAplica' && r.answer.probability >= 0.8) || (r.label === 'real' && 1 - r.answer.probability >= 0.8));
const cls = { valid: 'real', notApplicable: 'no aplica', needsJudgment: 'criterio' } as Record<string, string>;

console.log(`## ${base} frente a ${next}\n`);
console.log('| Pasada | ' + `${base}: criterio | ${next}: criterio | ${base}: con su etiqueta | ${next}: con su etiqueta |`);
console.log('|---|---|---|---|---|');
for (const pass of passes) {
  const count = (v: string, f: (r: Result) => boolean) => results[v]!.filter((r) => r.pass === pass && f(r)).length;
  console.log(`| ${pass} | ${count(base, (r) => r.verdict.class === 'needsJudgment')} | ${count(next, (r) => r.verdict.class === 'needsJudgment')} | ${count(base, good)} | ${count(next, good)} |`);
}

const errors = (v: string) => results[v]!.filter(confidentError).map((r) => `${short(r)} (pasada ${r.pass}, p ${r.answer?.probability})`);
console.log(`\nErrores con confianza: ${base} ${errors(base).join('; ') || 'ninguno'}; ${next} ${errors(next).join('; ') || 'ninguno'}.`);

const regressions = rows.filter((row) => of(base, row).every(good) && of(next, row).some((r) => !good(r)));
console.log(`Con su etiqueta en las ${passes.length} pasadas de ${base} y no en alguna de ${next}: ${regressions.map(short).join('; ') || 'ninguna'}.`);

for (const where of ['driver.ts:86', 'github-app.ts:70']) {
  for (const row of rows.filter((r) => r.where.endsWith(where))) {
    console.log(`${short(row)}: ${next} ${of(next, row).map((r) => cls[r.verdict.class]).join(', ')}.`);
  }
}

for (const v of [base, next]) {
  const perPass = passes.map((pass) => {
    const push = results[v]!.filter((r) => r.pass === pass && r.pr === 209);
    const tokens = push.reduce((sum, r) => sum + r.inputTokens, 0);
    return `${tokens} tokens, ${(tokens * PRICE).toFixed(4)} $`;
  });
  const all = results[v]!.reduce((sum, r) => sum + r.inputTokens, 0);
  console.log(`Las 11 de la #209 como un push, ${v}: ${perPass.join(' · ')}. Toda la variante: ${all} tokens, ${(all * PRICE).toFixed(3)} $.`);
}

console.log(`\n| Fila | Etiqueta | ${base}: p (clase) | ${next}: p (clase) |`);
console.log('|---|---|---|---|');
const cell = (rs: Result[]) =>
  rs.map((r) => `${r.answer?.probability.toFixed(2) ?? '—'} (${cls[r.verdict.class]})`).join(' · ');
for (const row of rows) {
  console.log(`| #${row.pr} ${short(row)} | ${row.label === 'real' ? 'real' : 'no aplica'} | ${cell(of(base, row))} | ${cell(of(next, row))} |`);
}
