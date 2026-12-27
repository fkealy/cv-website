"""Bramble: canes that arch over and root again, leaves in threes, white
flowers going pink with a brush of stamens, and a few green berries coming.
About 1 high, as the game stretches each one to its own height."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

rnd = random.Random(11)
start()
m = Mesh()
UP = Vector((0, 0, 1))
r = lambda a, b: a + rnd.random() * (b - a)
CANE, SUN = rgb('#5f7434'), rgb('#8a4a44')
LEAF, LIGHT, VEIN, RED = rgb('#2f5426'), rgb('#587f38'), rgb('#86a65a'), rgb('#8a5a34')
WHITE, BLUSH, PINK = rgb('#fffafa'), rgb('#f9dfe6'), rgb('#e9a9bf')


def frame(p, up, turn=0.0):
    """somewhere to build a thing, facing up"""
    return Matrix.Translation(p) @ UP.rotation_difference(up).to_matrix().to_4x4() @ Matrix.Rotation(turn, 4, 'Z')


def tube(pts, r0, r1, sides, cols):
    verts, faces, c = [], [], []
    for i, p in enumerate(pts):
        d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        a = d.cross(Vector((0.3, 0.9, 0.1))).normalized()
        b = d.cross(a)
        k = i / (len(pts) - 1)
        for j in range(sides):
            t = j / sides * math.tau
            o = a * math.cos(t) + b * math.sin(t)
            verts.append(p + o * (r0 + (r1 - r0) * k))
            c.append(mix(cols[0], cols[1], 0.35 + 0.5 * o.z + 0.2 * k)) # they go red where the sun gets them
    for i in range(len(pts) - 1):
        for j in range(sides):
            q = (i * sides + j, i * sides + (j + 1) % sides, (i + 1) * sides + (j + 1) % sides, (i + 1) * sides + j)
            faces.append(q)
    m.add(verts, faces, c)


def curve(a, b, c, d, n):
    """a bezier, as n + 1 points"""
    out = []
    for i in range(n + 1):
        t = i / n
        out.append(a * (1 - t) ** 3 + b * 3 * t * (1 - t) ** 2 + c * 3 * t * t * (1 - t) + d * t ** 3)
    return out


def leaflet(at, long, wide, fold, red):
    """folded along the middle, toothed down each side, drooping at the tip"""
    rows = [(0.0, 0.0), (0.18, 0.74), (0.36, 1.0), (0.5, 0.82), (0.6, 0.9), (0.8, 0.5), (1.0, 0.0)]
    verts, cols, faces = [], [], []
    for s, w in rows:
        droop = -0.32 * long * s * s
        for side in (-1, 0, 1):
            y = side * w * wide / 2
            verts.append((long * s, y, droop + abs(y) * fold))
            k = mix(LEAF, LIGHT, 0.25 + 0.5 * s + (0.25 if side else 0))
            cols.append(mix(VEIN if side == 0 else k, RED, red * (0.4 + 0.6 * abs(side))) if side == 0 or red else k)
    for i in range(len(rows) - 1):
        a = i * 3
        faces += [(a, a + 3, a + 4, a + 1), (a + 1, a + 4, a + 5, a + 2)]
    m.add(verts, [f[::-1] for f in faces], cols, at)


def leaf(p, out, size, red=0.0):
    """three on a stalk, the middle one biggest"""
    out = out.normalized()
    tip = p + out * size * 0.55 + UP * size * 0.18
    tube([p, tip], 0.005, 0.003, 3, (CANE, CANE))
    a = math.atan2(out.y, out.x)
    for da, k in ((0, 1.0), (1.15, 0.78), (-1.15, 0.78)):
        at = Matrix.Translation(tip) @ Matrix.Rotation(a + da + r(-0.12, 0.12), 4, 'Z') @ Matrix.Rotation(r(-0.25, 0.1), 4, 'Y') @ Matrix.Rotation(r(-0.2, 0.2), 4, 'X')
        leaflet(at, size * k, size * k * 0.72, 0.42, red)


def flower(p, up, size, age=0.0):
    """five round petals with a gap between, cupped, crinkled at the edge. age: 0 just open, 1 about to drop"""
    at = frame(p, up, r(0, 6.3))
    rows = [(0.1, 0.1), (0.34, 0.62), (0.6, 0.98), (0.8, 0.94), (0.94, 0.66), (1.0, 0.3)] # how wide at how far out
    pink = r(0.1, 0.75)
    for i in range(5):
        a = i / 5 * math.tau + r(-0.07, 0.07)
        long, wide, lift = size * r(0.93, 1.06), size * 0.98, 0.78 - 0.4 * age + r(-0.09, 0.09)
        verts, cols, faces = [], [], []
        for s, w in rows:
            for side in (-1, 0, 1):
                y = side * w * wide / 2
                bend = lift * s - 0.46 * s * s
                z = long * bend + abs(side) * 0.17 * wide * w + (r(-0.035, 0.035) * size if s > 0.5 else 0)
                x = long * s * (0.985 if side == 0 and s == 1 else 1)
                verts.append((x * math.cos(a) - y * math.sin(a), x * math.sin(a) + y * math.cos(a), z))
                cols.append(mix(mix(rgb('#e6e3a8'), WHITE, smooth(s, 0.08, 0.36)), mix(BLUSH, PINK, 0.5), pink * smooth(s, 0.45, 1.0)) * (0.93 if side == 0 else 1))
        for j in range(len(rows) - 1):
            q = j * 3
            faces += [(q, q + 3, q + 4, q + 1), (q + 1, q + 4, q + 5, q + 2)]
        m.add(verts, faces, cols, at)
    # sepals, between the petals and underneath
    for i in range(5):
        a = (i + 0.5) / 5 * math.tau
        c, s = math.cos(a), math.sin(a)
        L, W = size * 0.6, size * 0.14
        m.add([(0, 0, -0.01), (c * L * 0.5 - s * W, s * L * 0.5 + c * W, 0.0), (c * L, s * L, size * 0.02), (c * L * 0.5 + s * W, s * L * 0.5 - c * W, 0.0)], [(0, 3, 2, 1)], rgb('#7d9a55'), at)
    # the middle: a green button, and a ring of stamens leaning out round it
    R, H = size * 0.15, size * 0.24
    v = [(0, 0, H)] + [(math.cos(k * 1.047) * R * 0.72, math.sin(k * 1.047) * R * 0.72, H * 0.78) for k in range(6)] + [(math.cos(k * 1.047) * R, math.sin(k * 1.047) * R, 0) for k in range(6)]
    f = [(0, 1 + k, 1 + (k + 1) % 6) for k in range(6)] + [(1 + k, 7 + k, 7 + (k + 1) % 6, 1 + (k + 1) % 6) for k in range(6)]
    m.add(v, f, [rgb('#c9d67c')] * 7 + [rgb('#8fa04a')] * 6, at)
    for k in range(10):
        a, out, high = k * math.tau / 10 + r(-0.12, 0.12), size * r(0.26, 0.42), size * r(0.2, 0.34)
        c, s, w = math.cos(a), math.sin(a), size * 0.02
        foot, top = Vector((c * R, s * R, 0.01)), Vector((c * out, s * out, high))
        side = Vector((-s, c, 0)) * w
        m.add([foot - side, foot + side, top], [(0, 1, 2)], rgb('#fbf3dc'), at)
        t = size * 0.05
        m.add([top + Vector((0, 0, t)), top + Vector((c * t, s * t, 0)), top + side * 2.2, top - Vector((c * t, s * t, 0)), top - side * 2.2], [(0, 1, 2), (0, 2, 3), (0, 3, 4), (0, 4, 1)], mix(rgb('#e2ad3e'), rgb('#8f6a34'), age * 0.7 + r(0, 0.3)), at)


def bud(p, up, size):
    at = frame(p, up, r(0, 6))
    v, f, c = [(0, 0, 0)], [], [rgb('#7d9a55')]
    for j, (z, w, k) in enumerate(((0.35, 0.42, 0.0), (0.75, 0.36, 0.7))):
        for i in range(5):
            a = i / 5 * math.tau
            v.append((math.cos(a) * w * size, math.sin(a) * w * size, z * size))
            c.append(mix(rgb('#7d9a55'), BLUSH, k))
    v.append((0, 0, size * 1.15))
    c.append(PINK)
    for i in range(5):
        n = (i + 1) % 5
        f += [(0, 1 + n, 1 + i), (1 + i, 1 + n, 6 + n, 6 + i), (6 + i, 6 + n, 11)]
    m.add(v, f, c, at)


def berry(p, size, col):
    """a knobbly little ball: each bead is a corner pushed out"""
    v, f, c = [(0, 0, size)], [], [col]
    for j, (z, w) in enumerate(((0.6, 0.72), (-0.05, 0.95), (-0.7, 0.66))):
        for i in range(7):
            a = (i + j * 0.5) / 7 * math.tau
            k = 1.1 if (i + j) % 2 else 0.88
            v.append((math.cos(a) * w * size * k, math.sin(a) * w * size * k, z * size))
            c.append(col * (1.15 if (i + j) % 2 else 0.7))
    v.append((0, 0, -size))
    c.append(col * 0.6)
    for i in range(7):
        n = (i + 1) % 7
        f += [(0, 1 + i, 1 + n), (1 + i, 8 + i, 1 + n), (1 + n, 8 + i, 8 + n), (8 + i, 15 + i, 8 + n), (8 + n, 15 + i, 15 + n), (15 + i, 22, 15 + n)]
    m.add(v, f, c, Matrix.Translation(p))


def spray(p, up, n, spread, size, stalk=0.11):
    """a bunch at the end of a shoot: flowers, with a bud or two still to come"""
    for i in range(n):
        a = i * 2.4 + r(0, 0.5)
        d = (up + Vector((math.cos(a), math.sin(a), 0)) * (spread if i else 0.05)).normalized()
        q = p + d * stalk * (1.0 if i == 0 else r(0.75, 1.1))
        tube([p, p + (up * 0.4 + d * 0.6) * stalk * 0.5, q], 0.005, 0.004, 3, (CANE, SUN))
        if i < n - 1:
            flower(q, (d + UP * 0.9).normalized(), size * r(0.88, 1.08), r(0, 1))
        else:
            bud(q, d, 0.03)


# ---- one shoot straight up the middle, so there's a flower right where a bee sits ----
top = Vector((0.02, 0.0, 0.83))
pts = curve(Vector((0, 0, -0.03)), Vector((0.05, 0.03, 0.3)), Vector((-0.05, 0, 0.6)), top, 6)
tube(pts, 0.013, 0.007, 5, (CANE, SUN))
spray(top, UP, 4, 1.5, 0.096, 0.14)
for i, (k, a) in enumerate(((2, 0.6), (3, 3.0), (4, 5.0), (5, 1.9))):
    leaf(pts[k], Vector((math.cos(a), math.sin(a), 0.1)), 0.2 - i * 0.012, 0.0)

# ---- and three canes arching out round it ----
for n in range(3):
    a = n * math.tau / 3 + 0.35
    d, s = Vector((math.cos(a), math.sin(a), 0)), Vector((-math.sin(a), math.cos(a), 0))
    long, high = (0.62, 0.54, 0.6)[n], (0.87, 0.77, 0.82)[n]
    pts = curve(d * 0.03, d * 0.12 + UP * high * 0.95, d * long * 0.72 + UP * high * 1.12 + s * 0.05, d * long + UP * 0.36 + s * 0.1, 9)
    tube(pts, 0.015, 0.006, 5, (CANE, SUN))
    for i, side in ((3, 1), (4, -1), (6, 1), (7, -1), (9, 1)):
        o = (s * side + d * 0.5 + UP * 0.15).normalized()
        leaf(pts[i], o, r(0.17, 0.22) * (0.8 if i == 9 else 1), 0.55 if (i, n) in ((3, 1), (9, 0)) else 0.0)
    # shoots standing up off the bend
    for i, k in ((5, 3), (7, 2)):
        up = (UP + d * (0.12 if i == 5 else 0.5) - s * 0.2).normalized()
        q = pts[i] + up * r(0.05, 0.09)
        tube([pts[i], q], 0.006, 0.005, 3, (CANE, SUN))
        spray(q, up, k, 1.3, r(0.088, 0.1), 0.11)
    # prickles
    for i in range(2, 8):
        p, e = pts[i], (s * (1 if i % 2 else -1) + UP * 0.2).normalized()
        w = (pts[i + 1] - p).normalized() * 0.008
        m.add([p - w, p + w, p + e * 0.032 - w * 1.2], [(0, 1, 2)], rgb('#a8604e'))
    if n != 1:
        q = pts[8] + UP * 0.02 - s * 0.05
        for i in range(2):
            b = q + Vector((r(-0.05, 0.05), r(-0.05, 0.05), -0.02 - i * 0.03))
            tube([pts[8], b + UP * 0.02], 0.004, 0.003, 3, (CANE, SUN))
            berry(b, 0.026, rgb('#a8b856') if i else rgb('#c45a4a'))

obs = [m.build('bramble')]
hollows(obs, 0.22, 0.6, rays=40)
save('bramble', obs)
shots('bramble', {
    'side': ((1.5, -1.9, 1.35), (0, 0, 0.55), 50),
    'flower': ((0.45, -0.6, 1.35), (0.0, 0, 0.9), 50),
    'above': ((0, -0.9, 2.2), (0, 0, 0.5), 45),
})
