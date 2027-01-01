// What honey is for: the sums behind the jar, what it gets you, and the outposts.
import { expect, test } from 'bun:test';
import { GIFTS, giftsFor } from '../src/scripts/hive/gifts';
import { haul, inJars, JAR, jarNow, lootOf, sizeOf, SIZES } from '../src/scripts/hive/honey';
import { levelOf, startAt } from '../src/scripts/hive/harvest';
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

test('the jars: the winter eats first, and every gram after that counts', () => {
  const j = (pot: number) => jarNow(pot, 20, 8);
  expect(j(100)).toEqual({ need: 160, fed: 100, spare: 0, jars: 0, part: 0 });
  expect(j(160 + JAR)).toMatchObject({ jars: 1, part: 0 });
  // no cap: honey from any week goes in
  expect(j(2250)).toMatchObject({ spare: 2090, jars: 9, part: 2090 - 9 * JAR });
  for (let p = 0; p < 3000; p += 7) { const a = j(p); expect(a.fed + a.jars * JAR + a.part).toBe(p); }
  expect([sizeOf(JAR - 1), sizeOf(JAR), sizeOf(2 * JAR), sizeOf(4 * JAR), sizeOf(40 * JAR)]).toEqual([0, 1, 2, 3, 3]);
  expect(SIZES.map((x) => x.at)).toEqual([JAR, 2 * JAR, 4 * JAR]);
  expect([inJars(90), inJars(JAR), inJars(700)]).toEqual(['90g', '1 jar', '3 jars']);
});

test('a jar looks as full as it is', () => {
  expect(levelOf(0)).toBe(0);
  expect(levelOf(JAR / 2)).toBeCloseTo(0.5);
  expect(levelOf(JAR)).toBe(1);
  expect(levelOf(9 * JAR)).toBe(1);
});

test('the harvest never starts on jars that starve anybody', () => {
  for (const bees of [5, 20, 60]) for (const bank of [0, 100, 400, 900, 2000, 5000]) {
    const t = startAt(bank, bees);
    expect(bank - t).toBeGreaterThanOrEqual(Math.min(bank, bees * 16));
    if (bank >= JAR) expect(t % JAR).toBe(0);
  }
});

test('more jars get better things, nothing twice, and it runs out', () => {
  const best = (n: 1 | 2 | 3) => giftsFor(n, []).map((g) => g.size);
  expect(giftsFor(0, [])).toEqual([]);
  expect([best(1), best(2), best(3)]).toEqual([[1, 1, 1], [2, 2, 2], [3, 3, 3]]);
  expect(giftsFor(3, ['super']).map((g) => g.key)).not.toContain('super');
  expect(giftsFor(3, GIFTS.map((g) => g.key))).toEqual([]);
});

test('a grown-up post costs more pollen than a day in week 1 brings in', () => {
  for (const k of FORM_KEYS) { expect(FORMS[k].cost).toBeGreaterThanOrEqual(30); expect(FORMS[k].cost).toBeLessThanOrEqual(60); }
});
