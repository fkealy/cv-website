# What the queens' roll is made of (src/scripts/hive/tree.ts): the boards behind it, its rails, blocks and ribbons, 4 frames,
# the rosettes and their cards, name slips and a brass pin. The rollers, the paper's bends and the tree are drawn in code.
#   B="/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup"
#   $B -P models/tree-paper.py -- <dir>            the paper's fibres and stains. First: the sheet's made of it
#   $B -P models/tree.py -- <dir> [only these]     everything else, with the sun where it is in the shed
#   bun models/tree-sheet.ts <dir>                 puts them in public/assets/hive/tree/
# 1 unit is 1 metre, and each picture's size and how much wall shows round it go in SIZE in tree.ts.
# Each frame's hole is printed: they go in FRAMES there.
import bpy, math, random, sys, json
from mathutils import Vector as V, noise as mnoise
a = sys.argv[sys.argv.index('--') + 1:]; OUT = a[0]; ONLY = a[1:]
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 128; sc.cycles.use_denoising = True
try:
    p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'METAL'; p.get_devices(); [setattr(d, 'use', True) for d in p.devices]; sc.cycles.device = 'GPU'
except Exception as e: print('cpu', e)

# ---- what things are made of ----
def mat(name, col, rough=.6, metal=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; return m
class Nodes:
    """a few nodes at a time, said shortly"""
    def __init__(s, m): s.t = m.node_tree; s.b = s.t.nodes['Principled BSDF']; s.L = s.t.links.new
    def n(s, k): return s.t.nodes.new('ShaderNode' + k)
    def noise(s, vec, sc_, scale=1, det=6, dist=0, rough=.55):
        mp, no = s.n('Mapping'), s.n('TexNoise'); mp.inputs['Scale'].default_value = sc_; s.L(vec, mp.inputs[0]); s.L(mp.outputs[0], no.inputs['Vector'])
        for k, v in (('Scale', scale), ('Detail', det), ('Distortion', dist), ('Roughness', rough)): no.inputs[k].default_value = v
        return no.outputs[0]
    def ramp(s, src, *stops):
        r = s.n('ValToRGB'); e = r.color_ramp.elements
        while len(e) < len(stops): e.new(.5)
        for q, (at, c) in zip(e, stops): q.position = at; q.color = (*c, 1) if len(c) == 3 else c
        s.L(src, r.inputs[0]); return r.outputs[0]
    def mix(s, a_, b_, k=1, how='MULTIPLY'):
        x = s.n('MixRGB'); x.blend_type = how
        if isinstance(k, (int, float)): x.inputs[0].default_value = k
        else: s.L(k, x.inputs[0])
        s.L(a_, x.inputs[1]); s.L(b_, x.inputs[2]) if not isinstance(b_, tuple) else setattr(x.inputs[2], 'default_value', (*b_, 1)); return x.outputs[0]
    def math(s, op, a_, b_):
        x = s.n('Math'); x.operation = op
        for i, v in enumerate((a_, b_)): s.L(v, x.inputs[i]) if not isinstance(v, (int, float)) else setattr(x.inputs[i], 'default_value', v)
        return x.outputs[0]
g_ = lambda v: (v, v, v)
def wood(name, dark, light, along, rough=.68, bump=.4, chip=None, far=1):
    """boards and mouldings: growth rings cut lengthways, fine grain, and pores. along: 0 or 2, the way it runs. far: how big the figure is"""
    m = mat(name, light, rough); q = Nodes(m); co, ob, ad = q.n('TexCoord'), q.n('ObjectInfo'), q.n('VectorMath')
    ad.operation = 'MULTIPLY_ADD'; ad.inputs[1].default_value = (19, 23, 29); q.L(ob.outputs['Random'], ad.inputs[0]); q.L(co.outputs['Object'], ad.inputs[2]); v = ad.outputs[0]
    S = lambda across, long: tuple(long if i == along else across for i in range(3))
    # rings: 1 slow field, cut into lines, so they run up the board and close round a knot
    field = q.noise(v, S(5.5 / far, .55 / far), 1, 2, .35, .4); rings = q.math('FRACT', q.math('MULTIPLY', field, 15), 0)
    late = q.ramp(rings, (0, g_(1)), (.62, g_(.80)), (.93, g_(.50)), (1, g_(1)))
    fine = q.noise(v, S(210 / far, 5 / far), 1, 5, .15, .7); hair = q.noise(v, S(620 / far, 9 / far), 1, 3, 0, .6); blot = q.noise(v, S(3.2 / far, .8 / far), 1, 5, .6)
    col = q.ramp(blot, (.3, dark), (.7, light)); col = q.mix(col, late, .8); col = q.mix(col, q.ramp(fine, (.32, g_(.52)), (.62, g_(1.08))), .85); col = q.mix(col, q.ramp(hair, (.36, g_(.42)), (.45, g_(1))), .6)
    hs, mr = q.n('HueSaturation'), q.n('MapRange'); mr.inputs[3].default_value = .74; mr.inputs[4].default_value = 1.22; q.L(ob.outputs['Random'], mr.inputs[0]); q.L(mr.outputs[0], hs.inputs['Value']); q.L(col, hs.inputs['Color']); out = hs.outputs[0]
    if chip: out = q.mix(out, chip, q.ramp(q.noise(co.outputs['Object'], (1, 1, 1), 30, 7, 0, .65), (.60, g_(0)), (.63, g_(1))), 'MIX')  # paint, worn through here and there
    h = q.math('ADD', q.math('MULTIPLY', fine, .7), q.math('ADD', q.math('MULTIPLY', hair, .35), q.math('MULTIPLY', rings, -.16)))
    bu = q.n('Bump'); bu.inputs['Strength'].default_value = bump; bu.inputs['Distance'].default_value = .0016; q.L(h, bu.inputs['Height']); q.L(bu.outputs[0], q.b.inputs['Normal']); q.L(out, q.b.inputs['Base Color'])
    q.L(q.ramp(fine, (.3, g_(min(1, rough + .16))), (.7, g_(rough - .1))), q.b.inputs['Roughness']); return m
iron = mat('iron', (.055, .05, .048), .5, .85); brass = mat('brass', (.72, .47, .16), .28, 1); string = mat('string', (.36, .26, .15), .9); gilt = mat('gilt', (.74, .45, .13), .3, 1)

# ---- shapes ----
def box(x, z, y, w, h, d, m, bev=.004, rot=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z), rotation=(0, rot, 0)); o = bpy.context.object; o.scale = (w, d, h); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    q = o.modifiers.new('b', 'BEVEL'); q.width = bev; q.segments = 3; o.data.materials.append(m); return o
def ball(x, z, y, r, m, flat=1):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(x, y, z), segments=48, ring_count=24); o = bpy.context.object; o.scale = (1, flat, 1); o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o
def tube(pts, r, m):
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 5; s = c.splines.new('POLY'); s.points.add(len(pts) - 1)
    for p, q in zip(s.points, pts): p.co = (*q, 1)
    o = bpy.data.objects.new('c', c); sc.collection.objects.link(o); c.materials.append(m); return o
