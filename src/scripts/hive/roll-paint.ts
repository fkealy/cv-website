// What's on the queens' roll, in ink and watercolour: the tree, the pictures and
// the rosettes, laid out by roll-plan.ts. It's painted a stretch at a time
// (`paintRoll`), and a stretch always comes out the same whatever's round it:
// each thing has dice of its own, so it can be cut anywhere and still join up.
// The frames, rosettes, cards, slips and paper are renders (models/tree.py).
import { handLong, write } from './hand';
import type { TreeQueen } from './pages';
import { FRAMES, clamp, dice, mix, shown, type Limb, type P, type Pic, type Roll, type Rosette, type Spot } from './roll-plan';

const DIR = '/assets/hive/tree/', INK = '#2c2420', PAPER = '#f4e9cf', TAU = Math.PI * 2;
const GREEN = ['#7f9a3f', '#93a94c', '#66883c', '#a7b45c', '#74903a'], FADED = ['#b3a878', '#a59f72', '#bfa671', '#9a9a74', '#b8aa86'];
const ROSETTES = ['red', 'blue', 'gold', 'moss'];

// From across the shed they're kept off the graphics chip: there each would be a layer of its own for the phone to carry as you scroll
export const context = (c: HTMLCanvasElement, w: number, h: number, k: number, slow = false) => { c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); c.style.width = `${w}px`; c.style.height = `${h}px`; const g = c.getContext('2d', { willReadFrequently: slow }); if (g) { g.setTransform(k, 0, 0, k, 0, 0); g.imageSmoothingQuality = 'high'; } return g; };

/** the renders, fetched once. Null until it's here */
const got = new Map<string, HTMLImageElement | null>(), coming = new Map<string, Promise<unknown>>();
export const picture = (name: string): HTMLImageElement | null => got.get(name) ?? null;
export const fetchPicture = (name: string) => coming.get(name) ?? (() => {
  const p = new Promise<void>((done) => { const im = new Image(); im.onload = () => { got.set(name, im); done(); }; im.onerror = () => { got.set(name, null); done(); }; im.src = `${DIR}${name}.webp`; });
  coming.set(name, p); return p;
})();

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
  const R = dice(`${s.q.id}*`), n = s.hang.length ? (s.q.now ? 6 : 4) : s.q.now ? 9 : 7, out: { a: number; l: number; bend: number }[] = [];
  for (let i = 0; i < n; i++) {
    const a = s.hang.length ? (n === 6 ? [-186, -164, -140, -42, -18, 6] : [-174, -148, -32, -6])[i] : mix(-192, 12, i / (n - 1));
    // they hang
    out.push({ a: ((-a + (R() - 0.5) * 16) * Math.PI) / 180, l: (s.q.now ? 1 : 0.86) * (0.86 + R() * 0.3), bend: (R() - 0.5) * 0.7 });
  }
  return out;
};
export const daysOf = (q: TreeQueen) => clamp(Math.round(q.days ?? 0), 0, 40);

