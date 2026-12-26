import { afterEach, beforeEach, expect, test } from 'bun:test';
import { openGame, play, seed } from './hive-harness';

const real = Math.random;
beforeEach(() => localStorage.clear());
afterEach(() => { Math.random = real; });

// The same seed must play the same way. If a change is meant to alter the
// balance, look the new numbers over, then run `bun test -u`
for (const [name, o] of Object.entries({
  'aims and builds': { aim: true, build: true },
  'aims, builds nothing': { aim: true, build: false },
  'builds, never touches the controls': { aim: false, build: true },
})) test(`plays the same: ${name}`, async () => {
  seed(7);
  expect(play(await openGame(), { days: 8, ...o })).toMatchSnapshot();
}, 120000);

test('a colony is still there after a reload', async () => {
  seed(3);
  const a = await openGame();
  play(a, { days: 2, aim: true, build: true });
  const was = { day: a.probe.day, bees: a.probe.bees, towers: a.probe.towers.length, bank: a.probe.save.bank, place: a.probe.place };
  a.game.stop();
  const b = await openGame();
  b.probe.beginDays(false, false, null);
  expect({ day: b.probe.day, bees: b.probe.bees, towers: b.probe.towers.length, bank: b.probe.save.bank, place: b.probe.place }).toEqual(was);
}, 60000);

test('a save from before there were several colonies still loads', async () => {
  localStorage.setItem('fk-hive-game', JSON.stringify({ best: 90, bestDay: 6, bank: 55, up: { bees: 1, stings: 2 }, guide: ['wasp'] }));
  localStorage.setItem('fk-hive-run', JSON.stringify({ day: 6, base: 9, honey: 90, reducer: true, dmg: 1, fireEvery: 0.4, towers: [{ slot: 1, kind: 'guard', lvl: 2 }] }));
  const { probe } = await openGame();
  probe.beginDays(false, false, null);
  expect(probe.day).toBe(6);
  expect(probe.towers.map(({ slot, kind, lvl }) => ({ slot, kind, lvl }))).toEqual([{ slot: 1, kind: 'guard', lvl: 2 }]);
  expect(probe.save).toMatchObject({ bank: 55, bestDay: 6, up: { bees: 1, stings: 2, heat: 0, floor: 0, farmer: 0 } });
  expect(probe.reducer).toBe(true);
});
