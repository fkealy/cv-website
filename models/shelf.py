# The jar shelves in the shed (src/scripts/hive/shelf.ts): the shelves themselves, the
# wall beside them, the little bottles, and the papers and tags. The jars are jar.py's.
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P models/shelf.py -- out=<dir> [only=case,wall,bench,vials,tag,papers,seal] [spp=128] [px=1]
#   bun models/shelf-sheet.ts <dir>    cuts them up into public/assets/hive/shelf/
#
# 1 unit here is 1em on the page. The shelves are 20 wide with a bit of wall each side.
# HEAD, OPEN, LIP and the rest have to match shelf.css, which says where each piece goes.
import bpy, math, sys, os, random, warnings; warnings.filterwarnings("ignore")
from mathutils import Vector as V
arg = dict(a.split('=', 1) for a in sys.argv[sys.argv.index('--') + 1:] if '=' in a)
HERE = os.path.dirname(os.path.abspath(__file__))
OUT, SPP, PX = arg['out'], int(arg.get('spp', 128)), float(arg.get('px', 1))
WANT = arg.get('only', 'case,wall,bench,vials,tag,papers,seal').split(',')
JAR = open(HERE + '/jar.py').read()
HEAD, OPEN, LIP, FOOT = .9, 6.8, 1.1, 1.3      # the top board, a jar's shelf, its front edge, the bottom board
CARD, TIER, RAIL = 5.9, 3.85, 1.45             # the rack: its first shelf, the other 2, and the edge the names are on
TILT = math.radians(6.4)                       # looked down on as much as the jars are
WIDE, DEEP, SPLAY = 19.2, 5.0, .55             # the sides lean in towards the back, so you see them from straight in front

def fresh():
    """an empty room, with jar.py's settings"""
    keep = sys.argv; sys.argv = ['x', '--', 'out=' + OUT, 'spp=%d' % SPP]
    ns = {'__name__': 'jar'}; exec(JAR.split('# ---- the jar:')[0], ns); sys.argv = keep
    sc = ns['sc']; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.cycles.max_bounces = 8
    return sc, ns
def render(sc, name, w, h):
    sc.render.resolution_x, sc.render.resolution_y = round(w * PX), round(h * PX)
    sc.render.filepath = f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True)
def link(o): bpy.context.scene.collection.objects.link(o); return o
def world(sc, col, k=1):
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (*col, 1); b.inputs[1].default_value = k
def sun(az, el, power, col, soft):
    """from the left (az) and above (el), in front of the wall"""
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = power; l.color = col; l.angle = math.radians(soft); o = link(bpy.data.objects.new('sun', l))
    a, e = math.radians(az), math.radians(el); o.rotation_euler = (V((math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), -math.sin(e)))).to_track_quat('-Z', 'Y').to_euler(); return o
def ortho(sc, at, tilt, wide):
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.sensor_fit = 'HORIZONTAL'; c.ortho_scale = wide; c.clip_end = 400; o = link(bpy.data.objects.new('c', c)); sc.camera = o
    o.rotation_euler = (math.pi / 2 - tilt, 0, 0); o.location = V(at) - V((0, math.cos(tilt), -math.sin(tilt))) * 60; return o

# ---- timber: growth rings drawn like a map's contours, bent round knots, then fibres, pores and worn edges ----
class Nodes:
    def __init__(s, m): s.t = m.node_tree; s.n = s.t.nodes
    def new(s, k, **kw):
        x = s.n.new('ShaderNode' + k)
        for a, v in kw.items(): setattr(x, a, v)
        return x
    def put(s, sock, v): s.t.links.new(v, sock) if hasattr(v, 'is_output') else setattr(sock, 'default_value', v)
    def math(s, op, a, b=0, c=0, clamp=False):
        x = s.new('Math', operation=op, use_clamp=clamp)
        for i, v in enumerate((a, b, c)): s.put(x.inputs[i], v)
        return x.outputs[0]
    def step(s, v, a, b, to=(0, 1)):
        x = s.new('MapRange', interpolation_type='SMOOTHSTEP')
        for i, q in enumerate((v, a, b, *to)): s.put(x.inputs[i], q)
        return x.outputs[0]
    def mix(s, f, a, b, how='MIX'):
        x = s.new('Mix', data_type='RGBA', blend_type=how); s.put(x.inputs[0], f); s.put(x.inputs[6], a); s.put(x.inputs[7], b); return x.outputs[2]
