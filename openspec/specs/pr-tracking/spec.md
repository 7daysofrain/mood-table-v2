# pr-tracking Specification

## Purpose

Fija qué PR sigue el PR Babysitter, cuándo y por dónde avisa al mantenedor de su estado, y qué cuenta
para decidir si una PR está lista para integrar o necesita intervención. Así el mantenedor no tiene
que vigilar cada PR.

## Requirements

### Requirement: El sistema sigue las PR del mantenedor y de Dependabot contra main que no son borrador
El sistema SHALL seguir cada PR abierta contra `main` que esté lista para revisar y que haya abierto el
mantenedor o Dependabot. Una PR en borrador, de otra persona u otro bot, o contra otra rama MUST NOT
generar ningún aviso. El aviso de que el sistema sigue una PR SHALL decir cómo detener su seguimiento.

> Traza: `MOO-73`, criterios *el sistema avisa de que sigue una PR* y *una PR en borrador no genera
> avisos*; non-goals de la historia (PR de otras personas, de forks y de entrega). Decir cómo
> detenerla: `MOO-74`, decidido por el usuario al explorar el change (27-oct) para que la etiqueta se
> pueda descubrir, `design.md` decisión 3. Las de Dependabot: `MOO-200`, criterio *una PR de
> Dependabot se atiende como una del mantenedor*; PB §5.1. Otros bots, fuera: decidido al escribir el
> change `pr-dependabot` *(asumido)*.

#### Scenario: Una PR del mantenedor queda lista para revisar
- **GIVEN** el PR Babysitter en marcha
- **WHEN** una PR del mantenedor contra `main` queda lista para revisar
- **THEN** el mantenedor recibe un aviso, que identifica la PR, de que el sistema la sigue y espera a que terminen sus comprobaciones
- **AND** el aviso dice que para detener su seguimiento hay que ponerle la etiqueta `babysitter:stop`

#### Scenario: Dependabot abre una PR
- **GIVEN** el PR Babysitter en marcha
- **WHEN** Dependabot abre una PR contra `main`
- **THEN** el mantenedor recibe un aviso, que identifica la PR, de que el sistema la sigue y espera a que terminen sus comprobaciones

#### Scenario: Una PR en borrador
- **GIVEN** el PR Babysitter en marcha
- **WHEN** el mantenedor abre una PR en borrador contra `main`
- **THEN** no recibe ningún aviso de esa PR mientras siga en borrador

#### Scenario: Un borrador pasa a lista para revisar
- **GIVEN** una PR del mantenedor en borrador contra `main`
- **WHEN** la PR pasa a lista para revisar
- **THEN** el mantenedor recibe el aviso de que el sistema la sigue

#### Scenario: Una PR de otra persona (asumido)
- **GIVEN** el PR Babysitter en marcha
- **WHEN** alguien que no es el mantenedor ni Dependabot abre una PR contra `main` lista para revisar
- **THEN** el mantenedor no recibe ningún aviso de esa PR

#### Scenario: Una PR de otro bot (asumido)
- **GIVEN** el PR Babysitter en marcha
- **WHEN** un bot que no es Dependabot abre una PR contra `main` lista para revisar
- **THEN** el mantenedor no recibe ningún aviso de esa PR

### Requirement: Al arrancar, el sistema sigue las PR que ya estaban abiertas
Al arrancar, el sistema SHALL reconstruir desde GitHub qué PR debe seguir, sin estado guardado propio,
y avisar de cada una como si acabara de quedar lista para revisar. Las que tienen la etiqueta
`babysitter:stop` SHALL quedar detenidas y MUST NOT generar ningún aviso.

> Traza: `MOO-73`, criterio *al arrancar, el sistema sigue las PR que ya estaban abiertas*; D66
> (GitHub es la fuente de verdad). Repetir el aviso tras un reinicio lo acepta el non-goal de BE7.
> Las PR detenidas: `MOO-74`, criterio *una PR detenida sigue así al volver a poner en marcha el
> sistema*. Las de Dependabot ya abiertas al activarlo: pregunta de `MOO-200` (*Contexto técnico*),
> resuelta al escribir el change `pr-dependabot`, `design.md` decisión 4.

#### Scenario: Arranca con PR abiertas
- **GIVEN** hay PR del mantenedor contra `main` abiertas y listas para revisar
- **WHEN** el PR Babysitter arranca
- **THEN** el mantenedor recibe, por cada una, un aviso, que identifica la PR, de que el sistema la sigue

#### Scenario: Arranca con una PR de Dependabot abierta
- **GIVEN** hay una PR de Dependabot contra `main` abierta desde antes de que el sistema siguiera las de Dependabot
- **WHEN** el PR Babysitter arranca
- **THEN** el mantenedor recibe un aviso, que identifica la PR, de que el sistema la sigue

#### Scenario: Una PR detenida antes de parar el sistema
- **GIVEN** una PR con la etiqueta `babysitter:stop` y el PR Babysitter parado del todo
- **WHEN** el PR Babysitter arranca
- **THEN** el mantenedor no recibe ningún aviso de esa PR
- **AND** la PR sigue detenida

#### Scenario: Una PR detenida mientras el sistema estaba parado
- **GIVEN** el PR Babysitter parado del todo y una PR que el sistema seguía antes de pararse
- **AND** alguien le pone la etiqueta `babysitter:stop` mientras el sistema está parado
- **WHEN** el PR Babysitter arranca
- **THEN** el mantenedor no recibe ningún aviso de esa PR
- **AND** la PR queda detenida

### Requirement: Las comprobaciones son las que exige la rama main
Las comprobaciones de una PR SHALL ser las que el *ruleset* de `main` exige en el momento de leerlas.
Han terminado cuando cada una tiene un resultado sobre el último push; una falla si su resultado no es
correcto, neutro ni saltado. Una comprobación exigida que aún no ha empezado MUST contar como no
terminada, salvo que no vaya a ejecutarse.

Una comprobación exigida no va a ejecutarse cuando no tiene resultado ni está en cola ni en curso,
otra del último push ha fallado, ninguna está en cola ni en curso y el sistema lleva 2 minutos viendo
la PR así. Entonces las comprobaciones MUST contar como terminadas, sin esperar al plazo de 30
minutos, y el aviso MUST nombrar las que no han llegado a ejecutarse, sin decir que no han terminado.
Si algo entra en cola o en curso durante esos 2 minutos, MUST esperarse a que termine, y los 2
minutos vuelven a empezar después. Una comprobación que falla y se va a relanzar no cuenta como
fallada hasta que termina su relanzamiento (requisito *Una comprobación relanzable que falla en su
primer intento se relanza una vez*).