/** her picture as if it had been drawn: thinner paint in a few tones, ink where the edges are, and hatching in the dark. The dot keeps its colour */
const drawn = new Map<string, Promise<HTMLCanvasElement | null>>(), done1 = new Map<string, HTMLCanvasElement | null>();
export function sketch(face: string, W: number): Promise<HTMLCanvasElement | null> {
  const key = `${W}${face}`;
  let p = drawn.get(key);
  if (!p) { drawn.set(key, (p = new Promise((done) => {
    const im = new Image();
    im.onerror = () => done(null);
    im.onload = () => { try { done(ink(im, W)); } catch { done(null); } };
    im.src = face;
  }))); void p.then((c) => done1.set(key, c)); }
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


/** her in an oval, as she is on the tree. x, y: the middle of it. pic: her picture, or null until it's drawn */
const medal = (g: G, q: TreeQueen, x: number, y: number, pic: HTMLCanvasElement | null) => {
  const b = brush(g, dice(`${q.id}o`)), a = 39, z = 30, edge = b.ring(x, y, a, z, 0.018, 60);
  g.fillStyle = '#f8f0dc'; b.path(edge, true); g.fill();
  g.save(); b.path(edge, true); g.clip(); b.wash(x + 5, y + 4, a * 0.86, z * 0.8, q.flower.col, q.now ? 0.5 : 0.32); b.wash(x + 10, y + 14, a * 0.7, z * 0.4, '#b99a63', 0.3); g.restore();
  if (pic) g.drawImage(pic, x - 32, y - 21, 64, 42.2);
  const shut = (r: P[]) => [...r, r[0], r[1]];
  if (!q.now) { b.pen(shut(edge), 1.7, 0.9); b.pen(shut(b.ring(x, y, a - 3, z - 3, 0.02, 60)), 0.7, 0.6); return; }
  b.pen(shut(edge), 5, 1, '#d29a2e'); b.pen(shut(b.ring(x, y, a + 2.4, z + 2.4, 0.016, 60)), 1.2, 0.9); b.pen(shut(b.ring(x, y, a - 2.6, z - 2.6, 0.016, 60)), 0.9, 0.8);
  const C: P[] = [[-11, 0], [-13, -9.5], [-6, -4.4], [0, -11.5], [6, -4.4], [13, -9.5], [11, 0]].map(([m, n]) => [x + m, y - 29 + n] as P); g.fillStyle = '#eab43c'; b.path(C, true); g.fill();
  const line: P[] = []; [...C, C[0]].forEach((o, i, r) => { if (i) line.push([(o[0] + r[i - 1][0]) / 2, (o[1] + r[i - 1][1]) / 2]); line.push(o); }); b.pen(line, 1.3, 0.95);
};
/** a bigger drawing of her, with her flower round it. x, y: the middle */
const portrait = (g: G, q: TreeQueen, x: number, y: number, w: number, h: number, size: number, garland: boolean, pic: HTMLCanvasElement | null) => {
  const b = brush(g, dice(`${q.id}s`)), cols = q.now ? GREEN : FADED;
  b.wash(x - size * 0.1, y, size * 0.52, h * 0.36, q.flower.col, 0.34, 0.16); b.wash(x + size * 0.16, y + h * 0.1, size * 0.42, h * 0.26, q.now ? '#b9cb79' : '#d8cba6', 0.5, 0.16);
  if (garland) for (const s of [-1, 1]) for (const [a, l, o] of [[-0.55, 0.42, 0], [-1.05, 0.56, 5], [-0.16, 0.34, 9]] as const) {
    const L = Math.min(w * 0.42, h * 1.3) * l * 1.5, X = x + s * (w / 2 - 14 - o), line = b.twig(X, y + h / 2 - 8 - o, s > 0 ? Math.PI - a : a, L, s * 0.5, { from: 0.15, leaves: 8, size: 15, cols, al: q.now ? 0.95 : 0.8 });
    for (const n of [12, 7]) b.bloom(line[n][0], line[n][1], 8.5, q.flower.col, q.now ? 1 : 0.85);
  }
  b.wash(x + 4, y + size * 0.28, size * 0.36, 6, '#8f7a5a', 0.4, 0.05);
  if (pic) g.drawImage(pic, x - size / 2, y - size * 0.33, size, size * 0.66);
};
/** either of them on a canvas of its own, for her card. k: how sharp */
const alone = (c: HTMLCanvasElement, w: number, h: number, k: number, q: TreeQueen, size: number, go: (g: G, pic: HTMLCanvasElement | null) => void) => {
  const g = context(c, w, h, k);
  if (!g) return;
  go(g, null);
  if (q.face) void sketch(q.face, size).then((pic) => { if (pic && c.isConnected) { g.clearRect(0, 0, w, h); go(g, pic); } });
};
export const medalOn = (c: HTMLCanvasElement, q: TreeQueen, k: number) => alone(c, 88, 74, k, q, 256, (g, pic) => medal(g, q, 44, 41, pic));
export const portraitOn = (c: HTMLCanvasElement, q: TreeQueen, w: number, h: number, size: number, k = 2) => alone(c, w, h, k, q, 512, (g, pic) => portrait(g, q, w / 2, h / 2, w, h, size, true, pic));

/** Words in the beekeeper's hand, a word at a time, so no 2 are quite level. The letters have no commas or colons, so those are 2
 *  flicks of the pen. Anything else there's no letter for comes out in type. turn: where the line turns */
function measure(text: string, size: number, turn = 1e9) {
  const gap = size * 0.24, long = (w: string) => { const bits = w.split(/([,:])/).filter(Boolean).map((b) => (b === ',' ? size * 0.17 : b === ':' ? size * 0.22 : handLong(b, size))); return bits.includes(0) ? 0 : bits.reduce((a, b) => a + b, 0); };
  const words = text.split(' ').filter(Boolean), real = words.map(long), typed = real.includes(0), all = typed ? words.map((w) => w.length * size * 0.44) : real, whole = all.reduce((a, b) => a + b + gap, 0), lines: { w: string[]; l: number }[] = [];
  // a long sentence comes out in lines about as long as each other, never with 1 word left over
  const even = whole > turn * 1.6 ? (whole / Math.ceil(whole / turn)) * 1.08 : turn;
  for (const [i, w] of words.entries()) { const l = all[i], at = lines[lines.length - 1]; if (at && at.l + gap + l <= even) { at.w.push(w); at.l += gap + l; } else lines.push({ w: [w], l }); }
  return { lines, typed, gap, w: Math.max(0, ...lines.map((l) => l.l)), h: size * 0.92 * lines.length };
}
type Hand = { turn?: number; /** the colour of the paper it's on, stuck down over the paint */ slip?: string; /** x is the middle and not the left */ mid?: boolean };
/** y: the top of it. Gives back where the bottom is */
function hand(g: G, text: string, x: number, y: number, size: number, o: Hand = {}) {
  const m = measure(text, size, o.turn), R = dice(`${text}n`), b = brush(g, R), lead = size * 0.92, pad = o.slip ? size * 0.36 : 0;
  const W = m.w + pad * 2, H = m.h + size * 0.18 + (o.slip ? size * 0.2 : 0), left = o.mid ? x - W / 2 : x;
  if (o.slip) {
    const q: P[] = ([[0, 1], [W * 0.34, 0], [W * 0.7, 0.8], [W, -0.4], [W - 0.6, H * 0.5], [W + 0.6, H - 2], [W * 0.6, H - 1], [W * 0.28, H - 1.8], [0.4, H - 0.8], [0.8, H * 0.5]] as P[]).map(([a, c]) => [left + a + b.J(0.7), y + c + b.J(0.6)]);
    // its shadow's 2 thin shapes, not a blur: there's 1 of these for every queen
    g.fillStyle = 'rgba(58,32,10,.16)'; for (const n of [1, 2]) { b.path(q.map(([a, c]) => [a + 0.7 * n, c + 1.1 * n]), true); g.fill(); }
    g.fillStyle = o.slip; b.path(q, true); g.fill();
    const shade = g.createLinearGradient(left, y, left + W * 0.3, y + H); shade.addColorStop(0, 'rgba(255,255,255,.4)'); shade.addColorStop(0.5, 'rgba(255,255,255,0)'); shade.addColorStop(1, 'rgba(120,80,30,.16)'); g.fillStyle = shade; b.path(q, true); g.fill();
  }
  m.lines.forEach((l, i) => {
    let at = o.mid ? x - l.l / 2 : left + pad; const base = y + lead * i + size * 0.74 + (o.slip ? size * 0.06 : 0);
    if (m.typed) { g.fillStyle = INK; g.font = `600 ${size * 0.78}px Archivo, sans-serif`; g.textAlign = o.mid ? 'center' : 'left'; g.fillText(l.w.join(' '), o.mid ? x : left + pad, base, l.l); return; }
    for (const w of l.w) {
      for (const s of w.split(/([,:])/).filter(Boolean)) {
        if (s === ',' || s === ':') {
          g.strokeStyle = INK; g.lineCap = 'round'; g.lineWidth = size * (s === ':' ? 0.1 : 0.065); g.beginPath();
          if (s === ',') { g.moveTo(at + size * 0.08, base - size * 0.05); g.quadraticCurveTo(at + size * 0.1, base + size * 0.05, at + size * 0.02, base + size * 0.13); } else for (const c of [0.02, 0.24]) { g.moveTo(at + size * 0.12, base - size * c); g.lineTo(at + size * 0.125, base - size * (c + 0.01)); }
          g.stroke(); at += size * (s === ':' ? 0.22 : 0.17);
        } else { write(g, s, at, base + b.J(size * 0.02), size, R); at += handLong(s, size); }
      }
      at += m.gap;
    }
  });
  return y + H;
}

// ---- everything there is on it, each knowing how much of the paper it takes up ----
type Env = { g: G; pic: (face: string, size: number) => HTMLCanvasElement | null; img: (name: string) => HTMLImageElement | null };
export type Item = { a: number; b: number; pass: number; draw: (e: Env) => void; /** whose picture it is (`pic-` and her id) or whose oval (`her-`), so it can be left out while that's moving by itself */ who?: string };

const wood = (l: Limb, alive: boolean, pass: number): Item[] => {
  const xs = l.pts.map((p) => p[0]), a = Math.min(...xs) - l.w0, b = Math.max(...xs) + l.w0, it = (n: number, draw: Item['draw']): Item => ({ a, b, pass: pass + n / 10, draw });
  return [
    // ink first, then the paint over the middle, so where 2 boughs meet there's no line across
    it(0, ({ g }) => { g.fillStyle = INK; brush(g, dice('')).path(sides(l, -1, 1, 1 + l.w0 * 0.012), true); g.fill(); }),
    it(1, ({ g }) => { g.fillStyle = alive ? '#b98f5d' : '#b5a081'; brush(g, dice('')).path(sides(l), true); g.fill(); }),
    it(2, ({ g }) => { g.globalCompositeOperation = 'multiply'; const p = brush(g, dice('')); for (const [f0, f1, al] of [[-0.35, 1, 0.3], [0.2, 1, 0.34], [0.62, 1, 0.34]] as const) { g.globalAlpha = al; g.fillStyle = alive ? '#8a5a34' : '#83705a'; p.path(sides(l, f0, f1), true); g.fill(); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }),
  ];
};
/** bark: short lines the way it grew, and a knot on the old wood */
const bark = (g: G, l: Limb, name: string, n: number, knot: number) => {
  const R = dice(name), b = brush(g, R), long = l.pts.length - 9;
  for (let i = 0; i < n * 2; i++) { const f = mix(-0.75, 0.92, R() ** 0.7), from = (R() * long) | 0, len = 4 + ((R() * 7) | 0), side = sides(l, f, f).slice(0, l.pts.length).slice(from, from + len); if (side.length > 2) b.pen(side, 0.8, 0.3 + 0.35 * (f > 0 ? 1 : 0.4)); }
  if (knot) { const [x, y] = l.pts[knot]; b.pen(b.ring(x - l.w0 * 0.08, y, l.w0 * 0.15, l.w0 * 0.2, 0.14, 16), 1.1, 0.75); b.pen(b.ring(x - l.w0 * 0.08, y, l.w0 * 0.07, l.w0 * 0.1, 0.2, 10), 0.9, 0.7); }
};

function branch(r: Roll): Item[] {
  // the bough they all hang off: in from the left, thinning out to the right. A length at a time, so only what's near is painted
  const out: Item[] = [], n = r.spots.length, live = !n || r.spots.some((s) => s.live), bw = 26 + Math.min(16, n * 1.4), [x0, x1] = r.bough, long = x1 - x0, count = Math.max(20, Math.round(long / 22)), cols = live ? GREEN : FADED;
  const at = (i: number): P => { const x = mix(x0, x1, i / count); return [x, r.floor + Math.sin(x * 0.0068 + 1.2) * 8 * Math.min(1, (count - i) / 6) + Math.sin(x * 0.023) * 1.6]; }, thick = (i: number) => bw * mix(1.15, 0.22, (i / count) ** 1.3);
  for (let i = 0, k = 0; i < count; i += 16, k++) {
    // each length runs on a little under the next
    const to = Math.min(count, i + 17), part = { to: { live, q: { id: '' } }, w0: thick(i), w1: thick(to), root: false, shoot: false, pts: Array.from({ length: to - i + 1 }, (_, j) => at(i + j)) } as unknown as Limb, a = part.pts[0][0] - 40, b = part.pts[part.pts.length - 1][0] + 40;
    // but its shading doesn't, or it'd be twice as dark there
    const [ink, fill] = wood(part, live, 2), shade = wood({ ...part, w1: thick(Math.min(count, i + 16)), pts: part.pts.slice(0, Math.min(count, i + 16) - i + 1) }, live, 2)[2];
    out.push(ink, fill, shade, { a, b, pass: 3, draw: ({ g }) => bark(g, part, `bough${k}`, Math.round(part.w0 / 2.6 + 3), part.w0 > 17 && k % 2 === 0 && part.pts.length > 12 ? 9 : 0) });
    out.push({ a, b, pass: 1, draw: ({ g }) => brush(g, dice(`w${k}`)).wash((a + b) / 2, r.floor, (b - a) * 0.52, 30, '#b9c07c', 0.3, 0.09) });
  }
  const leaves = Math.max(3, Math.round(long / 62));
  for (let i = 0; i < leaves; i++) { const Q = dice(`leaves${i}`), t = ((i + 0.3 + Q() * 0.5) / leaves) * (count - 1), [x, y] = at(Math.round(t)), up = Q() < 0.62, w = thick(t) / 2; out.push({ a: x - 70, b: x + 70, pass: 4, draw: ({ g }) => { const R = dice(`leaf${i}`); brush(g, R).twig(x, y + (up ? -1 : 1) * w * 0.9, (up ? -1 : 1) * (0.5 + R() * 1.1), 26 + R() * 18, (up ? 1 : -1) * 0.5, { from: 0.3, leaves: 5, size: 13, cols, al: 0.92 }); } }); }
  const end = at(count); out.push({ a: end[0] - 10, b: end[0] + 60, pass: 4, draw: ({ g }) => { brush(g, dice('end')).twig(end[0], end[1], -0.1, 34, 0.3, { from: 0.2, leaves: 5, size: 13, cols, al: 0.92 }); } });
  // nobody yet: a bud where the first of them will be
  if (!n) { const x = r.stretches[0].w / 2, y = r.floor + 10; out.push({ a: x - 40, b: x + 40, pass: 4, draw: ({ g }) => { const b = brush(g, dice('bud')); b.pen([[x, y], [x - 1, y + 10], [x + 2, y + 24]], 1.8, 0.9, '#5a6a28'); b.leaf(x + 2, y + 23, 0.7, 17, GREEN[0]); b.leaf(x + 2, y + 23, Math.PI - 0.6, 15, GREEN[1]); } }); }
  return out;
}

function hers(s: Spot, l: Limb): Item[] {
  const { q } = s, now = q.now, box = { a: s.x - 130, b: s.x + 130 }, xs = l.pts.map((p) => p[0]), span = { a: Math.min(...xs) - 60, b: Math.max(...xs) + 60 };
  return [
    { ...box, pass: 1, draw: ({ g }) => {
      const Q = dice(`${q.id}~`), b = brush(g, Q), c = now ? ['#b9cb79', '#9db95f', '#cdd28a'] : s.live ? ['#d3d3a0', '#cbc894'] : ['#ddd0a8', '#d8cba6'];
      c.forEach((col) => b.wash(s.x + (Q() - 0.5) * 46, s.y + 14 + (Q() - 0.5) * 40, 62 + Q() * 26, 50 + Q() * 22, col, now ? 0.5 : 0.36));
      for (let i = 0; i < 4; i++) { g.globalAlpha = 0.35; g.fillStyle = now ? '#8ea64d' : '#b8a878'; g.beginPath(); g.arc(s.x + b.J(105), s.y + 16 + b.J(86), 0.7 + Q() * 1.7, 0, TAU); g.fill(); } g.globalAlpha = 1;
    } },
    // a shoot's wound over the bough, so it's painted after it
    ...wood(l, s.live, l.shoot ? 3.4 : 2),
    { ...span, pass: l.shoot ? 3.8 : 3, draw: ({ g }) => bark(g, l, `${q.id}b`, Math.round((l.w0 + l.w1) / 2.6 + 2), l.w0 > 17 && !l.shoot ? (l.root ? 11 : 9) : 0) },
    { ...span, pass: 4, draw: ({ g }) => {
      const Q = dice(`${q.id}-`), b = brush(g, Q), n = l.shoot ? Math.round(l.pts.length / 7) : l.root ? 1 : 2;
      for (let i = 0; i < n; i++) { const k = l.shoot ? 5 + i * 7 : 9 + ((Q() * 8) | 0), [x, y] = l.pts[Math.min(k, l.pts.length - 1)], side = (i + (Q() < 0.5 ? 1 : 0)) % 2 ? 1 : -1; b.twig(x + (side * l.w1) / 2.4, y, side > 0 ? 0.5 + Q() * 0.4 : Math.PI - 0.5 - Q() * 0.4, 24 + Q() * 14, side * 0.5, { from: 0.35, leaves: s.live ? 4 : 2, size: s.live ? 11 : 9, cols: s.live ? GREEN : FADED, al: s.live ? 0.92 : 0.75 }); }
    } },
    // in full leaf if she reigns, thin if she's gone, and a blossom for every day
    { ...box, pass: 5, draw: ({ g }) => {
      const Q = dice(`${q.id}^`), c = brush(g, Q), tw = twigsOf(s), lines = tw.map((t) => c.twig(s.x, s.y + 2, t.a, (now ? 86 : 74) * t.l, t.bend, { from: 0.5, leaves: now ? 6 : 3, size: now ? 16 : 12, cols: now ? GREEN : FADED, al: now ? 0.95 : 0.7 }));
      if (now) lines.forEach((p, i) => { const [x, y] = p[8]; c.twig(x, y, tw[i].a + (i % 2 ? 0.7 : -0.7), 26, 0.3, { from: 0.3, leaves: 3, size: 13, cols: GREEN, al: 0.95 }); });
      const at: P[] = [];
      for (let i = 0; i < daysOf(q); i++) {
        let best: P = lines[0][12], far = -1;
        // the spot on a twig with the most room round it
        for (let k = 0; k < 9; k++) { const p = lines[(Q() * lines.length) | 0], [x, y] = p[6 + ((Q() * 7) | 0)], c2: P = [x + (Q() - 0.5) * 12, y + (Q() - 0.5) * 12], d = Math.min(30, ...at.map((o) => Math.hypot(o[0] - c2[0], o[1] - c2[1]))); if (Math.hypot((c2[0] - s.x) / 48, (c2[1] - s.y) / 40) > 1 && d > far) { far = d; best = c2; } }
        at.push(best);
      }
      at.sort((a, z) => a[1] - z[1]).forEach(([x, y]) => c.bloom(x, y, (now ? 7.4 : 6.2) * (0.86 + Q() * 0.3), q.flower.col, now ? 1 : 0.82));
    } },
    { ...box, pass: 6, who: `her-${q.id}`, draw: (e) => {
      medal(e.g, q, s.x, s.y, q.face ? e.pic(q.face, 256) : null);
      const y = hand(e.g, q.n, s.x, s.y + 24, 23, { mid: true, slip: now ? '#efbf57' : '#f8f0dc' });
      // she's a way from her mother, so it says whose she is
      if (l.shoot && s.mum) hand(e.g, `${s.mum.q.n}'s`, s.x, y - 1, 17, { mid: true, slip: '#eadbb6' });
    } },
  ];
}
const plate = (r: Roll, name: string, x: number): Item => ({ a: x - 170, b: x + 170, pass: 7, draw: ({ g, img }) => {
  const size = 23, w = measure(name, size).w + 44, h = 36, im = img('plate');
  g.save(); g.translate(x, r.floor); g.rotate(-0.024); if (im) g.drawImage(im, -w / 2, -h / 2, w, h * 1.12); else { g.fillStyle = '#e2c791'; g.fillRect(-w / 2, -h / 2, w, h); } hand(g, name, 0, -h / 2 + 5, size, { mid: true }); g.restore();
} });
/** a frame on its nail, with her in it. bare: what's written there if nobody is */
export const drawPic = (e: Env, p: Pic, bare = '') => {
  const { g } = e, F = FRAMES[p.frame], im = e.img(F.f), [l, t, w, h] = F.hole, X = (l / 100) * p.w, Y = (t / 100) * p.h, W = (w / 100) * p.w, H = (h / 100) * p.h, k = p.w / 160;
  g.save(); g.translate(p.x + p.w / 2, p.y + p.h * 0.06); g.rotate((p.tip * Math.PI) / 180); g.translate(-p.w / 2, -p.h * 0.06);
  g.save(); g.beginPath(); if (F.f === 'oval') g.ellipse(X + W / 2, Y + H / 2, W / 2 + 1, H / 2 + 1, 0, 0, TAU); else g.rect(X - 1, Y - 1, W + 2, H + 2); g.clip(); g.fillStyle = '#f3e8cd'; g.fillRect(X - 1, Y - 1, W + 2, H + 2);
  const back = e.img('paper'); if (back) g.drawImage(back, 200, 200, 500, 500 * (H / W), X - 1, Y - 1, W + 2, H + 2);
  if (bare) hand(g, bare, X + W / 2, Y + H * 0.1, 17 * k * 0.8, { mid: true, turn: W * 0.9 }); else { const s = W / 132; g.translate(X + W / 2, Y + H / 2); g.scale(s, s); portrait(g, p.q, 0, 0, 132, H / s, 100, false, p.q.face ? e.pic(p.q.face, 512) : null); }
  g.restore();
  if (im) g.drawImage(im, 0, 0, p.w, p.h);
  if (!bare) { const size = clamp(17 * k, 15 * (p.w / Math.max(p.w, 100)), 34), m = measure(p.q.n, size), sw = Math.max(m.w + size * 1.6, p.w * 0.36), sh = size * 1.75, sl = e.img('slip'); g.translate(p.w / 2, p.h * 0.86); g.rotate(-0.014); if (sl) g.drawImage(sl, -sw / 2, 0, sw, sh); hand(g, p.q.n, 0, sh * 0.2, size, { mid: true }); }
  g.restore();
};
const rosette = (e: Env, r: Rosette) => {
  const { g } = e, i = r.n % 4, card = e.img(`card${(i % 2) + 1}`), rose = e.img(ROSETTES[i]);
  g.save(); g.translate(r.x, r.y); g.scale(r.k, r.k);
  g.save(); g.translate(84, 100); g.rotate(([-1.6, 1.3, 0.9, -1.1][i] * Math.PI) / 180); g.translate(-84, -100);
  if (card) g.drawImage(card, 2, 48, 164, 126);
  // set in the middle of what's left of the card, clear of the ribbon's tails
  const big = r.win.say.length > 6 ? 25 : 28, name = measure(r.win.name, 16.5, 84).h, who = r.q ? `Queen ${r.q.n}` : '', high = name + big * 1.06 + (who ? measure(who, 16.5, 84).h : 0);
  let y = 112 - high / 2; y = hand(g, r.win.name, 70, y, 16.5, { turn: 84 }) + 1; y = hand(g, r.win.say, 70, y, big) - 2; if (who) hand(g, who, 70, y, 16.5, { turn: 84 });
  g.restore();
  if (rose) { g.translate(38, 38); g.rotate(([3, -4, -2, 5][i] * Math.PI) / 180); g.drawImage(rose, -38, -40, 82, 114); }
  g.restore();
};
/** the next sheet's been pasted on over the last, with its name at the top */
const sheet = (r: Roll, x: number, name: string, w: number): Item[] => [
  { a: x - 30, b: x + 30, pass: 0.5, draw: ({ g }) => {
    const R = dice(name), edge: P[] = Array.from({ length: 25 }, (_, i) => [x + (R() - 0.5) * 1.6, (r.H * i) / 24]);
    const s = g.createLinearGradient(x - 16, 0, x, 0); s.addColorStop(0, 'rgba(60,34,10,0)'); s.addColorStop(0.6, 'rgba(60,34,10,.14)'); s.addColorStop(1, 'rgba(60,34,10,.5)'); g.fillStyle = s; g.beginPath(); g.moveTo(x - 16, 0); edge.forEach((p) => g.lineTo(...p)); g.lineTo(x - 16, r.H); g.fill();
    const t = g.createLinearGradient(x, 0, x + 24, 0); t.addColorStop(0, 'rgba(255,250,232,.75)'); t.addColorStop(0.12, 'rgba(255,250,232,.28)'); t.addColorStop(1, 'rgba(255,250,232,0)'); g.fillStyle = t; g.beginPath(); edge.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.lineTo(x + 24, r.H); g.lineTo(x + 24, 0); g.fill();
  } },
  { a: x, b: x + w, pass: 1.5, draw: ({ g }) => { const size = 30 * r.e, X = x + w / 2, W = measure(name, size).w, y = 13 * r.e, b = brush(g, dice(`${name}u`)); hand(g, name, X, y, size, { mid: true }); const u = y + size * 1.02; b.pen(Array.from({ length: 15 }, (_, i) => [X - W * 0.6 + (W * 1.2 * i) / 14, u + Math.sin(i * 0.7) * 0.9 * r.e] as P), 1.7 * r.e, 0.8); } },
];
export function itemsOf(r: Roll, words = true): Item[] {
  const out = branch(r);
  r.spots.forEach((s, i) => out.push(...hers(s, r.limbs[i])));
  r.kinds.forEach((k) => out.push(plate(r, k.name, k.x)));
  if (!r.spots.length && words) out.push({ a: 0, b: r.W, pass: 5, draw: ({ g }) => hand(g, 'No queens yet. Start day 1.', r.W / 2, r.H * 0.42, 27 * r.e, { mid: true, turn: r.W - 40 * r.e }) });
  for (const s of r.stretches) if (s.key !== 'tree') out.push(...sheet(r, s.x, s.key === 'pics' ? 'Pictures' : 'Rosettes', shown(r, s)));
  for (const p of r.pics) out.push({ a: p.x - 20, b: p.x + p.w + 20, pass: 5, who: `pic-${p.q.id}`, draw: (e) => drawPic(e, p) });
  if (r.bare) { const p = r.bare; out.push({ a: p.x - 20, b: p.x + p.w + 20, pass: 5, draw: (e) => drawPic(e, p, 'Tap a queen to hang her picture here.') }); }
  for (const w of r.wins) out.push({ a: w.x - 20, b: w.x + 190 * w.k, pass: 5, draw: (e) => rosette(e, w) });
  const last = r.stretches[r.stretches.length - 1];
  if (r.totals) out.push({ a: last.x, b: last.x + last.w, pass: 5, draw: ({ g }) => hand(g, r.totals, last.x + shown(r, last) / 2, r.H - 50 * r.e, 16 * r.e, { mid: true, turn: Math.min(last.w, r.see) - 44 * r.e }) });
  return out.sort((a, b) => a.pass - b.pass);
}
export const PICTURES = ['paper', 'plate', 'slip', 'card1', 'card2', ...ROSETTES, ...FRAMES.map((f) => f.f)];

/** The paper from x0 to x1, and everything on it. g's units are the roll's, with x0 at its left. Gives back what it's still waiting for, if
 *  anything: once that's come it wants painting again. but: what to leave out */
export function paintRoll(g: G, r: Roll, items: Item[], x0: number, x1: number, but?: Set<string>): Promise<unknown>[] {
  const wait: Promise<unknown>[] = [], img = (n: string) => { const im = picture(n); if (!im && !got.has(n)) wait.push(fetchPicture(n)); return im; };
  const pic = (face: string, size: number) => { const k = `${size}${face}`; if (!done1.has(k)) wait.push(sketch(face, size)); return done1.get(k) ?? null; };
  // the same bit of paper over and over, every other one turned round so they join
  const im = img('paper'), w = r.H * 0.6; g.fillStyle = '#ecdcb8'; g.fillRect(0, 0, x1 - x0, r.H);
  if (im) for (let i = Math.floor(x0 / w); i * w < x1; i++) { g.save(); g.translate(i * w - x0, 0); if (i & 1) { g.translate(w, 0); g.scale(-1, 1); } g.drawImage(im, 140, 0, 720, 1200, -0.4, 0, w + 0.8, r.H); g.restore(); }
  g.save(); g.translate(-x0, 0);
  for (const it of items) if (it.b > x0 && it.a < x1 && !(it.who && but?.has(it.who))) { g.save(); it.draw({ g, pic, img }); g.restore(); }
  // it's a sheet with a top and a bottom: a little darker where it's been handled
  const s = g.createLinearGradient(0, 0, 0, r.H); s.addColorStop(0, 'rgba(110,70,25,.26)'); s.addColorStop(0.025, 'rgba(110,70,25,0)'); s.addColorStop(0.96, 'rgba(110,70,25,0)'); s.addColorStop(1, 'rgba(110,70,25,.3)'); g.fillStyle = s; g.fillRect(x0, 0, x1 - x0, r.H);
  g.restore();
  return wait;
}
