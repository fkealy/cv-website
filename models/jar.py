# The honey jar, as pictures: a glass jar with light coming through the honey,
# at every fill from empty to full, in 3 honeys from pale to dark. The game
# blends the 2 nearest (src/scripts/hive/jars.ts). Also its cloth lid, drawn
# apart so the jar can be open while it's filled, and the board it stands on.
#
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P models/jar.py -- out=<dir> [only=pale:6 | lid | board] [spp=64]
#   bun models/jar-sheet.ts <dir>       puts them together in public/assets/hive/jars/
import bpy, math, sys

arg = dict(a.split('=', 1) for a in sys.argv[sys.argv.index('--') + 1:] if '=' in a)
OUT, SPP, ONLY = arg['out'], int(arg.get('spp', 96)), arg.get('only')
LEVELS = 13  # 0 empty to 12 full
W, H = 360, 450
TONES = {'pale': ((1.0, 0.80, 0.35), 1.3), 'amber': ((1.0, 0.78, 0.0), 2.6), 'dark': ((0.86, 0.58, 0.0), 3.0)}

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.samples = SPP
sc.cycles.use_denoising = True
sc.cycles.max_bounces = 24
sc.cycles.transmission_bounces = 20
sc.cycles.transparent_max_bounces = 20
sc.cycles.volume_bounces = 2
sc.cycles.sample_clamp_indirect = 6
try:
    p = bpy.context.preferences.addons['cycles'].preferences
    p.compute_device_type = 'METAL'
    p.get_devices()
    for d in p.devices: d.use = True
    sc.cycles.device = 'GPU'
except Exception as e:
    print('on the processor:', e)
sc.render.film_transparent = True
sc.cycles.film_transparent_glass = False  # it always stands on the dark, so the glass shows a dark room, not a hole
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_mode = 'RGBA'
sc.view_settings.view_transform = 'Standard'

def lathe(name, prof, n=96, ripple=None):
    v, f = [], []
    for r, z in prof:
        for i in range(n):
            a = i / n * math.tau
            rr, zz = (r, z) if not ripple else ripple(r, z, a)
            v.append((math.cos(a) * rr, math.sin(a) * rr, zz))
    for k in range(len(prof) - 1):
        for i in range(n):
            j = (i + 1) % n
            f.append((k * n + i, k * n + j, (k + 1) * n + j, (k + 1) * n + i))
    me = bpy.data.meshes.new(name)
    me.from_pydata(v, [], f)
    me.polygons.foreach_set('use_smooth', [True] * len(f))
    me.update()
    ob = bpy.data.objects.new(name, me)
    sc.collection.objects.link(ob)
    return ob

def mat(name, **kw):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    for k, x in kw.items(): b.inputs[k.replace('_', ' ')].default_value = x
    return m

def smooth(pts, steps=5):
    # Catmull-Rom through the points, so the shoulders are round
    out = []
    for i in range(len(pts) - 1):
        a, b, c, d = pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(len(pts) - 1, i + 2)]
        for s in range(steps):
            t = s / steps
            out.append(tuple(0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3) for k in (0, 1)))
    return out + [pts[-1]]

# ---- the jar: straight sides, a round shoulder, a rolled lip ----
OUTER = smooth([(0.0, 0.03), (0.62, 0.03), (0.86, 0.02), (0.97, 0.10), (1.0, 0.25), (1.0, 0.9), (1.0, 1.55), (0.96, 1.78), (0.80, 1.95), (0.76, 2.05), (0.80, 2.12), (0.82, 2.18), (0.78, 2.23), (0.73, 2.21)])
INNER = smooth([(0.70, 2.16), (0.69, 2.02), (0.73, 1.92), (0.88, 1.74), (0.925, 1.55), (0.925, 0.9), (0.925, 0.3), (0.89, 0.19), (0.78, 0.13), (0.4, 0.12), (0.0, 0.12)])
glass = lathe('glass', OUTER + INNER)
g = mat('glass', Base_Color=(0.97, 1.0, 0.99, 1), Roughness=0.01, IOR=1.45, Transmission_Weight=1.0)
glass.data.materials.append(g)

def inside(z):
    pts = sorted(INNER, key=lambda p: p[1])
    for (r0, z0), (r1, z1) in zip(pts, pts[1:]):
        if z0 <= z <= z1 and z1 > z0: return r0 + (r1 - r0) * (z - z0) / (z1 - z0)
    return 0.925

