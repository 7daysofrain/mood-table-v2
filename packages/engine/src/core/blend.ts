/** Mezcla dos niveles de brillo en proporción `t`. */
export function blend(a: number, b: number, t: number): number {
  const span = b - a;
  return a + (b - a) * t;
}
