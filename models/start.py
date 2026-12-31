# The start of the game: the beekeeper's hut from outside, its door, the box somebody's left on
# the step, you in the mirror, the card you fill in, and the box open with a frame out of it.
#
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P models/start.py -- out=<dir> [only=front,door...] [spp=48] [k=1]
#   bun models/start-sheet.ts <dir>    puts them in public/assets/hive/start/, and says where everything is
#
# k is how big the pictures are next to how the game has them: k=.3 with spp=16 is a quick look.
# They're made for an upright phone. front-wide and step-wide are the same places with more wall at
# the sides, for a laptop. The names for only: front front-wide door door-in (and floor-shut) step step-wide nuc mirror keeper keeper-back card tag box lid frame.
# The first half (what things are made of, and shapes) is the shed's own, from models/shed.py, so
# the timber's the same timber. The suit's cloth is hung by Blender, which takes a couple of
# minutes, and is kept in <dir> for next time.
import bpy, math, sys, os, random, json
from mathutils import Vector as V, Matrix, noise as NZ
from mathutils.geometry import delaunay_2d_cdt
arg = dict(a.split('=', 1) for a in sys.argv[sys.argv.index('--') + 1:] if '=' in a)
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT, ONLY, PPM, SPP = arg['out'], arg['only'].split(',') if 'only' in arg else None, 0, int(arg.get('spp', 48))
os.makedirs(OUT, exist_ok=True); rnd = random.Random(5); pi = math.pi
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; coll = sc.collection; sc.render.engine = 'CYCLES'
cy = sc.cycles; cy.samples = SPP; cy.use_denoising = True; cy.max_bounces = 9; cy.diffuse_bounces = 5; cy.transparent_max_bounces = 16; cy.sample_clamp_indirect = 5; cy.adaptive_threshold = .02
try:
    p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'METAL'; p.get_devices()
    for d in p.devices: d.use = d.type == 'METAL'
    cy.device = 'GPU'
except Exception as e: print('on the processor:', e)

# ---- what things are made of ----
def mat(name, **kw):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    for k, x in kw.items(): b.inputs[k.replace('_', ' ')].default_value = (*x, 1) if isinstance(x, tuple) and len(x) == 3 else x
    return m
class G:   # writes a material's nodes as sums
    def __init__(s, m): s.m, s.t = m, m.node_tree; s.b = s.t.nodes['Principled BSDF']; s.co = s.new('TexCoord').outputs['Object']
    def new(s, k, **kw):
        n = s.t.nodes.new('ShaderNode' + k)
        for a, v in kw.items(): setattr(n, a, v)
        return n
    def put(s, i, v):
        if isinstance(v, bpy.types.NodeSocket): s.t.links.new(v, i)
        elif v is not None: i.default_value = (*v, 1) if isinstance(v, tuple) and len(v) == 3 and i.type == 'RGBA' else v
    def f(s, op, a, b=None, c=None, clamp=False):
        n = s.new('Math', operation=op, use_clamp=clamp); [s.put(i, v) for i, v in zip(n.inputs, (a, b, c))]; return n.outputs[0]
    def v(s, op, a, b=None, c=None):
        n = s.new('VectorMath', operation=op); [s.put(i, v) for i, v in zip(n.inputs, (a, b, c))]; return n.outputs[1 if op in ('LENGTH', 'DOT_PRODUCT') else 0]
    def xyz(s, v): return s.t.nodes[s._sep(v)].outputs
    def _sep(s, v): n = s.new('SeparateXYZ'); s.put(n.inputs[0], v); return n.name
    def vec(s, *a): n = s.new('CombineXYZ'); [s.put(i, v) for i, v in zip(n.inputs, a)]; return n.outputs[0]
    def noise(s, at, scale=(1, 1, 1), detail=4, rough=.55, dist=0):
        n = s.new('TexNoise'); s.put(n.inputs['Vector'], s.v('MULTIPLY', at, scale)); n.inputs['Scale'].default_value = 1; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough; n.inputs['Distortion'].default_value = dist; return n.outputs[0]
    def step(s, x, a, b, to=(0, 1)):
        n = s.new('MapRange', interpolation_type='SMOOTHSTEP'); [s.put(i, v) for i, v in zip(n.inputs, (x, a, b, *to))]; return n.outputs[0]
    def mix(s, k, a, b, how='MIX'):
        n = s.new('Mix', data_type='RGBA', blend_type=how); s.put(n.inputs[0], k); s.put(n.inputs[6], a); s.put(n.inputs[7], b); return n.outputs[2]
    def edge(s, r):   # 1 where it turns a corner, for wear
        n = s.new('Bevel'); n.samples = 4; n.inputs[0].default_value = r; g = s.new('NewGeometry'); return s.f('SUBTRACT', 1, s.v('DOT_PRODUCT', n.outputs[0], g.outputs['Normal']))
    def tuck(s, d):   # 1 deep in a corner, for dirt
        n = s.new('AmbientOcclusion'); n.samples = 6; n.inputs['Distance'].default_value = d; return s.f('SUBTRACT', 1, n.outputs['AO'])
    def bump(s, h, dist=.001, k=1): n = s.new('Bump'); n.inputs['Strength'].default_value = k; n.inputs['Distance'].default_value = dist; s.put(n.inputs['Height'], h); s.put(s.b.inputs['Normal'], n.outputs[0])
    def end(s, **kw): [s.put(s.b.inputs[k.replace('_', ' ')], v) for k, v in kw.items()]; return s.m
# Timber's a solid thing: year rings round the heart of the tree, cut through by the board, so
# faces, edges and ends all agree. The grain runs along x. Each board says where its heart was
# (`heart`) and where its knots are (`k1` to `k3`), and the rings go round those
def wood(name, early, late, ring=190, wear=.5, dirt=.7, rough=.62, checks=.6, pale=(.62, .47, .31), vary=.3, paint=None, chip=.5, relief=1, grime=.35):
    g = G(mat(name)); me = g.new('ObjectInfo').outputs['Random']; P = g.v('ADD', g.co, g.vec(g.f('MULTIPLY', me, 37), g.f('MULTIPLY', me, 11), g.f('MULTIPLY', me, 53)))
    X, Y, Z = g.xyz(g.co)[:3]; attr = lambda n: g.xyz(g.new('Attribute', attribute_type='OBJECT', attribute_name=n).outputs['Vector'])[:3]
    hy, hz, sl = attr('heart'); w1 = g.f('MULTIPLY', g.f('SUBTRACT', g.noise(P, (1.3, 5, 5), 3), .5), .05); w2 = g.f('MULTIPLY', g.f('SUBTRACT', g.noise(P, (4, 22, 22), 2), .5), .009)
    yy = g.f('ADD', g.f('SUBTRACT', g.f('SUBTRACT', Y, hy), g.f('MULTIPLY', X, sl)), g.f('ADD', w1, w2)); zz = g.f('ADD', g.f('SUBTRACT', Z, hz), w1)
    t = g.f('MULTIPLY', g.f('SQRT', g.f('ADD', g.f('MULTIPLY', yy, yy), g.f('MULTIPLY', zz, zz))), ring); knot = 0; kd = 9
    for k in ('k1', 'k2', 'k3'):
        kx, ky, ks = attr(k); dx, dy = g.f('SUBTRACT', X, kx), g.f('ADD', g.f('SUBTRACT', Y, ky), w2); d = g.f('DIVIDE', g.f('SQRT', g.f('ADD', g.f('MULTIPLY', g.f('MULTIPLY', dx, dx), .55), g.f('MULTIPLY', dy, dy))), g.f('MAXIMUM', ks, .0001))
        long = g.f('DIVIDE', g.f('SQRT', g.f('ADD', g.f('MULTIPLY', g.f('MULTIPLY', dx, dx), .13), g.f('MULTIPLY', dy, dy))), g.f('MAXIMUM', ks, .0001))
        t = g.f('ADD', t, g.f('MULTIPLY', g.f('EXPONENT', g.f('MULTIPLY', g.f('MULTIPLY', long, long), -.28)), g.f('MULTIPLY', ks, ring * 1.5))); kd = g.f('MINIMUM', kd, d)
    knot = g.step(kd, 1.08, .92); rim = g.f('MULTIPLY', g.step(kd, .72, .95), g.step(kd, 1.35, 1.0))
    f = g.f('FRACT', g.f('ADD', t, g.f('MULTIPLY', g.noise(P, (3, 90, 90), 2), .5))); line = g.f('MULTIPLY', g.step(f, .25, .9), g.step(f, 1.0, .93))
    line = g.f('MULTIPLY', line, g.step(g.noise(P, (.9, 9, 9), 2), .3, .62, (.45, 1))); kr = g.f('PINGPONG', g.f('ADD', g.f('MULTIPLY', kd, 2.6), w1), .5)
    fine, mid = g.noise(P, (9, 620, 620), 2), g.noise(P, (2.2, 130, 130), 4, .65); blot = g.noise(P, (1.1, 5, 5), 4); crack = g.step(g.noise(P, (1.5, 105, 105), 2, .4), .70, .76); crack = g.f('MULTIPLY', crack, checks)
    c = g.mix(g.f('MULTIPLY', line, .85), early, late); c = g.mix(1, c, g.mix(mid, (.62, .60, .58), (1.32, 1.34, 1.36)), 'MULTIPLY'); c = g.mix(1, c, g.mix(fine, (.80, .79, .78), (1.18, 1.18, 1.18)), 'MULTIPLY')
    c = g.mix(1, c, g.mix(g.step(blot, .3, .7), (.72, .68, .64), (1.16, 1.15, 1.13)), 'MULTIPLY')
    kc = g.mix(g.step(kr, .08, .42), tuple(v * .28 for v in late), tuple(v * 1.0 for v in late)); c = g.mix(knot, c, kc); c = g.mix(g.f('MULTIPLY', rim, .75), c, tuple(v * .16 for v in late))
    hs = g.new('HueSaturation'); g.put(hs.inputs['Color'], c); g.put(hs.inputs['Value'], g.f('ADD', 1 - vary / 2, g.f('MULTIPLY', me, vary))); g.put(hs.inputs['Hue'], g.f('ADD', .4975, g.f('MULTIPLY', g.f('FRACT', g.f('MULTIPLY', me, 7.3)), .003))); g.put(hs.inputs['Saturation'], g.f('ADD', .80, g.f('MULTIPLY', g.f('FRACT', g.f('MULTIPLY', me, 3.7)), .14))); c = hs.outputs[0]
    c = g.mix(crack, c, (.012, .007, .004)); h = g.f('ADD', g.f('ADD', g.f('MULTIPLY', line, .55), g.f('MULTIPLY', mid, .55)), g.f('SUBTRACT', g.f('MULTIPLY', fine, .3), g.f('MULTIPLY', crack, 2.2))); h = g.f('SUBTRACT', h, g.f('MULTIPLY', rim, .8)); ro = g.f('ADD', rough - .1, g.f('MULTIPLY', mid, .25))
    e = g.f('MULTIPLY', g.step(g.edge(.007), .015, .16), g.step(g.noise(P, (14, 40, 40), 4), .36, .6)) if wear or paint else 0
    if wear: c = g.mix(g.f('MULTIPLY', e, wear), c, pale)
    if paint:
        gone = g.step(g.f('ADD', g.noise(P, (7, 34, 34), 5, .62), g.f('ADD', g.f('MULTIPLY', e, .45), g.f('MULTIPLY', crack, .3))), .74 - chip * .16, .755 - chip * .16)
        pc = g.mix(1, paint, g.mix(g.noise(P, (3, 60, 60), 3), (.84, .83, .80), (1.08, 1.08, 1.08)), 'MULTIPLY'); c = g.mix(gone, pc, c); h = g.f('ADD', g.f('MULTIPLY', h, .35), g.f('MULTIPLY', g.f('SUBTRACT', 1, gone), .9)); ro = g.f('ADD', g.f('MULTIPLY', gone, .3), rough - .12)
    if dirt: c = g.mix(g.f('MULTIPLY', g.step(g.tuck(.09), .3, .95), dirt), c, g.mix(1, c, (.20, .15, .11), 'MULTIPLY'))
    if grime: c = g.mix(g.f('MULTIPLY', g.step(g.noise(P, (2.5, 9, 9), 6, .7), .56, .74), grime), c, g.mix(1, c, (.34, .28, .22), 'MULTIPLY'))
    g.bump(h, .0011 * relief, .8); return g.end(Base_Color=c, Roughness=ro)
W_WALL = wood('wall', (.158, .105, .066), (.074, .044, .026), 230, .35, .85, .74, .8, (.34, .25, .17), .34)
W_BEAM = wood('beam', (.150, .080, .040), (.055, .025, .012), 130, .5, .8, .7, 1, (.34, .21, .115), .2)
W_BENCH = wood('bench', (.36, .195, .088), (.170, .076, .031), 220, .75, .7, .46, .7, (.60, .40, .22), .26, grime=.75)
W_DARK = wood('dark', (.085, .042, .022), (.030, .013, .007), 170, .5, .6, .6, .6, (.22, .12, .06), .3)
W_NEW = wood('new', (.66, .44, .235), (.43, .235, .098), 210, .25, .5, .6, .12, (.75, .56, .36), .16, grime=.08, relief=.6)
W_OLD = wood('old', (.40, .27, .155), (.19, .105, .05), 180, .7, .8, .68, .8, (.62, .47, .31), .3, grime=.6)
W_FRAME = wood('frame', (.40, .27, .155), (.19, .105, .05), 180, 0, .75, .5, .9, paint=(.66, .60, .46), chip=.42, grime=.4)
W_NUC = [wood(f'nuc{i}', (.44, .29, .165), (.22, .12, .055), 180, 0, .7, .52, .6, paint=c, chip=.36, grime=.3) for i, c in enumerate([(.20, .33, .30), (.62, .43, .13), (.46, .17, .10)])]
def metal(name, col, dull, rough=.34, spots=.3, scale=1, bump=.0004):
    g = G(mat(name, Metallic=1.0)); P = g.v('ADD', g.co, g.vec(g.f('MULTIPLY', g.new('ObjectInfo').outputs['Random'], 9), 0, 0)); a = g.noise(P, (14 * scale,) * 3, 6, .68); s_ = g.noise(P, (30, 30, 500), 3); d = g.f('MAXIMUM', g.f('MULTIPLY', g.step(a, .46, .66), spots), g.f('MULTIPLY', g.step(g.tuck(.04), .35, .9), .85))
    c = g.mix(d, col, dull); g.bump(g.f('ADD', g.noise(P, (22, 22, 22), 2), g.f('MULTIPLY', s_, .12)), bump * 4, .5)
    return g.end(Base_Color=c, Roughness=g.f('ADD', g.f('ADD', rough - .08, g.f('MULTIPLY', d, .3)), g.f('MULTIPLY', s_, .16)), Metallic=g.f('SUBTRACT', .82, g.f('MULTIPLY', d, .4)))
TIN = metal('tin', (.66, .66, .64), (.36, .35, .33)); BRASS = metal('brass', (.78, .52, .20), (.23, .125, .045), .27, .45); IRON = metal('iron', (.13, .125, .12), (.12, .052, .024), .48, .6); STEEL = metal('steel', (.52, .52, .51), (.20, .125, .08), .3, .45, 2); COPPER = metal('copper', (.74, .33, .18), (.20, .09, .05), .3, .5)
def plain(name, col, rough=.6, var=.12, scale=9, bump=0, **kw):   # paint, card, leather: 1 colour, never quite even
    g = G(mat(name, **kw)); n = g.noise(g.co, (scale,) * 3, 6, .65); lo, hi = tuple(v * (1 - var * 1.6) for v in col), tuple(min(1, v * (1 + var)) for v in col); c = g.mix(g.step(n, .3, .7), lo, hi); c = g.mix(g.f('MULTIPLY', g.step(g.tuck(.05), .35, .95), .6), c, tuple(v * .3 for v in col))
    if bump: g.bump(g.noise(g.co, (scale * 14,) * 3, 5, .7), bump, .6)
    return g.end(Base_Color=c, Roughness=g.f('ADD', rough - .08, g.f('MULTIPLY', n, .16)))
def enamel(name, col, chip=.5, inside=None):   # glossy, with the odd knock down to black iron
    g = G(mat(name, Coat_Weight=.5, Coat_Roughness=.08)); n = g.noise(g.co, (26, 26, 26), 4, .6); k = g.step(g.f('ADD', n, g.f('MULTIPLY', g.step(g.edge(.004), .02, .2), .16 * chip)), .70, .715); c = g.mix(k, g.mix(g.f('MULTIPLY', g.step(g.tuck(.05), .3, .9), .6), g.mix(g.noise(g.co, (5, 5, 5)), tuple(v * .88 for v in col), col), tuple(v * .35 for v in col)), (.020, .013, .010)); return g.end(Base_Color=c, Roughness=g.f('ADD', .24, g.f('MULTIPLY', k, .5)))
