# Arquitectura del sistema

## 1. Diagrama de arquitectura

Mood Table es **un único proceso Node.js (TypeScript)** que corre en la Raspberry Pi de la mesa. En su centro está el **motor**: un bucle que, en cada frame, analiza el audio una vez y pinta **todas las tiras declaradas**, cada una con su propio efecto, la intensidad común a todas, su límite de potencia si es física y su salida. Todo lo que toca el mundo exterior (la tarjeta de sonido, los puertos serie, el navegador, el disco, el fichero de configuración) está fuera del núcleo, en adaptadores que se conectan a él por interfaces.

```mermaid
flowchart LR
  mixer["🎚️ Mixer<br/>salida de audio"]
  cfg["📄 Fichero de configuración<br/>tiras declaradas"]
  panel["🖥️ Navegador<br/>React + Vite + TS<br/>panel · visor"]
  strip1["💡 Arduino (Adalight)<br/>→ tira principal"]
  strip2["💡 Arduino / ESP<br/>→ tira de ambiente<br/>(should-have)"]

  subgraph proc["Raspberry Pi · un único proceso Node.js (TypeScript) · montado en main.ts (raíz de composición)"]
    direction LR
    subgraph adIn["Adaptadores de entrada"]
      direction TB
      alsa["Tarjeta de sonido<br/>arecord → stdout"]
      wav["Fichero WAV<br/>(simulador)"]
    end

    subgraph core["Núcleo · sin E/S"]
      direction TB
      subgraph rtp["Plano de tiempo real · una vuelta = todas las tiras"]
        direction LR
        dsp["Análisis de audio<br/>común · siempre que<br/>haya fuente"]
        subgraph t1["Tira 1"]
          direction LR
          fx1["Efecto"] --> int1["Intensidad<br/>común"] --> pwr1["Límite de<br/>potencia"]
        end
        subgraph tn["Tira N"]
          direction LR
          fxn["Efecto"] --> intn["Intensidad<br/>común"] --> pwrn["Límite de<br/>potencia"]
        end
        dsp --> fx1
        dsp --> fxn
      end
      subgraph cpl["Plano de control"]
        ctrl["Búfer de control<br/>efecto y parámetros por tira<br/>intensidad del instrumento"]
      end
      ctrl -. "leído al inicio<br/>de cada frame" .-> t1
      ctrl -.-> tn
    end

    subgraph adOut["Adaptadores de salida"]
      direction TB
      ada1["Adalight serie<br/>(tira 1)"]
      adan["Serie<br/>(tira N)"]
      wsout["Visor<br/>todas las tiras"]
    end

    subgraph adCtl["Adaptadores de control y datos"]
      direction TB
      http["Fastify + TypeBox<br/>HTTP · estáticos · WebSocket"]
      store["Persistencia SQLite<br/>estado por tira"]
      load["Carga de configuración<br/>validada con TypeBox"]
    end
  end

  mixer --> alsa
  alsa -- AudioSource --> dsp
  wav -- AudioSource --> dsp
  pwr1 -- LightOutput --> ada1
  pwrn -- LightOutput --> adan
  pwr1 --> wsout
  pwrn --> wsout
  ada1 -- "USB serie" --> strip1
  adan -. "USB serie" .-> strip2
  wsout --> http
  http <-- "HTTP comandos · WS frames y estado" --> panel
  http -- Commands --> ctrl
  store -- "StateStore · restauración al arrancar" --> ctrl
  ctrl -- "guardador (500 ms tras el último cambio)" --> store
  dsp -. "nivel y posición del fichero<br/>LevelOutput · PositionOutput" .-> wsout
  cfg --> load
  load -- "tiras declaradas" --> ctrl

  classDef rt fill:#ffe8cc,stroke:#d9480f,color:#000
  classDef cp fill:#d0ebff,stroke:#1864ab,color:#000
  classDef ext fill:#f1f3f5,stroke:#495057,color:#000
  classDef opt fill:#f1f3f5,stroke:#495057,color:#000,stroke-dasharray: 5 5
  class dsp,fx1,int1,pwr1,fxn,intn,pwrn,alsa,wav,ada1,adan,wsout rt
  class ctrl,http,store,load cp
  class mixer,panel,strip1,cfg ext
  class strip2 opt
```

*Naranja: plano de tiempo real, con un orden fijo en cada tira: efecto, intensidad, límite de potencia y salidas (el límite, el último, porque protege la fuente; D100). Azul: plano de control y datos. Gris: fuera del proceso. Discontinuo: should-have. El ritmo lo marca un temporizador (adaptador) que llama al bucle en cada pulso; el bucle es una función pura del instante. El MVP se demuestra con una tira física (la de la mesa, por Adalight), que el visor muestra en tiempo real, y con tiras virtuales en el simulador; el modelo admite N tiras.*

### Patrón: hexagonal ligera (puertos y adaptadores)

El núcleo define sus **puertos** (interfaces de TypeScript) y no sabe qué hay detrás de ninguno. Los cuatro principales:

| Puerto | Para qué | Adaptadores en el MVP | Adaptadores previstos |
|---|---|---|---|
| `AudioSource` | Entregar la ventana de audio que pide el bucle en cada pulso (*pull*: el ritmo lo marca el motor, D50) | Tarjeta de sonido (`arecord` → `stdout`) · Fichero WAV | — |
| `LightOutput` | Recibir los frames de una tira | Adalight por serie (una instancia por tira física) · Visor (WebSocket: una instancia por tira, todas por la misma conexión de cada navegador; D43) | Firmware propio ESP8266/ESP32 (should-have) |
| `Commands` | Cambiar el efecto y los parámetros de una tira, y la intensidad del instrumento | API HTTP del panel | Traktor F1 (HID) · pantalla táctil |
| `StateStore` | Guardar y recuperar el estado de cada tira | SQLite (ver [`modelo-de-datos.md`](modelo-de-datos.md)) · En memoria (tests, E2E y demo pública) | — |

Hay además dos puertos de salida menores, `LevelOutput` y `PositionOutput`, por los que el bucle entrega al visor el nivel del audio y la posición del fichero que suena.

Es una versión **ligera** de la hexagonal: los adaptadores se crean y se conectan **a mano** en la *raíz de composición* (`main.ts`, con `engine.ts`, que monta el bucle y su temporizador), que lee el fichero de configuración y decide, por ejemplo, "fuente = fichero, tira 1 → Adalight en `/dev/ttyUSB0`, todas → visor". **No hay contenedor de inyección de dependencias**, ni capas de casos de uso, ni mapeo de DTOs.

Dentro del proceso conviven **dos planos** con reglas distintas:

- **Plano de tiempo real** (naranja): audio → análisis → efecto de cada tira → límite de potencia de cada tira física → salidas, hasta 60 fps (30 en la demo pública). No puede retrasarse: trabaja con búferes preasignados y sin crear objetos en el bucle.
- **Plano de control** (azul): panel, API, configuración y persistencia. Puede ser lento, pero no debe estorbar: sus cambios se escriben en un **búfer de control** que el bucle lee **al inicio de cada frame**, nunca a mitad de un render.

**Reactivo o ambiente es cosa del efecto, no de la tira.** Todos los efectos implementan la misma interfaz y declaran si usan audio (patrón *Strategy*). Un efecto reactivo lee los rasgos del audio; uno de ambiente anima con el tiempo y los ignora. Cualquier efecto va en cualquier tira.

### Justificación

- **Los puertos los pide el hardware, no la teoría.** Cada puerto tiene al menos dos implementaciones reales (tarjeta o fichero; Adalight o navegador; panel o F1). Sin la separación, el motor quedaría acoplado a ALSA, a los puertos serie y al navegador.
- **La tira es una entidad desde el principio.** La mesa real tiene dos tiras (una reactiva y otra de ambiente). Diseñar el bucle, los datos y la API para N tiras cuesta ahora lo mismo que para una, y evita rehacerlos cuando llegue la segunda.
- **Cada dato donde le corresponde.** Lo que sale de la hoja de características del hardware y no cambia (salida, número de LEDs, chip, límites de potencia) se **declara en un fichero de configuración** versionado y validado al arrancar. Lo que cambia mientras se toca (efecto activo y valores de cada tira) va en la **base de datos**. Una tira existe porque está cableada, así que no se da de alta desde el panel.
- **El simulador no es una pieza aparte.** Es el mismo motor con otros adaptadores (fichero WAV + tiras virtuales). Lo que se ve en la demo pública es exactamente el código que corre en la mesa.
- **El motor funciona sin audio.** Sin fuente de audio, el análisis no se calcula y la mesa puede quedarse en modo ambiente sin música. Con fuente se calcula siempre, aunque ninguna tira lo use, para que cualquiera pueda pasar a un efecto reactivo en cualquier momento (D79).
- **Librería en el borde, no framework en el centro.** El servidor HTTP (Fastify) es un adaptador más. Se descartaron frameworks *full-stack* como AdonisJS porque imponen su estructura y su ciclo de vida alrededor de una aplicación web, y aquí el centro es un bucle de tiempo real. Se descartó también un contenedor de DI: son pocas dependencias elegidas una vez al arrancar, y no justifica la "magia" de decoradores y metadatos.
- **Un solo proceso, no servicios separados.** Un usuario, una Pi y latencia crítica: repartir el sistema en servicios solo añadiría red y puntos de fallo entre el mando y la luz.

**Stack:**

| Pieza | Tecnología | Por qué |
|---|---|---|
| Motor | TypeScript sobre Node.js (arm64) | El autor puede leer y corregir lo que genera el agente; tipos compartidos con el front. Confirmado por el spike de rendimiento en la Pi (`MOO-12`, D48). |
| Panel y visor | React + Vite + TypeScript + **Mantine 9** (solo tema oscuro) | Stack conocido; comparte tipos (esquemas de parámetros) con el motor. El motor sirve el build estático: no hay servidor aparte. Mantine trae los controles que se generan del esquema (slider, lineal o logarítmico, y selector de color) con estilos estáticos y sin recursos de internet ([D40](idea-mood-table.md)). |
| API | Fastify + TypeBox | Un solo esquema da el tipo de TypeScript, la validación y el OpenAPI ([`api.md`](api.md)). El mismo esquema describe los parámetros de cada efecto y el fichero de configuración. |
| Transporte | HTTP para comandos · WebSocket (motor → navegador) para frames binarios y estado | HTTP se documenta en OpenAPI; el WebSocket lleva el flujo continuo (300 LEDs × 3 bytes × 60 fps ≈ 54 KB/s por tira). |
| Persistencia | SQLite con `node:sqlite`, el que viene con Node, tras el puerto `StateStore` | Transacciones seguras ante cortes de luz ([`modelo-de-datos.md`](modelo-de-datos.md)), sin nada nativo que compilar en la Pi (D103). |
| Salida física | Protocolo Adalight por serie | Protocolo abierto que habla cualquier Arduino con el sketch Adalight (el de la mesa, D46) y controladores como el Light Box. Sin GPIO ni software de terceros. |

### Beneficios

- **Testabilidad determinista:** con fuente = fichero y salida = memoria, un efecto produce siempre los mismos frames, así que se puede comparar contra frames de referencia ("frames dorados").
- **Desarrollo y demo sin hardware:** el simulador sale gratis de la arquitectura.
- **Extensible sin tocar el núcleo:** una tira nueva es una entrada en el fichero de configuración; la F1, la pantalla táctil o el firmware propio son adaptadores nuevos. El motor no cambia.
- **Una sola fuente de verdad** para los esquemas: panel, API, configuración y documentación salen del mismo sitio.
- **Despliegue simple:** un proceso bajo `systemd` en la Pi, que arranca solo y recupera el último estado.

### Sacrificios y déficits

- **Un solo hilo compartido.** El bucle de frames y las peticiones HTTP se turnan en el mismo *event loop* de Node: una petición lenta retrasaría un frame. Mitigación: el plano de control solo escribe en el búfer. El spike de rendimiento no mostró tirones (`MOO-12`, D48), así que el bucle y el HTTP siguen en el mismo hilo; solo la escritura en SQLite va a un *worker thread* (D105).
- **Recolector de basura.** Node puede pausar para liberar memoria y provocar tirones. Mitigación: búferes preasignados y cero asignaciones en el bucle.
- **Latencia de HTTP en los sliders.** Mover un parámetro por HTTP es algo más lento que por WebSocket (milisegundos en red local; mientras arrastras, el panel deja como mucho una petición en camino por control y, al volver, envía el último valor). Si en uso real no se siente inmediato, `setParam` pasaría a WebSocket; el cambio es acotado porque `Commands` es un puerto.
- **Techo de Adalight por tira.** A 115.200 baudios, unos 19 fps con 200 LEDs en cada puerto serie; la mesa va a 500.000 baudios, con 59 fps a 173 LEDs (D96). Limita el número de LEDs por tira en el MVP (≤ 200-300); el firmware propio es la salida.
- **Cambiar el hardware exige reiniciar.** La configuración de las tiras se lee al arrancar. Es aceptable en un aparato que se cablea una vez.
- **Sin clave foránea hacia las tiras.** Como las tiras viven en el fichero, la base de datos no puede apuntar a ellas. Al arrancar, el motor **concilia** el estado guardado con las tiras del fichero, por su `id`: las nuevas arrancan como la primera vez y el estado de las que ya no se declaran se conserva, sin usarse ([`modelo-de-datos.md`](modelo-de-datos.md)).
- **Montaje manual.** Sin contenedor, `main.ts` crece con cada adaptador nuevo. Aceptable con el número de piezas previsto.
- **Proceso único = punto único de fallo.** Si el proceso cae, se apaga todo, y `systemd` **no** lo reinicia: el DJ apaga y enciende la mesa, y vuelve al último estado guardado (D106).

## 2. Descripción de componentes principales

*El porqué de cada tecnología está en §1. Aquí se describe qué hace cada componente por dentro.*

### Núcleo (motor)

