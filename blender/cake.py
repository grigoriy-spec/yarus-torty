# Детали торта. Запуск: blender -b --factory-startup -P blender/cake.py
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
clear(); random.seed(4)
R, H, CUT, HALF = 1.5, 1.2, .3, .56                     # эталонный ярус; сайт растягивает его под число гостей, не трогая края
FROM, LEN = CUT + HALF, TAU - 2 * HALF
M = dict(coat=material('coat', '#f6a9ba', .5, coat=.2, sss=.15), cream=material('cream', '#fff3dc', .55), sponge=material('sponge', '#6b3a24', .95), fill=material('fill', '#8c1235', .22, coat=.8),
         drip=material('drip', '#4a2012', .16, coat=1), pipe=material('pipe', '#fbd4dc', .5, sss=.15), rasp=material('rasp', '#d4163f', .3, coat=.5, sss=.2), blue=material('blue', '#46529f', .55), straw=material('straw', '#ffffff', .28, coat=.6, sss=.15),
         leaf=material('leaf', '#4d9150', .5), rose=material('rose', '#ff8f84', .5, sss=.2), plate=material('plate', '#ffffff', .15, coat=1), gold=material('gold', '#e2ac45', .25, 1))
nz = lambda *p: noise.noise(Vector(p))

# ---------- ярус ----------
def side(b=.1):                                          # профиль крема: чуть живой, с мягким краем
    p = [(R - .03, 0), (R - .004, .02)] + [(R, .02 + (H - b - .02) * i / 9) for i in range(1, 10)]
    p += [(R - b + math.cos(a) * b, H - b + math.sin(a) * b) for a in [i / 7 * math.pi / 2 for i in range(1, 8)]]
    return p + [(R * k, H) for k in (.86, .7, .45, .2)] + [(0, H)]
def alive(v):
    o = []
    for x, y, z in v:
        r = math.hypot(x, z); a = math.atan2(x, z); q = .007 * nz(math.sin(a) * 2, y * 5, math.cos(a) * 2) + .0035 * math.sin(y * 26 + 2 * nz(math.sin(a), 3, math.cos(a)))
        k = (r + q * min(1, r / R * 1.2)) / r if r > 1e-4 else 1; t = max(0, min(1, (y - H + .06) / .06)) * .008 * nz(x * 3, 7, z * 3) if r < R - .1 else 0
        o.append((x * k, y + t, z * k))
    return o
v, f = lathe(side(), 112); full = Geo().add(alive(v), f).obj('tier_full', M['coat'], 180)
v, f = lathe(side(), 96, FROM, LEN); cut = Geo().add(alive(v), f)
cream, sponge, fill = Geo(), Geo(), Geo()
L = [(sponge, .23), (fill, .11), (sponge, .23), (fill, .11), (sponge, .23)]; S = sum(q for _, q in L)
for a, sg in ((CUT + HALF, -1), (CUT - HALF, 1)):        # два среза
    d = Vector((math.sin(a), 0, math.cos(a))); n = Vector((math.cos(a), 0, -math.sin(a))) * sg
    P = lambda r, y, o=0: tuple(d * r + Vector((0, y, 0)) + n * o)
    def sheet(g, r0, r1, y0, y1, nr, ny, off, col, uv=True):
        vv, cc, uu, ff = [], [], [], []
        for i in range(nr + 1):
            for j in range(ny + 1):
                r, y = r0 + (r1 - r0) * i / nr, y0 + (y1 - y0) * j / ny; e = min(j, ny - j) / ny * 2
                y += (.012 * nz(r * 7, y0 * 9, sg) if 0 < j < ny else .010 * nz(r * 6, y * 20, sg)); vv.append(P(r, y, off(r, y, e, i == nr))); cc.append(col(r, y)); uu.append((r / 1.6, y / .4))
        for i in range(nr):
            for j in range(ny): q = (i * (ny + 1) + j, (i + 1) * (ny + 1) + j, (i + 1) * (ny + 1) + j + 1, i * (ny + 1) + j + 1); ff.append(q if sg < 0 else q[::-1])
        g.add(vv, ff, cc, uu)
    pr = [(0, 0)] + side(); cut.add([P(r, y, -.004) for r, y in pr], [tuple(range(len(pr))) if sg < 0 else tuple(reversed(range(len(pr))))])
    ri, top, y = R - .075, H - .085, .012
    sheet(cream, 0, ri + .012, .006, top + .01, 24, 10, lambda r, y, e, z: .004 + .003 * nz(r * 9, y * 9, 1), lambda r, y: (1, 1, 1))
    for i, (g, q) in enumerate(L):
        h = q / S * (top - .012)
        if g is sponge: sheet(g, 0, ri, y + .009, y + h - .009, 56, 7, lambda r, y, e, z: .013 * min(1, e * 4) + .013 * nz(r * 24, y * 24, sg * 3) * (e > 0) + (.0 if not z else -.008), lambda r, y: (lambda k: (k, k * .97, k * .93))(1 - .34 * max(0, nz(r * 30, y * 30, 5)) - .12 * (r > ri - .05)))
        else: sheet(g, 0, ri, y - .003, y + h + .003, 44, 5, lambda r, y, e, z: .010 + .024 * math.sqrt(e) * (1 + .5 * nz(r * 9, i, sg)) - (.02 if z else 0), lambda r, y: (lambda k: (k, k, k))(1 - .2 * max(0, nz(r * 12, y * 14, 8))))
        y += h
