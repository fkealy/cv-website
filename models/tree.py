# What the family tree (src/scripts/hive/tree.ts) hangs on: the boards, 4 frames, a brass pin and the
# rosettes. The drawing paper is models/tree-paper.py. The tree itself is drawn in code.
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P models/tree.py -- <dir> [only these]
#   /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P models/tree-paper.py -- <dir>
#   bun models/tree-sheet.ts <dir>    puts them in public/assets/hive/tree/
# Each frame's hole and nail are printed to where.json: they go in FRAMES in tree.ts.
import bpy, math, random, sys, json
from mathutils import Vector as V
a = sys.argv[sys.argv.index('--') + 1:]; OUT = a[0]; ONLY = a[1:] 
rnd = random.Random(5)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 96; sc.cycles.use_denoising = True
try:
    p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'METAL'; p.get_devices(); [setattr(d, 'use', True) for d in p.devices]; sc.cycles.device = 'GPU'
except Exception as e: print('cpu', e)
def mat(name, col, rough=.6, metal=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; return m
def wood(name, dark, light, sc_, rough=.65, bump=.35, chip=None):
    m = mat(name, light, rough); t = m.node_tree; bs = t.nodes['Principled BSDF']
    co, mp, no, rp, ob, ad = (t.nodes.new('ShaderNode' + k) for k in ('TexCoord', 'Mapping', 'TexNoise', 'ValToRGB', 'ObjectInfo', 'VectorMath'))
    mp.inputs['Scale'].default_value = sc_; no.inputs['Scale'].default_value = 2.4; no.inputs['Detail'].default_value = 8; no.inputs['Distortion'].default_value = .7
    ad.operation = 'MULTIPLY_ADD'; ad.inputs[1].default_value = (9, 9, 9)
    e = rp.color_ramp.elements; e[0].position = .3; e[0].color = (*dark, 1); e[1].position = .72; e[1].color = (*light, 1)
    hs = t.nodes.new('ShaderNodeHueSaturation'); mr = t.nodes.new('ShaderNodeMapRange'); mr.inputs[3].default_value = .78; mr.inputs[4].default_value = 1.18
    bu = t.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = bump; bu.inputs['Distance'].default_value = .004
    L = t.links.new; L(ob.outputs['Random'], ad.inputs[0]); L(co.outputs['Object'], ad.inputs[2]); L(ad.outputs[0], mp.inputs[0]); L(mp.outputs[0], no.inputs['Vector']); L(no.outputs[0], rp.inputs[0]); L(rp.outputs[0], hs.inputs['Color']); L(ob.outputs['Random'], mr.inputs[0]); L(mr.outputs[0], hs.inputs['Value'])
    out = hs.outputs[0]
    if chip:  # paint, worn through here and there
        n2 = t.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 26; n2.inputs['Detail'].default_value = 6; L(co.outputs['Object'], n2.inputs['Vector'])
        r2 = t.nodes.new('ShaderNodeValToRGB'); r2.color_ramp.elements[0].position = .60; r2.color_ramp.elements[1].position = .64; L(n2.outputs[0], r2.inputs[0])
        mx = t.nodes.new('ShaderNodeMixRGB'); mx.inputs[2].default_value = (*chip, 1); L(out, mx.inputs[1]); L(r2.outputs[0], mx.inputs[0]); out = mx.outputs[0]
    L(out, bs.inputs['Base Color']); L(no.outputs[0], bu.inputs['Height']); L(bu.outputs[0], bs.inputs['Normal']); return m
def box(x, z, y, w, h, d, m, bev=.004, rot=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, y, z), rotation=(0, rot, 0)); o = bpy.context.object; o.scale = (w, d, h); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    q = o.modifiers.new('b', 'BEVEL'); q.width = bev; q.segments = 3; o.data.materials.append(m); return o
def tube(pts, r, m):
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 5; s = c.splines.new('POLY'); s.points.add(len(pts) - 1)
    for p, q in zip(s.points, pts): p.co = (*q, 1)
    o = bpy.data.objects.new('c', c); sc.collection.objects.link(o); c.materials.append(m); return o
def mesh(vs, fs, m, smooth=True):
    me = bpy.data.meshes.new('m'); me.from_pydata(vs, [], fs); me.materials.append(m); [setattr(p, 'use_smooth', smooth) for p in me.polygons]; o = bpy.data.objects.new('m', me); sc.collection.objects.link(o); return o
