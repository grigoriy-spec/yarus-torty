# Здание кондитерской. Запуск: blender -b --factory-startup -P blender/shop.py
import sys, os, re, colorsys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
clear(); random.seed(7)
W, D, H = 6.4, 4.6, 4.6; F = D / 2; T = .24; PI = math.pi
R0 = random.Random(31)

# ---------- палитра: краска задаётся цветом вершин, материалов мало ----------
MAT = dict(matte=dict(rough=.85), satin=dict(rough=.5), candy=dict(rough=.32, coat=.6), metal=dict(rough=.28, metal=1), dark=dict(rough=.5, metal=.5), wood=dict(rough=.55, color='#b9793f'), cloth=dict(rough=.92), leaf=dict(rough=.75), plaster=dict(rough=.85),
           glass=dict(rough=.03, color='#dfe9ff', alpha=.16), glow=dict(color='#fff3d8', emit='#ffcf85', power=6), ember=dict(color='#ff9a3c', emit='#ff7a1c', power=2), screen=dict(color='#59d8e6', emit='#2aa7c4', power=1.5), brick=dict(rough=.85))
PAL = dict(trim=('satin', '#fdf4ee'), stone=('matte', '#8f93ad'), navy=('candy', '#1d2678'), rose=('candy', '#d92c60'), gold=('metal', '#f5bd4c'), brass=('metal', '#c9973c'), steel=('metal', '#d5d9e6'), dark=('dark', '#23263c'), wall=('matte', '#ffeccb'),
           red=('cloth', '#e02f64'), white=('cloth', '#fffaf5'), leaf=('leaf', '#4f9150'), leaf2=('leaf', '#6fae58'), pot=('matte', '#d9763f'), soil=('matte', '#3d2a22'), china=('candy', '#ffffff'), roof=('matte', '#5a5f7c'),
           wood=('wood', None), glass=('glass', None), glow=('glow', None), ember=('ember', None), screen=('screen', None), plaster=('plaster', None), brick=('brick', '#ffffff'))
G = {}; cur = 'world'
def use(m):
    if m.startswith('#'): return 'candy', lin(m)
    if ':' in m: k, c = m.split(':'); return k, lin(c)
    k, c = PAL[m]; return k, lin(c) if c else (1, 1, 1)
def put(v, f, m, at=None, col=None, uv=None):
    k, c = use(m); g = G.setdefault((cur, k), Geo())
    if k == 'wood' and uv is None: uv = [(p[0] * .9 + p[2] * .31, p[1] * .9 + p[2] * .9) for p in v]
    g.add(v, f, [tuple(a * b for a, b in zip(c, q)) for q in col] if col else c, uv, at)
I = Matrix.Identity(4); X = lambda at, *a, **k: (at or I) @ xf(*a, **k)
class part:                                             # with part('lid'): ... — в какую часть здания складываем
    def __init__(s, n): s.n = n
    def __enter__(s): global cur; s.o = cur; cur = s.n
    def __exit__(s, *a): global cur; cur = s.o

def box(w, h, d, m, x=0, y=0, z=0, at=None, r=.02, step=.4, rot=(0, 0, 0)):     # брусок со скруглёнными рёбрами
    r = min(r, w / 2.2, h / 2.2, d / 2.2); hs = (w / 2, h / 2, d / 2); ax = []
    for q in hs:
        i = q - r; n = max(1, round(2 * i / step)); L = [-i + 2 * i * k / n for k in range(n + 1)]; ax.append(([-q] if r else []) + L + ([q] if r else []))
    v, f = [], []
    for a in range(3):
        b, c = (a + 1) % 3, (a + 2) % 3; A, B = ax[b], ax[c]
        for s in (-1, 1):
            k = len(v)
            for p in A:
                for q in B:
                    o = [0, 0, 0]; o[a], o[b], o[c] = s * hs[a], p, q
                    if r: n = [max(-(t - r), min(t - r, e)) for t, e in zip(hs, o)]; e = Vector(o) - Vector(n); o = (Vector(n) + e.normalized() * r) if sum(abs(x) > 1e-7 for x in e) > 1 else o
                    v.append(tuple(o))
            for i in range(len(A) - 1):
                for j in range(len(B) - 1): q = (k + i * len(B) + j, k + (i + 1) * len(B) + j, k + (i + 1) * len(B) + j + 1, k + i * len(B) + j + 1); f.append(q if s > 0 else q[::-1])
    v, f = weld(v, f, 1e-6); put(v, f, m, X(at, x, y, z, *rot))
def cyl(a, b, h, m, x=0, y=0, z=0, at=None, n=20, rot=(0, 0, 0), e=.004):
    e = min(e, h / 4, a / 3, b / 3); v, f = lathe([(0, -h / 2), (b - e, -h / 2), (b, -h / 2 + e), (a, h / 2 - e), (a - e, h / 2), (0, h / 2)], n); put(v, f, m, X(at, x, y, z, *rot))
def turn(pts, m, x=0, y=0, z=0, at=None, n=32): v, f = lathe(pts, n); put(v, f, m, X(at, x, y, z))
def orb(r, m, x=0, y=0, z=0, at=None, n=12, k=8, s=(1, 1, 1)): v, f = ball(r, n, k); put(v, f, m, X(at, x, y, z, s=s))
def rod(p, r, m, at=None, n=8, k=None, closed=False): v, f = tube(curve(p, k) if k else p, r, n, closed); put(v, f, m, at)
def ring(R, r, m, x=0, y=0, z=0, at=None, n=32, k=8, rot=(0, 0, 0), arc=TAU, s=(1, 1, 1)):
    p = [(math.cos(arc * i / n) * R, math.sin(arc * i / n) * R, 0) for i in range(n if arc >= TAU else n + 1)]; v, f = tube(p, r, k, arc >= TAU); put(v, f, m, X(at, x, y, z, *rot, s=s))
def pane(w, h, m, x, y, z, at=None, ry=0): put([(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], [(0, 1, 2, 3)], m, X(at, x, y, z, ry=ry))
def slab(w, h, m, col=None, at=None, d=.02, c=.012, n=1):                       # плитка или кирпич: лицо и фаска
    v = [(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)]; a, b = w / 2 - c, h / 2 - c; k = 4
    for i in range(n + 1): v += [(-a + 2 * a * i / n, -b + 2 * b * j / n, d) for j in range(n + 1)]
    q = lambda i, j: k + i * (n + 1) + j; f = [(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)) for i in range(n) for j in range(n)]
    f += [(0, 1, *[q(i, 0) for i in range(n, -1, -1)]), (1, 2, *[q(n, j) for j in range(n, -1, -1)]), (2, 3, *[q(i, n) for i in range(n + 1)]), (3, 0, *[q(0, j) for j in range(n + 1)])]
    put(v, f, m, at, [col] * len(v) if col else None)
def cutout(a, b, holes):                                # отрезок минус проёмы
    L = [(a, b)] if b - a > .03 else []
    for p, q in holes: L = [s for x, y in L for s in ((x, min(y, p)), (max(x, q), y)) if s[1] - s[0] > .03]
    return L

# ---------- земля ----------
GW, GD, GR, GZ = 4.76, 4.41, .74, .35
def ground(x, z, k=0):                                  # точка внутри скруглённого квартала
    w, d, r = GW - k, GD - k, GR - k; cx, cz = max(-(w - r), min(w - r, x)), max(-(d - r), min(d - r, z)); q = Vector((x - cx, z - cz)); l = q.length
    return (cx + q.x / l * r, cz + q.y / l * r) if l > r else (x, z)
def outline(k, n=12):
    w, d, r = GW - k, GD - k, max(.02, GR - k); return [(sx * (w - r) + math.sin(a) * r, sz * (d - r) + math.cos(a) * r) for sx, sz, q in ((1, 1, 0), (1, -1, 1), (-1, -1, 2), (-1, 1, 3)) for a in [(q + i / n) * PI / 2 for i in range(n + 1)]]
