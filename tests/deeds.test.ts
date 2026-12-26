import { expect, test } from 'bun:test';
import { addDay, deeds0, knownFor, newRecord, queenOf, recordsOf, type Reigned, reignStory } from '../src/scripts/hive/deeds';
import type { Fallen, Royal } from '../src/scripts/hive/saves';

const queen = (id: string, more: Partial<Royal> = {}): Royal => ({ id, n: id, mum: null, at: 0, day: 1, col: id, ...more });
const day = (n: number, more = {}) => ({ day: n, honey: 0, stopped: 0, lost: 0, away: false, ...more });
const where = () => 'in the meadow';

test("a queen's best and hardest days are kept, and a day played twice counts once", () => {
  const l = queen('Maud', { deeds: deeds0(1, true) });
  addDay(l, day(1, { honey: 20, stopped: 5 }));
  addDay(l, day(2, { honey: 12, stopped: 30, lost: 2 }));
  addDay(l, day(2, { honey: 99, lost: 9 }));
  expect(l.deeds).toEqual({ full: true, last: 2, lost: 2, honey: [20, 1], stopped: [30, 2], hard: { day: 2, lost: 2, stopped: 30, away: false } });
});

test('records belong to queens, and a tie stays with the first', () => {
  const all: Reigned[] = [{ l: queen('Edith'), days: 9, raised: 12 }, { l: queen('Louisa'), days: 9, raised: 13 }];
  expect(recordsOf(all).map((b) => [b.key, b.l.n, b.say])).toEqual([['days', 'Edith', '9 days'], ['raised', 'Louisa', '13']]);
  expect(knownFor(all[0], all, false)).toBe('Longest reign: 9 days');
});

test("'never lost a bee' is only said when every day was written down", () => {
  const all: Reigned[] = [{ l: queen('Edith'), days: 9, raised: 90 }, { l: queen('Ivy', { deeds: deeds0(1, true) }), days: 5 }, { l: queen('Peg', { deeds: deeds0(3, false) }), days: 5 }];
  expect(knownFor(all[1], all, true)).toBe('Never lost a bee');
  expect(knownFor(all[2], all, true)).toBe('Reigned 5 days');
});

test('the night says when a record goes, once', () => {
  const edith: Reigned = { l: queen('Edith'), days: 5 }, at = (days: number): Reigned[] => [edith, { l: queen('Louisa', { mum: 'Edith' }), days }];
  expect(newRecord(at(4), at(5), 'Louisa')).toBe('');
  expect(newRecord(at(5), at(6), 'Louisa')).toBe("Queen Louisa has now reigned longer than any queen you've had.");
  expect(newRecord(at(6), at(7), 'Louisa')).toBe('');
  // past her mother, with an aunt still ahead
  const aunt: Reigned = { l: queen('Mabel'), days: 20 };
  expect(newRecord([aunt, ...at(5)], [aunt, ...at(6)], 'Louisa')).toBe('Queen Louisa has now held longer than her mother, Queen Edith.');
  // the first queen of all has nobody to beat
  expect(newRecord([{ l: edith.l, days: 1 }], [{ l: edith.l, days: 2 }], 'Edith')).toBe('');
});

test('a reign is told in order, and old saves only say what they know', () => {
  const edith = queen('Edith', { deeds: { full: true, last: 6, lost: 1, honey: [40, 3], hard: { day: 5, lost: 1, stopped: 20, away: false } }, moved: [[7, 1]] });
  const all: Reigned[] = [{ l: edith, days: 8 }, { l: queen('Louisa', { mum: 'Edith', day: 7 }), days: 1 }, { l: queen('Agnes', { end: 'Her hive was given up' }) }];
  const fell: Fallen[] = [{ n: 'Mags', age: 20, day: 5, how: 'Lost defending the hive', q: 'Edith' }];
  expect(reignStory(all[0], all, where, fell).map((m) => m.day)).toEqual([1, 3, 5, 7, 7]);
  expect(reignStory(all[0], all, where, fell)[2].text).toBe("Her hardest day. Mags didn't come home. The rest stopped 20 raiders.");
  expect(reignStory(all[2], all, where, []).map((m) => m.text)).toEqual(['Began in the meadow, the first of her family.', 'Her hive was given up.']);
});

test('a bee from an old save is matched to the queen of her hive that day', () => {
  const line = [queen('Edith', { col: 'a' }), queen('Louisa', { col: 'a', day: 5 }), queen('Ivy', { col: 'b' })];
  const bee = (d: number, col?: string) => queenOf({ n: 'Dot', age: 9, day: d, how: '', col }, line);
  expect([bee(4, 'a'), bee(5, 'a'), bee(9, 'b'), bee(3)]).toEqual(['Edith', 'Louisa', 'Ivy', undefined]);
});