**Bucle de frames** — TypeScript, sin dependencias de E/S.
Es una función pura del instante (`tick(now)`): no programa temporizadores. El ritmo lo marca un adaptador, el temporizador (`ticker.ts`), que lo llama a la tasa configurada (hasta 60 fps). En cada vuelta: (1) lee del búfer de control el efecto de cada tira y la intensidad, una sola vez, así que todas las tiras del pulso llevan la misma, (2) si hay fuente de audio, pide al análisis los rasgos del audio más reciente, y (3) para **cada tira declarada** llama a su efecto, aplica la intensidad y, si es física, su límite de potencia, y entrega el frame a su salida y al visor. Si un pulso llega tarde, el bucle calcula el pulso que toca por el instante y **se salta los intermedios en lugar de acumular retraso**, porque en luz en vivo importa más ir a tiempo que no perder ninguno. Cada tira tiene su búfer preasignado (`Uint8Array` de `LEDs × 3`) y no se crean objetos dentro del bucle, para evitar pausas del recolector de basura.

**Análisis de audio** — TypeScript + FFT (`fft.js`, validada en el spike de rendimiento, D48).
En cada pulso pide a la fuente de audio la ventana que acaba en el instante del pulso: el puerto es *pull*, así que el ritmo lo marca el motor y no la fuente (D50). Mientras haya fuente, mide su **nivel** (el RMS de la ventana, antes de cualquier ajuste) en cada pulso y lo envía al panel. Calcula además, en cada pulso, los **rasgos** que consumen los efectos, como la v1 (D49): una ventana de Hamming de 40 ms y una FFT, **24 bandas mel** de 200 Hz a 12 kHz (una escala parecida a la del oído) normalizadas con una ganancia automática y suavizadas, y si la ventana es silencio digital. **No detecta golpes**: *energía* marca cada uno con la subida rápida y la caída suave de su luz, y ningún efecto del MVP necesita más. Se calcula **una vez por frame** y lo comparten todas las tiras. Se calcula aunque ninguna tira tenga un efecto reactivo, para que una pueda pasar a uno en cualquier momento con el análisis ya estable (D79). Sin fuente de audio no se calcula, y el motor funciona igual.

**Efectos** — módulos de TypeScript con esquema TypeBox.
Cada efecto es un módulo con la misma forma, sea reactivo o de ambiente (patrón *Strategy*):

```ts
interface Effect<P, M> {
  id: string;                     // "spectrum", "energy", "scroll", …
  usesAudio: boolean;             // declarado: reactivo (true) o ambiente (false)
  paramsSchema: TSchema;          // TypeBox: tipos, rangos y valores por defecto
  createMemory(strip: StripConfig): M;   // memoria del efecto entre frames (no es el estado del instrumento)
  render(ctx: FrameContext, params: P, memory: M, out: Uint8Array): void;
}
// FrameContext = { time, dt, audio }: el ambiente anima con el tiempo; el reactivo, además, con el audio
```

El **esquema** es lo que permite que el panel genere los controles sin conocer el efecto y que la API rechace un valor fuera de rango. La **memoria explícita** del efecto (lo que recuerda entre frames, como la posición del scroll o el suavizado; no confundir con el estado del instrumento, que es lo que se guarda) es **por tira**, y hace que, con la misma entrada, un efecto produzca siempre los mismos frames, así que se puede testear. `usesAudio` le dice al panel cómo etiquetar el efecto, y al panel y a la API si se puede elegir sin fuente de audio (D80). El MVP incluye tres efectos reactivos, **espectro**, **energía** y **scroll** (los de la v1, reescritos), y uno de ambiente, **respiración**.

**Intensidad** — TypeScript, una para todo el instrumento.
Un máster de brillo para todas las tiras, sea cual sea su efecto: multiplica cada canal del frame por la intensidad, de 0 a 1, y redondea, como hace la *respiración* con su nivel. Va después del efecto y antes del límite de potencia, y escala el búfer de la tira en su sitio, sin crear nada; a 1 no lo toca. Ningún efecto la conoce, así que su memoria sigue igual y la respiración sigue por donde iba aunque la intensidad pase por cero. Por eso el contrato de los efectos dice que un efecto escribe todo su frame y nunca lee lo que había, y un test del registro lo comprueba con todos (D100). Es lineal sobre los valores de pantalla: la gamma de la salida Adalight va después (D96), así que el visor y la mesa siguen coincidiendo. Por debajo de un 10 %, la tira cambia de tono antes de apagarse, por los 256 escalones de cada canal.

**Límite de potencia** — TypeScript, uno por tira física (`core/power-limit.ts`).
Protege la fuente de cada tira física, algo que en la v1 hacían por debajo piezas de terceros. Va el último, después de la intensidad, así que el visor recibe el frame ya bajado (D100). Estima el consumo del frame con la **respuesta del LED** del núcleo, la gamma 2,0 que también usa la salida Adalight: un canal a `v` pide lo que pide un canal de su chip a todo brillo (20 mA en una `WS2812B`) por el PWM que se le envía, ya redondeado, entre 255, porque el LED consume en proporción a su ciclo de PWM. Usa como mucho el **80 %** de los amperios declarados de la fuente ([`modelo-de-datos.md`](modelo-de-datos.md) §2). Si el frame se pasa, multiplica todos sus canales por un mismo factor `√k` (`k`, el presupuesto entre lo que pide), **hacia abajo**, para no pasarse, y sin dejar por debajo de 12 un canal que valía 12 o más, el valor más bajo que la gamma no apaga: un LED tenue no se apaga (D108). Si la fuente es tan pequeña que el frame bajado aún se pasa de ella, lo vuelve a bajar sin suelo hasta que cabe. Si el frame cabe, no lo toca. El presupuesto se calcula una vez al arrancar, en las unidades de la suma del PWM, así que en cada pulso solo suma y compara, sin crear nada. Al arrancar, el log dice por cada tira física su fuente, lo que usará como mucho, lo que pide en blanco total y si bajará frames. En la mesa (173 LEDs, 8 A), el blanco total pide 10,38 A y sale a 200 de 255, con unos 6,4 A. Las tiras virtuales no tienen límite.

**Búfer de control** — TypeScript.
Guarda lo que el bucle necesita **de cada tira**: su efecto activo, con sus valores y su memoria ya creados (la *ranura* de la tira). Guarda además **los valores de cada efecto de cada tira**, incluidos los de los efectos no activos, con la forma de `strip_effects` ([`modelo-de-datos.md`](modelo-de-datos.md) §2). Implementa el puerto `Commands`: un cambio de efecto (ya validado) crea la ranura nueva **fuera del bucle**, con los valores con que la tira dejó ese efecto (los de por defecto la primera vez) y la memoria nueva, y la deja en el sitio de la tira; el bucle la recoge al inicio del pulso siguiente, entera, así que el primer frame ya lleva esos valores. De varios cambios seguidos queda el último, y elegir el efecto activo no lo reinicia. Un cambio de valores (`setValues`) no rehace la ranura: el búfer los valida con el esquema del efecto activo y sustituye la referencia a los valores de la ranura por una copia, que apunta también como los valores de ese efecto en esa tira, así que la memoria del efecto sigue y la respiración no salta de brillo. Devuelve qué ha pasado (cambiado, sin cambio, la tira no existe, necesita fuente de audio, valores que no cumplen el esquema, con el motivo) en lugar de lanzar, y avisa de cada cambio, venga del mando que venga, para que el servidor lo cuente a todos los paneles. Guarda además la **intensidad** del instrumento, que no es de ninguna tira: empieza en 1, cambia con `setIntensity` (que también valida, porque un mando futuro como la F1 entra por el mismo puerto) y avisa por su propio aviso, para que un cambio de intensidad no rehaga el mensaje de las tiras (D101). Vive en memoria y no se guarda. Lo crea `main.ts` antes que el servidor y el bucle, que dependen de él (D77), con el **estado del instrumento ya restaurado**: cada tira arranca con su efecto activo y los valores de cada efecto que dejó el DJ, y no con los del fichero. Da la foto de ese estado (`instrumentState()`), la que se guarda. Esos avisos los escucha también el **guardador** (`state-saver.ts`), que guarda el estado entero **500 ms después del último cambio** (*debounce*, D103): mientras el DJ arrastra un control no escribe, y tras un corte como mucho se pierde eso o un arrastre a medias. El adaptador SQLite escribe cada guardado en un ***worker thread*** (D105), así que la luz nunca espera a la tarjeta SD: en la mesa, algunos guardados tardan de medio segundo a tres, y con la escritura en el hilo del bucle la tira se quedaba congelada ese tiempo. Como mucho hay una escritura en curso, y de los cambios que llegan mientras tanto solo se escribe el último. El *worker* mide cada escritura: si tarda más de 10 ms, el log lo dice con lo que ha tardado; si falla, también, y se vuelve a intentar con el cambio siguiente; el motor sigue. Al pararse el motor no guarda lo pendiente: un reinicio justo después de un cambio pierde esos 500 ms, como un corte.

### Configuración de las tiras

**Carga de configuración** — TypeScript + TypeBox.
Al arrancar, lee el fichero de configuración del despliegue, que declara las tiras (identificador, nombre, efecto inicial, salida, número de LEDs y, si es física, su puerto, sus baudios, su chip y su fuente), la fuente de audio y, si hacen falta, el pulso (`fps`), dónde escucha el motor (`server`) y dónde guarda el estado (`instrumentState`); todos los campos, en [`modelo-de-datos.md`](modelo-de-datos.md) §2. El orden de color de una tira física no se declara: lo fija su chip (D111). Lo valida contra su esquema TypeBox: si algo está mal, **el motor no arranca** y dice exactamente qué campo falla.

**Restauración del estado** — TypeScript + TypeBox, función pura del núcleo (`restore.ts`).
Después, `main.ts` lee el estado guardado y lo concilia con las tiras del fichero, por su `id`: cambiar el nombre, los LEDs o la salida de una tira no la hace otra. Una tira sin estado guardado arranca como la primera vez, con el efecto que declara (`effect`) y los valores por defecto. Con estado, **manda lo que dejó el DJ**: su efecto activo y los valores de cada efecto. El efecto del fichero hace de **reserva** si el guardado ya no existe o necesita una fuente de audio que el fichero ya no declara; en este caso, el log lo dice. La reserva siempre se puede pintar, porque el fichero no deja declarar un efecto reactivo sin fuente. Los valores guardados de cada efecto se validan con su **esquema actual** (D104): los campos que faltan toman su valor por defecto y los que sobran se quitan, y si aun así no lo cumplen, solo ese efecto vuelve a sus valores por defecto. Los de un efecto que ya no existe se ignoran. Si el estado guardado no se puede leer, el motor arranca como la primera vez y lo dice en el log.

### Adaptadores

| Adaptador | Puerto | Tecnología | Qué hace |
|---|---|---|---|
| **Tarjeta de sonido** | `AudioSource` | `arecord` (ALSA) como proceso hijo | Lanza `arecord` con la cadena de dispositivo declarada (16 bits, mono, 48 kHz, periodos de 10 ms) y guarda lo que entrega por `stdout` en un búfer circular de medio segundo: cuando el bucle pide la ventana, da las últimas muestras, sin mirar el instante (D50). Tira los primeros 300 ms, el chasquido que hace la tarjeta al abrirse. El motor solo no arranca si `arecord` termina antes de entregar nada (no puede abrir la tarjeta, o no hay `arecord`: solo Linux); si termina en plena sesión, la fuente da silencio, lo dice en el log y cada segundo vuelve a lanzar `arecord` con la misma cadena hasta recuperarla, sin reiniciar el motor; al recuperarla, lo dice en el log y vuelve a tirar 300 ms (D57, D60). Avisa al servidor de si está conectada o perdida, para que lo sepan los paneles (D61). Declara su umbral de silencio, para que el ruido de fondo no encienda los efectos reactivos (D58). Sin binarios nativos en Node: lanzar el proceso está en `soundcard.hardware.ts`, y el resto, con tests. |
| **Fichero WAV** | `AudioSource` | Lector WAV en TypeScript | Lee y decodifica el fichero entero al arrancar (PCM de 16 bits, mono o estéreo, que se mezcla a mono). Suena en bucle con el reloj del motor: en cada pulso da el audio de ese instante, contado desde el arranque, y al llegar al final vuelve a empezar. También dice en qué punto del fichero acaba la ventana de cada pulso (`positionAt`), con la misma cuenta, para que el panel lo oiga por ese punto (D53). Guarda los bytes que leyó, que el servidor sirve en `/audio` sin volver a leer el disco. Es la fuente del simulador y de los tests. |
| **Adalight serie** | `LightOutput` | `serialport` | Una instancia **por tira física**, en su puerto y a sus baudios ([`modelo-de-datos.md`](modelo-de-datos.md)). Corrige cada canal con la respuesta del LED del núcleo, la gamma 2,0 de la v1, para que la tira se vea como el visor (D96, D108), añade la cabecera Adalight (`Ada` + número de LEDs menos uno + checksum) y escribe por USB serie con `serialport`, la primera dependencia nativa del motor (D92). Escribe los canales de cada LED en el orden de color del chip de la tira (`WS2812B`: verde, rojo y azul; D111), junto con la gamma: el controlador los pasa tal como le llegan, y el visor los sigue recibiendo en RGB (D100). **Nunca encola:** mientras el frame anterior no ha salido por el cable (`drain()`), descarta el nuevo, así que cada frame que pinta es el del pulso en curso y el retraso queda acotado: lo que tarda un frame en salir más un pulso (D93). En la mesa, 11 ms por frame y 59 fps a 500.000 baudios con 173 LEDs (a 115.200 eran 45 ms y 20 fps, D96); los fps van a saltos, porque un envío ocupa un número entero de pulsos. Tras sus primeros 50 envíos, dice en el log una vez la mediana y los fps. Si el puerto no se abre al arrancar (no existe, sin permiso o bloqueado por otro programa), el motor no arranca, hasta `MOO-112`; si se pierde en plena sesión, lo dice una vez en el log y deja de escribir, y el resto del instrumento sigue. Abrir el puerto está en `adalight.hardware.ts`, y el resto, con tests. |
| **Visor** | `LightOutput` | WebSocket (`@fastify/websocket`) | Una instancia **por tira** (D43). Codifica cada frame con el [protocolo del visor](instructions/viewer-protocol.md) y lo envía en binario a todos los navegadores conectados, por una sola conexión por navegador (D45). Por la misma conexión, cada navegador recibe la fuente de audio al conectarse y, en cada pulso, su nivel (D51) y, si la fuente es un fichero, el punto del fichero por el que va el motor (D53). Con la tarjeta de sonido, también su estado, al conectarse y cada vez que cambia (D61). Y las tiras con el efecto que pinta cada una, al conectarse y a todos cada vez que cambia el de una (mensaje `6`, D78), y la intensidad, al conectarse, después de las tiras, y a todos cada vez que cambia (mensaje `7`, D101). |
| **API HTTP** | `Commands` | Fastify + TypeBox (`@fastify/swagger`) | Recibe los mandos del panel: `PUT /api/strips/{stripId}/effect` cambia el efecto de una tira, `PUT /api/strips/{stripId}/values`, sus valores, y `PUT /api/intensity`, la intensidad de todas las tiras ([`api.md`](api.md)). Valida cada petición con los esquemas TypeBox de `@moodtable/shared` (los valores los valida el búfer de control, con el esquema del efecto activo: D87) y publica el OpenAPI generado de ellos en `/api/openapi.json` (D81). El estado no se lee por aquí: llega por el WebSocket del visor (D78). También sirve el build del panel. |
| **Persistencia** | `StateStore` | SQLite con `node:sqlite` ([`modelo-de-datos.md`](modelo-de-datos.md)) · en memoria para los tests, los E2E y la demo pública | Guarda y carga el estado de cada tira: efecto activo y valores de cada efecto. Al arrancar, el motor recupera el último estado desde aquí, en su hilo; los guardados se escriben en un *worker* (`sqlite-writer.worker.ts`, D105). |

