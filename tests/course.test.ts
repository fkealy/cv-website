import { expect, test } from 'bun:test';
import { another, courseOf, type Day, usualOf } from '../src/scripts/hive/course';
import { coldNow, coldOf, costs, outlook } from '../src/scripts/hive/winter';
import { JAR } from '../src/scripts/hive/honey';

const days: Day[] = [[1, 50, 9], [2, 80, 12], [3, 90, 15], [4, 100, 18]];

test('a usual day is the last 3, or what it was before there were any', () => {
  expect(usualOf(days)).toBe(90);
  expect(usualOf([], 70)).toBe(70);
});

test('the course: what there is, the mornings to come, and the bees on the way', () => {
  const c = courseOf({ pot: 300, bees: 18, perBee: 8, days, left: 3, nights: 3 });
  expect([c.pot, c.need]).toEqual([300 + 270, (18 + 9) * 8]); // 3 more bees a night eat too
  expect(c.spare).toBe(c.pot - c.need);
  expect([c.jars, c.part]).toEqual([1, c.spare - JAR]);
  // and that much more a day really does fill another
  const more = courseOf({ pot: 300 + c.more * 3, bees: 18, perBee: 8, days, left: 3, nights: 3 });
  expect(more.jars).toBe(2);
});

test('spending moves it, and the winter is told in bees', () => {
  const at = (pot: number) => courseOf({ pot, bees: 18, perBee: 8, days, left: 1, nights: 1 });
  expect(at(300).spare - at(260).spare).toBe(40);
  // 21 bees by then, and 168g to feed them. There's 90 to come
  expect([at(0).bees, at(0).short, at(0).lost]).toEqual([21, 78, 7]); // a third at most, as the harvest has it
  expect(at(0).feeds).toBe(80);
  expect(outlook(at(0))).toBe('About <b>14 of 21</b> bees will survive winter');
  expect(at(150).lost).toBe(0);
  expect(outlook(at(150))).not.toContain('winter'); // nobody's in trouble, so there's nothing to say about it
  expect(outlook(at(150))).toContain('not quite a jar');
  expect(outlook(at(600))).toContain('2 jars');
  // a price says who it costs, or else what it takes from the jars
  expect(costs(at(150), at(70))).toEqual({ cold: true, say: 'About <b>20 of 21</b> bees will survive winter' });
  expect(costs(at(600), at(300)).cold).toBe(false);
  expect(another(courseOf({ pot: 0, bees: 50, perBee: 8, days, left: 1, nights: 1 }))).toBe(''); // never asks for a day they couldn't have
});

test("there's no warning with days to go: it counts up who's fed, then it's the jars", () => {
  const at = (pot: number, left: number) => courseOf({ pot, bees: 14, perBee: 8, days: [[1, 20, 14]], left, nights: left });
  expect([at(50, 6).lost > 0, coldNow(at(50, 6))]).toEqual([true, 0]);
  expect(outlook(at(50, 6))).toBe('Winter in 6 days: <b>6 of 14</b> bees fed');
  expect(costs(at(50, 6), at(20, 6))).toEqual({ cold: false, say: 'Winter: 6 <i aria-label="to">→</i> <b>2</b> of 14 bees fed' });
  expect(outlook(at(700, 6))).toContain('at harvest');
  expect(coldNow(at(50, 2))).toBeGreaterThan(0); // 2 mornings left to put it right
});

test('frost comes with the first bee lost, and the worst winter there is is the coldest', () => {
  expect(coldOf(30, 0)).toBe(0);
  expect(coldOf(30, 1)).toBeGreaterThan(0.4);
  expect(coldOf(30, 5)).toBeLessThan(coldOf(30, 8));
  expect(coldOf(30, 10)).toBe(1);
});
