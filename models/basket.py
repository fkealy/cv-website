# The field guide's picture of a pollen basket: a honeybee's back leg, close up,
# with a full load of pollen held in by the hairs round it.
#
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P models/basket.py -- out=<file.png> [spp=128]
#   then make it 480 across, as public/assets/hive/guide/basket.webp
import bpy, math, random, sys
from mathutils import Vector as V, noise

arg = dict(a.split('=', 1) for a in sys.argv[sys.argv.index('--') + 1:] if '=' in a)
rnd = random.Random(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.samples = int(arg.get('spp', 128))
sc.cycles.use_denoising = True
try:
    p = bpy.context.preferences.addons['cycles'].preferences
    p.compute_device_type = 'METAL'
    p.get_devices()
    for d in p.devices: d.use = True
    sc.cycles.device = 'GPU'
except Exception as e:
    print('on the processor:', e)
sc.render.resolution_x = sc.render.resolution_y = 960
sc.render.filepath = arg['out']
sc.view_settings.view_transform = 'AgX'
sc.view_settings.look = 'AgX - Medium High Contrast'


def mat(name, col, **kw):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1)
    for k, x in kw.items(): b.inputs[k.replace('_', ' ')].default_value = x
    return m


def mesh(name, v, f, m):
    me = bpy.data.meshes.new(name)
    me.from_pydata(v, [], f)
    me.polygons.foreach_set('use_smooth', [True] * len(f))
    me.materials.append(m)
    ob = bpy.data.objects.new(name, me)
    sc.collection.objects.link(ob)
    return ob


def limb(name, pts, m, flat=0.6, n=40):
    """a length of leg through (x, z, half its width), rounded off at both ends. flat: how thick it is for its width"""
    v, f, rings = [], [], 48
    for k in range(rings + 1):
        t = k / rings * (len(pts) - 1)
        i = min(int(t), len(pts) - 2)
        a, b, c, d = pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(len(pts) - 1, i + 2)]
        u = t - i
        q = [0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u ** 3) for j in range(3)]
        g = [c[j] - b[j] for j in (0, 1)]
        s = math.hypot(*g)
        e = k / rings
        r = q[2] * min(1, math.sqrt(max(0, 1 - (1 - min(1, e * 9)) ** 2)) + 0.02, math.sqrt(max(0, 1 - (1 - min(1, (1 - e) * 9)) ** 2)) + 0.02)
        for j in range(n):
            w = j / n * math.tau
            v.append((q[0] - g[1] / s * math.cos(w) * r, math.sin(w) * r * flat, q[1] + g[0] / s * math.cos(w) * r))
    for k in range(rings):
        for j in range(n):
            f.append((k * n + j, k * n + (j + 1) % n, (k + 1) * n + (j + 1) % n, (k + 1) * n + j))
    return mesh(name, v, f, m)


def hairs(name, all, m, thick):
    """each one a start, a way to go, how long, and which way it bends"""
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth, cu.bevel_resolution = thick, 1
    for p, d, l, bend in all:
        s = cu.splines.new('POLY')
        s.points.add(6)
        for k in range(7):
            u = k / 6
            s.points[k].co = (*(p + d * (l * u) + bend * (l * u * u)), 1)
            s.points[k].radius = 1 - 0.85 * u
    cu.materials.append(m)
    ob = bpy.data.objects.new(name, cu)
    sc.collection.objects.link(ob)


shell = mat('shell', (0.055, 0.02, 0.008), Roughness=0.28, Coat_Weight=0.5, Coat_Roughness=0.2)
amber = mat('amber', (0.36, 0.13, 0.03), Roughness=0.4, Subsurface_Weight=0.2, Subsurface_Radius=(0.1, 0.05, 0.02))
fur = mat('fur', (0.75, 0.47, 0.16), Roughness=0.5, Transmission_Weight=0.25)
dark = mat('dark fur', (0.2, 0.1, 0.035), Roughness=0.5)

