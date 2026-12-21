"""Dibuja un GIF de terminal a partir de comandos reales.

Cada escena es un diccionario con:
  cmd:    lo que se ve escrito después del $ (texto)
  argv:   lo que se ejecuta de verdad (lista)
  input:  respuestas que se envían por la entrada estándar (opcional)
  cwd:    carpeta donde se ejecuta (opcional)
  pausa:  milisegundos que queda la salida en pantalla (opcional)
  ultimas: cuántas líneas finales de la salida mostrar (opcional)
  antes:  función que se llama justo antes de ejecutar (opcional)
Sin argv, la escena solo muestra lo escrito (útil para comentarios con #).
"""

from __future__ import annotations

import os
import re
import subprocess
import textwrap
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

WIDTH, HEIGHT = 1100, 600
MARGIN, LINE, SIZE = 22, 22, 15
BG, FG, PROMPT, GREY = (24, 26, 33), (230, 232, 238), (126, 211, 133), (140, 146, 160)
RED, YELLOW, GREEN, CYAN = (240, 113, 120), (229, 192, 123), (126, 211, 133), (110, 200, 230)
FONTS = [
    "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
    "/Library/Fonts/Menlo.ttc",
    "C:/Windows/Fonts/consola.ttf",
]
COLUMNAS = 108
ETIQUETA = re.compile(r"^\s*[A-ZÁÉÍÓÚÑ][A-Za-zÁÉÍÓÚÑáéíóúñ ]{1,22}: ")


def fuente(negrita: bool = False) -> ImageFont.FreeTypeFont:
    for ruta in FONTS:
        if negrita:
            ruta = ruta.replace("Mono.ttf", "Mono-Bold.ttf")
        if Path(ruta).exists():
            return ImageFont.truetype(ruta, SIZE)
    return ImageFont.load_default()


def color(linea: str) -> tuple[int, int, int]:
    s = linea.strip()
    if s.startswith(("✓", "✔", "Guardado", "¡Bien", "Listo", "Correcto", "Tu pedido")):
        return GREEN
    if s.startswith(("✗", "✘", "Error", "Falta")):
        return RED
    if s.startswith(("!", "Ojo", "Aviso")):
        return YELLOW
    if s.startswith(("?", "i ")):
        return CYAN
    if s.startswith("+"):
        return GREEN
    if s.startswith("~"):
        return YELLOW
    if s.startswith("−"):
        return RED
    if s.startswith(("─", "(")) or linea.startswith("      "):
        return GREY
    return FG


def ejecutar(escena: dict) -> list[str]:
    if escena.get("antes"):
        escena["antes"]()
    if not escena.get("argv"):
        return []
    env = {**os.environ, "NO_COLOR": "1", "COLUMNS": str(COLUMNAS)}
    env.update(escena.get("env", {}))
    r = subprocess.run(
        escena["argv"],
        input=escena.get("input", ""),
        cwd=escena.get("cwd"),
        capture_output=True,
        text=True,
        encoding="utf-8",
        env=env,
    )
    lineas = (r.stdout + r.stderr).rstrip("\n").splitlines()
    if escena.get("ultimas"):
        lineas = lineas[-escena["ultimas"] :]
    salida: list[str] = []
    for linea in lineas:
        if len(linea) <= COLUMNAS:
            salida.append(linea)
            continue
        sangria = " " * (len(linea) - len(linea.lstrip()))
        salida.extend(textwrap.wrap(linea, COLUMNAS, subsequent_indent=sangria) or [""])
    return salida


def cuadro(pantalla: list[tuple[str, tuple]], fnt, cursor: bool, titulo: str) -> Image.Image:
    img = Image.new("RGB", (WIDTH, HEIGHT), BG)
    d = ImageDraw.Draw(img)
    for i, c in enumerate([(255, 95, 86), (255, 189, 46), (39, 201, 63)]):
        d.ellipse((MARGIN + i * 22, 12, MARGIN + i * 22 + 12, 24), fill=c)
    d.text((WIDTH // 2 - fnt.getlength(titulo) / 2, 9), titulo, font=fnt, fill=GREY)
    visibles = pantalla[-((HEIGHT - 50) // LINE) :]
    y = 42
    for texto, col in visibles:
        if texto.startswith("$ "):
            d.text((MARGIN, y), "$", font=fnt, fill=PROMPT)
            d.text((MARGIN + 18, y), texto[2:], font=fnt, fill=FG)
        elif texto.startswith("? ") and col == CYAN:
            d.text((MARGIN, y), "?", font=fnt, fill=CYAN)
            d.text((MARGIN + 18, y), texto[2:], font=fnt, fill=FG)
        elif col == FG and ETIQUETA.match(texto):
            etiqueta = ETIQUETA.match(texto).group(0)
            d.text((MARGIN, y), etiqueta, font=fnt, fill=YELLOW)
            d.text((MARGIN + fnt.getlength(etiqueta), y), texto[len(etiqueta) :], font=fnt, fill=FG)
        else:
            d.text((MARGIN, y), texto, font=fnt, fill=col)
        y += LINE
    if cursor and visibles:
        ultima = visibles[-1][0]
        x = MARGIN + (fnt.getlength(ultima[2:]) + 18 if ultima.startswith("$ ") else 0)
        d.rectangle((x + 2, y - LINE + 3, x + 10, y - 3), fill=GREY)
    return img


def grabar(escenas: list[dict], destino: Path, titulo: str = "terminal") -> None:
    fnt = fuente()
    cuadros: list[Image.Image] = []
    tiempos: list[int] = []
    pantalla: list[tuple[str, tuple]] = []

    def agregar(cursor: bool, ms: int) -> None:
        cuadros.append(cuadro(pantalla, fnt, cursor, titulo))
        tiempos.append(ms)

    for escena in escenas:
        salida = ejecutar(escena)
        cmd = escena["cmd"]
        pantalla.append(("$ ", FG))
        agregar(True, 400)
        paso = max(2, len(cmd) // 18)
        for i in range(paso, len(cmd) + 1, paso):
            pantalla[-1] = ("$ " + cmd[:i], FG)
            agregar(True, 45)
        pantalla[-1] = ("$ " + cmd, FG)
        agregar(True, 350)
        trozo = max(1, len(salida) // 6)
        for i in range(0, len(salida), trozo):
            pantalla.extend((linea, color(linea)) for linea in salida[i : i + trozo])
            agregar(False, 120)
        agregar(False, escena.get("pausa", 3000))
        if escena.get("limpiar", True):
            pantalla.clear()
        else:
            pantalla.append(("", FG))
    pantalla.append(("$ ", FG))
    agregar(True, 1200)

    destino.parent.mkdir(parents=True, exist_ok=True)
    paleta = [c.quantize(colors=64, method=Image.Quantize.MEDIANCUT) for c in cuadros]
    paleta[0].save(destino, save_all=True, append_images=paleta[1:], duration=tiempos, loop=0, optimize=True)
    print(f"{destino} ({destino.stat().st_size // 1024} KB, {len(cuadros)} cuadros)")
