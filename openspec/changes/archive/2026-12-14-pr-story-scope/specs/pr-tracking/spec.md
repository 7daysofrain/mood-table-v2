## REMOVED Requirements

### Requirement: Los avisos llegan por Linear, en la tarea de la PR
**Reason**: con una PR por historia (D145), la PR enlaza una historia, una tarea de una épica técnica o
un *spike*, no siempre una tarea; los nombres de sus escenarios hablaban de la tarea.
**Migration**: lo sustituye «Los avisos llegan por Linear, en la issue enlazada a la PR», con el mismo
comportamiento y sus escenarios renombrados.

## ADDED Requirements

### Requirement: Los avisos llegan por Linear, en la issue enlazada a la PR
Cada aviso de una PR SHALL publicarse como comentario en la issue de Linear enlazada a esa PR,
mencionar al mantenedor e identificar la PR por su número, su título y su enlace. Lo MUST publicar una identidad propia del sistema, no la del
mantenedor. Sin issue enlazada, el aviso SHALL ir al issue buzón del sistema.

> Traza: `MOO-73`; Dependabot: `MOO-200`; la issue enlazada: `MOO-226` (D145).

#### Scenario: Aviso de una PR con issue enlazada
- **GIVEN** el sistema sigue una PR enlazada a una historia de Linear
- **WHEN** el sistema avisa del estado de la PR
- **THEN** la historia tiene un comentario nuevo del PR Babysitter que menciona al mantenedor y lleva el número, el título y el enlace de la PR

#### Scenario: Aviso de una PR sin issue enlazada
- **GIVEN** el sistema sigue una PR que no está enlazada a ninguna issue de Linear
- **WHEN** el sistema avisa del estado de la PR
- **THEN** el comentario va al issue buzón del sistema

#### Scenario: Aviso de una PR de Dependabot (asumido)
- **GIVEN** el sistema sigue una PR de Dependabot, que no está enlazada a ninguna issue de Linear
- **WHEN** el sistema avisa del estado de la PR
- **THEN** el comentario va al issue buzón del sistema y menciona al mantenedor
