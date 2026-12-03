# Tasks

> **Organización:**
> - Una tarea de Linear, `MOO-207`, con su sección y su PR contra `main`, en la rama de la historia,
>   que ya lleva este change.
> - Cada paso es un commit con `Refs MOO-207`, y la PR lleva `Fixes MOO-207`.
> - Los pasos marcados **(test en rojo)** dejan a propósito tests que fallan, y el paso siguiente los
>   pone en verde.
> - Antes de dar la sección por terminada: `pnpm lint`, `pnpm typecheck`, `pnpm test` y
>   `pnpm test:e2e` en verde.
> - Las PR de prueba no llevan `Refs MOO-n` en su descripción, para que sus avisos vayan al issue buzón.

## 1. MOO-207 · infra

- [x] 1.1 Las decisiones:
  - **`docs/idea-mood-table.md` §10:** D136 (`design.md` decisión 1), con lo descartado; una nota
    «Matizada por D136» en D71, D83 y D128. Ninguna se borra ni se renumera.

  Verificar: los enlaces llevan a su sitio; `pnpm lint` en verde.
- [x] 1.2 El módulo compartido de la App (`design.md` decisión 2), sin cambiar su comportamiento:
  `appJwt` e `installationToken` pasan de `src/fixer/github-app.ts` a `src/github-app/`, con sus
  tests; el tipo `pb-github-app` en `eslint.config.js` (lo importan `adapters` y `fixer`; él solo
  importa `core`); el *fixer* lo importa desde ahí.

  Verificar: los tests movidos en verde; `pnpm lint` (fronteras incluidas), `pnpm typecheck` y
  `pnpm test` en verde.
- [x] 1.3 **(test en rojo)** Los fallos del token de la App (`src/github-app/`):
  - la App no instalada (404) y otro 4xx al pedir la instalación o el token dan
    `GitHubRequestRejectedError`;
  - un 5xx y un error de red dan el error tal cual, que se reintenta;
  - ningún mensaje lleva el JWT.
- [x] 1.4 Los fallos del token, clasificados (`design.md` decisión 2).

  Verificar: los tests de 1.3 y los del *fixer* en verde; `pnpm lint`, `pnpm typecheck` y `pnpm test`
  en verde.
- [x] 1.5 **(test en rojo)** El proveedor del token y el cliente de la App
  (`src/adapters/app-token.test.ts` y `src/adapters/github.test.ts`, con `fetch` falso):
  - el proveedor pide un token la primera vez y lo reutiliza hasta cinco minutos antes de que caduque;
    luego pide otro;
  - dos escrituras a la vez comparten una sola petición del token;
  - con el proveedor de la App, `createComment` y `rerunFailedJobs` mandan el token de la App y no el
    PAT;
  - si el proveedor da `GitHubRequestRejectedError`, la escritura lo lanza y no hace ninguna petición
    a GitHub;
  - en el cliente de la App, un 401 da `GitHubRequestRejectedError`, no `GitHubUnauthorizedError`, y
    la escritura siguiente pide un token nuevo.
- [x] 1.6 El proveedor con caché y el 401 como rechazo en el cliente de la App (`design.md` decisión
  3).

  Verificar: los tests de 1.5 en verde; `pnpm lint`, `pnpm typecheck` y `pnpm test` en verde.
- [x] 1.7 **(test en rojo)** Quién cuenta para no repetir el resumen
  (`src/adapters/triage-summary.test.ts`), uno por escenario del requisito modificado de `pr-triage`:
  - una marca del login de la App: ya publicado;
  - una marca del mantenedor: ya publicado;
  - una marca de otra cuenta: no publicado.
- [x] 1.8 `published()` con los dos logins (`design.md` decisión 5).

  Verificar: los tests de 1.7 en verde; `pnpm lint`, `pnpm typecheck` y `pnpm test` en verde.
- [x] 1.9 **(test en rojo)** La configuración (`src/adapters/config.test.ts`):
  - sin `GITHUB_APP_CLIENT_ID` o sin `GITHUB_APP_PRIVATE_KEY_FILE`, dice qué variable falta;
  - con un fichero de clave que no se puede leer, dice cuál;
  - `GITHUB_APP_LOGIN` vale por defecto `mood-table-pr-babysitter[bot]`, también sin *fixer*;
  - `FIX_APP_LOGIN` ya no se lee.
