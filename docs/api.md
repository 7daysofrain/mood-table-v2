# API

La API HTTP recibe los **mandos** del instrumento. El **estado** (las tiras con su efecto activo y sus valores, la intensidad, los frames, la fuente de audio) no se lee por aquí: llega al panel por el WebSocket del visor (D78). La especificación completa es **OpenAPI 3.1**, generada de los mismos esquemas TypeBox con los que el motor valida cada petición: el motor la sirve en `/api/openapi.json`, y [`docs/openapi.yaml`](openapi.yaml) guarda una copia que `pnpm openapi` regenera y que un test compara con el código (D81).

| Método | Ruta | Qué hace |
|---|---|---|
| `PUT` | `/api/strips/{stripId}/effect` | Cambia el efecto de una tira. La tira lo pinta desde el pulso siguiente, con un corte seco y los valores con que dejó ese efecto (los de por defecto la primera vez), y todos los paneles reciben las tiras por el WebSocket. Elegir el efecto que ya tiene no lo reinicia |
| `PUT` | `/api/strips/{stripId}/values` | Cambia los valores de una tira: todos los del efecto activo. La tira pinta con ellos desde el pulso siguiente, sin reiniciar el efecto (la respiración no salta de brillo), y todos los paneles reciben las tiras por el WebSocket (D87) |
| `PUT` | `/api/intensity` | Cambia la intensidad de todas las tiras, un máster de brillo de 0 a 1: cada canal de cada LED vale lo que pinta el efecto por la intensidad, redondeado. Se aplica desde el pulso siguiente y todos los paneles la reciben por el WebSocket. El motor arranca con 1, el máximo, y no la guarda (D101) |

Ejemplo de petición: pasar la tira `demo` a la respiración.

```http
PUT /api/strips/demo/effect
Content-Type: application/json

{ "effect": "breathing" }
```

Respuesta `200`: la tira, con su efecto activo y sus valores: los de por defecto la primera vez que la tira tiene ese efecto, y después los que tenía al salir de él.

```json
{
  "id": "demo",
  "name": "Tira de prueba",
  "ledCount": 60,
  "output": { "type": "virtual" },
  "effect": "breathing",
  "values": { "color": "#FFA957", "period": 4 }
}
```

Ejemplo de petición: que la tira `demo` respire en azul cada 7 s.

```http
PUT /api/strips/demo/values
Content-Type: application/json

{ "color": "#2040FF", "period": 7 }
```

Respuesta `200`: la tira, con sus valores nuevos.

```json
{
  "id": "demo",
  "name": "Tira de prueba",
  "ledCount": 60,
  "output": { "type": "virtual" },
  "effect": "breathing",
  "values": { "color": "#2040FF", "period": 7 }
}
```

Ejemplo de petición: bajar todas las tiras al 40 %.

```http
PUT /api/intensity
Content-Type: application/json

{ "intensity": 0.4 }
```

Respuesta `200`: la intensidad aplicada.

```json
{ "intensity": 0.4 }
```

Todo error `4xx` de una ruta bajo `/api/` responde `{ "message": "…" }` y nada más, con el mensaje en inglés (D150), sin cambiar nada, también los que no son de ninguna ruta (los cuatro últimos de la tabla). Los `5xx` son fallos del motor y no siguen este contrato, como tampoco lo que no es API (el panel, el visor y `/audio`):

| Código | Ruta | Cuándo | Ejemplo de `message` |
|---|---|---|---|
| `400` | `effect` | El cuerpo no es `{ "effect": "<id>" }` o el efecto no existe | "strobe" is not an effect (available: `breathing`, `spectrum`, `scroll`, `energy`) |
| `400` | `values` | El cuerpo no es un objeto JSON, o los valores no cumplen el esquema del efecto activo: falta uno, sobra uno o está fuera de rango (D86). Sin objeto JSON, el mensaje es «the body must be a JSON object with all the values of the active effect» | strip "demo", effect `breathing`: `period` must be <= 20 |
| `400` | `intensity` | El cuerpo no es `{ "intensity": <número de 0 a 1> }`: falta, sobra un campo, no es un número o está fuera de rango | the body must be a JSON object with the `intensity` field, a number from 0 to 1, and no other |
| `404` | `effect` y `values` | La tira no existe | strip "luces" does not exist |
| `409` | `effect` | El efecto es reactivo y el instrumento no tiene fuente de audio (D80) | strip "demo", effect `energy`: needs an audio source |
| `404` | Cualquiera bajo `/api/` | La ruta no existe, con ese método | the API has no route PUT /api/strips |
| `415` | Todas | El cuerpo no es JSON (`Content-Type` distinto de `application/json`) | the body must be JSON (Content-Type: application/json) |
| `413` | Todas | El cuerpo pasa de 1 MiB | the body is larger than 1 MiB |
| `400` | Cualquiera bajo `/api/` | La URL está mal codificada (`%zz`), o el cuerpo de una ruta que no existe no es JSON | the URL is not valid · the body is not valid JSON |

**Estado y frames del visor (WebSocket).** Lo que el motor cuenta al panel (los frames, la fuente de audio y su nivel, las tiras con su efecto activo y sus valores, la intensidad) no va por la API HTTP, sino por un WebSocket con mensajes binarios. Su formato, byte a byte, está en [`docs/instructions/viewer-protocol.md`](instructions/viewer-protocol.md).
