/**
 * Un trabajo del *fixer* (change pr-fixer, decisiones 5, 6 y 8): arreglar los hallazgos reales de un
 * push y subirlos en un solo push.
 *
 * Por cada arreglo, en orden: las comprobaciones, juntas (change pr-dependabot, decisión 9; D135), y
 * luego cada incidencia de SonarQube y cada hilo del revisor. En cada uno, el agente, luego `lint`,
 * `typecheck` y `test`, y un commit con un *trailer* `Babysitter-Fix` por hallazgo. Si no pasan, o el
 * agente no ha terminado, se deshacen sus cambios y sus hallazgos quedan sin arreglar con su motivo. Al
 * pasar del tope de gasto, el arreglo en curso no se sube y los demás no se empiezan; lo ya arreglado sí
 * se sube.
 */
import { type FixJob, type FixStatus, findingLabel, GATE_CHECKS } from '../core/fix.ts';
import type { Finding } from '../core/triage.ts';

import type { FixAgent } from './agent.ts';
import type { Gates } from './gates.ts';
import { type Author, commitAll, discardChanges, hasChanges, stagedDiff, type Workspace } from './git.ts';
import { fixPrompt } from './prompt.ts';
import type { PushResult } from './push.ts';

type Unfixed = Extract<FixStatus, { state: 'pushed' }>['unfixed'][number];

export interface JobDeps {
  /** La rama de la PR, que se lee de GitHub. */
  branch(pullRequestNumber: number): Promise<string>;
  workspace: Workspace;
  agent: FixAgent;
  gates: Gates;
  /** Sube el clon a la rama, sin forzar. */
  push(dir: string, branch: string): Promise<PushResult>;
  /**
   * Si la PR sigue como el trabajo la encontró: abierta, sin la etiqueta `babysitter:stop` y con la
   * cabeza en su SHA (decisión 6). Se mira justo antes del push.
   */
  current(pullRequestNumber: number, sha: string): Promise<boolean>;
  /** Guarda el coste de una `query()` (decisión 8). */
  recordCost(pullRequestNumber: number, sha: string, usd: number): void;
  /** La identidad de la App: autor y *committer* de cada commit. */
  author: Author;
  /** Los secretos del *fixer*: un arreglo que lleve alguno en su diff no se sube. */
  secrets: string[];
  log?: (message: string) => void;
}

const SOURCE_ORDER: Record<Finding['source'], number> = { check: 0, sonarIssue: 1, reviewer: 2 };

/** Los hallazgos en el orden en que se arreglan: comprobaciones, incidencias y hilos del revisor. */
export function fixOrder(findings: Finding[]): Finding[] {
  return findings.toSorted((a, b) => SOURCE_ORDER[a.source] - SOURCE_ORDER[b.source]);
}

/**
 * Los arreglos de un trabajo, en orden: las comprobaciones juntas, porque una misma causa rompe varias
 * a la vez (D135), y cada incidencia y cada hilo en el suyo, porque señalan un sitio concreto.
 */
export function fixUnits(findings: Finding[]): Finding[][] {
  const ordered = fixOrder(findings);
  const rank = (finding: Finding) => {
    const index = finding.source === 'check' ? GATE_CHECKS.indexOf(finding.name) : -1;
    return index === -1 ? GATE_CHECKS.length : index;
  };
  // En el orden de las puertas (`lint`, `typecheck`, `test`), para que el mensaje sea siempre el mismo.
  const checks = ordered.filter((finding) => finding.source === 'check').toSorted((a, b) => rank(a) - rank(b));
  const others = ordered.filter((finding) => finding.source !== 'check').map((finding) => [finding]);
  return checks.length > 0 ? [checks, ...others] : others;
}