> Traza: glosario de PB §8 (*comprobación*); decidido por el usuario al explorar el change (25-oct),
> `design.md` decisión 6. *Saltada cuenta como superada*: `linear.md` §7 (`sonar-issues`). El aviso de
> comprobaciones terminadas solo llega si pasan todas: `MOO-81`, decidido por el usuario al explorar
> el change `pr-review-request` (27-oct). Las que no van a ejecutarse: `MOO-164`, criterios *una
> comprobación falla y las que quedan no van a ejecutarse*, *el aviso espera a las comprobaciones que
> aún van a terminar*, *una comprobación relanzada que pasa no deja aviso* y *el aviso dice qué falla
> y qué no llegó a ejecutarse*. Los 2 minutos y que cuenten desde que el sistema lo ve: decididos al
> explorar el change `pr-checks-not-run` (20-nov), su `design.md` decisiones 2 y 3, con la medición de
> `docs/umbrales-para-specs.md`.

#### Scenario: Terminan las comprobaciones del último push
- **GIVEN** el sistema sigue una PR
- **WHEN** terminan las comprobaciones del último push y pasan todas
- **THEN** el mantenedor recibe un aviso, que identifica la PR, de que sus comprobaciones han terminado

#### Scenario: Una comprobación exigida aún no ha empezado (asumido)
- **GIVEN** el sistema sigue una PR y todas las comprobaciones del último push han terminado y pasado salvo una exigida por `main` que aún no ha empezado
- **WHEN** el sistema vuelve a leer la PR
- **THEN** el mantenedor no recibe el aviso de comprobaciones terminadas
- **AND** el sistema sigue esperando esa comprobación hasta el plazo de 30 minutos

#### Scenario: Una comprobación falla y las que quedan no van a ejecutarse
- **GIVEN** el sistema sigue una PR y una comprobación del último push que no se relanza ha fallado
- **AND** ninguna otra está en cola ni en curso, y una exigida por `main` no ha empezado
- **WHEN** pasan 2 minutos así
- **THEN** el mantenedor recibe un aviso, que identifica la PR, de que el sistema deja de seguirla, con el estado «necesita intervención», sin esperar al plazo de 30 minutos
- **AND** el resumen del triaje de ese push llega con el aviso

#### Scenario: Antes de los 2 minutos no hay aviso
- **GIVEN** el sistema sigue una PR y una comprobación del último push que no se relanza ha fallado
- **AND** ninguna otra está en cola ni en curso, y una exigida por `main` no ha empezado
- **WHEN** el sistema vuelve a leer la PR antes de que pasen 2 minutos así
- **THEN** el mantenedor no recibe el aviso «necesita intervención»

#### Scenario: El aviso espera a una comprobación en curso
- **GIVEN** el sistema sigue una PR, una comprobación del último push ha fallado y otra está en curso
- **WHEN** el sistema vuelve a leer la PR
- **THEN** el mantenedor no recibe el aviso «necesita intervención» hasta que esa comprobación termine o venza el plazo de 30 minutos

#### Scenario: El aviso espera a una comprobación en cola
- **GIVEN** el sistema sigue una PR, una comprobación del último push ha fallado y otra está en cola, esperando para empezar
- **WHEN** el sistema vuelve a leer la PR
- **THEN** el mantenedor no recibe el aviso «necesita intervención» hasta que esa comprobación termine o venza el plazo de 30 minutos

#### Scenario: Una comprobación que entra en cola durante los 2 minutos se espera
- **GIVEN** el sistema sigue una PR, una comprobación del último push ha fallado y ninguna otra está en cola ni en curso
- **WHEN** antes de que pasen 2 minutos entra en cola otra comprobación exigida
- **THEN** el mantenedor no recibe el aviso «necesita intervención» hasta que esa comprobación termine y pasen otros 2 minutos sin nada en cola ni en curso

#### Scenario: Una comprobación relanzada que pasa no deja aviso
- **GIVEN** el sistema sigue una PR y ha relanzado una comprobación del último push que falló
- **WHEN** el relanzamiento pasa
- **THEN** el mantenedor no recibe el aviso «necesita intervención» por ese fallo
- **AND** el sistema espera a las comprobaciones que quedan como si no hubiera fallado ninguna

#### Scenario: El aviso dice qué falla y qué no llegó a ejecutarse
- **GIVEN** el sistema sigue una PR, una comprobación del último push ha fallado y otra exigida no va a ejecutarse
- **WHEN** el sistema avisa de que la PR necesita intervención
- **THEN** el motivo nombra la comprobación que falla
- **AND** nombra la que no ha llegado a ejecutarse
- **AND** no dice que alguna comprobación no ha terminado

### Requirement: La revisión cuenta solo si es del último push y ha terminado
La revisión del revisor SHALL contar como terminada solo cuando su estado es completado y el commit que
revisa es el último push de la PR. Una revisión en curso, de un push anterior, ausente o que no se
puede leer MUST contar como no terminada.

> Traza: `MOO-73`, *Contexto técnico* (`commit_sha` del bloque `codex-review-state`, `workflow.md`
> §4.4) y criterio *una comprobación o la revisión no termina a tiempo*. Ausente o ilegible:
> `design.md` decisión 7, decidida por el usuario al explorar el change. En la #64, #65 y #67 el bloque
> se quedó en curso.

#### Scenario: El revisor revisa un push anterior
- **GIVEN** el sistema sigue una PR con las comprobaciones del último push terminadas
- **WHEN** el revisor termina la revisión de un push anterior al último
- **THEN** el mantenedor no recibe el aviso de estado final

#### Scenario: El bloque del revisor no se puede leer (asumido)
- **GIVEN** el sistema sigue una PR con las comprobaciones del último push terminadas
- **WHEN** el comentario del revisor no tiene un bloque de estado que se pueda leer
- **THEN** la revisión cuenta como no terminada

### Requirement: Al terminar comprobaciones y revisión, el sistema avisa del estado final y deja de seguir la PR
Cuando han terminado las comprobaciones del último push y alguna falla, o cuando pasan todas y ha
terminado la revisión de ese push, el sistema SHALL avisar del estado final, con su motivo, y dejar de
seguir la PR. El estado es:
- «lista para integrar» si todas las comprobaciones pasan y al revisor no le queda ningún hilo sin
  resolver, de ningún push;
- «necesita intervención» en otro caso.

Si una comprobación falla, MUST NOT esperar a la revisión. Si la que falla es una relanzable en su
primer intento, el estado final MUST esperar a su relanzamiento (requisito *Una comprobación
relanzable que falla en su primer intento se relanza una vez*). Si al revisor le quedan hilos sin
resolver, el motivo MUST decir que tiene hallazgos y si son de un push anterior. La PR MUST seguir
abierta.

Si el sistema va a arreglar hallazgos reales de ese push (capacidad `pr-fix`), MUST NOT avisar de su
estado final: el siguiente aviso es el del push del arreglo o el de por qué no se ha arreglado.

