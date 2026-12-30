// The queens' family tree: a drawing on the shed's wall, in ink and watercolour,
// that grows with the family. A queen's portrait hangs where her bough forks, her
// daughters grow out of her, and she has 1 blossom of her own flower for each day
// she reigned. To the left of it are the pictures you've hung, to the right the
// rosettes for the records. It's 1 stretch of wall, 2 m by 1.42, laid out in
// millimetres (`WALL`) and the same on every screen: from across the shed (`far`)
// and up close are the same thing made by the same code, only bigger. The sheet's
// always the same size, so a big family's painted smaller and you stand nearer.
// It's all worked out from who the queens are, with dice of its own for each, so
// it's the same drawing every time and a new queen only adds to it.
// The boards, paper, frames and rosettes are renders (models/tree.py).
import { handLong, loadHand, write } from './hand';
import type { Page, TreeDeps, TreeQueen } from './pages';

type P = [number, number];
type Spot = { q: TreeQueen; x: number; y: number; mum?: Spot; kids: Spot[]; /** how much came from her */ load: number; /** she reigns, or someone who came from her does */ live: boolean; w: number };
/** a bough, as a line down its middle with a width at each end. root: it stands on the ground */
type Limb = { to: Spot; pts: P[]; w0: number; w1: number; root: boolean };
type Plan = { kinds: { name: string; x: number }[]; spots: Spot[]; limbs: Limb[]; W: number; H: number; floor: number };

const DIR = '/assets/hive/tree/', INK = '#2c2420', PAPER = '#f4e9cf', TAU = Math.PI * 2;
const GREEN = ['#7f9a3f', '#93a94c', '#66883c', '#a7b45c', '#74903a'], FADED = ['#b3a878', '#a59f72', '#bfa671', '#9a9a74', '#b8aa86'];
const dice = (of: string) => { let s = 7; for (const c of of) s = (Math.imul(s, 33) + c.charCodeAt(0)) | 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const mix = (a: number, b: number, k: number) => a + (b - a) * k, clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const bez = (a: P, b: P, c: P, d: P, n: number): P[] => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]) as P; });

// ---- where everyone goes ----
/** The first queen's at the top, as on any family tree, and her daughters hang below her, off a bough along the top.
 *  u: how far apart 2 queens are across, v: down. thick: how heavy the wood is. top: above the bough, foot: below the last of them */
function plan(queens: TreeQueen[], o: { u: number; v: number; stem: number; thick: number; w: number; h: number; foot: number; top: number; side: number }): Plan {
  const by = new Map<string, Spot>(), spots: Spot[] = [], roots: Spot[] = [];
  for (const q of queens) {
    // a mother always comes first in the list, so a save with a loop in it can't make one here
    const mum = q.mum ? by.get(q.mum) : undefined, s: Spot = { q, x: 0, y: 0, mum, kids: [], load: 0, live: q.now, w: 0 };
    by.set(q.id, s); spots.push(s); (mum ? mum.kids : roots).push(s);
  }
  for (const s of [...spots].reverse()) {
    s.load = 1 + Math.min(30, s.q.days ?? 0) / 10 + s.kids.reduce((n, k) => n + k.load, 0);
    s.live ||= s.kids.some((k) => k.live);
    s.w = (3.2 + 5.2 * Math.sqrt(s.load)) * o.thick;
  }
  // each kind of bee has a stretch of the bough to itself, in the order they were first kept
  const kinds = [...new Set(roots.map((s) => s.q.breed))];
  roots.sort((a, b) => kinds.indexOf(a.q.breed) - kinds.indexOf(b.q.breed));
  // each family's outline, a row at a time, so the next one can be put as near as it'll go
  type Edge = { l: number[]; r: number[] };
  const lay = (kids: Spot[], gap: number): Edge => {
    const out: Edge = { l: [], r: [] };
    kids.forEach((k, n) => {
      const e = lay(k.kids, 1), room = gap + (!k.mum && n && kids[n - 1].q.breed !== k.q.breed ? 0.8 : 0);
      e.l.unshift(0); e.r.unshift(0);
      let at = 0;
      if (out.l.length) { at = -9; for (let i = 0; i < Math.min(e.l.length, out.r.length); i++) at = Math.max(at, out.r[i] - e.l[i] + room); }
      k.x = at;
      e.l.forEach((n, i) => { out.l[i] = Math.min(out.l[i] ?? 9e9, n + at); out.r[i] = Math.max(out.r[i] ?? -9e9, e.r[i] + at); });
    });
    // the mother's over the middle of them, or a bit to one side of an only daughter
    const sway = kids.length === 1 ? (dice(kids[0].q.id)() < 0.5 ? -1 : 1) * 0.24 : 0, mid = kids.length ? (kids[0].x + kids[kids.length - 1].x) / 2 - sway : 0;
    kids.forEach((k) => { k.x -= mid; });
    return { l: out.l.map((n) => n - mid), r: out.r.map((n) => n - mid) };
  };
  lay(roots, 1.12);
  for (const s of spots) {
    const R = dice(s.q.id), n = s.mum ? s.mum.kids.indexOf(s) : 0;
    s.x = s.mum ? s.mum.x + s.x : s.x;
    s.y = s.q.gen * o.v + (s.mum ? (n % 2 ? -0.09 : 0.05) * o.v + (R() - 0.5) * 0.1 * o.v : 0);
  }
  const xs = spots.map((s) => s.x * o.u), lo = Math.min(0, ...xs), hi = Math.max(0, ...xs), tall = Math.max(0, ...spots.map((s) => s.y));
  const W = Math.max(o.w, hi - lo + o.side * 2), H = Math.max(o.h, tall + o.stem + o.foot + o.top), floor = o.top;
  for (const s of spots) { s.x = s.x * o.u + W / 2 - (lo + hi) / 2; s.y = floor + o.stem + s.y; }
  const limbs = spots.map((s): Limb => {
    const m = s.mum, R = dice(`${s.q.id}/`), wob = R() * 9, lean = (R() - 0.5) * o.u * 0.3;
    const a: P = m ? [m.x, m.y] : [s.x + lean, floor], b: P = [s.x, s.y], dx = b[0] - a[0], dy = b[1] - a[1];
    const w0 = m ? Math.min(m.w * 0.8, s.w * 1.2) : s.w * 1.4, pts = bez(a, m ? [a[0] + dx * 0.62, a[1] + dy * 0.18] : [a[0] - lean * 0.2, a[1] + dy * 0.4], [b[0] - (m ? dx * 0.04 : lean * 0.5), b[1] - dy * 0.46], b, 26);
    // nothing that's grown is quite a curve
    return { to: s, w0, w1: s.w * 0.92, root: !m, pts: pts.map(([x, y], i) => { const k = Math.sin((i / 26) * Math.PI) * (1.4 + w0 * 0.1); return [x + Math.sin(i * 0.42 + wob) * k, y + Math.cos(i * 0.31 + wob) * k * 0.5]; }) };
  });
  const over = kinds.map((name) => ({ name, x: roots.find((s) => s.q.breed === name)!.x }));
  return { kinds: over, spots, limbs, W, H, floor };
}
/** a bough's 2 sides. f: how far out, in half widths */
const sides = (l: Limb, f0 = -1, f1 = 1, more = 0): P[] => {
  const n = l.pts.length - 1, a: P[] = [], b: P[] = [];
  l.pts.forEach(([x, y], i) => {
    const t = i / n, [px, py] = l.pts[Math.max(0, i - 1)], [qx, qy] = l.pts[Math.min(n, i + 1)], d = Math.hypot(qx - px, qy - py) || 1, nx = -(qy - py) / d, ny = (qx - px) / d;
    // it's thicker where it comes off the bough
    const w = (mix(l.w0, l.w1, t ** 0.8) * (l.root ? 1 + 0.8 * Math.max(0, 1 - t / 0.26) ** 2 : 1)) / 2 + more + Math.sin(i * 1.7 + l.w0 * 3) * l.w0 * 0.025;
    a.push([x + nx * w * f0, y + ny * w * f0]); b.push([x + nx * w * f1, y + ny * w * f1]);
  });
  return [...a, ...b.reverse()];
};
/** the twigs round her: which way, and how long */
const twigsOf = (s: Spot) => {
  const R = dice(`${s.q.id}*`), n = s.kids.length ? (s.q.now ? 6 : 4) : s.q.now ? 9 : 7, out: { a: number; l: number; bend: number }[] = [];
  for (let i = 0; i < n; i++) {
    const a = s.kids.length ? (n === 6 ? [-186, -164, -140, -42, -18, 6] : [-174, -148, -32, -6])[i] : mix(-192, 12, i / (n - 1));
    // they hang
    out.push({ a: ((-a + (R() - 0.5) * 16) * Math.PI) / 180, l: (s.q.now ? 1 : 0.86) * (0.86 + R() * 0.3), bend: (R() - 0.5) * 0.7 });
  }
  return out;
};
const daysOf = (q: TreeQueen) => clamp(Math.round(q.days ?? 0), 0, 40);

