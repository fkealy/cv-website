# The beekeeper's shed: a wall of boards, a long bench, and everything you own on it.
# It's one wide picture (src/scripts/hive/shed.ts drags it along and puts your real
# things in it), with a hole where the window is, so what's behind it shows through.
#
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P models/shed.py -- out=<dir> [only=room | nucs | post | desk | pale:12 ...] [spp=96]
#   bun models/shed-sheet.ts <dir>    puts them in public/assets/hive/shed/, and says where everything is
#
# The room's rendered with an empty shelf. The spare queens' boxes and the full jars are
# the same view again, cut out, so each lies exactly over its place. The papers are
# drawn in models/shed/draw.html.
import bpy, math, sys, random
from mathutils import Vector, Matrix
arg = dict(a.split('=', 1) for a in sys.argv[sys.argv.index('--') + 1:] if '=' in a)
import os, json
REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A = REPO + '/models/shed'; OUT = arg['out']; ONLY = arg.get('only'); HGT = int(arg.get('h', 1500)); SPP = int(arg.get('spp', 96)); rnd = random.Random(5)
mine = arg
src = open(REPO + '/models/jar.py').read().split('# ---- light:')[0]
sys.argv = ['x', '--', 'out=/tmp', 'spp=%d' % SPP]
exec(src)                       # the game's own jar: glass, honey, label, linen lid
OUT, ONLY, SPP = mine['out'], mine.get('only'), int(mine.get('spp', 96))   # it has its own
from mathutils import Vector as V
coll = sc.collection
JS = .058                       # how big a jar is in here
for m in honey_mat.values():
    for n in m.node_tree.nodes:
        if 'Density' in n.inputs: n.inputs['Density'].default_value /= JS
proto = [glass, label, *lid]
for o in proto: o.hide_render = True
def put(ob, loc, s=1, rz=0):
    n = ob.copy(); coll.objects.link(n); n.hide_render = False; n.matrix_world = Matrix.Translation(V(loc)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Scale(s, 4) @ ob.matrix_basis; return n
def jar(x, y, z, fill=0, tone='amber', shut=False, named=True):
    r = rnd.uniform(-.25, .25); put(glass, (x, y, z), JS, r)
    if named: put(label, (x, y, z), JS, r)
    if fill:
        h, _ = honey(fill, tone); put(h, (x, y, z), JS); h.hide_render = True
    if shut: [put(l, (x, y, z), JS, r) for l in lid]
def wood(name, dark, light, sc_=(1.2, 14, 14), rough=.7, bump=.35):
    m = mat(name, Roughness=rough); t = m.node_tree; bs = t.nodes['Principled BSDF']
    co, mp, no, rp, ob, ad = (t.nodes.new('ShaderNode' + k) for k in ('TexCoord', 'Mapping', 'TexNoise', 'ValToRGB', 'ObjectInfo', 'VectorMath'))
    mp.inputs['Scale'].default_value = sc_; no.inputs['Scale'].default_value = 2.4; no.inputs['Detail'].default_value = 8; no.inputs['Distortion'].default_value = .7
    ad.operation = 'MULTIPLY_ADD'; ad.inputs[1].default_value = (9, 9, 9)
    rp.color_ramp.elements[0].position = .3; rp.color_ramp.elements[0].color = (*dark, 1); rp.color_ramp.elements[1].position = .72; rp.color_ramp.elements[1].color = (*light, 1)
    hs = t.nodes.new('ShaderNodeHueSaturation'); mr = t.nodes.new('ShaderNodeMapRange'); mr.inputs[3].default_value = .72; mr.inputs[4].default_value = 1.25
    bu = t.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = bump; bu.inputs['Distance'].default_value = .004
    L = t.links.new; L(ob.outputs['Random'], ad.inputs[0]); L(co.outputs['Object'], ad.inputs[2]); L(ad.outputs[0], mp.inputs[0]); L(mp.outputs[0], no.inputs['Vector']); L(no.outputs[0], rp.inputs[0]); L(rp.outputs[0], hs.inputs['Color']); L(ob.outputs['Random'], mr.inputs[0]); L(mr.outputs[0], hs.inputs['Value']); L(hs.outputs[0], bs.inputs['Base Color']); L(no.outputs[0], bu.inputs['Height']); L(bu.outputs[0], bs.inputs['Normal'])
    return m
UP = (14, 14, 1.2)
W_WALL = wood('wall', (.075, .047, .03), (.23, .155, .10), UP); W_BENCH = wood('bench', (.13, .062, .025), (.40, .22, .105)); W_NEW = wood('new', (.42, .25, .115), (.70, .48, .26)); W_NEWU = wood('newu', (.42, .25, .115), (.70, .48, .26), UP)
W_DARK = wood('dark', (.05, .022, .01), (.15, .072, .035)); W_FRAME = wood('fr', (.50, .47, .40), (.72, .69, .60), rough=.55); W_NUC = [wood('n%d' % i, tuple(x * .72 for x in c), c, rough=.6) for i, c in enumerate([(.30, .44, .42), (.72, .56, .27), (.60, .30, .22)])]
def box(x, y, z, a, b, c, m, bev=.006, r=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z), rotation=r); o = bpy.context.object; o.scale = (a, b, c); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bev: q = o.modifiers.new('b', 'BEVEL'); q.width = bev; q.segments = 2
    o.data.materials.append(m); return o
