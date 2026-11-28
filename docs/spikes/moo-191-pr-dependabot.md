# Spike de las PR de Dependabot · ¿Puede el PR Babysitter arreglarlas sin que Dependabot deje de mantenerlas?

**Spike:** [MOO-191](https://linear.app/7daysofrain/issue/MOO-191) · **Hecho:** 28-nov-2026 · **Decisiones:**
D132 (`docs/idea-mood-table.md`)

## Preguntas

1. ¿Qué hace Dependabot con su PR cuando otra cuenta sube un commit a su rama, y qué la recupera? →
   **Respondida:** deja de hacer rebase en cuanto hay un commit que no es suyo, aunque esté vacío.
   `@dependabot recreate` rehace la misma PR en unos 6 min y borra el commit; con `[dependabot skip]` no
   se niega, pero el siguiente rebase pasa por encima (documentación). **Ninguna vía deja un arreglo en la
   PR y a Dependabot manteniéndola a la vez** (BQ3).
2. ¿Revisa Codex las PR de Dependabot? → **Respondida: no.** Ninguna de las 12 PR de Dependabot del repo
   tiene revisión de Codex, tampoco las 7 abiertas desde que revisa (22-oct). BA2 no se cumple.
3. Si no, ¿las revisa cuando se lo pide `@codex review` con el token del mantenedor? → **Respondida: sí**,
   en unos 85 s y con el estado legible por máquina (BA1). Pero tampoco revisa solo los push siguientes:
   hay que pedirlo en cada push (BA7, BH5).

## Veredicto

**En las PR de Dependabot, el PR Babysitter pide `@codex review` en cada push y no arregla los hallazgos
reales: avisa al mantenedor (*necesita intervención*). Arreglarlas queda para una historia aparte.**

Arreglar una PR de Dependabot exige commits en su rama, y cualquier commit ajeno, del sistema o del
mantenedor, hace que Dependabot deje de mantenerla: no hace rebase y la PR se queda atrás de `main`.
Las dos vías para recuperarla (`recreate` y `[dependabot skip]` con un rebase) borran el arreglo. Que
haga falta arreglarlas no es teórico: la #216 ya rompe `lint`, `typecheck` y `test` con el commit de
Dependabot. Cómo hacerlo bien (en la propia PR, asumiendo que Dependabot deja de mantenerla, o en una PR
del sistema con la actualización y el arreglo, que Dependabot cierra sola como hizo con la #153) es
diseño nuevo, y va a su historia. La revisión, en cambio, se decide ya: sin pedirla, ninguna PR de
Dependabot llega a *lista para integrar* y la política de escalado (§4.1) escalaría siempre.

## Resultados

**P1 · Prueba en la #216** (la PR semanal del grupo `npm-minor-patch`), 28-nov, horas en UTC:

| Hora | Paso | Qué hizo Dependabot |
|---|---|---|
| 21:20:51 | Commit **vacío** del mantenedor (`c3a6fea`) sobre el de Dependabot (`5323d3a`); la rama iba 3 commits por detrás de `main` | — |
| 21:21:00 | `@dependabot rebase` | 👍 y, a los 4 s: «Looks like this PR has been edited by someone other than Dependabot. That means Dependabot can't rebase it - sorry!»; ofrece `recreate`, «overwriting any edits» |
| 21:21:43 | `@dependabot recreate` | 👍 y, en unos 6 min, *force push* de un commit suyo (`9456af7`): la **misma PR**, un solo commit, al día con `main`. El commit vacío desaparece |
| 21:28:13 | Commit vacío con **`[dependabot skip]`** (`103a17b`) | — |
| 21:28:20 | `@dependabot rebase` | 👍 y, a los 4 s: «Looks like this PR is already up-to-date with main!». Ya **no** dice que la hayan editado |
| 21:41:41 | `@dependabot recreate`, para dejarla como estaba | Hacia las 21:47, un solo commit suyo (`7014067`), al día con `main` |

La documentación de GitHub dice lo mismo y lo completa: un commit extra para el rebase («stop rebasing a
pull request once extra commits have been pushed to it»), `[dependabot skip]` le deja «rebase and force
push over extra commits», y `recreate` rehace la PR «overwriting any edits»
([PR de dependencias](https://docs.github.com/en/code-security/dependabot/working-with-dependabot/managing-pull-requests-for-dependency-updates),
[comandos](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-pull-request-comment-commands)).

**P2 · Revisiones de Codex en las PR de Dependabot** (revisiones, comentarios y reacciones de
`chatgpt-codex-connector[bot]`):

| PR | Abierta | Estado | Revisión de Codex |
|---|---|---|---|
| #216 | 28-nov | abierta | no (hasta pedirla en P3) |
| #153 | 17-nov | cerrada | no |
| #127 | 10-nov | cerrada | no |
| #114 | 04-nov | cerrada | no |
| #108 | 03-nov | abierta | no |
| #107 | 03-nov | cerrada | no |
| #71 | 26-oct | integrada | no |
| #41, #23, #17, #13, #12 | 06-oct a 19-oct | cerradas o integradas | no |

Codex revisa las PR del mantenedor desde el 22-oct (#62). La #71 (Dependabot) y la #72 (del mantenedor)
se abrieron el mismo día: solo la #72 tiene revisión.

**P3 · `@codex review` en la #216:** comentario a las 21:13:53; 👀 y bloque `codex-review-state` en
`running` a las 21:14:09; «Didn't find any major issues» a las 21:15:15; estado `completed`,
`has_any_findings: false` y *Review trigger: Manual request* a las 21:15:17. Los tres push posteriores
(`c3a6fea`, `9456af7`, `103a17b`) se quedaron sin revisar: el bloque de estado siguió en `5323d3a`.

**Las PR de Dependabot traen hallazgos reales.** El commit original de la #216 (`5323d3a`) falla en
`lint`, `typecheck` y `test`: la actualización cambia la API del cliente del modelo de decisión
(`packages/pr-babysitter/src/adapters/decision-model.ts`: «'questions' does not exist in type
'TypeSafeClassifierFields'», «Property 'usage' does not exist»).

**Vida de una PR de Dependabot en este repo:** la del grupo se sustituye cada semana y Dependabot cierra la
anterior (#107 → #114 → #127 → #153 → #216); a la #153 la cerró con «Looks like these dependencies are
updatable in another way, so this is no longer needed». De 12, se integraron 2.

## Cómo se hizo

Sobre el repo real y no sobre uno de prueba, como preveía el plan: la #216 es la PR semanal, que Dependabot
sustituye cada semana, y se deja limpia con `recreate`. Así la prueba usa la configuración real
(`.github/dependabot.yml`: grupos y `cooldown`), el `main` real y la misma CI. Los commits ajenos son
vacíos y los sube el mantenedor (`7daysofrain`) con `git commit-tree` y `git push` a la rama de
Dependabot; los comentarios, con `gh pr comment`. Lo de Codex sale de la API de GitHub (`pulls/N/reviews`,
`issues/N/comments`, `issues/N/reactions`, `pulls/N/comments`) para las 12 PR de Dependabot.

## Límites del resultado

- **El actor.** El commit ajeno lo subió el mantenedor, no la GitHub App del arreglador (D128). Dependabot
  reacciona al autor y no al contenido, y la documentación no distingue actores, pero con la App no está
  observado.
- **El *force push* por encima de `[dependabot skip]`** no se vio: la rama estaba al día con `main`.
  Esperar a que `main` avanzara solo confirmaba la documentación, y no cambia el veredicto: si pasa por
  encima, el arreglo se pierde; si no, la PR tampoco se pone al día.
- **No sabemos si Dependabot cierra una PR con commits ajenos** cuando llega la semanal siguiente. Importa
  para la historia que sale: si no la cierra, el arreglo sobrevive pero la PR se queda vieja; si la cierra,
  se pierde.
- Una sola PR para P3: que Codex conteste a `@codex review` en una PR de Dependabot está observado una vez.

## Qué sale

- **Captura** (la lanza el usuario): que el PR Babysitter trate las PR de Dependabot como las del
  mantenedor: pedir `@codex review` en cada push, triar sus hallazgos y arreglar los reales. Al refinarla
  hay que decidir qué pasa con el mantenimiento de Dependabot (límites de arriba).

  ```text
  /capture Que el PR Babysitter trate las PR de Dependabot como las del mantenedor: pedir `@codex review` en cada push (Codex no las revisa solo), triar sus hallazgos y arreglar los reales en la rama de la PR. Sale del spike MOO-191 (D132). Al refinarla, decidir qué pasa con el mantenimiento de Dependabot: un commit del arreglador hace que deje de hacer rebase, y no sabemos si la PR semanal siguiente la cierra y se pierde el arreglo; la alternativa es una PR del sistema con la actualización y el arreglo, que Dependabot cierra sola (#153). Caso real: la #216 rompe lint, typecheck y test en decision-model.ts.
  ```

## Tiempo dedicado frente al *timebox*

½ día frente a ½ día.

## Cómo repetirlo

El *spike* no dejó prototipo, solo notas de trabajo, que se borraron antes de integrar; están en
[`.spikes/moo-191` en 7e1e3df](https://github.com/7daysofrain/mood-table-v2/tree/7e1e3dfc629058063a7438dbb6c376751fdb1392/.spikes/moo-191),
dentro de la PR [#225](https://github.com/7daysofrain/mood-table-v2/pull/225).

Sobre una PR de Dependabot abierta `N`, con su rama `B` y una cuenta con escritura en el repo:

```bash
git fetch origin "$B" && C=$(git commit-tree "FETCH_HEAD^{tree}" -p FETCH_HEAD -m "Commit vacío de prueba")
git push origin "${C}:refs/heads/${B}"
gh pr comment N --body "@dependabot rebase"     # se niega: «edited by someone other than Dependabot»
gh pr comment N --body "@dependabot recreate"   # la rehace y borra el commit
gh api repos/7daysofrain/mood-table-v2/pulls/N/reviews --jq '.[].user.login'   # ¿revisión de Codex?
gh pr comment N --body "@codex review"          # con una cuenta vinculada a Codex (BA7)
```