def grid(nu, nv, at, m, shut=False, uv=None):
    """a cloth or a sheet: at(u, v) is where each bit of it is, u and v 0 to 1"""
    vs = [at(i / nu, j / nv) for j in range(nv + 1) for i in range(nu if shut else nu + 1)]; K = nu if shut else nu + 1
    fs = [(j * K + i, j * K + (i + 1) % K, (j + 1) * K + (i + 1) % K, (j + 1) * K + i) for j in range(nv) for i in range(nu)]
    me = bpy.data.meshes.new('m'); me.from_pydata(vs, [], fs); me.materials.append(m); l = me.uv_layers.new()
    for p in me.polygons:
        p.use_smooth = True
        for li in p.loop_indices: k = me.loops[li].vertex_index; l.data[li].uv = uv(k % K / nu, k // K / nv) if uv else (k % K / nu, k // K / nv)
    o = bpy.data.objects.new('m', me); sc.collection.objects.link(o); return o
n3 = lambda x, z, s, f=0: mnoise.noise(V((x * s, z * s, f)))

# ---- the light: the sun's up to the left and in front, as it is in the shed ----
sun = bpy.data.lights.new('s', 'SUN'); sun.energy = 2.6; sun.color = (1, .80, .56); sun.angle = .16; so = bpy.data.objects.new('s', sun); sc.collection.objects.link(so); so.rotation_euler = (V((0, 0, 0)) - V((-.62, -1, .95))).to_track_quat('-Z', 'Y').to_euler()
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.42, .33, .25, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55
cam = bpy.data.cameras.new('cam'); cam.type = 'ORTHO'; co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co); sc.camera = co; co.rotation_euler = (math.radians(90), 0, 0)
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .55
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
def shoot(name, x, z, w_, h_, px):
    co.location = (x, -3, z); cam.ortho_scale = max(w_, h_); sc.render.resolution_x = round(w_ * px); sc.render.resolution_y = round(h_ * px); sc.render.filepath = f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True)
