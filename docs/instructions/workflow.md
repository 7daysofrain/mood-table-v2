# Workflow · del PRD al código

> **Cuándo leerlo:** antes de crear o modificar épicas, historias, tareas o specs de OpenSpec, y antes
> de abrir una PR. La pirámide es PRD → Épica → Historia.

## 1. La cadena

**PRD → Épica → Historia → OpenSpec change → PR (con el change archivado dentro)**

La recorta un principio: el proceso automático que aporta valor se queda; el que no aporta, se quita
(D141 de la ficha).

| Nivel | Dónde vive | Qué es | Tamaño | Quién lo escribe |
|---|---|---|---|---|
| **PRD** | `docs/PRD.md` (el raíz) y el PRD propio de cada épica que lo necesite (§3) | Qué y por qué: en el raíz, historias H1-H5 y S1-S3, expectativas E1-E9, alcance y el único glosario | — | Joseba (la IA ayuda; el de una épica nueva, con `/create-prd`) |
| **Épica** | Linear · **issue padre** en el proyecto *Mood Table* (una por H# / S# del PRD, una por cada épica nueva que sale de `/create-prd`, y tres épicas técnicas: `EN` y `FS`, que cuelgan tareas sin historia, y *PR Babysitter*, con historias que salen de su propio documento: `linear.md` §1) | Bloque grande de capacidad = una historia del PRD (las épicas técnicas, no: `linear.md` §1) | Días/semanas | Se crea desde su PRD o su línea en el PRD raíz; las técnicas, desde su necesidad o su documento |
| **Historia** | Linear · **sub-issue** de su épica, sin sub-issues propias | Comportamiento observable, criterios de aceptación en GIVEN/WHEN/THEN | Lo que se revisa de una vez en una PR | La IA escribe el caso feliz, lo traduce a GIVEN/WHEN/THEN, busca huecos y elige los criterios; Joseba lo aprueba en dos puertas (§4) |
| **OpenSpec change** | `openspec/changes/<id>/` | El *cómo*: propuesta, delta de spec (requisitos SHALL/MUST + escenarios), diseño y `tasks.md` con **una sección por área**; **cada paso = un commit** | Uno por historia | Lo propone el agente; Joseba lo revisa en la PR |
| **PR** | GitHub | Código + tests de **una historia**, con su change verificado y archivado; enlaza su historia de Linear | Una por historia | Agente + revisión de Joseba |

> En el PRD, H1-H5 se llaman "historias" porque son historias *de producto*. En el backlog son
> **épicas**: se descomponen en historias.

> Excepciones a la cadena: las épicas técnicas `EN` y `FS` cuelgan **tareas** sin historia, cada una
> con su PR (`linear.md` §6); las *chores* que no tocan requisitos van de la issue a la PR sin OpenSpec
> change (§6), y los *spikes* tienen su propia vía, sin change (§7).

> Antes de la cadena, lo que se quiere hacer entra por una de dos ramas (D143):
>
> - **«Lo apunto y lo vemos»:** se apunta como **captura** con `/capture` y entra en la cadena cuando
>   se clasifica, a mano (`linear.md` §2 y §5).
> - **«Quiero desarrollar algo nuevo»:** una sesión interactiva y, después, `/create-prd`, que decide
>   con el usuario si la épica necesita PRD propio (§3) y lo escribe, o escribe su línea en el PRD
>   raíz; luego, `/create-story`. Una captura que resulta ser una épica nueva entra por aquí.

## 2. Granularidad: historia → PR, paso → commit

| | Historia (sub-issue de Linear) | Paso del `tasks.md` (OpenSpec) |
|---|---|---|
| **Qué es** | Lo que se **revisa e integra**: un comportamiento observable | Un paso del agente **dentro** de esa historia |
| **Se materializa en** | **Una PR** | **Un commit** |
| **Tamaño** | Lo que se revisa de una vez | Minutos |
| **Se crea** | Con `/create-story` | Al escribir la spec, cuando ya hay diseño |
| **Estado** | Automático, con su PR | Casilla que marca el agente; Linear no lo ve |

- El `tasks.md` del change se organiza **en una sección por área** (`## 1. engine`, `## 2. panel`),
  sin ID de Linear: las tareas de una historia no son issues (D145).
- Cada paso se escribe con **tamaño de commit**: un cambio con sentido propio que deja el código
  compilando. Si se trabaja con TDD, el commit con el test en rojo se marca como tal.
- En los commits se usa `Refs MOO-n` con el ID de la historia (nunca `Fixes`): solo la PR la cierra.
- La historia tiene **una sola PR**. `/opsx:verify` y `/opsx:archive` son sus últimos commits (§4).
- **Excepciones:** una tarea de una épica técnica también es una PR, con su plan en la descripción
  si no lleva change (§6); un *spike* no tiene `tasks.md`: es **una sola PR**, con commits libres
  (§7).

## 3. Fuente de verdad de cada cosa

Cada dato se escribe en **un solo sitio**; en los demás, se enlaza.

| Sitio | Guarda | No guarda |
|---|---|---|
| **PRD** (`docs/PRD.md`) | Qué y por qué del producto, y el glosario de todo el proyecto | Estado del trabajo, criterios detallados, arquitectura |
| **PRD de una épica** (`docs/pr-babysitter.md` y los que escriba `/create-prd`) | Qué y por qué de su épica | Lo mismo que el PRD |
| **Linear** | Backlog, jerarquía, prioridad, estado y los **criterios de aceptación de cada historia (GIVEN/WHEN/THEN)** | El contrato técnico |
| **OpenSpec** | Contrato técnico de cada cambio: requisitos y escenarios derivados de los criterios de la historia, diseño y tareas de implementación | Prioridad ni estado del backlog |
| **Documentos de diseño** ([`arquitectura.md`](../arquitectura.md), [`modelo-de-datos.md`](../modelo-de-datos.md), [`api.md`](../api.md), [`panel.md`](../panel.md), [`instalacion.md`](../instalacion.md)) | Diseño del sistema: arquitectura, modelo de datos, API, panel e instalación | Requisitos de producto (si discrepa del PRD, **manda el PRD**) |
| **README** | La entrada al repo: qué es, arranque rápido y enlaces a la documentación | Diseño ni requisitos: los enlaza |
| **Ficha** (`docs/idea-mood-table.md`) | Registro de decisiones con su porqué | Instrucciones de trabajo |

**Documentos fuente.** El PRD raíz y el PRD de cada épica que lo tenga son los **documentos fuente**
de las épicas: cada épica saca su qué y su porqué de uno de ellos. Una épica nueva tiene PRD propio
solo si hace falta; si es pequeña, es una línea en el PRD raíz (D142). Un documento fuente se cita por
su **ID** y el número de sección (`PRD §5.4`, `PB §5.3`), y sus elementos, por su propio ID (E3,
BA2). Esta tabla es el único sitio que dice en qué sección está cada parte: quien la necesite (p. ej.
las skills de historias) la lee aquí y no lleva los números escritos. Si un documento se renumera, la
tabla se actualiza en el mismo commit.

Un PRD de épica nuevo sigue la estructura de `PB`, con IDs con un prefijo propio, y `/create-prd` le
añade aquí su columna en el mismo commit en que lo escribe. Sus términos nuevos van al glosario del
PRD raíz, no a uno propio.

| Parte | `PRD` | `PB` |
|---|---|---|
| Documento | [`docs/PRD.md`](../PRD.md) | [`docs/pr-babysitter.md`](../pr-babysitter.md) |
| Épicas (prefijo del título en Linear) | H1-H5, S1-S3 | PB |
| Problema | §1 | §1 |
| Usuarios | §2 | §2 |
| Expectativas | §3 (E#) | §3 (BE#) |
| Historias | §4 (H#, S#: épicas en Linear) | §4 (BH#: historias en Linear) |
| Alcance | §5 | §5 |
| Visión | §5.3 | §5.2 |
| Fuera por decisión | §5.4 | §5.3 |
| Supuestos | §6.1 (A#) | §6.1 (BA#) |
| Restricciones | §6.2 | §6.2 |
| Preguntas abiertas | §7 (Q#) | §7 (BQ#) |
| Glosario | §8 | §8 |

## 4. Vida de una historia

1. **Refinar (Linear):** crear y refinar la historia. Cada paso es una skill (`linear.md` §5); el
   protocolo vive en ella.
   - **Reparto (D144):** la IA escribe el caso feliz, lo traduce a GIVEN/WHEN/THEN sin añadir
     comportamiento, busca huecos y elige los criterios. Joseba aprueba en **dos puertas**: el caso
     feliz, con lo *(asumido)* y lo que hay que mirar, y la historia final, con el veredicto de
     `verify-story` (si tiene fallos, si hay que partirla o si está lista).
   - **Sale a *Todo*** al aprobar la puerta 2, con criterios, non-goals, DoD y la talla que pone
     `verify-story` (`linear.md` §4). Sin estimación ni tareas.
2. **Especificar** (estado *Todo* → *Spec*). Se crea **desde `main`** la rama con su ID de Linear (la
   que propone Linear, p. ej. `7daysofrain/moo-16-arrancar-el-motor-con-una-tira-virtual-y-el-efecto`) y la historia
   se especifica en un **OpenSpec change** (`/opsx:explore`, `/opsx:propose`), con un `tasks.md` que
   tiene una sección por área.
   - **Mientras se define, sigue en *Todo*:** no hay nada en el repo que otra persona pueda ver. Si venía
     de *Backlog* (una tarea de una épica técnica sin refinar), el agente la pasa a *Todo* al crear la
     rama.
   - **Parada en *Spec* (D146).** Tras el propose, el agente commitea el change y lo sube en la rama,
     pasa la historia (o la tarea) a *Spec* y la sesión se detiene, con un resumen breve de lo
     asumido. Es una parada de relevo, no de revisión: el change no se revisa antes del commit, sino
     en la PR. Desde *Spec* se puede implementar sin más puertas humanas.
3. **Implementar** (`/opsx:apply`). El agente trabaja **sobre la OpenSpec**, no sobre el ticket, en la
   rama de la historia y con **un commit por paso** del `tasks.md`. Con el primer commit de
   implementación abre la **PR en borrador**, que pasa la historia a *In Progress* (Linear no reacciona
   a la rama ni al push, solo a la PR).
4. **PR** (una por historia), **contra `main`**. En la descripción, `Fixes MOO-n` con el ID de la
   historia. Puertas (`linear.md` §7): lint, tipos, tests, E2E, *quality gate* de SonarQube,
   incidencias nuevas de SonarQube (`sonar-issues`), revisión de Codex y todos los hilos resueltos.
   Con el `tasks.md` completo, el agente pasa `/opsx:verify`, que comprueba la implementación contra
   el change, y `/opsx:archive`, como **últimos commits** de la PR (D145), y la pasa a *lista para
   revisar*: Codex no revisa borradores.
   - **Cada hallazgo de Codex o de SonarQube**, el agente lo **verifica** contra el código (no lo da
     por bueno). Si es real, lo arregla con un commit y contesta en el hilo con el commit; si no aplica,
     contesta por qué. Luego resuelve el hilo. En SonarQube, lo que no aplica lo marca como aceptado
     el usuario, con el motivo.
   - Lo que exige criterio (cambiar el diseño o aceptar una incidencia) se le pregunta al usuario.
   - Antes de integrar, el agente comprueba que Codex ha revisado el último push. Sin hallazgos, Codex
     no deja una revisión de GitHub, sino un comentario de `chatgpt-codex-connector` con el commit
     revisado (`commit_sha` en su bloque `codex-review-state`): tiene que coincidir con el último commit
     de la PR. Si no coincide o no hay comentario (p. ej., se ha agotado el límite de uso, y Codex no
     avisa), se pide con un comentario `@codex review` o se le dice al usuario.
5. **Integrar.** Joseba verifica la historia **de punta a punta** y la integra con el botón de GitHub;
   la historia pasa sola a *Done*. No hay PR de archivado: el change llega archivado en la misma PR.

## 5. Reglas para agentes

- **El nivel del prompt es la historia, nunca la épica.**
- **No inventar criterios:** marca como *(asumido)* lo que no tenga evidencia en el PRD (o en el PRD
  de su épica), la historia o el código.
- **Vocabulario del glosario** (PRD §8; para *PR Babysitter*, también el de su documento, §8). Un término nuevo se añade al glosario antes de usarlo.
- **No duplicar:** si algo ya está en otro sitio de la tabla del §3, enlázalo.
- **Historia → PR, paso → commit:** no mezclar dos historias en una PR ni dos pasos en un commit. Una
  tarea de una épica técnica también es una PR, y un *spike* es una PR con commits libres (§7).

## 6. OpenSpec en este repo

- **Comandos instalados** (perfil global de OpenSpec): `/opsx:propose`, `explore`, `apply`, `update`,
  `verify`, `sync` y `archive`. Solo como comandos (`.claude/commands/opsx/`), no como skills.
- **Solo se lanzan a mano.** Claude Code deja que el modelo invoque comandos por su cuenta; una regla
  `ask` en `.claude/settings.json` (`Skill(opsx:*)` y una por comando) le obliga a pedir confirmación.
- **Los comandos son generados:** no se editan a mano. `openspec update` los regenera con la versión
  instalada del CLI (al hacerlo, revisar el diff y si aparecen flujos nuevos).
- **Las convenciones viven en `openspec/config.yaml`** (`rules` por artefacto y guía de `apply`): idioma,
  trazabilidad con Linear, `(asumido)`, una sección por área, un paso por commit. Sin `context`: el
  contexto del proyecto está en `AGENTS.md`.
- **Las tareas de las épicas técnicas pueden tener su propio change** (sin historia): sus escenarios
  se trazan contra la descripción de la tarea en Linear.
- **Una tarea `Chore` no lleva change** si no añade ni cambia ningún requisito de `openspec/specs/`
  (documentación, arnés, dependencias o configuración que deja las specs como están).
  - El criterio es tocar requisitos, no el tamaño ni si tiene efecto observable.
  - Su plan va en la descripción de la tarea en Linear, y la PR explica por qué no lleva change.
  - **Si hay duda, lleva change.** Un `Refactor` lleva change siempre.

## 7. Vía del *spike*

Un *spike* es **una pregunta con un *timebox***, no un comportamiento. Por eso no pasa por las
skills de historias (caso feliz, GIVEN/WHEN/THEN, `verify-story`) ni lleva OpenSpec change: es
experimentación, y las puertas de la cadena la frenarían sin aportar nada. El porqué, en D113 de la
ficha.

**`/create-spike` → experimentar → `/close-spike`**

| | Historia | *Spike* |
|---|---|---|
| Entra por | `/create-story <épica>`, o `/create-story <issue>` para completar una captura aceptada como historia | `/create-spike <épica>`, o `/create-spike <issue>` para completar una que ya existe (una captura aceptada como `Spike`, o un *spike* anterior) |
| Lleva | Criterios, non-goals, DoD y talla | 1-3 preguntas con lo que alimenta cada una, *timebox*, entregable, non-goals y DoD de Spike |
| Tamaño | Lo juzga `verify-story`: si no cabe en una PR, se parte | *Timebox* de ½, 1 o 2 días que fija el usuario (`linear.md` §4) |
| Trabajo | Una PR, un commit por paso, con el change archivado dentro | Una rama y **una PR**, commits libres |
| Deja en `main` | Código, tests y el change archivado | Un **veredicto**: el documento en `docs/spikes/`, una D# nueva y los A#/Q# que toque |

1. **Plantear** (`/create-spike`). Sale en *Todo*, sin estimación.
2. **Experimentar.** Rama desde `main` con el nombre que propone Linear, y **PR en borrador** con el
   primer commit (el *spike* pasa a *In Progress*; no hay *Spec*). Los commits llevan `Refs MOO-n`.
   - El prototipo vive en **`.spikes/moo-n/`**, fuera de lint, tipos, tests y SonarQube, y se
     escribe lo más simple posible: es para tirarlo.
   - Las notas pueden ir ya en `docs/spikes/`.
   - Si el experimento tiene que tocar `packages/`, se toca, pero se deshace antes de cerrar.
3. **Cerrar** (`/close-spike`). El usuario aprueba el veredicto y anota el tiempo dedicado junto al
   *timebox*: solo se anota, agotarlo no obliga a nada. Lo que sale se apunta como capturas. El
   prototipo se borra de la rama y se enlaza desde la PR por su commit: con *squash*, los commits de la
   rama no llegan a `main`, pero GitHub conserva los de cada PR. El diff que queda es solo el
   veredicto, y la PR pasa a lista para revisar.
4. **PR e integrar** como cualquier otra (§4, pasos 4 y 5, sin verify ni archive), con `Fixes MOO-n`
   con el ID del *spike*.

- **Cerrar sin respuesta también es un resultado:** lo aprendido y la pregunta que queda (un Q# o una
  captura).
- **Lo que haya que conservar no se rescata de la rama:** entra por la vía normal (captura o
  historia, con su change y sus tests).