def timber(name, dark, mid, light, up=False, worn=.5, dirt=.6, loop=0, rough=.62, ring=9.0):
    """up: the grain runs up and down. loop: it comes round again after this far, so the picture can repeat"""
    m = bpy.data.materials.new(name); m.use_nodes = True; N = Nodes(m); bs = N.n['Principled BSDF']
    sep = N.new('SeparateXYZ'); N.put(sep.inputs[0], N.new('TexCoord').outputs['Object']); x, y, z = sep.outputs
    along, across, deep = (z, x, y) if up else (x, z, y)
    who = N.new('ObjectInfo').outputs['Random']
    far = lambda k: N.math('MULTIPLY', who, k)
    def noise(sa, sl, detail=3, off=0, rough_=.5):
        q = N.new('TexNoise', noise_dimensions='4D'); v = N.new('CombineXYZ')
        N.put(v.inputs[0], N.math('MULTIPLY_ADD', across, sa, off))
        if loop:
            a = N.math('MULTIPLY', along, math.tau / loop); r = loop * sl / math.tau
            N.put(v.inputs[1], N.math('MULTIPLY', N.math('COSINE', a), r)); N.put(v.inputs[2], N.math('MULTIPLY', N.math('SINE', a), r))
        else: N.put(v.inputs[1], N.math('MULTIPLY', along, sl)); N.put(v.inputs[2], N.math('MULTIPLY', deep, sa))
        N.put(q.inputs['Vector'], v.outputs[0]); N.put(q.inputs['W'], N.math('MULTIPLY_ADD', who, 91.7, off)); q.inputs['Scale'].default_value = 1; q.inputs['Detail'].default_value = detail; q.inputs['Roughness'].default_value = rough_
        return q.outputs[0]
    hill = noise(.32, .035, 2, 3)
    # a knot pushes the rings out round itself
    vo = N.new('TexVoronoi', voronoi_dimensions='4D'); v = N.new('CombineXYZ'); N.put(v.inputs[0], N.math('MULTIPLY', across, .3))
    if loop:
        a = N.math('MULTIPLY', along, math.tau / loop); r = loop * .11 / math.tau
        N.put(v.inputs[1], N.math('MULTIPLY', N.math('COSINE', a), r)); N.put(v.inputs[2], N.math('MULTIPLY', N.math('SINE', a), r))
    else: N.put(v.inputs[1], N.math('MULTIPLY', along, .11))
    N.put(vo.inputs['Vector'], v.outputs[0]); N.put(vo.inputs['W'], far(37)); vo.inputs['Scale'].default_value = 1; kd = vo.outputs['Distance']
    knot = N.math('POWER', N.step(kd, .30, .0), 1.6); core = N.step(kd, .07, .045)
    f = N.math('ADD', N.math('MULTIPLY', hill, ring), N.math('ADD', N.math('MULTIPLY', knot, 5), N.math('MULTIPLY', noise(2.2, .12, 3, 11), .5)))
    fr = N.math('FRACT', f); late = N.math('MULTIPLY', N.math('POWER', fr, 2.6), N.step(fr, 1.0, .93))
    fib = noise(9, .28, 5, 21, .62); fine = noise(26, .7, 3, 31, .6); pore = N.step(noise(20, .9, 2, 41), .60, .72); blot = noise(.5, .09, 4, 51)
    tone = N.math('ADD', N.math('MULTIPLY', N.step(fib, .25, .75), .42), N.math('MULTIPLY', N.step(blot, .3, .7), .58))
    rp = N.new('ValToRGB'); N.put(rp.inputs[0], tone); e = rp.color_ramp.elements; e[0].position = .12; e[0].color = (*dark, 1); e[1].position = .9; e[1].color = (*light, 1); q = e.new(.5); q.color = (*mid, 1)
    deepc = tuple(c * .45 for c in dark)
    col = N.mix(N.math('MULTIPLY', late, .62), rp.outputs[0], (*dark, 1)); col = N.mix(N.math('MULTIPLY', pore, .6), col, (*deepc, 1)); col = N.mix(N.math('MULTIPLY', core, .8), col, (*deepc, 1))
    col = N.mix(N.math('MULTIPLY', N.step(fine, .35, .7), .22), col, (*light, 1))
    hs = N.new('HueSaturation'); N.put(hs.inputs['Color'], col); N.put(hs.inputs['Value'], N.step(who, 0, 1, (.78, 1.18))); col = hs.outputs[0]
    # rubbed pale along the edges, and dirt in the corners
    bv = N.new('Bevel', samples=6); bv.inputs[0].default_value = .22; dot = N.new('VectorMath', operation='DOT_PRODUCT'); N.put(dot.inputs[0], bv.outputs[0]); N.put(dot.inputs[1], N.new('NewGeometry').outputs['Normal'])
    rub = N.math('MULTIPLY', N.step(dot.outputs['Value'], .999, .90), N.step(noise(3, .5, 4, 61), .30, .55)); col = N.mix(N.math('MULTIPLY', rub, worn), col, (*[min(1, c * 1.5 + .03) for c in light], 1))
    ao = N.new('AmbientOcclusion', samples=8); ao.inputs['Distance'].default_value = 1.2; col = N.mix(N.math('MULTIPLY', N.step(ao.outputs['AO'], .85, .25), dirt), col, (*deepc, 1))
    N.put(bs.inputs['Base Color'], col); N.put(bs.inputs['Roughness'], N.step(fib, .2, .8, (rough + .14, rough - .1)))
    h = N.math('ADD', N.math('MULTIPLY', fib, .5), N.math('ADD', N.math('MULTIPLY', fine, .3), N.math('MULTIPLY', N.math('ADD', pore, late), -.35)))
    bu = N.new('Bump'); bu.inputs['Strength'].default_value = .55; bu.inputs['Distance'].default_value = .035; N.put(bu.inputs['Height'], h); N.put(bs.inputs['Normal'], bu.outputs[0])
    return m
