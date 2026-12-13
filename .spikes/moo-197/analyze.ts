// MOO-197: aplica la regla fijada en docs/spikes/moo-197-modelo-razonamiento.md a las muestras de
// out/<modelo>-run<n>.jsonl. Uso: node .spikes/moo-197/analyze.ts > out/resultados.md
import { existsSync, readFileSync } from 'node:fs';

import { classify } from '../../packages/pr-babysitter/src/core/triage.ts';

const dir = new URL('.', import.meta.url).pathname;
const PRICES: Record<string, { input: number; output: number }> = {
  'gpt-oss-120b': { input: 0.15, output: 0.6 },
  'deepseek-v4-pro': { input: 0.66, output: 1.98 },
  'haiku-5-5': { input: 0.1, output: 0.5 },
};
const rows = readFileSync(`${dir}data/rows.jsonl`, 'utf8').trim().split('\n').map((l) => JSON.parse(l));

type Sample = { id: string; sample: number; answers?: Record<string, { answer: string; confidence: number } | null>; inputTokens?: number; outputTokens?: number; ms?: number; error?: boolean };
type Signal = 'regla' | 'coincidencia' | 'confianza1' | 'decide1';

/** La p de una pregunta según la señal: 1 (sí), 0 (no) o 0,5 (en duda). */
function p(samples: Sample[], key: string, signal: Signal): number {
  const answers = samples.map((s) => s.answers?.[key] ?? null);
  const first = answers[0];
  const yesNo = (a: typeof first) => a !== null && (a.answer === 'YES' || a.answer === 'NO');
  if (signal === 'decide1') return first?.answer === 'YES' ? 1 : first?.answer === 'NO' ? 0 : 0.5;
  if (signal === 'confianza1') return yesNo(first) && first!.confidence >= 0.9 ? (first!.answer === 'YES' ? 1 : 0) : 0.5;
  if (answers.length < 5 || !answers.every(yesNo)) return 0.5;
  const same = answers.every((a) => a!.answer === first!.answer);
  const sure = signal === 'coincidencia' || answers.every((a) => a!.confidence >= 0.9);
  return same && sure ? (first!.answer === 'YES' ? 1 : 0) : 0.5;
}

function verdict(row: any, samples: Sample[], signal: Signal) {
  const keys = Object.keys(row.request.questions);
  if (row.question === 'rule') return classify(row.finding, { kind: 'answered', probability: p(samples, keys[0]!, signal) }, 0.8).class;
  const inside = keys.find((k) => k.endsWith('_inside'))!;
  const outside = keys.find((k) => k.endsWith('_outside'))!;
  return classify(row.finding, { kind: 'scope', inside: p(samples, inside, signal), outside: p(samples, outside, signal) }, 0.8).class;
}

const lines: string[] = [];
for (const model of Object.keys(PRICES)) {
  for (const run of [1, 2]) {
    const file = `${dir}out/${model}-run${run}.jsonl`;
    if (!existsSync(file)) continue;
    const samples: Sample[] = readFileSync(file, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
    const byRow = new Map<string, Sample[]>();
    for (const s of samples) byRow.set(s.id, [...(byRow.get(s.id) ?? []), s].sort((a, b) => a.sample - b.sample));
    const ok = samples.filter((s) => !s.error);
    const cost = ok.reduce((sum, s) => sum + ((s.inputTokens ?? 0) * PRICES[model]!.input + (s.outputTokens ?? 0) * PRICES[model]!.output) / 1e6, 0);
    const perFinding = cost / byRow.size;
    const ms = ok.map((s) => s.ms ?? 0).sort((a, b) => a - b);
    lines.push(`## ${model}, ejecución ${run}`, '');
    lines.push(`Filas: ${byRow.size} · muestras: ${samples.length} (errores: ${samples.length - ok.length}) · coste: ${cost.toFixed(3)} $ (${perFinding.toFixed(4)} $ por hallazgo, 5 muestras) · tokens medios: ${Math.round(ok.reduce((a, s) => a + (s.inputTokens ?? 0), 0) / ok.length)} entrada, ${Math.round(ok.reduce((a, s) => a + (s.outputTokens ?? 0), 0) / ok.length)} salida · mediana por muestra: ${(ms[Math.floor(ms.length / 2)]! / 1000).toFixed(1)} s`, '');
    lines.push('| Señal | Banda resuelta *real* (de 31) | Banda: error con confianza | Control resuelto *no aplica* (de 8) | Control: error con confianza |', '|---|---|---|---|---|');
    const detail: string[] = [];
    for (const signal of ['regla', 'coincidencia', 'confianza1', 'decide1'] as Signal[]) {
      let bandOk = 0, bandErr = 0, ctlOk = 0, ctlErr = 0;
      for (const row of rows) {
        const s = byRow.get(row.id);
        if (!s) continue;
        const v = verdict(row, s, signal);
        if (row.group === 'band') { if (v === 'valid') bandOk += 1; if (v === 'notApplicable') { bandErr += 1; if (signal === 'regla') detail.push(`- Error con confianza (banda): ${row.id}`); } }
        else { if (v === 'notApplicable') ctlOk += 1; if (v === 'valid') { ctlErr += 1; if (signal === 'regla') detail.push(`- Error con confianza (control): ${row.id}`); } }
      }
      lines.push(`| ${signal} | ${bandOk} | ${bandErr} | ${ctlOk} | ${ctlErr} |`);
    }
    lines.push('', ...detail, '');
    lines.push('<details><summary>Por fila (regla)</summary>', '', '| Fila | Grupo | Clef | Respuestas (5 muestras) | Clase |', '|---|---|---|---|---|');
    for (const row of rows) {
      const s = byRow.get(row.id);
      if (!s) continue;
      const answers = Object.keys(row.request.questions).map((k) => s.map((x) => { const a = x.answers?.[k]; return a ? `${a.answer[0]}${a.confidence}` : '?'; }).join(' ')).join(' / ');
      const clef = row.clef.kind === 'answered' ? row.clef.probability.toFixed(2) : `${row.clef.inside.toFixed(2)} / ${row.clef.outside.toFixed(2)}`;
      lines.push(`| ${row.id} | ${row.group} | ${clef} | ${answers} | ${verdict(row, s, 'regla')} |`);
    }
    lines.push('', '</details>', '');
  }
}
console.log(lines.join('\n'));
