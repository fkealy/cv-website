"""What the models share: putting a mesh together a face at a time, shading it
from its own hollows, and writing it out for the game.

    /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P models/hive.py
    /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P models/bramble.py
    (and the same for trees.py and hedge.py)

Each writes public/assets/hive/models/<name>.glb. Add `-- shots=<dir>` for
pictures of it. Z is up here and the door faces +Y; in the game that's -Z.
Everything's in vertex colours, and materials are only names: the game has its
own for each (src/scripts/hive/models.ts). No dice but `rnd`, so the same
script always makes the same model.
"""
import json, math, os, random, struct, sys
import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'public', 'assets', 'hive', 'models')
ARGS = dict(a.split('=', 1) for a in (sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []) if '=' in a)


def rgb(h):
    """#rrggbb as linear light, which is what a glTF's vertex colours are"""
    v = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return Vector([c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in v])


def mix(a, b, k):
    return a.lerp(b, max(0.0, min(1.0, k)))


def smooth(x, a, b):
    k = max(0.0, min(1.0, (x - a) / (b - a)))
    return k * k * (3 - 2 * k)


class Mesh:
    """corners, faces, and a colour at every corner"""

    def __init__(self):
        self.v, self.f, self.c, self.hard, self.n = [], [], [], [], {}

    def add(self, verts, faces, cols, at=None, hard=False, facing=None):
        """facing: which way each corner says it faces, for leaves that are lit as the whole clump is"""
        n = len(self.v)
        if facing:
            self.n.update({n + i: Vector(d) for i, d in enumerate(facing)})
        self.v += [at @ Vector(p) if at else Vector(p) for p in verts]
        self.c += [Vector(c) for c in (cols if isinstance(cols, list) else [cols] * len(verts))]
        self.f += [tuple(n + i for i in f) for f in faces]
        self.hard += [hard] * len(faces)

    def build(self, name):
        me = bpy.data.meshes.new(name)
        me.from_pydata(self.v, [], self.f)
        for p, h in zip(me.polygons, self.hard):
            p.use_smooth = not h
        col = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
        for i, c in enumerate(self.c):
            col.data[i].color = (*c, 1)
        me.color_attributes.active_color = col
        if self.n:
            # nothing at all where it's left to the shape
            own = me.attributes.new('Facing', 'FLOAT_VECTOR', 'POINT')
            for i, d in self.n.items():
                own.data[i].vector = d
        me.materials.append(material(name))
        me.update()
        ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(ob)
        return ob


def material(name):
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n = m.node_tree
    a = n.nodes.new('ShaderNodeVertexColor')
    a.layer_name = 'Color'
    n.links.new(a.outputs[0], n.nodes['Principled BSDF'].inputs['Base Color'])
    n.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.4 if name == 'metal' else 0.8
    return m


def facing(me, i):
    own = me.attributes.get('Facing')
    d = own.data[i].vector if own else None
    return Vector(d) if d and d.length > 0.5 else me.vertices[i].normal


def start():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)


def hollows(obs, reach, dark, rays=48, floor=None):
    """darkens each corner by how shut in it is: what a bake would do, without needing the model unwrapped"""
    v, f = [], []
    for o in obs:
        n = len(v)
        v += [p.co.copy() for p in o.data.vertices]
        f += [tuple(n + i for i in p.vertices) for p in o.data.polygons]
    if floor is not None:
        n = len(v)
        v += [Vector((x, y, floor)) for x, y in ((-9, -9), (9, -9), (9, 9), (-9, 9))]
        f.append((n, n + 1, n + 2, n + 3))
    tree = BVHTree.FromPolygons(v, f)
    dirs = []
    for i in range(rays):
        z = math.sqrt((i + 0.5) / rays)
        a, r = i * 2.39996, math.sqrt(1 - z * z)
        dirs.append(Vector((math.cos(a) * r, math.sin(a) * r, z)))
    for o in obs:
        col = o.data.color_attributes['Color'].data
        for p in o.data.vertices:
            way = facing(o.data, p.index)
            q = Vector((0, 0, 1)).rotation_difference(way)
            shut = 0.0
            for d in dirs:
                w = q @ d
                hit = tree.ray_cast(p.co + way * 0.004 + w * 0.002, w, reach)
                if hit[0]:
                    shut += 1 - hit[3] / reach
            k = 1 - dark * min(1.0, shut / rays * 1.5)
            c = col[p.index].color
            # a hollow goes warmer as it goes darker
            col[p.index].color = (c[0] * k ** 0.85, c[1] * k, c[2] * k ** 1.12, 1)