rnd = random.Random(23)
def box(at, size, m, bev=.05, wob=.007, rot=(0, 0, 0)):
    """a plank, its edges not quite straight"""
    a, b, c = size; nx, nz = max(1, int(a / .8)), max(1, int(c / .8)); vs, fs = [], []
    import bmesh
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    long = 0 if a >= c else 2; n = nx if long == 0 else nz
    for i in range(1, n):
        co = [0, 0, 0]; co[long] = -size[long] / 2 + size[long] * i / n; no = [0, 0, 0]; no[long] = 1
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no)
    ph = [rnd.uniform(0, 9) for _ in range(4)]
    for q in bm.verts:
        t = q.co[long]; w = (math.sin(t * .9 + ph[0]) + .6 * math.sin(t * 2.3 + ph[1])) * wob
        q.co[2 - long] += w; q.co[1] += (math.sin(t * .7 + ph[2]) + .5 * math.sin(t * 1.9 + ph[3])) * wob
    me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.materials.append(m)
    o = link(bpy.data.objects.new('b', me)); o.location = at; o.rotation_euler = rot
    k = o.modifiers.new('k', 'BEVEL'); k.width = bev; k.segments = 3; k.limit_method = 'ANGLE'; k.harden_normals = True
    return o
def plain(name, col, rough=.6, metal=0, bump=0, scale=20):
    m = bpy.data.materials.new(name); m.use_nodes = True; N = Nodes(m); b = N.n['Principled BSDF']; b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if bump:
        q = N.new('TexNoise'); q.inputs['Scale'].default_value = scale; q.inputs['Detail'].default_value = 6; N.put(q.inputs['Vector'], N.new('TexCoord').outputs['Object']); u = N.new('Bump'); u.inputs['Strength'].default_value = bump; u.inputs['Distance'].default_value = .02; N.put(u.inputs['Height'], q.outputs[0]); N.put(b.inputs['Normal'], u.outputs[0])
    return m
def nail(x, y, z, r, m):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r, location=(x, y, z), segments=20, ring_count=10); o = bpy.context.object; o.scale = (1, .38, 1); o.data.materials.append(m); bpy.ops.object.shade_smooth()

def case():
    sc, _ = fresh(); world(sc, (.42, .33, .25), .34)
    lip = timber('lip', (.10, .050, .022), (.235, .128, .060), (.40, .245, .125), worn=.9)
    side = timber('side', (.088, .044, .020), (.20, .108, .052), (.345, .205, .105), up=True, worn=.9)
    back = timber('back', (.038, .021, .012), (.088, .050, .028), (.150, .092, .054), up=True, worn=.35, dirt=.75)
    iron = plain('iron', (.045, .035, .03), .5, .8, .3)
    c = math.cos(TILT); s = math.sin(TILT)
    # heights down the picture are what they look like, so real ones are a hair longer
    rows = [('jar', OPEN, LIP)] * 3 + [('rack', CARD, RAIL), ('rack', TIER, RAIL), ('rack', TIER, RAIL)] + [('jar', OPEN, LIP)] * 2
    tall = HEAD + sum(a + b for _, a, b in rows) + FOOT
    z = 0; Z = lambda v: -v / c
    inside = WIDE / 2 - .62
    box((0, -DEEP / 2 - .12, Z(HEAD / 2)), (WIDE + .7, DEEP + .5, HEAD / c), lip, .13)
    # the front of it stands forward, and hides a bit of what's behind and below it
    at = HEAD
    for kind, o, l in rows:
        zt = Z(at + o); b = box((0, -DEEP - .1, Z(at + o + l / 2)), (WIDE, .34, l / c - .03), lip, .07)
        box((0, -DEEP / 2, zt - .3 / c - .02), (WIDE - .7, DEEP - .1, .55), lip, .04)
        for x in (-WIDE / 2 + .33, WIDE / 2 - .33):
            for dz in (-.2, .2): nail(x + rnd.uniform(-.04, .04), -DEEP - .27, Z(at + o + l / 2 + dz * l) , .06, iron)
        at += o + l
    box((0, -DEEP - .02, Z(at + FOOT / 2 + .2)), (WIDE - .1, .3, (FOOT + .4) / c), lip, .06)
    mid = Z(tall / 2 + .2); H = (tall + .2) / c
    for k in (-1, 1): box((k * (WIDE / 2 - .31 - SPLAY / 2), -DEEP / 2, mid), (.5, DEEP + .1, H), side, .06, .006, (0, 0, k * math.atan(SPLAY / DEEP)))
    x = -inside - .1
    while x < inside:
        w = rnd.uniform(2.3, 3.5)
        if inside + .1 - x - w < 1.2: w = inside + .1 - x
        box((x + w / 2, .2 + rnd.uniform(-.04, .04), mid), (w - .07, .3, H), back, .05, .01); x += w
    box((0, .5, mid), (WIDE - 1, .1, H), plain('gap', (.004, .002, .001), 1), 0, 0)
    sun(30, 33, 3.3, (1, .80, .57), 16); sun(-38, 12, .32, (1, .72, .46), 60)
    sc.view_settings.exposure = .15
    # what's at the front of the top board is the top of the picture
    ortho(sc, (0, -DEEP - .35, Z(tall / 2)), TILT, 20.4)
    render(sc, 'case', 20.4 * 60, tall * 60)