want = lambda n: not ONLY or n in ONLY

# ---- the wall, 2 m by 1.4 and a bit over to join it up with ----
if want('boards'):
    sc.render.film_transparent = False; R = random.Random(11); made = []
    ws = [.168, .187, .152, .194, .171, .16, .189, .149, .182, .198, .163]; k = 2 / sum(ws); x = -1
    m = wood('wall', (.085, .050, .030), (.235, .150, .092), 2, .74, .75)
    nail = lambda o, dx: math.tan(o.rotation_euler[2]) * dx  # the boards aren't quite flat to the wall
    for v in ws:
        v *= k; o = box(x + v / 2, 0, R.uniform(-.002, .002), v - R.uniform(.004, .008), 4.6, .03, m, .0035); o.rotation_euler[2] = R.uniform(-.006, .006); made.append(o)
        # 2 nails to a board where it crosses each rail, and nobody measured
        for z in (.36, -.34, 1.06, -1.04):
            z = {1.06: -.34 + 1.4, -1.04: .36 - 1.4}.get(z, z)
            for s in (-1, 1):
                Q = random.Random(f'{v}{s}{round((z + 9) % 1.4, 3)}'); nx, nz = x + v / 2 + s * v * Q.uniform(.24, .33), z + Q.uniform(-.018, .018)
                made += [ball(nx, nz, o.location.y - .0155 + nail(o, nx - x - v / 2), Q.uniform(.0036, .0046), iron, .35)]
        x += v
    made.append(box(0, 0, .03, 4, 5, .01, mat('felt', (.012, .008, .006), 1), .001)); shoot('boards', 0, 0, 2, 1.56, 1100)
    for o in made: o.hide_render = True
sc.render.film_transparent = True
bpy.ops.mesh.primitive_plane_add(size=8, rotation=(math.radians(90), 0, 0)); wall = bpy.context.object; wall.is_shadow_catcher = True

# ---- paper ----
def paper(name, tint=(1, 1, 1), crop=(0, 0, 1, 1)):
    m = mat(name, (.8, .7, .5), .85); q = Nodes(m); im, uv, mp = q.n('TexImage'), q.n('TexCoord'), q.n('Mapping'); im.image = bpy.data.images.load(OUT + '/paper.png'); mp.inputs['Location'].default_value = (crop[0], crop[1], 0); mp.inputs['Scale'].default_value = (crop[2] - crop[0], crop[3] - crop[1], 1)
    q.L(uv.outputs['UV'], mp.inputs[0]); q.L(mp.outputs[0], im.inputs[0]); c = q.mix(im.outputs[0], tint)
    if name == 'sheet':  # it's been folded in 4, and the folds have worn pale
        sp = q.n('SeparateXYZ'); q.L(uv.outputs['UV'], sp.inputs[0]); rub = q.noise(uv.outputs['Object'], (1, 1, 1), 40, 6)
        for k in (0, 1): c = q.mix(c, (.95, .90, .78), q.math('MULTIPLY', q.ramp(q.math('ABSOLUTE', q.math('SUBTRACT', sp.outputs[k], .5), 0), (0, g_(1)), (.0022, g_(0))), q.ramp(rub, (.42, g_(0)), (.62, g_(.8)))), 'MIX')
    q.L(c, q.b.inputs['Base Color'])
    bu = q.n('Bump'); bu.inputs['Strength'].default_value = .16; bu.inputs['Distance'].default_value = .0008; q.L(q.noise(uv.outputs['Object'], (1, 1, 1), 260, 4), bu.inputs['Height']); q.L(bu.outputs[0], q.b.inputs['Normal'])
    # a little light comes through it, so where it lifts off the wall it isn't dead
    q.b.inputs['Subsurface Weight'].default_value = .08; q.b.inputs['Subsurface Radius'].default_value = (.004, .003, .002); return m
