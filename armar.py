"""Une los archivos de src/ en una sola página: index.html.

Los navegadores no dejan cargar módulos sueltos al abrir un archivo con doble clic.
Con todo en un solo HTML, eso funciona.

Uso:  python armar.py [--abrir]
"""
import sys
import webbrowser
from pathlib import Path

RAIZ = Path(__file__).parent
SRC = RAIZ / "src"
SALIDA = RAIZ / "index.html"


def armar() -> Path:
    leer = lambda p: p.read_text(encoding="utf-8")
    partes = sorted(SRC.glob("[0-9][0-9]_*.js"))  # el número del nombre marca el orden
    js = "\n".join(f"// ===== {p.name} =====\n{leer(p)}" for p in partes)
    pagina = leer(SRC / "pagina.html").replace("/*CSS*/", leer(SRC / "estilo.css")).replace("/*JS*/", js)
    SALIDA.write_text(pagina, encoding="utf-8", newline="\n")
    print(f"{SALIDA.name}: {len(partes)} archivos, {SALIDA.stat().st_size / 1024:.0f} KB")
    return SALIDA


if __name__ == "__main__":
    salida = armar()
    if "--abrir" in sys.argv:
        webbrowser.open(salida.as_uri())
