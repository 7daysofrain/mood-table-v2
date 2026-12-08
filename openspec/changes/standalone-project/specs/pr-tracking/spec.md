## MODIFIED Requirements

### Requirement: El sistema sigue las PR del mantenedor y de Dependabot contra main que no son borrador
El sistema SHALL seguir cada PR abierta contra `main` que esté lista para revisar y que haya abierto el
mantenedor o Dependabot. Una PR en borrador, de otra persona u otro bot, o contra otra rama MUST NOT
generar ningún aviso. El aviso de que el sistema sigue una PR SHALL decir cómo detener su seguimiento.

> Traza: `MOO-73`, criterios *el sistema avisa de que sigue una PR* y *una PR en borrador no genera
> avisos*; non-goals de la historia (PR de otras personas y de forks). Decir cómo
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
