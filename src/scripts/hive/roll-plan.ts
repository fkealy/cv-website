// Where everything goes on the queens' roll: 1 long sheet of paper on 2 rollers
// (tree.ts draws the rollers, roll-paint.ts what's on the paper). Along it, from
// the left: the family tree, the pictures you've hung, the rosettes. All of it
// fits the paper's height at every size, so there's only ever 1 way to go.
// It's sums and nothing else, so it can be tested.
import type { TreeQueen } from './pages';

export type P = [number, number];
export type Spot = {
  q: TreeQueen; x: number; y: number; row: number; mum?: Spot; kids: Spot[];
  /** those of her daughters who hang from her, and those there was no room for under her, who start again at the top */
  hang: Spot[]; carry: Spot[];
  /** how much came from her */
  load: number;
  /** she reigns, or someone who came from her does */
  live: boolean; w: number; tall: number;
};
/** a bough, as a line down its middle with a width at each end. root: it comes straight off the big bough. shoot: it's climbed back up to it from her mother */
export type Limb = { to: Spot; pts: P[]; w0: number; w1: number; root: boolean; shoot: boolean };
export type Win = { name: string; say: string; id: string };
export type Pic = { q: TreeQueen; frame: number; x: number; y: number; w: number; h: number; tip: number };
export type Rosette = { win: Win; q?: TreeQueen; n: number; x: number; y: number; /** 1 is 160 wide and 176 tall */ k: number };
export type Stretch = { key: 'tree' | 'pics' | 'wins'; x: number; w: number };
/** Everything's in the drawing's own units, `f` pixels to 1 of them. e: units to a pixel of plain lettering */
export type Roll = {
  f: number; e: number; W: number; H: number; floor: number; bough: P; spots: Spot[]; limbs: Limb[]; kinds: { name: string; x: number }[];
  stretches: Stretch[]; pics: Pic[]; bare: Pic | null; wins: Rosette[]; totals: string;
  /** how much of it you see at once */
  see: number;
};

export const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** always the same numbers for the same words */
export const dice = (of: string) => { let s = 7; for (const c of of) s = (Math.imul(s, 33) + c.charCodeAt(0)) | 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const bez = (a: P, b: P, c: P, d: P, n: number): P[] => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]) as P; });

/** from the top of the paper to the bough, from there to the first of them, and what's under the last */
const TOP = 62, STEM = 88, FOOT = 84, U = 112, V = 128;
export const FRAMES = [
  { f: 'oak', r: 1.0158, hole: [18.94, 30.28, 62.11, 50.47] }, { f: 'oval', r: 1.0318, hole: [17.59, 29.3, 64.81, 52.55] },
  { f: 'pine', r: 0.9686, hole: [19.16, 29.56, 61.69, 51.89] }, { f: 'green', r: 0.868, hole: [21.28, 28.74, 57.43, 52.79] },
] as const;

/** paper: how tall the sheet is on the screen, and how much of it you see at once. small: the screen's narrower side */
/** how much of a stretch you've got in front of you at its ribbon: all of it if it nearly fits, or else its first windowful */
export const shown = (r: Roll, s: Stretch) => (s.w <= r.see * 1.2 ? s.w : r.see);