rings = [(.05, -.36), (0, -.31), (0, -.03), (.03, -.002), (.17, -.002), (.185, -.035)]; v, f = [], []; N = 52
for k, y in rings: v += [(x, y, z + GZ) for x, z in outline(k)]
for i in range(len(rings) - 1): f += [(i * N + j, i * N + (j + 1) % N, (i + 1) * N + (j + 1) % N, (i + 1) * N + j) for j in range(N)]
f += [tuple(range((len(rings) - 1) * N, len(rings) * N)), tuple(reversed(range(N)))]; put(v, f, 'stone')
s = .62
for i in range(-9, 10):
    for j in range(-9, 10):
        x0, z0 = (i + (.5 if j % 2 else 0)) * s, j * s * .72; w, d = s / 2 - .008, s * .36 - .008; c = [(x0 - w, z0 - d), (x0 + w, z0 - d), (x0 + w, z0 + d), (x0 - w, z0 + d)]
        p = [ground(*q, .19) for q in c]; A = abs(sum(p[k][0] * p[(k + 1) % 4][1] - p[(k + 1) % 4][0] * p[k][1] for k in range(4))) / 2
        if A < .02 or (abs(x0) < W / 2 - .5 and abs(z0 + GZ) < F - .5): continue
        t = .30 + R0.random() * .10; col = (t, t * 1.01, t * 1.28); y = R0.random() * .006; n = 3; e = .014
        V = [(q[0], -.03, q[1] + GZ) for q in p]; u = lambda a, b: tuple((1 - a) * ((1 - b) * p[0][k] + b * p[3][k]) + a * ((1 - b) * p[1][k] + b * p[2][k]) for k in (0, 1))
        for a in range(n + 1): V += [(q[0], -.004 + y * .6, q[1] + GZ) for q in [u(.025 + .95 * a / n, .03 + .94 * b / n) for b in range(n + 1)]]
        q = lambda a, b: 4 + a * (n + 1) + b; Fc = [(q(a, b), q(a, b + 1), q(a + 1, b + 1), q(a + 1, b)) for a in range(n) for b in range(n)]
        Fc += [(1, 0, *[q(a, 0) for a in range(n + 1)]), (2, 1, *[q(n, b) for b in range(n + 1)]), (3, 2, *[q(a, n) for a in range(n, -1, -1)]), (0, 3, *[q(0, b) for b in range(n, -1, -1)])]
        put(V, Fc, 'matte:#ffffff', None, [col] * len(V))

# ---------- стены из настоящих кирпичей ----------
win, door, sideWin = (-2.75, .92, 3.75, 1.95), (1.5, .14, 1.2, 2.75), (-.6, 1.25, 1.3, 1.5)
backWin, backDoor = (.5, 1.4, 1.5, 1.1), (-2.35, .14, 1.05, 2.25)
def tint(c, a):
    r, g, b = [int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]; h, l, s = colorsys.rgb_to_hls(r, g, b); r, g, b = colorsys.hls_to_rgb((h + (a[0] - .5) * .014) % 1, max(0, min(1, l + (a[1] - .5) * .075)), max(0, min(1, s + (a[2] - .5) * .12))); return lin('#%02x%02x%02x' % tuple(int(max(0, min(1, q)) * 255) for q in (r, g, b)))
def bricks(w, h, holes, at, base='#f3a7bd', bh=.098, bl=.31, y0=0):
    for r in range(int((h - y0) / bh)):
        y = y0 + r * bh; hs = [(q[0], q[0] + q[2]) for q in holes if q[1] < y + bh / 2 < q[1] + q[3]]
        for i in range(-1, int(w / bl) + 2):
            a = -w / 2 + (i + (.5 if r % 2 else 0)) * bl; c = [R0.random() for _ in range(3)]; z = R0.random() * .004
            for p, q in cutout(max(a, -w / 2), min(a + bl, w / 2), hs):
                g = .005; slab(q - p - 2 * g, bh - 2 * g, 'brick', tint(base, c), X(at, (p + q) / 2, y + bh / 2, 0), .012 + z, .006)
def grid(a, b, marks, step=.3):
    L = sorted({round(q, 5) for q in (a, b, *marks) if a <= q <= b}); o = []
    for p, q in zip(L, L[1:]): n = max(1, round((q - p) / step)); o += [p + (q - p) * i / n for i in range(n)]
    return o + [b]
def wall(w, holes, x, z, ry, inside=True):              # локально: z=0 внутри, z=T снаружи
    at = xf(x, 0, z, ry=ry); xs = grid(-w / 2, w / 2, [q for h in holes for q in (h[0], h[0] + h[2])]); ys = grid(0, H, [3.4] + [q for h in holes for q in (h[1], h[1] + h[3])]); n = len(ys)
    ok = lambda i, j: not any(h[0] < (xs[i] + xs[i + 1]) / 2 < h[0] + h[2] and h[1] < (ys[j] + ys[j + 1]) / 2 < h[1] + h[3] for h in holes)
    f = [(i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1) for i in range(len(xs) - 1) for j in range(n - 1) if ok(i, j)]
    put([(a, b, T) for a in xs for b in ys], f, 'brick', at, [lin('#dfb3c0')] * (len(xs) * n)); put([(a, b, -.002) for a in xs for b in ys], [q[::-1] for q in f], 'plaster', at, None, [(a, b) for a in xs for b in ys])
    for hx, hy, hw, hh in holes: put([(px, py, pz) for pz in (0, T) for px, py in ((hx, hy), (hx + hw, hy), (hx + hw, hy + hh), (hx, hy + hh))], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], 'trim', at)
    bricks(w, H - .28, holes, at @ xf(0, 0, T), y0=.45)
    for y, h, d, m in ((.24, .22, .035, 'trim'), (1.04, .07, .05, 'trim'), (1.09, .03, .075, 'trim'), (3.27, .1, .09, 'trim'), (3.19, .06, .05, 'trim')):       # плинтус, рейка и карниз зала
        for a, b in cutout(-w / 2 + .2, w / 2 - .2, [(q[0] - .06, q[0] + q[2] + .06) for q in holes if q[1] - .06 < y < q[1] + q[3] + .06]): box(b - a, h, d, m, (a + b) / 2, y, -d / 2, at, .012, .5)
    for a, b in cutout(-w / 2 + .3, w / 2 - .3, [(q[0] - .1, q[0] + q[2] + .1) for q in holes if q[1] < .9]):       # филёнки
        k = max(1, round((b - a) / .62)); q = (b - a) / k
        for i in range(k):
            c = a + q * (i + .5)
            for px, py, pw, ph in ((0, .92, q - .1, .025), (0, .42, q - .1, .025), (-(q - .1) / 2, .67, .025, .52), ((q - .1) / 2, .67, .025, .52)): box(pw, ph, .022, 'matte:#e58aa5', c + px, py, -.011, at, .008, 1)
with part('lid'): wall(W, [win, door], 0, F - T, 0)
wall(W, [backDoor, backWin], 0, -F + T, PI); wall(D - .02, [sideWin], W / 2 - T, 0, PI / 2); wall(D - .02, [sideWin], -W / 2 + T, 0, -PI / 2)
box(W - .4, .1, D - .4, 'stone', 0, .07, 0, None, 0)
nx, nz_ = 14, 10; tw, td = (W - .46) / nx, (D - .46) / nz_
for i in range(nx):
    for j in range(nz_): k = .94 + R0.random() * .06; slab(tw, td, 'satin:#fff6ec' if (i + j) % 2 else 'satin:#e79bb1', (k, k, k), xf(-(W - .46) / 2 + (i + .5) * tw, .118, -(D - .46) / 2 + (j + .5) * td, rx=-PI / 2), .014, .006, 2)
with part('lid'):
    box(W - .5, .05, D - .5, 'wall', 0, 3.35, 0, None, 0, .3); box(W - .44, .1, D - .44, 'roof', 0, 4.2, 0, None, 0)
for w, d, x, z in ((W + .1, .07, 0, F + .02), (W + .1, .07, 0, -F - .02), (.07, D + .1, W / 2 + .02, 0), (.07, D + .1, -W / 2 - .02, 0)):      # цоколь
    L = [(4.62, -.85), (.46, 2.97)] if z > 0 else [(4.55, -.975), (.9, 2.8)] if z < 0 else None
    with part('lid' if z > 0 else 'world'):
        for l, c in (L or [(d, 0)]):
            if L: box(l, .5, .08, 'stone', c, .25, z); box(l, .05, .12, 'matte:#a4a8c2', c, .5, z)
            else: box(w, .5, l, 'stone', x, .25, 0); box(w + .04, .05, l, 'matte:#a4a8c2', x, .5, 0)