def area(loc, look, size, power, col):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = power; l.color = col; l.size = size; o = bpy.data.objects.new('l', l); sc.collection.objects.link(o); o.location = loc; o.rotation_euler = (V(look) - V(loc)).to_track_quat('-Z', 'Y').to_euler()
sun = bpy.data.lights.new('s', 'SUN'); sun.energy = 2.6; sun.color = (1, .80, .56); sun.angle = .12; so = bpy.data.objects.new('s', sun); sc.collection.objects.link(so); so.rotation_euler = (V((0, 0, 0)) - V((-.62, -1, .95))).to_track_quat('-Z', 'Y').to_euler()
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.42, .33, .25, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55
cam = bpy.data.cameras.new('cam'); cam.type = 'ORTHO'; co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co); sc.camera = co; co.rotation_euler = (math.radians(90), 0, 0)
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .55
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
def shoot(name, x, z, w_, h_, px):
    co.location = (x, -3, z); cam.ortho_scale = max(w_, h_); sc.render.resolution_x = round(w_ * px); sc.render.resolution_y = round(h_ * px); sc.render.filepath = f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True)
want = lambda n: not ONLY or n in ONLY
if want('boards'):
    sc.render.film_transparent = False; W = wood('wall', (.075, .047, .03), (.23, .155, .10), (14, 14, 1.2)); made = []
    ws = [.17, .185, .155, .19, .165, .175, .18, .16, .19, .15, .1700]; k = 2 / sum(ws); x = -1
    for v in ws: v *= k; made.append(box(x + v / 2, 0, 0, v - .006, 4.4, .03, W, .004)); x += v
    fe = box(0, 0, .03, 4, 5, .01, mat('felt', (.012, .008, .006), 1), .001); shoot('boards', 0, 0, 2, 3.3, 512)
    for o in made + [fe]: o.hide_render = True
sc.render.film_transparent = True
bpy.ops.mesh.primitive_plane_add(size=8, rotation=(math.radians(90), 0, 0)); wall = bpy.context.object; wall.is_shadow_catcher = True
iron = mat('iron', (.05, .05, .055), .45, .9); brass = mat('brass', (.72, .47, .16), .3, 1); string = mat('string', (.36, .26, .15), .9)
oak = wood('oak', (.05, .022, .01), (.17, .082, .04), (3, 30, 30)); oakU = wood('oakU', (.05, .022, .01), (.17, .082, .04), (30, 30, 3))
pine = wood('pine', (.42, .25, .115), (.70, .48, .26), (3, 30, 30)); pineU = wood('pineU', (.42, .25, .115), (.70, .48, .26), (30, 30, 3))
grn = wood('grn', (.10, .19, .15), (.16, .28, .22), (3, 30, 30), .5, .2, (.50, .32, .16)); grnU = wood('grnU', (.10, .19, .15), (.16, .28, .22), (30, 30, 3), .5, .2, (.50, .32, .16))
# each stands in a spot of its own, 3 metres along, and only it is drawn. w, h: the hole
where = {}
def finish(name, X, w, h, bw, obs, nail):
    M = .035; x0, x1 = X - w / 2 - bw - M, X + w / 2 + bw + M; z1, z0 = nail + .02, -h / 2 - bw - M; wall.location = (X, 0, 0)
    tube([(X - w * .32, -.012, h / 2 + bw * .6), (X, -.016, nail), (X + w * .32, -.012, h / 2 + bw * .6)], .0013, string)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.0055, location=(X, -.024, nail)); bpy.context.object.data.materials.append(brass)
    W, H = x1 - x0, z1 - z0; shoot(name, (x0 + x1) / 2, (z0 + z1) / 2, W, H, 1500)
    where[name] = dict(ratio=round(W / H, 4), hole=[round(v * 100, 2) for v in ((X - w / 2 - x0) / W, (z1 - h / 2) / H, w / W, h / H)], nail=round((z1 - nail) / H * 100, 2))
def bars(X, w, h, bw, m, mU, d=.022, over=0, lip=None):
    for s in (-1, 1):
        box(X, s * (h / 2 + bw / 2), -d / 2 - (.006 if over else 0), w + 2 * bw + 2 * over, bw, d, m, .003); box(X + s * (w / 2 + bw / 2), 0, -d / 2, bw, h + (2 * bw + 2 * over if over else 0), d, mU, .003)
        if lip:
            box(X, s * (h / 2 + .002), -d - .001, w + .012, .007, .006, lip, .002); box(X + s * (w / 2 + .002), 0, -d - .001, .007, h + .012, .006, lip, .002)
