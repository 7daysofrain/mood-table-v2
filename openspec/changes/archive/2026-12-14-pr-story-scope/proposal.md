# Proposal

## Why

Con una PR por historia (D145), la PR ya no enlaza una tarea de Linear sino, casi siempre, la historia,
y ya no hay PR de archivado: el change llega archivado en la misma PR. Dos specs del PR Babysitter
todavía describen el modelo anterior y el próximo change que parta de ellas partiría de algo falso.

Sale de la tarea `MOO-226`, de la épica técnica FS (`MOO-220`).

## What Changes

- `pr-tracking`: el aviso de una PR va a la issue de Linear enlazada a ella (una historia, una tarea de
  una épica técnica o un *spike*), no a «la tarea de la PR». El comportamiento no cambia: el sistema ya
  avisa en cualquier issue a la que esté adjunta la PR.
- `quality-gates`: la PR limpia contra `main` es la de una historia, y el requisito de las PR contra
  `main` deja de nombrar las PR de archivado de OpenSpec.
- `docs/pr-babysitter.md` §5.1 («Qué PR atiende»): sin PR de tarea ni de archivado.

**Non-goals:**

- `pr-triage`: «trabajo de otra tarea» sigue siendo cierto (las épicas EN y FS tienen tareas), y las
  preguntas al modelo de decisión que lo usan están calibradas (D124); cambiarlas es de `MOO-219`.
- El código de `packages/pr-babysitter`: no depende del tipo de issue enlazada.
- Las trazas (`> Traza:`) de los requisitos que no cambian.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `pr-tracking`: el requisito de los avisos por Linear y sus tres escenarios hablan de la issue
  enlazada a la PR, no de su tarea.
- `quality-gates`: la PR limpia contra `main` y el requisito de las PR contra `main` hablan de una
  historia y sin PR de archivado.

## Impact

Solo texto: `openspec/specs/pr-tracking/spec.md`, `openspec/specs/quality-gates/spec.md` (al archivar)
y `docs/pr-babysitter.md` §5.1. Sin código, tests ni dependencias. Sin `design.md`: no hay decisión
técnica que tomar.
