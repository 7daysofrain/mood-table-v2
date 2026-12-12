# Design

## Context

- **Lo que recibe hoy el modelo por incidencia** (`adapters/decision-model.ts`, `wire`): regla, nombre,
  fichero, línea, mensaje y `code`, que son 25 líneas antes y 15 después (`adapters/sonar-issues.ts`,
  `around`), más el título y la descripción de la PR. `around` también da el código del último push de
  un comentario del revisor de un push anterior (change `pr-unresolved-threads`).
- **El babysitter no habla con SonarQube.** Ve las incidencias por las anotaciones de `sonar-issues`
  (D118), y el código por `fileAt` de GitHub (D117). D114 descartó un adaptador de SonarQube para el
  contexto de las comprobaciones, y D117 la API de fuentes de SonarQube (otra dependencia y una clave,
  y el análisis puede ser de otro commit).
- **La descripción de una regla solo sale autenticado.** `api/rules/show` de SonarCloud sin token da el
  nombre, la severidad y las etiquetas, pero no `htmlDesc` ni `descriptionSections`; con un token, sí
  (comprobado el 12-dic con S9382, S5332, S7044, S8476, S4782, S3863 y S3358). El rspec público de
  SonarSource ya no existe y `rules.sonarsource.com` redirige a una página comercial.
- **Cómo viene la descripción:** en secciones (`introduction`, `root_cause`, `how_to_fix`,
  `resources`), en HTML. `root_cause` dice la premisa de la regla (de 80 a 323 palabras en las 7
  reglas). Los párrafos de excepciones no siempre están ahí: en S5332 van dentro de una de las
  variantes de `how_to_fix`, por framework.
- **Tamaños:** de los 122 ficheros de código sin tests del repo, 106 empiezan con un comentario de
  cabecera; de los 92 tests, 17. Mediana de 87 líneas, p90 de 300, el mayor `graph.ts` (1.070 líneas,
  unos 46 KB, unos 15.000 tokens). Clef tiene una ventana de 256K tokens (ficha de `clef:27b` en
  Ollama).
- **El tope:** el coste de cada petición se estima por el tamaño del `state` y las preguntas antes de
  llamar (`estimate`), así que lo que se añada al hallazgo ya cuenta en el tope sin cambiar nada.
- **La medición de D124** (`.spikes/moo-76/sonar.ts`, commit `34604d1`) ya monta cada incidencia como
  el babysitter, con `around` y `createDecisionModel`, y la pregunta a Clef.

## Goals / Non-Goals

**Goals:**

- Que el modelo vea la premisa de la regla y el porqué del código, sin cambiar la pregunta ni sus
  criterios (D118).
- Medir cada fuente por separado, para saber cuál aporta, y no integrar la que no mejora.

**Non-Goals:**

- Una dependencia del núcleo con SonarQube: la descripción la reúne el adaptador de los hallazgos,
  como el código.
- Reintentar el triaje por la descripción: si no llega, se tría sin ella.

## Decisions

### 1. La descripción de la regla, de SonarCloud con un token propio del babysitter

Un módulo nuevo del adaptador de los hallazgos, `adapters/sonar-rules.ts`, pide
`GET <SONAR_URL>/api/rules/show?key=<regla>&organization=<SONAR_ORGANIZATION>` con
`Authorization: Bearer <SONAR_TOKEN>`. `findings.ts` lo usa al leer las incidencias, como usa
`sonar-issues.ts` para el código.

- **Configuración:** `SONAR_TOKEN` (opcional), `SONAR_ORGANIZATION` (por defecto `7daysofrain`) y
  `SONAR_URL` (por defecto `https://sonarcloud.io`). Sin `SONAR_TOKEN`, no pide nada y las incidencias
  van sin descripción.
- **Un token propio y de solo lectura**, no el `SONAR_TOKEN` de la CI: un secreto por servicio, para
  revocar uno sin romper el otro.
- **Se guarda por regla en memoria** mientras el proceso vive (un `Map` de promesas, como el de los
  ficheros de un push). Solo se guarda una respuesta de SonarCloud, aunque sea una regla sin
  descripción. Un fallo (red, 5xx, 401) no se guarda, se deja en el log y la incidencia va sin
  descripción. No se reintenta: es contexto de más, y parar el triaje por él sería peor que triar
  sin él.

**Por qué ahora sí un adaptador de SonarQube,** cuando D114 y D117 lo descartaron:

- Lo que se pide es el texto de una regla, que no depende del commit ni del análisis: el problema de
  D117 (un análisis de otro commit) no aplica.