- [x] 1.10 La configuración, el cableado y el despliegue (`design.md` decisiones 3 y 4):
  - `src/adapters/config.ts`: las tres variables; `fix.appLogin` pasa a `GITHUB_APP_LOGIN`;
  - `src/main.ts`: el segundo cliente con el proveedor de la App para `summaries.publish` y
    `checkReruns.rerun`; las lecturas y la petición de revisión, con el del PAT;
  - `compose.yaml`: el secreto `github-app-key` en los dos servicios y `GITHUB_APP_PRIVATE_KEY_FILE`
    en el babysitter;
  - `.env.example` (`GITHUB_APP_CLIENT_ID`, `GITHUB_APP_LOGIN`; el PAT dice que solo lee y pide la
    revisión) y `fixer.env.example` (el nombre del secreto).

  Verificar: los tests de 1.9 en verde; `pnpm lint`, `pnpm typecheck` y `pnpm test` en verde;
  `docker compose config` sin errores con un `.env` de ejemplo.
- [x] 1.11 La documentación:
  - **README §2.2:** `GitHubReader` (dos clientes: el PAT lee y pide la revisión; la App publica el
    resumen y relanza), `TriageSummaries`, `CheckReruns` y la configuración;
  - **§2.4:** la clave montada en los dos servicios, el secreto `github-app-key` y el permiso de
    *Actions* en la App;
  - **§2.5:** el PAT ya no escribe ni el resumen ni los relanzamientos (sin quitarle permisos), la App
    con *Actions* en escritura, y la clave la ven el babysitter y el *fixer* (D136);
  - el README del paquete;
  - `prompts.md`, con este change.

  Verificar: los enlaces llevan a su sitio; `pnpm lint` en verde.
- [x] 1.12 Prueba a mano (el escenario de que la App no puede integrar, el de la identidad de cada
  escritura y el del rechazo del relanzamiento):
  - **Antes:** dar a la App *Actions* en escritura y aceptarlo en la instalación; añadir
    `GITHUB_APP_CLIENT_ID` al `.env`; reconstruir el contenedor desde la rama.
  - **La App no puede integrar:** con un token de instalación pedido a mano desde el contenedor,
    intentar integrar una PR de prueba en verde (405) y subir un commit a `main` (GH013).
  - **Identidad:** una PR de prueba con un `test` que falla a propósito en su primer intento y un
    hallazgo real. Comprobar en GitHub que el relanzamiento lo lanza la App (`triggering_actor`), que
    el resumen y el arreglo salen a su nombre y que el `@codex review` sale a nombre del mantenedor.
  - **Rechazo del relanzamiento:** quitar a la App *Actions* en escritura y repetir con un push nuevo;
    el aviso final dice «necesita intervención» porque no ha podido relanzar, y no hay ningún
    relanzamiento a nombre del mantenedor. Volver a dar el permiso.
    **No se hizo** (decisión del mantenedor, 3-dic): los tests unitarios ya lo cubren. El
    relanzamiento solo conoce el cliente de la App (`main.ts`), así que no hay camino al PAT; un 4xx
    que no es el límite de la API, y en la App también el 401, da `GitHubRequestRejectedError`; y el
    aviso tras un relanzamiento rechazado ya existía y tiene su test. La prueba solo añadía ver qué
    código da GitHub sin el permiso (un 403, previsiblemente), a cambio de quitar y devolver el permiso.
  - **Trazas:** en LangSmith, el hilo de cada PR de prueba (README §2.4); anotar el camino de nodos y
    la foto que decidió cada paso.
  - Cerrar las PR de prueba sin integrar y borrar sus ramas; reconstruir el contenedor desde `main`
    tras integrar.

  Verificar: cada comprobación anotada en la PR de `MOO-207`, con los enlaces a las PR de prueba y a
  sus trazas.

## Workflow follow-up

- Tras integrar la PR: `/opsx:verify`, y luego `/opsx:archive` para archivar el change.