def cloth(name, col, weave=420, folds=0, sheen=.25):
    g = G(mat(name, Roughness=.95, Sheen_Weight=sheen)); x, y, z = g.xyz(g.co)[:3]; th = g.f('MULTIPLY', g.f('ADD', g.f('SINE', g.f('MULTIPLY', x, weave * 6.283)), g.f('SINE', g.f('MULTIPLY', z, weave * 6.283))), .25); n = g.noise(g.co, (7, 7, 7), 6, .62)
    c = g.mix(g.step(n, .34, .7), tuple(v * .80 for v in col), col); c = g.mix(g.f('MULTIPLY', g.step(g.noise(g.co, (3, 3, 3), 5, .7), .58, .74), .35), c, (.42, .28, .13)); c = g.mix(g.f('MULTIPLY', g.step(g.tuck(.05), .3, .95), .55), c, tuple(v * .34 for v in col))
    g.bump(g.f('ADD', th, g.f('ADD', g.f('MULTIPLY', g.noise(g.co, (260, 260, 40), 3), .5), g.f('MULTIPLY', g.noise(g.co, (30, 30, 30), 4), folds))), .0009, .7); return g.end(Base_Color=c)
COTTON = cloth('cotton', (.74, .67, .53), 380, 1.5); LINEN = cloth('linen', (.66, .56, .40), 300, 1.2); LEATHER = plain('leather', (.17, .075, .032), .5, .3, 18, .0006); TWINE = plain('twine', (.52, .36, .185), .95, .25, 160, .0006); CARD = plain('card', (.46, .32, .19), .9, .1, 12, .0002)
WAX = plain('wax', (.80, .50, .13), .42, .14, 16, .0005, Subsurface_Weight=.35, Subsurface_Scale=.012); PROP = plain('propolis', (.16, .058, .014), .3, .4, 60, .0004, Coat_Weight=.4); BLACK = mat('black', Base_Color=(.004, .003, .002), Roughness=1); GREEN = enamel('green', (.030, .085, .060)); CREAM = enamel('cream', (.80, .74, .60)); BLUE = plain('blue', (.03, .07, .20), .3)
def straw(name, turn, col=(.68, .47, .20)):   # coiled and stitched: the coils are the shape, this is the strands
    g = G(mat(name)); x, y, z = g.xyz(g.co)[:3]; a = g.f('ARCTAN2', y, x); s_ = g.noise(g.vec(g.f('MULTIPLY', a, turn), g.f('MULTIPLY', z, 700), g.f('MULTIPLY', g.f('SQRT', g.f('ADD', g.f('MULTIPLY', x, x), g.f('MULTIPLY', y, y))), 700)), (1, 1, 1), 3, .6)
    c = g.mix(g.step(s_, .3, .7), tuple(v * .42 for v in col), tuple(v * 1.12 for v in col)); c = g.mix(g.f('MULTIPLY', g.step(g.tuck(.018), .3, .9), .8), c, tuple(v * .18 for v in col)); g.bump(s_, .0012, .9); return g.end(Base_Color=c, Roughness=.75)
HAT, SKEP = straw('hat', 26, (.74, .54, .27)), straw('skep', 14, (.62, .41, .16))
def picture(name, path, rough=.88, through=0):
    g = G(mat(name, Roughness=rough)); im = g.new('TexImage'); im.image = bpy.data.images.load(path); c = im.outputs[0]; g.bump(g.noise(g.co, (90, 90, 90), 6, .7), .0005, .5); g.end(Base_Color=c); return g.m

# ---- shapes ----
def mesh(name, vs, fs, m, uv=None, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); me.polygons.foreach_set('use_smooth', [smooth] * len(fs))
    if uv:
        l = me.uv_layers.new()
        for i, lo in enumerate(me.loops): l.data[i].uv = uv[lo.vertex_index]
    me.update(); me.materials.append(m); o = bpy.data.objects.new(name, me); coll.objects.link(o); return o
def block(l, w, t, m, r=.004, wob=0, knots=None):   # a piece l long (x), w wide (y) and t thick (z), every edge rounded, and knocked about by `wob`
    r = min(r, t * .45, w * .45); N = 3; sd = rnd.random() * 90
    def ring(ins):
        o = []; rr = max(r - ins, r * .12)
        for cx, cy_, a0 in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)):
            q = [(cx * (w / 2 - r) + math.cos((a0 + i / N) * pi / 2) * rr, cy_ * (t / 2 - r) + math.sin((a0 + i / N) * pi / 2) * rr) for i in range(N + 1)]; k = min(.6 * r, .001 + .2 * r)
            a, b = (a0 * pi / 2), ((a0 + 1) * pi / 2); o += [(q[0][0] + math.sin(a) * k, q[0][1] - math.cos(a) * k), *q, (q[-1][0] - math.sin(b) * k, q[-1][1] + math.cos(b) * k)]
        return o
    xs = [(-l / 2 + r * (1 - math.sin(i / N * pi / 2)), r * (1 - math.cos(i / N * pi / 2))) for i in range(N, 0, -1)]; xs = [(-l / 2 + r * (1 - math.sin(a * pi / 2)), r * (1 - math.cos(a * pi / 2))) for a in (1, .66, .33, 0)]; n = max(1, int(l / .012)) if wob else 1
    st = xs + [(-l / 2 + r + (l - 2 * r) * i / (n + 1) if n > 1 else -l / 2 + r * 1.6 + (l - 3.2 * r) * i, 0) for i in (range(1, n + 1) if n > 1 else (0, 1))] + [(-x, i) for x, i in reversed(xs)]
    vs, fs = [], []; c = len(ring(0))
    for x, ins in st:
        for j, (y, z) in enumerate(ring(ins)):
            if wob:
                q = V((x * 5 + sd, y * 5, z * 5)); d = NZ.noise(q); cor = j % (N + 3) not in (0, N + 2); dent = max(0, NZ.noise(V((x * 26 + sd, y * 14, z * 14))) - .22) * wob * 3.2 + max(0, NZ.noise(V((x * 90, sd, y * 40))) - .3) * wob * 1.4 if cor else 0
                y += d * wob - math.copysign(dent, y); z += NZ.noise(q + V((40, 0, 0))) * wob * .6 - math.copysign(dent * .8, z)
            vs.append((x, y, z))
    for i in range(len(st) - 1): fs += [(i * c + j, i * c + (j + 1) % c, (i + 1) * c + (j + 1) % c, (i + 1) * c + j) for j in range(c)]
    fs += [tuple(reversed(range(c))), tuple(range((len(st) - 1) * c, len(st) * c))]; o = mesh('b', vs, fs, m); o.data.polygons[-1].use_smooth = o.data.polygons[-2].use_smooth = False
    o['heart'] = (rnd.uniform(-.55, .55) * w, -rnd.choice((.02, .035, .06, .10)) - t / 2, rnd.uniform(-.03, .03)); kn = knots if knots is not None else (sum(rnd.random() < l / 1.3 for _ in range(3)) if w > .05 else 0)
    for i in range(3): o[f'k{i + 1}'] = (rnd.uniform(-.46, .46) * l, rnd.uniform(-.40, .40) * w, rnd.uniform(.006, .015) * min(1, w / .12) if i < kn else 0.0) if i < kn else (50.0, 50.0, .0001)
    return o
AX = {'x': V((1, 0, 0)), 'y': V((0, 1, 0)), 'z': V((0, 0, 1))}
def box(x, y, z, a, b, c, m, r=.004, rot=(0, 0, 0), grain=None, wob=0, knots=None):   # the same, by where it is and how big in the room. The grain goes the long way
    s_ = {'x': a, 'y': b, 'z': c}; k = grain or max(s_, key=s_.get); rest = [q for q in 'xyz' if q != k]; th = min(rest, key=s_.get); wd = [q for q in rest if q != th][0]; o = block(s_[k], s_[wd], s_[th], m, r, wob, knots)
    X, Z = AX[k], AX[th] * (-1 if th == 'y' else 1); Y = Z.cross(X); o.matrix_world = Matrix.Translation(V((x, y, z))) @ (Matrix.Rotation(rot[2], 4, 'Z') @ Matrix.Rotation(rot[1], 4, 'Y') @ Matrix.Rotation(rot[0], 4, 'X')) @ Matrix((X, Y, Z)).transposed().to_4x4(); return o
def smooth(pts, steps=6):
    out = []
    for i in range(len(pts) - 1):
        a, b, c, d = pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(len(pts) - 1, i + 2)]
        for s in range(steps): t = s / steps; out.append(tuple(.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3) for k in range(len(b))))
    return out + [pts[-1]]
def lathe(prof, m, n=96, f=None, at=(0, 0, 0)):   # f(r, z, angle, how far along) can push it about
    vs, fs, s = [], [], 0
    for i, (r, z) in enumerate(prof):
        if i: s += math.hypot(r - prof[i - 1][0], z - prof[i - 1][1])
        for j in range(n): a = j / n * math.tau; q, w = f(r, z, a, s) if f else (r, z); vs.append((math.cos(a) * q, math.sin(a) * q, w))
    for k in range(len(prof) - 1): fs += [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for i in range(n)]
    o = mesh('l', vs, fs, m); o.location = at; return o
def can(r, h, bev=.002): return [(0, 0), (r - bev * 1.5, 0), (r - bev, 0), (r - bev * .3, bev * .3), (r, bev), (r, bev * 1.6), (r, h - bev * 1.6), (r, h - bev), (r - bev * .3, h - bev * .3), (r - bev, h), (r - bev * 1.5, h), (0, h)]
def cyl(x, y, z, r, h, m, rot=(0, 0, 0), n=48, r2=None, bev=.002):
    p = [(a, b - h / 2) for a, b in can(r, h, min(bev, r * .3, h * .3))]; p = p if r2 is None else [(a * (1 + (r2 / r - 1) * (b / h + .5)), b) for a, b in p]; o = lathe(p, m, n); o.rotation_euler = rot; o.location = (x, y, z); return o
def tube(pts, r, m, res=10, flat=0):
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 4; s = c.splines.new('NURBS'); s.points.add(len(pts) - 1); s.use_endpoint_u = True; s.order_u = min(4, len(pts)); s.resolution_u = res; c.use_fill_caps = True
    for p, q in zip(s.points, pts): p.co = (*q[:3], 1); p.radius = q[3] if len(q) > 3 else 1
    o = bpy.data.objects.new('c', c); coll.objects.link(o); c.materials.append(m); return o
def ball(x, y, z, r, m, s=(1, 1, 1), lump=0):
    n, k, sd = 28, 16, rnd.random() * 50; o = lathe([(math.sin(i / k * pi) * r, -math.cos(i / k * pi) * r) for i in range(k + 1)], m, n)
    if lump:
        for v in o.data.vertices: v.co *= 1 + lump * NZ.noise(v.co / r * 1.3 + V((sd, 0, 0)))
    o.scale = s; o.location = (x, y, z); return o
def surf(w, h, m, f, n=40, k=40, crop=(0, 0, 1, 1)):   # a sheet of paper, w by h, lifted by f(across, up)
    vs, fs, uv = [], [], []; a, b, c, d = crop
    for j in range(k + 1):
        for i in range(n + 1): u, v = i / n, j / k; q = f(u, v); vs.append(((u - .5) * w, (v - .5) * h, q) if not isinstance(q, tuple) else q); uv.append((a + (c - a) * u, 1 - (d + (b - d) * v)))
    for j in range(k): fs += [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for i in range(n)]
    return mesh('s', vs, fs, m, uv)
class made:   # moves everything made inside it, together
    def __init__(s, M): s.M = M
    def __enter__(s): s.was = set(coll.objects); s.all = []; return s
    def __exit__(s, *_):
        bpy.context.view_layer.update(); s.all = [o for o in coll.objects if o not in s.was]
        for o in s.all: o.matrix_world = s.M @ o.matrix_world
def T(x, y, z, turn=0, tip=0, roll=0): return Matrix.Translation(V((x, y, z))) @ Matrix.Rotation(turn, 4, 'Z') @ Matrix.Rotation(tip, 4, 'X') @ Matrix.Rotation(roll, 4, 'Y')

# ---- taking the pictures ----
K = float(arg.get('k', 1)); WHERE = {}
R = sc.render; R.film_transparent = True; R.resolution_percentage = 100; R.filter_size = 1.2; R.image_settings.file_format = 'PNG'; R.image_settings.color_mode = 'RGBA'; R.use_persistent_data = True
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
want = lambda *n: not ONLY or any(q in ONLY for q in n)
def fresh(seed, ev=.55, air=(.030, .024, .020), k=1):   # an empty room, with its own dice, so 1 picture alone comes out as it does with the rest
    for o in list(coll.objects): bpy.data.objects.remove(o)
    rnd.seed(seed); sc.view_settings.exposure = ev; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = (*air, 1); b.inputs[1].default_value = k
    cam = bpy.data.cameras.new('cam'); o = bpy.data.objects.new('cam', cam); coll.objects.link(o); sc.camera = o; cam.clip_start = .02; cam.clip_end = 60; return o
def lamp(kind, loc, look, power, col, size=1, sy=None):
    l = bpy.data.lights.new('l', kind); l.energy = power; l.color = col; o = bpy.data.objects.new('l', l); coll.objects.link(o); o.location = loc; o.rotation_euler = (V(look) - V(loc)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False
    if kind == 'AREA': l.size = size; l.shape = 'RECTANGLE'; l.size_y = sy or size; o.visible_glossy = False
    if kind == 'SUN': l.angle = size
    if kind == 'POINT': l.shadow_soft_size = size
    return o
def seen(obs):   # only these are in the picture, but the rest still cast their shadows on them
    for o in coll.objects:
        if o.type in ('MESH', 'CURVE'): o.visible_camera = o in obs
def things(): return {o for o in coll.objects if o.type in ('MESH', 'CURVE')}
def take(name, wide, w, h):   # wide: how many pixels across. w, h: how big what it shows is, in metres
    R.resolution_x, R.resolution_y = round(wide * K), round(wide * K * h / w); R.filepath = f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True); WHERE[name] = {'size': [round(w, 5), round(h, 5)], 'wide': wide}; print('shot', name, flush=True)
def flat(name, xa, xb, za, zb, wide):   # square on, from the front, with no perspective
    co = sc.camera; cam = co.data; cam.type = 'ORTHO'; cam.sensor_fit = 'HORIZONTAL'; cam.ortho_scale = xb - xa; cam.shift_x = cam.shift_y = 0; co.matrix_world = Matrix.Translation(V(((xa + xb) / 2, -9, (za + zb) / 2))) @ Matrix.Rotation(pi / 2, 4, 'X'); take(name, wide, xb - xa, zb - za)
def stood(name, xa, xb, za, zb, wide, eye, far):   # standing `far` back from the wall with your eyes at `eye`. The wall itself is square on
    co = sc.camera; cam = co.data; cam.type = 'PERSP'; cam.sensor_fit = 'HORIZONTAL'; cam.sensor_width = 36; w = xb - xa; cam.lens = 36 * far / w; cam.shift_x = (xa + xb) / 2 / w; cam.shift_y = ((za + zb) / 2 - eye) / w; co.matrix_world = Matrix.Translation(V((0, -far, eye))) @ Matrix.Rotation(pi / 2, 4, 'X'); take(name, wide, w, zb - za)
def spot(name, **kw):   # where something is on a picture, 0 to 1 across and down: a point, or left, top, width, height
    WHERE[name].setdefault('spots', {}).update({k: [round(c, 5) for c in v] for k, v in kw.items()})
def on(name, p): from bpy_extras.object_utils import world_to_camera_view as f; q = f(sc, sc.camera, V(p)); return (q.x, 1 - q.y)
def round_(name, *ps): q = [on(name, p) for p in ps]; xs, ys = zip(*q); return (min(xs), min(ys), max(xs) - min(xs), max(ys) - min(ys))

# ---- more to make things of ----
def damp(m, hi=.55, col=(.42, .44, .30)):   # darker and greener towards the ground, where the rain splashes up, and streaked down from the top
    g = G(m); l = g.b.inputs['Base Color'].links[0].from_socket; P = g.new('NewGeometry').outputs['Position']; z = g.xyz(P)[2]; n = g.noise(P, (3, 3, 2), 5); k = g.step(g.f('ADD', z, g.f('MULTIPLY', g.f('SUBTRACT', n, .5), .5)), hi, -.05); s = g.step(g.noise(P, (9, 9, .7), 5, .6), .48, .74)
    c = g.mix(g.f('MULTIPLY', s, .45), l, g.mix(1, l, (.50, .47, .45), 'MULTIPLY')); return g.end(Base_Color=g.mix(g.f('MULTIPLY', k, .85), c, g.mix(1, c, col, 'MULTIPLY')))