> Traza: `MOO-73`, esquema *el sistema deja de seguir la PR y avisa de su estado final*; BE9; D64 (el
> sistema no integra). Si falla una comprobación: `MOO-81`, criterio *no pide la revisión si alguna
> comprobación falla* (*sin esperar a la revisión*, asumido en la historia); solo el aviso final, sin
> el de comprobaciones terminadas: decidido por el usuario al explorar el change `pr-review-request`
> (27-oct), su `design.md` decisión 4. *Con hallazgos* son los hilos del revisor sin resolver, de
> cualquier push, y no el bloque de estado del revisor:
> - en la #62, el bloque seguía diciendo que había hallazgos con los hilos ya resueltos;
> - en la #166, arrastraba los de otro push.
>
> `MOO-173`, criterios *un comentario sin resolver de un push anterior es un hallazgo*, *el mantenedor
> sabe de qué push viene cada hallazgo* (motivo *(asumido)* en la historia) y *un comentario sin
> resolver que el último push ya arregla*. Decidido por el usuario al explorar el change (20-nov),
> `design.md` decisiones 1 y 2.
>
> La espera al relanzamiento: `MOO-155`, criterio *el relanzamiento pasa y la PR sigue su camino*.
>
> Sin aviso del push que se arregla: `MOO-77`, caso feliz; que no se avise *(asumido)*, para no dar un
> «necesita intervención» de algo que el sistema ya está arreglando (change `pr-fixer`, `design.md`
> decisión 10).

#### Scenario: Todo pasa y el revisor no tiene hallazgos
- **GIVEN** el sistema sigue una PR, todas sus comprobaciones pasan en el último push, el revisor lo revisa sin hallazgos y no le queda ningún hilo sin resolver
- **WHEN** han terminado las comprobaciones y la revisión del último push
- **THEN** el mantenedor recibe un aviso, que identifica la PR, de que el sistema deja de seguirla, con el estado «lista para integrar»
- **AND** la PR sigue abierta

#### Scenario: El revisor tiene hallazgos
- **GIVEN** el sistema sigue una PR, todas sus comprobaciones pasan en el último push y el revisor lo revisa con hallazgos
- **WHEN** han terminado las comprobaciones y la revisión del último push
- **THEN** el mantenedor recibe un aviso, que identifica la PR, de que el sistema deja de seguirla, con el estado «necesita intervención» y el motivo de que el revisor tiene hallazgos
- **AND** la PR sigue abierta

#### Scenario: Un hilo sin resolver de un push anterior
- **GIVEN** el sistema sigue una PR cuyo último push pasa todas las comprobaciones y el revisor lo revisa sin hallazgos
- **AND** el revisor tiene un comentario sin resolver sobre un push anterior
- **WHEN** han terminado las comprobaciones y la revisión del último push
- **THEN** el mantenedor recibe el aviso «necesita intervención», con el motivo de que el revisor tiene hallazgos de un push anterior

#### Scenario: Hallazgos del último push y de uno anterior (asumido)
- **GIVEN** el sistema sigue una PR cuyo último push pasa todas las comprobaciones y el revisor lo revisa con hallazgos
- **AND** el revisor tiene además un comentario sin resolver sobre un push anterior
- **WHEN** han terminado las comprobaciones y la revisión del último push
- **THEN** el mantenedor recibe el aviso «necesita intervención», con el motivo de que el revisor tiene hallazgos de este push y de uno anterior

#### Scenario: Los hilos resueltos no cuentan
- **GIVEN** el sistema sigue una PR cuyo último push pasa todas las comprobaciones y el revisor lo ha revisado
- **AND** todos los hilos del revisor están resueltos, aunque su bloque de estado diga que tiene hallazgos
- **WHEN** han terminado las comprobaciones y la revisión del último push
- **THEN** el mantenedor recibe el aviso «lista para integrar»

#### Scenario: Un comentario que el último push ya arregla cuenta hasta que se resuelve su hilo
- **GIVEN** una PR con un comentario sin resolver del revisor sobre un push anterior, que el código del último push ya arregla
- **AND** su último push pasa todas las comprobaciones y el revisor lo revisa sin hallazgos
- **WHEN** han terminado las comprobaciones y la revisión del último push
- **THEN** el mantenedor recibe el aviso «necesita intervención», con el motivo de que el revisor tiene hallazgos de un push anterior

#### Scenario: Falla una comprobación
- **GIVEN** el sistema sigue una PR sin hilos del revisor sin resolver
- **WHEN** terminan las comprobaciones de su último push y alguna que no se relanza ha fallado
- **THEN** el sistema no pide la revisión al revisor
- **AND** el mantenedor recibe un aviso, que identifica la PR, de que el sistema deja de seguirla, con el estado «necesita intervención» y qué comprobación falla, sin esperar a la revisión
- **AND** el aviso no dice que la revisión no ha terminado
- **AND** el mantenedor no recibe el aviso de comprobaciones terminadas
- **AND** la PR sigue abierta

#### Scenario: Falla una comprobación y el revisor ya había revisado con hallazgos (asumido)
- **GIVEN** el sistema sigue una PR y el revisor ya ha revisado su último push con hallazgos, por su revisión automática
- **WHEN** terminan las comprobaciones de ese push y alguna que no se relanza ha fallado
- **THEN** el mantenedor recibe un aviso de que el sistema deja de seguirla, con el estado «necesita intervención», qué comprobación falla y el motivo de que el revisor tiene hallazgos

#### Scenario: Falla una comprobación con un hilo sin resolver de un push anterior (asumido)
- **GIVEN** el sistema sigue una PR con un comentario sin resolver del revisor sobre un push anterior
- **WHEN** terminan las comprobaciones de su último push y alguna que no se relanza ha fallado
- **THEN** el mantenedor recibe un aviso, sin esperar a la revisión, con el estado «necesita intervención», qué comprobación falla y el motivo de que el revisor tiene hallazgos de un push anterior

#### Scenario: El sistema arregla el push en vez de avisar (asumido)
- **GIVEN** el sistema sigue una PR cuyo último push tiene una comprobación `lint` que falla, real
- **WHEN** el triaje de ese push termina y el sistema sube el arreglo
- **THEN** el mantenedor no recibe el aviso del estado final de ese push
- **AND** el siguiente aviso que recibe es el del estado final del push del arreglo

### Requirement: Si algo no termina en 30 minutos, la PR necesita intervención
Si una comprobación del último push no ha terminado 30 minutos después de que el sistema vea ese push,
o 30 minutos después de relanzarla si se ha relanzado, o la revisión no ha terminado 30 minutos después
de que el sistema vea pasar sus comprobaciones, que es cuando la pide, el sistema SHALL avisar de que
deja de seguir la PR, con el estado «necesita intervención» y qué no ha terminado. Si no llegó a pedir
la revisión, el motivo MUST NOT decir que la revisión no ha terminado.

> Traza: `MOO-73`, criterio *una comprobación o la revisión no termina a tiempo*. Los 30 min salen de
> la medición de #57-#68 (comprobaciones hasta 10,5 min, revisión hasta 20,7 min) y los decidió el
> usuario al explorar el change: `docs/umbrales-para-specs.md`, `design.md` decisión 8. Con `MOO-81`
> la revisión empieza al pasar las comprobaciones y no en paralelo: dos relojes de 30 min, decididos
> por el usuario al explorar el change `pr-review-request` (27-oct), su `design.md` decisión 5. El
> reloj desde el relanzamiento: `MOO-155`, criterio *el relanzamiento no llega a dar resultado*.