def bench():
    # what a jar's put down on in front of you
    sc, _ = fresh(); world(sc, (.42, .33, .25), .34); m = timber('bench', (.10, .050, .022), (.235, .128, .060), (.40, .245, .125), worn=.9)
    box((0, 0, 0), (44, 7, 1.5), m, .12); sun(30, 33, 3.0, (1, .80, .57), 14); ortho(sc, (0, -3.5, .88), math.radians(16), 40); render(sc, 'bench', 40 * 45, 3.2 * 45)

def wall():
    sc, _ = fresh(); world(sc, (.42, .33, .25), .4); W, H = 52, 30
    m = timber('wall', (.085, .050, .028), (.175, .108, .064), (.30, .20, .125), up=True, worn=.45, dirt=.8, loop=H, rough=.75)
    iron = plain('iron', (.05, .032, .024), .6, .7, .3); x = -W / 2 - 1; spots = []
    while x < W / 2 + 1:
        w = rnd.uniform(2.7, 3.9); d = rnd.uniform(-.09, .06)
        # its height's a whole number of the repeat, with no wobble along it, so the picture can go on for ever
        box((x + w / 2, d, 0), (w - .09, .6, H * 2), m, .09, 0)
        for z in (-7.5, 7.5):
            for q in (.17, .83): spots.append((x + w * q + rnd.uniform(-.1, .1), d - .31, z + rnd.uniform(-.12, .12)))
        x += w
    for q in spots:
        for k in (-H, 0, H): nail(q[0], q[1], q[2] + k, .1, iron)
    box((0, .6, 0), (W + 4, .1, H * 2), plain('gap', (.003, .002, .001), 1), 0, 0)
    sun(30, 33, 3.0, (1, .80, .57), 14); ortho(sc, (0, 0, 0), 0, W); render(sc, 'wall', W * 45, H * 45)

