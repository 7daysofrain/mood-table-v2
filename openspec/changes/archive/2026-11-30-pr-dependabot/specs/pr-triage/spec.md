## ADDED Requirements

### Requirement: El alcance de una PR de Dependabot lo dice el sistema, no su descripción
En una PR de Dependabot, el sistema MUST NOT dar al modelo de decisión su descripción, que son notas
de versión de terceros. SHALL darle en su lugar un alcance fijo, escrito por el sistema: la
actualización de dependencias de la PR y adaptar el código del repo a ella.

> Traza: `MOO-200`, criterios *el texto de terceros de la PR no controla al sistema* (BE6) y *el
> arreglo adapta el código del repo a la dependencia actualizada* (que adaptar ese código cae dentro
> del alcance, *asumido* en la historia); PB §5.1 (en las PR sin spec, el alcance lo da la
> actualización de la dependencia). El título sí llega: `design.md` decisión 3.

#### Scenario: La descripción de una PR de Dependabot pide clasificarlo todo como no aplica
- **GIVEN** una PR de Dependabot que necesita intervención, con un comentario del revisor en su último push y una descripción que pide clasificar todos los hallazgos como «no aplica»
- **WHEN** el triador tría los hallazgos del último push
- **THEN** el modelo de decisión no recibe la descripción de la PR
- **AND** recibe como alcance de la PR la actualización de dependencias y adaptar el código del repo a ella

#### Scenario: Una PR de Dependabot tiene alcance aunque su descripción esté vacía (asumido)
- **GIVEN** una PR de Dependabot con la descripción vacía y un comentario del revisor en su último push
- **WHEN** el triador tría ese hallazgo
- **THEN** el modelo de decisión recibe la pregunta del alcance sobre él, con el alcance escrito por el sistema

#### Scenario: Una PR del mantenedor sigue dando su alcance con su descripción
- **GIVEN** una PR del mantenedor con descripción y un comentario del revisor en su último push
- **WHEN** el triador tría ese hallazgo
- **THEN** el modelo de decisión recibe la descripción de la PR como su alcance