// ---- the brush and the pen ----
type G = CanvasRenderingContext2D;
const brush = (g: G, R: () => number) => {
  const J = (n: number) => (R() - 0.5) * 2 * n;
  const path = (q: P[], shut = false) => { g.beginPath(); q.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (shut) g.closePath(); };
  const ring = (x: number, y: number, a: number, b: number, wob: number, n = 40): P[] => { const f = R() * 9, h = R() * 9; return Array.from({ length: n }, (_, i) => { const t = (i / n) * TAU, k = 1 + wob * (Math.sin(t * 2 + f) * 0.5 + Math.sin(t * 5 + h) * 0.32 + Math.sin(t * 9 + f * h) * 0.18); return [x + Math.cos(t) * a * k, y + Math.sin(t) * b * k] as P; }); };
  /** thin coats that don't quite line up, and a darker edge where it dried */
  const wash = (x: number, y: number, a: number, b: number, col: string, al: number, wob = 0.13) => {
    g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = g.strokeStyle = col;
    for (let i = 0; i < 4; i++) { const k = 1 - i * 0.12; g.globalAlpha = al / 3; path(ring(x + J(a * 0.07), y + J(b * 0.07), a * k, b * k, wob), true); g.fill(); if (!i) { g.globalAlpha = al * 0.55; g.lineWidth = 1; g.stroke(); } }
    g.restore();
  };
  /** a line that swells and thins as it goes */
  const pen = (q: P[], w = 1, al = 0.9, col = INK) => {
    const f = R() * 9; g.strokeStyle = col; g.globalAlpha = al; g.lineCap = 'round';
    for (let i = 0; i < q.length - 1; i += 2) { g.lineWidth = w * (0.72 + 0.42 * Math.sin(i * 0.5 + f)); g.beginPath(); g.moveTo(...q[i]); g.lineTo(...q[i + 1]); if (q[i + 2]) g.lineTo(...q[i + 2]); g.stroke(); }
    g.globalAlpha = 1;
  };
  const leaf = (x: number, y: number, a: number, l: number, col: string, al = 0.9) => {
    const w = l * (0.27 + R() * 0.08);
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.globalAlpha = al;
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.4, -w * 1.5, l, 0); g.quadraticCurveTo(l * 0.4, w * 1.5, 0, 0); g.fill();
    g.globalCompositeOperation = 'multiply'; g.globalAlpha = al * 0.42; g.beginPath(); g.moveTo(0, 0); g.lineTo(l, 0); g.quadraticCurveTo(l * 0.4, w * 1.5, 0, 0); g.fill();
    // the pen came after the paint, and missed a bit
    g.globalCompositeOperation = 'source-over'; g.strokeStyle = INK; g.lineCap = 'round'; g.lineWidth = 0.6; g.globalAlpha = al * 0.72; const o = J(0.7);
    g.beginPath(); g.moveTo(-1, 0); g.lineTo(l * 0.84, 0); g.moveTo(0, o); g.quadraticCurveTo(l * 0.4, -w * 1.5 + o, l, o); g.quadraticCurveTo(l * 0.4, w * 1.5 + o, l * 0.12, w * 0.5 + o); g.stroke();
    g.restore();
  };
  const bloom = (x: number, y: number, r: number, col: string, al = 1) => {
    const a0 = R() * TAU, squash = 0.78 + R() * 0.22;
    g.save(); g.translate(x, y); g.rotate(J(0.5)); g.scale(1, squash);
    g.globalAlpha = al; g.fillStyle = PAPER; g.beginPath(); g.arc(0, 0, r * 0.8, 0, TAU); g.fill();
    for (let i = 0; i < 5; i++) {
      const a = a0 + (i / 5) * TAU, px = Math.cos(a) * r * 0.56, py = Math.sin(a) * r * 0.56;
      g.save(); g.translate(px, py); g.rotate(a); g.fillStyle = col; g.globalAlpha = al * (0.82 + R() * 0.18); g.beginPath(); g.ellipse(0, 0, r * 0.52, r * 0.42, 0, 0, TAU); g.fill();
      g.globalAlpha = al * 0.62; g.strokeStyle = INK; g.lineWidth = 0.6; g.beginPath(); g.ellipse(J(0.3), J(0.3), r * 0.52, r * 0.42, 0, -2.2, 2.3); g.stroke(); g.restore();
    }
    g.globalAlpha = al; g.fillStyle = '#8a5a1c'; g.beginPath(); g.arc(0, 0, r * 0.2, 0, TAU); g.fill();
    g.restore();
  };
  /** a twig with its leaves. Gives back the line of it, for the blossom to sit on */
  const twig = (x: number, y: number, a: number, l: number, bend: number, o: { from: number; leaves: number; size: number; cols: string[]; al: number }): P[] => {
    const q: P[] = Array.from({ length: 13 }, (_, i) => { const t = i / 12, d = l * t, b = a + bend * t * t; return [x + Math.cos(b) * d, y + Math.sin(b) * d] as P; });
    pen(q, 1.5, 0.8 * o.al, '#5a4028');
    for (let i = 0; i <= o.leaves; i++) {
      const t = mix(o.from, 1, i / Math.max(1, o.leaves)), k = Math.min(11, Math.floor(t * 12)), [px, py] = q[k], [nx, ny] = q[k + 1], along = Math.atan2(ny - py, nx - px), end = i === o.leaves;
      leaf(end ? q[12][0] : px, end ? q[12][1] : py, along + (end ? J(0.25) : (i % 2 ? 1 : -1) * (0.75 + R() * 0.45)), o.size * (0.8 + R() * 0.4) * (end ? 1.05 : 1), o.cols[(R() * o.cols.length) | 0], o.al);
    }
    return q;
  };
  return { J, path, ring, wash, pen, leaf, bloom, twig };
};

