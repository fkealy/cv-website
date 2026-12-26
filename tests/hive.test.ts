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

test('back always gets out: apiary, inside a hive, and Esc', async () => {
  seed(5);
  let left = false;
  const { root, probe, game } = await openGame(() => { left = true; });
  const click = (sel: string) => (root.querySelector(sel) as HTMLElement).click();
  const esc = () => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }));
  probe.beginDays(true, false, null);
  game.stop(); game.start(); // leave and come back: a colony on the go, at the menu
  click('.hg-menu [data-book="map"]');
  expect(probe.views.at.height).toBe('apiary');
  click('.hg-ap3-tag');
  click('[data-ap3-in]');
  expect(probe.views.at).toMatchObject({ height: 'inside', sheet: 'book' });
  click('[data-colony-back]');
  expect(probe.views.at.height).toBe('apiary');
  for (let i = 0; i < 3 && probe.views.at.height === 'apiary'; i++) esc();
  expect(probe.views.at).toEqual({ height: 'meadow', sheet: 'menu' });
  expect(left).toBe(false);
});

test('inside the hive at night: the lost are named, and honey spent leaves the comb', async () => {
  seed(9);
  const open = await openGame(), { root, probe } = open;
  play(open, { days: 1, aim: true, build: false, stopAtNight: true });
  expect(probe.views.at).toEqual({ height: 'inside', sheet: 'night' });
  expect(root.querySelectorAll('.hg-ncomb [data-cell]').length).toBe(probe.bees + 1); // everyone alive, and the queen
  const names = [...root.querySelectorAll('.hg-gone-name')].map((x) => x.textContent);
  expect(names.length).toBeGreaterThanOrEqual(probe.today.lost);
  probe.save.bank = 500;
  for (let i = 0; i < 4 && (root.querySelector('[data-petals]') as HTMLElement).hidden; i++) (root.querySelector('[data-morning]') as HTMLElement).click();
  (root.querySelector('[data-petal="stings"]') as HTMLElement).click();
  (root.querySelector('[data-petal-buy]') as HTMLElement).click();
  expect(probe.save.bank).toBe(470);
  expect(probe.save.up.stings).toBe(1);
});

test('from one hive to the next, by way of the apiary', async () => {
  seed(5);
  const bees = { breed: 'amm', hive: 'national', keeper: { hair: 0, face: 0, suit: 0, looks: 50, name: '' } } as const;
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const open = await openGame(undefined, false), { root, probe } = open;
  const click = (sel: string) => (root.querySelector(sel) as HTMLElement).click();
  const esc = () => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }));
  probe.beginDays(true, false, bees);
  probe.beginDays(true, true, bees); // a second colony, so the night ends at the apiary
  play(open, { days: 1, aim: true, build: false, stopAtNight: true });
  expect(probe.phase).toBe('night');
  for (let i = 0; i < 8 && !root.querySelector('.hg-nightin.is-leaving'); i++) {
    if ((root.querySelector('[data-morning]') as HTMLButtonElement).disabled) { click('[data-roll-go]'); await wait(1000); }
    click('[data-morning]');
  }
  click('[data-morning]'); // a second tap on the way out changes nothing
  expect(probe.phase).toBe('night');
  await wait(500);
  expect(probe.views.at.height).toBe('apiary');
  (root.querySelector('.hg-ap3-tag:not(.is-active)') as HTMLElement).click();
  click('[data-play]');
  click('[data-play]');
  esc(); // too late to turn round
  expect(probe.views.at.height).toBe('apiary');
  await wait(1150);
  expect(probe.views.at).toEqual({ height: 'meadow' });
  expect(probe.phase as string).toBe('forage');
  expect(root.querySelectorAll('[inert], .is-diving, .is-leaving').length).toBe(0);
}, 20000); // the animations run here, so it's slower than the rest
