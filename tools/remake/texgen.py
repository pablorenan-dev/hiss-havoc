"""Gerador de texturas PBR procedurais do Hiss Havoc: A Muda.

Tudo sai de ruído e geometria calculados aqui (sem foto, sem asset de terceiros).
Cada material gera três mapas que repetem sem emenda:
  <nome>_albedo.jpg   cor (sRGB)
  <nome>_normal.jpg   normal em espaço tangente (convenção OpenGL, +Y pra cima)
  <nome>_orm.jpg      R = oclusão, G = rugosidade, B = metal

Uso: python3 tools/remake/texgen.py game/assets/tex
"""
import os
import sys

import numpy as np
from PIL import Image

RNG = np.random.default_rng(1987)


# ---------- ruído que repete sem emenda ----------

def fractal(n, beta=2.0, seed=None, aniso=(1.0, 1.0)):
    """Ruído fractal por síntese espectral: repete nas bordas por construção."""
    rng = np.random.default_rng(seed) if seed is not None else RNG
    white = rng.standard_normal((n, n))
    fy = np.fft.fftfreq(n)[:, None] * aniso[1]
    fx = np.fft.fftfreq(n)[None, :] * aniso[0]
    f = np.sqrt(fx * fx + fy * fy)
    f[0, 0] = 1.0
    spec = np.fft.fft2(white) / (f ** (beta / 2.0))
    spec[0, 0] = 0
    out = np.real(np.fft.ifft2(spec))
    out -= out.min()
    out /= out.max() + 1e-9
    return out


def band(n, lo, hi, seed=None):
    """Ruído só com frequências entre lo e hi (em ciclos por imagem)."""
    rng = np.random.default_rng(seed) if seed is not None else RNG
    white = rng.standard_normal((n, n))
    fy = np.fft.fftfreq(n)[:, None] * n
    fx = np.fft.fftfreq(n)[None, :] * n
    f = np.sqrt(fx * fx + fy * fy)
    mask = ((f >= lo) & (f <= hi)).astype(float)
    out = np.real(np.fft.ifft2(np.fft.fft2(white) * mask))
    out -= out.min()
    out /= out.max() + 1e-9
    return out


def voronoi(n, cells, seed=None, jitter=0.85):
    """Células de Voronoi que repetem: devolve (F1, F2, id da célula)."""
    rng = np.random.default_rng(seed) if seed is not None else RNG
    pts = []
    for gy in range(cells):
        for gx in range(cells):
            pts.append(((gx + 0.5 + (rng.random() - 0.5) * jitter) / cells,
                        (gy + 0.5 + (rng.random() - 0.5) * jitter) / cells))
    pts = np.array(pts)
    ys, xs = np.mgrid[0:n, 0:n] / n
    f1 = np.full((n, n), 9.0)
    f2 = np.full((n, n), 9.0)
    ident = np.zeros((n, n), dtype=int)
    for i, (px, py) in enumerate(pts):
        dx = np.abs(xs - px)
        dx = np.minimum(dx, 1 - dx)
        dy = np.abs(ys - py)
        dy = np.minimum(dy, 1 - dy)
        d = np.sqrt(dx * dx + dy * dy)
        closer = d < f1
        f2 = np.where(closer, f1, np.minimum(f2, d))
        ident = np.where(closer, i, ident)
        f1 = np.where(closer, d, f1)
    return f1, f2, ident


def blur(a, r=1):
    """Desfoque de caixa com borda que dá a volta."""
    out = a.copy()
    for _ in range(r):
        out = (out + np.roll(out, 1, 0) + np.roll(out, -1, 0) + np.roll(out, 1, 1) + np.roll(out, -1, 1)) / 5.0
    return out