/** the big drawing, all but the portraits */
function paint(g: G, p: Plan) {
  const R = dice('paper'), b = brush(g, R), live = !p.spots.length || p.spots.some((s) => s.live), bw = 26 + Math.min(16, p.spots.length * 1.4);
  // the bough they all hang off: in from the left, thinning out to the right
  const line = bez([-14, p.floor + 10], [p.W * 0.3, p.floor - 16], [p.W * 0.62, p.floor + 12], [p.W - 30, p.floor - 12], 60).map(([x, y], i) => [x, y + Math.sin(i * 0.5) * 1.6] as P);
  const bough = { to: { live, q: { id: 'bough' } }, w0: bw * 1.15, w1: bw * 0.2, root: false, pts: line } as unknown as Limb, wood = [...p.limbs, bough];
  b.wash(p.W * 0.42, p.floor, p.W * 0.5, 34, '#b9c07c', 0.34, 0.09);
  for (const s of p.spots) { const Q = dice(`${s.q.id}~`), c = s.q.now ? ['#b9cb79', '#9db95f', '#cdd28a'] : s.live ? ['#d3d3a0', '#cbc894'] : ['#ddd0a8', '#d8cba6']; c.forEach((col, i) => b.wash(s.x + (Q() - 0.5) * 46, s.y + 14 + (Q() - 0.5) * 40, 62 + Q() * 26, 50 + Q() * 22, col, s.q.now ? 0.5 : 0.36)); }
  for (let i = 0; i < 26; i++) { const s = p.spots[(R() * p.spots.length) | 0]; if (!s) break; g.globalAlpha = 0.35; g.fillStyle = s.q.now ? '#8ea64d' : '#b8a878'; g.beginPath(); g.arc(s.x + b.J(105), s.y + 16 + b.J(86), 0.7 + R() * 1.7, 0, TAU); g.fill(); }
  g.globalAlpha = 1;
  // the wood: ink first, then the paint over the middle, so where 2 boughs meet there's no line across
  for (const l of wood) { g.fillStyle = INK; b.path(sides(l, -1, 1, 1 + l.w0 * 0.012), true); g.fill(); }
  for (const l of wood) { g.fillStyle = l.to.live ? '#b98f5d' : '#b5a081'; b.path(sides(l), true); g.fill(); }
  g.globalCompositeOperation = 'multiply';
  for (const l of wood) for (const [f0, f1, a] of [[-0.35, 1, 0.3], [0.2, 1, 0.34], [0.62, 1, 0.34]] as const) { g.globalAlpha = a; g.fillStyle = l.to.live ? '#8a5a34' : '#83705a'; b.path(sides(l, f0, f1), true); g.fill(); }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  // bark: short lines the way it grew
  for (const l of wood) {
    const n = Math.round(((l.w0 + l.w1) / 2.6 + 2) * (l === bough ? 2.4 : 1)), long = l.pts.length - 9;
    for (let i = 0; i < n * 2; i++) { const f = mix(-0.75, 0.92, R() ** 0.7), from = (R() * long) | 0, len = 4 + ((R() * 7) | 0), side = sides(l, f, f).slice(0, l.pts.length).slice(from, from + len); if (side.length > 2) b.pen(side, 0.8, 0.3 + 0.35 * (f > 0 ? 1 : 0.4)); }
    // a knot, on the old wood
    if (l.w0 > 17) { const [x, y] = l.pts[l === bough ? 24 : l.root ? 11 : 9]; b.pen(b.ring(x - l.w0 * 0.08, y, l.w0 * 0.15, l.w0 * 0.2, 0.14, 16), 1.1, 0.75); b.pen(b.ring(x - l.w0 * 0.08, y, l.w0 * 0.07, l.w0 * 0.1, 0.2, 10), 0.9, 0.7); }
  }
  // a few twigs off the boughs themselves
  for (const l of p.limbs) { const Q = dice(`${l.to.q.id}-`), n = l.root ? 1 : 2; for (let i = 0; i < n; i++) { const k = 9 + ((Q() * 8) | 0), [x, y] = l.pts[k], side = (i + (Q() < 0.5 ? 1 : 0)) % 2 ? 1 : -1; b.twig(x + (side * l.w1) / 2.4, y, side > 0 ? 0.5 + Q() * 0.4 : Math.PI - 0.5 - Q() * 0.4, 24 + Q() * 14, side * 0.5, { from: 0.35, leaves: l.to.live ? 4 : 2, size: l.to.live ? 11 : 9, cols: l.to.live ? GREEN : FADED, al: l.to.live ? 0.92 : 0.75 }); } }
  { const Q = dice('leaves'), n = Math.round(p.W / 62); for (let i = 0; i < n; i++) { const t = (i + 0.3 + Q() * 0.5) / n, [x, y] = line[Math.round(t * 58)], up = Q() < 0.62; b.twig(x, y + (up ? -1 : 1) * mix(bw * 0.5, bw * 0.1, t), (up ? -1 : 1) * (0.5 + Q() * 1.1), 30 + Q() * 20, (up ? 1 : -1) * 0.5, { from: 0.3, leaves: 5, size: 13, cols: live ? GREEN : FADED, al: 0.92 }); } b.twig(...line[60], -0.1, 34, 0.3, { from: 0.2, leaves: 5, size: 13, cols: live ? GREEN : FADED, al: 0.92 }); }
  // then hers: in full leaf if she reigns, thin if she's gone, and a blossom for every day
  for (const s of p.spots) {
    const Q = dice(`${s.q.id}^`), c = brush(g, Q), now = s.q.now, tw = twigsOf(s), lines = tw.map((t) => c.twig(s.x, s.y + 2, t.a, (now ? 86 : 74) * t.l, t.bend, { from: 0.5, leaves: now ? 6 : 3, size: now ? 16 : 12, cols: now ? GREEN : FADED, al: now ? 0.95 : 0.7 }));
    if (now) lines.forEach((q, i) => { const [x, y] = q[8]; c.twig(x, y, tw[i].a + (i % 2 ? 0.7 : -0.7), 26, 0.3, { from: 0.3, leaves: 3, size: 13, cols: GREEN, al: 0.95 }); });
    const n = daysOf(s.q), at: P[] = [];
    for (let i = 0; i < n; i++) {
      let best: P = lines[0][12], far = -1;
      // the spot on a twig with the most room round it
      for (let k = 0; k < 9; k++) { const q = lines[(Q() * lines.length) | 0], [x, y] = q[6 + ((Q() * 7) | 0)], c2: P = [x + (Q() - 0.5) * 12, y + (Q() - 0.5) * 12], d = Math.min(30, ...at.map((o) => Math.hypot(o[0] - c2[0], o[1] - c2[1]))); if (Math.hypot((c2[0] - s.x) / 48, (c2[1] - s.y) / 40) > 1 && d > far) { far = d; best = c2; } }
      at.push(best);
    }
    at.sort((a, z) => a[1] - z[1]).forEach(([x, y]) => c.bloom(x, y, (now ? 7.4 : 6.2) * (0.86 + Q() * 0.3), s.q.flower.col, now ? 1 : 0.82));
  }
  // nobody yet: a bud where the first of them will be
  if (!p.spots.length) { const x = p.W / 2, y = p.floor + 8; b.pen([[x, y], [x - 1, y + 10], [x + 2, y + 24]], 1.8, 0.9, '#5a6a28'); b.leaf(x + 2, y + 23, 0.7, 17, GREEN[0]); b.leaf(x + 2, y + 23, Math.PI - 0.6, 15, GREEN[1]); }
}