**Raíz de composición (`main.ts`).** Carga la configuración (`config/local.json`), crea el búfer de control con sus tiras, crea los adaptadores que indica (fuente de audio, las salidas de cada tira, API, persistencia), los conecta al núcleo y arranca el bucle con un temporizador. Abre los puertos serie de las tiras físicas después de la fuente de audio y antes del servidor, para no arrancar a medias. Cada tira tiene su lista de salidas: el visor siempre, más Adalight si es física (D43). Con `engine.ts`, que monta el bucle y su temporizador, es lo único del motor que conoce a la vez el núcleo y los adaptadores.

### Panel y visor (front)

**Tecnología:** React + Vite + TypeScript, servido por el propio motor. No contiene lógica de luces: solo muestra y envía comandos.

- **Selector de tira:** lista las tiras declaradas; lo que se toca se aplica a la tira seleccionada.
- **Panel de control:** muestra los efectos, etiquetados como reactivos o de ambiente, y **genera los controles a partir del esquema** del efecto activo de la tira (un número con rango se convierte en slider, lineal o logarítmico, y un color en selector de color; ningún efecto del MVP tiene aún una lista de opciones). Al mover un control, envía el cambio por HTTP: mientras se arrastra, deja como mucho una petición en camino por control y guarda el último valor, que envía al volver la anterior, así que el ritmo lo marca lo que tarda la red.
- **Intensidad:** un fader vertical, lineal y en porcentaje, que no depende de la tira seleccionada y manda `PUT /api/intensity` con la misma cola que los controles.
- **Visor:** recibe los frames binarios por WebSocket ([protocolo del visor](instructions/viewer-protocol.md)) y dibuja **todas las tiras** en un `<canvas>` del navegador, sin librería: una fila por tira, en el orden del fichero de configuración, con un punto de luz por LED. En cada `requestAnimationFrame` pinta el último frame recibido de cada tira, así que nunca acumula retraso. Sin conexión con el motor queda en negro, la cabecera lo avisa y el panel reintenta cada segundo hasta que el motor vuelve, sin recargar. Dibujar cada tira con su geometría declarada llega con H4.
- **Cabecera:** el estado de la conexión y, por la misma conexión del visor, la fuente de audio (D51): «Fichero: nombre», sin la ruta, «Tarjeta de sonido: nombre», con la etiqueta «Desconectada» si se pierde (D61), o «Sin fuente de audio». Si hay fuente, un vúmetro pinta su nivel en cada `requestAnimationFrame`, como el visor, en una escala de −60 a 0 dB.
- **Reproductor:** cuando la fuente es un fichero, el maker puede oírlo en el navegador con el botón de la cabecera, porque los navegadores no reproducen audio sin un gesto del usuario. Dejar de oír solo calla el panel: el motor y la tira siguen. El motor sirve en `/audio` el mismo fichero que analiza, tal cual y sin decir su ruta en disco: los bytes que leyó al arrancar, desde memoria, así que aunque el fichero cambie en el disco el panel oye lo que se analiza; y en cada pulso dice por qué punto del fichero va; el panel hace sonar el punto del último frame que muestra el visor, así que el retraso de la red afecta igual a la luz y al sonido (D53). Lo reproduce con Web Audio, con el fichero entero en memoria y en bucle, arrancado en el punto exacto en cuanto el reloj de audio está en marcha; la referencia es la mediana del último segundo de posiciones, para no seguir el temblor de la red. Unas pocas veces por segundo compara lo que suena con el visor y, si se separan más de 20 ms (la deriva entre los dos relojes, unos ms por minuto), salta al punto bueno con un empalme programado (D54). Solo compensa el retraso de salida que declara el navegador (D55). Sin conexión, calla.
- **Aviso de la demo:** solo en `moodtable.josebaalonso.tech`, un diálogo explica qué es Mood Table y qué probar la primera vez que se abre, y el navegador recuerda que se cerró (`MOO-181`). Es temporal: se quita tras la corrección (`MOO-182`).

**Tipos compartidos.** Los esquemas TypeBox (efectos, comandos, configuración de las tiras) viven en un paquete común que importan el motor y el panel. Si cambia un parámetro, el compilador avisa en los dos lados.

### PR Babysitter (herramienta de desarrollo)

No es parte del instrumento: es el sistema que sigue cada PR del repo hasta dejarla lista para integrar (épica PB, [`docs/pr-babysitter.md`](pr-babysitter.md)). Vive en su propio paquete, `packages/pr-babysitter`, con la misma forma hexagonal que el motor y sin importar nada del producto (D72). TypeScript sobre LangGraph.js (D65), validación con zod. Hoy (BH1: `MOO-73` y `MOO-74`; BH5: `MOO-81`; BH2: `MOO-75`; BH3: `MOO-77`) avisa, pide la revisión, tría los hallazgos de cada PR y arregla los reales en la rama de la PR. Desde `MOO-200` sigue también las PR de Dependabot y arregla sus hallazgos reales en su propia rama (D133). El triaje no usa un LLM: pregunta a un **modelo de decisión**, que contesta con una probabilidad y no con texto (D90). El arreglo sí: un agente del Claude Agent SDK, en un servicio aparte (D129, D130).