#### Scenario: La revisión no termina a tiempo
- **GIVEN** el sistema ha pedido la revisión del último push de una PR al pasar sus comprobaciones
- **WHEN** pasan 30 minutos desde la petición sin que el revisor haya revisado ese push
- **THEN** el mantenedor recibe un aviso, que identifica la PR, de que el sistema deja de seguirla, con el estado «necesita intervención» y el motivo de que la revisión no ha terminado

#### Scenario: Comprobaciones lentas y revisión dentro de su plazo
- **GIVEN** las comprobaciones del último push de una PR tardan 20 minutos en pasar y el sistema pide entonces la revisión
- **WHEN** el revisor termina sin hallazgos 20 minutos después de la petición
- **THEN** el mantenedor recibe el aviso de estado final «lista para integrar»

#### Scenario: Una comprobación no termina a tiempo
- **GIVEN** el sistema sigue una PR
- **WHEN** pasan 30 minutos desde que el sistema vio el último push con una comprobación sin terminar
- **THEN** el mantenedor recibe un aviso, que identifica la PR, de que el sistema deja de seguirla, con el estado «necesita intervención» y qué comprobación no ha terminado
- **AND** el aviso no dice que la revisión no ha terminado

#### Scenario: El relanzamiento no termina a tiempo
- **GIVEN** el sistema ha relanzado `e2e` en el último push de una PR, 20 minutos después de ver ese push
- **WHEN** pasan 30 minutos desde el relanzamiento sin que `e2e` haya terminado
- **THEN** el mantenedor recibe un aviso de que el sistema deja de seguirla, con el estado «necesita intervención» y qué comprobación no ha terminado

#### Scenario: Un relanzamiento dentro de su plazo
- **GIVEN** las comprobaciones del último push de una PR tardan 20 minutos y el sistema relanza entonces `e2e`
- **WHEN** el relanzamiento de `e2e` pasa 15 minutos después
- **THEN** el mantenedor no recibe el aviso de que la comprobación no ha terminado

### Requirement: Un push nuevo vuelve a empezar el seguimiento
Un push nuevo a una PR SHALL volver a empezar su seguimiento: los avisos de comprobaciones terminadas y
de estado final se refieren a ese push, y el tiempo de espera cuenta desde él. Si el sistema seguía la
PR, MUST NOT avisar del push; si ya había dejado de seguirla, SHALL avisar de nuevo de que la sigue. En
una PR con la etiqueta `babysitter:stop`, un push nuevo MUST NOT cambiar nada hasta que se reanude.

> Traza: `MOO-73`, esquema *un push nuevo vuelve a empezar el seguimiento*. La excepción de la PR
> detenida: `MOO-74`, criterio *un push nuevo no reanuda una PR detenida*.

#### Scenario: Push nuevo mientras el sistema sigue la PR
- **GIVEN** el sistema sigue una PR
- **WHEN** llega un push nuevo a esa PR
- **THEN** el mantenedor no recibe ningún aviso
- **AND** los avisos de comprobaciones terminadas y de estado final se refieren a ese push

#### Scenario: Push nuevo cuando el sistema ya ha dejado de seguir la PR
- **GIVEN** el sistema ya ha dejado de seguir una PR
- **WHEN** llega un push nuevo a esa PR
- **THEN** el mantenedor recibe el aviso de que el sistema sigue la PR
- **AND** los avisos de comprobaciones terminadas y de estado final se refieren a ese push

### Requirement: La etiqueta babysitter:stop detiene el seguimiento de una PR
Mientras una PR tenga la etiqueta `babysitter:stop`, el sistema MUST NOT avanzar en ella ni avisar de
sus cambios de estado. Al ver la etiqueta en una PR que seguía, SHALL dejar terminar lo que estaba en
curso y después avisar una vez, identificando la PR, de que ha detenido su seguimiento.

> Traza: `MOO-74`, criterios *detener el seguimiento de una PR* y *un push nuevo no reanuda una PR
> detenida*; BE11. La etiqueta como señal, decidida por el usuario al explorar el change (27-oct),
> `design.md` decisión 1. Detener una PR en estado final: decidido al explorar el change,
> `design.md` decisión 2.

#### Scenario: Detener una PR que el sistema sigue
- **GIVEN** el sistema sigue una PR y espera a que terminen sus comprobaciones
- **WHEN** alguien con permiso de escritura le pone la etiqueta `babysitter:stop`
- **THEN** el mantenedor recibe un aviso, que identifica la PR, de que el sistema ha detenido su seguimiento
- **AND** aunque terminen sus comprobaciones y la revisión, no recibe ningún aviso más de esa PR

#### Scenario: Detener una PR con un aviso en curso
- **GIVEN** el sistema sigue una PR y tiene pendiente un aviso de ella porque Linear no lo aceptó
- **WHEN** le ponen la etiqueta `babysitter:stop`
- **THEN** el mantenedor recibe primero el aviso pendiente y después el de que el sistema ha detenido su seguimiento

#### Scenario: Detener una PR que ya tiene su estado final
- **GIVEN** el sistema ha avisado del estado final de una PR
- **WHEN** le ponen la etiqueta `babysitter:stop`
- **THEN** el mantenedor recibe un aviso, que identifica la PR, de que el sistema ha detenido su seguimiento

#### Scenario: Un push nuevo no reanuda una PR detenida
- **GIVEN** una PR con la etiqueta `babysitter:stop`
- **WHEN** llega un push nuevo a esa PR
- **THEN** el mantenedor no recibe ningún aviso de esa PR
- **AND** la PR sigue detenida

#### Scenario: Una PR que el sistema ve por primera vez ya detenida (asumido)
- **GIVEN** una PR del mantenedor en borrador contra `main` con la etiqueta `babysitter:stop`
- **WHEN** la PR pasa a lista para revisar
- **THEN** el mantenedor no recibe ningún aviso de esa PR
- **AND** la PR queda detenida

### Requirement: Quitar la etiqueta reanuda el seguimiento desde el último push
Al ver que una PR detenida ya no tiene la etiqueta `babysitter:stop`, el sistema SHALL avisar una vez,
identificando la PR, de que ha reanudado su seguimiento, y seguirla desde el último push, con el
tiempo de espera contado desde que lo ve. Si la PR ya tenía su estado final y su último push no ha
cambiado, SHALL solo avisar de que la ha reanudado.

> Traza: `MOO-74`, criterio *reanudar el seguimiento de una PR*. Empezar desde el último push y la
> excepción del estado final: decididos por el usuario al explorar el change (27-oct), `design.md`
> decisión 2.

