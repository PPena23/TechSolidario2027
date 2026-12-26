"""Vetoriza o logotipo oficial (#TECHSOLIDÁRIO em pincel) sem mudar o formato.

Amplia a imagem, suaviza o serrilhado, acha o contorno de cada traço (marching squares)
e grava um SVG com um caminho só. Uso: py -3.12 -I vetorizar-logo.py <entrada.png> <saida.svg>
"""
import sys
sys.setrecursionlimit(100000)
import numpy as np
from PIL import Image, ImageFilter

ESCALA = 8
entrada, saida = sys.argv[1], sys.argv[2]
im = Image.open(entrada).convert('RGBA')
w, h = im.size
# "Quantidade de tinta": opacidade vezes o quanto o pixel é azul de verdade (o canal vermelho baixo).
# Assim os fios claros do pincel seco, que são opacos mas quase brancos, ficam fora da letra.
rgba = np.asarray(im, dtype=np.float64)
tinta = rgba[..., 3] / 255 * np.clip((255 - rgba[..., 0]) / 200, 0, 1) * 255
campo = Image.fromarray(tinta.astype(np.uint8)).resize((w * ESCALA, h * ESCALA), Image.LANCZOS)
campo = campo.filter(ImageFilter.GaussianBlur(ESCALA * float(sys.argv[3] if len(sys.argv) > 3 else 0.3)))
a = np.asarray(campo, dtype=np.float64)
a = np.pad(a, 1)  # borda vazia: todo contorno fecha
NIVEL = float(sys.argv[4]) if len(sys.argv) > 4 else 150.0

H, W = a.shape
tl, tr, br, bl = a[:-1, :-1], a[:-1, 1:], a[1:, 1:], a[1:, :-1]
caso = (tl > NIVEL) * 8 + (tr > NIVEL) * 4 + (br > NIVEL) * 2 + (bl > NIVEL) * 1
ys, xs = np.nonzero((caso > 0) & (caso < 15))

def ponto(y, x, lado):
    # lados: 0 topo, 1 direita, 2 base, 3 esquerda; interpolação linear no nível
    if lado == 0: v0, v1, p0, p1 = a[y, x], a[y, x + 1], (x, y), (x + 1, y)
    elif lado == 1: v0, v1, p0, p1 = a[y, x + 1], a[y + 1, x + 1], (x + 1, y), (x + 1, y + 1)
    elif lado == 2: v0, v1, p0, p1 = a[y + 1, x], a[y + 1, x + 1], (x, y + 1), (x + 1, y + 1)
    else: v0, v1, p0, p1 = a[y, x], a[y + 1, x], (x, y), (x, y + 1)
    t = 0.5 if v1 == v0 else (NIVEL - v0) / (v1 - v0)
    return (round(p0[0] + t * (p1[0] - p0[0]), 3), round(p0[1] + t * (p1[1] - p0[1]), 3))

# segmentos de borda por caso (lados ligados); a ligação abaixo não depende do sentido
TAB = {1: [(3, 2)], 2: [(2, 1)], 3: [(3, 1)], 4: [(1, 0)], 5: [(3, 0), (1, 2)], 6: [(2, 0)], 7: [(3, 0)],
       8: [(0, 3)], 9: [(0, 2)], 10: [(0, 1), (2, 3)], 11: [(0, 1)], 12: [(1, 3)], 13: [(1, 2)], 14: [(2, 3)]}
viz = {}
for y, x in zip(ys.tolist(), xs.tolist()):
    for l0, l1 in TAB[int(caso[y, x])]:
        p0, p1 = ponto(y, x, l0), ponto(y, x, l1)
        if p0 == p1: continue
        viz.setdefault(p0, []).append(p1)
        viz.setdefault(p1, []).append(p0)

laços = []
usados = set()
for ini in list(viz):
    if ini in usados: continue
    laço = [ini]; usados.add(ini); ant = None; cur = ini
    while True:
        seguinte = next((q for q in viz[cur] if q != ant and q not in usados), None)
        if seguinte is None: break
        laço.append(seguinte); usados.add(seguinte); ant, cur = cur, seguinte
    if len(laço) > 8: laços.append(laço)

def rdp(pts, eps):
    if len(pts) < 3: return pts
    p = np.array(pts); s, e = p[0], p[-1]; d = e - s; n = np.hypot(*d)
    q = p - s
    dist = np.abs(d[0] * q[:, 1] - d[1] * q[:, 0]) / n if n else np.hypot(q[:, 0], q[:, 1])
    i = int(np.argmax(dist))
    if dist[i] > eps: return rdp(pts[:i + 1], eps)[:-1] + rdp(pts[i:], eps)
    return [pts[0], pts[-1]]

partes = []
for l in laços:
    meio = len(l) // 2
    pts = rdp(l[:meio + 1], 0.9)[:-1] + rdp(l[meio:] + [l[0]], 0.9)[:-1]
    if len(pts) < 3: continue
    partes.append('M' + 'L'.join(f'{(x - 1) / ESCALA:.2f} {(y - 1) / ESCALA:.2f}' for x, y in pts) + 'Z')

d = ''.join(partes)
open(saida, 'w', encoding='utf-8').write(
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" role="img" aria-label="#TechSolidário">'
    f'<path fill="currentColor" fill-rule="evenodd" d="{d}"/></svg>\n')
print(len(laços), 'contornos;', len(d) // 1024, 'KB de caminho')
