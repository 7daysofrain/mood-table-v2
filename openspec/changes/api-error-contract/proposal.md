# Proposal

> **Origen:** tarea [`MOO-208`](https://linear.app/7daysofrain/issue/MOO-208/responder-los-404-415-y-413-de-fastify-con-el-contrato-message-de-la)
> · Responder los 404, 415 y 413 de Fastify con el contrato `{ message }` de la API · épica técnica
> **EN** (`MOO-27`), tipo `Bug`. Sale de la corrección de la entrega final del máster.

## Why

`docs/api.md` promete que los errores de la API responden `{ "message": "…" }`, pero solo lo cumplen
los que escribe el motor (400, 404 de una tira, 409). Los que genera Fastify salen con su propio
formato (`{ statusCode, code, error, message }`) y en inglés: el 404 de una ruta de la API que no
existe, el 415 de un cuerpo que no es JSON y el 413 de un cuerpo demasiado grande. Quien llama a la
API no puede leer todos sus errores de la misma forma. A la vez, los mensajes que sí escribe el motor
están en español, y quien los lee es quien programa contra la API, como los ids de los efectos, que
ya están en inglés (D52).

## What Changes

- **Todos los errores `4xx` de la API responden `{ "message": "…" }`**, también:
  - el **404** de una ruta bajo `/api/` que no existe, con cualquier método;
  - el **415** de un cuerpo con un `Content-Type` que la API no acepta;
  - el **413** de un cuerpo de más de 1 MiB (el límite de Fastify, que no cambia);
  - el **400** de una URL mal codificada, y los de una ruta que no existe con un cuerpo que no es JSON.
- **Los mensajes de error de la API pasan a inglés** (D150): los de los 400, 404 y 409 de hoy, el
  detalle de por qué unos valores no cumplen el esquema del efecto activo y los nuevos. La tabla de
  errores de `docs/api.md` se pone al día, con los ejemplos en inglés y las filas nuevas.

## Non-goals

- **Lo que no es API no cambia:** el panel (`@fastify/static`), el visor (`/ws`) y `/audio`, ni sus
  404. Una ruta que no existe fuera de `/api/` sigue respondiendo como hoy.
- **Los errores de arranque y los logs del motor siguen en español**: los lee quien maneja la mesa,
  no quien llama a la API. Incluye los del fichero de configuración, también cuando dicen lo mismo
  que la API (un efecto reactivo sin fuente de audio).
- **Las descripciones del OpenAPI** (`summary`, `description`) siguen en español: son documentación,
  como `docs/api.md`, no mensajes de la API.
- **Los 5xx** no entran: son fallos del motor, no parte del contrato, y siguen como hoy.
- **No cambia ningún código de estado** ni el límite del cuerpo: solo la forma y el idioma del
  mensaje.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `instrument-control`: un requisito nuevo, el contrato de errores de toda la API, con los 404 de
  ruta inexistente, 415 y 413, y los mensajes en inglés. Los requisitos de cada ruta no cambian: sus
  escenarios dicen qué nombra el mensaje, no en qué idioma.

`intensity` tampoco cambia: su ruta queda cubierta por el requisito nuevo, que es de toda la API.

## Impact

- `packages/engine/src/adapters/server.ts`: un manejador de rutas no encontradas en la raíz y el
  manejador de errores de la API, que da forma también a los 415 y 413; los mensajes, en inglés.
- `packages/engine/src/core/control.ts`: el detalle de por qué unos valores no cumplen el esquema,
  en inglés (solo lo usa la ruta de valores).
- Tests de `server.test.ts` y `control.test.ts`.
- `docs/api.md` (tabla de errores) y `docs/idea-mood-table.md` §10 (**D150**).
- Sin cambios en `@moodtable/shared`, en el panel (no muestra estos mensajes) ni en `docs/openapi.yaml`.
