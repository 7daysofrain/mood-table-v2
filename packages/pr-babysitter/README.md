# PR Babysitter

Conduce cada PR desde que se abre hasta dejarla **lista para integrar**: espera a las comprobaciones,
pide la revisión, tría cada hallazgo, arregla lo que es real y pregunta al mantenedor solo lo que exige
criterio. **El merge siempre es del mantenedor.**

## Por qué existe

El producto es la Mood Table. Pero construirla con IA, una tarea por PR, hizo que el cuello de botella fuera
**vigilar cada PR**: esperar las comprobaciones, pedir la revisión de Codex, leer cada hallazgo y decidir qué
hacer con él. Casi todas esas vueltas solo piden atención, no criterio. De ahí salió el PR Babysitter, que
avisa al mantenedor solo cuando hace falta criterio. Dónde encaja en el proceso, en
[`docs/como-se-construye.md`](../../docs/como-se-construye.md).

El qué y el porqué están en [`docs/pr-babysitter.md`](../../docs/pr-babysitter.md) (documento `PB`:
expectativas, política de escalado, glosario). Las decisiones técnicas, en
[`docs/idea-mood-table.md`](../../docs/idea-mood-table.md) §10, de D63 en adelante. Este README cuenta
por qué existe, cómo encajan las piezas y qué tiene de particular.

## Quién habla con quién

![Arquitectura: GitHub, el compose con driver, grafo, triador y arreglador, Linear y el mantenedor](docs/arquitectura.svg)

- **GitHub** es la fuente de verdad. El sistema lo consulta por polling y no abre nada hacia dentro.
- **Driver:** en cada vuelta lee las PR abiertas, saca una foto de cada una y reanuda su hilo del grafo.
- **Grafo de LangGraph:** un hilo por PR, con estado entre pushes y pausas con `interrupt()`.
- **Triador:** clasifica cada hallazgo con un modelo de decisión (Clef) y reglas en código.
- **Arreglador (*fixer*):** otro servicio del mismo compose, al que el grafo pide el arreglo por HTTP
  interno y no espera bloqueado. Arregla los hallazgos reales con un agente del Claude Agent SDK (las
  comprobaciones que fallan, juntas) y los sube a la rama de la PR con la GitHub App del PR Babysitter,
  que no puede integrar. Con esa App el sistema también publica el resumen del triaje y relanza: solo
  la petición de revisión sale con el token del mantenedor, porque Codex no atiende a una App (D136).
- **Linear:** avisa al mantenedor y recoge su respuesta cuando escala.

En el código, `src/core` tiene el grafo, el driver y el triaje sin E/S; `src/adapters`, las
integraciones (GitHub, Linear, modelo de decisión, el cliente del *fixer*), y `src/main.ts` los une.
`src/fixer` es el *fixer*, con su propia raíz de composición (`src/fixer/main.ts`); de `src/core` solo
toma el contrato del trabajo, y `src/core` no sabe nada de él. `src/github-app` saca el token de la
App, y lo importan los adaptadores y el *fixer*.

## Qué pasa con cada push

![Bucle de cada push: esperar comprobaciones, pedir revisión, esperar al revisor, triar, arreglar, contestar o escalar, publicar y volver a empezar](docs/bucle.svg)

Cada push recorre el grafo hasta un estado final. Si el arreglador publica, hay un push nuevo y el bucle
vuelve a empezar, hasta que la PR queda lista o hace falta el mantenedor. Qué hace cada nodo lo fijan las
specs [`pr-tracking`](../../openspec/specs/pr-tracking/spec.md) y
[`pr-triage`](../../openspec/specs/pr-triage/spec.md).

> A 27-nov-2026 funcionan el seguimiento, la petición de revisión, el relanzamiento, el triaje y el
> arreglo de los hallazgos reales (BH3, `MOO-77`). Faltan contestar y resolver los hilos (`MOO-78`), los
> límites de vueltas y el reintento del arreglo (`MOO-194`), y escalar (BH4).

## Qué tiene de particular

- **Arquitectura:** el mismo patrón hexagonal que el motor, en un paquete que no importa nada del producto
  (D72), y un grafo de LangGraph.js con un hilo por PR que sobrevive entre pushes. El triaje reparte los
  hallazgos en paralelo, uno por rama (*fan-out*, D115).
- **IA dentro del sistema:** el triaje no usa un LLM. Pregunta a un **modelo de decisión** (Clef en Ollama,
  D90), que contesta con una probabilidad, con un umbral medido (D124), un tope de gasto por PR, un
  presupuesto mensual y trazas en LangSmith. El arreglo sí usa un agente de código (el Claude Agent SDK,
  D130), uno por hallazgo y con herramientas limitadas; arreglar o no, las comprobaciones, los commits y el
  push los decide y los hace código determinista.
- **IA en el proceso:** se construye con la misma vía de la Mood Table (épica, historias, OpenSpec, una tarea
  por PR), y vigila sus propias PR (*dogfooding*).

Su diseño y su despliegue, junto al del instrumento, en
[`docs/arquitectura.md`](../../docs/arquitectura.md) §2 y §4.

## A futuro

La intención es **independizarlo** en un proyecto propio, generalizado para cualquier repositorio, cuando
funcione como se espera aquí. Por eso ya vive aislado del producto
([`docs/pr-babysitter.md`](../../docs/pr-babysitter.md) §5.2).