W_SIDE = damp(wood('side', (.215, .165, .118), (.092, .066, .046), 210, .6, .95, .82, 1.3, (.42, .355, .275), .5, grime=.8))
W_POST = damp(wood('post', (.20, .135, .085), (.080, .048, .028), 150, .7, .9, .75, 1.2, (.42, .32, .22), .2, grime=.7), .4)
W_DOOR = wood('door', (.36, .25, .15), (.17, .10, .052), 170, 0, .8, .56, .9, paint=(.060, .135, .112), chip=.60, grime=.5, vary=.3)
W_DOOR = damp(W_DOOR, .42, (.50, .48, .36))
W_IN = wood('inner', (.36, .25, .15), (.17, .10, .052), 200, 0, .8, .7, .7, paint=(.10, .22, .15), chip=.45, grime=.5); W_LEDGE = wood('ledge', (.36, .25, .15), (.17, .10, .052), 180, 0, .8, .7, .7, paint=(.055, .13, .085), chip=.5, grime=.5)   # the same greens as in models/shed.py
W_BOX = wood('nucbox', (.46, .31, .18), (.23, .13, .06), 180, 0, .75, .52, .7, paint=(.50, .565, .52), chip=.50, grime=.55, vary=.1)
RUST = metal('rust', (.14, .115, .10), (.17, .062, .024), .55, .75, 1.6)
def leafy(name, a, b, through=.35, rough=.55):   # each leaf its own green, and the light comes through it
    g = G(mat(name, Roughness=rough)); at = g.new('Attribute', attribute_name='Color'); c = g.mix(g.xyz(at.outputs['Vector'])[0], a, b); c = g.mix(1, c, g.mix(g.xyz(at.outputs['Vector'])[1], (.45, .42, .40), (1, 1, 1)), 'MULTIPLY'); d = g.new('BsdfTranslucent'); g.put(d.inputs[0], g.mix(1, c, (1.25, 1.35, .7), 'MULTIPLY')); g.end(Base_Color=c); mx = g.new('MixShader'); mx.inputs[0].default_value = through; g.t.links.new(g.b.outputs[0], mx.inputs[1]); g.t.links.new(d.outputs[0], mx.inputs[2]); g.t.links.new(mx.outputs[0], g.t.nodes['Material Output'].inputs[0]); return g.m
GRASS, LEAF = leafy('grass', (.085, .150, .032), (.26, .32, .085)), leafy('leaf', (.045, .095, .028), (.16, .235, .070))
petal = lambda n, a, b: leafy(n, a, b, .3, .7)
class Many:   # thousands of small things as 1 mesh, each corner with its shade (0 to 1) and how far up it is
    def __init__(s): s.v, s.f, s.c = [], [], []
    def add(s, vs, fs, tone, ups): n = len(s.v); s.v += [tuple(p) for p in vs]; s.f += [tuple(n + i for i in f) for f in fs]; s.c += [(tone, u, 0, 1) for u in ups]
    def end(s, name, m): o = mesh(name, s.v, s.f, m); a = o.data.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', [q for c in s.c for q in c]); return o
def blade(M, p, h, w, lean, turn, tone, n=4):   # a blade of grass, bending over
    d = V((math.cos(turn), math.sin(turn), 0)); sd = V((-d.y, d.x, 0)); sd = (sd + V((.6 if sd.x > 0 else -.6, 0, 0))).normalized(); vs, up = [], []
    for i in range(n + 1): t = i / n; q = V(p) + V((0, 0, h * (t - .22 * lean * t * t))) + d * h * lean * t * t; k = w * (1 - t ** 1.7) * .5; vs += [q - sd * k, q + sd * k]; up += [t, t]
    M.add(vs, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)], tone, up)
def leaf(M, p, d, out, L, W_, tone, fold=.25):   # a leaf, creased down the middle
    d = d.normalized(); s = d.cross(out).normalized(); u = s.cross(d); pts = [(0, 0), (.18, .62), (.45, 1), (.75, .66), (1, 0)]; vs, up = [], []
    for t, k in pts: c = V(p) + d * L * t - u * L * .22 * t * t; vs += [c - s * W_ * k * .5 + u * W_ * k * fold, c, c + s * W_ * k * .5 + u * W_ * k * fold]; up += [.75 + .25 * t] * 3
    M.add(vs, [(3 * i + j, 3 * i + j + 1, 3 * i + j + 4, 3 * i + j + 3) for i in range(4) for j in (0, 1)], tone, up)
