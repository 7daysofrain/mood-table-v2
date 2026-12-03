# Instalación

Hay tres formas de probar Mood Table, de menos a más esfuerzo: la **demo pública** (sin instalar nada), el **simulador en local** (sin hardware) y la **mesa** (Raspberry Pi con una tira LED real).

> **Credenciales: no hay.** Mood Table no tiene login en ningún entorno ([`arquitectura.md`](arquitectura.md) §5). La demo pública y el panel local se abren directamente.

## 1. Probar la demo pública (sin instalar nada)

1. Abre `https://moodtable.josebaalonso.tech`.
2. Pulsa el botón de oír (el altavoz de la cabecera): suena una pista de ejemplo y las dos tiras virtuales reaccionan (**H1**).
3. En **Efectos**, cambia de *Espectro* a *Energía* o *Scroll*: la tira cambia al instante (**H2**).
4. En **Intensidad**, baja el fader: todas las tiras bajan su brillo a la vez y, abajo del todo, se apagan (**H2**).
5. En **Tiras**, selecciona la otra tira: los controles pasan a ser los suyos (**H4**).

La demo comparte el estado entre todos los visitantes y vuelve a su estado inicial cada 3 horas (a las 00:00, 03:00, 06:00… UTC; [`arquitectura.md`](arquitectura.md) §4). La tira física (**H3**) y el arranque en el último estado (**H5**) se ven en el vídeo de la mesa ([`arquitectura.md`](arquitectura.md) §4) o en local (abajo).

## 2. Simulador en local (sin hardware)

**Requisitos:** Node.js 24.15 o posterior de la serie 24 (la de `.nvmrc`; con otra, `pnpm install` falla: el estado se guarda con `node:sqlite`, [`modelo-de-datos.md`](modelo-de-datos.md)) y pnpm (`corepack enable`). Linux, macOS o Windows.

```bash
git clone https://github.com/7daysofrain/mood-table-v2.git
cd mood-table-v2
pnpm install
pnpm dev
```

`pnpm dev` arranca el motor con la configuración de `config/local.json`. Si no existe, la crea copiando la de ejemplo (`config/demo.json`: una tira virtual con *energía*, que reacciona a *Bouncer*, un tema de electro CC0 incluido en `config/audio/`), y si ya existe no la toca: es la de tu instalación, y git la ignora. Cada tira declara el efecto con el que arranca (`effect`, obligatorio), y el fichero puede declarar una fuente de audio (`audioSource`): un fichero WAV PCM de 16 bits, mono o estéreo, con su ruta absoluta o relativa a la raíz del repositorio ([`modelo-de-datos.md`](modelo-de-datos.md)). Al arrancar, el motor escribe qué fichero ha cargado, cuántas tiras y a qué fps; si el fichero no sirve, no arranca y dice qué falla. `pnpm dev` arranca también el panel con recarga en caliente: abre `http://localhost:5173`. Es el servidor de Vite, que reenvía al motor la conexión del visor; por eso, en desarrollo, el motor tiene que escuchar en el puerto `8080` (el que tiene por defecto). El motor sirve además el build del panel en `http://127.0.0.1:8080` (la dirección que dice su línea de log), si lo has construido antes con `pnpm --filter @moodtable/panel build`; es lo que se usa en la mesa y en la demo.

**Fuente de audio:** el simulador usa un fichero de audio en cualquier sistema. La tarjeta de sonido como fuente solo funciona en Linux (ALSA): en macOS y Windows se usa el fichero.

**Base de datos:** no hay que instalar nada. SQLite es un fichero que el motor crea al arrancar, `data/instrument-state.db` en la raíz del repositorio, y git lo ignora; el campo `instrumentState` del fichero de configuración lo pone en otra ruta o lo deja en memoria ([`modelo-de-datos.md`](modelo-de-datos.md)). **Las migraciones se aplican solas** al arrancar y **no hay semillas**: sin estado guardado, cada tira arranca con el efecto que declara y los valores por defecto de cada efecto. Si el fichero está dañado o no se puede usar, el motor arranca igualmente y lo dice en el log ([`modelo-de-datos.md`](modelo-de-datos.md), *Al abrir el estado*).

**Probar el arranque en el último estado (H5):** cambia el efecto y algún control, para el motor (`Ctrl+C`), vuelve a lanzar `pnpm dev` y recarga el panel: cada tira vuelve como la dejaste.

**Tests:**

```bash
pnpm test        # unitarios e integración (Vitest)
pnpm test:e2e    # flujo principal en el navegador (Playwright)
```

Antes del primer `pnpm test:e2e`, instala el navegador de los E2E (una sola vez, y otra cuando suba la versión de Playwright):

```bash
pnpm --filter @moodtable/e2e exec playwright install chromium
```

## 3. En la mesa (Raspberry Pi con tira real)

**Hardware:** Raspberry Pi 4 con Raspberry Pi OS de 64 bits (una 3 B+ podría servir, pero no se ha medido: D47) · tira LED direccionable conectada a un **Arduino con el sketch Adalight** (u otro controlador Adalight, como un Light Box) por USB · fuente de alimentación adecuada para la tira · tarjeta de sonido USB con la salida del mixer en su entrada.

