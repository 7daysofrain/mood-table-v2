# Tasks

> **Organización:**
> - Una tarea de Linear, `MOO-213`, con su sección y su PR contra `main`, en la rama
>   `7daysofrain/moo-213-separar-el-proyecto-del-master-arnes`, que ya lleva este change.
> - Cada paso es un commit con `Refs MOO-213`, y la PR lleva `Fixes MOO-213`.
> - Primero se quitan las referencias y después se borran los ficheros, para que ningún commit deje un
>   enlace roto a algo que todavía existe en otro sitio.
> - Antes de dar la sección por terminada: `pnpm lint`, `pnpm typecheck`, `pnpm test` y
>   `pnpm test:e2e` en verde.

## 1. MOO-213 · infra

- [x] 1.1 Las decisiones, en `docs/idea-mood-table.md` §10: D137 (`design.md` decisión 7), con lo
  descartado; D41 tachada en la parte de la rama de entrega, con «Obsoleto (8-dic): ver D137». Ninguna
  se borra ni se renumera.

  Verificar: D137 cita `MOO-213` y este change; D41 sigue con su número y su texto, tachado.
- [x] 1.2 Sin ramas de entrega en la CI ni en `quality-gates`: `feature/entrega-*` fuera de los
  disparadores de `.github/workflows/ci.yml`, y el *Purpose* de `openspec/specs/quality-gates/spec.md`
  editado a mano (`main` es la única rama de integración; `design.md` decisión 3). El requisito lo
  cambia el delta al archivar.

  Verificar: `git grep -n "entrega-" -- .github openspec/specs` no encuentra nada fuera del requisito
  que quita el delta; la CI de la PR se dispara igual.
- [x] 1.3 La rama de ejemplo de los tests de `isTracked` (`packages/pr-babysitter/src/core/pull-request.test.ts`)
  pasa de `feature/entrega-2-JA` a `release/1.0`; `isTracked` no cambia (`design.md` decisión 4).

  Verificar: `pnpm test` en verde, con los dos tests de «otra rama».
- [x] 1.4 `AGENTS.md` sin el máster: la última frase de la cabecera, las reglas 1 y 2 enteras
  (`design.md` decisión 2; la 3 y la 4 pasan a ser la 1 y la 2), la fila de `course.md` del
  índice, «Record AI usage» y «Current delivery» de «Where the work stands» (se queda que las PR van
  contra `main`, con `linear.md` §7). Los borradores de Cowork pasan «to `docs/` once validated», no al
  README.

  Verificar: `grep -n -i -E "master|course|grade|prompts|PoC|README once" AGENTS.md` no encuentra nada.
- [x] 1.5 `docs/instructions/workflow.md`: la línea 4 sin la pirámide del máster (se queda la cadena
  PRD → Épica → Historia → Tarea), y la fila **README** de la tabla del §3 deja de guardar «Diseño del
  sistema y lo que exige la entrega del máster»: el diseño pasa a una fila de los documentos de
  `docs/` (`arquitectura.md`, `modelo-de-datos.md`, `api.md`, `panel.md`, `instalacion.md`) y el README
  queda como entrada al repo.

  Verificar: `grep -n -i -E "máster|entrega del" docs/instructions/workflow.md` no encuentra nada; los
  enlaces de la tabla llevan a ficheros que existen.
- [x] 1.6 `docs/instructions/linear.md` §7: fuera «Rama de entrega como foto»; el *ruleset* «ramas de
  integración» cubre solo `main` (como está en GitHub); los *linkbacks* dan «trazabilidad pública», sin
  «para la evaluación» (`design.md` decisión 1).

  Verificar: `grep -n -E "entrega|Typeform|evaluación|course.md" docs/instructions/linear.md` no
  encuentra nada.
- [x] 1.7 `docs/pr-babysitter.md`: el motivo 1 (línea 47) sin el máster ni `course.md`; fuera el motivo
  «Eje 3 de la evaluación» (línea 53); fuera las líneas de la Entrega 3 (136-137 y 179) y la de las PR
  de entrega (153). Si algo cita los motivos por su número, se ajusta en el mismo commit.

  Verificar: `grep -n -i -E "máster|entrega|evaluación|prompts|course" docs/pr-babysitter.md` no
  encuentra nada.