def bloom(M, C, p, d, r, n, tone, cup=.3, wide=.9, rows=1):   # petals round a middle. C: the mesh the middle goes in
    d = d.normalized(); a = d.orthogonal().normalized(); b = d.cross(a)
    for k in range(n * rows):
        t = k / n * math.tau + (k // n) * .4 + rnd.uniform(-.12, .12); q = a * math.cos(t) + b * math.sin(t); cu = cup + .35 * (k // n) + rnd.uniform(-.1, .1); L = r * rnd.uniform(.88, 1.08) * (1 - .22 * (k // n)); s = d.cross(q); w = L * wide * math.tau / n * .62; go = (q * math.cos(cu) + d * math.sin(cu)); vs = []
        for t2, k2 in ((.08, .25), (.45, .8), (.8, 1), (1, .55)): c = V(p) + go * L * t2 - d * L * .12 * t2 * t2; vs += [c - s * w * k2 * .5, c + d * L * .03, c + s * w * k2 * .5]
        M.add(vs, [(3 * i + j, 3 * i + j + 1, 3 * i + j + 4, 3 * i + j + 3) for i in range(3) for j in (0, 1)], min(1, max(0, tone + rnd.uniform(-.2, .2))), [.8, .8, .8, .9, .9, .9, 1, 1, 1, 1, 1, 1])
    if C is not None:
        vs = [V(p) + (a * math.cos(i / 8 * math.tau) + b * math.sin(i / 8 * math.tau)) * r * .24 for i in range(8)] + [V(p) + d * r * .16]; C.add(vs, [(i, (i + 1) % 8, 8) for i in range(8)], rnd.random(), [.7] * 8 + [1])
GROUND = G(mat('ground', Roughness=.95)); GROUND.bump(GROUND.noise(GROUND.co, (30, 30, 30), 8, .7), .02, .8); GROUND.end(Base_Color=GROUND.mix(GROUND.step(GROUND.noise(GROUND.co, (5, 5, 5), 6), .35, .7), (.060, .042, .022), (.17, .125, .070))); GROUND = GROUND.m
def stone(name, a, b):   # worn, with lichen on it
    g = G(mat(name)); n = g.noise(g.co, (6, 6, 6), 8, .65); f = g.noise(g.co, (160, 160, 160), 4, .7); c = g.mix(g.step(n, .3, .7), a, b); c = g.mix(1, c, g.mix(f, (.68, .68, .68), (1.3, 1.3, 1.3)), 'MULTIPLY'); li = g.step(g.noise(g.co, (13, 13, 13), 5, .6), .58, .63); c = g.mix(g.f('MULTIPLY', li, .6), c, (.50, .47, .30)); mo = g.f('MULTIPLY', g.step(g.tuck(.10), .25, .8), g.step(g.noise(g.co, (20, 20, 20), 4), .35, .6)); c = g.mix(mo, c, (.075, .095, .026)); g.bump(g.f('ADD', n, g.f('MULTIPLY', f, .25)), .012, .8); return g.end(Base_Color=c, Roughness=.86)
STONE = stone('step', (.115, .102, .084), (.25, .225, .185))

# ---- the hut from outside: you're at -y, the wall's at 0, and the doorway's in the middle with its foot at 0 ----
DW, DH = .85, 1.95; EYE = 1.6
def slope(x, y): d = max(0, -y - .02); return -.035 - .30 * d - .05 * d * d + .018 * NZ.noise(V((x * 2.1, y * 2.1, 4))) + .012 * NZ.noise(V((x * 7, y * 7, 1)))   # the ground falls away from the hut, so you see it from the front
def strap(x, z, l, m=RUST):   # half a T-hinge, long and going thin
    pr = smooth([(0, .024), (.03, .023), (l * .5, .016), (l * .86, .011), (l * .93, .019), (l * .97, .017), (l, .004)], 7); vs = []; y = 0
    for a, w in pr: vs += [(x + a, y, z - w), (x + a, y - .0055, z - w + .002), (x + a, y - .0055, z + w - .002), (x + a, y, z + w)]
    n = len(pr); o = mesh('hinge', vs, [(4 * i + j, 4 * i + j + 1, 4 * i + 5 + j, 4 * i + 4 + j) for i in range(n - 1) for j in range(3)] + [(4 * n - 4, 4 * n - 3, 4 * n - 2, 4 * n - 1)], m); b = o.modifiers.new('b', 'BEVEL'); b.width = .0012; b.segments = 2
    for i, t in enumerate((.10, .36, .62, .93)): ball(x + l * t, -.0058, z + (.007 if i % 2 else -.007) * (t < .9), .0062, m, (1, .55, 1))
    cyl(x - .012, -.004, z, .0095, .070, m, n=24); [cyl(x - .012, -.004, z + s * .040, .0105, .014, m, n=24) for s in (-1, 1)]
    return y
def door_leaf(inside=False):   # a stable door: 2 halves. Its hinges are on the left from outside
    x0, x1 = -DW / 2 + .004, DW / 2 - .004; SPLIT = 1.045; n = 6; w = (x1 - x0) / n; M = W_IN if inside else W_DOOR
    for za, zb in ((.012, SPLIT - .004), (SPLIT + .004, DH - .006)):
        for i in range(n):
            v = rnd.uniform(-.0012, .0012); cx = x0 + w * (i + .5); box(cx, v + .012, (za + zb) / 2 + rnd.uniform(-.001, .001), w - .0035, .024, zb - za, M, .0042, wob=.0005, knots=rnd.choice((0, 1, 1, 2)))
            if not inside:
                for z in (za + .13, zb - .14): [cyl(cx + s * w * .27 + rnd.uniform(-.004, .004), v - .0008, z + rnd.uniform(-.006, .006), .0042, .0025, RUST, (pi / 2, 0, 0), 12, bev=.0010) for s in (-1, 1)]
    box(0, .030, DH / 2, DW, .004, DH, BLACK, .0004, knots=0)   # so there's no daylight between the planks
    return x0, x1, SPLIT
def outside_door():
    x0, x1, S = door_leaf()
    box(0, -.010, S + .016, x1 - x0, .024, .034, W_DOOR, .006, wob=.0006, knots=0)   # keeps the rain out of the split
    for z in (.20, S - .16, S + .17, DH - .19):
        with made(T(0, -.0005, 0)): strap(x0 + .014, z, .50)
    # the latch: a plate with a handle to pull and a place for your thumb, and the bolt that holds the halves together
    LX, LZ = x1 - .072, .90
    with made(T(LX, -.001, LZ)):
        pl = smooth([(-.115, .004), (-.108, .017), (-.092, .021), (-.074, .012), (-.05, .013), (.045, .013), (.066, .012), (.086, .022), (.106, .018), (.116, .004)], 6); vs = []
        for z, w in pl: vs += [(-w, 0, z), (-w + .0015, -.0045, z), (w - .0015, -.0045, z), (w, 0, z)]
        n = len(pl); mesh('plate', vs, [(4 * i + j, 4 * i + 4 + j, 4 * i + 5 + j, 4 * i + 1 + j) for i in range(n - 1) for j in range(3)], IRON)
        tube([(0, -.004, .058, .8), (0, -.026, .060, 1), (0, -.048, .036, 1.25), (0, -.052, 0, 1.45), (0, -.046, -.040, 1.2), (0, -.024, -.066, 1), (0, -.004, -.066, .8)], .0062, IRON)
        with made(T(0, -.020, .084, 0, .32)): ball(0, 0, 0, .017, IRON, (1, 1.25, .22))
        [ball(0, -.0055, z, .0045, RUST, (1, .6, 1)) for z in (-.093, .100)]
    with made(T(x1 - .060, -.004, S + .135)):
        cyl(0, -.010, 0, .0068, .17, IRON, n=24); [box(0, -.006, z, .040, .014, .016, RUST, .003, knots=0) for z in (-.055, .055)]; tube([(0, -.012, .012), (.004, -.030, .012), (.012, -.036, -.004), (.014, -.036, -.024)], .0052, IRON)
def lantern(M, lit=0):   # a hurricane lamp, .30 tall, hanging by its handle
    GL = G(mat('globe', Roughness=.06, Coat_Weight=1.0)); d = GL.noise(GL.co, (18, 18, 18), 5, .7); GL.end(Base_Color=GL.mix(d, (.50, .45, .33), (.84, .80, .66)), Alpha=GL.step(d, .25, .8, (.28, .70))); GL = GL.m; P_ = plain('lamp-paint', (.30, .050, .022), .42, .3, 24, .0006, Coat_Weight=.25)
    with made(M):
        lathe(smooth([(0, 0), (.058, 0), (.063, .004), (.064, .012), (.064, .036), (.058, .048), (.034, .056), (.024, .060), (.024, .070)], 6), P_, 72); lathe(smooth([(.030, .068), (.042, .084), (.052, .108), (.048, .136), (.034, .160), (.031, .166)], 7), GL, 72)
        lathe(smooth([(.034, .166), (.040, .170), (.040, .178), (.030, .188), (.028, .206), (.036, .212), (.036, .218), (.020, .230), (0, .232)], 6), P_, 72); cyl(0, 0, .085, .009, .028, BRASS); cyl(.066, 0, .028, .009, .012, BRASS, (0, pi / 2, 0), 24)
        for s in (-1, 1): tube([(s * .056, 0, .040), (s * .078, 0, .062), (s * .080, 0, .12), (s * .074, 0, .176), (s * .052, 0, .196), (s * .034, 0, .198)], .0050, P_)
        for z, r in ((.100, .0575), (.128, .0565)): lathe([(r + math.cos(a) * .0014, z + math.sin(a) * .0014) for a in [i / 6 * math.tau for i in range(7)]], TIN, 60)
        tube([(-.076, 0, .165), (-.080, 0, .22), (-.050, 0, .282), (0, 0, .302), (.050, 0, .282), (.080, 0, .22), (.076, 0, .165)], .0019, TIN)
        ball(0, 0, .108, .007, FLAME, (1, 1, 2.2)) if lit else None
FLAME = mat('flame'); b_ = FLAME.node_tree.nodes['Principled BSDF']; b_.inputs['Emission Color'].default_value = (1, .55, .18, 1); b_.inputs['Emission Strength'].default_value = 30
ZB, ZT, SIDE, WIDE = -.38, 2.42, 1.0, 2.6   # how much is in the picture, up and down, and out to each side: on a phone, and on a laptop. The door's 70% of the height
def front_wall():
    PW = .092   # the doorway's posts, and boards lapped over each other up to them
    z, i = -.06, 0
    while z < 2.9:
        h = .152; e = .126; zc = z + h / 2; spans = [(-3.3, -DW / 2 - PW * .5), (DW / 2 + PW * .5, 3.3)] if z < DH + .05 else [(-3.3, 3.3)]
        for a, b in spans:
            cuts = sorted({a, b, *[q for q in (rnd.choice((-2.3, -1.9, -1.45, -1.0)), rnd.choice((1.0, 1.45, 1.9, 2.3))) if a + .3 < q < b - .3 and rnd.random() < .7]})
            for p_, q_ in zip(cuts, cuts[1:]):
                box((p_ + q_) / 2, -.016 + rnd.uniform(-.0022, .0022), zc + rnd.uniform(-.002, .002), q_ - p_ - .003, .017, h, W_SIDE, .0032, (-.150 + rnd.uniform(-.006, .006), 0, rnd.uniform(-.0024, .0024)), 'x', .0026)
                for x in [p_ + .03, q_ - .03] + [s for s in (-2.3, -1.9, -1.45, -1.0, 1.0, 1.45, 1.9, 2.3) if p_ + .15 < s < q_ - .15]: cyl(x, -.0335, z + .040 + rnd.uniform(-.004, .004), .0043, .003, RUST, (pi / 2 - .12, 0, 0), 12, bev=.0012)
        z += e; i += 1
    for s in (-1, 1): box(s * 1.89, .035, 1.4, 2.93, .02, 3.6, BLACK, .001, knots=0)
    box(0, .035, 2.55, 1.2, .02, 1.12, BLACK, .001, knots=0)
    for s in (-1, 1): box(s * (DW / 2 + PW / 2), -.022, DH / 2 - .02, PW, .115, DH + .04, W_POST, .008, wob=.0026)
    box(0, -.024, DH + .066, DW + PW * 2 + .10, .122, .130, W_POST, .009, wob=.0032); box(0, -.052, DH + .146, DW + PW * 2 + .17, .150, .024, W_POST, .005, (.10, 0, 0), wob=.002)
    box(0, .02, -.012, DW, .11, .030, W_POST, .008, wob=.002, knots=0)
def yard(blades=30000):   # the step, the ground, and what grows there
    box(0, -.235, -.075, 1.06, .34, .125, STONE, .022, wob=.006)
    vs, fs, nx, ny = [], [], 160, 44
    for j in range(ny + 1):
        for i in range(nx + 1): x = -3.4 + 6.8 * i / nx; y = .02 - 1.5 * j / ny; vs.append((x, y, slope(x, y)))
    mesh('ground', vs, [(j * (nx + 1) + i, (j + 1) * (nx + 1) + i, (j + 1) * (nx + 1) + i + 1, j * (nx + 1) + i + 1) for j in range(ny) for i in range(nx)], GROUND)
    for x, y, r in ((.05, -.62, .24), (-.10, -1.0, .27), (.12, -1.34, .25)):   # flat stones up to it
        o = lathe(smooth([(0, .02), (r * .85, .018), (r, .004), (r * 1.02, -.03)], 5), STONE, 60, lambda q, z, a, s, r=r, x=x: (q * (1 + .10 * math.sin(3 * a + x * 9) + .05 * math.sin(5 * a + 1)), z + .006 * NZ.noise(V((math.cos(a) * q * 9, math.sin(a) * q * 9, x))))); o.matrix_world = T(x, y, slope(x, y) + .014, x * 4, math.atan(.36))
    M = Many()
    for _ in range(blades):
        x = rnd.uniform(-3.1, 3.1); y = -.05 - 1.25 * rnd.random() ** 1.15; path = max(0, 1 - max(0, abs(x) - .20) / .34); near = math.exp(-(-y - .05) / .16)
        if -.41 < y and abs(x) < .56: continue
        if rnd.random() < path * .86: continue
        cl = .5 + .5 * NZ.noise(V((x * 2.6, y * 2.6, 9))); h = (.055 + .10 * cl * rnd.random() ** .7 + .30 * near * rnd.random() ** 1.6 * (.4 + cl)) * (1 - .62 * path); blade(M, (x, y, slope(x, y) - .006), h, rnd.uniform(.0028, .0055), rnd.uniform(.1, .95), rnd.random() * 6.283, min(1, max(0, .1 + .75 * cl + rnd.uniform(-.25, .3))))
    M.end('grass', GRASS)
    # in it: ox-eye daisies, buttercups, a few poppies, and docks along the wall
    ST_, LV, WH_, YE, RE, PU = Many(), Many(), Many(), Many(), Many(), Many()
    def stem(x, y, h, lean, r=.0016):
        z = slope(x, y); a = rnd.random() * 6.283; top = V((x + math.cos(a) * lean * h, y + math.sin(a) * lean * h * .4 - .02, z + h)); pts = [V((x, y, z)).lerp(top, t) + V((math.cos(a), 0, 0)) * -.18 * lean * h * math.sin(t * pi) for t in (0, .25, .5, .75, 1)]
        for p_, q_ in zip(pts, pts[1:]): sd = V((r, 0, 0)); fr = V((0, -r, 0)); ST_.add([p_ - sd, p_ + fr, p_ + sd, q_ - sd * .8, q_ + fr * .8, q_ + sd * .8], [(0, 1, 4, 3), (1, 2, 5, 4)], .35, [.6] * 3 + [.8] * 3)
        return top, (pts[-1] - pts[-2]).normalized(), pts
    def daisy(x, y, h): t, d, p_ = stem(x, y, h, rnd.uniform(.05, .3)); bloom(WH_, YE, t, d * .45 + V((rnd.uniform(-.4, .4), -1, .35)), rnd.uniform(.019, .025), 17, .7, .12, 1.25); [leaf(LV, q, V((rnd.uniform(-1, 1), -.3, .8)), V((0, -1, .2)), .035, .008, rnd.random()) for q in p_[1:4]]
    def cup(x, y, h): t, d, p_ = stem(x, y, h, rnd.uniform(.1, .4), .0011); bloom(YE, YE, t, d + V((0, -.8, 0)), .0135, 5, .6, .7, 1.2)
    def poppy_(x, y, h): t, d, p_ = stem(x, y, h, rnd.uniform(.05, .25), .0014); bloom(RE, PU, t, d * .5 + V((rnd.uniform(-.5, .5), -1, .2)), rnd.uniform(.036, .044), 4, .6, .55, .95, 2); [leaf(LV, q, V((rnd.uniform(-1, 1), -.3, .5)), V((0, -1, .3)), .07, .016, rnd.random()) for q in p_[:3]]
    def dock(x, y, n, L):
        for k in range(n): a = rnd.random() * 6.283; leaf(LV, (x, y, slope(x, y)), V((math.cos(a) * .7, -abs(math.sin(a)) * .5, rnd.uniform(.5, 1.5))), V((math.cos(a) * .3, -1, .6)), L * rnd.uniform(.6, 1.1), L * .30, rnd.random() * .8, .18)
    def glove(x, y, h):   # a foxglove
        t, d, p_ = stem(x, y, h, .05, .0034); dock(x, y, 9, .20)
        for k in range(34):
            u = k / 34; q = V((x, y, slope(x, y))).lerp(t, .42 + .57 * u); a = k * 2.4; o = V((math.cos(a) * .9, -abs(math.sin(a)) - .25, -.75 + .7 * u)).normalized(); L = .046 * (1 - u * .82); bs = o.orthogonal().normalized(); bt = o.cross(bs); vs = []
            for t2, r2 in ((0, .16), (.3, .28), (.75, .33), (1, .46)): vs += [q + o * L * t2 + (bs * math.cos(j / 8 * math.tau) + bt * math.sin(j / 8 * math.tau)) * L * r2 for j in range(8)]
            PU2.add(vs, [(8 * i + j, 8 * i + (j + 1) % 8, 8 * i + 8 + (j + 1) % 8, 8 * i + 8 + j) for i in range(3) for j in range(8)], .3 + .6 * (1 - u) * rnd.random(), [.7] * 8 + [.8] * 8 + [.95] * 8 + [1] * 8)
    PU2 = Many()
    def along(n, f, lo, hi, hmin, hmax, gather=None):
        k = 0
        while k < n:
            x = rnd.choice(gather) + rnd.gauss(0, .16) if gather and rnd.random() < .8 else rnd.uniform(-2.9, 2.9); y = rnd.uniform(lo, hi)
            if abs(x) < .60: continue
            f(x, y, rnd.uniform(hmin, hmax)); k += 1
    along(90, daisy, -.75, -.06, .20, .42, (-.78, -1.6, .95, 2.2, -2.4)); along(110, cup, -1.1, -.10, .14, .30, (.75, 1.5, -1.1, -2.1)); along(17, poppy_, -.5, -.08, .30, .46, (.80, -1.9, 1.35))
    for x in (-.72, -.98, .70, 1.12, 1.6, -1.6, 2.3, -2.4): dock(x, -.08 - rnd.random() * .1, 11, rnd.uniform(.13, .24))
    for x, h in ((-.70, .92), (-.84, .70), (-.61, .55), (2.52, .9), (2.38, .66)): glove(x, -.10 - rnd.random() * .06, h)
    ST_.end('stems', LEAF); LV.end('leaves', LEAF); WH_.end('white', petal('white', (.62, .58, .47), (.88, .85, .75))); YE.end('yellow', petal('yellow', (.62, .34, .015), (.88, .60, .05))); RE.end('red', petal('red', (.42, .025, .010), (.72, .075, .025))); PU.end('dark', petal('darkmid', (.012, .010, .012), (.05, .05, .02))); PU2.end('purple', petal('purple', (.24, .055, .17), (.60, .23, .42)))
def climber(x, seed):   # a dog rose, up the wall on the left
    r_ = random.Random(seed); L, F, C, S_ = Many(), Many(), Many(), []
    for k in range(13):
        p = V((x + r_.uniform(-.14, .14), -.07, -.05)); d = V((r_.uniform(-.5, .5), 0, 1)); pts = []
        for i in range(r_.randint(9, 26)):
            pts.append(p.copy()); d = (d + V((r_.gauss(0, .16) + (.015 * (k - 6)), 0, .05 - .006 * i))).normalized(); p = p + d * .10; d.x -= .5 * max(0, p.x + .78); p.y = -.055 - .035 * r_.random() - .05 * abs(math.sin(i * .5 + k))
        pts = [q for q in pts if q.x < -.50]; tube([(*q, 1.25 - .9 * i / len(pts)) for i, q in enumerate(pts)], .0065, STEM, 4); S_.append(pts)
        for i, q in enumerate(pts[3:]):
            if q.x > -.56: continue   # none across the door
            for _ in range(5 + (i > 5) * 5):
                a = r_.random() * 6.283; o = V((math.cos(a), -.55 - r_.random() * .5, math.sin(a) * .8 + .1)).normalized(); b = q + V((r_.uniform(-.05, .05), 0, r_.uniform(-.05, .05))); tip = b + o * r_.uniform(.03, .10); tone = min(1, max(0, .25 + .06 * i / 2 + r_.uniform(-.3, .35)))
                sd = o.cross(V((0, -1, .3))).normalized()   # 5 leaflets on a stalk
                for t, s in ((1, 0), (.7, 1), (.7, -1), (.35, 1), (.35, -1)): c = b.lerp(tip, t); leaf(L, c, (o * (1 if not s else .45) + sd * s), V((r_.uniform(-.5, .5), -1, .5)), r_.uniform(.028, .042), .021, tone)
            if i > 6 and r_.random() < .42: bloom(F, C, q + V((r_.uniform(-.06, .06), -.075, r_.uniform(-.05, .06))), V((r_.uniform(-.6, .6), -1, r_.uniform(-.1, .7))), r_.uniform(.024, .031), 5, r_.random(), .28, 1.35)
    L.end('rose', LEAF); F.end('roses', petal('rosepink', (.74, .33, .33), (.86, .66, .60))); C.end('rosemid', petal('rosemid', (.60, .36, .03), (.85, .62, .10)))
STEM = plain('bark', (.13, .085, .045), .8, .3, 40, .001)
def can_(M):   # a watering can
    with made(M):
        Z = metal('zinc', (.50, .52, .51), (.26, .25, .22), .42, .6, .8, .0006); lathe([(0, 0), (.098, 0), (.101, .003)] + [(.101 - .00006 * i, .005 + i * .006) for i in range(36)] + [(.101, .222), (.101, .226), (.097, .227)], Z, 90, lambda r, z, a, s: (r + (.0022 * sum(math.exp(-((z - c) / .003) ** 2) for c in (.028, .19)) + .0018 * NZ.noise(V((math.cos(a) * 2, math.sin(a) * 2, z * 8)))) * (r > .09), z))
        tube([(-.09, 0, .045, 1.5), (-.17, 0, .10, 1.2), (-.25, 0, .20, .95), (-.285, 0, .245, .9)], .0135, Z); o = lathe(smooth([(.0, .0), (.034, .0), (.036, .004), (.015, .045), (.012, .055)], 5), Z, 48); o.matrix_world = T(-.312, 0, .283, 0, 0, pi + pi / 4 + .1) @ Matrix.Rotation(pi, 4, 'X') @ Matrix.Translation(V((0, 0, -.02)))
        tube([(.10, 0, .05), (.155, 0, .10), (.150, 0, .20), (.075, 0, .285), (.0, 0, .295), (-.055, 0, .26), (-.08, 0, .215)], .0068, Z); tube([(-.097, 0, .20), (-.16, 0, .19), (-.215, 0, .155)], .0035, Z)
def super_(x, y, z, turn, m, h=.150):   # an empty box off a hive, waiting for next year
    with made(T(x, y, z, turn)): [box(0, s * .222, h / 2, .46, .018, h, m, .003, wob=.0012) for s in (-1, 1)]; [box(s * .221, 0, h / 2, .018, .43, h, m, .003, grain='y', wob=.0012) for s in (-1, 1)]; box(0, -.236, h * .68, .13, .014, .022, m, .004, knots=0); box(0, 0, .02, .42, .42, .004, BLACK, .001, knots=0)
if want('front', 'front-wide', 'door'):
    fresh(11, .30, (.42, .50, .62), .42)
    front_wall(); yard(int(30000 * float(arg.get('grass', 1)))); climber(-1.30, 3)
    LX_, LZ_ = .685, 1.40; cyl(LX_, -.075, LZ_ + .337, .006, .10, RUST, (pi / 2, 0, 0), 20); tube([(LX_, -.12, LZ_ + .337), (LX_, -.150, LZ_ + .337), (LX_, -.160, LZ_ + .350)], .006, RUST); box(LX_, -.030, LZ_ + .337, .040, .010, .085, RUST, .004, knots=0); lantern(T(LX_, -.140, LZ_ + .028, .25))
    can_(T(.715, -.27, slope(.715, -.27) + .005, pi - .35))
    y_ = -.34; g0 = slope(1.86, y_ - .2) + .02; box(1.86, y_, g0 + .02, .62, .40, .05, W_OLD, .006, wob=.003); super_(1.86, y_, g0 + .045, .03, W_BOX); super_(1.875, y_ + .01, g0 + .196, -.05, W_OLD); super_(1.85, y_, g0 + .347, .06, W_NUC[2]); box(1.85, y_, g0 + .510, .49, .49, .020, W_OLD, .004, (0, 0, .02), 'x', .002)
    with made(T(1.20, -.10, 0, 0, -.10, -.05)): tube([(0, 0, -.10), (.002, 0, .5), (0, 0, 1.12)], .0145, W_OLD); box(0, 0, 1.15, .125, .026, .030, W_OLD, .010, knots=0)   # a spade, left out
    # eaves over it all, out of the picture but for their feet
    box(0, -.20, 2.62, 7, .50, .03, W_POST, .004, (.36, 0, 0), wob=.002)
    for x in [-2.75 + i * .55 for i in range(11)]: box(x, -.17, 2.50, .055, .40, .085, W_POST, .005, (.36, 0, 0), 'y', wob=.002)
    before = things(); outside_door(); DOOR = things() - before
    # a low sun over your left shoulder, with a tree somewhere behind you
    lamp('SUN', (-3.4, -4.2, 3.0), (0, 0, 1.0), 6.6, (1, .69, .38), .02); lamp('AREA', (2.5, -5, 3.2), (.3, 0, 1), 60, (.72, .84, 1), 4)
    tr = Many(); dv = V((-3.4, -4.2, 2.0)).normalized()
    for _ in range(2600):
        q = V((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))); c = rnd.choice(((1.75, .1, 2.15), (2.4, .1, 1.5), (-2.4, .1, 2.2), (1.15, .1, 2.6), (-.55, .1, 2.45), (2.75, .1, .8), (-1.2, .1, 2.6), (.75, .1, .55), (2.0, .1, 2.6))); p = V(c) + dv * 5.2 + q * .30; a = rnd.random() * 6.283; s = rnd.uniform(.035, .06); u = V((math.cos(a), math.sin(a), rnd.uniform(-.5, .5))); w_ = u.cross(V((rnd.random(), rnd.random(), 1))).normalized(); tr.add([p, p + u * s + w_ * s * .5, p + u * s * 2, p + u * s - w_ * s * .5], [(0, 1, 2, 3)], .5, [1] * 4)
    TREE_ = tr.end('tree', LEAF)
    seen(things() - DOOR - {TREE_})
    for n_, s, px in (('front', SIDE, 900), ('front-wide', WIDE, 2040)):
        if want(n_): flat(n_, -s, s, ZB, ZT, px); spot(n_, doorway=((s - DW / 2) / (2 * s), (ZT - DH) / (ZT - ZB), DW / (2 * s), DH / (ZT - ZB)), lantern=((LX_ + s) / (2 * s), (ZT - LZ_ - .13) / (ZT - ZB)))
    seen(DOOR); flat('door', -DW / 2, DW / 2, 0, DH, 385) if want('door') else None
    if want('door'): spot('door', latch=((DW / 2 - .076 + DW / 2) / DW, 1 - .90 / DH))

