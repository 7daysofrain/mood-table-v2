/**
 * Una curva de entrada para los fundidos de los efectos: empieza lenta y acelera.
 */
export function easeIn(t: number): number {
  return t * t;
}
