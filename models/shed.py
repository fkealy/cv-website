# The beekeeper's hut: a room 4 m square that you stand in the middle of and turn round in.
# There's a wall for the bench and the window, one for the queens, one for the door and one for the
# jars. Each is 1 picture, taken from where your eyes are, so the page (src/scripts/hive/shed.ts) only
# has to turn them. The window's a hole, so what's behind it shows through.
# It's made twice: state=bare is dusty with next to nothing in it, as you find it, and state=full
# is lived in. What comes and goes (post, parcels, spare queens, the radio) is taken with it there
# and without, and models/shed-sheet.ts works out a picture to lay over the wall from that.
#
#   B=/Applications/Blender.app/Contents/MacOS/Blender
#   $B -b --factory-startup -P models/shed.py -- out=<dir> state=bare things=all [ppm=520] [spp=24]
#   $B -b --factory-startup -P models/shed.py -- out=<dir> state=full things=all [ppm=520] [spp=24]
#   bun models/shed-sheet.ts <dir>    puts them in public/assets/hive/shed/, and says where everything is
#
# state=lived is the dusty one with your own things in as well: only models/shed-room.py wants that.
# Parcels, the first box of bees, the catalogue and the sheet are in the bare one, and the rest in full.
# ppm is pixels to a metre: 200 with spp=16 is a quick look, about a minute each. The real thing
# is about 15 minutes each. faces=door only does that wall (faces= does none), things=order,map only
# those, and state=desk is the bench from above, for reading the post on.
# The queens' roll and the jars are drawn by the page. The papers are drawn by models/shed/draw.ts.
# The suit's cloth is hung by Blender, which takes a minute, and is kept in <dir> for next time.
import bpy, math, sys, os, random, json
from mathutils import Vector as V, Matrix, noise as NZ
from mathutils.geometry import delaunay_2d_cdt
arg = dict(a.split('=', 1) for a in sys.argv[sys.argv.index('--') + 1:] if '=' in a)
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); ART = REPO + '/models/shed'
OUT, ONLY, PPM, SPP = arg['out'], arg['only'].split(',') if 'only' in arg else None, int(arg.get('ppm', 836)), int(arg.get('spp', 24))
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
W_NUC = [wood(f'nuc{i}', (.44, .29, .165), (.22, .12, .055), 180, 0, .7, .52, .6, paint=c, chip=.36, grime=.3) for i, c in enumerate([(.20, .33, .30) if 'state=full' in sys.argv else (.50, .565, .52), (.62, .43, .13), (.46, .17, .10)])]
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
SETS = {}
class kept(made):   # everything made inside it is one thing, with a picture of its own
    def __init__(s, *names): s.M, s.names = Matrix(), names
    def __exit__(s, *_):
        for n in s.names: SETS.setdefault(n, []).extend(o for o in coll.objects if o not in s.was)
def T(x, y, z, turn=0, tip=0, roll=0): return Matrix.Translation(V((x, y, z))) @ Matrix.Rotation(turn, 4, 'Z') @ Matrix.Rotation(tip, 4, 'X') @ Matrix.Rotation(roll, 4, 'Y')

# ---- the room: x is along the wall, y into it (wall at 0), z up. Bench top at .92 ----
W, VH, D, MID = 7.2, 2.75, 3.2, 1.68   # this many metres of wall, seen from this far and this high
TOP = .92; WX, WZ, WW, WH = 0, 1.66, 1.06, .74   # the window
QUEENS, JARS = (-3.35, -1.35, 1.30, 2.72), (.82, 1.92, .92, 2.72)   # the page draws what's here: the family tree on bare boards, and a case of shelves standing on the bench, CASE deep
CASE, CTOP = .20, 2.455; TREE = (.175, .194, .158, .206, .177, .168, .198, .154, .192, .210, .168)   # the widths of the boards in the tree's own picture, so they're the same boards up close
WL, WR, WB, WT = WX - WW / 2, WX + WW / 2, WZ - WH / 2, WZ + WH / 2
with kept('wall'):
    nails = []; WIDE = [.17, .165, .18, .175, .16, *TREE]; x = -3.35 - sum(WIDE[:5])
    while x < 4.2:
        w = WIDE.pop(0) if WIDE else rnd.uniform(.150, .200); cx = x + w / 2; g_ = .004 if rnd.random() < .8 else .007; y = rnd.uniform(-.0015, .0015); rz = rnd.uniform(-.007, .007)
        KN = rnd.choice((0, 0, 0, 1, 1))
        if cx + w / 2 > WL - .03 and cx - w / 2 < WR + .03: box(cx, y, WB / 2, w - g_, .024, WB, W_WALL, .0035, (0, 0, rz), wob=.0008); box(cx, y, (WT + 3.3) / 2, w - g_, .024, 3.3 - WT, W_WALL, .0035, (0, 0, rz), wob=.0008)
        else: box(cx, y, 1.65, w - g_, .024, 3.3, W_WALL, .0035, (0, 0, rz), wob=.0008, knots=KN)
        for z in (.62, 1.595, 2.300, 2.70):
            if not (WB - .1 < z < WT + .08 and WL - .1 < cx < WR + .1): nails += [(cx + s * w * .3 + rnd.uniform(-.006, .006), -.0125, z + rnd.uniform(-.008, .008)) for s in (-1, 1)]
        x += w
    for n_ in nails: o = cyl(*n_, .0042 + rnd.random() * .0008, .003, IRON, (pi / 2 + rnd.uniform(-.2, .2), 0, 0), 12, bev=.0012)
    felt = mat('felt', Base_Color=(.010, .007, .005), Roughness=1)   # behind the boards, so the only daylight's at the window, and 1 or 2 cracks
    for xa, xb, za, zb in ((-6, WL, 0, 6), (WR, 6, 0, 6), (WL, WR, 0, WB), (WL, WR, WT, 6)): box((xa + xb) / 2, .032, (za + zb) / 2, xb - xa, .02, zb - za, felt, .001, knots=0)
    def crack(x, za, zb, k):   # the sun behind a gap in the boards
        e = mat('sun', Base_Color=(0, 0, 0)); b = e.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = (1, .62, .26, 1); b.inputs['Emission Strength'].default_value = k; box(x, .0195, (za + zb) / 2, .012, .002, zb - za, e, .0005, knots=0)
    box(0, -.055, 2.835, 8.4, .11, .125, W_BEAM, .007, wob=.004)
    for x in (-3.1, -1.2, .72, 2.62): cyl(x, -.113, 2.835 + rnd.uniform(-.015, .015), .009, .006, IRON, (pi / 2, 0, 0), 20)
    # window: painted a long time ago, and the paint's going
    box(WX, -.034, WT + .034, WW + .15, .05, .068, W_FRAME, .005, wob=.0008); box(WX, -.044, WT + .075, WW + .19, .072, .018, W_FRAME, .005, wob=.0008)
    for s in (-1, 1): box(WX + s * (WW / 2 + .034), -.030, WZ, .068, .046, WH, W_FRAME, .005, wob=.0008); box(WX + s * (WW / 2 - .009), .018, WZ, .018, .05, WH, W_FRAME, .003)
    box(WX, .018, WT - .009, WW, .05, .018, W_FRAME, .003); box(WX, .018, WB + .009, WW, .05, .018, W_FRAME, .003)
    box(WX, .012, WZ, .026, .036, WH, W_FRAME, .005); [box(WX + s * (WW / 4 + .002), .010, WZ + .02, WW / 2 - .022, .034, .024, W_FRAME, .005) for s in (-1, 1)]
SILL = WB + .004
with kept('sill'): box(WX, -.072, WB - .012, WW + .24, .17, .032, W_FRAME, .009, wob=.0016); box(WX, -.03, WB - .055, WW + .15, .036, .055, W_FRAME, .005, wob=.0008)
# the bench: 3 planks and an apron, with a shelf under it
with kept('top', 'front'):
    for i, (y, w) in enumerate(((-.108, .218), (-.325, .21), (-.545, .222))): box(.3 - i * .3, y, TOP - .0275, 9, w - .004, .055, W_BENCH, .007, wob=.0022)
    box(.1, -.628, TOP - .118, 9, .028, .12, W_BENCH, .005, wob=.0018)
with kept('front'):
    for x in (-2.72, -.92, .88, 2.70):
        for y in (-.585, -.08): box(x, y, .42, .092, .085, .84, W_BEAM, .006, wob=.002)
        for z in (-.09, -.145): cyl(x + (z + .11) * .5, -.643, TOP + z, .0055, .004, IRON, (pi / 2, 0, 0), 14)
with kept('top'): box(0, -.33, TOP - .040, 9, .60, .02, felt, .001, knots=0)
# the end walls, and what's overhead
with kept('ends'):
    for s_ in (-1, 1):
        y = .03
        while y > -2.1: w = rnd.uniform(.145, .195); box(s_ * 3.613, y - w / 2, 1.65, .024, w - .004, 3.3, W_WALL, .0035, wob=.0008, knots=rnd.choice((0, 1, 1, 2))); y -= w
        box(s_ * 3.63, -1, 1.65, .01, 2.4, 3.4, felt, .001, knots=0); box(s_ * 3.588, -1.05, 2.835, .03, 2.1, .125, W_BEAM, .007, wob=.004); box(s_ * 3.59, -1.02, 1.5, .025, .10, 3, W_BEAM, .006, wob=.003)
with kept('roof'):
    box(0, -.4, 3.01, 7.4, 1, .02, felt, .001, knots=0)
    for i in range(6): box(0, -.05 - i * .15, 2.985, 7.4, .146, .02, W_WALL, .003, wob=.0008)
    for i in range(9): box(-3.3 + i * .825, -.42, 2.937, .07, .86, .075, W_BEAM, .005, wob=.002)
with kept('under'):
    for y in (-.18, -.36, -.54): box(0, y, .24, 8, .165, .024, W_DARK, .004, wob=.001)

# ---- on the bench and the wall, from the left ----
def screw(x, y, z, r=.005, m=STEEL): cyl(x, y, z, r, .003, m, (pi / 2, 0, 0), 16, bev=.001); box(x, y - .0016, z, r * 1.5, .001, .001, BLACK, .0003, (0, rnd.random() * 3, 0), knots=0)
def shaving(x, y, z, r, turns, w, tip=0):   # off the plane
    n = int(turns * 22); a0 = rnd.random() * 6; vs = []
    for i in range(n + 1): a = a0 + i / 22 * math.tau; q = r * (.55 + .6 * i / n); vs += [(math.cos(a) * q + i / n * r * .5, -w / 2 + i / n * w * .5, math.sin(a) * q), (math.cos(a) * q + i / n * r * .5, w / 2 + i / n * w * .5, math.sin(a) * q)]
    o = mesh('sh', vs, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(n)], SHAVE); o['heart'] = (.0, -.05, .1); [o.__setitem__(f'k{i}', (50.0, 50.0, .0001)) for i in (1, 2, 3)]; o.matrix_world = T(x, y, z + r * 1.05, rnd.random() * 6, tip); return o
SHAVE = plain('shave', (.74, .52, .30), .7, .12, 60, .0003, Transmission_Weight=0.0)
with kept('crock'), made(T(-3.17, -.25, TOP)):   # a stoneware crock of tools
    STICK = plain('stick', (.48, .30, .155), .7, .22, 30, .0004); ST = plain('stone', (.42, .33, .22), .38, .16, 14, .0004, Coat_Weight=.35); ST2 = plain('stone2', (.20, .10, .045), .3, .3, 12, .0004, Coat_Weight=.5)
    wo = lambda r, z, a, s: (r * (1 + .006 * math.sin(z * 240) + .004 * math.sin(a * 3)), z)
    lathe(smooth([(.0, .002), (.066, .002), (.074, .012), (.079, .06), (.080, .11)], 7), ST, 72, wo); lathe(smooth([(.080, .11), (.078, .145), (.072, .160), (.076, .168), (.077, .176), (.072, .178), (.068, .170), (.068, .10), (.0, .09)], 7), ST2, 72, wo)
    tube([(.02, .01, .05), (.045, .03, .17), (.075, .045, .265)], .0075, STICK); ball(.088, .052, .29, .025, STICK, (.95, .35, 1.25))
    tube([(-.02, .01, .05), (-.035, .02, .18), (-.06, .03, .29)], .0065, LEATHER); box(-.068, .033, .318, .032, .006, .06, STEEL, .002, (0, -.22, 0)); tube([(.0, -.02, .05), (.004, -.03, .18), (.012, -.035, .25)], .0065, BLUE); tube([(.012, -.035, .25), (.018, -.037, .325)], .0028, STEEL)
    for i in range(3): a = i * 1.1; tube([(.01, .03, .1), (.004 + .02 * i, .04, .24), (-.02 + .035 * i, .05, .315 + .01 * i)], .0025, STICK)