def pinned(X, w_, h_, m, pins, lift, wave, seed, folds=(), rough=.0009, n=150):
    """paper w by h, held flat at the pins and lifting off the wall away from them, most at the corners. lift: how far each corner (tl, tr, bl, br)"""
    def at(u, v):
        x, z = (u - .5) * w_, (v - .5) * h_; far = min(1, min(math.hypot(x - px, z - pz) for px, pz in pins) / (.32 * max(w_, h_)))
        edge = 1 - min(u, 1 - u, v, 1 - v) * 2; y = .0015 + wave * far * (.55 + .45 * n3(x, z, 3.2 / max(w_, h_), seed)) * (.35 + .65 * edge)
        for (cu, cv), l in zip(((0, 1), (1, 1), (0, 0), (1, 0)), lift):
            near = min(math.hypot(px - (cu - .5) * w_, pz - (cv - .5) * h_) for px, pz in pins); d = math.hypot((u - cu) * w_, (v - cv) * h_) / near; y += l * max(0, 1 - d) ** 1.9
        for way, k, dep in folds: y += dep * math.exp(-abs((u if way == 'u' else v) - k) * 42)
        # cut with scissors that wandered
        if u in (0, 1): x += rough * 1.5 * n3(9 * u, z, 26 / max(w_, h_) * 2, seed + 4)
        if v in (0, 1): z += rough * 1.5 * n3(x, 9 * v, 26 / max(w_, h_) * 2, seed + 7)
        return (X + x, -y, z)
    o = grid(n, round(n * h_ / w_), at, m); s = o.modifiers.new('t', 'SOLIDIFY'); s.thickness = .0007; s.offset = 1
    for px, pz in pins: ball(X + px, pz, -.007, .0085 if w_ > 1 else .0055, brass, .5)
if want('sheet'):
    X = 40; wall.location = (X, 0, 0)
    pinned(X, 1.2, 1.38, paper('sheet'), [(-.565, .655), (.57, .652), (-.49, -.60), (.41, -.585), (.01, .668)], (.004, .008, .030, .052), .016, 3, (('u', .5, .0055), ('v', .5, .0065)))
    shoot('sheet', X + .015, -.015, 1.30, 1.48, 1250)
for i, (n, w_, h_, tint, lift, tip) in enumerate([('card1', .27, .185, (1, .98, .94), (.002, .006, .004, .015), 0), ('card2', .27, .185, (.98, .93, .84), (.003, .003, .014, .005), 0), ('slip', .19, .052, (1, .97, .9), (.001, .003, .002, .005), 0), ('plate', .34, .066, (.93, .82, .62), (.002, .002, .003, .004), 0)]):
    if not want(n): continue
    X = 44 + 2 * i; wall.location = (X, 0, 0); s = i * .17
    pinned(X, w_, h_, paper(n, tint, (.08 + s, .1 + s, .08 + s + w_ * .8, .1 + s + h_ * .8)), {'plate': [(-.155, 0), (.155, .002)], 'slip': [(0, .019)]}.get(n, [(.0, .078)]), lift, .004 if n[0] == 'c' else .0015, i * 5 + 1, rough=.0003, n=90)
    if n == 'slip': bpy.context.object.hide_render = True  # it's tucked under the frame: no pin shows
    shoot(n, X + .004, -.004, w_ + .032, h_ + .032, 1700)

