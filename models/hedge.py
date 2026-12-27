"""The hedge: one bush of it, about 1 high and 2 across, that the game sets
down 200 times, turned and stretched, so they grow into each other. Hawthorn
and hazel: small leaves, close, with this year's shoots standing up out of it."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from leaves import *

start()
rnd, m = random.Random(21), Mesh()
heap = [((0, 0, 0.48), (0.66, 0.6, 0.46)), ((-0.56, 0.12, 0.4), (0.46, 0.46, 0.4)), ((0.55, 0.16, 0.42), (0.46, 0.44, 0.42)), ((0.06, -0.44, 0.38), (0.5, 0.4, 0.38)), ((-0.08, 0.46, 0.4), (0.48, 0.38, 0.4))]
c = Clumps(m, rnd, heap, (0, 0, 0.1), (rgb('#121f0a'), rgb('#22350f'), rgb('#7f9a42'), rgb('#b3c062')), 0.12)
c.cores()

for i in range(9):
    # shoots, with leaves up both sides
    a, f = i * 2.4, c.r(0.1, 0.62)
    p = Vector((math.cos(a) * f, math.sin(a) * f, 0.84 - f * 0.22))
    q = p + Vector((math.cos(a) * 0.09, math.sin(a) * 0.09, c.r(0.16, 0.3)))
    limb(m, [p - UP * 0.1, q], 0.009, 0.004, 3, (rgb('#4a4a24'), rgb('#7a8040')))
    s = Vector((-math.sin(a), math.cos(a), 0))
    for k in range(4):
        at, e = p.lerp(q, 0.4 + k * 0.2), (s * (1 if k % 2 else -1) + UP * 0.7).normalized()
        L, w = 0.13 - k * 0.012, s.cross(e).normalized() * 0.036
        col = mix(rgb('#8aa548'), rgb('#c2cc70'), k / 3)
        m.add([at, at + e * L * 0.5 - w, at + e * L, at + e * L * 0.5 + w], [(0, 1, 2), (0, 2, 3)], [col * 0.7, col, col * 1.1, col], facing=[(UP + e * 0.4).normalized()] * 4)

c.leaves(820, 0.14, slim=0.55, tips=0.22)

obs = [m.build('hedge')]
hollows(obs, 0.35, 0.5, rays=32, floor=0)
save('hedge', obs)
# for the picture, a length of it
if 'shots' in ARGS:
    for i in range(9):
        o = obs[0].copy()
        bpy.context.scene.collection.objects.link(o)
        o.location, o.rotation_euler, k = ((i - 4) * 0.55, rnd.random() * 0.3, 0), (0, 0, i * 2.1), 0.9 + rnd.random() * 0.25
        o.scale = (1, 1, k)
shots('hedge', {'row': ((0.6, -4.2, 1.5), (0, 0, 0.5), 45)}, (1000, 520))
