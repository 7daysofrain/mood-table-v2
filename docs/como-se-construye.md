# Cómo se construye

Así se construye cada cambio, de la idea al despliegue. La idea entra por una captura o por una sesión
interactiva que acaba en el PRD de su épica. La historia se refina con dos puertas humanas, se
desarrolla guiada por specs con OpenSpec (o directa, si no es compleja) y pasa el control de calidad
en su PR, una por historia. Las preguntas abiertas van por la vía del *spike*, y el
[PR Babysitter](../packages/pr-babysitter/README.md) acompaña la fase de QA. El diagrama es el proceso
al que se va: algunas piezas, como la vía rápida, todavía no existen.

![La fábrica de software de Mood Table: la idea entra por una captura (/capture) o por una sesión interactiva y /create-prd, y queda en el backlog; la historia se refina con dos puertas humanas y los subagentes poke-holes y verify-story; si es compleja, se desarrolla guiada por specs con OpenSpec y, si no, por la vía rápida; después pasa el control de calidad en su PR, con el PR Babysitter, hasta integrarse y desplegarse. Aparte, la vía del spike, de /create-spike a /close-spike. Cada fase indica su tiempo humano aproximado](img/fabrica-de-software.svg)

Las reglas de cada paso, de la cadena PRD → épica → historia → OpenSpec change → PR a la vía del
*spike*, están en [`instructions/workflow.md`](instructions/workflow.md); las de Linear, en
[`instructions/linear.md`](instructions/linear.md).
