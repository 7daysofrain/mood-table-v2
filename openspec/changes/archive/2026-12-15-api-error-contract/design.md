# Design

## Context

La API vive en un plugin de Fastify (`apiPlugin`, `packages/engine/src/adapters/server.ts`), registrado
sin prefijo y con sus rutas escritas enteras (`/api/strips/:stripId/effect`, `/api/strips/:stripId/values`,
`/api/intensity`). Su `setErrorHandler` solo da forma a los `400` y relanza el resto, que acaba en el
manejador por defecto de Fastify. No hay `setNotFoundHandler` en ningún sitio.

Lo comprobado con Fastify y `@fastify/static` antes de escribir esto (15-dic, `app.inject`):

- Un `413` (`FST_ERR_CTP_BODY_TOO_LARGE`) o un `415` (`FST_ERR_CTP_INVALID_MEDIA_TYPE`) de una ruta de la
  API llegan al `setErrorHandler` del plugin: el cuerpo se lee ya en el contexto de la ruta.
- Un `setNotFoundHandler` en un plugin **sin prefijo** atrapa todas las rutas que no existen, también
  las de fuera de `/api/`. Con prefijo `/api` solo atrapa las de la API, **pero no los `GET`**: el
  comodín de `@fastify/static` (`GET /*`) se queda con `GET /api/nada`, no encuentra el fichero y llama
  a `reply.callNotFound()`, que usa el manejador de su contexto, la raíz. Con un manejador solo en el
  plugin de la API, `GET /api/nada` seguiría saliendo con el formato de Fastify.

## Goals / Non-Goals

**Goals:**

- Que el contrato `{ message }` valga para todos los errores de la API, también los que no son de
  ninguna ruta, sin tocar lo que no es API.
- Que todos los mensajes de error de la API estén en inglés.

**Non-Goals:** los de `proposal.md`. En resumen: lo que no es API, los errores de arranque, los logs,
las descripciones del OpenAPI y los `5xx` siguen como están.

## Decisions

### 1. El `404` de una ruta que no existe, en un solo manejador en la raíz

`app.setNotFoundHandler` en la raíz decide por la ruta: si empieza por `/api/` (o es `/api`), responde
`404` con `{ message }`; si no, responde lo mismo que Fastify por defecto
(`{ message: "Route GET:/x not found", error: "Not Found", statusCode: 404 }`), para que lo que no es API
no cambie.

- Es el único sitio al que llegan las dos vías: las rutas que no existen y los `GET` que suelta
  `@fastify/static`.
- El mensaje nombra el método y la ruta, sin la *query*: `the API has no route PUT /api/strips`.
- **Descartados:** un manejador en el plugin con prefijo `/api` (no ve los `GET`, por el comodín del
  panel); los dos a la vez (dos sitios para una misma regla); `wildcard: false` en `@fastify/static`
  (registra una ruta por fichero al arrancar, y un panel reconstruido con el motor en marcha dejaría de
  servirse).

### 2. El `413` y el `415`, en un manejador de errores de la raíz

El `setErrorHandler` del plugin de la API sigue respondiendo solo los `400` de sus rutas, con lo que
pide cada una, y deja subir lo demás. Un `setErrorHandler` en la raíz (`apiError`) responde los `4xx`
de una ruta bajo `/api/` con `{ message }`, y deja los `5xx` y lo que no es API al manejador por
defecto. No se pasa el `message` de Fastify cuando hay uno nuestro: está escrito para quien programa
Fastify, no para quien llama a la API.

- `415`: `the body must be JSON (Content-Type: application/json)`.
- `413`: `the body is larger than 1 MiB`. El límite es el de Fastify por defecto (`bodyLimit`, 1 MiB),
  que no cambia; el mensaje lo dice porque quien llama no lo conoce.
- **Primero iban en el manejador del plugin**; se movieron a la raíz con la decisión 5, para que haya
  un solo sitio que los responda.

### 3. Los mensajes, en inglés, en el mismo sitio que hoy

Se traducen donde están, sin moverlos ni crear un catálogo de mensajes:

- `server.ts`: los cuerpos no válidos de cada ruta, el efecto que no existe (con los que hay), la tira
  que no existe, el efecto reactivo sin fuente de audio y el prefijo de los valores no válidos.
- `core/control.ts`, `describeError` e `invalidReason`: el detalle de por qué unos valores no cumplen el
  esquema. Solo lo usa `setValues`, la orden de la ruta de valores; la restauración del estado al
  arrancar tiene sus propios mensajes (`core/restore.ts`), que siguen en español.

El efecto reactivo sin fuente de audio se dice hoy igual en la API y en el fichero de configuración
(decisión 5 de `virtual-strip-audio-file`). Tras este change ya no: la API en inglés y el arranque en
español. Es la frontera de D150, no un descuido.

Los textos usan comillas rectas para los nombres que pone quien llama (`strip "luces" does not exist`) y
acento grave para los ids y campos del motor (`` `period` must be <= 20 ``), como hoy.

### 4. D150 en `docs/idea-mood-table.md`

**Sí, es una D#.** Fija el idioma de la API para lo que venga después:

> **D150 · Los mensajes de error de la API están en inglés; los errores de arranque y los logs del
> motor, en español.** Los lee quien programa contra la API, como los ids de los efectos (D52). Los de
> arranque y los logs los lee quien maneja la mesa. Las descripciones del OpenAPI son documentación y
> siguen en español, como `docs/api.md`. `MOO-208`, change `api-error-contract`; decidido por el usuario
> el 15-dic al clasificarla.

### 5. Los `4xx` de una ruta de la API que no existe *(hallazgo de `/opsx:verify`)*

Fastify lee el cuerpo antes de saber que la ruta no existe. En `PUT /api/nada`, un JSON roto da un
`400` y un cuerpo de más de 1 MiB un `413`, y los dos se lanzan en el contexto de la raíz, no en el del
plugin. Los recoge `apiError` (decisión 2): un cuerpo que no es JSON se dice
`the body is not valid JSON`, y cualquier otro `4xx` de Fastify bajo `/api/`, con su propio mensaje,
que ya está en inglés.

### 6. Una URL mal codificada *(hallazgo de `/opsx:verify`)*

Una URL como `/api/strips/%zz/effect` falla antes de buscar la ruta (`FST_ERR_BAD_URL`) y no pasa por
ningún manejador de errores. Fastify la deja en manos de `frameworkErrors`, una opción de `Fastify()`:
si la ruta es de la API responde `400` con `the URL is not valid`; si no, como Fastify por defecto.

## Risks / Trade-offs

- **El `404` de lo que no es API se escribe a mano** para que no cambie. Si Fastify cambia su forma por
  defecto en otra versión, el nuestro se quedará como está. Lo aceptamos: no forma parte de ningún
  contrato, y el test de «lo que no es API no cambia» lo comprueba con `/audio`, que tiene su propio
  `404`, y con una ruta del panel que no existe.
- **Un cliente que leyera los mensajes en español dejaría de entenderlos.** No hay ninguno: el panel no
  muestra estos mensajes (solo mira el código de estado) y la API no tiene más clientes.
