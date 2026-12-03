# El panel

**Vídeo de la mesa:** [youtu.be/SKcjWI1v5Rw](https://youtu.be/SKcjWI1v5Rw). El recorrido completo con la tira física: panel → motor → tira de la mesa → apagar y encender → vuelve al último estado.

**Capturas del panel real**, en la demo pública (21-nov-2026):

![El panel en la demo pública: dos tiras virtuales reaccionando a la pista de ejemplo, con Espectro activo en la tira frontal](img/panel/02-panel.png)
*El panel con la tira frontal seleccionada y el efecto Espectro. En el visor, una fila por tira; arriba, la fuente de audio con su nivel, el botón de oírla y la conexión con el motor; a la derecha, la intensidad.*

![La tira frontal con Respiración: los controles de color y periodo generados desde el esquema del efecto](img/panel/03-respiracion-controles.png)
*Con Respiración, la zona Controles muestra los parámetros que declara el efecto: un selector de color y el periodo en segundos. El panel no conoce el efecto: los genera desde su esquema.*

![El aviso que explica la demo pública la primera vez que se abre](img/panel/01-aviso-demo.png)
*Solo en la demo pública, un aviso explica qué es y qué probar la primera vez que se abre (`MOO-181`).*

La interfaz del MVP es **un único panel web**, técnico y pensado para escritorio, que sirve igual para la **demo pública** y para la **mesa**. El panel no sabe si detrás hay una tira física: solo ve las tiras declaradas. Pasar del simulador a la mesa es cambiar la configuración del despliegue (fuente de audio y salidas), no la interfaz ([`arquitectura.md`](arquitectura.md) §1).

La **interfaz de performance** para tocar en directo (pantalla táctil, Traktor F1 o un mando propio) queda **fuera del MVP**; se conectará al mismo puerto de mandos.

![Wireframe del panel del MVP](img/panel-wireframe.png)
*El wireframe de baja fidelidad de la Entrega 1, que fijó la estructura. El panel construido mantiene sus zonas, con tres diferencias: la intensidad se añadió después, a la derecha (`MOO-97`); los fps del motor aún no se muestran; y los efectos reactivos, portados tal cual de la v1, no tienen parámetros.*

## Zonas del panel

- **Cabecera:** estado de la conexión con el motor y, a su izquierda, la fuente de audio activa («Fichero: bouncer.wav», «Tarjeta de sonido: Mixer de la mesa», con el nombre que le da la configuración y nunca su cadena de ALSA, o «Sin fuente de audio») con un vúmetro de su nivel; si la tarjeta de sonido se pierde en plena sesión, una etiqueta roja «Desconectada» parpadea a su lado (fija si el sistema pide menos movimiento) hasta que el motor la recupera, también en un panel que se abre durante el corte; un silencio no la dispara; y, si la fuente es un fichero, el botón de oírlo en el panel: un altavoz tachado mientras el panel calla y con ondas mientras suena. Más adelante, los fps reales del motor. Sin conexión no muestra fuente, nivel ni botón.
- **Visor:** todas las tiras declaradas, una fila de LEDs por tira, pintadas en tiempo real con los mismos frames que recibe la tira física.
- **Tiras:** lista de las tiras declaradas en el fichero de configuración, en su orden y en solo lectura: nombre, número de LEDs y salida («60 LEDs · Virtual»). Una tira física dice «153 LEDs · Adalight» y, debajo, la ruta entera de su puerto serie, partida en varias líneas si no cabe en la columna, porque lo que distingue un puerto de otro suele estar al final; los baudios no se muestran. Al abrir el panel queda seleccionada la primera; se selecciona una sola a la vez, y el resto del panel actúa sobre ella.
- **Efectos:** los efectos disponibles para la tira seleccionada (hoy, todos: *Respiración*, *Espectro*, *Scroll* y *Energía*), etiquetados como *Reactivo* o *De ambiente*, con el activo marcado. El activo es el que pinta el motor, no el del fichero ni el último pulsado: al recargar el panel se ve el mismo. Un efecto se elige al pulsarlo, sin esperar a soltar, como el pad de una controladora, y la tira cambia al momento, sin fundido ni indicadores de espera. Sin fuente de audio, los reactivos aparecen desactivados con el motivo, «Necesita una fuente de audio».
- **Controles:** un control por cada parámetro del efecto activo de la tira seleccionada, generado a partir de su esquema, sin que el panel conozca el efecto: un número con rango es un slider y un color es un selector de color (un desplegable llegará con el primer parámetro que lo necesite). Para la *respiración*, el selector del color y el slider del *periodo*, de 1 a 20 s en escala logarítmica (en la mitad del recorrido marca unos 4,5 s), cada uno con su valor a la vista. La luz responde mientras se arrastra, sin esperar a soltar, y el control sigue al dedo; en reposo muestra los valores con que pinta el motor, también al abrir o recargar el panel. Un efecto sin parámetros, como *Energía*, *Scroll* o *Espectro*, deja la zona con su título.
- **Intensidad:** a la derecha de todo y a toda la altura bajo la cabecera, un fader vertical que sube y baja el brillo de **todas las tiras a la vez**, sea cual sea su efecto, como el máster de una mesa de mezclas: arriba del todo, cada tira pinta su efecto tal cual; abajo del todo, se apagan todas. Muestra la intensidad en porcentaje entero, de «0 %» a «100 %», y no depende de la tira seleccionada: cambiar de tira no la mueve. Como los controles, la luz responde mientras se arrastra y el fader sigue al dedo; en reposo muestra la intensidad con que pinta el motor, también al recargar el panel. El motor arranca al 100 % y no la guarda (D100-D102).
- **Sin conexión con el motor,** Tiras, Efectos, Controles e Intensidad quedan vacías, solo con su título; al volver, sigue seleccionada la misma tira si continúa declarada, y si no, la primera.

## Recorrido por las funcionalidades principales

1. **Probar en el simulador (H1).** Se abre la demo pública y se pulsa el botón de oír de la cabecera: suena el fichero de audio y las tiras virtuales reaccionan en el visor.
2. **Tocar los parámetros en vivo (H2).** Se elige otro efecto (espectro, energía, scroll o respiración) y la tira cambia al instante. Se mueve un slider (por ejemplo, el periodo de la respiración) y la luz responde mientras se arrastra. Se baja el fader de la intensidad y todas las tiras se atenúan a la vez, hasta apagarse abajo del todo, por ejemplo para preparar un drop.
3. **Pintar la tira física (H3).** En la mesa, la lista de tiras muestra la tira de la mesa con «153 LEDs · Adalight» y la ruta de su puerto serie (`/dev/serial/by-id/…`). Lo que se ve en el visor es lo que pinta la mesa, aunque no haya ningún panel abierto.
4. **Declarar mis tiras (H4).** Las tiras, su número de LEDs y su salida son las del fichero de configuración; el panel las muestra pero no las edita.
5. **Arrancar en el último estado (H5).** Al reiniciar el motor y volver a abrir el panel, cada tira tiene el efecto y los valores con los que se dejó, y el panel avisa de que el estado se ha restaurado.
