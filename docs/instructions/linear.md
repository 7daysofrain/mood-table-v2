# Linear · convenciones

> **Cuándo leerlo:** antes de crear o editar cualquier cosa en Linear (épicas, historias, tareas,
> etiquetas o estados). El porqué de la jerarquía está en `workflow.md`.

## 1. Estructura

- **Workspace:** Joseba Alonso · **Equipo:** Mood Table · **Clave:** `MOO` (IDs `MOO-12`).
- **Un solo proyecto: *Mood Table*.** Todo el backlog vive en él.
- **Épica = issue padre**, una por historia del PRD (y una por cada épica nueva que sale de
  `/create-prd`: `workflow.md` §1), con su mismo título:
  `H1 · Probar el instrumento en el simulador` · `H2 · Tocar los parámetros en vivo` ·
  `H3 · Pintar la tira física` · `H4 · Declarar mis tiras` · `H5 · Arrancar en el último estado` ·
  `S1 · Tira de ambiente` · `S2 · Firmware propio` · `S3 · Sobrevivir a los cortes de luz`. Su
  descripción enlaza la historia del PRD (§4) y sus expectativas (E#); no las copia. Las épicas no
  llevan etiqueta de tipo.
- **Épica técnica** (*enabler*): la excepción. `EN · Base técnica (enablers)` agrupa lo que necesitan las
  historias para empezar (monorepo, CI, layout del panel) y no sale de ninguna historia del PRD, así que
  **cuelga tareas directamente, sin historia**. Esas tareas llevan etiqueta de tipo (`Chore`) además de la
  de área, porque no heredan el DoD de ninguna historia.
- **Segunda épica técnica:** `PB · PR Babysitter`, el sistema que conduce cada PR hasta dejarla lista
  para integrar. Es herramienta de desarrollo, no producto, pero es demasiado grande para tareas
  sueltas: **sí tiene historias**, que salen de sus necesidades BH1-BH5 (una BH# puede partirse en
  varias historias: D69). Sus historias y criterios salen de
  [`docs/pr-babysitter.md`](../pr-babysitter.md) (expectativas BE#, glosario propio), no del PRD.
  Prioridad **Low** (*should*).
- **Tercera épica técnica:** `FS · Fábrica de software para un proyecto indie`, el camino de la idea
  al merge. Como `EN`, **cuelga tareas directamente, sin historias**, con su etiqueta de tipo. No tiene
  PRD: su qué y su porqué son D141-D147 de la ficha.
- **Historia = sub-issue de su épica, sin sub-issues propias** (dos niveles): sus tareas son las
  secciones del `tasks.md` de su change (D145). Solo las épicas técnicas `EN` y `FS` tienen tareas
  como sub-issues (§6).
- **Sin cycles** (una sola persona). Must/should: prioridad de la épica (**High** = must, **Low** =
  should). Dentro del backlog, el orden lo da la **prioridad** nativa de cada historia.

## 2. Estados

`Triage` → `Backlog` → `Todo` → `Spec` → `In Progress` → `In Review` → `Done` (+ `Canceled`, `Duplicate`)

| Estado | Significa | Quién lo mueve |
|---|---|---|
| Triage | **Captura** sin clasificar: una necesidad apuntada a mitad de trabajo con `/capture` (§5), sin tipo ni épica | La crea el subagente `capturer`; se clasifica a mano, o `/create-prd` la convierte en una épica nueva |
| Backlog | Idea o historia sin refinar | Manual |
| Todo | Refinada (aprobada en la puerta final de `/refine-story`: criterios, non-goals y talla) **o en definición**: rama local creada y OpenSpec change en exploración o redacción, todavía sin commit. Un *spike*, planteado: preguntas y *timebox* | `/refine-story`; el agente, al crear la rama, si venía de `Backlog` (tareas de las épicas técnicas); `/create-spike` |
| Spec | Su OpenSpec change está **commiteado y subido** en su rama, y la sesión que lo propuso se ha detenido (D146): se puede implementar sin más puertas humanas (incluso por un agente autónomo) | El agente, al subir el commit del change |
| In Progress | Implementándose (PR en borrador) | GitHub (automático) |
| In Review | PR abierta, esperando revisión y puertas | GitHub (automático) |
| Done | PR integrada | GitHub (automático) |

Un *spike* no pasa por *Spec*: no tiene change, y de *Todo* va a *In Progress* con su PR en borrador
(`workflow.md` §7).

**Parent auto-close activado:** al cerrarse la última sub-issue de una épica (su última historia, o
su última tarea en `EN` y `FS`), se cierra la épica. *Sub-issue auto-close* desactivado.

## 3. Etiquetas

- **Tipo** (grupo; decide el DoD): `Feature` · `Bug` · `Refactor` · `Spike` (una pregunta con
  *timebox*, p. ej. la de rendimiento; tiene su propia vía: `workflow.md` §7) · `Chore` (setup, CI,
  dependencias).
- **Las capturas no llevan etiquetas** mientras están en `Triage`: el tipo y el área se ponen al
  clasificarlas (§5).
- **Área** (etiquetas **sueltas**, sin grupo: el workspace no admite grupos de selección múltiple):
  `engine` (backend) · `panel` (frontend) · `shared` · `db` (base de datos) · `infra` · `firmware`.
  Una tarea lleva **una** área; una historia puede llevar varias.

## 4. Estimación

- **Las historias no se estiman** (D144): el campo *estimate* queda vacío, sin planning poker ni
  números. Si una historia cabe en una PR o hay que partirla lo dice `verify-story` al refinarla.
- **Talla (IA)**: XS · S · M · L · XL, **solo para priorizar**. La pone `verify-story` al refinar la
  historia, no `/create-story` al crearla (D147). Va en la descripción, no en el campo *estimate*.
- **Los *spikes* no se estiman: su *timebox* sustituye a la estimación.** Son ½, 1 o 2 días de
  dedicación, que **fija el usuario** al plantearlo (la IA no propone un valor: lo anclaría). Va en la
  descripción, y el campo *estimate* queda vacío. Más de 2 días, se parte. Al cerrarlo se
  anota el tiempo dedicado, sin más consecuencia: sirve para plantear el siguiente.

## 5. Vida de una historia en Linear

Cada paso lo ejecuta una skill de Claude Code (`.claude/skills/`). El **cómo** (plantilla de la
descripción, protocolo, DoD por tipo) vive en la skill; aquí solo el **qué**.

Una épica nueva se plantea antes, con `/create-prd` (`workflow.md` §1): escribe su PRD, o su línea en
el PRD raíz, y crea la épica.

| Paso | Skill | Aporta a la historia | Estado al terminar |
|---|---|---|---|
| Crear | `/create-story <épica \| captura>` | Como/quiero/para, épica y E#, non-goals, etiquetas, prioridad; de una captura, su descripción anterior como contexto | Backlog |
| Refinar | `/refine-story <historia>` | Caso feliz de la IA (puerta 1), criterios GIVEN/WHEN/THEN que elige la IA con poke-holes, DoD por tipo, contexto técnico, y el veredicto y la talla de `verify-story` (puerta 2, la final) | **Todo** |

Toda escritura en Linear pasa por la puerta humana de la skill (permisos en §8).

**Vida de un *spike*.** No pasa por las skills de historias: `/refine-story` lo manda a
`/create-spike`.

| Paso | Skill | Aporta al *spike* | Estado al terminar |
|---|---|---|---|
| Plantear | `/create-spike <épica \| issue>` | Preguntas y lo que alimenta cada una, *timebox*, entregable, non-goals, DoD de Spike; si es nuevo, etiquetas, prioridad y *blocks* | **Todo** |
| Cerrar | `/close-spike <spike>` | Nada en Linear: escribe el veredicto en el repo y deja la PR lista para revisar | *In Review* (por la PR) |

**Capturas.** Una necesidad que aparece a mitad de otro trabajo (un posible *spike*, bug, historia o
*chore*) no se plantea en ese momento: se apunta con `/capture <texto>` y se sigue trabajando. La skill
solo se lanza a mano, no pide confirmación y añade la evidencia que ya hay en la conversación; el
subagente `capturer` crea en segundo plano la captura en `Triage`, con tus palabras citadas, la
evidencia, la issue de origen como *related* y un tipo y una épica **sugeridos**. No busca duplicados.

**Clasificar capturas** se hace a mano, en la bandeja *Triage* de Linear, cuando se elige qué trabajar:
aceptarla (con su etiqueta de tipo y su épica, pasa a `Backlog`), marcarla como duplicada o
descartarla. La captura se convierte en la issue: conserva su ID, su historial y sus enlaces. Un
*spike* sigue desde ella con `/create-spike <id>`; una historia (`Feature`, `Bug` o `Refactor`),
con `/create-story <id>`, que la completa en vez de crear otra issue, y una épica nueva, por la
sesión interactiva y `/create-prd <id>`, que convierte la captura en la épica (`workflow.md` §1).
En español se dice «clasificar capturas», no «triaje», que en el glosario de PB es otra cosa.

## 6. Tareas (sub-issues de una épica técnica)

Una historia no tiene tareas en Linear: son las secciones de su `tasks.md` (`workflow.md` §2). Las
**tareas** solo existen en las épicas técnicas que cuelgan trabajo sin historia (`EN` y `FS`, §1), y
**una tarea = una PR**. Título en imperativo, **una etiqueta de área**, su etiqueta de tipo y una o dos
líneas de qué se integra. Si lleva change, el detalle paso a paso vive en su `tasks.md` (**un paso = un
commit**), y la tarea lo enlaza; no lo copia. Una *chore* sin change (`workflow.md` §6) lleva ese plan
en su propia descripción. Un *spike* no lleva tareas: es una sola PR (`workflow.md` §7).

## 7. Enlace con GitHub

- Integración nativa con `7daysofrain/mood-table-v2`; **sin** sincronización con GitHub Issues.
- Una rama por historia (o por tarea de una épica técnica, o por *spike*), con su ID (Linear la copia con `Cmd+Shift+.`): `7daysofrain/moo-16-arrancar-el-motor-con-una-tira-virtual-y-el-efecto`.
- **Las historias se integran en `main`.** Cada rama sale de `main` y vuelve a `main` por PR; la
  historia (o la tarea, o el *spike*) pasa a *Done* al integrarse. Es la única base sobre la que
  SonarQube Cloud gratis enseña los datos de la PR (incidencias y cobertura).
- **Puertas de la PR**, que configura el usuario:
  - en el *ruleset* «ramas de integración» (solo `main`, la única rama de integración):
    - comprobaciones requeridas: `lint`, `typecheck`, `test`, `e2e`, *SonarCloud Code Analysis* y
      `sonar-issues` (incidencias nuevas de SonarQube; solo se ejecuta en las PR contra `main`, y
      saltada cuenta como superada);
    - **conversaciones resueltas** (`required_review_thread_resolution`): no se integra con un hilo
      abierto, incluidos los de Codex. Qué hace el agente con cada hallazgo: `workflow.md` §4.4.
  - en los ajustes de Codex (*Code review*), no en el *ruleset*, que no tiene regla para él:
    **revisión automática de Codex** (*Automatic review*) en cada PR que no es borrador y en cada push
    (D62). Si no ha revisado el último push, se pide con un comentario `@codex review`.
- PR: `Fixes MOO-n` con el ID de la **historia** (o de la tarea de una épica técnica, o del *spike*).
- **Excepción: la PR del PRD de una épica nueva** (`/create-prd`). Su rama no lleva el ID de la épica
  (`7daysofrain/prd-<nombre>`) y la PR dice `Related to MOO-n`, que la enlaza sin mover su estado:
  con el ID en la rama o con `Fixes`, integrarla cerraría la épica, que solo se cierra con sus hijas
  (§2), y con `Refs` pasaría a *In Review*.
  Commits: `Refs MOO-n` (nunca `Fixes`).
- *Linkbacks* activados también en **repos públicos**, con descripción: la PR muestra la historia de la
  que sale (trazabilidad pública). *Link commits to issues* desactivado (no hace falta).
- Automatizaciones: PR en borrador → `In Progress` · PR abierta → `In Review` · revisión pedida →
  `In Review` · PR integrada → `Done`. La épica se completa cuando se completan todas sus historias
  (o sus tareas, en `EN` y `FS`: *parent auto-close*).

## 8. MCP (Claude Code)

MCP oficial de Linear. Permisos iniciales **leer + crear** (recomendación del curso); mover estados,
editar o cerrar, solo con confirmación de Joseba. **Desde el 23-oct (`MOO-82`), leer y escribir issues y
comentarios sin confirmación**: la ventana de permisos repetía el sí que el humano ya da en la puerta de
las skills (§5), y con la experiencia de uso dejó de aportar. Las demás escrituras siguen prohibidas.

**Cómo se aplica** (24-sep). Linear no tiene un scope "leer + crear": el OAuth da `read` (solo lectura) o
escritura completa, y en el MCP crear y editar son la misma herramienta (`save_issue`: sin `id` crea, con
`id` edita). Por eso la frontera se pone en Claude Code, versionada en el repo:

- **`.mcp.json`**: servidor `linear` → `https://mcp.linear.app/mcp` (HTTP). Cada persona se autentica una
  vez con `/mcp` en una sesión interactiva de `claude`.
- **`.claude/settings.json`** (precedencia `deny` > `ask` > `allow`; sin comodines parciales, cada
  herramienta por su nombre):
  - `allow`: todas las lecturas (`get_*`, `list_*`, `search_documentation`, `extract_images`) y
    `save_issue` y `save_comment`: crear, editar o mover de estado historias y tareas, y comentar.
    Hasta el 23-oct estas dos estaban en `ask`. Fuera de las skills y de los cambios de estado que le
    tocan (§2), el agente no escribe en Linear sin que se lo pidan (regla 1 de `AGENTS.md`).
  - `deny`: borrados, etiquetas, proyectos, hitos, documentos, *releases*, diffs y adjuntos. Si hace falta
    alguno, se mueve a `ask` a propósito.
- **Hook `validate-ac`** (`.claude/hooks/validate-ac.ts`, `PreToolUse` sobre `save_issue`): antes de
  guardar, revisa el formato de la sección `## Criterios de aceptación` y, si está mal,
  bloquea la llamada y le dice al agente qué corregir. Exige escenarios con Given, When y Then en orden,
  con un solo When (sin And ni But que lo continúe) y sin huecos de la plantilla. Acepta las palabras
  clave de Gherkin en inglés y en español, y esquemas del escenario cuyos parámetros son columnas de
  su tabla de ejemplos. Sin esa sección, o con la marca de pendiente de `/create-story`, no valida
  nada. Solo mira la forma, no el contenido.
- Las herramientas nuevas que publique Linear no quedan cubiertas: caen en el modo de permisos por
  defecto. Una herramienta de `mcp__linear__*` que no esté en `allow`, `ask` ni `deny` se añade a una
  de las tres en la misma PR que la use por primera vez.

## 9. PR Babysitter (app de Linear)

El PR Babysitter (épica `PB`) es un **segundo actor** que escribe en Linear, con su propio token,
distinto de Claude Code (§8). El porqué está en D70 y D71 (`docs/idea-mood-table.md` §10).

- **Identidad:** la app OAuth «PR Babysitter» del workspace, instalada con `actor=app`. Los
  comentarios salen a su nombre, no al del mantenedor, y por eso Linear sí le notifica. Crearla o
  cambiar sus scopes pide ser admin del workspace.
- **Token:** *client credentials* con los scopes `read` y `comments:create`. Dura 30 días; el sistema
  lo pide al arrancar y lo renueva solo. El *client id* y el *secret* van en el `.env` del contenedor
  (`packages/pr-babysitter/.env.example`), nunca en el repo.
- **Qué escribe:** solo comentarios. Cada aviso de una PR va a la tarea que la tiene adjunta (la
  integración de GitHub la adjunta, §7) y menciona al mantenedor. Lo que no tiene tarea, y los
  avisos del propio sistema, van al **issue buzón** `MOO-86` «PR Babysitter · avisos del sistema»:
  en *Backlog*, abierto siempre y sin padre, porque como hijo de la épica impediría el *parent
  auto-close*.
- **Qué no hace:** no crea issues ni mueve estados; eso sigue siendo de la integración de GitHub
  (§7) y de Claude Code (§2). Si debe reflejar en Linear el estado de la PR es una pregunta abierta
  de PB (BQ6).
