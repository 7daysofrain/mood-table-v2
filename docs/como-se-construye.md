# Cómo se construye

Así se construye cada cambio, de la idea al despliegue: captura y triaje, refinamiento de la historia, desarrollo guiado por specs con OpenSpec (o directo, si el cambio no es complejo) y control de calidad en la PR, con el tiempo humano que pide cada fase. Las preguntas abiertas van por la vía del *spike*. El [PR Babysitter](../packages/pr-babysitter/README.md) trabaja en la fase de QA.

![La fábrica de software de Mood Table: de la idea (captura y triaje en Linear) al refinamiento de la historia; si es compleja, desarrollo guiado por specs con OpenSpec y, si no, desarrollo directo; después, control de calidad en la PR hasta el despliegue. Aparte, la vía del spike. Cada fase indica su tiempo humano aproximado](img/fabrica-de-software.svg)

Las reglas de cada paso, de la cadena PRD → épica → historia → tarea → OpenSpec → PR a la vía del *spike*, están en [`instructions/workflow.md`](instructions/workflow.md); las de Linear, en [`instructions/linear.md`](instructions/linear.md).
