# The beekeeper's hut as a real room, light enough for a phone to draw: the shed from
# models/shed.py, with everything you could never see thrown away, the rest made simpler, and the
# light, the grain and the dirt of the real one painted on to it as 1 picture. (Blender's own baking is far slower.)
#   <python with bpy> models/shed-room.py -- out=<dir> [state=bare] [size=4096] [spp=16] [tris=110000] [again=1]
# Working out what can't be seen takes a few minutes, and is kept in <dir>/room.blend: again=1 starts from that.
# state=bare is the same room before it's been swept, in a <dir> of its own. What was there first and what's yours can be in the
# same place, so each lot has its own renders, and everything brings its own shadow: a patch of bench (or wall) under it.
# It writes room.bin and room.json (the shape, a part at a time) and room.png (the picture). Then
# bun models/shed-room.ts <dir> puts them in public/assets/hive/room/.
import sys, os, runpy, json, time, math, array
A = dict(a.split('=', 1) for a in sys.argv[sys.argv.index('--') + 1:] if '=' in a)
OUT, SIZE, SPP, TRIS = A['out'], int(A.get('size', 4096)), int(A.get('spp', 16)), int(A.get('tris', 110000)); os.makedirs(OUT, exist_ok=True)
import bpy, bmesh, multiprocessing
from mathutils import Vector as V, Matrix
from mathutils.bvhtree import BVHTree
t0 = time.time(); say = lambda *a: print('room', round(time.time() - t0), *a, flush=True)
BARE = A.get('state') == 'bare'
YOURS, FOUND = ['guide', 'slate', 'radio', 'post2', 'map', 'suit'], ['nuc', 'sheet', 'order']
KEEP = [*YOURS, 'catalogue', *FOUND] if BARE else ['guide', 'slate', 'radio', 'post2', 'catalogue', 'map', 'suit', 'nuc1', 'nuc2', 'nuc3', 'tank', 'smoker']; names = ['room', *KEEP]   # what's on the bench once you've settled in
if 'again' not in A:
    sys.argv = ['shed.py', '--', f'out={OUT}', 'state=lived' if BARE else 'state=full', 'faces=']
    here = os.path.dirname(os.path.abspath(__file__)); g = runpy.run_path(here + '/shed.py')
    sc, coll, THINGS = bpy.context.scene, g['coll'], g['THINGS']
    what = {o.name: k for k in KEEP for o in THINGS[k]}
    for k in KEEP:
        for o in THINGS[k]: o.hide_render = False
    if BARE:   # the jars' case is made in the browser, and so are the cobwebs: lines, as they're too fine to paint on to anything
        for o in coll.objects:
            m_ = o.data.materials[0].name if getattr(o.data, 'materials', None) and len(o.data.materials) and o.data.materials[0] else ''
            if o in g['SETS']['case'] or m_ in ('cob', 'mote'): o.hide_render = True
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
    # ---- everything that shows, in the room's own measurements ----
    parts, allv, allf, whose = [], [], [], []
    for o in list(coll.objects):
        if o.type not in ('MESH', 'CURVE') or o.hide_render or o.name in (g['av'].name, g['OUTSIDE'].name): continue
        e = o.evaluated_get(dg); m = bpy.data.meshes.new_from_object(e, depsgraph=dg); m.transform(o.matrix_world)
        if not m.polygons: continue
        m.calc_loop_triangles(); n = len(allv); allv += [v.co.copy() for v in m.vertices]; allf += [tuple(n + i for i in t.vertices) for t in m.loop_triangles]; whose += [what.get(o.name, 'room')] * (len(allf) - len(whose))
        ys = [v.co.y for v in m.vertices]
        if max(ys) < .12: parts.append((o, m))
    say('shown', len(parts), 'tris', len(allf)); tree = BVHTree.FromPolygons(allv, allf)
    trees = {n: BVHTree.FromPolygons(allv, [f for f, w in zip(allf, whose) if w in ('room', n)]) if BARE else tree for n in names}
    # ---- everywhere you could be looking at it from ----
    EYES = [V((x, y, z)) for x in (-1.15, -.4, .4, 1.15) for y in (-.95, -1.9, -2.8, -3.5) for z in (1.25, 1.55)] + [V((x, -.55, z)) for x in (-1.15, -.6, 0, .6, 1.15) for z in (1.3, 1.9)] + [V((x, y, z)) for x in (-1.45, 1.45) for y in (-1.1, -2, -2.9) for z in (1.15, 1.8)]
    def seen(p, n, tree):
        for q in EYES:
            d = q - p; l = d.length
            if abs(d.dot(n)) < .02 * l: continue   # from either side: a lampshade's only 1 sheet
            if tree.ray_cast(p + n * math.copysign(.004, d.dot(n)) + d / l * .004, d / l, l - .01)[0] is None: return True
        return False
    low = []
    area = [sum(p.area for p in m.polygons) for _, m in parts]; full = [sum(len(p.vertices) - 2 for p in m.polygons) for _, m in parts]
    def hidden(ps): return [not (seen(c, n, trees[w]) or any(seen(c.lerp(v, .7), n, trees[w]) for v in vs)) for c, n, vs, w in ps]
    def cull(m, gone):
        bm = bmesh.new(); bm.from_mesh(m); bm.faces.ensure_lookup_table()
        bmesh.ops.delete(bm, geom=[bm.faces[i] for i, g_ in enumerate(gone) if g_], context='FACES'); bm.to_mesh(m); bm.free(); return len(m.polygons)
    def simpler(m, want):
        now = sum(len(p.vertices) - 2 for p in m.polygons)
        if now <= want: return m
        o = bpy.data.objects.new('t', m); coll.objects.link(o); d = o.modifiers.new('d', 'DECIMATE'); d.ratio = want / now; d.use_collapse_triangulate = True
        bpy.context.view_layer.update(); r = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); return r
    # a share each, by how big it is and how much shape there is in it; then what's hidden goes
    k = TRIS / sum(math.sqrt(a) * f ** .5 for a, f in zip(area, full)) * 2.2
    made_ = [(o, simpler(m, max(60 if f > 2000 else 12, round(math.sqrt(a) * f ** .5 * k * (1.6 if o.name in what else 1))))) for (o, m), a, f in zip(parts, area, full)]
    faces = [(p.center.copy(), p.normal.copy(), [m.vertices[i].co.copy() for i in p.vertices], what.get(o.name, 'room')) for o, m in made_ for p in m.polygons]; say('simpler', len(faces))
    def some(i): return hidden(faces[i:i + 800])
    with multiprocessing.get_context('fork').Pool(4) as pool: gone = [g_ for l in pool.imap(some, range(0, len(faces), 800)) for g_ in l]
    n = 0
    for o, m in made_:
        c_ = len(m.polygons); g_ = gone[n:n + c_]; n += c_
        if cull(m, g_): m.materials.clear(); low.append((what.get(o.name, 'room'), m))
    say('kept', len(low), 'tris', sum(sum(len(p.vertices) - 2 for p in m.polygons) for _, m in low))
    # ---- 1 mesh, 1 picture ----
    bm = bmesh.new(); tag = bm.faces.layers.int.new('part')
    for n, m in low:
        was = len(bm.faces); bm.from_mesh(m); bm.faces.ensure_lookup_table()
        for f in bm.faces[was:]: f[tag] = names.index(n)
    bmesh.ops.triangulate(bm, faces=bm.faces); me = bpy.data.meshes.new('room'); bm.to_mesh(me); bm.free()
    for l in [l.name for l in me.uv_layers]: me.uv_layers.remove(me.uv_layers[l])
    me.uv_layers.new(name='bake'); room = bpy.data.objects.new('room', me); coll.objects.link(room); room.hide_render = True
    for o, _ in parts: o['real'] = 1; o['thing'] = what.get(o.name, 'room')
    box_ = {}
    for n in KEEP:
        b = [o.matrix_world @ V(c) for o in THINGS[n] for c in o.bound_box]; box_[n] = [round(min(c[i] for c in b), 3) for i in range(3)] + [round(max(c[i] for c in b), 3) for i in range(3)]
    sc['box'] = json.dumps(box_); g['co'].name = 'cam'; bpy.ops.wm.save_as_mainfile(filepath=OUT + '/room.blend')