with kept('plane'):
    with made(T(-2.76, -.42, TOP, .22)):   # a plane, and what it's taken off
        box(0, 0, .021, .235, .058, .034, W_DARK, .005); box(0, 0, .003, .24, .060, .006, STEEL, .001); box(.025, 0, .056, .006, .046, .085, STEEL, .001, (0, -.62, 0)); box(.006, 0, .050, .055, .040, .022, BRASS, .006, (0, -.62, 0))
        lathe(smooth([(0, 0), (.010, 0), (.009, .012), (.015, .026), (.014, .036), (0, .043)], 6), W_OLD, 32, at=(-.082, 0, .037)); tube([(.075, 0, .035, 1.3), (.083, 0, .066, 1), (.074, 0, .095, 1.05), (.056, 0, .108, .8)], .0115, W_OLD)
with kept('top'):
    for x, y, r in ((-2.95, -.52, .016), (-2.89, -.40, .020), (-3.02, -.44, .013), (-2.60, -.55, .017), (-2.55, -.43, .012), (-2.93, -.30, .015)): shaving(x, y, TOP, r, rnd.uniform(1.2, 2.4), rnd.uniform(.018, .03), rnd.uniform(-.3, .3))
    for i in range(60): box(rnd.gauss(-2.75, .28), rnd.uniform(-.62, -.1), TOP + .001, rnd.uniform(.004, .012), .0018, .0006, SHAVE, .0002, (0, 0, rnd.random() * 3), knots=0)
# the radio
BAK = plain('bakelite', (.36, .050, .024), .22, .22, 7, 0, Coat_Weight=.6, Coat_Roughness=.12)
with kept('radio'), made(T(2.13, -.24, TOP, -.05)):
    for s in (-1, 1): box(s * .11, 0, .005, .03, .10, .012, BLACK, .003, knots=0)
    box(0, 0, .113, .33, .135, .205, BAK, .034, knots=0); box(0, -.0655, .113, .296, .012, .172, CREAM, .005, knots=0)
    gr = G(mat('grille', Roughness=.95)); u = gr.xyz(gr.co); wv = gr.f('MULTIPLY', gr.f('ADD', gr.f('SINE', gr.f('MULTIPLY', u[0], 1700)), gr.f('SINE', gr.f('MULTIPLY', u[1], 1700))), .25); gr.bump(wv, .001); gr.end(Base_Color=gr.mix(gr.f('ADD', .5, wv), (.26, .16, .07), (.56, .39, .18)))
    box(-.062, -.0715, .113, .150, .006, .150, gr.m, .003, knots=0)
    for i in range(7): box(-.062, -.0765, .053 + i * .02, .152, .006, .0055, BRASS, .002, knots=0)
    DIAL = plain('dial', (.74, .60, .34), .35, .1, 20); cyl(.082, -.0725, .140, .046, .006, BRASS, (pi / 2, 0, 0), 64); cyl(.082, -.0755, .140, .041, .004, DIAL, (pi / 2, 0, 0), 64)
    for i in range(19): a = math.radians(-120 + i * 13.3); q = .034 if i % 3 else .032; box(.082 + math.sin(a) * q, -.0778, .140 + math.cos(a) * q, .0011, .0006, .0085 if i % 3 == 0 else .005, BLACK, .0002, (0, a, 0), 'z', knots=0)
    box(.082 + .010, -.0785, .140 + .014, .0015, .001, .036, mat('hand', Base_Color=(.6, .04, .02), Roughness=.4), .0004, (0, .62, 0), 'z', knots=0); cyl(.082, -.080, .140, .006, .006, BRASS, (pi / 2, 0, 0), 24)
    for x in (.056, .108): cyl(x, -.080, .058, .0155, .018, BRASS, (pi / 2, 0, 0), 40, .0135); box(x, -.0895, .066, .0015, .001, .010, BLACK, .0003, knots=0)
    tube([(-.10, .0, .205), (-.10, .0, .245), (-.075, 0, .257), (.075, 0, .257), (.10, .0, .245), (.10, .0, .205)], .0065, LEATHER); tube([(.145, .045, .2), (.20, .06, .36), (.235, .065, .47)], .0017, TIN); ball(.235, .065, .472, .0045, TIN)
# the map, folded in 6 and pinned
with kept('wall'):
    MAPX, MAPZ, MW, MH = -.95, 1.78, .52, .83
    def lie(u, v): cr = lambda t, a: .0035 * max(0, 1 - abs(t - a) * 16); c = max(0, abs(u - .5) * 2 - .5) ** 2; return .004 + cr(u, .5) - cr(v, .333) + cr(v, .667) + .05 * c * max(0, .42 - v) ** 1.2 * (1.6 if u > .5 else .9) + .012 * c * (1 - abs(v - .5)) + .0016 * NZ.noise(V((u * 7, v * 9, 3)))
    o = surf(MW, MH, picture('map', ART + '/map.png'), lie, 60, 90); o.rotation_euler = (pi / 2, -.012, 0); o.location = (MAPX, -.0135, MAPZ); s_ = o.modifiers.new('s', 'SOLIDIFY'); s_.thickness = .0006
    PINS = [enamel(f'pin{i}', c, 0) for i, c in enumerate([(.50, .035, .02), (.05, .16, .10), (.62, .40, .06), (.50, .035, .02)])]
    for m, a, b in zip(PINS, (-.238, .236, -.243, .238), (.395, .391, -.396, -.02)):
        if m is PINS[3]: continue
        with made(T(MAPX + a, -.018, MAPZ + b, rnd.uniform(-.3, .3), rnd.uniform(-.25, .1))): lathe(smooth([(0, .022), (.0062, .021), (.0070, .018), (.0042, .013), (.0044, .007), (.0078, .003), (.0076, .001), (0, 0)], 4), m, 24).rotation_euler = (pi / 2, 0, 0)
    # lavender and seed heads, drying off the beam
    def dried(x, z, n, l, stem, bud, k, spread=.2):
        vs, fs, bv, bf = [], [], [], []
        def tri(p, q, r, V_, F):
            d = (q - p).normalized(); s = d.orthogonal().normalized(); t = d.cross(s); b = len(V_); V_ += [tuple(c + (s * math.cos(a) + t * math.sin(a)) * w) for c, w in ((p, r), (q, r * .7)) for a in (0, 1.57, 3.14, 4.71)]; F += [(b + i, b + (i + 1) % 4, b + 4 + (i + 1) % 4, b + 4 + i) for i in range(4)] + [(b + 7, b + 6, b + 5, b + 4)]
        for i in range(n):
            a, r = rnd.random() * 6.283, math.sqrt(rnd.random()); L = l * rnd.uniform(.8, 1.08); d = V((math.cos(a) * r * spread, math.sin(a) * r * spread * .5, -1)).normalized(); up = V((x - d.x * .12, -.075 - d.y * .12, z + .085)); p0 = up; tie = V((x + d.x * .02 + math.cos(a) * r * .011, -.075 + math.sin(a) * r * .010, z)); tri(p0, tie, .0011, vs, fs); mid = tie + d * L * .5 + V((0, 0, .004)); end = tie + d * L + V((d.x * .02, 0, -.004)); tri(tie, mid, .0011, vs, fs); tri(mid, end, .0010, vs, fs); k(end, (end - mid).normalized(), tri, bv, bf)
        mesh('st', vs, fs, stem); mesh('bu', bv, bf, bud); [tube([(x + math.cos(j) * .0125, -.075 + math.sin(j) * .0115, z - .006 + c * .004 + j * .0005) for j in range(0, 8)], .0014, TWINE) for c in range(4)]; tube([(x + .004, -.08, z + .01), (x, -.10, z + .10), (x, -.114, z + .16)], .0014, TWINE)
    def lav(e, d, tri, V_, F):
        for j in range(17): a = j * 2.4; h = j * .0033; p = e - d * h; o_ = V((math.cos(a), math.sin(a), 0)) * .0034; tri(p + o_ * .4, p + o_ * 1.35 + d * .0045, .0021 * rnd.uniform(.8, 1.2), V_, F)
    def poppy(e, d, tri, V_, F): [tri(e + d * h, e + d * (h + .0045), r, V_, F) for h, r in ((-.004, .004), (0, .0085), (.004, .0105), (.008, .0105), (.012, .009), (.016, .0105))]
    dried(-1.055, 2.63, 95, .27, plain('stem', (.24, .25, .13), .9, .2, 40), plain('lavender', (.21, .145, .33), .9, .3, 90), lav, .24); dried(-.80, 2.65, 26, .24, plain('stem2', (.40, .30, .15), .9, .2, 40), plain('poppy', (.38, .29, .16), .8, .25, 70), poppy, .34)
# the field guide, open at its contents
TILT = math.radians(21); GX = -.24; BM = T(GX, -.375, TOP + .092, 0, TILT); BW, BH = .56, .40
def page(u, v): a = abs(u - .5) * 2; return .030 * (1 - math.exp(-a * 11)) * (1 - .55 * a ** 1.6) + .0014 * NZ.noise(V((u * 5, v * 4, 1))) + (.010 * max(0, u - .86) / .14 * max(0, .3 - v) / .3 if u > .5 else 0)
with kept('guide'):
    with made(BM):
        bk = picture('guide', ART + '/guide.png'); g = G(mat('leaves', Roughness=.95)); lz = g.f('SINE', g.f('MULTIPLY', g.f('ADD', g.xyz(g.co)[2], g.f('MULTIPLY', g.noise(g.co, (3, 3, 3)), .003)), 5200)); g.end(Base_Color=g.mix(g.step(lz, -.6, .6), (.40, .29, .16), (.80, .69, .48))); EDGE = g.m
        CV = plain('cover', (.072, .145, .098), .62, .2, 30, .0006); box(0, 0, -.018, BW + .026, BH + .024, .007, CV, .003, knots=0); surf(BW, BH, bk, page, 90, 24)
        n = 60; pr = [((i / n - .5) * BW, page(i / n, .0)) for i in range(n + 1)]; pr2 = [((i / n - .5) * BW, page(i / n, 1)) for i in range(n + 1)]   # the edges of all the pages
        for y, P_ in ((-BH / 2, pr), (BH / 2, pr2)): mesh('e', [(x, y, z) for x, z in P_] + [(x * 1.004, y - .003 * (1 if y < 0 else -1), -.0145) for x, z in P_], [(i, n + 1 + i, n + 2 + i, i + 1) for i in range(n)], EDGE)
        for s in (0, 1): u = s; mesh('e', [((u - .5) * BW, (j / 20 - .5) * BH, page(u, j / 20)) for j in range(21)] + [((u - .5) * BW * 1.01, (j / 20 - .5) * BH, -.0145) for j in range(21)], [(j, j + 1, 22 + j, 21 + j) for j in range(20)], EDGE)
        RIB = cloth('ribbon', (.46, .030, .018), 900, .2, .5); vs = []; path = smooth([(.0, .215, .001), (.0, .15, .004), (.001, 0, .004), (.002, -.15, .004), (.003, -.2, .003), (.006, -.222, -.012), (.012, -.245, -.036)], 6); [vs.extend([(x - .0055, y, z), (x + .0055, y, z)]) for x, y, z in path]; mesh('r', vs, [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(path) - 1)], RIB)
