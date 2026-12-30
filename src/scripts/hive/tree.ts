// The queens' family tree: a drawing on the shed's wall, in ink and watercolour,
// that grows with the family. A queen's portrait hangs where her bough forks, her
// daughters grow out of her, and she has 1 blossom of her own flower for each day
// she reigned. Round it on the boards are the pictures you've hung and the records.
// It's all worked out from who the queens are, with dice of its own for each, so
// it's the same drawing every time and a new queen only adds to it.
// The boards, paper, frames and rosettes are renders (public/assets/hive/tree/).
import type { Page, TreeDeps, TreeQueen } from './pages';

type P = [number, number];
type Spot = { q: TreeQueen; x: number; y: number; mum?: Spot; kids: Spot[]; /** how much came from her */ load: number; /** she reigns, or someone who came from her does */ live: boolean; w: number };
/** a bough, as a line down its middle with a width at each end. root: it stands on the ground */
type Limb = { to: Spot; pts: P[]; w0: number; w1: number; root: boolean };
type Plan = { spots: Spot[]; limbs: Limb[]; W: number; H: number; floor: number };

const DIR = '/assets/hive/tree/', INK = '#2c2420', PAPER = '#f4e9cf', TAU = Math.PI * 2;
const GREEN = ['#7f9a3f', '#93a94c', '#66883c', '#a7b45c', '#74903a'], FADED = ['#b3a878', '#a59f72', '#bfa671', '#9a9a74', '#b8aa86'];
const dice = (of: string) => { let s = 7; for (const c of of) s = (Math.imul(s, 33) + c.charCodeAt(0)) | 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const mix = (a: number, b: number, k: number) => a + (b - a) * k, clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const bez = (a: P, b: P, c: P, d: P, n: number): P[] => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]) as P; });