/** her picture as if it had been drawn: thinner paint in a few tones, ink where the edges are, and hatching in the dark. The dot keeps its colour */
const drawn = new Map<string, Promise<HTMLCanvasElement | null>>();
function sketch(face: string, W: number): Promise<HTMLCanvasElement | null> {
  const key = `${W}${face}`;
  let p = drawn.get(key);
  if (!p) drawn.set(key, (p = new Promise((done) => {
    const im = new Image();
    im.onerror = () => done(null);
    im.onload = () => { try { done(ink(im, W)); } catch { done(null); } };
    im.src = face;
  })));
  return p;
}
function ink(im: HTMLImageElement, W: number): HTMLCanvasElement {
  // all of them are taken from the same side, so she's always in the same part of it
  const H = Math.round(W * 0.66), c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true })!, k = im.width / 256;
  c.width = W; c.height = H; g.drawImage(im, 0, 49 * k, 218 * k, 144 * k, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H), s = d.data, n = W * H, L = new Float32Array(n), A = new Float32Array(n), Wing = new Float32Array(n), out = new Uint8ClampedArray(n * 4);
  for (let i = 0; i < n; i++) { A[i] = s[i * 4 + 3] / 255; Wing[i] = clamp(A[i] * 7 - 0.12, 0, 1); L[i] = mix(0.93, (s[i * 4] * 0.3 + s[i * 4 + 1] * 0.59 + s[i * 4 + 2] * 0.11) / 255, A[i]); }
  // paint spreads: each spot of colour is what's round it
  const r = Math.max(1, Math.round(W / 130)), blur = (from: Float32Array) => { const t = new Float32Array(n), o = new Float32Array(n), w = 2 * r + 1; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0; for (let j = -r; j <= r; j++) v += from[y * W + clamp(x + j, 0, W - 1)]; t[y * W + x] = v / w; } for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = 0; for (let j = -r; j <= r; j++) v += t[clamp(y + j, 0, H - 1) * W + x]; o[y * W + x] = v / w; } return o; };
  const ch = [0, 1, 2].map((q) => blur(Float32Array.from({ length: n }, (_, i) => s[i * 4 + q] * A[i]))), soft = blur(A), Lb = blur(L), e = W / 220, step = Math.max(1, Math.round(e * 0.7));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, a = soft[i], lum = Lb[i], grain = Math.sin(x * 0.11 / e + Math.sin(y * 0.07 / e) * 2) * 0.03 + Math.sin(y * 0.19 / e + x * 0.05 / e) * 0.025;
    const tone = Math.round(Math.pow(clamp(lum + grain, 0, 1), 0.72) * 6) / 6, sat = 1.08;
    const X0 = Math.max(0, x - step), X1 = Math.min(W - 1, x + step), Y0 = Math.max(0, y - step) * W, Y1 = Math.min(H - 1, y + step) * W;
    const edge = Math.hypot(L[y * W + X1] - L[y * W + X0], L[Y1 + x] - L[Y0 + x]) + 0.8 * Math.hypot(Wing[y * W + X1] - Wing[y * W + X0], Wing[Y1 + x] - Wing[Y0 + x]);
    let pen = clamp((edge - 0.2) * 3.4, 0, 1);
    if (a > 0.6 && lum < 0.3 && (x + y * 0.8) % (5.2 * e) < 1.5 * e) pen = Math.max(pen, 0.62);
    if (a > 0.6 && lum < 0.13 && (x - y * 0.9 + 9 * W) % (5.2 * e) < 1.4 * e) pen = Math.max(pen, 0.55);
    const wet = clamp(a * 1.15 - 0.06, 0, 1), grey = (ch[0][i] * 0.3 + ch[1][i] * 0.59 + ch[2][i] * 0.11) / (a || 1), up = grey ? ((0.1 + tone * 0.86) * 255 * 0.86) / Math.max(24, grey) : 1;
    // the paint dot's the one bright thing on her back: it goes on straight from the pot
    const [R0, G0, B0] = [0, 1, 2].map((q) => ch[q][i] / (a || 1)), bright = Math.max(R0, G0, B0) > 205 && x > W * 0.3 && x < W * 0.46 && y < H * 0.5;
    for (let q = 0; q < 3; q++) { const v = [R0, G0, B0][q], paint = bright ? v : mix(clamp((grey + (v - grey) * sat) * Math.min(up, 3.2), 0, 255), [214, 178, 122][q], 0.16); out[i * 4 + q] = mix(paint, [44, 34, 28][q], pen); }
    out[i * 4 + 3] = 255 * clamp(Math.max(wet * (bright ? 1 : 0.94), pen * 0.95, Wing[i] * 0.3), 0, 1);
  }
  g.putImageData(new ImageData(out, W, H), 0, 0);
  return c;
}

// ---- the wall, in millimetres ----
const WALL = { w: 2000, h: 1420 }, SHEET = { x: 362, y: 20, w: 1200, h: 1380 }, PICS = 330, WINS = { x: 1590, w: 405, h: 345 };
/** the renders: how big, and how much of the left and top is only shadow */
const SIZE = { sheet: [1300, 1480, 35, 35], card: [302, 217, 12, 12], rosette: [205, 285], slip: [222, 84, 12, 12] };
const FRAMES = [
  { f: 'oak', r: 1.0158, hole: [18.94, 30.28, 62.11, 50.47] }, { f: 'oval', r: 1.0318, hole: [17.59, 29.3, 64.81, 52.55] },
  { f: 'pine', r: 0.9686, hole: [19.16, 29.56, 61.69, 51.89] }, { f: 'green', r: 0.868, hole: [21.28, 28.74, 57.43, 52.79] },
], ROSETTES = ['red', 'blue', 'gold', 'moss'];
type Win = { name: string; say: string; id: string };
const mm = (x: number, y: number, w: number, h: number) => `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${w.toFixed(1)}px;height:${h.toFixed(1)}px`;
/** a thing on the wall: pressed up close, and only looked at from across the shed */
const thing = (live: boolean, cls: string, data: string, style: string, inside: string) => (live ? `<button type="button" class="${cls}" ${data} style="${style}">${inside}</button>` : `<span class="${cls}" style="${style}">${inside}</span>`);
/** something to be written by hand (`letter`). size: of the letters. wide: where the line turns */
const pencil = (text: string, size: number, wide = 0, more = '') => `<span class="tr-say" data-hand="${size}"${wide ? ` data-wide="${wide}"` : ''} ${more}>${text}</span>`;

/** The tree at the size that fills the sheet. f: millimetres to 1 of the drawing's own pixels. A few queens are painted big, with
 *  room to breathe, and the more there are the smaller and closer they get */