box(GX, -.215, TOP + .05, .44, .05, .09, W_OLD, .005)
PEN = enamel('pencil', (.62, .33, .03), 0)
def pencil(M):
    with made(M): cyl(0, 0, 0, .0038, .150, PEN, (0, pi / 2, 0), 6, bev=.0003); cyl(.0815, 0, 0, .0038, .013, W_NEW, (0, pi / 2, 0), 12, .0012, .0003); cyl(.090, 0, 0, .0012, .005, BLACK, (0, pi / 2, 0), 8, .0003, .0001); cyl(-.079, 0, 0, .0041, .010, BRASS, (0, pi / 2, 0), 16); cyl(-.088, 0, 0, .0037, .009, plain('rub', (.60, .22, .17)), (0, pi / 2, 0), 16)

# an enamel mug, still warm, and where it's stood before
with kept('mug'):
    with made(T(.70, -.35, TOP, .3)):
        lathe(smooth([(0, .002), (.034, .002), (.038, .006), (.0405, .02), (.0405, .076), (.0415, .081)], 6), CREAM, 64); lathe([(.0415, .081), (.0432, .0825), (.0432, .0845), (.0415, .0855), (.0398, .084), (.0395, .080)], BLUE, 64); lathe([(.0395, .080), (.0385, .06), (.0385, .02)], CREAM, 64); cyl(0, 0, .066, .0385, .002, plain('tea', (.20, .075, .018), .08, .1), bev=.0002)
        tube([(.040, 0, .070), (.060, 0, .073), (.070, 0, .056), (.068, 0, .034), (.054, 0, .022), (.040, 0, .024)], .0046, CREAM); tube([(.040, 0, .070), (.052, 0, .0735), (.062, 0, .068)], .0048, BLUE)
STAIN = G(mat('ring', Base_Color=(.05, .022, .008), Roughness=.35)); STAIN.end(Alpha=STAIN.step(STAIN.noise(STAIN.co, (24, 24, 24), 3), .3, .7, (.1, .75)))
with kept('top'):
  pencil(T(.17, -.56, TOP + .0045, .5))
  for x, y in ((.63, -.52), (-1.95, -.50), (-1.62, -.40), (1.0, -.52)): lathe([(.0345, .0006), (.0375, .0008), (.0385, .0006)], STAIN.m, 64, at=(x, y, TOP + .0012))
# a hive tool and the brush, by the book, and propolis where it's been scraped off
def hivetool(M):
    pr = [(-.128, .019), (-.120, .021), (-.095, .013), (-.03, .0105), (.06, .0115), (.095, .017), (.118, .022), (.125, .0225)]; f = lambda x: .0022 + (.020 * ((-x - .095) / .033) ** 1.6 if x < -.095 else 0) + (.004 * ((x - .09) / .035) ** 2 if x > .09 else 0); P_ = smooth(pr, 8); vs = []
    for x, w in P_: t = .0014 if x < .1 else .0014 * max(.15, (.126 - x) / .026); vs += [(x, -w, f(x) - t), (x, w, f(x) - t), (x, w, f(x) + t), (x, -w, f(x) + t)]
    n = len(P_); fs = [(4 * i + j, 4 * i + (j + 1) % 4, 4 * i + 4 + (j + 1) % 4, 4 * i + 4 + j) for i in range(n - 1) for j in range(4)] + [(0, 3, 2, 1), (4 * n - 4, 4 * n - 3, 4 * n - 2, 4 * n - 1)]
    TL = plain('toolpaint', (.50, .055, .018), .4, .2, 30, .0003, Coat_Weight=.3)
    with made(M): o = mesh('t', vs, fs, STEEL, None, False); o.data.materials.append(TL); [setattr(q, 'material_index', 1) for q in o.data.polygons if -.085 < q.center.x < .055]; cyl(.108, 0, f(.108) + .0013, .0045, .0008, BLACK, n=20, bev=.0001)
with kept('top'): hivetool(T(-.72, -.53, TOP + .001, -.20))
def brush(M, hairs=150):
    with made(M):
        box(-.06, 0, 0, .17, .023, .012, W_OLD, .0055); box(.085, 0, 0, .15, .030, .013, W_OLD, .004); cyl(-.128, 0, 0, .004, .0135, BLACK, n=16, bev=.0002); vs, fs = [], []
        for i in range(hairs * 9):
            x = .018 + rnd.random() * .135; z = rnd.uniform(-.0045, .0045); l = .062 * rnd.uniform(.86, 1.04); q = rnd.gauss(0, .006); b = len(vs); r = .00042; w = rnd.gauss(0, .004); vs += [(x - r, -.013, z), (x + r, -.013, z), (x + q * .5 + r, -.013 - l * .6, z * 1.5), (x + q * .5 - r, -.013 - l * .6, z * 1.5), (x + q + r * .5, -.013 - l, z * 1.8 + w), (x + q - r * .5, -.013 - l, z * 1.8 + w)]; fs += [(b, b + 1, b + 2, b + 3), (b + 3, b + 2, b + 4, b + 5)]
        mesh('h', vs, fs, plain('hair', (.72, .55, .30), .7, .3, 60))
with kept('top'):
  for i in range(26): x, y = (rnd.gauss(-.55, .16), rnd.gauss(-.53, .05)) if i < 16 else (rnd.gauss(2.6, .2), -.61); ball(x, max(-.63, min(-.42, y)), TOP + .0008, rnd.uniform(.0015, .0055), PROP, (1.2, 1, .4), .5)
# on nails between the window and the jars: the brush, and a coil of wire
with kept('wall'):
    NX_ = .705; cyl(NX_, -.024, 2.085, .0028, .03, IRON, (pi / 2 - .2, 0, 0), 10, bev=.0006); brush(T(NX_, -.028, 1.955, 0, pi / 2) @ Matrix.Rotation(-pi / 2 - .03, 4, 'Z') @ Matrix.Rotation(pi, 4, 'X') @ Matrix.Rotation(pi, 4, 'Z'))
    cyl(NX_ + .005, -.024, 1.665, .0028, .03, IRON, (pi / 2 - .2, 0, 0), 10, bev=.0006)
    for i in range(7): r = .058 + rnd.uniform(-.004, .004); ox, oz, sq = rnd.uniform(-.005, .005), rnd.uniform(-.004, .004), rnd.uniform(.94, 1.0); tube([(NX_ + .005 + ox + math.sin(a / 24 * math.tau) * r * sq, -.020 - i * .0012 + .002 * math.sin(a), 1.663 - r + oz + math.cos(a / 24 * math.tau) * r, 1) for a in range(26)], .0011, BRASS if i < 5 else COPPER, 4)
    tube([(NX_ - .035, -.03, 1.575), (NX_ - .03, -.034, 1.565), (NX_ - .045, -.028, 1.555), (NX_ - .05, -.022, 1.59), (NX_ - .028, -.02, 1.58), (NX_ - .02, -.035, 1.545)], .0011, BRASS)
# the smoker
SM = (2.965, -.27)
with kept('smoker'), made(T(*SM, TOP, .12)):
    def beat(r, z, a, s): return (r + .0012 * NZ.noise(V((math.cos(a) * 3, math.sin(a) * 3, z * 26))) + (.0016 * math.exp(-((z - .018) / .003) ** 2) + .0016 * math.exp(-((z - .135) / .003) ** 2)) * (r > .04), z)
    SOOT = metal('soot', (.50, .49, .47), (.045, .036, .028), .42, .8, 2.2); lathe([(0, .004), (.048, .004)] + [(.050, .006 + i * .0025) for i in range(63)] + [(.0515, .164), (.0515, .167), (.049, .168)], SOOT, 72, beat)
    lathe(smooth([(.0525, .160), (.0535, .163), (.0535, .176), (.051, .180), (.043, .200), (.026, .226), (.017, .240)], 6), SOOT, 72, beat); tube([(-.004, 0, .232, 1.15), (-.012, 0, .252, 1), (-.034, 0, .272, .92), (-.056, 0, .280, .8)], .0165, SOOT); ball(-.060, 0, .281, .0118, BLACK, (.4, 1, 1))
    for z in (.045, .115): lathe([(.0585, z - .0016), (.0601, z), (.0585, z + .0016), (.0569, z), (.0585, z - .0016)], IRON, 60)
    for i in range(10): a = i / 10 * math.tau; tube([(math.cos(a) * .0585, math.sin(a) * .0585, .004), (math.cos(a) * .0585, math.sin(a) * .0585, .12)], .0013, IRON)
    for s, r_ in ((0, -.05), (1, .13)): box(.078 + s * .042, 0, .092, .009, .088, .150, W_OLD, .003, (0, r_, 0))
    fold = lambda t: abs((t * 4) % 2 - 1); vs = []; K = 28
    for i in range(17):
        t = i / 16; X_ = .081 + t * .036; e = .0075 * fold(t)
        for j in range(K): a = j / K * math.tau; c, s = math.cos(a), math.sin(a); y = math.copysign(min(1, abs(c) * 1.35), c) * (.040 - e); z = math.copysign(min(1, abs(s) * 1.35), s) * (.071 - e); vs.append((X_ + (z * .11 * (t * 2 - .45)), y, .092 + z))
    mesh('bel', vs, [(i * K + j, i * K + (j + 1) % K, (i + 1) * K + (j + 1) % K, (i + 1) * K + j) for i in range(16) for j in range(K)], LEATHER); cyl(.063, 0, .038, .007, .03, TIN, (0, pi / 2, 0), 20)
    for z in (.03, .155): cyl(.1275 + (.092 - z) * -.13, 0, z, .003, .003, BRASS, (0, pi / 2, 0), 12)
# the slate, under the map. What's chalked on it is the page's
SX_, SW, SH = -.925, .50, .295
g = G(mat('slate')); n1 = g.noise(g.co, (7, 16, 5), 6, .66, 1.2); n2 = g.noise(g.co, (90, 30, 60), 4); st = g.noise(g.co, (3.5, 60, 22), 3); chalk = g.f('ADD', g.f('MULTIPLY', g.step(n1, .44, .72), .115), g.f('MULTIPLY', g.step(st, .55, .75), .05)); g.bump(n2, .0005); g.end(Base_Color=g.mix(chalk, (.020, .025, .025), (.62, .62, .57)), Roughness=g.f('ADD', .52, chalk)); SLATE = g.m
LEAN = math.radians(-8)
with kept('slate'), made(T(SX_, -.215, TOP + .001) @ Matrix.Rotation(LEAN, 4, 'X')):
    box(0, 0, SH / 2 + .03, SW + .02, .007, SH + .02, SLATE, .0005, knots=0)
    for s in (-1, 1): box(s * (SW / 2 + .015), -.003, SH / 2 + .03, .034, .020, SH + .062, W_OLD, .0045, wob=.0007); [screw(s * (SW / 2 + .015), -.0135, z, .0032, BRASS) for z in (.013, SH + .046)]
    for z in (.013, SH + .046): box(0, -.003, z, SW - .005, .018, .034, W_OLD, .0045, wob=.0007)
CH = plain('chalk', (.80, .78, .70), .95, .08, 60, .0006)
with kept('top'):
    for x, y, l, a in ((-1.02, -.40, .042, .3), (-.955, -.43, .024, 1.2)): cyl(x, y, TOP + .0052, .0052, l, CH, (0, pi / 2, a), 18, bev=.001)
    with made(T(1.42, -.43, TOP + .0005, -.35)): o = surf(.17, .12, LINEN, lambda u, v: .006 + .010 * NZ.noise(V((u * 4, v * 4, 7))) + .007 * NZ.noise(V((u * 9, v * 7, 2))) + .012 * max(0, .7 - abs(u - .5) * 3) * max(0, 1 - abs(v - .4) * 3), 50, 40); s_ = o.modifiers.new('s', 'SOLIDIFY'); s_.thickness = .002
