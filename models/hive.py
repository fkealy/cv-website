"""The National: the square cedar box most British beekeepers use. A floor on a
stand, a deep box for the queen, two shallow ones for honey, and a tin roof."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

rnd = random.Random(5)
start()
wood, metal, dark = Mesh(), Mesh(), Mesh()
CEDAR = [rgb(c) for c in ('#b98a58', '#c49663', '#ad7f52')]
SILVER, MOSS, OAK, END = rgb('#978a78'), rgb('#66703c'), rgb('#59422c'), rgb('#6f4a2b')


def slab(m, size, mid, col, bevel=0.012, step=0.3, turn=0.0, tint=None, tilt=0.0):
    """a block with its edges taken off, cut up finely enough to hold a shadow"""
    hx, hy, hz = (s / 2 for s in size)
    b = min(bevel, hx * 0.45, hy * 0.45, hz * 0.45)
    at = Matrix.Translation(mid) @ Matrix.Rotation(turn, 4, 'Z') @ Matrix.Rotation(tilt, 4, 'X')
    H = (hx, hy, hz)

    def put(verts, faces, edge):
        cols = []
        for i, p in enumerate(verts):
            w = at @ Vector(p)
            c = col.copy()
            if tint:
                c = tint(c, w)
            cols.append(mix(c, c * 1.35, 0.5) if edge else c) # rubbed paler along the edges
        m.add(verts, faces, cols, at)
    for ax in range(3):
        u, v = [a for a in range(3) if a != ax]
        nu, nv = (max(1, round(2 * (H[a] - b) / step)) for a in (u, v))
        for s in (-1, 1):
            verts, faces = [], []
            for j in range(nv + 1):
                for i in range(nu + 1):
                    p = [0, 0, 0]
                    p[ax], p[u], p[v] = s * H[ax], (H[u] - b) * (2 * i / nu - 1), (H[v] - b) * (2 * j / nv - 1)
                    verts.append(p)
            flip = (s > 0) != (ax == 1)
            for j in range(nv):
                for i in range(nu):
                    q = [j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i]
                    faces.append(tuple(q if flip else q[::-1]))
            put(verts, faces, False)
    # the bevels, and the little corners between them
    for ax in range(3):
        u, v = [a for a in range(3) if a != ax]
        n = max(1, round(2 * (H[ax] - b) / (step * 1.5)))
        for su in (-1, 1):
            for sv in (-1, 1):
                verts, faces = [], []
                for i in range(n + 1):
                    t = (H[ax] - b) * (2 * i / n - 1)
                    for a_, b_ in ((H[u], H[v] - b), (H[u] - b, H[v])):
                        p = [0, 0, 0]
                        p[ax], p[u], p[v] = t, su * a_, sv * b_
                        verts.append(p)
                f = (su * sv > 0) != (ax == 1)
                for i in range(n):
                    q = [i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]
                    faces.append(tuple(q[::-1] if f else q))
                put(verts, faces, True)
    for sx in (-1, 1):
        for sy in (-1, 1):
            for sz in (-1, 1):
                t = [(sx * H[0], sy * (H[1] - b), sz * (H[2] - b)), (sx * (H[0] - b), sy * H[1], sz * (H[2] - b)), (sx * (H[0] - b), sy * (H[1] - b), sz * H[2])]
                put(t, [(0, 1, 2) if sx * sy * sz > 0 else (2, 1, 0)], True)


def stud(m, size, mid, col, turn=0.0):
    """something small standing off a surface: a nail, or the end of a board"""
    x, y, z = (s / 2 for s in size)
    v = [(a * x, b * y, c * z) for c in (-1, 1) for b in (-1, 1) for a in (-1, 1)]
    m.add(v, [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)], col, Matrix.Translation(mid) @ Matrix.Rotation(turn, 4, 'Z'), hard=True)


def weather(seed, silver=0.35):
    """cedar goes silver where the rain gets it, green at the foot, and no two boards are the same"""
    r = random.Random(seed)
    a, b, c = r.random() * 9, r.random() * 9, r.random() * 9

    def tint(col, p):
        blot = 0.5 + 0.25 * math.sin(p.x * 3.1 + a + math.sin(p.z * 5 + b)) + 0.25 * math.sin(p.y * 3.7 + c + p.x * 1.9)
        k = mix(col * (0.9 + 0.2 * blot), SILVER, silver * blot)
        return mix(k, MOSS, 0.55 * (1 - smooth(p.z, 0.3, 0.52)) * (0.35 + 0.65 * blot))
    return tint


def box(z, h, seed, off, turn):
    """one of the boxes: four boards jointed at the corners, a rail along the top and bottom of the front and back, and a grip cut in each side"""
    c, W, T = CEDAR[seed % 3], 1.2, 0.07
    at = Matrix.Translation((off[0], off[1], 0)) @ Matrix.Rotation(turn, 4, 'Z')
    def bit(size, mid, col=c, n=0, **k):
        slab(wood, size, at @ Vector(mid), col, turn=turn, tint=weather(seed * 10 + n), **k)
    mid = z + h / 2
    for s in (-1, 1):
        bit((T, W, h), (s * (W / 2 - T / 2), 0, mid), n=s + 2)                    # the sides
        if h < 0.3:
            bit((W - 2 * T - 0.004, 0.06, h), (0, s * (W / 2 - 0.032), mid), n=s + 5) # front and back
            bit((0.3, 0.02, 0.042), (0, s * (W / 2 - 0.006), mid + 0.01), c * 0.42, n=3, bevel=0.009, step=0.15)
        else: # set in, with a rail along the top and bottom to lift it by
            bit((W - 2 * T, 0.05, h - 0.02), (0, s * (W / 2 - 0.075), mid), n=s + 5)
            for z2, k in ((z + h - 0.036, 1.06), (z + 0.036, 0.98)):
                bit((W - 2 * T - 0.004, 0.06, 0.072), (0, s * (W / 2 - 0.028), z2), c * k, n=s + 8, bevel=0.014)
        # where the boards are jointed at the corners you see the ends of them
        n = 3 if h < 0.3 else 5
        for e in (-1, 1):
            for i in range(n):
                y = z + h * (i + 0.5) / n
                if i % 2 == 0:
                    stud(wood, (T * 0.9, 0.006, h / n * 0.94), at @ Vector((e * (W / 2 - T / 2), s * W / 2, y)), mix(c, END, 0.5), turn)
        # the grip
        bit((0.02, 0.34, 0.05), (s * (W / 2 - 0.004), 0, z + h * 0.62), c * 0.42, n=3, bevel=0.009, step=0.1)
        bit((0.03, 0.36, 0.014), (s * (W / 2 + 0.002), 0, z + h * 0.62 + 0.03), c * 1.05, n=3, bevel=0.005, step=0.1)
    # nails
    for sx in (-1, 1):
        for sy in (-1, 1):
            for i in range(2 if h < 0.3 else 3):
                p = at @ Vector((sx * (W / 2 - 0.035), sy * (W / 2 + 0.004), z + h * (i + 0.5) / (2 if h < 0.3 else 3)))
                stud(metal, (0.014, 0.006, 0.014), p, rgb('#4d4a46'), turn)


# ---- the stand: legs with their feet out, and a rail between them ----
def leg(x, y):
    top, foot, w = Vector((x, y, 0.27)), Vector((x * 1.12, y * 1.12, -0.05)), 0.048
    verts, cols = [], []
    for p, k in ((top, 0.9), (foot, 0.75)):
        for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            verts.append(p + Vector((a * w, b * w, 0)))
            cols.append(mix(OAK, MOSS, 0.35 if p is foot else 0) * k)
    wood.add(verts, [(4, 5, 1, 0), (5, 6, 2, 1), (6, 7, 3, 2), (7, 4, 0, 3)], cols, hard=True)


for sx in (-1, 1):
    for sy in (-1, 1):
        leg(sx * 0.53, sy * 0.53)
for s in (-1, 1):
    slab(wood, (1.24, 0.06, 0.09), (0, s * 0.54, 0.215), OAK, tint=weather(40 + s, 0.25))
    slab(wood, (0.06, 1.02, 0.07), (s * 0.54, 0, 0.225), OAK * 0.92, tint=weather(44 + s, 0.25))

# ---- the floor, with the way in at the front and a board to land on ----
F0, F1 = 0.262, 0.402
slab(wood, (1.22, 1.22, 0.045), (0, 0, F0 + 0.022), CEDAR[2] * 0.85, tint=weather(50))
for s in (-1, 1):
    slab(wood, (0.07, 1.2, F1 - F0 - 0.045), (s * 0.565, 0, (F0 + 0.045 + F1) / 2), CEDAR[2], tint=weather(52 + s))
slab(wood, (1.06, 0.06, F1 - F0 - 0.045), (0, -0.57, (F0 + 0.045 + F1) / 2), CEDAR[2], tint=weather(55))
for s in (-1, 1): # a block each side of the door
    slab(wood, (0.23, 0.075, F1 - F0 - 0.049), (s * 0.415, 0.56, (F0 + 0.045 + F1) / 2), CEDAR[1], tint=weather(57 + s))
dark.add([(-0.3, 0.5, F0 + 0.046), (0.3, 0.5, F0 + 0.046), (0.3, 0.5, F1), (-0.3, 0.5, F1)], [(3, 2, 1, 0)], rgb('#120a05'), hard=True)
slab(wood, (0.86, 0.3, 0.034), (0, 0.735, F0 - 0.002), CEDAR[1], tilt=-0.13, tint=weather(60, 0.6), step=0.1)
for s in (-1, 1):
    slab(wood, (0.04, 0.2, 0.05), (s * 0.33, 0.69, F0 - 0.04), OAK, tilt=-0.13)

# ---- the boxes, never stacked quite square ----
box(0.405, 0.375, 1, (0.0, 0.0), 0.0)
box(0.784, 0.19, 3, (0.008, -0.006), 0.012)
box(0.978, 0.19, 2, (-0.007, 0.004), -0.014)

# ---- the roof: a wooden rim with tin folded down over it ----
R, TOP = 1.36, 1.325
TIN = [rgb('#868e8d'), rgb('#6f7978'), rgb('#979d99')]


# most of it round the edges, where the wet sits
SPOTS = [(-0.52, 0.31, 0.12), (-0.6, 0.12, 0.09), (0.55, -0.5, 0.13), (0.44, -0.6, 0.08), (0.3, 0.55, 0.1), (-0.35, -0.6, 0.09), (0.62, 0.2, 0.07)]


def tin(p):
    blot = 0.5 + 0.25 * math.sin(p[0] * 4.3 + 1.7 * math.sin(p[1] * 3.1)) + 0.25 * math.sin(p[1] * 5.1 + p[0] * 2.3 + 2)
    c = mix(TIN[1], TIN[2], blot)
    # lichen, where nobody wipes it
    for x, y, r in SPOTS:
        c = mix(c, rgb('#a9a271'), 0.5 * (1 - smooth(math.hypot(p[0] - x, p[1] - y), r * 0.3, r)))
    return c


slab(wood, (R - 0.03, R - 0.03, 0.1), (0, 0, 1.165), CEDAR[2] * 0.9, tint=weather(70), bevel=0.01)
N = 18
half, lip = R / 2, 0.028
verts, faces, cols = [], [], []
for j in range(N + 1):
    for i in range(N + 1):
        x, y = (2 * i / N - 1), (2 * j / N - 1)
        d = max(abs(x), abs(y))
        z = TOP + 0.014 * (1 - x * x) * (1 - y * y) + (0.0035 * math.sin(x * 7 + y * 4) * (1 - d)) # not perfectly flat
        verts.append((x * (half - lip), y * (half - lip), z - 0.0))
        cols.append(tin((x * 0.7, y * 0.7)))
for j in range(N):
    for i in range(N):
        a = j * (N + 1) + i
        faces.append((a, a + 1, a + N + 2, a + N + 1))
metal.add(verts, faces, cols)
# over the edge, and down the side to a turned hem
prof = [(half - lip, TOP), (half - 0.008, TOP - 0.008), (half, TOP - 0.028), (half, TOP - 0.125), (half + 0.008, TOP - 0.13), (half + 0.008, TOP - 0.15), (half - 0.004, TOP - 0.152)]
for side in range(4):
    rot = Matrix.Rotation(side * math.pi / 2, 4, 'Z')
    M = 9
    v, f, c = [], [], []
    for k, (r, z) in enumerate(prof):
        for i in range(M + 1):
            t = (2 * i / M - 1) * r
            dent = 0.004 * math.sin(i * 1.7 + side * 2) if k == 3 else 0
            v.append((t, -r + dent, z))
            c.append(tin((t + side, z * 3)) * (0.72 if k > 2 else 1.18 if k in (1, 2) else 1))
    for k in range(len(prof) - 1):
        for i in range(M):
            a = k * (M + 1) + i
            f.append((a, a + M + 1, a + M + 2, a + 1))
    metal.add(v, f, c, rot)
    # the corner's folded over and nailed
    slab(metal, (0.075, 0.008, 0.108), rot @ Vector((half - 0.045, -half - 0.003, TOP - 0.078)), TIN[2] * 0.95, bevel=0.003, step=9, turn=side * math.pi / 2)
    for x, z in ((half - 0.045, TOP - 0.05), (half - 0.045, TOP - 0.105), (-0.32, TOP - 0.105), (0.05, TOP - 0.105), (0.36, TOP - 0.105)):
        stud(metal, (0.018, 0.01, 0.018), rot @ Vector((x, -half - 0.006, z)), rgb('#5b5f5e'), side * math.pi / 2)

obs = [wood.build('wood'), metal.build('metal'), dark.build('door')]
hollows(obs[:2], 0.3, 0.75, floor=0)
save('hive', obs)
shots('hive', {
    'back': ((0.5, -3.4, 2.7), (0, 0, 0.7), 42),
    'front': ((1.9, 2.9, 1.35), (0, 0, 0.62), 42),
    'close': ((0.9, -1.7, 1.75), (0.3, -0.4, 0.95), 42),
})
