# Registro de cambios

Todos los cambios importantes de este proyecto se anotan aquí. El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el proyecto usa [versionado semántico](https://semver.org/lang/es/).

## [Sin publicar]

## [0.1.1] - 2026-12-22

### Corregido

- Al cortar la salida (por ejemplo con `| head`) ya no aparece un error EPIPE.

## [0.1.0] - 2026-12-21

### Agregado

- `quehizo guardar`: puntos de guardado con nombre; activa git si hace falta y protege `.env`, `node_modules/` y `.venv/`.
- `quehizo` y `quehizo ver`: archivos nuevos, cambiados, movidos y borrados con sus líneas, y el detalle de un archivo.
- Avisos de librerías nuevas, archivos `.env`, muchos archivos borrados y muchas líneas quitadas.
- `quehizo lista`: puntos de guardado con fechas como "hace 5 minutos".
- `quehizo volver`: vuelve a cualquier punto sin perder nada, con un respaldo automático y sin reescribir la historia.

[Sin publicar]: https://github.com/victorbarrera1/quehizo/compare/v0.1.1...HEAD
[0.1.1]: https://github.com/victorbarrera1/quehizo/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/victorbarrera1/quehizo/releases/tag/v0.1.0
