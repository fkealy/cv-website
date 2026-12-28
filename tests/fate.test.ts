import { expect, test } from 'bun:test';
import { fateOf, sayOf, tagOf } from '../src/scripts/hive/fate';

test('a hive falls on its 2nd bad day, unless there is a spare queen', () => {
  expect(fateOf(25, 10, false, 0)).toEqual({ k: 'overrun', lost: 4, weak: true, lvl: 2 });
  expect(fateOf(25, 10, true, 0)).toEqual({ k: 'falls', lost: 10, weak: false, lvl: 2 });
  expect(fateOf(25, 10, true, 1)).toEqual({ k: 'spare', lost: 5, weak: false, lvl: 2 });
});
test('a quiet day mends a weakened hive, a close one does not', () => {
  expect(fateOf(1, 10, true, 0)).toEqual({ k: 'fine', lost: 0, weak: false, lvl: 0 });
  expect(fateOf(16, 10, true, 0)).toEqual({ k: 'bees', lost: 4, weak: true, lvl: 1 });
  expect(fateOf(19.6, 10, false, 0).k).toBe('overrun');
});
test('it says what happens', () => {
  expect(tagOf(fateOf(5, 10, false, 0))).toBe('Loses 1 bee without you');
  expect(tagOf(fateOf(99, 10, true, 0))).toBe('Falls without you');
  expect(sayOf(fateOf(1, 10, true, 0), true)).toBe('They hold. Back to full strength, too.');
});
