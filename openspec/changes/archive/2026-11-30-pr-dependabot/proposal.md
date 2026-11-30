# Proposal

> **Origen:** historia [`MOO-200`](https://linear.app/7daysofrain/issue/MOO-200/seguir-y-arreglar-las-pr-de-dependabot-como-las-del-mantenedor)
> · Seguir y arreglar las PR de Dependabot como las del mantenedor · épica **PB** (`MOO-67`, BH1, BH3 y
> BH5) · expectativas **BE1**, **BE6**, **BE9**, **BE10** y **BE12** (`docs/pr-babysitter.md` §3).
> Matiza D132 y sale del *spike* `MOO-191`. Tareas: `MOO-202` (seguir las PR de Dependabot, pedir su
> revisión y triarlas, `infra`), `MOO-203` (arreglar sus hallazgos reales, `infra`) y `MOO-204`
> (arreglar juntas las comprobaciones que rompe una misma causa, `infra`), que sale de la prueba a mano
> de `MOO-203`.

## Why

Las PR de Dependabot llegan cada semana y hoy el sistema no las mira: `pr-tracking` sigue solo las PR
del mantenedor. Codex no las revisa solo (BA2, refutado en `MOO-191`), así que el mantenedor tiene
que pedir `@codex review`, leer los fallos y escribir el arreglo a mano. Pasa de verdad: la #216 rompe
`lint`, `typecheck` y `test` en `decision-model.ts` con el commit de Dependabot.

El sistema ya sabe hacer todo eso con las PR del mantenedor (BH1-BH5). D132 dejó el arreglo de estas
PR para una historia aparte porque un commit ajeno hace que Dependabot deje de hacerles rebase. Al
crear la historia, el mantenedor lo aceptó: se arreglan en su propia rama, como las suyas, y los
conflictos con `main` los resuelve él, como en sus PR.

La prueba a mano de `MOO-203` con la #216 mostró que no basta: la actualización rompe `lint`,
`typecheck` y `test` por una sola causa, el *fixer* arregla hallazgo a hallazgo y exige las tres en
verde antes de cada commit, y ningún commit pasa. Además, `test`, que falló dos veces, no entraba en el
arreglo.

## What Changes

- **El sistema sigue también las PR de Dependabot contra `main`.** Las identifica por su autor,
  `dependabot[bot]`, y las sigue igual que las del mantenedor: comprobaciones, revisión, triaje,
  arreglo, estado final, `babysitter:stop` y el arranque con las PR ya abiertas.
- **Sus avisos van al issue buzón.** No tienen tarea de Linear enlazada, así que ya caen ahí por la
  regla actual de `pr-tracking`: no hace falta cambiarla.
- **Pide la revisión en cada push en verde, como en las del mantenedor.** Codex no las revisa solo
  (BA2), así que sin esta petición ninguna llegaría a *lista para integrar*.
- **La descripción de una PR de Dependabot no entra en el triaje ni en el arreglo.** Son notas de
  versión de terceros (BE6). En su lugar, el sistema pone un texto propio que dice el alcance de la PR:
  la actualización de dependencias y adaptar el código del repo a ella (`docs/pr-babysitter.md` §5.1).
- **Se arreglan sus hallazgos reales en su rama**, con las mismas reglas que en las del mantenedor:
  un commit por hallazgo, `lint`, `typecheck` y `test` antes del push, vueltas y tope de gasto.
  Adaptar el código del repo a la API nueva de una dependencia cae dentro del alcance de la PR.
- **Las comprobaciones de un push se arreglan juntas**, en un trabajo del agente y un commit, también
  en las PR del mantenedor. Entra una relanzable que ha fallado dos veces si falla junto a otra
  comprobación real y el *fixer* la pasa antes del commit (`test`). Las incidencias de SonarQube y los
  hilos del revisor siguen yendo de uno en uno.
- **Se quita el requisito «Las PR de Dependabot no se arreglan»** de `pr-fix`.
- **D# nuevas:** D133, que matiza D132 (arreglar en la rama de Dependabot, asumiendo que deja de
  hacerle rebase), D134 (el alcance fijo en vez de la descripción, conservando el título) y D135 (las
  comprobaciones juntas, que matiza las decisiones 6 y 11 de `pr-fixer`).
  **BQ10** nueva en `docs/pr-babysitter.md` §7, y BQ3 y §5.1 actualizadas.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `pr-tracking`:
  - qué PR sigue: las del mantenedor y las de Dependabot contra `main`;
  - al arrancar, también las de Dependabot ya abiertas.
