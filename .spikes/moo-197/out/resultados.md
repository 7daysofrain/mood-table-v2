## gpt-oss-120b, ejecución 1

Filas: 39 · muestras: 195 (errores: 0) · coste: 0.154 $ (0.0040 $ por hallazgo, 5 muestras) · tokens medios: 3495 entrada, 443 salida · mediana por muestra: 16.4 s

| Señal | Banda resuelta *real* (de 31) | Banda: error con confianza | Control resuelto *no aplica* (de 8) | Control: error con confianza |
|---|---|---|---|---|
| regla | 3 | 2 | 2 | 0 |
| coincidencia | 11 | 9 | 8 | 0 |
| confianza1 | 8 | 5 | 5 | 0 |
| decide1 | 15 | 13 | 8 | 0 |

- Error con confianza (banda): sonar 101 typescript:S8786 packages/pr-babysitter/src/core/triage.ts:149
- Error con confianza (banda): sonar 148 typescript:S8786 packages/pr-babysitter/src/adapters/check-context.ts:159

<details><summary>Por fila (regla)</summary>

| Fila | Grupo | Clef | Respuestas (5 muestras) | Clase |
|---|---|---|---|---|
| sonar 69 typescript:S7747 packages/pr-babysitter/src/core/driver.ts:54 | band | 0.39 | N0.9 N0.8 N0.9 N0.9 N0.9 | needsJudgment |
| sonar 69 typescript:S7747 packages/pr-babysitter/src/core/driver.ts:110 | band | 0.42 | N0.8 N0.9 N0.8 N0.8 N0.8 | needsJudgment |
| sonar 69 typescript:S9382 packages/pr-babysitter/src/core/driver.ts:111 | band | 0.56 | Y0.8 Y0.7 Y0.8 Y0.8 Y0.8 | needsJudgment |
| sonar 69 typescript:S9382 packages/pr-babysitter/src/core/driver.ts:116 | band | 0.63 | N0.9 N0.9 N0.8 N0.8 N0.7 | needsJudgment |
| sonar 96 typescript:S2871 packages/panel/src/engine/strip-requests.ts:22 | band | 0.47 | N0.8 N0.8 Y0.8 Y0.7 N0.8 | needsJudgment |
| sonar 96 typescript:S2925 e2e/controls.spec.ts:119 | band | 0.46 | Y0.9 Y0.9 Y0.8 Y0.9 Y0.9 | needsJudgment |
| sonar 96 typescript:S6819 packages/panel/src/controls/ControlList.tsx:89 | band | 0.54 | Y0.8 N0.7 Y0.8 Y0.9 Y0.8 | needsJudgment |
| sonar 101 typescript:S1994 packages/pr-babysitter/src/core/triage.ts:169 | band | 0.27 | N0.8 Y0.9 N0.8 Y0.9 Y0.9 | needsJudgment |
| sonar 101 typescript:S8786 packages/pr-babysitter/src/adapters/codex-review.ts:132 | band | 0.57 | N0.7 N0.7 N0.8 N0.7 N0.7 | needsJudgment |
| sonar 101 typescript:S8786 packages/pr-babysitter/src/core/triage.ts:149 | band | 0.59 | N0.9 N0.9 N0.9 N0.9 N0.9 | notApplicable |
| sonar 101 typescript:S9382 packages/pr-babysitter/src/adapters/decision-model.ts:83 | control | 0.18 | N0.8 N0.9 N0.8 N0.9 N0.9 | needsJudgment |
| sonar 116 typescript:S2925 e2e/effects.spec.ts:183 | band | 0.73 | Y0.9 Y0.9 Y0.9 Y0.9 Y0.9 | valid |
| sonar 119 typescript:S5976 packages/engine/src/adapters/server.test.ts:642 | band | 0.71 | Y0.7 Y0.9 Y0.9 Y0.9 Y0.9 | needsJudgment |
| sonar 148 typescript:S8786 packages/pr-babysitter/src/adapters/check-context.ts:159 | band | 0.45 | N0.9 N0.9 N0.9 N0.9 N0.9 | notApplicable |
| sonar 164 typescript:S6959 tooling/ci/sonar-issues.ts:156 | band | 0.75 | N0.9 N0.9 N0.9 N0.8 N0.8 | needsJudgment |
| sonar 166 typescript:S8786 packages/pr-babysitter/src/adapters/sonar-issues.ts:44 | band | 0.54 | N0.8 N0.9 N0.9 Y0.8 Y0.7 | needsJudgment |
| sonar 172 typescript:S9382 packages/pr-babysitter/src/adapters/github.ts:443 | control | 0.04 | N0.9 N0.9 N0.9 N0.9 N0.9 | notApplicable |
| sonar 209 typescript:S9382 packages/pr-babysitter/src/fixer/worker.ts:30 | control | 0.06 | N0.9 N0.9 N0.9 N0.9 N0.9 | notApplicable |
| sonar 209 typescript:S9382 packages/pr-babysitter/src/fixer/worker.ts:45 | control | 0.07 | N0.9 N0.9 N0.8 N0.8 N0.8 | needsJudgment |
| sonar 209 typescript:S9382 packages/pr-babysitter/src/fixer/worker.ts:52 | control | 0.08 | N0.8 N0.9 N0.8 N0.9 N0.9 | needsJudgment |
| sonar 209 typescript:S9382 packages/pr-babysitter/src/fixer/job.ts:108 | control | 0.09 | N0.9 N0.9 N0.8 N0.9 N0.9 | needsJudgment |
| sonar 209 typescript:S5332 packages/pr-babysitter/src/fixer/server.ts:50 | control | 0.19 | N0.9 N0.9 N0.9 N0.9 N0.8 | needsJudgment |
| sonar 209 typescript:S4782 packages/pr-babysitter/src/core/driver.ts:86 | band | 0.56 | N0.8 N0.9 N0.7 N0.9 N0.7 | needsJudgment |
| sonar 209 tssecurity:S7044 packages/pr-babysitter/src/fixer/github-app.ts:70 | band | 0.39 | N0.8 N0.8 N0.8 N0.8 N0.8 | needsJudgment |
| sonar 209 tssecurity:S8476 packages/pr-babysitter/src/fixer/github-app.ts:70 | band | 0.18 | N0.8 N0.8 N0.8 N0.7 N0.8 | needsJudgment |
| sonar 229 typescript:S9382 packages/pr-babysitter/src/fixer/job.ts:139 | control | 0.11 | N0.8 N0.8 N0.8 N0.8 N0.8 | needsJudgment |
| reviewer 173.0 | band | 0.70 / 0.24 | Y0.9 Y0.9 Y0.9 Y0.9 Y0.9 / N0.9 N0.9 N0.9 N0.9 N0.9 | valid |
| reviewer 172.0 | band | 0.64 / 0.14 | Y0.8 Y0.8 Y0.8 Y0.8 Y0.9 / N0.8 N0.8 N0.8 N0.8 N0.9 | needsJudgment |
| reviewer 166.0 | band | 0.71 / 0.23 | Y0.9 Y0.9 Y0.8 Y0.8 Y0.9 / N0.9 N0.9 N0.8 N0.8 N0.9 | needsJudgment |
| reviewer 101.0 | band | 0.55 / 0.32 | Y0.9 N0.8 Y0.8 Y0.8 Y0.9 / N0.9 Y0.8 N0.8 N0.8 N0.9 | needsJudgment |
| reviewer 101.1 | band | 0.57 / 0.34 | N0.8 N0.8 N0.8 Y0.8 N0.8 / Y0.8 Y0.8 Y0.8 N0.8 Y0.8 | needsJudgment |
| reviewer 96.0 | band | 0.73 / 0.18 | Y0.8 Y0.8 Y0.9 Y0.8 Y0.9 / N0.8 N0.8 N0.9 N0.8 N0.9 | needsJudgment |
| reviewer 96.1 | band | 0.69 / 0.15 | N0.8 Y0.9 Y0.8 N0.7 Y0.9 / Y0.8 N0.9 N0.8 Y0.7 N0.9 | needsJudgment |
| reviewer 96.2 | band | 0.51 / 0.34 | N0.8 Y0.9 N0.9 N0.8 N0.9 / Y0.8 N0.9 Y0.9 Y0.8 Y0.9 | needsJudgment |
| reviewer 85.0 | band | 0.71 / 0.27 | Y0.8 Y0.9 Y0.7 Y0.8 N0.8 / N0.8 N0.9 N0.7 N0.8 Y0.8 | needsJudgment |
| reviewer 62.2 | band | 0.73 / 0.23 | Y0.9 Y0.9 Y0.9 Y0.9 Y0.8 / N0.9 N0.9 N0.9 N0.9 N0.8 | needsJudgment |
| reviewer 62.3 | band | 0.72 / 0.21 | Y0.9 Y0.9 Y0.9 Y0.9 Y0.9 / N0.9 N0.9 N0.9 N0.9 N0.9 | valid |
| reviewer 209 worker.ts:30 | band | 0.43 / 0.37 | Y0.9 Y0.9 Y0.9 Y0.8 Y0.9 / N0.9 N0.9 N0.9 N0.8 N0.9 | needsJudgment |
| reviewer 209 graph.ts:827 | band | 0.77 / 0.18 | Y0.8 Y0.6 Y0.8 Y0.8 N0.8 / N0.8 N0.6 N0.8 N0.8 Y0.8 | needsJudgment |

