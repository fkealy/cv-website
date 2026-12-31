// The queens' roll: whatever the family, everyone's on it, big enough to press,
// inside the paper and clear of each other.
import { expect, test } from 'bun:test';
import { dice, planRoll } from '../src/scripts/hive/roll-plan';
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
const wins = ['a', 'b', 'c', 'd'].map((name) => ({ name, say: '1', id: 'q0' }));

test('every family fits the paper, at every size', () => {
  for (const [vw, vh] of SIZES) for (const n of [1, 2, 5, 12, 60]) for (const how of ['line', 'wild', 'usual'] as const) {
    const b = boardFor(vw, vh), r = planRoll(family(n, how), wins, '', { w: b.pw, h: b.ph }, Math.min(vw, vh)), say = `${vw}x${vh} ${n} ${how}`;
    expect(b.w <= vw && b.t + b.h <= vh, say).toBe(true);
    expect(r.spots.length, say).toBe(n);
    expect(92 * r.f, say).toBeGreaterThanOrEqual(44);
    expect(r.W, say).toBeGreaterThanOrEqual(r.see - 0.01);
    for (const s of r.spots) { expect(s.x > 40 && s.x < r.stretches[0].w - 40, `${say} ${s.q.id} across`).toBe(true); expect(s.y > r.floor + 30 && s.y + 50 < r.H, `${say} ${s.q.id} down`).toBe(true); }
    r.spots.forEach((s, i) => r.spots.slice(i + 1).forEach((o) => expect(Math.abs(s.x - o.x) >= 90 || Math.abs(s.y - o.y) >= 84, `${say} ${s.q.id} ${o.q.id}`).toBe(true)));
    // every branch starts at her mother and ends at her, and unless it's climbed back up to the bough she's below
    r.limbs.forEach((l) => { const m = l.to.mum; if (!m) return; expect(Math.hypot(l.pts[0][0] - m.x, l.pts[0][1] - m.y), say).toBeLessThan(8); if (!l.shoot) expect(l.to.y, say).toBeGreaterThan(m.y); else expect(l.to.x, say).toBeGreaterThan(m.x); });
    for (const p of [...r.pics.map((q) => q.y + q.h), ...r.wins.map((q) => q.y + 176 * q.k)]) expect(p, say).toBeLessThan(r.H);
  }
});
test('nobody yet is an empty sheet, and a save with a loop in it still comes out', () => {
  const r = planRoll([], [], '', { w: 327, h: 470 }, 393);
  expect(r.spots.length).toBe(0); expect(r.W).toBeCloseTo(r.see);
  const [a, b] = family(2, 'line'); a.mum = 'q1';
  expect(planRoll([a, b], [], '', { w: 327, h: 470 }, 393).spots.length).toBe(2);
});
test("there's no adding up until there's something to add up", () => {
  const of = (say: string) => planRoll(family(1, 'line'), wins, say, { w: 327, h: 470 }, 393).totals;
  expect(of('In all: 0 days held, 0 honey, 0 raiders stopped, 0 bees raised and 0 lost.')).toBe('');
  expect(of('In all: 1 day held, 0 honey, 0 raiders stopped, 0 bees raised and 0 lost.')).not.toBe('');
});
test('a roller gets fatter as it takes paper, and turns the right way', () => {
  const b = boardFor(393, 653); let last = wound(b, 0, 3000);
  for (let on = 100; on <= 3000; on += 100) { const w = wound(b, on, 3000); expect(w.r).toBeGreaterThan(last.r); expect(w.turn).toBeGreaterThan(last.turn); last = w; }
  expect(last.r).toBeLessThanOrEqual(b.fat);
});
