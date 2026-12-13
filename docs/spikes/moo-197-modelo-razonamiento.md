# MOO-197 · Un modelo de razonamiento para lo que Clef deja en «exige criterio»

> *Spike* en curso. Este documento se completa al cerrar con `/close-spike`. La investigación previa
> está en [`moo-197-investigacion.md`](moo-197-investigacion.md).

## Método, fijado antes de medir (13-dic)

Esta sección se escribe antes de la primera ejecución de pago y no se cambia después. Si el método
cambia, el cambio se anota aparte, con su porqué.

### Filas (39)

| Grupo | Fuente | Filas | Etiqueta | De dónde |
|---|---|---|---|---|
| Banda | SonarQube | 18 | *real* | Las que Clef dejó en «exige criterio» con la descripción de la regla (V1 de `MOO-198`) |
| Banda | Revisor (Codex) | 11 | *real* (dentro del alcance) | Las de D124 con P1 entre 0,20 y 0,80 |
| Banda | Revisor (Codex) | 2 | *real* | Los 2 casos de la #209 de esta issue |
| Control | SonarQube | 8 | *no aplica* | Las que Clef ya acertó como *no aplica* en V1 |

- La banda no tiene ninguna fila *no aplica*. Un modelo que diga siempre que sí acertaría todas, así
  que el control es lo único que puede detectarlo.
- El revisor no tiene control: las 27 filas de alcance de D124 son todas «dentro» (BA4).

### Qué recibe cada modelo

- **La petición exacta que recibió Clef:** el mismo `state` (PR y hallazgo, con el código y la
  descripción de la regla de V1) y las mismas preguntas con sus criterios, la de la regla para
  SonarQube (D118) y P1 y P2 para el revisor (D116).
- **Un prompt fijo**, igual para los tres modelos, que pide razonar y cerrar con una línea por
  pregunta: `YES`, `NO` o `UNSURE`, y la confianza en que la respuesta es correcta, de 0,0 a 1,0 en
  pasos de 0,1. El texto está en `ask.ts` (`SYSTEM` y `userPrompt`) del prototipo.
- **Mismo contexto que Clef, a propósito:** si un modelo resuelve filas, la causa era el
  razonamiento y no el contexto.

### Modelos

| Modelo | Proveedor | Razonamiento | Precio por millón de tokens (entrada / salida) |
|---|---|---|---|
| gpt-oss:120b | Ollama Cloud | `think: medium` | 0,15 $ / 0,60 $ |
| deepseek-v4-pro | Ollama Cloud | `think: true` | 0,66 $ / 1,98 $ fuera de hora punta (1,32 $ / 3,96 $ en punta) |
| Claude Haiku 5.5 | API de Anthropic | adaptativo, esfuerzo `medium` | 0,10 $ / 0,50 $ |

- Temperatura por defecto en los tres, para que las muestras varíen.
- **Logprobs: descartados.** Una llamada de prueba con `logprobs: true` a gpt-oss:120b y a
  deepseek-v4-pro en `/api/chat` no los devuelve. La API de Anthropic no los ofrece.

### Regla (la que cuenta para el veredicto)

- **5 muestras por fila.**
- **Una pregunta se resuelve** si las 5 muestras dan la misma respuesta (`YES` o `NO`) y todas con
  confianza de 0,9 o más. Si no, sigue en duda. Una respuesta que no se puede leer cuenta como
  `UNSURE`.
- **De pregunta a clase**, con la clasificación de producción (`classify` con umbral 0,80): una
  pregunta resuelta en `YES` vale p = 1; en `NO`, p = 0; en duda, p = 0,5.
  - Se mantienen las reglas de siempre: P1 y P2 (D116) y la de severidad alta de SonarQube.
- **Error con confianza:** una fila de la banda (*real*) que sale *no aplica*, o una de control
  (*no aplica*) que sale *real*.

### Lo que se informa además (solo descriptivo)

- **Solo coincidencia:** las 5 dan la misma respuesta, sea cual sea la confianza.
- **Solo confianza declarada:** la primera muestra, con 0,9 o más.
- **Con la primera muestra como «decide siempre»:** cuántas acierta y cuántas falla.
- **Coste y tiempo:** tokens, coste y tiempo por hallazgo.

### Criterio de aceptación

- **Ninguna fila con error con confianza**, en ninguna de las 2 ejecuciones.
- Cumplido eso, el resultado es **cuántas filas de la banda resuelve como *real***, y a qué coste por
  hallazgo frente al tope de gasto (BQ5).

### Límites conocidos

- **La causa puede ser la pregunta, no el razonamiento.** Los criterios de la pregunta de la regla de
  SonarQube (D118) siguen sin recalibrar desde `MOO-76`. Aunque un modelo de razonamiento resuelva
  filas, antes de implementar un segundo paso hay que descartar que bastara con recalibrar la
  pregunta de Clef.
- **Con ~30 filas solo se puede descartar un método, no certificarlo.** Con 0 errores en 15 filas
  resueltas, la tasa de error puede llegar hasta el 18 % (cota superior al 95 %).
- **Comparar 3 modelos sobre las mismas filas también es elegir mirándolas.** Si sale un ganador, el
  veredicto lo da como provisional.

## En pausa (13-dic)

El spike se para antes de dar veredicto: primero hay que recalibrar la pregunta de Clef. Los datos de la
medición están en `.spikes/moo-197/out/resultados.md`, y el análisis por umbrales en
`.spikes/moo-197/out/umbrales.txt`.

**Lo que se sabe hasta ahora**

- **deepseek-v4-pro** es el único modelo sin errores con confianza.
  - Con la regla fijada (umbral 0,9) resuelve 11 filas en las dos ejecuciones.
  - Con 0,8, o solo con la coincidencia, resuelve 17 en ambas, también sin errores. En este modelo la
    confianza declarada no añade nada a la coincidencia de las 5 muestras. Ese umbral está elegido
    después de ver los datos: es una pista para la próxima medición, no un resultado.
  - Cuesta 0,033 $ por hallazgo fuera de hora punta y unos 0,066 $ en punta, frente al tope de 0,05 $
    por PR.
- **gpt-oss:120b** se equivoca con confianza con cualquier umbral.
- **Haiku 5.5** nunca llega a 0,9 en un *sí*. Con umbrales más bajos aparecen errores.

**Los dos bloqueos**

- **SonarQube: la pregunta.** Ni deepseek resuelve más de 5 de 18, con ningún umbral. Hay que
  recalibrar la pregunta de la regla (D118) antes de valorar un segundo modelo. La herramienta para
  hacerlo es `MOO-219` (eval reutilizable de Clef).
- **Revisor: faltan filas negativas.** deepseek resuelve 12-13 de 13, pero nunca contesta «fuera».
  Sin filas que deban salir fuera del alcance, ese resultado no se distingue de un modelo que dice
  siempre «dentro». Recalibrar la pregunta no lo arregla: hacen falta esas filas.

**Al volver**

- Si Clef, con la pregunta recalibrada, ya resuelve la banda de SonarQube como queremos, se cierra el
  spike: no se adopta un segundo modelo para SonarQube.
- Si no, se repite la medición con la pregunta nueva, añadiendo filas «fuera» para el revisor. Hay que
  fijar el método antes de medir y decidir si la regla usa solo la coincidencia.