F = [('oak', .20, .16, .026), ('oval', .21, .165, .022), ('pine', .19, .165, .024), ('green', .17, .18, .028)]
for i, (n, w_, h_, bw) in enumerate(F):
    X = 4 + 3 * i
    if not want(n): continue
    if n == 'oak': bars(X, w_, h_, bw, oak, oakU, .024, 0, brass)
    if n == 'pine': bars(X, w_, h_, bw, pine, pineU, .016, .014)
    if n == 'green': bars(X, w_, h_, bw, grn, grnU, .02)
    if n == 'oval':
        P = [(0, .002), (.002, .012), (.006, .016), (.009, .013), (.012, .018), (.017, .021), (.021, .015), (.022, 0)]; N = 96; vs = []; fs = []
        for a_ in range(N):
            t = a_ / N * math.tau; bead = .0012 * math.cos(a_ / N * math.tau * 48)
            for j, (r, y) in enumerate(P): vs.append((X + (w_ / 2 + r) * math.cos(t), -y - (bead if j == 4 else 0), (h_ / 2 + r) * math.sin(t)))
        k = len(P)
        for a_ in range(N):
            for j in range(k - 1): b_ = (a_ + 1) % N; fs.append((a_ * k + j, a_ * k + j + 1, b_ * k + j + 1, b_ * k + j))
        mesh(vs, fs, mat('gilt', (.60, .36, .11), .38, .9))
    finish(n, X, w_, h_, bw, None, h_ / 2 + bw + .05)
if want('pin'):
    X = 20; wall.location = (X, 0, 0)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.010, location=(X, -.004, 0), segments=48, ring_count=24); o = bpy.context.object; o.scale = (1, .45, 1); o.data.materials.append(brass); bpy.ops.object.shade_smooth(); shoot('pin', X + .003, -.003, .036, .036, 3000)
for i, (n, c, c2) in enumerate([('red', (.42, .03, .025), (.75, .62, .42)), ('blue', (.05, .12, .30), (.75, .62, .42)), ('gold', (.62, .33, .03), (.30, .03, .02)), ('moss', (.07, .17, .06), (.72, .50, .12))]):
    if not want(n): continue
    X = 24 + 3 * i; wall.location = (X, 0, 0); m, m2 = mat(n, c, .55), mat(n + '2', c2, .55); [m_.node_tree.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value for m_ in (m, m2)]
    # 2 tails, cut in a V, then 2 rings of pleats and a button
    for s, L in ((-1, .078), (1, .070)):
        vs = []; g = s * .28
        for j in range(13):
            z = -.004 - L * j / 12; y = -.006 - .003 * math.sin(j * .9 + s)
            for u in (-1, 0, 1): zz = z + (.010 if j == 12 and u == 0 else 0); X_, Z_ = u * .0105, zz; vs.append((X + X_ * math.cos(g) - Z_ * math.sin(g) * 1, y - (.0015 if u == 0 else 0), X_ * math.sin(g) * 1 + Z_ * math.cos(g)))
        mesh(vs, [(j * 3 + u, j * 3 + u + 1, j * 3 + u + 4, j * 3 + u + 3) for j in range(12) for u in (0, 1)], m)
    for R0, R1, y0, n_, mm in ((.012, .036, -.012, 30, m), (.009, .025, -.019, 24, m2)):
        vs = []; K = n_ * 2
        for a_ in range(K):
            t = (a_ + (.45 if a_ % 2 else 0)) / K * math.tau; up = .006 if a_ % 2 else 0
            for R, d in ((R0, .3), (R1, 1)): q = R + (rnd.uniform(-.0006, .0006) if d == 1 else 0); vs.append((X + q * math.cos(t), y0 - up * d, q * math.sin(t)))
        mesh(vs, [(a_ * 2, a_ * 2 + 1, (a_ * 2 + 3) % (2 * K), (a_ * 2 + 2) % (2 * K)) for a_ in range(K)], mm, False)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.0125, location=(X, -.02, 0), segments=48, ring_count=24); o = bpy.context.object; o.scale = (1, .45, 1); o.data.materials.append(m); bpy.ops.object.shade_smooth()
    shoot(n, X + .001, -.021, .094, .134, 2100)
if len(where) < 4: raise SystemExit
print('WHERE', json.dumps(where)); open(OUT + '/where.json', 'w').write(json.dumps(where))
