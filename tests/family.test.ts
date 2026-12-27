import { expect, test } from 'bun:test';
import { bedsAt, familyOf, flowerOf } from '../src/scripts/hive/family';
import type { Royal } from '../src/scripts/hive/saves';

const q = (id: string, mum: string | null, day = 1): Royal => ({ id, n: id, mum, at: 0, day, col: '' });
const read = (line: Royal[]) => familyOf(line).map((k) => `${k.l.id}:${k.kin ?? 'new'}`).join(' ');

test('queens run mother to daughter, one family at a time', () => {
  // Ada had Bea and Cass; Bea had Dot, who had Enid. Flo's no relation
  const line = [q('Ada', null), q('Flo', null), q('Cass', 'Ada', 9), q('Bea', 'Ada', 4), q('Dot', 'Bea', 6), q('Enid', 'Dot', 8), q('Gert', 'Bea', 7)];
  expect(read(line)).toBe('Ada:new Bea:daughter Dot:daughter Enid:daughter Gert:aunt Cass:aunt Flo:new');
  expect(familyOf(line).map((k) => k.root.id)).toEqual(['Ada', 'Ada', 'Ada', 'Ada', 'Ada', 'Ada', 'Flo']);
});

test('sisters, a mother nobody wrote down, and a loop', () => {
  expect(read([q('Ada', null), q('Bea', 'Ada', 2), q('Cass', 'Ada', 3)])).toBe('Ada:new Bea:daughter Cass:sister');
  expect(read([q('Bea', 'gone')])).toBe('Bea:new');
  expect(familyOf([q('Ada', 'Bea'), q('Bea', 'Ada')]).length).toBe(2);
});

test("a queen's flower is always the same one, and never her mother's", () => {
  const line = Array.from({ length: 200 }, (_, i) => q(`q${i}`, i ? `q${i - 1}` : null, i + 1));
  const all = line.map((l) => flowerOf(line, l.id));
  all.forEach((f, i) => { expect(f).toBeGreaterThanOrEqual(0); if (i) expect(f).not.toBe(all[i - 1]); });
  expect(new Set(all).size).toBe(6);
  expect(flowerOf([q('Ada', 'Bea'), q('Bea', 'Ada')], 'Ada')).toBeGreaterThanOrEqual(0); // a loop
});

test('her flowers count the days she was here, and her mother left some', () => {
  const ada = { ...q('Ada', null, 1), col: 'h1', endDay: 9 }, bea = { ...q('Bea', 'Ada', 9), col: 'h1' };
  const say = (b: ReturnType<typeof bedsAt>) => b.map((x) => `${x.id}:${x.days}${x.now ? ' now' : ''}`).join(', ');
  expect(say(bedsAt([ada, bea], 'h1', 'Bea', 0, 12))).toBe('Bea:3 now, Ada:8');
  // Ada swarmed on day 5 to place 2. Her daughter Cass kept the old hive
  const gone: Royal = { ...q('Ada', null, 1), col: 'h1', moved: [[5, 2]] }, cass = { ...q('Cass', 'Ada', 5), col: 'h2' };
  expect(say(bedsAt([gone, cass], 'h1', 'Ada', 2, 8))).toBe('Ada:3 now');
  expect(say(bedsAt([gone, cass], 'h2', 'Cass', 0, 8))).toBe('Cass:3 now, Ada:4');
  expect(say(bedsAt([gone], 'h1', 'Ada', 2, 5))).toBe('Ada:0 now');
});
