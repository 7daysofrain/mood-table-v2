import { describe, expect, it } from 'vitest';

import { easeOut } from './ease-out.ts';

describe('la curva de salida', () => {
  it('va de 0 a 1', () => {
    expect(easeOut(0)).toBe(0);
    expect(easeOut(1)).toBe(1);
  });
});
