"""Prepara o logotipo oficial (arquivo do Pedro) para o site, sem mudar o desenho.

Zera os pixels quase transparentes (o "brilho" sujo da borda), corta as margens vazias e gera:
- logo original (cores do arquivo) para fundos claros;
- logo claro (mesma textura, azul mais claro) para fundos azul-escuro;
- ícone da aba com o "#" do próprio logo.
Uso: py -3.12 -I preparar-logo.py <logo.png> <pasta-public-img-marca> <favicon.png>
"""
import sys
import numpy as np
from PIL import Image

origem, pasta, favicon = sys.argv[1], sys.argv[2], sys.argv[3]
a = np.asarray(Image.open(origem).convert('RGBA')).copy()
a[a[..., 3] < 12] = 0
ys, xs = np.nonzero(a[..., 3])
a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
h, w = a.shape[:2]
print('recorte', w, 'x', h)

ALTURA = 144  # 3x a altura do rodapé (h-12 = 48 px): nítido em telas de alta densidade e leve
def salvar(arr, nome):
    im = Image.fromarray(arr, 'RGBA').resize((round(w * ALTURA / h), ALTURA), Image.LANCZOS)
    im.save(f'{pasta}/{nome}.webp', 'WEBP', quality=86, method=6)
    return im.size

print('original', salvar(a, 'logo-techsolidario'))
claro = a.copy()
rgb = claro[..., :3].astype(float)
claro[..., :3] = np.clip(255 - (255 - rgb) * 0.62, 0, 255).astype(np.uint8)  # mesma textura, azul mais claro
print('claro', salvar(claro, 'logo-techsolidario-claro'))

# Ícone da aba: o "#" é o primeiro bloco de tinta, até a primeira coluna vazia.
# O "#" encosta no "T": corta na coluna com menos tinta entre 9% e 12% da largura.
tinta = (a[..., 3] > 40).sum(axis=0)
ini_busca, fim_busca = int(w * 0.09), int(w * 0.12)
fim = ini_busca + int(np.argmin(tinta[ini_busca:fim_busca]))
cerq = a[:, :fim].copy()
# tira o pedaço do "T" que invadiu a coluna do corte: fica só o maior bloco de tinta à esquerda
cerq[..., 3][:, int(fim * 0.97):] = 0
ys2, xs2 = np.nonzero(cerq[..., 3])
cerq = cerq[ys2.min():ys2.max() + 1, xs2.min():xs2.max() + 1]
ch, cw = cerq.shape[:2]
lado = max(ch, cw) + 8
quad = np.zeros((lado, lado, 4), np.uint8)
quad[(lado - ch) // 2:(lado - ch) // 2 + ch, (lado - cw) // 2:(lado - cw) // 2 + cw] = cerq
Image.fromarray(quad, 'RGBA').resize((64, 64), Image.LANCZOS).save(favicon, optimize=True)
print('favicon do #', cw, 'x', ch)
