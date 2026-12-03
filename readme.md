<h1 align="center">Mood Table</h1>

<p align="center">
  <a href="https://youtu.be/SKcjWI1v5Rw">
    <img src="docs/img/portada.webp" width="900" alt="Portada de Mood Table: el autor en su mesa de DJ, con la Raspberry Pi, el Arduino y la tira LED. Abre el vídeo de la mesa en YouTube">
  </a>
</p>

<p align="center">
  <strong>Instrumento de luz para la mesa de DJ.</strong><br>
  Tiras LED que reaccionan a la música, tocadas en directo desde un panel web, en una Raspberry Pi y sin conexión.
</p>

<p align="center">
  <a href="https://youtu.be/SKcjWI1v5Rw"><img src="https://img.shields.io/badge/v%C3%ADdeo-YouTube-ff0000?logo=youtube&amp;logoColor=white" alt="Vídeo en YouTube"></a>
  <a href="https://github.com/7daysofrain/mood-table-v2/actions/workflows/ci.yml"><img src="https://github.com/7daysofrain/mood-table-v2/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI"></a>
  <a href="https://sonarcloud.io/summary/new_code?id=7daysofrain_mood-table-v2"><img src="https://sonarcloud.io/api/project_badges/measure?project=7daysofrain_mood-table-v2&amp;metric=alert_status" alt="Quality gate de SonarQube"></a>
  <a href="https://sonarcloud.io/summary/new_code?id=7daysofrain_mood-table-v2"><img src="https://sonarcloud.io/api/project_badges/measure?project=7daysofrain_mood-table-v2&amp;metric=coverage" alt="Cobertura"></a>
</p>

## Qué es

Mood Table convierte la mesa de DJ en un instrumento de luz: la tira LED reacciona a la música que suena y el DJ modula esa reacción en tiempo real, igual que modula el sonido con el mixer. Un motor propio en TypeScript pinta las tiras (físicas, por Adalight, o virtuales, en el visor del navegador) con efectos reactivos o de ambiente, y se toca desde un panel web que sirve el propio motor. Un simulador, con audio desde un fichero y tiras virtuales, permite probarlo sin hardware.

**Efectos incluidos:** los tres reactivos de la versión anterior, reescritos en el motor propio, y uno de ambiente, que no usa el audio.

- **Espectro:** cada zona de la tira representa una banda de frecuencia: los graves en el centro y los agudos en los extremos.
- **Energía:** el brillo y la extensión de la luz siguen la energía del audio y los golpes.
- **Scroll:** la energía nace en el centro de la tira y se desplaza hacia los extremos.
- **Respiración** (ambiente): un color que sube y baja despacio, sin audio.

El [vídeo de la mesa](https://youtu.be/SKcjWI1v5Rw) enseña el recorrido completo con la tira física: panel → motor → tira de la mesa → apagar y encender → vuelve al último estado. El qué y el porqué del producto están en el [PRD](docs/PRD.md).

## Arranque rápido (simulador, sin hardware)

Con Node.js 24 (`.nvmrc`) y pnpm (`corepack enable`):

```bash
git clone https://github.com/7daysofrain/mood-table-v2.git
cd mood-table-v2
pnpm install
pnpm dev
```

Abre `http://localhost:5173`: una tira virtual reacciona a un tema de ejemplo. Los detalles, los tests y la instalación en la mesa (Raspberry Pi con una tira real) están en [`docs/instalacion.md`](docs/instalacion.md).

## Documentación

| Documento | Qué cuenta |
|---|---|
| [`docs/PRD.md`](docs/PRD.md) | Qué es el producto y por qué: problema, usuarios, historias, alcance y glosario |
| [`docs/instalacion.md`](docs/instalacion.md) | El simulador en local, los tests y la instalación en la mesa |
| [`HARDWARE_SETUP.md`](HARDWARE_SETUP.md) | El montaje de la mesa: tira, alimentación, controlador Adalight y tarjeta de sonido |
| [`docs/panel.md`](docs/panel.md) | El panel: sus zonas y el recorrido por las funcionalidades |
| [`docs/arquitectura.md`](docs/arquitectura.md) | Arquitectura, componentes, estructura del repo, infraestructura, seguridad y tests |
| [`docs/modelo-de-datos.md`](docs/modelo-de-datos.md) | Qué se declara en la configuración y qué se guarda en SQLite |
| [`docs/api.md`](docs/api.md) | La API HTTP de los mandos ([OpenAPI](docs/openapi.yaml)) |
| [`docs/idea-mood-table.md`](docs/idea-mood-table.md) | Las decisiones del proyecto (D#), con su porqué |
| [`docs/como-se-construye.md`](docs/como-se-construye.md) | Cómo se construye cada cambio, de la idea al despliegue, con IA y OpenSpec |
| [`packages/pr-babysitter/`](packages/pr-babysitter/README.md) | El PR Babysitter, el agente que lleva cada PR hasta dejarla lista para integrar |