- Es la única fuente: sin token no sale, y no hay otra pública.
- La CI ya tiene un token, pero publicar la descripción desde `sonar-issues` acoplaría su contrato de
  anotaciones (10 por paso, mensajes cortos) a lo que necesita el triador.

**Descartados:** el rspec público (ya no existe), `rules.sonarsource.com` (redirige), la instancia
pública de SonarSource (pide sesión) y que la CI publique la descripción.

**Una D# nueva, D139. Matiza D114 y D117.** Va en el primer commit de `MOO-217`, y el resultado de la
medición se le añade al cerrarla (o se marca *Obsoleta* si no pasa la puerta).

### 2. Qué parte de la descripción: introducción, causa y excepciones, en texto plano

De `descriptionSections`, en este orden: `introduction`, `root_cause` y, de cualquier sección, los
párrafos que siguen a un encabezado «Exceptions» hasta el encabezado siguiente. Sin etiquetas HTML, con
las entidades resueltas y los espacios colapsados. Si no queda texto, la regla va sin descripción.

**Por qué:** es la premisa de la regla y cuándo no se cumple, que es justo lo que pregunta el modelo.
El resto de `how_to_fix` es código de ejemplo por framework, y `resources` son enlaces: en S5332
triplicaría el texto sin decir nada de la premisa. En las 7 reglas medidas son de 80 a 350 palabras
(S4782 solo trae causa; S9382, introducción y causa), unos 100-500 tokens por petición, hasta un 13 %
más sobre los 3.900 de D124.

**Descartado:** mandarlo todo, que es más simple pero mete código de otros frameworks.

### 3. El fichero entero, con un límite de seguridad de 100 KB

`sonar-issues.ts` gana una función nueva para el código de una incidencia (`around` se queda como
está, para el revisor):

- **Hasta 100 KB:** el fichero entero, numerado y con `>>` en la línea de la incidencia, que es el
  formato que se probó. Una incidencia del fichero entero, sin marca.
- **Más de 100 KB:** la cabecera del fichero (las primeras líneas que son comentario o están en
  blanco: `/*`, `*`, `//`, `#`) y, debajo, la ventana de hoy (25 antes, 15 después; las 40 primeras si
  es del fichero entero).
- **El hallazgo dice qué se mandó:** `codeScope: 'file' | 'window'`. Con `ruleDescription: null`, es lo
  que «dice qué faltó» en la traza (spec, *Una incidencia de SonarQube sin parte de su contexto se tría
  con el resto*): el estado del hilo, con cada hallazgo, ya llega a LangSmith.

**Por qué el fichero entero y no la función o un tope de líneas:** las funciones auxiliares que se
sacan para bajar la complejidad suelen estar en el mismo fichero, y encontrar la función pide un
analizador por lenguaje. Un tope de líneas sería arbitrario (no hay forma de saber si deja fuera lo
que importa). El límite no es de ahorro: el fichero más grande del repo pesa unos 46 KB, así que solo
salta con algo anómalo (un fichero generado, un JSON enorme). Una petición de 100 KB costaría unos
0,008 $, el 15 % del tope por PR, y la ventana de Clef no es el problema.

**Una D# nueva, D140. Matiza D118** (el código de 25 líneas antes a 15 después). Va en el primer commit
de `MOO-218`, con el resultado al cerrarla, como D139.

### 4. La medición: desechable, en `.spikes/moo-198/`, con 3 pasadas por variante

Es la puerta para integrar cada fuente, y donde se comprueban los criterios de `MOO-198` que dependen
de Clef (de pago y con ruido), que por eso no van en la spec ni en CI.

