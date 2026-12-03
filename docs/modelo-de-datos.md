# Modelo de datos

**Regla de reparto:** lo que sale de la hoja de características del hardware y no cambia se **declara en un fichero de configuración**; lo que cambia mientras se toca el instrumento se guarda en la **base de datos**.

| Dato | Ejemplos | Dónde vive | Quién lo cambia |
|---|---|---|---|
| **Declaración de las tiras** | salida y puerto, nº de LEDs, chip, límites de potencia | Fichero de configuración del despliegue (versionado, validado con TypeBox al arrancar) | El maker, al cablear; se aplica al reiniciar |
| **Estado del instrumento** | efecto activo de cada tira y valores de sus parámetros | Base de datos SQLite | El DJ, desde el panel, mientras toca |
| **Definición de los efectos** | parámetros, tipos, rangos, `render` | Código ([`arquitectura.md`](arquitectura.md) §2) | El desarrollador |

Una tira existe porque está cableada, así que no se da de alta desde el panel. Y la definición de un efecto es código, así que no se duplica en la base de datos: **el código define, la base de datos guarda lo que decide el usuario.**

**Motor de persistencia: SQLite**, con `node:sqlite`, que viene con Node (nada nativo que compilar en la Pi, D103), detrás del puerto `StateStore` ([`arquitectura.md`](arquitectura.md) §1). La razón principal no es la rúbrica sino el aparato: **la Pi de una mesa de DJ se desenchufa sin apagarla**. Con las transacciones de SQLite, un corte de luz a mitad de un guardado deja el dato anterior o el nuevo, nunca uno a medias, y el arranque en el último estado (H5) sigue funcionando. Además, las restricciones viven en el esquema y los cambios se versionan con migraciones. Se descartó un fichero JSON: habría que implementar a mano la escritura segura y el modelo quedaría sin claves ni restricciones.

Hay dos adaptadores del puerto: **SQLite** (la mesa y el simulador) y **en memoria** (la demo pública y los tests, [`arquitectura.md`](arquitectura.md) §5). La base de datos es un único fichero, sin servidor: por defecto, `data/instrument-state.db` en la raíz del repositorio.

## 1. Diagrama del modelo de datos

```mermaid
erDiagram
  STRIP_STATE {
    TEXT strip_id PK, FK "id de la tira declarada en el fichero"
    TEXT active_effect_id FK "NOT NULL"
    TEXT updated_at "NOT NULL, ISO 8601"
  }
  STRIP_EFFECTS {
    TEXT strip_id PK "clave compuesta (strip_id, effect_id)"
    TEXT effect_id PK "spectrum | energy | scroll | …"
    TEXT values_json "NOT NULL, CHECK json_valid"
    TEXT updated_at "NOT NULL, ISO 8601"
  }
  STRIP_EFFECTS ||--o| STRIP_STATE : "(strip_id, active_effect_id) es el efecto activo"
  SCHEMA_MIGRATIONS {
    INTEGER version PK "migración aplicada"
    TEXT applied_at "NOT NULL, ISO 8601"
  }
```

*`SCHEMA_MIGRATIONS` es la tabla de control de las migraciones (§2), sin relación con las otras dos.*

## 2. Descripción de entidades principales

### `strip_state` — estado de cada tira (H5)

Lo que el motor restaura al arrancar: qué efecto tenía cada tira. Una fila por tira guardada, también de las que el fichero ya no declara.

| Atributo | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `strip_id` | TEXT | PK | Identificador de la tira tal como aparece en el fichero de configuración (por ejemplo, `principal`). |
| `active_effect_id` | TEXT | NOT NULL; FK compuesta `(strip_id, active_effect_id)` → `strip_effects (strip_id, effect_id)` | Efecto activo de la tira. La FK compuesta garantiza que el efecto activo **siempre tiene valores guardados para esa tira**. |
| `updated_at` | TEXT | NOT NULL | Fecha del último cambio (ISO 8601). |

### `strip_effects` — valores de cada efecto en cada tira (H2)