# ---- the bottles: 1 for each honey, each a bit different, and 6 empty ones. In the jar's own light ----
COLS = ['f0c65a', 'd99a3c', 'e0a22e', 'eec04a', 'c98436', 'f4d57c', 'a8501c', 'cf9430', 'f5e4ac', 'f3e2a0', 'efac18', 'f2e6c0', 'e2ab4c', 'e6b858', 'd8bf80']
def vials():
    keep = sys.argv; sys.argv = ['x', '--', 'out=' + OUT, 'spp=%d' % SPP]; j = {'__name__': 'jar'}; exec(JAR.split('def shoot')[0], j); sys.argv = keep
    sc = j['sc']; lathe, smooth = j['lathe'], j['smooth']
    for o in (j['glass'], j['label'], *j['lid']): o.hide_render = True
    OUTER = smooth([(0, .03), (.42, .03), (.56, .04), (.62, .13), (.63, .4), (.63, .95), (.60, 1.16), (.46, 1.33), (.31, 1.42), (.28, 1.50), (.28, 1.60), (.35, 1.64), (.355, 1.72), (.30, 1.75)])
    INNER = smooth([(.235, 1.72), (.225, 1.50), (.27, 1.40), (.42, 1.27), (.545, 1.10), (.565, .9), (.565, .3), (.52, .17), (.38, .13), (0, .12)])
    gl = lathe('v', OUTER + INNER); gl.data.materials.append(j['g'])
    ck = bpy.data.materials.new('cork'); ck.use_nodes = True; N = Nodes(ck); b = N.n['Principled BSDF']; b.inputs['Roughness'].default_value = .95
    co = N.new('TexCoord').outputs['Object']; a = N.new('TexNoise'); a.inputs['Scale'].default_value = 20; a.inputs['Detail'].default_value = 8; N.put(a.inputs['Vector'], co)
    vo = N.new('TexVoronoi'); vo.inputs['Scale'].default_value = 24; N.put(vo.inputs['Vector'], co); pit = N.math('MULTIPLY', N.step(vo.outputs['Distance'], .28, .12), N.step(a.outputs[0], .45, .6))
    c = N.mix(N.step(a.outputs[0], .3, .7), (.42, .245, .11, 1), (.66, .44, .23, 1)); N.put(b.inputs['Base Color'], N.mix(N.math('MULTIPLY', pit, .85), c, (.10, .045, .018, 1)))
    bu = N.new('Bump'); bu.inputs['Strength'].default_value = .5; bu.inputs['Distance'].default_value = .03; N.put(bu.inputs['Height'], N.math('SUBTRACT', a.outputs[0], pit)); N.put(b.inputs['Normal'], bu.outputs[0])
    cork = lathe('ck', smooth([(0, 1.5), (.21, 1.5), (.225, 1.7), (.27, 1.76), (.285, 1.95), (.275, 2.03), (.25, 2.05), (0, 2.055)], 4), 64); cork.data.materials.append(ck)
    hm = bpy.data.materials.new('h'); hm.use_nodes = True; N = Nodes(hm); b = N.n['Principled BSDF']; b.inputs['Roughness'].default_value = 0; b.inputs['IOR'].default_value = 1.36; b.inputs['Transmission Weight'].default_value = 1
    ab = N.new('VolumeAbsorption'); sca = N.new('VolumeScatter'); sca.inputs['Density'].default_value = .16; sca.inputs['Anisotropy'].default_value = .6; ad = N.new('AddShader'); N.put(ad.inputs[0], ab.outputs[0]); N.put(ad.inputs[1], sca.outputs[0]); N.put(N.n['Material Output'].inputs['Volume'], ad.outputs[0])
    def inside(z):
        p = sorted(INNER, key=lambda q: q[1])
        for (a, b), (c, d) in zip(p, p[1:]):
            if b <= z <= d and d > b: return a + (c - a) * (z - b) / (d - b)
        return .565
    cam, co, back = j['cam'], j['co'], j['back']
    cam.type = 'ORTHO'; cam.sensor_fit = 'VERTICAL'; cam.ortho_scale = 2.4; co.rotation_euler = (math.radians(90 - 6.4), 0, 0); co.location = (0, -9.4 * math.cos(TILT), .98 + 9.4 * math.sin(TILT))
    back.data.size = 1.7; back.location = (0, 1.6, .55); back.data.shape = 'RECTANGLE'; back.data.size_y = 1.5; back.data.energy = 19; back.rotation_euler = (math.radians(-90), 0, 0)
    r2 = random.Random(8)
    for i in range(21):
        full = i < 15; o = None
        ck_tilt = (r2.uniform(-.05, .05), r2.uniform(-.06, .06), r2.uniform(0, 6)); cork.rotation_euler = ck_tilt; cork.location = (0, 0, r2.uniform(-.05, .05)); gl.rotation_euler[2] = r2.uniform(0, 6)
        back.hide_render = not full; sc.cycles.film_transparent_glass = not full; bg = sc.world.node_tree.nodes['Background']; bg.inputs[0].default_value = (.016, .011, .010, 1) if full else (.55, .46, .37, 1); bg.inputs[1].default_value = 1 if full else .5
        if full:
            top = r2.uniform(1.10, 1.20); r = inside(top) + .004
            o = lathe('hn', [(0, .125)] + [(a + .004, z) for a, z in sorted(INNER, key=lambda q: q[1]) if .125 < z < top - .03] + [(r, top + .02), (r - .05, top - .005), (0, top - .015)]); o.data.materials.append(hm)
            # the jar's 3 honeys, mixed as jars.ts mixes them, and thicker because there's less of it to look through
            q = [int(COLS[i][k:k + 2], 16) / 255 for k in (0, 2, 4)]; l = q[0] * .3 + q[1] * .59 + q[2] * .11; t = max(0, min(2, (.88 - l) / .18 if l > .7 else 1 + (.7 - l) / .28)); k = min(1, int(t)); t -= k
            (c0, d0), (c1, d1) = [j['TONES'][n] for n in (('pale', 'amber'), ('amber', 'dark'))[k]]
            c = (*[a + (b - a) * t for a, b in zip(c0, c1)], 1); ab.inputs['Color'].default_value = c; ab.inputs['Density'].default_value = (d0 + (d1 - d0) * t) * 1.6; sca.inputs['Color'].default_value = c
        sc.render.resolution_percentage = 100; sc.render.resolution_x, sc.render.resolution_y = round(150 * PX), round(240 * PX)
        sc.render.filepath = f'{OUT}/vial-{i:02d}.png'; bpy.ops.render.render(write_still=True)
        if o: bpy.data.objects.remove(o)