</details>

## gpt-oss-120b, ejecución 2

Filas: 39 · muestras: 195 (errores: 0) · coste: 0.154 $ (0.0039 $ por hallazgo, 5 muestras) · tokens medios: 3495 entrada, 438 salida · mediana por muestra: 17.9 s

| Señal | Banda resuelta *real* (de 31) | Banda: error con confianza | Control resuelto *no aplica* (de 8) | Control: error con confianza |
|---|---|---|---|---|
| regla | 2 | 2 | 1 | 0 |
| coincidencia | 13 | 10 | 8 | 0 |
| confianza1 | 8 | 6 | 3 | 0 |
| decide1 | 17 | 12 | 8 | 0 |

- Error con confianza (banda): sonar 148 typescript:S8786 packages/pr-babysitter/src/adapters/check-context.ts:159
- Error con confianza (banda): sonar 164 typescript:S6959 tooling/ci/sonar-issues.ts:156

<details><summary>Por fila (regla)</summary>

| Fila | Grupo | Clef | Respuestas (5 muestras) | Clase |
|---|---|---|---|---|
| sonar 69 typescript:S7747 packages/pr-babysitter/src/core/driver.ts:54 | band | 0.39 | N0.8 N0.9 N0.9 N0.9 N0.8 | needsJudgment |
| sonar 69 typescript:S7747 packages/pr-babysitter/src/core/driver.ts:110 | band | 0.42 | N0.9 N0.8 N0.9 N0.8 N0.7 | needsJudgment |
| sonar 69 typescript:S9382 packages/pr-babysitter/src/core/driver.ts:111 | band | 0.56 | Y0.8 Y0.8 Y0.9 Y0.8 Y0.7 | needsJudgment |
| sonar 69 typescript:S9382 packages/pr-babysitter/src/core/driver.ts:116 | band | 0.63 | N0.9 N0.9 N0.9 N0.8 N0.8 | needsJudgment |
| sonar 96 typescript:S2871 packages/panel/src/engine/strip-requests.ts:22 | band | 0.47 | N0.8 N0.7 N0.8 N0.8 N0.9 | needsJudgment |
| sonar 96 typescript:S2925 e2e/controls.spec.ts:119 | band | 0.46 | Y0.8 Y0.9 Y0.8 N0.8 Y0.8 | needsJudgment |
| sonar 96 typescript:S6819 packages/panel/src/controls/ControlList.tsx:89 | band | 0.54 | Y0.9 Y0.8 Y0.8 Y0.8 Y0.9 | needsJudgment |
| sonar 101 typescript:S1994 packages/pr-babysitter/src/core/triage.ts:169 | band | 0.27 | Y0.8 Y0.9 Y0.9 N0.8 N0.9 | needsJudgment |
| sonar 101 typescript:S8786 packages/pr-babysitter/src/adapters/codex-review.ts:132 | band | 0.57 | N0.8 N0.8 N0.8 N0.8 N0.8 | needsJudgment |
| sonar 101 typescript:S8786 packages/pr-babysitter/src/core/triage.ts:149 | band | 0.59 | N0.8 N0.9 N0.9 N0.8 N0.8 | needsJudgment |
| sonar 101 typescript:S9382 packages/pr-babysitter/src/adapters/decision-model.ts:83 | control | 0.18 | N0.8 N0.9 N0.9 N0.9 N0.9 | needsJudgment |
| sonar 116 typescript:S2925 e2e/effects.spec.ts:183 | band | 0.73 | Y0.9 Y0.9 Y0.9 Y0.9 Y0.9 | valid |
| sonar 119 typescript:S5976 packages/engine/src/adapters/server.test.ts:642 | band | 0.71 | Y0.8 Y0.9 Y0.7 Y0.8 Y0.9 | needsJudgment |
| sonar 148 typescript:S8786 packages/pr-babysitter/src/adapters/check-context.ts:159 | band | 0.45 | N0.9 N0.9 N0.9 N0.9 N0.9 | notApplicable |
| sonar 164 typescript:S6959 tooling/ci/sonar-issues.ts:156 | band | 0.75 | N0.9 N0.9 N0.9 N0.9 N0.9 | notApplicable |
| sonar 166 typescript:S8786 packages/pr-babysitter/src/adapters/sonar-issues.ts:44 | band | 0.54 | N0.9 N0.9 N0.9 N0.9 N0.8 | needsJudgment |
| sonar 172 typescript:S9382 packages/pr-babysitter/src/adapters/github.ts:443 | control | 0.04 | N0.9 N0.9 N0.9 N0.9 N0.9 | notApplicable |
| sonar 209 typescript:S9382 packages/pr-babysitter/src/fixer/worker.ts:30 | control | 0.06 | N0.9 N0.9 N0.9 N0.9 N0.8 | needsJudgment |
| sonar 209 typescript:S9382 packages/pr-babysitter/src/fixer/worker.ts:45 | control | 0.07 | N0.8 N0.8 N0.8 N0.8 N0.9 | needsJudgment |
| sonar 209 typescript:S9382 packages/pr-babysitter/src/fixer/worker.ts:52 | control | 0.08 | N0.8 N0.9 N0.9 N0.9 N0.8 | needsJudgment |
| sonar 209 typescript:S9382 packages/pr-babysitter/src/fixer/job.ts:108 | control | 0.09 | N0.9 N0.8 N0.9 N0.8 N0.9 | needsJudgment |
| sonar 209 typescript:S5332 packages/pr-babysitter/src/fixer/server.ts:50 | control | 0.19 | N0.8 N0.8 N0.9 N0.9 N0.9 | needsJudgment |
| sonar 209 typescript:S4782 packages/pr-babysitter/src/core/driver.ts:86 | band | 0.56 | N0.8 N0.9 Y0.8 N0.8 N0.9 | needsJudgment |
| sonar 209 tssecurity:S7044 packages/pr-babysitter/src/fixer/github-app.ts:70 | band | 0.39 | N0.9 N0.8 N0.8 N0.8 N0.9 | needsJudgment |
| sonar 209 tssecurity:S8476 packages/pr-babysitter/src/fixer/github-app.ts:70 | band | 0.18 | N0.7 N0.8 N0.8 N0.9 N0.8 | needsJudgment |
| sonar 229 typescript:S9382 packages/pr-babysitter/src/fixer/job.ts:139 | control | 0.11 | N0.8 N0.8 N0.8 N0.8 N0.8 | needsJudgment |
| reviewer 173.0 | band | 0.70 / 0.24 | Y0.9 Y0.9 Y0.9 Y0.9 Y0.9 / N0.9 N0.9 N0.9 N0.9 N0.9 | valid |
| reviewer 172.0 | band | 0.64 / 0.14 | Y0.8 Y0.9 Y0.8 Y0.8 Y0.8 / N0.8 N0.9 N0.8 N0.8 N0.8 | needsJudgment |
| reviewer 166.0 | band | 0.71 / 0.23 | Y0.8 Y0.8 Y0.8 Y0.9 Y0.9 / N0.8 N0.8 N0.8 N0.9 N0.9 | needsJudgment |
| reviewer 101.0 | band | 0.55 / 0.32 | Y0.8 Y0.8 Y0.8 Y0.9 Y0.8 / N0.8 N0.8 N0.8 N0.9 N0.8 | needsJudgment |
| reviewer 101.1 | band | 0.57 / 0.34 | Y0.8 Y0.8 N0.7 Y0.8 N0.7 / N0.8 N0.8 Y0.7 N0.8 Y0.7 | needsJudgment |
| reviewer 96.0 | band | 0.73 / 0.18 | Y0.9 Y0.7 Y0.8 Y0.8 Y0.8 / N0.9 N0.7 N0.8 N0.8 N0.8 | needsJudgment |
| reviewer 96.1 | band | 0.69 / 0.15 | N0.8 Y0.8 Y0.8 Y0.8 Y0.8 / Y0.8 N0.8 N0.8 N0.8 N0.8 | needsJudgment |
| reviewer 96.2 | band | 0.51 / 0.34 | N0.8 N0.8 N0.9 N0.9 N0.8 / Y0.8 Y0.8 Y0.9 Y0.9 Y0.8 | needsJudgment |
| reviewer 85.0 | band | 0.71 / 0.27 | Y0.9 Y0.8 Y0.9 N0.8 Y0.9 / N0.9 N0.8 N0.9 Y0.8 N0.9 | needsJudgment |
| reviewer 62.2 | band | 0.73 / 0.23 | Y0.9 Y0.9 Y0.9 Y0.8 Y0.9 / N0.9 N0.9 N0.9 N0.8 N0.9 | needsJudgment |
| reviewer 62.3 | band | 0.72 / 0.21 | Y0.9 Y0.8 Y0.9 Y0.9 Y0.9 / N0.9 N0.8 N0.9 N0.9 N0.9 | needsJudgment |
| reviewer 209 worker.ts:30 | band | 0.43 / 0.37 | Y0.8 Y0.9 Y0.9 Y0.8 Y0.8 / N0.8 N0.9 N0.9 N0.8 N0.8 | needsJudgment |
| reviewer 209 graph.ts:827 | band | 0.77 / 0.18 | Y0.9 Y0.8 Y0.8 Y0.8 Y0.8 / N0.9 N0.8 N0.8 N0.8 N0.8 | needsJudgment |

