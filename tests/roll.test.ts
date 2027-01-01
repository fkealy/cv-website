// The queens' roll: whatever the family, everyone's on it, big enough to press,
// inside the paper and clear of each other.
import { expect, test } from 'bun:test';
import { dice, planRoll, planWall, upOn } from '../src/scripts/hive/roll-plan';
import { boardFor, wound } from '../src/scripts/hive/roll-board';
import type { TreeQueen } from '../src/scripts/hive/pages';

const SIZES = [[393, 653], [375, 548], [320, 460], [768, 1024], [1024, 768], [1280, 800]];
/** n queens. line: each one's the daughter of the last. wild: of any of them. Otherwise of 1 of the last few */
const family = (n: number, how: 'line' | 'wild' | 'usual'): TreeQueen[] => {
  const R = dice(`${n}${how}`), made: { id: string; mum: string | null; breed: string }[] = [];
  for (let i = 0; i < n; i++) { const from = how === 'line' ? i - 1 : how === 'wild' ? (R() * i) | 0 : Math.max(0, i - 1 - ((R() * 4) | 0)), root = i === 0 || (how !== 'line' && i % 17 === 9); made.push({ id: `q${i}`, mum: root ? null : `q${from}`, breed: root ? `Bee ${i % 3}` : made[from].breed }); }
  const out: TreeQueen[] = [], walk = (m: string | null, gen: number) => made.filter((q) => q.mum === m).forEach((q) => { out.push({ id: q.id, n: q.id, mum: q.mum, gen, root: '', kin: null, now: q.id === `q${n - 1}`, breed: q.breed, dot: '', face: '', known: '', facts: '', days: 4, flower: { name: '', col: '' }, hung: q.id < 'q2' }); walk(q.id, gen + 1); });
  walk(null, 0); return out;
};
const clear = (s: { x: number; y: number }, o: { x: number; y: number }) => Math.abs(s.x - o.x) >= 126 || Math.abs(s.y - o.y) >= 88;
const wins = ['a', 'b', 'c', 'd'].map((name) => ({ name, say: '1', id: 'q0' }));

test('every family fits the paper, at every size', () => {
  for (const [vw, vh] of SIZES) for (const n of [1, 2, 5, 12, 60]) for (const how of ['line', 'wild', 'usual'] as const) {
    const b = boardFor(vw, vh), r = planRoll(family(n, how), { w: b.pw, h: b.ph }, Math.min(vw, vh)), say = `${vw}x${vh} ${n} ${how}`;
    expect(b.w <= vw && b.t + b.h <= vh, say).toBe(true);
    expect(r.spots.length, say).toBe(n);
    expect(86 * r.f, say).toBeGreaterThanOrEqual(44);
    expect(r.W, say).toBeGreaterThanOrEqual(r.see - 0.01);
    for (const s of r.spots) { expect(s.x > 62 && s.x < r.W - 62, `${say} ${s.q.id} across`).toBe(true); expect(s.y > 60 * r.e + 32 && s.y + 50 < r.H, `${say} ${s.q.id} down`).toBe(true); }
    r.spots.forEach((s, i) => r.spots.slice(i + 1).forEach((o) => expect(clear(s, o), `${say} ${s.q.id} ${o.q.id}`).toBe(true)));
    // a daughter's always further along than her mother, and is joined to her unless it says whose she is
    r.spots.forEach((s) => { if (s.mum) { expect(s.x, say).toBeGreaterThan(s.mum.x); expect(s.apart || r.vines.some((v) => v.to === s), say).toBe(true); } });
    r.vines.forEach((v) => expect(Math.hypot(v.pts[0][0] - v.to.mum!.x, v.pts[0][1] - v.to.mum!.y), say).toBeLessThan(8));
  }
});
test('nobody yet is an empty sheet, and a save with a loop in it still comes out', () => {
  const r = planRoll([], { w: 327, h: 470 }, 393);
  expect(r.spots.length).toBe(0); expect(r.W).toBeCloseTo(r.see);
  const [a, b] = family(2, 'line'); a.mum = 'q1';
  expect(planRoll([a, b], { w: 327, h: 470 }, 393).spots.length).toBe(2);
});
test('every picture fits the wall, clear of the others, with whoever reigns first', () => {
  for (const n of [1, 2, 3, 5, 7, 8, 14, 30]) {
    const all = family(n, 'usual').map((q) => ({ ...q, hung: true })), p = planWall(all, wins, 390, 447), say = `${n}`;
    expect(p.length, say).toBe(n);
    expect(p[0].q.now, say).toBe(true);
    for (const a of p) { expect(a.x >= 0 && a.x + a.w <= 390 && a.y >= -6 && a.y + a.h <= 453, `${say} ${a.q.id} on it`).toBe(true); if (n <= 14) expect(Math.min(a.w, a.h) * 0.82, say).toBeGreaterThanOrEqual(44); }
    p.forEach((a, i) => p.slice(i + 1).forEach((b) => expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y + 8 || b.y + b.h <= a.y + 8, `${say} ${a.q.id} ${b.q.id}`).toBe(true)));
  }
  const few = family(6, 'line'); // nobody hung: only whoever reigns and whoever holds a record
  expect(upOn(few.map((q) => ({ ...q, hung: false })), wins).map((q) => q.id)).toEqual(['q5', 'q0']);
});
test('a roller gets fatter as it takes paper, and turns the right way', () => {
  const b = boardFor(393, 653); let last = wound(b, 0, 3000);
  for (let on = 100; on <= 3000; on += 100) { const w = wound(b, on, 3000); expect(w.r).toBeGreaterThan(last.r); expect(w.turn).toBeGreaterThan(last.turn); last = w; }
  expect(last.r).toBeLessThanOrEqual(b.fat);
});