Una fila por cada combinación de tira y efecto. Guarda los valores **de todos los efectos**, no solo del activo: al volver a un efecto, la tira recupera cómo lo dejaste. Y son **por tira**: el mismo efecto puede tener valores distintos en una tira de 50 LEDs y en otra de 200.

| Atributo | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `strip_id` | TEXT | PK (compuesta) | Tira a la que pertenecen los valores. |
| `effect_id` | TEXT | PK (compuesta) | Identificador del efecto (`spectrum`, `energy`, `scroll`…). |
| `values_json` | TEXT | NOT NULL, `CHECK (json_valid(values_json))` | Valores de los parámetros en JSON. Se validan con el esquema TypeBox **actual** del efecto: al escribir, en cada `PUT` ([`api.md`](api.md)); al leer, al restaurar (abajo). |
| `updated_at` | TEXT | NOT NULL | Fecha de la última modificación. |

**Relación:** `strip_effects` 1 — 0..1 `strip_state`. El estado de una tira apunta siempre a exactamente una fila de sus valores; cada fila de valores es la del efecto activo (1) o no (0). La clave foránea se hace cumplir con `PRAGMA foreign_keys = ON`.

**Por qué no hay `schema_version` (D104):** al restaurar, los valores de cada efecto pasan por su esquema actual: los campos que faltan toman su valor por defecto, los que sobran se quitan y, si aun así no lo cumplen, solo ese efecto vuelve a sus valores por defecto. Es la misma validación que ya hace cada `PUT`, y cubre el caso habitual (un parámetro nuevo) sin perder lo demás. Con una versión por efecto habría que acordarse de subirla y escribir migraciones para efectos de dos parámetros. Lo que se pierde: si un parámetro cambia de significado sin cambiar de nombre ni de rango, no se detecta.

**Por qué los valores van en una columna JSON y no en una fila por parámetro:** la definición de los parámetros (tipo, rango, valor por defecto) pertenece al código del efecto, en su esquema TypeBox. La base de datos solo guarda valores. Una fila por parámetro obligaría a duplicar en tablas lo que ya define el esquema y a guardar valores de tipos distintos (número, color, opción) en una misma columna. La integridad de los valores la garantiza la validación con el esquema.

### Tira declarada — en el fichero de configuración, no en la base de datos (H4)

Se documenta aquí porque es la otra mitad del modelo. Su esquema TypeBox vive en el paquete compartido y se valida al arrancar.

| Campo | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | string | Obligatorio, único en el fichero | Identificador estable de la tira; es el `strip_id` de la base de datos. |
| `name` | string | Obligatorio | Nombre que muestra el panel. |
| `output` | objeto | Obligatorio | Salida de la tira, discriminada por `type`: `virtual` (solo el visor, sin más campos) o `adalight` (la tira física, por su puerto serie; sus campos, abajo). |
| `ledCount` | entero | > 0 | Número de LEDs. El máximo práctico con Adalight es ≈ 200-300 por tira. |
| `effect` | enum | Obligatorio; un id del catálogo de efectos (`breathing`…) | Efecto con el que arranca la tira (D52). Si hay estado guardado de la tira, manda sobre él, salvo que ya no se pueda pintar ([`arquitectura.md`](arquitectura.md) §2). |

La salida `adalight` declara dónde está el controlador Adalight, a qué velocidad habla, el chip de sus LEDs y la fuente que la alimenta. Lo físico va en la salida física: una tira virtual no puede declarar chip ni fuente (D109).