honey_mat = {}
for k, (c, dens) in TONES.items():
    m = mat('honey-' + k, Base_Color=(1, 1, 1, 1), Roughness=0.0, IOR=1.36, Transmission_Weight=1.0)
    t = m.node_tree
    ab = t.nodes.new('ShaderNodeVolumeAbsorption'); ab.inputs['Color'].default_value = (*c, 1); ab.inputs['Density'].default_value = dens
    sca = t.nodes.new('ShaderNodeVolumeScatter'); sca.inputs['Color'].default_value = (*c, 1); sca.inputs['Density'].default_value = 0.1; sca.inputs['Anisotropy'].default_value = 0.6
    add = t.nodes.new('ShaderNodeAddShader')
    t.links.new(ab.outputs[0], add.inputs[0]); t.links.new(sca.outputs[0], add.inputs[1])
    t.links.new(add.outputs[0], t.nodes['Material Output'].inputs['Volume'])
    honey_mat[k] = m

TOP0, TOP1 = 0.14, 1.80
def honey(k, tone):
    if not k: return None
    top = TOP0 + (TOP1 - TOP0) * (0.08 + 0.92 * k / (LEVELS - 1))
    prof = [(0.0, 0.125)] + [(r + 0.004, z) for r, z in sorted(INNER, key=lambda p: p[1]) if 0.125 < z < top - 0.03]
    r = inside(top) + 0.004
    # it climbs the glass a little where it meets it
    prof += [(r, top + 0.02), (r - 0.05, top - 0.005), (r - 0.14, top - 0.015), (0.0, top - 0.015)]
    ob = lathe('honey', prof)
    ob.data.materials.append(honey_mat[tone])
    return ob, top

# ---- the paper label, wrapped round the front ----
def label():
    v, f, n, r = [], [], 40, 1.012
    a0, z0, z1 = math.radians(43), 0.48, 1.30
    for j in range(9):
        for i in range(n + 1):
            a = -math.pi / 2 - a0 + 2 * a0 * i / n
            v.append((math.cos(a) * r, math.sin(a) * r, z0 + (z1 - z0) * j / 8))
    for j in range(8):
        for i in range(n):
            k = j * (n + 1) + i
            f.append((k, k + 1, k + n + 2, k + n + 1))
    me = bpy.data.meshes.new('label'); me.from_pydata(v, [], f); me.polygons.foreach_set('use_smooth', [True] * len(f)); me.update()
    ob = bpy.data.objects.new('label', me); sc.collection.objects.link(ob)
    m = mat('paper', Base_Color=(0.86, 0.78, 0.62, 1), Roughness=0.9)
    t = m.node_tree; no = t.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 40; bu = t.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = 0.15
    t.links.new(no.outputs[0], bu.inputs['Height']); t.links.new(bu.outputs[0], t.nodes['Principled BSDF'].inputs['Normal'])
    me.materials.append(m)
    ob.modifiers.new('thick', 'SOLIDIFY').thickness = 0.008
    return ob
label = label()

# ---- the lid: a circle of linen over the top, gathered under a string ----
def gather(r, z, a):
    k = max(0.0, min(1.0, (2.16 - z) / 0.34))  # more pleats the further down it hangs
    w = math.cos(17 * a + 0.6 * math.sin(3 * a)) * 0.055 + math.cos(31 * a + 1.3) * 0.018
    return r + w * k * (1.0 if r > 0.7 else 0), z + (math.cos(5 * a + 1) * 0.03 + math.cos(17 * a) * 0.012) * k ** 2
cloth = lathe('cloth', smooth([(0.0, 2.35), (0.4, 2.345), (0.7, 2.31), (0.85, 2.23), (0.88, 2.14), (0.845, 2.05), (0.90, 1.97), (1.02, 1.88), (1.10, 1.80)], 6), 360, gather)
cloth.modifiers.new('thick', 'SOLIDIFY').thickness = 0.012
cm = mat('linen', Base_Color=(0.74, 0.62, 0.42, 1), Roughness=0.95, Sheen_Weight=0.4)
t = cm.node_tree
co = t.nodes.new('ShaderNodeTexCoord'); wv = [t.nodes.new('ShaderNodeTexWave') for _ in range(2)]
for w, d in zip(wv, 'XY'):
    w.bands_direction = d; w.inputs['Scale'].default_value = 26; w.inputs['Distortion'].default_value = 0.6
    t.links.new(co.outputs['Object'], w.inputs['Vector'])
mx = t.nodes.new('ShaderNodeMath'); mx.operation = 'ADD'; t.links.new(wv[0].outputs[1], mx.inputs[0]); t.links.new(wv[1].outputs[1], mx.inputs[1])
bu = t.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = 0.35; bu.inputs['Distance'].default_value = 0.01
t.links.new(mx.outputs[0], bu.inputs['Height']); t.links.new(bu.outputs[0], t.nodes['Principled BSDF'].inputs['Normal'])
cloth.data.materials.append(cm)
twine = []
for z in (2.035, 2.065):
    bpy.ops.mesh.primitive_torus_add(major_radius=0.868, minor_radius=0.02, major_segments=120, minor_segments=8, location=(0, 0, z))
    twine.append(bpy.context.object)
