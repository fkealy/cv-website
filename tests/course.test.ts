import { expect, test } from 'bun:test';
import { another, courseOf, type Day, usualOf } from '../src/scripts/hive/course';
import { costs, forJars, marksOf, survive } from '../src/scripts/hive/winter';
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
  expect([survive(at(0)), forJars(at(0))]).toEqual(["About <b>7 bees</b> won't survive winter", 'No honey left for a jar']);
  expect([survive(at(150)), at(150).lost]).toEqual(['All your bees survive winter', 0]);
  expect(forJars(at(150))).toContain('not quite a jar');
  expect(forJars(at(600))).toContain('2 jars');
  // a price says who it costs, or else what it takes from the jars
  expect(costs(at(150), at(70))).toEqual({ bees: true, say: "About <b>1 bee</b> won't survive winter" });
  expect(costs(at(600), at(300)).bees).toBe(false);
  expect(another(courseOf({ pot: 0, bees: 50, perBee: 8, days, left: 1, nights: 1 }))).toBe(''); // never asks for a day they couldn't have
});

test('the row of bees always shows somebody missing when somebody is', () => {
  expect(marksOf(6, 1)).toEqual({ n: 6, out: 1 });
  expect(marksOf(60, 1)).toEqual({ n: 12, out: 1 });
  expect(marksOf(60, 20)).toEqual({ n: 12, out: 4 });
  expect(marksOf(30, 0).out).toBe(0);
});
