/** Mezcla dos niveles de brillo en proporción `t`. */
export function blend(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