tm = mat('twine', Base_Color=(0.30, 0.15, 0.05, 1), Roughness=1.0)
for x in twine: x.data.materials.append(tm)
lid = [cloth, *twine]

# ---- light: a warm window behind, only as high as the honey, so it glows and the empty glass stays clear ----
def area(name, loc, look, size, power, col, sy=None):
    l = bpy.data.lights.new(name, 'AREA'); l.energy = power; l.color = col; l.size = size
    if sy: l.shape = 'RECTANGLE'; l.size_y = sy
    ob = bpy.data.objects.new(name, l); sc.collection.objects.link(ob)
    ob.location = loc
    from mathutils import Vector
    ob.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    ob.visible_camera = False
    return ob
key = area('key', (-3.2, -3.6, 3.6), (0, 0, 1.1), 1.1, 230, (1, 0.93, 0.82), 2.6)
fill = area('fill', (3.6, -2.4, 2.0), (0, 0, 1.0), 0.7, 60, (1, 0.78, 0.5), 2.4)
rim = area('rim', (2.2, 2.6, 3.4), (0, 0, 1.4), 1.0, 130, (1, 0.72, 0.38))
for x in (key, fill, rim): x.visible_transmission = False
back = area('back', (0, 1.9, 1.0), (0, 0, 1.0), 2.6, 60, (1, 0.86, 0.62), 1.8)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (0.016, 0.011, 0.010, 1)

cam = bpy.data.cameras.new('cam'); cam.lens = 85
co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co); sc.camera = co
co.location = (0, -9.4, 2.25)
co.rotation_euler = (math.radians(90 - 6.4), 0, 0)

def shoot(name):
    sc.render.filepath = f'{OUT}/{name}.png'
    bpy.ops.render.render(write_still=True)

def jar(tone, k):
    for x in lid: x.hide_render = True
    h = honey(k, tone)
    back.hide_render = not h
    if h:
        ob, top = h
        back.data.size_y = top + 0.08; back.location.z = -0.3 + back.data.size_y / 2
        back.rotation_euler = (math.radians(-90), 0, 0)
        back.data.energy = 17 * back.data.size_y
    shoot(f'{tone}-{k:02d}')
    if h: bpy.data.objects.remove(h[0])

def board():
    # a plank, wider than it's needed: jar-sheet.ts folds the ends together so it runs on for ever
    for x in (glass, label, *lid): x.hide_render = True
    back.hide_render = True
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, -0.16)); b = bpy.context.object
    b.scale = (12, 2.6, 0.32)
    bpy.ops.object.transform_apply(scale=True)
    bv = b.modifiers.new('worn', 'BEVEL'); bv.width = 0.035; bv.segments = 3
    m = mat('wood', Roughness=0.6); t = m.node_tree; bs = t.nodes['Principled BSDF']
    co, mp, no, rp = (t.nodes.new('ShaderNode' + k) for k in ('TexCoord', 'Mapping', 'TexNoise', 'ValToRGB'))
    mp.inputs['Scale'].default_value = (0.55, 6, 11); no.inputs['Scale'].default_value = 2.2; no.inputs['Detail'].default_value = 9; no.inputs['Distortion'].default_value = 0.5
    rp.color_ramp.elements[0].position = 0.3; rp.color_ramp.elements[0].color = (0.055, 0.022, 0.008, 1)
    rp.color_ramp.elements[1].position = 0.72; rp.color_ramp.elements[1].color = (0.30, 0.135, 0.045, 1)
    bu = t.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = 0.3; bu.inputs['Distance'].default_value = 0.02
    for a, c in ((co.outputs['Object'], mp.inputs[0]), (mp.outputs[0], no.inputs['Vector']), (no.outputs[0], rp.inputs[0]), (rp.outputs[0], bs.inputs['Base Color']), (no.outputs[0], bu.inputs['Height']), (bu.outputs[0], bs.inputs['Normal'])): t.links.new(a, c)
    b.data.materials.append(m)
    key.location.x = 0; key.data.size = 9; fill.hide_render = rim.hide_render = True
    sc.render.resolution_x, sc.render.resolution_y = 900, 130
    cam.type = 'ORTHO'; cam.ortho_scale = 6.4; co2 = sc.camera; co2.location = (0, -9.4, 1.0)
    shoot('board')

if ONLY == 'lid' or not ONLY:
    glass.hide_render = label.hide_render = True
    back.hide_render = True
    for x in lid: x.hide_render = False
    shoot('lid')
    glass.hide_render = label.hide_render = False
if ONLY != 'lid' and ONLY != 'board':
    todo = [(a, int(b)) for a, b in (x.split(':') for x in ONLY.split(','))] if ONLY else [(t, k) for t in TONES for k in range(1 if t != 'pale' else 0, LEVELS)]
    for tn, k in todo: jar(tn, k)
if ONLY == 'board' or not ONLY: board()