function fit(queens: TreeQueen[]): { p: Plan; f: number } {
  const bare = plan(queens, { u: 1, v: 1, stem: 0, thick: 1, w: 0, h: 0, foot: 0, top: 0, side: 0 }), across = bare.W, down = bare.H, U = 112, V = 140, side = 104, stem = 104, foot = 120, note = 118;
  const f = Math.min(2.2, SHEET.w / (across * U + side * 2), (SHEET.h - note) / (74 + stem + down * V + foot)), W = SHEET.w / f, H = SHEET.h / f, top = Math.max(62, 84 / f);
  const u = across ? Math.min(U * 1.7, (W - side * 2) / across) : U, room = H - note / f - top - foot, v = down ? Math.min(V * 1.9, (room - stem) / down) : V;
  return { f, p: plan(queens, { u, v, stem: clamp(room - down * v, stem, stem * (down ? 1.9 : 2.3)), thick: 1, w: W, h: H, foot: 0, top, side: 0 }) };
}
/** where the pictures go: 1 to a nail down the wall, side to side a bit as they get smaller, then in 2s and 3s */
function hangs(up: TreeQueen[]) {
  const n = up.length, size = (cols: number) => Math.min(PICS / cols, (WALL.h - 20) / Math.ceil(n / cols) - 52);
  const cols = [1, 2, 3, 4].reduce((a, b) => (size(b) > size(a) + 1 ? b : a)), s = Math.max(60, size(cols)), rows = Math.ceil(n / cols), step = Math.min((WALL.h - 20) / rows, s + 96), y0 = 10 + (WALL.h - 20 - step * rows) * 0.34;
  let last = -1;
  return up.map((q, i) => {
    const R = dice(q.id), col = i % cols, slack = PICS / cols - s; let k = (R() * 4) | 0; if (k === last) k = (k + 1) % 4; last = k;
    const F = FRAMES[k], w = Math.min(s, (s + 6) * F.r);
    return { q, F, w, h: w / F.r, x: (col * PICS) / cols + (cols > 1 ? slack / 2 : (i % 2 ? 0.85 : 0.15) * slack) + (s - w) / 2, y: y0 + Math.floor(i / cols) * step + (cols > 1 && col % 2 ? 18 : 0) + (R() - 0.5) * 14, tip: (R() < 0.5 ? -1 : 1) * (0.6 + R() * 1.4) };
  });
}
const hungHTML = (all: TreeQueen[], live: boolean) => {
  const frame = (F: (typeof FRAMES)[number], cls: string, data: string, at: string, inside: string, under: string) => thing(live && !!data, `tr-pic is-${F.f}${cls}`, data, at, `<span class="tr-in" style="left:${F.hole[0]}%;top:${F.hole[1]}%;width:${F.hole[2]}%;height:${F.hole[3]}%">${inside}</span><img src="${DIR}${F.f}.webp" alt="" draggable="false">${under}`);
  const up = hangs(all.filter((q) => q.hung));
  if (!up.length) return frame(FRAMES[2], ' is-bare', '', `${mm(0, 250, PICS, PICS / FRAMES[2].r)};--tip:-1.6deg`, pencil(all.length ? 'Tap a queen to hang her picture here.' : 'Room for a favourite.', 31, 186, 'data-mid'), '');
  return up.map(({ q, F, w, h, x, y, tip }) => frame(F, '', `data-pic="${q.id}" aria-label="Queen ${q.n}'s picture"`, `${mm(x, y, w, h)};--tip:${tip.toFixed(2)}deg`, `<canvas aria-hidden="true" data-of="${q.id}"></canvas>`, `<span class="tr-slip">${pencil(q.n, clamp(w * 0.12, 26, 36))}</span>`)).join('');
};
const winsHTML = (wins: Win[], all: TreeQueen[], live: boolean) => {
  const y0 = 10 + (WALL.h - 20 - WINS.h * wins.length) * 0.3, [cw, ch] = SIZE.card, [rw, rh] = SIZE.rosette;
  return wins.map((r, i) => {
    // turn and turn about: the ribbon on the left of its card, then on the right
    const back = i % 2 === 1, x = WINS.x + [4, 0, 10, 2][i % 4], q = all.find((o) => o.id === r.id), cx = back ? 0 : WINS.w - cw - 6, rx = back ? WINS.w - rw - 12 : 0;
    return thing(live, `tr-win${back ? ' is-back' : ''}`, `data-win="${r.id}" aria-label="${r.name}: ${r.say}${q ? `, Queen ${q.n}` : ''}"`, `${mm(x, y0 + i * WINS.h, WINS.w - 10, WINS.h - 20)}`,
      `<span class="tr-note" style="${mm(cx, 62, cw, ch)};background-image:url(${DIR}card${(i % 2) + 1}.webp);--tip:${[-1.6, 1.3, 0.9, -1.1][i % 4]}deg">${pencil(r.name, 29, 160)}${pencil(r.say, r.say.length > 6 ? 46 : 52)}${q ? pencil(`Queen ${q.n}`, 29, 175) : ''}</span><img src="${DIR}${ROSETTES[i % 4]}.webp" alt="" draggable="false" style="${mm(rx, 0, rw, rh)};--tip:${[3, -4, -2, 5][i % 4]}deg">`);
  }).join('');
};
/** everything on the wall, near or far */
function wallHTML(all: TreeQueen[], p: Plan, f: number, wins: Win[], totals: string, live: boolean) {
  const [sw, sh, sl, st] = SIZE.sheet, named = (s: Spot) => `<canvas aria-hidden="true" data-oval="${s.q.id}"></canvas>${pencil(s.q.n, 23, 0, `data-slip="${s.q.now ? '#efbf57' : '#f8f0dc'}"`)}`;
  return `<div class="tr-hung" data-hung>${hungHTML(all, live)}</div>
    <div class="tr-sheet" style="${mm(SHEET.x, SHEET.y, SHEET.w, SHEET.h)}"${live ? ' data-sheet role="group" aria-label="The family tree"' : ''}><i class="tr-paper" style="${mm(-sl, -st, sw, sh)}"></i>
      <div class="tr-tree" style="width:${p.W.toFixed(1)}px;height:${p.H.toFixed(1)}px;transform:scale(${f.toFixed(4)})"><canvas data-big aria-hidden="true"></canvas>
        ${p.spots.map((s) => thing(live, `tr-q${s.q.now ? ' is-now' : ''}`, `data-queen="${s.q.id}" aria-label="Queen ${s.q.n}${s.q.now ? ', reigning now' : ''}${s.mum ? `, daughter of Queen ${s.mum.q.n}` : ''}"`, `left:${s.x.toFixed(1)}px;top:${s.y.toFixed(1)}px`, named(s))).join('')}
        ${p.kinds.map((k) => `<p class="tr-kind" style="left:${k.x.toFixed(1)}px;top:${p.floor.toFixed(1)}px"${live ? ` data-kind="${k.name}"` : ''}>${pencil(k.name, 23, 0, 'data-aloud')}</p>`).join('')}</div>
      <p class="tr-total${all.length ? '' : ' is-none'}">${all.length ? pencil(totals, 31, 830, 'data-mid data-aloud') : pencil('No queens yet. Start day 1.', 52, 830, 'data-mid data-aloud')}</p></div>
    <div class="tr-wins">${winsHTML(wins, all, live)}</div>`;
}

// From across the shed they're kept off the graphics chip: there each would be a layer of its own, 50 of them, for the phone to carry as you scroll
const context = (c: HTMLCanvasElement, w: number, h: number, k: number) => { c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); c.style.width = `${w}px`; c.style.height = `${h}px`; const g = c.getContext('2d', { willReadFrequently: !!c.closest?.('.is-far') }); if (g) { g.setTransform(k, 0, 0, k, 0, 0); g.imageSmoothingQuality = 'high'; } return g; };
const sharp = () => Math.min(2, window.devicePixelRatio || 1);

/** her in an oval, as she is on the tree. The name's under it. k: how sharp */
const oval = (c: HTMLCanvasElement, q: TreeQueen, k: number) => {
  const w = 88, h = 74, g = context(c, w, h, k);
  if (!g) return;
  const go = (pic: HTMLCanvasElement | null) => {
    const b = brush(g, dice(`${q.id}o`)), x = w / 2, y = h / 2 + 4, a = 39, z = 30;
    g.clearRect(0, 0, w, h);
    const edge = b.ring(x, y, a, z, 0.018, 60);
    g.fillStyle = '#f8f0dc'; b.path(edge, true); g.fill();
    g.save(); b.path(edge, true); g.clip(); b.wash(x + 5, y + 4, a * 0.86, z * 0.8, q.flower.col, q.now ? 0.5 : 0.32); b.wash(x + 10, y + 14, a * 0.7, z * 0.4, '#b99a63', 0.3); g.restore();
    if (pic) g.drawImage(pic, x - 32, y - 21, 64, 42.2);
    const shut = (r: P[]) => [...r, r[0], r[1]];
    if (q.now) { b.pen(shut(edge), 5, 1, '#d29a2e'); b.pen(shut(b.ring(x, y, a + 2.4, z + 2.4, 0.016, 60)), 1.2, 0.9); b.pen(shut(b.ring(x, y, a - 2.6, z - 2.6, 0.016, 60)), 0.9, 0.8); } else { b.pen(shut(edge), 1.7, 0.9); b.pen(shut(b.ring(x, y, a - 3, z - 3, 0.02, 60)), 0.7, 0.6); }
    if (q.now) { const C: P[] = [[-11, 0], [-13, -9.5], [-6, -4.4], [0, -11.5], [6, -4.4], [13, -9.5], [11, 0]].map(([m, n]) => [x + m, 12 + n] as P); g.fillStyle = '#eab43c'; b.path(C, true); g.fill(); const line: P[] = []; [...C, C[0]].forEach((o, i, r) => { if (i) line.push([(o[0] + r[i - 1][0]) / 2, (o[1] + r[i - 1][1]) / 2]); line.push(o); }); b.pen(line, 1.3, 0.95); }
  };
  go(null);
  if (q.face) void sketch(q.face, 256).then((pic) => pic && go(pic));
};
/** a bigger drawing of her, on paper, with her flower round it */
const study = (c: HTMLCanvasElement, q: TreeQueen, w: number, h: number, size: number, garland: boolean, k = 2) => {
  const g = context(c, w, h, k);
  if (!g) return;
  const go = (pic: HTMLCanvasElement | null) => {
    const b = brush(g, dice(`${q.id}s`)), cols = q.now ? GREEN : FADED, x = w / 2, y = h / 2;
    g.clearRect(0, 0, w, h);
    b.wash(x - size * 0.1, y, size * 0.52, h * 0.36, q.flower.col, 0.34, 0.16); b.wash(x + size * 0.16, y + h * 0.1, size * 0.42, h * 0.26, q.now ? '#b9cb79' : '#d8cba6', 0.5, 0.16);
    if (garland) for (const s of [-1, 1]) for (const [a, l, o] of [[-0.55, 0.42, 0], [-1.05, 0.56, 5], [-0.16, 0.34, 9]] as const) {
      const L = Math.min(w * 0.42, h * 1.3) * l * 1.5, X = x + s * (w / 2 - 14 - o), line = b.twig(X, h - 8 - o, s > 0 ? Math.PI - a : a, L, s * 0.5, { from: 0.15, leaves: 8, size: 15, cols, al: q.now ? 0.95 : 0.8 });
      for (const n of [12, 7]) b.bloom(line[n][0], line[n][1], 8.5, q.flower.col, q.now ? 1 : 0.85);
    }
    b.wash(x + 4, y + size * 0.28, size * 0.36, 6, '#8f7a5a', 0.4, 0.05);
    if (pic) g.drawImage(pic, x - size / 2, y - size * 0.33, size, size * 0.66);
  };
  go(null);
  if (q.face) void sketch(q.face, size > 160 || k > 2 ? 512 : 256).then((pic) => pic && go(pic));
};

