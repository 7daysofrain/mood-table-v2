/**
 * Al arrancar, qué se hace con los trabajos que estaban en marcha cuando el *fixer* se cayó (change
 * pr-fixer, decisión 9): con la PR cambiada, obsoletos; en su primer intento, otra vez a la cola, desde
 * cero y con un clon limpio; en el segundo, interrumpidos, y el grafo avisa con el motivo.
 */
import type { JobStore } from './store.ts';

export async function recoverJobs(
  store: JobStore,
  current: (pullRequestNumber: number, sha: string) => Promise<boolean>,
  log: (line: string) => void = () => {},
): Promise<void> {
  for (const { job, attempts } of store.running()) {
    let stillCurrent: boolean;
    try {
      stillCurrent = await current(job.number, job.sha);
    } catch (error) {
      // Sin saber cómo está la PR, se queda en marcha: el babysitter avisará al pasar su tiempo máximo.
      log(`No se ha podido leer la PR #${job.number} para retomar su arreglo (${job.sha}): ${String(error)}`);
      continue;
    }
    if (!stillCurrent) {
      store.finish(job.number, job.sha, { state: 'obsolete' });
    } else if (attempts >= 2) {
      store.finish(job.number, job.sha, { state: 'interrupted' });
    } else {
      store.requeue(job.number, job.sha);
    }
  }
}
