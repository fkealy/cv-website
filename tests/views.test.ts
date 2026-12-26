import { expect, test } from 'bun:test';
import { createViews, type Spot } from '../src/scripts/hive/views';

const make = () => { const seen: Spot[] = []; const v = createViews((now) => seen.push(now)); return { v, seen }; };

test('back retraces the way in: menu, apiary, inside a hive', () => {
  const { v } = make();
  v.go({ height: 'meadow', sheet: 'menu' });
  v.open({ height: 'apiary' });
  v.open({ height: 'inside', sheet: 'book', hive: 'a1' });
  expect(v.behind).toBe('apiary');
  expect(v.back()).toEqual({ height: 'apiary' });
  expect(v.back()).toEqual({ height: 'meadow', sheet: 'menu' });
  expect(v.back()).toEqual({ height: 'meadow', sheet: 'menu' });
});

test('changing tabs keeps the way back, and starting a day drops it', () => {
  const { v, seen } = make();
  v.go({ height: 'meadow', sheet: 'pause' });
  v.open({ height: 'meadow', sheet: 'book' });
  v.swap({ height: 'apiary' });
  expect(v.from).toEqual({ height: 'meadow', sheet: 'pause' });
  v.go({ height: 'meadow' });
  expect(v.from).toBeUndefined();
  expect(seen).toHaveLength(4);
});