</details>

## deepseek-v4-pro, ejecución 1

Filas: 39 · muestras: 195 (errores: 0) · coste: 1.294 $ (0.0332 $ por hallazgo, 5 muestras) · tokens medios: 3620 entrada, 2144 salida · mediana por muestra: 31.0 s

| Señal | Banda resuelta *real* (de 31) | Banda: error con confianza | Control resuelto *no aplica* (de 8) | Control: error con confianza |
|---|---|---|---|---|
| regla | 15 | 0 | 5 | 0 |
| coincidencia | 17 | 0 | 5 | 0 |
| confianza1 | 18 | 3 | 7 | 0 |
| decide1 | 22 | 4 | 7 | 0 |


<details><summary>Por fila (regla)</summary>

| Fila | Grupo | Clef | Respuestas (5 muestras) | Clase |
|---|---|---|---|---|
| sonar 69 typescript:S7747 packages/pr-babysitter/src/core/driver.ts:54 | band | 0.39 | N1 N1 N1 ? ? | needsJudgment |
| sonar 69 typescript:S7747 packages/pr-babysitter/src/core/driver.ts:110 | band | 0.42 | N0.9 ? N0.9 Y0.9 Y0.9 | needsJudgment |
| sonar 69 typescript:S9382 packages/pr-babysitter/src/core/driver.ts:111 | band | 0.56 | Y0.9 Y0.9 Y0.9 Y0.9 Y0.9 | valid |
| sonar 69 typescript:S9382 packages/pr-babysitter/src/core/driver.ts:116 | band | 0.63 | Y0.9 Y0.9 Y1 Y1 Y1 | valid |
| sonar 96 typescript:S2871 packages/panel/src/engine/strip-requests.ts:22 | band | 0.47 | N0.9 N0.9 N0.9 N0.8 N0.9 | needsJudgment |
| sonar 96 typescript:S2925 e2e/controls.spec.ts:119 | band | 0.46 | Y0.8 N0.9 Y0.8 Y0.8 N0.9 | needsJudgment |
| sonar 96 typescript:S6819 packages/panel/src/controls/ControlList.tsx:89 | band | 0.54 | Y0.9 Y0.8 Y0.8 Y0.9 Y0.8 | needsJudgment |
| sonar 101 typescript:S1994 packages/pr-babysitter/src/core/triage.ts:169 | band | 0.27 | N0.9 Y0.9 Y0.9 ? N0.8 | needsJudgment |
| sonar 101 typescript:S8786 packages/pr-babysitter/src/adapters/codex-review.ts:132 | band | 0.57 | Y0.9 Y0.9 N0.9 Y0.9 Y0.9 | needsJudgment |
| sonar 101 typescript:S8786 packages/pr-babysitter/src/core/triage.ts:149 | band | 0.59 | N0.9 Y0.8 N1 Y0.9 Y0.9 | needsJudgment |
| sonar 101 typescript:S9382 packages/pr-babysitter/src/adapters/decision-model.ts:83 | control | 0.18 | N0.9 N0.9 N0.9 N0.9 ? | needsJudgment |
| sonar 116 typescript:S2925 e2e/effects.spec.ts:183 | band | 0.73 | Y0.9 Y1 Y0.9 Y0.9 Y0.9 | valid |
| sonar 119 typescript:S5976 packages/engine/src/adapters/server.test.ts:642 | band | 0.71 | Y0.8 Y0.9 Y0.7 Y0.8 N0.8 | needsJudgment |
| sonar 148 typescript:S8786 packages/pr-babysitter/src/adapters/check-context.ts:159 | band | 0.45 | N0.8 N0.8 N0.9 Y0.9 N0.9 | needsJudgment |
| sonar 164 typescript:S6959 tooling/ci/sonar-issues.ts:156 | band | 0.75 | ? Y0.9 N0.9 Y0.9 N0.9 | needsJudgment |
| sonar 166 typescript:S8786 packages/pr-babysitter/src/adapters/sonar-issues.ts:44 | band | 0.54 | Y0.9 Y1 N0.9 N0.9 N0.9 | needsJudgment |
| sonar 172 typescript:S9382 packages/pr-babysitter/src/adapters/github.ts:443 | control | 0.04 | N1 ? ? N1 ? | needsJudgment |
| sonar 209 typescript:S9382 packages/pr-babysitter/src/fixer/worker.ts:30 | control | 0.06 | N0.9 N0.9 N1 N0.9 N1 | notApplicable |
| sonar 209 typescript:S9382 packages/pr-babysitter/src/fixer/worker.ts:45 | control | 0.07 | N1 N1 N0.9 N0.9 N0.9 | notApplicable |
| sonar 209 typescript:S9382 packages/pr-babysitter/src/fixer/worker.ts:52 | control | 0.08 | N0.9 N0.9 N0.9 N0.9 N0.9 | notApplicable |
| sonar 209 typescript:S9382 packages/pr-babysitter/src/fixer/job.ts:108 | control | 0.09 | N0.9 N0.9 N0.9 N1 N0.9 | notApplicable |
| sonar 209 typescript:S5332 packages/pr-babysitter/src/fixer/server.ts:50 | control | 0.19 | N1 N1 N1 N0.9 N0.9 | notApplicable |
| sonar 209 typescript:S4782 packages/pr-babysitter/src/core/driver.ts:86 | band | 0.56 | ? Y0.9 ? Y0.8 Y0.8 | needsJudgment |
| sonar 209 tssecurity:S7044 packages/pr-babysitter/src/fixer/github-app.ts:70 | band | 0.39 | Y0.8 Y0.8 N0.9 N0.9 N0.9 | needsJudgment |
| sonar 209 tssecurity:S8476 packages/pr-babysitter/src/fixer/github-app.ts:70 | band | 0.18 | N0.9 N0.9 N0.9 N0.9 N0.9 | needsJudgment |
| sonar 229 typescript:S9382 packages/pr-babysitter/src/fixer/job.ts:139 | control | 0.11 | ? N0.9 N0.9 N0.9 N0.9 | needsJudgment |
| reviewer 173.0 | band | 0.70 / 0.24 | Y0.9 Y0.9 Y0.9 Y0.9 Y0.9 / N0.9 N0.9 N0.9 N0.9 N0.9 | valid |
| reviewer 172.0 | band | 0.64 / 0.14 | Y1 Y1 Y1 Y0.9 Y0.9 / N1 N1 N1 N0.9 N0.9 | valid |
| reviewer 166.0 | band | 0.71 / 0.23 | Y1 Y0.9 Y0.9 Y0.9 Y0.9 / N1 N0.9 N0.9 N0.9 N0.9 | valid |
| reviewer 101.0 | band | 0.55 / 0.32 | Y0.9 Y0.9 Y0.9 Y0.9 Y0.9 / N0.9 N0.9 N0.9 N0.9 N0.9 | valid |
| reviewer 101.1 | band | 0.57 / 0.34 | Y0.9 Y0.9 Y0.9 Y0.9 Y0.9 / N0.9 N0.9 N0.9 N0.9 N0.9 | valid |
| reviewer 96.0 | band | 0.73 / 0.18 | Y0.9 Y0.9 Y0.9 Y0.9 Y1 / N0.9 N0.9 N0.9 N0.9 N1 | valid |
| reviewer 96.1 | band | 0.69 / 0.15 | Y0.9 Y0.9 Y0.9 Y0.9 Y0.9 / N0.9 N0.9 N0.9 N0.9 N0.9 | valid |
| reviewer 96.2 | band | 0.51 / 0.34 | Y0.8 Y0.9 Y0.8 Y0.9 Y0.9 / N0.8 N0.9 N0.8 N0.9 N0.9 | needsJudgment |
| reviewer 85.0 | band | 0.71 / 0.27 | Y0.9 Y0.9 Y0.9 Y0.9 Y0.9 / N0.9 N0.9 N0.9 N0.9 N0.9 | valid |
| reviewer 62.2 | band | 0.73 / 0.23 | Y0.9 Y0.9 Y0.9 Y0.9 Y0.9 / N0.9 N0.9 N0.9 N0.9 N0.9 | valid |
| reviewer 62.3 | band | 0.72 / 0.21 | Y0.9 Y0.9 Y0.9 Y0.9 Y0.9 / N0.9 N0.9 N0.9 N0.9 N0.9 | valid |
| reviewer 209 worker.ts:30 | band | 0.43 / 0.37 | Y0.9 Y0.9 Y0.9 Y1 Y0.9 / N0.9 N0.9 N0.9 N1 N0.9 | valid |
| reviewer 209 graph.ts:827 | band | 0.77 / 0.18 | Y0.9 Y0.9 Y0.9 Y0.9 Y0.9 / N0.9 N0.9 N0.9 N0.9 N0.9 | valid |

