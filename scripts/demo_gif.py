"""Genera docs/demo.gif ejecutando comandos reales de quehizo.

Uso:  pip install pillow && python scripts/demo_gif.py
"""

import json
import subprocess
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gif import grabar  # noqa: E402

RAIZ = Path(__file__).resolve().parent.parent
BIN = ["node", str(RAIZ / "bin" / "quehizo.js")]


def preparar(carpeta: Path) -> None:
    (carpeta / "index.html").write_text("<h1>Mi tienda</h1>\n<p>Bienvenida</p>\n", encoding="utf-8")
    (carpeta / "estilos.css").write_text("body { font-family: sans-serif; }\n", encoding="utf-8")
    (carpeta / "ofertas.js").write_text("export const ofertas = [];\n" * 3, encoding="utf-8")
    (carpeta / ".env").write_text("CLAVE_PAGOS=123\n", encoding="utf-8")
    subprocess.run(["git", "init", "-q"], cwd=carpeta, check=True)
    subprocess.run(["git", "config", "user.name", "Vale"], cwd=carpeta, check=True)
    subprocess.run(["git", "config", "user.email", "vale@example.com"], cwd=carpeta, check=True)


def trabajo_del_agente(carpeta: Path):
    def hacer() -> None:
        (carpeta / "index.html").write_text(
            '<h1>Mi tienda</h1>\n<p>Bienvenida</p>\n<a href="login.html">Entrar</a>\n', encoding="utf-8"
        )
        (carpeta / "login.html").write_text("<form>\n  <input name=correo>\n  <button>Entrar</button>\n</form>\n", encoding="utf-8")
        (carpeta / "package.json").write_text(json.dumps({"dependencies": {"express": "^5.1.0"}}), encoding="utf-8")
        (carpeta / "ofertas.js").unlink()

    return hacer


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as tmp:
        tienda = Path(tmp) / "tienda"
        tienda.mkdir()
        preparar(tienda)
        escenas = [
            {"cmd": 'quehizo guardar "antes del login"', "argv": [*BIN, "guardar", "antes del login"], "cwd": tienda, "pausa": 2500, "limpiar": False},
            {"cmd": "# ...el agente agrega un login, instala express y borra ofertas.js", "antes": trabajo_del_agente(tienda), "pausa": 1500, "limpiar": False},
            {"cmd": "quehizo", "argv": BIN, "cwd": tienda, "pausa": 5500},
            {"cmd": "quehizo ver index.html", "argv": [*BIN, "ver", "index.html"], "cwd": tienda, "pausa": 3000, "limpiar": False},
            {"cmd": "quehizo volver", "argv": [*BIN, "volver"], "input": "s\n", "cwd": tienda, "pausa": 3500, "limpiar": False},
            {"cmd": "quehizo lista", "argv": [*BIN, "lista"], "cwd": tienda, "pausa": 3500},
        ]
        grabar(escenas, RAIZ / "docs" / "demo.gif", titulo="quehizo")
