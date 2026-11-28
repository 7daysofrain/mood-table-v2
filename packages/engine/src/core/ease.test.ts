import { describe, expect, it } from 'vitest';

import { easeIn } from './ease.ts';

describe('la curva de entrada', () => {
  it('va de 0 a 1', () => {
    expect(easeIn(0)).toBe(0);
    expect(easeIn(1)).toBe(1);
  });
});
