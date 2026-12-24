# Общие инструменты для моделей «Яруса». Координаты как на сайте: X вправо, Y вверх, Z к зрителю.
import bpy, bmesh, math, random, os, sys
import numpy as np
from mathutils import Vector, Matrix, noise, Euler
from mathutils.bvhtree import BVHTree

TAU = math.tau
HERE = os.path.dirname(os.path.abspath(__file__))
C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))        # оси сайта -> оси Blender


def lin(h):
    h = h.lstrip('#')
    if len(h) == 3: h = ''.join(c * 2 for c in h)
    v = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in v)


def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name, color='#ffffff', rough=.6, metal=0., coat=0., emit=None, power=0., alpha=1., sss=0.):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name)
    if m.node_tree is None: m.use_nodes = True
    n = m.node_tree.nodes; b = next(x for x in n if x.type == 'BSDF_PRINCIPLED'); c = (*lin(color), 1)
    s = b.inputs; s['Base Color'].default_value = c; s['Roughness'].default_value = rough; s['Metallic'].default_value = metal
    s['Coat Weight'].default_value = coat; s['Alpha'].default_value = alpha
    if sss: s['Subsurface Weight'].default_value = sss; s['Subsurface Radius'].default_value = (.05, .02, .015)
    if emit: s['Emission Color'].default_value = (*lin(emit), 1); s['Emission Strength'].default_value = power
    a = n.new('ShaderNodeVertexColor'); a.layer_name = 'Col'                   # цвет вершин умножается на цвет материала
    x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1
    x.inputs[6].default_value = c; m.node_tree.links.new(a.outputs[0], x.inputs[7]); m.node_tree.links.new(x.outputs[2], s['Base Color'])
    m.diffuse_color = c
    return m


class Geo:
    """Накопитель геометрии: вершины, грани, цвет и UV на вершину."""
    def __init__(s): s.v, s.f, s.c, s.uv = [], [], [], []

    def add(s, v, f, col=(1, 1, 1), uv=None, m=None):
        k = len(s.v)
        s.v += [tuple(m @ Vector(p)) if m else tuple(p) for p in v]
        flip = m is not None and m.to_3x3().determinant() < 0
        s.f += [tuple(i + k for i in (reversed(q) if flip else q)) for q in f]
        s.c += list(col) if isinstance(col, list) else [col] * len(v)
        s.uv += uv if uv else [(0, 0)] * len(v)
        return s

    def join(s, o, m=None, tint=None):
        c = o.c if tint is None else [tuple(a * b for a, b in zip(q, tint)) for q in o.c]
        return s.add(o.v, o.f, list(c), list(o.uv), m)

    def obj(s, name, mat, smooth=35, coll=None):
        me = bpy.data.meshes.new(name); me.from_pydata([tuple(C @ Vector(p)) for p in s.v], [], s.f); me.materials.append(mat)
        a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.array([(*c, 1) for c in s.c], 'f').ravel())
        if any(u != (0, 0) for u in s.uv):
            u = me.uv_layers.new(name='UVMap'); li = np.empty(len(me.loops), 'i'); me.loops.foreach_get('vertex_index', li); u.data.foreach_set('uv', np.array(s.uv, 'f')[li].ravel())
        me.validate(); me.update()
        o = bpy.data.objects.new(name, me); (coll or bpy.context.scene.collection).objects.link(o)
        me.shade_smooth() if smooth >= 180 else me.set_sharp_from_angle(angle=math.radians(smooth))
        return o


def take(o):                                                                    # объект Blender -> Geo, модификаторы применены
    d = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(d); me = e.to_mesh(); g = Geo(); I = C.inverted()
    g.v = [tuple(I @ (o.matrix_world @ v.co)) for v in me.vertices]; g.f = [tuple(p.vertices) for p in me.polygons]
    a = me.color_attributes.get('Col'); g.c = [tuple(x.color[:3]) for x in a.data] if a and a.domain == 'POINT' and len(a.data) == len(g.v) else [(1, 1, 1)] * len(g.v)
    g.uv = [(0, 0)] * len(g.v); e.to_mesh_clear(); return g