- **Driver** (núcleo). Cada 60 s lee GitHub y despierta el hilo de cada PR que sigue: las del mantenedor y las de Dependabot (por su autor, `dependabot[bot]`: D133) contra `main` que no son borrador. Las de Dependabot no tienen tarea, así que sus avisos van al issue buzón. Arranca los hilos que faltan (también al arrancar el proceso, para las PR que ya estaban abiertas), olvida sin avisar los de las PR que se cierran, se integran o vuelven a borrador, vuelve a empezar el de una PR que ya tenía su estado final si llega un push nuevo, y reintenta en la vuelta siguiente el aviso que el canal no aceptó (si entretanto ha llegado un push, sin pedir la revisión del anterior). Un fallo de GitHub salta la vuelta (o la PR cuya lectura falla); si GitHub rechaza el token, avisa una vez al buzón.
- **Detener y reanudar una PR** (driver, `MOO-74`, D74 y D75). Una PR con la etiqueta `babysitter:stop` no avanza: el driver nunca reanuda su hilo, así que ningún nodo corre en ella, tampoco los que traigan BH2-BH5. Al ver la etiqueta deja terminar el aviso pendiente (sin pedir después la revisión, ni reintentar una petición pendiente), avisa una vez de que la detiene y olvida su hilo; si ya tenía su estado final, lo conserva para comparar el SHA. Al quitarla, avisa de que la reanuda y empieza una ejecución nueva desde el último push, sin el aviso de seguimiento y con la espera contada desde ese momento; si el estado final es de ese mismo push, solo avisa. Qué PR están detenidas lo guarda en memoria y, al arrancar, lo reconstruye de las etiquetas sin avisar de ellas. El sistema solo lee la etiqueta: la pone o la quita una persona con permiso de escritura.
- **Grafo** (núcleo). Un hilo por PR (`thread_id` = su número) que no consulta GitHub, salvo el triaje (`triar`, que lee los hallazgos) y `publicarResumen`: recibe una **foto** de la PR (último SHA, borrador, las comprobaciones que exige `main`, con cómo acabó cada una y, si falla en GitHub Actions, su intento, su run y si ese run ha terminado, el estado del revisor, cuántos hilos sin resolver le quedan del último push y de los anteriores, si el sistema ya ha pedido la revisión de ese push y la hora) cada vez que el driver lo reanuda con `Command({ resume })`. Avisa de que sigue la PR, espera a que terminen las comprobaciones, avisa, **pide la revisión** si pasan todas y ni el revisor ha empezado con ese push ni el sistema la ha pedido ya (nodo `pedirRevision`, D83), espera al revisor y avisa del estado final: **lista para integrar** o **necesita intervención**, con el motivo. Los hallazgos del revisor son sus hilos sin resolver, de cualquier push, y no lo que diga su bloque de estado (D120, change `pr-unresolved-threads`): el motivo dice si son de un push anterior, y un hilo resuelto no cuenta nunca. Si alguna comprobación falla, va directo al estado final, sin el aviso de comprobaciones terminadas ni esperar al revisor (`MOO-91`); que la revisión no ha terminado solo lo dice si llegó a pedirla. Si la que falla es **relanzable** (`test` y `e2e`, configurable) y está en su primer intento, en cuanto su run termina, sin esperar a las demás (con `test` roja, *SonarCloud Code Analysis* no llega nunca), el hilo **tría ese primer fallo** y el nodo **`decidir`** elige si la relanza (D122, change `pr-first-failure-triage`; abajo). Si el triaje da con confianza que la PR causa el fallo de alguna, no relanza ninguna: apunta en el push cuáles no relanza (`rerunSkipped`), vuelve a esperar y la PR llega al estado final por el camino de cualquier fallo, sin esperar a un relanzamiento. Si no, el nodo **`relanzar`** pide a GitHub los *jobs* fallidos de su run, una vez por push, y vuelve a esperar las comprobaciones, con los 30 min desde el relanzamiento (D119, change `pr-check-rerun`): si pasa, la PR sigue como si hubiera pasado a la primera, y si vuelve a fallar, va al estado final. Una cancelada o una ya relanzada en ese push, también a mano (su intento es 2 o más), no se relanza. Si GitHub lo rechaza, la PR necesita intervención y el aviso dice que no ha podido relanzarla; tras otro fallo, el driver se salta el nodo y decide con la foto siguiente: la petición pudo llegar a GitHub aunque se perdiera la respuesta, así que solo la repite si la comprobación sigue en su primer intento y dentro de los 30 min del push, y no lo hace si ha llegado un push nuevo o se ha detenido la PR. Con una comprobación que falla, nada que relanzar y ninguna en cola ni en curso, deja de esperar a las exigidas que no tienen *check run* cuando lleva **2 min** viendo la PR así (configurable), y el aviso dice que **no han llegado a ejecutarse**, no que no han terminado (D121, change `pr-checks-not-run`): con `test` roja, *SonarCloud Code Analysis* no llega nunca, y antes se esperaba al plazo. Si algo entra en cola o en curso, espera a que termine y el margen vuelve a empezar; sin ningún fallo, una que no ha empezado se sigue esperando hasta el plazo. Un push nuevo vuelve a la espera de las comprobaciones. Si las comprobaciones no terminan en 30 min desde que vio el push, o la revisión en 30 min desde que pasan, la PR necesita intervención. Si GitHub rechaza la petición (p. ej. el token no tiene permiso), lo deja en el log y espera igual, para que ese tiempo avise al mantenedor. Antes de avisar de que necesita intervención por una comprobación que falla, por un relanzamiento que no ha terminado o por hallazgos del revisor, el triaje clasifica cada hallazgo de la PR en *real*, *no aplica* o *exige criterio* (D91, change `pr-shadow-triage`), en tres nodos (D115, change `pr-check-triage`; el diagrama, más abajo). **`triar`** lee los hallazgos y decide sin el modelo lo que puede, en este orden: una comprobación determinista (`lint`, `typecheck` y *SonarCloud Code Analysis*, configurable) sale *real* por regla, aunque no tenga contexto o el tope esté agotado (`MOO-163`); una relanzable no llega al modelo: si ha fallado dos veces (su intento es 2 o más, también relanzada a mano) sale *real* por regla, con el caso evidente del último intento si lo hay (*timeout*, infraestructura, red o *runner* perdido), y si no se ha podido relanzar, no ha terminado o se ha cancelado, *exige criterio* con ese motivo (D119, `MOO-171`); si la descripción de la PR está vacía, sus comentarios del revisor *exigen criterio*, porque la PR no dice su alcance (`MOO-165`); después, los que no tienen contexto, los comentarios de un push anterior sin el código del último push (D120) y los que no caben en lo que queda del tope de gasto, que reserva ahí. Reparte los demás con un *fan-out* de `Send`, cada uno con la pregunta de su fuente: por una comprobación, si la causa esta PR; por un comentario del revisor, la del alcance, que son dos en la misma petición: si su arreglo cae dentro del alcance de la PR y si es trabajo de otra tarea o historia (D114, D116); y por un comentario de un push anterior, además, en la misma petición, si el último push ya lo arregla (D120). Cada uno va a su rama **`preguntarModelo`**, todas a la vez (como mucho 4), con una petición propia al modelo de decisión. **`reunirTriaje`** junta las respuestas y deja en el estado del hilo la clase, las probabilidades y el porqué de cada hallazgo, los tokens y el gasto de la PR, que LangSmith guarda en la traza; el aviso no cambia. Si GitHub falla al leer los hallazgos, `triar` se reintenta en la vuelta siguiente. Si el modelo no responde sobre un hallazgo, solo ese exige criterio, los demás salen con su clase y el aviso sale igual; lo que esa petición hubiera cobrado cuenta en el gasto. El primer fallo de una relanzable tiene su propia **ronda de triaje**, antes de relanzarla (D122): `triar` lee solo las relanzables que fallan en su primer intento (`readChecks`), sin los hilos del revisor ni las demás comprobaciones, que se trían antes del aviso final; sin el modelo, una con un caso evidente sale con él, y una sin contexto o que no cabe en el tope se queda sin pregunta; las demás van a `preguntarModelo` con la pregunta de la causa, y su gasto cuenta en el de la PR. `reunirTriaje` guarda el veredicto de cada una en el push (`firstTriage`), sin publicar nada: no se vuelven a preguntar en ese push, tampoco si el driver se salta `relanzar` tras un fallo pasajero, y un push nuevo empieza sin él. Tras cada ronda, el nodo **`decidir`** elige qué se hace por reglas, sin el modelo, y deja la acción y la regla que la toma en el estado, que LangSmith guarda en la traza: en el primer fallo, no relanzar si alguna relanzable sale *real* (GitHub relanza juntos los *jobs* fallidos del run) y relanzar en los demás casos, porque lo que no se sabe se relanza; en la final, arreglar si queda algún hallazgo *real* arreglable (BH3, más abajo) y, si no, publicar el resumen y avisar, con la regla que lo decide (D131). Ahí se enchufará escalar (BH4). Después, el nodo **`publicarResumen`** publica el triaje en la PR: un comentario firmado por push, con una fila por hallazgo (un comentario del revisor que es trabajo de otra tarea dice que **se capturaría**: la pregunta que llega al umbral y su probabilidad son el porqué) y una marca oculta con el SHA para no repetirlo si se reintenta; el de un push anterior se queda como historial. Un comentario del revisor de un push anterior dice de cuál, y vuelve a salir en el resumen de cada push hasta que se resuelve su hilo. Debajo de la tabla dice qué comprobaciones relanzó el sistema y pasaron (lo apunta el push al relanzar), y de cada relanzable relanzada, en esa línea o en el porqué de su fila, qué respondió su primer triaje: por ejemplo, «primer intento: p = 0,12 ≤ 0,20 · se capturaría», que es una nota y no una clase (BQ8). Una relanzable que no se relanzó porque la PR causa el fallo sale con lo que respondió su primer triaje, sin volver a preguntar, y la que no causa la PR dice que se capturaría. La cabecera dice si el sistema pide el arreglo de los hallazgos reales de ese push o no lo arregla (change `pr-fixer`). Si alguna relanzada pasó, el resumen se publica también en una PR lista para integrar, antes del aviso, y sin tabla si no hay hallazgos. Sin hallazgos ni nada relanzado que pasara, no publica nada. Si GitHub lo rechaza, lo deja en el log y el aviso sale igual; otro fallo deja el nodo pendiente, y el reintento no vuelve a triar. Una ejecución puede empezar sin el aviso de seguimiento (`silent`), cuando el driver ya ha avisado de que la reanuda. Cada aviso va en su propio nodo y cada espera en otro, con `interrupt()`, porque LangGraph vuelve a ejecutar el nodo interrumpido al reanudarlo (D73). Estado en memoria (`MemorySaver`) hasta BE7.
- **Reglas** (núcleo). Qué toca tras cada espera, si hay que pedir la revisión, el estado final y su motivo, y los tiempos de espera son funciones puras sobre la foto, sin LangGraph ni reloj: el grafo solo traduce cada paso a su nodo. Las del triaje también (`triage.ts`): si hay que triar, qué hallazgos caben en lo que queda del tope de gasto de la PR (el modelo de decisión estima cada petición antes de llamar, y las estimaciones se suman), la clave de cada uno, su clase y qué respuestas son del triaje en curso (la ronda). Una comprobación es *real* con una probabilidad de 0,80 o más de que la causa la PR, *no aplica* con 0,20 o menos y *exige criterio* entre las dos. Un comentario del revisor, con el umbral en las dos preguntas del alcance (D116): *real* si solo llega la de que cae dentro, *no aplica* (se capturaría) si solo llega la de que es de otra tarea, y *exige criterio* si no llega ninguna o llegan las dos. Uno de un push anterior es antes *no aplica* si llega la de que el último push ya lo arregla (D120), con las tres probabilidades en el porqué cuando no llega ninguna. Una incidencia nueva de SonarQube es *real* con una probabilidad de 0,80 o más de que su regla se cumple en ese código, *no aplica* (se aceptaría en SonarQube) con 0,20 o menos y *exige criterio* entre las dos (D118). También *exige criterio* por una regla, que se explica sin probabilidad: descartaría un hallazgo de severidad alta (un P0 o P1 que sería de otra tarea o que ya estaría arreglado, o una incidencia `BLOCKER` o `HIGH` que no aplicaría), la PR no dice su alcance, la comprobación de incidencias no anota ninguna legible, no tiene contexto (en una incidencia, su código), no se ha podido leer el código del último push de un comentario de un push anterior, no cabe en el tope o el modelo no ha respondido. Otra regla da *real* sin preguntar: la comprobación es determinista, es decir, falla solo si algo de la PR incumple su regla. Y otra, que una relanzable ha fallado dos veces; si no se ha podido relanzar, no ha terminado o se ha cancelado, *exige criterio*. El caso evidente del error (`evidentCase`) también es una función pura, que solo cambia el porqué. Qué se decide sin el modelo y en qué orden (`withoutModel`, con una rama para la ronda del primer fallo: caso evidente, sin contexto y tope) y qué se pregunta por cada fuente (`questionFor`) también son funciones puras, como qué relanzables entran en la ronda del primer fallo (`firstFailureChecks`) y qué se hace tras cada ronda (`decide()`, en `decision.ts`). El modelo solo da las probabilidades.
- **Aviso de dominio y puertos** (núcleo). El aviso dice qué pasa (sigue la PR, comprobaciones terminadas, estado final, detenida, reanudada) sin nada del canal. El de seguimiento termina con cómo detener la PR, para que la etiqueta se descubra sin leer este README. Los puertos `GitHubReader`, `ReviewReader`, `ReviewRequests` (si el sistema ya ha pedido la revisión de un push, y pedirla), `Findings` (los hallazgos de un push con su contexto, o solo unas comprobaciones, para el primer fallo de una relanzable), `DecisionModel` (la respuesta a la pregunta de un hallazgo, con la probabilidad del sí de cada pregunta sí o no que lleva, y lo que costaría preguntarlo; el nombre es el del glosario de PB: el *triador* son los nodos, y el *modelo de decisión*, la pieza que responde), `TriageSummaries` (si ya está el resumen del triaje de un push, y publicarlo), `CheckReruns` (relanzar los *jobs* fallidos de un run) y `Notifier` son interfaces del núcleo. El texto del resumen, como el del aviso, lo arma el núcleo (`triage-summary.ts`).

