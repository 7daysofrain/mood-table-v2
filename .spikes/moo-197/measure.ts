// MOO-197: 5 muestras de un modelo de razonamiento por fila de data/rows.jsonl, con la petición de
// Clef convertida en prompt (ask.ts). Guarda cada muestra; analyze.ts aplica la regla.
// Uso: node .spikes/moo-197/measure.ts <gpt-oss-120b|deepseek-v4-pro|haiku-5-5> <ejecución> [--only id]
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';

import { ask, type ModelSpec, parse, userPrompt } from './ask.ts';

export const MODELS: Record<string, ModelSpec> = {
  'gpt-oss-120b': { name: 'gpt-oss-120b', provider: 'ollama', id: 'gpt-oss:120b', think: 'medium', price: { input: 0.15, output: 0.6 } },
  // Precio fuera de hora punta (fines de semana y fuera de 12-18 UTC); en punta, el doble.
  'deepseek-v4-pro': { name: 'deepseek-v4-pro', provider: 'ollama', id: 'deepseek-v4-pro', think: true, price: { input: 0.66, output: 1.98 } },
  'haiku-5-5': { name: 'haiku-5-5', provider: 'anthropic', id: 'claude-haiku-5-5', think: 'medium', price: { input: 0.1, output: 0.5 } },
};
export const SAMPLES = 5;

const dir = new URL('.', import.meta.url).pathname;
const [name = '', run = '1'] = process.argv.slice(2);
const spec = MODELS[name];
if (!spec) throw new Error(`Modelo desconocido: ${name}`);
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
mkdirSync(`${dir}out`, { recursive: true });
const out = `${dir}out/${name}-run${run}.jsonl`;
const done = new Set(
  existsSync(out) ? readFileSync(out, 'utf8').trim().split('\n').filter(Boolean).map((l) => { const r = JSON.parse(l); return `${r.id}#${r.sample}`; }) : [],
);

const rows = readFileSync(`${dir}data/rows.jsonl`, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const jobs = rows.filter((r) => only === null || r.id === only).flatMap((row) => Array.from({ length: SAMPLES }, (_, i) => ({ row, sample: i + 1 })))
  .filter(({ row, sample }) => !done.has(`${row.id}#${sample}`));

async function one({ row, sample }: { row: any; sample: number }) {
  const keys = Object.keys(row.request.questions);
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const reply = await ask(spec, userPrompt(row.request));
      const answers = parse(reply.text, keys);
      appendFileSync(out, JSON.stringify({ id: row.id, sample, answers, inputTokens: reply.inputTokens, outputTokens: reply.outputTokens, ms: reply.ms, thinkingChars: reply.thinking.length, tail: reply.text.slice(-300) }) + '\n');
      console.log(name, run, row.id, sample, JSON.stringify(answers), reply.outputTokens);
      return;
    } catch (error) {
      console.error(name, row.id, sample, 'intento', attempt, String(error).slice(0, 200));
      await new Promise((r) => setTimeout(r, 5000 * attempt));
    }
  }
  appendFileSync(out, JSON.stringify({ id: row.id, sample, error: true }) + '\n');
}

// Como mucho 4 a la vez, como el triaje (D115).
const queue = [...jobs];
await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length > 0) await one(queue.shift()!); }));
