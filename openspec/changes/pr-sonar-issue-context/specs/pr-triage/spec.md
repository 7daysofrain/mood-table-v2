## MODIFIED Requirements

### Requirement: Cada incidencia nueva de SonarQube se tría como un hallazgo propio
Si falla la comprobación de incidencias nuevas de SonarQube, el sistema SHALL triar cada incidencia que
anota como un hallazgo propio, con su fichero y su línea, y MUST NOT triar la comprobación entera. El
modelo de decisión MUST recibir cada incidencia en una petición propia, con la pregunta de si su regla
se cumple en ese código, con el fichero entero en el commit del push y la línea de la incidencia
marcada, y con la descripción de su regla: su introducción, su causa y sus excepciones.

> Traza: `MOO-148`, caso feliz (*cada incidencia nueva de SonarQube se tría como un hallazgo propio*).
> La pregunta de la premisa de la regla y el código como contexto: decidido al refinar la historia
> (20-nov), con una prueba de 12 filas contra Clef (7 de 12 con código, 5 sin él, ninguna con confianza
> del lado equivocado); change `pr-sonar-issue-triage`, `design.md` decisiones 3 y 4. Que el resumen
> muestre la clase de cada una es *(asumido)* en la historia. El fichero entero y la descripción de la
> regla, en lugar de 40 líneas alrededor: `MOO-198`, caso feliz (*al triador le llega la información
> acordada*), decidido al crear la historia y en el explore (12-dic); este change, `design.md`
> decisiones 1 a 3. Los criterios de `MOO-198` que se miden contra el modelo de decisión (*el triaje de
> incidencias ya etiquetadas mejora*, *lo que hoy sale bien no vuelve a exige criterio*, *los casos de
> la #209 que no dependen del contexto acordado no cambian* y *una PR con muchas incidencias cabe en el
> tope de gasto*) no son requisitos de esta spec: son la puerta para integrar cada fuente de contexto,
> a mano y antes de integrar (`design.md` decisión 4).

#### Scenario: Una incidencia nueva de SonarQube
- **GIVEN** una PR con la comprobación `sonar-issues` que falla con 1 incidencia nueva de SonarQube
- **WHEN** el triador tría los hallazgos del último push
- **THEN** la incidencia es un hallazgo, con su fichero y su línea, y la comprobación no lo es
- **AND** el modelo de decisión recibe la pregunta de si su regla se cumple en ese código, con el fichero entero y la línea de la incidencia marcada
- **AND** el modelo de decisión recibe la introducción, la causa y las excepciones de la descripción de su regla
- **AND** el resumen muestra la incidencia con su clase y por qué

#### Scenario: Dos incidencias nuevas de SonarQube
- **GIVEN** una PR con la comprobación `sonar-issues` que falla con 2 incidencias nuevas de SonarQube en ficheros distintos
- **WHEN** el triador tría los hallazgos del último push
- **THEN** cada incidencia es un hallazgo propio, con su fichero y su línea
- **AND** el modelo de decisión recibe cada una en una petición propia, sin la otra
- **AND** el resumen muestra cada una con su propia clase

#### Scenario: Dos incidencias de la misma regla (asumido)
- **GIVEN** una PR con la comprobación `sonar-issues` que falla con 2 incidencias nuevas de la misma regla
- **WHEN** el triador tría los hallazgos del último push
- **THEN** el modelo de decisión recibe la descripción de esa regla en las dos peticiones
- **AND** el sistema pide la descripción de esa regla a SonarQube una sola vez

## ADDED Requirements

### Requirement: Una incidencia de SonarQube sin parte de su contexto se tría con el resto
Si SonarQube no da la descripción de la regla de una incidencia, o su fichero pasa del límite de
seguridad de 100 KB, el sistema SHALL triar la incidencia con el contexto que sí ha reunido y MUST NOT
clasificarla como exige criterio solo por eso. Con un fichero que pasa del límite, el modelo de
decisión MUST recibir la cabecera del fichero y el código de 25 líneas antes a 15 después de la línea
de la incidencia. Lo que ha faltado MUST quedar registrado en la traza de la incidencia. Sin el código
de la incidencia, sigue clasificándose como exige criterio sin preguntar al modelo.

> Traza: `MOO-198`, criterio *falta parte del contexto acordado*: se tría con lo que sí ha reunido,
> como hoy *(asumido)*, y su traza dice qué contexto faltó *(asumido)*. El límite de 100 KB es de
> seguridad, no de ahorro (explore, 12-dic): `docs/umbrales-para-specs.md`. Sin el código, el requisito
> *Un hallazgo sin contexto exige criterio sin preguntar al modelo* sigue igual.

#### Scenario: SonarQube no da la descripción de la regla
- **GIVEN** una PR con una incidencia nueva de SonarQube cuya regla no tiene descripción porque SonarQube no la da
- **WHEN** el triador tría los hallazgos del último push
- **THEN** el modelo de decisión recibe la incidencia con su fichero entero y sin la descripción de la regla
- **AND** la incidencia sale con la clase que da el modelo, no exige criterio por faltar la descripción
- **AND** la traza de la incidencia dice que faltó la descripción de la regla

#### Scenario: El fichero pasa del límite de seguridad
- **GIVEN** una PR con una incidencia nueva de SonarQube en un fichero de más de 100 KB
- **WHEN** el triador tría los hallazgos del último push
- **THEN** el modelo de decisión recibe la cabecera del fichero y el código de 25 líneas antes a 15 después de la línea de la incidencia, no el fichero entero
- **AND** la incidencia sale con la clase que da el modelo, no exige criterio por el tamaño del fichero
- **AND** la traza de la incidencia dice que el fichero pasó del límite
