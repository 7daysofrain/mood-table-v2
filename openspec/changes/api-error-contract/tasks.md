# Tasks

> Una tarea de Linear (`MOO-208`), una PR contra `main` con `Fixes MOO-208`. Cada paso es un commit con
> `Refs MOO-208`. Un paso marcado **(test en rojo)** deja a propósito tests que fallan, y el siguiente
> los pone en verde. Antes de dar la sección por terminada: `pnpm lint`, `pnpm typecheck`, `pnpm test`
> y `pnpm test:e2e` en verde.
>
> **En el commit del change:** **D150** en `docs/idea-mood-table.md` §10, con el texto de la decisión 4
> de `design.md`.
>
> Tras el último paso, `/opsx:verify` y `/opsx:archive`, como últimos commits de la misma PR.

## 1. engine

- [x] 1.1 **(test en rojo)** Tests del contrato en `packages/engine/src/adapters/server.test.ts`, con el
  panel construido (el `panelDir` de los tests), cada uno comprobando que el cuerpo es exactamente
  `{ message }` con un texto no vacío:
  - `404` de `PUT /api/strips` y de `GET /api/nada` (este último lo atrapa hoy `@fastify/static`,
    decisión 1), con un mensaje que nombra el método y la ruta, sin la *query*;
  - `415` de `PUT /api/strips/demo/effect` con `Content-Type: application/xml`, y la tira sigue con su
    efecto;
  - `413` de `PUT /api/intensity` con un cuerpo JSON de más de 1 MiB, y la intensidad no cambia;
  - lo que no es API no cambia: `GET /audio` sin fichero sigue en texto plano, y `GET /nada.js`
    responde el `404` de Fastify (`message`, `error` y `statusCode`).

  Verificar: fallan los de `404`, `415` y `413` de la API; los de lo que no es API y el resto, en verde.
- [x] 1.2 El contrato en `packages/engine/src/adapters/server.ts`: `setNotFoundHandler` en la raíz que
  decide por la ruta (decisión 1), y el `413` y el `415` en el `setErrorHandler` de la API (decisión 2),
  con sus mensajes ya en inglés. En `docs/api.md`, las filas nuevas de la tabla de errores (`404` de
  una ruta que no existe, `415` y `413`) y la frase del contrato, que pasa a decir que vale para toda
  ruta bajo `/api/`.
  Verificar: los tests de 1.1 pasan.
- [x] 1.3 **(test en rojo)** Los mensajes de los tests que ya existen, en inglés: los de la API en
  `server.test.ts` (efecto que no existe, tira que no existe, efecto reactivo sin fuente de audio,
  cuerpos no válidos de cada ruta, valores fuera de esquema) y los de `invalidReason` en
  `packages/engine/src/core/control.test.ts`. Los de arranque (`config-file.test.ts`,
  `restore.test.ts`) no se tocan.
  Verificar: fallan solo los tests cambiados.
- [x] 1.4 Los mensajes, en inglés, donde están (decisión 3): las constantes y los mensajes de las rutas
  en `server.ts`, y `describeError` e `invalidReason` en `core/control.ts`. En `docs/api.md`, los
  ejemplos de `message` de la tabla de errores y el mensaje del cuerpo de valores sin objeto JSON, en
  inglés.
  Verificar: los tests de 1.3 pasan; `pnpm test` entero en verde (también `config-file.test.ts` y
  `restore.test.ts`, que siguen en español), y `docs/openapi.yaml` no cambia.

> **Hallazgos de `/opsx:verify`** (antes del archivo): en una ruta de la API que no existe, un cuerpo
> JSON roto o de más de 1 MiB, y una URL de la API mal codificada, salían con el formato de Fastify.
> Entran en el requisito (todo `4xx` bajo `/api/`): decisiones 5 y 6 de `design.md`.

- [x] 1.5 **(test en rojo)** En `server.test.ts`: `PUT /api/nada` con un JSON roto (`400`) y con un
  cuerpo de más de 1 MiB (`413`), y `PUT /api/strips/%zz/effect` (`400`), con solo `{ message }`; una
  URL mal codificada fuera de la API (`GET /%zz`) sigue con el `400` de Fastify.
  Verificar: fallan los tres de la API; el de fuera, en verde.
- [ ] 1.6 Un `setErrorHandler` en la raíz que da forma a los `4xx` de la API que no llegan al plugin
  (decisión 5), y `frameworkErrors` en `Fastify()` para las URL mal codificadas (decisión 6).
  Verificar: los tests de 1.5 pasan, y `pnpm test` entero en verde.