// ---- where everyone goes: the same for the drawing and the small one in its frame ----
/** u: how far apart 2 queens are across, v: up. thick: how heavy the wood is */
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
  // each family's outline, a row at a time, so the next one can be put as near as it'll go
  type Edge = { l: number[]; r: number[] };
  const lay = (kids: Spot[], gap: number): Edge => {
    const out: Edge = { l: [], r: [] };
    kids.forEach((k) => {
      const e = lay(k.kids, 1);
      e.l.unshift(0); e.r.unshift(0);
      let at = 0;
      if (out.l.length) { at = -9; for (let i = 0; i < Math.min(e.l.length, out.r.length); i++) at = Math.max(at, out.r[i] - e.l[i] + gap); }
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
  const W = Math.max(o.w, hi - lo + o.side * 2), H = Math.max(o.h, tall + o.stem + o.foot + o.top), floor = H - o.foot;
  for (const s of spots) { s.x = s.x * o.u + W / 2 - (lo + hi) / 2; s.y = floor - o.stem - s.y; }
  const limbs = spots.map((s): Limb => {
    const m = s.mum, R = dice(`${s.q.id}/`), wob = R() * 9, lean = (R() - 0.5) * o.u * 0.3;
    const a: P = m ? [m.x, m.y] : [s.x + lean, floor + 2], b: P = [s.x, s.y], dx = b[0] - a[0], dy = b[1] - a[1];
    const w0 = m ? Math.min(m.w * 0.8, s.w * 1.2) : s.w * 1.4, pts = bez(a, m ? [a[0] + dx * 0.62, a[1] + dy * 0.18] : [a[0] - lean * 0.2, a[1] + dy * 0.4], [b[0] - (m ? dx * 0.04 : lean * 0.5), b[1] - dy * 0.46], b, 26);
    // nothing that's grown is quite a curve
    return { to: s, w0, w1: s.w * 0.92, root: !m, pts: pts.map(([x, y], i) => { const k = Math.sin((i / 26) * Math.PI) * (1.4 + w0 * 0.1); return [x + Math.sin(i * 0.42 + wob) * k, y + Math.cos(i * 0.31 + wob) * k * 0.5]; }) };
  });
  return { spots, limbs, W, H, floor };
}
/** a bough's 2 sides. f: how far out, in half widths */
const sides = (l: Limb, f0 = -1, f1 = 1, more = 0): P[] => {
  const n = l.pts.length - 1, a: P[] = [], b: P[] = [];
  l.pts.forEach(([x, y], i) => {
    const t = i / n, [px, py] = l.pts[Math.max(0, i - 1)], [qx, qy] = l.pts[Math.min(n, i + 1)], d = Math.hypot(qx - px, qy - py) || 1, nx = -(qy - py) / d, ny = (qx - px) / d;
    // a trunk spreads where it goes into the ground
    const w = (mix(l.w0, l.w1, t ** 0.8) * (l.root ? 1 + 0.9 * Math.max(0, 1 - t / 0.2) ** 2 : 1)) / 2 + more + Math.sin(i * 1.7 + l.w0 * 3) * l.w0 * 0.025;
    a.push([x + nx * w * f0, y + ny * w * f0]); b.push([x + nx * w * f1, y + ny * w * f1]);
  });
  return [...a, ...b.reverse()];
};
/** the twigs round her: which way, and how long */
const twigsOf = (s: Spot) => {
  const R = dice(`${s.q.id}*`), n = s.kids.length ? (s.q.now ? 6 : 4) : s.q.now ? 9 : 7, out: { a: number; l: number; bend: number }[] = [];
  for (let i = 0; i < n; i++) {
    const a = s.kids.length ? (n === 6 ? [-186, -164, -140, -42, -18, 6] : [-174, -148, -32, -6])[i] : mix(-192, 12, i / (n - 1));
    out.push({ a: ((a + (R() - 0.5) * 16) * Math.PI) / 180, l: (s.q.now ? 1 : 0.86) * (0.86 + R() * 0.3), bend: (R() - 0.5) * 0.7 });
  }
  return out;
};
const daysOf = (q: TreeQueen) => clamp(Math.round(q.days ?? 0), 0, 40);

/** the tree, small, for the frame on the shed's wall */
export function treeArt(queens: TreeQueen[]): string {
  const p = plan(queens, { u: 25, v: 29, stem: 34, thick: 0.42, w: 116, h: 140, foot: 10, top: 26, side: 24 }), n1 = (n: number) => n.toFixed(1), line = (q: P[]) => q.map(([x, y]) => `${n1(x)} ${n1(y)}`).join('L');
  const g: string[] = [`<path d="M${n1(p.W * 0.08)} ${n1(p.floor + 2)}Q${n1(p.W / 2)} ${n1(p.floor - 4)} ${n1(p.W * 0.92)} ${n1(p.floor + 2)}L${n1(p.W * 0.8)} ${n1(p.floor + 7)}L${n1(p.W * 0.2)} ${n1(p.floor + 7)}Z" fill="#9aa353" opacity=".5"/>`];
  for (const s of p.spots) { const R = dice(`${s.q.id}~`); for (let i = 0; i < 3; i++) g.push(`<ellipse cx="${n1(s.x + (R() - 0.5) * 18)}" cy="${n1(s.y - 5 + (R() - 0.5) * 14)}" rx="${n1(12 + R() * 6)}" ry="${n1(10 + R() * 5)}" fill="${(s.q.now ? GREEN : FADED)[i]}" opacity="${s.q.now ? 0.34 : 0.2}"/>`); }
  g.push(`<path d="${p.limbs.map((l) => `M${line(sides(l, -1, 1, 0.7))}Z`).join('')}" fill="${INK}"/><path d="${p.limbs.map((l) => `M${line(sides(l))}Z`).join('')}" fill="#94683e"/>`);
  for (const s of p.spots) {
    const R = dice(`${s.q.id}^`), leaf: string[] = [], col = s.q.now ? GREEN : FADED;
    twigsOf(s).forEach((t) => { for (let i = 0; i < (s.q.now ? 4 : 2); i++) { const d = 7 + i * 3.4 * t.l, a = t.a + (R() - 0.5) * 0.7, x = s.x + Math.cos(a) * d * 1.15, y = s.y + Math.sin(a) * d; leaf.push(`<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="2.6" ry="1.3" fill="${col[(R() * 5) | 0]}" transform="rotate(${Math.round((a * 180) / Math.PI + (R() - 0.5) * 90)} ${n1(x)} ${n1(y)})"/>`); } });
    for (let i = 0; i < Math.min(9, Math.ceil(daysOf(s.q) / 2)); i++) { const a = -Math.PI * (0.02 + R() * 0.96), d = 8 + R() * 8; leaf.push(`<circle cx="${n1(s.x + Math.cos(a) * d * 1.15)}" cy="${n1(s.y + Math.sin(a) * d)}" r="1.8" fill="${s.q.flower.col}" stroke="${INK}" stroke-width=".35" stroke-opacity=".6"/>`); }
    g.push(leaf.join(''), `<ellipse cx="${n1(s.x)}" cy="${n1(s.y)}" rx="6" ry="5" fill="#f7eed8" stroke="${s.q.now ? '#c98a1c' : INK}" stroke-width="${s.q.now ? 1.5 : 0.8}"/><circle cx="${n1(s.x)}" cy="${n1(s.y)}" r="2.3" fill="${s.q.dot}" stroke="${INK}" stroke-width=".5"/>`);
  }
  return `<svg viewBox="0 0 ${n1(p.W)} ${n1(p.H)}" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${g.join('')}</svg>`;
}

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
  const tuft = (x: number, y: number, s: number) => { for (const k of [-1, -0.4, 0.3, 1]) pen([[x + k * 1.8 * s, y], [x + k * 2.6 * s, y - 4 * s], [x + k * 4.2 * s + J(1), y - (9 - Math.abs(k) * 3) * s]], 0.8, 0.62, '#4d5a28'); };
  return { J, path, ring, wash, pen, leaf, bloom, twig, tuft };
};

/** the big drawing, all but the portraits */
function paint(g: G, p: Plan) {
  const R = dice('paper'), b = brush(g, R), mids = p.limbs.filter((l) => l.root).map((l) => l.pts[0][0]);
  // the ground, and the green behind it all
  const x0 = Math.min(p.W * 0.5, ...mids) - 130, x1 = Math.max(p.W * 0.5, ...mids) + 130;
  b.wash((x0 + x1) / 2, p.floor + 13, (x1 - x0) / 2, 17, '#a9ae62', 0.5, 0.07); b.wash((x0 + x1) / 2 + 20, p.floor + 17, (x1 - x0) / 2.8, 9, '#8f7a4a', 0.3, 0.1);
  for (const s of p.spots) { const Q = dice(`${s.q.id}~`), c = s.q.now ? ['#b9cb79', '#9db95f', '#cdd28a'] : s.live ? ['#d3d3a0', '#cbc894'] : ['#ddd0a8', '#d8cba6']; c.forEach((col, i) => b.wash(s.x + (Q() - 0.5) * 46, s.y - 14 + (Q() - 0.5) * 40, 62 + Q() * 26, 50 + Q() * 22, col, s.q.now ? 0.5 : 0.36)); }
  for (let i = 0; i < 26; i++) { const s = p.spots[(R() * p.spots.length) | 0]; if (!s) break; g.globalAlpha = 0.35; g.fillStyle = s.q.now ? '#8ea64d' : '#b8a878'; g.beginPath(); g.arc(s.x + b.J(105), s.y - 16 + b.J(86), 0.7 + R() * 1.7, 0, TAU); g.fill(); }
  g.globalAlpha = 1;
  // the wood: ink first, then the paint over the middle, so where 2 boughs meet there's no line across
  for (const l of p.limbs) { g.fillStyle = INK; b.path(sides(l, -1, 1, 1 + l.w0 * 0.012), true); g.fill(); }
  for (const l of p.limbs) if (l.root) for (const k of [-1, -0.45, 0.5, 1]) { const [x, y] = l.pts[0], L = l.w0 * (0.8 + R() * 0.5); b.pen(bez([x + k * l.w0 * 0.7, y - 5], [x + k * (l.w0 * 0.8 + L * 0.3), y + 1], [x + k * (l.w0 * 0.8 + L * 0.6), y + 3], [x + k * (l.w0 * 0.8 + L), y + 5 + R() * 5], 10), 1.6, 0.85); }
  for (const l of p.limbs) { g.fillStyle = l.to.live ? '#b98f5d' : '#b5a081'; b.path(sides(l), true); g.fill(); }
  g.globalCompositeOperation = 'multiply';
  for (const l of p.limbs) for (const [f0, f1, a] of [[-0.35, 1, 0.3], [0.2, 1, 0.34], [0.62, 1, 0.34]] as const) { g.globalAlpha = a; g.fillStyle = l.to.live ? '#8a5a34' : '#83705a'; b.path(sides(l, f0, f1), true); g.fill(); }
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  // bark: short lines the way it grew
  for (const l of p.limbs) {
    const n = Math.round((l.w0 + l.w1) / 2.6) + 2;
    for (let i = 0; i < n * 2; i++) { const f = mix(-0.75, 0.92, R() ** 0.7), from = (R() * 18) | 0, len = 4 + ((R() * 7) | 0), side = sides(l, f, f).slice(0, l.pts.length).slice(from, from + len); if (side.length > 2) b.pen(side, 0.8, 0.3 + 0.35 * (f > 0 ? 1 : 0.4)); }
    // a knot, on the old wood
    if (l.w0 > 17) { const [x, y] = l.pts[l.root ? 11 : 9]; b.pen(b.ring(x - l.w0 * 0.08, y, l.w0 * 0.15, l.w0 * 0.2, 0.14, 16), 1.1, 0.75); b.pen(b.ring(x - l.w0 * 0.08, y, l.w0 * 0.07, l.w0 * 0.1, 0.2, 10), 0.9, 0.7); }
  }
  // a few twigs off the boughs themselves
  for (const l of p.limbs) { const Q = dice(`${l.to.q.id}-`), n = l.root ? 1 : 2; for (let i = 0; i < n; i++) { const k = 9 + ((Q() * 8) | 0), [x, y] = l.pts[k], side = (i + (Q() < 0.5 ? 1 : 0)) % 2 ? 1 : -1; b.twig(x + (side * l.w1) / 2.4, y, side > 0 ? -0.5 - Q() * 0.4 : Math.PI + 0.5 + Q() * 0.4, 24 + Q() * 14, side * -0.5, { from: 0.35, leaves: l.to.live ? 4 : 2, size: l.to.live ? 11 : 9, cols: l.to.live ? GREEN : FADED, al: l.to.live ? 0.92 : 0.75 }); } }
  // then hers: in full leaf if she reigns, thin if she's gone, and a blossom for every day
  for (const s of p.spots) {
    const Q = dice(`${s.q.id}^`), c = brush(g, Q), now = s.q.now, tw = twigsOf(s), lines = tw.map((t) => c.twig(s.x, s.y - 2, t.a, (now ? 86 : 74) * t.l, t.bend, { from: 0.5, leaves: now ? 6 : 3, size: now ? 16 : 12, cols: now ? GREEN : FADED, al: now ? 0.95 : 0.7 }));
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
  // the ground comes up over the feet of it, and grass over that
  for (const l of p.limbs) if (l.root) { const [x, y] = l.pts[0], w = l.w0 * 1.5; g.fillStyle = '#c3bb82'; g.globalAlpha = 1; b.path(b.ring(x, y + 5, w * 1.05, 8.5, 0.1), true); g.fill(); b.wash(x, y + 5, w * 1.25, 9, '#9aa158', 0.55, 0.1); for (let i = 0; i < 4 + w / 7; i++) b.tuft(x + b.J(w * 0.95), y + 3 + R() * 7, 0.75 + R() * 0.4); }
  if (!p.spots.length) { const q: P[] = [[p.W / 2, p.floor + 8], [p.W / 2 - 1, p.floor - 4], [p.W / 2 + 1, p.floor - 17]]; b.pen(q, 1.8, 0.9, '#5a6a28'); b.leaf(p.W / 2 + 1, p.floor - 16, -0.5, 17, GREEN[0]); b.leaf(p.W / 2 + 1, p.floor - 16, Math.PI + 0.45, 15, GREEN[1]); }
  for (let x = x0 + 14; x < x1 - 10; x += 13 + R() * 16) b.tuft(x, p.floor + 6 + R() * 12, 0.8 + R() * 0.5);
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

// ---- the page ----
const FRAMES = [
  { f: 'oak', r: 1.0158, hole: [18.94, 30.28, 62.11, 50.47] }, { f: 'oval', r: 1.0318, hole: [17.59, 29.3, 64.81, 52.55] },
  { f: 'pine', r: 0.9686, hole: [19.16, 29.56, 61.69, 51.89] }, { f: 'green', r: 0.868, hole: [21.28, 28.74, 57.43, 52.79] },
], ROSETTES = ['red', 'blue', 'gold', 'moss'];
const esc = (id: string) => id.replace(/["\\]/g, '\\$&');

export function createTree(root: HTMLElement, d: TreeDeps): Page {
  let all: TreeQueen[] = [], p: Plan | null = null, on = '', sig = '', seen: Set<string> | null = null, fresh = '', trip = 0;
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const of = (id: string) => all.find((q) => q.id === id);
  const context = (c: HTMLCanvasElement, w: number, h: number, k: number) => { c.width = Math.round(w * k); c.height = Math.round(h * k); c.style.width = `${w}px`; c.style.height = `${h}px`; const g = c.getContext('2d'); g?.setTransform(k, 0, 0, k, 0, 0); return g; };
  const sharp = () => Math.min(2, window.devicePixelRatio || 1);

  /** her in an oval, as she is on the tree. The name's under it in type */
  const oval = (c: HTMLCanvasElement, q: TreeQueen) => {
    const w = 88, h = 74, g = context(c, w, h, 2);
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
  const study = (c: HTMLCanvasElement, q: TreeQueen, w: number, h: number, size: number, garland: boolean) => {
    const g = context(c, w, h, 2);
    if (!g) return;
    const go = (pic: HTMLCanvasElement | null) => {
      const b = brush(g, dice(`${q.id}s`)), cols = q.now ? GREEN : FADED, x = w / 2, y = h / 2;
      g.clearRect(0, 0, w, h);
      b.wash(x - size * 0.1, y, size * 0.52, h * 0.36, q.flower.col, 0.34, 0.16); b.wash(x + size * 0.16, y + h * 0.1, size * 0.42, h * 0.26, q.now ? '#b9cb79' : '#d8cba6', 0.5, 0.16);
      if (garland) for (const s of [-1, 1]) for (const [a, l, o] of [[-0.55, 0.42, 0], [-1.05, 0.56, 5], [-0.16, 0.34, 9]] as const) {
        const L = Math.min(w * 0.42, h * 1.3) * l * 1.5, X = x + s * (w / 2 - 14 - o), line = b.twig(X, h - 8 - o, s > 0 ? Math.PI - a - (a === -0.16 ? 0 : 0) : a, L, s * 0.5, { from: 0.15, leaves: 8, size: 15, cols, al: q.now ? 0.95 : 0.8 });
        for (const k of [12, 7]) b.bloom(line[k][0], line[k][1], 8.5, q.flower.col, q.now ? 1 : 0.85);
      }
      b.wash(x + 4, y + size * 0.28, size * 0.36, 6, '#8f7a5a', 0.4, 0.05);
      if (pic) g.drawImage(pic, x - size / 2, y - size * 0.33, size, size * 0.66);
    };
    go(null);
    if (q.face) void sketch(q.face, size > 160 ? 512 : 256).then((pic) => pic && go(pic));
  };

  const herName = (q: TreeQueen) => `<span class="tr-name">${q.n}</span>`;
  const frames = () => {
    const up = all.filter((q) => q.hung); let last = -1;
    $('[data-hung]').innerHTML = up.length ? up.map((q) => { const R = dice(q.id); let k = (R() * 4) | 0; if (k === last) k = (k + 1) % 4; last = k; const f = FRAMES[k], [l, t, w, h] = f.hole, tip = (R() < 0.5 ? -1 : 1) * (0.7 + R() * 1.6);
      return `<button type="button" class="tr-pic is-${f.f}" data-pic="${q.id}" aria-label="Queen ${q.n}'s picture" style="--r:${f.r};--tip:${tip.toFixed(2)}deg"><span class="tr-in" style="left:${l}%;top:${t}%;width:${w}%;height:${h}%"><canvas aria-hidden="true"></canvas></span><img src="${DIR}${f.f}.webp" alt="" draggable="false"><b>${q.n}</b></button>`; }).join('')
      : `<div class="tr-pic is-bare" style="--r:${FRAMES[2].r};--tip:-1.6deg"><span class="tr-in" style="left:19.16%;top:29.56%;width:61.69%;height:51.89%"><span>${all.length ? 'Tap a queen to hang her picture here.' : 'Room for a favourite.'}</span></span><img src="${DIR}pine.webp" alt="" draggable="false"></div>`;
    $('[data-hung]').querySelectorAll<HTMLElement>('[data-pic]').forEach((b) => { const q = of(b.dataset.pic!)!, c = b.querySelector('canvas')!; study(c, q, 132, 116, 112, false); c.style.width = c.style.height = ''; });
  };

  const wall = () => $('[data-wall]');
  const goTo = (x: number, y: number, ms: number) => {
    const w = wall(), x0 = w.scrollLeft, y0 = w.scrollTop, t = ++trip;
    x = clamp(x, 0, Math.max(0, w.scrollWidth - w.clientWidth)); y = clamp(y, 0, Math.max(0, w.scrollHeight - w.clientHeight));
    if (d.still || !ms || !w.clientWidth) { w.scrollLeft = x; w.scrollTop = y; return; }
    const t0 = performance.now(), go = () => { if (t !== trip) return; const k = clamp((performance.now() - t0) / ms, 0, 1), e = k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2; w.scrollLeft = mix(x0, x, e); w.scrollTop = mix(y0, y, e); if (k < 1) requestAnimationFrame(go); };
    requestAnimationFrame(go);
  };
  /** the middle of a thing on the wall. Not from its box on screen: the page may still be growing in */
  const where = (el: HTMLElement) => { let x = el.offsetWidth / 2, y = el.offsetHeight / 2; if (el.matches('.tr-q')) x = y = 0; for (let e: HTMLElement | null = el; e && e !== wall(); e = e.offsetParent as HTMLElement | null) { x += e.offsetLeft; y += e.offsetTop; } return { x, y }; };
  /** with the card up on a wide screen, the middle of what's left */
  const spare = () => (on && wall().clientWidth >= 900 ? (wall().clientWidth - 470) / 2 : wall().clientWidth / 2);
  const show = (el: HTMLElement | null, ms = 420) => { if (!el || !wall().clientWidth) return; const at = where(el), h = wall().clientHeight, row = el.matches('.tr-pic, .tr-win') && !root.querySelector('.is-wide') ? where(el.parentElement!).x : at.x; goTo(row - spare(), at.y - Math.max(h * 0.45, el.offsetHeight / 2 + 74), ms); };
  const spotEl = (id: string) => root.querySelector<HTMLElement>(`[data-queen="${esc(id)}"]`);
  /** where you come in: whoever reigns, the furthest up */
  const first = () => p?.spots.filter((s) => s.q.now).sort((a, b) => a.y - b.y)[0] ?? p?.spots[p.spots.length - 1];

  const draw = () => {
    all = d.queens();
    const vw = root.clientWidth || 390, vh = root.clientHeight || 650, wide = vw >= 900;
    p = plan(all, { u: wide ? 124 : 102, v: wide ? 144 : 138, stem: 128 + Math.min(60, all.length * 4), thick: 1, w: wide ? 560 : vw - 34, h: wide ? vh - 110 : all.length ? Math.min(vh - 120, 560) : 330, foot: 124, top: 104, side: wide ? 104 : 84 });
    const { W, H, floor, spots } = p, start = first(), one = Math.min(vw, 460), room = Math.max(0, W + 34 - vw);
    // on a phone the pictures hang over whoever reigns, and the records under the oldest trunk, so neither's off to one side
    const over = clamp((start?.x ?? W / 2) + 17 - vw / 2, 0, room), under = clamp((spots[0]?.x ?? W / 2) + 17 - vw / 2, 0, room);
    root.innerHTML = `<div class="tr-wall" data-long data-wall><div class="tr-world${wide ? ' is-wide' : ''}" style="--w:${W}px;--h:${H}px;--vw:${vw}px;--one:${one}px;--over:${over}px;--under:${under}px">
      <div class="tr-hung" data-hung></div>
      <div class="tr-sheet" data-sheet role="group" aria-label="The family tree"><canvas data-big aria-hidden="true"></canvas>
        ${spots.map((s) => `<button type="button" class="tr-q${s.q.now ? ' is-now' : ''}" data-queen="${s.q.id}" aria-label="Queen ${s.q.n}${s.q.now ? ', reigning now' : ''}${s.mum ? `, daughter of Queen ${s.mum.q.n}` : ''}" style="left:${s.x.toFixed(1)}px;top:${s.y.toFixed(1)}px"><canvas aria-hidden="true"></canvas>${herName(s.q)}</button>`).join('')}
        ${all.length ? `<p class="tr-total" style="left:${clamp(spots[0].x, one / 2 - 17, W - one / 2 + 17)}px;top:${floor + 40}px">${d.totals()}</p>` : `<p class="tr-none" style="top:${floor - 150}px">No queens yet. Start day 1.</p>`}
        <i class="tr-pin"></i><i class="tr-pin"></i><i class="tr-pin"></i><i class="tr-pin"></i></div>
      <div class="tr-wins">${d.records().map((r, i) => `<button type="button" class="tr-win" data-win="${r.id}" style="--tip:${[-1.4, 1.1, 0.8, -0.9][i % 4]}deg"><img src="${DIR}${ROSETTES[i % 4]}.webp" alt="" draggable="false"><span>${r.name}<b>${r.say}</b>${of(r.id) ? `Queen ${of(r.id)!.n}` : ''}</span></button>`).join('')}</div>
    </div></div><article class="tr-card" data-card tabindex="-1" hidden></article>`;
    const big = $<HTMLCanvasElement>('[data-big]'), k = Math.min(sharp(), Math.sqrt(9e6 / (W * H))), g = context(big, W, H, k);
    if (g) paint(g, p);
    spots.forEach((s) => oval(spotEl(s.q.id)!.querySelector('canvas')!, s.q));
    frames(); wire();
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
    el.querySelectorAll<HTMLElement>('[data-kin]').forEach((b) => { oval(b.querySelector('canvas')!, of(b.dataset.kin!)!); b.addEventListener('click', () => card(b.dataset.kin!)); });
    const hang = $('[data-hang]'), say = () => { hang.textContent = of(id)!.hung ? 'Take her picture down' : 'Hang her picture up'; };
    say();
    hang.addEventListener('click', () => { const up = !of(id)!.hung; d.hang(id, up); all = d.queens(); fresh = up ? id : ''; say(); frames(); wirePics(); });
    root.querySelectorAll('.tr-q.is-on').forEach((x) => x.classList.remove('is-on'));
    const at = spotEl(id); at?.classList.add('is-on');
    show(at);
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
  };

  let dragged = false;
  const wirePics = () => root.querySelectorAll<HTMLElement>('[data-pic]').forEach((b) => b.addEventListener('click', () => { if (!dragged) card(b.dataset.pic!, b.dataset.pic!); }));
  const wire = () => {
    root.querySelectorAll<HTMLElement>('[data-queen], [data-win]').forEach((b) => b.addEventListener('click', () => { if (!dragged) card(b.dataset.queen ?? b.dataset.win!); }));
    root.querySelectorAll<HTMLElement>('[data-queen], [data-win]').forEach((b) => b.addEventListener('focus', () => { if (b.matches(':focus-visible')) show(b, 260); }));
    wirePics();
    // a finger scrolls the wall as it would anything, and the mouse drags it
    const w = wall(); let from: { x: number; y: number; l: number; t: number; id: number } | null = null;
    w.addEventListener('pointerdown', (e) => { trip++; dragged = false; if (e.pointerType === 'mouse' && e.button === 0) from = { x: e.clientX, y: e.clientY, l: w.scrollLeft, t: w.scrollTop, id: e.pointerId }; });
    w.addEventListener('wheel', () => { trip++; }, { passive: true });
    w.addEventListener('pointermove', (e) => { if (!from) return; const dx = e.clientX - from.x, dy = e.clientY - from.y; if (!dragged && Math.hypot(dx, dy) < 6) return; if (!dragged) { dragged = true; w.setPointerCapture?.(from.id); w.classList.add('is-drag'); } w.scrollLeft = from.l - dx; w.scrollTop = from.t - dy; });
    const up = () => { from = null; w.classList.remove('is-drag'); setTimeout(() => { dragged = false; }); }; // after the click that a drag ends in
    w.addEventListener('pointerup', up); w.addEventListener('pointercancel', up);
    w.addEventListener('click', () => { if (on && !dragged) shut(); }, true);
  };
  for (const e of ['click', 'pointerdown', 'wheel'] as const) root.addEventListener(e, (x) => x.stopPropagation(), { passive: true });
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => { if (root.clientWidth && sig && sig !== `${root.clientWidth}x${root.clientHeight}`) { const at = on; draw(); land(0); if (at) card(at); } }).observe(root);

  /** to whoever reigns now */
  const land = (ms: number) => {
    const s = first(), at = s && where(spotEl(s.q.id)!), top = $('[data-sheet]').offsetTop - 128;
    if (!at) { goTo(0, top, 0); return; }
    // near enough to the top of the sheet, the foot of the pictures shows too, so you know they're there
    const y = at.y - wall().clientHeight * 0.45; goTo(at.x - spare(), Math.abs(y - top) < 150 ? top : y, ms);
  };
  /** the first time in, the whole tree comes up out of the ground. After that only whoever's new does */
  const grow = () => {
    const is = new Set(all.map((q) => q.id)), was = seen; seen = is;
    const news = was ? all.filter((q) => !was.has(q.id)) : all;
    if (d.still || !p || !wall().clientWidth || !news.length) { land(0); return; }
    const pop = (id: string, delay: number) => spotEl(id)?.animate([{ transform: 'translate(-50%,-50%) scale(0)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.08)', opacity: 1, offset: 0.7 }, { transform: 'translate(-50%,-50%) scale(1)' }], { duration: 380, delay, fill: 'backwards', easing: 'ease-out' });
    if (was) { land(0); news.forEach((q, i) => pop(q.id, 350 + i * Math.min(120, 900 / news.length))); return; }
    const x = p.spots[0].x, y = p.floor, far = Math.hypot(Math.max(x, p.W - x), y) + 20, ms = 1500;
    wall().scrollTop = 1e6; wall().scrollLeft = where(spotEl(p.spots[0].q.id)!).x - wall().clientWidth / 2;
    $('[data-big]').animate([{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${far}px at ${x}px ${y}px)` }], { duration: ms, easing: 'linear', fill: 'backwards' });
    p.spots.forEach((s) => pop(s.q.id, (Math.hypot(s.x - x, s.y - y) / far) * ms - 60));
    land(ms);
  };
  /** the nearest one that way from where you are */
  const along = (dx: number, dy: number) => {
    const el = document.activeElement as HTMLElement | null, here = p?.spots.find((s) => s.q.id === el?.dataset?.queen);
    if (!p?.spots.length) return;
    const to = here ? p.spots.filter((s) => s !== here).map((s) => { const x = s.x - here.x, y = s.y - here.y, fwd = x * dx + y * dy, off = Math.abs(x * dy - y * dx); return { s, k: fwd > 12 ? fwd + off * 2.2 : 1e9 }; }).sort((a, b) => a.k - b.k).find((o) => o.k < 1e9)?.s : first();
    if (to) { const b = spotEl(to.q.id); b?.focus({ preventScroll: true }); show(b, 260); }
  };

  return {
    open(at = '') { trip++; on = ''; fresh = ''; root.classList.remove('is-close'); draw(); if (at && of(at)) { seen = new Set(all.map((q) => q.id)); show(spotEl(at), 0); card(at); } else grow(); },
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
  };
}