# карниз, парапет, сухарики
cur = 'lid'
for y, h, o in ((4.30, .06, .05), (4.36, .05, .09), (4.5, .13, .2), (4.585, .05, .235), (4.645, .075, .27)): box(W + o * 2, h, D + o * 2, 'trim', 0, y, 0, None, .022)
for w, d, x, z in ((W + .54, .49, 0, F + .025), (W + .54, .49, 0, -F - .025), (.49, D + .05, W / 2 + .025, 0), (.49, D + .05, -W / 2 - .025, 0)): box(w, .22, d, 'trim', x, 4.77, z, None, .03)
box(W - .4, .03, D - .4, 'roof', 0, 4.69, 0, None, 0)
def dentil(x, z): box(.11, .11, .13, 'trim', x, 4.41, z, None, .012, 1)
for i in range(29): x = -W / 2 + .02 + i * (W - .04) / 28; dentil(x, F + .1); dentil(x, -F - .1)
for i in range(1, 21): z = -F + i * D / 21; dentil(W / 2 + .1, z); dentil(-W / 2 - .1, z)
for x in (-W / 2 - .02, W / 2 + .02):                    # вазоны на углах фасада
    turn([(0, 0), (.13, 0), (.13, .05), (.07, .08), (.05, .13), (.15, .22), (.17, .32), (.13, .36), (.05, .4), (.03, .46), (.05, .5), (0, .54)], 'trim', x, 4.88, F + .02, None, 24)
cur = 'world'
for x in (-1, 1):                                       # угловые камни
    for z in (-1, 1):
        for i in range(12):
            l = .34 if i % 2 else .5; y = .66 + i * .31
            with part('lid' if z > 0 else 'world'): box(l, .285, .06, 'trim', x * (W / 2 - l / 2 + .035), y, z * (F + .015), None, .02, 1)
            l = .5 if i % 2 else .34; box(.06, .285, l, 'trim', x * (W / 2 + .015), y, z * (F - l / 2 + .03), None, .02, 1)

# ---------- окна и двери ----------
def frame(q, cols, rows, at, sill=True, crown=True):
    x, y, w, h = q; b = .1; cx, cy = x + w / 2, y + h / 2
    for d, k, z in ((.3, .1, -.1), (.07, .15, .05)):                              # коробка и наличник
        box(w + k, k * .9, d, 'trim', cx, y + h + (k - b) / 2, z, at); box(w + k, k * .9, d, 'trim', cx, y - (k - b) / 2, z, at); box(k * .9, h + .04, d, 'trim', x - (k - b) / 2, cy, z, at); box(k * .9, h + .04, d, 'trim', x + w + (k - b) / 2, cy, z, at)
    for i in range(1, cols): box(.055, h, .08, 'trim', x + w * i / cols, cy, -.06, at, .014)
    for r in rows: box(w, .05, .08, 'trim', cx, y + h * r, -.06, at, .014)
    pane(w, h, 'glass', cx, cy, -.05, at)
    if sill: box(w + .36, .07, .30, 'trim', cx, y - .1, .1, at, .025); [box(.09, .13, .16, 'trim', cx + s * (w / 2 - .05), y - .2, .07, at, .02) for s in (-1, 1)]
    if crown: box(w + .34, .1, .1, 'trim', cx, y + h + .13, .05, at, .02); box(w + .44, .05, .16, 'trim', cx, y + h + .2, .06, at, .02); box(.16, .24, .13, 'trim', cx, y + h + .13, .07, at, .03)
def leafDoor(at, x, y, w, h, glass, to=None):
    for s in (-1, 1): box(.09, h, .3, 'trim', x + s * w / 2, y + h / 2, -.05, at)
    box(w + .18, .1, .3, 'trim', x, y + h, -.05, at); iw, d, z = w - .1, .08, -.08; c0 = cur
    global cur_; q = at
    def body():
        if glass:
            for s in (-1, 1): box(.17, h - .05, d, 'navy', x + s * (iw / 2 - .085), y + h / 2, z, q)
            box(iw, .18, d, 'navy', x, y + h - .13, z, q); box(iw, .72, d, 'navy', x, y + .38, z, q); box(.03, h - .9, .05, 'navy', x, y + 1.62, z, q, .008); box(iw - .3, .03, .05, 'navy', x, y + 2.15, z, q, .008)
            for s in (-1, 1): box(iw - .5, .4, .03, 'navy', x, y + .4, z + s * .045, q, .013)
            pane(iw - .3, h - .9, 'glass', x, y + 1.62, z, q); box(iw - .36, .12, .02, 'brass', x, y + .1, z + .045, q, .008)
        else:
            box(iw, h - .05, d, 'navy', x, y + h / 2, z, q); [box(iw * .7, a, .03, 'navy', x, y + b, z + s * .05, q, .012) for a, b in ((.8, .6), (.75, 1.6)) for s in (-1, 1)]
        hx = x - iw / 2 + .09
        for s in (1, -1): rod([(hx, y + .9, z + s * .04), (hx, y + .92, z + s * .12), (hx, y + 1.15, z + s * .135), (hx, y + 1.38, z + s * .12), (hx, y + 1.4, z + s * .04)], .017, 'brass', q, 10, 16)
    if to:
        with part('leaf'): body()
    else: body()
front, rear = xf(0, 0, F), xf(0, 0, -F, ry=PI)
with part('lid'): frame(win, 3, [.78], front, crown=False); leafDoor(front, 2.1, .14, 1.1, 2.7, True, 'leaf')
frame(backWin, 2, [], rear); leafDoor(rear, -2.35 + .525, .14, .97, 2.2, False)
for s in (1, -1): frame(sideWin, 2, [.5], xf(s * W / 2, 0, 0, ry=s * PI / 2))
box(1.6, .13, .62, 'stone', 2.1, .06, F + .3, None, .03); box(1.3, .09, .4, 'stone', 1.82, .045, -F - .22, None, .02)
with part('lid'):
    box(4.1, .34, .07, 'rose', -.87, .66, F + .05)
    for i in range(6): box(.56, .22, .025, 'rose', -.87 - 1.675 + i * .67, .66, F + .09, None, .01)

# ---------- вывеска ----------
cur = 'lid'; S = xf(-.05, 3.79, F + .08); box(3.7, .82, .14, 'navy', 0, 0, 0, S, .06); box(3.82, .94, .08, 'brass', 0, 0, -.04, S, .04)
fnt = bpy.data.fonts.load(HERE + '/../icons/YesevaOne-Regular.ttf'); t = bpy.data.curves.new('Ярус', 'FONT'); t.body = 'Ярус'; t.font = fnt; t.size = .62; t.extrude = .026; t.bevel_depth = .008; t.bevel_resolution = 2; t.resolution_u = 6
to = bpy.data.objects.new('t', t); bpy.context.scene.collection.objects.link(to); bpy.context.view_layer.update(); me = to.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); V = [tuple(q.co) for q in me.vertices]; P = [tuple(p.vertices) for p in me.polygons]; bpy.data.objects.remove(to)
a, b, c, d = min(p[0] for p in V), max(p[0] for p in V), min(p[1] for p in V), max(p[1] for p in V); al = b - a + .72; V, P = weld(V, P, 1e-5); put([(p[0] - a - al / 2 + .72, p[1] - (c + d) / 2, p[2] + .105) for p in V], P, 'gold', S)
def svg(d):                                             # контуры значка Tabler
    k = re.findall(r'[a-zA-Z]|-?\d*\.?\d+', d); i = 0; x = y = 0; out = []; c = None
    def n(): nonlocal i; i += 1; return float(k[i - 1])
    while i < len(k):
        if k[i].isalpha(): c = k[i]; i += 1
        rel = c.islower(); q = c.lower(); ox, oy = (x, y) if rel else (0, 0)
        if q == 'z': out[-1].append(out[-1][0]); x, y = out[-1][0]; continue
        if q == 'm': x, y = n() + ox, n() + oy; out.append([(x, y)]); c = 'l' if rel else 'L'; continue
        if q == 'h': x = n() + ox; out[-1].append((x, y))
        elif q == 'v': y = n() + oy; out[-1].append((x, y))
        elif q == 'l': x, y = n() + ox, n() + oy; out[-1].append((x, y))
        elif q == 'c':
            p = [(x, y)] + [(n() + ox, n() + oy) for _ in range(3)]; out[-1] += [tuple((1 - u) ** 3 * p[0][j] + 3 * u * (1 - u) ** 2 * p[1][j] + 3 * u * u * (1 - u) * p[2][j] + u ** 3 * p[3][j] for j in (0, 1)) for u in [e / 6 for e in range(1, 7)]]; x, y = p[3]
        elif q == 'a':
            r = n(); n(); n(); big, sw = n(), n(); X1, Y1 = n() + ox, n() + oy; mx, my = (X1 - x) / 2, (Y1 - y) / 2; l = math.hypot(mx, my); r = max(r, l); h = math.sqrt(max(0, r * r - l * l)) * (-1 if big == sw else 1); cx, cy = (x + X1) / 2 + h * -my / l * -1 * -1, (y + Y1) / 2 + h * mx / l
            a0 = math.atan2(y - cy, x - cx); a1 = math.atan2(Y1 - cy, X1 - cx); da = (a1 - a0) % TAU if sw else -((a0 - a1) % TAU); m = max(3, int(abs(da) / .3)); out[-1] += [(cx + r * math.cos(a0 + da * e / m), cy + r * math.sin(a0 + da * e / m)) for e in range(1, m + 1)]; x, y = X1, Y1
    return out