# ---- from inside, looking out: you're at -y again, and outside is past the wall. The hinges are on your right now ----
def inside_door():
    x0, x1, S = door_leaf(True)
    for za, zb in ((.012, S - .004), (S + .004, DH - .006)):   # what holds the planks together: 2 ledges and a brace to each half
        a, b = za + .11, zb - .12; [box(0, -.014, z, DW - .10, .028, .125, W_LEDGE, .007, wob=.0014) for z in (a, b)]
        l = math.hypot(DW - .24, b - a - .125); box(0, -.013, (a + b) / 2, l, .026, .105, W_LEDGE, .006, (0, math.atan2(b - a - .125, DW - .24), 0), 'x', .0014)
        for z in (a, b): [cyl(x0 + (x1 - x0) / 6 * (i + .5) + s * .022, -.0288, z + s * .022, .0045, .003, RUST, (pi / 2, 0, 0), 12, bev=.001) for i in range(6) for s in (-1, 1)]
    with made(T(x0 + .072, -.029, .905)):   # the bar that lifts when it's knocked at, its catch, and a bolt
        box(.075, -.010, .02, .235, .007, .026, IRON, .003, knots=0); box(.022, -.008, .02, .012, .024, .075, IRON, .003, knots=0); box(0, -.020, .012, .016, .018, .030, IRON, .004, knots=0); cyl(.180, -.014, .02, .008, .010, RUST, (pi / 2, 0, 0), 20)
    with made(T(x0 + .10, -.004, S + .30)):
        box(.01, -.002, 0, .20, .006, .060, RUST, .002, knots=0); cyl(0, -.012, 0, .0085, .23, IRON, (0, pi / 2, 0), 28); [box(x, -.009, 0, .018, .020, .034, RUST, .004, knots=0) for x in (-.055, .075)]; tube([(.03, -.014, 0), (.03, -.040, -.004), (.03, -.045, -.022)], .006, IRON)
    tube([(.17, -.003, 1.62), (.17, -.030, 1.62), (.17, -.036, 1.635)], .0035, IRON)   # a peg with a bit of twine on it
    for i in range(4): r = .050 + i * .003; tube([(.17 + math.sin(a / 18 * math.tau) * r * .55, -.014 - i * .003, 1.628 - r * 1.25 + math.cos(a / 18 * math.tau) * r * 1.25) for a in range(20)], .0017, TWINE, 4)
def nuc_box(M, lid=True, frames=False, tag=False):   # a small hive, for carrying 5 frames of bees. Its length's along x, its door at the -x end
    LL, WW_, HH, t = .482, .236, .238, .015; parts = {'box': [], 'lid': [], 'frames': [], 'tag': []}
    def part(k, was): parts[k] += [o for o in coll.objects if o not in was]
    with made(M):
        was = set(coll.objects)
        for s in (-1, 1): box(0, s * (WW_ / 2 - t / 2), HH / 2 + .006, LL, t, HH, W_BOX, .0035, wob=.0003, knots=0)
        for s in (-1, 1): box(s * (LL / 2 - t / 2), 0, HH / 2 + .006 - .006, t, WW_ - 2 * t + .001, HH - .012, W_BOX, .003, grain='y', wob=.0005, knots=0)
        box(0, 0, .005, LL + .012, WW_ + .012, .012, W_OLD, .003, wob=.0008); [box(s * (LL / 2 - t - .004), 0, HH - .034, .008, WW_ - 2 * t, .030, W_OLD, .001, grain='y', knots=0) for s in (-1, 1)]   # and a ledge at each end the frames hang on
        for sx in (-1, 1):
            for sy in (-1, 1): [cyl(sx * (LL / 2 - .008), sy * (WW_ / 2 + .0004), z, .0032, .002, RUST, (pi / 2, 0, 0), 12, bev=.0006) for z in (.035, .095, .155, .215)]
            box(sx * (LL / 2 + .010), 0, .165, .020, .145, .026, W_OLD, .006, wob=.0008, knots=0)   # something to lift it by
        o = cyl(0, 0, 0, .0165, .003, BLACK, n=32); o.matrix_world = T(-LL / 2 - .0008, 0, .046) @ Matrix.Rotation(pi / 2, 4, 'Y'); o = lathe([(.0165, 0), (.027, 0), (.028, .0018), (.0165, .0024)], BRASS, 48); o.matrix_world = T(-LL / 2 - .0006, 0, .046) @ Matrix.Rotation(-pi / 2, 4, 'Y')
        part('box', was)
        if lid:
            was = set(coll.objects); z = HH + .008
            box(0, 0, z + .010, LL + .022, WW_ + .022, .020, W_OLD, .003, wob=.0008); o = surf(LL + .030, WW_ + .030, LIDTIN, lambda u, v: .0255 + z - .0030 * max(abs(u * 2 - 1), abs(v * 2 - 1)) ** 60 + .0016 * NZ.noise(V((u * 5, v * 3, 2))) - .0022 * math.exp(-((u - .71) / .035) ** 2 - ((v - .36) / .055) ** 2) - .0014 * math.exp(-((u - .27) / .05) ** 2 - ((v - .7) / .06) ** 2), 120, 70)
            [box(sx * ((LL + .030) / 2 - .017), sy * (WW_ / 2 + .0152), z + .007, .034, .0012, .031, LIDTIN, .0005, knots=0) for sx in (-1, 1) for sy in (-1, 1)]; [tube([(sx * (LL / 2 + .013), sy * (WW_ / 2 + .013), z + .024), (sx * (LL / 2 + .0138), sy * (WW_ / 2 + .0138), z - .008)], .0013, LIDTIN) for sx in (-1, 1) for sy in (-1, 1)]
            for s in (-1, 1): box(0, s * (WW_ / 2 + .0140), z + .007, LL + .030, .0016, .034, LIDTIN, .0006, knots=0); box(s * (LL / 2 + .0140), 0, z + .007, .0016, WW_ + .030, .034, LIDTIN, .0006, knots=0); [cyl(x, s * (WW_ / 2 + .0152), z + .004, .0034, .002, RUST, (pi / 2, 0, 0), 12, bev=.0006) for x in (-.2, -.07, .07, .2)]
            part('lid', was)
        if frames:
            was = set(coll.objects)
            for i in range(5):
                with made(T(rnd.uniform(-.0015, .0015), (i - 2) * .0388, HH - .013, rnd.uniform(-.006, .006))):
                    box(0, 0, 0, .436, .0225, .011, W_FR, .0018, wob=.0008, knots=0); box(0, 0, -.216, .355, .018, .012, W_FR, .0015, knots=0); [box(s * .173, 0, -.110, .009, .022, .206, W_FR, .0015, knots=0) for s in (-1, 1)]
                    o = block(.337, .200, .019, OLDWAX, .006, .004, knots=0); o.matrix_world = T(0, 0, -.108, 0, pi / 2)
                    for s in (-1, 1): [ball(s * rnd.uniform(.196, .214), rnd.uniform(-.010, .010), .005, rnd.uniform(.0014, .0036), PROP, (1.5, 1, .30), .6) for _ in range(4)]
                    for _ in range(rnd.randint(3, 8)): x = rnd.uniform(-.17, .17); ball(x, rnd.choice((-1, 1)) * .0110, .0030, rnd.uniform(.0018, .0042), OLDWAX, (rnd.uniform(1.2, 3.4), .7, .7), .6)
            part('frames', was)
    return parts
