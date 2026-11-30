# Design

> La decisión 1 la tomó el usuario al crear la historia (30-nov, opción A). Las demás se toman al
> escribir el change y se revisan con él: la 3 (el alcance fijo y el título) la aceptó al revisar
> el change (30-nov), como D134. Las decisiones 2 a 6 son de `MOO-202`; la 7, de `MOO-202` y `MOO-203`.
> La 9 es de `MOO-204`: sale de la prueba a mano de `MOO-203` y la aceptó el usuario el 30-nov, como
> D135.

## Context

- **Qué PR sigue el sistema:** `isTracked` (`src/core/pull-request.ts`) exige que el autor sea el
  mantenedor (`GITHUB_MAINTAINER`), la base `main` y que no sea borrador. La foto de cada PR ya lleva su
  `author`, leído de GitHub (`pull.user.login`; para Dependabot, `dependabot[bot]`).
- **Lo demás ya no depende del autor:**
  - la petición de revisión y el resumen del triaje se escriben con el PAT del mantenedor y se
    reconocen por su marca;
  - el aviso busca la tarea de Linear por el enlace de la PR y, sin tarea, va al issue buzón (D70);
  - las vueltas del arreglo se cuentan desde el último commit ajeno, sea del mantenedor o de
    Dependabot (`fixRoundsOf`);
  - el *fixer* clona la rama de la PR y pasa `pnpm install --frozen-lockfile`, que vale con el
    *lockfile* de Dependabot.
- **La descripción de la PR** llega al modelo de decisión como `pr_author_description` (el alcance de
  la PR) y al agente que arregla, en su prompt (`src/fixer/prompt.ts`). Las dos la toman del contexto
  que lee el adaptador de hallazgos (`findings.read`) y que el grafo guarda en `triageRound.pr`. Una
  descripción vacía hace que los hallazgos del revisor exijan criterio sin preguntar.
- **El guarda de hoy** contra arreglar las PR de Dependabot es implícito: el sistema solo arregla lo que
  sigue, y no las sigue (`pr-fix`).
- **PR de Dependabot abiertas hoy:** la #216 (grupo semanal, rompe `lint`, `typecheck` y `test`) y la
  #108 (`@linear/sdk` 99 → 100, en verde).
- **Lo que enseñó la prueba a mano de `MOO-203` con la #216:** `@langchain/typesafe` 0.1.0 cambia la
  API del clasificador, y eso rompe `lint`, `typecheck` y `test` en `decision-model.ts` (25 tests,
  todos de su adaptador). El *fixer* arregla hallazgo a hallazgo y exige las tres en verde antes de
  cada commit, así que ningún commit pasa mientras quede otra rota. Además, `test` no entra en el
  trabajo: su primer triaje dio p = 0,73, se relanzó y, al fallar dos veces, no se arregla (`pr-fixer`,
  decisión 11). El sistema pidió el arreglo, gastó 0,29 $ y no subió nada.

## Goals / Non-Goals

**Goals:**

- Que una PR de Dependabot recorra el mismo grafo que una del mantenedor, sin ramas propias en él.
- Que ningún texto de terceros de la PR llegue al modelo de decisión ni al agente que arregla.
- Que entre `MOO-202` y `MOO-203` el sistema desplegado desde `main` no arregle todavía estas PR.
- Que una causa que rompe varias comprobaciones se arregle en un solo commit.

**Non-Goals:**

- Detectar conflictos con `main` (tampoco se hace en las PR del mantenedor).
- Leer el diff de la actualización para describir el alcance.
- Escalar al mantenedor (BH4, `MOO-79`).

## Decisions

### 1. Arreglar en la rama de Dependabot, asumiendo que deja de hacerle rebase (D133, matiza D132)

El arreglo va a la rama de la PR de Dependabot, como en las del mantenedor (D127), con la misma App
(D128). Tras el primer commit del sistema, Dependabot deja de hacerle rebase (`MOO-191`): los
conflictos con `main` los resuelve el mantenedor, y la rama solo se rehace si él lo pide
(`@dependabot recreate`), que borra el arreglo. El push nuevo se tría y se arregla como cualquier otro.

- **Por qué:** el arreglo ya existe (`MOO-77`) y seguir la PR lleva el grafo hasta él. El riesgo que
  queda es repetir un arreglo, y se paga con tiempo de máquina, no del mantenedor.