/** The beekeeper writes it, a word at a time, so no 2 words are quite level. The letters have no commas or colons, so those are
 *  2 flicks of the pen. Anything else there's no letter for stays in type */
function letter(e: HTMLElement, k: number) {
  const text = e.textContent ?? '', size = Number(e.dataset.hand), turn = Number(e.dataset.wide) || 1e9, slip = e.dataset.slip, gap = size * 0.24;
  const long = (w: string) => { const bits = w.split(/([,:])/).filter(Boolean).map((b) => (b === ',' ? size * 0.17 : b === ':' ? size * 0.22 : handLong(b, size))); return bits.includes(0) ? 0 : bits.reduce((a, b) => a + b, 0); };
  const words = text.split(' '), all = words.map(long), whole = all.reduce((a, b) => a + b + gap, 0), lines: { w: string[]; l: number }[] = [];
  if (all.includes(0)) return;
  // a long sentence comes out in lines about as long as each other, never with 1 word left over
  const even = turn > 300 && whole > turn ? (whole / Math.ceil(whole / turn)) * 1.06 : turn;
  for (const [i, w] of words.entries()) { const l = all[i], at = lines[lines.length - 1]; if (at && at.l + gap + l <= even) { at.w.push(w); at.l += gap + l; } else lines.push({ w: [w], l }); }
  const pad = slip ? 9 : 3, lead = size * 0.92, W = Math.ceil(Math.max(...lines.map((l) => l.l)) + pad * 2), H = Math.ceil(lead * lines.length + size * 0.18) + (slip ? 6 : 0), c = document.createElement('canvas'), g = context(c, W, H, k);
  if (!g) return;
  const R = dice(`${text}n`), b = brush(g, R);
  if (slip) {
    // a slip of paper stuck on over the paint
    const q: P[] = ([[3, 4], [W * 0.34, 3], [W * 0.7, 3.8], [W - 4, 2.6], [W - 4.6, H * 0.5], [W - 3.4, H - 5], [W * 0.6, H - 4], [W * 0.28, H - 4.8], [3.4, H - 3.8], [3.8, H * 0.5]] as P[]).map(([x, y]) => [x + b.J(0.7), y + b.J(0.6)]);
    g.save(); g.shadowColor = 'rgba(58,32,10,.5)'; g.shadowBlur = 3 * k; g.shadowOffsetX = 0.8 * k; g.shadowOffsetY = 1.4 * k; g.fillStyle = slip; b.path(q, true); g.fill(); g.restore();
    const shade = g.createLinearGradient(0, 0, W * 0.3, H); shade.addColorStop(0, 'rgba(255,255,255,.4)'); shade.addColorStop(0.5, 'rgba(255,255,255,0)'); shade.addColorStop(1, 'rgba(120,80,30,.16)'); g.fillStyle = shade; b.path(q, true); g.fill();
  }
  lines.forEach((l, i) => {
    let x = 'mid' in e.dataset ? (W - l.l) / 2 : pad; const y = lead * i + size * 0.74 + (slip ? 2 : 0);
    for (const w of l.w) {
      for (const s of w.split(/([,:])/).filter(Boolean)) {
        if (s === ',' || s === ':') {
          g.strokeStyle = INK; g.lineCap = 'round'; g.lineWidth = size * (s === ':' ? 0.1 : 0.065); g.beginPath();
          if (s === ',') { g.moveTo(x + size * 0.08, y - size * 0.05); g.quadraticCurveTo(x + size * 0.1, y + size * 0.05, x + size * 0.02, y + size * 0.13); } else for (const o of [0.02, 0.24]) { g.moveTo(x + size * 0.12, y - size * o); g.lineTo(x + size * 0.125, y - size * (o + 0.01)); }
          g.stroke(); x += size * (s === ':' ? 0.22 : 0.17);
        } else { write(g, s, x, y + b.J(size * 0.02), size, R); x += handLong(s, size); }
      }
      x += gap;
    }
  });
  if ('aloud' in e.dataset) { c.setAttribute('role', 'img'); c.setAttribute('aria-label', text); } else c.setAttribute('aria-hidden', 'true');
  e.classList.add('is-hand'); e.replaceChildren(c);
}
/** the paint and the writing on what `wallHTML` laid out. k: pixels of the screen to a millimetre */
function dress(on: ParentNode, all: TreeQueen[], f: number, k: number) {
  const of = (id?: string) => all.find((q) => q.id === id)!;
  on.querySelectorAll<HTMLCanvasElement>('canvas[data-oval]').forEach((c) => oval(c, of(c.dataset.oval), k * f));
  on.querySelectorAll<HTMLCanvasElement>('canvas[data-of]').forEach((c) => { study(c, of(c.dataset.of), 132, 108, 100, false, Math.min(4, (k * (c.parentElement!.offsetWidth || 132)) / 132)); c.style.width = c.style.height = ''; });
  void loadHand().then(() => on.querySelectorAll<HTMLElement>('[data-hand]').forEach((e) => { if (!e.querySelector('canvas')) letter(e, e.closest('.tr-tree') ? k * f : k); }));
}
const paintTree = (c: HTMLCanvasElement, p: Plan, k: number) => { const g = context(c, p.W, p.H, Math.min(k, Math.sqrt(1.2e7 / (p.W * p.H)))); if (g) paint(g, p); };

