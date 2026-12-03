# frame-loop Specification

## Purpose

Fija el pulso del motor: cuántos frames calcula por segundo para cada tira declarada, qué hace cuando
va con retraso y cómo entrega el frame de cada tira a sus salidas.

## Requirements

### Requirement: El motor calcula un frame por tira en cada pulso
En cada pulso, el motor SHALL calcular un frame para **cada** tira declarada, con su efecto, y dar
`fps` pulsos por segundo. Los frames de un mismo pulso MUST llevar el mismo número de frame (`seq`), y
ese número MUST crecer de uno en uno de un pulso al siguiente.

> Traza: caso feliz de `MOO-13` (*ve la tira animarse*). Varias tiras y `seq`: *(asumido)*,
> `design.md`, decisión 2 (la tira es una entidad desde el principio, `docs/arquitectura.md` §1).

#### Scenario: Un segundo de pulso con una tira
- **GIVEN** el motor con una tira declarada a 60 fps
- **WHEN** pasa un segundo de reloj
- **THEN** la tira ha producido 60 frames, numerados de forma consecutiva

#### Scenario: Dos tiras en el mismo pulso (asumido)
- **GIVEN** el motor con dos tiras declaradas
- **WHEN** se produce un pulso
- **THEN** cada tira produce un frame con tantos LEDs como declara
- **AND** los dos frames llevan el mismo `seq`

### Requirement: Un pulso que llega tarde se salta
Si un pulso llega tarde, el motor MUST NOT acumular retraso: SHALL saltarse los pulsos que ya han
pasado y calcular el del instante actual. El `seq` del frame que se calcula SHALL corresponder a ese
instante, así que los pulsos saltados dejan un hueco en la numeración.

> Traza: *(asumido)*, `docs/arquitectura.md` §2 (*si llega tarde, se salta el frame en lugar de acumular retraso*) y
> `design.md`, decisión 7.

#### Scenario: El motor se retrasa tres pulsos (asumido)
- **GIVEN** el motor a 60 fps, que acaba de entregar el frame con `seq` 10
- **WHEN** el siguiente pulso se ejecuta cuatro pulsos más tarde de lo previsto
- **THEN** el frame que se calcula lleva `seq` 14 y corresponde al instante actual
- **AND** no se calculan los frames 11, 12 y 13

### Requirement: El frame de cada tira llega a todas sus salidas
El motor SHALL entregar el frame de cada tira a todas sus salidas. El visor MUST ser siempre una de
ellas, sea cual sea la salida declarada en el fichero; una tira con salida `virtual` solo tiene el
visor, y una con salida `adalight` tiene el visor y su salida Adalight. La salida Adalight MUST
recibir los frames haya o no paneles conectados.

> Traza: caso feliz de `MOO-13` (*ve la tira virtual en el visor*); glosario del PRD (*el visor dibuja
> todas las tiras*). `design.md` de `virtual-strip-breathing`, decisión 2. La tira física: caso feliz
> de `MOO-111` (*la tira física pinta lo mismo que esa tira en el visor*) y su esquema del escenario
> *La tira física pinta aunque no haya ningún panel mirando*.

#### Scenario: Una tira virtual llega al visor
- **GIVEN** el motor con una tira de salida `virtual`
- **WHEN** se produce un pulso
- **THEN** el visor recibe el frame de esa tira
- **AND** ninguna otra salida lo recibe

#### Scenario: Una tira física llega al visor y a su salida Adalight
- **GIVEN** el motor con una tira de salida `adalight`
- **WHEN** se produce un pulso
- **THEN** el visor y la salida Adalight de esa tira reciben el mismo frame

#### Scenario: La tira física recibe frames sin ningún panel
- **GIVEN** el motor con una tira de salida `adalight` y ningún panel conectado (no se ha abierto
  ninguno, o el DJ ha cerrado o recargado el último)
- **WHEN** se producen pulsos
- **THEN** la salida Adalight de esa tira recibe el frame de cada pulso

### Requirement: Una salida no ve cambiar un frame que ya ha recibido
Un frame entregado a una salida MUST reflejar los colores de su pulso. Si una salida lo conserva, los
pulsos siguientes MUST NOT cambiar lo que esa salida ha guardado.

> Traza: *(asumido)*, `design.md`, decisión 2 (el búfer del frame es del bucle y se reutiliza).

#### Scenario: Una salida guarda los frames que recibe (asumido)
- **GIVEN** una salida que guarda cada frame que recibe
- **WHEN** se producen dos pulsos con colores distintos
- **THEN** la salida tiene dos frames distintos, cada uno con los colores de su pulso