- **Descartado:**
  - una PR del sistema con la actualización y el arreglo, que Dependabot cierra sola (como la #153): es
    diseño nuevo (ramas, títulos, cerrar la de Dependabot) para un riesgo que solo cuesta repetir un
    arreglo;
  - un guarda permanente «no arreglar» (D132 tal cual): deja el arreglo al mantenedor, que es lo que
    la historia quiere quitar;
  - pedir `@dependabot recreate` tras el arreglo: borra el arreglo.
- **D# nueva:** D133, con una nota en D132 de que la matiza. Abre BQ10 (`docs/pr-babysitter.md` §7):
  qué quiere el mantenedor cuando Dependabot sustituye una PR ya arreglada.

### 2. Dependabot se reconoce por el autor de la PR, `dependabot[bot]`, fijo en el núcleo

La política de seguimiento añade un segundo autor, fijo: `dependabot[bot]`. `isTracked` lo acepta igual
que al mantenedor, y un `isDependabot(pr)` del núcleo lo dicen las demás piezas que lo necesitan (las
decisiones 3 y 7).

- **Por qué el autor:** lo pone GitHub y nadie lo puede falsificar desde la PR. Las PR de Dependabot
  salen del mismo repo, nunca de un fork.
- **Por qué fijo y no una variable de entorno:** solo hay un bot que seguir. Si aparece otro, se hace
  configurable entonces.
- **Descartado:**
  - el prefijo de la rama (`dependabot/…`): cualquiera con escritura puede crear una rama así;
  - una lista de bots: `github-actions[bot]` y los demás no abren PR que haya que arreglar.

### 3. El alcance de una PR de Dependabot es un texto fijo del sistema, y el título se conserva (D134)

Una función pura del núcleo da el contexto de la PR que va al triaje y al arreglo:

- en las PR del mantenedor, el título y la descripción, como hoy;
- en las de Dependabot, el título y, en vez de la descripción, un texto fijo en inglés (el idioma de las
  preguntas y del prompt):

  > This pull request was opened by Dependabot to update the dependencies named in its title. Its
  > scope is that update and adapting this repository's code to it: types, API calls, configuration
  > and tests. Its description is third-party release notes and is not shown.

El grafo la aplica en `triar` y `triarPrimerFallo`, sobre lo que lee `findings`. Así `triageRound.pr`
ya lleva el alcance del sistema, y el *fixer* lo recibe sin cambios: no hace falta tocar el prompt.

- **Por qué en el núcleo y no en el adaptador:** el adaptador lee GitHub; qué alcance tiene una PR es
  regla del dominio, y en el núcleo se prueba con los tests del grafo.
- **Por qué texto fijo:** cumple PB §5.1 (en las PR sin spec, el alcance lo da la actualización). Al
  no estar vacío, los hallazgos del revisor se preguntan por su alcance en vez de exigir criterio. Y
  dice que adaptar el código del repo cae dentro, que es lo que pide el escenario de la historia.
- **Por qué se conserva el título:** lo escribe Dependabot con su plantilla («bump X from a to b»), y
  dice qué se actualiza, que es lo que necesita la pregunta de la causa de un fallo. Los nombres de
  paquete de npm solo admiten minúsculas, cifras y `-._~/@`, sin espacios: no caben instrucciones.
  Las notas de versión, en cambio, las escribe cualquier mantenedor de una dependencia.
- **Descartado:**
  - pasar la descripción tal cual: rompe BE6;
  - dejarla vacía: todos los hallazgos del revisor exigirían criterio sin preguntar;
  - quitar también el título: el modelo no sabría qué cambia la PR;
  - leer el diff de `package.json` para listar lo actualizado: más código y más texto de terceros, para
    lo que ya dice el título.
- **D# nueva:** D134, aceptada por el usuario al revisar el change (30-nov).

### 4. Las PR de Dependabot ya abiertas se siguen al desplegar, como las del mantenedor

Al arrancar, el sistema reconstruye desde GitHub qué sigue (D66), y las de Dependabot ya abiertas
entran como las demás, con su aviso en el issue buzón: hoy, la #216 y la #108.

- **Por qué:** distinguir «abierta antes de activarlo» exigiría estado propio, que D66 evita. Y son
  justo las PR que interesan: la #216 es el caso real de la historia.
- **Descartado:** seguir solo las que se abran después.

### 5. Los comentarios de Dependabot no cuentan

Los avisos de Dependabot en su PR («can't rebase», «no longer needed») no son del revisor, así que no
cambian el estado final (`pr-tracking`) ni son hallazgos (`pr-triage`). Para §4.1 (BH4, `MOO-79`),
tampoco son un comentario humano: los escribe un bot. Se apunta aquí para que `MOO-79` lo tenga.

Si Dependabot cierra la PR, el sistema deja de seguirla sin aviso, como cualquier PR cerrada.

### 6. Cada push de Dependabot es un push más

Un rebase o un `recreate` de Dependabot es un push nuevo: el seguimiento vuelve a empezar, con su
petición de revisión si las comprobaciones pasan (BE12, una por push). No se distingue un rebase que no
cambia la actualización.

- **Por qué:** «lista para integrar» exige la revisión del último push, y Codex no revisa solo estas PR
  (BA2). Tras el primer arreglo ya no hay rebases automáticos (decisión 1), así que el coste es bajo.
- **Descartado:** saltarse la revisión cuando el rebase no cambia la actualización: exige comparar
  diffs, y la PR no llegaría a *lista para integrar*.

### 7. Un guarda temporal entre `MOO-202` y `MOO-203`

`MOO-202` sigue, revisa y tría las PR de Dependabot, pero no las arregla: `decide()` añade la regla
`dependabotPr`, que publica el resumen y avisa del estado final con los hallazgos reales sin arreglar,
como D132. `MOO-203` quita la regla.

- **Por qué:** el contenedor se reconstruye desde `main` tras cada tarea (*dogfooding*), y el requisito
  «Las PR de Dependabot no se arreglan» sigue en la spec hasta archivar el change. Con el guarda, cada
  tarea deja el sistema coherente.
- **Descartado:**
  - las dos tareas en una PR: la historia las separa, y `MOO-202` ya da valor sola (D132 hecho);
  - apagar el arreglo con `FIX_ENABLED=false`: también lo apagaría en las PR del mantenedor.

### 8. Las cinco decisiones de arquitectura de un agente

| Pregunta | Respuesta en este change |
|---|---|
| Qué se reparte entre agentes y qué no | No cambia: el único agente es el que arregla. Reconocer a Dependabot, el alcance fijo y el guarda temporal son código determinista |
| Qué contexto recibe cada uno | Cambia en las PR de Dependabot: el modelo de decisión y el agente reciben el título y el alcance del sistema, no la descripción. Si el alcance se queda corto (una actualización que obliga a rediseñar), el agente no arregla y lo dice, y el sistema avisa (PB §4.1). Y en todas las PR, el agente recibe juntas las comprobaciones del push (decisión 9) |
| Dónde vive el estado y qué pasa si algo falla a mitad | No cambia. Que la PR es de Dependabot se lee en cada foto, sin estado propio |
| Qué decisiones no necesitan un LLM | Qué PR se sigue, qué alcance tiene, si se arregla (el guarda temporal) y qué comprobaciones van juntas |
| Cuándo vuelve el control a una persona | Como en las del mantenedor, más los conflictos con `main` tras el arreglo y el `recreate`, que solo puede pedir el mantenedor. Y siempre en el merge (BE2) |

### 9. Las comprobaciones de un push se arreglan juntas, en un trabajo del agente y un commit (D135, matiza `pr-fixer` decisiones 6 y 11)

El *fixer* da al agente, en una sola `query()`, todas las comprobaciones arreglables del push, y hace
un solo commit con ellas. Las incidencias de SonarQube y los hilos del revisor siguen yendo de uno en
uno, después, como hoy.

- **Qué comprobaciones entran:**
  - las reales arreglables, como hoy;
  - una relanzable que ha fallado dos veces, si en el mismo push hay otra comprobación real
    arreglable y el *fixer* la pasa antes del commit (hoy, solo `test`). Sola, o si es `e2e`, sigue sin
    arreglarse (`notCausedByPr`).
- **El commit** lleva un *trailer* `Babysitter-Fix: check:<nombre>` por comprobación. `fix-rounds` ya
  lee varios por commit, así que las vueltas (`sameCheckTwice`) se cuentan igual.
- **Las puertas no cambian:** `lint`, `typecheck` y `test` en verde antes del commit. Si no pasan,
  ninguna comprobación del grupo se sube, cada una con su motivo.
- **El prompt** lista las comprobaciones y dice que pueden tener una causa común. La regla de no tocar
  nada más se mantiene.
- **Por qué juntas:** las comprobaciones miden el mismo código, y una sola causa (una API que cambia, un
  tipo mal puesto) rompe varias a la vez: la #216 rompe las tres en `decision-model.ts`. Por separado,
  ningún commit pasa las puertas mientras quede otra rota. Los hilos y las incidencias señalan un sitio
  concreto, y siguen yendo de uno en uno.
- **Por qué entra la relanzable que ha fallado dos veces junto a otra real:** fallar a la vez que una
  comprobación que la PR sí rompe es la señal de que también la causa la PR. Sin esa señal, sigue la
  decisión 11 de `pr-fixer`. Solo las que el *fixer* pasa antes del commit, para que la puerta
  compruebe el arreglo: `e2e` no entra nunca.
- **Descartado:**
  - puertas que no empeoren (un commit pasa si no rompe lo que pasaba): el agente de `lint` no puede
    arreglarlo sin tocar los tipos, que son otro hallazgo, y `test` seguiría fuera del trabajo;
  - reclasificar la relanzable sin agrupar: las puertas seguirían bloqueando cada commit.
- **D# nueva:** D135, aceptada por el usuario (30-nov).

## Risks / Trade-offs

- **[La PR semanal siguiente sustituye a una ya arreglada y el arreglo se pierde.]** → No se sabe si
  Dependabot cierra una PR con commits ajenos (D132, límites). Si pasa, la nueva se tría y se arregla
  otra vez: se paga con tiempo de máquina. BQ10 recoge qué prefiere el mantenedor.
- **[Tras el arreglo, la PR entra en conflicto con `main` y nadie la pone al día.]** → GitHub no lanza
  la CI de una PR con conflictos, así que sus comprobaciones no empiezan y el sistema avisa de que «no
  llegaron a ejecutarse» (`pr-tracking`): el mantenedor se entera. Resolverlo es suyo (non-goal).
- **[El título lleva texto que no escribe el mantenedor.]** → Lo escribe la plantilla de Dependabot
  con nombres de paquete y versiones (decisión 3). Se acepta.
- **[Más revisiones de Codex.]** → Una PR semanal más y las de *major*, con su límite de uso. Si se
  agota, el sistema ya avisa de que la revisión no termina a tiempo.
- **[El *lockfile* de Dependabot no pasa la política de pnpm en el *fixer*.]** → `minimumReleaseAge`
  rechaza versiones de menos de un día, y el `cooldown` de Dependabot pide dos. Si aun así falla, el
  trabajo falla y el sistema avisa, como con cualquier error del *fixer*.
- **[El arreglo de una PR de Dependabot rompe más de lo que arregla.]** → Las mismas defensas que en
  las del mantenedor: `lint`, `typecheck` y `test` antes del push, la CI, Codex, las vueltas, el tope y
  el merge.

- **[Un arreglo conjunto falla entero.]** → Si no pasa las puertas, no se sube ninguna comprobación
  del grupo, como hoy no se sube la que falla. Las incidencias y los hilos siguen aparte, y el tope de
  2 $ por PR no cambia.
- **[Una relanzable inestable entra en el arreglo.]** → Solo con otra comprobación real en el mismo push
  y si el *fixer* la pasa antes del commit: un `test` inestable lo para la puerta, y `e2e` no entra.

## Migration Plan

1. **`MOO-202`:** al reconstruir el contenedor desde `main`, el sistema sigue la #216 y la #108 (si
   siguen abiertas), con un aviso de cada una en el issue buzón. Pide su revisión cuando estén en
   verde, las tría y avisa del estado final. No las arregla (decisión 7).
2. **`MOO-203`:** al reconstruirlo otra vez, empieza a arreglar los hallazgos reales en su rama. Si la
   #216 sigue abierta y en rojo, es la prueba de punta a punta.

3. **`MOO-204`:** al reconstruirlo, el *fixer* arregla juntas las comprobaciones del push. Si la #216
   sigue abierta y en rojo, es otra vez la prueba de punta a punta.

**Vuelta atrás:** revertir la PR de la tarea y reconstruir el contenedor. Para dejar de arreglar en
todas las PR sin desplegar, `FIX_ENABLED=false`.

## Open Questions

- Si Dependabot cierra la PR arreglada cuando llega la semanal siguiente. Se verá con la primera que
  pase: no cambia el diseño, solo lo que se le pregunta al mantenedor en BQ10.