# the case the jars stand in. Only its ends are used: the page draws its front
with kept('case'):
    CW = wood('case', (.21, .125, .060), (.085, .043, .018), 200, .55, .8, .6, .7, (.40, .26, .14), .1); [box((JARS[0] + .040, JARS[1] - .040)[i], -CASE / 2, (TOP + CTOP) / 2, .022, CASE, CTOP - TOP, CW, .003, wob=.0008) for i in (0, 1)]; box((JARS[0] + JARS[1]) / 2, -.012, 1.68, 1.0, .012, 1.50, CW, .002); [box((JARS[0] + JARS[1]) / 2, -CASE / 2, TOP + .03 + i * .232, 1.0, CASE - .01, .022, CW, .003) for i in range(7)]
# twine, and beeswax cast in a block
with kept('twine'), made(T(-1.335, -.25, TOP + .045)):
    ball(0, 0, 0, .042, TWINE)
    for i in range(46):
        q = Matrix.Rotation(rnd.random() * 6.3, 4, 'Z') @ Matrix.Rotation(rnd.gauss(1.57, .5), 4, 'X') @ Matrix.Rotation(rnd.random() * 6.3, 4, 'Y'); r = .0425 + rnd.random() * .0025; of = rnd.uniform(-.016, .016); rr = math.sqrt(r * r - of * of); tube([tuple(q @ V((math.cos(a / 16 * math.tau) * rr, math.sin(a / 16 * math.tau) * rr, of))) for a in range(18)], .0015, TWINE, 4)
    tube([(.03, -.03, -.03), (.06, -.09, -.042), (.02, -.15, -.0435), (-.06, -.17, -.0435), (-.08, -.23, -.0435), (-.02, -.26, -.0435)], .0015, TWINE)
def waxblock(x, y, z, a=.10, b=.065, c=.034, r=0):
    with made(T(x, y, z + c / 2, r)): box(0, 0, 0, a, b, c, WAX, .008, wob=.0016, knots=0); [box(0, -b / 2 + .0005, k * .0085, a * .72, .002, .0016, WAX, .0006, knots=0) for k in (-1, 1)]
with kept('wax'): waxblock(2.37, -.47, TOP, r=.25); waxblock(2.377, -.465, TOP + .034, r=-.12)

# ---- the right: the hive being built, the suit, then the packing end ----
def jointed(w, d, h, t=.021, n=7):   # a box with its corners cut into fingers, so you see the end grain
    f = h / n
    for s in (-1, 1): box(s * (w / 2 - t / 2), 0, h / 2, t, d - 2 * t, h, W_NEW, .0015); box(0, s * (d / 2 - t / 2), h / 2, w - 2 * t, t, h, W_NEW, .0015)
    for sx in (-1, 1):
        for sy in (-1, 1):
            for i in range(n): box(sx * (w / 2 - t / 2), sy * (d / 2 - t / 2), f * (i + .5), t, t, f - .0008, W_NEW, .0009, grain='xy'[i % 2])
def hexes():   # wax foundation: 5.4mm cells
    m = plain('found', (.82, .53, .15), .4, .1, 14, 0, Subsurface_Weight=.3, Subsurface_Scale=.004); g = G(m); x, y, z = g.xyz(g.co)[:3]; s = .0108
    def lat(a, b): u = g.f('SUBTRACT', g.f('FLOORED_MODULO', g.f('ADD', x, a), s), s / 2); w = g.f('SUBTRACT', g.f('FLOORED_MODULO', g.f('ADD', y, b), s * 1.732), s * .866); return g.f('SQRT', g.f('ADD', g.f('MULTIPLY', u, u), g.f('MULTIPLY', w, w)))
    d = g.f('MINIMUM', lat(9, 9), lat(9 + s / 2, 9 + s * .866)); g.bump(g.step(d, .0036, .0056), .002, 1); c = g.b.inputs['Base Color'].links[0].from_socket; g.end(Base_Color=g.mix(g.f('MULTIPLY', g.step(d, .0052, .003), .5), c, (.50, .24, .035))); return m
FOUND = hexes()
def comb_frame(M):   # 1 frame, hanging by its lugs from the middle of its top bar
    with made(M):
        box(0, 0, 0, .43, .022, .014, W_NEW, .0015); box(0, 0, -.216, .355, .018, .012, W_NEW, .0015); [box(s * .173, 0, -.110, .009, .022, .206, W_NEW, .0015) for s in (-1, 1)]; o = block(.337, .200, .0022, FOUND, .0005, knots=0); o.matrix_world = T(0, 0, -.108, 0, pi / 2)
        for z in (-.05, -.11, -.17): tube([(-.17, -.0016, z), (0, -.0018, z), (.17, -.0016, z)], .0004, TIN)
HX, HTURN = 2.655, .07
with kept('hive'), made(T(HX, -.37, TOP, HTURN)):
    box(0, 0, .011, .436, .436, .022, W_NEW, .003); box(0, -.226, .016, .16, .03, .010, W_NEW, .002)
    with made(T(0, 0, .022)):
        jointed(.43, .43, .195); box(0, -.2215, .115, .13, .014, .022, W_NEW, .004); box(0, -.216, .012, .11, .004, .018, BLACK, .001, knots=0)
        for i in range(3): comb_frame(T(0, .02 + i * .038, .186, 0))
        with kept('comb'): comb_frame(T(.0, -.05, .262, -.03, 0, .02))
    for s in (-1, 1): [cyl(s * .20, -.2155, .06 + i * .056, .0022, .002, STEEL, (pi / 2, 0, 0), 10, bev=.0005) for i in range(3)]
with kept('top'):
    with made(T(3.04, -.51, TOP, -.35)):   # the hammer
        tube([(-.15, 0, .016, 1.1), (-.05, 0, .015, .9), (.08, 0, .018, .8), (.13, 0, .019, .8)], .0125, W_OLD); cyl(.13, .018, .020, .013, .062, IRON, (pi / 2, 0, 0), 32); cyl(.13, -.018, .020, .0145, .012, STEEL, (pi / 2, 0, 0), 32); box(.13, .062, .020, .014, .036, .024, IRON, .004, knots=0)
    for i in range(15): x, y, a = 2.95 + rnd.random() * .3, -.55 - rnd.random() * .075, rnd.random() * 6; cyl(x, y, TOP + .0018, .0011, .034, STEEL, (pi / 2, 0, a), 8, bev=.0002); cyl(x + math.sin(a) * .017, y - math.cos(a) * .017, TOP + .003, .0028, .0010, STEEL, (pi / 2, 0, a), 10, bev=.0002)
    box(3.0, -.12, TOP + .010, .21, .085, .020, W_NEW, .0015, (0, 0, .16)); box(3.01, -.125, TOP + .029, .17, .06, .018, W_NEW, .0015, (0, 0, -.12))
# the suit, hung by Blender: a front and a back sewn round the edge, and let go
SX = 2.42
def suit():
    f = f'{OUT}/suit.json'
    if os.path.exists(f): d = json.load(open(f)); return d['v'], d['f']
    half = [(0, -.015), (.062, 0), (.075, .004), (.215, -.052), (.245, -.075), (.545, -.50), (.462, -.565), (.232, -.265), (.226, -.42), (.234, -.56), (.248, -.70), (0, -.715)]; ring = half + [(-x, z) for x, z in reversed(half[1:-1])]; B = []
    for (a, b), (c, d) in zip(ring, ring[1:] + ring[:1]): n = max(1, round(math.hypot(c - a, d - b) / .0095)); B += [(a + (c - a) * i / n, b + (d - b) * i / n) for i in range(n)]
    seg = [(V((*p, 0)), V((*q, 0))) for p, q in zip(ring, ring[1:] + ring[:1])]
    def off(p): p = V((*p, 0)); return min((p - (a + (b - a) * max(0, min(1, (p - a).dot(b - a) / (b - a).length_squared)))).length for a, b in seg)
    def inside(x, z): return sum((b != d) and ((b > z) != (d > z)) and x < (c - a) * (z - b) / (d - b) + a for (a, b), (c, d) in zip(ring, ring[1:] + ring[:1])) % 2
    I = [(i * .0095 + (j % 2) * .00475, -j * .0082) for i in range(-60, 60) for j in range(-1, 102)]; I = [p for p in I if inside(*p) and off(p) > .005]; pts = B + I
    v2, _, tr, *_ = delaunay_2d_cdt([V(p) for p in pts], [(i, (i + 1) % len(B)) for i in range(len(B))], [], 1, 1e-6); nb, N = len(B), len(v2)
    def opening(i): x, z = v2[i]; return i < nb and (z < -.70 or (z > -.012 and abs(x) < .063) or (abs(x) > .45 and abs((z + .5) * .083 + (abs(x) - .545) * -.065) < .002))
    puff = lambda i: .075 * min(1, off(v2[i]) / .11) ** .6; vs = [(p[0], -puff(i) if i >= nb else -.004 * opening(i), p[1]) for i, p in enumerate(v2)]; back = {}
    for i in range(N):
        if i < nb and not opening(i): back[i] = i
        else: back[i] = len(vs); vs.append((v2[i][0], puff(i) * .6 if i >= nb else .004, v2[i][1]))
    fs = [tuple(t) for t in tr] + [tuple(reversed([back[i] for i in t])) for t in tr]; o = mesh('suit', vs, fs, COTTON); o.location = (0, -.12, 1.96); pin = o.vertex_groups.new(name='pin')
    pin.add([i for i, (x, y, z) in enumerate(vs) if z > -.030 - max(0, abs(x) - .07) * .40 - .012 and abs(x) < .205], 1, 'REPLACE')
    wl = mesh('wl', [(-1, -.018, 0), (1, -.018, 0), (1, -.018, 3), (-1, -.018, 3)], [(0, 1, 2, 3)], BLACK); wl.modifiers.new('c', 'COLLISION'); wl.collision.thickness_outer = .004
    m = o.modifiers.new('c', 'CLOTH'); s = m.settings; s.quality = 7; s.mass = .22; s.tension_stiffness = s.compression_stiffness = 18; s.shear_stiffness = 6; s.bending_stiffness = .03; s.vertex_group_mass = 'pin'; s.air_damping = 1.5; s.shrink_min = -.10; m.collision_settings.use_self_collision = True; m.collision_settings.self_distance_min = .003; m.collision_settings.distance_min = .004; m.point_cache.frame_end = 90; sc.frame_end = 90
    for i in range(1, 91): sc.frame_set(i)
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); v = [tuple(round(c, 5) for c in o.matrix_world @ q.co) for q in e.vertices]; json.dump({'v': v, 'f': fs}, open(f, 'w')); bpy.data.objects.remove(o); bpy.data.objects.remove(wl); sc.frame_set(1); return v, fs
with kept('suit'):
    sv, sf = suit(); o = mesh('suit', [(x + SX, y, z) for x, y, z in sv], sf, COTTON); SUIT = o; m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = .0022; m = o.modifiers.new('d', 'SUBSURF'); m.levels = m.render_levels = 1; bpy.context.view_layer.update()
    from mathutils.bvhtree import BVHTree
    bvh = BVHTree.FromPolygons([V(p) for p in ((x + SX, y, z) for x, y, z in sv)], sf)
    def on_suit(x, z, up=.003): h = bvh.ray_cast(V((x, -1, z)), V((0, 1, 0)))[0]; return (x, (h.y if h else -.14) - up, z)
    zx = lambda z: SX + .004 * math.sin(z * 9); L_ = [on_suit(zx(z), z) for z in [1.925 - i * .0115 for i in range(57)]]; vs = []
    for q in L_: vs += [(q[0] - .011, q[1] + .0008, q[2]), (q[0], q[1] - .0015, q[2]), (q[0] + .011, q[1] + .0008, q[2])]
    mesh('tape', vs, [(3 * i + j, 3 * i + j + 1, 3 * i + j + 4, 3 * i + j + 3) for i in range(len(L_) - 1) for j in (0, 1)], LINEN); tube([(x, y - .0022, z) for x, y, z in L_], .0021, BRASS, 3); q = L_[9]; box(q[0], q[1] - .006, q[2] - .012, .007, .003, .026, BRASS, .0012, knots=0)
    def patch(xa, xb, za, zb, n=16):
        vs = [on_suit(xa + (xb - xa) * i / n, za + (zb - za) * j / n, .0035) for j in range(n + 1) for i in range(n + 1)]; o = mesh('p', vs, [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)], COTTON); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .0025
        tube([on_suit(xa, zb, .0055), on_suit((xa + xb) / 2, zb, .0065), on_suit(xb, zb, .0055)], .0016, LINEN)
    patch(SX - .150, SX - .050, 1.60, 1.715); patch(SX + .075, SX + .190, 1.33, 1.46); patch(SX - .195, SX - .080, 1.33, 1.46)
    cyl(SX, -.05, 2.10, .010, .10, W_OLD, (pi / 2 - .15, 0, 0), 24); tube([(SX, -.09, 2.10), (SX, -.1, 2.03), (SX, -.1, 1.965)], .002, IRON)
    def plait(r, z, a, s): return r + .0016 * math.sin(s * 520) * (r > .02) * .4, z + .0016 * math.sin(s * 520 + .25 * math.sin(a * 90)) + (.006 * math.sin(2 * a + .6) + .004 * math.sin(5 * a)) * max(0, r - .11) / .12
    hp = smooth([(.0, .118), (.045, .117), (.075, .110), (.094, .092), (.101, .055), (.105, .012), (.112, .001), (.145, -.004), (.19, -.006), (.226, .001), (.231, .000), (.228, -.004), (.19, -.0105), (.112, -.005)], 22); hat = lathe(hp, HAT, 200, plait); HM = T(SX, -.215, 2.055, .1, .50, .05)
    hat.matrix_world = HM; o = lathe(smooth([(.1075, .008), (.1085, .012), (.1062, .034), (.1045, .036)], 5), LEATHER, 120); o.matrix_world = HM
    # the veil, rolled up round the brim and down one side
    g = G(mat('veil', Roughness=.9)); a = g.f('ARCTAN2', g.xyz(g.co)[1], g.xyz(g.co)[0]); net = g.f('MAXIMUM', g.f('ABSOLUTE', g.f('SINE', g.f('MULTIPLY', a, 170))), g.f('ABSOLUTE', g.f('SINE', g.f('MULTIPLY', g.xyz(g.co)[2], 1000)))); g.end(Base_Color=(.018, .016, .016), Alpha=g.step(net, .55, .98, (.22, .62)))
    ve = lathe(smooth([(.200, .0), (.192, -.04), (.176, -.10), (.168, -.16), (.172, -.215), (.176, -.222)], 8), g.m, 220, lambda r, z, a, s: (r * (1 + .06 * math.sin(9 * a + 14 * z) * min(1, -z * 9) + .025 * math.sin(23 * a) * min(1, -z * 6)), z - .014 + math.sin(a) * r * .33 * (1 + z / .222) + .012 * math.sin(4 * a) * min(1, max(0, -z * 5)))); ve.scale = (1, .62, 1); ve.location = (SX, -.175, 2.035)
