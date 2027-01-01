// What's on the queens' roll, in ink and watercolour, laid out by roll-plan.ts, and
// the pictures that hang on the wall beside it (queens-wall.ts). The roll's painted
// a stretch at a time (`paintRoll`), and a stretch always comes out the same whatever's
// round it: each thing has dice of its own, so it can be cut anywhere and still join up.
// The frames, rosettes, slips and paper are renders (models/tree.py).
import { handLong, write } from './hand';
import type { TreeQueen } from './pages';
import { FRAMES, U, clamp, dice, mix, type P, type Pic, type Roll, type Spot, type Vine } from './roll-plan';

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


/** her in an oval, as she is on her daughters' cards. x, y: the middle of it. pic: her picture, or null until it's drawn */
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
export type Item = { a: number; b: number; pass: number; draw: (e: Env) => void };

/** a length of the vine, from a mother to her daughter. In leaf if it still goes somewhere */
const grown = (v: Vine): Item[] => {
  const xs = v.pts.map((p) => p[0]), ys = v.pts.map((p) => p[1]), box = { a: Math.min(...xs) - 30, b: Math.max(...xs) + 30 }, live = v.to.live, far = Math.hypot(xs[xs.length - 1] - xs[0], ys[ys.length - 1] - ys[0]);
  return [
    { ...box, pass: 2, draw: ({ g }) => { const b = brush(g, dice(`${v.to.q.id}v`)); b.pen(v.pts, live ? 4.6 : 2.6, 0.95, INK); b.pen(v.pts, live ? 2.9 : 1.3, 1, live ? '#9a7443' : '#b5a081'); } },
    { ...box, pass: 3, draw: ({ g }) => {
      const Q = dice(`${v.to.q.id}-`), b = brush(g, Q), n = Math.round(far / (live ? 24 : 44)), last = v.pts.length - 1;
      for (let i = 0; i < n; i++) {
        const k = clamp(Math.round(mix(0.2, 0.84, (i + 0.5) / n) * last), 1, last - 1), [x, y] = v.pts[k], [x1, y1] = v.pts[k + 1];
        b.leaf(x, y, Math.atan2(y1 - y, x1 - x) + (i % 2 ? 1 : -1) * (0.7 + Q() * 0.5), (live ? 13 : 9) * (0.85 + Q() * 0.35), (live ? GREEN : FADED)[(Q() * 5) | 0], live ? 0.95 : 0.75);
      }
    } },
  ];
};
/** her on the vine: her own flower, bigger the longer she reigned, and her name. What she looked like is on her card */
const hers = (s: Spot): Item[] => {
  const { q } = s, now = q.now, box = { a: s.x - 90, b: s.x + 90 }, r = (now ? 19 : 12) + Math.min(6, Math.sqrt(daysOf(q)) * 1.5);
  return [
    { ...box, pass: 1, draw: ({ g }) => brush(g, dice(`${q.id}~`)).wash(s.x, s.y + 6, now ? 62 : 46, now ? 42 : 30, now ? '#f0c860' : s.live ? '#cdd28a' : '#d8cba6', now ? 0.6 : 0.34) },
    { ...box, pass: 4, draw: ({ g }) => {
      const b = brush(g, dice(`${q.id}^`));
      for (const a of now ? [-2.5, -0.6, 0.55, 2.6] : [-2.6, -0.5]) b.leaf(s.x + Math.cos(a) * r * 0.6, s.y + Math.sin(a) * r * 0.5, a, r * 1.15, (s.live ? GREEN : FADED)[1], 0.95);
      b.bloom(s.x, s.y, r, q.flower.col, s.live ? 1 : 0.8);
    } },
    { ...box, pass: 6, draw: ({ g }) => {
      const most = 24, size = Math.min(most, (most * (U - 30)) / Math.max(1, measure(q.n, most).w));
      hand(g, q.n, s.x, s.y + r + 1, size, { mid: true, slip: now ? '#efbf57' : undefined });
      // there wasn't room for her next to her mother, so it says whose she is
      if (s.apart && s.mum) hand(g, `${s.mum.q.n}'s`, s.x, s.y - r - 24, 17, { mid: true, slip: '#eadbb6' });
    } },
  ];
};
const plate = (name: string, x: number, y: number): Item => ({ a: x - 170, b: x + 170, pass: 7, draw: ({ g, img }) => {
  const size = 19, w = measure(name, size).w + 36, h = 29, im = img('plate');
  g.save(); g.translate(x, y); g.rotate(-0.024); if (im) g.drawImage(im, -w / 2, -h / 2, w, h * 1.12); else { g.fillStyle = '#e2c791'; g.fillRect(-w / 2, -h / 2, w, h); } hand(g, name, 0, -h / 2 + 4, size, { mid: true }); g.restore();
} });
/** a frame on its nail, with her in it */
export const drawPic = (e: Env, p: Pic) => {
  const { g } = e, F = FRAMES[p.frame], im = e.img(F.f), [l, t, w, h] = F.hole, X = (l / 100) * p.w, Y = (t / 100) * p.h, W = (w / 100) * p.w, H = (h / 100) * p.h, k = p.w / 160;
  g.save(); g.translate(p.x + p.w / 2, p.y + p.h * 0.06); g.rotate((p.tip * Math.PI) / 180); g.translate(-p.w / 2, -p.h * 0.06);
  g.save(); g.beginPath(); if (F.f === 'oval') g.ellipse(X + W / 2, Y + H / 2, W / 2 + 1, H / 2 + 1, 0, 0, TAU); else g.rect(X - 1, Y - 1, W + 2, H + 2); g.clip(); g.fillStyle = '#f3e8cd'; g.fillRect(X - 1, Y - 1, W + 2, H + 2);
  const back = e.img('paper'); if (back) g.drawImage(back, 200, 200, 500, 500 * (H / W), X - 1, Y - 1, W + 2, H + 2);
  { const s = W / 132; g.translate(X + W / 2, Y + H / 2); g.scale(s, s); portrait(g, p.q, 0, 0, 132, H / s, 100, false, p.q.face ? e.pic(p.q.face, 512) : null); }
  g.restore();
  if (im) g.drawImage(im, 0, 0, p.w, p.h);
  { g.save(); const size = clamp(17 * k, 15 * (p.w / Math.max(p.w, 100)), 34), m = measure(p.q.n, size), sw = Math.max(m.w + size * 1.6, p.w * 0.36), sh = size * 1.75, sl = e.img('slip'); g.translate(p.w / 2, p.h * 0.86); g.rotate(-0.014); if (sl) g.drawImage(sl, -sw / 2, 0, sw, sh); hand(g, p.q.n, 0, sh * 0.2, size, { mid: true }); g.restore(); }
  // won, and pinned to the corner of the frame
  if (p.rose !== undefined) { const rose = e.img(ROSETTES[p.rose % 4]), rw = p.w * 0.3; if (rose) { g.translate(p.w * 0.84, p.h * 0.6); g.rotate(([3, -4, -2, 5][p.rose % 4] * Math.PI) / 180); g.drawImage(rose, -rw / 2, -rw * 0.5, rw, rw * 1.39); } }
  g.restore();
};
/** its name, at the top */
const title = (r: Roll, name: string): Item => ({ a: 0, b: r.see, pass: 1.5, draw: ({ g }) => { const size = 30 * r.e, X = Math.min(r.W, r.see) / 2, W = measure(name, size).w, y = 13 * r.e, b = brush(g, dice(`${name}u`)); hand(g, name, X, y, size, { mid: true }); const u = y + size * 1.02; b.pen(Array.from({ length: 15 }, (_, i) => [X - W * 0.6 + (W * 1.2 * i) / 14, u + Math.sin(i * 0.7) * 0.9 * r.e] as P), 1.7 * r.e, 0.8); } });
export function itemsOf(r: Roll, words = true): Item[] {
  const out = [...r.vines.flatMap(grown), ...r.spots.flatMap(hers), ...r.kinds.map((k) => plate(k.name, k.x, k.y))];
  if (!r.spots.length && words) out.push({ a: 0, b: r.W, pass: 5, draw: ({ g }) => hand(g, 'No queens yet. Start day 1.', r.W / 2, r.H * 0.42, 27 * r.e, { mid: true, turn: r.W - 40 * r.e }) });
  if (r.spots.length) out.push(title(r, 'The family'));
  return out.sort((a, b) => a.pass - b.pass);
}
/** what the roll's made from, and what the wall is */
export const PICTURES = ['paper', 'plate'], FRAMED = ['paper', 'slip', ...ROSETTES, ...FRAMES.map((f) => f.f)];

