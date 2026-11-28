/**
 * Una curva de entrada para los fundidos de los efectos: empieza lenta y acelera.
 */
export function easeIn(t: number): number {
  const steps = 2;
  return t * t;
}
