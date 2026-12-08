# Design

## Context

El motivo está en `proposal.md` (Why). Lo que condiciona el cómo:

- **Las referencias al máster están repartidas** entre las instrucciones (`AGENTS.md`,
  `docs/instructions/`), un documento fuente (`docs/pr-babysitter.md`), tres specs, la CI, dos
  subagentes y tres skills. Algunas son normativas («Aim for the grade», el DoD de `/create-spike`) y
  otras son historia: dicen de dónde salió algo («curso 04.2, 04.4», los changes archivados, las D#).
- **Tres skills tienen evals** y la regla de `AGENTS.md` pide pasarlas con la versión actual antes
  de cambiarlas o de cambiar su subagente: `/create-spike` (su DoD), `/estimate-story` (por
  `estimator`) y `/refine-story` (por `poke-holes` y por la propia skill). `/close-spike` no tiene.
- **El *ruleset* «ramas de integración» ya solo cubre `main`** (`~DEFAULT_BRANCH`, con las reglas
  `deletion`, `non_fast_forward`, `pull_request` y `required_status_checks`; comprobado el 8-dic con
  `gh api`). Las ramas de entrega no están protegidas: se pueden borrar sin tocar GitHub antes.
- **Puntas de las ramas de entrega** el 8-dic: `feature/entrega-1-JA` `599a14a`, `feature/entrega-2-JA`
  `4e7f3ee`, `final-project-JA` `6cfe62d`. Las dos primeras son antecesoras de `main`; la tercera tiene
  dos commits fuera de `main` que son copias de #207 y #214 (notas de `MOO-213`).
- **OpenSpec 1.15 no deja quitar un escenario con un requisito `MODIFIED`**: el archivado se niega.
  Por eso el requisito de la rama de entrega se quita (`REMOVED`) y lo que sigue valiendo entra como
  requisito nuevo (`ADDED`).
- **El *Purpose* de una spec no lo cambia un delta.** El de `quality-gates` nombra
  `feature/entrega-*` y se edita a mano en `openspec/specs/quality-gates/spec.md`.
- **skill-map guarda un `.sm` junto a algunos ficheros** (`prompts.sm`, `workflow.sm`, `linear.sm`,
  los de `/refine-story`…), con los hallazgos descartados de `sm check` (D126).

## Goals / Non-Goals

**Goals:**

- Que ninguna instrucción, skill, subagente, spec ni la CI pida algo del máster o nombre un fichero o
  una rama que deja de existir.
- Que lo entregado siga localizable después de borrar las ramas.

**Non-Goals:**

- Reescribir lo que cuenta historia (lista en `proposal.md`, Non-goals).
- Mejorar las skills que se tocan más allá de su puntero: el cambio en cada una es mínimo, para que
  las evals puedan compararse con la línea base.

## Decisions

### 1. Qué se quita y qué se queda: normativo frente a historia

Se quita lo que **pide o supone** el máster hoy: una regla, una obligación, un fichero que hay que
mantener, una rama a la que se apunta, un motivo que ya no vale («para la evaluación»). Se queda lo que
**cuenta de dónde salió** algo, porque sigue siendo cierto: las citas «curso 04.2» de `linear.md` §4 y
de las skills de historias, la «recomendación del curso» de `linear.md` §8, el pie del wireframe de la
«Entrega 1» en `docs/panel.md`, las D# y las notas de la ficha.

Además de lo que lista la tarea, el barrido del 8-dic añade, por la misma regla:

- `docs/pr-babysitter.md` línea 53, «Eje 3 de la evaluación», en la misma lista de motivos que la
  línea 47. Se quita ese motivo, y el de la línea 47 se queda sin la referencia al máster ni a
  `course.md`.
- `linear.md` §7, «trazabilidad pública para la evaluación»: se queda «trazabilidad pública».
- `/close-spike`, línea 17: «for the project and for the course (the D# and the `prompts.md` entry are
  material for the AI-usage axis)» se queda en «for the project».

*Alternativa descartada:* quitar toda mención al curso. Borraría el origen de prácticas que siguen en
uso y obligaría a tocar `/create-story` y `/estimate-story`, con sus evals, sin cambiar nada de lo que
hacen.

### 2. Las reglas 1 y 2 de `AGENTS.md` se quitan enteras

La regla 2 («Aim for the grade») es del máster entera. La regla 1 («Near-production product, not a
PoC») fijaba el listón para el máster: un producto casi de producción, en las horas del curso. El
usuario decidió al revisar el change (8-dic) que el rumbo ahora es un producto de producción, así que
ese listón ya no vale y la regla se quita entera. Las reglas 3 y 4 pasan a ser la 1 y la 2.

*Alternativa descartada:* dejar la regla 1 sin la frase del curso («Complete before extensive»). La
propuso el agente; el usuario la descartó porque «casi producción» ya no es el objetivo.

### 3. `quality-gates`: `REMOVED` + `ADDED`, y el *Purpose* a mano

El requisito «Las PR de las tareas van contra main y la rama de entrega es una foto de main» se quita
y entra «Las PR van contra main», con el escenario «El agente sabe a qué rama va una tarea» tal cual
(ver Context: `MODIFIED` no puede quitar el escenario de cierre). El término «rama de integración» se
queda en el resto de la spec: sigue siendo correcto, con `main` como única rama de integración, y
cambiarlo obligaría a reescribir cinco requisitos sin cambiar su comportamiento. El *Purpose* se edita
a mano en el mismo commit que el resto de la spec del repo.

### 4. `isTracked` no cambia; sus tests cambian la rama de ejemplo

La tarea pide quitar «la regla de `isTracked` para `feature/entrega-*`, con su test». No existe esa
regla: `isTracked` compara la rama base con la de la política (`main`), y los dos tests usan
`feature/entrega-2-JA` solo como ejemplo de «otra rama». Esos tests cubren el requisito de
`pr-tracking` («contra otra rama MUST NOT generar ningún aviso»), que sigue en pie. Se quedan, con una
rama de ejemplo que no nombra nada que se borre (`release/1.0`).

### 5. Evals: línea base, cambio mínimo, comparación

Para cada skill con evals (`/create-spike`, `/estimate-story`, `/refine-story`), en el mismo paso:
se pasan sus evals con la versión de `main` (línea base, en `.claude/evals/workspace/`, fuera de git),
se hace el cambio, se pasan otra vez y se compara (skill-creator, `.claude/evals/README.md`). El commit
es solo el cambio. Si una aserción cae, se para y se pregunta.

En `/refine-story` cambia también una aserción (`evals.json` línea 23: «cita secciones de
readme.md»): pasa a «cita los documentos de `docs/` que aplican». La línea base se pasa con la
aserción vieja y la comparación, con la nueva; el cambio de esa aserción se dice en la PR.

### 6. Lo entregado, en un tag; las ramas, después de integrar

El orden lo marca no perder nada:

1. Se integra la PR (la CI deja de escuchar `feature/entrega-*`).
2. Se cambian a `main` los enlaces de las épicas de Linear a `feature/entrega-1-JA`.
3. Se crea el tag anotado `lidr-final-project` en `6cfe62d` (la punta de `origin/final-project-JA`) y
   se sube.
4. Se borran las tres ramas remotas.

Los pasos 2 a 4 escriben fuera del repo (Linear y el remoto público): cada uno, con el sí del usuario
en ese momento. El tag lleva un nombre distinto al de la rama para que no haya un nombre ambiguo
mientras existen los dos. Las entregas 1 y 2 no llevan tag (decidido el 8-dic): sus commits ya están
en `main`.

### 7. D138 y D41

**D138 (nueva):** «Mood Table es un proyecto personal, independiente del máster (3-dic): sin entregas,
sin ramas de entrega ni `prompts.md`, y el arnés no trabaja para la nota. El rumbo es un producto de
producción, no uno casi de producción. Lo entregado queda en el tag `lidr-final-project`». **D41** se tacha en la parte de la rama de entrega y apunta a D138; la parte de
integrar las tareas en `main` sigue vigente. Ninguna se borra ni se renumera.

## Risks / Trade-offs

- [Una eval cae por un motivo ajeno al cambio (un modelo distinto, ruido)] → la línea base se pasa
  justo antes del cambio, con el mismo entorno; si cae, se para y se pregunta en vez de ajustar la skill
  a la eval.
- [Coste de las evals de tres skills] → se pasan solo las de las skills que se tocan, una vez antes y
  una después.
- [Un enlace externo a una rama borrada (el Typeform, una épica olvidada)] → las épicas se corrigen
  antes de borrar; para lo de fuera queda el tag, con un nombre que dice qué es.
- [Borrar una rama no se puede deshacer desde GitHub] → el tag se sube antes y se comprueba en el
  remoto; las puntas están anotadas en Context.
- [`sm check` marca hallazgos nuevos por los `.sm` que quedan desfasados] → se pasa `sm check` al
  final y se corrige o se descarta cada hallazgo (con `--full`).

## Migration Plan

Los pasos tras integrar son la decisión 6. No hay vuelta atrás para el borrado de las ramas, pero no
hace falta: su contenido está en `main` y en el tag. Si la PR se revierte, la CI vuelve a escuchar
`feature/entrega-*` sin efecto, porque esas ramas ya no existen.