> **Montaje del hardware:** el cableado de la tira, su alimentación, el controlador Adalight (un Arduino con el sketch Adalight; el Light Box de la mesa se averió) y la tarjeta de sonido están paso a paso en [`HARDWARE_SETUP.md`](../HARDWARE_SETUP.md), en la raíz del repositorio, con las comprobaciones con polímetro y cómo diagnosticar una tira que no enciende. Los pasos siguientes dan por hecho que el hardware ya está montado.

1. Conéctate a la Pi por SSH y lanza el **script de instalación** (`deploy/install.sh`, D110). No hace falta clonar antes el repositorio, pero sí internet:

   ```bash
   curl -fsSL https://raw.githubusercontent.com/7daysofrain/mood-table-v2/main/deploy/install.sh | sudo bash
   ```

   Instala `git` y Node.js 24 de NodeSource (si `/usr/bin/node` no es ya una 24.15 o posterior), activa pnpm, crea el **usuario propio** `moodtable` ([`arquitectura.md`](arquitectura.md) §5), clona lo último de `main` en `/opt/moodtable`, instala las dependencias y construye el panel (unos minutos), deja el fichero de configuración base y registra el servicio `systemd` que arranca el motor al encender la Pi ([`arquitectura.md`](arquitectura.md) §4). Al terminar dice la dirección del panel. El fichero base es la demo (una tira virtual y un fichero de audio de ejemplo) escuchando en `0.0.0.0`, así que el instrumento ya funciona sin nada enchufado y el panel se abre desde la red. Para instalar otra rama o etiqueta (p. ej. la de una PR), descarga el script de esa rama y pásala como argumento: `curl -fsSL https://raw.githubusercontent.com/7daysofrain/mood-table-v2/<rama>/deploy/install.sh | sudo bash -s -- <rama>`. El script se ejecuta como root, así que puedes leerlo antes en la misma URL. Si la Pi ya tiene el instrumento instalado, puedes **volver a lanzar el script** para reinstalarlo (p. ej. con lo último de `main`). Encuentra la instalación, sea la suya (`/opt/moodtable`) o la anterior de la mesa (el clon registrado como servicio, p. ej. `/home/pi/mood-table-v2`), y antes de cambiar nada pregunta qué hacer con su fichero de configuración:

   - **`conservar`**: la instalación nueva usa el mismo fichero, con tus tiras y tu tarjeta de sonido. Si el fichero guarda el estado del instrumento fuera de la instalación (`instrumentState`, [`modelo-de-datos.md`](modelo-de-datos.md)), el script termina sin tocar nada, porque la instalación nueva lo recuperaría: elige `sobrescribir`, o quita `instrumentState` del fichero.
   - **`sobrescribir`**: la nueva usa el fichero base, y el anterior queda como copia en `/opt/moodtable/config/local.json.bck`.

   En los dos casos, el **estado del instrumento empieza de cero**: el efecto activo de cada tira y los valores de sus efectos que tenía no pasan a la instalación nueva. Cualquier otra respuesta, o lanzarlo sin terminal (`ssh` sin `-t`), termina sin tocar nada y dice por qué. El clon anterior de la mesa **se queda donde está**, con su estado, para seguir desarrollando en él; el script lo dice al terminar, porque el servicio ya no lo usa.
2. Declara tus tiras (**H4**) editando con `sudo` el fichero de configuración de la instalación, `/opt/moodtable/config/local.json` (`sudo nano /opt/moodtable/config/local.json`): puerto serie (`ls /dev/ttyUSB*`), número de LEDs, y el chip de la tira y los amperios de salida (OUTPUT) de su fuente, tal como los pone su etiqueta ([`modelo-de-datos.md`](modelo-de-datos.md)). El orden de color no se declara: lo fija el chip. Declara también la tarjeta de sonido como fuente de audio (`audioSource`, [`modelo-de-datos.md`](modelo-de-datos.md)), en lugar del fichero de ejemplo, con la cadena que da `arecord -l` (`HARDWARE_SETUP.md` §7). Deja `"server": { "host": "0.0.0.0" }`: sin él, el motor solo escucha en `127.0.0.1`, la propia Pi.
3. Reinicia el servicio para que el motor lea el fichero. Si algo está mal, el motor no arranca y dice en el registro qué campo falla, o qué tarjeta no puede abrir:

   ```bash
   sudo systemctl restart moodtable
   journalctl -u moodtable -b
   ```

   > **Si desarrollas en la Pi** con `pnpm dev` (en un clon tuyo, como en «2. Simulador en local»), para antes el servicio con `sudo systemctl stop moodtable`: los dos motores se disputarían el puerto serie, la tarjeta de sonido y el puerto 8080.

4. Desde cualquier dispositivo de la red local, abre `http://<ip-de-la-pi>:8080`. Lo que ves en el visor lo pinta la tira real (**H3**).
5. Desenchufa la Pi y vuelve a enchufarla: arranca sola y vuelve al último estado (**H5**).
