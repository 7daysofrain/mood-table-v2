// MOO-197: la petición de Clef, convertida en prompt para un modelo de razonamiento, y los clientes
// de Ollama y Anthropic. El prompt y la regla quedan fijados en docs/spikes antes de medir.
import { readFileSync } from 'node:fs';

import Anthropic from '@anthropic-ai/sdk';

const ENV_FILE = '/Users/7daysofrain/Proyectos/ai-roadmap/02-lidr-ai4devs/AI4Devs-finalproject/packages/pr-babysitter/.env';
function readEnv(path: string): Record<string, string> {
  try {
    return Object.fromEntries(
      readFileSync(path, 'utf8')
        .split('\n')
        .filter((l) => l.includes('=') && !l.startsWith('#'))
        .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]),
    );
  } catch {
    return {};
  }
}
export const env = { ...readEnv(ENV_FILE), ...readEnv(new URL('.env', import.meta.url).pathname) };

export const SYSTEM = `You triage findings on a GitHub pull request for its maintainer. The user message has a JSON "state" with the PR's title and description and the finding, and one or more yes/no questions about the finding, each with the criteria for "yes" and for "no".

Think it through, then answer every question with YES, NO or UNSURE, and your confidence that your answer is correct, as one of 0.0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9 or 1.0. Answer UNSURE when the state is not enough to decide.

End your reply with one line per question, exactly in this format and nothing after them:
<question key>: <YES|NO|UNSURE> <confidence>`;

export function userPrompt(request: { state: unknown; questions: Record<string, { instructions: string; criteria: { true: string; false: string } }> }) {
  const questions = Object.entries(request.questions)
    .map(([key, q]) => `### ${key}\n${q.instructions}\n- yes: ${q.criteria.true}\n- no: ${q.criteria.false}`)
    .join('\n\n');
  return `## state\n\`\`\`json\n${JSON.stringify(request.state, null, 2)}\n\`\`\`\n\n## questions\n\n${questions}`;
}

export interface Reply { text: string; thinking: string; inputTokens: number; outputTokens: number; ms: number; logprobs?: unknown }

export interface ModelSpec { name: string; provider: 'ollama' | 'anthropic'; id: string; think: unknown; price: { input: number; output: number } }

export async function ask(spec: ModelSpec, user: string, extra: Record<string, unknown> = {}): Promise<Reply> {
  const start = Date.now();
  if (spec.provider === 'ollama') {
    const res = await fetch('https://ollama.com/api/chat', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.DECISION_MODEL_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({ model: spec.id, stream: false, think: spec.think, messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: user }], ...extra }),
      signal: AbortSignal.timeout(600_000),
    });
    if (!res.ok) throw new Error(`${res.status} ${(await res.text()).slice(0, 300)}`);
    const j: any = await res.json();
    return { text: j.message?.content ?? '', thinking: j.message?.thinking ?? '', inputTokens: j.prompt_eval_count ?? 0, outputTokens: j.eval_count ?? 0, ms: Date.now() - start, logprobs: j.logprobs };
  }
  // Haiku 5.5: pensamiento adaptativo (por defecto), esfuerzo explícito; sin temperature ni
  // budget_tokens, que dan 400. La clave, de ANTHROPIC_API_KEY en el entorno o en .spikes/moo-197/.env.
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY ?? process.env.ANTHROPIC_API_KEY, timeout: 600_000 });
  const response = await client.messages.create({
    model: spec.id,
    max_tokens: 16000,
    system: SYSTEM,
    thinking: { type: 'adaptive', display: 'summarized' },
    output_config: { effort: spec.think as 'low' | 'medium' | 'high' },
    messages: [{ role: 'user', content: user }],
  } as Anthropic.MessageCreateParamsNonStreaming);
  if (response.stop_reason === 'refusal') throw new Error('refusal');
  return {
    text: response.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join(''),
    thinking: response.content.flatMap((b) => (b.type === 'thinking' ? [b.thinking] : [])).join(''),
    inputTokens: response.usage.input_tokens,
    outputTokens: response.usage.output_tokens,
    ms: Date.now() - start,
  };
}

/** Las líneas finales: clave → respuesta y confianza. Tolerante con negritas y espacios. */
export function parse(text: string, keys: string[]) {
  const out: Record<string, { answer: 'YES' | 'NO' | 'UNSURE'; confidence: number } | null> = {};
  for (const key of keys) {
    const re = new RegExp(`${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\W*:\\W*(YES|NO|UNSURE)\\W+([01](?:\\.\\d)?)`, 'gi');
    const matches = [...text.matchAll(re)];
    const m = matches.at(-1);
    out[key] = m ? { answer: m[1]!.toUpperCase() as 'YES' | 'NO' | 'UNSURE', confidence: Number(m[2]) } : null;
  }
  return out;
}
