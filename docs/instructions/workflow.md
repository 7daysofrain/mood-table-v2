# Workflow · del PRD al código

> **Cuándo leerlo:** antes de crear o modificar épicas, historias, tareas o specs de OpenSpec, y antes
> de abrir una PR. La pirámide es PRD → Épica → Historia → Tarea.

## 1. La cadena

**PRD → Épica → Historia → Tarea → OpenSpec change → PR → archive**

| Nivel | Dónde vive | Qué es | Tamaño | Quién lo escribe |
|---|---|---|---|---|
| **PRD** | `docs/PRD.md` | Qué y por qué del producto: historias H1-H5 y S1-S3, expectativas E1-E9, alcance, glosario | — | Joseba (la IA ayuda) |
| **Épica** | Linear · **issue padre** en el proyecto *Mood Table* (una por H# / S# del PRD, más dos épicas técnicas: la de *enablers*, que cuelga tareas sin historia, y *PR Babysitter*, con historias que salen de su propio documento: `linear.md` §1) | Bloque grande de capacidad = una historia del PRD (las épicas técnicas, no: `linear.md` §1) | Días/semanas | Se crea desde el PRD; las técnicas, desde su necesidad o su documento |
| **Historia** | Linear · **sub-issue** de su épica | Comportamiento observable, INVEST, criterios de aceptación en GIVEN/WHEN/THEN | 1-2 días | Joseba describe el caso feliz; la IA lo traduce a GIVEN/WHEN/THEN y busca huecos |
| **Tarea** | Linear · **sub-issue** de su historia | Cambio coherente de **un área** (backend, frontend, BD, infra…) que se revisa e integra: **una tarea = una PR** | Horas | Se planifica con la historia; la puede proponer el agente |
| **OpenSpec change** | `openspec/changes/<id>/` | El *cómo*: propuesta, delta de spec (requisitos SHALL/MUST + escenarios), diseño y `tasks.md` con **una sección por tarea**; **cada paso = un commit** | Uno por historia | La propone el agente; la revisa Joseba |
| **PR** | GitHub | Código + tests de **una tarea**; enlaza su sub-issue de Linear | Una por tarea | Agente + revisión de Joseba |

> En el PRD, H1-H5 se llaman "historias" porque son historias *de producto*. En el backlog son
> **épicas**: se descomponen en historias de 1-2 días.

> Excepciones a la cadena: las *chores* que no tocan requisitos van de la tarea a la PR sin OpenSpec
> change (§6), y los *spikes* tienen su propia vía, sin tareas ni change (§7).

> Antes de la cadena: lo que aparece a mitad de otro trabajo se apunta como **captura** con
> `/capture` y entra en la cadena cuando se clasifica, a mano (`linear.md` §2 y §5).

## 2. Granularidad: tarea → PR, paso → commit

| | Tarea (sub-issue de Linear) | Paso del `tasks.md` (OpenSpec) |
|---|---|---|
| **Qué es** | Lo que se **revisa e integra**: un cambio coherente de un área | Un paso del agente **dentro** de esa tarea |
| **Se materializa en** | **Una PR** | **Un commit** |
| **Tamaño** | Horas | Minutos |
| **Se crea** | Al planificar la historia | Al escribir la spec, cuando ya hay diseño |
| **Estado** | Automático, con su PR | Casilla que marca el agente; Linear no lo ve |

- El `tasks.md` del change se organiza **en una sección por tarea** (`## 1. MOO-16 · engine`,
  `## 2. MOO-17 · engine`, `## 3. MOO-18 · panel`). La tarea de Linear enlaza su sección; no la copia.
- Cada paso se escribe con **tamaño de commit**: un cambio con sentido propio que deja el código
  compilando. Si se trabaja con TDD, el commit con el test en rojo se marca como tal.
- En los commits se usa `Refs MOO-n` (nunca `Fixes`): solo la PR cierra la tarea.
- La historia tiene **varias PR** (una por tarea). El `openspec archive` se hace al integrar la
  **última**.
- **Excepción: un *spike*** no tiene tareas ni `tasks.md`. Es **una sola PR**, con commits libres
  (§7).

## 3. Fuente de verdad de cada cosa

Cada dato se escribe en **un solo sitio**; en los demás, se enlaza.

| Sitio | Guarda | No guarda |
|---|---|---|
| **PRD** | Qué y por qué | Estado del trabajo, criterios detallados, arquitectura |
| **`docs/pr-babysitter.md`** | Qué y por qué de la épica técnica *PR Babysitter* (hace de PRD para ella) | Lo mismo que el PRD |
| **Linear** | Backlog, jerarquía, prioridad, estimación, estado y los **criterios de aceptación de cada historia (GIVEN/WHEN/THEN)** | El contrato técnico |
| **OpenSpec** | Contrato técnico de cada cambio: requisitos y escenarios derivados de los criterios de la historia, diseño y tareas de implementación | Prioridad ni estado del backlog |
| **Documentos de diseño** ([`arquitectura.md`](../arquitectura.md), [`modelo-de-datos.md`](../modelo-de-datos.md), [`api.md`](../api.md), [`panel.md`](../panel.md), [`instalacion.md`](../instalacion.md)) | Diseño del sistema: arquitectura, modelo de datos, API, panel e instalación | Requisitos de producto (si discrepa del PRD, **manda el PRD**) |
| **README** | La entrada al repo: qué es, arranque rápido y enlaces a la documentación | Diseño ni requisitos: los enlaza |
| **Ficha** (`docs/idea-mood-table.md`) | Registro de decisiones con su porqué | Instrucciones de trabajo |

**Documentos fuente.** El PRD y `docs/pr-babysitter.md` son los **documentos fuente** de las épicas:
cada épica saca su qué y su porqué de uno de ellos. Un documento fuente se cita por su **ID** y el
número de sección (`PRD §5.4`, `PB §5.3`), y sus elementos, por su propio ID (E3, BA2). Esta tabla
es el único sitio que dice en qué sección está cada parte: quien la necesite (p. ej. las skills de
historias) la lee aquí y no lleva los números escritos. Si un documento se renumera, la tabla se
actualiza en el mismo commit.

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

1. **Refinar (Linear):** crear, refinar y estimar la historia. Cada paso es una skill (`linear.md` §5); el
   protocolo vive en ella.
   - **Reparto:** Joseba escribe el caso feliz y elige los criterios; la IA lo traduce a
     GIVEN/WHEN/THEN sin añadir comportamiento y busca huecos.
   - **Sale a *Todo*** cuando pasa INVEST y tiene criterios, non-goals, DoD, estimación y sus
     **tareas** (una por área y por PR, §2).
2. **Especificar** (estado *Todo* → *Spec*). Se crea **desde `main`** la rama con su ID de Linear (la
   que propone Linear, p. ej. `7daysofrain/moo-16-arrancar-el-motor-con-una-tira-virtual-y-el-efecto`) y la historia
   se especifica en un **OpenSpec change** (`/opsx:explore`, `/opsx:propose`), con un `tasks.md` que
   tiene una sección por tarea.
   - **Mientras se define, sigue en *Todo*:** no hay nada en el repo que otra persona pueda ver. Si venía
     de *Backlog* (un *enabler* sin refinar), el agente la pasa a *Todo* al crear la rama.
   - **Joseba revisa el change antes de commitearlo**; las correcciones (p. ej. un escenario
     *(asumido)* que se cae) se hacen con `/opsx:update`.
   - **El commit del change es la aprobación.** Al subirlo, el agente pasa la historia (o la tarea, si es
     un *enabler*) a *Spec*: desde ahí se puede implementar sin más puertas humanas.
3. **Implementar** (`/opsx:apply`). El agente trabaja **sobre la OpenSpec**, no sobre el ticket, en la
   rama de la tarea y con **un commit por paso** del `tasks.md`. Con el primer commit de
   implementación abre la **PR en borrador**, que pasa la tarea a *In Progress* (Linear no reacciona a
   la rama ni al push, solo a la PR).
4. **PR** (una por tarea), **contra `main`**. En la descripción, `Fixes MOO-n` con el ID de la tarea.
   Puertas (`linear.md` §7): lint, tipos, tests, E2E, *quality gate* de SonarQube, incidencias nuevas
   de SonarQube (`sonar-issues`), revisión de Codex y todos los hilos resueltos. Se pasa a *lista
   para revisar* cuando el `tasks.md` está completo: Codex no revisa borradores.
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
5. **Integrar.** Joseba integra cada PR con el botón de GitHub y la tarea pasa sola a *Done*. Con la
   última, la historia queda completa: `/opsx:verify` comprueba la implementación contra el change y
   `/opsx:archive` la archiva. Como el *ruleset* no deja subir directo a `main`, el archivado va en
   una rama `…-archivar-change` que sale de `main`, con `Refs MOO-n` y una PR pequeña que también
   integra Joseba.

## 5. Reglas para agentes

- **El nivel del prompt es la historia, nunca la épica.**
- **No inventar criterios:** marca como *(asumido)* lo que no tenga evidencia en el PRD (o en
  `docs/pr-babysitter.md`, para su épica), la historia o el código.
- **Vocabulario del glosario** (PRD §8; para *PR Babysitter*, también el de su documento, §8). Un término nuevo se añade al glosario antes de usarlo.
- **No duplicar:** si algo ya está en otro sitio de la tabla del §3, enlázalo.
- **Tarea → PR, paso → commit:** no mezclar dos tareas en una PR ni dos pasos en un commit. Un
  *spike* es una PR con commits libres (§7).

## 6. OpenSpec en este repo

- **Comandos instalados** (perfil global de OpenSpec): `/opsx:propose`, `explore`, `apply`, `update`,
  `verify`, `sync` y `archive`. Solo como comandos (`.claude/commands/opsx/`), no como skills.
- **Solo se lanzan a mano.** Claude Code deja que el modelo invoque comandos por su cuenta; una regla
  `ask` en `.claude/settings.json` (`Skill(opsx:*)` y una por comando) le obliga a pedir confirmación.
- **Los comandos son generados:** no se editan a mano. `openspec update` los regenera con la versión
  instalada del CLI (al hacerlo, revisar el diff y si aparecen flujos nuevos).
- **Las convenciones viven en `openspec/config.yaml`** (`rules` por artefacto y guía de `apply`): idioma,
  trazabilidad con Linear, `(asumido)`, una sección por tarea, un paso por commit. Sin `context`: el
  contexto del proyecto está en `AGENTS.md`.
- **Los *enablers* pueden tener su propio change** (sin historia): sus escenarios se trazan contra la
  descripción de la tarea en Linear.
- **Una tarea `Chore` no lleva change** si no añade ni cambia ningún requisito de `openspec/specs/`
  (documentación, arnés, dependencias o configuración que deja las specs como están).
  - El criterio es tocar requisitos, no el tamaño ni si tiene efecto observable.
  - Su plan va en la descripción de la tarea en Linear, y la PR explica por qué no lleva change.
  - **Si hay duda, lleva change.** Un `Refactor` lleva change siempre.

## 7. Vía del *spike*

Un *spike* es **una pregunta con un *timebox***, no un comportamiento. Por eso no pasa por las
skills de historias (caso feliz, GIVEN/WHEN/THEN, INVEST, planning poker) ni lleva tareas ni
OpenSpec change: es experimentación, y las puertas de la cadena la frenarían sin aportar nada.
El porqué, en D113 de la ficha.

**`/create-spike` → experimentar → `/close-spike`**

| | Historia | *Spike* |
|---|---|---|
| Entra por | `/create-story <épica>`, o `/create-story <issue>` para completar una captura aceptada como historia | `/create-spike <épica>`, o `/create-spike <issue>` para completar una que ya existe (una captura aceptada como `Spike`, o un *spike* anterior) |
| Lleva | Criterios, non-goals, DoD, estimación y tareas | 1-3 preguntas con lo que alimenta cada una, *timebox*, entregable, non-goals y DoD de Spike |
| Tamaño | Estimación Fibonacci, ≤ 8 | *Timebox* de ½, 1 o 2 días que fija el usuario (`linear.md` §4) |
| Trabajo | Una PR por tarea, un commit por paso | Una rama y **una PR**, commits libres |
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
4. **PR e integrar** como cualquier otra (§4, pasos 4 y 5), con `Fixes MOO-n` con el ID del *spike*.

- **Cerrar sin respuesta también es un resultado:** lo aprendido y la pregunta que queda (un Q# o una
  captura).
- **Lo que haya que conservar no se rescata de la rama:** entra por la vía normal (captura o
  historia, con su change y sus tests).
