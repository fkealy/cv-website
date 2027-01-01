import { expect, test } from 'bun:test';
import { another, courseOf, type Day, headed, usualOf, weekHTML } from '../src/scripts/hive/course';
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

test('spending moves it, and running short is said first', () => {
  const at = (pot: number) => courseOf({ pot, bees: 18, perBee: 8, days, left: 1, nights: 1 });
  expect(at(300).spare - at(260).spare).toBe(40);
  expect(headed(at(0))).toContain('short for the winter');
  expect(headed(at(150))).toContain('not quite a jar');
  expect(headed(at(600))).toContain('2 jars');
  expect(another(courseOf({ pot: 0, bees: 50, perBee: 8, days, left: 1, nights: 1 }))).toBe(''); // never asks for a day they couldn't have
});

test('the week has 7 cells, whichever season it is, and a day nobody wrote down is left empty', () => {
  const c = courseOf({ pot: 300, bees: 18, perBee: 8, days: [[9, 80, 12]], left: 5, nights: 5 });
  const html = weekHTML([[9, 80, 12]], 9, { jars: 0, part: 40 }, c);
  expect(html.match(/<li/g)?.length).toBe(7);
  expect(html.match(/is-to/g)?.length).toBe(5);
  expect(html).toContain('day 9, 80g');
});
