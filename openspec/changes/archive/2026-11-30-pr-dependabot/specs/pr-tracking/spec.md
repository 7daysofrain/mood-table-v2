## RENAMED Requirements

- FROM: `### Requirement: El sistema sigue las PR del mantenedor contra main que no son borrador`
- TO: `### Requirement: El sistema sigue las PR del mantenedor y de Dependabot contra main que no son borrador`

## MODIFIED Requirements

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