LIDTIN = metal('lidtin', (.74, .76, .77), (.50, .50, .49), .30, .22, 3.2, .00012)   # new tin: a fine, even spangle. Big soft blotches look like concrete
W_FR = wood('framed', (.42, .27, .145), (.24, .13, .058), 210, .35, .8, .58, .4, (.60, .44, .28), .22, grime=.7, relief=.7)
OLDWAX = plain('oldwax', (.42, .215, .055), .5, .35, 50, .0012, Subsurface_Weight=.2, Subsurface_Scale=.006)
def tagged(M, w=.098, h=.050):   # a luggage tag with nothing on it. Its hole's at the left, and it's flat in x and z
    n, c = 70, .013; hx = -w / 2 + .0125; vs, fs, r0 = [], [], .0032; x0, x1, z0, z1 = -w / 2, w / 2, -h / 2, h / 2; r = .0022
    edge = [(x0, z0 + c), (x0 + c, z0), *[(x1 - r + math.sin(a) * r, z0 + r - math.cos(a) * r) for a in (0, .5, 1.05, 1.57)], *[(x1 - r + math.cos(a) * r, z1 - r + math.sin(a) * r) for a in (0, .5, 1.05, 1.57)], (x0 + c, z1), (x0, z1 - c)]
    ln = [0]
    for a, b in zip(edge, edge[1:] + edge[:1]): ln.append(ln[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    B = []
    for i, (a, b) in enumerate(zip(edge, edge[1:] + edge[:1])): m = max(1, round((ln[i + 1] - ln[i]) / .0022)); B += [(a[0] + (b[0] - a[0]) * j / m, a[1] + (b[1] - a[1]) * j / m) for j in range(m)]
    Hl = [(hx + math.cos(-i / 24 * math.tau) * r0, math.sin(-i / 24 * math.tau) * r0) for i in range(24)]; I = [(x0 + (i + .5) * .0026, z0 + (j + .5) * .0026) for i in range(int(w / .0026)) for j in range(int(h / .0026))]; I = [p for p in I if math.hypot(p[0] - hx, p[1]) > r0 + .0016 and p[0] - x0 + (h / 2 - abs(p[1])) > c + .002]
    nb = len(B); pts = B + Hl + I; v2, _, tr, *_ = delaunay_2d_cdt([V(p) for p in pts], [(i, (i + 1) % nb) for i in range(nb)] + [(nb + i, nb + (i + 1) % 24) for i in range(24)], [], 1, 1e-7)
    tr = [t for t in tr if math.hypot(sum(v2[i].x for i in t) / 3 - hx, sum(v2[i].y for i in t) / 3) > r0 * .98]; lift = lambda x, z: -.0016 * (2 * x / w) ** 2 - .0022 * max(0, x / w + .1) * (2 * z / h) - .0009 * NZ.noise(V((x * 40, z * 40, 2)))
    with made(M):
        o = mesh('tag', [(p.x, lift(p.x, p.y), p.y) for p in v2], [tuple(t) for t in tr], MANILA); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .0007; s.offset = 0
        for s in (-1, 1): lathe([(.0033, 0), (.0072, 0), (.0074, .0003), (.0072, .0006), (.0033, .0006), (.0033, 0)], RING, 48).matrix_world = T(hx, lift(hx, 0) - .0004 * s - .0003, 0, 0, pi / 2 * s)
    return hx
gm = G(mat('manila', Roughness=.88, Subsurface_Weight=.08, Subsurface_Scale=.002)); fb = gm.noise(gm.co, (300, 40, 300), 5, .7); cl_ = gm.noise(gm.co, (28, 28, 28), 6, .7); cr_ = gm.f('MULTIPLY', gm.step(gm.f('ABSOLUTE', gm.f('SUBTRACT', gm.f('ADD', gm.xyz(gm.co)[0], gm.f('MULTIPLY', gm.xyz(gm.co)[2], .5)), .034)), .0008, .0001), .22)
gm.bump(gm.f('ADD', fb, gm.f('MULTIPLY', cr_, -1.5)), .00025, .6); c_ = gm.mix(gm.step(cl_, .3, .72), (.43, .245, .115), (.60, .375, .195)); c_ = gm.mix(1, c_, gm.mix(fb, (.82, .81, .79), (1.14, 1.14, 1.13)), 'MULTIPLY'); c_ = gm.mix(gm.f('MULTIPLY', gm.edge(.0012), .5), c_, (.62, .46, .28)); c_ = gm.mix(cr_, c_, (.66, .50, .32)); MANILA = gm.end(Base_Color=c_)
RING = plain('ring', (.30, .085, .035), .85, .15, 200, .0001); STRING = plain('string', (.60, .47, .30), .95, .25, 700, .0004)
def string(pts, r=.00085):   # 2 strands, twisted round each other
    P_ = [V(p) for p in smooth(pts, 14)]
    for k in (0, pi):
        q, l = [], 0
        for i, p in enumerate(P_): d = (P_[min(i + 1, len(P_) - 1)] - P_[max(i - 1, 0)]).normalized(); l += (p - P_[i - 1]).length if i else 0; a = d.cross(V((.3, .9, .2))).normalized(); b = d.cross(a); f = l / .0052 * math.tau + k; q.append(tuple(p + (a * math.cos(f) + b * math.sin(f)) * r * .8))
        tube(q, r, STRING, 3)
def light_out(): lamp('SUN', (2.6, 5.2, 3.6), (0, 0, .4), 8, (1, .74, .46), .02); lamp('AREA', (0, 4.6, 2.4), (0, 0, .6), 170, (.86, .92, 1), 4.5, 3.4)   # the morning, which is in front of you now
def light_in(k=1): lamp('AREA', (-2.6, -3.6, 3.2), (-.3, 0, 1.3), 190 * k, (1, .78, .54), 1.6); lamp('AREA', (2.2, -4.2, 2.6), (.6, 0, 1.2), 70 * k, (1, .80, .60), 2.4); lamp('AREA', (0, -3.6, .6), (0, 0, .6), 16 * k, (.80, .86, 1), 5, 1)
NX_, NY_, NT_ = .035, .405, 1.02   # where the box is on the step, and how it's been put down
if want('step', 'step-wide', 'door-in', 'nuc'):
    fresh(23, .55, (.10, .12, .15), .5)
    x = -3.3
    while x < 3.3:
        w = rnd.uniform(.150, .200); cx = x + w / 2; e = DW / 2 + .05; low = DH + .05 if cx + w / 2 > -e and cx - w / 2 < e else -.02
        if low > 0 and (cx - w / 2 < -e or cx + w / 2 > e): a, b = (cx - w / 2, -e) if cx < 0 else (e, cx + w / 2); box((a + b) / 2, 0, 1.2, max(.02, b - a), .024, 2.5, W_WALL, .003, knots=0)
        box(cx, 0, (low + 3.0) / 2, w - .005, .024, 3.0 - low, W_WALL, .0035, (0, 0, rnd.uniform(-.005, .005)), wob=.0008, knots=rnd.choice((0, 0, 1)))
        if low < 0: [cyl(cx + s * w * .3, -.0125, z, .0044, .003, IRON, (pi / 2, 0, 0), 12, bev=.0012) for s in (-1, 1) for z in (.40, 1.50, 2.28)]
        x += w
    for s in (-1, 1): box(s * 1.93, .032, 1.2, 2.9, .02, 3.2, BLACK, .001, knots=0); box(s * (DW / 2 + .048), .012, DH / 2 - .01, .096, .105, DH + .02, W_POST, .007, wob=.0022)
    box(0, .032, 2.65, 1.2, .02, 1.3, BLACK, .001, knots=0); box(0, .008, DH + .060, DW + .28, .115, .120, W_BEAM, .008, wob=.003); box(0, -.045, 2.47, 7, .11, .12, W_BEAM, .007, wob=.004); box(0, .03, -.014, DW, .14, .034, W_OLD, .008, wob=.003, knots=0)
    for i in range(44): box((i - 21.5) * .182, -1.0, -.032, .178, 2.1, .03, W_DARK, .004, grain='y', wob=.0012)   # the floor
    box(0, -1, 2.95, 7, 4, .02, BLACK, .001, knots=0)
    st = box(0, .405, -.082, 1.12, .62, .125, STONE, .022, wob=.006)
    gy = lambda x, y: -.075 - .16 * max(0, y - .5) + .012 * NZ.noise(V((x * 3, y * 3, 2))); vs = [(-1.6 + .1 * i, .06 + .08 * j, gy(-1.6 + .1 * i, .06 + .08 * j)) for j in range(26) for i in range(33)]; mesh('ground', vs, [(j * 33 + i, j * 33 + i + 1, j * 33 + i + 34, j * 33 + i + 33) for j in range(25) for i in range(32)], GROUND)
    M_ = Many(); W2, Y2, S2 = Many(), Many(), Many()
    for _ in range(int(16000 * float(arg.get('grass', 1)))):
        x, y = rnd.uniform(-1.25, 1.25), .10 + 1.95 * rnd.random()
        if abs(x) < .57 and y < .725: continue
        c = .5 + .5 * NZ.noise(V((x * 3, y * 3, 5))); blade(M_, (x, y, gy(x, y) - .005), (.07 + .20 * c * rnd.random()) * (1 - .3 * (y > 1.2)), rnd.uniform(.003, .006), rnd.uniform(.1, .9), rnd.random() * 6.283, min(1, max(0, .15 + .7 * c + rnd.uniform(-.25, .3))))
    for _ in range(34):
        x, y, h = rnd.uniform(-.75, .75), rnd.uniform(.80, 1.75), rnd.uniform(.20, .36); z = gy(x, y); t = V((x + rnd.uniform(-.05, .05), y, z + h)); sd = V((.0016, 0, 0)); S2.add([V((x, y, z)) - sd, V((x, y, z)) + sd, t + sd, t - sd], [(0, 1, 2, 3)], .4, [.7] * 4)
        if rnd.random() < .6: bloom(W2, Y2, t, V((rnd.uniform(-.5, .5), -.8, .7)), .022, 16, .7, .15, 1.25)
        else: bloom(Y2, Y2, t, V((0, -.7, .7)), .014, 5, .6, .7, 1.2)
    M_.end('grass', GRASS); S2.end('stems', LEAF); W2.end('white', petal('white', (.62, .58, .47), (.88, .85, .75))); Y2.end('yellow', petal('yellow', (.62, .34, .015), (.88, .60, .05)))
    light_out(); light_in(); OUTIN = things()
    parts = nuc_box(T(NX_, NY_, -.0125, NT_)); hx = None
    # its tag, tied to the lifting bar at the end you can see, and lying against the box
    TM = T(NX_, NY_, -.0125, NT_) @ T(-.482 / 2 - .024, .012, .119) @ Matrix.Rotation(-pi / 2, 4, 'Z') @ Matrix.Rotation(.10, 4, 'Y'); before = things(); hx = tagged(TM @ Matrix.Translation(V((.004, 0, 0))), .092, .047); L2 = lambda *p: tuple(TM @ V(p)); string([L2(hx + .004, .001, 0), L2(hx + .001, -.004, .012), L2(hx + .010, -.004, .040), L2(hx + .020, .002, .068)]); string([L2(hx + .004, .001, 0), L2(hx + .006, .003, .014), L2(hx + .016, -.003, .042), L2(hx + .022, .002, .068)])
    NUC = set(sum(parts.values(), [])) | (things() - before)
    # what you sent for, behind it: brown paper and string
    KRAFT = mat('kraft', Base_Color=(.42, .27, .14), Roughness=.85); TWINE = mat('twine', Base_Color=(.78, .68, .48), Roughness=.9); SLIP = mat('slip', Base_Color=(.80, .74, .60), Roughness=.9)
    for x, y, z, a, b, c, t in ((-.25, .56, -.018, .44, .26, .30, .10), (-.27, .55, .283, .27, .19, .12, -.18)):
        P_ = T(x, y, z, t); at_ = lambda *q: tuple(P_ @ V(q))
        box(*at_(0, 0, c / 2), a, b, c, KRAFT, .010, (0, 0, t), knots=0); box(*at_(0, 0, c / 2), a + .005, .010, c + .005, TWINE, .001, (0, 0, t), knots=0); box(*at_(0, 0, c / 2), .010, b + .005, c + .005, TWINE, .001, (0, 0, t), knots=0); box(*at_(-a * .26, -b / 2 - .001, c * .62), .10, .002, .07, SLIP, .0005, (0, 0, t), knots=0)
    def on_wall(ps): return [p.x * 2.6 / (p.y + 2.6) for p in ps], [EYE + (p.z - EYE) * 2.6 / (p.y + 2.6) for p in ps]
    def tagspot(n): c = [TM @ V((.004 + a * .092, -.002, b * .047)) for a, b in ((-.5, -.5), (.5, -.5), (.5, .5), (-.5, .5))]; q = [on(n, p) for p in c]; xs, ys = zip(*q); return (min(xs), min(ys), max(xs) - min(xs), max(ys) - min(ys)), (math.degrees(math.atan2((q[1][1] - q[0][1]) * WHERE[n]['size'][1], (q[1][0] - q[0][0]) * WHERE[n]['size'][0])),)
    nb_ = lambda n: round_(n, *[o.matrix_world @ V(c) for o in NUC for c in o.bound_box])
    for n_, s, px in (('step', SIDE, 900), ('step-wide', WIDE, 2040)):
        if want(n_): seen(things()); stood(n_, -s, s, ZB, ZT, px, EYE, 2.6); spot(n_, doorway=((s - DW / 2) / (2 * s), (ZT - DH) / (ZT - ZB), DW / (2 * s), DH / (ZT - ZB)), horizon=((ZT - EYE) / (ZT - ZB),), nuc=nb_(n_), tag=tagspot(n_)[0], turn=tagspot(n_)[1])
    bpy.context.view_layer.update()   # or a nuc made by itself is measured before it's been put anywhere
    if want('nuc'): xs_, zs_ = on_wall([o.matrix_world @ V(c) for o in NUC for c in o.bound_box]); seen(NUC); stood('nuc', min(xs_) - .008, max(xs_) + .008, min(zs_) - .008, max(zs_) + .008, 1000, EYE, 2.6); spot('nuc', tag=tagspot('nuc')[0], turn=tagspot('nuc')[1])
    if want('door-in'):
        for o in list(OUTIN | NUC):   # it's shut, so there's no morning on it but what the lamp gives
            if o.type == 'MESH' and o.name.split('.')[0] in ('grass', 'stems', 'white', 'yellow', 'ground'): bpy.data.objects.remove(o)
        for o in [o for o in coll.objects if o.type == 'LIGHT']: bpy.data.objects.remove(o)
        for o in NUC: o.hide_render = True
        light_in(); before = things(); inside_door(); D_ = things() - before; seen(D_); flat('door-in', -DW / 2, DW / 2, 0, DH, 385); spot('door-in', latch=(.085, 1 - .925 / DH))
        seen(things() - D_); stood('floor-shut', -SIDE, SIDE, ZB, .02, 900, EYE, 2.6); spot('floor-shut', over=(0, (ZT - .02) / (ZT - ZB), 1, (.02 - ZB) / (ZT - ZB)))   # the floor before the door's open, with no sun on it

# ---- on the bench: the box with its lid off, looking down on it from its long side, so the frames come up facing you ----
if want('box', 'lid'):
    fresh(31, .45)
    parts = nuc_box(T(0, 0, 0), True, True); fl = box(0, 0, -.02, 3, 3, .04, mat('floor', Base_Color=(.30, .17, .08), Roughness=1), .003, knots=0); fl.is_shadow_catcher = True; fl.visible_glossy = False
    lamp('AREA', (-1.5, -.7, 2.0), (0, 0, .15), 58, (1, .80, .57), .6); lamp('AREA', (1.4, -1.8, 1.3), (0, 0, .1), 20, (1, .88, .74), 1.4); lamp('AREA', (.3, 1.6, 1.4), (0, 0, .2), 16, (1, .74, .44), .8); lamp('AREA', (-.5, 1.7, 1.75), (0, 0, .2), 5.5, (1, .90, .76), 1.3).visible_glossy = True
    co = sc.camera; cam = co.data; cam.type = 'PERSP'; cam.sensor_fit = 'HORIZONTAL'; cam.lens = 95; at_ = V((0, .012, .105)); pos = at_ + V((0, -math.cos(.86), math.sin(.86))) * 1.75; co.matrix_world = Matrix.Translation(pos) @ (at_ - pos).to_track_quat('-Z', 'Y').to_matrix().to_4x4(); cam.lens = 107; BWD = 1.75 * 36 / 107; BHT = BWD * .72
    if want('box'):
        for o in parts['lid']: o.hide_render = True
        seen(things()); take('box', 1000, BWD, BHT); top = lambda y: round_('box', *[(x, y + d, .2305) for x in (-.218, .218) for d in (-.011, .011)]); spot('box', lift=top(0), **{f'frame{i + 1}': top((i - 2) * .0388) for i in range(5)}, inside=round_('box', *[(x, y, .24) for x in (-.226, .226) for y in (-.103, .103)]))
        for o in parts['lid']: o.hide_render = False
    if want('lid'): fl.hide_render = True; seen(set(parts['lid'])); take('lid', 1000, BWD, BHT); spot('lid', lid=round_('lid', *[(x, y, z) for x in (-.256, .256) for y in (-.133, .133) for z in (.236, .2715)]))

# ---- 1 frame, face on: every cell of it ----
def comb(W_=.3415, H_=.2015, p=.0054):
    R_ = p / math.sqrt(3); sk = [ (math.cos(math.radians(30 * j)), math.sin(math.radians(30 * j))) for j in range(12)]
    hexr = lambda j: 1 if j % 2 else math.cos(pi / 6)   # corners at 30, 90, 150...: the walls stand upright, as bees build them
    vs, fs, co_, mi = [], [], [], []
    def add(ps, c, m): n = len(vs); vs.extend(ps); co_.extend([c] * len(ps) if not isinstance(c, list) else c); return n
    def quad(a, b, m): [(fs.append((a + j, a + (j + 1) % 12, b + (j + 1) % 12, b + j)), mi.append(m)) for j in range(12)]
    lump = lambda x, z: .0022 * NZ.noise(V((x * 14, z * 14, 3))) + .0010 * NZ.noise(V((x * 45, z * 45, 8)))
    hang = lambda x: -H_ / 2 + .004 + .010 * max(0, NZ.noise(V((x * 13, 0, 6)))) + .046 * max(0, abs(x) / (W_ / 2) - .72) ** 1.3 * 3.2 * (.8 + .5 * NZ.noise(V((x * 24, 5, 1))))   # the bottom edge, where they never quite finished
    for r in range(-24, 25):
        for q in range(-34, 35):
            x, z = (q + .5 * (r % 2)) * p + .0004 * NZ.noise(V((q * .2, r * .2, 1))), r * p * math.sqrt(3) / 2
            if abs(x) > W_ / 2 - p * .30 or z > H_ / 2 - p * .2 or z < hang(x) or (abs(x) > W_ / 2 - .008 and NZ.noise(V((z * 40, x, 3))) > .12): continue
            u, v = x / (W_ / 2), z / (H_ / 2); n1 = NZ.noise(V((x * 24, z * 24, 11))); dice = rnd.random(); d = math.hypot((u + .03) / .72, (v + .16) / .70) + .10 * n1; hon = d - .30 * n1 + .10 * NZ.noise(V((x * 60, z * 60, 4))) if v > -.12 + .5 * n1 else 0
            if d < .93: kind = 'brood' if dice > .028 + .10 * max(0, d - .7) else ('grub' if rnd.random() < .35 else 'empty')
            elif d < 1.03: kind = 'grub' if dice < .42 else ('empty' if dice < .72 else 'pollen')
            elif d < 1.17: kind = 'pollen' if dice < .60 else ('nectar' if dice < .85 else 'empty')
            elif hon > 1.42: kind = 'honey' if dice > .012 else 'nectar'
            elif v > -.35: kind = 'nectar' if dice < .80 else 'empty'
            else: kind = 'empty' if dice < .72 else 'nectar'
            old = max(0, min(1, 1.25 - d)); l = lump(x, z); wall = tuple(a + (b - a) * old for a, b in zip((.80, .56, .20), (.36, .185, .062))); wall = tuple(c * rnd.uniform(.90, 1.08) for c in wall); y = lambda h: -(h + l)
            ring = lambda k, h, sq=1, jit=0: [(x + c * R_ * k * (hexr(j) * sq + (1 - sq) * .93), y(h + (rnd.uniform(-jit, jit) if jit else 0)), z + s * R_ * k * (hexr(j) * sq + (1 - sq) * .93)) for j, (c, s) in enumerate(sk)]
            if kind in ('honey', 'brood'):
                if kind == 'honey': wet = max(0, NZ.noise(V((x * 30, z * 30, 21)))); c = tuple(a + (b - a) * min(1, wet * 1.7) for a, b in zip((.80, .62, .34), (.70, .40, .10))); c = tuple(q_ * rnd.uniform(.93, 1.05) for q_ in c); hs = (.0001, .0004, .0006); edge_ = tuple(q_ * .86 for q_ in c); m = 1
                else: k = rnd.uniform(.86, 1.12); g_ = .5 + .5 * NZ.noise(V((x * 18, z * 18, 31))); c = tuple(k * (a + (b - a) * g_) for a, b in zip((.44, .235, .090), (.60, .365, .165))); hs = (-.0001, .0007, .0012); edge_ = tuple(q_ * .60 for q_ in c); m = 2
                a = add(ring(1, -.0002), edge_, 0); b = add(ring(.86, hs[0], .8, .00006), tuple(q_ * .92 for q_ in c), 0); c2 = add(ring(.55, hs[1], .4, .00012), c, 0); c3 = add(ring(.22, hs[2], 0, .00010), c, 0); quad(a, b, m); quad(b, c2, m); quad(c2, c3, m); fs.append(tuple(c3 + j for j in range(12))); mi.append(m); continue
            j_ = .00010; a = add(ring(1, .0001, 1, j_), wall, 0); b = add(ring(.90, .00025, .9, j_), tuple(min(1, c * 1.12) for c in wall), 0); c1 = add(ring(.82, -.0004, .75), wall, 0); quad(a, b, 0); quad(b, c1, 0)
            dep = {'nectar': -.0030 - .002 * rnd.random(), 'pollen': -.0028 - .003 * rnd.random()}.get(kind, -.0095); c2 = add(ring(.80, dep, .6), tuple(c * (.62 if dep > -.006 else .42) for c in wall), 0); quad(c1, c2, 0)
            if kind == 'nectar': c = rnd.choice(((.66, .27, .025), (.74, .36, .045), (.60, .22, .02))); e = add(ring(.795, dep, .6), c, 0); f = add(ring(.45, dep - .0005, .3), c, 0); quad(e, f, 3); fs.append(tuple(f + j for j in range(12))); mi.append(3)
            elif kind == 'pollen':
                c = rnd.choice(((.84, .36, .03), (.90, .58, .07), (.74, .22, .03), (.62, .54, .24), (.88, .68, .28), (.44, .20, .12))); e = add(ring(.80, dep, .6, .0002), tuple(q_ * .7 for q_ in c), 0); f = add(ring(.42, dep + .0006, .2, .0003), c, 0); quad(e, f, 4); fs.append(tuple(f + j for j in range(12))); mi.append(4)
            else:
                e = add(ring(.45, dep - .0008, .3), tuple(c * (.34 + .3 * (1 - old)) for c in wall), 0); quad(c2, e, 0); fs.append(tuple(e + j for j in range(12))); mi.append(0)
                if kind == 'grub':   # curled up in the bottom
                    a0 = rnd.random() * 6.28; big = rnd.uniform(.5, 1); n, k = 12, 8; base = len(vs)
                    for i in range(n + 1):
                        a = a0 + i / n * 4.9; rr = .00058 * big * math.sin((i + .6) / (n + 1.2) * pi) ** .5 + .00008; cx, cz = x + math.cos(a) * .00118 * big, z + math.sin(a) * .00118 * big
                        for j in range(k): t = j / k * math.tau; vs.append((cx + math.cos(a) * math.cos(t) * rr, y(-.0062 + math.sin(t) * rr), cz + math.sin(a) * math.cos(t) * rr)); co_.append((.86, .82, .70))
                    for i in range(n): [(fs.append((base + i * k + j, base + i * k + (j + 1) % k, base + (i + 1) * k + (j + 1) % k, base + (i + 1) * k + j)), mi.append(5)) for j in range(k)]
    me = bpy.data.meshes.new('comb'); me.from_pydata(vs, [], fs); at = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', [q for c in co_ for q in (*c, 1)])
    def cm(name, rough, grain, bump, tint=.2, **kw): g = G(mat(name, **kw)); c = g.new('Attribute', attribute_name='Color').outputs['Color']; n = g.noise(g.co, (grain,) * 3, 5, .7); c = g.mix(1, c, g.mix(n, (1 - tint * 1.8,) * 3, (1 + tint * 1.4,) * 3), 'MULTIPLY'); c = g.mix(g.f('MULTIPLY', g.step(g.tuck(.004), .35, 1), .55), c, g.mix(1, c, (.42, .30, .20), 'MULTIPLY')); g.bump(n, bump, .8); return g.end(Base_Color=c, Roughness=g.f('ADD', rough - .06, g.f('MULTIPLY', n, .12)))
    for m in (cm('cwall', .42, 500, .0003, Subsurface_Weight=.25, Subsurface_Scale=.002), cm('ccap', .46, 380, .0005, .26, Subsurface_Weight=.35, Subsurface_Scale=.003), cm('cbrood', .85, 900, .0005, .30), cm('cnectar', .06, 60, .0001, .1, Coat_Weight=1.0, Coat_Roughness=.03), cm('cpollen', .95, 1100, .0007, .3), cm('cgrub', .25, 300, .0001, .06, Subsurface_Weight=.6, Subsurface_Scale=.001)): me.materials.append(m)
    me.polygons.foreach_set('material_index', mi); me.polygons.foreach_set('use_smooth', [True] * len(fs)); me.update(); o = bpy.data.objects.new('comb', me); coll.objects.link(o); print('comb', len(vs)); return o
if want('frame'):
    fresh(41, .40)
    FW, FH = .4375, .2320; ZC = -.107   # the middle of its top bar's at 0
    box(0, 0, 0, .4330, .022, .0135, W_FR, .0016, wob=.0007, knots=0); box(0, 0, -.2160, .3555, .018, .0105, W_FR, .0016, wob=.0006, knots=0); [box(s * .1745, 0, -.111, .0090, .022, .2005, W_FR, .0016, wob=.0005, knots=0) for s in (-1, 1)]
    o = comb(); o.location = (0, -.0085, ZC); co_ = block(.338, .15, .003, OLDWAX, .001, knots=0); co_.matrix_world = T(0, .004, ZC + .022, 0, pi / 2)
    for s in (-1, 1):
        for _ in range(26): a = rnd.random(); ball(s * (.1705 - rnd.random() ** 2 * .012), -.0105 - rnd.random() * .002, -.0075 - a * a * .10, rnd.uniform(.0012, .0038), PROP, (1, .5, rnd.uniform(1, 2.6)), .6)
        for _ in range(7): ball(s * rnd.uniform(.180, .212), -.0112, rnd.uniform(-.006, .005), rnd.uniform(.0012, .0036), PROP, (1.8, .4, .8), .6)
    for _ in range(16): ball(rnd.uniform(-.165, .165), -.0108, rnd.uniform(-.0085, -.0055), rnd.uniform(.0014, .0032), WAX, (rnd.uniform(1.5, 4), .5, .7), .6)
    [cyl(s * .1745, -.0112, .0005, .0015, .0012, IRON, (pi / 2, 0, 0), 12, bev=.0003) for s in (-1, 1)]; [cyl(s * .1745, -.0094, -.216, .0013, .0012, IRON, (pi / 2, 0, 0), 12, bev=.0003) for s in (-1, 1)]
    lamp('AREA', (-.62, -.62, .62), (0, 0, -.1), 15, (1, .83, .60), .20); lamp('AREA', (.9, -1.0, .1), (0, 0, -.1), 9, (.88, .92, 1), .7); lamp('AREA', (.1, .6, .2), (0, 0, -.1), 3.5, (1, .66, .30), .5)
    L_ = lamp('AREA', (-.25, -.9, .55), (0, 0, -.1), 2.6, (1, .92, .78), .14); L_.visible_glossy = True   # something for the honey to shine with
    za, zb = -.2245, .0075; flat('frame', -FW / 2, FW / 2, za, zb, 1200); px_ = lambda x, z, w, h: ((x - w / 2 + FW / 2) / FW, (zb - z - h / 2) / (zb - za), w / FW, h / (zb - za)); spot('frame', comb=px_(0, ZC, .3415, .2015), brood=px_(-.005, ZC - .016, .3415 * .66, .2015 * .62), queen=(.5 - .02, (zb - ZC + .012) / (zb - za)))
if want('tag'):
    fresh(47, .40); hx = tagged(T(0, 0, 0)); string([(hx, .003, .0005), (hx - .002, -.002, .004), (hx - .012, -.002, .010), (hx - .026, 0, .011), (hx - .040, -.001, .017), (hx - .046, -.002, .023)]); string([(hx, .003, -.0005), (hx - .003, -.002, -.0035), (hx - .012, 0, -.0045), (hx - .022, -.001, .003), (hx - .030, -.002, .013), (hx - .037, -.003, .0165), (hx - .046, -.0015, .0215)])
    lathe([(.0033, -.0004), (.0033, .0004)], BLACK, 24).matrix_world = T(hx, .002, 0, 0, pi / 2)
    lamp('AREA', (-.35, -.42, .45), (0, 0, 0), 3.6, (1, .84, .64), .12); lamp('AREA', (.5, -.6, 0), (0, 0, 0), 1.6, (.88, .92, 1), .5)
    xa, xb, za, zb = -.0855, .0515, -.0270, .0270; flat('tag', xa, xb, za, zb, 640); spot('tag', card=((-.049 - xa) / (xb - xa), (zb - .025) / (zb - za), .098 / (xb - xa), .05 / (zb - za)), write=((-.026 - xa) / (xb - xa), (zb - .019) / (zb - za), .070 / (xb - xa), .038 / (zb - za)), hole=((hx - xa) / (xb - xa), .5))

# ---- the mirror, and you in it ----
GA, GB = .400, .540   # the glass
def foxed():   # the marks on old glass: silver gone at the edges, brown spots, and dust where it's never wiped
    g = G(mat('foxed', Roughness=.5)); g.co = g.new('NewGeometry').outputs['Position']; x, y, z = g.xyz(g.co)[:3]; ex, ez = g.f('SUBTRACT', GA / 2, g.f('ABSOLUTE', x)), g.f('SUBTRACT', GB / 2, g.f('ABSOLUTE', z)); e = g.f('MINIMUM', ex, ez); corner = g.f('SQRT', g.f('ADD', g.f('MULTIPLY', ex, ex), g.f('MULTIPLY', ez, ez)))
    n, n2, n3 = g.noise(g.co, (11, 11, 11), 8, .68), g.noise(g.co, (95, 95, 95), 5, .66), g.noise(g.co, (32, 32, 32), 6, .7)
    near = g.step(g.f('ADD', e, g.f('MULTIPLY', g.f('SUBTRACT', n, .5), .085)), .030, .0); crn = g.step(g.f('ADD', corner, g.f('MULTIPLY', g.f('SUBTRACT', n, .5), .20)), .085, .015)
    gone = g.f('MULTIPLY', g.f('MAXIMUM', near, crn), g.step(n3, .30, .60)); zone = g.step(g.f('ADD', e, g.f('MULTIPLY', g.f('SUBTRACT', n, .5), .22)), .090, .010); fox = g.f('MULTIPLY', g.step(n2, .625, .68), zone); few = g.f('MULTIPLY', g.step(g.noise(g.co, (62, 62, 62), 3, .5), .745, .765), .30)
    low = g.f('MULTIPLY', g.step(z, -.10, -GB / 2), g.step(n, .30, .75)); str_ = g.step(g.noise(g.v('ADD', g.co, g.vec(0, 0, g.f('MULTIPLY', x, .9))), (7, 7, 1.0), 6, .6), .50, .78); dust = g.f('ADD', g.f('MULTIPLY', low, .10), g.f('ADD', g.f('MULTIPLY', str_, .07), .020))
    dk = g.f('MINIMUM', 1, g.f('ADD', g.f('MULTIPLY', gone, .88), g.f('ADD', g.f('MULTIPLY', fox, .5), few))); a = g.f('SUBTRACT', 1, g.f('MULTIPLY', g.f('SUBTRACT', 1, dk), g.f('SUBTRACT', 1, dust))); c = g.mix(g.step(dk, .03, .22), (.72, .62, .46), g.mix(g.step(n2, .4, .7), (.014, .009, .006), (.062, .034, .016))); return g.end(Base_Color=c, Alpha=a)
def moulding(w, h, prof, m):   # a picture frame: prof is (in from the glass's edge, out from the wall), mitred at the corners
    for k, (l, turn) in enumerate(((w, 0), (h, pi / 2), (w, pi), (h, -pi / 2))):
        half = (h if k % 2 == 0 else w) / 2; vs, n, N = [], len(prof), 60
        for i in range(N + 1):
            t = i / N * 2 - 1
            for a, b in prof: q = V((t * (l / 2 + a), (half + a), b)); s_ = NZ.noise(V((q.x * 9 + k * 20, a * 60, b * 60))); d = max(0, NZ.noise(V((q.x * 34 + k * 9, a * 30, 3))) - .30) * .012 * (a > prof[-1][0] * .5 or b > .024); vs.append((q.x, q.y - d * .5 + s_ * .0006, q.z - d))
        o = mesh('mould', vs, [(i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1) for i in range(N) for j in range(n - 1)], m); o['heart'] = (rnd.uniform(-.02, .02), -.06, 0.0); [o.__setitem__(f'k{i + 1}', (50.0, 50.0, .0001)) for i in range(3)]; o.matrix_world = Matrix.Rotation(pi / 2, 4, 'X') @ Matrix.Rotation(-turn, 4, 'Z')
W_MIR = wood('mirrorwood', (.235, .115, .050), (.095, .038, .016), 210, .85, .85, .40, .6, (.46, .29, .15), .12, grime=.55)
if want('mirror'):
    fresh(53, .45); prof = smooth([(-.006, .010), (-.004, .016), (.004, .018), (.008, .015), (.014, .017), (.030, .026), (.044, .032), (.050, .031), (.053, .026), (.058, .026), (.064, .022), (.066, .012), (.066, .0)], 5)
    moulding(GA, GB, prof, W_MIR); gl = box(0, -.0085, 0, GA + .008, .0012, GB + .008, foxed(), .0002, knots=0)
    for s in (-1, 1): tube([(s * .10, -.006, GB / 2 + .060), (s * .05, -.010, GB / 2 + .105), (s * .006, -.012, GB / 2 + .139)], .0014, TWINE)   # hung on a nail by a bit of twine
    cyl(0, -.014, GB / 2 + .141, .0036, .034, IRON, (pi / 2 - .2, 0, 0), 14, bev=.0008); cyl(0, -.031, GB / 2 + .1445, .0062, .003, IRON, (pi / 2 - .2, 0, 0), 20, bev=.001)
    fm = mat('floor', Base_Color=(.10, .06, .035), Roughness=1)   # the wall, for its shadow to fall on, but not behind the glass
    for x_, z_, a_, b_ in ((-1.03, 0, 1.6, 3), (1.03, 0, 1.6, 3), (0, 1.0, .46, 1.4), (0, -1.0, .46, 1.4)): wl = box(x_, .006, z_, a_, .01, b_, fm, .0005, knots=0); wl.is_shadow_catcher = True
    lamp('AREA', (-1.0, -1.9, 1.3), (0, 0, 0), 48, (1, .81, .58), .9); lamp('AREA', (1.3, -1.8, .2), (0, 0, 0), 11, (.86, .90, 1), 1.2); lamp('AREA', (-.3, -.9, 1.3), (0, 0, .1), 7, (1, .84, .62), .5).visible_glossy = True
    xa, xb, za, zb = -.305, .315, -.400, .425; f_ = lambda x0, z1, w, h: ((x0 - xa) / (xb - xa), (zb - z1) / (zb - za), w / (xb - xa), h / (zb - za))
    seen(things()); flat('mirror', xa, xb, za, zb, 760); spot('mirror', glass=f_(-GA / 2, GB / 2, GA, GB), wood=f_(-GA / 2 - .066, GB / 2 + .066, GA + .132, GB + .132))

# the beekeeper. A body nobody sees, a suit cut loose round it and let hang, a hat, and a net
def melt(shapes, size, sm=6):   # solid shapes run together into 1 skin
    vs, fs = [], []
    for o in shapes:
        dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg).to_mesh(); n = len(vs); vs += [tuple(o.matrix_world @ v.co) for v in e.vertices]; fs += [tuple(n + i for i in p.vertices) for p in e.polygons]
    for o in shapes: bpy.data.objects.remove(o)
    o = mesh('body', vs, fs, BLACK); m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = size; m = o.modifiers.new('s', 'SMOOTH'); m.iterations = sm; m.factor = .5
    bpy.context.view_layer.update(); e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); v = [v.co.copy() for v in e.vertices]; f = [tuple(p.vertices) for p in e.polygons]; bpy.data.objects.remove(o); return v, f
