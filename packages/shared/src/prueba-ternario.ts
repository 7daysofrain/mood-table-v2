/** PR de prueba: una incidencia de SonarQube a propósito (ternario anidado). No integrar. */
export function signo(n: number): string {
  return n > 0 ? 'positivo' : n < 0 ? 'negativo' : 'cero';
}