# ---- frames. Each stands in a spot of its own, 3 metres along, and only it is drawn. w, h: the hole ----
OAK, PINE, GRN = ((.055, .024, .011), (.19, .092, .043)), ((.40, .235, .105), (.68, .46, .245)), ((.10, .19, .15), (.16, .28, .22))
where = {}
def finish(name, X, w, h, bw, nail):
    M = .035; x0, x1 = X - w / 2 - bw - M, X + w / 2 + bw + M; z1, z0 = nail + .02, -h / 2 - bw - M; wall.location = (X, 0, 0)
    tube([(X - w * .32, -.012, h / 2 + bw * .6), (X, -.016, nail), (X + w * .32, -.012, h / 2 + bw * .6)], .0013, string); ball(X, nail, -.024, .0055, brass)
    W, H = x1 - x0, z1 - z0; shoot(name, (x0 + x1) / 2, (z0 + z1) / 2, W, H, 2100)
    where[name] = dict(ratio=round(W / H, 4), hole=[round(v * 100, 2) for v in ((X - w / 2 - x0) / W, (z1 - h / 2) / H, w / W, h / H)])
def bars(X, w, h, bw, m, mU, d=.022, over=0, lip=None):
    for s in (-1, 1):
        box(X, s * (h / 2 + bw / 2), -d / 2 - (.006 if over else 0), w + 2 * bw + 2 * over, bw, d, m, .003); box(X + s * (w / 2 + bw / 2), 0, -d / 2, bw, h + (2 * bw + 2 * over if over else 0), d, mU, .003)
        if lip: box(X, s * (h / 2 + .002), -d - .0014, w + .011, .007, .006, lip, .002); box(X + s * (w / 2 + .002), 0, -d - .001, .007, h - .003, .006, lip, .001)
for i, (n, w_, h_, bw) in enumerate([('oak', .20, .16, .026), ('oval', .21, .165, .022), ('pine', .19, .165, .024), ('green', .17, .18, .028)]):
    X = 4 + 3 * i
    if not want(n): continue
    if n == 'oak': bars(X, w_, h_, bw, wood('oak', *OAK, 0, .5, .3, far=.4), wood('oakU', *OAK, 2, .5, .3, far=.4), .024, 0, gilt)
    if n == 'pine': bars(X, w_, h_, bw, wood('pine', *PINE, 0, far=.4), wood('pineU', *PINE, 2, far=.4), .016, .014)
    if n == 'green': bars(X, w_, h_, bw, wood('grn', *GRN, 0, .5, .3, (.50, .32, .16), .4), wood('grnU', *GRN, 2, .5, .3, (.50, .32, .16), .4), .02)
    if n == 'oval':
        P = [(0, .002), (.002, .012), (.006, .016), (.009, .013), (.012, .018), (.017, .021), (.021, .015), (.022, 0)]; k = len(P) - 1
        def at(u, v): t = u * math.tau; j = round(v * k); r, y = P[j]; return (X + (w_ / 2 + r) * math.cos(t), -y - (.0012 * math.cos(t * 48) if j == 4 else 0), (h_ / 2 + r) * math.sin(t))
        grid(384, k, at, gilt, True)
    finish(n, X, w_, h_, bw, h_ / 2 + bw + .05)
if want('pin'):
    X = 20; wall.location = (X, 0, 0); ball(X, 0, -.004, .010, brass, .45); shoot('pin', X + .003, -.003, .036, .036, 3000)

# ---- the frame the rollers turn in: a rail for the top and bottom, the block over each end of it, and the cloth of the ribbons.
# Nothing round them, as the page does their shadows. 2 m of rail, so a short frame has only the middle of it ----
if want('rail'):
    X = 60; wall.hide_render = True; box(X, 0, -.012, 2.1, .046, .026, wood('rail', (.115, .052, .024), (.30, .155, .075), 0, .46, .5, far=.42), .006); shoot('rail', X, 0, 2, .046, 1400); wall.hide_render = False
if want('block'):
    X = 66; wall.hide_render = True; box(X, 0, -.016, .130, .060, .034, wood('blk', (.075, .032, .015), (.19, .092, .044), 0, .44, .5, far=.36), .007)
    box(X, 0, -.0345, .074, .030, .003, brass, .0014)
    for s in (-1, 1):
        ball(X + s * .029, 0, -.0362, .0046, brass, .45); box(X + s * .029, 0, -.0384, .0072, .0011, .0012, iron, .0002, .5 * s + .3)
    ball(X, 0, -.036, .0088, iron, .3); shoot('block', X, 0, .132, .062, 2400); wall.hide_render = False