def lathe(pts, n=48, start=0., length=TAU):
    full = length >= TAU - 1e-6; N = n if full else n + 1; v, f = [], []; k = len(pts)
    for i in range(N):
        a = start + length * i / n; s, c = math.sin(a), math.cos(a); v += [(r * s, y, r * c) for r, y in pts]
    for i in range(n):
        j = (i + 1) % N
        for q in range(k - 1): f.append((i * k + q, j * k + q, j * k + q + 1, i * k + q + 1))
    if sum((pts[i][0] - pts[(i + 1) % k][0]) * (pts[i][1] + pts[(i + 1) % k][1]) for i in range(k)) < 0: f = [q[::-1] for q in f]      # лицом наружу при любом порядке точек
    return weld(v, f)


def weld(v, f, d=1e-5, c=None):                                                 # склеить совпавшие точки, выбросить вырожденные грани
    seen, m, V, K = {}, [], [], []
    for i, p in enumerate(v):
        k = tuple(round(x / d) for x in p)
        if k not in seen: seen[k] = len(V); V.append(p); K.append(c[i] if c else None)
        m.append(seen[k])
    F = []
    for q in f:
        r = []; [r.append(m[i]) for i in q if m[i] not in r]
        if len(r) > 2: F.append(tuple(r))
    return (V, F, K) if c else (V, F)


def ball(r=1, seg=16, ring=10, sy=1):
    return lathe([(r * math.sin(math.pi * i / ring), -r * sy * math.cos(math.pi * i / ring)) for i in range(ring + 1)], seg)


def tube(path, r, n=8, closed=False):                                           # трубка вдоль ломаной, r — число или список
    P = [Vector(p) for p in path]; k = len(P); v, f = [], []; up = None
    for i, p in enumerate(P):
        t = ((P[(i + 1) % k] - P[i - 1]) if closed else (P[min(i + 1, k - 1)] - P[max(i - 1, 0)])).normalized()
        if up is None: up = t.orthogonal().normalized()
        up = (up - t * up.dot(t)).normalized(); w = t.cross(up); R = r[i] if isinstance(r, (list, tuple)) else r
        v += [tuple(p + (up * math.cos(TAU * j / n) + w * math.sin(TAU * j / n)) * R) for j in range(n)]
    for i in range(k if closed else k - 1):
        a, b = i * n, ((i + 1) % k) * n; f += [(a + j, a + (j + 1) % n, b + (j + 1) % n, b + j) for j in range(n)]
    if not closed: f += [tuple(reversed(range(n))), tuple(range((k - 1) * n, k * n))]
    return v, f


def curve(pts, n=20):                                                           # гладкая кривая Катмулла — Рома
    P = [Vector(p) for p in pts]; P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; out = []; S = len(P) - 3
    for i in range(n + 1):
        t = min(i / n * S, S - 1e-6); k = int(t); t -= k; a, b, c, d = P[k:k + 4]
        out.append(tuple(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)))
    return out


def xf(x=0, y=0, z=0, rx=0, ry=0, rz=0, s=1):
    S = Matrix.Diagonal((*(s if isinstance(s, (tuple, list)) else (s, s, s)), 1))
    return Matrix.Translation((x, y, z)) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(rz, 4, 'Z') @ S


def melt(objs, voxel, smooth=6, tris=None):                                     # слить формы в одну мягкую поверхность, как крем
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    if len(objs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = voxel
    s = o.modifiers.new('s', 'SMOOTH'); s.iterations = smooth; s.factor = .5
    if tris:
        n = len(take(o).f) * 2; d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, tris / max(1, n))
    g = take(o); bpy.data.objects.remove(o); return g