bpy.ops.wm.open_mainfile(filepath=OUT + '/room.blend')
sc = bpy.context.scene; coll = sc.collection; room = bpy.data.objects['room']; me = room.data; parts = [o for o in bpy.data.objects if o.get('real')]
# what was cut away under the boxes, as nobody could see it, goes back: they aren't always there
bm = bmesh.new(); bm.from_mesh(me); tag = bm.faces.layers.int['part']
for n in () if BARE else ('nuc1', 'nuc2', 'nuc3', 'tank', 'radio', 'catalogue'):
    x0, y0, z0, x1, y1, _ = json.loads(sc['box'])[n]; f = bm.faces.new([bm.verts.new((x, y, z0 - .003)) for x, y in ((x0 - .02, y0 - .02), (x1 + .02, y0 - .02), (x1 + .02, y1 + .02), (x0 - .02, y1 + .02))]); f[tag] = names.index('room')
if not BARE: a_, b_ = (json.loads(sc['box'])[n] for n in ('nuc1', 'nuc3')); f = bm.faces.new([bm.verts.new((-1.9965, y, z)) for y, z in ((a_[1] - .1, .7), (b_[4] + .1, .7), (b_[4] + .1, 1.15), (a_[1] - .1, 1.15))]); f[tag] = names.index('room')   # and the wall behind
for j_, n in enumerate(KEEP if BARE else ()):   # its shadow goes where it goes
    x0, y0, z0, x1, y1, z1 = json.loads(sc['box'])[n]; up = .0035 + j_ * .0005
    if n == 'map': continue   # flat on the door
    if n == 'suit': q_ = [(x, -3.985 + up, z) for x, z in ((x0 - .12, z0 - .1), (x1 + .06, z0 - .1), (x1 + .06, z1 + .03), (x0 - .12, z1 + .03))]
    else: top = .72 if n == 'order' else .92; lo, hi = (-3.985, -3.515) if n == 'order' else (-.60, -.02); q_ = [(x, y, top + up) for x, y in ((x0 - .12, max(lo, y0 - .12)), (x1 + .08, max(lo, y0 - .12)), (x1 + .08, min(hi, y1 + .08)), (x0 - .12, min(hi, y1 + .08)))]
    f = bm.faces.new([bm.verts.new(p_) for p_ in q_]); f[tag] = names.index(n)
bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3]); bm.normal_update(); bm.to_mesh(me); bm.free()
bpy.ops.object.select_all(action='DESELECT'); room.select_set(True); bpy.context.view_layer.objects.active = room
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
say(len(me.polygons), len(me.loops), len(me.uv_layers[0].data), len(me.attributes['part'].data)); uv = me.uv_layers[0].data; part = [0] * len(me.polygons); me.attributes['part'].data.foreach_get('value', part)
for p in me.polygons:   # finer on the things you'd go up to, coarser on the floor and the roof
    c = p.center; s = 1.9 if part[p.index] else 1.5 if .9 < c.z < 1.35 and c.y > -.7 else .62 if c.z < .8 or c.z > 2.6 else 1
    for i in p.loop_indices: uv[i].uv *= s
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=2.5 / SIZE, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT')
say('unwrapped'); uv = me.uv_layers[0].data
# ---- written down ----
vs, seen_, tris = [], {}, {n: [] for n in names}
for p in me.polygons:
    for i in p.loop_indices:
        co, q = me.vertices[me.loops[i].vertex_index].co, uv[i].uv; key = (round(co.x * 5000), round(co.y * 5000), round(co.z * 5000), round(q.x * 65535), round(q.y * 65535)); tris[names[part[p.index]]].append(seen_.setdefault(key, len(seen_)))
with open(OUT + '/room.bin', 'wb') as f:
    array.array('h', [c for k_ in seen_ for c in (*k_[:3], 0)]).tofile(f); array.array('H', [max(0, min(65535, c)) for k_ in seen_ for c in k_[3:]]).tofile(f); array.array('I', [i for n in names for i in tris[n]]).tofile(f)