def rings(rows):   # an upright shape from its slices: height, half across, half deep, and how far forward
    n, vs = 48, []
    for z, a, b, y in rows: vs += [(math.copysign(abs(math.cos(j / n * math.tau)) ** .85, math.cos(j / n * math.tau)) * a, y + math.copysign(abs(math.sin(j / n * math.tau)) ** .85, math.sin(j / n * math.tau)) * b, z) for j in range(n)]
    k = len(rows); return mesh('r', vs, [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(k - 1) for j in range(n)] + [tuple(reversed(range(n))), tuple(range((k - 1) * n, k * n))], BLACK)
def limb(pts):   # x, y, z, how thick
    out = []; ps = smooth(pts, 7)
    for i, (x, y, z, r) in enumerate(ps): b = ball(x, y, z, r, BLACK); out.append(b)
    return out
ARM = lambda s, g: [(s * .150, .012, 1.405, .052 + g * .8), (s * .196, .012, 1.375, .054 + g), (s * .232, .014, 1.27, .046 + g * 1.05), (s * .262, .010, 1.12, .041 + g * 1.05), (s * .272, -.022, 1.00, .039 + g), (s * .272, -.066, .875, .031 + g * .85), (s * .268, -.092, .79, .030 + g * .55)]
def person():   # what the suit hangs on
    bd = [rings([(.70, .165, .115, 0), (.86, .170, .118, 0), (1.00, .148, .104, 0), (1.10, .146, .104, 0), (1.24, .164, .116, -.004), (1.34, .168, .112, 0), (1.41, .150, .088, .008), (1.445, .100, .068, .014), (1.475, .062, .060, .012), (1.56, .056, .058, .004)])]
    return melt(bd + limb(ARM(-1, 0)) + limb(ARM(1, 0)), .011)
