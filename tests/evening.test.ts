// The evening's own rules: who comes, where they sit, and what's said.
import { expect, test } from 'bun:test';
import { linesFor, strokeSay } from '../src/scripts/hive/evening-talk';
import { GUIDE } from '../src/scripts/hive/guide';
import { seatsFor } from '../src/scripts/hive/settle';
import { HINT, MET, visitorOn, VISITORS } from '../src/scripts/hive/visitors';

test('all 5 visitors come in any 5 evenings, and each has a page in the guide', () => {
  for (const seed of [0, 7, 4123]) for (let w = 0; w < 6; w++) {
    const five = Array.from({ length: 5 }, (_, i) => visitorOn(w * 5 + i + 1, seed));
    expect(new Set(five).size).toBe(5);
  }
  expect(GUIDE.filter((g) => g.kind === 'dusk').map((g) => g.key).sort()).toEqual([...VISITORS].sort());
  for (const v of VISITORS) { expect(HINT[v]('over to the left')).toContain('over to the left'); expect(MET[v].length).toBeGreaterThan(10); }
});

test('everybody gets a seat of her own, with a gap left for the ones who are gone', () => {
  const flowers = Array.from({ length: 80 }, (_, i) => ({ x: Math.cos(i * 2.4) * Math.sqrt(i) * 0.3, z: Math.sin(i * 2.4) * Math.sqrt(i) * 0.3, y: 0.6 }));
  for (const [n, ps] of [[1, flowers], [20, flowers], [60, flowers], [60, []]] as const) {
    const s = seatsFor(n, { x: 0, z: 0 }, [...ps], false);
    expect(s.length).toBe(n);
    for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) expect(Math.hypot(s[i].x - s[j].x, s[i].z - s[j].z)).toBeGreaterThan(0.09);
  }
  expect(seatsFor(20, { x: 0, z: 0 }, flowers, true).every((p) => Math.hypot(p.x - flowers[0].x, p.z - flowers[0].z) > 0.5)).toBe(true);
});

test('only true things are said', () => {
  const w = (n: string, born: number, life: number, held: number) => ({ n, t: 0, born, life, held });
  const bees = [w('Ada', 1, 40, 5), w('Bea', 9, 40, 1), w('Cass', -28, 39, 4)];
  const say = linesFor(bees, 10, { Poppies: 'Bea', Clover: 'Nobody' }, { lost: [{ n: 'Dot', age: 20, how: 'fight' }], inside: 0, came: [['wasp', 4]] }).map((l) => l.say);
  expect(say).toEqual([
    "They've left a gap for Dot.",
    'Bea was first to the poppies this morning.',
    'Cass is 38 days old. This is probably her last evening.',
    'Ada has held the hive 5 afternoons. Nobody else here has done more.',
    'Not one of them got into the hive today.',
  ]);
  expect(linesFor([], 1, {}, { lost: [], inside: 1, came: [] })).toEqual([]);
});

test('a resting bee moves up onto the highest blossom beside her, and never onto another bee', () => {
  const low = [{ x: 0, y: 0.6, z: 0 }, { x: 0.8, y: 0.6, z: 0 }], high = [{ x: 0.2, y: 0.9, z: 0 }, { x: 0.25, y: 1, z: 0.05 }];
  const s = seatsFor(2, { x: 0, z: 0 }, low, false, (x, z, ok) => high.filter((h) => Math.hypot(h.x - x, h.z - z) < 0.42 && ok(h.x, h.z)).sort((a, b) => b.y - a.y)[0] ?? null);
  expect(s.some((p) => p.y >= 0.9)).toBe(true);
  expect(Math.hypot(s[0].x - s[1].x, s[0].z - s[1].z)).toBeGreaterThan(0.24);
});

test('what is said about a bee when she is stroked is true of her', () => {
  const w = (n: string, born: number, held: number, life = 40) => ({ n, t: 0, born, life, held });
  expect(strokeSay(w('Ada', 4, 5), 10, false)).toBe("Ada, 6 days old. She's held the hive 5 times.");
  expect(strokeSay(w('Bea', 9, 1), 10, false)).toBe("Bea, 1 day old. She's held the hive once.");
  expect(strokeSay(w('Cass', 8, 0), 10, false)).toBe("Cass, 2 days old. She hasn't had to fight yet.");
  expect(strokeSay(w('Dot', 10, 0), 10, false)).toBe('Dot. Today was her first day.');
  expect(strokeSay(w('Eve', -28, 4, 39), 10, false)).toBe('Eve, 38 days old. Her wings are nearly worn out.');
  expect(strokeSay(w('Ada', 4, 5), 10, true)).toBe('Ada again. She shuffles closer.');
});
