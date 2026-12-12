# Proposal

> **Origen:** historia [`MOO-198`](https://linear.app/7daysofrain/issue/MOO-198/triar-cada-incidencia-de-sonarqube-con-el-contexto-de-su-fichero-y-de)
> · Triar cada incidencia de SonarQube con el contexto de su fichero y de su regla · épica **PB**
> (`MOO-67`, BH2) · expectativas **BE3**, **BE1** y **BE8** (`docs/pr-babysitter.md` §3). Sale de
> `MOO-193` (PR #209). Tareas: `MOO-217` (la descripción de la regla, `infra`) y `MOO-218` (el
> fichero, `infra`).

## Why

Casi todas las incidencias de SonarQube acaban en *exige criterio*: en D124, 15 de las 18 *real* y 1
de las 2 *no aplica*; en el triaje de la #209, 8 de 11. Clef solo ve la regla, su nombre, el mensaje y
40 líneas alrededor de la incidencia, y le falta justo lo que decide la pregunta: **qué premisa tiene
la regla** (S9382 avisa de operaciones *independientes* en un bucle) y **por qué el código es así**
(la cabecera de `worker.ts` dice «un trabajo a la vez», fuera de la ventana). Hay que mejorar ese
contexto y medirlo antes de decidir si hace falta un segundo modelo (`MOO-197`, que espera a esta).

## What Changes

- **La descripción de la regla llega al modelo de decisión:** su introducción, su causa
  (`root_cause`) y los párrafos de excepciones, en texto plano, leídos de SonarCloud
  (`api/rules/show`) con un token de solo lectura propio del sistema. SonarCloud no la da sin
  autenticar (comprobado el 12-dic). Se guarda por regla mientras el proceso vive.
- ~~**El fichero entero llega en lugar de la ventana de 40 líneas**, con la línea de la incidencia
  marcada, hasta un límite de seguridad de 100 KB. Por encima, la cabecera del fichero y la ventana
  de hoy.~~ **Descartado al medirlo (12-dic):** no mejora el triaje (D140, `design.md`, «Resultado de
  la medición»).
- **Lo que falta no cambia la clase:** si SonarCloud no da la descripción, o el fichero pasa del
  límite, la incidencia se tría con lo que sí se ha reunido, como hoy, y el hallazgo registra qué
  faltó. Sin el código, sigue saliendo *exige criterio* sin preguntar, como hoy.
- **Cada fuente se mide antes de integrarse**, contra las 32 incidencias ya etiquetadas, con una
  medición desechable en `.spikes/moo-198/`. Es donde se comprueban los criterios de la historia que
  dependen del modelo. La que no saca incidencias de *exige criterio*, o mete un error con confianza,
  no se integra: su PR lleva solo el resultado.
- **Configuración nueva:** `SONAR_TOKEN` en el `.env` del babysitter, y la organización de SonarCloud.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `pr-triage`: lo que recibe el modelo de decisión por cada incidencia nueva de SonarQube (la
  descripción de su regla y el fichero entero, con su límite de seguridad), y qué pasa cuando falta
  parte de ese contexto.

## Non-goals

Tomados de la historia `MOO-198`:

- **Seguir referencias a otros ficheros**, como las definiciones de tipos: fuera por coste. S4782
  seguirá en *exige criterio*.
- **Un segundo modelo** para lo que siga en *exige criterio*: `MOO-197`.
- **Cambiar los umbrales del triaje** (0,80 y 0,20, D124) o la regla de severidad alta.
- **El contexto de los comentarios del revisor y de las comprobaciones:** solo cambian las
  incidencias de SonarQube. El *quality gate* es `MOO-196`.
- **Cambiar la pregunta de la regla o sus criterios (D118):** si cambian a la vez que el contexto, la
  medida no dice cuál de los dos mejoró el triaje.
- **Un eval reutilizable de Clef** con el conjunto etiquetado: la medición es desechable. Es la
  captura `MOO-219`.

## Impact

- **Código** (`packages/pr-babysitter`):
  - `src/core/triage.ts`: el hallazgo `sonarIssue` gana la descripción de la regla y el alcance del
    código (fichero entero o ventana).
  - `src/adapters/`: `sonar-rules.ts` (nuevo: lee la descripción de SonarCloud, la reduce a sus
    secciones y la guarda por regla), `sonar-issues.ts` (el fichero entero con su límite, o la
    cabecera y la ventana), `findings.ts` (las une), `decision-model.ts` (las manda en el `state`) y
    `config.ts` (`SONAR_TOKEN` y la organización).
  - `src/main.ts` y `src/studio.ts`, para el montaje; `.env.example`.
- **Peticiones a SonarCloud:** una por regla distinta mientras el proceso vive.
- **Peticiones al modelo de decisión:** más tokens por incidencia. En D124 cada una rondaba los 3.900
  tokens; la descripción añade unos 100-500, y el fichero entero hasta unos 15.000 con el fichero más
  grande de hoy (`graph.ts`, 46 KB). Las 11 incidencias de la #209 rondarían 0,014 $; 10 en `graph.ts`,
  0,044 $ en un solo push. El tope de 0,05 $ es de la PR entera, así que en ese peor caso el push
  siguiente llegaría al tope (`design.md`, *Risks*).
- **Documentación:** `docs/arquitectura.md` (§2 «PR Babysitter»: el adaptador nuevo y lo que recibe
  el modelo; §4 «PR Babysitter»: la configuración nueva; §5 «En el PR Babysitter»: el token nuevo y
  qué sale hacia el modelo), `docs/umbrales-para-specs.md` (el fichero entero y el límite de 100 KB,
  en lugar de la ventana) y `docs/idea-mood-table.md` §10 (D139 y D140).
- **Tests E2E:** ninguno. Vitest con fixtures y un modelo de decisión falso; la medición, a mano
  contra Clef (`tasks.md`).
