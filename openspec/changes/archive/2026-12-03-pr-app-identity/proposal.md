# Proposal

> **Origen:** historia [`MOO-205`](https://linear.app/7daysofrain/issue/MOO-205/publicar-con-la-app-del-pr-babysitter-el-resumen-del-triaje-y-los)
> · Publicar con la App del PR Babysitter el resumen del triaje y los relanzamientos · épica **PB**
> (`MOO-67`, BH2) · expectativa **BE4** (`docs/pr-babysitter.md` §3). Matiza D71, D83 y D128. Tarea:
> `MOO-207` (publicar el resumen del triaje y relanzar comprobaciones con la App del PR Babysitter,
> `infra`). Sale de una captura hecha durante `MOO-204`.

## Why

En GitHub, lo que escribe el sistema se confunde con lo que escribe el mantenedor. En la #216, el
commit del *fixer* sale a nombre de `mood-table-pr-babysitter[bot]`, pero el resumen del triaje y el
`@codex review` salen a nombre de 7daysofrain. Los relanzamientos de comprobaciones también salen a su
nombre. El resumen y los relanzamientos usan el PAT del mantenedor sin necesitarlo: solo el
`@codex review` lo necesita, porque Codex no atiende a una GitHub App (BA7).

## What Changes

- **El resumen del triaje y los relanzamientos salen a nombre de la GitHub App del PR Babysitter**, la
  misma que ya sube los arreglos (D128). El PAT del mantenedor se queda para leer GitHub y para pedir
  la revisión (`@codex review`, BA7).
- **El babysitter y el *fixer* son un solo sistema con una sola identidad en GitHub.** El babysitter
  monta la misma clave privada de la App que el *fixer* y usa su token de instalación tal cual, sin
  recortarle permisos. La separación que ve GitHub es entre el sistema y el mantenedor, no entre los
  procesos del sistema. Esto cambia lo que dice hoy README §2.5: «El babysitter no ve las del *fixer*».
- **La App pide *Actions* en escritura**, para relanzar. El mantenedor acepta el permiso nuevo en la
  instalación de la App. El *ruleset* sobre `main` le sigue impidiendo integrar.
- **Un solo resumen por push, también tras el cambio.** Cuentan las marcas de los comentarios de la App
  y las del mantenedor (los resúmenes anteriores al cambio). Las de otra cuenta no cuentan.
- **Si la App no puede escribir, el sistema no usa el PAT.** Cuando GitHub rechaza la escritura o no da
  el token de la App (no está instalada, o la petición falla de un modo que no se arregla solo), el
  sistema lo trata como hoy un rechazo. El resumen se queda en el log y el aviso final sale igual; el
  relanzamiento rechazado deja la PR en «necesita intervención» con ese motivo.
- **D# nueva:** D136, que matiza D71, D83 y D128. Una nota en cada una; ninguna se borra ni se
  renumera.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `pr-tracking`:
  - qué escribe el sistema en GitHub y con qué identidad: el resumen, los relanzamientos y los arreglos,
    con la App; la petición de revisión, con el token del mantenedor;
  - nuevo: si la App no puede escribir, el sistema no usa el token del mantenedor.
- `pr-triage`:
  - el resumen del triaje sale a nombre de la App, y cuentan para no repetirlo las marcas de la App y
    las del mantenedor.

## Non-goals

Tomados de la historia `MOO-205`:

- **El `@codex review` sigue con el PAT del mantenedor:** Codex no atiende a una App (BA7, D83). Una
  cuenta de máquina vinculada a Codex queda fuera (D83).
- **Los permisos del PAT no se recortan:** el `@codex review` los sigue necesitando.
- **No cambian** ni el texto ni la firma del resumen del triaje, ni cuándo se publica o se relanza
  (BQ2, `MOO-155`).
- **Lo ya publicado o relanzado con el PAT** antes del cambio se queda como está: no se borra ni se
  vuelve a publicar a nombre de la App.

Fuera también, decidido al explorar el change (1-dic):

- **Un aviso nuevo al issue buzón** cuando la App no puede escribir: los rechazos se tratan como hoy.
- **Recortar los permisos del token de la App**, en el babysitter o en el *fixer*.
- **Una segunda GitHub App** solo para el babysitter.

## Impact

- **Código** (`packages/pr-babysitter`):
  - `src/fixer/github-app.ts`: el JWT y el token de instalación se mueven a un módulo que comparten el
    babysitter y el *fixer*, con su regla de fronteras en `eslint.config.js`.
  - `src/adapters/`: un proveedor del token de la App, que lo guarda hasta poco antes de que caduque, y
    un segundo cliente de GitHub con él para las dos escrituras.
  - `src/adapters/triage-summary.ts`: `published()` con la App y el mantenedor.
  - `src/adapters/config.ts`: el *client ID*, la clave y el login de la App en la configuración del
    babysitter.
  - `src/main.ts`: el resumen y los relanzamientos, con el cliente de la App.
  - Tests de esos módulos.
- **Infraestructura:**
  - `compose.yaml`: el secreto de la clave, también para el babysitter;
  - `.env.example` y `fixer.env.example`;
  - la App, con *Actions* en escritura (lo acepta el mantenedor en GitHub).
- **Documentación:**
  - `docs/idea-mood-table.md` §10: D136 y una nota en D71, D83 y D128;
  - README §2.2 (`GitHubReader`, configuración), §2.4 (despliegue) y §2.5 (seguridad), y el README del
    paquete;
  - `prompts.md`.
- **Tests E2E:** ninguno. Vitest con fixtures; la prueba de punta a punta, a mano, con una PR de prueba,
  leyendo su traza en LangSmith (`tasks.md`).