cut = cut.obj('tier_cut', M['coat'], 40); cream = cream.obj('cut_cream', M['cream'], 180); sponge = sponge.obj('cut_sponge', M['sponge'], 180); fill = fill.obj('cut_fill', M['fill'], 180)
shade([cut, cream, sponge, fill], .5, 40, .5)

# ---------- глазурь: шапка и подтёки сливаются в одну массу ----------
def glaze(name, start, length, seed, target):
    r = random.Random(seed); cl = length > 6.2; t = .036; top = [(0, H - .02), (R - .02, H - .02), (R + .012, H - .05), (R + .03, H - .035), (R + .026, H + .004), (R - .03, H + t - .004), (R - .12, H + t), (R * .5, H + t), (0, H + t)]
    g = Geo(); v, f = lathe(top, 160, start, length); g.add(v, f)
    if not cl:
        for a, s in ((start, 1), (start + length, -1)): k = [(p * math.sin(a), y, p * math.cos(a)) for p, y in top]; q = tuple(range(len(k))); g.add(k, [q if s < 0 else q[::-1]])
    O = [g.obj('g', M['drip'], 180)]; b = bmesh.new(); b.from_mesh(O[0].data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-4); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(O[0].data); b.free()
    n = round(R * 12 * length / TAU); pad = 0 if cl else .09
    for i in range(n):
        a = start + pad + (length - 2 * pad) * (i + .5 + (r.random() - .5) * .3) / n; l = H * (.13 + r.random() ** 1.3 * .44); w = .062 + r.random() * .022
        path, rad = [], []
        for k in range(12):
            u = k / 11; y = H + .005 - u * (l + .005); rr = R - .05 * (1 - min(1, u * 5)) + .006; path.append((0, y, rr)); rad.append(w * (1.5 - 3 * u if u < .17 else 1 - .22 * math.sin((u - .17) / .83 * math.pi) + .16 * max(0, u - .8) * 5))
        v, f = tube(path, rad, 12); v += [(p[0], p[1], p[2]) for p in []]; q = Geo().add([(x, y, R + .004 + (z - R) * .62) for x, y, z in v], f)
        c = ball(rad[-1], 12, 8, 1.0); q.add([(x, y + H - l, R + .006 + z * .72) for x, y, z in c[0]], c[1])
        O.append(Geo().add([tuple(Matrix.Rotation(a, 3, 'Y') @ Vector(p)) for p in q.v], q.f).obj('d', M['drip'], 180))
    return melt(O, .0185, 7, target).obj(name, M['drip'], 180)
dfull, dcut = glaze('drip_full', 0, TAU, 11, 9500), glaze('drip_cut', FROM + .012, LEN - .024, 23, 8000)

# ---------- кремовая ракушка из насадки «звезда» ----------
v, f = [], []; N, K = 16, 9
for i in range(K + 1):
    t = i / K; r = .083 * math.sin(math.pi * min(1, t * 1.02 + .04) ** .62) ** .8 + .002; x = -.085 + .19 * t; y = .062 * (1 - t) ** .7 + .012
    for j in range(N): a = TAU * j / N + t * .7; q = r * (1.2 if j % 2 else .78); v.append((x, y + math.sin(a) * q * .95, math.cos(a) * q))
f = [(i * N + j, i * N + (j + 1) % N, (i + 1) * N + (j + 1) % N, (i + 1) * N + j) for i in range(K) for j in range(N)]; f = [q[::-1] for q in f] + [tuple(range(N)), tuple(reversed(range(K * N, K * N + N)))]
shell = Geo().add(v, f, [((.86, .86, .86) if j % 2 == 0 else (1, 1, 1)) for i in range(K + 1) for j in range(N)]).obj('shell', M['pipe'], 180)

