# Notas del spike MOO-191 · PR de Dependabot

Notas de trabajo: se borran al cerrar el spike y el veredicto queda en `docs/spikes/` (`/close-spike`).

## P1 · ¿Qué hace Dependabot cuando otra cuenta sube un commit a su PR?

**Lo que dice la documentación de GitHub** (consultada el 28-nov-2026):

- [Managing pull requests for dependency updates](https://docs.github.com/en/code-security/dependabot/working-with-dependabot/managing-pull-requests-for-dependency-updates),
  sección *Allowing Dependabot to rebase and force push over extra commits*: por defecto, Dependabot
  **deja de hacer rebase** de una PR en cuanto se le suben commits extra. Si el mensaje del commit lleva
  `[dependabot skip]` (o `[skip dependabot]`, `[dependabot-skip]`, `[skip-dependabot]`), puede seguir
  haciendo rebase y *force push* por encima de él, y el commit se pierde.
- Misma página: si una PR lleva 30 días sin integrarse, Dependabot deja de hacer rebase.
- [Comandos en las PR de Dependabot](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-pull-request-comment-commands):
  `@dependabot rebase` hace rebase; `@dependabot recreate` rehace la PR **y borra los cambios** que se
  le hayan hecho.
- [`rebase-strategy`](https://docs.github.com/en/code-security/dependabot/working-with-dependabot/dependabot-options-reference):
  solo admite `disabled` (no hacer rebase automático). El repo no lo usa (`.github/dependabot.yml`).

**Lo que la documentación no aclara** (lo tiene que responder la prueba):

- Si, tras un commit ajeno, Dependabot también deja de **actualizar** la PR a versiones nuevas o solo deja de
  hacer rebase.
- Si la sigue **cerrando** cuando queda obsoleta.
- Si trata distinto un commit de una persona y el de una GitHub App (la del arreglador, D128).

**Observado en el repo:** la PR del grupo `npm-minor-patch` se rehace cada semana y Dependabot cierra la
anterior. #107 → #114 → #127 → #153 → #216 (la #153 la cerró el 28-nov con «Looks like these
dependencies are updatable in another way, so this is no longer needed»). De 12 PR de Dependabot, se
integraron 2 (#13 y #71). La #108 (`@linear/sdk` 99 → 100, *major*) lleva abierta desde el 3-nov.

**Prueba en la #216** (28-nov, UTC). Se hizo en este repo y no en uno de prueba: la #216 es la PR semanal
del grupo, que Dependabot sustituye cada semana, y se deja limpia con `recreate` (non-goal cambiado en
Linear). El commit ajeno lo sube el mantenedor (`7daysofrain`), no la App del arreglador (D128).

| Hora | Paso | Qué hizo Dependabot |
|---|---|---|
| 21:20:51 | Commit **vacío** del mantenedor (`c3a6fea`) sobre el de Dependabot (`5323d3a`); la rama iba 3 commits por detrás de `main` | — |
| 21:21:00 | `@dependabot rebase` | 👍 y, a los 4 s: «Looks like this PR has been edited by someone other than Dependabot. That means Dependabot can't rebase it - sorry!», y ofrece `@dependabot recreate`, «overwriting any edits» |
| 21:21:43 | `@dependabot recreate` | 👍 y, en unos 6 min, *force push* de un commit nuevo suyo (`9456af7`) sobre `main`: la **misma PR #216**, un solo commit, al día con `main`. El commit vacío desaparece |
| 21:28:13 | Commit vacío con **`[dependabot skip]`** en el mensaje (`103a17b`) | — |
| 21:28:20 | `@dependabot rebase` | 👍 y, a los 4 s: «Looks like this PR is already up-to-date with main!», y ofrece `recreate`. **No** dice que la hayan editado: el marcador hace que ignore el commit |

Lo que sale:

- **Un commit ajeno basta para que Dependabot deje de hacer rebase**, aunque esté vacío: no mira el
  contenido, solo el autor. Sin rebase, la PR se queda atrás de `main` y no se actualiza sola.
- **`recreate` la recupera en la misma PR** (no abre otra) en unos minutos, pero **borra los arreglos**.
- **`[dependabot skip]` evita que se niegue**, pero entonces el próximo rebase pasa por encima del commit
  (documentación) y el arreglo se pierde igual. Pendiente de ver el *force push*: la rama estaba al día con
  `main` y no hubo rebase.
- Ninguna de las tres vías deja un arreglo en una PR de Dependabot y a Dependabot manteniéndola a la vez.

**No observado (se queda como límite):** el *force push* de un rebase por encima del commit con
`[dependabot skip]`. Habría que esperar a que `main` avance, horas o días, y solo confirmaría lo que la
documentación dice con esas palabras («rebase and force push over extra commits»). Además no cambia el
veredicto: si pasa por encima, el arreglo se pierde; si no, la PR tampoco se pone al día. El 28-nov a las
21:41:41 UTC se pidió `@dependabot recreate` y, hacia las 21:47, la #216 volvió a tener un solo commit de Dependabot (`7014067`), al día con `main`: sin commits del spike.

**Sin comprobar:** si Dependabot cierra una PR con commits ajenos cuando sale la siguiente semanal (se vería
hacia el 5-dic) y si trata distinto el commit de una GitHub App.

**De paso, las PR de Dependabot sí tienen hallazgos que arreglar.** El commit original de la #216
(`5323d3a`, run 46141413676) ya falla en `lint`, `typecheck` y `test`: la actualización cambia la API del
cliente del modelo de decisión (`packages/pr-babysitter/src/adapters/decision-model.ts`, «'questions' does
not exist in type 'TypeSafeClassifierFields'», «Property 'usage' does not exist»). Arreglarlo exige
commits en la rama de la PR.

## P2 · ¿Revisa Codex las PR de Dependabot?

**No, en ninguna.** Revisiones, comentarios y reacciones de `chatgpt-codex-connector[bot]` en las 12 PR de
Dependabot del repo (`gh api …/pulls/N/reviews`, `…/issues/N/comments`, `…/issues/N/reactions`, `…/pulls/N/comments`):

| PR | Abierta | Estado | Revisión de Codex | Quién comenta |
|---|---|---|---|---|
| #216 | 28-nov | abierta | no | nadie |
| #153 | 17-nov | cerrada | no | dependabot |
| #127 | 10-nov | cerrada | no | dependabot, sonarqubecloud |
| #114 | 04-nov | cerrada | no | dependabot, sonarqubecloud |
| #108 | 03-nov | abierta | no | sonarqubecloud |
| #107 | 03-nov | cerrada | no | dependabot, sonarqubecloud |
| #71 | 26-oct | integrada | no | sonarqubecloud |
| #41 | 19-oct | cerrada | no | dependabot, sonarqubecloud |
| #23 | 14-oct | cerrada | no | dependabot, sonarqubecloud |
| #17 | 06-oct | cerrada | no | dependabot, sonarqubecloud |
| #13 | 06-oct | integrada | no | dependabot, sonarqubecloud |
| #12 | 06-oct | cerrada | no | 7daysofrain, Copilot, dependabot, sonarqubecloud |

Codex revisa PR del mantenedor desde el 22-oct (#62 es la primera con revisión suya). Las 7 de
Dependabot abiertas desde entonces (#71 en adelante) no tienen ninguna, aunque la *Automatic review*
está activada (`linear.md` §7, D62). Por ejemplo, #71 y #72 se abrieron el mismo día, y solo la #72 tiene
revisión de Codex. Nadie ha pedido nunca `@codex review` en una PR de Dependabot.

**BA2 no se cumple:** en las PR de Dependabot, los hallazgos solo vienen de la CI y de SonarQube.

## P3 · ¿Las revisa Codex si se le pide `@codex review`?

**Sí.** El 28-nov a las 21:13:53 UTC, el mantenedor (`7daysofrain`, cuenta vinculada a Codex: BA7)
comentó `@codex review` en la #216
([comentario](https://github.com/7daysofrain/mood-table-v2/pull/216#issuecomment-7245866815)):

| Hora (UTC) | Qué hizo Codex |
|---|---|
| 21:13:53 | Comentario `@codex review` del mantenedor |
| ≤ 21:14:23 | Reacción 👀 al comentario |
| 21:14:09 | Comentario con el bloque `codex-review-state:v1`, `code_review.status: "running"`, commit `5323d3a` |
| 21:15:15 | «Codex Review: Didn't find any major issues» sobre `5323d3a861` |
| 21:15:17 | Bloque `codex-review-state` en `status: "completed"`, `has_any_findings: false`; el resumen dice *Review trigger: Manual request* |

Unos 85 s de principio a fin. El estado se lee por máquina igual que en las PR del mantenedor (BA1), así
que el sistema puede pedir la revisión y esperarla en las PR de Dependabot como en las demás (BH5).
El aviso de Codex lista lo que dispara la revisión: abrir una PR para revisar, pasar un borrador a lista
o comentar `@codex review`. Una PR que abre Dependabot no lo dispara.

**Tampoco revisa los push siguientes.** Tras la revisión pedida (`5323d3a`), la #216 recibió tres push más
(`c3a6fea`, `9456af7` de `recreate`, `103a17b`) y Codex no revisó ninguno: su bloque de estado sigue en
`5323d3a`. En las PR de Dependabot, el sistema tendría que pedir `@codex review` en cada push.
