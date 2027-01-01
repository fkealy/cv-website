import { expect, test } from 'bun:test';
import { type Day, usualOf } from '../src/scripts/hive/course';
import { jarNow } from '../src/scripts/hive/honey';
import { coldOf, fedOf, outlook } from '../src/scripts/hive/winter';

test('a usual day is the last 3, or what it was before there were any', () => {
  const days: Day[] = [[1, 50, 9], [2, 80, 12], [3, 90, 15], [4, 100, 18]];
  expect(usualOf(days)).toBe(90);
  expect(usualOf([], 70)).toBe(70);
});

test("how winter stands is 1 thing at a time: who's fed so far, then the jars", () => {
  const say = (pot: number, nights = 6) => outlook(jarNow(pot, 14, 16), 14, nights);
  expect(say(100)).toBe('Winter in 6 days: <b>6 of 14</b> bees fed');
  expect(say(100, 1)).toBe('Winter tomorrow night: <b>6 of 14</b> bees fed');
  expect(say(100, 0)).toBe('Winter tonight: <b>6 of 14</b> bees fed');
  expect(say(14 * 16 + 40)).toBe('All fed, and <b>40g</b> towards a 227g jar');
  expect(say(14 * 16 + 500)).toBe('All fed, and <b>2 jars</b> so far');
  // 1 more bee to feed, and it's back to them
  expect(outlook(jarNow(14 * 16, 15, 16), 15, 3)).toContain('14 of 15');
  for (let p = 0; p <= 224; p += 16) expect(fedOf(jarNow(p, 14, 16), 14)).toBe(p / 16);
});

test('frost comes with the first bee lost, and the worst winter there is is the coldest', () => {
  expect(coldOf(30, 0)).toBe(0);
  expect(coldOf(30, 1)).toBeGreaterThan(0.4);
  expect(coldOf(30, 5)).toBeLessThan(coldOf(30, 8));
  expect(coldOf(30, 10)).toBe(1);
});