def cyl(x, y, z, r, h, m, rot=(0, 0, 0), n=40, r2=None):
    bpy.ops.mesh.primitive_cone_add(radius1=r, radius2=r if r2 is None else r2, depth=h, vertices=n, location=(x, y, z), rotation=rot); o = bpy.context.object; o.data.materials.append(m)
    bpy.ops.object.shade_auto_smooth() if hasattr(bpy.ops.object, 'shade_auto_smooth') else bpy.ops.object.shade_smooth(); return o
def tex(name, path, crop=(0, 0, 1, 1), emit=0, rough=.85):
    m = mat(name, Roughness=rough); t = m.node_tree; im = t.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(path); b = t.nodes['Principled BSDF']
    t.links.new(im.outputs[0], b.inputs['Base Color'])
    if emit: t.links.new(im.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emit; b.inputs['Base Color'].default_value = (0, 0, 0, 1); t.links.remove(b.inputs['Base Color'].links[0])
    m['crop'] = crop; return m
def sheet(x, y, z, w, h, m, r=(math.pi / 2, 0, 0), curl=0, n=24):
    vs, fs, uv = [], [], []; a, b, c, d = m['crop']
    for j in range(n + 1):
        for i in range(n + 1):
            u, v = i / n, j / n; e = curl * (max(0, abs(u - .5) * 2 - .55) ** 2 * 1.6 + max(0, .35 - v) ** 2 * 3 * (.4 + u)); vs.append(((u - .5) * w, (v - .5) * h, e)); uv.append((a + (c - a) * u, 1 - (d + (b - d) * v)))
    for j in range(n):
        for i in range(n): k = j * (n + 1) + i; fs.append((k, k + 1, k + n + 2, k + n + 1))
    me = bpy.data.meshes.new('s'); me.from_pydata(vs, [], fs); l = me.uv_layers.new()
    for p in me.polygons:
        p.use_smooth = True
        for li in p.loop_indices: l.data[li].uv = uv[me.loops[li].vertex_index]
    me.materials.append(m); o = bpy.data.objects.new('s', me); coll.objects.link(o); o.location = (x, y, z); o.rotation_euler = r; return o
def tube(pts, r, m, res=10):
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 5; s = c.splines.new('NURBS'); s.points.add(len(pts) - 1); s.use_endpoint_u = True; s.order_u = 4; s.resolution_u = res
    for p, q in zip(s.points, pts): p.co = (*q[:3], 1); p.radius = q[3] if len(q) > 3 else 1
    o = bpy.data.objects.new('c', c); coll.objects.link(o); c.materials.append(m); return o
iron = mat('iron', Base_Color=(.05, .05, .055, 1), Roughness=.45, Metallic=.9); tin = mat('tin', Base_Color=(.55, .57, .58, 1), Roughness=.32, Metallic=1.0); brass = mat('brass', Base_Color=(.72, .47, .16, 1), Roughness=.3, Metallic=1.0)
# ---- the room: x is along the wall, y into it (wall at 0), z up. Bench top at .92
X0, X1, TOP = -3.3, 3.3, .92
WX, WZ, WW, WH = -.02, 1.66, 1.06, .74   # the window
x = X0
while x < X1:
    w = rnd.uniform(.15, .2); cx = x + w / 2; a, b = WX - WW / 2, WX + WW / 2
    if cx > a - .02 and cx < b + .02:
        box(cx, 0, (WZ - WH / 2) / 2, w - .006, .03, WZ - WH / 2, W_WALL, .004); box(cx, 0, (WZ + WH / 2 + 3.4) / 2, w - .006, .03, 3.4 - WZ - WH / 2, W_WALL, .004)
    else: box(cx, 0, 1.7, w - .006, .03, 3.4, W_WALL, .004)
    x += w
for i in range(21): box(-3.4 + i * .34, -.75, -.02, .33, 2.6, .04, W_DARK, .004)
box(0, -.05, 2.84, 6.8, .09, .12, W_DARK)
# felt behind the boards, so the only daylight's at the window
felt = mat('felt', Base_Color=(.012, .008, .006, 1), Roughness=1)
for xa, xb, za, zb in ((X0, WX - WW / 2, 0, 3.4), (WX + WW / 2, X1, 0, 3.4), (WX - WW / 2, WX + WW / 2, 0, WZ - WH / 2), (WX - WW / 2, WX + WW / 2, WZ + WH / 2, 3.4)): box((xa + xb) / 2, .03, (za + zb) / 2, xb - xa, .02, zb - za, felt, 0)
# window
for (a, b, c, d) in ((0, WH / 2 + .03, WW + .12, .06), (0, -WH / 2 - .025, WW + .2, .05)): box(WX + a, -.03, WZ + b, c, .07, d, W_FRAME)
box(WX, -.075, WZ - WH / 2 - .01, WW + .22, .15, .03, W_FRAME)
for s in (-1, 1): box(WX + s * (WW / 2 + .03), -.03, WZ, .06, .07, WH, W_FRAME)
box(WX, -.01, WZ, .028, .04, WH, W_FRAME); box(WX, -.012, WZ + .02, WW, .046, .028, W_FRAME)
# bench
for i, y in enumerate((-.14, -.36, -.58)): box(0, y, TOP - .03, 6.6, .212, .06, W_BENCH, .008)
box(0, -.66, TOP - .12, 6.6, .035, .13, W_BENCH)
for x in (-2.75, -.95, .85, 2.65):
    for y in (-.6, -.08): box(x, y, .42, .09, .09, .84, W_BENCH)
box(0, -.35, .2, 6.5, .5, .035, W_DARK)
# shelf over the window: the jars, filled and waiting
def shelf(xa, xb, z, d=.19): 
    box((xa + xb) / 2, -d / 2 - .015, z - .014, xb - xa, d, .028, W_BENCH)
    for x in (xa + .1, xb - .1): box(x, -.07, z - .07, .025, .11, .09, W_DARK)
shelf(-.86, .84, 2.2)
SLOTS = [-.72 + i * .2 for i in range(8)]
JARS = []
for x_ in SLOTS:
    n0 = set(coll.objects); jar(x_, -.11, 2.2, named=True); JARS += [o for o in coll.objects if o not in n0]
# the guide, open on the bench
bk = tex('bk', A + '/guide.png'); cover = mat('cover', Base_Color=(.10, .17, .10, 1), Roughness=.6); paper = mat('pg', Base_Color=(.80, .72, .55, 1), Roughness=.9)
bt = math.radians(26); BM = Matrix.Translation(V((-.4, -.4, TOP + .09))) @ Matrix.Rotation(bt, 4, 'X')
def on(o, l): o.rotation_euler = (0, 0, 0); o.location = (0, 0, 0); o.matrix_world = BM @ Matrix.Translation(V(l)) @ o.matrix_basis; return o
on(box(0, 0, 0, .56, .385, .012, cover, .005), (0, 0, -.026)); on(box(0, 0, 0, .54, .365, .03, paper, .008), (0, 0, -.006)); on(sheet(0, 0, 0, .54, .36, bk), (0, 0, .012))
box(-.4, -.26, TOP + .06, .4, .05, .12, W_DARK); tube([(-.41, -.56, TOP + .015), (-.4, -.45, TOP + .1), (-.39, -.3, TOP + .18), (-.39, -.24, TOP + .2)], .0035, mat('rib', Base_Color=(.55, .04, .03, 1), Roughness=.6))
# left: the family in its frame, the map, the slate, the radio, spare nucs underneath
def frame(x, z, w, h, m, fm, bw=.035, tilt=0):
    sheet(x, -.03, z, w, h, m, (math.pi / 2, tilt, 0))
    for a, b, c, d in ((0, h / 2 + bw / 2, w + 2 * bw, bw), (0, -h / 2 - bw / 2, w + 2 * bw, bw), (-w / 2 - bw / 2, 0, bw, h), (w / 2 + bw / 2, 0, bw, h)): box(x + a, -.035, z + b, c, .035, d, fm, .006)
frame(-1.93, 1.86, .66, .8, tex('fam', A + '/family.png'), W_BENCH)
sheet(-1.17, -.022, 1.78, .55, .88, tex('mp', A + '/map.png'), (math.pi / 2, .025, 0), .05)
pin = mat('pin', Base_Color=(.6, .06, .04, 1), Roughness=.3)
for a, b in ((-.24, .415), (.25, .41)): bpy.ops.mesh.primitive_uv_sphere_add(radius=.011, location=(-1.17 + a, -.035, 1.78 + b)); bpy.context.object.data.materials.append(pin)
SX_, SW, SH = .33, .56, .32   # the slate, with nothing written on it
chalk = mat('chalk', Base_Color=(.018, .026, .022, 1), Roughness=.8)
sheet(SX_, -.2, TOP + .18, SW, SH, chalk, (math.radians(82), 0, 0), n=2) if False else None
def lean(o): o.matrix_world = Matrix.Translation(V((SX_, -.17, TOP))) @ Matrix.Rotation(math.radians(-8), 4, 'X') @ Matrix.Translation(o.location); return o
lean(box(0, 0, SH / 2 + .025, SW, .012, SH, chalk, 0))
for a, b, c, d in ((0, SH + .037, SW + .05, .025), (0, .013, SW + .05, .025), (-SW / 2 - .012, SH / 2 + .025, .025, SH + .05), (SW / 2 + .012, SH / 2 + .025, .025, SH + .05)): lean(box(a, -.004, b, c, .024, d, W_NEW, .004))
rad = mat('rad', Base_Color=(.42, .09, .05, 1), Roughness=.35); box(-1.14, -.2, TOP + .1, .32, .13, .2, rad, .03); cl = mat('cl', Base_Color=(.62, .5, .3, 1), Roughness=.9); box(-1.2, -.268, TOP + .1, .15, .012, .14, cl, .01)
for i in range(6): box(-1.2, -.276, TOP + .05 + i * .02, .14, .004, .004, W_DARK, 0)
cyl(-1.055, -.268, TOP + .12, .034, .02, brass, (math.pi / 2, 0, 0)); cyl(-1.055, -.27, TOP + .05, .014, .02, brass, (math.pi / 2, 0, 0)); tube([(-1.02, -.18, TOP + .2), (-.97, -.14, TOP + .4), (-.94, -.12, TOP + .5)], .003, tin)
hole = mat('hole', Base_Color=(.004, .003, .002, 1), Roughness=1)
def nuc(x, y, z, m, r=0):
    q = Matrix.Translation(V((x, y, z))) @ Matrix.Rotation(r, 4, 'Z')
    for o in (box(0, 0, .12, .25, .46, .24, m, .006), box(0, 0, .252, .275, .485, .03, tin, .006), box(0, -.235, .02, .2, .05, .018, W_NEW, .003), cyl(0, -.231, .07, .02, .012, hole, (math.pi / 2, 0, 0)), box(0, -.236, .17, .1, .014, .022, m, .004)): o.matrix_world = q @ o.matrix_world
NX = [-2.32, -1.95, -1.58]; NUCS = []
for i_, x_ in enumerate(NX):
    n0 = set(coll.objects); nuc(x_, -.36, TOP, W_NUC[i_ % 3], (.03, -.04, .02)[i_]); NUCS.append([o for o in coll.objects if o not in n0])

# right: a hive half built, the suit, then the packing end
def fin(x, y, z, w, d, h, t=.022):
    for s in (-1, 1): box(x + s * (w / 2 - t / 2), y, z + h / 2, t, d, h, W_NEW, .003); box(x, y + s * (d / 2 - t / 2), z + h / 2, w - 2 * t, t, h, W_NEW, .003)
HX = 1.2; fin(HX, -.36, TOP + .03, .4, .4, .2); box(HX, -.36, TOP + .015, .43, .44, .03, W_NEW)
box(HX, -.572, TOP + .15, .11, .016, .022, W_NEW)
wx = mat('wx', Base_Color=(.80, .52, .16, 1), Roughness=.5)
for i in range(4):
    X = HX - .13 + i * .042; up = .1 if i == 2 else 0; box(X, -.36, TOP + .225 + up, .02, .4, .018, W_NEW, .003); box(X, -.36, TOP + .13 + up, .012, .33, .17, wx, .002)
box(1.62, -.34, TOP + .012, .4, .1, .022, W_NEW, .003, (0, 0, .35)); box(1.6, -.42, TOP + .034, .38, .09, .02, W_NEW, .003, (0, 0, .15))
tube([(1.44, -.6, TOP + .02), (1.54, -.585, TOP + .02), (1.68, -.565, TOP + .02)], .012, W_NEW); box(1.7, -.56, TOP + .024, .035, .1, .034, iron, .006, (0, 0, .15))
for i in range(9): o = cyl(1.38 + rnd.random() * .3, -.52 - rnd.random() * .08, TOP + .003, .0022, .035, tin, (math.pi / 2, 0, rnd.random() * 3), 8)
# the suit on its hook, with the hat over it
cot = mat('cot', Base_Color=(.80, .74, .60, 1), Roughness=.95, Sheen_Weight=.3); t = cot.node_tree; no = t.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 7; no.inputs['Detail'].default_value = 5; bu = t.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .5; bu.inputs['Distance'].default_value = .02; t.links.new(no.outputs[0], bu.inputs['Height']); t.links.new(bu.outputs[0], t.nodes['Principled BSDF'].inputs['Normal'])
SX = 1.72
def fold(r, z, a): k = max(0, 1.98 - z); return r * (1 + .05 * math.sin(7 * a + z * 5) * min(1, k * 2.5) + .02 * math.sin(13 * a)), z
body = lathe('suit', smooth([(.0, 1.985), (.05, 1.98), (.075, 1.955), (.15, 1.92), (.19, 1.86), (.185, 1.7), (.178, 1.5), (.2, 1.3), (.215, 1.2), (.2, 1.195), (.0, 1.2)], 6), 160, fold); body.scale = (1, .42, 1); body.location = (SX, -.1, 0); body.data.materials.append(cot)
for s in (-1, 1): tube([(SX + s * .13, -.1, 1.9, 1.0), (SX + s * .2, -.11, 1.84, 1.15), (SX + s * .245, -.13, 1.66, 1.05), (SX + s * .25, -.15, 1.48, 1), (SX + s * .235, -.16, 1.33, .82), (SX + s * .232, -.16, 1.3, .78)], .058, cot); cyl(SX + s * .233, -.16, 1.3, .047, .03, mat('cf%d' % s, Base_Color=(.55, .48, .36, 1), Roughness=.9))
tube([(SX, -.19, 1.95), (SX + .004, -.186, 1.7), (SX, -.19, 1.45), (SX, -.195, 1.22)], .0045, brass); box(SX - .085, -.186, 1.72, .095, .01, .1, cot, .004)
straw = mat('straw', Base_Color=(.70, .50, .22, 1), Roughness=.85); t = straw.node_tree; wv = t.nodes.new('ShaderNodeTexWave'); wv.wave_type = 'RINGS'; wv.rings_direction = 'Z'; wv.inputs['Scale'].default_value = 30; co = t.nodes.new('ShaderNodeTexCoord'); bu = t.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .5; bu.inputs['Distance'].default_value = .004; t.links.new(co.outputs['Object'], wv.inputs['Vector']); t.links.new(wv.outputs[1], bu.inputs['Height']); t.links.new(bu.outputs[0], t.nodes['Principled BSDF'].inputs['Normal'])
hat = lathe('hat', smooth([(0, .12), (.06, .118), (.095, .1), (.105, .05), (.108, .008), (.14, 0), (.2, -.006), (.235, .004), (.2, -.014), (.108, -.006)], 6), 90); hat.data.materials.append(straw); hat.location = (SX, -.17, 2.08); hat.rotation_euler = (.42, .04, 0)
band = lathe('band', [(.109, .012), (.1115, .012), (.1105, .04), (.107, .04)], 60); band.data.materials.append(W_DARK); band.location = hat.location; band.rotation_euler = hat.rotation_euler
veil = mat('veil', Base_Color=(.015, .015, .018, 1), Roughness=.9, Alpha=.3); ve = lathe('veil', smooth([(.2, -.01), (.185, -.06), (.165, -.13), (.17, -.19)], 6), 120, lambda r, z, a: (r * (1 + .05 * math.sin(11 * a) * min(1, -z * 6)), z)); ve.scale = (1, .55, 1); ve.data.materials.append(veil); ve.location = (SX, -.15, 2.07)
cyl(SX, -.05, 2.13, .012, .12, iron, (math.pi / 2, 0, 0))
# smoker
SM = (.83, -.26); cyl(SM[0], SM[1], TOP + .085, .05, .17, tin); cyl(SM[0], SM[1], TOP + .2, .05, .07, tin, r2=.014); tube([(SM[0], SM[1], TOP + .22), (SM[0] - .015, SM[1] - .03, TOP + .25), (SM[0] - .04, SM[1] - .06, TOP + .265)], .013, tin); box(SM[0] + .085, SM[1], TOP + .1, .05, .1, .15, W_DARK, .008)
shelf(2.15, 3.05, 1.62)
for i in range(4): jar(2.3 + i * .2, -.11, 1.62, 0, '', False, False)
# the finished hive, waiting under the bench
bpy.ops.import_scene.gltf(filepath=REPO + '/public/assets/hive/models/hive.glb'); hv = [o for o in bpy.context.selected_objects]
hc = mat('hc', Roughness=.65); t = hc.node_tree; at = t.nodes.new('ShaderNodeVertexColor'); L_ = t.links.new(at.outputs[0], t.nodes['Principled BSDF'].inputs['Base Color'])
ms = [o for o in hv if o.type == 'MESH']; bb = [o.matrix_world @ V(c) for o in ms for c in o.bound_box]; lo = V([min(p[i] for p in bb) for i in range(3)]); hi = V([max(p[i] for p in bb) for i in range(3)]); k = .5 / (hi.z - lo.z)
q = Matrix.Translation(V((1.75, -.4, .22))) @ Matrix.Rotation(math.pi + .12, 4, 'Z') @ Matrix.Scale(k, 4) @ Matrix.Translation(V((-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, -lo.z)))
for o in ms:
    if o.data.color_attributes: at.layer_name = o.data.color_attributes[0].name
    w0 = o.matrix_world.copy(); o.parent = None; o.matrix_world = q @ w0; o.data.materials.clear(); o.data.materials.append(hc)
# ---- light: morning in at the window, and a bulb on a flex
# the post, leaning on the window: 1 letter, or a few
ENV = mat('env', Base_Color=(.74, .66, .49, 1), Roughness=.9); FOLD = mat('fold', Base_Color=(.40, .32, .20, 1), Roughness=.9); WAX = mat('wax', Base_Color=(.62, .27, .02, 1), Roughness=.35)
SILL = WZ - WH / 2 + .005
def letter(x, y, turn, seal=True, w=.25, h=.165):
    n0 = set(coll.objects); box(0, 0, h / 2, w, .007, h, ENV, .003)
    tube([(-w / 2 + .006, -.005, h - .005), (0, -.007, h * .42), (w / 2 - .006, -.005, h - .005)], .0016, FOLD)
    for s in (-1, 1): tube([(s * (w / 2 - .006), -.004, .005), (s * .022, -.004, h * .44)], .0009, FOLD)
    if seal: cyl(0, -.011, h * .42, .021, .009, WAX, (math.pi / 2, 0, 0), 14)
    bpy.context.view_layer.update(); new = [o for o in coll.objects if o not in n0]
    for o in new: o.matrix_world = Matrix.Translation(V((x, y, SILL))) @ Matrix.Rotation(turn, 4, 'Y') @ Matrix.Rotation(math.radians(-14), 4, 'X') @ o.matrix_world
    return new
PX = WX - WW / 2 + .2
POST = [letter(PX, -.115, .03), letter(PX + .11, -.095, .13) + letter(PX - .05, -.075, -.07)]
def area(loc, look, size, power, col, sy=None):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = power; l.color = col; l.size = size
    if sy: l.shape = 'RECTANGLE'; l.size_y = sy
    o = bpy.data.objects.new('l', l); coll.objects.link(o); o.location = loc; o.rotation_euler = (V(look) - V(loc)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; o.visible_glossy = False; return o
area((WX, -.12, WZ), (WX - .1, -1.4, .9), WW, 26, (1, .86, .62), WH)
area((-3.0, -3.4, 3.1), (-.4, 0, 1.3), 2.6, 78, (1, .80, .56)); area((3.4, -3.2, 2.5), (.8, 0, 1.2), 2.2, 44, (1, .70, .45)); area((0, -3.4, .8), (0, 0, .6), 3.5, 14, (.75, .82, 1))
bulb = mat('bulb', Base_Color=(1, .8, .5, 1)); b = bulb.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value = (1, .66, .3, 1); b.inputs['Emission Strength'].default_value = 14
for X in (-1.5, 1.42):
    tube([(X, -.5, 3.4), (X, -.5, 2.7), (X, -.5, 2.56)], .005, iron); cyl(X, -.5, 2.54, .02, .05, brass); bpy.ops.mesh.primitive_uv_sphere_add(radius=.034, location=(X, -.5, 2.49)); bpy.context.object.data.materials.append(bulb); bpy.ops.object.shade_smooth()
    p = bpy.data.lights.new('p', 'POINT'); p.energy = 13; p.color = (1, .68, .36); p.shadow_soft_size = .05; o = bpy.data.objects.new('p', p); coll.objects.link(o); o.location = (X, -.56, 2.4)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.03, .024, .02, 1)
cam = bpy.data.cameras.new('cam'); cam.lens = 50; cam.sensor_fit = 'VERTICAL'; cam.sensor_height = 24; co = bpy.data.objects.new('cam', cam); coll.objects.link(co); sc.camera = co
# the whole height of the picture is VH metres of wall, and no more than that is ever seen
D, VH, MID = 6.0, 2.75, 1.68; cam.lens = 24 * D / VH; co.location = (0, -D, MID); co.rotation_euler = (math.radians(90), 0, 0)
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .55
sc.render.film_transparent = True; sc.cycles.samples = SPP; sc.render.resolution_y = HGT; sc.render.resolution_x = int(HGT * 6 / VH)
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
def at(x, y, z): k = D / (D + y); return (.5 + x * k / 6, .5 - (z - MID) * k / VH)   # where it comes out, 0 to 1 across and down
def rect(xa, xb, y, za, zb): a, b = at(xa, y, zb), at(xb, y, za); X, Y = sc.render.resolution_x, sc.render.resolution_y; l, t, r_, b_ = round(a[0] * X), round(a[1] * Y), round(b[0] * X), round(b[1] * Y); return [round(v, 6) for v in (l / X, t / Y, (r_ - l) / X, (b_ - t) / Y)]   # whole pixels, so a cut-out lies exactly over its place
where = {'window': rect(WX - WW / 2, WX + WW / 2, 0, WZ - WH / 2, WZ + WH / 2), 'family': rect(-2.26, -1.6, -.03, 1.46, 2.26), 'map': rect(-1.445, -.895, -.022, 1.34, 2.22),
         'slate': rect(SX_ - SW / 2, SX_ + SW / 2, -.17, TOP + .025, TOP + .025 + SH), 'guide': rect(-.7, -.1, -.42, TOP, TOP + .22), 'radio': rect(-1.31, -.97, -.26, TOP, TOP + .21),
         'jars': rect(-.82, .78, -.11, 2.19, 2.39), 'nucs': rect(-2.5, -1.25, -.6, TOP - .02, TOP + .31),
         'post': rect(PX - .22, PX + .3, -.11, SILL - .012, SILL + .23)}
for i, x_ in enumerate(SLOTS): where['jar%d' % i] = rect(x_ - .1, x_ + .1, -.11, 2.2, 2.39)
json.dump(where, open(OUT + '/where.json', 'w'), indent=1)
def shoot(name, r=None):
    sc.render.use_border = sc.render.use_crop_to_border = bool(r)
    if r: sc.render.border_min_x, sc.render.border_max_x, sc.render.border_min_y, sc.render.border_max_y = [v + .3 / n for v, n in ((r[0], sc.render.resolution_x), (r[0] + r[2], sc.render.resolution_x), (1 - r[1] - r[3], sc.render.resolution_y), (1 - r[1], sc.render.resolution_y))]
    sc.render.filepath = OUT + '/' + name + '.png'; bpy.ops.render.render(write_still=True)
for o in sum(NUCS + POST, []): o.hide_render = True
if ONLY in (None, 'room'): shoot('room')
if ONLY in (None, 'nucs'):   # 1 box, then 2, then 3
    for n_, box_ in enumerate(NUCS):
        for o in box_: o.hide_render = False
        shoot(f'nucs-{n_ + 1}', where['nucs'])
    for o in sum(NUCS, []): o.hide_render = True
if ONLY in (None, 'post'):
    for n_, some in enumerate(POST):
        for o in some: o.hide_render = False
        shoot(f'post-{n_ + 1}', where['post'])
    for o in sum(POST, []): o.hide_render = True
for o in JARS: o.hide_render = True
for tone in TONES:
    for f in (6, 12):
        if ONLY not in (None, f'{tone}:{f}'): continue
        n0 = set(coll.objects)
        for x_ in SLOTS: jar(x_, -.11, 2.2, f, tone, f == 12)
        new = [o for o in coll.objects if o not in n0]
        shoot(f'{tone}-{f}', where['jars'])
        for o in new: o.hide_render = True
if ONLY in (None, 'desk'):   # the bench from above, for opening the post on. Big enough for a phone
    for i in range(9): box(30, (i - 4) * .262, rnd.uniform(-.002, .002), 3, .257, .05, W_BENCH, .006)
    area((28.6, 1.3, 2.4), (30, 0, 0), 1.2, 70, (1, .78, .54)); area((31.8, -1.2, 2.6), (30, 0, 0), 2, 16, (1, .82, .66))
    co.location = (30, 0, 4); co.rotation_euler = (0, 0, 0); cam.lens = 24 * 4 / 1.9; sc.render.resolution_y = 1200; sc.render.resolution_x = 1200; sc.view_settings.exposure = .1
    shoot('desk')