# ---- the leg ----
KNEE, HEEL = V((-0.95, 0, 0.72)), V((0.62, 0, -0.42))
ALONG = (HEEL - KNEE).normalized()
UP = V((-ALONG.z, 0, ALONG.x))
at = lambda k, w=0, y=0: KNEE.lerp(HEEL, k) + UP * w + V((0, y, 0))
wide = lambda k: 0.1 + 0.24 * min(1, k * 1.15) ** 0.8
limb('femur', [(-2.5, -0.35, 0.17), (-1.9, 0.12, 0.22), (-1.3, 0.55, 0.18), (-0.93, 0.76, 0.1)], shell, 0.8)
limb('tibia', [(at(k).x, at(k).z, wide(k) * w) for k, w in ((0, 1), (0.2, 1), (0.45, 1), (0.7, 1), (0.88, 0.95), (1.0, 0.62))], shell, 0.35)
limb('heel', [(0.6, -0.42, 0.2), (0.85, -0.62, 0.25), (1.1, -0.85, 0.2), (1.2, -0.95, 0.13)], amber, 0.4)
foot = [(1.2, -0.95), (1.4, -1.05), (1.58, -1.12), (1.75, -1.15), (1.98, -1.13)]
for i, (a, b) in enumerate(zip(foot, foot[1:])):
    limb(f'toe{i}', [(a[0], a[1], 0.045), (a[0] * 0.4 + b[0] * 0.6, a[1] * 0.4 + b[1] * 0.6, 0.075), (b[0], b[1], 0.06)], amber, 0.8)
for s in (-1, 1): limb('claw', [(1.96, -1.13, 0.04), (2.06, -1.12 + s * 0.05, 0.03), (2.12, -1.2 + s * 0.05, 0.012)], shell, 1)

# ---- the load: grains packed into a lump, bigger at the heel end ----
MID, R = at(0.54, 0.0, -0.17), (0.64, 0.34, 0.4)
def lump(d):
    q = MID + ALONG * (d.x * R[0]) + V((0, d.y * R[1], 0)) + UP * (d.z * R[2] * (1 + 0.16 * d.x))
    return q + (ALONG * d.x + V((0, d.y, 0)) + UP * d.z) * (0.07 * noise.noise(d * 1.9) + 0.03 * noise.noise(d * 5))
ico = bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1)
ball = bpy.context.object
bv, bf = [v.co.copy() for v in ball.data.vertices], [tuple(p.vertices) for p in ball.data.polygons]
bpy.data.objects.remove(ball)
TONES = [(0.95, 0.52, 0.02), (0.98, 0.62, 0.05), (0.88, 0.42, 0.015), (1.0, 0.7, 0.12)]
grains = [([], []) for _ in TONES]
N = 5200
for i in range(N):
    z = 1 - 2 * (i + 0.5) / N
    a = i * 2.399963
    d = V((math.cos(a) * math.sqrt(1 - z * z), math.sin(a) * math.sqrt(1 - z * z), z))
    p = lump(d) + d * rnd.uniform(-0.014, 0.014)
    r = rnd.uniform(0.019, 0.027)
    v, f = grains[rnd.choices(range(4), (5, 4, 2, 1))[0]]
    n = len(v)
    v += [p + c * r for c in bv]
    f += [tuple(n + j for j in t) for t in bf]
for k, (v, f) in enumerate(grains):
    mesh(f'pollen{k}', v, f, mat(f'pollen{k}', TONES[k], Roughness=0.65, Subsurface_Weight=0.35, Subsurface_Radius=(0.06, 0.035, 0.008)))
core = [lump(V((math.cos(a) * math.sin(b), math.sin(a) * math.sin(b), math.cos(b)))  * 0.97) for b in [math.pi * i / 24 for i in range(25)] for a in [math.tau * j / 48 for j in range(48)]]
mesh('core', core, [(i * 48 + j, i * 48 + (j + 1) % 48, i * 48 + 48 + (j + 1) % 48, i * 48 + 48 + j) for i in range(24) for j in range(48)], mat('core', (0.75, 0.33, 0.01), Roughness=0.9))

# ---- the hairs: long curved ones down both edges that hold it in, short ones all over ----
rim = []
for side in (-1, 1):
    for i in range(120):
        k = rnd.uniform(0.08, 0.97)
        out = (UP * side * rnd.uniform(0.8, 1.1) + ALONG * rnd.uniform(0.1, 0.5) + V((0, rnd.uniform(-0.9, -0.3), 0))).normalized()
        rim.append((at(k, side * wide(k) * 0.95, rnd.uniform(-0.05, 0.05)), out, rnd.uniform(0.5, 0.82), UP * (-side * rnd.uniform(0.6, 1.05)) + ALONG * 0.3 + V((0, -0.2, 0))))
hairs('rim', rim, fur, 0.0065)
short = []
def coat(a, b, w, n, l):
    d = (b - a).normalized()
    u = V((-d.z, 0, d.x))
    for _ in range(n):
        g = rnd.uniform(0, math.tau)
        o = u * math.cos(g) + V((0, -abs(math.sin(g)), 0))
        short.append((a.lerp(b, rnd.random()) + u * (math.cos(g) * w * 0.95) + V((0, -abs(math.sin(g)) * w * 0.5, 0)), (o + d * rnd.uniform(0.6, 1.3)).normalized(), l * rnd.uniform(0.6, 1.3), d * 0.3))
