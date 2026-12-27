"""Foliage, for the trees and the hedge: a dark lump for the inside of each
clump, and leaves standing off it, so the outline is leaves and not a ball.
Every leaf is lit the way its clump faces, which keeps the whole thing soft."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

UP = Vector((0, 0, 1))


class Clumps:
    """round lumps, (middle, how big each way), in a row or a heap"""

    def __init__(self, m, rnd, lumps, middle, cols, rough=0.1):
        self.m, self.rnd, self.lumps, self.middle, self.rough = m, rnd, lumps, Vector(middle), rough
        self.deep, self.dark, self.light, self.tip = cols
        self.inner = mix(self.dark, self.light, 0.55)
        self.late = []
        self.lo = min(c[2] - s[2] for c, s in lumps)
        self.hi = max(c[2] + s[2] for c, s in lumps)

    def r(self, a, b):
        return a + self.rnd.random() * (b - a)

    def bump(self, d, i):
        """how far out the lump is this way: lumpy, not round"""
        return 1 + self.rough * (math.sin(d.x * 5.1 + i * 2.3) * math.cos(d.y * 4.7 - i) + 0.6 * math.sin(d.z * 7.3 + d.x * 3.1 + i * 1.7))

    def inside(self, p, but, k):
        return any(i != but and sum(((p[a] - c[a]) / (s[a] * k)) ** 2 for a in range(3)) < 1 for i, (c, s) in enumerate(self.lumps))

    def tone(self, p, way):
        """how much light gets there: more at the top, and where it faces up"""
        h = (p.z - self.lo) / (self.hi - self.lo)
        return max(0.0, min(1.0, h * 0.5 + (way.z * 0.5 + 0.5) * 0.55 - 0.06))

    def cores(self, detail=2):
        for i, (c, s) in enumerate(self.lumps):
            bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=detail, radius=1)
            ob = bpy.context.object
            co = [v.co.normalized() for v in ob.data.vertices]
            tri = [tuple(p.vertices) for p in ob.data.polygons]
            bpy.data.objects.remove(ob)
            pts = [Vector((c[a] + d[a] * s[a] * self.bump(d, i) * 0.93 for a in range(3))) for d in co]
            shut = [self.inside(p, i, 0.86) for p in pts]
            tri = [t for t in tri if not all(shut[j] for j in t)]
            keep = sorted({j for t in tri for j in t})
            new = {j: n for n, j in enumerate(keep)}
            self.m.add([pts[j] for j in keep], [tuple(new[j] for j in t) for t in tri], [mix(self.deep, self.inner, self.tone(pts[j], co[j]) * 1.05) for j in keep], facing=[self.way(pts[j], co[j]) for j in keep])

    def way(self, p, d):
        return (d * 0.62 + (p - self.middle).normalized() * 0.38).normalized()

    def leaves(self, n, size, lift=(0.08, 0.6), slim=0.5, tips=0.16, bloom=None):
        """n over the lot, by how big each lump is. bloom: some of them are blossom instead"""
        area = [s[0] * s[1] + s[0] * s[2] + s[1] * s[2] for _, s in self.lumps]
        for i, (c, s) in enumerate(self.lumps):
            count = round(n * area[i] / sum(area))
            for k in range(count):
                z = 1 - 2 * (k + 0.5) / count
                a = k * 2.39996 + i
                f = math.sqrt(1 - z * z)
                d = Vector((f * math.cos(a), f * math.sin(a), z))
                d = (d + Vector((self.r(-1, 1), self.r(-1, 1), self.r(-1, 1))) * 0.16).normalized()
                p = Vector((c[a_] + d[a_] * s[a_] * self.bump(d, i) * self.r(0.95, 1.06) for a_ in range(3)))
                if self.inside(p, i, 0.97):
                    continue
                out = Vector((d[a_] / s[a_] for a_ in range(3))).normalized()
                # along the surface, any way round, but hanging more often than not
                along = out.cross(Vector((self.r(-1, 1), self.r(-1, 1), self.r(-1, 1)))).normalized() - UP * 0.35
                along = (along - out * along.dot(out)).normalized()
                up = self.r(*lift)
                go = (along * math.cos(up) + out * math.sin(up)).normalized()
                side = go.cross(out).normalized()
                L = size * self.r(0.72, 1.25)
                W = L * slim * 0.5
                way = self.way(p, d)
                t = self.tone(p, way)
                bright = self.r(-0.12, 0.12)
                if bloom and self.rnd.random() < bloom[0]:
                    base = mix(bloom[1], bloom[2], t + bright)
                    root, end = base * 0.8, base
                else:
                    base = mix(self.dark, self.light, t * 1.05 + bright)
                    if self.rnd.random() < tips * (0.3 + t):
                        base = mix(base, self.tip, 0.7) # this year's growth
                    root, end = base * 0.72, base * 1.08
                mid = p + go * L * 0.45 + out * L * 0.05
                self.late.append(([p, mid - side * W, p + go * L - out * L * 0.1, mid + side * W], [(0, 1, 2), (0, 2, 3)], [root, base, end, base * 0.94], [way, (way - side * 0.22).normalized(), way, (way + side * 0.22).normalized()]))
        # last, and in no order, so the game can leave the end of the list out and it only thins
        self.rnd.shuffle(self.late)
        for v, f, col, way in self.late:
            self.m.add(v, f, col, facing=way)
        self.late = []


def limb(m, pts, r0, r1, sides, cols, flare=0.0, grooves=0.0):
    """a trunk or a branch: thick to thin, spreading at the foot"""
    verts, faces, c = [], [], []
    a = Vector((1, 0, 0))
    for i, p in enumerate(pts):
        d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        a = (a - d * a.dot(d)).normalized()
        b = d.cross(a)
        k = i / (len(pts) - 1)
        for j in range(sides):
            t = j / sides * math.tau
            o = a * math.cos(t) + b * math.sin(t)
            wide = (r0 + (r1 - r0) * k) * (1 + (grooves if j % 2 else -grooves)) + flare * (1 - k) ** 6 * (1.3 if j % 2 else 0.6)
            verts.append(p + o * wide)
            c.append(mix(cols[0], cols[1], 0.4 + 0.35 * k + (0.25 if j % 2 else -0.15) + 0.2 * o.z))
    for i in range(len(pts) - 1):
        for j in range(sides):
            faces.append((i * sides + j, i * sides + (j + 1) % sides, (i + 1) * sides + (j + 1) % sides, (i + 1) * sides + j))
    m.add(verts, faces, c)


def bend(a, b, c, d, n):
    a, b, c, d = map(Vector, (a, b, c, d))
    return [a * (1 - t) ** 3 + b * 3 * t * (1 - t) ** 2 + c * 3 * t * t * (1 - t) + d * t ** 3 for t in (i / n for i in range(n + 1))]