k = .6 / 24
for d in re.findall(r' d="([^"]+)"', open(HERE + '/../icons/cake.svg', encoding='utf8').read()):
    if d.startswith('M0 0h24'): continue
    for L in svg(d):
        p = [((x - 12) * k - al / 2 + .27, (12 - y) * k + .01, .125) for x, y in L]; cl = math.dist(p[0], p[-1]) < 1e-3; p = p[:-1] if cl else p; p = [q for i, q in enumerate(p) if not i or math.dist(q, p[i - 1]) > 2e-3]; v, f = tube(p, .021, 10, cl); put(v, f, 'gold', S)
for x in (-1.25, 0, 1.25):
    rod([(x, .42, -.04), (x, .66, .1), (x, .74, .32), (x, .64, .5)], .016, 'dark', S, 8, 14); turn([(0, .11), (.03, .11), (.05, .08), (.14, 0), (.13, -.005), (.045, .065), (0, .08)], 'dark', x, .52, .52, S, 24); orb(.05, 'glow', x, .52, .52, S)
# маркиза
n = 14; w = 6.1 / n; z0 = F + .02; Y = lambda t: 3.24 - .4 * t - .07 * math.sin(t * PI); Z = lambda t: z0 + 1.05 * t
for i in range(n):
    x = -3.05 + i * w; m = 'white' if i % 2 else 'red'; nu, nv = 4, 10; v = [(x + w * a / nu, Y(b / nv) - .018 * math.sin(PI * a / nu) * math.sin(PI * b / nv), Z(b / nv)) for b in range(nv + 1) for a in range(nu + 1)]
    v += [(x + w * a / nu, Y(1) - (.04 + .1 * e / 3 + (.11 * math.sin(PI * a / nu) ** .6 if e == 3 else .03 * e / 3 * math.sin(PI * a / nu))), Z(1) + .012 * math.sin(PI * a / nu) * e / 3 + .006) for e in range(1, 4) for a in range(nu + 1)]
    put(v, [(b * (nu + 1) + a, (b + 1) * (nu + 1) + a, (b + 1) * (nu + 1) + a + 1, b * (nu + 1) + a + 1) for b in range(nv + 3) for a in range(nu)], m)
for x in (-3.05, 3.05): put([(x, 3.24, z0)] + [(x, Y(k / 12), Z(k / 12)) for k in range(1, 13)] + [(x, Y(1) - .14, Z(1)), (x, Y(1) - .14, z0)], [tuple(range(15))], 'red')
cyl(.025, .025, 6.1, 'brass', 0, Y(1) + .005, Z(1) - .025, None, 12, (0, 0, PI / 2)); box(6.2, .1, .1, 'trim', 0, 3.27, z0 + .02)
for x in (-3.0, 3.0): rod([(x, 2.55, z0), (x, 2.62, z0 + .3), (x, Y(1), Z(1) - .04)], .014, 'brass', None, 8, 10)

# ---------- сладости ----------
def dripring(R, h, seed, c, at, n=72):
    r = random.Random(seed); m = round(R * 48); L = [((i + .5 + (r.random() - .5) * .3) / m * TAU, TAU / m * .44, h * (.15 + r.random() * .4)) for i in range(m)]; t = .009; v = []
    top = [(0, .008), (R * .75, .008), (R - .01, .005), (R + .006, -.008)]; K = 5
    for i in range(n):
        a = TAU * i / n; l = .035
        for cc, w, q in L:
            u = abs(math.atan2(math.sin(a - cc), math.cos(a - cc))) / w
            if u < 1: l = max(l, .03 + q * math.sqrt(1 - u ** 4))
        v += [(x * math.sin(a), h + y, x * math.cos(a)) for x, y in top]
        for k in range(1, K + 1): q = k / K; x = R + t * math.sqrt(max(0, 1 - q ** 6)) - .002; v.append((x * math.sin(a), h - .008 - (l - .008) * q, x * math.cos(a)))
    k = len(top) + K; put(v, [(i * k + j, ((i + 1) % n) * k + j, ((i + 1) % n) * k + j + 1, i * k + j + 1)[::-1] for i in range(n) for j in range(k - 1)], c, at)
def plateau(R, at): turn([(0, 0), (R * .7, 0), (R * .66, .02), (.035, .05), (.03, .12), (R + .055, .15), (R + .07, .172), (R + .05, .166), (0, .165)], 'china', 0, 0, 0, at, 36)
def treat(x, y, z, R, h, coat, drip, tiers=1, seed=5):
    at = xf(x, y, z); plateau(R, at); Yy, r = .167, R
    for i in range(tiers):
        turn([(r, 0), (r, h - .03), (r - .01, h - .008), (r - .035, h), (0, h)], coat, 0, Yy, 0, at, 36); dripring(r, h, seed + i, drip, X(at, 0, Yy, 0)); m = round(TAU * r / .036)
        for j in range(m): a = j / m * TAU; orb(.0175, coat if j % 2 else 'china', math.sin(a) * (r + .004), Yy + .012, math.cos(a) * (r + .004), at, 6, 4)
        Yy += h
        if i < tiers - 1: r *= .64
    m = max(5, round(r * 34))
    for i in range(m):
        a = i / m * TAU; px, pz = math.sin(a) * r * .72, math.cos(a) * r * .72; turn([(0, 0), (.034, 0), (.03, .012), (.014, .024), (0, .03)], 'china', px, Yy + .006, pz, at, 8); orb(.024, '#d4163f', px, Yy + .042, pz, at, 8, 6)
def croissant(at, s=.09):
    n, k = 18, 8; v = []
    for i in range(n + 1):
        t = i / n * 2 - 1; a = t * 1.35; r = s * .42 * (1 - abs(t) ** 2.2) ** .6 * (1 + .16 * abs(math.sin(t * 9))) + .002; c = Vector((math.sin(a) * s, 0, math.cos(a) * s - s * .6))
        for j in range(k): q = TAU * j / k; v.append((c.x + math.sin(a) * math.cos(q) * r, r * .8 + math.sin(q) * r * .85, c.z + math.cos(a) * math.cos(q) * r))
    b = lin('#d98f3e'); put(v, [(i * k + j, (i + 1) * k + j, (i + 1) * k + (j + 1) % k, i * k + (j + 1) % k)[::-1] for i in range(n) for j in range(k)], 'satin:#ffffff', at, [tuple(q * (.72 + .5 * abs(math.sin((i / n * 2 - 1) * 9))) for q in b) for i in range(n + 1) for j in range(k)])
def cup(x, y, z, s=1, at=None):
    turn([(0, 0), (.025 * s, 0), (.036 * s, .025 * s), (.042 * s, .07 * s), (.038 * s, .07 * s), (.032 * s, .028 * s), (0, .01)], 'china', x, y, z, at, 16); ring(.017 * s, .0045 * s, 'china', x + .04 * s, y + .038 * s, z, at, 10, 5)