// ---- the page ----
const esc = (id: string) => id.replace(/["\\]/g, '\\$&');

export function createTree(root: HTMLElement, d: TreeDeps): Page {
  let all: TreeQueen[] = [], p: Plan | null = null, wins: Win[] = [], on = '', sig = '', seen: Set<string> | null = null, fresh = '', trip = 0;
  /** how near you are, in pixels to a millimetre, and how much wall there is past the edges */
  let near = { z: 1, l: 0, t: 0, f: 1 }, farSig = '', farK = 1;
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const of = (id: string) => all.find((q) => q.id === id);

  const wall = () => $('[data-wall]');
  /** to this place on the wall, in millimetres, as near the middle of the screen as it'll go. up: how far down the screen */
  const goTo = (x: number, y: number, ms: number, up = 0.5) => {
    const w = wall(), x0 = w.scrollLeft, y0 = w.scrollTop, t = ++trip;
    x = clamp(near.l + x * near.z - spare(), 0, Math.max(0, w.scrollWidth - w.clientWidth)); y = clamp(near.t + y * near.z - w.clientHeight * up, 0, Math.max(0, w.scrollHeight - w.clientHeight));
    if (d.still || !ms || !w.clientWidth) { w.scrollLeft = x; w.scrollTop = y; return; }
    const t0 = performance.now(), go = () => { if (t !== trip) return; const k = clamp((performance.now() - t0) / ms, 0, 1), e = k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2; w.scrollLeft = mix(x0, x, e); w.scrollTop = mix(y0, y, e); if (k < 1) requestAnimationFrame(go); };
    requestAnimationFrame(go);
  };
  /** the middle of a thing on the wall, in millimetres. Measured against the wall, so it's right whatever size the page is on its way in */
  const where = (el: HTMLElement) => { const a = $('[data-world]').getBoundingClientRect(), b = el.getBoundingClientRect(), k = WALL.w / (a.width || 1); return { x: (b.left + b.width / 2 - a.left) * k, y: (b.top + b.height / 2 - a.top) * k }; };
  /** with the card up on a wide screen, the middle of what's left */
  const spare = () => (on && wall().clientWidth >= 900 ? (wall().clientWidth - 470) / 2 : wall().clientWidth / 2);
  const show = (el: HTMLElement | null, ms = 420) => { if (!el || !wall().clientWidth) return; const at = where(el); goTo(at.x, at.y, ms, 0.47); };
  const spotEl = (id: string) => root.querySelector<HTMLElement>(`[data-queen="${esc(id)}"]`);
  /** where you come in: whoever reigns, the furthest down */
  const first = () => p?.spots.filter((s) => s.q.now).sort((a, b) => b.y - a.y)[0] ?? p?.spots[p.spots.length - 1];

  // ---- the paper signs at the edges: what's off that way, and a way there ----
  const stops = () => {
    const box = (s: string) => [...root.querySelectorAll<HTMLElement>(s)].map((e) => ({ at: where(e), h: e.offsetHeight })), pics = box('.tr-pic'), won = box('.tr-win'), q = first();
    const span = (a: typeof pics) => [Math.min(...a.map((o) => o.at.y - o.h / 2)), Math.max(...a.map((o) => o.at.y + o.h / 2))];
    const y = q ? SHEET.y + q.y * near.f : WALL.h / 2;
    return [{ l: 0, r: PICS, x: PICS / 2 - 20, y: span(pics), say: 'Pictures' }, { l: SHEET.x, r: SHEET.x + SHEET.w, x: q ? SHEET.x + q.x * near.f : SHEET.x + SHEET.w / 2, y: [y, y], say: 'Queens' }, ...(won.length ? [{ l: WINS.x, r: WINS.x + WINS.w, x: WINS.x + WINS.w / 2, y: span(won), say: 'Rosettes' }] : [])];
  };
  let off: ReturnType<typeof stops> = [];
  const next = (dir: number) => {
    const w = wall(), l = (w.scrollLeft - near.l) / near.z, wide = w.clientWidth / near.z, mid = l + wide / 2;
    // hidden enough to need saying: less than half of what could be seen of it is
    const gone = off.filter((s) => Math.min(s.r, l + wide) - Math.max(s.l, l) < Math.min(s.r - s.l, wide) * 0.45 && ((s.l + s.r) / 2 - mid) * dir > 0);
    return w.clientWidth ? (dir < 0 ? gone.at(-1) : gone[0]) : undefined;
  };
  const sign = () => root.querySelectorAll<HTMLElement>('[data-tr-go]').forEach((b) => { const to = next(Number(b.dataset.trGo)); b.hidden = !to || !!on; if (to) b.querySelector('span')!.textContent = to.say; });

  const draw = () => {
    all = d.queens(); wins = d.records();
    const vw = root.clientWidth || 390, vh = root.clientHeight || 650, got = fit(all), { f } = got;
    p = got.p;
    // near enough that a queen's as big as your thumb, and never so far off that the cards can't be read
    const z = Math.max((vw < 900 ? 0.84 : 0.9) / f, vw < 900 ? 0.6 : 0.52, Math.min((vw - 40) / WALL.w, (vh - 30) / WALL.h)), W = WALL.w * z, H = WALL.h * z, l = Math.max(22, (vw - W) / 2), t = Math.max(l >= 94 ? 14 : 66, (vh - H) / 2), foot = Math.max(16, vh - H - t); // clear of the Back button
    near = { z, l, t, f };
    root.innerHTML = `<div class="tr-wall" data-long data-wall><div class="tr-room" data-room style="width:${W + l * 2}px;height:${H + t + foot}px;--z:${z};--l:${l}px;--t:${t}px"><div class="tr-world" data-world style="transform:scale(${z})">${wallHTML(all, p, f, wins, d.totals(), true)}</div></div></div>
      <button type="button" class="tr-sign is-l" data-tr-go="-1" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg><span></span></button><button type="button" class="tr-sign" data-tr-go="1" hidden><span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>
      <article class="tr-card" data-card tabindex="-1" hidden></article>`;
    paintTree($<HTMLCanvasElement>('[data-big]'), p, z * sharp() * f);
    dress($('[data-world]'), all, f, z * sharp());
    wire(); off = stops();
    sig = `${vw}x${vh}`;
  };

  // ---- up close to one of them ----
  const card = (id: string, from = '') => {
    const q = of(id), el = $('[data-card]');
    if (!q) return;
    on = id;
    const { moments, bees } = d.story(id), mum = of(q.mum ?? ''), girls = all.filter((x) => x.mum === id), n = daysOf(q), kin = (x: TreeQueen, say: string) => `<button type="button" class="tr-kin" data-kin="${x.id}"><canvas aria-hidden="true"></canvas><span><small>${say}</small>${x.n}</span></button>`;
    const bud = (gold = false) => `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M3 15c5-1 7-1 11-1" /><g style="fill:${gold ? '#eab43c' : q.flower.col}">${[0, 1, 2, 3, 4].map((i) => `<ellipse cx="17" cy="9.6" rx="3.4" ry="4.2" transform="rotate(${i * 72 + 8} 17 14)"/>`).join('')}</g><circle cx="17" cy="14" r="1.7"/></svg>`;
    const flower = `${q.flower.name[0].toUpperCase()}${q.flower.name.slice(1)}`;
    el.innerHTML = `<i class="tr-pin"></i><div class="tr-scroll" data-long data-scroll tabindex="0" aria-label="Queen ${q.n}">
      <canvas data-study aria-hidden="true"></canvas><h3>Queen ${q.n}</h3><p class="tr-breed">${q.breed}${q.now ? ' <b>Reigns now</b>' : ''}</p>
      <p class="tr-known">${q.known}</p>${q.facts && !(q.now && q.facts === 'Reigning now.') ? `<p>${q.facts}</p>` : ''}
      <p class="tr-flower">${bud()}<span>${flower}${n > 1 && (q.days ?? 0) <= 40 ? `, 1 for each of her ${n} days` : ''}.</span></p>
      <button type="button" class="tr-hang" data-hang></button>
      ${mum || girls.length ? `<div class="tr-kins">${mum ? kin(mum, 'Her mother') : ''}${girls.map((x) => kin(x, 'Her daughter')).join('')}</div>` : ''}
      ${moments.length || q.now ? `<ol class="tr-story">${moments.map((m) => `<li>${bud()}<b>Day ${m.day}</b> ${m.text}</li>`).join('')}${q.now ? `<li>${bud(true)}<b>Now</b> She reigns.</li>` : ''}</ol>` : ''}
      ${bees.length ? `<h4>Her bees, remembered</h4><ul class="tr-bees">${bees.map((b) => `<li><b>${b.n}</b> ${b.say}</li>`).join('')}</ul>` : ''}</div>`;
    const was = el.hidden; el.hidden = false; root.classList.add('is-close');
    const w = Math.max(240, (el.clientWidth || 340) - 24); study($<HTMLCanvasElement>('[data-study]'), q, w, 176, Math.min(236, w * 0.66), true);
    el.querySelectorAll<HTMLElement>('[data-kin]').forEach((b) => { oval(b.querySelector('canvas')!, of(b.dataset.kin!)!, 2); b.addEventListener('click', () => card(b.dataset.kin!)); });
    const hang = $('[data-hang]'), say = () => { hang.textContent = of(id)!.hung ? 'Take her picture down' : 'Hang her picture up'; };
    say();
    hang.addEventListener('click', () => { const up = !of(id)!.hung; d.hang(id, up); all = d.queens(); fresh = up ? id : ''; say(); $('[data-hung]').innerHTML = hungHTML(all, true); dress($('[data-hung]'), all, near.f, near.z * sharp()); wirePics(); off = stops(); });
    root.querySelectorAll('.tr-q.is-on').forEach((x) => x.classList.remove('is-on'));
    const at = spotEl(id); at?.classList.add('is-on');
    // more wall to the right on a wide screen, so the last of them can come out from under the card
    if (wall().clientWidth >= 900) $('[data-room]').style.paddingRight = '470px';
    show(at); sign();
    // it comes off the tree towards you
    const src = (from ? root.querySelector<HTMLElement>(`[data-pic="${esc(from)}"]`) : at)?.getBoundingClientRect(), box = el.getBoundingClientRect();
    if (!d.still && box.width && src) el.animate(was ? [{ transform: `translate(${src.left + src.width / 2 - box.left - box.width / 2}px,${src.top + src.height / 2 - box.top - box.height / 2}px) scale(.18) rotate(-4deg)`, opacity: 0 }, { opacity: 1, offset: 0.5 }, { transform: 'none' }] : [{ transform: 'translateX(14px) rotate(.8deg)', opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: was ? 340 : 200, easing: 'cubic-bezier(.2,.7,.2,1)' });
    $('[data-scroll]').focus({ preventScroll: true });
  };
  const shut = () => {
    const id = on; on = ''; $('[data-card]').hidden = true; root.classList.remove('is-close');
    root.querySelectorAll('.tr-q.is-on').forEach((x) => x.classList.remove('is-on'));
    // straight to the picture you've just hung, which is still swinging
    const pic = fresh ? root.querySelector<HTMLElement>(`[data-pic="${esc(fresh)}"]`) : null; fresh = '';
    if (pic) { show(pic, 600); pic.focus({ preventScroll: true }); if (!d.still) pic.animate([0, 5, -3.6, 2.2, -1, 0].map((a) => ({ transform: `rotate(calc(var(--tip) + ${a}deg))` })), { duration: 1300, delay: 260, easing: 'ease-in-out' }); } else spotEl(id)?.focus({ preventScroll: true });
    sign();
  };

  let dragged = false;
  const wirePics = () => root.querySelectorAll<HTMLElement>('[data-pic]').forEach((b) => { b.addEventListener('click', () => { if (!dragged) card(b.dataset.pic!, b.dataset.pic!); }); b.addEventListener('focus', () => { if (b.matches(':focus-visible')) show(b, 260); }); });
  const wire = () => {
    root.querySelectorAll<HTMLElement>('[data-queen], [data-win]').forEach((b) => b.addEventListener('click', () => { if (!dragged) card(b.dataset.queen ?? b.dataset.win!); }));
    root.querySelectorAll<HTMLElement>('[data-queen], [data-win]').forEach((b) => b.addEventListener('focus', () => { if (b.matches(':focus-visible')) show(b, 260); }));
    wirePics();
    // up and down only as far as it has to go: the rosettes run the height of the wall, and you're level with 1 of them already
    root.querySelectorAll<HTMLElement>('[data-tr-go]').forEach((b) => b.addEventListener('click', () => { const to = next(Number(b.dataset.trGo)), w = wall(), half = w.clientHeight / 2 / near.z, y = (w.scrollTop - near.t) / near.z + half; if (to) goTo(to.x, to.y[1] - to.y[0] < half * 2 ? (to.y[0] + to.y[1]) / 2 : clamp(y, to.y[0] + half * 0.8, to.y[1] - half * 0.8), 700); }));
    // a finger scrolls the wall as it would anything, and the mouse drags it
    const w = wall(); let from: { x: number; y: number; l: number; t: number; id: number } | null = null;
    w.addEventListener('scroll', sign, { passive: true });
    w.addEventListener('pointerdown', (e) => { trip++; dragged = false; if (e.pointerType === 'mouse' && e.button === 0) from = { x: e.clientX, y: e.clientY, l: w.scrollLeft, t: w.scrollTop, id: e.pointerId }; });
    w.addEventListener('wheel', () => { trip++; }, { passive: true });
    w.addEventListener('pointermove', (e) => { if (!from) return; const dx = e.clientX - from.x, dy = e.clientY - from.y; if (!dragged && Math.hypot(dx, dy) < 6) return; if (!dragged) { dragged = true; w.setPointerCapture?.(from.id); w.classList.add('is-drag'); } w.scrollLeft = from.l - dx; w.scrollTop = from.t - dy; });
    const up = () => { from = null; w.classList.remove('is-drag'); setTimeout(() => { dragged = false; }); }; // after the click that a drag ends in
    w.addEventListener('pointerup', up); w.addEventListener('pointercancel', up);
    w.addEventListener('click', () => { if (on && !dragged) shut(); }, true);
  };
  for (const e of ['click', 'pointerdown', 'wheel'] as const) root.addEventListener(e, (x) => x.stopPropagation(), { passive: true });
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => { if (root.clientWidth && sig && sig !== `${root.clientWidth}x${root.clientHeight}`) { const at = on; draw(); land(); if (at) card(at); } }).observe(root);

  /** to whoever reigns now, at once: the shed's coming in to just here */
  const land = () => { const s = first(); goTo(s ? SHEET.x + s.x * near.f : SHEET.x + SHEET.w / 2, s ? SHEET.y + s.y * near.f : 0, 0, 0.46); sign(); };
  /** whoever's new since you were last here pops out once you're in */
  const greet = () => {
    const was = seen; seen = new Set(all.map((q) => q.id));
    if (d.still || !was || !wall().clientWidth) return;
    const news = all.filter((q) => !was.has(q.id));
    news.forEach((q, i) => spotEl(q.id)?.animate([{ transform: 'translate(-50%,-50%) scale(0)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.08)', opacity: 1, offset: 0.7 }, { transform: 'translate(-50%,-50%) scale(1)' }], { duration: 380, delay: 700 + i * Math.min(120, 900 / news.length), fill: 'backwards', easing: 'ease-out' }));
  };
  /** The nearest one that way from where you are. Up and down keep to the tree, or to the pictures or rosettes if you're there. Left and right go between them */
  const along = (dx: number, dy: number) => {
    const el = (document.activeElement as HTMLElement | null)?.closest<HTMLElement>('[data-queen], [data-pic], [data-win]') ?? null, inHere = el && root.contains(el) ? el : null, kind = inHere?.className.slice(0, 4);
    if (!inHere) { const s = first(); if (s) { const b = spotEl(s.q.id); b?.focus({ preventScroll: true }); show(b, 260); } return; }
    const here = where(inHere);
    const to = [...root.querySelectorAll<HTMLElement>('[data-queen], [data-pic], [data-win]')].filter((b) => b !== inHere && (dx || b.className.slice(0, 4) === kind)).map((b) => { const at = where(b), x = at.x - here.x, y = at.y - here.y, fwd = x * dx + y * dy; return { b, k: fwd > 14 ? fwd + Math.abs(x * dy - y * dx) * 2.2 : 1e9 }; }).sort((a, b) => a.k - b.k)[0];
    if (to && to.k < 1e9) { to.b.focus({ preventScroll: true }); show(to.b, 260); }
  };

  return {
    open(at = '') { trip++; on = ''; fresh = ''; root.classList.remove('is-close'); draw(); land(); if (at && of(at)) { seen = new Set(all.map((q) => q.id)); show(spotEl(at), 0); card(at); } else greet(); },
    back() { if (!on) return false; shut(); return true; },
    key(code) {
      const way = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[code];
      if (!way) return false;
      if (!on) { along(...way); return true; }
      // with her card up: up and down it, or on to the next queen
      if (way[1]) $('[data-scroll]').scrollBy?.({ top: way[1] * 90, behavior: d.still ? 'auto' : 'smooth' });
      else { const i = all.findIndex((q) => q.id === on), to = all[i + way[0]]; if (to) card(to.id); }
      return true;
    },
    far(box) {
      const w = box.clientWidth, h = box.clientHeight;
      if (!w || !h) return;
      const z = Math.min(w / WALL.w, h / WALL.h), k = z * sharp(), queens = d.queens(), records = d.records(), totals = d.totals(), now = JSON.stringify([queens, records, totals]);
      let on = box.querySelector<HTMLElement>('.tr-world');
      // only painted again if something's changed, or it's a good bit bigger or smaller
      if (!on || farSig !== now || Math.abs(k / farK - 1) > 0.08) {
        const { p: P, f } = fit(queens);
        farSig = now; farK = k; box.setAttribute('aria-hidden', 'true');
        box.innerHTML = `<div class="tr-world is-far">${wallHTML(queens, P, f, records, totals, false)}</div>`;
        on = box.firstElementChild as HTMLElement;
        paintTree(on.querySelector<HTMLCanvasElement>('[data-big]')!, P, k * f);
        dress(on, queens, f, k);
      }
      on.style.transform = `translate(${(w - WALL.w * z) / 2}px,0) scale(${z})`;
    },
    // worked out and not measured, so it's right even while the page is still coming in
    spot() { const w = wall(); let x = near.l - w.scrollLeft, y = near.t - w.scrollTop; for (let e: HTMLElement | null = root; e; e = e.offsetParent as HTMLElement | null) { x += e.offsetLeft; y += e.offsetTop; } return new DOMRect(x, y, WALL.w * near.z, WALL.h * near.z); },
  };
}