- [x] 1.8 `/close-spike` (`SKILL.md`, sin evals): la línea 17 sin el curso ni `prompts.md` (`design.md`
  decisión 1); el paso 5 cambia «`readme.md`, only if the verdict changes the system's design» por los
  documentos de `docs/` que describen el diseño, y pierde la entrada de `prompts.md`; el paso 6, en el
  diff esperado, igual (docs y los documentos de diseño que cambien).

  Verificar: `grep -n -E "prompts|course|readme" .claude/skills/close-spike/SKILL.md` no encuentra
  nada.
- [x] 1.9 `/create-spike`: el DoD (`assets/dod.md`, línea 8) registra los hallazgos en la ficha, sin
  «y en `prompts.md` si la IA intervino». Antes del cambio, sus evals con la versión de `main`
  (línea base); después, otra vez, y se comparan (`design.md` decisión 5).

  Verificar: ninguna aserción que pasaba en la línea base falla después; el resultado, en la PR.
- [x] 1.10 Subagente `estimator` (`.claude/agents/estimator.md`): lee `docs/arquitectura.md` y
  `docs/modelo-de-datos.md` en vez de `readme.md` §2-§3; se cae el aviso de que el resto del README
  guarda estimaciones y `prompts.md` de lo que no lee. Antes y después, las evals de `/estimate-story`.

  Verificar: ninguna aserción que pasaba en la línea base falla después, «El estimator juega a
  ciegas» incluida; el resultado, en la PR.
- [x] 1.11 Subagente `poke-holes` y `/refine-story`: `poke-holes` lee `docs/panel.md` y
  `docs/instalacion.md` en vez de `readme.md` §1.3-§1.4, y no lee `docs/arquitectura.md` ni
  `docs/modelo-de-datos.md` (antes §2-§3); su «origin» cita una sección del documento fuente o de esos
  documentos. `/refine-story`: el contexto técnico cita los documentos de `docs/` que aplican
  (`SKILL.md` línea 94 y `assets/refinement.md` línea 17), el DoD *Feature* pide actualizar esos
  documentos (`assets/dod.md` línea 17) y la aserción de `evals/evals.json` línea 23 cambia igual.
  Antes y después, las evals de `/refine-story` (`design.md` decisión 5, con la aserción vieja en la
  línea base).

  Verificar: ninguna aserción que pasaba en la línea base falla después; el resultado y el cambio de la
  aserción, en la PR.
- [x] 1.12 `.claude/evals/README.md`: el párrafo de la línea 104 deja de decir que `readme.md` §5-§6
  guarda la estimación de `MOO-14`; quedan `evals.json` y las ejecuciones de `workspace/`.

  Verificar: `grep -n "readme" .claude/evals/README.md` no encuentra nada.
- [x] 1.13 Se borran `docs/instructions/course.md`, `prompts.md` y `prompts.sm`.

  Verificar: `git grep -n -E "course\.md|prompts\.(md|sm)" -- . ':!openspec/changes/archive' ':!docs/spikes'
  ':!docs/idea-mood-table.md'` solo encuentra este change y el fixture `pull-88.json`.
- [ ] 1.14 skill-map al día: `pnpm exec sm check` sin errores; cada hallazgo nuevo se corrige o se
  descarta con su motivo (`--full`), y los `.sm` que cambien van en este commit. Si no cambia ninguno,
  no hay commit.

  Verificar: `pnpm exec sm check` termina sin errores.
- [ ] 1.15 La PR: `pnpm lint`, `pnpm typecheck`, `pnpm test` y `pnpm test:e2e` en verde; la descripción
  lleva `Fixes MOO-213`, el resultado de las tres evals y el cambio de la aserción de `/refine-story`.

  Verificar: las comprobaciones de la PR en verde y Codex sin hallazgos abiertos.

## Workflow follow-up

Tras integrar la PR, sin commit, en este orden y cada uno con el sí del usuario en ese momento
(`design.md` decisión 6):

- Cambiar a `main` los enlaces de las épicas de Linear que apuntan a `feature/entrega-1-JA` (al menos
  `MOO-5`; se buscan todas antes).
- Crear el tag anotado `lidr-final-project` en `6cfe62d` (la punta de `origin/final-project-JA`) y
  subirlo; comprobar con `git ls-remote --tags origin` que está.
- Borrar las ramas remotas `feature/entrega-1-JA`, `feature/entrega-2-JA` y `final-project-JA`.
- `/opsx:verify` y `/opsx:archive` en la rama `…-archivar-change`.
