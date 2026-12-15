# Spec Delta

## ADDED Requirements

### Requirement: Todos los errores de la API responden `{ message }`
Cada error `4xx` de la API, bajo `/api/`, SHALL responder un objeto JSON con un solo campo, `message`, un
texto no vacío. Esto MUST valer también para el `404` de una ruta de la API que no existe, el `415`
de un tipo de cuerpo que no acepta y el `413` de un cuerpo de más de 1 MiB.

> Traza: `MOO-208`, alcance y evidencia. Contrato en `docs/api.md`; `5xx` fuera (non-goals).

#### Scenario: Una ruta de la API que no existe
- **GIVEN** el motor en marcha
- **WHEN** llega `PUT /api/strips` o `GET /api/nada`
- **THEN** la API responde `404` con `{ "message": "…" }` y ningún otro campo
- **AND** el mensaje nombra el método y la ruta

#### Scenario: Un cuerpo que no es JSON
- **GIVEN** el motor en marcha con la tira «demo»
- **WHEN** llega `PUT /api/strips/demo/effect` con `Content-Type: application/xml`
- **THEN** la API responde `415` con `{ "message": "…" }` y ningún otro campo
- **AND** la tira sigue con su efecto

#### Scenario: Un cuerpo demasiado grande
- **GIVEN** el motor en marcha
- **WHEN** llega `PUT /api/intensity` con un cuerpo JSON de más de 1 MiB
- **THEN** la API responde `413` con `{ "message": "…" }` y ningún otro campo
- **AND** la intensidad no cambia

#### Scenario: Lo que no es la API no cambia
- **GIVEN** el motor en marcha
- **WHEN** se pide `GET /audio` sin fichero de audio
- **THEN** responde `404` en texto plano, como antes

### Requirement: Los mensajes de error de la API están en inglés
El `message` de cada error de la API SHALL estar en inglés, también el detalle de por qué unos valores
no cumplen el esquema del efecto activo. Los errores al arrancar el motor y sus logs MUST seguir en
español.

> Traza: `MOO-208`, alcance (*los mensajes de error de la API pasan a inglés*; *los errores de
> arranque y los logs del motor siguen en español*). **D150**.

#### Scenario: Una tira que no existe, en inglés
- **GIVEN** el motor en marcha sin ninguna tira «luces»
- **WHEN** llega `PUT /api/strips/luces/effect` con `{ "effect": "breathing" }`
- **THEN** la API responde `404` con un mensaje en inglés que nombra la tira «luces»

#### Scenario: Unos valores fuera de rango, en inglés
- **GIVEN** el motor en marcha con la tira «demo» con respiración
- **WHEN** llega `PUT /api/strips/demo/values` con un `period` de 25
- **THEN** la API responde `400` con un mensaje en inglés que nombra la tira, el efecto y `period`

#### Scenario: Un error de arranque sigue en español
- **GIVEN** un fichero de configuración con una tira de efecto `strobe`
- **WHEN** arranca el motor
- **THEN** no arranca, y el error dice en español que `strobe` no es un efecto
