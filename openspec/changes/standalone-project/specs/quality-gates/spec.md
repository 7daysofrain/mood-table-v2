## REMOVED Requirements

### Requirement: Las PR de las tareas van contra main y la rama de entrega es una foto de main
**Reason**: Mood Table deja de ser el proyecto del máster y no tiene entregas (D137): las ramas
`feature/entrega-*` y `final-project-JA` se borran, y con ellas el escenario de cierre de entrega.
**Migration**: La parte que sigue vale (las PR van contra `main`) pasa al requisito nuevo «Las PR van
contra main», con su escenario «El agente sabe a qué rama va una tarea». Lo entregado queda en el tag
`lidr-final-project`.

## ADDED Requirements

### Requirement: Las PR van contra main
Las PR de las tareas, las de archivado de OpenSpec y las de Dependabot SHALL ir contra `main`, la
única rama de integración.

> Traza: `MOO-42` («El agente sabe a qué rama va una tarea»), que pasa del requisito anterior sin la
> rama de entrega. `MOO-213` (change `standalone-project`) quita la rama de entrega: D137.

#### Scenario: El agente sabe a qué rama va una tarea
- **GIVEN** una sesión nueva de Claude Code sin el contexto de esta tarea
- **WHEN** se le pregunta a qué rama va la PR de una tarea
- **THEN** responde `main`, citando `linear.md` §7
