# Tasks

> **Organización:**
> - Tres tareas de Linear, cada una con su sección y su PR contra `main`, en este orden:
>   - la 2 sube los arreglos con la identidad de la 1;
>   - la 3 pone los límites al flujo de la 2.
> - La sección 4 (`MOO-199`) salió al verificar el change, con las tres integradas: el coste del
>   arreglo no llegaba a la traza del push.
> - La sección 1 se implementa en la rama de la historia, que ya lleva este change. Las secciones 2 y 3
>   van cada una en una rama propia que sale de `main` después de integrar la anterior.
> - Cada paso es un commit con `Refs MOO-192`, `Refs MOO-193`, `Refs MOO-194` o `Refs MOO-199`, y cada PR lleva
>   `Fixes` con su tarea.
> - Los pasos marcados **(test en rojo)** dejan a propósito tests que fallan, y el paso siguiente los
>   pone en verde.
> - Antes de dar una sección por terminada: `pnpm lint`, `pnpm typecheck`, `pnpm test` y
>   `pnpm test:e2e` en verde.
> - Las PR de prueba de las pruebas a mano no llevan `Refs MOO-n` ni `Fixes`, y se cierran sin
>   integrar y sin rama.

## 1. MOO-192 · infra

- [x] 1.1 Las decisiones y el documento de la épica:
  - **`docs/idea-mood-table.md` §10:** D127 a D131 (`design.md` decisiones 1 a 5), y notas en D64, D71
    y D124 de que las matizan. D124 no se borra ni se renumera.
  - **`docs/pr-babysitter.md`:**
    - BE10 reescrita: `e2e` lo pasa la CI;
    - BQ7, resuelta con D128;
    - BQ3, que pasa a `MOO-191`;
    - BQ5, con los números asumidos de este change;
    - en el glosario, *modo ensayo* tachado y marcado como obsoleto, y *arreglador* (`fixer`) nuevo.

  Verificar: los enlaces llevan a su sitio; `pnpm lint` en verde.
- [x] 1.2 La identidad (`design.md` decisión 2):
  - **El mantenedor** crea la GitHub App del PR Babysitter con *Contents* y *Pull requests* en
    escritura y *Metadata* en lectura, la instala solo en `mood-table-v2` y guarda su clave privada.
  - **El *ruleset* nuevo sobre `main`,** «solo el mantenedor integra», con *Restrict updates* y el
    rol de administrador en modo `exempt`. Se crea por la API, con permiso del mantenedor.

  Verificar: `gh api repos/7daysofrain/mood-table-v2/rulesets` lista los dos *rulesets*, y el nuevo
  con su regla y su *bypass*.
- [x] 1.3 **(test en rojo)** Subir a la rama de una PR con la App (`src/fixer/push.test.ts`):
  - se pide el token de instalación con un JWT firmado con la clave privada (`fetch` falso);
  - el push es normal, sin forzar, a la rama de la PR, sobre un repo *bare* local;
  - si la rama ha avanzado, el push se rechaza y se informa como «la rama ha cambiado».
- [x] 1.4 `src/fixer/push.ts` y `src/fixer/github-app.ts`: el token de instalación y el push. Hacen la
  E/S de red y de git y se excluyen de la cobertura como los `*.hardware.ts`; la parte pura (el JWT,
  la URL con el token) se prueba.

  Verificar: los tests de 1.3 en verde; `pnpm lint`, `pnpm typecheck` y `pnpm test` en verde.
- [x] 1.5 Documentación:
  - README §2.4 (*PR Babysitter*): la App y el *ruleset* al desplegar;
  - README §2.5 (*En el PR Babysitter*): la tercera identidad, sus permisos y lo que no puede hacer;
  - `.env.example` del *fixer* (nombres sin valores);
  - `prompts.md`: la entrada de la historia (refinamiento, exploración, verificación de BQ7).
- [x] 1.6 **Prueba a mano** (sin commit), con un script de un solo uso que usa `src/fixer/push.ts`:
  - en una PR de prueba, la App sube un commit a su rama;
  - la CI se lanza sobre ese push;
  - la App intenta integrarla por la API, y GitHub responde 405;
  - el mantenedor la puede integrar con el botón (sin hacerlo: se cierra sin integrar).

  Verificar: los cuatro puntos, con los enlaces en la descripción de la PR de la tarea.