#### Scenario: Reanudar una PR detenida antes de su estado final
- **GIVEN** una PR detenida antes de que el sistema avisara de su estado final
- **WHEN** alguien con permiso de escritura le quita la etiqueta `babysitter:stop`
- **THEN** el mantenedor recibe un aviso, que identifica la PR, de que el sistema ha reanudado su seguimiento
- **AND** no recibe el aviso de que el sistema sigue la PR
- **AND** los avisos de comprobaciones terminadas y de estado final se refieren al último push

#### Scenario: Reanudar una PR que llevaba más de 30 minutos detenida
- **GIVEN** una PR detenida hace más de 30 minutos, con sus comprobaciones sin terminar
- **WHEN** le quitan la etiqueta `babysitter:stop`
- **THEN** el mantenedor no recibe el estado «necesita intervención» por tiempo hasta que pasen 30 minutos desde que el sistema la reanudó

#### Scenario: Reanudar una PR en estado final sin push nuevo
- **GIVEN** una PR detenida después de que el sistema avisara de su estado final, sin pushes nuevos desde entonces
- **WHEN** le quitan la etiqueta `babysitter:stop`
- **THEN** el mantenedor recibe solo el aviso de que el sistema ha reanudado su seguimiento
- **AND** no recibe ningún aviso más de esa PR hasta que llegue un push nuevo

#### Scenario: Reanudar una PR en estado final con un push nuevo
- **GIVEN** una PR detenida después de que el sistema avisara de su estado final, que ha recibido un push nuevo mientras estaba detenida
- **WHEN** le quitan la etiqueta `babysitter:stop`
- **THEN** el mantenedor recibe el aviso de que el sistema ha reanudado su seguimiento
- **AND** los avisos de comprobaciones terminadas y de estado final se refieren a ese push

### Requirement: Solo quien puede etiquetar la PR la detiene o la reanuda
El sistema SHALL detener o reanudar una PR solo por la etiqueta `babysitter:stop`, que en este repo
solo pueden poner o quitar quienes tienen permiso de escritura. Un comentario o cualquier otra acción
en la PR MUST NOT detenerla ni reanudarla.

> Traza: `MOO-74`, criterio *solo quien tiene permiso de escritura en el repo detiene o reanuda una
> PR*; BE6. En un repo de una cuenta personal solo el dueño y los colaboradores etiquetan (documentación
> de GitHub, comprobado el 27-oct), `design.md` decisión 1.

#### Scenario: Una persona sin permiso de escritura pide detenerla
- **GIVEN** el sistema sigue una PR
- **WHEN** alguien sin permiso de escritura en el repo comenta en ella que la detenga
- **THEN** el seguimiento de la PR no cambia

#### Scenario: Una persona sin permiso de escritura pide reanudarla
- **GIVEN** una PR con la etiqueta `babysitter:stop`
- **WHEN** alguien sin permiso de escritura en el repo comenta en ella que la reanude
- **THEN** la PR sigue detenida

### Requirement: Solo el revisor y las comprobaciones deciden el estado final
El estado final SHALL depender solo de las comprobaciones y de la revisión del revisor. Un comentario de
cualquier otra cuenta MUST NOT cambiarlo.

> Traza: `MOO-73`, criterio *un comentario que no es del revisor no cambia el estado final*; BE6. Los
> comentarios de Dependabot en su PR: pregunta de `MOO-200` (*Contexto técnico*), resuelta al escribir
> el change `pr-dependabot`, `design.md` decisión 5.

#### Scenario: Comenta alguien que no es el revisor
- **GIVEN** el sistema sigue una PR y alguien que no es el revisor ha comentado en ella
- **WHEN** han terminado las comprobaciones y la revisión del último push
- **THEN** el estado final del aviso es el mismo que sin ese comentario

#### Scenario: Dependabot comenta que ya no puede hacer rebase
- **GIVEN** el sistema sigue una PR de Dependabot con un arreglo del sistema, y Dependabot ha comentado que ya no puede hacerle rebase
- **WHEN** han terminado las comprobaciones y la revisión del último push
- **THEN** el estado final del aviso es el mismo que sin ese comentario

### Requirement: Una PR cerrada o integrada deja de seguirse sin aviso
Si una PR que el sistema sigue se cierra o se integra, el sistema SHALL dejar de seguirla y MUST NOT
avisar de ello.

> Traza: non-goal de `MOO-73` (*se decide en la spec*); decidido por el usuario al explorar el change
> (25-oct): el cierre o el merge los hace el mantenedor, y un aviso sería redundante.

#### Scenario: El mantenedor integra la PR antes del estado final
- **GIVEN** el sistema sigue una PR
- **WHEN** el mantenedor la integra
- **THEN** el sistema deja de seguirla
- **AND** el mantenedor no recibe ningún aviso más de esa PR

### Requirement: Los avisos llegan por Linear, en la tarea de la PR
Cada aviso de una PR SHALL publicarse como comentario en la tarea de Linear enlazada a esa PR,
mencionar al mantenedor e identificar la PR por su número, su título y su enlace. Lo MUST publicar una
identidad propia del sistema, no la cuenta del mantenedor. Si la PR no tiene tarea enlazada, el aviso
SHALL ir al issue buzón del sistema.

> Traza: `MOO-73`, *Contexto técnico* (BQ1 se resuelve en este change; BE9, el mismo canal que usará
> `MOO-79`). Linear, la identidad propia, la mención y el buzón: decididos por el usuario al explorar el
> change (25-oct), `design.md` decisiones 1 y 2. Las de Dependabot, al buzón: `MOO-200`, criterio
> *una PR de Dependabot se atiende como una del mantenedor* (el issue buzón, *asumido* en la historia).

#### Scenario: Aviso de una PR con tarea
- **GIVEN** el sistema sigue una PR enlazada a una tarea de Linear
- **WHEN** el sistema avisa del estado de la PR
- **THEN** la tarea tiene un comentario nuevo del PR Babysitter que menciona al mantenedor y lleva el número, el título y el enlace de la PR

#### Scenario: Aviso de una PR sin tarea
- **GIVEN** el sistema sigue una PR que no está enlazada a ninguna tarea de Linear
- **WHEN** el sistema avisa del estado de la PR
- **THEN** el comentario va al issue buzón del sistema

#### Scenario: Aviso de una PR de Dependabot (asumido)
- **GIVEN** el sistema sigue una PR de Dependabot, que no está enlazada a ninguna tarea de Linear
- **WHEN** el sistema avisa del estado de la PR
- **THEN** el comentario va al issue buzón del sistema y menciona al mantenedor

### Requirement: Un aviso no se pierde si Linear falla
Si Linear no acepta un aviso, el sistema SHALL volver a intentarlo hasta publicarlo. Un mismo aviso MAY
llegar dos veces, pero MUST NOT perderse.

> Traza: decidido por el usuario al explorar el change (25-oct), `design.md` decisión 4: un aviso
> repetido molesta y uno perdido es el fallo de `MOO-50`.

#### Scenario: Linear no está disponible
- **GIVEN** el sistema tiene que avisar del estado final de una PR
- **WHEN** Linear rechaza el comentario
- **THEN** el sistema lo vuelve a intentar hasta que se publica
- **AND** el mantenedor recibe el aviso al menos una vez