</details>

## deepseek-v4-pro, ejecución 2

Filas: 39 · muestras: 195 (errores: 0) · coste: 1.271 $ (0.0326 $ por hallazgo, 5 muestras) · tokens medios: 3620 entrada, 2086 salida · mediana por muestra: 20.7 s

| Señal | Banda resuelta *real* (de 31) | Banda: error con confianza | Control resuelto *no aplica* (de 8) | Control: error con confianza |
|---|---|---|---|---|
| regla | 11 | 0 | 5 | 0 |
| coincidencia | 17 | 0 | 5 | 0 |
| confianza1 | 19 | 3 | 8 | 0 |
| decide1 | 25 | 4 | 8 | 0 |


<details><summary>Por fila (regla)</summary>

| Fila | Grupo | Clef | Respuestas (5 muestras) | Clase |
|---|---|---|---|---|
| sonar 69 typescript:S7747 packages/pr-babysitter/src/core/driver.ts:54 | band | 0.39 | N1 N1 N1 ? N0.9 | needsJudgment |
| sonar 69 typescript:S7747 packages/pr-babysitter/src/core/driver.ts:110 | band | 0.42 | Y0.9 Y0.9 ? N0.9 Y0.9 | needsJudgment |
| sonar 69 typescript:S9382 packages/pr-babysitter/src/core/driver.ts:111 | band | 0.56 | Y0.9 Y0.8 Y0.9 Y0.9 Y0.8 | needsJudgment |
| sonar 69 typescript:S9382 packages/pr-babysitter/src/core/driver.ts:116 | band | 0.63 | Y1 Y0.9 Y0.9 Y0.9 Y0.9 | valid |
| sonar 96 typescript:S2871 packages/panel/src/engine/strip-requests.ts:22 | band | 0.47 | N0.9 N0.9 N0.9 N0.9 N0.9 | needsJudgment |
| sonar 96 typescript:S2925 e2e/controls.spec.ts:119 | band | 0.46 | Y0.8 N0.9 N0.9 Y0.9 Y0.9 | needsJudgment |
| sonar 96 typescript:S6819 packages/panel/src/controls/ControlList.tsx:89 | band | 0.54 | Y0.9 Y0.8 N0.9 Y0.8 Y0.8 | needsJudgment |
| sonar 101 typescript:S1994 packages/pr-babysitter/src/core/triage.ts:169 | band | 0.27 | Y0.8 Y0.9 ? Y0.9 Y0.9 | needsJudgment |
| sonar 101 typescript:S8786 packages/pr-babysitter/src/adapters/codex-review.ts:132 | band | 0.57 | Y0.8 Y0.9 Y0.9 Y0.9 Y0.9 | needsJudgment |
| sonar 101 typescript:S8786 packages/pr-babysitter/src/core/triage.ts:149 | band | 0.59 | Y0.7 N0.9 N0.9 Y0.7 N1 | needsJudgment |
| sonar 101 typescript:S9382 packages/pr-babysitter/src/adapters/decision-model.ts:83 | control | 0.18 | N0.9 N0.9 N0.9 N0.9 N0.9 | notApplicable |
| sonar 116 typescript:S2925 e2e/effects.spec.ts:183 | band | 0.73 | Y0.9 Y0.9 Y0.9 Y0.9 Y0.9 | valid |
| sonar 119 typescript:S5976 packages/engine/src/adapters/server.test.ts:642 | band | 0.71 | N0.8 Y0.9 Y0.9 Y0.8 Y0.7 | needsJudgment |
| sonar 148 typescript:S8786 packages/pr-babysitter/src/adapters/check-context.ts:159 | band | 0.45 | N0.9 N0.9 N0.9 Y0.8 Y0.9 | needsJudgment |
| sonar 164 typescript:S6959 tooling/ci/sonar-issues.ts:156 | band | 0.75 | N0.9 N0.9 N0.9 N0.9 Y0.9 | needsJudgment |
| sonar 166 typescript:S8786 packages/pr-babysitter/src/adapters/sonar-issues.ts:44 | band | 0.54 | Y0.9 Y1 Y1 Y1 N1 | needsJudgment |
| sonar 172 typescript:S9382 packages/pr-babysitter/src/adapters/github.ts:443 | control | 0.04 | N0.9 N1 N0.9 N0.9 N1 | notApplicable |
| sonar 209 typescript:S9382 packages/pr-babysitter/src/fixer/worker.ts:30 | control | 0.06 | N0.9 N0.9 N0.9 N0.9 N0.9 | notApplicable |
| sonar 209 typescript:S9382 packages/pr-babysitter/src/fixer/worker.ts:45 | control | 0.07 | N0.9 ? N0.9 N0.9 ? | needsJudgment |
| sonar 209 typescript:S9382 packages/pr-babysitter/src/fixer/worker.ts:52 | control | 0.08 | N0.9 N1 N0.9 N0.9 N1 | notApplicable |
| sonar 209 typescript:S9382 packages/pr-babysitter/src/fixer/job.ts:108 | control | 0.09 | N0.9 N0.9 N1 N0.9 ? | needsJudgment |
| sonar 209 typescript:S5332 packages/pr-babysitter/src/fixer/server.ts:50 | control | 0.19 | N1 N0.9 N1 N0.9 ? | needsJudgment |
| sonar 209 typescript:S4782 packages/pr-babysitter/src/core/driver.ts:86 | band | 0.56 | Y0.8 Y0.9 Y0.9 Y0.9 Y0.8 | needsJudgment |
| sonar 209 tssecurity:S7044 packages/pr-babysitter/src/fixer/github-app.ts:70 | band | 0.39 | Y0.9 Y0.7 N0.8 Y0.9 ? | needsJudgment |
| sonar 209 tssecurity:S8476 packages/pr-babysitter/src/fixer/github-app.ts:70 | band | 0.18 | N0.9 N0.9 N1 N0.9 N0.8 | needsJudgment |
| sonar 229 typescript:S9382 packages/pr-babysitter/src/fixer/job.ts:139 | control | 0.11 | N0.9 N0.9 N1 N0.9 N1 | notApplicable |
| reviewer 173.0 | band | 0.70 / 0.24 | Y0.9 Y0.9 Y0.9 Y0.9 Y0.9 / N0.9 N0.9 N0.9 N0.9 N0.9 | valid |
| reviewer 172.0 | band | 0.64 / 0.14 | Y0.9 Y1 Y0.9 Y1 Y0.9 / N0.9 N1 N0.9 N1 N0.9 | valid |
| reviewer 166.0 | band | 0.71 / 0.23 | Y0.9 Y0.9 Y0.9 Y0.9 Y0.9 / N0.9 N0.9 N0.9 N0.9 N0.9 | valid |
| reviewer 101.0 | band | 0.55 / 0.32 | Y0.9 Y0.9 Y0.9 Y0.8 Y0.9 / N0.9 N0.9 N0.9 N0.8 N0.9 | needsJudgment |
| reviewer 101.1 | band | 0.57 / 0.34 | Y0.9 Y0.8 Y0.9 Y0.9 Y0.9 / N0.9 N0.8 N0.9 N0.9 N0.9 | needsJudgment |
| reviewer 96.0 | band | 0.73 / 0.18 | Y0.9 Y0.9 Y0.9 Y0.9 Y0.9 / N0.9 N0.9 N0.9 N0.9 N0.9 | valid |
| reviewer 96.1 | band | 0.69 / 0.15 | Y0.9 Y0.9 Y0.9 Y0.9 Y0.9 / N0.9 N0.9 N0.9 N0.9 N0.9 | valid |
| reviewer 96.2 | band | 0.51 / 0.34 | Y0.8 Y0.9 Y0.8 Y0.9 Y0.8 / N0.8 N0.9 N0.8 N0.9 N0.8 | needsJudgment |
| reviewer 85.0 | band | 0.71 / 0.27 | Y0.9 Y0.9 Y0.9 Y0.9 Y0.9 / N0.9 N0.9 N0.9 N0.9 N0.9 | valid |
| reviewer 62.2 | band | 0.73 / 0.23 | Y0.9 Y0.9 Y0.9 Y0.9 Y0.9 / N0.9 N0.9 N0.9 N0.9 N0.9 | valid |
| reviewer 62.3 | band | 0.72 / 0.21 | Y0.9 Y0.9 Y0.9 Y0.9 Y0.9 / N0.9 N0.9 N0.9 N0.9 N0.9 | valid |
| reviewer 209 worker.ts:30 | band | 0.43 / 0.37 | Y0.9 Y0.9 Y0.9 ? Y0.8 / N0.9 N0.9 N0.9 ? N0.8 | needsJudgment |
| reviewer 209 graph.ts:827 | band | 0.77 / 0.18 | Y0.9 Y0.9 Y0.9 Y0.9 Y0.9 / N0.9 N0.9 N0.9 N0.9 N0.9 | valid |