## 2. MOO-193 · infra

- [x] 2.1 **(test en rojo)** `decide()` elige arreglar (`core/decision.test.ts`, `design.md`
  decisión 11):
  - `fix` en la ronda final con un hallazgo *real* arreglable;
  - `publish` sin hallazgos reales, con solo una relanzable que ha fallado dos veces, sin tope de
    gasto o con `FIX_ENABLED=false`, cada uno con su regla (tabla de la decisión 11).
- [x] 2.2 La acción `fix` y sus reglas en `core/decision.ts`.

  Verificar: los tests de 2.1 y los que ya había en verde.
- [x] 2.3 **(test en rojo)** El arreglo en el grafo (`core/graph.test.ts`, un `describe` por requisito
  de `pr-fix` y por cada requisito cambiado de `pr-tracking` y `pr-triage`, con un `Fixer` falso):
  - un hallazgo real: `decidir` da `fix`, se publica el resumen, `pedirArreglo` pide un trabajo con
    ese hallazgo y su contexto, y el hilo espera en `esperarArreglo` sin avisar;
  - el arreglo subido: el hilo termina sin aviso del estado final; el push nuevo lo vuelve a empezar
    el *driver*;
  - un hallazgo que no se sube: `avisarArreglo` con el hallazgo y su motivo;
  - un real y uno que exige criterio: se pide el real y se avisa del otro;
  - una relanzable que ha fallado dos veces: no se pide, se avisa;
  - el trabajo `failed`: aviso del estado final «necesita intervención» con el motivo;
  - pedir dos veces el mismo push no crea dos trabajos;
  - con un push viejo o una PR detenida, el *driver* se salta `pedirArreglo` (`core/driver.test.ts`).
- [x] 2.4 El puerto `Fixer` (`core/ports.ts`), los tipos del arreglo (`core/fix.ts`), los nodos
  `pedirArreglo`, `esperarArreglo` y `avisarArreglo` (`core/graph.ts`), el *fixer* y sus opciones a
  través del *driver* (`core/driver.ts`) y los avisos nuevos (`core/notice.ts`, `core/tracking.ts`).
  Al implementar (`design.md` decisión 3): el estado del trabajo lo pregunta `esperarArreglo`, no va en
  la foto, y el *fixer* es opcional, así que `src/studio.ts` no cambia. Después, al documentar (27-nov,
  decidido por el usuario): la cabecera del resumen del triaje decía «modo sombra: no arregla», que
  deja de ser verdad con el arreglo; ahora dice «pide el arreglo de los hallazgos reales» o «no arregla
  este push» (`core/triage-summary.ts`).

  Verificar: los tests de 2.3 en verde; `pnpm lint`, `pnpm typecheck` y `pnpm test` en verde.
- [x] 2.5 **(test en rojo)** El servicio *fixer* (`src/fixer/*.test.ts`, con un agente falso y un repo
  *bare* local):
  - `POST /jobs` encola un trabajo, y repetirlo con la misma PR y el mismo SHA no crea otro;
    `GET /jobs/:pr/:sha` da su estado; los cuerpos se validan con zod;
  - un trabajo a la vez, en orden de llegada;
  - por cada hallazgo, en el orden de la decisión 6: el agente, luego `lint`, `typecheck` y `test`, y
    un commit con su *trailer* `Babysitter-Fix`. Si no pasan, se deshacen sus cambios, queda en
    `unfixed` con el motivo y se sigue con el siguiente;
  - un solo push al final; sin ningún commit, no hay push;
  - el coste de cada `query()` se guarda, y `status` da lo gastado por la PR;
  - el trabajo se corta al pasar del tope que queda.
