import { expect, test } from 'bun:test';
import { afterWinter, isHarvest, mostOf, nightsTo, seasonOf, startAt } from '../src/scripts/hive/harvest';
import { honeyOf } from '../src/scripts/hive/mix';
import { toneOf } from '../src/scripts/hive/jars';

test('there is a harvest every 7th night', () => {
  expect([1, 5, 6, 7, 8, 14].map(nightsTo)).toEqual([6, 2, 1, 0, 6, 0]);
  expect([6, 7, 8, 14, 21].map(isHarvest)).toEqual([false, true, false, true, true]);
  expect([1, 7, 8, 14, 15].map(seasonOf)).toEqual([1, 1, 2, 2, 3]);
});

test('winter: what they need, who goes short, and nobody is wiped out', () => {
  expect(afterWinter(500, 100, 20, 8)).toEqual({ need: 160, eaten: 160, short: 0, lost: 0, left: 240 });
  expect(afterWinter(200, 100, 20, 8)).toEqual({ need: 160, eaten: 100, short: 60, lost: 6, left: 0 }); // a third at most
  expect(afterWinter(0, 0, 6).lost).toBe(1);
  expect(afterWinter(0, 0, 5).lost).toBe(0);
  // more in the jar never leaves more bees, or more to spend
  let was = afterWinter(300, 0, 24);
  for (let t = 10; t <= 300; t += 10) { const w = afterWinter(300, t, 24); expect(w.lost).toBeGreaterThanOrEqual(was.lost); expect(w.left).toBeLessThanOrEqual(was.left); expect(t + w.eaten + w.left).toBe(300); was = w; }
});

test('the jar holds what they made, never more than is there, and starts where nobody goes hungry', () => {
  // whole jars, or a bit of one if there isn't a jarful
  expect([mostOf(126), mostOf(5), mostOf(227), mostOf(900)]).toEqual([120, 0, 227, 681]);
  for (const bank of [0, 60, 300, 2000]) for (const bees of [4, 30]) {
    const t = startAt(bank, bees);
    expect(t).toBeLessThanOrEqual(mostOf(bank));
    expect(afterWinter(bank, t, bees).lost).toBe(afterWinter(bank, 0, bees).lost);
  }
});

test('one flower has to be nearly half of it to get its name on the jar', () => {
  expect(honeyOf({ heather: 9, clover: 1 }).name).toBe('Heather honey');
  expect(honeyOf({ heather: 4, clover: 3, borage: 3 }).name).toBe('Wildflower honey');
  expect(honeyOf({}).name).toBe('Honey');
  expect(honeyOf({ clover: 1, heather: 1 }).col).toMatch(/^#[0-9a-f]{6}$/);
});

test('a jar is as dark as its honey', () => {
  const of = (k: string) => toneOf(honeyOf({ [k]: 1 }).col);
  expect(of('willowherb')).toBe(0);
  expect(of('heather')).toBeGreaterThan(1.6);
  expect(of('clover')).toBeLessThan(of('lavender'));
  expect(of('lavender')).toBeLessThan(of('foxgloves'));
  expect(of('foxgloves')).toBeLessThan(of('heather'));
});
