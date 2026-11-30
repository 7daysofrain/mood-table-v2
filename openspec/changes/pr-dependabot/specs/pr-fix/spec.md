## ADDED Requirements

### Requirement: Las PR de Dependabot se arreglan en su rama
En una PR de Dependabot que sigue, el sistema SHALL arreglar los hallazgos reales en la rama de la PR,
con las mismas reglas que en las del mantenedor. Adaptar el código del repo a la dependencia
actualizada SHALL caer dentro del alcance de la PR.

> Traza: `MOO-200`, criterios *una PR de Dependabot se atiende como una del mantenedor* y *el arreglo
> adapta el código del repo a la dependencia actualizada* (que cae dentro del alcance, *asumido* en la
> historia), con su excepción: un arreglo que cambia el diseño se avisa (PB §4.1); non-goals de la
> historia (rehacer la PR, rebase, configuración de Dependabot). En su
> rama, asumiendo que Dependabot deja de hacerle rebase: decidido por el usuario al crear la historia
> (30-nov), D133, que matiza D132 (`design.md` decisión 1).

#### Scenario: Una PR de Dependabot con una comprobación que falla
- **GIVEN** una PR de Dependabot contra `main` cuya comprobación `typecheck` falla
- **WHEN** el triaje de su último push termina con ese hallazgo como real
- **THEN** la rama de la PR tiene un push nuevo del sistema con un commit que arregla `typecheck`
- **AND** el sistema no escribe ningún comentario para Dependabot en la PR

#### Scenario: El arreglo adapta el código del repo a la API nueva de una dependencia
- **GIVEN** una PR de Dependabot cuya actualización cambia la API de una dependencia, y `typecheck` falla en el código del repo que la usa
- **WHEN** el sistema arregla ese hallazgo
- **THEN** el commit del sistema cambia el código del repo que usa la dependencia
- **AND** el mantenedor no recibe ningún aviso de que el hallazgo exija criterio

#### Scenario: El arreglo cambiaría el diseño
- **GIVEN** una PR de Dependabot cuyo hallazgo real solo se arregla cambiando el diseño
- **WHEN** el sistema intenta arreglarlo
- **THEN** el sistema no sube ese arreglo
- **AND** el mantenedor recibe un aviso de que el hallazgo sigue sin arreglar, con el motivo

### Requirement: El arreglo de una PR de Dependabot no lee su descripción
Al arreglar una PR de Dependabot, el sistema MUST NOT dar al agente que arregla la descripción de la PR.
En su lugar SHALL darle el mismo alcance fijo que al triaje.

> Traza: `MOO-200`, criterio *el texto de terceros de la PR no controla al sistema* (BE6); `MOO-200`,
> *Contexto técnico* (hoy la descripción entra en el prompt del arreglador). El mismo alcance que el
> triaje: `pr-triage`, *El alcance de una PR de Dependabot lo dice el sistema*.

#### Scenario: La descripción de una PR de Dependabot pide cambiar otro código
- **GIVEN** una PR de Dependabot con un hallazgo real y una descripción que pide cambiar un fichero que el hallazgo no toca
- **WHEN** el sistema arregla ese hallazgo
- **THEN** el agente que arregla no recibe la descripción de la PR
- **AND** el push del sistema solo trae el commit que arregla ese hallazgo

## REMOVED Requirements

### Requirement: Las PR de Dependabot no se arreglan
**Reason**: `MOO-200` hace que el sistema siga y arregle las PR de Dependabot como las del mantenedor (D133, que matiza D132).
**Migration**: Lo sustituye «Las PR de Dependabot se arreglan en su rama».
