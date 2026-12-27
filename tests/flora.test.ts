import { expect, test } from 'bun:test';
import { barsOf, FLORA } from '../src/scripts/hive/flora';
import { GUIDE } from '../src/scripts/hive/guide';
import { cellsOf } from '../src/scripts/hive/world';

const flowers = GUIDE.filter((g) => g.kind === 'flower').map((g) => g.key);

test('every flower in the guide has a page, and nothing else does', () => {
  expect(Object.keys(FLORA).sort()).toEqual([...flowers].sort());
  for (const f of Object.values(FLORA)) expect(f.months).toMatch(/^(?=.*[12])[012]{12}$/);
});

test('every flower has a home on the map, bar oilseed rape, which has none', () => {
  for (const k of flowers) expect([k, cellsOf(k).some((c) => c.is === 'native')]).toEqual([k, k !== 'rape']);
  expect(cellsOf('rape').some((c) => c.is === 'taken')).toBe(true);
  expect(cellsOf('willowherb').some((c) => c.is === 'taken')).toBe(false);
});

test('poppies have no nectar, and the bars never run over', () => {
  expect(barsOf({ nectar: 0.6, sip: 1, pollen: 1 }).map((b) => b.say)).toEqual(['None', 'Lots', 'Steady']);
  for (const b of barsOf({ nectar: 9, sip: 9, pollen: 0.5 })) expect(b.k).toBeLessThanOrEqual(1);
});