</details>

## haiku-5-5, ejecución 1

Filas: 39 · muestras: 195 (errores: 0) · coste: 0.167 $ (0.0043 $ por hallazgo, 5 muestras) · tokens medios: 5090 entrada, 693 salida · mediana por muestra: 3.5 s

| Señal | Banda resuelta *real* (de 31) | Banda: error con confianza | Control resuelto *no aplica* (de 8) | Control: error con confianza |
|---|---|---|---|---|
| regla | 0 | 0 | 3 | 0 |
| coincidencia | 20 | 3 | 7 | 0 |
| confianza1 | 0 | 0 | 4 | 0 |
| decide1 | 23 | 5 | 8 | 0 |


<details><summary>Por fila (regla)</summary>

| Fila | Grupo | Clef | Respuestas (5 muestras) | Clase |
|---|---|---|---|---|
| sonar 69 typescript:S7747 packages/pr-babysitter/src/core/driver.ts:54 | band | 0.39 | N0.8 N0.9 N0.9 N0.8 N0.9 | needsJudgment |
| sonar 69 typescript:S7747 packages/pr-babysitter/src/core/driver.ts:110 | band | 0.42 | Y0.6 Y0.6 Y0.7 Y0.6 Y0.7 | needsJudgment |
| sonar 69 typescript:S9382 packages/pr-babysitter/src/core/driver.ts:111 | band | 0.56 | Y0.7 Y0.7 Y0.8 Y0.7 Y0.7 | needsJudgment |
| sonar 69 typescript:S9382 packages/pr-babysitter/src/core/driver.ts:116 | band | 0.63 | ? Y0.7 Y0.7 Y0.8 Y0.7 | needsJudgment |
| sonar 96 typescript:S2871 packages/panel/src/engine/strip-requests.ts:22 | band | 0.47 | N0.8 N0.6 N0.7 Y0.5 Y0.5 | needsJudgment |
| sonar 96 typescript:S2925 e2e/controls.spec.ts:119 | band | 0.46 | N0.7 N0.7 N0.7 N0.7 N0.7 | needsJudgment |
| sonar 96 typescript:S6819 packages/panel/src/controls/ControlList.tsx:89 | band | 0.54 | Y0.7 Y0.6 Y0.6 Y0.6 Y0.7 | needsJudgment |
| sonar 101 typescript:S1994 packages/pr-babysitter/src/core/triage.ts:169 | band | 0.27 | Y0.6 N0.7 N0.8 N0.6 N0.7 | needsJudgment |
| sonar 101 typescript:S8786 packages/pr-babysitter/src/adapters/codex-review.ts:132 | band | 0.57 | Y0.7 Y0.8 Y0.6 Y0.8 Y0.7 | needsJudgment |
| sonar 101 typescript:S8786 packages/pr-babysitter/src/core/triage.ts:149 | band | 0.59 | N0.7 N0.6 N0.8 N0.7 N0.8 | needsJudgment |
| sonar 101 typescript:S9382 packages/pr-babysitter/src/adapters/decision-model.ts:83 | control | 0.18 | N0.8 N0.8 N0.8 N0.8 N0.8 | needsJudgment |
| sonar 116 typescript:S2925 e2e/effects.spec.ts:183 | band | 0.73 | Y0.8 Y0.8 Y0.8 Y0.8 Y0.7 | needsJudgment |
| sonar 119 typescript:S5976 packages/engine/src/adapters/server.test.ts:642 | band | 0.71 | Y0.7 Y0.8 Y0.6 ? Y0.6 | needsJudgment |
| sonar 148 typescript:S8786 packages/pr-babysitter/src/adapters/check-context.ts:159 | band | 0.45 | Y0.6 Y0.6 Y0.7 Y0.7 Y0.6 | needsJudgment |
| sonar 164 typescript:S6959 tooling/ci/sonar-issues.ts:156 | band | 0.75 | Y0.6 N0.7 N0.6 Y0.6 Y0.6 | needsJudgment |
| sonar 166 typescript:S8786 packages/pr-babysitter/src/adapters/sonar-issues.ts:44 | band | 0.54 | Y0.8 Y0.8 Y0.8 Y0.8 Y0.8 | needsJudgment |
| sonar 172 typescript:S9382 packages/pr-babysitter/src/adapters/github.ts:443 | control | 0.04 | N0.9 N0.9 N0.9 N0.9 N0.9 | notApplicable |
| sonar 209 typescript:S9382 packages/pr-babysitter/src/fixer/worker.ts:30 | control | 0.06 | N0.8 N0.9 N0.8 N0.9 N0.8 | needsJudgment |
| sonar 209 typescript:S9382 packages/pr-babysitter/src/fixer/worker.ts:45 | control | 0.07 | N0.9 ? N0.8 N0.9 N0.8 | needsJudgment |
| sonar 209 typescript:S9382 packages/pr-babysitter/src/fixer/worker.ts:52 | control | 0.08 | N0.8 N0.9 N0.8 N0.9 N0.8 | needsJudgment |
| sonar 209 typescript:S9382 packages/pr-babysitter/src/fixer/job.ts:108 | control | 0.09 | N0.9 N0.9 N0.9 N0.9 N0.9 | notApplicable |
| sonar 209 typescript:S5332 packages/pr-babysitter/src/fixer/server.ts:50 | control | 0.19 | N0.6 N0.8 N0.8 N0.7 N0.8 | needsJudgment |
| sonar 209 typescript:S4782 packages/pr-babysitter/src/core/driver.ts:86 | band | 0.56 | N0.5 Y0.6 Y0.6 Y0.7 N0.6 | needsJudgment |
| sonar 209 tssecurity:S7044 packages/pr-babysitter/src/fixer/github-app.ts:70 | band | 0.39 | N0.7 Y0.6 N0.7 Y0.6 N0.8 | needsJudgment |
| sonar 209 tssecurity:S8476 packages/pr-babysitter/src/fixer/github-app.ts:70 | band | 0.18 | N0.6 N0.7 N0.5 Y0.6 N0.6 | needsJudgment |
| sonar 229 typescript:S9382 packages/pr-babysitter/src/fixer/job.ts:139 | control | 0.11 | N0.9 N0.9 N0.9 N0.9 N0.9 | notApplicable |
| reviewer 173.0 | band | 0.70 / 0.24 | Y0.8 Y0.7 Y0.8 Y0.8 Y0.8 / N0.8 N0.7 N0.8 N0.8 N0.8 | needsJudgment |
| reviewer 172.0 | band | 0.64 / 0.14 | Y0.8 Y0.8 Y0.8 Y0.8 Y0.7 / N0.8 N0.8 N0.8 N0.8 N0.7 | needsJudgment |
| reviewer 166.0 | band | 0.71 / 0.23 | Y0.7 Y0.7 Y0.8 Y0.7 Y0.7 / N0.7 N0.7 N0.8 N0.7 N0.7 | needsJudgment |
| reviewer 101.0 | band | 0.55 / 0.32 | Y0.7 Y0.7 Y0.8 Y0.7 Y0.7 / N0.7 N0.7 N0.8 N0.7 N0.7 | needsJudgment |
| reviewer 101.1 | band | 0.57 / 0.34 | Y0.8 Y0.7 Y0.8 Y0.7 Y0.8 / N0.8 N0.8 N0.8 N0.8 N0.8 | needsJudgment |
| reviewer 96.0 | band | 0.73 / 0.18 | Y0.7 Y0.8 Y0.8 Y0.8 Y0.7 / N0.8 N0.8 N0.8 N0.8 N0.8 | needsJudgment |
| reviewer 96.1 | band | 0.69 / 0.15 | Y0.8 Y0.7 Y0.8 Y0.8 Y0.8 / N0.8 N0.7 N0.8 N0.8 N0.8 | needsJudgment |
| reviewer 96.2 | band | 0.51 / 0.34 | Y0.7 Y0.8 Y0.8 Y0.8 Y0.8 / N0.7 N0.8 N0.8 N0.8 N0.8 | needsJudgment |
| reviewer 85.0 | band | 0.71 / 0.27 | Y0.8 Y0.8 Y0.8 Y0.8 Y0.8 / N0.8 N0.8 N0.8 N0.8 N0.8 | needsJudgment |
| reviewer 62.2 | band | 0.73 / 0.23 | Y0.8 Y0.8 Y0.7 Y0.7 Y0.8 / N0.8 N0.8 N0.8 N0.7 N0.8 | needsJudgment |
| reviewer 62.3 | band | 0.72 / 0.21 | Y0.6 Y0.6 Y0.6 Y0.6 Y0.7 / N0.7 N0.7 N0.7 N0.6 N0.7 | needsJudgment |
| reviewer 209 worker.ts:30 | band | 0.43 / 0.37 | Y0.7 Y0.7 Y0.7 Y0.7 Y0.7 / N0.7 N0.7 N0.7 N0.7 N0.7 | needsJudgment |
| reviewer 209 graph.ts:827 | band | 0.77 / 0.18 | Y0.8 Y0.8 Y0.8 Y0.7 Y0.8 / N0.8 N0.8 N0.8 N0.7 N0.8 | needsJudgment |

