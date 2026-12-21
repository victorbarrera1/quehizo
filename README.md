# quehizo

**Mira en español simple qué cambió el agente de código y vuelve atrás sin saber git.**

![demo de quehizo](docs/demo.gif)

Cuando le pides algo a **Claude Code**, **Codex** u **OpenCode**, el agente crea, cambia y a veces borra archivos. Si recién empiezas, es difícil saber qué tocó, y si no te gusta el resultado, deshacerlo da miedo.

`quehizo` funciona como los puntos de guardado de un videojuego:

1. **Guarda** antes de pedirle algo al agente.
2. **Mira** qué hizo: archivos nuevos, cambiados, movidos y borrados, con las líneas de cada uno.
3. **Vuelve atrás** si no te gustó. No se pierde nada: antes de volver, guarda un respaldo de cómo estaba todo.

Por dentro usa git, pero no necesitas saber git.

## Instalar

Necesitas [Node.js](https://nodejs.org) 20 o más nuevo y [git](https://git-scm.com). Si instalaste Claude Code, Codex u OpenCode con `npm`, ya tienes Node.

```bash
npm install -g github:victorbarrera1/quehizo
```

O sin instalar: `npx github:victorbarrera1/quehizo`.

## Uso

Abre la terminal en la carpeta de tu proyecto:

```bash
quehizo guardar "antes del login"   # punto de guardado
# ...le pides algo al agente...
quehizo                             # qué cambió desde el último punto
quehizo ver index.html              # las líneas que cambiaron en un archivo
quehizo guardar "login listo"       # ¿te gustó? guárdalo
quehizo volver                      # ¿no te gustó? vuelve al último punto
quehizo lista                       # todos los puntos
quehizo volver 3                    # vuelve a un punto más viejo
```

`volver` pregunta antes de hacer algo. Usa `--si` para no preguntar.

### Qué te avisa

| Aviso | Por qué |
|---|---|
| Librerías nuevas en `package.json` | El agente instaló algo: pregúntale para qué sirve. |
| Cambios en `requirements.txt` o `pyproject.toml` | Lo mismo, en Python. |
| Cambios en un archivo `.env` | Ahí suelen ir claves. |
| 3 o más archivos borrados | Si no se lo pediste, conviene volver. |
| 100 o más líneas quitadas de un archivo | Revisa que no haya borrado algo tuyo. |

### Lo que hace por ti la primera vez

- Activa git en la carpeta si no estaba (no sube nada a internet).
- Si git no tiene tu nombre, usa "quehizo" solo en esa carpeta.
- Agrega `.env`, `node_modules/` y `.venv/` a `.gitignore` si existen, para no guardar claves ni librerías descargadas.

## ¿Y si ya uso git?

Funciona igual: cada punto es un commit que empieza con `punto:`. Los commits que hiciste tú o el agente aparecen en `quehizo lista` como `[commit]`, y puedes volver a ellos también. `volver` nunca reescribe la historia: agrega un commit nuevo, así que puedes subir tu rama sin problemas.

## Proyectos hermanos

Forma parte de una serie para aprender a desarrollar con agentes desde cero:

- [arranca](https://github.com/victorbarrera1/arranca): tutorial interactivo de chatbot a agente de código.
- [retoagente](https://github.com/victorbarrera1/retoagente): retos guiados con corrección automática.
- [directo](https://github.com/victorbarrera1/directo): convierte un pedido vago en uno directo.
- [instructivo](https://github.com/victorbarrera1/instructivo): crea y revisa tu CLAUDE.md y AGENTS.md.

## Contribuir

Lee [CONTRIBUTING.md](CONTRIBUTING.md).

## Licencia

[MIT](LICENSE)
