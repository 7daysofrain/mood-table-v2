# Design

> La decisión 1 la tomó el usuario al explorar el change (1-dic): la clave compartida (opción A), el
> token sin recortar («el babysitter y el *fixer* en realidad son el mismo sistema») y los rechazos como
> hoy, sin aviso nuevo. Es D136. Las demás se toman al escribir el change y se revisan con él.

## Context

- **Hoy hay dos identidades en GitHub:**
  - el PAT del mantenedor (`GITHUB_TOKEN`, `.env`), con el que el babysitter lee todo y escribe tres
    cosas: la petición de revisión, el resumen del triaje (`createComment`) y los relanzamientos
    (`rerunFailedJobs`);
  - la GitHub App `mood-table-pr-babysitter` (D128), con *Contents* y *Pull requests* en escritura, que
    solo usa el *fixer* para leer la PR y subir los arreglos.
- **El cliente de GitHub ya pide el token a un proveedor en cada petición** (`createGitHubReader`,
  `src/adapters/github.ts`), pensado para cambiarlo por el de una App «sin tocar nada más». Un 401 da
  `GitHubUnauthorizedError` y el *driver* avisa una vez de que el token ha caducado (D71). Otro 4xx que
  no sea el límite de la API da `GitHubRequestRejectedError`.
- **El token de la App** lo saca `installationToken` (`src/fixer/github-app.ts`): un JWT firmado con la
  clave, la instalación del repo y un token de una hora. Si la App no está instalada o GitHub rechaza
  la petición, lanza un `Error` genérico.
- **La clave privada** es un secreto del compose (`fixer-app-key`, de
  `~/.config/pr-babysitter/app-private-key.pem`) montado solo en el *fixer*. Su *client ID* va en
  `fixer.env`. El babysitter conoce el login de la App (`FIX_APP_LOGIN`) solo si hay *fixer*, para
  contar las vueltas del arreglo.
- **Reglas de fronteras** (`eslint.config.js`): `adapters` importa `adapters` y `core`; `fixer`
  importa `fixer` y `core`; solo `main.ts` ve `core` y `adapters`. Ni `adapters` ni `fixer` pueden
  importarse entre sí.
- **Qué hace hoy un rechazo:**
  - el resumen (`publicarResumen`): lo deja en el log y el aviso final sale igual; otro fallo deja el
    nodo pendiente y se reintenta;
  - el relanzamiento (`relanzar`): la PR necesita intervención y el aviso dice que no ha podido
    relanzar; otro fallo se reintenta con la foto siguiente.
- **`published()`** (`src/adapters/triage-summary.ts`) solo cuenta las marcas de los comentarios del
  mantenedor, para que una marca copiada por otra cuenta no impida publicar (BE6).

## Goals / Non-Goals

**Goals:**

- El resumen y los relanzamientos, con el token de la App; las lecturas y la petición de revisión,
  con el PAT, sin cambios.
- El núcleo no cambia: los puertos `TriageSummaries` y `CheckReruns` y el grafo se quedan como están.
- Un fallo de la App nunca cae al PAT y nunca deja una PR colgada.

**Non-Goals:**

- Leer GitHub con la App: las lecturas siguen con el PAT (el `@codex review` lo necesita igual, y
  cambiar las lecturas no se ve desde fuera).
- Unificar el *client ID* en un solo fichero de entorno: cada servicio sigue con el suyo.

## Decisions

### 1. Una sola identidad del sistema en GitHub: la App, salvo la petición de revisión (D136)

El babysitter y el *fixer* son un solo sistema. Todo lo que el sistema escribe en GitHub sale a nombre
de la App, salvo el `@codex review`, que sigue con el PAT porque Codex no atiende a una App (BA7). El
babysitter monta la misma clave privada que el *fixer* y usa el token de instalación tal cual, con
todos los permisos de la App (*Contents*, *Pull requests* y *Actions* en escritura). El *fixer* también
recibe *Actions* en escritura; su agente no ve el token (lo usa el *worker*, y el token está en la
lista de secretos que se enmascaran). Lo que impide integrar sigue siendo el *ruleset* sobre `main`.

Si GitHub rechaza una escritura de la App, o no da su token de un modo que no se arregla solo, se
trata como hoy un rechazo: sin aviso nuevo al buzón y sin caer al PAT.

- **Alternativas descartadas:**
  - **Que el *fixer* emita tokens recortados para el babysitter** por la red interna: la clave no se
    mueve, pero el resumen depende de que el *fixer* esté en marcha, y sin `FIXER_URL` no habría
    resumen.
  - **Una segunda App solo para el babysitter:** mínimo privilegio garantizado por GitHub, pero otra
    App que registrar, instalar y guardar, dos nombres de bot, y contradice el criterio de la historia
    (el arreglo y el resumen, a nombre de la misma App).
  - **Recortar los permisos del token** (`permissions` al pedirlo): protege si se filtra un token del
    babysitter, no si alguien toma el proceso, que tiene la clave. El usuario lo descartó: es el mismo
    sistema.
  - **Un aviso nuevo al buzón cuando la App no puede escribir:** comportamiento nuevo, fuera de un
    cambio de identidad. Un relanzamiento rechazado ya se ve en el aviso final; un resumen rechazado
    solo queda en el log, y se acepta.
- **D#:** sí, **D136**, que matiza D71 (una identidad más escribe en GitHub), D83 (el PAT solo pide la
  revisión) y D128 (la App también comenta y relanza, con *Actions* en escritura, y la clave la ven los
  dos servicios).

### 2. El token de la App, en un módulo que comparten el babysitter y el *fixer*