### Requirement: Si no puede leer GitHub, el sistema espera y avisa si es por el token
Si una lectura de GitHub falla, el sistema MUST NOT cambiar el estado de ninguna PR y SHALL volver a
leer en la siguiente consulta. Si falla porque el token ya no es válido, SHALL avisar una vez al issue
buzón de que no puede leer GitHub.

> Traza: decidido por el usuario al explorar el change (25-oct), `design.md` decisiones 3 y 4. Sin el
> aviso, un token caducado pararía el sistema sin que nadie se enterase, como en `MOO-50`.

#### Scenario: GitHub no responde
- **GIVEN** el sistema sigue una PR
- **WHEN** una consulta a GitHub falla por la red o por un error del servidor
- **THEN** el mantenedor no recibe ningún aviso de esa PR por ese fallo
- **AND** el sistema vuelve a consultar GitHub en la siguiente vuelta

#### Scenario: El token de GitHub ha caducado
- **GIVEN** el PR Babysitter en marcha
- **WHEN** GitHub rechaza el token
- **THEN** el issue buzón recibe un solo aviso de que el sistema no puede leer GitHub

### Requirement: El sistema pide la revisión cuando pasan las comprobaciones del último push
Cuando terminan las comprobaciones del último push de una PR que sigue y pasan todas, el sistema SHALL
pedir al revisor que revise ese push, con un comentario en la PR que diga que lo pide el PR Babysitter.
MUST NOT pedirla mientras alguna comprobación no haya terminado o si alguna falla.

> Traza: `MOO-81`, criterios *pide la revisión cuando las comprobaciones pasan*, *pide la revisión
> cuando una PR en borrador pasa a lista para revisar* y *la petición se identifica como del sistema*;
> BH5, BE4 (sus comentarios en la PR se identifican como del sistema) y D68. La petición sale a nombre
> del mantenedor y se identifica por su texto: decidido por el usuario al explorar el change
> `pr-review-request` (27-oct), `design.md` decisión 1. En las PR de Dependabot, que el revisor no
> revisa solo (BA2): `MOO-200`, criterio *una PR de Dependabot se atiende como una del mantenedor*;
> D132.

#### Scenario: Pasan todas las comprobaciones
- **GIVEN** el sistema sigue una PR
- **WHEN** todas las comprobaciones de su último push terminan en verde
- **THEN** el sistema pide al revisor que revise ese push

#### Scenario: Pasan todas las comprobaciones de una PR de Dependabot
- **GIVEN** el sistema sigue una PR de Dependabot que el revisor no ha revisado
- **WHEN** todas las comprobaciones de su último push terminan en verde
- **THEN** el sistema pide al revisor que revise ese push

#### Scenario: Un borrador pasa a lista para revisar con las comprobaciones en verde
- **GIVEN** una PR del mantenedor en borrador cuyas comprobaciones del último push han terminado en verde
- **WHEN** el mantenedor la marca lista para revisar
- **THEN** el sistema pide al revisor que revise ese push

#### Scenario: La petición se identifica como del sistema
- **GIVEN** el sistema sigue una PR
- **WHEN** el sistema pide al revisor que revise su último push
- **THEN** la petición dice en la PR que la pide el PR Babysitter

### Requirement: El sistema no pide dos veces la revisión del mismo push
El sistema MUST NOT pedir la revisión de un push si el revisor ya lo está revisando o lo ha revisado, ni
si el propio sistema ya la ha pedido, también después de reiniciarse. Solo MUST contar como petición del
sistema la escrita con su token.

