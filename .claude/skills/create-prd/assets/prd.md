# <Título de la épica> · qué y por qué

**ID:** `<ID>` ([documentos fuente](https://github.com/7daysofrain/mood-table-v2/blob/main/docs/instructions/workflow.md#3-fuente-de-verdad-de-cada-cosa)) · **Versión:** 1.0 · **Fecha:** <dd-mmm-aaaa> · **Autor:** <autor>
**Estado:** documento vivo: se actualiza a medida que avanza la épica; el historial de cambios está en
git. Es la fuente de verdad de la épica *<título>* (`MOO-n` en Linear).

> **Qué es este documento.** El *qué* y el *porqué* de la épica: el problema, para quién, qué se
> espera y qué historias salen de aquí. **No** contiene criterios GIVEN/WHEN/THEN (viven en Linear y
> en OpenSpec) ni arquitectura (las decisiones técnicas están en `docs/idea-mood-table.md` §10 y el
> diseño se decide en el OpenSpec change de cada historia). Sus términos están en el glosario del
> [PRD](https://github.com/7daysofrain/mood-table-v2/blob/main/docs/PRD.md) (§8). Lo marcado *(asumido)* no tiene evidencia todavía y hay que confirmarlo.

---

## 1. Problema

### 1.1 De dónde viene

<Qué pasa hoy, a quién le pasa y por qué es un problema.>

**Objetivo:** <una frase>.

### 1.2 Alternativas y por qué se construye

| Alternativa | Por qué no basta |
|---|---|
| Seguir como hoy | <…> |

## 2. Usuarios y valor

| Usuario | Quién es | Qué necesita | Historias |
|---|---|---|---|
| **<Usuario>** | <…> | <…> | <p>H1-<p>Hn |

## 3. Qué se espera

| # | Expectativa | Cómo sabremos que se cumple |
|---|---|---|
| <p>E1 | **<En primera persona del usuario.>** | <Algo que se observa, sin números: los umbrales se fijan en la spec de cada historia.> |

## 4. Historias

Cada <p>H# es una necesidad del usuario. Cómo se parte en historias de Linear, su tamaño y su orden se
deciden en el backlog, no aquí.

- **<p>H1 · <Título>.** Como **<usuario>**, quiero <…>, para <…>. *(<p>E#)*

## 5. Alcance

### 5.1 Primera versión

<Qué <p>H# entran y el mínimo útil.>

### 5.2 Visión (fuera de la primera versión)

- <…>

### 5.3 Fuera por decisión

- <…>

## 6. Supuestos y restricciones

### 6.1 Supuestos

| # | Supuesto |
|---|---|
| <p>A1 | <…> |

### 6.2 Restricciones

- <…>

## 7. Preguntas abiertas

Solo las que cambian lo que nota el usuario. Las de diseño se deciden en el OpenSpec change de cada
historia.

| # | Pregunta | Se resuelve en |
|---|---|---|
| <p>Q1 | <…> | <…> |