# ---------- ягоды ----------
g, rr = Geo(), .0385                                     # малина: каждое зёрнышко отдельное, внутри тёмная сердцевина
for u in range(7):
    ph = .12 + u * .335; m = max(1, round(10.5 * math.sin(ph) ** .9)); 
    for w in range(m):
        a = (w + (u % 2) * .5) / m * TAU + .3 * nz(u, w, 1); k = 1 - .1 * max(0, ph - 1.5); c = Vector((math.sin(ph) * math.sin(a) * .094 * k, .118 + math.cos(ph) * .128, math.sin(ph) * math.cos(a) * .094 * k)); o = (c - Vector((0, .1, 0))).normalized(); q = rr * (1 + .12 * nz(u * 3, w * 3, 2))
        v, f = ball(q, 8, 6); K = [Vector(p).dot(o) / q for p in v]; f = [t for t in f if max(K[i] for i in t) > .05]
        g.add([tuple(Vector(p) + c) for p in v], f, [(.5 + .5 * e, .16 + .84 * e, .3 + .7 * e) for e in (max(0, min(1, (x + .1) / .7)) for x in K)])
v, f = ball(.088, 12, 8, 1.3); g.add([(x, y + .11, z) for x, y, z in v], f, (.4, .1, .2)); rasp = g.obj('raspberry', M['rasp'], 180)
g = Geo(); v, f = lathe([(0, 0), (.045, .004), (.075, .025), (.094, .06), (.097, .09), (.085, .126), (.06, .152), (.045, .160), (.043, .172), (.032, .170), (.028, .155), (0, .150)], 20); V, col = [], []
for x, y, z in v:
    a = math.atan2(x, z); r = math.hypot(x, z); k = .72 + .5 * max(0, nz(x * 12, y * 12, z * 12)) + .25 * (y / .16)
    if y > .165: y += .009 * math.cos(a * 5); x *= 1 + .16 * math.cos(a * 5); z *= 1 + .16 * math.cos(a * 5)
    if y > .148 and r < .04: k = .28
    V.append((x, y, z)); col.append((k, k, min(1.2, k * 1.05)))
berry = g.add(V, f, [tuple(min(1, q) for q in c) for c in col]).obj('blueberry', M['blue'], 180)
g = Geo(); pr = [(0, 0), (.03, .008), (.062, .045), (.092, .1), (.108, .155), (.106, .2), (.086, .235), (.05, .25), (0, .243)]; P = curve([(r, y, 0) for r, y in pr], 13); v, f = lathe([(max(0, p[0]), p[1]) for p in P], 20)
red, pale = lin('#d9152f'), lin('#f6b79a'); g.add(v, f, [tuple(a + (b - a) * max(0, min(1, (y - .2) / .05)) * .8 for a, b in zip(red, pale)) for x, y, z in v])
def prad(y): return np.interp(y, [p[1] for p in P[:11]], [p[0] for p in P[:11]])
for i in range(7):
    y = .035 + i * .029; m = max(4, round(prad(y) * 95))
    for j in range(m):
        a = (j + (i % 2) * .5) / m * TAU; r = prad(y); q = [(0, .0085, .001), (.0048, 0, .001), (0, -.0085, .001), (-.0048, 0, .001), (0, 0, .0045)]
        g.add([tuple(Matrix.Rotation(a, 3, 'Y') @ Vector((p[0], y + p[1], float(r) + p[2] - .0005))) for p in q], [(0, 3, 4), (3, 2, 4), (2, 1, 4), (1, 0, 4)], lin('#ffd98a'))
gr = lin('#4f9a45')
for i in range(8):
    a = i / 8 * TAU; q, ff = [], []
    for k in range(5): t = k / 4; w = .024 * math.sin(math.pi * (.18 + .82 * t) ** .8); q += [(-w, .249 + .018 * math.sin(t * 3) - .014 * t, .012 + t * .092), (0, .245 + .018 * math.sin(t * 3) - .014 * t, .012 + t * .092), (w, .249 + .018 * math.sin(t * 3) - .014 * t, .012 + t * .092)]
    for k in range(4): ff += [(k * 3, k * 3 + 1, k * 3 + 4, k * 3 + 3), (k * 3 + 1, k * 3 + 2, k * 3 + 5, k * 3 + 4)]
    g.add([tuple(Matrix.Rotation(a, 3, 'Y') @ Vector(p)) for p in q], ff, [tuple(c * (.7 if j % 3 == 1 else 1) for c in gr) for j in range(15)])