- `pr-triage`:
  - el alcance de una PR de Dependabot lo pone el sistema, no su descripción.
- `pr-fix`:
  - se quita «Las PR de Dependabot no se arreglan»;
  - nuevo: el arreglo de una PR de Dependabot no lee su descripción, y adaptar el código del repo a la
    dependencia actualizada cae dentro de su alcance;
  - las comprobaciones de un push se arreglan juntas, en un commit que las cita todas, y una relanzable
    que ha fallado dos veces entra con otra comprobación real.

## Non-goals

Tomados de la historia `MOO-200`:

- **Pedirle a Dependabot que rehaga la PR o le haga rebase:** se asume que deja de mantenerla (D133).
- **Abrir una PR propia del sistema** con la actualización y el arreglo.
- **PR de otras personas o de forks** (`docs/pr-babysitter.md` §5.3).
- **Integrarlas** (BE2).
- **Arreglar cambiando la configuración de Dependabot:** sacar una dependencia del grupo, fijarle la
  versión o tocar el `cooldown` en `.github/dependabot.yml`.
- **Resolver conflictos con `main`:** tras el arreglo, Dependabot ya no hace rebase, así que los
  resuelve el mantenedor, como en sus PR.
- **Avisar de que un arreglo se perdió al rehacer la rama:** tras el arreglo, Dependabot solo la
  rehace si el mantenedor lo pide (`@dependabot recreate`). El push nuevo se tría y se arregla como
  cualquier otro.

Fuera también, decidido al escribir el change:

- **Seguir PR de otros bots** (p. ej. `github-actions[bot]`): solo Dependabot.
- **Leer el diff de la actualización** para describir el alcance: el texto del sistema es fijo.

## Impact

- **Código** (`packages/pr-babysitter`):
  - `src/core/pull-request.ts`: `isTracked` y la política, con Dependabot.
  - `src/core/graph.ts`: el contexto de la PR que va al triaje y al arreglo.
  - `src/core/decision.ts`: una regla temporal que no arregla las PR de Dependabot, solo entre
    `MOO-202` y `MOO-203`; y qué comprobaciones son arreglables en un push (`MOO-204`).
  - `src/fixer/job.ts` y `src/fixer/prompt.ts`: las comprobaciones en un trabajo del agente y un
    commit (`MOO-204`).
  - `src/main.ts`: el mensaje de arranque.
  - Tests de esos módulos y de `src/fixer/prompt.ts`.
- **Infraestructura:** ninguna. El contenedor se reconstruye desde `main` tras cada tarea.
- **Al desplegar `MOO-202`**, el sistema empieza a seguir las PR de Dependabot abiertas (hoy, la #216 y
  la #108), con un aviso de cada una en el issue buzón.
- **Coste:** el de las revisiones de Codex y el del triaje y el arreglo de una PR más por semana,
  dentro de los topes por PR que ya hay.
- **Documentación:**
  - `docs/idea-mood-table.md` §10: D133, D134, D135 y una nota en D132;
  - `docs/pr-babysitter.md`: BQ3, BQ10 y §5.1;
  - README §1.5 y el README del paquete;
  - `prompts.md`.
- **Tests E2E:** ninguno. Vitest con fixtures; la prueba de punta a punta, a mano, con una PR de
  Dependabot real, leyendo su traza en LangSmith (`tasks.md`).
