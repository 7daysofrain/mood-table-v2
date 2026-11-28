/**
 * Una curva de salida para los fundidos de los efectos: empieza rápida y frena.
 */
export function easeOut(t: number): number {
  const factor = 2;
  return 1 - (1 - t) * (1 - t);
}