v, f = tube([(0, .24, 0), (.003, .265, .002), (.012, .285, .004)], [.007, .006, .008], 6); g.add(v, f, gr)
straw = g.obj('strawberry', M['straw'], 50)

# ---------- роза и лист ----------
g = Geo()
def petal(a, r0, h, w, lean, curl, y0, nu=8, nv=6, dark=.6):
    v, c, f = [], [], []
    for j in range(nv + 1):
        t = j / nv; z = max(0, (t - .55) / .45); hw = w * (.5 + .5 * math.sin(math.pi * min(.62, .1 + t * .62)))
        for i in range(nu + 1):
            u = i / nu * 2 - 1; e = 1 - .30 * abs(u) ** 2.2 * t * t; r = r0 * (.42 + .58 * t ** .55) + lean * t * t + curl * z * z * (1 - .35 * u * u); y = y0 + h * t * e - curl * .75 * z ** 3
            q = a + u * hw; r *= 1 + .035 * math.sin(u * 5 + a * 5) * t; v.append((math.sin(q) * r, y, math.cos(q) * r)); k = dark + (1.05 - dark) * t ** .9; c.append((min(1, k * 1.05), min(1, k * .94), min(1, k * .95)))
    for j in range(nv):
        for i in range(nu): p = j * (nu + 1) + i; f.append((p, p + 1, p + nu + 2, p + nu + 1))
    g.add(v, f, c)
petal(0, .022, .20, 2.7, -.006, 0, .03, 14, 5, .74); petal(2, .034, .197, 2.2, -.004, .003, .025, 12, 5, .74)
for n, r0, h, w, lean, curl, y0, d in ((3, .052, .195, 1.35, -.002, .010, .016, .74), (4, .074, .188, 1.08, .002, .018, .008, .76), (5, .096, .172, .92, .006, .028, 0, .78), (5, .116, .145, .92, .014, .036, -.004, .8)):
    for i in range(n): petal(i / n * TAU + n * 1.7, r0, h * random.uniform(.95, 1.05), w, lean, curl, y0, dark=d)
rose = g.obj('rose', M['rose'], 180); shade([rose], .1, 40, .6)
v, c, f = [], [], []; NL, NW = 9, 6
for i in range(NL + 1):
    t = i / NL; w = .30 * math.sin(math.pi * t ** .8) ** .85 * (1 + (.12 if i % 2 else -.05)) + .004
    for j in range(NW + 1): u = j / NW * 2 - 1; v.append((u * w, .10 * math.sin(t * 2.6) + abs(u) * w * .38 - .03 * math.cos(u * 6 + t * 18) * (1 - abs(u)) * .5, t)); k = .62 + .38 * min(1, abs(u) * 1.6) - .12 * (math.sin(t * 26 + abs(u) * 5) > .55); c.append((k, k, k * .95))
for i in range(NL):
    for j in range(NW): p = i * (NW + 1) + j; f.append((p, p + 1, p + NW + 2, p + NW + 1))
leaf = Geo().add(v, [q[::-1] for q in f], c).obj('leaf', M['leaf'], 180)

# ---------- фарфоровая подставка ----------
PR = 1.88; g = Geo(); v, f = lathe([(0, -.012), (PR - .24, -.012), (PR - .16, 0), (PR - .05, .035), (PR, .045), (PR + .012, .03), (PR - .03, -.01), (PR - .14, -.075), (PR - .3, -.1), (.52, -.105), (.3, -.16), (.2, -.28), (.165, -.42), (.2, -.5), (.27, -.54), (.2, -.585), (.27, -.66), (.5, -.75), (.74, -.80), (.82, -.835), (.82, -.86), (0, -.86)], 120)
V = []
for x, y, z in v:
    r, a = math.hypot(x, z), math.atan2(x, z); k = 1 + (.013 * abs(math.sin(a * 12)) if r > PR - .1 else .02 * abs(math.sin(a * 6)) if .6 < r < .9 and y < -.7 else 0); V.append((x * k, y + (.012 * abs(math.sin(a * 12)) if r > PR - .06 and y > 0 else 0), z * k))
g.add(V, f)
stand = g.obj('stand', M['plate'], 50); shade([stand], .5, 32, .6)