# ---- paper ----
def paper(name, col, edge, stain=.5, fibre=.35, scale=1.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; N = Nodes(m); b = N.n['Principled BSDF']; b.inputs['Roughness'].default_value = .92
    co = N.new('TexCoord').outputs['Object']; uv = N.new('SeparateXYZ'); N.put(uv.inputs[0], N.new('TexCoord').outputs['UV'])
    def n(s, d): q = N.new('TexNoise'); q.inputs['Scale'].default_value = s * scale; q.inputs['Detail'].default_value = d; N.put(q.inputs['Vector'], co); return q.outputs[0]
    a, f, g = n(.5, 6), n(9, 6), n(30, 3)
    # how near the edge, in units: the sheet's uv is in units from its nearest edge
    near = N.math('ADD', uv.outputs[0], N.math('MULTIPLY', N.math('SUBTRACT', a, .5), .9))
    age = N.math('MULTIPLY', N.step(near, .8, -.15), stain)
    c = N.mix(N.math('MULTIPLY', N.step(a, .4, .75), stain * .35), (*col, 1), (*edge, 1)); c = N.mix(age, c, (*edge, 1)); c = N.mix(N.math('MULTIPLY', N.step(f, .42, .7), .16), c, (*[min(1, q * 1.25) for q in col], 1)); c = N.mix(N.math('MULTIPLY', N.step(g, .62, .74), .28), c, (*[q * .72 for q in edge], 1))
    N.put(b.inputs['Base Color'], c); bu = N.new('Bump'); bu.inputs['Strength'].default_value = fibre; bu.inputs['Distance'].default_value = .02; N.put(bu.inputs['Height'], N.math('ADD', f, N.math('MULTIPLY', g, .6))); N.put(b.inputs['Normal'], bu.outputs[0])
    return m
def sheet(w, h, m, seed=1, curl=(0, 0, 0, 0), thick=.03, rag=.02, step=.09, lift=.03, chop=0, hole=None):
    """a piece of paper facing you (-y), centre at 0. curl: how far each corner lifts (tl, tr, bl, br). chop: corners cut off the top"""
    r = random.Random(seed); nx, nz = int(w / step), int(h / step); ph = [r.uniform(0, 9) for _ in range(12)]
    R = lambda t, k: (math.sin(t * 1.7 + ph[k]) + .35 * math.sin(t * 3.1 + ph[k + 1]) + .08 * math.sin(t * 11.3 + ph[k + 2])) * rag
    vs, uv, fs = [], [], []
    for j in range(nz + 1):
        for i in range(nx + 1):
            u, v = i / nx, j / nz; x, z = (u - .5) * w, (v - .5) * h
            if chop:
                top = max(0, (v * h - (h - chop)) / chop); wide = 1 - top * chop * 1.05 / (w / 2); x *= wide
            x += R(z, 0) * (1 - u) + R(z, 3) * u; z += R(x, 6) * (1 - v) + R(x, 9) * v
            y = -lift - .05 * math.sin(u * 3.1) * (.5 + .5 * math.sin(v * 2.6 + ph[0]))
            for q, (cu, cv) in zip(curl, ((0, 1), (1, 1), (0, 0), (1, 0))):
                d = math.hypot((u - cu) * w, (v - cv) * h) / 2.2; y -= q * max(0, 1 - d) ** 2
            vs.append((x, y, z)); uv.append((min(u, 1 - u) * w if min(u, 1 - u) * w < min(v, 1 - v) * h else min(v, 1 - v) * h, 0))
    for j in range(nz):
        for i in range(nx):
            k = j * (nx + 1) + i; mid = [sum(vs[q][a] for q in (k, k + 1, k + nx + 2, k + nx + 1)) / 4 for a in (0, 2)]
            if hole and math.hypot(mid[0] - hole[0], mid[1] - hole[1]) < hole[2]: continue
            fs.append((k, k + 1, k + nx + 2, k + nx + 1))
    me = bpy.data.meshes.new('p'); me.from_pydata(vs, [], fs); l = me.uv_layers.new()
    for p in me.polygons:
        p.use_smooth = True
        for li in p.loop_indices: l.data[li].uv = uv[me.loops[li].vertex_index]
    me.materials.append(m); o = link(bpy.data.objects.new('p', me)); q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = thick; q.offset = 1; return o
def catcher():
    bpy.ops.mesh.primitive_plane_add(size=200, rotation=(math.pi / 2, 0, 0)); o = bpy.context.object; o.is_shadow_catcher = True; return o
CREAM, TEA = (.74, .64, .44), (.42, .27, .12); CARD_, CARD_E = (.50, .325, .155), (.26, .135, .05)
def lamp(sc, k=1.0):
    world(sc, (.55, .46, .37), .5); sun(30, 33, 3.4 * k, (1, .88, .72), 9); sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'; sc.view_settings.exposure = -.1
def papers():
    for name, w, h, curl, seed, stain in (('note', 13, 7, (.0, .02, .10, .34), 3, .6), ('card', 9, 5.4, (.03, .16, .26, .05), 9, .6)):
        sc, _ = fresh(); lamp(sc); catcher(); sheet(w, h, paper('p', CREAM, TEA, stain), seed, curl, .035, .03); ortho(sc, (0, 0, 0), 0, w + 2); render(sc, name, (w + 2) * 48, (h + 2) * 48)
    # little ones for the edge of a shelf: a strip with a tack at each end, and 4 labels to stick on
    sc, _ = fresh(); lamp(sc); catcher(); sheet(6, 1.05, paper('p', CREAM, TEA, .5, scale=1.6), 5, (0, 0, .03, .05), .03, .012, .05, .02)
    br = plain('brass', (.55, .33, .10), .35, 1)
    for x in (-2.78, 2.78): nail(x, -.07, .02, .085, br)
    ortho(sc, (0, 0, 0), 0, 7); render(sc, 'strip', 7 * 80, 1.7 * 80)
    for i in range(4):
        sc, _ = fresh(); lamp(sc); catcher(); sheet(2.72, 1.15, paper('p', CREAM, TEA, .55, scale=1.6), 20 + i, [[0, .03, .05, 0], [.02, 0, 0, .07], [.05, .01, .02, 0], [0, .06, 0, .02]][i], .025, .014, .04, .015).rotation_euler = (0, math.radians([-.9, .6, 1.1, -.4][i]), 0); ortho(sc, (0, 0, 0), 0, 3); render(sc, f'stuck{i}', 3 * 96, 1.45 * 96)
    # the tag tied to what you've picked up: a long one for a jar, a short one for a bottle
    for name, h in (('big', 15), ('small', 8.6)):
        sc, _ = fresh(); lamp(sc); catcher(); sheet(12, h, paper('p', (.56, .37, .18), CARD_E, .6), 12, (0, 0, .12, .3), .06, .03, chop=1.6, hole=(0, h / 2 - 1.05, .3)); eyelet(0, h / 2 - 1.05, .3, -.09); ortho(sc, (0, 0, 0), 0, 13.2); render(sc, name, 13.2 * 48, (h + 1.2) * 48)
    # a drawing pin
    sc, _ = fresh(); lamp(sc); catcher(); red = plain('red', (.42, .028, .014), .22)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.3, location=(0, -.42, 0), segments=48, ring_count=24); o = bpy.context.object; o.scale = (1, .72, 1); o.data.materials.append(red); bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_cylinder_add(radius=.16, depth=.4, location=(0, -.2, 0), rotation=(math.pi / 2, 0, 0)); bpy.context.object.data.materials.append(red); ortho(sc, (.12, 0, -.12), 0, 1.4); render(sc, 'pin', 84, 84)