| Campo | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `port` | string | Obligatorio, no vacío | Puerto serie del controlador. Mejor la ruta de `/dev/serial/by-id/`, que no cambia al reiniciar ni al enchufar otro dispositivo serie (`HARDWARE_SETUP.md` §7). El panel la muestra entera. |
| `baudRate` | entero | Obligatorio; 9600, 19200, 38400, 57600, 115200, 230400, 460800, 500000, 576000, 921600, 1000000, 1500000 o 2000000 | Baudios: los mismos que el sketch del controlador, que el motor no puede comprobar. Solo velocidades estándar, para que una errata (`11520`) no deje arrancar. No salen al panel. |
| `chip` | enum | Obligatorio; un chip del catálogo (hoy solo `WS2812B`) | Chip de la tira. Por él, el motor sabe lo que consume cada canal a todo brillo (`WS2812B`: 20 mA), con lo que estima el consumo de cada frame, y su orden de color (`WS2812B`: GRB), con el que la salida Adalight reordena los canales (D111). Se declara el chip y no los miliamperios porque los datasheets mezclan la corriente por canal y por LED. No sale al panel. |
| `power.supplyAmps` | número | Obligatorio; > 0, con decimales, y al menos lo que pide un LED del chip a todo brillo (0,06 A en una `WS2812B`) | Amperios de **salida** (OUTPUT) que pone la etiqueta de la fuente que alimenta la tira, no los de entrada. Lo usa el límite de potencia. Se puede declarar menos a propósito, para limitar la corriente por los cables de la tira: la mesa declara 8 A con una fuente de 18 A, porque la alimenta por un solo extremo (D123). Sin tope superior: la línea del log del arranque delata un valor desproporcionado. No sale al panel. |

La tira de la mesa:

```json
{
  "id": "mesa",
  "name": "Mesa",
  "output": {
    "type": "adalight",
    "port": "/dev/serial/by-id/usb-1a86_USB2.0-Ser_-if00-port0",
    "baudRate": 500000,
    "chip": "WS2812B",
    "power": { "supplyAmps": 8 }
  },
  "ledCount": 153,
  "effect": "breathing"
}
```

Además de las tiras, el fichero declara la **fuente de audio**, opcional (`audioSource`). Se discrimina por `type`, como `output`: `file` es un fichero WAV con su `path`, absoluta o relativa a la raíz del repositorio (como `config/local.json`, D44). `soundcard` es la tarjeta de sonido (solo Linux, D56):

| Campo | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `name` | string | Obligatorio, no vacío | Nombre que muestra el panel. La cadena de dispositivo no sale del motor. |
| `device` | string | Obligatorio, no vacío | Cadena de dispositivo de ALSA, la que recibe `arecord -D`. Mejor por el nombre de la tarjeta que por su número, que puede cambiar: `plughw:CARD=Device,DEV=0` (`HARDWARE_SETUP.md` §7). |
| `silenceThreshold` | número | De −120 a 0; por defecto −60 | Umbral de silencio en dBFS: por debajo, el ruido de fondo cuenta como silencio y los efectos reactivos se apagan (D58). |

```json
"audioSource": {
  "type": "soundcard",
  "name": "Mixer de la mesa",
  "device": "plughw:CARD=Device,DEV=0"
}
```

Sin fuente de audio, solo funcionan los efectos de ambiente.

Por último, el fichero dice **dónde se guarda el estado del instrumento** (`instrumentState`, opcional), discriminado por `type` como la fuente de audio: `sqlite`, con su `path` (absoluta o relativa a la raíz del repositorio), o `memory`, que no guarda nada y hace que cada arranque sea como el primero (la demo pública y los E2E). Sin el campo, SQLite en `data/instrument-state.db`: así la mesa y el simulador recuerdan sin declarar nada.

```json
"instrumentState": { "type": "sqlite", "path": "/var/lib/moodtable/estado.db" }
```

Quedan dos campos de primer nivel, opcionales, para el motor:

| Campo | Tipo | Validación | Para qué |
|---|---|---|---|
| `fps` | entero | De 1 a 60; por defecto 60 | El pulso del motor. La demo pública va a 30 (D30) |
| `server` | objeto | `host`, texto no vacío, por defecto `127.0.0.1`; `port`, de 1 a 65535, por defecto 8080 | Dónde escucha el motor. Por defecto, solo local ([`arquitectura.md`](arquitectura.md) §5); la mesa declara `0.0.0.0` |

El fichero admite como mucho 256 tiras, el máximo que direcciona el protocolo del visor (`MAX_STRIPS`).

### Reconciliación al arrancar

Como las tiras viven en el fichero, la base de datos no puede tener una clave foránea hacia ellas. La sustituye una reconciliación al arrancar, en memoria y **sin escribir nada** (la restauración de [`arquitectura.md`](arquitectura.md) §2): las filas las crea o las cambia el primer guardado, que escribe el estado entero del búfer sin borrar ninguna.

