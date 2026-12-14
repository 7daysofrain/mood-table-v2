# Tasks

## 1. infra

- [x] 1.1 `docs/pr-babysitter.md` §5.1 («Qué PR atiende»): las PR contra `main` del mantenedor (de una historia, de una tarea de una épica técnica o de un *spike*, y *chores* sin change) y las de Dependabot, sin PR de tarea ni de archivado. Verificación: `grep -n "archivar un change" docs/pr-babysitter.md` no devuelve nada.
- [x] 1.2 Comprobar que el código no depende del tipo de issue enlazada: `issueFor` en `packages/pr-babysitter/src/adapters/linear.ts` toma la issue de `attachmentsForURL` sin filtrar por tipo, y `pnpm exec vitest run packages/pr-babysitter` sigue en verde sin cambios (el paquete no tiene script `test` propio).
- [x] 1.3 `pnpm exec openspec validate pr-story-scope --strict` sin errores.

## Workflow follow-up

- `/opsx:verify` y `/opsx:archive` como últimos commits de la PR (D145); al archivar, los deltas pasan a `openspec/specs/pr-tracking/spec.md` y `openspec/specs/quality-gates/spec.md`.
