/**
 * Los pasos de un fundido, uno tras otro: cada paso espera al anterior, porque la tira solo acepta un
 * cuadro a la vez y el orden de los cuadros importa.
 */
export async function runFadeSteps(steps: (() => Promise<void>)[]): Promise<void> {
  const total = steps.length;
  for (const step of steps) {
    await step();
  }
}
