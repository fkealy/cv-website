// The parish as data: the land round the meadow out to where a forager can
// reach (about 3 km), with nothing about how it's drawn. The printed map
// (parish-map.ts) and the 3D land you fly over (land.ts) both read from this,
// so the two always agree. It's seeded, so it's the same parish every time.
//
// One unit is 12 metres on the map; the 3D world uses the same units, so the
// parish is a model landscape at the meadow's scale. North is -z, east is +x.

export const M_PER_U = 12;
export const RANGE = 250; // 3 km, as far as a forager goes
export const HALF = 300; // the parish runs ±300 units each way
export const MEADOW_R = 39; // inside this is the meadow, which world.ts owns

/** the date the slice is set on: late June, week 26 */
export const WEEK = 26;
export const DATE = '26 June';

export type Pt = { x: number; z: number };
export type Kind = 'pasture' | 'arable' | 'rape' | 'beans' | 'none';
export type Cell = { pts: Pt[]; cx: number; cz: number; kind: Kind; ang: number };
export type Area = { x: number; z: number; r: number };
export type Tree = { x: number; z: number; s: number };
export type House = { x: number; z: number; w: number; d: number; rot: number };
export type Hedge = { a: Pt; b: Pt };
export type Forage = {
  name: string; latin: string; x: number; z: number; r: number;
  /** the weeks of the year it's worth working (1 to 52) */
  from: number; to: number; months: string;
  /** nectar per unit area, roughly: lime and clover high, gardens low */
  rich: number;
  /** a round patch, or a strip along a hedge or a bank */
  shape: 'blob' | 'row';
  ax?: number; az?: number; // the far end, for a row
  label?: boolean;
  /** what it looks like close to: the flower colour, and whether it's trees */
  bloom: string; tree?: boolean;
};
export type Route = { f: Forage; len: number; share: number; az: number };

export const blooming = (f: Forage, week = WEEK) => week >= f.from && week <= f.to;
export const mid = (f: Forage): Pt => (f.shape === 'row' ? { x: (f.x + (f.ax ?? f.x)) / 2, z: (f.z + (f.az ?? f.z)) / 2 } : { x: f.x, z: f.z });