# витрина у окна
cur = 'world'
box(4.3, .07, .72, 'wood', -.87, .93, 1.7); box(4.2, .85, .66, 'wall', -.87, .5, 1.7, None, .01); box(3.55, .045, .42, 'wood', -.87, 1.86, 1.62, None, .015)
for x in (-2.5, -.87, .76):
    for z in (1.44, 1.8): cyl(.014, .014, .92, 'brass', x, 1.41, z, None, 10)
with part('lid'):
    for x in (-2.1, -.87, .4, 2.1): cyl(.008, .008, .55, 'dark', x, 3.05, .55, None, 6); turn([(0, .17), (.02, .17), (.07, .13), (.13, .06), (.175, 0), (.165, 0), (.05, .12), (0, .14)], 'brass', x, 2.66, .55, None, 28); orb(.06, 'glow', x, 2.69, .55)
for q in ((-2.3, .965, 1.72, .24, .24, '#9cc8ee', '#fffaf3', 1, 3), (-1.45, .965, 1.7, .27, .2, '#fff0d8', '#4a2012', 2, 8), (-.5, .965, 1.72, .25, .26, '#f6a9ba', '#d92c60', 1, 12), (.4, .965, 1.7, .25, .22, '#c8b1ea', '#fffaf3', 1, 21),
          (-2.2, 1.883, 1.62, .17, .17, '#f6a9ba', '#4a2012', 1, 31), (-1.35, 1.883, 1.62, .18, .18, '#a9dcc4', '#fffaf3', 1, 17), (-.45, 1.883, 1.62, .18, .17, '#5a2c1d', '#e2a04c', 1, 44), (.4, 1.883, 1.62, .17, .18, '#fff0d8', '#d92c60', 1, 52)): treat(*q)
# прилавок
x, z, w = -.3, -.45, 2.6; box(w, .5, .6, 'rose', x, .42, z, None, .03); box(w - .1, .12, .5, 'dark', x, .19, z); box(w + .06, .05, .66, 'trim', x, .69, z); box(w + .06, .05, .66, 'wood', x, 1.255, z)
for i in range(5): box(.42, .34, .025, 'rose', x - 1.02 + i * .51, .44, z + .305, None, .012); cyl(.022, .022, .016, 'brass', x - 1.02 + i * .51, .44, z + .325, None, 12, (PI / 2, 0, 0))
for i in (-1, 1):
    for j in (-1, 1): cyl(.014, .014, .54, 'brass', x + i * w / 2, .97, z + j * .3, None, 10)
box(w - .1, .02, .04, 'glow', x, 1.222, z + .24, None, 0); pane(w, .54, 'glass', x, .97, z + .31); [pane(.6, .54, 'glass', x + i * w / 2, .97, z, None, PI / 2) for i in (-1, 1)]
for i, c in enumerate((('#fff0d8', '#d92c60'), ('#5a2c1d', '#e2a04c'), ('#a9dcc4', '#fffaf3'), ('#f6a9ba', '#4a2012'), ('#c8b1ea', '#fffaf3'), ('#9cc8ee', '#d92c60'))): treat(x - 1.05 + i * .42, .715, z, .14, .15, *c, 1, 61 + i)
box(.3, .05, .3, 'dark', .7, 1.31, z); g = xf(.7, 1.42, z - .03, rx=-.3); box(.34, .22, .03, 'dark', 0, .03, 0, g); box(.3, .18, .01, 'screen', 0, .03, -.018, g, 0); treat(-1.25, 1.28, z, .16, .15, '#fffaf3', '#d92c60', 1, 80)
for i in range(6): cup(-.75 + (i % 3) * .11, 1.28, z - .06 + (.12 if i > 2 else 0))
turn([(0, 0), (.17, 0), (.18, .015), (.165, .012), (0, .008)], 'china', .1, 1.28, z, None, 32); [croissant(xf(.1 + q[0], 1.29 + q[1], z + q[2], ry=q[3]), .075) for q in ((-.07, 0, .02, .4), (.07, 0, .03, 2.2), (0, 0, -.07, 3.6), (0, .045, 0, 1.2))]
# кухня
z = -1.79; box(3.2, .82, .48, 'trim', -.45, .54, z); box(3.26, .06, .54, 'wood', -.45, .98, z + .01)
for i in range(5): box(.56, .66, .03, 'navy', -1.73 + i * .64, .55, z + .245, None, .012); box(.42, .5, .02, 'navy', -1.73 + i * .64, .55, z + .262, None, .009); rod([(-1.52 + i * .64, .62, z + .26), (-1.52 + i * .64, .64, z + .3), (-1.52 + i * .64, .8, z + .3), (-1.52 + i * .64, .82, z + .26)], .009, 'brass', None, 8, 8)
m = xf(-1.3, 1.01, z + .02, ry=.25); box(.34, .05, .22, 'rose', .04, .025, 0, m); box(.1, .34, .12, 'rose', -.09, .2, 0, m, .045); box(.36, .12, .13, 'rose', .04, .4, 0, m, .058); turn([(0, 0), (.05, 0), (.08, .02), (.115, .16), (.122, .165), (.108, .16), (.07, .03), (0, .025)], 'steel', .13, .05, 0, m); cyl(.012, .012, .16, 'steel', .13, .3, 0, m, 10); cyl(.03, .03, .02, 'steel', .22, .4, 0, m, 14, (0, 0, PI / 2))
for i in range(4): ring(.035, .003, 'steel', .13, .2, 0, m, 16, 5, (0, i * PI / 4, 0), TAU, (.8, 1.4, 1))
c = xf(.45, 1.01, z); box(.46, .36, .34, 'steel', 0, .18, 0, c, .04); box(.48, .06, .38, 'dark', 0, .39, 0, c); box(.36, .15, .06, 'dark', 0, .2, .16, c); box(.4, .02, .16, 'dark', 0, .008, .22, c, .005)
for x in (-.09, .09): cyl(.022, .022, .07, 'brass', x, .2, .22, c, 12); rod([(x, .22, .22), (x, .215, .28), (x, .2, .34)], .011, 'wood', c, 8, 6); cup(x, .018, .22, .8, c)
for i in range(3): cyl(.014, .014, .012, 'brass', -.1 + i * .1, .3, .175, c, 12, (PI / 2, 0, 0))
for i in range(4): cup(-.15 + i * .1, .42, 0, 1, c)
o = xf(-2.5, 0, -1.72); box(.78, 2.05, .62, 'dark', 0, 1.16, 0, o, .03)
for y in (.72, 1.45):
    box(.64, .56, .03, 'steel', 0, y, .31, o); box(.5, .36, .02, 'ember', 0, y - .03, .325, o, .004); rod([(-.26, y + .22, .32), (-.25, y + .22, .37), (.25, y + .22, .37), (.26, y + .22, .32)], .013, 'brass', o, 8)
    box(.5, .012, .03, 'steel', 0, y - .15, .34, o, .003); [croissant(o @ xf(-.15 + i * .15, y - .145, .345, s=(.75, .9, .35)), .085) for i in range(3)]
