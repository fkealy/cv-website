// Where everything goes on the queens' roll: 1 long sheet of paper on 2 rollers
// (tree.ts draws the rollers, roll-paint.ts what's on the paper). It's the family
// and nothing else, and it fits the paper's height at every size, so there's only
// ever 1 way to go.
// The family's only names, on a vine: a line of mothers and daughters runs along
// 1 row, and another daughter's line goes off on a row of its own, which is free
// again once it ends. So a family's as long as it's been, and never any taller.
// It's sums and nothing else, so it can be tested.
import type { TreeQueen } from './pages';

export type P = [number, number];
export type Spot = {
  q: TreeQueen; x: number; y: number; row: number; mum?: Spot; kids: Spot[];
  /** how much came from her */
  load: number;
  /** she reigns, or someone who came from her does */
  live: boolean;
  /** there was no row free beside her mother, so she starts further along and it says whose she is */
  apart: boolean;
};
/** from a mother to her daughter */
export type Vine = { to: Spot; pts: P[] };
export type Pic = { q: TreeQueen; frame: number; x: number; y: number; w: number; h: number; tip: number; /** holds a record, so there's a rosette on the frame: which colour */ rose?: number };
/** Everything's in the drawing's own units, `f` pixels to 1 of them. e: units to a pixel of plain lettering */
export type Roll = {
  f: number; e: number; W: number; H: number; spots: Spot[]; vines: Vine[]; kinds: { name: string; x: number; y: number }[];
  /** how much of it you see at once */
  see: number;
};

export const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** always the same numbers for the same words */
export const dice = (of: string) => { let s = 7; for (const c of of) s = (Math.imul(s, 33) + c.charCodeAt(0)) | 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const bez = (a: P, b: P, c: P, d: P, n: number): P[] => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]) as P; });

/** what's under the last row, how near rows can be, and how far apart they get */
const FOOT = 26, NEAR = 108, MOST = 160;
/** how long a name gets */
export const U = 156;
export const FRAMES = [
  { f: 'oak', r: 1.0158, hole: [18.94, 30.28, 62.11, 50.47] }, { f: 'oval', r: 1.0318, hole: [17.59, 29.3, 64.81, 52.55] },
  { f: 'pine', r: 0.9686, hole: [19.16, 29.56, 61.69, 51.89] }, { f: 'green', r: 0.868, hole: [21.28, 28.74, 57.43, 52.79] },
] as const;

/** paper: how tall the sheet is on the screen, and how much of it you see at once. small: the screen's narrower side */
export function planRoll(queens: TreeQueen[], paper: { w: number; h: number }, small: number): Roll {
  const by = new Map<string, Spot>(), spots: Spot[] = [], roots: Spot[] = [];
  for (const q of queens) {
    // a mother always comes first in the list, so a save with a loop in it can't make one here
    const mum = q.mum ? by.get(q.mum) : undefined, s: Spot = { q, x: 0, y: 0, row: 0, mum, kids: [], load: 0, live: q.now, apart: false };
    by.set(q.id, s); spots.push(s); (mum ? mum.kids : roots).push(s);
  }
  for (const s of [...spots].reverse()) { s.load = 1 + s.kids.reduce((n, k) => n + k.load, 0); s.live ||= s.kids.some((k) => k.live); }
  const f = clamp(small / 500, 0.76, 1.15), H = paper.h / f, see = paper.w / f, px = clamp(paper.h / 480, 0.72, 1.4), e = px / f, head = 58, TOP = head * e + 8, most = Math.max(2, Math.floor((H - TOP - FOOT) / NEAR));

  // ---- the family. Whoever's line still goes on keeps to her mother's row, and the longest of them if they've all ended ----
  const kinds = [...new Set(roots.map((s) => s.q.breed))];
  /** how far along each row's been filled */
  const full = Array<number>(most).fill(0), wait = roots.sort((a, b) => kinds.indexOf(a.q.breed) - kinds.indexOf(b.q.breed)).map((s) => ({ s, at: 0, by: -1 }));
  while (wait.length) {
    wait.sort((a, b) => a.at - b.at || (a.by < 0 ? 0 : 1) - (b.by < 0 ? 0 : 1)); // and as they were, if it's a tie
    const { s, at, by: near } = wait.shift()!, line = [s];
    for (let k = s; k.kids.length;) { k = [...k.kids].sort((a, b) => Number(b.live) - Number(a.live) || b.load - a.load)[0]; line.push(k); }
    const room = full.map((n, i) => i).filter((i) => full[i] <= at).sort((a, b) => (near < 0 ? a - b : Math.abs(a - near) - Math.abs(b - near)));
    const row = room[0] ?? full.indexOf(Math.min(...full)), from = Math.max(at, full[row]);
    s.apart = !!s.mum && from > at;
    line.forEach((q, i) => { q.row = row; q.x = from + i; q.kids.forEach((k) => { if (k !== line[i + 1]) wait.push({ s: k, at: q.x + 1, by: row }); }); });
    full[row] = from + line.length;
  }
  const rows = Math.max(1, ...spots.map((s) => s.row + 1)), v = Math.min(MOST, (H - TOP - FOOT) / rows), y0 = TOP + (H - TOP - FOOT - v * rows) / 2 + v * 0.5;
  const wide = Math.max(1, ...spots.map((s) => s.x + 1)) * U + 40, treeW = Math.max(wide, see);
  for (const s of spots) { const R = dice(s.q.id); s.x = (treeW - wide) / 2 + 20 + (s.x + 0.5) * U; s.y = y0 + s.row * v + (R() - 0.5) * Math.min(12, v - NEAR + 6); }
  const vines = spots.filter((s) => s.mum && !s.apart).map((s): Vine => {
    const m = s.mum!, R = dice(`${s.q.id}/`), wob = R() * 9, dx = s.x - m.x, n = 26, same = m.row === s.row;
    const pts = bez([m.x, m.y], [m.x + dx * (same ? 0.34 : 0.62), m.y + (same ? (R() - 0.5) * 22 : 0)], [s.x - dx * (same ? 0.34 : 0.62), s.y + (same ? (R() - 0.5) * 22 : 0)], [s.x, s.y], n);
    // nothing that's grown is quite a curve
    return { to: s, pts: pts.map(([x, y], i) => [x, y + Math.sin(i * 0.55 + wob) * Math.sin((i / n) * Math.PI) * 2.4]) };
  });

  return { f, e, W: treeW, H, spots, vines, kinds: kinds.map((name) => { const s = roots.find((o) => o.q.breed === name)!; return { name, x: s.x, y: s.y - 44 }; }), see };
}