`appJwt` e `installationToken` salen de `src/fixer/github-app.ts` a un módulo propio,
`src/github-app/`, con un tipo nuevo en la regla de fronteras (`pb-github-app`): lo pueden importar
`adapters` y `fixer`, y él solo importa `core` y a sí mismo. Las lecturas de la PR que hace el *fixer*
con el token (`pullRequestBranch`, `pullRequestState`, `isCurrent`) se quedan en `fixer`.

`installationToken` distingue los fallos que no se arreglan solos de los pasajeros: la App no
instalada (404) u otro 4xx de GitHub, frente a la red, un 5xx o el límite de la API. Los primeros dan
`GitHubRequestRejectedError` (de `core/ports.ts`); los segundos, el error tal cual.

- **Alternativas descartadas:**
  - **Dejar que `fixer` importe `adapters`**, o al revés: abre la frontera entera para dos funciones.
  - **Copiar las dos funciones** en `adapters`: dos sitios que firman el JWT, y un arreglo en uno se
    olvidaría en el otro.
- **D#:** no; es organización del código.

### 3. Un proveedor del token de la App con caché, y un segundo cliente de GitHub con él

Un adaptador nuevo (`src/adapters/app-token.ts`) da el token de la App como proveedor de
`createGitHubReader`: lo guarda hasta cinco minutos antes de que caduque (dura una hora) y comparte la
petición en curso, para no pedir dos a la vez. `main.ts` monta un segundo cliente de GitHub con ese
proveedor y conecta con él solo `summaries.publish` (`createComment`) y `checkReruns.rerun`
(`rerunFailedJobs`). Las lecturas, `published()` incluido, y la petición de revisión siguen con el
cliente del PAT.

En el cliente de la App, un 401 es un rechazo, no el aviso de token caducado: ese aviso habla del PAT
(D71), y el token de la App se renueva solo. Un 401 también vacía la caché, para que la siguiente
escritura pida un token nuevo.

Que nada caiga al PAT lo garantiza el cableado: las dos escrituras solo conocen el cliente de la App.

- **Alternativas descartadas:**
  - **Pedir un token en cada escritura:** dos peticiones más a GitHub por comentario o relanzamiento,
    sin ganar nada.
  - **Un cliente con dos proveedores, elegido por operación:** mezcla las dos identidades en un objeto,
    y un error de cableado podría escribir con la que no toca.
- **D#:** no.

### 4. La configuración de la App en el babysitter, obligatoria

- **`GITHUB_APP_CLIENT_ID`** (en `.env`) y **`GITHUB_APP_PRIVATE_KEY_FILE`** (lo pone el compose):
  obligatorias, como el PAT. Sin ellas, o si no se puede leer la clave, el proceso dice qué variable
  falla y no arranca. El resumen ya no puede salir sin la App, y que el contenedor no arranque se ve
  antes que un resumen que no llega.
- **`GITHUB_APP_LOGIN`**, por defecto `mood-table-pr-babysitter[bot]`, sustituye a `FIX_APP_LOGIN`:
  ya no es solo del arreglo, porque lo usa también `published()`.
- **El secreto del compose** pasa a llamarse `github-app-key` y se monta en los dos servicios, desde el
  mismo fichero de casa. El *fixer* mantiene sus variables (`FIXER_APP_CLIENT_ID`,
  `FIXER_APP_PRIVATE_KEY_FILE`) con la ruta nueva.

- **Alternativas descartadas:**
  - **Opcional, con el PAT si falta:** contradice el criterio de no escribir nunca con el PAT.
  - **Mantener `FIX_APP_LOGIN`:** el nombre diría que es del arreglo cuando también cuenta resúmenes.
- **D#:** no; va en D136 como parte de la configuración.

### 5. `published()` cuenta la App y el mantenedor

`createTriageSummaries` recibe los dos logins y cuenta las marcas de los comentarios de cualquiera de
los dos. Las del mantenedor siguen contando por los resúmenes publicados antes del cambio; las de otra
cuenta siguen sin contar (BE6).

- **D#:** no.

## Risks / Trade-offs

- **[La clave, también en el babysitter]** → Quien tome el proceso del babysitter puede subir commits a
  las ramas de las PR. Se acepta (decisión 1): integrar y actualizar `main` siguen bloqueados por el
  *ruleset*, y el modelo del babysitter solo clasifica, sin herramientas.
- **[Olvidar aceptar *Actions* en escritura en la App]** → Los relanzamientos se rechazan y la PR pasa
  a «necesita intervención» con ese motivo. Se acepta el permiso antes de desplegar (abajo), y la prueba
  a mano lo comprueba.
- **[Un resumen rechazado no avisa]** → Solo queda en el log; el aviso final sale igual. Decidido al
  explorar (decisión 1).
- **[El token en caché caduca o se revoca entre dos escrituras]** → Un 401 vacía la caché y esa
  escritura cuenta como rechazada; la siguiente pide un token nuevo.

## Migration Plan

1. **Antes de desplegar**, el mantenedor da a la App *Actions* en escritura (ajustes de la App) y acepta
   el permiso nuevo en su instalación del repo.
2. Añade `GITHUB_APP_CLIENT_ID` al `.env` del babysitter. La clave no se mueve:
   `~/.config/pr-babysitter/app-private-key.pem`; el compose la monta con el nombre nuevo.
3. Reconstruye el contenedor desde `main` tras integrar la PR.
4. **Vuelta atrás:** reconstruir desde el commit anterior. Ese código escribe con el PAT, que conserva
   sus permisos (no se recortan), y no necesita la variable nueva. El permiso de *Actions* en la App
   puede quedarse.