/** El valor del *trailer* `Babysitter-Fix` de un commit: qué hallazgo arregla. */
export function fixTrailer(finding: Finding): string {
  const where = (file: string, line: number | null) => (line === null ? file : `${file}:${line}`);
  switch (finding.source) {
    case 'check':
      return `check:${finding.name}`;
    case 'sonarIssue':
      return `sonar:${finding.rule} ${where(finding.file, finding.line)}`;
    case 'reviewer':
      return `thread:${where(finding.file, finding.line)}`;
  }
}

const LIST = new Intl.ListFormat('es', { type: 'conjunction' });

/**
 * El mensaje del commit: qué arregla (un `Babysitter-Fix` por hallazgo) y de qué push
 * (`Babysitter-Push`, el SHA del trabajo). Con el segundo, el babysitter agrupa los commits del sistema
 * en push para contar las vueltas (decisión 7), aunque dos push suyos vayan seguidos.
 */
function commitMessage(unit: Finding[], push: string): string {
  const fixes = unit.map((finding) => `Babysitter-Fix: ${fixTrailer(finding)}\n`).join('');
  return `fix: arreglar ${LIST.format(unit.map(findingLabel))}\n\n${fixes}Babysitter-Push: ${push}\n`;
}

/** Hace un arreglo en el clon: el commit si pasa, o por qué no. */
async function fixOne(
  dir: string,
  job: FixJob,
  unit: Finding[],
  budgetUsd: number,
  deps: JobDeps,
): Promise<{ costUsd: number; unfixed?: Unfixed['reason'] }> {
  const { outcome, costUsd } = await deps.agent.fix({ cwd: dir, prompt: fixPrompt(job.pr, unit), budgetUsd });
  deps.recordCost(job.number, job.sha, costUsd);
  deps.log?.(`PR #${job.number} ${unit.map(fixTrailer).join(', ')}: ${outcome}, ${costUsd.toFixed(4)} $`);

  const reason = await check(dir, outcome, deps);
  if (reason) {
    await discardChanges(dir);
    return { costUsd, unfixed: reason };
  }
  await commitAll(dir, commitMessage(unit, job.sha), deps.author);
  return { costUsd };
}

/** Si el cambio del agente se puede subir; si no, por qué. */
async function check(dir: string, outcome: string, deps: JobDeps): Promise<Unfixed['reason'] | undefined> {
  if (outcome === 'budgetSpent') return 'budgetSpent';
  if (outcome !== 'done' || !(await hasChanges(dir))) return 'agentFailed';
  const diff = await stagedDiff(dir);
  if (deps.secrets.some((secret) => diff.includes(secret))) return 'agentFailed';
  const gates = await deps.gates.run(dir);
  return gates.passed ? undefined : 'checksFailed';
}

export async function runJob(job: FixJob, deps: JobDeps): Promise<FixStatus> {
  const branch = await deps.branch(job.number);
  const dir = await deps.workspace.open(branch, job.sha);
  try {
    const unfixed: Unfixed[] = [];
    let spent = 0;
    let commits = 0;
    let budgetSpent = false;
    for (const unit of fixUnits(job.findings)) {
      const left = job.budgetUsd - spent;
      if (budgetSpent || left <= 0) {
        budgetSpent = true;
        unfixed.push(...unit.map((finding) => ({ finding, reason: 'budgetSpent' as const })));
        continue;
      }
      const result = await fixOne(dir, job, unit, left, deps);
      spent += result.costUsd;
      const reason = result.unfixed;
      if (reason) {
        unfixed.push(...unit.map((finding) => ({ finding, reason })));
        budgetSpent = reason === 'budgetSpent';
      } else {
        commits += 1;
      }
    }

    if (commits === 0) {
      return { state: 'failed', reason: budgetSpent ? 'budgetSpent' : 'nothingFixed', unfixed };
    }
    if (!(await deps.current(job.number, job.sha))) return { state: 'obsolete' };
    const pushed = await deps.push(dir, branch);
    return pushed.pushed ? { state: 'pushed', sha: pushed.sha, unfixed } : { state: 'obsolete' };
  } finally {
    await deps.workspace.close(dir);
  }
}