json.dump({'verts': len(seen_), 'scale': 5000, 'parts': {n: len(tris[n]) for n in names}, 'box': json.loads(sc['box'])}, open(OUT + '/room.json', 'w'))
say('verts', len(seen_), 'tris', {n: len(t) // 3 for n, t in tris.items()})
# ---- pictures of the real one, from all over it ----
# where from, where at, how wide (degrees) and how many pixels across
VIEWS = [((0, -2, 1.44), (0, 0, 1.44), 92, 1300), ((-.75, -1.15, 1.62), (-.72, 0, 1.05), 75, 1100), ((.75, -1.15, 1.62), (.72, 0, 1.05), 75, 1100), ((0, -.75, 2.1), (0, -.3, .9), 80, 900),
    ((-1.3, -.9, 2.0), (-1.9, -.2, .9), 90, 700), ((1.3, -.9, 2.0), (1.9, -.2, .9), 90, 700), ((0, -1.5, .45), (0, 0, .5), 105, 700), ((.9, -1.5, 1.5), (-2, -1.1, 1.3), 90, 800), ((-.9, -1.5, 1.5), (2, -1.1, 1.3), 90, 800),
    ((0, -1.5, 1.5), (0, -1.1, 0), 105, 800), ((0, -1.5, 1.2), (0, -1.1, 2.9), 105, 800), ((-.2, -.5, 1.3), (1.6, -.15, 1.05), 75, 700), ((.3, -.5, 1.3), (-1.5, -.15, 1.05), 75, 700)]
# the same of the other 3 walls, each turned round from the window's, then the floor, the roof and the corners
ROUND_ = [((0, -2, 1.44), (0, 0, 1.3), 92, 1000), ((-.8, -1.2, 1.65), (-.8, 0, 1.0), 82, 800), ((.8, -1.2, 1.65), (.8, 0, 1.0), 82, 800), ((0, -1.6, .5), (0, 0, .45), 105, 500)]
def turned(p, i): a = i * math.pi / 2; x, y = p[0], p[1] + 2; return (x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a) - 2, p[2])
VIEWS += [(turned(a, i), turned(b, i), w, px) for i in (1, 2, 3) for a, b, w, px in ROUND_]
VIEWS += [((0, -2.2, 2.3), (0, -2.25, 0), 112, 900), ((0, -2.6, .7), (0, -2.65, 2.9), 112, 800), ((.9, -1.6, 1.5), (-1.9, -3.8, 1.2), 85, 700), ((-.9, -1.6, 1.5), (1.9, -3.8, 1.2), 85, 700)]
R = sc.render; co = bpy.data.objects['cam']; c = co.data; c.sensor_fit = 'HORIZONTAL'; c.sensor_width = 36; c.shift_x = c.shift_y = 0; room.hide_render = True; R.film_transparent = False
def stand(at, to, wide, px):
    co.matrix_world = Matrix.Translation(V(at)) @ (V(to) - V(at)).to_track_quat('-Z', 'Y').to_matrix().to_4x4(); c.lens = 18 / math.tan(math.radians(wide / 2)); R.resolution_x = R.resolution_y = px; bpy.context.view_layer.update(); return co.matrix_world.copy()
def shoot(lot, ks):
    for k_ in ks:
        f = f'{OUT}/{lot}{k_}'
        if os.path.exists(f + '.png'): continue
        stand(*VIEWS[k_]); R.image_settings.media_type = 'IMAGE'; R.image_settings.file_format = 'PNG'; R.image_settings.color_mode = 'RGB'; sc.cycles.samples = SPP; sc.cycles.use_denoising = True; R.filepath = f + '.png'; bpy.ops.render.render(write_still=True)
        say('view', lot, k_)
B_ = json.loads(sc['box']); every = range(len(VIEWS))
# LOTS is the renders there are: which views, what's in the room in them, and which parts take their colours from each view
if BARE:
    GOES = KEEP; LOTS = [('b', every, [], lambda k_: ['room']), ('y', [0, 1, 2, 3, 11, 12, 17, 18, 19], [*YOURS, 'catalogue'], lambda k_: YOURS), ('f', [0, 1, 2, 3, 5, 11, 12, 17, 18, 19], [*FOUND, 'catalogue'], lambda k_: [*FOUND, 'catalogue'])]
    for lot, ks, there, _ in LOTS:
        for o in parts: o.hide_render = o['thing'] != 'room' and o['thing'] not in there
        shoot(lot, ks)
else:
    # the walls again, without what comes and goes, or its outline's left on the wall when it isn't there
    GOES = ['suit', 'nuc1', 'nuc2', 'nuc3', 'tank', 'radio', 'catalogue']; WALLS_ = [0, 1, 2, 3, 4, 5, 11, 12] + [k_ for k_ in range(13, 25) if (k_ - 13) % 4 < 3]; stays = [n for n in names if n not in GOES]
    def its(o): c_ = sum((o.matrix_world @ V(q_) for q_ in o.bound_box), V()) / 8; return any(all(B_[n][j] - .01 <= c_[j] <= B_[n][j + 3] + .01 for j in range(3)) for n in GOES)
    LOTS = [('v', every, GOES, lambda k_: GOES if k_ in WALLS_ else names), ('b', WALLS_, [], lambda k_: stays)]; shoot('v', every)
    away = [o for o in parts if its(o) and max(o.dimensions) < 1.3]; say('comes and goes', len(away)); [o.__setattr__('hide_render', True) for o in away]; shoot('b', WALLS_)
# ---- and painted on to it: every dot of the picture takes its colour from whoever saw it best ----
import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.spatial import cKDTree
P, N = np.zeros((SIZE, SIZE, 3), np.float32), np.zeros((SIZE, SIZE, 3), np.float32); W_ = np.zeros((SIZE, SIZE), np.int8); on = np.zeros((SIZE, SIZE), bool)
for p in me.polygons:
    q = np.array([uv[i].uv for i in p.loop_indices]) * SIZE; w3 = np.array([me.vertices[me.loops[i].vertex_index].co for i in p.loop_indices]); x0, y0 = np.floor(q.min(0) - 1).astype(int).clip(0, SIZE - 1); x1, y1 = np.ceil(q.max(0) + 1).astype(int).clip(0, SIZE - 1)
    X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); d = (q[1, 1] - q[2, 1]) * (q[0, 0] - q[2, 0]) + (q[2, 0] - q[1, 0]) * (q[0, 1] - q[2, 1])
    if abs(d) < 1e-9: continue
    a = ((q[1, 1] - q[2, 1]) * (X + .5 - q[2, 0]) + (q[2, 0] - q[1, 0]) * (Y + .5 - q[2, 1])) / d; b = ((q[2, 1] - q[0, 1]) * (X + .5 - q[2, 0]) + (q[0, 0] - q[2, 0]) * (Y + .5 - q[2, 1])) / d; e = -.02; ok = (a >= e) & (b >= e) & (1 - a - b >= e)
    P[Y[ok], X[ok]] = a[ok][:, None] * w3[0] + b[ok][:, None] * w3[1] + (1 - a - b)[ok][:, None] * w3[2]; N[Y[ok], X[ok]] = p.normal; W_[Y[ok], X[ok]] = part[p.index]; on[Y[ok], X[ok]] = True