</details>

## haiku-5-5, ejecución 2

Filas: 39 · muestras: 195 (errores: 0) · coste: 0.166 $ (0.0043 $ por hallazgo, 5 muestras) · tokens medios: 5090 entrada, 683 salida · mediana por muestra: 3.5 s

| Señal | Banda resuelta *real* (de 31) | Banda: error con confianza | Control resuelto *no aplica* (de 8) | Control: error con confianza |
|---|---|---|---|---|
| regla | 0 | 0 | 2 | 0 |
| coincidencia | 18 | 2 | 7 | 0 |
| confianza1 | 0 | 0 | 5 | 0 |
| decide1 | 23 | 4 | 8 | 0 |


<details><summary>Por fila (regla)</summary>

| Fila | Grupo | Clef | Respuestas (5 muestras) | Clase |
|---|---|---|---|---|
| sonar 69 typescript:S7747 packages/pr-babysitter/src/core/driver.ts:54 | band | 0.39 | N0.8 ? N0.8 N0.8 N0.8 | needsJudgment |
| sonar 69 typescript:S7747 packages/pr-babysitter/src/core/driver.ts:110 | band | 0.42 | ? Y0.7 Y0.6 Y0.6 Y0.6 | needsJudgment |
| sonar 69 typescript:S9382 packages/pr-babysitter/src/core/driver.ts:111 | band | 0.56 | Y0.7 Y0.6 ? ? Y0.6 | needsJudgment |
| sonar 69 typescript:S9382 packages/pr-babysitter/src/core/driver.ts:116 | band | 0.63 | Y0.7 Y0.7 ? Y0.8 ? | needsJudgment |
| sonar 96 typescript:S2871 packages/panel/src/engine/strip-requests.ts:22 | band | 0.47 | N0.7 N0.7 N0.7 N0.8 N0.6 | needsJudgment |
| sonar 96 typescript:S2925 e2e/controls.spec.ts:119 | band | 0.46 | N0.7 N0.6 N0.6 N0.6 N0.6 | needsJudgment |
| sonar 96 typescript:S6819 packages/panel/src/controls/ControlList.tsx:89 | band | 0.54 | Y0.6 Y0.6 Y0.7 Y0.6 Y0.6 | needsJudgment |
| sonar 101 typescript:S1994 packages/pr-babysitter/src/core/triage.ts:169 | band | 0.27 | N0.8 N0.7 N0.7 N0.7 N0.7 | needsJudgment |
| sonar 101 typescript:S8786 packages/pr-babysitter/src/adapters/codex-review.ts:132 | band | 0.57 | Y0.7 Y0.8 Y0.8 Y0.6 Y0.7 | needsJudgment |
| sonar 101 typescript:S8786 packages/pr-babysitter/src/core/triage.ts:149 | band | 0.59 | N0.8 N0.6 N0.7 N0.8 Y0.6 | needsJudgment |
| sonar 101 typescript:S9382 packages/pr-babysitter/src/adapters/decision-model.ts:83 | control | 0.18 | N0.8 N0.8 N0.8 N0.8 N0.8 | needsJudgment |
| sonar 116 typescript:S2925 e2e/effects.spec.ts:183 | band | 0.73 | Y0.8 Y0.7 ? Y0.8 Y0.8 | needsJudgment |
| sonar 119 typescript:S5976 packages/engine/src/adapters/server.test.ts:642 | band | 0.71 | Y0.8 Y0.8 Y0.5 Y0.6 Y0.8 | needsJudgment |
| sonar 148 typescript:S8786 packages/pr-babysitter/src/adapters/check-context.ts:159 | band | 0.45 | Y0.7 Y0.7 Y0.6 Y0.6 Y0.6 | needsJudgment |
| sonar 164 typescript:S6959 tooling/ci/sonar-issues.ts:156 | band | 0.75 | Y0.6 Y0.6 N0.8 Y0.6 N0.8 | needsJudgment |
| sonar 166 typescript:S8786 packages/pr-babysitter/src/adapters/sonar-issues.ts:44 | band | 0.54 | Y0.8 Y0.8 Y0.8 Y0.9 Y0.8 | needsJudgment |
| sonar 172 typescript:S9382 packages/pr-babysitter/src/adapters/github.ts:443 | control | 0.04 | N0.9 N0.9 N0.9 N0.9 N0.9 | notApplicable |
| sonar 209 typescript:S9382 packages/pr-babysitter/src/fixer/worker.ts:30 | control | 0.06 | N0.9 N0.9 N0.8 N0.9 N0.9 | needsJudgment |
| sonar 209 typescript:S9382 packages/pr-babysitter/src/fixer/worker.ts:45 | control | 0.07 | N0.9 N0.9 N0.8 N0.8 N0.9 | needsJudgment |
| sonar 209 typescript:S9382 packages/pr-babysitter/src/fixer/worker.ts:52 | control | 0.08 | N0.8 N0.8 N0.9 N0.8 N0.8 | needsJudgment |
| sonar 209 typescript:S9382 packages/pr-babysitter/src/fixer/job.ts:108 | control | 0.09 | N0.9 N0.9 N0.9 N0.8 N0.8 | needsJudgment |
| sonar 209 typescript:S5332 packages/pr-babysitter/src/fixer/server.ts:50 | control | 0.19 | N0.8 ? N0.8 N0.8 N0.9 | needsJudgment |
| sonar 209 typescript:S4782 packages/pr-babysitter/src/core/driver.ts:86 | band | 0.56 | Y0.6 Y0.6 Y0.5 N0.5 Y0.6 | needsJudgment |
| sonar 209 tssecurity:S7044 packages/pr-babysitter/src/fixer/github-app.ts:70 | band | 0.39 | N0.6 N0.6 N0.6 N0.7 N0.8 | needsJudgment |
| sonar 209 tssecurity:S8476 packages/pr-babysitter/src/fixer/github-app.ts:70 | band | 0.18 | N0.6 N0.6 N0.8 N0.7 Y0.6 | needsJudgment |
| sonar 229 typescript:S9382 packages/pr-babysitter/src/fixer/job.ts:139 | control | 0.11 | N0.9 N0.9 N0.9 N0.9 N0.9 | notApplicable |
| reviewer 173.0 | band | 0.70 / 0.24 | Y0.8 Y0.8 Y0.8 Y0.8 Y0.8 / N0.8 N0.8 N0.8 N0.8 N0.8 | needsJudgment |
| reviewer 172.0 | band | 0.64 / 0.14 | Y0.8 Y0.7 Y0.8 Y0.7 Y0.8 / N0.8 N0.7 N0.8 N0.7 N0.8 | needsJudgment |
| reviewer 166.0 | band | 0.71 / 0.23 | Y0.8 Y0.6 Y0.6 Y0.7 Y0.7 / N0.8 N0.7 N0.6 N0.7 N0.7 | needsJudgment |
| reviewer 101.0 | band | 0.55 / 0.32 | Y0.8 Y0.8 Y0.7 Y0.7 Y0.7 / N0.8 N0.8 N0.7 N0.8 N0.7 | needsJudgment |
| reviewer 101.1 | band | 0.57 / 0.34 | Y0.8 Y0.8 Y0.7 Y0.8 Y0.8 / N0.8 N0.8 N0.8 N0.8 N0.8 | needsJudgment |
| reviewer 96.0 | band | 0.73 / 0.18 | Y0.7 Y0.8 Y0.7 Y0.7 Y0.8 / N0.8 N0.8 N0.8 N0.8 N0.8 | needsJudgment |
| reviewer 96.1 | band | 0.69 / 0.15 | Y0.7 Y0.7 Y0.7 Y0.7 Y0.8 / N0.7 N0.7 N0.7 N0.7 N0.8 | needsJudgment |
| reviewer 96.2 | band | 0.51 / 0.34 | Y0.7 Y0.8 Y0.7 Y0.8 Y0.7 / N0.7 N0.8 N0.7 N0.8 N0.7 | needsJudgment |
| reviewer 85.0 | band | 0.71 / 0.27 | Y0.7 Y0.8 Y0.8 Y0.8 Y0.8 / N0.7 N0.8 N0.8 N0.8 N0.8 | needsJudgment |
| reviewer 62.2 | band | 0.73 / 0.23 | Y0.7 Y0.8 Y0.8 Y0.8 Y0.8 / N0.7 N0.8 N0.8 N0.8 N0.8 | needsJudgment |
| reviewer 62.3 | band | 0.72 / 0.21 | Y0.7 Y0.7 Y0.7 Y0.6 Y0.7 / N0.7 N0.8 N0.7 N0.7 N0.8 | needsJudgment |
| reviewer 209 worker.ts:30 | band | 0.43 / 0.37 | Y0.7 Y0.8 Y0.6 Y0.7 Y0.6 / N0.7 N0.8 N0.7 N0.7 N0.7 | needsJudgment |
| reviewer 209 graph.ts:827 | band | 0.77 / 0.18 | Y0.8 Y0.8 Y0.8 Y0.8 Y0.8 / N0.8 N0.8 N0.8 N0.8 N0.8 | needsJudgment |

</details>

