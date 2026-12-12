# Tasks

> **Organización:**
> - Dos tareas de Linear, cada una con su sección y su PR contra `main`, en este orden: la 2 mide el
>   fichero con o sin la descripción según cómo acabe la 1.
> - La sección 1 se implementa en la rama de la historia, que ya lleva este change. La sección 2 va en
>   una rama propia que sale de `main` después de integrar la 1.
> - Cada paso es un commit con `Refs MOO-217` o `Refs MOO-218`, y cada PR lleva `Fixes` con su tarea.
> - Los pasos marcados **(test en rojo)** dejan a propósito tests que fallan, y el paso siguiente los
>   pone en verde.
> - **Puerta de la medición** (`design.md` decisión 4): la medición va después de la implementación de
>   su sección, porque mide el código cableado. Si no pasa, se revierten los commits de código de la
>   sección (`git revert`), se saltan sus pasos de documentación y prueba a mano, y la PR se integra
>   solo con el resultado: `design.md` («Resultado de la medición»), la D# marcada *Obsoleta* con el
>   motivo y su parte del delta de la spec quitada. Así el change llega a `main` igual.
> - Antes de dar una sección por terminada: `pnpm lint`, `pnpm typecheck`, `pnpm test` y
>   `pnpm test:e2e` en verde.
> - Las PR de prueba de las pruebas a mano no llevan `Refs MOO-n` ni `Fixes`, y se cierran sin
>   integrar y sin rama.
>
> **Hecho antes de empezar (12-dic):** el mantenedor ha creado un token de SonarCloud de solo lectura
> para el babysitter, en el `.env` del checkout principal (`design.md`, *Migration Plan*).

## 1. MOO-217 · infra

- [x] 1.1 D139 en `docs/idea-mood-table.md` §10: la descripción de la regla, de SonarCloud con un token
  propio y de solo lectura del babysitter; matiza D114 y D117 (`design.md` decisiones 1 y 2).
  Verificar: cita este change y `MOO-198`, y es el siguiente número libre.
- [x] 1.2 **(test en rojo)** La descripción de una regla, en `adapters/sonar-rules.test.ts` (nuevo),
  con las respuestas de `api/rules/show` de S9382, S5332 y S7044 grabadas como fixtures:
  - pide `api/rules/show` con la regla, la organización y `Authorization: Bearer`;
  - da la introducción, la causa y los párrafos de «Exceptions» de cualquier sección, en ese orden y en
    texto plano: sin etiquetas, con las entidades resueltas y los espacios colapsados (en S5332, el
    párrafo de excepciones de la variante de AWS Kinesis, y nada del código de ejemplo);
  - una regla sin esas secciones da `null`;
  - dos incidencias de la misma regla hacen una sola petición, también si la regla no tiene
    descripción;
  - un 401, un 5xx o un fallo de red dan `null`, se dejan en el log y no se guardan: la petición
    siguiente vuelve a pedirla;
  - sin `SONAR_TOKEN`, da `null` sin pedir nada.
- [x] 1.3 El módulo `adapters/sonar-rules.ts`. Todavía no lo usa nadie.
  Verificar: los tests de 1.2 en verde; `pnpm lint` y `pnpm typecheck` en verde.
- [x] 1.4 **(test en rojo)** La descripción en el triaje:
  - **`adapters/findings.test.ts`:** cada incidencia lleva la descripción de su regla, o `null` si no
    llega; las demás fuentes no cambian.
  - **`adapters/decision-model.test.ts`:** el `state` de una incidencia lleva `rule_description`
    cuando la hay, y no la lleva cuando es `null`; la instrucción y los criterios de `rule` no cambian.
  - **`adapters/config.test.ts`:** `SONAR_TOKEN` opcional, `SONAR_ORGANIZATION` (`7daysofrain`) y
    `SONAR_URL` (`https://sonarcloud.io`) por defecto.
  - **`core/graph.test.ts`:** una incidencia sin descripción llega al modelo falso y sale con su clase,
    no *exige criterio*; su hallazgo, en el estado del hilo, tiene `ruleDescription: null`.