for i in range(4): cyl(.026, .026, .014, 'gold' if i == 2 else 'china', -.24 + i * .16, 1.98, .318, o, 14, (PI / 2, 0, 0))
box(.52, .025, .3, 'steel', -.55, 1.025, z, None, .008)
for i in range(8):                                      # капкейки с завитком крема
    x, q = -.73 + (i % 4) * .12, z - .07 + (.14 if i > 3 else 0); v, f = lathe([(0, 0), (.033, 0), (.046, .055), (0, .055)], 20); put([(a * (1 + .07 * (k // 4 % 2)), b, e * (1 + .07 * (k // 4 % 2))) for k, (a, b, e) in enumerate(v)], f, '#7b2747', xf(x, 1.04, q)); cc = '#f6a9ba' if i % 2 else '#fff3df'
    for r, y, h in ((.046, 1.094, .02), (.034, 1.112, .018), (.02, 1.128, .016)): orb(r, cc, x, y + h / 2, q, None, 12, 6, (1, .45, 1))
    orb(.016, '#d4163f', x, 1.155, q, None, 8, 6)
z = -1.92; r = random.Random(47); col = ('#9cc8ee', '#f6a9ba', '#ffd24d', '#a9dcc4', '#c8b1ea', '#6b3a24', '#f59e1b')
for y in (1.62, 2.06):
    box(1.5, .04, .26, 'wood', .38, y, z)
    for x in (-.2, .96): rod([(x, y - .16, z - .1), (x, y - .05, z - .02), (x, y - .02, z + .1)], .011, 'brass', None, 8, 8)
    for i in range(7):
        x = -.25 + i * .21; c = r.choice(col)
        if (i + (y > 2)) % 3: turn([(0, 0), (.058, 0), (.066, .012), (.066, .14), (.05, .165), (.05, .18), (0, .18)], c, x, y + .02, z, None, 20); cyl(.056, .056, .03, 'wood', x, y + .21, z, None, 18); box(.07, .06, .004, 'trim', x, y + .09, z + .066, None, .001, 1)
        else: box(.17, .13, .17, c, x, y + .086, z, None, .012); box(.175, .134, .03, 'trim', x, y + .086, z, None, .004)
box(1.82, .9, .04, 'wood', .38, 2.8, -2.03); c = xf(1.82, 2.86, -2.03); cyl(.22, .22, .04, 'brass', 0, 0, 0, c, 40, (PI / 2, 0, 0)); cyl(.195, .195, .045, 'china', 0, 0, .002, c, 40, (PI / 2, 0, 0))
for i in range(12): a = i / 12 * TAU; box(.012, .02 if i % 3 else .04, .004, 'navy', math.sin(a) * .165, math.cos(a) * .165, .028, c, 0, 1, (0, 0, -a))
# столик
x, z = -2.2, .42
turn([(0, 0), (.86, 0), (.86, .008), (.84, .012), (0, .012)], 'matte:#d9466f', x + .1, .132, z, None, 56); turn([(0, 0), (.72, 0), (.71, .004), (0, .004)], 'matte:#ffe3d2', x + .1, .144, z, None, 56); turn([(0, .148), (.6, .148), (.6, .1485), (0, .1485)], 'matte:#f3a7bd', x + .1, 0, z, None, 48)
turn([(0, 0), (.22, 0), (.22, .02), (.1, .045), (.04, .07), (.028, .2), (.04, .3), (.028, .4), (.03, .64), (.12, .7), (0, .7)], 'dark', x, .145, z); turn([(0, 0), (.34, 0), (.36, .01), (.36, .026), (.35, .034), (0, .034)], 'china', x, .843, z, None, 48)
def chair(x, z, a):
    g = xf(x, .145, z, ry=a); turn([(0, 0), (.19, 0), (.2, .015), (.2, .03), (.17, .055), (0, .06)], '#d92c60', 0, .44, 0, g, 28)
    for i in (-1, 1):
        for j in (-1, 1): rod([(i * .13, .445, j * .13), (i * .155, .2, j * .155), (i * .19, 0, j * .2)], .012, 'brass', g, 8, 5)
    rod([(-.17, .45, -.13), (-.2, .62, -.18), (-.17, .83, -.2), (0, .92, -.21), (.17, .83, -.2), (.2, .62, -.18), (.17, .45, -.13)], .014, 'brass', g, 8, 24); ring(.09, .008, 'brass', 0, .72, -.205, g, 20, 6); rod([(0, .81, -.207), (0, .915, -.21)], .008, 'brass', g, 6); rod([(0, .47, -.17), (0, .63, -.2)], .008, 'brass', g, 6)
chair(x + .62, z + .1, -PI / 2 - .1); chair(x - .05, z - .66, .05)
for px, pz, a, c in ((x + .14, z + .1, .4, '#f6a9ba'), (x - .1, z - .14, 2.6, '#5a2c1d')):
    turn([(0, 0), (.07, 0), (.11, .016), (.108, .02), (.065, .008), (0, .008)], 'china', px, .878, pz, None, 28); g = xf(px, .886, pz, ry=a); arc = [(-.07 + .14 * math.cos(t), .14 * math.sin(t)) for t in [-.36 + .72 * i / 8 for i in range(9)]]; p = [(-.07, 0)] + arc
    for y, h, k in ((0, .026, '#e8b878'), (.026, .012, '#fff3df'), (.038, .026, '#e8b878'), (.064, .016, c)): m = len(p); put([(q[0], y, q[1]) for q in p] + [(q[0], y + h, q[1]) for q in p], [tuple(range(m)), tuple(reversed(range(m, 2 * m)))] + [(j, j + m, (j + 1) % m + m, (j + 1) % m) for j in range(m)], 'satin:' + k, g)
    orb(.018, '#d4163f', .025, .096, 0, g, 10, 6)
for px, pz in ((x + .2, z - .14), (x - .08, z + .2)): turn([(0, 0), (.05, 0), (.065, .008), (0, .006)], 'china', px, .877, pz, None, 20); cup(px, .883, pz, 1.1); cyl(.037, .034, .004, 'satin:#5b3019', px, .95, pz, None, 14)
turn([(0, 0), (.03, 0), (.04, .05), (.02, .11), (.026, .13), (0, .12)], '#9cc8ee', x - .2, .878, z - .02, None, 16)
def flower(at, s, c, k=5):
    v, f = [(0, .012, 0)], []
    for i in range(k): a = i / k * TAU; b = TAU / k * .46; v += [(math.sin(a - b) * .62, .1, math.cos(a - b) * .62), (math.sin(a) * 1.05, .22, math.cos(a) * 1.05), (math.sin(a + b) * .62, .1, math.cos(a + b) * .62)]; j = 1 + i * 3; f += [(0, j, j + 1), (0, j + 1, j + 2)]
    q = (at or I) @ Matrix.Diagonal((s, s, s, 1)); put(v, f, 'leaf:' + c, q); vv, ff = ball(.24, 6, 4); put([(a, b + .1, e) for a, b, e in vv], ff, 'leaf:#ffe08a', q)
for i in range(5): a = i * 1.26; p = (x - .2 + math.sin(a) * .035, 1.03 + (i % 2) * .025, z - .02 + math.cos(a) * .035); rod([(x - .2, .99, z - .02), p], .003, 'leaf', None, 5); flower(xf(*p, rx=.6, ry=a), .034, '#ff86ae' if i % 2 else '#ffd24d')
# консоль с подарочными тортами
x, z = 2.7, -.05; box(.42, .05, 1.25, 'wood', x, .93, z); box(.36, .03, 1.15, 'wood', x, .38, z); [cyl(.014, .014, .78, 'brass', x + j, .52, z + i, None, 10) for i in (-.55, .55) for j in (-.16, .16)]
def pack(y, dz, w, h, c, k):
    box(w, h, w, c, x, y + h / 2, z + dz, None, .012); box(w + .02, h * .22, w + .02, c, x, y + h * .9, z + dz, None, .01); box(w + .026, h + .008, .035, k, x, y + h / 2, z + dz, None, .003, 1); box(.035, h + .008, w + .026, k, x, y + h / 2, z + dz, None, .003, 1)
    for s in (-1, 1): ring(.04, .009, k, x, y + h + .03, z + dz + s * .036, None, 18, 6, (0, PI / 2, 0), TAU, (1, .7, 1)); rod([(x, y + h + .01, z + dz), (x + .03 * s, y + h + .012, z + dz + .07 * s), (x + .05 * s, y + h + .008, z + dz + .11 * s)], .007, k, None, 5, 6)
pack(.955, -.35, .32, .24, '#f6a9ba', '#fffaf3'); pack(.955, .05, .28, .2, '#9cc8ee', '#ffd24d'); pack(.395, -.3, .3, .26, '#ffd24d', '#d92c60'); pack(.395, .22, .32, .22, '#c8b1ea', '#fffaf3')
def blade(at, l, w, c, k):                              # длинный изогнутый лист
    v = []; n = 5
    for i in range(n + 1): t = i / n; q = w * math.sin(PI * (.1 + .9 * t) ** .8); y = l * math.sin(t * 1.5) / 1.2; o = l * .55 * t * t; v += [(-q, y + q * .3, o), (0, y, o), (q, y + q * .3, o)]
    put(v, [e for i in range(n) for e in ((i * 3, i * 3 + 1, i * 3 + 4, i * 3 + 3), (i * 3 + 1, i * 3 + 2, i * 3 + 5, i * 3 + 4))], c, at, [(k * (.75 if j % 3 == 1 else 1),) * 3 for j in range(18)])
turn([(0, 0), (.07, 0), (.095, .16), (.1, .165), (.08, .16), (.075, .14), (0, .14)], 'pot', x, .955, z + .45, None, 24); r = random.Random(12); [blade(xf(x, 1.09, z + .45, ry=r.random() * TAU), .2 + r.random() * .16, .022, 'leaf2', .8 + r.random() * .35) for _ in range(30)]
for x, z, a in ((-2.94, -1.0, 1), (2.94, -1.25, -1), (2.94, 1.3, -1)): box(.54, .72, .03, 'wood', 0, 0, 0, xf(x, 1.95, z, ry=a * PI / 2), .01)

with part('lid'): box(.36, .36, .035, 'navy', 2.97, 2.35, F + .03, None, .015)
# ---------- улица ----------
for s in (1, -1): q = xf(1.0, 0, 3.75, ry=-.22) @ xf(0, .56, s * .16, rx=-s * .2); box(.62, .96, .03, 'dark', 0, 0, 0, q, .004); [box(.06, 1.12, .05, 'wood', e * .34, 0, 0, q, .012) for e in (-1, 1)]; [box(.74, .08, .05, 'wood', 0, e * .515, 0, q, .012) for e in (-1, 1)]      # меловой штендер
def leafAt(at, s, c, k):
    v = [(0, 0, 0), (-.2 * s, .04 * s, .5 * s), (0, -.02 * s, .5 * s), (.2 * s, .04 * s, .5 * s), (0, -.08 * s, 1.1 * s)]; put(v, [(0, 2, 1), (0, 3, 2), (1, 2, 4), (2, 3, 4)], c, at, [(k * .7,) * 3, (k,) * 3, (k * .8,) * 3, (k,) * 3, (k * 1.05,) * 3])
def bush(x, z, seed):
    g = xf(x, 0, z); r = random.Random(seed); R, cy = .44, 1.32; turn([(0, 0), (.22, 0), (.24, .03), (.33, .46), (.38, .47), (.38, .57), (.33, .58), (.3, .53), (0, .53)], 'pot', 0, 0, 0, g, 36); ring(.3, .012, 'pot', 0, .3, 0, g, 36, 6, (PI / 2, 0, 0)); cyl(.3, .3, .03, 'soil', 0, .53, 0, g, 24); rod([(0, .5, 0), (.02, .7, .01), (-.01, .9, -.01), (0, 1.1, 0)], .032, 'wood', g, 8, 8); orb(R * .86, 'leaf:#356b3c', 0, cy, 0, g, 18, 12)
    for i in range(950):
        u, a = r.random() * 2 - 1, r.random() * TAU; q = math.sqrt(1 - u * u); k = R * (.84 + r.random() * .14); d = Vector((math.sin(a) * q, u, math.cos(a) * q)); rot = Vector((0, 1, 0)).rotation_difference(d).to_matrix().to_4x4()
        leafAt(g @ Matrix.Translation(d * k + Vector((0, cy, 0))) @ rot @ xf(rx=-.35 - r.random() * .5, ry=r.random() * TAU), .11 + r.random() * .05, 'leaf' if i % 3 else 'leaf2', .8 + r.random() * .35)
    for i in range(30): u, a = r.random() * 1.8 - .8, r.random() * TAU; q = math.sqrt(max(0, 1 - u * u)); d = Vector((math.sin(a) * q, u, math.cos(a) * q)); flower(g @ Matrix.Translation(d * R * 1.06 + Vector((0, cy, 0))) @ Vector((0, 1, 0)).rotation_difference(d).to_matrix().to_4x4(), .058, '#ff86ae' if i % 3 else '#ffd24d')
bush(-3.55, 2.95, 5); bush(3.2, 2.98, 19)
r = random.Random(88)                                   # плющ на левой стене
for v0 in range(7):
    y, z = .1, -2.05 + v0 * .2; top = 2.3 + r.random() * 1.8; P = []
    while y < top:
        y += .085; z += (r.random() - .47) * .1; P.append((-W / 2 - .03, y, z))
        for k in range(3): leafAt(xf(-W / 2 - .05 - r.random() * .05, y + r.random() * .1, z + (r.random() - .5) * .3, ry=-PI / 2) @ xf(rx=.9 + r.random() * .5, rz=(r.random() - .5) * 1.8), .14 + r.random() * .07, 'leaf' if r.random() > .5 else 'leaf2', .75 + r.random() * .4)
    rod(P[::3], .008, 'wood', None, 5)
g = xf(-1.3, 0, 2.95)                                   # скамейка
for i in range(4): box(1.7, .045, .1, 'wood', 0, .46, -.17 + i * .115, g, .012, .5)
for i in range(3): box(1.7, .085, .035, 'wood', 0, .6 + i * .115, -.245 - i * .012, g, .012, .5)
for x in (-.7, .7): rod([(x, 0, .24), (x, .1, .2), (x, .32, .2), (x, .43, .1), (x, .43, -.18)], .02, 'dark', g, 8, 14); rod([(x, 0, -.3), (x, .1, -.24), (x, .43, -.2), (x, .92, -.29)], .02, 'dark', g, 8, 12); rod([(x, .62, -.235), (x, .68, -.1), (x, .66, .12), (x, .6, .19), (x, .43, .17)], .018, 'dark', g, 8, 14)
g = xf(-4.15, 0, 3.75)                                  # фонарь
turn([(0, 0), (.19, 0), (.19, .07), (.15, .09), (.1, .16), (.075, .3), (.09, .34), (.06, .4), (.045, 1.4), (.065, 1.44), (.045, 1.48), (.038, 2.6), (.07, 2.66), (.1, 2.69), (0, 2.7)], 'dark', 0, 0, 0, g, 24); cyl(.16, .1, .34, 'glow', 0, 2.88, 0, g, 6)
for i in range(6): a = (i + .0) / 6 * TAU; rod([(math.sin(a) * .105, 2.7, math.cos(a) * .105), (math.sin(a) * .168, 3.05, math.cos(a) * .168)], .009, 'dark', g, 6)
turn([(0, 3.05), (.22, 3.05), (.22, 3.07), (.12, 3.17), (.03, 3.24), (.045, 3.28), (.02, 3.32), (0, 3.36)], 'dark', 0, 0, 0, g, 24)
A, B = Vector((-4.15, 3.18, 3.75)), Vector((-3.26, 3.75, 2.05)); P = []                # гирлянда от фонаря к углу
for i in range(25): t = i / 24; p = A.lerp(B, t); p.y -= .55 * math.sin(PI * t); P.append(tuple(p))
rod(P, .007, 'dark', None, 5)
for i in range(1, 24, 2): p = P[i]; cyl(.012, .012, .03, 'dark', p[0], p[1] - .018, p[2], None, 6); orb(.032, 'glow', p[0], p[1] - .058, p[2], None, 8, 6, (1, 1.2, 1))
g = xf(3.86, .33, .25, ry=PI / 2, rx=0) @ xf(rz=0)         # велосипед доставки у правой стены: колёса вдоль стены
for x in (-.52, .52):
    ring(.31, .02, 'matte:#23263c', x, 0, 0, g, 36, 8); ring(.285, .009, 'steel', x, 0, 0, g, 32, 6); cyl(.025, .025, .09, 'steel', x, 0, 0, g, 12, (PI / 2, 0, 0)); [rod([(x, 0, 0), (x + math.cos(i / 12 * TAU) * .28, math.sin(i / 12 * TAU) * .28, 0)], .002, 'steel', g, 4) for i in range(12)]
    ring(.345, .012, '#d92c60', x, 0, 0, g, 18, 6, (0, 0, .35), 2.3)
q = dict(b=(-.06, -.04, 0), s=(-.2, .42, 0), h=(.36, .42, 0), r=(-.52, 0, 0), f=(.52, 0, 0), t=(.33, .52, 0))
for a, b in ('bs', 'sh', 'bh', 'rb', 'rs', 'tf'): rod([q[a], q[b]], .016, '#d92c60', g, 10)
rod([(.33, .5, 0), (.31, .64, 0)], .012, 'steel', g, 8); rod([(.16, .66, -.24), (.24, .69, -.22), (.32, .65, -.08), (.32, .65, .08), (.24, .69, .22), (.16, .66, .24)], .011, 'steel', g, 8, 20); [cyl(.016, .016, .09, 'matte:#7b2747', .17, .663, s * .23, g, 10, (0, 0, PI / 2)) for s in (-1, 1)]
rod([(-.2, .42, 0), (-.225, .53, 0)], .012, 'steel', g, 8); orb(.1, 'matte:#7b2747', -.24, .555, 0, g, 14, 8, (1.35, .34, .8)); cyl(.075, .075, .012, 'steel', -.06, -.04, .03, g, 24, (PI / 2, 0, 0)); [rod([(-.06, -.04, s * .05), (-.06 + s * .13, -.09, s * .06), (-.06 + s * .13, -.09, s * .13)], .008, 'dark', g, 6) for s in (-1, 1)]
for y, k in ((.44, .8), (.52, .9), (.6, 1)): v = [(.54 + a * .15 * k, y, b * .13 * k) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; rod(v, .009, 'wood', g, 6, None, True)
for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1), (0, 1), (0, -1)): rod([(.54 + a * .12, .43, b * .104), (.54 + a * .15, .6, b * .13)], .008, 'wood', g, 6)
box(.24, .012, .2, 'wood', .54, .435, 0, g, .003); box(.19, .16, .16, '#f6a9ba', .54, .53, 0, g, .01); box(.2, .165, .03, 'china', .54, .53, 0, g, .003); ring(.028, .007, 'china', .54, .63, .02, g, 14, 5); ring(.028, .007, 'china', .54, .63, -.02, g, 14, 5)
box(.12, .22, .06, 'dark', 1.05, 2.1, -F - .05); orb(.09, 'glow', 1.05, 2.12, -F - .18)
x, z = W / 2 - .28, -F - .1; cyl(.055, .055, 4.1, 'dark', x, 2.25, z); [cyl(.075, .075, .05, 'brass', x, y, z) for y in (.8, 2.2, 3.6)]
box(.7, .95, .55, 'matte:#4f9150', -.55, .53, -F - .5, None, .05); box(.76, .08, .62, 'matte:#3f7a43', -.55, 1.03, -F - .5, None, .03); [cyl(.07, .07, .05, 'dark', x, .07, -F - .75, None, 16, (0, 0, PI / 2)) for x in (-.8, -.3)]
cur = 'lid'                                             # крыша
at = xf(2.1, 4.7, -1.3)
for q in range(4): sd = q % 2; w, d = ((.6, .375) if sd else (.75, .3)); bricks(w, 1.14, [], at @ xf(ry=q * PI / 2) @ xf(0, 0, d), '#b5564f', .098, .25)
box(.75, 1.15, .6, 'matte:#d8c3b6', 2.1, 5.27, -1.3, None, 0); box(.9, .12, .75, 'trim', 2.1, 5.9, -1.3); [turn([(0, 0), (.12, 0), (.1, .22), (.12, .24), (.12, .27), (.08, .27), (.08, .05), (0, .05)], 'pot', 2.1 + q, 5.95, -1.3, None, 20) for q in (-.17, .17)]
box(1.15, .65, .8, 'trim', -1.7, 5.05, -.9, None, .05); cyl(.27, .27, .03, 'dark', -1.7, 5.06, -.49, None, 32, (PI / 2, 0, 0)); [ring(q, .008, 'trim', -1.7, 5.06, -.465, None, 32, 6) for q in (.1, .18, .25)]; [box(.5, .02, .012, 'trim', -1.7, 5.06, -.465, None, 0, 1, (0, 0, a)) for a in (0, PI / 2)]
box(1.5, .25, 1, 'trim', .1, 4.8, .5, None, .03); pane_ = xf(.1, 4.935, .5); box(1.34, .03, .84, '#8fb8e8', 0, 0, 0, pane_, .01); box(.04, .05, .84, 'trim', 0, .005, 0, pane_, .01); box(1.34, .05, .04, 'trim', 0, .005, 0, pane_, .01)

# ---------- сборка, мягкие тени, экспорт ----------
for k, p in MAT.items(): material(k, p.get('color', '#ffffff'), p.get('rough', .6), p.get('metal', 0), p.get('coat', 0), p.get('emit'), p.get('power', 0), p.get('alpha', 1))
col = {n: bpy.data.collections.new(t) for n, t in (('world', 'Здание и улица'), ('lid', 'Фасад и крыша'), ('leaf', 'Дверь'))}; root = {}
for n, c in col.items():
    bpy.context.scene.collection.children.link(c); e = bpy.data.objects.new(n, None); c.objects.link(e); root[n] = e
root['leaf'].location = C @ Vector((2.6, 0, F - .08)); bpy.context.view_layer.update(); O = {}
for (n, m), g in G.items():
    o = g.obj(n + '_' + m, bpy.data.materials[m], 50, col[n]); O[n, m] = o
    if m not in ('leaf', 'cloth', 'glass', 'plaster'): q = o.modifiers.new('n', 'WEIGHTED_NORMAL'); q.keep_sharp = True; q.weight = 80
    o.parent = root[n]
    if n == 'leaf': o.data.transform(Matrix.Translation(-root[n].location))
bpy.context.view_layer.update()
for n in col:
    a = [o for (k, m), o in O.items() if k == n and m not in ('glass', 'glow', 'ember', 'screen')]; b = [o for (k, m), o in O.items() if k != n and m not in ('glass', 'glow') and n != 'world']; shade(a, .55, 28, .42, b)
print('ТРЕУГОЛЬНИКИ', {'_'.join(k): tris([o]) for k, o in O.items()}, 'всего', tris(O.values()))
# дерево и штукатурка: на сайте их рисует canvas, а в самом файле — узлы Blender
nt = bpy.data.materials['wood'].node_tree; mx = next(q for q in nt.nodes if q.type == 'MIX'); tx = nt.nodes.new('ShaderNodeTexNoise'); mp = nt.nodes.new('ShaderNodeMapping'); tc = nt.nodes.new('ShaderNodeTexCoord'); rp = nt.nodes.new('ShaderNodeValToRGB'); mp.inputs['Scale'].default_value = (2, 40, 40); tx.inputs['Detail'].default_value = 6
rp.color_ramp.elements[0].color = (*lin('#7d4a20'), 1); rp.color_ramp.elements[0].position = .35; rp.color_ramp.elements[1].color = (*lin('#cf935a'), 1); rp.color_ramp.elements[1].position = .7; nt.links.new(tc.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], tx.inputs[0]); nt.links.new(tx.outputs[0], rp.inputs[0]); nt.links.new(rp.outputs[0], mx.inputs[6])
nt = bpy.data.materials['plaster'].node_tree; mx = next(q for q in nt.nodes if q.type == 'MIX'); tc = nt.nodes.new('ShaderNodeTexCoord'); sx = nt.nodes.new('ShaderNodeSeparateXYZ'); rp = nt.nodes.new('ShaderNodeValToRGB'); mr = nt.nodes.new('ShaderNodeMath'); mr.operation = 'DIVIDE'; mr.inputs[1].default_value = H; rp.color_ramp.interpolation = 'CONSTANT'; rp.color_ramp.elements[0].color = (*lin('#ee9db4'), 1); rp.color_ramp.elements[1].position = 1.05 / H; rp.color_ramp.elements[1].color = (*lin('#ffeed6'), 1); nt.links.new(tc.outputs['Object'], sx.inputs[0]); nt.links.new(sx.outputs[2], mr.inputs[0]); nt.links.new(mr.outputs[0], rp.inputs[0]); nt.links.new(rp.outputs[0], mx.inputs[6])
export(HERE + '/out/shop.glb', [*root.values(), *O.values()]); print('GLB', os.path.getsize(HERE + '/out/shop.glb') // 1024, 'КБ')
studio((-6.4, 4.1, 14.2), (0, 2.35, 0), 50, (1400, 1200), 64, power=2.6)
for x, y, z, e in ((-.7, 2.75, .7, 90), (1.9, 2.6, .9, 45), (-.6, 2.9, -1, 60), (-4.15, 2.7, 4.05, 25)): l = bpy.data.lights.new('Лампа', 'POINT'); l.energy = e; l.color = lin('#ffc983'); l.shadow_soft_size = .12; o = bpy.data.objects.new('Лампа', l); o.location = C @ Vector((x, y, z)); bpy.context.scene.collection.objects.link(o)
bpy.ops.wm.save_as_mainfile(filepath=HERE + '/shop.blend', compress=True)