if want('ribbon'):
    X = 70; wall.hide_render = True; m = mat('linen', (.86, .84, .80), .85); q = Nodes(m); tc = q.n('TexCoord'); bu = q.n('Bump'); bu.inputs['Strength'].default_value = .5; bu.inputs['Distance'].default_value = .0005
    ws = [q.n('TexWave') for _ in 'xy']
    for wv, way in zip(ws, 'XY'): wv.bands_direction = way; wv.inputs['Scale'].default_value = 60 if way == 'X' else 30; wv.inputs['Distortion'].default_value = .6; q.L(tc.outputs['UV'], wv.inputs[0])
    q.L(q.math('ADD', ws[0].outputs[1], ws[1].outputs[1]), bu.inputs['Height']); q.L(bu.outputs[0], q.b.inputs['Normal'])
    grid(120, 70, lambda u, v: (X + (u - .5) * .25, -.02 - .0125 * math.sin(u * 11 + v * 1.4) * (.3 + .7 * (1 - v)) - .0055 * math.sin(u * 24 + 1 - v * 2.4) * (1.1 - v), (v - .5) * .13), m); shoot('ribbon', X, 0, .236, .118, 1500); wall.hide_render = False

# ---- rosettes: satin ribbon, knife-pleated by hand round a card middle with a foil bee on it ----
def satin(name, col, edge):
    """v goes out along the ribbon. A band of the other colour is woven in near its edge"""
    m = mat(name, col, .42); q = Nodes(m); uv, sp = q.n('TexCoord'), q.n('SeparateXYZ'); q.L(uv.outputs['UV'], sp.inputs[0]); v = sp.outputs[1]
    c = q.ramp(v, (0, col), (.80, col), (.805, edge), (.90, edge), (.905, col)); q.t.nodes[-1].color_ramp.interpolation = 'CONSTANT'
    c = q.mix(c, q.ramp(q.noise(uv.outputs['Object'], (1, 1, 1), 34, 5), (.3, g_(.80)), (.7, g_(1.08)))); q.L(c, q.b.inputs['Base Color'])
    q.b.inputs['Sheen Weight'].default_value = .5; q.b.inputs['Sheen Roughness'].default_value = .4
    # the weave
    wv = q.n('TexWave'); wv.inputs['Scale'].default_value = 95; wv.bands_direction = 'Y'; q.L(uv.outputs['UV'], wv.inputs[0]); bu = q.n('Bump'); bu.inputs['Strength'].default_value = .12; bu.inputs['Distance'].default_value = .0004; q.L(wv.outputs[1], bu.inputs['Height']); q.L(bu.outputs[0], q.b.inputs['Normal']); return m