coat(V((-2.4, 0, -0.27)), V((-1.0, 0, 0.7)), 0.19, 420, 0.2)
coat(V((0.66, 0, -0.46)), V((1.14, 0, -0.88)), 0.23, 420, 0.13)
coat(V((1.2, 0, -0.95)), V((1.95, 0, -1.13)), 0.06, 130, 0.09)
hairs('short', short, fur, 0.0042)

# ---- her side, out of focus behind ----
C, B = V((-1.5, 2.0, 1.55)), (2.3, 1.1, 1.15)
bands = [mat('band0', (0.05, 0.02, 0.01), Roughness=0.45), mat('band1', (0.5, 0.22, 0.05), Roughness=0.5)]
for i in range(9):
    v, f = [], []
    for k in range(9):
        t = math.pi * (i + k / 8) / 9
        for j in range(64):
            w = j / 64 * math.tau
            r = math.sin(t) * (1 + 0.03 * math.sin(math.pi * k / 8))
            v.append(C + V((-math.cos(t) * B[0], math.cos(w) * r * B[1], math.sin(w) * r * B[2])))
    for k in range(8):
        for j in range(64): f.append((k * 64 + j, k * 64 + (j + 1) % 64, k * 64 + 64 + (j + 1) % 64, k * 64 + 64 + j))
    mesh('side', v, f, bands[i % 2])
side = []
for _ in range(5000):
    t, w = rnd.uniform(0.1, 3.0), rnd.uniform(math.pi * 0.5, math.pi * 1.5)
    d = V((-math.cos(t), math.cos(w) * math.sin(t), math.sin(w) * math.sin(t)))
    side.append((C + V((d.x * B[0], d.y * B[1], d.z * B[2])), (d + V((0.7, 0, 0))).normalized(), rnd.uniform(0.12, 0.28), V((0.2, 0, -0.1))))
hairs('side fur', side, fur, 0.006)

# ---- the meadow behind, all blur ----
bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 11, 0), rotation=(math.pi / 2, 0, 0))
m = bpy.data.materials.new('meadow'); m.use_nodes = True
t = m.node_tree; t.nodes.clear()
co, no, ra, em, ou = [t.nodes.new('ShaderNode' + k) for k in ('TexCoord', 'TexNoise', 'ValToRGB', 'Emission', 'OutputMaterial')]
no.inputs['Scale'].default_value = 7; no.inputs['Detail'].default_value = 1
e = ra.color_ramp.elements
e[0].position, e[0].color = 0.32, (0.012, 0.04, 0.012, 1)
e[1].position, e[1].color = 0.72, (0.3, 0.38, 0.08, 1)
x = e.new(0.52); x.color = (0.06, 0.14, 0.03, 1)
for a, b in ((co.outputs['Generated'], no.inputs['Vector']), (no.outputs[0], ra.inputs[0]), (ra.outputs[0], em.inputs[0]), (em.outputs[0], ou.inputs[0])): t.links.new(a, b)
bpy.context.object.data.materials.append(m)

# ---- light: the sun over her shoulder, the sky in front ----
def lamp(loc, size, power, col, to=V((0, 0, 0))):
    l = bpy.data.lights.new('l', 'AREA'); l.size, l.energy, l.color = size, power, col
    o = bpy.data.objects.new('l', l); o.location = loc
    o.rotation_euler = (to - V(loc)).to_track_quat('-Z', 'Y').to_euler()
    sc.collection.objects.link(o)
lamp((-2.5, -4.5, 4), 2.2, 330, (1, 0.93, 0.82))
lamp((3.2, 2.6, 2.6), 1.4, 420, (1, 0.8, 0.5))
lamp((3, -4, -2), 3, 60, (0.7, 0.85, 1))
wo = bpy.data.worlds.new('w'); sc.world = wo; wo.use_nodes = True
wo.node_tree.nodes['Background'].inputs[0].default_value = (0.35, 0.45, 0.5, 1)
wo.node_tree.nodes['Background'].inputs[1].default_value = 0.35

cam = bpy.data.cameras.new('c'); cam.lens = 85; cam.dof.use_dof = True; cam.dof.focus_distance = 8.85; cam.dof.aperture_fstop = 0.22
o = bpy.data.objects.new('c', cam); o.location = (0.05, -9.2, 0.25)
o.rotation_euler = (V((0.0, 0, 0.0)) - o.location).to_track_quat('-Z', 'Y').to_euler()
sc.collection.objects.link(o); sc.camera = o
bpy.ops.render.render(write_still=True)