# a shelf: a skep, and tins
with kept('shelf'):
    SHX, SHZ = 3.15, 1.70
    box(SHX, -.125, SHZ - .013, .70, .215, .026, W_OLD, .005, wob=.0015)
    for x in (SHX - .25, SHX + .25): box(x, -.026, SHZ - .10, .030, .022, .15, W_OLD, .004); box(x, -.10, SHZ - .037, .028, .15, .022, W_OLD, .004); box(x, -.075, SHZ - .092, .020, .018, .135, W_OLD, .003, (.72, 0, 0), 'z')
    P_ = smooth([(.0, .245), (.055, .236), (.105, .200), (.134, .145), (.142, .08), (.140, .02), (.138, .0), (.120, .0)], 40); PITCH = .0205
    def coil(r, z, a, s): q = (s + a / math.tau * PITCH) / PITCH; b = abs(math.sin(q * pi)) ** .55; st = .0012 * math.sin(a * 46 + math.floor(q) * 1.7 + (q % 1) * 1.6); k = (b - .6) * .0105 + st * b; return (r + k * min(1, r / .05), z + (k * .6 if r < .1 else 0))
    lathe(P_, SKEP, 300, coil, (2.985, -.145, SHZ)); lathe(smooth([(.0, .010), (.017, .006), (.021, -.002), (.012, -.012)], 5), SKEP, 40, at=(2.985, -.145, SHZ + .252))
    o = cyl(2.975, -.285, SHZ + .018, .024, .02, BLACK, (pi / 2, 0, 0), 24)
    with made(T(3.21, -.13, SHZ)):   # a tin of something, with its paper label
        lathe(can(.056, .135, .003), GREEN, 72); lathe([(.0585, .110), (.0592, .112), (.0592, .134), (.057, .139), (.0, .1395)], TIN, 72); lathe([(.0567, .030), (.0567, .095)], plain('label', (.70, .60, .40), .9, .15, 24), 72); lathe([(.0569, .036), (.0569, .038)], BLUE, 72); lathe([(.0569, .087), (.0569, .089)], BLUE, 72)
    lathe(can(.042, .075, .003), COPPER, 64, at=(3.315, -.10, SHZ)); lathe(can(.0435, .014, .002), BRASS, 64, at=(3.315, -.10, SHZ + .072)); waxblock(3.415, -.13, SHZ, .085, .06, .032, .2); waxblock(3.41, -.13, SHZ + .032, .085, .06, .032, -.1); waxblock(3.42, -.125, SHZ + .064, .085, .06, .032, .35)
# the tank the honey settles in, with a brass gate
with kept('tank'), made(T(3.31, -.31, TOP)):
    TK = metal('tank', (.66, .65, .62), (.40, .38, .34), .26, .25, .7, .0007); rib = lambda r, z, a, s: (r + (.0035 * sum(math.exp(-((z - c) / .0045) ** 2) for c in (.05, .235, .395)) + .0012 * NZ.noise(V((math.cos(a) * 2, math.sin(a) * 2, z * 9)))) * (r > .13), z)
    lathe([(0, .0), (.138, .0)] + [(.142, .004 + i * .0032) for i in range(132)] + [(.1455, .428), (.1455, .431), (.142, .4335)], TK, 120, rib); lathe(smooth([(.149, .420), (.150, .424), (.150, .438), (.147, .443), (.09, .452), (.0, .455)], 6), TK, 120, lambda r, z, a, s: (r, z + .001 * NZ.noise(V((math.cos(a) * r * 30, math.sin(a) * r * 30, 0))))); tube([(-.04, -.03, .452), (-.036, -.03, .478), (0, -.03, .487), (.036, -.03, .478), (.04, -.03, .452)], .0045, TIN)
    cyl(0, -.158, .068, .026, .045, BRASS, (pi / 2, 0, 0)); cyl(0, -.184, .068, .034, .009, BRASS, (pi / 2, 0, 0)); box(0, -.193, .075, .060, .007, .078, BRASS, .003, knots=0); cyl(.022, -.199, .104, .007, .009, BRASS, (pi / 2, 0, 0), 24); tube([(-.02, -.199, .108), (-.045, -.206, .122), (-.066, -.208, .124)], .0042, BRASS)
    for s in (-1, 1): tube([(s * .143, -.03, .33), (s * .168, -.035, .335), (s * .172, -.035, .29), (s * .166, -.035, .25), (s * .143, -.03, .255)], .0045, TIN)
HONEY = mat('honey', Base_Color=(.85, .36, .03), Roughness=.06, Transmission_Weight=.7, IOR=1.48)
with kept('top'): ball(3.31, -.51, TOP + .022, .0048, HONEY, (1, 1, 1.5)); ball(3.312, -.51, TOP + .0012, .013, HONEY, (1.2, .9, .18), .3)
with kept('lids'), made(T(2.02, -.51, TOP, .1)):   # lids, cut from linen
    for i in range(6): o = lathe(smooth([(0, .0022), (.044, .002), (.052, .001), (.053, .0), (0, 0)], 4), LINEN, 60, lambda r, z, a, s: (r * (1 + .012 * math.sin(a * 5 + i) + .006 * math.sin(a * 31)), z + .0012 * math.sin(a * 4 + i * 2) * (r > .03))); o.location = (rnd.uniform(-.004, .004), rnd.uniform(-.004, .004), i * .0034)
# in the dark under it: the finished hive, supers waiting, a bucket
with kept('under'):
    bpy.ops.import_scene.gltf(filepath=REPO + '/public/assets/hive/models/hive.glb'); ms = [o for o in bpy.context.selected_objects if o.type == 'MESH']; bpy.context.view_layer.update()
    hc = mat('hc', Roughness=.65); t = hc.node_tree; vc = t.nodes.new('ShaderNodeVertexColor'); t.links.new(vc.outputs[0], t.nodes['Principled BSDF'].inputs['Base Color'])
    bb = [o.matrix_world @ V(c) for o in ms for c in o.bound_box]; lo = V([min(p[i] for p in bb) for i in range(3)]); hi = V([max(p[i] for p in bb) for i in range(3)]); k = .52 / (hi.z - lo.z); q = Matrix.Translation(V((1.98, -.38, .252))) @ Matrix.Rotation(pi + .12, 4, 'Z') @ Matrix.Scale(k, 4) @ Matrix.Translation(V((-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, -lo.z)))
    for o in ms:
        if o.data.color_attributes: vc.layer_name = o.data.color_attributes[0].name
        w0 = o.matrix_world.copy(); o.parent = None; o.matrix_world = q @ w0; o.data.materials.clear(); o.data.materials.append(hc)
    for x, z, w, m in ((-1.9, .252, .44, W_OLD), (-1.92, .405, .44, W_NUC[0]), (-1.88, .558, .44, W_OLD), (.0, .252, .46, W_OLD), (.03, .405, .46, W_NUC[1])): box(x, -.36, z + .074, w, .42, .148, m, .005, (0, 0, rnd.uniform(-.05, .05)), 'x', .0012); box(x, -.572, z + .10, .11, .012, .02, m, .004)
    with made(T(-.45, -.40, .252)): lathe([(0, .0), (.095, .0), (.098, .004)] + [(.099 + i * .0021, .008 + i * .0125) for i in range(18)] + [(.140, .228), (.139, .234), (.134, .228), (.12, .1)], TIN, 80); tube([(-.135, 0, .215), (-.12, -.09, .10), (0, -.15, .07), (.12, -.09, .10), (.135, 0, .215)], .003, IRON)
    with made(T(3.15, -.38, .252)): [box(0, -.19, .04 + i * .083, .52, .014, .070, W_OLD, .003) for i in range(3)]; [box(s * .245, 0, .125, .02, .38, .24, W_OLD, .003, grain='y') for s in (-1, 1)]
    with made(T(-3.0, -.38, .252)): lathe(smooth([(0, 0), (.10, .0), (.125, .03), (.135, .14), (.12, .24), (.07, .285), (.062, .30), (.066, .33), (.05, .335)], 6), ST, 72, wo)
# what a spider's made of the top corner of the window
with kept('wall'):
    def web(cx, cz, sx, sz, y, R=.15):
        WB_ = mat('web', Base_Color=(.8, .74, .62), Roughness=.6, Alpha=.55); A = [0, .24, .5, .78, 1.05, 1.32, 1.57]; at_ = lambda a, r: (cx + sx * math.cos(a) * r, y + .01 * math.sin(a * 2) * (r / R) ** 2, cz + sz * math.sin(a) * r)
        for a in A: tube([at_(a, 0), at_(a, R * .5), at_(a, R * (1 + .16 * math.sin(a * 5)))], .00035, WB_, 3)
        for j in range(2, 9):
            r = R * j / 9
            for a, b in zip(A, A[1:]): tube([at_(a, r), at_((a + b) / 2, r * .90), at_(b, r)], .00025, WB_, 3)
    web(WR - .02, WT - .02, -1, -1, .004); web(3.46, 2.765, -1, -1, -.10, .19)