- **Las filas, 32:** las 20 incidencias de D124 (`.spikes/moo-76/sonar.ts`, commit `34604d1`, sin las
  dos de la #69 que repiten filas de D118); las 11 del triaje de la #209 que trae `MOO-198` (las 8 del
  push `d4f63ca` que quedaron en *exige criterio* y las 3 reales del push `46cf308`: S3863 en
  `prompt.ts:6` y `:7`, y S3358 en `main.ts:110`), y la de la #229 (S9382 en `job.ts:139`, de
  `MOO-206`). Etiqueta: arreglada, *real*; aceptada o analizada a mano como falso positivo, *no
  aplica*. S7044 cuenta como *real*. Son 24 *real* y 8 *no aplica* (2 de D124, 5 de la #209 y 1 de la
  #229). Se apuntan en este documento, con sus resultados, para que `MOO-219` y `MOO-197` las
  reutilicen.
- **Con el código de la rama:** el script monta cada incidencia con los adaptadores ya cableados
  (`findings` y `createDecisionModel`), así que mide lo mismo que se integraría. Por eso cada medición
  va después de la implementación de su sección y antes de la documentación.
- **Las variantes:** V0, la de hoy (en `main`); V1, ventana y descripción (`MOO-217`); V2, cabecera y
  ventana; V3, fichero entero (`MOO-218`). V2 y V3 llevan la descripción solo si `MOO-217` se ha
  integrado.
- **3 pasadas por variante,** cada una clasificada por separado, como en producción: el ruido de una
  pasada ronda 0,07 (D124). Un error con confianza (p ≥ 0,80 con etiqueta *no aplica*, o p ≤ 0,20 con
  etiqueta *real*) en cualquier pasada cuenta. Unas 32 filas × 4 variantes × 3 pasadas, menos de 1 $.
- **La puerta** (criterios de `MOO-198`): la variante nueva deja menos en *exige criterio* que la que
  compara en cada pasada, cualquier reducción; ninguna fila sale con confianza en la clase contraria;
  no vuelve a la franja ninguna que salía con su etiqueta (las 3 reales de la #209, entre otras);
  S4782 (`driver.ts:86`) y S8476 (`github-app.ts:70`) siguen en *exige criterio*; y las 11 de la #209,
  como un solo push, caben en el tope de 0,05 $. `MOO-217` compara V1 con V0. `MOO-218`, V3 con V2
  y, si V3 no pasa, V2 con la variante integrada.
- **Si no pasa:** se revierten los commits de código de esa sección, y su PR se integra solo con el
  resultado, como en la vía del *spike*: esta sección «Resultado de la medición», la tarea de Linear,
  la D# marcada *Obsoleta* con el motivo y su parte del delta de la spec quitada. Así el change y las
  filas llegan a `main` aunque no mejore. Si no mejora ninguna, la historia se cierra con el resultado
  negativo y `MOO-197` se desbloquea igual.
- **El script se borra antes de integrar** y la PR lo enlaza por su commit: un eval que se quede es
  `MOO-219` (non-goal de la historia).

### 5. Lo que no cambia

La pregunta `rule` y sus criterios (D118), los umbrales (D124), la regla de severidad alta, el tope de
0,05 $ y cómo se estima, sin el código *exige criterio* sin preguntar, y las 10 incidencias anotadas
como mucho.

## Risks / Trade-offs

- **[El fichero entero diluye la línea]** Con 1.000 líneas, la marca `>>` pesa menos, y la calibración
  se midió con contextos cortos. → Lo mide V3 frente a V2; si sale peor, se queda la cabecera con la
  ventana.
- **[El gasto de la PR se acumula entre pushes]** El tope es de la PR, no del push, y lo comparten
  las incidencias, los comentarios del revisor y las comprobaciones. Las 11 incidencias de la #209
  con sus ficheros enteros (48 KB en total) rondan los 62.000 tokens, unos 0,014 $: caben tres pushes
  así. Pero 10 incidencias en `graph.ts` (46 KB) serían unos 0,044 $ en un solo push, y el push
  siguiente llegaría al tope: sus hallazgos saldrían *exige criterio* por el tope, como hoy cuando no
  caben. → La puerta mide el coste de la #209; si en uso real se llega al tope, va a una tarea
  derivada (p. ej., un límite más bajo o el fichero una vez por push).
- **[Pocas filas *no aplica*]** Son 8 de 32 (2 de D124, 5 de la #209 y 1 de la #229), 7 de S9382, y
  sirvieron para elegir las ideas. → Se dice en el resultado; `MOO-219` ampliaría el conjunto.
- **[SonarCloud cambia el HTML o sus secciones]** → La descripción sale vacía y se tría sin ella, como
  hoy.
- **[Un secreto más]** → De solo lectura, propio del babysitter y opcional.
- **[Sale más código hacia el modelo]** → Ya salía la ventana y el trozo de diff del revisor, y el repo
  es público. La descripción de la regla es texto de SonarSource.

## Migration Plan

1. **Hecho (12-dic):** el mantenedor ha creado un token de SonarCloud de solo lectura para el
   babysitter, en el `.env` del checkout principal.
2. **`MOO-217`:** la descripción, medida (V0 frente a V1). Si pasa la puerta, el mantenedor pone
   `SONAR_TOKEN` en el `.env` del contenedor de casa y lo recrea desde `main`.
3. **`MOO-218`, en una rama que sale de `main`** después de integrar `MOO-217` (con el código o solo
   con el resultado): el fichero, medido (V2 y V3).

Para volver atrás, se revierte la PR. Sin `SONAR_TOKEN`, el triaje funciona sin descripción.