| Adaptador | Puerto | Tecnología | Qué hace |
|---|---|---|---|
| **GitHub** | `GitHubReader` | `octokit` | Lista las PR abiertas contra `main`, con sus etiquetas, lee las comprobaciones que exige `main` de sus reglas y, de los *check runs* de cada SHA, si cada una pasa, falla, no ha terminado (en cola o en curso) o no ha empezado (sin *check run*, D121), cómo acabó y, de una de GitHub Actions que falla, el intento y el run de su *job* y si ese run ha terminado; con dos *check runs* del mismo nombre, el más reciente. Todo validado con zod. Pide el token a un proveedor en cada petición, y hay dos clientes con dos identidades (D136): el del PAT del `.env`, que lee y pide la revisión, y el de la GitHub App del PR Babysitter, la misma que sube los arreglos, que publica el resumen del triaje y relanza. El token de la App lo da un proveedor (`app-token.ts`) que lo guarda hasta cinco minutos antes de que caduque (dura una hora) y comparte la petición en curso. Con el PAT, un 401 da un error propio, que el driver convierte en aviso; con la App, es una petición rechazada, y la escritura siguiente pide otro token. Solo escribe comentarios en una PR (`createComment`): la petición de revisión, con el PAT, y el resumen del triaje, con la App; y, con la App, relanzamientos de los *jobs* fallidos de un run (`rerunFailedJobs`, puerto `CheckReruns`). Otro 4xx que no sea el límite de la API da el error de petición rechazada, y también que GitHub no dé el token de la App (no está instalada o rechaza la clave): esas escrituras solo conocen el cliente de la App, así que nunca caen al PAT. Lee los **hilos de revisión** de una PR por GraphQL, de 100 en 100: si cada uno está resuelto y el comentario que lo abre (autor, cuerpo, fichero, la línea en su push y en el último, el SHA de su push y el trozo de diff); el login de un bot lleva `[bot]`, como en REST (D120). Para contar las vueltas del arreglo lee los commits de una PR, con el login de su autor y su mensaje. Para el triaje lee también el título y la descripción de una PR y, de cada comprobación que falla, su *check run* (la app que la ejecuta, cómo acabó y lo que publica), sus anotaciones y el log de su *job*, y el texto de un fichero en el commit del push (`fileAt`, para el código de una incidencia de SonarQube y el de un comentario de un push anterior; *Contents* en lectura, D117). Unas anotaciones, un log o un fichero que GitHub no da (caducado, borrado o sin permiso) no son un fallo; la red, un 5xx o el límite de la API sí, y se reintentan. |
| **Revisor (Codex)** | `ReviewReader` | zod | Lee los comentarios de la PR (a través del adaptador de GitHub), solo los de la cuenta del revisor, y saca del último bloque `codex-review-state` el commit revisado y si ha terminado. Sin bloque, o con uno que no se entiende, no hay revisión. Sus **hallazgos** no salen del bloque, cuyo `has_any_findings` arrastra los de otro push (la #166) y no sigue a los hilos (la #62), sino de sus hilos sin resolver: cuenta los que abre su cuenta, los del último push y los de los anteriores (D120). Otro revisor sería otro adaptador (BA3). |
| **Petición de revisión (Codex)** | `ReviewRequests` | zod | Pide la revisión con un comentario `@codex review`, escrito con el PAT del mantenedor (una GitHub App no vale: BA7), con una firma visible («lo pide el PR Babysitter») y una marca oculta con el SHA del push (D83). Para saber si ya la ha pedido, busca esa marca con el último SHA, solo en los comentarios del mantenedor: el repo es público y una copiada por otra cuenta no cuenta. |
| **Hallazgos** | `Findings` | zod | Con las lecturas de GitHub: los hilos sin resolver del revisor, de cualquier push, por el comentario que abre cada uno, sin las respuestas ni los que abren otras cuentas, con la insignia, la severidad (P0 y P1 son alta), el título y el texto que saca el adaptador de Codex, y su línea y trozo de diff originales (D120). Uno de un push anterior (su `originalCommit`, porque GitHub mueve `commit` al push siguiente) lleva ese push y el código del último push alrededor de su línea, 25 antes y 15 después, como una incidencia de SonarQube: la línea que GitHub le sigue en el último push o, si ya no la sabe, la suya; cada fichero se lee una vez. Si el fichero no está o la línea cae fuera, va sin código. De cada comprobación que falla, cómo acabó y su **contexto**, que arma el módulo `check-context.ts` con una estrategia por la app que la ejecuta (`app.slug`), no por su nombre (D114). En GitHub Actions, sus anotaciones útiles, todas: los errores con su fichero, su línea y su mensaje, y las informativas como resumen; se descartan las dos que deja cualquier *job* que falla (el `failure` de `.github` y el `notice` sin título). Si no queda ninguna, el paso que falla del log, entero y sin marcas de tiempo ni colores: no se queda en el primer `##[error]`, que en Playwright es solo la primera línea del error (`MOO-154`). En cualquier otra app, el título y el resumen que publica. El contexto dice de dónde sale (anotaciones, log o resumen de la app), se corta a 16 KiB y entonces lo dice, y sin él separa la comprobación que no lo da de la que no se ha podido leer. Es un módulo de este adaptador y no un puerto: hoy solo lo usa el triaje. La comprobación que lista las incidencias nuevas de SonarQube (`TRIAGE_SONAR_ISSUES_CHECK`, por defecto `sonar-issues`) se parte con el módulo `sonar-issues.ts` (D118), que lee sus anotaciones enteras, sin el corte de 16 KiB del contexto: de cada anotación de error saca la regla, su nombre, la severidad (`BLOCKER` y `HIGH` son alta), el fichero, la línea y el mensaje, y del aviso, cuántas trae; lee cada fichero una vez en el commit del push y le pone a cada incidencia el código de 25 líneas antes a 15 después, numerado y con `>>` en la suya (las 40 primeras si es del fichero entero, que la anotación marca con ` · fichero` al final del título, porque GitHub da línea a toda anotación). Una línea fuera del fichero, o un fichero que no llega, deja la incidencia sin código. Si no anota ninguna incidencia legible, la comprobación es un hallazgo como las demás. Para el primer fallo de una relanzable (`readChecks`, D122) da solo esas comprobaciones, con su contexto, y el título y la descripción de la PR, sin pedir los hilos del revisor. |
| **Modelo de decisión (Clef)** | `DecisionModel` | `@langchain/typesafe` | Una petición por hallazgo al protocolo `POST /v1/systemone`, hoy Clef en la nube de Ollama (D90, D114): en el `state`, la PR en su propio campo y el hallazgo por su clave, sin los demás; preguntas sí o no, en inglés, que lo nombran por su identidad, con sus criterios del sí y del no. Formula lo que elige el núcleo: la pregunta de la causa, para una comprobación (*«Is the failure of the required check '…' caused by the changes in this PR?»*; no la causa un test intermitente, un *timeout* o la CI), y las dos del alcance, para un comentario del revisor, sobre el mismo `state` (D116): P1, la del *spike* `MOO-120` sin tocar (*«Is fixing … within the scope of this PR's task?»*), y P2 (*«Does fixing … belong to work outside this PR's task, such as another task or story?»*), cuyo *no* dice que una decisión de diseño sobre el código de la PR no es de otra tarea. Para un comentario de un push anterior, delante de las dos del alcance y en la misma petición, con el código del último push en el `state` (D120): *«Does the code at this PR's latest push already fix …?»*; su *no* se lleva la duda (aún tiene el problema, no depende de esas líneas o el código no basta para saberlo), porque dar por arreglado lo que no lo está es el error caro. Para una incidencia de SonarQube, con su código en el `state`, si su regla se cumple en ese código (D118): *«Does the code that SonarQube rule … ('…') flags on … actually have the problem the rule describes?»*, con criterios genéricos (sí, si seguir la regla mantiene lo que el código debe hacer, aunque cueste; no, si el código muestra que la rompería, y un comentario de que es a propósito no basta). Devuelve la probabilidad del sí de cada pregunta y los tokens cobrados; si falla, un error con los tokens que ya hubiera cobrado. Antes de llamar, estima los tokens de la petición entera, para el tope. Otro modelo del mismo protocolo, o Clef en local, es configuración. |
| **Resumen del triaje** | `TriageSummaries` | — | Publica el texto del núcleo como un comentario de la PR, a nombre de la GitHub App del PR Babysitter (D136): firmado («Triaje del PR Babysitter», modo sombra) y con una marca oculta con el SHA del push. Para saber si ya está el de un push, busca esa marca en los comentarios de la App y en los del mantenedor, que los publicaba antes de D136: una copiada por otra cuenta no cuenta. |
| **Linear** | `Notifier` | `@linear/sdk` | Publica cada aviso como comentario de la app «PR Babysitter» en la tarea que tiene la PR adjunta (`attachmentsForURL`), mencionando al mantenedor; sin tarea, en el issue buzón (D70). Pide el token con *client credentials* y lo renueva solo. Si Linear falla, lanza, y el aviso se reintenta. |
| **Fixer** | `Fixer` | `fetch`, zod | Habla con el servicio `fixer` del compose por HTTP interno (D129): pide el arreglo de un push (`POST /jobs`, que no crea otro si ya lo hay), pregunta en qué está (`GET /jobs/:pr/:sha`), lo gastado por la PR (`GET /pulls/:pr/spent`) y, cuando el trabajo acaba, lo que ha costado (`GET /jobs/:pr/:sha/cost`), que queda en la traza. Valida las respuestas con el mismo esquema que el *fixer*. Si el *fixer* no contesta, lanza, y el grafo lo trata como un *fixer* que no está. |
| **Vueltas del arreglo** | `FixRounds` | — | De los commits de la PR que da el lector de GitHub, cuenta los push del sistema desde el último commit que no es suyo (los de la App, agrupados por su *trailer* `Babysitter-Push`) y qué comprobaciones arreglaron los dos últimos (sus *trailers* `Babysitter-Fix: check:`). Si GitHub no da los commits, el grafo decide como si no hubiera vueltas: el tope de gasto sigue acotando. |
| **Configuración** | — | zod | Lee y valida las variables de entorno al arrancar: si falta una o no vale, el proceso dice cuál y no arranca. La cuenta del revisor, la cadencia, el tiempo de espera, el modelo de decisión, su precio, el umbral y el tope del triaje tienen valor por defecto; la clave del modelo, no. La GitHub App tampoco: su *client ID* (`GITHUB_APP_CLIENT_ID`) y la ruta de su clave (`GITHUB_APP_PRIVATE_KEY_FILE`, que pone el compose) son obligatorios, y si la clave no se puede leer dice qué fichero; su login (`GITHUB_APP_LOGIN`) tiene valor por defecto (D136). Las del arreglo también (`FIX_ENABLED`, `FIX_BUDGET_USD`, `FIX_TIMEOUT_MINUTES` y `FIX_MAX_ROUNDS`); sin `FIXER_URL`, que pone el compose, no arregla. |

**El reparto del triaje** (D115). El patrón es un *fan-out* de LangGraph: la arista que sale de `triar` devuelve un `Send` por hallazgo, y cada rama recibe solo su hallazgo y la PR, no el estado del hilo. Las respuestas vuelven al estado por un reductor que las junta y se queda con las de la **ronda** más alta, un número que crece con cada triaje: el hilo sobrevive entre pushes, y sin la ronda el triaje de un push llevaría las respuestas del anterior. Una rama no lanza nunca, porque un error tumbaría el paso entero con las demás. Cada ronda es la del primer fallo de una relanzable o la final, y tras las dos va `decidir` (D122): el triaje dice qué pasa, y `decidir`, qué se hace.

```mermaid
flowchart LR
  espera["esperarComprobaciones<br/>esperarRevisor"] -- "primer fallo de una relanzable<br/>o estado final" --> triar["triar<br/>lee los hallazgos · sin contexto · tope"]
  triar -- "Send × N" --> p1["preguntarModelo<br/>hallazgo 1"]
  triar -- "Send × N" --> p2["preguntarModelo<br/>hallazgo 2"]
  triar -- "Send × N" --> p3["preguntarModelo<br/>hallazgo N"]
  triar -- "nada que preguntar" --> reunir
  p1 --> reunir["reunirTriaje<br/>clase y gasto"]
  p2 --> reunir
  p3 --> reunir
  reunir --> decidir["decidir<br/>qué se hace, por reglas"]
  decidir -- "no la causa la PR o no se sabe" --> relanzar["relanzar"] --> espera
  decidir -- "la PR causa el fallo" --> espera
  decidir -- "estado final" --> resumen["publicarResumen"] -- "si no arregla" --> aviso["avisarEstadoFinal"]
  decidir -- "arreglar" --> resumen
  resumen -- "si arregla" --> pedir["pedirArreglo"] --> esperarArreglo["esperarArreglo"]
  esperarArreglo -- "push nuevo" --> avisarArreglo["avisarArreglo"] --> espera
  esperarArreglo -- "falla o no termina" --> aviso
```

**El arreglo** (BH3, change `pr-fixer`, D127-D131). En la ronda final, `decidir` elige **arreglar** si queda algún hallazgo *real* arreglable. No lo es una relanzable que ha fallado dos veces, porque la PR no la causa o no está claro, salvo que falle junto a otra comprobación real y el *fixer* la pase antes del commit (`test`): entonces la causa lo mismo que a la otra (D135); y no se arregla ninguno si el arreglo está apagado (`FIX_ENABLED=false`), la PR ya ha gastado su tope (2 $) o las vueltas no acaban:

- **N vueltas:** el sistema ya ha subido 3 push de arreglo (`FIX_MAX_ROUNDS`) desde el último commit que no es suyo.
- **La misma comprobación dos veces:** la arreglaron los dos últimos push del sistema y vuelve a fallar.

Las vueltas se cuentan con el puerto `FixRounds`, que lee los commits de la PR con el PAT: sin estado propio, así que sobreviven a los reinicios. Un push del mantenedor pone la cuenta a cero.

- **`pedirArreglo`:** con el resumen ya publicado, pide al *fixer* un trabajo con esos hallazgos, el título y la descripción de la PR y lo que le queda del tope. Es un nodo de acción, como `relanzar`: el driver se lo salta con un push viejo o una PR detenida, y pedir dos veces el mismo push no crea dos trabajos.
- **`esperarArreglo`:** se para como las demás esperas y, en cada vuelta, pregunta al *fixer* en qué está. Nada se bloquea.
- **`avisarArreglo`:** con el push nuevo, el del arreglo o uno del mantenedor, avisa de lo que se ha quedado sin arreglar, si queda algo, con su motivo: exige criterio, no pasa las comprobaciones, el agente no ha podido o se acabó el tope. El hilo sigue con ese push sin el aviso de seguimiento.

Del push que se arregla no hay aviso del estado final: diría «necesita intervención» de algo que ya se está arreglando. Si el trabajo falla sin subir nada, se interrumpe dos veces, no termina en 60 min o el *fixer* no contesta, llega el aviso del estado final de siempre, con el motivo del arreglo. Lo que no se arregla también va en ese aviso: las relanzables que la PR no causa, el tope agotado y las vueltas que no acaban.

**El *fixer*** (`src/fixer/`, D129, D130). Un servicio aparte del compose, con su propia raíz de composición (`src/fixer/main.ts`) y la misma regla de fronteras: importa de `src/core` solo el contrato del trabajo, y `src/core` no sabe nada de él. Guarda los trabajos y el coste de cada uno en su SQLite (`node:sqlite`), en un volumen, y los hace **de uno en uno**, en orden de llegada.

Para cada trabajo pide un token de instalación de la GitHub App (dura una hora), lee la rama de la PR, la clona sin token en el SHA del push e instala sus dependencias. Después hace los arreglos **en orden**: las comprobaciones, todas juntas, porque una misma causa suele romper varias (D135), y luego cada incidencia de SonarQube y cada hilo del revisor. Por cada arreglo:

1. **El agente:** un `query()` del Claude Agent SDK en el clon, con `AGENTS.md` (`settingSources: ["project"]`), sus hallazgos con su contexto y el alcance de la PR. Solo puede leer, buscar, editar y ejecutar `pnpm lint`, `pnpm typecheck` y `pnpm test`; lo demás se deniega sin preguntar (`dontAsk`). Tiene un tope de turnos y lo que queda del tope de gasto. No hace commit ni push.
2. **Las comprobaciones:** el *fixer* pasa `lint`, `typecheck` y `test`. `e2e` no: lo pasa la CI tras el push (matiza BE10).
3. **El commit,** si pasan: va a nombre de la App y cita en *trailers* cada hallazgo y el push que arregla (un `Babysitter-Fix: check:lint` por hallazgo y `Babysitter-Push: <SHA>`), para que el babysitter cuente las vueltas. Si no pasan, si el agente no termina o si el diff lleva un secreto del *fixer*, deshace los cambios y sus hallazgos quedan sin arreglar, con su motivo.

Al pasar del tope, el arreglo en curso no se sube y los demás no se empiezan. Al final hay **un solo push**, sin forzar. Justo antes, el *fixer* lee con el token de la App que la PR sigue abierta, sin la etiqueta `babysitter:stop` y con la cabeza en el SHA del trabajo; si no, no sube nada y el trabajo queda obsoleto. Si la rama avanza en el último segundo, GitHub rechaza el push y tampoco se pisa nada. Sin ningún commit no hay push.

Si el *fixer* se reinicia a mitad de un trabajo, al arrancar lo retoma una vez desde cero, con un clon limpio, si la PR sigue en su SHA; si ya era el segundo intento, queda **interrumpido** y el aviso final lo dice, y si la PR ha cambiado, queda obsoleto.

**Raíz de composición (`main.ts`).** Monta la configuración, los adaptadores (el cliente del *fixer*, si hay `FIXER_URL`) y el driver, y da vueltas hasta que el contenedor la para.

**Depurar el grafo en LangGraph Studio** (solo en local). `pnpm --filter @moodtable/pr-babysitter studio` arranca el servidor de LangGraph en `localhost:2024` y abre Studio en el navegador (la primera vez, Chrome pide permiso para que la página acceda a la red local); no envía trazas a LangSmith. Se ven los nodos, el que se ejecuta en cada paso y el estado; cada hilo hace de una PR: se lanza con una foto escrita a mano, se para en cada `interrupt()` y se reanuda con la foto siguiente. Los avisos, las peticiones de revisión y el resumen del triaje van al log del servidor, no a Linear ni a GitHub, y el triaje usa hallazgos y un modelo falsos: un hallazgo de cada fuente, las comprobaciones con un origen de contexto distinto cada una, para ver las tres clases: el comentario del revisor sale de otra tarea (se capturaría), el de un push anterior, ya arreglado, y las comprobaciones, por turnos, *real* y *exige criterio*; el primer fallo de una relanzable no lo causa la PR, así que se relanza y el resumen dice que se capturaría (`src/studio.ts`).

## 3. Descripción de alto nivel del proyecto y estructura de ficheros

El repositorio es un **monorepo con pnpm workspaces**. El producto son tres paquetes: `engine` (el motor), `panel` (el front) y `shared` (los esquemas comunes). Un cuarto, `pr-babysitter`, es una herramienta de desarrollo, y `e2e` y `tooling` son miembros del workspace sin ser paquetes del producto. Se descartó un único paquete porque con paquetes separados la frontera entre motor y navegador la impone la estructura: el panel **solo puede importar lo que exporta `shared`**, así que no puede acabar lógica de luces en el navegador. Además, cada lado tiene sus dependencias y su configuración de TypeScript (Node frente a DOM). En la Pi, el script de instalación clona el repositorio, instala las dependencias y construye el panel, que sirve el motor. No se usa Nx ni Turborepo porque con estos paquetes no aportan nada que los workspaces no den ya.

```
mood-table-v2/
├── packages/
│   ├── shared/     # Esquemas TypeBox comunes: parámetros de efectos, comandos, config de la tira, formato de frames
│   ├── engine/     # Motor (un proceso Node en la Pi): núcleo y adaptadores, separados
│   ├── panel/      # Front (React + Vite): panel de control y visor
│   └── pr-babysitter/  # Herramienta de desarrollo, no producto: sigue cada PR y avisa por Linear (§2)
├── e2e/            # Tests E2E (Playwright) contra el motor real
├── tooling/        # Scripts del repo con sus tests: la comprobación de incidencias de SonarQube, la preparación de config/local.json para pnpm dev…
├── openspec/       # Specs de SDD: specs vivas, cambios en curso y archivados
├── config/         # Configuración de cada instalación: demo.json (simulador), cloud.json (demo pública), local.json (ignorado por git) y audio/ (el tema de la demo)
├── deploy/         # install.sh y la unidad systemd (mesa y demo), y demo/: Caddy, el drop-in y el temporizador de la demo pública
├── docs/           # PRD, diseño (arquitectura, modelo de datos, API, panel), instalación, ficha y decisiones, instrucciones de trabajo, openapi.yaml, el documento del PR Babysitter y los spikes
├── .github/        # CI (GitHub Actions) y Dependabot
├── .claude/        # Skills, subagentes, comandos de OpenSpec, hooks y evals de Claude Code
├── .agents/        # Skills de terceros (enlazadas desde .claude/skills/)
├── AGENTS.md       # Instrucciones para agentes de código (estándar abierto)
└── HARDWARE_SETUP.md  # Montaje y comprobación de la mesa
```

**Cómo refleja la arquitectura hexagonal (§1):**

- Dentro de **`engine`**, el **núcleo** (bucle, análisis de audio, efectos y los **puertos**, que son interfaces del núcleo) y los **adaptadores** (audio, luz, HTTP, persistencia) viven en carpetas separadas. El núcleo no conoce ALSA, el puerto serie, Fastify ni el disco; añadir la F1 o el firmware propio es añadir un adaptador.
- Solo la **raíz de composición** (`main.ts`, con `engine.ts`) conoce a la vez el núcleo y los adaptadores.
- La regla "el núcleo no importa de los adaptadores" se comprueba con una **regla de lint** (`eslint-plugin-boundaries`, con los elementos `engine-core`, `engine-adapter` y `engine-main`; la misma regla limita el panel a la entrada de `shared`), así que no depende de la disciplina de quien escriba el código, sea persona o agente.

**Por qué un efecto vive en dos paquetes:** su **esquema** de parámetros está en `shared`, porque lo necesitan el panel (para generar controles) y la API (para validar). Su **render** está en `engine`, porque es lógica de luces y el navegador no debe tenerla.

**`e2e/` es un miembro del workspace, pero no un paquete del producto** (`@moodtable/e2e`): tiene sus propias dependencias (Playwright) y su `tsconfig`, y así el lint y la comprobación de tipos lo cubren como al resto. No importa código de los paquetes: prueba el sistema desde fuera, por el navegador. El motor por defecto de los E2E tiene una tira con *respiración* y sin audio; los specs que necesitan audio, o pararlo y arrancarlo, lanzan el suyo en un puerto libre (`e2e/engine.ts`). Los 8 specs, en §6.

**Carpetas fuera de los workspaces:**

- `openspec/`: las specs que guían cada cambio (Spec-Driven Development).
- `.claude/` y `AGENTS.md`: la configuración del agente de código. Donde existe un estándar se usa: las instrucciones del proyecto van en **`AGENTS.md`**, que leen distintas herramientas (Claude Code lo recibe a través de un `CLAUDE.md` que lo importa). Donde no existe, se usa la ubicación de la herramienta: las skills (`create-story`, `refine-story`, `estimate-story`, `create-spike`, `close-spike` y `capture`), los subagentes (`estimator` y `poke-holes`), los comandos de OpenSpec, los hooks y las evals van en `.claude/`, que es donde Claude Code los busca. El firmware propio (should-have) no se ha empezado: no hay carpeta `firmware/`.

## 4. Infraestructura y despliegue

Mood Table se despliega en **dos entornos con el mismo script de instalación**: la **mesa** (producción real, una Raspberry Pi 4 en la red local) y la **demo pública** (una instancia EC2 en AWS, para que cualquiera pueda probarla sin hardware). Los dos son una máquina Linux **arm64** con el motor como servicio `systemd`. Solo cambia el fichero de configuración (qué tiras hay, de dónde sale el audio y dónde se guarda el estado) y lo que la demo añade encima: Caddy y un temporizador que la devuelve a su estado inicial. Los dos se despliegan **a mano**, sin despliegue continuo (D125).

```mermaid
flowchart LR
  dev["💻 Desarrollo<br/>portátil · Pi 3 B+"]

  subgraph gh["GitHub"]
    direction TB
    repo["Repositorio"]
    ci["GitHub Actions<br/>lint · tipos · tests · E2E<br/>SonarQube (quality gate)"]
    repo --> ci
  end

  subgraph home["Casa · red local"]
    direction TB
    subgraph pi["Raspberry Pi 4 (arm64) · mesa"]
      direction TB
      svcPi["systemd · usuario moodtable<br/>motor Node.js :8080"]
      db[("SQLite<br/>estado")]
      svcPi --- db
    end
    lb["💡 Arduino (Adalight)<br/>USB serie"]
    snd["🎚️ Tarjeta de sonido USB"]
    lan["🖥️ Panel en la red local"]
    svcPi --> lb
    snd --> svcPi
    lan <--> svcPi
  end

  subgraph aws["AWS · región UE"]
    direction TB
    subgraph ec2["EC2 t4g.micro (arm64) · demo · IP elástica"]
      direction TB
      caddy["Caddy :80/:443<br/>HTTPS Let's Encrypt"]
      svcDemo["systemd · usuario moodtable<br/>motor Node.js 127.0.0.1:8080<br/>audio = WAV · estado en memoria"]
      timer["systemd timer<br/>reinicio cada 3 h"]
      caddy --> svcDemo
      timer -.-> svcDemo
    end
  end

  dns["Route 53<br/>A moodtable.josebaalonso.tech"]
  visitor["🌍 Visitante / evaluador"]

  dev -- "push / PR" --> repo
  repo -- "install.sh (a mano, por SSH en la red local)" --> svcPi
  repo -- "install.sh + demo/setup.sh (a mano, por SSM)" --> svcDemo
  visitor -- "HTTPS + WSS" --> caddy
  dns -.-> caddy

  classDef ext fill:#f1f3f5,stroke:#495057,color:#000
  class dev,visitor,dns,lb,snd,lan ext
```

### Los dos entornos

| | Mesa (producción) | Demo pública |
|---|---|---|
| **Máquina** | Raspberry Pi 4 (arm64) | AWS EC2 `t4g.micro`: 2 vCPU Graviton (arm64), 1 GB |
| **Tiras** | Tira de la mesa (Adalight), visible también en el visor | Solo tiras virtuales: sin puertos serie |
| **Audio** | Tarjeta de sonido USB (`arecord`) | Fichero WAV en bucle, con licencia libre |
| **Estado** | SQLite en la tarjeta SD ([`modelo-de-datos.md`](modelo-de-datos.md)) | En memoria; vuelve al inicial cada 3 horas, cuando un temporizador reinicia el motor |
| **Acceso** | Red local, sin autenticación | `https://moodtable.josebaalonso.tech`, sin login |
| **Despliegue** | A mano: `deploy/install.sh` por SSH desde la red local | A mano: `deploy/install.sh` y después `deploy/demo/setup.sh`, desde una sesión de SSM |

**Por qué arm64 en los dos.** Es la arquitectura de la Pi. Con una instancia Graviton en la nube, el motor y sus dependencias nativas (`serialport`, SQLite) se instalan y se prueban igual en los dos sitios, y las medidas de rendimiento de la demo son representativas de la mesa. Es un único procedimiento de despliegue, no dos.

**Por qué una máquina virtual (EC2).** El motor es un proceso de larga duración con un bucle continuo y WebSocket, así que necesita una máquina siempre disponible y no un servicio que duerma la aplicación. Una EC2 replica la mesa (Linux + `systemd`), de modo que el script de instalación es el mismo en los dos entornos.

### Proceso de despliegue

1. **Integración continua (en cada PR).** GitHub Actions ejecuta lint (incluida la regla "el núcleo no importa de los adaptadores", §3), comprobación de tipos, tests unitarios y de integración, el E2E con Playwright (§6) y el análisis de SonarQube Cloud, con una comprobación propia que falla si el PR añade incidencias nuevas (el *quality gate* gratuito no las cuenta). Esa comprobación anota cada incidencia en su línea del PR, con su regla y su nombre, su severidad y su mensaje, hasta 10, y avisa del total (`MOO-167`). Además, Codex revisa cada PR (D62) y no se integra con hilos de revisión sin resolver. Si algo falla o no se supera el *quality gate*, el PR no se integra. Los PR van contra `main`; la rama de cada entrega es una foto de `main` (D41).
2. **Instalación y actualización (los dos entornos, a mano).** El script de instalación, `deploy/install.sh` (D110), que el maker lanza en la Pi por SSH con `curl … | sudo bash` ([`instalacion.md`](instalacion.md)), y el autor en la EC2 desde una sesión de SSM. En bash, porque Node.js todavía no está instalado. Instala `git` y Node.js 24 del repositorio de NodeSource, que lo deja en `/usr/bin/node` y lo parchea con `apt upgrade` sin salir de la 24; activa pnpm con `corepack`; crea el usuario de sistema `moodtable` (sin shell de entrada, con los grupos `dialout` y `audio`); hace un clon superficial de `main` (u otra rama o etiqueta que se le pase) en `/opt/moodtable.new`, instala las dependencias y construye el panel; deja el fichero de configuración base (la demo con `server.host` en `0.0.0.0`); le da toda la instalación a `moodtable`, la mueve a `/opt/moodtable` y registra la unidad `systemd`. Todo lo que puede fallar por la red o el disco pasa antes de tocar `/opt/moodtable`. `git log -1` en `/opt/moodtable` dice qué commit está instalado. Si ya hay una instalación (la suya en `/opt/moodtable`, o la anterior de la mesa, que encuentra por el `WorkingDirectory` de la unidad registrada), primero pregunta, leyendo de `/dev/tty`, si conservar o sobrescribir su `config/local.json`; sin una de las dos respuestas termina sin tocar nada, y con conservar también si el fichero guarda el estado fuera de la instalación (lo comprueba con el Node que ya hay). Al reinstalar, el fichero conservado o el base (con el anterior como `.bck`) va a la instalación nueva, `data/` no se copia, se para el servicio, la instalación del script se aparta a `/opt/moodtable.old` y se borra en cuanto la nueva ocupa su sitio. El clon anterior no se toca. ShellCheck lo revisa en `pnpm lint`; los escenarios se prueban a mano en la mesa. Para **actualizar**, se vuelve a lanzar: reinstala con lo último de `main`. **Volver atrás** es lanzarlo con la rama o la etiqueta anterior.
3. **La demo encima (en la EC2, a mano).** En la `t4g.micro`, que tiene 1 GB de memoria, antes de `install.sh` se crea un *swap* de 2 GB, para que instalar las dependencias y construir el panel no se queden sin memoria. Después de `install.sh`, `sudo bash /opt/moodtable/deploy/demo/setup.sh` la convierte en la demo pública (D125): deja `config/cloud.json` como fichero de configuración (dos tiras virtuales, el audio de ejemplo, el estado en memoria, 30 fps y el motor solo en `127.0.0.1`), instala Caddy de su repositorio oficial con `deploy/demo/Caddyfile`, añade a la unidad el *drop-in* `deploy/demo/moodtable-demo.conf` y registra el temporizador `moodtable-reset.timer`. Al terminar reinicia el motor y comprueba que ha arrancado. Se puede volver a lanzar, y hay que hacerlo después de cada `install.sh`, que deja otra vez la configuración base. ShellCheck lo revisa también en `pnpm lint`.

**Por qué sin despliegue continuo** (D125). El diseño inicial (D30) preveía releases y un workflow de GitHub Actions que, por SSM, lanzara un `update.sh` en la EC2. No llegaba a tiempo para la entrega final, y desplegar a mano con el mismo `install.sh` de la mesa deja un único procedimiento, ya probado, sin nada nuevo que probar. El precio: integrar en `main` no actualiza la demo; hay que volver a lanzar los dos scripts. Tras cada despliegue, el autor comprueba a mano que la demo funciona.

**Servicio `systemd`** (`deploy/moodtable.service`, D106). Arranca el motor al encender la máquina, como el usuario propio `moodtable`, desde la instalación de `/opt/moodtable` y con su `config/local.json`. La registra el script de instalación (D110). Antes de lanzarlo espera a que `udev` termine con los dispositivos enchufados al encender (`udevadm settle`), para que el puerto serie del controlador Adalight y la tarjeta de sonido ya estén cuando el motor los abre; si la espera se agota, lo lanza igualmente. No espera a la red: las tiras pintan aunque no la haya, y como la mesa escucha en `0.0.0.0`, el panel se abre en cuanto llega. **No lo reinicia** si termina o se cae: queda en `failed`, con el motivo en el registro (`journalctl -u moodtable -b`), y el DJ lo recupera apagando y encendiendo la mesa. En la demo, un *drop-in* le añade `Restart=on-failure`: allí no hay un DJ que apague y encienda. Junto con el guardado del estado en SQLite, es lo que permite que la mesa "vuelva como estaba" (H5) tras un corte de luz. El estado va, si el fichero de configuración no dice otra cosa (`instrumentState`, [`modelo-de-datos.md`](modelo-de-datos.md)), en `data/instrument-state.db` dentro de la instalación, que es toda de `moodtable`, así que puede escribir ahí. Si no pudiera, el motor arranca igual, sin guardar, y lo dice en el log.

### Detalles de la demo pública

- **HTTPS con Caddy.** Caddy recibe el tráfico en los puertos 80 y 443, obtiene y renueva solo el certificado de Let's Encrypt y reenvía HTTP y WebSocket al motor, que solo escucha en `127.0.0.1`. La configuración (`deploy/demo/Caddyfile`) cabe en unas líneas:

  ```
  moodtable.josebaalonso.tech {
      encode zstd gzip
      reverse_proxy 127.0.0.1:8080
  }
  ```

- **Vuelta al estado inicial.** El temporizador `moodtable-reset.timer` reinicia el motor cada 3 horas, a horas fijas (00:00, 03:00, 06:00… UTC). Con el estado en memoria, cada tira vuelve al efecto que declara y a los valores por defecto, lo deje como lo deje el último visitante. El panel abierto pierde la conexión unos segundos y se reconecta solo. `systemctl list-timers moodtable-reset.timer` dice cuándo toca el siguiente.

- **DNS.** Un registro `A` en Route 53, donde está la zona de `josebaalonso.tech` (el dominio se registró en Spaceship), apunta el subdominio a la **IP elástica** de la instancia. La IP elástica no cambia aunque la instancia se pare, y no cuesta más que una IP pública automática.
- **CPU.** Las `t4g` acumulan créditos de CPU cuando están por debajo de su línea base (el 10 % de cada vCPU en la `t4g.micro`) y los gastan en ráfagas. La instancia va en modo de créditos *standard* (si se agotan, se ralentiza en lugar de facturar más) y el motor corre a **30 fps**, siempre, haya o no navegadores conectados. **Medido el 21-nov** en la instancia, durante 60 s: sin ningún navegador, el motor gasta un **1,9 %** de una vCPU; con un panel conectado, un **1,5 %**, y Caddy un 0,5 % (la diferencia es ruido de la medida). La instancia entera, por debajo del 2 %, así que acumula créditos todo el tiempo y la pausa del bucle sin navegadores no hace falta (D125). Memoria: el motor ocupa unos 145 MB y tarda unos 13 s en arrancar; mientras arranca, Caddy responde 502.
- **Red y acceso.** El grupo de seguridad solo abre 80 y 443. La administración se hace por SSM Session Manager, sin SSH. Las actualizaciones de seguridad del sistema operativo se aplican solas (`unattended-upgrades`).
- **Coste previsto.** ~6 $/mes de instancia + ~3,6 $/mes de IPv4 pública + disco: **unos 10 $/mes**, con una **alerta de presupuesto** en AWS.

### Evidencia de funcionamiento (entrega final)

- **URL pública** de la demo: suena un tema, las tiras virtuales reaccionan y el panel cambia los parámetros en vivo. Cómo probarla, en [`instalacion.md`](instalacion.md).
- **[Vídeo](https://youtu.be/SKcjWI1v5Rw)** del flujo completo en la mesa: panel → motor → tira física → apagar y encender → vuelve al último estado.

### PR Babysitter

La herramienta de desarrollo que sigue las PR (§2) no se despliega con el instrumento ni en la Pi (D66): corre en un contenedor de Docker en una máquina de casa, mientras dure el desarrollo.

- **Imágenes:** `packages/pr-babysitter/Dockerfile` se construye desde la raíz del monorepo y, con `pnpm deploy`, solo lleva ese paquete y sus dependencias de producción, sobre Node 24 y con el usuario `node`. Tiene dos *targets*:
  - `babysitter`;
  - `fixer`, que añade `git` y `pnpm` para clonar, instalar y pasar las comprobaciones. El SDK trae el binario de Claude Code de la plataforma de la imagen: no hace falta instalarlo aparte.
- **Arranque:** `docker compose up -d` en `packages/pr-babysitter/` levanta los dos servicios, `pr-babysitter` y `fixer`. Necesita:
  - su `.env` y su `fixer.env` al lado (los nombres, en `.env.example` y `fixer.env.example`);
  - la clave de la App en `~/.config/pr-babysitter/app-private-key.pem`, que el compose monta en los dos servicios como el secreto `github-app-key` (D136).

  Sin `fixer.env` o sin la clave, no arranca ninguno. `restart: unless-stopped` lo levanta si cae o si se reinicia la máquina; para quitarlo, `docker compose down`.
- **Sin puertos:** solo hace peticiones hacia fuera, así que no abre nada hacia dentro:
  - a GitHub: el polling, las peticiones de revisión, los resúmenes del triaje y el push de los arreglos;
  - a Linear: los comentarios;
  - al modelo de decisión: sus preguntas;
  - a Anthropic: el agente.

  El *fixer* escucha en `http://fixer:8080` solo dentro de la red del compose.
- **Sin estado propio, salvo el del *fixer*:** al reiniciarse, el babysitter reconstruye desde GitHub qué PR sigue y cuáles están detenidas (D73, D75). El *fixer* guarda la cola y lo gastado por cada PR en el volumen `fixer-data`, así que sobreviven a los reinicios de los dos; si se borra el volumen, la cuenta del gasto vuelve a cero. Pararlo no deja nada a medias: lo único que escribe en GitHub son sus peticiones de revisión, y al arrancar no repite la de un push que ya la tiene, porque la reconoce por su marca (D83).
- **Detener el seguimiento de una PR:** se le pone la etiqueta `babysitter:stop` (solo puede quien tiene permiso de escritura en el repo). En la vuelta siguiente, hasta 60 s después, llega a su tarea de Linear el aviso de que está detenida; quitándole la etiqueta, el de que se reanuda. Para parar el sistema entero, `docker compose down`.
- **Al desplegarlo por primera vez**, hay que crear la etiqueta en el repo: `gh label create "babysitter:stop" --description "El PR Babysitter deja de seguir esta PR mientras la tenga"`. Sin ella no se puede detener ninguna PR; el sistema funciona igual.
- **La identidad del sistema en GitHub** (D128, D136). Una GitHub App propia, `mood-table-pr-babysitter`, instalada solo en este repo con *Contents*, *Pull requests* y *Actions* en escritura, *Metadata* en lectura y sin webhook. Sus commits, el resumen del triaje y los relanzamientos salen a su nombre, y su push lanza la CI; solo el `@codex review` sigue con el PAT (BA7). Su clave privada se guarda fuera del repo (en casa, `~/.config/pr-babysitter/app-private-key.pem`, con permisos `600`) y la ven el babysitter y el *fixer*: el compose se la da a los dos como el secreto `github-app-key`, y el *client ID* va en el `.env` (`GITHUB_APP_CLIENT_ID`) y en el `fixer.env` (`FIXER_APP_CLIENT_ID`). Al darle a la App un permiso nuevo en sus ajustes, como *Actions* en escritura, hay que aceptarlo en su instalación del repo: sin él, los relanzamientos se rechazan y la PR pasa a «necesita intervención» con ese motivo. Antes de darle la clave al *fixer*, `main` tiene que tener el *ruleset* «solo el mantenedor integra»: una sola regla, *Restrict updates*, con el rol de administrador exento. Sin él, la App podría integrar.
- **Trazas en LangSmith** (D76). Con `LANGSMITH_TRACING=true` y una API key en el `.env` (y `docker compose up -d` para recrear el contenedor), cada ejecución del grafo llega a [LangSmith](https://smith.langchain.com), al proyecto de `LANGSMITH_PROJECT` (`pr-babysitter`): los nodos por los que pasa, el estado de entrada y salida de cada uno y sus tiempos. En la pestaña *Threads* del proyecto, cada PR es un hilo que lleva su número, porque LangGraph copia el `thread_id` a la metadata de cada ejecución. Si la cuenta de LangSmith es de la región UE, hace falta además `LANGSMITH_ENDPOINT=https://eu.api.smith.langchain.com`: sin él, LangSmith rechaza cada envío (403) y no llega ninguna traza, sin nada en el log. Las envía la librería `langsmith`, que ya viene con `@langchain/core`: no hay código propio. En el contenedor de casa están siempre encendidas; en `.env.example`, apagadas. Studio (§2) no lee el `.env`, así que no las envía. Qué datos salen y el límite del plan gratuito, en §5.
- **El arreglo** (D129, D130). La clave de la API de Anthropic va en el `fixer.env` (`ANTHROPIC_API_KEY`): el SDK no admite la suscripción de claude.ai. Tienen valor por defecto:
  - en el `fixer.env`: el modelo (Sonnet), el tope de turnos por hallazgo (40) y lo más que tarda cada comando en el clon (15 min);
  - en el `.env` del babysitter: el tope de gasto por PR (`FIX_BUDGET_USD`, 2 $), la espera de cada arreglo (`FIX_TIMEOUT_MINUTES`, 60 min) y los push de arreglo seguidos por PR (`FIX_MAX_ROUNDS`, 3).

  La vuelta atrás es `FIX_ENABLED=false`: el sistema avisa como antes, sin pedir arreglos. El log del *fixer* (`docker compose logs fixer`) da el coste de cada hallazgo y lo que lleva gastado cada PR.
- **Modelo de decisión del triaje** (D90). Una cuenta de [Ollama](https://ollama.com) de pago por uso, sin suscripción, con créditos prepagados y la recarga automática apagada: ese saldo es el presupuesto mensual (BA5), y si se acaba, los hallazgos exigen criterio y los avisos siguen. Su clave va en el `.env` (`DECISION_MODEL_API_KEY`); el modelo (`clef:27b`), su precio (0,24 $ por millón de tokens de entrada), el umbral (0,80) y el tope por PR (0,05 $) tienen valor por defecto (`.env.example`). También las comprobaciones deterministas, que salen *real* por regla sin preguntar al modelo (`TRIAGE_RULE_CHECKS`, por defecto `lint,typecheck,SonarCloud Code Analysis`): son los nombres que exige `main`, separados por comas, y una comprobación nueva o un *job* renombrado no está en la lista, así que se pregunta al modelo. Una coma sola apaga la regla. Las comprobaciones relanzables, igual (`RERUN_CHECKS`, por defecto `test,e2e`): con una coma sola, el sistema no relanza ninguna y vuelve a avisar del primer fallo. La comprobación que lista las incidencias nuevas de SonarQube se reconoce por su nombre (`TRIAGE_SONAR_ISSUES_CHECK`, por defecto `sonar-issues`): cada incidencia que anota se tría por separado, y si se renombra el *job*, se pregunta por la causa como las demás. Para usar Clef en un Ollama local, basta con cambiar `DECISION_MODEL_BASE_URL` y poner el precio a 0.

### Sacrificios

- **Operación a cargo del autor.** Sistema operativo, Caddy y la instancia se mantienen y se despliegan a mano; un PaaS lo daría hecho. Se compensa con scripts que se pueden volver a lanzar y actualizaciones de seguridad automáticas.
- **Una sola instancia, sin alta disponibilidad.** Si cae, la demo no está hasta que `systemd` la reinicia. Es suficiente para una demo.
- **Infraestructura sin código (IaC).** La instancia (`eu-west-1`, Ubuntu 24.04 arm64, disco gp3 de 16 GiB, IMDSv2), el grupo de seguridad, la IP elástica, el rol de SSM, el registro DNS y el presupuesto con su alerta se crearon una vez a mano, con la API de AWS; Terraform o CDK quedan fuera del MVP.
- **Sin despliegue continuo** (D125). Integrar en `main` no actualiza la demo: hay que volver a lanzar los dos scripts.
- **Coste fijo** de ~10 $/mes.

## 5. Seguridad

La seguridad se plantea **por contexto**, porque el riesgo no es el mismo en la mesa que en internet. Buena parte la resuelven decisiones de arquitectura, sin código adicional.

### En la mesa (red local)

- **Sin autenticación, por decisión explícita.** Es una red doméstica de confianza, el sistema no guarda datos personales y el peor caso es que alguien de la casa cambie las luces. Queda fuera del MVP.
- **Solo local salvo que se pida.** Por defecto, el motor escucha únicamente en `127.0.0.1:8080`. La mesa declara `server.host: 0.0.0.0` para abrir el panel a la red local (lo escribe el script de instalación), y la demo pública solo escucha en `127.0.0.1`, detrás de Caddy.
- **La API no puede tocar el hardware.** Las tiras (puertos, número de LEDs, límites de potencia) se declaran en el fichero de configuración, no en la base de datos ([`modelo-de-datos.md`](modelo-de-datos.md)). Desde la red solo se puede cambiar el efecto y sus parámetros, nunca a qué puerto se escribe ni cuánta corriente se permite.
- **El proceso no corre como root.** Es una de las razones para descartar la conexión por GPIO, que exige root. Corre con el **usuario propio** `moodtable`, un usuario de sistema sin shell de entrada que solo tiene los grupos de los puertos serie (`dialout`) y de la tarjeta de sonido (`audio`), y ningún permiso de administrador: quien comprometiera el motor desde la red local no podría usar `sudo` (D110). Es dueño de toda la instalación, código incluido; dejar el código a root no cambiaría nada para el maker, que necesita `sudo` en los dos casos para editar la configuración, y la API no puede escribir ficheros.

### En la demo pública (internet)

- **Estado compartido y volátil.** La demo usa el adaptador de persistencia **en memoria** (su configuración declara `"instrumentState": { "type": "memory" }`, [`modelo-de-datos.md`](modelo-de-datos.md)): nada se escribe en disco y el estado vuelve al inicial cada 3 horas (§4). Todos los visitantes ven el mismo visor; que uno vea lo que toca otro se asume como parte de la demo.
- **Sin hardware.** La configuración de la demo solo declara tiras virtuales y un fichero de audio de ejemplo, que se sirve en `/audio` sin su ruta en disco, así que no hay puertos serie expuestos.
- **Sin límite de peticiones ni de conexiones WebSocket: riesgo aceptado.** El diseño inicial preveía `@fastify/rate-limit` y un máximo de conexiones, y no se implementaron. Lo peor que puede hacer un visitante es cambiar el efecto o la intensidad de todos o cargar la instancia; el estado vuelve al inicial cada 3 horas y la instancia está en modo de créditos *standard*, que se ralentiza en vez de facturar más, con una alerta de presupuesto (§4).
- **HTTPS** con Caddy y certificado de Let's Encrypt; la instancia solo abre los puertos 80 y 443 y se administra sin SSH, por AWS Systems Manager (§4).

### En todo el sistema

- **Validación de todas las entradas** con los esquemas TypeBox: tipos, rangos y rechazo de campos desconocidos. Un parámetro fuera de rango se rechaza antes de llegar al motor. El fichero de configuración se valida igual al arrancar.
- **Mismo origen:** el panel lo sirve el propio motor, así que no se abre CORS.
- **El WebSocket solo va del motor al navegador:** el motor no lee lo que le llega por él. Los cambios entran solo por la API HTTP, validada.
- **Sin cabeceras de seguridad HTTP propias:** el diseño inicial preveía `@fastify/helmet`, y no se implementó. El panel no tiene login, ni cookies, ni datos de nadie, así que es una deuda menor; en la demo, Caddy podría añadirlas sin tocar el motor.
- **Sin secretos:** el instrumento no necesita claves ni credenciales. No hay login: el README lo indica expresamente en las instrucciones de prueba. La única pieza con secretos es la herramienta de desarrollo (abajo).

### En el PR Babysitter (herramienta de desarrollo)

Necesita tres credenciales, y cada una tiene el mínimo de permisos que pide lo que hace (D71, D128):

- **GitHub:** un PAT *fine-grained* del mantenedor limitado al repo `mood-table-v2`. Desde D136 solo lee y pide la revisión, que Codex solo atiende del mantenedor (BA7): el resumen del triaje y los relanzamientos salen con la App (abajo). Sus permisos no se recortan: el `@codex review` sigue necesitando la escritura, y la vuelta atrás a la versión anterior vuelve a escribir con él. Tiene Metadata en lectura e **Issues y Pull requests en escritura**, porque GitHub exige los dos para comentar en una PR, y el sistema comenta para pedir la revisión (D83, que matiza D71). También **Checks en lectura**, para leer el *check run* y las anotaciones de cada comprobación que falla (D114), y **Actions en escritura**, para leer su log, su intento y su run y relanzar los *jobs* fallidos de su run (D119), aunque desde D136 relanza la App; hoy GitHub da las lecturas sin ellos porque el repo es público, pero el token declara lo que usa. **Contents solo en lectura**, para leer el código alrededor de cada incidencia nueva de SonarQube en el commit del push (D117): no puede hacer push ni integrar, y el merge sigue siendo solo del mantenedor (D64). Con esos permisos podría, por ejemplo, cerrar una PR o quitarle la etiqueta `babysitter:stop`, pero el código solo escribe con él la petición de revisión, y la spec `pr-tracking` lo fija. Si el token caduca o se revoca, avisa al issue buzón en lugar de pararse en silencio.
- **Linear:** una app OAuth propia con los scopes `read` y `comments:create`: puede leer y comentar, pero no crear, editar ni mover issues (D70). Su token dura 30 días y el sistema lo renueva solo.
- **GitHub, la identidad del sistema:** la GitHub App del PR Babysitter (D128, D136), con **Contents, Pull requests y Actions en escritura**, instalada solo en `mood-table-v2`. Con ella el sistema sube los arreglos, publica el resumen del triaje y relanza las comprobaciones. *Actions: write* deja hacer más que relanzar (cancelar runs, borrar sus logs y artefactos), pero el código solo llama a `rerun-failed-jobs`, y la spec `pr-tracking` lo fija. Es la única identidad del sistema que puede subir commits, y solo a las ramas de las PR: el *ruleset* «solo el mantenedor integra» sobre `main` (*Restrict updates*, con el administrador exento) le impide integrar o actualizar `main`. Se comprobó el 27-nov en un repo de prueba: al integrar recibe un 405 y al subir a `main`, un GH013. Cada token de instalación dura una hora y se pide limitado al repo. Ningún error de `git` deja ver el token. La clave privada la ven el babysitter y el *fixer*, que son un solo sistema, y el token no se recorta (D136): quien tomara el proceso del babysitter podría subir commits a las ramas de las PR, pero no integrar ni tocar `main`, y su modelo solo clasifica, sin herramientas. Si GitHub rechaza una escritura de la App o no da su token, el sistema no la hace con el PAT: la trata como un rechazo. Si la clave se filtra, se borra en los ajustes de la App y se genera otra.
- **Dónde viven:** en el `.env` del contenedor, que no se commitea (está en el `.gitignore` y fuera del contexto de la imagen); el repo solo tiene `.env.example`, sin valores. Las del *fixer*, en su `fixer.env`, igual, y la clave de la App, fuera del repo, como secreto del compose. La clave de la App la comparten los dos servicios (D136); el resto, no: el babysitter no ve la clave de Anthropic, ni el *fixer* el PAT, Linear ni Ollama.
- **Todo lo que llega de fuera se valida** con zod antes de usarse: la configuración y las respuestas de GitHub y de Linear.
- **`Contents: write` también deja integrar** (PB, BQ7). Se separa con una identidad aparte para los arreglos y el *ruleset* de arriba, no con permisos: el PAT del mantenedor sigue sin *Contents: write* (D128).

Las trazas (§4, D76) añaden una cuarta credencial y un destino nuevo para los datos:

- **LangSmith:** una API key personal del plan gratuito, en el mismo `.env`. No da permisos sobre GitHub ni Linear: solo escribe trazas en la cuenta del mantenedor.
- **Qué sale de casa:** el estado del grafo en cada nodo, es decir, la foto de cada PR (`src/core/pull-request.ts`: número, título, URL, autor, rama base, borrador, SHA, etiquetas, comprobaciones y estado del revisor) y el push que espera. Todo es público en GitHub, y por eso se acepta; BH2 lo ha revisado (`MOO-75`). **No salen** los textos de los avisos (se construyen dentro del nodo y no quedan en el estado) ni los tokens (la configuración no pasa por el grafo). Si un aviso falla, el mensaje de error de Linear sí queda en la traza. Desde BH2 (`MOO-75`, D91) también sale el triaje: cada hallazgo con su texto, su trozo de diff o el contexto de su comprobación, y su clase, y cada petición al modelo, con su `state`. También es público.
- **Límite del plan gratuito:** sin tarjeta, LangSmith deja de aceptar trazas al llegar a 5.000 al mes, sin coste. El driver genera una por PR y por minuto mientras espera, así que en un mes con muchas PR se puede llegar al corte y dejar de ver las últimas. Si algún día se añade una tarjeta, hay que revisar antes ese volumen.
- **Al parar el contenedor se pueden perder las últimas trazas:** la librería las envía en segundo plano y `main.ts` no espera a que terminen (D76). Lo que importa, los avisos, ya está en Linear.

El triaje (D90) añade una quinta credencial y otro destino:

- **Ollama:** la clave de la cuenta, en el mismo `.env`. Solo da acceso a sus modelos y gasta sus créditos prepagados: el tope por PR del código y el saldo, sin recarga automática, acotan lo que pueden gastar un fallo o una clave filtrada (BE8).
- **Qué sale hacia el proveedor del modelo:** de cada PR que necesita intervención con hallazgos, su título y su descripción (en una de Dependabot, en vez de la descripción, que son notas de versión de terceros, un alcance fijo que escribe el sistema: D134), el texto de los comentarios del revisor con el trozo de diff que comentan (los de sus hilos sin resolver, de cualquier push) y, en uno de un push anterior, el código del último push de 25 líneas antes a 15 después de su línea (D120), y de cada comprobación que falla, cómo acabó y su contexto estructurado: de dónde sale, sus anotaciones (fichero, línea, título y mensaje), el paso que falla de su log o el resumen que publica su app, y si se ha cortado (`MOO-161`). De cada incidencia nueva de SonarQube, su regla y su nombre, su fichero, su línea, su mensaje y el código de 25 líneas antes a 15 después en el commit del push (D117, D118). Cada hallazgo va en su propia petición: por una comprobación, si su fallo lo causa la PR; por un comentario del revisor, si su arreglo cae dentro del alcance de la PR y si es trabajo de otra tarea (`MOO-162`, `MOO-163`, `MOO-165`); por una incidencia de SonarQube, si su regla se cumple en ese código (`MOO-168`). De una comprobación determinista o relanzable (`test` y `e2e`, `MOO-171`) no sale nada, ni de los comentarios del revisor de una PR con la descripción vacía: los decide una regla. El diff de la PR no sale (D114), solo el código alrededor de cada incidencia de SonarQube y de cada comentario de un push anterior. Todo es público, porque el repo lo es, y GitHub enmascara los secretos en los logs. No salen comentarios de otras cuentas ni ningún token (`design.md` del change `pr-shadow-triage`, decisión 9).

El arreglo (D130) añade una sexta credencial y otro destino:

- **Anthropic:** la clave de la API, en el `fixer.env`. Solo gasta créditos. Lo que pueden gastar un fallo o un bucle lo acotan el tope de turnos y el tope de cada PR (2 $), que el *fixer* pasa a cada `query()` como `maxBudgetUsd`.
- **Qué sale hacia Anthropic:** el código del clon que lee el agente, el título y la descripción de la PR, y cada hallazgo con su contexto, como en el triaje. Todo es público, porque el repo lo es. No salen los tokens de GitHub ni la clave de la App.
- **Lo que puede hacer el agente:** leer, buscar y editar en el clon, y ejecutar `pnpm lint`, `pnpm typecheck` y `pnpm test`; nada más, ni `git` ni la red (`dontAsk`). Esos scripts ejecutan código que ha escrito el propio agente, así que el riesgo se acota de otra forma:
  - el clon sale de la URL pública, sin token en su `.git/config`;
  - `pnpm install`, las comprobaciones y el agente corren sin la clave de la App ni los ajustes del *fixer* en su entorno;
  - un arreglo con un secreto del *fixer* en su diff no se sube;
  - el token de instalación solo va en la URL del push, dura una hora y no puede integrar ni tocar `main`.

  La clave de Anthropic sí está en el entorno del agente, que la necesita.

### Análisis automático en cada PR

El código lo escribe en buena parte un agente, así que el análisis automático es **una puerta más** antes de aceptar un cambio, junto a los tests y el simulador.

| Herramienta | Qué revisa | Cómo actúa |
|---|---|---|
| **SonarQube Cloud** (plan gratuito para proyectos públicos) | Bugs, vulnerabilidades y *security hotspots* en el código, *code smells*, duplicados y cobertura de tests | **Quality gate** en cada PR: si el código nuevo no la supera, el PR no se integra. Además, el job `sonar-issues` de la CI falla en las PR contra `main` con cualquier incidencia nueva, que el *quality gate* gratuito no mira (`tooling/ci/check-sonar-issues.ts`) |
| **Dependabot** (GitHub) | Vulnerabilidades conocidas en las dependencias | Alertas y PRs automáticos de actualización. Cubre lo que el plan gratuito de Sonar no analiza |

## 6. Tests

La estrategia sigue la arquitectura (§1): el núcleo no tiene E/S, así que casi todo se prueba con entradas controladas y resultados deterministas. Con fuente = fichero y salida = memoria, un efecto produce siempre los mismos frames.

| Nivel | Qué se prueba | Herramienta |
|---|---|---|
| **Unitarios** | Efectos con **frames dorados**: una señal sintética entra y el frame se compara con uno de referencia. Análisis de audio (un tono de 400 Hz llena el tercio inferior de las bandas y uno de 8 kHz el superior, igual a 44,1 que a 48 kHz). Límite de potencia. Protocolo Adalight (cabecera y checksum, byte a byte). Restauración del estado al arrancar ([`modelo-de-datos.md`](modelo-de-datos.md)). | Vitest |
| **Integración** | API con `fastify.inject()`, sin abrir puertos. Tests de contrato de `StateStore` contra SQLite y en memoria. El guardador, con un reloj falso, y la escritura en segundo plano, con un *worker* falso y con el de verdad (§2). | Vitest |
| **Componentes del panel** | Cada zona del panel en jsdom con Testing Library: qué muestra con y sin conexión, los controles generados desde el esquema, el fader de la intensidad, la cola de peticiones mientras se arrastra. | Vitest + Testing Library |
| **E2E (flujo principal)** | 8 specs en `e2e/` contra el motor real, que sirve el build del panel: el visor (`viewer`), la fuente y el nivel (`audio`), oír el fichero (`playback`), cambiar de efecto (`effects`), mover un control (`controls`), la intensidad (`intensity`), las zonas del panel (`panel`) y, tras matar el motor con `SIGKILL` y volver a arrancarlo, el último estado guardado; un arrastre a medias no (`restart`, [`modelo-de-datos.md`](modelo-de-datos.md)). Los que necesitan audio arrancan su propio motor con un WAV. | Playwright |
| **Hardware** | Tira física de la mesa: lista de comprobación manual (`HARDWARE_SETUP.md`) y vídeo. | Manual |

**Por qué así:**

- **Un solo runner (Vitest)** para todos los paquetes (el motor, el panel, `shared` y el PR Babysitter) y para `tooling/` (los hooks del arnés, la regla de fronteras, la unidad de systemd): misma sintaxis y un único informe de cobertura, que es el que lee SonarQube.
- **Los frames dorados hacen testeable lo visual:** "la luz se ve bien" pasa a ser una comparación exacta. Es clave cuando el código lo escribe un agente.
- **El E2E recorre el circuito completo:** panel → motor → tira → persistencia → arranque.

Todos los niveles automáticos se ejecutan en cada PR contra `main`, en los jobs `lint` (con ShellCheck para `deploy/`), `typecheck`, `test` y `e2e` de la CI (§4).

### Cobertura

- **Quality gate de SonarQube:** ≥ 80 % de cobertura en el **código nuevo** de cada PR; si no se cumple, el PR no se integra.
- **Núcleo** (bucle, análisis, efectos, límite de potencia): objetivo cercano al 100 %, por ser lógica pura y determinista. Es un objetivo, no un umbral que haga cumplir la herramienta.
- **Excluidos del cálculo:** la E/S de los adaptadores de hardware (`*.hardware.ts`: serie, `arecord`), que se prueba a mano (nivel "Hardware"), las raíces de composición y los puntos de entrada que solo hacen E/S. La lista está en `vitest.config.ts` y es la misma que en `sonar-project.properties`.
- **E2E:** no cuentan. La cobertura es la de los tests unitarios y de integración (Vitest). Un E2E recorre mucho código sin comprobarlo en detalle, e inflaría la del código nuevo, que es la que juzga el *quality gate*. SonarQube los analiza como código de test.