# ---- what comes and goes: spare queens in boxes, and the post ----
def nuc(x, y, m, r):
    with made(T(x, y, TOP, r)) as q:
        box(0, -.222, .117, .225, .016, .222, m, .003, wob=.0008); box(0, .222, .117, .225, .016, .222, m, .003); [box(s * .112, 0, .117, .016, .455, .222, m, .003, grain='y') for s in (-1, 1)]; box(0, 0, .006, .246, .472, .012, W_OLD, .003)
        box(0, 0, .237, .247, .474, .022, W_OLD, .003, grain='y'); box(0, 0, .2525, .252, .480, .010, TIN, .004, knots=0); [box(0, s * .2392, .243, .252, .0015, .028, TIN, .0005, knots=0) for s in (-1, 1)]; [box(s * .1253, 0, .243, .0015, .480, .028, TIN, .0005, knots=0) for s in (-1, 1)]
        cyl(0, -.2305, .062, .0165, .004, BLACK, (pi / 2, 0, 0), 32); lathe([(.0165, 0), (.026, .0), (.027, .0018), (.0165, .0022)], BRASS, 48).matrix_world = T(0, -.2302, .062, 0, pi / 2); box(0, -.246, .030, .10, .032, .010, W_OLD, .003)
        tube([(-.058, -.231, .168), (-.054, -.244, .165), (0, -.248, .148), (.054, -.244, .165), (.058, -.231, .168)], .0046, TWINE); [ball(s * .059, -.236, .168, .0085, TWINE, lump=.2) for s in (-1, 1)]; [cyl(sx * .098, -.2305, z, .0026, .002, IRON, (pi / 2, 0, 0), 10, bev=.0005) for sx in (-1, 1) for z in (.04, .12, .20)]
    return q.all
NX, NT = [-2.27, -1.93, -1.59], (.04, -.05, .03); NUCS = []
for i, x_ in enumerate(NX):
    with kept(f'nuc{i + 1}'): NUCS.append(nuc(x_, -.35, W_NUC[i], NT[i]))
g = G(mat('envelope', Roughness=.92, Subsurface_Weight=.15, Subsurface_Scale=.004)); n = g.noise(g.co, (60, 60, 60), 6, .7); g.bump(n, .0004, .6); ENV = g.end(Base_Color=g.mix(g.step(g.noise(g.co, (9, 9, 9), 4), .3, .7), (.70, .60, .40), (.80, .71, .51))); FLAP = plain('flap', (.84, .755, .56), .92, .06, 9, .0003); FOLD = mat('fold', Base_Color=(.36, .27, .15), Roughness=.9); SEAL = plain('seal', (.62, .255, .022), .3, .15, 40, .0004, Coat_Weight=.4, Subsurface_Weight=.2, Subsurface_Scale=.004); MARK = plain('mark', (.30, .11, .012), .4)
def letter(x, y, z, turn, tip=-13, w=.25, h=.166):   # as post.ts draws it: a round flap, and a wax seal with a bee in it
    with made(T(x, y, z) @ Matrix.Rotation(turn, 4, 'Y') @ Matrix.Rotation(math.radians(tip), 4, 'X')) as q:
        box(0, 0, h / 2, w, .0045, h, ENV, .0016, knots=0); fl = lambda u: h * (1 - .52 * (1 - (2 * u - 1) ** 2) ** .85); n = 40; vs = []
        for i in range(n + 1): u = i / n; x_ = (u - .5) * (w - .003); b = fl(u); vs += [(x_, -.0030, h - .0008), (x_, -.0044, (h + b) / 2), (x_, -.0040 - .0015 * math.sin(u * pi), b)]
        o = mesh('fl', vs, [(3 * i + j, 3 * i + 3 + j, 3 * i + 4 + j, 3 * i + 1 + j) for i in range(n) for j in (0, 1)], FLAP); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .0007
        for s in (-1, 1): tube([(s * (w / 2 - .004), -.0026, .004), (s * .024, -.0026, h * .47)], .0006, FOLD)
        lathe(smooth([(0, .0045), (.013, .0045), (.0150, .0062), (.0195, .0058), (.0220, .003), (.0225, 0)], 5), SEAL, 60, lambda r, z, a, s: (r * (1 + .05 * math.sin(3 * a + 1) + .035 * math.sin(5 * a)), z)).matrix_world = T(0, -.0052, h * .50, 0, pi / 2)
        box(0, -.0102, h * .50, .0022, .0016, .020, MARK, .0007, knots=0); [box(0, -.0102, h * .50 + z, l, .0016, .0021, MARK, .0007, knots=0) for z, l in ((.0045, .011), (-.0006, .013), (-.0056, .010))]
    return q.all
PX, PY = .40, -.36
with kept('post1', 'post2'), made(T(PX, PY, TOP, -.05)):   # the rack they stand in
    box(0, 0, .009, .33, .105, .016, W_OLD, .003, wob=.0006); box(0, .044, .075, .33, .012, .118, W_OLD, .004, (.12, 0, 0), 'x', .0008); box(0, -.045, .034, .33, .010, .036, W_OLD, .003, (0, 0, 0), 'x', .0006); [cyl(s * .148, -.0505, .034, .0032, .002, BRASS, (pi / 2, 0, 0), 14, bev=.0005) for s in (-1, 1)]
with kept('post1', 'post2'): A_ = letter(PX - .012, PY - .012, TOP + .0195, .035, -9)
with kept('post2'): B_ = letter(PX + .052, PY + .012, TOP + .0195, .10, -9, h=.180) + letter(PX - .045, PY + .028, TOP + .0195, -.07, -9, h=.190)

# ---- light: a low sun in at the window and along the bench, lamps over it, and the rest soft from the left ----
def lamp(kind, loc, look, power, col, size=1, sy=None):
    l = bpy.data.lights.new('l', kind); l.energy = power; l.color = col; o = bpy.data.objects.new('l', l); coll.objects.link(o); o.location = loc; o.rotation_euler = (V(look) - V(loc)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False
    if kind == 'AREA': l.size = size; l.shape = 'RECTANGLE'; l.size_y = sy or size; o.visible_glossy = False
    if kind == 'SUN': l.angle = size
    return o
SUN = lamp('SUN', (2.1, 2.2, 3.4), (0, 0, 1.1), 11, (1, .72, .40), .012)
lamp('AREA', (WX, .30, WZ + .12), (WX, -1.2, 1.0), 16, (1, .90, .74), 1.2, .9)
lamp('AREA', (-3.4, -4.6, 4.0), (-.6, 0, 1.75), 235, (1, .81, .60), 2.6); lamp('AREA', (1.5, -4.8, 3.9), (1.6, 0, 1.8), 78, (1, .81, .60), 2.0); lamp('AREA', (0, -3.6, .3), (0, 0, .6), 18, (.80, .86, 1), 6, 1)
FIL = mat('bulb'); b = FIL.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = (1, .70, .36, 1); b.inputs['Emission Strength'].default_value = 16
def pendant(n, X, z, y=-.46):   # an enamel shade on a flex
    with kept(n), made(T(X, y, z)): lathe(smooth([(.030, .118), (.034, .100), (.050, .088), (.105, .060), (.150, .018), (.166, .0), (.168, -.003)], 7), GREEN, 96); lathe(smooth([(.168, -.003), (.164, -.001), (.148, .015), (.103, .056), (.050, .083), (.0, .092)], 7), CREAM, 96); cyl(0, 0, .135, .021, .045, BRASS); cyl(0, 0, .163, .010, .02, BLACK, n=24); tube([(0, 0, .16), (.002, 0, .4), (0, 0, .56)], .0033, BLACK); ball(0, 0, .028, .031, FIL, (1, 1, 1.2)); cyl(0, 0, .072, .015, .03, BRASS)
    l = lamp('POINT', (X, y, z - .012), (X, y, 0), 30, (1, .70, .40)); l.data.shadow_soft_size = .035
pendant('lamp1', .03, 2.36); pendant('lamp2', 2.80, 2.36)
with kept('wall'): crack(.77, .95, 1.2, 6); crack(2.86, 1.0, 1.6, 6)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.030, .024, .020, 1)

# ---- the bench from above, for opening the post on ----
if arg.get('state') == 'desk':   # big enough for a phone
    everything = [o for o in coll.objects if o.type in ('MESH', 'CURVE')]
    for o in everything: o.hide_render = True
    SETS['desk'] = [box(30 + rnd.uniform(-.3, .3), (i - 4) * .262, rnd.uniform(-.0015, .0015), 4, .2585, .05, W_BENCH, .006, wob=.0012) for i in range(9)]
    SUN.hide_render = True; lamp('AREA', (28.4, 1.5, 2.2), (30, 0, 0), 62, (1, .78, .54), .9); lamp('AREA', (31.8, -1.2, 2.6), (30, 0, 0), 14, (1, .82, .66), 2)
    cam = bpy.data.cameras.new('cam'); co = bpy.data.objects.new('cam', cam); coll.objects.link(co); sc.camera = co; cam.type = 'ORTHO'; cam.ortho_scale = 1.9; co.location = (30, 0, 4); R = sc.render; R.resolution_x = R.resolution_y = 1795; R.resolution_percentage = 100
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .1; R.image_settings.file_format = 'PNG'; R.filepath = OUT + '/desk.png'; bpy.ops.render.render(write_still=True); sys.exit()
# ---- the room ----
# Everything so far is on 1 long bench, as if it was all against the back wall. This stands it round the 4.
STATE = arg.get('state', 'bare'); BARE = STATE != 'full'; LIVED = STATE == 'lived'; ORDER = STATE == 'order'; WIDE = int(arg.get('wide', 400)); FACES = arg.get('faces', 'bench,queens,door,shelves').split(',')
bpy.context.view_layer.update(); H = 2.0; C = V((0, -H, 0)); ROOF = 2.78
name = lambda o: o.data.materials[0].name if getattr(o.data, 'materials', None) and len(o.data.materials) and o.data.materials[0] else ''
def off(obs):
    for o in obs: o.hide_render = True
def turn(i): return Matrix.Translation(C) @ Matrix.Rotation(i * pi / 2, 4, 'Z') @ Matrix.Translation(-C)
class wallside(made):   # built as if it was the back wall, then turned into place
    def __init__(s, key, i): s.key = key; super().__init__(turn(i))
    def __exit__(s, *a): super().__exit__(*a); PLACED.setdefault(s.key, []).extend(s.all)
PLACED = {}
def move(obs, M):
    for o in obs: o.matrix_world = M @ o.matrix_world
for o in list(coll.objects):   # the shed's own lamps, but not the sun
    if o.type == 'LIGHT' and o is not SUN: o.hide_render = True
off(SETS['ends'] + SETS['roof'] + SETS['case'] + SETS['lamp2'] + SETS['desk'] if 'desk' in SETS else SETS['ends'] + SETS['roof'] + SETS['case'] + SETS['lamp2'])
W0 = SETS['wall']; MAPS = [o for o in W0 if name(o) == 'map' or name(o).startswith('pin')]
KEEP = {'wall', 'beam', 'frame', 'felt', 'iron'}
print('wall is made of', sorted({name(o) for o in W0}), '| sets', sorted(SETS), '| nucs', NX, flush=True)
off([o for o in W0 if name(o) == 'sun'])
if BARE:
    off([o for o in W0 if name(o) not in KEEP]); [off(SETS[n]) for n in SETS if n not in ('wall', 'top', 'front', 'sill', 'lamp1')]
    off([o for o in SETS['top'] if name(o) not in ('bench', 'felt')]); [off(n) for n in NUCS]
    if LIVED:   # dusty, with what's yours in it as well, for the real room (shed-room.py), which shows what's there
        for n, dx in (('radio', -.96), ('guide', -.16), ('slate', -.12), ('post2', .03)):
            move(SETS[n], T(dx, 0, 0))
            for o in SETS[n]: o.hide_render = False
        for o in MAPS + SETS['suit'] + B_: o.hide_render = False