- [x] 2.6 El servicio en `src/fixer/`:
  - la cola en `node:sqlite`;
  - las rutas HTTP;
  - el bucle del trabajo;
  - las comprobaciones con `pnpm`;
  - el agente con el Claude Agent SDK, en un adaptador fino (`src/fixer/agent.ts`) con un falso en los
    tests: `cwd`, `settingSources: ["project"]`, `allowedTools` limitado, tope de turnos y Sonnet por
    defecto;
  - la raíz de composición `src/fixer/main.ts`.

  Las fronteras: `src/core` no importa nada de `src/fixer/`, y el lint lo comprueba
  (`specs/module-boundaries`).

  Al implementar (`design.md` decisión 4, «Implementado así»): `src/fixer/` importa de `src/core` el
  contrato (`fixJobSchema`, `fixStatusSchema`), como los adaptadores; hay una tercera ruta para lo
  gastado; la rama se lee de GitHub; los *trailers* de hilos e incidencias van con su fichero y línea;
  lo ya arreglado se sube aunque se agote el tope; y un arreglo con un secreto del *fixer* en su diff no
  se sube.

  Verificar: los tests de 2.5 en verde; `pnpm lint`, `pnpm typecheck` y `pnpm test` en verde.
- [x] 2.7 El cableado:
  - **el cliente HTTP del puerto,** `adapters/fixer-client.ts`, con su test contra un servidor falso;
  - **`main.ts`,** que lo conecta;
  - **la configuración:** `FIX_ENABLED`, `FIX_BUDGET_USD`, `FIXER_URL` y el modelo, con valor por
    defecto;
  - **el despliegue:** el servicio `fixer` en `compose.yaml` (sin puertos al *host*, con su volumen y
    su `.env`), y su *target* en el `Dockerfile`.

  Verificar: `docker compose build` y `docker compose up -d` levantan los dos servicios, y el
  babysitter llega al *fixer* por la red interna. `pnpm lint`, `pnpm typecheck` y `pnpm test` en
  verde.

  Al implementar: `FIXER_URL` lo pone el compose, y sin él el sistema no arregla; el modelo va en el
  `fixer.env` (`FIXER_MODEL`), no en el del babysitter; la clave de la App es un secreto del compose,
  `~/.config/pr-babysitter/app-private-key.pem`. Verificado el 27-nov en un proyecto de compose aparte,
  sin tocar el contenedor de `main`: las dos imágenes se construyen, el *fixer* arranca sin puertos al
  *host*, lee la clave y responde al babysitter en `http://fixer:8080`.
- [x] 2.8 Documentación:
  - README §2.2 (*PR Babysitter*): el *fixer*, el puerto y el camino nuevo del grafo, con el diagrama;
  - README §2.4: el servicio `fixer`, su `.env` y la clave de Anthropic;
  - README §2.5: qué sale hacia Anthropic y qué secretos ve el *fixer*;
  - `packages/pr-babysitter/README.md`: el arreglador ya funciona;
  - `docs/umbrales-para-specs.md`: el tope de 2 $ *(asumido)*;
  - `prompts.md`, si la sección 1 dejó algo por contar.