> Traza: `MOO-81`, esquema *no pide dos veces la revisión del mismo push*; BE12 y D68 (una vez por
> push). La petición a mano del mantenedor cuenta en cuanto el revisor empieza a revisar (unos 18 s
> en la #64 y la #67): el hueco hasta entonces lo aceptó el usuario al explorar el change
> `pr-review-request` (27-oct), `design.md` decisión 3. Solo las peticiones del token: BE6.

#### Scenario: El revisor ya ha revisado ese push
- **GIVEN** el sistema sigue una PR y el revisor ya ha revisado su último push, por su revisión automática
- **WHEN** todas las comprobaciones de ese push terminan en verde
- **THEN** el sistema no pide la revisión al revisor

#### Scenario: El mantenedor ya ha pedido la revisión de ese push
- **GIVEN** el sistema sigue una PR, el mantenedor ha pedido la revisión de su último push y el revisor ha empezado a revisarlo
- **WHEN** todas las comprobaciones de ese push terminan en verde
- **THEN** el sistema no pide la revisión al revisor

#### Scenario: El sistema ya la había pedido antes de reiniciarse
- **GIVEN** el sistema ha pedido la revisión del último push de una PR y se reinicia antes de que el revisor empiece a revisarlo
- **WHEN** vuelve a seguir la PR
- **THEN** no pide otra vez la revisión de ese push

#### Scenario: Un comentario de otra cuenta que imita la petición del sistema (asumido)
- **GIVEN** el sistema sigue una PR y alguien que no es el mantenedor ha copiado en ella la petición del sistema para el último push
- **WHEN** todas las comprobaciones de ese push terminan en verde
- **THEN** el sistema pide al revisor que revise ese push

### Requirement: El sistema solo escribe en GitHub lo suyo, a nombre de su App salvo la petición de revisión
Lo único que el sistema SHALL escribir en GitHub son sus peticiones de revisión, el resumen del triaje
de cada push, el relanzamiento de las comprobaciones relanzables y los commits de sus arreglos en la
rama de la PR: MUST NOT escribir otros comentarios, revisiones, commits ni merges. El resumen del
triaje, los relanzamientos y los arreglos SHALL salir a nombre de la GitHub App del PR Babysitter; la
petición de revisión SHALL salir a nombre del mantenedor, con su token. Ninguna de las dos identidades
MUST poder integrar una PR ni actualizar `main`, tampoco la App con el permiso de relanzar; solo la App
MUST poder subir commits.

> Traza: BE2 y D64 (el sistema no integra); `MOO-81`, *Contexto técnico* (el PAT tiene escritura en
> *Issues* y *Pull requests*, sin *Contents*); `MOO-75`, caso feliz (*la PR tiene un comentario resumen
> del sistema*). Sustituye a «El sistema solo escribe en GitHub para pedir la revisión»: change
> `pr-shadow-triage`. El relanzamiento y *Actions: write*: `MOO-155`, *Contexto técnico*. Los commits
> de los arreglos, con una identidad propia que no puede integrar: `MOO-77`, caso feliz; BQ7, resuelta
> al explorar el change `pr-fixer` (27-nov), su `design.md` decisión 2. Cada escritura a nombre de la
> App salvo la petición de revisión: `MOO-205`, esquema *lo que el sistema escribe en GitHub sale a
> nombre de su App* y criterios *pedir la revisión sigue a nombre del mantenedor* (BA7, D83) y *con el
> permiso de relanzar, la App sigue sin poder integrar*; BE4; D136.

#### Scenario: Una PR seguida hasta su estado final
- **GIVEN** el sistema ha seguido una PR hasta avisar de su estado final
- **WHEN** el mantenedor revisa la PR en GitHub
- **THEN** lo único hecho con las identidades del sistema son sus peticiones de revisión, sus resúmenes de triaje, sus relanzamientos y los commits de sus arreglos, como mucho un push de arreglos por push

#### Scenario: El resumen del triaje sale a nombre de la App
- **GIVEN** una PR que el sistema sigue
- **WHEN** el sistema publica el resumen del triaje de un push
- **THEN** en GitHub figura como autor del comentario la GitHub App del PR Babysitter, no el mantenedor

#### Scenario: Un relanzamiento sale a nombre de la App
- **GIVEN** una PR que el sistema sigue
- **WHEN** el sistema relanza una comprobación
- **THEN** en GitHub figura como quien lanza el nuevo intento la GitHub App del PR Babysitter, no el mantenedor

#### Scenario: Un arreglo sale a nombre de la App
- **GIVEN** una PR que el sistema sigue
- **WHEN** el sistema sube un arreglo a la rama de la PR
- **THEN** en GitHub figura como autor del commit la GitHub App del PR Babysitter, no el mantenedor

#### Scenario: Pedir la revisión sigue a nombre del mantenedor
- **GIVEN** una PR que el sistema sigue, con las comprobaciones del último push en verde
- **WHEN** el sistema pide la revisión del revisor
- **THEN** el comentario `@codex review` sale a nombre del mantenedor, como hasta ahora

#### Scenario: El token del sistema no puede integrar
- **GIVEN** el token de GitHub del mantenedor con el que el sistema pide la revisión
- **WHEN** se intenta integrar una PR con él
- **THEN** GitHub lo rechaza y la PR sigue abierta

#### Scenario: El token del sistema no sube commits (asumido)
- **GIVEN** el token de GitHub con el que el sistema pide la revisión
- **WHEN** se intenta subir un commit con él
- **THEN** GitHub lo rechaza

#### Scenario: Con el permiso de relanzar, la App sigue sin poder integrar
- **GIVEN** la GitHub App del PR Babysitter con permiso para relanzar comprobaciones
- **WHEN** intenta integrar una PR o actualizar `main`
- **THEN** GitHub lo rechaza

### Requirement: Si la App no puede escribir, el sistema no usa el token del mantenedor
Si GitHub rechaza una escritura de la App, o no da su token de un modo que no se arregla solo,
el sistema MUST NOT hacer esa escritura con el token del mantenedor, y SHALL
tratarlo como una escritura rechazada: el aviso final del push sale igual. Un fallo pasajero SHALL
reintentarse como hasta ahora.

> Traza: `MOO-205`, criterio *si la App no puede escribir, el sistema no usa el token del
> mantenedor*, recortado al explorar el change (1-dic): sin aviso nuevo, los rechazos como hoy. D136.

#### Scenario: GitHub rechaza el resumen del triaje de la App
- **GIVEN** una PR con hallazgos en su último push y la App sin permiso para comentar en ella
- **WHEN** el sistema publica el resumen del triaje de ese push
- **THEN** la PR no tiene ningún resumen de ese push a nombre del mantenedor
- **AND** el mantenedor recibe el aviso final del push, como si el resumen se hubiera publicado

#### Scenario: GitHub rechaza el relanzamiento de la App
- **GIVEN** una PR cuyo `e2e` ha fallado en su primer intento, sin que el triaje dé que lo causa la PR, y la App sin permiso para relanzar
- **WHEN** el sistema relanza los *jobs* que han fallado de ese run
- **THEN** no los relanza con el token del mantenedor
- **AND** el mantenedor recibe el aviso de que el sistema deja de seguirla, con el estado «necesita intervención» y el motivo de que no ha podido relanzar `e2e`

#### Scenario: La App no está instalada en el repo
- **GIVEN** una PR con hallazgos en su último push y la App desinstalada del repo
- **WHEN** el sistema publica el resumen del triaje de ese push
- **THEN** la PR no tiene ningún resumen de ese push a nombre del mantenedor
- **AND** el mantenedor recibe el aviso final del push

### Requirement: Una comprobación relanzable que falla en su primer intento se relanza una vez
Si en el último push una relanzable (por defecto `test` y `e2e`; configurable) ha fallado en su
primer intento, el sistema SHALL triar ese fallo en cuanto el run termina, sin esperar a las demás
comprobaciones, y, salvo que el triaje dé que lo causa la PR, relanzar una vez los *jobs* fallidos de
ese run, sobre el mismo commit, y esperar su resultado sin avisar. MUST NOT relanzar una cancelada ni
una ya relanzada en ese push. Si GitHub lo rechaza, SHALL avisar «necesita intervención» con ese
motivo; tras un fallo pasajero SHALL volver a decidir con la foto siguiente, y MUST NOT repetir la
petición si esa foto ya trae el segundo intento ni pasado el tiempo de espera de las comprobaciones.

> Traza: `MOO-155`, caso feliz (*se relanza una vez, sobre el mismo commit*) y criterios *el
> relanzamiento pasa y la PR sigue su camino*, *un push nuevo deja sin efecto el relanzamiento del
> anterior*, *el relanzamiento no llega a dar resultado*, *una comprobación ya relanzada en ese push no
> se vuelve a relanzar* y *una comprobación cancelada no se relanza*; D114. Relanzar los *jobs* que han
> fallado del run, y no uno a uno, y reintentar el fallo pasajero: decidido al explorar el change
> `pr-check-rerun` (20-nov), su `design.md` decisiones 2 y 5. No esperar a las demás: hallado en la
> prueba a mano (20-nov), su `design.md` decisión 3. Decidir el reintento con la foto siguiente:
> hallado en la revisión de la PR de `MOO-170` (20-nov), su `design.md` decisión 5. Triar antes de
> relanzar, y no relanzar si lo causa la PR: `MOO-169`, caso feliz; matiza D119 (D# nueva,
> `design.md` decisión 1).

#### Scenario: Falla un e2e en su primer intento
- **GIVEN** el sistema sigue una PR
- **WHEN** termina el run de su último push y `e2e` ha fallado en su primer intento
- **AND** el triaje de ese fallo no da que lo cause la PR
- **THEN** el sistema relanza los *jobs* que han fallado de ese run, sobre el mismo commit
- **AND** el mantenedor no recibe ningún aviso
- **AND** el sistema no pide la revisión al revisor todavía

#### Scenario: No espera a una comprobación que depende de la que falla
- **GIVEN** el sistema sigue una PR y *SonarCloud Code Analysis* solo se ejecuta si `test` pasa
- **WHEN** termina el run de su último push y `test` ha fallado en su primer intento
- **AND** el triaje de ese fallo no da que lo cause la PR
- **THEN** el sistema relanza los *jobs* que han fallado de ese run sin esperar a *SonarCloud Code Analysis*

#### Scenario: El relanzamiento pasa y la PR sigue su camino
- **GIVEN** el sistema ha relanzado `e2e` en el último push de una PR, con las demás comprobaciones en verde
- **WHEN** el relanzamiento de `e2e` pasa
- **THEN** el mantenedor no recibe el aviso «necesita intervención» por ese fallo
- **AND** el sistema pide la revisión del revisor y sigue la PR hasta su estado final, como si `e2e` hubiera pasado a la primera (asumido)

#### Scenario: El relanzamiento vuelve a fallar
- **GIVEN** el sistema ha relanzado `test` en el último push de una PR
- **WHEN** el relanzamiento de `test` vuelve a fallar
- **THEN** el sistema no lo relanza otra vez
- **AND** el mantenedor recibe el aviso de que el sistema deja de seguirla, con el estado «necesita intervención» y qué comprobación falla

#### Scenario: Un push nuevo deja sin efecto el relanzamiento del anterior
- **GIVEN** el sistema ha relanzado `test` en un push de una PR y el relanzamiento sigue en curso
- **WHEN** llega un push nuevo a la PR
- **THEN** el resultado de ese relanzamiento no cambia el estado de la PR ni genera aviso (asumido)
- **AND** los avisos de comprobaciones terminadas y de estado final se refieren al push nuevo

#### Scenario: GitHub rechaza el relanzamiento (asumido)
- **GIVEN** el token del sistema no tiene permiso para relanzar
- **WHEN** terminan las comprobaciones del último push de una PR y `e2e` ha fallado en su primer intento
- **AND** el triaje de ese fallo no da que lo cause la PR
- **THEN** el mantenedor recibe el aviso de que el sistema deja de seguirla, con el estado «necesita intervención» y el motivo de que no ha podido relanzar `e2e`

#### Scenario: Un fallo pasajero al relanzar se reintenta (asumido)
- **GIVEN** `e2e` ha fallado en su primer intento en el último push de una PR y el triaje de ese fallo no da que lo cause la PR
- **WHEN** GitHub no responde a la petición de relanzarlo, y la siguiente vuelta lo ve aún en su
  primer intento
- **THEN** el sistema vuelve a pedir el relanzamiento, sin avisar y sin volver a preguntar por su causa

#### Scenario: Un relanzamiento que llegó a GitHub sin respuesta no se repite
- **GIVEN** `e2e` ha fallado en su primer intento en el último push de una PR
- **WHEN** la petición de relanzarlo falla sin respuesta, y la siguiente vuelta lo ve ya en su
  segundo intento, porque la petición llegó a GitHub o porque el mantenedor lo ha relanzado a mano
- **THEN** el sistema no vuelve a pedir el relanzamiento y espera el resultado de ese intento

#### Scenario: Un relanzamiento que sigue fallando sin respuesta no espera para siempre
- **GIVEN** `e2e` ha fallado en su primer intento en el último push de una PR
- **WHEN** las peticiones de relanzarlo fallan sin respuesta durante 30 min desde que el sistema vio el
  push
- **THEN** el sistema deja de pedirlo
- **AND** el mantenedor recibe el aviso del estado final «necesita intervención», porque las
  comprobaciones no han terminado a tiempo

#### Scenario: Una comprobación ya relanzada a mano no se vuelve a relanzar
- **GIVEN** el mantenedor ha relanzado a mano `test` en el último push de una PR
- **WHEN** ese relanzamiento vuelve a fallar
- **THEN** el sistema no lo relanza
- **AND** el mantenedor recibe el aviso del estado final «necesita intervención» con qué comprobación falla

#### Scenario: Una comprobación cancelada no se relanza
- **GIVEN** el sistema sigue una PR
- **WHEN** terminan las comprobaciones de su último push y `e2e` ha acabado cancelada
- **THEN** el sistema no la relanza
- **AND** el mantenedor recibe el aviso del estado final «necesita intervención» con qué comprobación falla

#### Scenario: Una comprobación que no es relanzable no se relanza
- **GIVEN** el sistema sigue una PR
- **WHEN** terminan las comprobaciones de su último push y solo ha fallado `lint`
- **THEN** el sistema no relanza nada
- **AND** el mantenedor recibe el aviso del estado final «necesita intervención» con qué comprobación falla

#### Scenario: Una determinista que falla en el mismo run se relanza con la relanzable (asumido)
- **GIVEN** el sistema sigue una PR
- **WHEN** terminan las comprobaciones de su último push y han fallado `lint` y `e2e` en su primer intento
- **AND** el triaje del fallo de `e2e` no da que lo cause la PR
- **THEN** el sistema relanza los dos *jobs* de ese run

### Requirement: Si la PR causa el primer fallo de una relanzable, el sistema no la relanza
Si el triaje del primer fallo da con confianza que la PR causa el fallo de alguna relanzable del
último push, el sistema MUST NOT relanzar ninguna y SHALL seguir hasta el estado final sin esperar a
un relanzamiento. Como se relanzan juntos los *jobs* fallidos del run, si la PR causa uno, no se
relanza ninguno.

> Traza: `MOO-169`, caso feliz (*en caso de que pertenezca a la propia PR marque el hallazgo como real
> y no relance*), criterio *el triador pregunta por la causa antes de relanzar* (fila de `test`) y
> criterio *una la causa la PR y la otra no*. Que no se relance ninguna de las dos es *(asumido)* en la
> historia: el relanzamiento es una sola llamada por run (D119, change `pr-check-rerun` decisión 2).
> Qué hacer con el triaje lo decide un nodo propio, sin modelo: decidido por el usuario al explorar el
> change (21-nov), `design.md` decisión 1.

#### Scenario: La PR causa el fallo de test
- **GIVEN** el sistema sigue una PR y `test` ha fallado en su primer intento en el último push
- **WHEN** el triaje de ese fallo da una probabilidad de 0,80 o más de que lo causa la PR
- **THEN** el sistema no relanza `test`
- **AND** el mantenedor recibe el aviso del estado final «necesita intervención» con `test`, sin
  esperar a un relanzamiento

#### Scenario: La PR causa el fallo de test y no el de e2e (asumido)
- **GIVEN** el sistema sigue una PR y `test` y `e2e` han fallado en su primer intento en el último push
- **WHEN** el triaje da que la PR causa con confianza el fallo de `test` y que no causa el de `e2e`
- **THEN** el sistema no relanza ninguna de las dos
- **AND** el mantenedor recibe el aviso del estado final «necesita intervención» con las dos, sin
  esperar a un relanzamiento

#### Scenario: Lo que no se relanza no vuelve a triarse como primer fallo (asumido)
- **GIVEN** el sistema ha decidido no relanzar `test` en el último push de una PR
- **WHEN** las vueltas siguientes ven `test` todavía en su primer intento fallido
- **THEN** el sistema no lo relanza ni vuelve a preguntar por su causa