else:
    off(SETS['under']); off(SETS['shelf'] + SETS['tank'] + SETS['smoker'] + SETS['lids'] + SETS['radio'] + SETS['hive'] + SETS['comb'] if 'comb' in SETS else SETS['shelf'] + SETS['tank'] + SETS['smoker'])
    move(SETS['crock'], T(1.72, 0, 0)); move(SETS['radio'], T(-.96, 0, 0)); move(SETS['guide'], T(-.16, 0, 0)); move(SETS['slate'], T(-.12, 0, 0)); move(SETS['mug'], T(.16, 0, 0)); move(SETS['post2'], T(.03, 0, 0))
    for o in SETS['radio']: o.hide_render = False
    off([o for o in SETS['front'] if name(o) not in ('bench', 'beam', 'felt', 'iron')])
# ---- the other 3 walls, the floor and the ceiling ----
def boards(gap=None):
    x = -H - .05
    while x < H + .05:
        w = rnd.uniform(.15, .2); cx = x + w / 2
        if gap and gap[0] < cx < gap[1]: box(cx, 0, (gap[2] + 3) / 2, w - .004, .024, 3 - gap[2], W_WALL, .0035, wob=.0008)
        else: box(cx, 0, 1.5, w - .004, .024, 3, W_WALL, .0035, wob=.0008, knots=rnd.choice((0, 0, 1)))
        for z in (.35, 1.5, 2.5):
            if not (gap and gap[0] < cx < gap[1]): [cyl(cx + s * w * .3, -.0125, z, .0045, .003, IRON, (pi / 2, 0, 0), 12, bev=.0012) for s in (-1, 1)]
        x += w
    box(0, .03, 1.5, 2 * H + .1, .02, 3, felt, .001, knots=0); box(0, -.05, ROOF - .06, 2 * H, .10, .12, W_BEAM, .007, wob=.004); box(0, -.02, .06, 2 * H, .03, .12, W_BEAM, .006, wob=.002)
for key, i in (('queens', 1), ('door', 2), ('shelves', 3)):
    with wallside(key, i): boards((-.70, .12, 2.03) if key == 'door' else None)
PLACED['bench'] = [o for o in W0 if o not in MAPS] + SETS['sill']
with made(Matrix()) as fl:
    y = .05
    while y > -2 * H - .1: w = rnd.uniform(.13, .17); box(rnd.uniform(-.2, .2), y - w / 2, -.012, 4.7, w - .005, .024, W_OLD, .004, wob=.0012); y -= w
    box(0, -H, -.04, 4.8, 4.6, .02, felt, .001, knots=0)
with made(Matrix()) as rf:
    y = .1
    while y > -2 * H - .1: w = .15; box(0, y - w / 2, ROOF + .02, 4.6, w - .004, .02, W_WALL, .003, wob=.0008); y -= w
    for i in range(4): box(-1.5 + i * 1.0, -H, ROOF - .04, .07, 2 * H, .085, W_BEAM, .005, wob=.002)
    box(0, -H, ROOF + .05, 4.8, 4.6, .02, felt, .001, knots=0)
# ---- what's on them ----
PAPER = plain('paper', (.78, .69, .50), .9, .16, 5, .0003); GREENP = wood('door', (.44, .29, .165), (.22, .12, .055), 180, 0, .7, .55, .6, paint=(.10, .22, .15), chip=.45, grime=.45)
KRAFT = plain('kraft', (.42, .27, .14), .85, .2, 14, .0006); GLASS = mat('glass', Base_Color=(.93, .97, .95), Roughness=.05, Transmission_Weight=1.0, IOR=1.35)
HONEYS = [plain(f'hon{i}', c, .15, .06, 9, 0, Coat_Weight=.8) for i, c in enumerate([(.56, .19, .008), (.72, .34, .02), (.20, .045, .004), (.78, .46, .07)])]
def cobweb(x, y, z, sx, sz, r=.34, k=9):   # across a corner
    m = COB; a = [pi / 2 * i / (k - 1) for i in range(k)]; P = lambda i, q: V((x + sx * math.cos(a[i]) * r * q * (1 + .13 * math.sin(i * 2.7)), y - .10 * q * (1 - abs(i / (k - 1) - .5)), z + sz * math.sin(a[i]) * r * q * (1 + .13 * math.sin(i * 2.7))))
    for i in range(k): tube([tuple(P(i, .02)), tuple(P(i, .5)), tuple(P(i, 1))], .0008, m)
    for j in range(2, 12):
        q = j / 12
        for i in range(k - 1): p, n = P(i, q), P(i + 1, q); mid = (p + n) / 2 * 1.0; mid.x -= sx * .012 * q; mid.z -= sz * .012 * q + .004; tube([tuple(p), tuple(mid), tuple(n)], .0006, m, 4)
COB = plain('cob', (.72, .70, .64), .95, .05, 5)
def jar(x, y, z, h=1, full=True, lab=True):
  with made(Matrix.Translation(V((x, y, z))) @ Matrix.Scale(1.65, 4) @ Matrix.Translation(V((-x, -y, -z)))):
    r = .040; lathe(smooth([(0, .002), (r - .004, .002), (r, .008), (r, .088), (r - .003, .098), (.031, .105), (.031, .118)], 5), HONEYS[h] if full else GLASS, 40, at=(x, y, z))
    if full: cyl(x, y, z + .106, .034, .017, BRASS, n=40)
    if full and lab: o = lathe([(r + .0008, .026), (r + .0008, .074)], CREAM, 40, at=(x, y, z))
THINGS = {}
def thing(n, obs): THINGS.setdefault(n, []).extend(obs)
LOWZ, LOWD = .70, .47
def low(key, i, long=3.4):   # a low bench along a wall
    with wallside(key, i):
        for y in (-.13, -.37): [box(q * long / 4, y, LOWZ, long / 2 - .003, .235, .04, W_BENCH, .006, wob=.002, knots=0) for q in (-1, 1)]
        for x in (-long / 2 + .1, 0, long / 2 - .1): [box(x, y, .34, .07, .07, .68, W_BEAM, .006, wob=.002) for y in (-.07, -.42)]
        box(0, -.45, .645, long - .1, .025, .08, W_BENCH, .005)
low('queens', 1); low('shelves', 3)
CX = (JARS[0] + JARS[1]) / 2; CUP = turn(3) @ T(-CX, 0, LOWZ + .02 - TOP)
move(SETS['case'], CUP); [o.__setattr__('hide_render', False) for o in SETS['case']]
if BARE:
    move(NUCS[0], T(-.42 - NX[0], 0, 0)); [o.__setattr__('hide_render', False) for o in NUCS[0]]; thing('nuc', NUCS[0])   # the last keeper's bees, on the bench
    with wallside('shelves', 3): cobweb(-.55, -.21, LOWZ + 1.55, -1, 1, .26); cobweb(1.96, -.06, ROOF - .13, -1, -1, .5)
else:
    for i_, (n_, dx) in enumerate(zip(NUCS, (-.40, 0, .40))): move(n_, turn(1) @ T(dx - NX[i_], .08, LOWZ + .02 - TOP)); [o.__setattr__('hide_render', False) for o in n_]; thing(f'nuc{i_ + 1}', n_)
    for n_, x_ in (('tank', 1.05), ('smoker', -.98)): 
        move(SETS[n_], turn(3) @ T(x_ - {'tank': 3.31, 'smoker': 3.0}[n_], 0, LOWZ + .02 - TOP)); [o.__setattr__('hide_render', False) for o in SETS[n_]]; thing(n_, SETS[n_])
    move(SETS['shelf'], turn(3) @ T(-1.35 - 3.15, 0, 0)); [o.__setattr__('hide_render', False) for o in SETS['shelf']]
# the door, with hooks by it
with wallside('door', 2):
    DX = -.29; LEDGE = wood('ledge', (.44, .29, .165), (.22, .12, .055), 180, 0, .7, .55, .6, paint=(.055, .13, .085), chip=.5, grime=.5)
    # the same stable door as at the start (inside_door in models/start.py): 2 halves, 2 ledges and a brace to each
    DL, DS, DT = DX - .425, 1.065, 1.99; pw = .85 / 6
    for za, zb in ((.012, DS - .004), (DS + .004, DT)):
        for i in range(6): box(DL + pw * (i + .5), 0, (za + zb) / 2, pw - .0035, .035, zb - za, GREENP, .004, wob=.0006)
        lo, hi = za + .11, zb - .12; [box(DX, -.032, z, .75, .028, .125, LEDGE, .006, wob=.001) for z in (lo, hi)]
        ln = math.hypot(.61, hi - lo - .125); box(DX, -.031, (lo + hi) / 2, ln, .026, .105, LEDGE, .006, (0, math.atan2(hi - lo - .125, .61), 0), 'x', .001)
        for z in (lo, hi): [cyl(DL + pw * (i + .5) + q * .022, -.0468, z + q * .022, .0045, .003, IRON, (pi / 2, 0, 0), 12, bev=.001) for i in range(6) for q in (-1, 1)]
    box(DL + .147, -.058, .925, .235, .007, .026, IRON, .003, knots=0); box(DL + .094, -.056, .925, .012, .024, .075, IRON, .003, knots=0)
    box(DL + .11, -.022, DS + .30, .20, .006, .060, IRON, .002, knots=0); cyl(DL + .10, -.032, DS + .30, .0085, .23, IRON, (0, pi / 2, 0), 28); [box(DL + .10 + x, -.029, DS + .30, .018, .020, .034, IRON, .004, knots=0) for x in (-.055, .075)]
    for q in (-1, 1): box(DX + q * .485, -.022, 1.03, .09, .05, 2.06, W_BEAM, .006, wob=.002)
    box(DX, -.022, 2.09, 1.06, .055, .10, W_BEAM, .006, wob=.002)
    box(.47, -.03, 1.78, .40, .03, .09, W_OLD, .006); [tube([(x, -.045, 1.79), (x, -.09, 1.78), (x, -.10, 1.81)], .006, IRON) for x in (.34, .47, .60)]
    box(DX, -.34, .008, .74, .46, .014, plain('mat', (.23, .15, .08), .98, .4, 160, .004), .006, knots=0)
    if BARE: cobweb(-.80, -.03, 2.14, 1, 1, .16); cobweb(.70, -.05, ROOF - .13, -1, -1, .5)
    # a small table by the door, for what's come: on the floor you'd have to look down to see it
    for y in (-.13, -.37): box(-1.21, y, LOWZ, .62, .235, .04, W_BENCH, .006, wob=.002, knots=0)
    for x in (-1.47, -.95): [box(x, y, .34, .055, .055, .68, W_BEAM, .006, wob=.002) for y in (-.06, -.43)]
    box(-1.21, -.45, .645, .52, .022, .08, W_BENCH, .005)
    if 1: BEFORE = set(coll.objects)
    if BARE:   # what you sent for, and the bees somebody's left
        for x, y, z, a, b, c, t in ((-1.22, -.25, LOWZ + .02, .48, .34, .26, .10), (-1.18, -.24, LOWZ + .28, .29, .22, .12, -.17)):
            with made(T(x, y, z, t)): box(0, 0, c / 2, a, b, c, KRAFT, .008, knots=0); [tube([(p * a / 2 * 1.01 if q else 0, 0 if q else p * b / 2 * 1.01, 0.0) if 0 else (0, 0, c + .003), (0, 0, c + .003)], .001, TWINE) for p in (1,) for q in (1,)]; box(0, 0, c / 2, a + .004, .006, c + .004, TWINE, .001, knots=0); box(0, 0, c / 2, .006, b + .004, c + .004, TWINE, .001, knots=0); box(a * .26, -b * .20, c + .002, .10, .07, .002, CREAM, .0005, (0, 0, .1), knots=0)
if BARE: thing('order', [o for o in coll.objects if o not in BEFORE])
if not BARE or LIVED:
    move(SETS['suit'], turn(2) @ T(.47 - SX, 0, -.22)); move(MAPS, turn(2) @ T(-.31 - MAPX, -.045, -.40)); thing('suit', SETS['suit']); thing('map', MAPS)