def shade(objs, dist=.6, rays=48, dark=.35, extra=()):
    """Мягкие тени в щелях: считаем трассировкой лучей и записываем в цвет вершин."""
    V, F = [], []; I = 0
    for o in [*objs, *extra]:
        w = np.array(o.matrix_world); n = len(o.data.vertices); c = np.empty(n * 3, 'f'); o.data.vertices.foreach_get('co', c)
        V.append(c.reshape(-1, 3) @ w[:3, :3].T + w[:3, 3]); F += [tuple(i + I for i in p.vertices) for p in o.data.polygons]; I += n
    V = np.concatenate(V); T = BVHTree.FromPolygons([tuple(p) for p in V], F); R = []
    for i in range(rays):                                                       # лучи по косинусу
        u, a = (i + .5) / rays, i * 2.39996; r = math.sqrt(u); R.append(Vector((r * math.cos(a), r * math.sin(a), math.sqrt(1 - u))))
    I = 0
    for o in objs:
        me = o.data; W = o.matrix_world; N = W.to_3x3().inverted().transposed(); a = me.color_attributes['Col']; col = np.empty(len(a.data) * 4, 'f'); a.data.foreach_get('color', col); col = col.reshape(-1, 4)
        for i, v in enumerate(me.vertices):
            n = (N @ v.normal).normalized(); q = Vector((0, 0, 1)).rotation_difference(n); p = W @ v.co + n * .004; s = 0
            for r in R:
                h = T.ray_cast(p, q @ r, dist)
                if h[0] is not None: s += 1 - (h[3] / dist) ** 1.5
            k = 1 - (1 - dark) * s / rays; col[i, 0] *= k ** 1.0; col[i, 1] *= k ** 1.12; col[i, 2] *= k ** 1.08      # тень чуть теплее
        a.data.foreach_set('color', col.ravel()); me.update()


def export(path, objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_apply=True, export_animations=False, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_materials='EXPORT', export_normals=True, export_texcoords=True)


def tris(objs): return sum(len(p.vertices) - 2 for o in objs for p in o.data.polygons)


def gpu():                                                                      # настройка видеокарты не хранится в файле, включаем при каждом запуске
    s = bpy.context.scene
    try:
        p = bpy.context.preferences.addons['cycles'].preferences
        for t in ('OPTIX', 'CUDA'):
            try: p.compute_device_type = t; p.get_devices(); break
            except Exception: pass
        for d in p.devices: d.use = d.type != 'CPU'
        s.cycles.device = 'GPU'
    except Exception as e: print('GPU:', e)


def studio(cam, target, lens=50, size=(1200, 1200), samples=96, bg='#2a35a8', power=1.):
    """Свет, камера и настройки Cycles, чтобы модель можно было открыть и сразу отрендерить."""
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = samples; s.cycles.use_denoising = True
    gpu()
    s.render.resolution_x, s.render.resolution_y = size; s.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('Свет'); s.world = w
    if w.node_tree is None: w.use_nodes = True
    b = next(x for x in w.node_tree.nodes if x.type == 'BACKGROUND'); b.inputs[0].default_value = (*lin('#eef0ff'), 1); b.inputs[1].default_value = .55          # свет неба нейтральный, фон фирменный
    t = w.node_tree; f = t.nodes.new('ShaderNodeBackground'); f.inputs[0].default_value = (*lin(bg), 1); x = t.nodes.new('ShaderNodeMixShader'); l = t.nodes.new('ShaderNodeLightPath'); u = next(q for q in t.nodes if q.type == 'OUTPUT_WORLD')
    t.links.new(l.outputs['Is Camera Ray'], x.inputs[0]); t.links.new(b.outputs[0], x.inputs[1]); t.links.new(f.outputs[0], x.inputs[2]); t.links.new(x.outputs[0], u.inputs[0])
    def aim(o, p, t): o.location = C @ Vector(p); o.rotation_euler = ((C @ Vector(t)) - o.location).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o)
    for n, p, e, z, c in (('Ключевой', (-5, 8, 7), 560, 4, '#ffe9d0'), ('Заполняющий', (7, 4, 6), 120, 6, '#eef0ff'), ('Контровой', (3, 6, -8), 260, 3, '#ffd9e4')):
        l = bpy.data.lights.new(n, 'AREA'); l.energy = e * power; l.size = z; l.color = lin(c); aim(bpy.data.objects.new(n, l), p, target)
    c = bpy.data.cameras.new('Камера'); c.lens = lens; o = bpy.data.objects.new('Камера', c); aim(o, cam, target); s.camera = o


def render(path): gpu(); bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True)
