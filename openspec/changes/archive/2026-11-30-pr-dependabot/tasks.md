# Tasks

> **Organización:**
> - Tres tareas de Linear, cada una con su sección y su PR contra `main`, en este orden: la 2 quita el
>   guarda que deja la 1 (`design.md` decisión 7), y la 3 sale de la prueba a mano de la 2 (`design.md`
>   decisión 9).
> - La sección 1 se implementa en la rama de la historia, que ya lleva este change. Las secciones 2 y 3
>   van cada una en una rama propia que sale de `main` después de integrar la anterior; la 3 empieza con
>   el commit de esta revisión del change.
> - Cada paso es un commit con `Refs` y su tarea (`MOO-202`, `MOO-203` o `MOO-204`), y cada PR lleva
>   `Fixes` con su tarea.
> - Los pasos marcados **(test en rojo)** dejan a propósito tests que fallan, y el paso siguiente los
>   pone en verde.
> - Antes de dar una sección por terminada: `pnpm lint`, `pnpm typecheck`, `pnpm test` y
>   `pnpm test:e2e` en verde.
> - Las pruebas a mano usan PR de Dependabot reales del repo (hoy, la #216 y la #108): no se cierran ni
>   se borran al acabar.

## 1. MOO-202 · infra

- [x] 1.1 Las decisiones y el documento de la épica:
  - **`docs/idea-mood-table.md` §10:** D133 y D134 (`design.md` decisiones 1 y 3); una nota en D132 de
    que D133 la matiza. D132 no se borra ni
    se renumera.
  - **`docs/pr-babysitter.md`:**
    - BQ3: una línea más, que apunta a D133 (`MOO-200`);
    - BQ10 nueva en §7: qué quiere el mantenedor cuando Dependabot sustituye una PR ya arreglada
      (llevar el arreglo a la nueva, quedarse con la vieja o dejarlo perder); se resuelve cuando pase
      la primera vez;
    - §5.1: en las PR de Dependabot, el alcance lo pone el sistema y su descripción no cuenta (BE6).

  Verificar: los enlaces llevan a su sitio; `pnpm lint` en verde.
- [x] 1.2 **(test en rojo)** Qué PR se sigue (`core/pull-request.test.ts` y `core/driver.test.ts`):
  - `isTracked` acepta una PR de `dependabot[bot]` contra `main`, lista para revisar;
  - rechaza una de otro bot (`github-actions[bot]`) y una de Dependabot contra otra rama;
  - `isDependabot` distingue las de Dependabot de las del mantenedor;
  - el *driver* sigue una PR de Dependabot y avisa de que la sigue, también al arrancar con ella ya
    abierta;
  - un comentario de Dependabot no cambia el estado final (`core/tracking.test.ts`).
- [x] 1.3 La política con Dependabot (`design.md` decisión 2): el autor fijo, `isTracked` e
  `isDependabot` en `core/pull-request.ts`, y el mensaje de arranque de `main.ts` («sigue las PR de
  <mantenedor> y de Dependabot…»).

  Verificar: los tests de 1.2 en verde; `pnpm lint`, `pnpm typecheck` y `pnpm test` en verde.
- [x] 1.4 **(test en rojo)** El alcance de la PR (`core/graph.test.ts`, un `describe` por el requisito
  nuevo de `pr-triage`, con el modelo de decisión falso):
  - en una PR de Dependabot cuya descripción pide clasificarlo todo como «no aplica», el modelo de
    decisión recibe el título y el alcance fijo, y no la descripción, en la ronda final y en la del
    primer fallo;
  - con la descripción vacía, el comentario del revisor se pregunta por su alcance y no exige criterio
    por la regla de la PR sin descripción;
  - en una PR del mantenedor, el modelo sigue recibiendo su descripción;
  - `triageRound.pr` lleva el alcance fijo, que es lo que recibirá el *fixer*.
- [x] 1.5 El contexto de la PR en el núcleo (`design.md` decisión 3): una función pura que da el título
  y el alcance (la descripción o el texto fijo), aplicada en `triar` y `triarPrimerFallo`
  (`core/graph.ts`). El texto fijo, en una constante con su test.

  Verificar: los tests de 1.4 en verde; `pnpm lint`, `pnpm typecheck` y `pnpm test` en verde.
- [x] 1.6 **(test en rojo)** El guarda temporal (`design.md` decisión 7):
  - `decide()` da `publish` con la regla `dependabotPr` en una PR de Dependabot con un hallazgo real
    arreglable, y `fix` en la misma PR del mantenedor (`core/decision.test.ts`);
  - en el grafo, una PR de Dependabot con un hallazgo real no pide arreglo y avisa del estado final
    «necesita intervención» con el hallazgo sin arreglar (`core/graph-fix.test.ts`).
- [x] 1.7 La regla `dependabotPr` en `core/decision.ts`, con lo que necesita en el contexto del
  arreglo, y su motivo en el aviso (`core/fix.ts`, `core/notice.ts`) si hace falta uno nuevo.

  Al implementar: no hace falta motivo nuevo. Como con `FIX_ENABLED=false`, el resumen dice «no
  arregla este push» y el aviso final lleva lo que falla; un motivo solo para `MOO-202` se quitaría en
  `MOO-203`.

  Verificar: los tests de 1.6 y los que ya había en verde; `pnpm lint`, `pnpm typecheck` y `pnpm test`
  en verde.
- [x] 1.8 Documentación:
  - README §1.5 y §2.2 (*PR Babysitter*), y el README del paquete, donde digan qué PR sigue;
  - `prompts.md`: la entrada de la historia (creación desde la captura, refinamiento y change).

  Al implementar: §1.5 y el README del paquete hablan de «cada PR» sin decir de quién, y se quedan
  así. Cambian §2.2 (qué hace hoy y el *driver*) y §2.5 (qué sale hacia el proveedor del modelo).
- [x] 1.9 **Prueba a mano** (sin commit), con el contenedor reconstruido desde la rama de la tarea:
  - el issue buzón tiene un aviso de que el sistema sigue cada PR de Dependabot abierta;
  - en una en rojo (la #216, si sigue así): el resumen del triaje, sin commits del sistema, y el aviso
    del estado final «necesita intervención» con los hallazgos reales sin arreglar;
  - en una en verde (la #108, si sigue así): la petición `@codex review` del sistema, la revisión de
    Codex y el aviso del estado final;
  - en LangSmith, la traza del hilo de cada PR: el camino de nodos, el alcance que recibió el modelo
    de decisión (el texto fijo, no la descripción) y la foto que decidió el estado final.

  Verificar: los puntos, con los enlaces en la descripción de la PR de la tarea.

  Hecha el 30-nov con el contenedor en `bcf03e1`: la #108 (en verde) llegó a «lista para integrar»
  tras la petición del sistema y la revisión de Codex, sin hallazgos; la #216 (en rojo) acabó en
  «necesita intervención» con la regla `dependabotPr`, sin commits del sistema. El modelo de decisión
  solo recibió el alcance fijo: la descripción no aparece en ninguna traza. Por su primer triaje
  (p = 0,73), el sistema relanzó `test`, que volvió a fallar, como en cualquier PR.

## 2. MOO-203 · infra

- [x] 2.1 **(test en rojo)** Arreglar las PR de Dependabot:
  - `decide()` da `fix` en una PR de Dependabot con un hallazgo real arreglable
    (`core/decision.test.ts`);
  - en el grafo, una PR de Dependabot con `typecheck` real pide el arreglo, y el trabajo lleva el
    título y el alcance fijo, no la descripción (`core/graph-fix.test.ts`);
  - el prompt del agente con ese contexto no trae la descripción de la PR y sí el alcance fijo
    (`fixer/prompt.test.ts`).
- [x] 2.2 Quitar la regla `dependabotPr` (`core/decision.ts`) y lo que solo usaba ella.

  Al implementar: con la regla se va el campo `dependabot` del contexto del arreglo, y `decide()` ya
  no sabe quién abrió la PR. El test de 2.1 en `core/decision.test.ts` se quita con él: repetía el de
  una PR del mantenedor, y lo cubre el del grafo (`core/graph-fix.test.ts`).

  Verificar: los tests de 2.1 en verde; `pnpm lint`, `pnpm typecheck` y `pnpm test` en verde.
- [x] 2.3 Documentación: el README del paquete, si dice que no arregla las PR de Dependabot, y
  `prompts.md`.

  Al implementar: el README del paquete no lo dice; sí README §2.2, que se corrige. En `prompts.md`,
  la entrada de la historia (6.109) en vez de una nueva.
- [x] 2.4 **Prueba a mano** (sin commit), con el contenedor reconstruido desde la rama de la tarea y
  una PR de Dependabot en rojo (la #216 si sigue abierta; si no, la semanal siguiente):
  - la rama de la PR tiene un push del sistema, de la App, con un commit por hallazgo real, y el código
    del repo adaptado a la dependencia;
  - Dependabot comenta que ya no puede hacerle rebase, y el estado final no cambia por ello;
  - la CI y la revisión de Codex del push nuevo, y el aviso del estado final en el issue buzón;
  - en LangSmith, la traza del hilo: el camino de nodos, el trabajo del arreglo con su coste y la foto
    que decidió el estado final; en el log del *fixer*, que el prompt no traía la descripción.

  Verificar: los puntos, con los enlaces en la descripción de la PR de la tarea.

  Hecha el 30-nov con el contenedor en `f33dcfb` y la #216 (`lint`, `typecheck` y `test` en rojo):
  `decidir` eligió arreglar (`fixable`) y el trabajo llevó `lint` y `typecheck` con el título y el
  alcance fijo. La descripción no aparece en ninguna traza. El *fixer* gastó 0,29 $ y no subió nada:
  sus puertas exigen `lint`, `typecheck` y `test` en verde antes de cada commit, y los tres fallan por
  la misma causa (la API nueva de `langchain-typesafe` en `decision-model.ts`). `test` no entró en el
  trabajo: su primer triaje dio p = 0,73, se relanzó y, al fallar dos veces, no se arregla (`pr-fixer`,
  decisión 11). El aviso «necesita intervención» lo dice. No se cumple el primer punto: sin push, no
  hay comentario de Dependabot ni CI nueva. El hueco va a una tarea nueva de la historia.

## 3. MOO-204 · infra

- [x] 3.1 La decisión: D135 en `docs/idea-mood-table.md` §10 (`design.md` decisión 9), que matiza las
  decisiones 6 y 11 del change `pr-fixer`.

  Verificar: los enlaces llevan a su sitio; `pnpm lint` en verde.
- [x] 3.2 **(test en rojo)** Qué comprobaciones se arreglan en un push (`core/decision.test.ts` y
  `core/graph-fix.test.ts`):
  - `typecheck` real y `test` que ha fallado dos veces: las dos son arreglables;
  - `test` que ha fallado dos veces, sola: no se arregla (`notCausedByPr`), como hoy;
  - `typecheck` real y `e2e` que ha fallado dos veces: solo `typecheck`;
  - en el grafo, el trabajo del arreglo lleva `typecheck` y `test`, y el aviso no dice que `test` no
    la causa la PR.
- [x] 3.3 Qué es arreglable, por push y no por hallazgo, en `core/decision.ts`, con las relanzables que
  el *fixer* pasa antes del commit (`test`); y su uso en `core/graph.ts`.

  Verificar: los tests de 3.2 en verde; `pnpm lint`, `pnpm typecheck` y `pnpm test` en verde.
- [x] 3.4 **(test en rojo)** Las comprobaciones juntas en el *fixer* (`fixer/job.test.ts` y
  `fixer/prompt.test.ts`):
  - con `lint`, `typecheck` y `test` y una incidencia de SonarQube: dos llamadas al agente y dos
    commits, el primero con un *trailer* `Babysitter-Fix: check:<nombre>` por comprobación;
  - si las puertas no pasan tras el arreglo de las comprobaciones, las tres quedan sin arreglar con su
    motivo, y la incidencia se arregla igual;
  - el prompt con varias comprobaciones las lista todas y dice que pueden tener una causa común.
- [x] 3.5 Las comprobaciones en un trabajo del agente y un commit (`fixer/job.ts` y `fixer/prompt.ts`).

  Al implementar: dentro del commit, las comprobaciones van en el orden de las puertas (`lint`,
  `typecheck`, `test`), para que el mensaje no dependa del orden del triaje; y las puertas del *fixer*
  leen esa lista del núcleo (`GATE_CHECKS`), la misma que decide qué relanzable entra.

  Verificar: los tests de 3.4 y los que ya había en verde; `pnpm lint`, `pnpm typecheck` y `pnpm test`
  en verde.
- [x] 3.6 Documentación: README §2.2 y el README del paquete, donde digan «un commit por hallazgo»; y
  `prompts.md`.

  Al implementar: ninguno lo dice con esas palabras. Cambia lo que dicen del arreglo hallazgo a
  hallazgo y de la relanzable que ha fallado dos veces. En `prompts.md`, la entrada de la historia
  (6.109) en vez de una nueva.
- [x] 3.7 **Prueba a mano** (sin commit), con el contenedor reconstruido desde la rama de la tarea y
  una PR en rojo por una causa que rompe varias comprobaciones (la #216 si sigue abierta y en rojo):
  - la rama de la PR tiene un push del sistema, de la App, con un commit que cita cada comprobación y
    el código del repo adaptado;
  - en la #216, Dependabot comenta que ya no puede hacerle rebase, y el estado final no cambia por ello;
  - la CI y la revisión de Codex del push nuevo, y el aviso del estado final;
  - en LangSmith, la traza del hilo: el camino de nodos, el trabajo del arreglo con su coste y la foto
    que decidió el estado final; en el log del *fixer*, una sola llamada al agente para las
    comprobaciones.

  Verificar: los puntos, con los enlaces en la descripción de la PR de la tarea.

  Hecha el 30-nov con el contenedor en `43c211e` y la #216 en `7014067`. Antes se borró del *fixer*
  el trabajo fallido de ese push (no repite un trabajo del mismo SHA), sin tocar sus costes. `decidir`
  eligió arreglar y el trabajo llevó `lint`, `typecheck` y `test` (los tres en su segundo intento), con
  el alcance fijo: la descripción no aparece en ninguna traza. El *fixer* hizo una sola llamada al
  agente (0,26 $; la PR lleva 0,55 $) y subió `8f20a05`, de la App, con un commit «arreglar `lint`,
  `typecheck` y `test`» y un *trailer* por comprobación. Adapta `decision-model.ts` a la API nueva de
  `@langchain/typesafe`, sin tocar los tests. Las comprobaciones pasaron, el sistema pidió
  `@codex review`, Codex no encontró nada y la #216 llegó a «lista para integrar» en el issue buzón.
  Dependabot no ha comentado que no puede hacerle rebase: solo lo dice cuando lo intenta.
