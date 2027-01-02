# The field guide and the catalogue lie open to see on the shed's bench, painted into its pictures. When either changes in
# the game this puts the new one there, in the light that was already on the old one, without an hour of Blender.
#   python3 models/shed-pages.py <guide.png> <cover.png>      (needs numpy and Pillow)
# They're the game's own pages saved from the screen: a flower's page on a wide one (no tabs, ribbon or brown card), and the
# catalogue's cover. It keeps both in models/shed/ (guide.png, cover.png), where shed.py looks for them too, and needs
# the ones it's replacing there, as the light is what's in the room's picture divided by what was on the paper.
import gzip, json, math, os, sys
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); ASSETS = ROOT + '/public/assets/hive'
EYE, HALF = 1.44, 2.0
# as in shed.py (which moves the book along by .16 at the end): how big the paper is, where it is (x, y, z, turned, tipped), and how far it's lifted off that
BOOK = dict(name='guide', size=(.56, .40), at=(-.40, -.375, .92 + .092, 0, math.radians(21)), art=ROOT + '/models/shed/guide.png', lift=(-.004, .05))
SHOP = dict(name='catalogue', size=(.20, .275), at=(.07, -.42, .92 + .004, .06, 0), art=ROOT + '/models/shed/cover.png', lift=(.0105, .03))
lin = lambda a: np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
srgb = lambda a: np.where(a <= .0031308, a * 12.92, 1.055 * np.clip(a, 0, 1) ** (1 / 2.4) - .055)
def picture(f, size=None):
    i = Image.open(f).convert('RGB'); i = i.resize(size, Image.LANCZOS) if size else i
    return lin(np.asarray(i, np.float32) / 255)
def blur(a, r):
    k = np.exp(-.5 * (np.arange(-3 * r, 3 * r + 1) / r) ** 2); k /= k.sum()
    for ax in (0, 1): a = np.apply_along_axis(lambda m: np.convolve(np.pad(m, 3 * r, mode='edge'), k, 'valid'), ax, a)
    return a
def sample(a, x, y):   # x, y in pixels
    h, w = a.shape[:2]; x = np.clip(x - .5, 0, w - 1.001); y = np.clip(y - .5, 0, h - 1.001); i, j = x.astype(int), y.astype(int); p, q = (x - i)[:, None], (y - j)[:, None]
    return (a[j, i] * (1 - p) + a[j, i + 1] * p) * (1 - q) + (a[j + 1, i] * (1 - p) + a[j + 1, i + 1] * p) * q
def local(P, it):   # from the room to flat on the paper
    x, y, z, turn, tip = it['at']; c, s = math.cos(turn), math.sin(turn); X, Y = P[:, 0] - x, P[:, 1] - y; X, Y = X * c + Y * s, -X * s + Y * c; Z = P[:, 2] - z
    c, s = math.cos(tip), math.sin(tip); return np.stack([X, Y * c + Z * s, -Y * s + Z * c], 1)
def paper(it, P, T):   # the triangles that are its top, and where each corner is on it, 0 to 1 across and down
    L = local(P, it); a, b, c = (L[T[:, i]] for i in range(3)); n = np.cross(b - a, c - a); n /= np.linalg.norm(n, axis=1)[:, None] + 1e-12
    w, h = it['size']; uv = np.stack([L[:, 0] / w + .5, .5 - L[:, 1] / h], 1); m = L[T].mean(1)
    ok = (np.abs(n[:, 2]) > .35) & (m[:, 2] > it['lift'][0]) & (m[:, 2] < it['lift'][1]) & (np.abs(uv[T] - .5).max((1, 2)) < .502)
    if it is BOOK: ok &= np.abs(L[T][:, :, 0]).max(1) > .0075   # not its ribbon
    return T[ok], uv
def pixels(T, at, uv, w, h):   # every pixel under these triangles (`at` is in pixels), and where it is on the paper. 1 pixel over the edge, for the joins
    out = {}
    for t in T:
        p = at[t]; d = (p[1, 0] - p[0, 0]) * (p[2, 1] - p[0, 1]) - (p[2, 0] - p[0, 0]) * (p[1, 1] - p[0, 1])
        if abs(d) < 1e-9: continue
        x0, y0 = np.maximum(np.floor(p.min(0)).astype(int) - 1, 0); x1, y1 = np.minimum(np.ceil(p.max(0)).astype(int) + 1, (w - 1, h - 1)); gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); X, Y = gx.ravel() + .5, gy.ravel() + .5
        b = ((X - p[0, 0]) * (p[2, 1] - p[0, 1]) - (p[2, 0] - p[0, 0]) * (Y - p[0, 1])) / d; c = ((p[1, 0] - p[0, 0]) * (Y - p[0, 1]) - (X - p[0, 0]) * (p[1, 1] - p[0, 1])) / d; a = 1 - b - c
        g = max(np.linalg.norm(p[i] - p[j]) for i, j in ((0, 1), (1, 2), (2, 0))) / abs(d); ok = np.minimum(np.minimum(a, b), c) > -1.2 * g
        for x, y, u, in_ in zip(X[ok], Y[ok], (a[:, None] * uv[t[0]] + b[:, None] * uv[t[1]] + c[:, None] * uv[t[2]])[ok], np.minimum(np.minimum(a, b), c)[ok]):
            k = (int(x), int(y)); q = out.get(k)
            if q is None or in_ > q[1]: out[k] = (u, in_)
    k = np.array(list(out)); return k[:, 0], k[:, 1], np.clip(np.array([v[0] for v in out.values()]), 0, 1)