// ---- the pictures, which hang on the wall itself ----
/** who's up: whoever reigns first, then whoever holds a record, then any you've hung. wins: who holds each */
export const upOn = (queens: TreeQueen[], wins: { id: string }[]) => {
  const rank = (q: TreeQueen) => (q.now ? 0 : wins.some((w) => w.id === q.id) ? 1 : q.hung ? 2 : 3), up = queens.filter((q) => rank(q) < 3).sort((a, b) => rank(a) - rank(b));
  return up.length ? up : queens.slice(-1);
};
/** Where the pictures go in w by h of wall. The first's the biggest, over the rest, until there are too many for that */
export function planWall(queens: TreeQueen[], wins: { id: string }[], w: number, h: number): Pic[] {
  const up = upOn(queens, wins), n = up.length, out: Pic[] = []; let last = -1;
  const put = (q: TreeQueen, cx: number, cy: number, cw: number, ch: number) => {
    const R = dice(q.id); let k = (R() * 4) | 0; if (k === last) k = (k + 1) % 4; last = k;
    const fh = Math.min(ch - 8, (cw - 8) / FRAMES[k].r), fw = fh * FRAMES[k].r, rose = wins.findIndex((x) => x.id === q.id);
    out.push({ q, frame: k, x: cx - fw / 2, y: cy - fh / 2, w: fw, h: fh, tip: (R() < 0.5 ? -1 : 1) * (0.5 + R() * 1.1), ...(rose >= 0 ? { rose } : {}) });
  };
  /** in rows, as big as they'll go. A short last row sits in the middle */
  const rows = (some: TreeQueen[], y: number, high: number) => {
    let cols = 1, best = 0; for (let c = 1; c <= some.length; c++) { const s = Math.min(w / c, high / Math.ceil(some.length / c)); if (s > best + 0.01) { best = s; cols = c; } }
    const deep = Math.ceil(some.length / cols), cw = Math.min(w / cols, best * 1.2), ch = Math.min(high / deep, best * 1.2);
    some.forEach((q, i) => { const row = Math.floor(i / cols), on = Math.min(cols, some.length - row * cols); put(q, w / 2 + ((i % cols) - (on - 1) / 2) * cw, y + high / 2 + (row - (deep - 1) / 2) * ch + (i % 2 ? 4 : -4), cw, ch - 8); });
  };
  if (!n) return out;
  if (n === 1) put(up[0], w / 2, h * 0.5, w * 0.86, h);
  else if (n <= 7) { const top = h * (n < 5 ? 0.56 : 0.48); put(up[0], w / 2, top / 2, w * 0.8, top); rows(up.slice(1), top, h - top); }
  else rows(up, 0, h);
  return out;
}