/** pictures as they're wanted, and a list of what's not here yet */
const asking = () => {
  const wait: Promise<unknown>[] = [], img = (n: string) => { const im = picture(n); if (!im && !got.has(n)) wait.push(fetchPicture(n)); return im; };
  return { wait, img, pic: (face: string, size: number) => { const k = `${size}${face}`; if (!done1.has(k)) wait.push(sketch(face, size)); return done1.get(k) ?? null; } };
};
/** What's on the wall: the pictures, and a slip of paper under them with what the family's done altogether. Gives back what it's waiting for, as
 *  paintRoll does. but: whose picture to leave out */
export function paintWall(g: G, pics: Pic[], note: { say: string; x: number; y: number; w: number } | null, but?: Set<string>): Promise<unknown>[] {
  const e = asking(); for (const p of pics) if (!but?.has(p.q.id)) { g.save(); drawPic({ g, ...e }, p); g.restore(); }
  if (note) hand(g, note.say, note.x, note.y, 15, { mid: true, turn: note.w, slip: '#f1e6ca' });
  return e.wait;
}
/** The paper from x0 to x1, and everything on it. g's units are the roll's, with x0 at its left. Gives back what it's still waiting for, if
 *  anything: once that's come it wants painting again. */
export function paintRoll(g: G, r: Roll, items: Item[], x0: number, x1: number): Promise<unknown>[] {
  const { wait, img, pic } = asking();
  // the same bit of paper over and over, every other one turned round so they join
  const im = img('paper'), w = r.H * 0.6; g.fillStyle = '#ecdcb8'; g.fillRect(0, 0, x1 - x0, r.H);
  if (im) for (let i = Math.floor(x0 / w); i * w < x1; i++) { g.save(); g.translate(i * w - x0, 0); if (i & 1) { g.translate(w, 0); g.scale(-1, 1); } g.drawImage(im, 140, 0, 720, 1200, -0.4, 0, w + 0.8, r.H); g.restore(); }
  g.save(); g.translate(-x0, 0);
  for (const it of items) if (it.b > x0 && it.a < x1) { g.save(); it.draw({ g, pic, img }); g.restore(); }
  // it's a sheet with a top and a bottom: a little darker where it's been handled
  const s = g.createLinearGradient(0, 0, 0, r.H); s.addColorStop(0, 'rgba(110,70,25,.26)'); s.addColorStop(0.025, 'rgba(110,70,25,0)'); s.addColorStop(0.96, 'rgba(110,70,25,0)'); s.addColorStop(1, 'rgba(110,70,25,.3)'); g.fillStyle = s; g.fillRect(x0, 0, x1 - x0, r.H);
  g.restore();
  return wait;
}