export function planRoll(queens: TreeQueen[], wins: Win[], totals: string, paper: { w: number; h: number }, small: number): Roll {
  const by = new Map<string, Spot>(), spots: Spot[] = [], roots: Spot[] = [];
  for (const q of queens) {
    // a mother always comes first in the list, so a save with a loop in it can't make one here
    const mum = q.mum ? by.get(q.mum) : undefined, s: Spot = { q, x: 0, y: 0, row: 0, mum, kids: [], hang: [], carry: [], load: 0, live: q.now, w: 0, tall: 1 };
    by.set(q.id, s); spots.push(s); (mum ? mum.kids : roots).push(s);
  }
  for (const s of [...spots].reverse()) {
    s.load = 1 + Math.min(30, s.q.days ?? 0) / 10 + s.kids.reduce((n, k) => n + k.load, 0);
    s.live ||= s.kids.some((k) => k.live);
    s.tall = 1 + Math.max(0, ...s.kids.map((k) => k.tall));
    s.w = 3.2 + 5.2 * Math.sqrt(Math.min(s.load, 40));
  }
  // as many rows as there's room for with a queen no smaller than a thumb. A small family's painted bigger
  const want = clamp(small / 520, 0.62, 1.2), room = clamp(Math.floor((paper.h / want - TOP - STEM - FOOT) / V + 1.02), 2, 5);
  const rows = clamp(Math.max(1, ...roots.map((s) => s.tall)), 2, room), f = Math.min(paper.h / (TOP + STEM + FOOT + (rows - 1) * V), want * 1.75), H = paper.h / f;
  const spare = H - (TOP + STEM + FOOT + (rows - 1) * V), deep = roots.some((s) => s.tall > 1), stem = STEM + spare * (deep ? 0.2 : 0.42) + (deep ? 0 : V * 0.3), v = V + (spare * 0.6) / (rows - 1), see = paper.w / f;

  // ---- the tree. A line that's too long to hang carries on from the top again, further along: a shoot climbs back up to the bough from her mother ----
  const all = (s: Spot) => { s.hang = s.kids; s.kids.forEach(all); };
  /** last: the lowest row this line goes down to before it starts again */
  const cut = (s: Spot, row: number, last: number) => {
    const left = rows - 1 - row, fits = s.kids.filter((k) => k.tall <= left), over = s.kids.filter((k) => k.tall > left).sort((a, b) => a.load - b.load);
    fits.forEach(all);
    const main = row < last ? over.pop() : undefined;
    s.hang = main ? [...fits, main] : fits; s.carry = over;
    if (main) cut(main, row + 1, last);
  };
  type Edge = { l: number[]; r: number[] };
  /** each family's outline, a row at a time, so the next one can be put as near as it'll go */
  const lay = (s: Spot, row: number): Edge => {
    s.row = row;
    const out: Edge = { l: [], r: [] };
    s.hang.forEach((k) => {
      const e = lay(k, row + 1); let at = 0;
      if (out.l.length) { at = -9; for (let i = 0; i < Math.min(e.l.length, out.r.length); i++) at = Math.max(at, out.r[i] - e.l[i] + 1); }
      k.x = at;
      e.l.forEach((n, i) => { out.l[i] = Math.min(out.l[i] ?? 9e9, n + at); out.r[i] = Math.max(out.r[i] ?? -9e9, e.r[i] + at); });
    });
    // the mother's over the middle of them, or a bit to one side of an only daughter
    const sway = s.hang.length === 1 ? (dice(s.hang[0].q.id)() < 0.5 && !s.carry.length ? -1 : 1) * 0.26 : 0, mid = s.hang.length ? (s.hang[0].x + s.hang[s.hang.length - 1].x) / 2 - sway : 0;
    s.hang.forEach((k) => { k.x -= mid; });
    return { l: [0, ...out.l.map((n) => n - mid)], r: [0, ...out.r.map((n) => n - mid)] };
  };
  const kinds = [...new Set(roots.map((s) => s.q.breed))];
  roots.sort((a, b) => kinds.indexOf(a.q.breed) - kinds.indexOf(b.q.breed));
  /** how far along each row's been filled. gap: what's kept clear after it */
  let edge: number[] = [], gap = 0, first = true;
  const starts = new Map<Spot, number>(), climbs = new Map<Spot, number>();
  const put = (s: Spot) => {
    if (s.tall > rows) cut(s, 0, Math.ceil(s.tall / Math.ceil(s.tall / rows)) - 1); else all(s);
    const e = lay(s, 0), right = Math.max(-9e9, ...edge);
    let at = first ? -Math.min(...e.l) : -9e9;
    if (!first) e.l.forEach((l, i) => { at = Math.max(at, (gap ? right : edge[i] ?? -9e9) - l + Math.max(gap, 1.06)); });
    // under a name as long as "British black bee", or a new breed, there has to be room for the plate
    if (!first && !s.mum) at = Math.max(at, (edge[0] ?? 0) + 1.9);
    first = false; s.x = at; starts.set(s, at);
    edge = Array.from({ length: Math.max(e.r.length, edge.length) }, (_, i) => Math.max(edge[i] ?? -9e9, (e.r[i] ?? -9e9) + at));
    const on: Spot[] = [], walk = (x: Spot) => { x.carry.forEach((k) => on.push(k)); x.hang.forEach(walk); };
    walk(s);
    const side = Math.max(...edge);
    on.sort((a, b) => a.load - b.load).forEach((k, i) => { climbs.set(k, side + 0.62 + i * 0.17); });
    gap = on.length ? 1.25 + (on.length - 1) * 0.17 : 0;
    on.forEach((k) => { put(k); });
  };
  roots.forEach((s) => { put(s); gap = 0; });
  const abs = (s: Spot, x: number) => { s.x = x; s.hang.forEach((k) => abs(k, x + k.x)); };
  starts.forEach((x, s) => abs(s, x));
  const right = Math.max(0, ...spots.map((s) => s.x)), side = 96, wide = right * U + side * 2;
  // a small family has the paper to itself, but for the edge of the next sheet
  const treeW = Math.max(wide, queens.length ? see * (see > H * 1.1 ? 0.5 : 0.9) : see), off = (treeW - wide) / 2 + side;
  for (const s of spots) {
    const R = dice(s.q.id), n = s.mum && !starts.has(s) ? s.mum.hang.indexOf(s) : 0;
    s.x = off + s.x * U; s.y = TOP + stem + s.row * v + (s.row ? (n % 2 ? -0.08 : 0.04) * v + (R() - 0.5) * 0.08 * v : (R() - 0.5) * 14);
  }
  const limbs = spots.map((s): Limb => {
    const m = s.mum, R = dice(`${s.q.id}/`), wob = R() * 9, lean = (R() - 0.5) * U * 0.3, climb = climbs.get(s), b: P = [s.x, s.y];
    if (m && climb !== undefined) {
      // out to the side of her, up to the bough, along it and down
      const x = off + climb * U, y = TOP + 3, x1 = s.x + lean * 0.4, w = Math.min(m.w * 0.7, s.w), up = Math.min(46, (x1 - x) * 0.45);
      const go = [...bez([m.x, m.y], [m.x + (x - m.x) * 0.6, m.y + 26], [x + 6, m.y + 6], [x, mix(m.y, y, 0.4)], 22), ...bez([x, mix(m.y, y, 0.4)], [x - 5, y + 44], [x + 2, y], [x + up, y], 16).slice(1), ...bez([x + up, y], [mix(x + up, x1, 0.4), y - 9], [mix(x + up, x1, 0.7), y + 8], [x1 - 22, y], 14).slice(1), ...bez([x1 - 22, y], [x1, y + 2], [s.x, y + 24], b, 16).slice(1)];
      return { to: s, w0: w, w1: s.w * 0.85, root: false, shoot: true, pts: go.map(([px, py], i) => [px + Math.sin(i * 0.5 + wob) * 1.6, py + Math.cos(i * 0.37 + wob) * 1.3]) };
    }
    const a: P = m ? [m.x, m.y] : [s.x + lean, TOP], dx = b[0] - a[0], dy = b[1] - a[1], w0 = m ? Math.min(m.w * 0.8, s.w * 1.2) : s.w * 1.4;
    const pts = bez(a, m ? [a[0] + dx * 0.62, a[1] + dy * 0.18] : [a[0] - lean * 0.2, a[1] + dy * 0.4], [b[0] - (m ? dx * 0.04 : lean * 0.5), b[1] - dy * 0.46], b, 26);
    // nothing that's grown is quite a curve
    return { to: s, w0, w1: s.w * 0.92, root: !m, shoot: false, pts: pts.map(([x, y], i) => { const k = Math.sin((i / 26) * Math.PI) * (1.4 + w0 * 0.1); return [x + Math.sin(i * 0.42 + wob) * k, y + Math.cos(i * 0.31 + wob) * k * 0.5]; }) };
  });

  // ---- the pictures and the rosettes, in plain pixels at a phone's size and then made to fit ----
  const px = clamp(paper.h / 480, 0.72, 1.4), e = px / f, tall = H / e, win = see / e, head = 58;
  const stretches: Stretch[] = [{ key: 'tree', x: 0, w: treeW }], pics: Pic[] = [], roses: Rosette[] = []; let bare: Pic | null = null, x = treeW;
  if (queens.length) {
    const up = queens.filter((q) => q.hung), n = Math.max(1, up.length), high = tall - head - 26, deep = n === 1 ? 1 : Math.min(n, Math.max(1, Math.floor(high / 178))), cell = Math.min(high / deep, n === 1 ? 300 : 260), cols = Math.ceil(n / deep);
    const h0 = n === 1 ? Math.min(cell, 250) : cell * 0.93, wide = h0 * 0.98 + 14, fits = Math.max(2, Math.round((win - 24) / wide)),
      // where there's more than 1 row, a windowful is a whole number across, so none's cut in 2 at the ribbon
      step = deep > 1 && cols > 1 ? clamp((win - 24) / fits, wide * 0.72, wide) : wide, w = Math.max(cols * step + (step < wide ? 24 : 36), n === 1 ? Math.min(win * 0.8, 300) : 0); let last = -1;
    const at = (q: TreeQueen, i: number): Pic => {
      const R = dice(q.id), col = Math.floor(i / deep), row = i % deep; let k = (R() * 4) | 0; if (k === last) k = (k + 1) % 4; last = k;
      const h = h0 * (0.95 + R() * 0.05), fw = Math.min(step - 10, h * FRAMES[k].r), fh = fw / FRAMES[k].r, y = head + (high - cell * deep) / 2 + cell * (row + 0.5) - fh / 2 + (cols > 1 && deep > 1 ? (col % 2 ? 7 : -7) : 0);
      return { q, frame: k, w: fw * e, h: fh * e, x: x + ((w - cols * step) / 2 + (col + 0.5) * step - fw / 2 + (deep > 1 ? (row % 2 ? 6 : -6) : 0)) * e, y: y * e, tip: (R() < 0.5 ? -1 : 1) * (0.6 + R() * 1.4) };
    };
    up.forEach((q, i) => pics.push(at(q, i)));
    if (!up.length) { const h = Math.min(high, 250), fw = h * FRAMES[2].r; bare = { q: queens[0], frame: 2, w: fw * e, h: h * e, x: x + ((w - fw) / 2) * e, y: (head + (high - h) / 2) * e, tip: -1.4 }; }
    stretches.push({ key: 'pics', x, w: w * e }); x += w * e;
  }
  if (wins.length) {
    const foot = 62, high = tall - head - foot, deep = wins.length > 1 && high >= 300 ? 2 : 1, cols = Math.ceil(wins.length / deep), k = Math.min(high / deep / 184, 1.7), room = Math.max(1, Math.min(k, (win - 26) / cols / 166)), kk = Math.min(k, room), w = cols * 166 * kk + 26;
    wins.forEach((r, i) => { const col = Math.floor(i / deep), row = i % deep; roses.push({ win: r, q: queens.find((o) => o.id === r.id), n: i, k: kk * e, x: x + (13 + col * 166 * kk) * e, y: (head + (high / deep) * (row + 0.5) - 88 * kk + (col % 2 ? 5 : -3)) * e }); });
    stretches.push({ key: 'wins', x, w: w * e }); x += w * e;
  }
  // it's never shorter than what you see of it
  const short = see - x;
  if (short > 0) {
    const n = stretches.length, slide = (key: string, by: number) => { if (key === 'pics') { pics.forEach((p) => { p.x += by; }); if (bare) bare.x += by; } else if (key === 'wins') roses.forEach((r) => { r.x += by; }); else { spots.forEach((s) => { s.x += by; }); limbs.forEach((l) => { l.pts = l.pts.map(([a, b]) => [a + by, b]); }); } };
    stretches.forEach((s, i) => { slide(s.key, (short / n) * (i + 0.5)); s.x += (short / n) * i; s.w += short / n; }); x = see;
  }
  return { f, e, W: x, H, floor: TOP, bough: [-14, stretches[0].w - 26], spots, limbs, kinds: kinds.map((name) => ({ name, x: roots.find((s) => s.q.breed === name)!.x })), stretches, pics, bare, wins: roses, totals: wins.length && /[1-9]/.test(totals) ? totals : '' /* nothing done yet, nothing to add up */, see };
}
