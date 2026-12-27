"""The trees: an oak, broad and in layers, a lime, taller and closer, and an
apple in blossom for the orchard. About 2.7 high (the apple 2.3), as the game
stretches each one to its own height."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from leaves import *

start()
BARK, PALE = rgb('#33241a'), rgb('#6b5440')

# ---- the oak ----
rnd, oak = random.Random(5), Mesh()
limb(oak, bend((0, 0, -0.05), (0.03, 0.02, 0.4), (-0.05, 0.02, 0.8), (0.02, 0, 1.35), 6), 0.125, 0.075, 8, (BARK, PALE), 0.11, 0.1)
heap = [((0.05, 0.0, 2.02), (0.66, 0.62, 0.52)), ((-0.72, 0.1, 1.62), (0.52, 0.5, 0.38)), ((0.74, -0.12, 1.7), (0.5, 0.52, 0.38)), ((0.1, 0.68, 1.62), (0.54, 0.46, 0.38)),
        ((-0.08, -0.7, 1.72), (0.54, 0.46, 0.37)), ((-0.4, -0.2, 2.26), (0.4, 0.4, 0.32)), ((0.42, 0.28, 2.32), (0.4, 0.38, 0.32)), ((0.6, 0.62, 1.42), (0.32, 0.32, 0.24))]
for (x, y, z), s in heap[1:5] + heap[7:]:
    limb(oak, bend((0, 0, 0.72), (x * 0.2, y * 0.2, 1.0), (x * 0.6, y * 0.6, z - 0.35), (x * 0.95, y * 0.95, z - 0.1), 4), 0.052, 0.022, 5, (BARK, PALE))
c = Clumps(oak, rnd, heap, (0, 0, 1.55), (rgb('#13200a'), rgb('#25390f'), rgb('#87a042'), rgb('#b9c263')))
c.cores()
c.leaves(1500, 0.15)

# ---- the lime ----
rnd, lime = random.Random(8), Mesh()
limb(lime, bend((0, 0, -0.05), (-0.02, 0.02, 0.4), (0.04, 0, 0.9), (0, 0, 1.5), 6), 0.1, 0.055, 8, (BARK, PALE), 0.08, 0.08)
heap = [((0, 0, 1.5), (0.74, 0.72, 0.66)), ((0.07, -0.05, 2.0), (0.64, 0.62, 0.52)), ((-0.12, 0.08, 2.36), (0.42, 0.42, 0.36)), ((-0.5, 0.16, 1.22), (0.44, 0.46, 0.4)),
        ((0.5, 0.24, 1.3), (0.44, 0.44, 0.42)), ((0.14, -0.54, 1.24), (0.46, 0.4, 0.4)), ((-0.42, -0.3, 1.86), (0.4, 0.38, 0.4)), ((0.4, 0.3, 2.06), (0.4, 0.38, 0.38))]
for (x, y, z), s in heap[3:6]:
    limb(lime, bend((0, 0, 0.6), (x * 0.3, y * 0.3, 0.8), (x * 0.7, y * 0.7, z - 0.3), (x, y, z - 0.1), 3), 0.04, 0.018, 5, (BARK, PALE))
c = Clumps(lime, rnd, heap, (0, 0, 1.45), (rgb('#14230b'), rgb('#2a4212'), rgb('#93ad48'), rgb('#c4cc6c')))
c.cores()
c.leaves(1450, 0.14, slim=0.6)

# ---- the apple. Near white, as each one gets its own pink over it ----
rnd, apple = random.Random(3), Mesh()
limb(apple, bend((0, 0, -0.05), (0.1, 0.02, 0.3), (-0.08, 0.04, 0.55), (0.03, 0, 0.95), 5), 0.1, 0.07, 7, (rgb('#46382e'), rgb('#8a7766')), 0.06, 0.1)
heap = [((0.02, 0, 1.68), (0.56, 0.54, 0.42)), ((-0.62, 0.06, 1.42), (0.46, 0.44, 0.34)), ((0.62, 0.14, 1.36), (0.46, 0.46, 0.34)), ((0.02, 0.6, 1.38), (0.46, 0.42, 0.34)),
        ((0.04, -0.62, 1.46), (0.48, 0.42, 0.34)), ((-0.3, -0.32, 1.86), (0.32, 0.32, 0.26)), ((0.36, 0.2, 1.9), (0.32, 0.32, 0.26))]
for (x, y, z), s in heap[1:5]:
    limb(apple, bend((0, 0, 0.5), (x * 0.3, y * 0.3, 0.72), (x * 0.7, y * 0.7, 0.9), (x, y, z - 0.05), 4), 0.05, 0.02, 5, (rgb('#46382e'), rgb('#8a7766')))
c = Clumps(apple, rnd, heap, (0, 0, 1.3), (rgb('#6b5a5c'), rgb('#a08c86'), rgb('#b9c492'), rgb('#cad69a')), 0.13)
c.cores()
c.leaves(1400, 0.125, slim=0.8, bloom=(0.8, rgb('#d9b9bf'), rgb('#ffffff')))

obs = [oak.build('oak'), lime.build('lime'), apple.build('apple')]
for o in obs:
    hollows([o], 0.4, 0.55, rays=32)
save('trees', obs)
for i, o in enumerate(obs):
    o.location.x = (i - 1) * 2.6
shots('trees', {'all': ((0, -8.5, 1.9), (0, 0, 1.35), 42), 'near': ((-2.6, -3.6, 1.5), (-2.6, 0, 1.5), 40)}, (1200, 620))
