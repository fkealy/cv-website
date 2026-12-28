// What honey is for: the sums behind the jar, what it gets you, and the outposts.
import { expect, test } from 'bun:test';
import { GIFTS, giftsFor } from '../src/scripts/hive/gifts';
import { haul, jarNow, lootOf, sizeOf, SIZES } from '../src/scripts/hive/honey';
import { startAt } from '../src/scripts/hive/harvest';
import { FORM_KEYS, FORMS } from '../src/scripts/hive/posts';

test('a bigger colony brings in more, up to a point', () => {
  expect(haul(4)).toBe(1);
  expect(haul(30)).toBeGreaterThan(haul(15));
  expect(haul(60)).toBeGreaterThan(2);
  expect(haul(90)).toBe(haul(60));
});

test('raiders are worth less and less, and never the main income', () => {
  expect(lootOf(0)).toBe(0);
  expect(lootOf(15)).toBeGreaterThan(8);
  expect(lootOf(700)).toBeLessThan(60);
  for (let n = 1; n < 700; n++) expect(lootOf(n)).toBeGreaterThan(lootOf(n - 1));
});

test('the jar: the winter eats first, spending lowers it, and it fills to the next size', () => {
  const j = (pot: number) => jarNow(pot, 2000, 20, 8);
  expect(j(100)).toMatchObject({ need: 160, fed: 100, spare: 0, size: 0 });
  expect(j(160).level).toBeCloseTo(j(160).line);
  expect(j(300).level).toBeGreaterThan(j(260).level - 0.6);
  for (let p = 0; p < 1200; p += 10) expect(j(p + 10).spare).toBeGreaterThanOrEqual(j(p).spare);
  expect(sizeOf(SIZES[1].at)).toBe(2);
  expect(sizeOf(SIZES[1].at - 1)).toBe(1);
});

test('the harvest never starts on a jar that starves anybody', () => {
  for (const bees of [5, 20, 60]) for (const bank of [0, 100, 400, 900, 2000]) expect(bank - startAt(5000, bank, bees)).toBeGreaterThanOrEqual(Math.min(bank, bees * 8));
});

test('a bigger jar gets better things, nothing twice, and it runs out', () => {
  const best = (n: 1 | 2 | 3) => giftsFor(n, []).map((g) => g.size);
  expect(giftsFor(0, [])).toEqual([]);
  expect([best(1), best(2), best(3)]).toEqual([[1, 1, 1], [2, 2, 2], [3, 3, 3]]);
  expect(giftsFor(3, ['super']).map((g) => g.key)).not.toContain('super');
  expect(giftsFor(3, GIFTS.map((g) => g.key))).toEqual([]);
});

test('a grown-up post costs 200 to 400', () => {
  for (const k of FORM_KEYS) { expect(FORMS[k].cost).toBeGreaterThanOrEqual(200); expect(FORMS[k].cost).toBeLessThanOrEqual(400); }
});
