## MODIFIED Requirements

### Requirement: La API se describe en OpenAPI generado de sus esquemas
El motor SHALL servir en `/api/openapi.json` la descripción OpenAPI de su API, generada de los mismos
esquemas con los que valida cada petición. El repositorio MUST guardar esa misma descripción en
`docs/openapi.yaml`, y los tests MUST fallar si las dos no coinciden.

> Traza: *(asumido)*, `docs/arquitectura.md` §1 (*un solo esquema da el tipo, la validación y el OpenAPI*) y la
> especificación de la API (`docs/api.md`). `design.md` de `strip-effect-switch`, decisión 6. La ruta de
> valores: `design.md`, decisión 4.

#### Scenario: El OpenAPI describe la ruta del cambio de efecto (asumido)
- **GIVEN** el motor en marcha
- **WHEN** se pide `/api/openapi.json`
- **THEN** describe `PUT /api/strips/{stripId}/effect`, con su cuerpo y sus respuestas `200`, `400`,
  `404` y `409`

#### Scenario: El OpenAPI describe la ruta de los valores (asumido)
- **GIVEN** el motor en marcha
- **WHEN** se pide `/api/openapi.json`
- **THEN** describe `PUT /api/strips/{stripId}/values`, con su cuerpo, el rango del periodo y sus
  respuestas `200`, `400` y `404`

#### Scenario: El fichero del repositorio está al día (asumido)
- **GIVEN** un cambio en el esquema de la ruta sin regenerar `docs/openapi.yaml`
- **WHEN** se pasan los tests
- **THEN** fallan y dicen cómo regenerarlo
