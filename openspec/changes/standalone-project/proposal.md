# Proposal

> **Origen:** tarea [`MOO-213`](https://linear.app/7daysofrain/issue/MOO-213/separar-el-proyecto-del-master-arnes-promptsmd-y-ramas-de-entrega)
> · Separar el proyecto del máster: arnés, `prompts.md` y ramas de entrega · épica técnica
> **EN · Base técnica (enablers)** (`MOO-27`) · área `infra`. Es la segunda de las dos tareas que
> separan Mood Table del máster; la primera, `MOO-211` (README corto y sus secciones en `docs/`), ya
> está integrada (#241). Los escenarios se trazan contra la descripción de la tarea.

## Why

El 3 de diciembre de 2026, tras recibir la corrección de la entrega final, el usuario decidió que «a
partir de hoy es un proyecto personal independiente del master». El arnés sigue mandando trabajar para
la nota (`AGENTS.md`, regla 2), registrar el uso de la IA en `prompts.md` y mantener ramas de entrega
que ya no reciben nada, y una spec (`quality-gates`) exige esas ramas. Además, tras `MOO-211`, varios
subagentes y skills siguen apuntando a secciones del README que ya no existen.

## What Changes

- **El arnés deja de hablar del máster.** `AGENTS.md` pierde la cabecera de proyecto final, la regla
  las reglas 1 («Near-production product, not a PoC») y 2 («Aim for the grade»), «Record AI usage», la fila de `course.md` y
  «Current delivery». `workflow.md`, `linear.md` §7 y `docs/pr-babysitter.md` pierden lo que se refiere
  al máster, a las entregas y a su evaluación.
- **Se borran `docs/instructions/course.md`, `prompts.md` y `prompts.sm`.** Lo que dicen queda en el
  historial de git y en el tag `lidr-final-project`. `/close-spike` y el DoD de `/create-spike` dejan
  de pedir una entrada en `prompts.md`.
- **Las ramas de entrega desaparecen.** `quality-gates` deja una sola rama de integración, `main`: el
  requisito «Las PR de las tareas van contra main y la rama de entrega es una foto de main» deja su
  sitio a «Las PR van contra main», sin el escenario de cierre de entrega. La CI deja de dispararse en
  `feature/entrega-*`. El *ruleset* «ramas de integración» ya solo cubre `main` (comprobado el 8-dic):
  solo cambia `linear.md` §7, que dice lo contrario. Tras integrar, se crea el tag
  anotado `lidr-final-project` en el último commit de `final-project-JA` y se borran las tres ramas
  (`feature/entrega-1-JA`, `feature/entrega-2-JA`, `final-project-JA`).
- **Los punteros al README viejo pasan a `docs/`.** El subagente `estimator` lee
  `docs/arquitectura.md` y `docs/modelo-de-datos.md`; `poke-holes`, `docs/panel.md` y
  `docs/instalacion.md`. `/refine-story` cita en el contexto técnico los documentos de `docs/` que
  aplican, y su DoD pide actualizar esos documentos, no el README. `/close-spike`,
  `.claude/evals/README.md`, `AGENTS.md` (borradores de Cowork) y la tabla de fuentes de verdad de
  `workflow.md` §3 se ajustan igual.
- **Las épicas de Linear que enlazan al PRD de `feature/entrega-1-JA` pasan a enlazar a `main`**, antes
  de borrar la rama.
- **D# nueva:** D138, «Mood Table es un proyecto personal, sin entregas». D41 queda tachada en la
  parte de la rama de entrega, con un puntero a D138; nada se borra ni se renumera.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `quality-gates`: se quita el requisito de la rama de entrega, con su escenario de cierre, y se añade
  «Las PR van contra main» con el escenario que seguía valiendo. Su *Purpose* deja de nombrar
  `feature/entrega-*`.
- `instrument-control`: la traza del requisito del OpenAPI deja de citar `course.md` (se borra). El
  comportamiento no cambia.
- `pr-tracking`: la traza del requisito de qué PR se siguen deja de citar las PR de entrega como
  non-goal. El comportamiento no cambia: una PR contra otra rama que no sea `main` sigue sin avisos.

## Non-goals

- **No se reescribe la historia:** los changes archivados, los documentos de `docs/spikes/`, las D#
  (salvo la marca en D41) y las notas de la ficha que nombran `prompts.md` se quedan como están. Lo
  mismo las citas al curso como origen de una práctica (p. ej. «curso 04.2, 04.4» en `linear.md` §4 o
  en `/estimate-story`), que siguen siendo ciertas.
- **No se cambia el comportamiento del PR Babysitter.** `isTracked` no tiene una regla propia para
  `feature/entrega-*`: sigue solo las PR contra `main`. Sus tests se quedan; solo cambia la rama de
  ejemplo, que deja de nombrar una rama que se borra.
- **No se tocan los *fixtures* de las evals** (`.claude/evals/linear/*.json`, `pull-88.json`): son
  fotos de lo que había.
- Ni el README (ya lo hizo `MOO-211`) ni la licencia y la documentación de proyecto abierto
  (`MOO-214`).

## Impact

- **Documentación y arnés:** `AGENTS.md`, `docs/instructions/{workflow,linear}.md`,
  `docs/pr-babysitter.md`, `docs/idea-mood-table.md` (D138 y D41), `.claude/agents/{estimator,poke-holes}.md`,
  `.claude/skills/{close-spike,create-spike,refine-story}/`, `.claude/evals/README.md` y los ficheros
  `.sm` de skill-map que les corresponden.
- **Specs:** `quality-gates`, `instrument-control` y `pr-tracking` (solo trazas en las dos últimas).
- **CI:** `.github/workflows/ci.yml`. El *ruleset* de GitHub no cambia.
- **Código:** solo `packages/pr-babysitter/src/core/pull-request.test.ts` (la rama de ejemplo).
- **Evals:** antes de tocarlas, las de `/create-spike`, `/estimate-story` (por `estimator`) y
  `/refine-story` (por `poke-holes` y la propia skill) se pasan con la versión actual.
- **Repo remoto (con el sí del usuario en ese momento):** un tag nuevo y tres ramas borradas.
- **Linear:** las épicas con enlaces a `feature/entrega-1-JA`.
