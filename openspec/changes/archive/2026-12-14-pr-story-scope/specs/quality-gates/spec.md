## REMOVED Requirements

### Requirement: El quality gate de SonarQube Cloud bloquea cada PR a una rama de integración
**Reason**: su escenario «PR limpia de una tarea contra main» habla de una tarea, y con D145 cada PR es
de una historia.
**Migration**: lo sustituye «El quality gate de SonarQube Cloud bloquea cada PR a una rama de
integración y deja ver la de una historia», con el mismo comportamiento.

### Requirement: Las PR van contra main
**Reason**: nombra las PR de archivado de OpenSpec, que ya no existen (D145), y su escenario habla de
una tarea.
**Migration**: lo sustituye «Las PR de las historias, las tareas y los spikes van contra main».

## ADDED Requirements
### Requirement: El quality gate de SonarQube Cloud bloquea cada PR a una rama de integración y deja ver la de una historia
Cada PR a una rama de integración SHALL analizarse en SonarQube Cloud con el informe de cobertura de
los tests, tomando como código nuevo lo que la PR añade respecto a su rama destino. Si no supera el *quality gate* (que exige ≥ 80 % de cobertura en código nuevo), la
comprobación de la PR MUST quedar en rojo.

> Traza: `MOO-28`; umbral de `docs/arquitectura.md` §6. PR de una historia: `MOO-226`, por D145.

#### Scenario: Código nuevo con cobertura insuficiente
- **GIVEN** una PR a una rama de integración cuyo código nuevo tiene menos del 80 % de cobertura
- **WHEN** termina el análisis de SonarQube Cloud
- **THEN** la comprobación del *quality gate* de la PR está en rojo

#### Scenario: Código nuevo que supera el quality gate
- **GIVEN** una PR a una rama de integración cuyo código nuevo cumple todas las condiciones del *quality gate*
- **WHEN** termina el análisis de SonarQube Cloud
- **THEN** la comprobación del *quality gate* de la PR está en verde
- **AND** la cobertura que muestra SonarQube coincide con la del informe de los tests

#### Scenario: PR limpia de una historia contra main
- **GIVEN** una PR de una historia contra `main` sin incidencias nuevas de SonarQube
- **WHEN** termina el análisis de SonarQube Cloud
- **THEN** la comprobación del *quality gate* y la de incidencias nuevas están en verde
- **AND** las incidencias y la cobertura de la PR se pueden consultar en SonarQube Cloud, en la web y por su API

### Requirement: Las PR de las historias, las tareas y los spikes van contra main
Las PR de las historias, las de las tareas de las épicas técnicas y los *spikes*, y las de Dependabot
SHALL ir contra `main`, la única rama de integración. No hay PR de archivado: el change se archiva en
la PR de su historia.

> Traza: `MOO-42`; sin rama de entrega: `MOO-213`, D138; sin PR de archivado: `MOO-226`, D145.

#### Scenario: El agente sabe a qué rama va una historia
- **GIVEN** una sesión nueva de Claude Code sin el contexto de esta historia
- **WHEN** se le pregunta a qué rama va la PR de una historia
- **THEN** responde `main`, citando `linear.md` §7
