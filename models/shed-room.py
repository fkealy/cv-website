# The bench end of the beekeeper's hut as a real room, light enough for a phone to draw: the shed from
# models/shed.py, with everything you could never see thrown away, the rest made simpler, and the
# light, the grain and the dirt of the real one baked on to it as 1 picture.
#   <python with bpy> models/shed-room.py -- out=<dir> [size=2048] [spp=32] [tris=60000] [again=1]
# Working out what can't be seen takes about 5 minutes, and is kept in <dir>/room.blend: again=1 starts from that.
# It writes room.bin and room.json (the shape, a part at a time) and room.png (the picture). Then
# bun models/shed-room.ts <dir> puts them in public/assets/hive/room/.
import sys, os, runpy, json, time, math, array
A = dict(a.split('=', 1) for a in sys.argv[sys.argv.index('--') + 1:] if '=' in a)
OUT, SIZE, SPP, TRIS = A['out'], int(A.get('size', 2048)), int(A.get('spp', 32)), int(A.get('tris', 60000)); os.makedirs(OUT, exist_ok=True)
import bpy, bmesh
from mathutils import Vector as V, Matrix
from mathutils.bvhtree import BVHTree
t0 = time.time(); say = lambda *a: print('room', round(time.time() - t0), *a, flush=True)
KEEP = ['guide', 'slate', 'radio', 'post2', 'catalogue']; names = ['room', *KEEP]   # what's on the bench once you've settled in
if 'again' not in A:
    sys.argv = ['shed.py', '--', f'out={OUT}', 'state=full', 'faces=']
    here = os.path.dirname(os.path.abspath(__file__)); g = runpy.run_path(here + '/shed.py')
    sc, coll, THINGS = bpy.context.scene, g['coll'], g['THINGS']
    what = {o.name: k for k in KEEP for o in THINGS[k]}
    for k in KEEP:
        for o in THINGS[k]: o.hide_render = False
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
    BACK = -2.02   # only this side of the middle of the room
    # ---- everything that shows, in the room's own measurements ----
    parts, allv, allf = [], [], []
    for o in list(coll.objects):
        if o.type not in ('MESH', 'CURVE') or o.hide_render or o.name in (g['av'].name, g['OUTSIDE'].name): continue
        e = o.evaluated_get(dg); m = bpy.data.meshes.new_from_object(e, depsgraph=dg); m.transform(o.matrix_world)
        if not m.polygons: continue
        m.calc_loop_triangles(); n = len(allv); allv += [v.co.copy() for v in m.vertices]; allf += [tuple(n + i for i in t.vertices) for t in m.loop_triangles]
        ys = [v.co.y for v in m.vertices]
        if max(ys) > BACK and max(ys) < .05: parts.append((o, m))
    say('shown', len(parts), 'tris', len(allf)); tree = BVHTree.FromPolygons(allv, allf)
    # ---- where a bee could be, looking at it ----
    EYES = [V((x, y, z)) for x in (-1.5, -.5, .5, 1.5) for y in (-2.9, -1.7, -.95) for z in (.5, 1.15, 1.7, 2.35)] + [V((x, -.45, z)) for x in (-1.4, -.7, 0, .7, 1.4) for z in (1.25, 1.9)]
    def seen(p, n):
        for q in EYES:
            d = q - p; l = d.length
            if d.dot(n) < .02 * l: continue
            if tree.ray_cast(p + n * .004 + d / l * .004, d / l, l - .01)[0] is None: return True
        return False
    low = []
    area = [sum(p.area for p in m.polygons) for _, m in parts]; full = [sum(len(p.vertices) - 2 for p in m.polygons) for _, m in parts]
    def cull(m):
        bm = bmesh.new(); bm.from_mesh(m); bm.faces.ensure_lookup_table()
        gone = [f for f in bm.faces if f.calc_center_median().y < BACK or not (seen(f.calc_center_median(), f.normal) or any(seen(f.calc_center_median().lerp(v.co, .7), f.normal) for v in f.verts))]
        bmesh.ops.delete(bm, geom=gone, context='FACES'); bm.to_mesh(m); bm.free(); return len(m.polygons)
    def simpler(m, want):
        now = sum(len(p.vertices) - 2 for p in m.polygons)
        if now <= want: return m
        o = bpy.data.objects.new('t', m); coll.objects.link(o); d = o.modifiers.new('d', 'DECIMATE'); d.ratio = want / now; d.use_collapse_triangulate = True
        bpy.context.view_layer.update(); r = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); return r
    # a share each, by how big it is and how much shape there is in it; then what's hidden goes
    k = TRIS / sum(math.sqrt(a) * f ** .5 for a, f in zip(area, full)) * 2.2
    for (o, m), a, f in zip(parts, area, full):
        m = simpler(m, max(12, round(math.sqrt(a) * f ** .5 * k * (1.6 if o.name in what else 1))))
        if cull(m): m.materials.clear(); low.append((what.get(o.name, 'room'), m))
    say('kept', len(low), 'tris', sum(sum(len(p.vertices) - 2 for p in m.polygons) for _, m in low))
    # ---- 1 mesh, 1 picture ----
    bm = bmesh.new(); tag = bm.faces.layers.int.new('part')
    for n, m in low:
        was = len(bm.faces); bm.from_mesh(m); bm.faces.ensure_lookup_table()
        for f in bm.faces[was:]: f[tag] = names.index(n)
    bmesh.ops.triangulate(bm, faces=bm.faces); me = bpy.data.meshes.new('room'); bm.to_mesh(me); bm.free()
    for l in [l.name for l in me.uv_layers]: me.uv_layers.remove(me.uv_layers[l])
    me.uv_layers.new(name='bake'); room = bpy.data.objects.new('room', me); coll.objects.link(room); room.hide_render = True
    for o, _ in parts: o['real'] = 1
    box_ = {}
    for n in KEEP:
        b = [o.matrix_world @ V(c) for o in THINGS[n] for c in o.bound_box]; box_[n] = [round(min(c[i] for c in b), 3) for i in range(3)] + [round(max(c[i] for c in b), 3) for i in range(3)]
    sc['box'] = json.dumps(box_); g['co'].name = 'cam'; bpy.ops.wm.save_as_mainfile(filepath=OUT + '/room.blend')