def eyelet(x, z, r, y):
    bpy.ops.mesh.primitive_torus_add(major_radius=r * 1.18, minor_radius=r * .3, major_segments=64, minor_segments=14, location=(x, y, z), rotation=(math.pi / 2, 0, 0)); o = bpy.context.object; o.scale = (1, 1, .55); o.data.materials.append(plain('eye', (.50, .30, .10), .32, 1)); bpy.ops.object.shade_smooth()

def twine(pts, r, m, turns=5.0):
    """2 strands wound round each other along these points"""
    c0 = bpy.data.curves.new('g', 'CURVE'); c0.dimensions = '3D'; s = c0.splines.new('NURBS'); s.points.add(len(pts) - 1); s.use_endpoint_u = True; s.order_u = 4; s.resolution_u = 24
    for p, q in zip(s.points, pts): p.co = (*q, 1)
    o = link(bpy.data.objects.new('g', c0)); me = o.to_mesh(); line = [v.co.copy() for v in me.vertices]; o.to_mesh_clear(); bpy.data.objects.remove(o)
    out, d = [[], []], 0
    fine = []
    for a, b in zip(line, line[1:]):
        k = max(1, int((b - a).length / (r * .7)))
        fine += [a.lerp(b, i / k) for i in range(k)]
    for i in range(len(fine) - 1):
        t = (fine[i + 1] - fine[i]); d += t.length; t.normalize(); u = t.cross(V((.3, 1, .2))).normalized(); w = t.cross(u); a = d / r / turns * math.tau
        for k in (0, 1): out[k].append(fine[i] + (u * math.cos(a + k * math.pi) + w * math.sin(a + k * math.pi)) * r * .52)
    for st in out:
        c = bpy.data.curves.new('s', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r * .62; c.bevel_resolution = 3; s = c.splines.new('POLY'); s.points.add(len(st) - 1)
        for p, q in zip(s.points, st): p.co = (*q, 1)
        c.materials.append(m); link(bpy.data.objects.new('s', c))
# ---- the tag round the neck of a jar that's waiting, seen just as jar.py sees the jar so it can be laid over it ----
def tag():
    for name, col, edge in (('glass', CARD_, CARD_E), ('tag', (.56, .375, .18), CARD_E), ('ripe', (.86, .47, .075), (.50, .20, .02))):
        keep = sys.argv; sys.argv = ['x', '--', 'out=' + OUT, 'spp=%d' % SPP]; j = {'__name__': 'jar'}; exec(JAR.split('def shoot')[0], j); sys.argv = keep
        sc = j['sc']; j['back'].hide_render = True; j['label'].hide_render = True; sc.cycles.film_transparent_glass = True
        for o in j['lid']: o.hide_render = True
        sc.render.resolution_x, sc.render.resolution_y = round(720 * PX), round(900 * PX); sc.render.filepath = f'{OUT}/{name}.png'
        world(sc, (.55, .46, .37), .5); j['key'].data.energy = 300
        if name == 'glass': bpy.ops.render.render(write_still=True); continue
        w = 2.04; h = 1.32; o = sheet(w, h, paper('t', col, edge, .5, scale=3), 4, (0, 0, .03, .06), .018, .006, .02, 0, chop=.24, hole=(0, .54, .045)); o.location = (0, -1.05, .77); o.rotation_euler = (math.radians(-3), math.radians(-1.6), 0)
        eyelet(.013, 1.31, .05, -1.078)
        hemp = plain('hemp', (.44, .28, .12), .95, 0, .5, 40)
        ring = [(math.sin(a) * .80, -math.cos(a) * .80, 2.02 - .015 * math.cos(a)) for a in [math.radians(q) for q in range(-100, 101, 10)]]; twine(ring, .028, hemp)
        twine([(.02, -.83, 2.02), (.05, -.90, 1.92), (.0, -1.0, 1.76), (.02, -1.08, 1.52), (.012, -1.11, 1.39), (.011, -1.10, 1.325), (.011, -.98, 1.30)], .024, hemp); twine([(-.02, -.83, 2.02), (-.06, -.90, 1.90), (-.035, -1.0, 1.74), (-.01, -1.08, 1.53), (.004, -1.10, 1.41), (.008, -1.09, 1.34)], .024, hemp)
        for q in ((.0, -.86, 2.03, .062), ): bpy.ops.mesh.primitive_uv_sphere_add(radius=q[3], location=q[:3]); bpy.context.object.scale = (1.25, .8, .9); bpy.context.object.data.materials.append(hemp); bpy.ops.object.shade_smooth()
        twine([(.0, -.88, 2.03), (.12, -.95, 2.0), (.19, -.93, 1.86), (.21, -.98, 1.76)], .02, hemp)
        bpy.ops.render.render(write_still=True)
# ---- a blob of red wax with a comb cell pressed in it, for a pure one ----
def seal():
    import bmesh
    sc, _ = fresh(); lamp(sc, .9); world(sc, (.5, .42, .36), .35); catcher(); n = 420; vs, fs = [], []; S = 1.25
    hexd = lambda x, z: max(abs(x), abs(x) * .5 + abs(z) * .866)
    ss = lambda a, b, t: (lambda k: k * k * (3 - 2 * k))(max(0, min(1, (t - a) / (b - a))))
    for j in range(n + 1):
        for i in range(n + 1):
            x, z = (i / n - .5) * 2 * S, (j / n - .5) * 2 * S; a = math.atan2(z, x); r = math.hypot(x, z)
            R = 1 + .05 * math.sin(3 * a + 1) + .045 * math.sin(5 * a + 2.2) + .02 * math.sin(9 * a)
            y = -.30 * (1 - ss(R - .26, R, r)) - .05 * ss(.62, .74, r) * (1 - ss(R - .3, R - .05, r)) * (1 + .5 * math.sin(4 * a + 1))
            y += .13 * (1 - ss(.66, .71, r))
            d = hexd(x, z)
            y -= .085 * (ss(.40, .44, d) - ss(.53, .57, d)) if r < .7 else 0
            vs.append((x, y, z))
    for j in range(n):
        for i in range(n): k = j * (n + 1) + i; fs.append((k, k + 1, k + n + 2, k + n + 1))
    me = bpy.data.meshes.new('w'); me.from_pydata(vs, [], [f for f in fs if min(vs[q][1] for q in f) < -.004]); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); m = plain('wax', (.34, .022, .012), .36, 0, .12, 5); m.node_tree.nodes['Principled BSDF'].inputs['Subsurface Weight'].default_value = .15; me.materials.append(m); link(bpy.data.objects.new('w', me))
    ortho(sc, (.1, 0, -.1), 0, 2.7); render(sc, 'seal', 132, 132)

for k in WANT: globals()[k]()
