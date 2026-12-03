## RENAMED Requirements

- FROM: `### Requirement: El sistema solo escribe en GitHub sus peticiones de revisión y el resumen del triaje`
- TO: `### Requirement: El sistema solo escribe en GitHub lo suyo, a nombre de su App salvo la petición de revisión`

## MODIFIED Requirements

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

## ADDED Requirements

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