bpy.ops.wm.open_mainfile(filepath=OUT + '/room.blend')
sc = bpy.context.scene; coll = sc.collection; room = bpy.data.objects['room']; me = room.data; parts = [o for o in bpy.data.objects if o.get('real')]
bpy.ops.object.select_all(action='DESELECT'); room.select_set(True); bpy.context.view_layer.objects.active = room
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
say(len(me.polygons), len(me.loops), len(me.uv_layers[0].data), len(me.attributes['part'].data)); uv = me.uv_layers[0].data; part = [0] * len(me.polygons); me.attributes['part'].data.foreach_get('value', part)
for p in me.polygons:   # finer on the things you'd go up to, coarser on the floor and the roof
    c = p.center; s = 1.9 if part[p.index] else 1.5 if .9 < c.z < 1.35 and c.y > -.7 else .62 if c.z < .8 or c.z > 2.6 else 1
    for i in p.loop_indices: uv[i].uv *= s
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=1.5 / SIZE, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT')
say('unwrapped'); uv = me.uv_layers[0].data
# ---- written down ----
vs, seen_, tris = [], {}, {n: [] for n in names}
for p in me.polygons:
    for i in p.loop_indices:
        co, q = me.vertices[me.loops[i].vertex_index].co, uv[i].uv; key = (round(co.x * 8000), round(co.y * 8000), round(co.z * 8000), round(q.x * 65535), round(q.y * 65535)); tris[names[part[p.index]]].append(seen_.setdefault(key, len(seen_)))
with open(OUT + '/room.bin', 'wb') as f:
    array.array('h', [c for k_ in seen_ for c in (*k_[:3], 0)]).tofile(f); array.array('H', [max(0, min(65535, c)) for k_ in seen_ for c in k_[3:]]).tofile(f); array.array('I', [i for n in names for i in tris[n]]).tofile(f)
json.dump({'verts': len(seen_), 'scale': 8000, 'parts': {n: len(tris[n]) for n in names}, 'box': json.loads(sc['box'])}, open(OUT + '/room.json', 'w'))
say('verts', len(seen_), 'tris', {n: len(t) // 3 for n, t in tris.items()})
# ---- baked ----
im = bpy.data.images.new('bake', SIZE, SIZE, float_buffer=True, alpha=True); mt = bpy.data.materials.new('bake'); mt.use_nodes = True; n = mt.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im; mt.node_tree.nodes.active = n; me.materials.append(mt)
for p in me.polygons: p.material_index = 0
bpy.data.objects['cam'].matrix_world = Matrix.Translation(V((0, -2, 1.44))) @ Matrix.Rotation(math.pi / 2, 4, 'X')
room.hide_render = False
for o in parts: o.select_set(True)
room.select_set(True); bpy.context.view_layer.objects.active = room
sc.cycles.samples = SPP; sc.cycles.use_adaptive_sampling = True; sc.render.bake.view_from = 'ACTIVE_CAMERA'; sc.render.bake.margin = 6; sc.render.bake.margin_type = 'EXTEND'
say('baking'); bpy.ops.object.bake(type='COMBINED', use_selected_to_active=True, cage_extrusion=.012, max_ray_distance=.05, use_clear=True); say('baked')
im.file_format = 'OPEN_EXR'; im.filepath_raw = OUT + '/room.exr'; im.save(); sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGB'; im.save_render(OUT + '/room.png', scene=sc); say('done')