def normal_from_height(h, strength):
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * strength
    gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * strength
    nz = np.ones_like(h)
    # OpenGL: verde aponta pra cima na imagem (v cresce pra cima), e a linha 0 da imagem fica em cima
    n = np.stack([-gx, gy, nz], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return (n * 0.5 + 0.5)


def mix(a, b, t):
    t = np.clip(t, 0, 1)[..., None] if np.ndim(t) == 2 else t
    return a * (1 - t) + b * t


def col(hexs):
    hexs = hexs.lstrip('#')
    return np.array([int(hexs[i:i + 2], 16) / 255.0 for i in (0, 2, 4)])


def save(out, name, albedo, height, rough, ao=None, metal=None, nstr=4.0):
    n = albedo.shape[0]
    if ao is None:
        ao = np.ones((n, n))
    if metal is None:
        metal = np.zeros((n, n))
    a8 = (np.clip(albedo, 0, 1) ** (1 / 1.0) * 255).astype(np.uint8)
    Image.fromarray(a8).save(os.path.join(out, name + '_albedo.jpg'), quality=90)
    nm = (normal_from_height(height, nstr) * 255).astype(np.uint8)
    Image.fromarray(nm).save(os.path.join(out, name + '_normal.jpg'), quality=92)
    orm = np.stack([np.clip(ao, 0, 1), np.clip(rough, 0, 1), np.clip(metal, 0, 1)], -1)
    Image.fromarray((orm * 255).astype(np.uint8)).save(os.path.join(out, name + '_orm.jpg'), quality=90)
    print('ok', name)


# ---------- materiais ----------

def plaster(out, n=1024):
    """Cal branca velha de casa enxaimel: manchas de chuva escorrendo, reboco caído mostrando tijolo."""
    base = fractal(n, 2.2, 1)
    fine = band(n, 60, 260, 2)
    streak = fractal(n, 2.0, 3, aniso=(0.35, 6.0))  # riscos verticais de água
    patch = fractal(n, 2.6, 4)
    holes = (patch > 0.74).astype(float)
    holes = blur(holes, 3)
    brick_u = (np.mgrid[0:n, 0:n][1] / n * 16 + (np.mgrid[0:n, 0:n][0] // (n // 32) % 2) * 0.5) % 1
    brick_v = (np.mgrid[0:n, 0:n][0] / n * 32) % 1
    mortar = ((brick_u < 0.06) | (brick_v < 0.12)).astype(float)
    white = col('d9d4c6')
    grime = col('6f6a58')
    green = col('4e5a3c')
    brick = col('7a3b28')
    alb = np.ones((n, n, 3)) * white
    alb = mix(alb, grime, (streak - 0.45) * 1.8 * (0.5 + base))
    alb = mix(alb, green, (fractal(n, 2.4, 5) - 0.68) * 3)
    alb *= (0.9 + 0.12 * fine)[..., None]
    bcol = mix(np.ones((n, n, 3)) * brick, col('5d5850'), mortar)
    alb = mix(alb, bcol * (0.8 + 0.3 * fine)[..., None], holes)
    h = 0.5 * base + 0.25 * fine - holes * 0.6 - mortar * holes * 0.2
    rough = 0.82 + 0.1 * fine - 0.25 * np.clip((streak - 0.6) * 2, 0, 1)
    ao = 1 - holes * 0.35 - mortar * holes * 0.3
    save(out, 'plaster', alb, h, rough, ao, nstr=3.0)


def timber(out, n=512):
    """Madeira escura das vigas: veio comprido, rachaduras."""
    grain = fractal(n, 2.0, 11, aniso=(0.05, 3.0))
    rings = np.sin(grain * 60) * 0.5 + 0.5
    cracks = band(n, 2, 12, 12)
    crack = np.clip(1 - np.abs(cracks - 0.5) * 40, 0, 1) * (fractal(n, 2, 13, aniso=(0.2, 2)) > 0.55)
    c1 = col('3a2a1d')
    c2 = col('21170f')
    alb = mix(np.ones((n, n, 3)) * c1, c2, rings * 0.7 + fractal(n, 2.4, 14) * 0.4)
    alb = mix(alb, col('0b0806'), crack)
    h = rings * 0.3 + grain * 0.4 - crack * 0.8
    rough = 0.78 + rings * 0.12
    save(out, 'timber', alb, h, rough, 1 - crack * 0.6, nstr=4.0)


def planks(out, n=1024):
    """Tábuas de assoalho gastas."""
    ys, xs = np.mgrid[0:n, 0:n] / n
    boards = 8
    bi = np.floor(xs * boards)
    off = (bi * 0.37) % 1
    grain = fractal(n, 2.0, 21, aniso=(0.06, 4.0))
    rings = np.sin((grain * 50 + bi * 3.1)) * 0.5 + 0.5
    seam_x = np.abs((xs * boards) % 1 - 0.5) > 0.485
    seam_y = np.abs(((ys + off) * 2) % 1 - 0.5) > 0.494
    seam = (seam_x | seam_y).astype(float)
    tint = (np.sin(bi * 12.9898) * 43758.5453) % 1
    c1 = col('5a4128')
    c2 = col('3b2a19')
    alb = mix(np.ones((n, n, 3)) * c1, c2, rings * 0.55 + tint[..., ] * 0.35)
    wear = fractal(n, 2.6, 22)
    alb = mix(alb, col('7a6448'), np.clip((wear - 0.62) * 2.5, 0, 1) * 0.6)
    alb = mix(alb, col('120c07'), seam)
    h = rings * 0.2 + grain * 0.3 - seam * 0.9
    rough = 0.72 + 0.15 * rings - 0.15 * np.clip((wear - 0.62) * 2.5, 0, 1)
    save(out, 'planks', alb, h, rough, 1 - seam * 0.5, nstr=3.5)


def rooftile(out, n=512):
    """Telha de barro capa-canal escurecida por musgo."""
    ys, xs = np.mgrid[0:n, 0:n] / n
    rows = 8
    cols_ = 6
    v = (ys * rows) % 1
    row = np.floor(ys * rows)
    u = (xs * cols_ + (row % 2) * 0.5) % 1
    curve = np.sin(u * np.pi) ** 0.7
    lip = np.clip((v - 0.86) * 8, 0, 1)
    h = curve * (0.4 + 0.6 * v) - lip * 0.5
    tid = ((np.floor(xs * cols_ + (row % 2) * 0.5) * 7.3 + row * 3.7) * 12.9898) % 1
    c = mix(np.ones((n, n, 3)) * col('7b3c24'), col('4a2416'), tid * 0.6)
    moss = fractal(n, 2.3, 31)
    c = mix(c, col('2f3a1f'), np.clip((moss - 0.55) * 2.6, 0, 0.85) * (1 - curve * 0.4))
    c *= (0.55 + 0.45 * (1 - lip))[..., None] * (0.75 + 0.25 * curve)[..., None]
    rough = 0.65 + 0.25 * moss
    save(out, 'rooftile', c, h + band(n, 40, 200, 32) * 0.1, rough, 0.6 + 0.4 * (1 - lip) * curve, nstr=6.0)


def cobble(out, n=1024):
    """Calçamento de pedra irregular (paralelepípedo velho), com água nas juntas."""
    f1, f2, ident = voronoi(n, 14, 41, 0.6)
    edge = f2 - f1
    stone = np.clip(edge * 22, 0, 1)
    dome = np.sqrt(np.clip(edge * 10, 0, 1))
    tint = (ident * 0.6180339) % 1
    rough_n = band(n, 30, 200, 42)
    alb = mix(np.ones((n, n, 3)) * col('55534d'), col('3a3833'), tint)
    alb = mix(alb, col('6d6a60'), (fractal(n, 2.2, 43) - 0.5) * 1.2)
    alb *= (0.85 + 0.2 * rough_n)[..., None]
    joint = 1 - stone
    alb = mix(alb, col('1a1916'), joint * 0.9)
    h = dome * 0.8 + rough_n * 0.1
    puddle = np.clip((fractal(n, 2.5, 44) - 0.62) * 4, 0, 1)
    rough = 0.6 + 0.25 * rough_n - joint * 0.45 - puddle * 0.45
    save(out, 'cobble', alb, h, rough, 0.55 + 0.45 * stone, nstr=6.0)


def mud(out, n=1024):
    """Chão de terra batida molhada da estrada, com poças."""
    base = fractal(n, 2.1, 51)
    fine = band(n, 50, 300, 52)
    pebbles = band(n, 90, 160, 53)
    peb = np.clip((pebbles - 0.7) * 6, 0, 1)
    puddle = np.clip((fractal(n, 2.6, 54) - 0.6) * 5, 0, 1)
    alb = mix(np.ones((n, n, 3)) * col('3d2f22'), col('2a2118'), base)
    alb = mix(alb, col('5b5246'), peb * 0.7)
    alb *= (0.85 + 0.2 * fine)[..., None]
    alb = mix(alb, col('1d1812'), puddle * 0.7)
    h = base * 0.6 + fine * 0.15 + peb * 0.25 - puddle * 0.5
    h = np.where(puddle > 0.5, h.min(), h)
    rough = 0.85 - 0.75 * puddle + 0.05 * fine
    save(out, 'mud', alb, h, rough, 1 - 0.2 * puddle, nstr=4.0)


def ground(out, n=1024):
    """Chão de campo: grama baixa, folhas de araucária, terra aparecendo."""
    base = fractal(n, 2.0, 61)
    blades = band(n, 120, 380, 62)
    dirt = np.clip((fractal(n, 2.4, 63) - 0.55) * 3, 0, 1)
    alb = mix(np.ones((n, n, 3)) * col('27321a'), col('3d4524'), base)
    alb = mix(alb, col('3a2d1f'), dirt)
    alb *= (0.7 + 0.45 * blades)[..., None]
    needles = np.clip((band(n, 25, 60, 64) - 0.72) * 6, 0, 1)
    alb = mix(alb, col('5a3e22'), needles * 0.6)
    h = blades * 0.4 + base * 0.4 - dirt * 0.2
    rough = 0.9 - 0.15 * dirt
    save(out, 'ground', alb, h, rough, 0.75 + 0.25 * blades, nstr=3.0)


def stoneblock(out, n=1024):
    """Blocos de basalto/arenito da igreja, assentados em fiadas, com musgo nas juntas."""
    ys, xs = np.mgrid[0:n, 0:n] / n
    rows = 6
    row = np.floor(ys * rows)
    v = (ys * rows) % 1
    widths = 3
    u = (xs * widths + (row % 2) * 0.5 + (row % 3) * 0.17) % 1
    bid = np.floor(xs * widths + (row % 2) * 0.5 + (row % 3) * 0.17) + row * 11
    dist = np.minimum(np.minimum(u, 1 - u) * (1.0 / widths) * rows, np.minimum(v, 1 - v))
    face = np.clip(dist * 18, 0, 1)
    chip = fractal(n, 2.2, 71)
    face = np.clip(face - (chip > 0.7) * 0.3, 0, 1)
    tint = (np.sin(bid * 12.9898) * 43758.5453) % 1
    fine = band(n, 60, 300, 72)
    alb = mix(np.ones((n, n, 3)) * col('5a564e'), col('45423c'), tint)
    alb = mix(alb, col('726c60'), (fractal(n, 2.4, 73) - 0.5))
    alb *= (0.82 + 0.25 * fine)[..., None]
    joint = 1 - face
    alb = mix(alb, col('25281c'), joint)
    moss = np.clip((fractal(n, 2.4, 74) - 0.55) * 2.5, 0, 1) * (0.4 + 0.6 * (1 - ys))
    alb = mix(alb, col('2c3a1e'), moss * 0.7)
    h = np.sqrt(face) * 0.7 + chip * 0.2 + fine * 0.1
    rough = 0.78 + 0.15 * fine - joint * 0.2
    save(out, 'stoneblock', alb, h, rough, 0.5 + 0.5 * face, nstr=6.0)


def brick(out, n=1024):
    """Tijolo maciço da estufa de fumo, queimado em cores diferentes."""
    ys, xs = np.mgrid[0:n, 0:n] / n
    rows = 22
    row = np.floor(ys * rows)
    v = (ys * rows) % 1
    cols_ = 8
    u = (xs * cols_ + (row % 2) * 0.5) % 1
    bid = np.floor(xs * cols_ + (row % 2) * 0.5) * 5 + row * 17
    face = ((u > 0.04) & (u < 0.96) & (v > 0.12) & (v < 0.9)).astype(float)
    face = blur(face, 2)
    tint = (np.sin(bid * 78.233) * 43758.5453) % 1
    fine = band(n, 70, 300, 81)
    c = mix(np.ones((n, n, 3)) * col('6b2e1e'), col('3f1c12'), tint)
    c = mix(c, col('8a4a30'), np.clip(tint - 0.75, 0, 1) * 3)
    soot = np.clip((fractal(n, 2.2, 82) - 0.45) * 2, 0, 1) * (1 - ys) ** 0.5
    c = mix(c, col('1b1512'), soot * 0.75)
    c *= (0.8 + 0.3 * fine)[..., None]
    c = mix(c, col('4a463e') * (0.7 + 0.3 * fine)[..., None], 1 - face)
    h = face * 0.6 + fine * 0.2
    rough = 0.85 + 0.1 * fine
    save(out, 'brick', c, h, rough, 0.6 + 0.4 * face, nstr=5.0)


def wallpaper(out, n=512):
    """Papel de parede antigo de florzinha, desbotado, descascando."""
    ys, xs = np.mgrid[0:n, 0:n] / n
    k = 6
    cx = (xs * k) % 1 - 0.5
    cy = (ys * k * 1.5) % 1 - 0.5
    r = np.sqrt(cx * cx + cy * cy)
    ang = np.arctan2(cy, cx)
    petal = np.clip(1 - np.abs(r - 0.18 - 0.06 * np.cos(ang * 5)) * 30, 0, 1)
    stripe = (np.abs(((xs * k) % 1) - 0.5) < 0.015).astype(float)
    base = col('6d6a4e')
    c = np.ones((n, n, 3)) * base
    c = mix(c, col('8c6e57'), petal * 0.6)
    c = mix(c, col('4a4a36'), stripe * 0.6)
    stain = fractal(n, 2.2, 91)
    c = mix(c, col('3a3020'), np.clip((stain - 0.55) * 2.5, 0, 0.9))
    peel = np.clip((fractal(n, 2.5, 92) - 0.72) * 8, 0, 1)
    c = mix(c, col('9a9384'), peel)
    fine = band(n, 60, 200, 93)
    c *= (0.88 + 0.15 * fine)[..., None]
    h = petal * 0.1 + peel * 0.5 + fine * 0.1
    save(out, 'wallpaper', c, h, 0.85 + 0.05 * fine, 1 - 0.2 * np.clip((stain - 0.55) * 2.5, 0, 1), nstr=2.5)


def iron(out, n=512):
    """Ferro velho com ferrugem (portão, cadeado, sinos)."""
    base = fractal(n, 2.0, 101)
    rust = np.clip((fractal(n, 2.3, 102) - 0.45) * 2.2, 0, 1)
    pit = band(n, 80, 250, 103)
    c = mix(np.ones((n, n, 3)) * col('2a2b2c'), col('5a2d18'), rust)
    c = mix(c, col('8a4a22'), np.clip((rust - 0.6) * 2, 0, 1) * pit)
    h = base * 0.3 + rust * pit * 0.5
    rough = 0.45 + 0.5 * rust
    metal = 0.85 * (1 - rust)
    save(out, 'iron', c, h, rough, 1 - rust * 0.2, metal, nstr=3.0)


def scales(out, n=1024):
    """Pele das criaturas: escamas pálidas cor de osso com olivas, úmidas, como pele trocada."""
    ys, xs = np.mgrid[0:n, 0:n] / n
    rows = 26
    row = np.floor(ys * rows)
    v = (ys * rows) % 1
    cols_ = 13
    u = (xs * cols_ + (row % 2) * 0.5) % 1
    # escama em forma de gota apontando pra trás (v)
    du = (u - 0.5) * 2
    dv = v
    shape = 1 - (du * du * (1.4 - dv * 0.7) + (dv - 0.55) ** 2 * 2.2)
    sc = np.clip(shape * 2.5, 0, 1)
    sid = np.floor(xs * cols_ + (row % 2) * 0.5) * 3 + row * 7
    tint = (np.sin(sid * 12.9898) * 43758.5453) % 1
    pattern = fractal(n, 2.3, 111, aniso=(0.6, 1.4))
    blot = np.clip((pattern - 0.55) * 3.5, 0, 1)
    c = mix(np.ones((n, n, 3)) * col('b9ac8f'), col('8f8566'), tint * 0.6)
    c = mix(c, col('3d3a24'), blot * 0.85)
    c = mix(c, col('4a1d1a'), np.clip((fractal(n, 2.6, 112) - 0.7) * 3, 0, 0.6))
    c *= (0.6 + 0.4 * sc)[..., None]
    h = sc * 0.8 + blot * 0.05
    rough = 0.35 + 0.35 * (1 - sc) + 0.1 * blot
    save(out, 'scales', c, h, rough, 0.6 + 0.4 * sc, nstr=7.0)


def bark(out, n=512):
    """Casca de araucária em placas."""
    f1, f2, ident = voronoi(n, 9, 121, 0.9)
    edge = f2 - f1
    plate = np.clip(edge * 14, 0, 1)
    grain = fractal(n, 2.0, 122, aniso=(3, 0.2))
    tint = (ident * 0.618) % 1
    c = mix(np.ones((n, n, 3)) * col('3a2c22'), col('5a4535'), tint * 0.6 + grain * 0.3)
    c = mix(c, col('120d0a'), 1 - plate)
    lich = np.clip((fractal(n, 2.4, 123) - 0.66) * 3, 0, 1)
    c = mix(c, col('6b7058'), lich * 0.6)
    h = plate * 0.7 + grain * 0.3
    save(out, 'bark', c, h, 0.9 - lich * 0.1, 0.5 + 0.5 * plate, nstr=6.0)


def wetstone(out, n=512):
    """Pedra molhada da cripta e do poço: escura, brilhante, com limo."""
    f1, f2, ident = voronoi(n, 7, 131, 0.8)
    edge = f2 - f1
    face = np.clip(edge * 10, 0, 1)
    fine = band(n, 40, 220, 132)
    slime = np.clip((fractal(n, 2.3, 133) - 0.5) * 2, 0, 1)
    c = mix(np.ones((n, n, 3)) * col('2e2c28'), col('1d1c19'), (ident * 0.618) % 1)
    c = mix(c, col('23301c'), slime * 0.8)
    c *= (0.8 + 0.3 * fine)[..., None]
    c = mix(c, col('0c0b09'), 1 - face)
    h = np.sqrt(face) * 0.6 + fine * 0.2
    rough = 0.35 + 0.25 * fine - slime * 0.15
    save(out, 'wetstone', c, h, rough, 0.5 + 0.5 * face, nstr=5.0)


def cloth(out, n=256):
    """Tecido grosso (cortinas, pano do revólver, capuz)."""
    ys, xs = np.mgrid[0:n, 0:n] / n
    weave = (np.sin(xs * n * 0.8) * np.sin(ys * n * 0.8)) * 0.5 + 0.5
    base = fractal(n, 2.2, 141)
    c = mix(np.ones((n, n, 3)) * col('3b3530'), col('2a2622'), base)
    c *= (0.85 + 0.2 * weave)[..., None]
    save(out, 'cloth', c, weave * 0.3 + base * 0.2, 0.95 * np.ones((n, n)), nstr=2.0)


def leaf(out, n=256):
    """Folha de fumo seca pendurada (com transparência no albedo PNG)."""
    ys, xs = np.mgrid[0:n, 0:n] / n
    u = (xs - 0.5) * 2
    v = ys
    width = np.sin(np.clip(v, 0, 1) * np.pi) ** 0.8 * 0.9
    edge_noise = (fractal(n, 2.0, 151) - 0.5) * 0.12
    inside = (np.abs(u) < width + edge_noise) & (v > 0.04) & (v < 0.98)
    vein = np.clip(1 - np.abs(u) * 40, 0, 1) + np.clip(1 - np.abs((np.abs(u) * 3 - v * 2.2) % 0.33 - 0.16) * 60, 0, 1) * 0.4
    c = mix(np.ones((n, n, 3)) * col('7a5a2a'), col('4e3518'), fractal(n, 2.2, 152))
    c = mix(c, col('a07a3a'), vein * 0.5)
    rgba = np.concatenate([c, inside[..., None].astype(float)], -1)
    Image.fromarray((np.clip(rgba, 0, 1) * 255).astype(np.uint8)).save(os.path.join(out, 'leaf_albedo.png'))
    print('ok leaf')


def paper(out, n=512):
    """Papel velho pros bilhetes (fundo do leitor de documentos)."""
    base = fractal(n, 2.0, 161)
    fine = band(n, 80, 250, 162)
    fox = np.clip((fractal(n, 2.6, 163) - 0.7) * 4, 0, 1)
    c = mix(np.ones((n, n, 3)) * col('cfc2a0'), col('b3a27a'), base)
    c *= (0.93 + 0.08 * fine)[..., None]
    c = mix(c, col('8a6a3a'), fox * 0.5)
    ys, xs = np.mgrid[0:n, 0:n] / n
    vig = 1 - 0.25 * ((xs - 0.5) ** 2 + (ys - 0.5) ** 2) * 4
    c *= vig[..., None]
    Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)).save(os.path.join(out, 'paper.jpg'), quality=88)
    print('ok paper')


if __name__ == '__main__':
    dest = sys.argv[1] if len(sys.argv) > 1 else 'game/assets/tex'
    os.makedirs(dest, exist_ok=True)
    only = set(sys.argv[2:])
    for fn in [plaster, timber, planks, rooftile, cobble, mud, ground, stoneblock, brick, wallpaper, iron, scales,
               bark, wetstone, cloth, leaf, paper]:
        if not only or fn.__name__ in only:
            fn(dest)
