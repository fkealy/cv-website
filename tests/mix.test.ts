// What's in the honey, and when it's pure.
import { expect, test } from 'bun:test';
import { FLORA } from '../src/scripts/hive/flora';
import { GUIDE } from '../src/scripts/hive/guide';
import { JAR } from '../src/scripts/hive/honey';
import { collection, honeyOf, HONEYS, mixSay, pct, PURE, pureJars, pureSoFar, worthOf } from '../src/scripts/hive/mix';
import type { Jar } from '../src/scripts/hive/saves';

const sum = (mix: [string, number][]) => mix.reduce((a, [, s]) => a + s, 0);

test('every flower in the game makes a honey, and has a colour for the bar', () => {
  expect([...HONEYS].sort()).toEqual(Object.keys(FLORA).sort());
  for (const k of HONEYS) expect(GUIDE.find((g) => g.key === k)?.col).toMatch(/^#/);
});

test('3 quarters from one flower and a full jar is pure', () => {
  expect(honeyOf({ gorse: 75, heather: 25 }, 400, JAR)).toMatchObject({ key: 'gorse', name: 'Pure gorse honey', pure: true });
  expect(honeyOf({ gorse: 74, heather: 26 }, 400, JAR)).toMatchObject({ name: 'Gorse honey', pure: false });
  expect(honeyOf({ gorse: 100 }, 400, JAR - 1).pure).toBe(false);
  expect(honeyOf({ apple: 1 }, 400, JAR).name).toBe('Pure apple blossom honey');
});

test('older honey waters it down, and the most jars that stay pure is right to the jar', () => {
  const f = { gorse: 90, clover: 10 };
  expect(honeyOf(f, 300, 300).mix.map(([k]) => k)).toEqual(['gorse', 'clover']);
  expect(honeyOf(f, 300, 900)).toMatchObject({ name: 'Wildflower honey', pure: false });
  expect(honeyOf(f, 300, 900).mix.at(-1)![0]).toBe('old');
  for (const made of [100, 227, 300, 700, 1500]) {
    const n = pureJars(f, made);
    if (n) expect(honeyOf(f, made, n * JAR).pure).toBe(true);
    expect(honeyOf(f, made, (n + 1) * JAR).pure).toBe(false);
  }
  expect(pureJars({ gorse: 7, clover: 3 }, 5000)).toBe(0);
});

test('the shares always come to the whole of it, and never say 75 before it is', () => {
  for (const [made, n] of [[1e9, 0], [300, 900], [500, 227]]) expect(sum(honeyOf({ heather: 3, gorse: 5, clover: 2, foxgloves: 1 }, made, n).mix)).toBeCloseTo(1);
  expect(pct(0.7499)).toBe(74);
  expect(pct(PURE)).toBe(75);
  expect(mixSay(honeyOf({ gorse: 62, heather: 30, clover: 8 }).mix)).toBe('62% gorse, 30% heather, 8% clover');
  for (const w of [[1, 1, 1], [5, 3, 2, 1, 1]]) expect(mixSay(honeyOf(Object.fromEntries(w.map((v, i) => [HONEYS[i], v]))).mix).match(/\d+/g)!.reduce((a, v) => a + Number(v), 0)).toBe(100);
  expect(mixSay([])).toBe('');
});

test('a pure jar counts as the next size up, and there is nothing past the biggest', () => {
  expect([worthOf(0, true), worthOf(JAR, false), worthOf(JAR, true), worthOf(2 * JAR, true), worthOf(4 * JAR, true)]).toEqual([0, 1, 2, 3, 3]);
});

test('the 15: a pure jar fills one in once, and jars from before the mix was kept do no harm', () => {
  const jar = (o: Partial<Jar>): Jar => ({ n: JAR, key: 'gorse', name: '', col: '#000000', say: '', q: '', day: 7, season: 1, at: 0, home: [1, 1], when: 0, ...o });
  expect([HONEYS.length, pureSoFar([])]).toEqual([15, 0]);
  const all = [jar({}), jar({ mix: [['gorse', 0.6], ['clover', 0.4]] }), jar({ key: 'ivy', pure: true, mix: [['ivy', 0.8]] }), jar({ key: 'ivy', pure: true, mix: [['ivy', 0.9]] })];
  expect(pureSoFar(all)).toBe(1);
  expect(collection(all).find((c) => c.key === 'gorse')).toMatchObject({ pure: false, best: 0.6 });
});