- **Tira nueva en el fichero:** arranca con el efecto que declara (`effect`) y sus valores por defecto; sus filas aparecen en el primer guardado.
- **Efecto nuevo en el código:** no hace falta nada. Una tira lo empieza con sus valores por defecto la primera vez que se elige, y su fila aparece en el guardado siguiente.
- **Tira que ya no está en el fichero:** su estado no se usa, pero no se borra: si vuelve a declararse, recupera lo suyo.
- **Efecto que ya no está en el código:** sus valores no se usan, y su fila se conserva.

### Garantías y evolución del esquema

- **Durabilidad ante cortes de luz:** SQLite en modo WAL con `synchronous = FULL`; cada guardado escribe el estado entero en una transacción, sin borrar nunca una fila. Se guarda 500 ms después del último cambio ([`arquitectura.md`](arquitectura.md) §2, D103), para no escribir en la tarjeta SD con cada movimiento de un slider: tras un corte, como mucho se pierde eso o un arrastre a medias, más lo que esté escribiéndose en ese momento. La escritura va en un *worker* (D105): lo que tarde la tarjeta no para la luz.
- **Migraciones versionadas:** el esquema se crea y evoluciona con migraciones numeradas que se aplican al arrancar, cada una en su transacción; la tabla de control `schema_migrations` (`version`, `applied_at`) registra cuáles se han aplicado.
- **Sin datos personales:** la base de datos no guarda nada de usuarios, solo el estado del aparato.

### Al abrir el estado

El estado guardado nunca impide arrancar: un instrumento que no arranca es peor que uno que no recuerda. El DJ se entera por el log del motor, no por el panel.

| Caso | Qué hace el motor | Log |
|---|---|---|
| No existe el fichero | Lo crea, con su carpeta, y arranca como la primera vez (un fichero borrado no se distingue de un primer arranque) | Nada |
| Está dañado (SQLite dice que no es una base de datos o que está corrupta, o falla `PRAGMA quick_check`) | Lo aparta como `<fichero>.dañado-<fecha ISO>`, con su `-wal` y su `-shm`, crea uno nuevo y arranca como la primera vez | Que no ha podido recuperar el estado, por qué y dónde ha dejado el dañado |
| No lo puede crear ni abrir (permiso, disco de solo lectura) | Arranca **sin guardar**, como con `memory` | Qué fichero no puede usar y por qué |
| Tiene migraciones que este motor no conoce (se ha vuelto a una versión anterior) | Arranca sin guardar y **no toca el fichero**, para no perder el estado de la versión nueva | Que el estado es de una versión más nueva del motor |

### Cómo se prueba la persistencia

1. **Tests de contrato del puerto:** el mismo conjunto de tests se ejecuta contra el adaptador SQLite y contra el adaptador en memoria. Guardar y leer devuelve lo mismo, y guardar no borra las tiras ni los efectos que no van en el estado guardado.
2. **Tests de restricciones y de apertura:** SQLite rechaza lo que el esquema prohíbe (un efecto activo sin valores guardados para esa tira), las migraciones se aplican una sola vez, y cada caso de apertura hace lo de la tabla de arriba, con ficheros temporales.
3. **Tests de la restauración:** la función pura del núcleo, sin disco, con tiras nuevas, quitadas, vueltas a declarar o con otro `id`, el efecto guardado reactivo sin fuente de audio, valores que ya no encajan y un efecto activo que ya no existe.
4. **E2E de arranque tras corte** (`e2e/restart.spec.ts`): un motor propio, con el estado en un SQLite de la carpeta del test. El DJ cambia desde el panel el color y el periodo de una tira y pasa otra a la energía; pasado 1 s, **se mata el proceso sin cerrarlo** (`SIGKILL`, que simula desenchufar) y se vuelve a arrancar: el panel muestra los dos efectos y esos valores, y el visor pinta ese color. Otro caso: el motor se mata en mitad de un arrastre, y al volver el valor es el de antes.
5. **Comprobación manual:** la base de datos se puede inspeccionar con `sqlite3` (por ejemplo, `SELECT * FROM strip_state;`).