def swap(pic, px, was, now, grid):
    x, y, uv = px; old = sample(was, uv[:, 0] * was.shape[1], uv[:, 1] * was.shape[0]); have = pic[y, x]
    # the light on it, a cell at a time, only from where the paper was bare: ink has nearly none to measure
    W, H = grid; bare = old.mean(1) > np.percentile(old.mean(1), 55) * .8; i, j = np.minimum((uv[:, 0] * W).astype(int), W - 1)[bare], np.minimum((uv[:, 1] * H).astype(int), H - 1)[bare]
    s, n = np.zeros((H, W, 3), np.float32), np.zeros((H, W, 1), np.float32); np.add.at(s, (j, i), (have / np.maximum(old, .02))[bare]); np.add.at(n, (j, i), 1)
    near = blur(n, 1); far = blur(n, 6) + 1e-4; light = np.where(near > .15, blur(s, 1) / np.maximum(near, 1e-4), blur(s, 6) / far)
    pic[y, x] = sample(now, uv[:, 0] * now.shape[1], uv[:, 1] * now.shape[0]) * sample(light, uv[:, 0] * W, uv[:, 1] * H)
def small(a, w):   # the new page no sharper than the picture can hold, or it sparkles
    h = round(w * a.shape[0] / a.shape[1]); i = Image.fromarray((srgb(a) * 255 + .5).astype(np.uint8)); return lin(np.asarray(i.resize((w, h), Image.LANCZOS), np.float32) / 255)
def save(pic, f, q, alpha=None):
    a = (srgb(np.clip(pic, 0, 1)) * 255 + .5).astype(np.uint8); Image.fromarray(a if alpha is None else np.dstack([a, alpha])).save(f, quality=q, method=6)

was = {'guide': picture(BOOK['art']), 'catalogue': picture(SHOP['art'])}; now = {'guide': picture(sys.argv[1]), 'catalogue': picture(sys.argv[2])}
shape = {}
for which in ('room', 'bare'):
    info = json.load(open(f'{ASSETS}/room/{which}.json')); raw = gzip.open(f'{ASSETS}/room/{which}.gz.bin').read(); n = info['verts']
    P = np.frombuffer(raw, np.int16, n * 4).reshape(-1, 4)[:, :3] / info['scale']; UV = np.frombuffer(raw, np.uint16, n * 2, n * 8).reshape(-1, 2) / 65535; I = np.frombuffer(raw, np.uint32, -1, n * 12)
    f = f'{ASSETS}/room/{which}.webp'; pic = picture(f).copy(); h, w = pic.shape[:2]; at = np.stack([UV[:, 0] * w, (1 - UV[:, 1]) * h], 1)
    start = 0
    for name, c in info['parts'].items():
        for it in (BOOK, SHOP):
            if it['name'] == name:
                T, uv = paper(it, P, I[start:start + c].reshape(-1, 3)); shape.setdefault(name, (T, uv, P)); px = pixels(T, at, uv, w, h)
                wide = int(math.sqrt(len(px[0]) * it['size'][0] / it['size'][1])); print(which, name, len(T), 'triangles', len(px[0]), 'pixels, about', wide, 'across')
                swap(pic, px, was[name], small(now[name], max(64, round(wide * 1.15))), (70, 50) if name == 'guide' else (22, 30))
        start += c
    save(pic, f, 84)
# and the flat pictures, for a phone that can't have the room: the same papers, as they look from the middle of it
where = open(ROOT + '/src/scripts/hive/shed-where.ts').read().split('export const PICS')[1]
for name, it in (('guide', BOOK), ('catalogue', SHOP)):
    l, r, b, t = (float(v) for v in where.split(f"{name}: ['bench', ")[1].split(']')[0].split(',')); T, uv, P = shape[name]; d = np.maximum(P[:, 1] + HALF, 1e-3); X, Y = P[:, 0] * HALF / d, (P[:, 2] - EYE) * HALF / d
    for s in ('', '-s'):
        f = f'{ASSETS}/shed/{name}-bench{s}.webp'; i = Image.open(f).convert('RGBA'); w, h = i.size; a = np.asarray(i); pic = lin(a[..., :3].astype(np.float32) / 255).copy()
        px = pixels(T, np.stack([(X - l) / (r - l) * w, (t - Y) / (t - b) * h], 1), uv, w, h); solid = a[px[1], px[0], 3] > 250; px = (px[0][solid], px[1][solid], px[2][solid])
        swap(pic, px, was[name], small(now[name], max(40, round(np.ptp(px[0]) * 1.1))), (50, 36) if name == 'guide' else (14, 20)); save(pic, f, 84, a[..., 3])
for src, it in ((sys.argv[1], BOOK), (sys.argv[2], SHOP)): Image.open(src).convert('RGB').save(it['art'], optimize=True)
