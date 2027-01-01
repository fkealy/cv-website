import { expect, test } from 'bun:test';
import { courseOf } from '../src/scripts/hive/course';
import { jarNow } from '../src/scripts/hive/honey';
import type { NightReport } from '../src/scripts/hive/night';
import { jarsFor, slidesOf, type Told } from '../src/scripts/hive/wrapped';

const quiet: NightReport = { day: 1, queen: 'Maud', gathered: 0, flowers: [], made: 0, spent: 0, built: 0, cost: 0, came: [], downed: 0, inside: 0, stolen: 0, banked: 0, bank: 0, raised: 1, onPollen: 0, tomorrow: 6, lost: [], died: [], wear: 0, mites0: 4, mites: 5, cell: 0 };

const toldOf = (pot: number, made: number, more: Partial<Told> = {}): Told => ({ was: jarNow(pot - made, 10, 8), now: jarNow(pot, 10, 8), course: courseOf({ pot, bees: 10, perBee: 8, days: [[1, 60, 10]], left: 4, nights: 0 }), on: 7, notes: [], queen: 'Maud', ...more });
const textOf = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('the night opens on the honey, and a quiet day has no raid in it', () => {
  const s = slidesOf(quiet, toldOf(30, 0));
  expect(s.map((x) => x.key)).toEqual(['honey', 'bees']);
  expect(textOf(s[0].html)).toContain('0 Honey made');
  expect(textOf(s[1].html)).toContain('6 Bees in the morning Queen Maud laid 1 more.');
});

test('the raid slide says who came, who got in and who died, in 2 lines at most', () => {
  const lost = ['Enid', 'Hester', 'Mags', 'Dot'].map((n) => ({ n, age: 20, how: 'fight' as const }));
  const day = { ...quiet, made: 32, came: [['wasp', 9]] as [string, number][], downed: 5, inside: 4, stolen: 12, broke: 1, best: ['A guard post', 3] as [string, number] };
  const raid = (r: NightReport) => slidesOf(r, toldOf(30, 32)).find((x) => x.key === 'raid')!.html;
  expect(textOf(raid({ ...day, lost: lost.slice(0, 2) }))).toContain('4 got in.');
  expect(textOf(raid({ ...day, lost: lost.slice(0, 2) }))).toContain('Enid and Hester died holding the line. 1 guard post torn down. Mend it at midday.');
  expect(raid({ ...day, lost })).not.toContain('stopped the most');
  expect(textOf(raid({ ...day, lost }))).toContain('4 bees died holding the line.');
  expect(raid(day).match(/class="is-in"/g)?.length).toBe(4);
  expect(textOf(slidesOf(day, toldOf(30, 32))[0].html)).toContain('12 stolen.');
});

test('the jars go up by what was made, and never past 3 of them', () => {
  const [winter, jar] = jarsFor(toldOf(100, 40));
  expect([winter.was, winter.now, winter.says]).toEqual([60 / 80, 1, 'Full']);
  expect([jar.was, jar.says]).toEqual([0, '20 of 227g']);
  expect(jar.to).toBeGreaterThan(jar.now);
  const many = jarsFor(toldOf(80 + 227 * 6 + 10, 10));
  expect(many.length).toBe(3);
  expect(many[0].name).toMatch(/^\d jars$/);
});