def suit():
    f = f'{OUT}/keeper-suit.json'
    if os.path.exists(f): d = json.load(open(f)); return d['v'], d['f']
    bv, bf = person(); body = mesh('person', [tuple(v) for v in bv], bf, BLACK); body.modifiers.new('c', 'COLLISION'); body.collision.thickness_outer = .004; body.collision.cloth_friction = 12
    v, fc = melt([rings([(.60, .212, .152, 0), (.80, .212, .154, 0), (1.00, .188, .142, -.002), (1.12, .183, .138, -.004), (1.26, .188, .140, -.006), (1.35, .184, .130, -.002), (1.42, .156, .104, .006), (1.452, .105, .086, .010), (1.48, .084, .080, .008), (1.56, .080, .078, .006)])] + limb(ARM(-1, .023)) + limb(ARM(1, .023)), .0085)
    keep = [not (p.z > 1.482 or p.z < .635 or (abs(p.x) > .20 and p.z < .80)) for p in v]; used = {}; vs, fs = [], []
    for q in fc:
        if all(keep[i] for i in q):
            for i in q:
                if i not in used: used[i] = len(vs); vs.append(tuple(v[i]))
            fs.append(tuple(used[i] for i in q))
    o = mesh('suit', vs, fs, COTTON); pin = o.vertex_groups.new(name='pin'); pin.add([i for i, p in enumerate(vs) if p[2] > 1.466 or p[2] < .650 or (abs(p[0]) > .20 and p[2] < .815)], 1, 'REPLACE'); print('suit', len(vs), flush=True)
    m = o.modifiers.new('c', 'CLOTH'); s = m.settings; s.quality = 8; s.mass = .24; s.tension_stiffness = s.compression_stiffness = 22; s.shear_stiffness = 8; s.bending_stiffness = .05; s.vertex_group_mass = 'pin'; s.air_damping = 2; s.shrink_min = float(arg.get('slack', -.11)); s.tension_damping = s.compression_damping = 8; m.collision_settings.use_self_collision = True; m.collision_settings.self_distance_min = .003; m.collision_settings.distance_min = .004; END = 70; m.point_cache.frame_end = END; sc.frame_end = END
    for i in range(1, END + 1): sc.frame_set(i)
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); v = [tuple(round(c, 5) for c in q.co) for q in e.vertices]; json.dump({'v': v, 'f': fs}, open(f, 'w')); bpy.data.objects.remove(o); bpy.data.objects.remove(body); sc.frame_set(1); return v, fs
def keeper():
    from mathutils.bvhtree import BVHTree
    sv, sf = suit(); o = mesh('suit', sv, [q for q in sf if max(sv[i][2] for i in q) < 1.456], WHITE); m = o.modifiers.new('sm', 'SMOOTH'); m.factor = .5; m.iterations = 2; m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = .0022; m = o.modifiers.new('d', 'SUBSURF'); m.levels = m.render_levels = 1
    bvh = BVHTree.FromPolygons([V(p) for p in sv], sf)
    def put(x, z, up=.003): h = bvh.ray_cast(V((x, -1, z)), V((0, 1, 0)))[0]; return V((x, (h.y if h else -.10) - up, z))
    def strip(xf, za, zb, w, m, up=.003, n=90, r=0):   # something sewn on, going up and down
        zs = [zb + (za - zb) * i / n for i in range(n + 1)]; c = [put(xf(z), z, up) for z in zs]; lo = [min(q.y for q in c[max(0, i - 5):i + 6]) for i in range(n + 1)]; vs = []
        for i, q in enumerate(c): k = lo[max(0, i - 6):i + 7]; q.y = sum(k) / len(k)   # stiffer than the cloth, so it goes over the folds
        for q in c: vs += [q + V((-w, .012, 0)), q + V((-w, .0008, 0)), q + V((-w * .9, -.0002, 0)), q + V((w * .9, -.0002, 0)), q + V((w, .0008, 0)), q + V((w, .012, 0))]
        mesh('strip', [tuple(q) for q in vs], [(6 * i + j, 6 * i + j + 1, 6 * i + 7 + j, 6 * i + 6 + j) for i in range(n) for j in range(5)], m); return c
    zx = lambda z: .003 * math.sin(z * 11)
    strip(zx, .66, 1.428, .017, WHITE, .0035); c = strip(zx, .66, 1.428, .0052, LINEN, .0055); tube([tuple(q + V((0, -.001, 0))) for q in c], .0021, BRASS, 3); q = put(0, 1.385, .010); box(*q, .0085, .004, .013, BRASS, .0015, knots=0); box(q.x, q.y - .001, q.z - .020, .0065, .0025, .028, BRASS, .001, knots=0)
    def patch(xa, xb, za, zb, flap=.030, n=26):   # a pocket, with a flap and a button
        def sheet(za, zb, up, low=0): vs = [put(xa + (xb - xa) * i / n, za + (zb - za) * j / n - low * (1 - abs(i / n * 2 - 1)) * (1 - j / n), up) for j in range(n + 1) for i in range(n + 1)]; o = mesh('p', [tuple(q) for q in vs], [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)], WHITE); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .0022
        sheet(za, zb, .0045); sheet(zb - flap, zb + .004, .0085, .010); q = put((xa + xb) / 2, zb - flap - .001, .0105); lathe(smooth([(0, .0024), (.0045, .0026), (.0062, .0022), (.0064, .0)], 3), HORN, 28).matrix_world = Matrix.Translation(q) @ Matrix.Rotation(pi / 2, 4, 'X')
        for x in (xa + .004, xb - .004): tube([tuple(put(x, za + .004 + (zb - za - .01) * i / 14, .0062)) for i in range(15)], .0006, LINEN, 3)
        tube([tuple(put(xa + .004 + (xb - xa - .008) * i / 14, za + .004, .0062)) for i in range(15)], .0006, LINEN, 3)
    patch(.052, .142, 1.195, 1.305); patch(-.142, -.052, 1.195, 1.305)
    # a head and a neck, only there to be a dark shape in the net
    with made(T(0, -.012, 1.622)):
        hd = ball(0, 0, 0, .1, SHADE, (.755, .95, 1.14)); jaw = ball(0, -.022, -.062, .062, SHADE, (.86, .98, .92))
    cyl(0, .008, 1.50, .054, .16, SHADE, bev=.004)
    lathe(smooth([(.108, 1.424), (.1045, 1.434), (.0965, 1.450), (.0935, 1.457), (.0905, 1.459), (.0880, 1.455), (.0890, 1.440)], 5), WHITE, 120, lambda r, z, a, s: (r * (1 + .012 * math.sin(3 * a + 1)), z + .003 * math.sin(2 * a) - .010 * max(0, -math.sin(a)) ** 3), (0, .007, 0)).scale = (1.02, .98, 1)   # the collar
    # the hat, as it is on its peg in the shed
    def plait(r, z, a, s): return r + .0016 * math.sin(s * 520) * (r > .02) * .4, z + .0016 * math.sin(s * 520 + .25 * math.sin(a * 90)) + (.006 * math.sin(2 * a + .9) + .0035 * math.sin(5 * a)) * max(0, r - .11) / .12
    HM = T(0, -.004, 1.674, .3, .055, .012); hat = lathe(smooth([(.0, .112), (.045, .111), (.074, .104), (.092, .087), (.099, .052), (.103, .012), (.110, .001), (.145, -.005), (.185, -.009), (.214, -.008), (.219, -.009), (.216, -.013), (.185, -.0135), (.110, -.005)], 22), HAT, 220, plait); hat.matrix_world = HM
    o = lathe(smooth([(.1055, .008), (.1068, .012), (.1040, .034), (.1020, .036)], 5), LEATHER, 120); o.matrix_world = HM
    # the net. It hangs off the brim, comes in at the neck, and a cord holds it down on the shoulders
    BR, CR = 1.668, (.150, .122); vs, fs = [], []; NA, NR = 300, 60
    def top_of(x, y): h = bvh.ray_cast(V((x, y, 1.62)), V((0, 0, -1)))[0]; return h.z if h else 1.30
    cord = []; raw = [max(1.33, max(top_of(math.cos(j / NA * math.tau) * CR[0] * k, .004 + math.sin(j / NA * math.tau) * CR[1] * k) for k in (.97, 1, 1.05))) + .010 for j in range(NA)]; RIM = [sum(raw[(j + q) % NA] for q in range(-14, 15)) / 29 for j in range(NA)]
    def clear(p, d): q, n, *_ = bvh.find_nearest(V(p)); n = n if n.dot(q - V((0, 0, 1.2))) > 0 else -n; k = (V(p) - q).dot(n); return tuple(q + n * d + (V(p) - q - n * k)) if k < d else p   # never through the suit
    for i in range(NR + 1):
        t = i / NR
        for j in range(NA):
            a = j / NA * math.tau; ca, sa = math.cos(a), math.sin(a); fold = .5 * math.sin(17 * a + 1.3 * math.sin(3 * a)) + .3 * math.sin(29 * a + 2) + .3 * math.sin(7 * a + 1)
            hx_, hy_ = ca * CR[0], .004 + sa * CR[1]; tz = RIM[j]; B_ = HM @ V((0, 0, 0)); bx, by = ca * .198, -.004 + sa * .198; bz = BR - .008 + sa * .010
            u = min(1, t / .86); e = u * u * (3 - 2 * u); k = .72 * u + .28 * e; belly = math.sin(u * pi) * .013 * (1 - .2 * abs(ca)); x = bx + (hx_ - bx) * k; y = by + (hy_ - by) * k; z = bz + (tz - bz) * (u ** 1.02); rad = 1 + (belly / .18) + fold * (.010 + .030 * u ** 2 * (1 - u ** 4) + .008 * u); x *= rad; y = .004 * u + (y - .004 * u) * rad
            if t > .86: w = (t - .86) / .14; x += ca * .012 * w * (1 + .3 * fold); y += sa * .016 * w * (1 + .3 * fold); z -= .030 * w; x, y, z = clear((x, y, z), .007 + .006 * w * (1 + fold))
            elif t > .6: x, y, z = clear((x, y, z), .0065)
            vs.append((x, y, z))
    i0 = round(NR * .70)   # let it settle where it lies on the suit, so it's gathered and not tangled
    for _ in range(14):
        was = list(vs)
        for i in range(i0, NR + 1):
            for j in range(NA):
                ps = [V(was[i * NA + (j + q) % NA]) for q in (-1, 1)] + [V(was[(i - 1) * NA + j]), V(was[min(i + 1, NR) * NA + j])]; p = V(was[i * NA + j]).lerp(sum(ps, V()) / 4, .45); vs[i * NA + j] = clear(tuple(p), .0065 + .004 * (i / NR - .7))
    cord = [tuple(V(vs[round(NR * .86) * NA + j]) * 1 + V((math.cos(j / NA * math.tau) * .0016, math.sin(j / NA * math.tau) * .0016, .0012))) for j in range(NA)]
    fs = [(i * NA + j, i * NA + (j + 1) % NA, (i + 1) * NA + (j + 1) % NA, (i + 1) * NA + j) for i in range(NR) for j in range(NA)]; mesh('net', vs, fs, NET)
    tube([cord[i % NA] for i in range(0, NA + 6, 3)], .0022, CORDM, 3); tube([vs_ for vs_ in [tuple(V(vs[NR * NA + j]) + V((0, -.0005, 0))) for j in range(0, NA + 3, 2) if NR * NA + j < len(vs)]], .0005, BLACK, 3)
    j = round(.75 * NA); p0 = V(cord[j]); q = put(0, p0.z - .004, .021); ball(*q, .0052, CORDM, (1.25, .8, .9), .3)   # pulled tight and knotted at the front
    for s, l in ((-1, .062), (1, .078)): pts = [q] + [put(s * (.007 + .020 * t ** .8 + .004 * math.sin(t * 5)), q.z - l * t, .0205 - .006 * t) for t in [i / 6 for i in range(1, 7)]]; tube([tuple(p) for p in pts], .0019, CORDM, 5); ball(*pts[-1], .0036, CORDM, (1, .8, 1.2), .3)
WHITE = cloth('white', (.80, .75, .635), 0, 1.3, .3); HORN = plain('horn', (.22, .115, .05), .35, .3, 90, .0001); SHADE = mat('shade', Base_Color=(.034, .023, .016), Roughness=1, Specular_IOR_Level=0.0); CORDM = plain('cord', (.70, .62, .47), .9, .2, 300, .0004)
g = G(mat('net', Roughness=.85, Specular_IOR_Level=.2)); geo = g.new('NewGeometry'); fc = g.f('ABSOLUTE', g.v('DOT_PRODUCT', geo.outputs['Incoming'], geo.outputs['Normal'])); a1 = g.f('SUBTRACT', 1, g.f('POWER', float(arg.get('see', .57)), g.f('DIVIDE', 1, g.f('MAXIMUM', fc, .16)))); th_ = g.noise(g.co, (900, 900, 900), 2, .6); g.end(Base_Color=(.016, .014, .013), Alpha=g.f('MULTIPLY', a1, g.step(th_, .25, .65, (.84, 1.10)), clamp=True)); NET = g.m
KW, KH, KEYE, KFAR, KZ = .74, .74 * GB / GA, 1.50, 2.3, 1.365   # how much of you is in the mirror. The same shape as the glass
if want('keeper'):
    fresh(61, .50); keeper()
    lamp('AREA', (-2.0, -1.35, 2.35), (0, 0, 1.35), 74, (1, .84, .64), .45); lamp('AREA', (1.7, -1.5, 1.5), (0, 0, 1.3), 6, (.80, .88, 1), 1.2); lamp('AREA', (1.1, 1.3, 2.2), (0, 0, 1.4), 38, (1, .72, .42), .6); lamp('AREA', (-1.3, 1.2, 1.7), (0, 0, 1.3), 12, (1, .80, .58), .6)
    seen(things()); stood('keeper', -KW / 2, KW / 2, KZ - KH / 2, KZ + KH / 2, 560, KEYE, KFAR); spot('keeper', face=(.5, on('keeper', (0, -.10, 1.61))[1]))
if want('keeper-back'):   # the shed behind you, as it is in the glass: soft, and further off
    fresh(67, .55); x = -1.9
    while x < 1.9: w = rnd.uniform(.150, .200); box(x + w / 2, 1.5, 1.6, w - .004, .024, 3.4, W_WALL, .0035, wob=.0008, knots=rnd.choice((0, 1))); x += w
    box(0, 1.53, 1.5, 5, .02, 4, BLACK, .001, knots=0); box(0, 1.445, 2.18, 5, .11, .125, W_BEAM, .007, wob=.004); box(-.62, 1.445, 1.4, .10, .09, 3, W_BEAM, .006, wob=.003)
    box(.45, 1.36, 1.46, 1.05, .24, .028, W_OLD, .005, wob=.0015); [box(x, 1.44, 1.38, .03, .03, .16, W_OLD, .004) for x in (.10, .80)]
    with made(T(.28, 1.36, 1.474)): lathe(smooth([(.0, .245), (.055, .236), (.105, .200), (.134, .145), (.142, .08), (.140, .02), (.138, .0), (.120, .0)], 40), SKEP, 200, lambda r, z, a, s: (r + (abs(math.sin((s + a / math.tau * .0205) / .0205 * pi)) ** .55 - .6) * .0115 * min(1, r / .05), z))
    lathe(can(.058, .15, .003), GREEN, 60, at=(.56, 1.36, 1.474)); lathe(can(.050, .10, .003), COPPER, 60, at=(.70, 1.35, 1.474)); lathe(can(.045, .17, .003), CREAM, 60, at=(.82, 1.38, 1.474))
    with made(T(-.36, 1.40, 1.62)): lantern(T(0, 0, 0), 1)
    cyl(-.36, 1.45, 1.925, .005, .10, IRON, (pi / 2, 0, 0), 16); lamp('POINT', (-.36, 1.33, 1.74), (0, 0, 0), 2.4, (1, .58, .24), .03)
    super_(.42, 1.2, .72, .05, W_NUC[0]); super_(.43, 1.2, .87, -.04, W_OLD); super_(-.62, 1.2, .72, .02, W_OLD); box(0, 1.1, .69, 5, .8, .05, W_BENCH, .006, wob=.002)
    lamp('AREA', (-1.6, -.9, 2.7), (-.1, 1.5, 1.6), 90, (1, .78, .54), 1.2); lamp('AREA', (1.4, -.4, 2.0), (.5, 1.5, 1.3), 10, (.86, .90, 1), 1.2)
    seen(things()); cam = sc.camera.data; cam.dof.use_dof = True; cam.dof.focus_distance = 1.9; cam.dof.aperture_fstop = 1.5; s_ = (KFAR + 1.45) / KFAR; stood('keeper-back', -KW / 2, KW / 2, KZ - KH / 2, KZ + KH / 2, 300, KEYE, KFAR)

# ---- the card you write on ----
if want('card'):
    fresh(71, .42); CW_, CH_ = .152, .112
    g = G(mat('cardpaper', Roughness=.92, Subsurface_Weight=.1, Subsurface_Scale=.002)); n = g.noise(g.co, (22, 22, 22), 7, .7); f2 = g.noise(g.co, (420, 420, 420), 4, .7); x, y, z = g.xyz(g.co)[:3]; e = g.f('MINIMUM', g.f('SUBTRACT', CW_ / 2, g.f('ABSOLUTE', x)), g.f('SUBTRACT', CH_ / 2, g.f('ABSOLUTE', y))); ag = g.step(g.f('ADD', e, g.f('MULTIPLY', g.f('SUBTRACT', n, .5), .03)), .012, -.002)
    c = g.mix(g.step(n, .32, .74), (.60, .485, .305), (.73, .625, .435)); c = g.mix(g.f('MULTIPLY', ag, .55), c, (.42, .275, .125)); c = g.mix(1, c, g.mix(f2, (.90, .90, .89), (1.07, 1.07, 1.07)), 'MULTIPLY'); st = g.noise(g.v('ADD', g.co, g.vec(3, 1, 0)), (30, 30, 30), 6, .7); c = g.mix(g.f('MULTIPLY', g.step(st, .66, .72), .30), c, (.40, .23, .09)); g.bump(g.f('ADD', f2, g.f('MULTIPLY', n, .6)), .00035, .6); PAPER = g.end(Base_Color=c)
    def lie(u, v): return .0022 + .006 * max(0, 1 - math.hypot(u, v) * 1.8) ** 1.5 + .010 * max(0, 1 - math.hypot(1 - u, v) * 1.6) ** 1.6 + .0035 * max(0, 1 - math.hypot(1 - u, 1 - v) * 2) ** 1.5 + .0007 * NZ.noise(V((u * 6, v * 5, 4)))
    ed = lambda t, s: .0007 * NZ.noise(V((t * 26, s, 0))) + .0005 * NZ.noise(V((t * 90, s, 2)))
    o = surf(CW_, CH_, PAPER, lambda u, v: ((u - .5) * CW_ + (ed(v, 1) if u < .01 else ed(v, 5) if u > .99 else 0), (v - .5) * CH_ + (ed(u, 9) if v < .01 else ed(u, 14) if v > .99 else 0), lie(u, v)), 110, 84); o.matrix_world = Matrix.Rotation(-.012, 4, 'Y') @ Matrix.Rotation(pi / 2, 4, 'X'); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .0005
    pin = enamel('pin', (.48, .030, .018), 0)
    with made(T(.002, -.0022, CH_ / 2 - .0085, .22, -.16)): lathe(smooth([(0, .0135), (.0045, .0130), (.0052, .0112), (.0030, .0080), (.0032, .0045), (.0056, .0020), (.0055, .0006), (0, 0)], 4), pin, 36).rotation_euler = (pi / 2, 0, 0)
    wl = box(0, .006, 0, 2, .01, 2, mat('floor', Base_Color=(.12, .07, .04), Roughness=1), .001, knots=0); wl.is_shadow_catcher = True
    lamp('AREA', (-.45, -.95, .55), (0, 0, 0), 11, (1, .83, .60), .30); lamp('AREA', (.7, -.9, 0), (0, 0, 0), 3.4, (.90, .92, 1), .6)
    xa, xb, za, zb = -.086, .094, -.076, .064; seen(things()); flat('card', xa, xb, za, zb, 720); f_ = lambda x0, z1, w, h: ((x0 - xa) / (xb - xa), (zb - z1) / (zb - za), w / (xb - xa), h / (zb - za)); spot('card', paper=f_(-CW_ / 2, CH_ / 2, CW_, CH_), write=f_(-.064, .036, .128, .082))

old = json.load(open(OUT + '/where.json')) if os.path.exists(OUT + '/where.json') else {}
json.dump({**old, **WHERE}, open(OUT + '/where.json', 'w'), indent=1)