CREAM, WINE = (.76, .64, .44), (.30, .03, .025)
for i, (n, c, c2, rings, tails) in enumerate([
    ('red', (.46, .025, .022), CREAM, ((.030, .084, .012, 34, 0), (.024, .058, .024, 28, 1)), ((-.20, .165, .030), (.24, .148, .030))),
    ('blue', (.035, .10, .29), CREAM, ((.030, .080, .012, 40, 0), (.026, .062, .021, 32, 0), (.02, .044, .030, 24, 1)), ((-.12, .172, .026), (.30, .150, .026), (.09, .160, .024))),
    ('gold', (.68, .34, .025), WINE, ((.030, .086, .012, 30, 0), (.024, .054, .024, 26, 1)), ((-.28, .150, .032), (.14, .168, .032))),
    ('moss', (.055, .155, .05), (.74, .50, .12), ((.030, .081, .012, 36, 1), (.026, .064, .021, 32, 0), (.02, .045, .030, 22, 1)), ((-.24, .160, .027), (.19, .170, .027)))]):
    if not want(n): continue
    X = 24 + 3 * i; wall.location = (X, 0, 0); R = random.Random(n); m, m2 = satin(n, c, c2), satin(n + '2', c2, c)
    for s, (lean, L, wide) in enumerate(tails):
        f, own = R.uniform(0, 9), R.uniform(.8, 1.3)
        def at(u, v):
            z = -.02 - (L) * v; a_ = lean * (1 + .25 * v); fold = .0035 * math.sin(u * 5 + v * 7 * own + f) * (.3 + v) + .006 * v * math.sin(v * 5.2 * own + f); x = (u - .5) * wide * (1 - .06 * math.sin(v * 6 + f))
            if v > .85: z += (1 - abs(u - .5) * 2) * .018 * (v - .85) / .15  # a V cut out of the end
            return (X + x * math.cos(a_) - z * math.sin(-a_), -.009 - .003 * s - abs(fold), x * math.sin(-a_) * -1 + z * math.cos(a_))
        o = grid(24, 60, at, m2 if s == 2 else m, uv=lambda u, v: (v, abs(u - .5) * 2)); q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = .0004
    for r0, r1, y0, np, other in rings:
        # each pleat's its own width, height and length: they were folded by hand
        W = [R.uniform(.75, 1.25) for _ in range(np)]; T = sum(W); start = [sum(W[:k]) / T for k in range(np)]; hi = [R.uniform(.8, 1.2) for _ in W]; out = [R.uniform(-.0016, .0016) for _ in W]
        def at(u, v):
            k = max(j for j in range(np) if start[j] <= u + 1e-9); t = (u - start[k]) * T / W[k]; h_ = (t / .78 if t < .78 else (1 - t) / .22) ** .85   # up slowly, and back under itself
            r = r0 + (r1 + out[k] * h_ - r0) * v + .0012 * math.sin(t * math.pi) * v; sweep = .45 * (1 / np) * math.tau * v * h_ * .5
            return (X + r * math.cos(u * math.tau + sweep), -(y0 + .0085 * h_ * hi[k] * (v ** .7) * (r1 / .08) ** .5 - .007 * v * v), r * math.sin(u * math.tau + sweep))
        o = grid(np * 14, 14, at, m2 if other else m, True); q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = .0004
    # the middle: a cord round a card button
    y = -(.034 if len(rings) == 3 else .029); r = .0225
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=.006, vertices=96, location=(X, y + .002, 0), rotation=(math.radians(90), 0, 0)); o = bpy.context.object; o.data.materials.append(mat(n + 'mid', (.80, .70, .50), .7)); q = o.modifiers.new('b', 'BEVEL'); q.width = .0012; q.segments = 3; bpy.ops.object.shade_auto_smooth()
    N = 220; tube([(X + (r + .0004 * math.cos(t * 44)) * math.cos(t), y - .0012 + .0007 * math.sin(t * 44), (r + .0004 * math.cos(t * 44)) * math.sin(t)) for t in (j / N * math.tau for j in range(N + 1))], .0014, gilt)
    turn = R.uniform(-.5, .1); P = lambda a_, b_: (X + a_ * math.cos(turn) - b_ * math.sin(turn), a_ * math.sin(turn) + b_ * math.cos(turn))
    foil = mat('foil', (.62, .36, .09), .32, 1)
    def egg(a_, b_, ra, rb, more=0):
        ex, ez = P(a_, b_); o = ball(ex, ez, y - .0011, 1, foil); o.scale = (ra, .0014, rb); o.rotation_euler = (0, -turn - more, 0)
    for k, (ra, rb) in enumerate([(.0022, .0042), (.0021, .0046), (.0020, .0040), (.0018, .0028)]): egg(.0016 + k * .0034, 0, ra * .78, rb)   # her stripes are the gaps
    egg(-.0036, 0, .0032, .0036); egg(-.0086, 0, .0020, .0024); egg(.0014, .0068, .0062, .0026, -.5); egg(.0014, -.0068, .0062, .0026, .5)
    for s in (-1, 1): tube([(P(-.0098, s * .0012)[0], y - .0014, P(-.0098, s * .0012)[1]), (P(-.0128, s * .0034)[0], y - .0014, P(-.0128, s * .0034)[1])], .00035, foil)
    shoot(n, X + .006, -.046, .205, .285, 1900)
if where: print('WHERE', json.dumps(where))