def save(name, obs):
    """writes the .glb ourselves: Blender's own is twice the size, as it can't store a normal in 4 bytes"""
    views, accs, meshes, blob, tris = [], [], [], bytearray(), 0

    def put(data, kind, count, shape, target, **more):
        while len(blob) % 4:
            blob.append(0)
        views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(data), 'target': target})
        if 'stride' in more:
            views[-1]['byteStride'] = more.pop('stride')
        blob.extend(data)
        accs.append({'bufferView': len(views) - 1, 'componentType': kind, 'count': count, 'type': shape, **more})
        return len(accs) - 1

    for o in obs:
        me = o.data
        # a corner on a hard face has to be there once for each face
        seen, at, idx = {}, [], []
        for poly in me.polygons:
            ring = []
            for vi in poly.vertices:
                n = facing(me, vi) if poly.use_smooth else poly.normal
                key = (vi, None if poly.use_smooth else poly.index)
                if key not in seen:
                    seen[key] = len(at)
                    at.append((me.vertices[vi].co, n, me.color_attributes['Color'].data[vi].color))
                ring.append(seen[key])
            for i in range(1, len(ring) - 1):
                idx += [ring[0], ring[i], ring[i + 1]]
        tris += len(idx) // 3
        up = [(p.x, p.z, -p.y) for p, _, _ in at]
        pos = put(b''.join(struct.pack('<3f', *p) for p in up), 5126, len(at), 'VEC3', 34962, min=[min(p[i] for p in up) for i in range(3)], max=[max(p[i] for p in up) for i in range(3)])
        nor = put(b''.join(struct.pack('<4b', *(round(127 * c) for c in (n.x, n.z, -n.y)), 0) for _, n, _ in at), 5120, len(at), 'VEC3', 34962, normalized=True, stride=4)
        col = put(b''.join(struct.pack('<4H', *(round(65535 * max(0, min(1, c[i]))) for i in range(3)), 65535) for _, _, c in at), 5123, len(at), 'VEC4', 34962, normalized=True)
        ind = put(struct.pack(f'<{len(idx)}H', *idx), 5123, len(idx), 'SCALAR', 34963)
        meshes.append({'name': o.name, 'primitives': [{'attributes': {'POSITION': pos, 'NORMAL': nor, 'COLOR_0': col}, 'indices': ind, 'material': len(meshes)}]})
    while len(blob) % 4:
        blob.append(0)
    n = range(len(meshes))
    doc = json.dumps({'asset': {'version': '2.0', 'generator': f'models/{name}.py'}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'],
                      'scene': 0, 'scenes': [{'nodes': list(n)}], 'nodes': [{'mesh': i, 'name': meshes[i]['name']} for i in n], 'meshes': meshes, 'materials': [{'name': m['name']} for m in meshes],
                      'buffers': [{'byteLength': len(blob)}], 'bufferViews': views, 'accessors': accs}, separators=(',', ':')).encode()
    doc += b' ' * (-len(doc) % 4)
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, name + '.glb')
    with open(path, 'wb') as f:
        f.write(struct.pack('<4sII', b'glTF', 2, 28 + len(doc) + len(blob)) + struct.pack('<I4s', len(doc), b'JSON') + doc + struct.pack('<I4s', len(blob), b'BIN\0') + blob)
    print(f'MADE {name}: {tris} triangles, {os.path.getsize(path) / 1024:.0f} KB')


def shots(name, views, res=(700, 560)):
    """a few pictures of it on some grass, to look at"""
    if 'shots' not in ARGS:
        return
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = 24
    sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.view_settings.view_transform = 'Standard'
    w = sc.world or bpy.data.worlds.new('w')
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0.55, 0.65, 0.8, 1)
    w.node_tree.nodes['Background'].inputs[1].default_value = 0.6
    g = Mesh()
    g.add([(-20, -20, 0), (20, -20, 0), (20, 20, 0), (-20, 20, 0)], [(0, 1, 2, 3)], rgb('#5d7a3c'))
    g.build('ground')
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
    sun.data.energy, sun.data.angle, sun.data.color = 3.2, 0.05, (1, 0.86, 0.68)
    sun.rotation_euler = (math.radians(48), 0, math.radians(35))
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    for o in (sun, cam):
        sc.collection.objects.link(o)
    sc.camera = cam
    for k, (eye, at, lens) in views.items():
        cam.location, cam.data.lens = eye, lens
        cam.rotation_euler = (Vector(at) - Vector(eye)).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = os.path.join(ARGS['shots'], f'{name}-{k}.png')
        bpy.ops.render.render(write_still=True)