say('laid out', round(on.mean(), 2)); pts, nor, mine = P[on], N[on], W_[on]; col, tot = np.zeros((len(pts), 3)), np.zeros(len(pts))
solid_ = {lot: BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [tuple(p.vertices) for p in me.polygons if names[part[p.index]] not in GOES or names[part[p.index]] in there]) for lot, _, there, _ in LOTS}
def clear(job):   # can each of these be seen from there?
    eye, which, lot = job; eye = V(eye); o = np.zeros(len(which), bool)
    for n_, i in enumerate(which):
        a = V(pts[i].tolist()); n = V(nor[i].tolist()); a += n * math.copysign(.004, (eye - a).dot(n)); d = eye - a; o[n_] = solid_[lot].ray_cast(a, d.normalized(), d.length)[0] is None
    return o
pool = multiprocessing.get_context('fork').Pool(4)
for k_, v_, lot, takes in [(k_, VIEWS[k_], lot, [names.index(n) for n in whose_(k_)]) for lot, ks, _, whose_ in LOTS for k_ in ks]:
    M = np.array(stand(*v_).inverted()); px, fo = v_[3], .5 / math.tan(math.radians(v_[2] / 2)); pic = np.asarray(Image.open(f'{OUT}/{lot}{k_}.png').convert('RGB'), np.float32)
    l = pts @ M[:3, :3].T + M[:3, 3]; z = -l[:, 2]; zz = np.maximum(z, .01); u_, w_ = (l[:, 0] / zz * fo + .5) * px, (.5 - l[:, 1] / zz * fo) * px; inn = (z > .03) & (u_ > 1) & (u_ < px - 2) & (w_ > 1) & (w_ < px - 2)
    to = np.array(v_[0]) - pts; far = np.linalg.norm(to, axis=1); cos = np.abs((to * nor).sum(1)) / far
    sees = inn & (cos > .03) & np.isin(mine, takes); which = np.flatnonzero(sees); sees[which] = np.concatenate(pool.map(clear, [(v_[0], w_, lot) for w_ in np.array_split(which, 16)])); c3 = np.stack([ndimage.map_coordinates(pic[..., j], [w_ - .5, u_ - .5], order=1, mode='nearest') for j in range(3)], 1)
    w = np.where(sees, cos * (fo * px / zz) ** 2, 0); w = (w / 1e5) ** 3; col += c3 * w[:, None]; tot += w; say('view', k_, 'saw', round(sees.mean(), 2))
say('seen', round((tot > 0).mean(), 3)); out = np.where((tot > 0)[:, None], col / np.maximum(tot, 1e-30)[:, None], 0); yes = tot > 0
# what nobody saw looks like the nearest thing to it in the room that somebody did, facing the same way
out[~yes] = out[yes][cKDTree(np.hstack([pts[yes], nor[yes] * .05])).query(np.hstack([pts[~yes], nor[~yes] * .05]), workers=4)[1]]
im = np.zeros((SIZE, SIZE, 3), np.float32); im[on] = out; good = on
ix = ndimage.distance_transform_edt(~good, return_distances=False, return_indices=True); im = im[ix[0], ix[1]]   # and the gaps between, so nothing leaks in at the edges
Image.fromarray(im[::-1].round().clip(0, 255).astype(np.uint8)).save(OUT + '/room.png'); say('done')