KIT = [full, cut, cream, sponge, fill, dfull, dcut, shell, rasp, berry, straw, rose, leaf, stand]
for o in KIT: print('ДЕТАЛЬ', o.name, tris([o]))
export(HERE + '/out/cake.glb', KIT); print('GLB', os.path.getsize(HERE + '/out/cake.glb') // 1024, 'КБ')

# ---------- собранный торт: чтобы открыть файл и увидеть его целиком ----------
parts = bpy.data.collections.new('Детали для сайта'); show = bpy.data.collections.new('Торт'); sc = bpy.context.scene.collection; sc.children.link(parts); sc.children.link(show)
for o in KIT: parts.objects.link(o); sc.objects.unlink(o)
parts.hide_render = True; bpy.context.view_layer.layer_collection.children[parts.name].hide_viewport = True
def fit(src, r, h, y, edge=.2, r0=R, name=None, turn=0):
    me = src.data.copy(); o = bpy.data.objects.new(name or src.name + '_торт', me); show.objects.link(o)
    for v in me.vertices:
        x, z, yy = v.co.x, v.co.y, v.co.z; q = math.hypot(x, z); k = ((q + r - r0) if q > r0 - edge else q * (r - edge) / (r0 - edge)) / q if q > 1e-5 else 1
        if h: yy = yy + h - H if yy > H - .2 else yy * (h - .2) / (H - .2)
        v.co = (x * k, z * k, yy)
    o.location.z = y; o.rotation_euler.z = turn; me.update(); return o
def put(src, x, y, z, s=1, rx=0, ry=0, rz=0, mat=None):
    o = bpy.data.objects.new(src.name + '_торт', src.data); show.objects.link(o); o.matrix_world = C @ xf(x, y, z, rx, ry, rz, s) @ C.inverted()
    if mat: o.material_slots[0].link = 'OBJECT'; o.material_slots[0].material = mat
W = material('rose_w', '#fff3e6', .5, sss=.2); T = [(1.47, 0), (1.05, .98), (.63, 1.96)]; h = .98; r = random.Random(3)
fit(stand, 1.85, 0, 0, .3, PR)
for i, (q, y) in enumerate(T):
    last = i == 2
    if last: [fit(o, q, h, y) for o in (cut, cream, sponge, fill)]
    else: fit(full, q, h, y)
    n = round(TAU * q / .135)
    for j in range(n):
        a = j / n * TAU
        if not last or abs(math.atan2(math.sin(a - CUT), math.cos(a - CUT))) > HALF + .05: put(shell, math.sin(a) * (q + .012), y, math.cos(a) * (q + .012), .95, ry=a)
    rr = q * .72 if last else (q + T[i + 1][0]) / 2; A = [CUT + HALF + .35 + (TAU - 2 * HALF - .7) * j / 8 for j in range(9)] if last else [c + j * .29 / rr for c in (CUT - .95 + i, CUT + 1.15 + i, CUT + 2.7 + i, CUT + 4.1 + i) for j in (-1, 0, 1)]
    for j, a in enumerate(A):
        x, z = math.sin(a) * rr, math.cos(a) * rr; Y = y + h; k = j % 4 if last else j % 3 + (j // 3 % 2) * 3
        if k in (1, 4): put(rose, x, Y, z, 1.05, ry=a, mat=W if (i + j) % 2 else None); [put(leaf, x + math.sin(a + d) * .09, Y + .02, z + math.cos(a + d) * .09, .2, ry=a + d) for d in (-1, 1.1)]
        elif k in (0, 3) and (i + j) % 2: put(straw, x + math.sin(a) * .11, Y + .1, z + math.cos(a) * .11, 1, rx=-1.38, ry=a)
        elif k in (0, 3): put(rasp, x, Y - .01, z, .88, ry=r.random() * 6)
        else: put(berry, x, Y, z, 1, rx=.3, ry=a); put(berry, x + math.sin(a + 1.8) * .16, Y, z + math.cos(a + 1.8) * .16, .85, rx=-.4, ry=a)
bpy.context.scene.collection.children  # подставка и свет
fl = bpy.data.meshes.new('Стол'); s = 40; fl.from_pydata([(-s, -s, -.862), (s, -s, -.862), (s, s, -.862), (-s, s, -.862)], [], [(0, 1, 2, 3)]); fo = bpy.data.objects.new('Стол', fl); sc.objects.link(fo); fo.is_shadow_catcher = True; fl.materials.append(material('Стол', '#3f4bd0', .5)); a = fl.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', [1.] * 16)
studio((1.9, 3.4, 9.4), (0, 1.1, 0), 62, (1400, 1400), 64)
bpy.ops.wm.save_as_mainfile(filepath=HERE + '/cake.blend', compress=True); render(HERE + '/out/cake.png')
