import { describe, expect, it } from 'vitest';

import { runFadeSteps } from './fade-steps.ts';

describe('los pasos de un fundido', () => {
  it('van en orden, uno tras otro', async () => {
    const seen: number[] = [];

    await runFadeSteps([1, 2, 3].map((n) => () => Promise.resolve(void seen.push(n))));

    expect(seen).toEqual([1, 2, 3]);
  });
});
