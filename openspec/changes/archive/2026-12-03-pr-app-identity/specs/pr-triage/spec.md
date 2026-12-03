## MODIFIED Requirements

### Requirement: El resumen del triaje es un comentario del sistema por push
El sistema SHALL publicar el triaje en un comentario de la PR, a nombre de la GitHub App del PR
Babysitter, que diga que es del PR Babysitter y de qué push es, con cada hallazgo, su clase y por qué:
la probabilidad frente al umbral, o la regla que lo ha decidido; y, en una comprobación, de dónde sale
su contexto y si se ha cortado. El resumen SHALL decir también qué comprobaciones relanzó el sistema y
pasaron, y MUST publicarse aunque la PR acabe lista para integrar si alguna pasó así. MUST publicar como
mucho uno por push; un push nuevo MUST tener el suyo, sin tocar el anterior. Para saber si un push ya
tiene el suyo, MUST contar solo los resúmenes escritos por la App o por el mantenedor (los de antes de
que los publicara la App).

> Traza: `MOO-75`, caso feliz (*la PR tiene un comentario resumen del sistema*) y criterio *un solo
> resumen por push, aunque los hallazgos lleguen en tandas*; BE4 (sus comentarios en la PR se
> identifican como del sistema); BQ2, resuelta al refinar la historia (28-oct). El porqué como la
> probabilidad frente al umbral, y un comentario nuevo por push: decididos por el usuario al explorar
> el change (28-oct), `design.md` decisiones 3 y 7. El origen del contexto: `MOO-159`, criterio *la
> decisión registra que el contexto sale de <origen>*; que vaya también en el resumen, y no solo en la
> traza, se decidió al explorar el change (13-nov), `design.md` decisión 2. Lo relanzado que pasa:
> `MOO-155`, criterios *la comprobación pasa al relanzarla* y *el relanzamiento pasa y la PR sigue su
> camino*; en el resumen de la PR y no en el aviso de Linear, decidido por el usuario al explorar el
> change `pr-check-rerun` (20-nov). Solo lo que relanzó el sistema, y no lo relanzado a mano que pasa:
> decidido por el usuario al implementar `MOO-171` (20-nov), `design.md` decisión 8. A nombre de la App,
> y qué autores cuentan para no repetirlo: `MOO-205`, esquema *un solo resumen del triaje por push,
> según quién publicó el que ya hay*; la marca copiada por otra cuenta, BE6; D136.

#### Scenario: El resumen se identifica y dice de qué push es
- **GIVEN** una PR que necesita intervención con hallazgos en su último push
- **WHEN** el sistema publica su triaje
- **THEN** el comentario dice que es del PR Babysitter y a qué push se refiere

#### Scenario: Reintentar no duplica el resumen (asumido)
- **GIVEN** una PR que ya tiene el resumen del triaje de su último push
- **WHEN** el sistema vuelve a publicar el triaje de ese mismo push, tras un fallo
- **THEN** la PR sigue teniendo un solo resumen de ese push

#### Scenario: Un push nuevo tiene su propio resumen
- **GIVEN** una PR con el resumen del triaje de un push anterior
- **WHEN** el sistema tría los hallazgos de un push nuevo
- **THEN** la PR tiene un resumen nuevo para ese push y el del anterior sigue como estaba

#### Scenario: Una comprobación relanzada que pasa en una PR lista para integrar
- **GIVEN** una PR cuya comprobación `e2e` ha fallado en su último push y ha pasado al relanzarla
- **WHEN** la PR llega a lista para integrar
- **THEN** la PR tiene un resumen de ese push que dice que `e2e` se relanzó y pasó, sin hallazgos

#### Scenario: Una comprobación relanzada que pasa junto a otros hallazgos
- **GIVEN** una PR cuya comprobación `e2e` ha pasado al relanzarla y cuya comprobación `lint` falla en su último push
- **WHEN** el sistema publica su triaje
- **THEN** el resumen da `lint` como real y dice que `e2e` se relanzó y pasó

#### Scenario: Una PR sin relanzamientos ni hallazgos no tiene resumen
- **GIVEN** una PR cuyas comprobaciones pasan todas a la primera en su último push
- **WHEN** la PR llega a lista para integrar
- **THEN** la PR no tiene resumen del triaje de ese push

#### Scenario: El resumen que ya hay lo publicó la App
- **GIVEN** una PR cuyo último push ya tiene un comentario con la marca de su resumen, escrito por la GitHub App del PR Babysitter
- **WHEN** el sistema tría ese push
- **THEN** no publica otro resumen de ese push

#### Scenario: El resumen que ya hay es de antes del cambio
- **GIVEN** una PR cuyo último push ya tiene un comentario con la marca de su resumen, escrito por el mantenedor
- **WHEN** el sistema tría ese push
- **THEN** no publica otro resumen de ese push

#### Scenario: Una marca copiada por otra cuenta no cuenta
- **GIVEN** una PR cuyo último push tiene un comentario con la marca de su resumen, escrito por otra cuenta
- **WHEN** el sistema tría ese push
- **THEN** publica el resumen de ese push, a nombre de la App
