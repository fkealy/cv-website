import { expect, test } from 'bun:test';
import { onFarm, seasonDay } from '../src/scripts/hive/farm';

test('the season is ploughed on day 1, cut on day 7, and starts again on day 8', () => {
  expect([1, 2, 7, 8, 14, 15].map(seasonDay)).toEqual([0, 1, 6, 0, 6, 0]);
});

test('the farm is past the hedge, on one side', () => {
  expect(onFarm(20, -80)).toBe(true);
  expect(onFarm(-20, -80)).toBe(false); // the cottage's side
  expect(onFarm(8, -40)).toBe(false); // the meadow itself
});
