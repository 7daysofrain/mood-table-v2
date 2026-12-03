import { defineConfig } from 'vitest/config';

/**
 * Un único runner para todo el repositorio (`docs/arquitectura.md` §6): cada paquete es un proyecto de Vitest y
 * la cobertura sale en un único `coverage/lcov.info`, el que lee SonarQube.
 */
export default defineConfig({
  test: {
    projects: ['packages/*', 'tooling'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      reportsDirectory: 'coverage',
      include: [
        'packages/*/src/**/*.{ts,tsx}',
        '.claude/hooks/**/*.ts',
        'tooling/ci/**/*.ts',
        'tooling/dev/**/*.ts',
      ],
      // Mantener igual que `sonar.coverage.exclusions` en sonar-project.properties.
      exclude: [
        // Raíces de composición: montan piezas, sin lógica propia (design.md §5).
        'packages/engine/src/main.ts',
        // Entrada de `pnpm openapi`: escribe el fichero; la lógica está en `openapi.ts`.
        'packages/engine/src/write-openapi.ts',
        'packages/panel/src/main.tsx',
        'packages/pr-babysitter/src/main.ts',
        'packages/pr-babysitter/src/fixer/main.ts',
        // Grafo para LangGraph Studio: monta el núcleo con un aviso al log (MOO-87).
        'packages/pr-babysitter/src/studio.ts',
        // Entrada del hook validate-ac: lee stdin y sale con su código; la lógica está en su módulo.
        '.claude/hooks/validate-ac.ts',
        // E/S real de los adaptadores de hardware: se prueba a mano (`docs/arquitectura.md` §6).
        '**/*.hardware.ts',
        // El worker que escribe el estado: solo conecta mensajes; su lógica está en el adaptador (D105).
        'packages/engine/src/adapters/sqlite-writer.worker.ts',
        // E/S de la comprobación de incidencias de Sonar; su lógica está en `sonar-issues.ts`.
        'tooling/ci/check-sonar-issues.ts',
        // Entrada de `pnpm dev`: resuelve la raíz y avisa; la lógica está en `local-config.ts`.
        'tooling/dev/prepare-local-config.ts',
      ],
    },
  },
});