# a letter-sized booklet on the bench: the catalogue
B4 = set(coll.objects)
with made(T(.07, -.42, TOP + .004, .06)):
    for i in range(5): box(rnd.uniform(-.001, .001), 0, .002 + i * .002, .20, .275, .0018, CREAM, .0004, (0, 0, rnd.uniform(-.01, .01)), knots=0)
    o = surf(.20, .275, picture('cat', ART + '/cover.png'), lambda u, v: .012 + .006 * u ** 3, 20, 20)
thing('catalogue', [o for o in coll.objects if o not in B4])
if BARE:
    cobweb(WL + .01, -.02, WT - .01, 1, -1, .30); cobweb(1.95, -.05, ROOF - .13, -1, -1, .55); cobweb(-1.95, -.05, ROOF - .13, 1, -1, .42)
    with made(T(.72, -.30, TOP)): lathe(smooth([(0, .004), (.036, .004), (.040, .010), (.040, .088), (.038, .092), (.036, .088), (.036, .012), (0, .010)], 5), CREAM, 48)   # somebody's mug
    # a sheet over whatever was left, on the side by the queens
    B5 = set(coll.objects)
    with made(Matrix()):
        a_, b_, c_ = .34, .26, .30; b0 = box(1.20, -.33, TOP + c_ / 2, a_, b_, c_, W_OLD, .02); sh = surf(.95, .85, LINEN, lambda u, v: 0, 70, 64); sh.location = (1.20, -.33, TOP + c_ + .03); bench_ = box(1.2, -.324, TOP - .018, 1.8, .64, .036, W_BENCH, .004)
        for o in (b0, bench_): md = o.modifiers.new('c', 'COLLISION'); o.collision.thickness_outer = .006
        cl = sh.modifiers.new('cloth', 'CLOTH'); cl.settings.quality = 6; cl.settings.mass = .25; cl.settings.bending_stiffness = .4; cl.collision_settings.use_self_collision = False; cl.collision_settings.distance_min = .006; cl.point_cache.frame_end = 45
        for f in range(1, 46): sc.frame_set(f)
        bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); me_ = bpy.data.meshes.new_from_object(sh.evaluated_get(dg)); sh.modifiers.clear(); sh.data = me_; bench_.hide_render = True; thing('sheet', [b0, sh])
# ---- dust: a film on everything, and thick on whatever faces up ----
if LIVED:   # but not on what's yours
    for n_ in ('guide', 'slate', 'radio', 'post2'): thing(n_, SETS[n_])
    YOURS = {}
    for o in [o for n_ in ('guide', 'slate', 'radio', 'post2', 'suit', 'map', 'catalogue') for o in THINGS[n_]]:
        for i, m in enumerate(getattr(o.data, 'materials', None) or ()):
            if m: o.data.materials[i] = YOURS.setdefault(m.name, m.copy())
if BARE:
    for m in bpy.data.materials:
        if LIVED and m in YOURS.values(): continue
        if not m.use_nodes or m in (COB, FIL, felt, GLASS, KRAFT, TWINE, *W_NUC) or m.name == 'sun' or m.name == 'cat' or 'Principled BSDF' not in m.node_tree.nodes: continue
        g = G(m); geo = g.new('NewGeometry'); up = g.step(g.xyz(geo.outputs['Normal'])[2], .45, .95); n1 = g.step(g.noise(geo.outputs['Position'], (5, 5, 5), 5, .65), .30, .62, (.45, 1)); n2 = g.noise(geo.outputs['Position'], (240, 240, 240), 2)
        i = g.b.inputs['Base Color']; was = i.links[0].from_socket if i.links else tuple(i.default_value)[:3]
        amt = g.f('ADD', g.f('MULTIPLY', g.f('MULTIPLY', up, n1), .80), g.f('MULTIPLY', n1, .07)); g.put(i, g.mix(amt, was, g.mix(n2, (.30, .265, .215), (.50, .455, .385))))
        r_ = g.b.inputs['Roughness']; wr = r_.links[0].from_socket if r_.links else r_.default_value; g.put(r_, g.f('ADD', wr, g.f('MULTIPLY', amt, .5), clamp=True))
    MOTE = mat('mote', Base_Color=(1, .9, .7)); b = MOTE.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = (1, .80, .48, 1); b.inputs['Emission Strength'].default_value = 1.1
    d = V((-2.1, -2.2, -2.3)).normalized()
    for i in range(170): p = V((rnd.uniform(WL, WR), 0, rnd.uniform(WB, WT))) + d * rnd.uniform(.1, 1.9); p.y > -1.15 and ball(p.x, p.y, p.z, rnd.uniform(.0007, .0016), MOTE)
air = mat('air'); t = air.node_tree; t.nodes.clear(); vs_ = t.nodes.new('ShaderNodeVolumeScatter'); vs_.inputs['Density'].default_value = .022 if BARE else .009; vs_.inputs['Anisotropy'].default_value = .45; vs_.inputs['Color'].default_value = (1, .93, .82, 1); t.links.new(vs_.outputs[0], t.nodes.new('ShaderNodeOutputMaterial').inputs['Volume'])
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -H, ROOF / 2)); av = bpy.context.object; av.scale = (2 * H - .02, 2 * H - .06, ROOF - .02); av.data.materials.append(air); AIR = int(arg.get('air', 0)); av.hide_render = not AIR
# outside: morning sky over a hedge
out = mat('out', Base_Color=(0, 0, 0)); g = G(out); q = g.xyz(g.new('NewGeometry').outputs['Position']); hz = g.f('ADD', q[2], g.f('MULTIPLY', g.noise(g.new('NewGeometry').outputs['Position'], (2.2, 2.2, 2.2), 5), .35)); k = g.step(hz, 1.55, 1.60)
sky = g.mix(g.step(q[2], 1.3, 2.6), (1.0, .80, .52), (.50, .66, .80)); grass_ = g.mix(g.step(q[2], .6, 1.4), (.20, .26, .08), (.09, .15, .06)); g.end(Emission_Color=g.mix(k, grass_, sky)); g.b.inputs['Emission Strength'].default_value = 1.5
OUTSIDE = box(0, 1.6, 1.6, 7, .02, 5, out, .001, knots=0); OUTSIDE.visible_shadow = OUTSIDE.visible_camera = False
# ---- light ----
SUN.data.energy = 24 if BARE else 14
lamp('AREA', (0, .22, WZ), (0, -2, .9), 40 if BARE else 34, (1, .90, .74), 1.0, .7); lamp('AREA', (0, -H, ROOF - .12), (0, -H, 0), 30 if BARE else 48, (1, .86, .68), 2.6); lamp('AREA', (0, -H, .15), (0, -H, 3), 12 if BARE else 20, (.86, .88, 1), 2.6)
for o in SETS['lamp1']: o.matrix_world = Matrix.Translation(V((-.03, -.99, .04))) @ o.matrix_world
if BARE: FIL.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 0
else: l = lamp('POINT', (0, -H, 2.36), (0, -H, 0), 70, (1, .70, .40)); l.data.shadow_soft_size = .05

# ---- things on the bench, by name ----
if not BARE:
    [o.__setattr__('hide_render', False) for o in B_]
    pass
    for n_ in ('guide', 'slate', 'radio', 'post1', 'post2'): thing(n_, SETS[n_])
# ---- pictures: 6 flat faces of the room, all from 1 point in the middle of it ----
EYE, LAP = 1.44, .02; O = C + V((0, 0, EYE)); PPM = int(arg.get('ppm', 520))
cam = bpy.data.cameras.new('cam'); co = bpy.data.objects.new('cam', cam); coll.objects.link(co); sc.camera = co; cam.clip_end = 40; cam.clip_start = .02; cam.sensor_fit = 'HORIZONTAL'; cam.sensor_width = 36
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = float(arg.get('ev', .75))
R = sc.render; R.image_settings.file_format = 'PNG'; R.use_persistent_data = True; R.resolution_percentage = 100; sc.cycles.volume_bounces = 1; sc.cycles.adaptive_threshold = .04; sc.cycles.max_bounces = 6; sc.cycles.diffuse_bounces = 4; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.03, .024, .02, 1)
av.visible_camera = True
# right, up and out for each, how far off it is, and how much of it there is: left, right, bottom, top
FACE = {k: (V((math.cos(i * pi / 2), math.sin(i * pi / 2), 0)), V((0, 0, 1)), V((-math.sin(i * pi / 2), math.cos(i * pi / 2), 0)), H, (-H - LAP, H + LAP, -3.2 if k == 'door' else -1.88, 1.88)) for i, k in enumerate(('bench', 'queens', 'door', 'shelves'))}
def aim(face, box_=None):
    r, u, f, d, all_ = FACE[face]; l, rr, b, t = box_ or all_; w, h = rr - l, t - b; k = PPM
    R.resolution_x, R.resolution_y = max(4, round(w * k)), max(4, round(h * k)); cam.lens = 36 * d / w; cam.shift_x = (l + rr) / 2 / w; cam.shift_y = (b + t) / 2 / w
    co.matrix_world = Matrix.Translation(O) @ Matrix((r, u, -f)).transposed().to_4x4()
def snap(path, clear=False): R.film_transparent = clear; R.image_settings.color_mode = 'RGBA' if clear else 'RGB'; R.filepath = path; bpy.ops.render.render(write_still=True); print('shot', os.path.basename(path), flush=True)
def seen(obs, face, more):   # the part of a face they and their shadows take up
    r, u, f, d, (l, rr, b, t) = FACE[face]; xs, ys, sure = [], [], False
    for o in obs:
        for c_ in o.bound_box:
            p = o.matrix_world @ V(c_) - O; z = p.dot(f)
            if z < .12: continue
            xs.append(p.dot(r) / z * d); ys.append(p.dot(u) / z * d)
    if not xs: return None
    q = (max(l, min(xs) - more), min(rr, max(xs) + more), max(b, min(ys) - more), min(t, max(ys) + more)); core = min(max(xs), rr) - max(min(xs), l) > .02 and min(max(ys), t) - max(min(ys), b) > .02
    return q if core and q[1] - q[0] > .05 and q[3] - q[2] > .05 else None
bpy.context.view_layer.update()
print('things', {k: len(v) for k, v in THINGS.items()}, flush=True)
gone = lambda obs, y: [o.__setattr__('hide_render', y) for o in obs]
ALL = [o for v in THINGS.values() for o in v] 
WITH = arg.get('with', '')
if WITH != 'all': gone(ALL, True)
if FACES != ['']:
    for f_ in FACES: aim(f_); snap(f'{OUT}/{STATE}-{f_}.png', f_ == 'bench')
import json
rects, cores = {}, {}
if 'things' in arg:
    want = list(THINGS) if arg['things'] == 'all' else arg['things'].split(',')
    meshes = [o for o in coll.objects if o.type in ('MESH', 'CURVE')]
    for n_ in want:
        obs = THINGS[n_]
        if not obs: continue
        for f_ in FACE:
            q = seen(obs, f_, .22)
            if not q: continue
            l_, b_ = FACE[f_][4][0], FACE[f_][4][2]; q = tuple(o_ + round((v - o_) * PPM) / PPM for v, o_ in zip(q, (l_, l_, b_, b_)))   # to the pixel, so what's there without it can be cut out of the wall
            rects[f'{n_}@{f_}'] = [round(v, 5) for v in q]; cores[f'{n_}@{f_}'] = [round(v, 5) for v in seen(obs, f_, 0)]; aim(f_, q); gone(obs, False); snap(f'{OUT}/{n_}@{f_}-1.png', f_ == 'bench')
            # which of it is the thing itself: everything else cut out
            was = sc.cycles.samples; sc.cycles.samples = 24; av.hide_render = True
            for o in meshes: o.is_holdout = o not in obs
            snap(f'{OUT}/{n_}@{f_}-m.png', True)
            for o in meshes: o.is_holdout = False
            sc.cycles.samples = was; av.hide_render = not AIR
        gone(obs, True)
json.dump({'half': H, 'eye': EYE, 'roof': ROOF, 'lap': LAP, 'ppm': PPM, 'walls': {k: list(v[4]) for k, v in FACE.items()}, 'rects': rects, 'cores': cores}, open(f'{OUT}/where-{STATE}.json', 'w'), indent=1)