- [x] 1.5 La implementación: `ruleDescription` en el hallazgo `sonarIssue` (`core/triage.ts`);
  `findings.ts` con `sonar-rules.ts`; `decision-model.ts`; la configuración en `config.ts` y
  `.env.example`; el montaje en `main.ts` y `studio.ts` (en Studio, una descripción falsa).
  Verificar: los tests de 1.4 en verde, y todos los demás; `pnpm lint` y `pnpm typecheck` en verde.
- [x] 1.6 **Medición V0 frente a V1** (`design.md` decisión 4): un script en `.spikes/moo-198/` que
  parte de `.spikes/moo-76/sonar.ts` (commit `34604d1`) y monta las 32 filas con `findings` y
  `createDecisionModel` de la rama: V0 sin `SONAR_TOKEN` (como en `main`) y V1 con él; 3 pasadas por
  variante contra Clef. Las filas y los resultados (por fila: la p de cada pasada y la clase; por
  variante: cuántas en *exige criterio* y los errores con confianza; tokens y coste, también el de las
  11 de la #209 como un push) van a `design.md`, en una sección «Resultado de la medición», y el script
  a un commit propio.
  Verificar: la puerta de `design.md` decisión 4. Si no pasa, ver *Puerta de la medición* arriba.
- [x] 1.7 Documentación, con el resultado de 1.6 en D139:
  - `docs/arquitectura.md`: §2 «PR Babysitter» (el módulo nuevo del adaptador de los hallazgos y lo que
    recibe el modelo por incidencia), §4 «PR Babysitter» (`SONAR_TOKEN`, `SONAR_ORGANIZATION` y
    `SONAR_URL`) y §5 «En el PR Babysitter» (el token nuevo, de solo lectura, y que la descripción de la
    regla sale de SonarCloud).

  Verificar: los documentos no contradicen la spec.
- [x] 1.8 Prueba a mano, con el babysitter en local, `SONAR_TOKEN` en el `.env` y LangSmith, contra una
  PR de prueba contra `main` con una incidencia nueva de SonarQube (p. ej., un ternario anidado):
  - el resumen del push trae la incidencia con su clase;
  - en LangSmith, el hilo de la PR tiene la rama `preguntarModelo` de la incidencia, con la descripción
    de la regla en la entrada del modelo; se anota el camino de nodos y el *snapshot* que la decide;
  - sin `SONAR_TOKEN`, con otro push a la misma PR, la incidencia se tría igual y su hallazgo, en el
    estado de `reunirTriaje`, tiene `ruleDescription: null`.

  Cerrar la PR sin integrar. Verificar: lo visto queda anotado en la PR de la tarea, con la URL de las
  trazas.
- [x] 1.9 Borrar `.spikes/moo-198/` antes de integrar; la PR enlaza el commit de 1.6.
  Verificar: `git ls-files .spikes/moo-198` no da nada.

## 2. MOO-218 · infra

> **Cerrada por la puerta de la medición (12-dic), sin código:** antes de implementar, una prueba previa
> de V3 con un apaño en el script de 1.6 (commit `ecc6d07` de la PR #247) no mejoró el triaje
> (`design.md`, «Resultado de la medición»). El usuario decidió cerrarla con ese resultado: no hay
> commits de código que revertir, y los pasos de código, documentación y prueba a mano se saltan.

- [x] 2.1 *(con el resultado de la prueba previa de V3: D140 nace* Obsoleta*)* D140 en `docs/idea-mood-table.md` §10: el fichero entero de cada incidencia, con un límite de
  seguridad de 100 KB y, por encima, la cabecera y la ventana; matiza D118 (`design.md` decisión 3).
  Verificar: cita este change y `MOO-198`.
- [x] 2.2 *(saltado: sin código)* **(test en rojo)** El código de una incidencia, en `adapters/sonar-issues.test.ts`:
  - un fichero de hasta 100 KB va entero, numerado y con `>>` en la línea de la incidencia, y con
    `codeScope: 'file'`; una incidencia del fichero entero, sin marca;
  - uno de más de 100 KB da la cabecera (las primeras líneas de comentario o en blanco) y debajo la
    ventana de 25 antes a 15 después, con `codeScope: 'window'`; sin cabecera, solo la ventana;
  - una línea fuera del fichero, o un fichero que no llega, siguen dando `code: null`;
  - `around` no cambia: el código del último push de un comentario del revisor sigue siendo la ventana.
- [x] 2.3 *(saltado: sin código)* La función nueva en `adapters/sonar-issues.ts`. Todavía no la usa nadie.
  Verificar: los tests de 2.2 en verde; `pnpm lint` y `pnpm typecheck` en verde.
- [x] 2.4 *(saltado: sin código)* **(test en rojo)** El código en el triaje:
  - **`adapters/findings.test.ts`:** cada incidencia lleva el código de la función nueva y su
    `codeScope`.
  - **`core/graph.test.ts`:** una incidencia en un fichero de más de 100 KB llega al modelo falso y sale
    con su clase, no *exige criterio*; su hallazgo tiene `codeScope: 'window'`.
- [x] 2.5 *(saltado: sin código)* La implementación: `codeScope` en el hallazgo `sonarIssue` (`core/triage.ts`) y `findings.ts`
  con la función nueva. El límite, una constante del adaptador.
  Verificar: los tests de 2.4 en verde, y todos los demás; `pnpm lint` y `pnpm typecheck` en verde.
- [x] 2.6 *(hecho como prueba previa de V3, una pasada y sin V2: las pasadas de 1.6 salieron idénticas)* **Medición V2 frente a V3** (y frente a la variante integrada en la sección 1): el script de
  1.6, recuperado de su commit, con el límite a 0 para V2 (siempre cabecera y ventana) y a 100 KB para
  V3. Los resultados, a «Resultado de la medición» de `design.md`, y el script a un commit propio.
  Verificar: la puerta de `design.md` decisión 4. Si gana V2, el límite se queda en 0 y la spec,
  `design.md` decisión 3 y D140 se corrigen antes de seguir. Si no pasa ninguna, ver *Puerta de la
  medición* arriba.
- [x] 2.7 *(saltado: no cambia la ventana)* Documentación, con el resultado de 2.6 en D140:
  - `docs/umbrales-para-specs.md`: el límite de 100 KB en lugar de la ventana de 25 antes y 15 después,
    con su fuente;
  - `docs/arquitectura.md` §2 «PR Babysitter», si describe la ventana.

  Verificar: los documentos no contradicen la spec.
- [x] 2.8 *(saltado: sin código)* Prueba a mano, con el babysitter en local y LangSmith, contra una PR de prueba contra `main`
  con una incidencia nueva de SonarQube en un fichero cuyo porqué está lejos de la línea (p. ej., un
  `await` en un bucle con el comentario en la cabecera):
  - el resumen del push trae la incidencia con su clase;
  - en LangSmith, la entrada del modelo de su rama `preguntarModelo` lleva el fichero entero, con
    `>>` en su línea, y el hallazgo `codeScope: 'file'`; se anota el camino de nodos y el *snapshot*
    que la decide.

  Cerrar la PR sin integrar. Verificar: lo visto queda anotado en la PR de la tarea, con la URL de la
  traza.
- [x] 2.9 *(no hay `.spikes/moo-198/` en esta rama)* Borrar `.spikes/moo-198/` antes de integrar; la PR enlaza el commit de 2.6.
  Verificar: `git ls-files .spikes/moo-198` no da nada.

## Workflow follow-up

- Si `MOO-217` pasa la puerta: el mantenedor pone `SONAR_TOKEN` en el `.env` del contenedor de casa y
  lo recrea desde `main`. Tras `MOO-218`, recrearlo otra vez.
- Con las dos tareas cerradas: `/opsx:verify` y `/opsx:archive` en una rama `…-archivar-change`.
- Al cerrar la historia, `MOO-197` deja de estar bloqueada, mejore o no el triaje.