- [x] 2.9 **Prueba a mano** (sin commit), con el sistema en marcha:
  - una PR de prueba con un error de `lint` y un comentario de Codex que se arregla en una línea;
  - una con un hallazgo real y otro que exige criterio;
  - la PR de Dependabot que esté abierta.

  Verificar:
  - en la primera, un push del sistema con dos commits, cada uno con su *trailer*, a nombre de la App;
    la CI se lanza; no hay aviso del estado final del primer push, y sí del push del arreglo;
  - en la segunda, el arreglo del real y un aviso con el que exige criterio;
  - en la de Dependabot, ningún commit del sistema (no la sigue);
  - en LangSmith, el camino de nodos de cada hilo (`decidir` → `publicarResumen` → `pedirArreglo` →
    `esperarArreglo`), la decisión con su regla y la foto que lo decidió;
  - en el log del *fixer*, el coste de cada trabajo, para el tope y el de turnos.

  Los enlaces y los costes, en la descripción de la PR de la tarea.

  Al implementar (27 y 28-nov, PR #211, #212 y #213, cerradas sin integrar): pasa, con tres desvíos.
  - **Memoria del lint.** En el contenedor, `pnpm lint` se quedaba sin memoria y ningún arreglo pasaba.
    Se arregla con `NODE_OPTIONS=--max-old-space-size=4096` en el servicio `fixer`.
  - **Alcance del arreglo.** En la segunda prueba, el agente arregló también el fallo que exigía
    criterio, dentro del commit del `lint`. Ahora el mensaje le dice que cambie solo lo que pide su
    hallazgo. La prueba repetida (#213) solo toca el `lint`.
  - **Hallazgos ya arreglados.** Una incidencia de SonarQube que otro commit del mismo push ya había
    arreglado se avisa como «el agente no ha podido arreglarlo»: capturado en MOO-195.

  El aviso final de las tres pide intervención porque el comentario del revisor sigue sin resolver en
  un push anterior. Es lo esperado: resolver los hilos es MOO-78.

  Tras la prueba, Codex señaló en la #209 dos condiciones de carrera reales, ya arregladas (`design.md`
  decisiones 3 y 8): el aviso de lo no arreglado se podía perder, y un trabajo encolado podía pasar del
  tope de la PR.

## 3. MOO-194 · infra

- [x] 3.1 **(test en rojo)** Las vueltas (`design.md` decisión 7):
  - **`core/decision.test.ts`:** `publish` con N push de la App desde el último commit ajeno, y con la
    misma comprobación en los *trailers* de los dos últimos push de la App y fallando otra vez; `fix`
    tras un push del mantenedor;
  - **`adapters/fix-rounds.test.ts`:** de una lista de commits (fixture), cuántos push de la App hay
    desde el último commit ajeno y qué comprobaciones arreglaron los dos últimos.
- [x] 3.2 El puerto `FixRounds` (`core/ports.ts`), su adaptador con el PAT (`adapters/fix-rounds.ts`),
  las reglas en `decide()` y `FIX_MAX_ROUNDS` en la configuración.

  Verificar: los tests de 3.1 en verde; `pnpm lint`, `pnpm typecheck` y `pnpm test` en verde.

  Al implementar: de los commits no se sabe qué push trajo cada uno, y dos push del sistema pueden ir
  seguidos. Cada commit del *fixer* lleva otro *trailer*, `Babysitter-Push: <SHA del trabajo>`, y el
  adaptador agrupa por él. Un commit del sistema sin ese *trailer* (anterior a este cambio) cuenta como
  un push. Las reglas nuevas son `fixRoundsSpent` y `sameCheckTwice`, con su motivo en el aviso final.
  Si GitHub no da los commits, se decide como si no hubiera vueltas: el tope de gasto sigue acotando.
  El login de la App es configurable (`FIX_APP_LOGIN`).
- [x] 3.3 **(test en rojo)** La PR que cambia y el reinicio (`src/fixer/*.test.ts`, decisiones 6 y 9):
  - antes del push, con la PR cerrada, con la etiqueta `babysitter:stop` o con la cabeza en otro SHA,
    no se sube nada y el trabajo acaba como obsoleto;
  - al arrancar, un trabajo `running` en su primer intento se vuelve a empezar, y en el segundo queda
    `interrupted`;
  - con la cabeza cambiada, queda obsoleto sin reintentar;
  - en `core/graph.test.ts`: `interrupted` da el aviso del estado final con el motivo, y obsoleto
    termina sin aviso.
- [x] 3.4 La comprobación antes del push y el arranque del *fixer* (`src/fixer/`).

  Verificar: los tests de 3.3 en verde; `pnpm lint`, `pnpm typecheck` y `pnpm test` en verde.

  Al implementar: los tests del grafo van en `core/graph-fix.test.ts`, con los demás del arreglo, y
  pasaban ya: `interrupted` iba al aviso final desde la sección 2. Un trabajo obsoleto con la misma
  cabeza en la foto no termina el hilo: la foto puede ir por detrás de GitHub, así que sigue esperando
  sin aviso hasta ver el push nuevo, y una PR cerrada o detenida la termina el *driver*, como siempre. Si
  al arrancar no se puede leer la PR, el trabajo se queda en marcha y lo dice el log; el babysitter avisa
  al pasar su tiempo máximo.
- [x] 3.5 Documentación: `docs/umbrales-para-specs.md` (N = 3, *asumido*), README §2.2 (los límites)
  y `prompts.md`.
- [x] 3.6 **Prueba a mano** (sin commit), con el sistema en marcha:
  - con `FIX_MAX_ROUNDS=1`, una PR de prueba cuyo arreglo deja otro hallazgo real: tras el primer
    arreglo, aviso con el motivo de las vueltas;
  - un push del mantenedor mientras el *fixer* arregla: no se sube nada, y el push se sigue;
  - la etiqueta `babysitter:stop` mientras arregla: no se sube nada;
  - `docker compose restart fixer` a mitad de un trabajo: se reintenta y se sube, sin aviso.

  Verificar: los cuatro puntos y, en LangSmith, el camino de nodos y la decisión con su regla de cada
  hilo. Los enlaces, en la descripción de la PR de la tarea.

  Al implementar (28-nov, PR #218 a #221, cerradas sin integrar): pasan los cuatro.
  - **Push del mantenedor** (#218): el trabajo acabó obsoleto antes del push y el push nuevo se trió y
    se arregló.
  - **Reinicio a mitad** (#218): el trabajo se retomó con el tope rebajado por lo gastado, se subió y no
    hubo aviso del reinicio.
  - **`babysitter:stop`** (#219): obsoleto, sin push, con el aviso de que se detiene.
  - **Las vueltas** (#221): un arreglo que deja otro hallazgo real no salió de forma natural en la #220.
    La #221 lo simula con un commit con autor de la App y sus *trailers*. `decidir` publicó con
    `fixRoundsSpent` y el aviso dio el motivo, que decía «1 arreglos»: corregida la concordancia.

## 4. MOO-199 · infra

- [x] 4.1 **(test en rojo)** El coste del arreglo en la traza (`design.md` decisión 8, escenario *El
  coste queda registrado* de `pr-fix`):
  - en `src/fixer/store.test.ts`, el coste de un trabajo es la suma de sus `query()`, también entre
    sus dos intentos, sin contar los de otro push de la misma PR;
  - en `src/fixer/server.test.ts`, `GET /jobs/:pr/:sha/cost` da el coste del trabajo y lo gastado por
    la PR;
  - en `adapters/fixer-client.test.ts`, `Fixer.cost` lee esa ruta y la valida;
  - en `core/graph-fix.test.ts`, cuando el trabajo acaba (subido, fallido, interrumpido u obsoleto),
    `esperarArreglo` deja en el estado del arreglo su coste y lo gastado por la PR, una sola vez; si el
    *fixer* no lo da, el hilo sigue igual y lo dice el log.
- [x] 4.2 La ruta, el puerto `Fixer.cost` (`core/ports.ts`, `core/fix.ts`), su adaptador y
  `esperarArreglo`.

  Verificar: los tests de 4.1 en verde; `pnpm lint`, `pnpm typecheck` y `pnpm test` en verde.
- [x] 4.3 Documentación: `design.md` decisión 8 y el boceto del puerto (decisión 3), la fila *Fixer*
  del README §2.2 y `prompts.md`.
- [x] 4.4 **Prueba a mano** (sin commit), con el sistema en marcha desde esta rama: una PR de prueba
  con un hallazgo real. Verificar en LangSmith que la salida de `esperarArreglo` da el coste del
  arreglo y lo gastado por la PR, y que coinciden con el log del *fixer*.

  Al implementar (28-nov, PR #223, cerrada sin integrar): pasa. Con el trabajo en marcha, `fix.cost`
  no está; en la vuelta en que `esperarArreglo` lo ve subido, la traza da `pushUsd` y
  `pullRequestUsd` de 0,1123 $, lo mismo que el log del *fixer* (0,0767 $ del `lint` y 0,0355 $ de la
  incidencia S1854, que ya arreglaba el commit del `lint`).

## Workflow follow-up

- Con la última PR integrada: `/opsx:verify` y `/opsx:archive`, en una rama `…-archivar-change` que
  sale de `main`, con `Refs MOO-77`.
- Antes de archivar, comprobar en Linear que `MOO-192`, `MOO-193`, `MOO-194` y `MOO-199` están en *Done*.
- Reconstruir el contenedor desde `main` tras cada PR integrada (*dogfooding*).