export function createParishData() {
  let seed = 23;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const rand = (a: number, b: number) => a + rnd() * (b - a);
  const inside = (x: number, z: number, b: Area, k = 1) => Math.hypot(x - b.x, z - b.z) < b.r * k;

  // ---------------- the big shapes ----------------
  const village: Area = { x: 105, z: -120, r: 46 };
  const common: Area = { x: -175, z: 30, r: 72 };
  const woods: Area[] = [{ x: 120, z: 125, r: 58 }, { x: -60, z: -205, r: 40 }];
  /** the brook's x at each z: it wanders north to south, east of the meadow */
  const brook = (z: number) => 52 + Math.sin(z * 0.018) * 22 + Math.sin(z * 0.05 + 1) * 6;
  const road: Pt[] = [[HALF, -150], [180, -135], [115, -120], [40, -70], [0, -48], [-60, -10], [-120, 90], [-200, 190], [-HALF, 240]].map(([x, z]) => ({ x, z }));
  const lane: Pt[] = [[0, 38], [-8, 66], [-60, 80], [-112, 78]].map(([x, z]) => ({ x, z }));
  const builtUp = (x: number, z: number, k = 0.9) => Math.hypot(x, z) < 48 || inside(x, z, village, k) || inside(x, z, common, k) || woods.some((w) => inside(x, z, w, k * 0.95));

  // ---------------- fields: a jittered grid, so neighbours share their hedges ----------------
  const CELL = 66, N = Math.ceil((HALF * 2) / CELL) + 1;
  const corner: Pt[][] = [];
  for (let i = 0; i <= N; i++) {
    corner[i] = [];
    for (let j = 0; j <= N; j++) corner[i][j] = { x: -HALF - CELL / 2 + i * CELL + rand(-18, 18), z: -HALF - CELL / 2 + j * CELL + rand(-18, 18) };
  }
  const cells: Cell[] = [];
  const cellIndex: Cell[][] = [];
  for (let i = 0; i < N; i++) {
    cellIndex[i] = [];
    for (let j = 0; j < N; j++) {
      const pts = [corner[i][j], corner[i + 1][j], corner[i + 1][j + 1], corner[i][j + 1]];
      const cx = pts.reduce((s, p) => s + p.x, 0) / 4, cz = pts.reduce((s, p) => s + p.z, 0) / 4;
      const c: Cell = { pts, cx, cz, kind: builtUp(cx, cz) ? 'none' : rnd() < 0.5 ? 'pasture' : 'arable', ang: rand(0, Math.PI) };
      cells.push(c); cellIndex[i][j] = c;
    }
  }
  const nearestField = (x: number, z: number) => cells.filter((c) => c.kind !== 'none').sort((a, b) => Math.hypot(a.cx - x, a.cz - z) - Math.hypot(b.cx - x, b.cz - z))[0];
  const rape = [nearestField(185, -20), nearestField(205, 60)];
  rape.forEach((c) => { c.kind = 'rape'; });
  const beans = nearestField(-40, 150);
  beans.kind = 'beans';

  const inQuad = (p: Pt, q: Pt[]) => {
    let s = false;
    for (let a = 0, b = q.length - 1; a < q.length; b = a++) {
      if ((q[a].z > p.z) !== (q[b].z > p.z) && p.x < ((q[b].x - q[a].x) * (p.z - q[a].z)) / (q[b].z - q[a].z) + q[a].x) s = !s;
    }
    return s;
  };
  /** the field a point is in, if any */
  const cellAt = (x: number, z: number): Cell | null => {
    const i0 = Math.floor((x + HALF + CELL / 2) / CELL), j0 = Math.floor((z + HALF + CELL / 2) / CELL), p = { x, z };
    for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) {
      const c = cellIndex[i]?.[j];
      if (c && inQuad(p, c.pts)) return c;
    }
    return null;
  };

  // ---------------- what stands on it ----------------
  const hedges: Hedge[] = [];
  const hedgeTrees: Tree[] = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
    for (const [di, dj] of [[1, 0], [0, 1]] as const) {
      if (i + di > N || j + dj > N) continue;
      const a = corner[i][j], b = corner[i + di][j + dj];
      const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
      if (Math.hypot(mx, mz) < 52 || inside(mx, mz, village, 0.8) || inside(mx, mz, common, 0.85) || woods.some((w) => inside(mx, mz, w, 0.85)) || rnd() < 0.12) continue;
      hedges.push({ a, b });
      if (rnd() < 0.5) { const u = rand(0.2, 0.8); hedgeTrees.push({ x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, s: rand(0.8, 1.3) }); }
    }
  }
  const woodTrees: Tree[] = [];
  for (const w of woods) for (let i = 0; i < w.r * 3; i++) { const a = rand(0, 6.3), r = Math.sqrt(rnd()) * w.r * 0.92; woodTrees.push({ x: w.x + Math.cos(a) * r, z: w.z + Math.sin(a) * r, s: rand(0.75, 1.3) }); }
  const houses: House[] = [];
  for (let i = 0; i < 46; i++) {
    const a = rand(0, 6.3), r = Math.sqrt(rnd()) * village.r * 0.85;
    houses.push({ x: village.x + Math.cos(a) * r, z: village.z + Math.sin(a) * r, w: rand(3.5, 6), d: rand(2.5, 4), rot: rand(-0.5, 0.5) });
  }
  const church = { x: village.x - 20, z: village.z - 4 };
  const heather: Pt[] = Array.from({ length: 520 }, () => { const a = rand(0, 6.3), r = Math.sqrt(rnd()) * common.r * 0.9; return { x: common.x + Math.cos(a) * r, z: common.z + Math.sin(a) * r }; });

  // ---------------- what flowers, where, and when ----------------
  const forage: Forage[] = [
    { name: 'Lime trees', latin: 'Tilia × europaea', x: village.x - 34, z: village.z + 34, r: 20, from: 26, to: 29, months: 'late Jun–Jul', rich: 3.2, shape: 'blob', label: true, bloom: '#f4efa6', tree: true },
    { name: 'Gardens', latin: 'all sorts', x: village.x + 18, z: village.z - 16, r: 26, from: 14, to: 38, months: 'Apr–Sep', rich: 0.7, shape: 'blob', label: true, bloom: '#e07ab0' },
    { name: 'Field beans', latin: 'Vicia faba', x: beans.cx, z: beans.cz, r: 26, from: 22, to: 27, months: 'Jun', rich: 1.6, shape: 'blob', label: true, bloom: '#f2efe6' },
    { name: 'Oilseed rape', latin: 'Brassica napus', x: rape[0].cx, z: rape[0].cz, r: 28, from: 15, to: 21, months: 'Apr–May', rich: 2.4, shape: 'blob', label: true, bloom: '#f4d21c' },
    { name: 'Oilseed rape', latin: 'Brassica napus', x: rape[1].cx, z: rape[1].cz, r: 28, from: 15, to: 21, months: 'Apr–May', rich: 2.4, shape: 'blob', bloom: '#f4d21c' },
    { name: 'Heather', latin: 'Calluna vulgaris', x: common.x, z: common.z, r: 54, from: 31, to: 37, months: 'Aug–Sep', rich: 1.8, shape: 'blob', label: true, bloom: '#b06ad0' },
    { name: 'Willow', latin: 'Salix caprea', x: brook(-60), z: -60, r: 6, from: 10, to: 16, months: 'Mar–Apr', rich: 1.2, shape: 'row', ax: brook(40), az: 40, label: true, bloom: '#e6d65a', tree: true },
    { name: 'Ivy', latin: 'Hedera helix', x: woods[0].x - 50, z: woods[0].z - 18, r: 6, from: 37, to: 43, months: 'Sep–Oct', rich: 1.4, shape: 'row', ax: woods[0].x - 12, az: woods[0].z - 56, label: true, bloom: '#c8c86a' },
    { name: 'Himalayan balsam', latin: 'Impatiens glandulifera', x: brook(110), z: 110, r: 5, from: 29, to: 40, months: 'Jul–Oct', rich: 1.1, shape: 'row', ax: brook(190), az: 190, bloom: '#e88ac0' },
  ];
  for (const c of cells) {
    const d = Math.hypot(c.cx, c.cz);
    if (c.kind === 'pasture' && d < RANGE && rnd() < 0.45) forage.push({ name: 'White clover', latin: 'Trifolium repens', x: c.cx, z: c.cz, r: 20, from: 23, to: 36, months: 'Jun–Sep', rich: 1.3, shape: 'blob', label: d < 140 && rnd() < 0.5, bloom: '#f4f0e6' });
    if (c.kind !== 'none' && d < 170 && rnd() < 0.3) {
      const a = c.pts[0], b = c.pts[1];
      forage.push({ name: 'Bramble', latin: 'Rubus fruticosus', x: a.x, z: a.z, r: 4, from: 23, to: 33, months: 'Jun–Aug', rich: 1.0, shape: 'row', ax: b.x, az: b.z, label: d < 110 && rnd() < 0.5, bloom: '#f6dbe6' });
    }
  }
  const areaOf = (f: Forage) => (f.shape === 'row' ? Math.hypot((f.ax ?? f.x) - f.x, (f.az ?? f.z) - f.z) * f.r * 2 : Math.PI * f.r * f.r);

  /**
   * Where the colony sends its foragers from (hx, hz), today. Each patch in flower and in range
   * draws bees by how much it's worth the flight: richer and bigger pulls more, further costs.
   * extra: patches in the meadow itself, which the hive already knows about.
   */
  const routes = (hx: number, hz: number, extra: Forage[] = []): Route[] => {
    const rs: Route[] = [];
    for (const f of [...forage, ...extra]) {
      if (!blooming(f)) continue;
      const m = mid(f), len = Math.hypot(m.x - hx, m.z - hz);
      if (len > RANGE) continue;
      rs.push({ f, len, share: (f.rich * Math.sqrt(areaOf(f))) / (1 + len / 70), az: Math.atan2(m.z - hz, m.x - hx) });
    }
    // the colony works a handful of patches hard rather than everything a little
    rs.sort((a, b) => b.share - a.share);
    const top = rs.slice(0, 7);
    const tot = top.reduce((s, r) => s + r.share, 0) || 1;
    for (const r of top) r.share /= tot;
    return top.filter((r) => r.share > 0.03);
  };

  // ---------------- how tall the land is, for flying over it ----------------
  // a coarse grid, stamped once: hedges, trees, houses. Flying reads it, nothing else does
  const G = 2, GN = Math.ceil((HALF * 2) / G);
  const tall = new Float32Array(GN * GN);
  const stamp = (x: number, z: number, r: number, h: number) => {
    const i0 = Math.floor((x - r + HALF) / G), i1 = Math.floor((x + r + HALF) / G), j0 = Math.floor((z - r + HALF) / G), j1 = Math.floor((z + r + HALF) / G);
    for (let i = Math.max(0, i0); i <= Math.min(GN - 1, i1); i++) for (let j = Math.max(0, j0); j <= Math.min(GN - 1, j1); j++) {
      const k = j * GN + i; if (tall[k] < h) tall[k] = h;
    }
  };
  for (const hd of hedges) { const n = Math.ceil(Math.hypot(hd.b.x - hd.a.x, hd.b.z - hd.a.z) / G); for (let k = 0; k <= n; k++) stamp(hd.a.x + ((hd.b.x - hd.a.x) * k) / n, hd.a.z + ((hd.b.z - hd.a.z) * k) / n, 1.2, 2.4); }
  for (const t of [...hedgeTrees, ...woodTrees]) stamp(t.x, t.z, 2.6 * t.s, 6.2 * t.s);
  for (const h of houses) stamp(h.x, h.z, 3, 4.2);
  stamp(church.x, church.z, 2, 9);
  for (const f of forage) if (f.tree && f.shape === 'blob') stamp(f.x, f.z, f.r, 8.5);
  /** the height of whatever stands at (x, z): 0 on open ground */
  const tallAt = (x: number, z: number) => {
    const i = Math.floor((x + HALF) / G), j = Math.floor((z + HALF) / G);
    return i < 0 || j < 0 || i >= GN || j >= GN ? 0 : tall[j * GN + i];
  };

  return {
    cells, corner, N, village, common, woods, brook, road, lane, church,
    hedges, hedgeTrees, woodTrees, houses, heather, forage,
    cellAt, routes, tallAt, inside,
  };
}
export type ParishData = ReturnType<typeof createParishData>;
