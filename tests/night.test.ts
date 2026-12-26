import { expect, test } from 'bun:test';
import { storyOf, type NightReport } from '../src/scripts/hive/night';

const quiet: NightReport = { day: 1, queen: 'Maud', gathered: 0, flowers: [], made: 0, spent: 0, built: 0, cost: 0, came: [], downed: 0, inside: 0, stolen: 0, banked: 0, bank: 0, raised: 1, onPollen: 0, tomorrow: 6, lost: [], died: [], wear: 0, mites0: 4, mites: 5, crowded: false };

test('the night tells a quiet day plainly', () => {
  const s = storyOf(quiet, '');
  expect(s.morning).toBe('No nectar came home this morning.');
  expect(s.afternoon).toBe('Nothing came for the hive.');
  expect(s.night).toContain('Queen Maud laid: <b>1</b> more bee in the morning.');
});

test('the night names the bees who died, and counts them past three', () => {
  const lost = ['Enid', 'Hester', 'Mags', 'Dot'].map((n) => ({ n, age: 20, how: 'fight' as const }));
  const day = { ...quiet, came: [['wasp', 9]] as [string, number][], downed: 5, inside: 4, stolen: 12 };
  expect(storyOf({ ...day, lost: lost.slice(0, 2) }, '').afternoon).toContain('<em>Enid and Hester</em> died holding the line.');
  expect(storyOf({ ...day, lost }, '').afternoon).toContain('4</b> bees died holding the line, <em>Enid and Hester</em> among them.');
});
