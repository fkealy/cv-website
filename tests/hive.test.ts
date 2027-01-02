import { afterEach, beforeEach, expect, test } from 'bun:test';
import { blank, openGame, play, seed } from './hive-harness';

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

test('the title goes straight to today, and a touch beside it lifts it off the apiary', async () => {
  seed(5);
  const { root, probe, game } = await openGame();
  const $ = (sel: string) => root.querySelector(sel) as HTMLElement;
  expect($('[data-title-look]').hidden).toBe(true); // nothing to look round yet
  $('[data-menu]').click();
  expect(probe.views.at.sheet).toBe('menu');
  probe.beginDays(true, false, BEES);
  probe.beginDays(true, true, BEES);
  const day = () => JSON.parse(localStorage.getItem('fk-hive-world')!), at = day().active;
  game.stop(); game.start();
  $('[data-menu]').click();
  expect(probe.views.at).toEqual({ height: 'apiary' });
  game.stop(); game.start();
  expect($('[data-start-t]').textContent).toMatch(/^Day 1 with Queen /);
  $('[data-start]').click();
  expect(probe.views.at).toEqual({ height: 'meadow' });
  expect(probe.phase).toBe('forage');
  expect(day().active).toBe(at);
});

test('back always gets out: apiary, inside a hive, and Esc', async () => {
  seed(5);
  let left = false;
  const { root, probe, game } = await openGame(() => { left = true; });
  const click = (sel: string) => (root.querySelector(sel) as HTMLElement).click();
  const esc = () => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }));
  probe.beginDays(true, false, null);
  game.stop(); game.start(); // leave and come back: a colony on the go, at the menu
  expect(probe.views.at).toEqual({ height: 'apiary', sheet: 'menu' });
  click('[data-title-look]');
  expect(probe.views.at.height).toBe('apiary');
  click('.hg-ap3-tag');
  click('[data-ap3-in]');
  expect(probe.views.at).toMatchObject({ height: 'inside', sheet: 'look' });
  expect(root.querySelectorAll('[data-night] [data-cell]').length).toBe(probe.bees + 1); // her and every daughter
  click('[data-look-back]');
  expect(probe.views.at.height).toBe('apiary');
  for (let i = 0; i < 3 && !probe.views.at.sheet; i++) esc();
  expect(probe.views.at).toEqual({ height: 'apiary', sheet: 'menu' });
  // everything else at home comes back to it too
  for (const sel of ['.hg-ap3-tag.is-shed', '[data-ap3-saves]']) {
    click('[data-title-look]');
    click(sel);
    expect(probe.views.at.sheet).toBeDefined();
    esc();
    expect(probe.views.at).toEqual({ height: 'apiary' });
    esc();
    expect(probe.views.at).toEqual({ height: 'apiary', sheet: 'menu' });
  }
  // the shed's on the map, with the guide, the jars and the queens in it, and Esc goes out the way you came
  click('[data-title-look]');
  click('.hg-ap3-tag.is-shed');
  expect(probe.views.at).toEqual({ height: 'apiary', sheet: 'pause' });
  for (const sel of ['[data-pause-guide]', '[data-shed-jars]', '[data-shed-line]']) {
    click(sel);
    expect(probe.views.at.sheet).toBe('book');
    esc();
    expect(probe.views.at.sheet).toBe('pause');
  }
  esc();
  expect(probe.views.at).toEqual({ height: 'apiary' });
  click('.hg-ap3-tag.is-shed');
  click('[data-shed-out]'); // the drawing on the wall is the other way out
  expect(probe.views.at).toEqual({ height: 'apiary' });
  expect(left).toBe(false);
});

test('the shed: a pause is spent in it, and the map in it is only to look at', async () => {
  seed(9);
  const { root, probe } = await openGame(), $ = (s: string) => root.querySelector(s) as HTMLElement;
  $('[data-title-look]').click();
  play({ root, probe } as never, { days: 0 } as never);
  if (probe.phase !== 'forage') { $('[data-start]').click(); $('[data-play]')?.click(); }
  const at = [probe.phase, probe.day];
  $('.hg').classList.add('is-flight'); // mid first flight, which hides all there is over the view
  $('[data-pause-open]').click();
  expect($('.hg').classList.contains('is-flight')).toBe(false);
  expect([probe.views.at.sheet, probe.paused]).toEqual(['pause', true]);
  $('[data-shed-out]').click();
  expect(probe.views.at).toEqual({ height: 'apiary' });
  expect($('[data-play]')).toBeNull();
  $('.hg-ap3-tag').click();
  expect($('[data-ap3-in-shed]')).toBeTruthy(); // nothing to pick
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }));
  expect(probe.views.at).toEqual({ height: 'meadow', sheet: 'pause' });
  $('[data-resume]').click();
  expect([probe.views.at.sheet, probe.paused, probe.phase, probe.day]).toEqual([undefined, false, ...at]);
});

test('the shed: post comes for what has happened, and stays opened', async () => {
  seed(9);
  const { root, probe } = await openGame(), $ = (s: string) => root.querySelector(s) as HTMLElement;
  $('[data-title-look]').click();
  $('.hg-ap3-tag.is-shed').click();
  expect($('[data-shed-n="post"]').textContent).toBe('2'); // the maker's is there from the start, and a poster, as there isn't one up
  $('[data-shed-post]').click();
  $('[data-letter="poster"]').click();
  $('[data-pin]').click();
  expect($('[data-shed-n="post"]').textContent).toBe('1');
  $('[data-shed-post]').click();
  $('[data-letter="maker"]').click();
  expect($('.hg-letter').textContent).toContain('Freddie');
  $('[data-colony-back]').click(); // the letter goes down, and then you're back at the window
  expect($('.hg-letter')).toBeNull();
  expect(probe.views.at.sheet).toBe('book');
  $('[data-colony-back]').click();
  expect(probe.views.at.sheet).toBe('pause');
  expect($('[data-shed-n="post"]').hidden).toBe(true);
  expect(probe.save.post).toEqual(['maker']);
  expect(root.querySelectorAll('[data-letter="farmer"], [data-letter="neighbour"]').length).toBe(0);
});

test('inside the hive at night: the lost are named, and pollen buys upgrades', async () => {
  seed(9);
  const open = await openGame(), { root, probe } = open;
  play(open, { days: 1, aim: true, build: false, stopAtNight: true });
  expect(probe.views.at).toEqual({ height: 'inside', sheet: 'night' });
  expect(root.querySelectorAll('.hg-ncomb [data-cell]').length).toBe(probe.bees + 1); // everyone alive, and the queen
  const names = [...root.querySelectorAll('.hg-gone-name')].map((x) => x.textContent);
  expect(names.length).toBeGreaterThanOrEqual(probe.today.lost);
  probe.save.pol = 50; probe.save.bank = 500;
  for (let i = 0; i < 4 && (root.querySelector('[data-step="spend"]') as HTMLElement).hidden; i++) (root.querySelector('[data-morning]') as HTMLElement).click();
  (root.querySelector('[data-job="stings"]') as HTMLElement).click();
  (root.querySelector('[data-job-buy]') as HTMLElement).click();
  // the day's on her page, for the records
  expect(probe.save.line[0].deeds).toMatchObject({ full: true, last: 1, lost: probe.today.lost });
  expect([probe.save.pol, probe.save.bank]).toEqual([44, 500]); // honey's never spent
  const had = probe.base;
  (root.querySelector('[data-job="raise1"]') as HTMLElement).click();
  (root.querySelector('[data-job-buy]') as HTMLElement).click();
  expect([probe.save.pol, probe.base]).toEqual([41, had + 1]);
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
    if ((root.querySelector('[data-morning]') as HTMLButtonElement).disabled) click('[data-queen-do="keep"]');
    click('[data-morning]');
  }
  click('[data-morning]'); // a second tap on the way out changes nothing
  expect(probe.phase).toBe('night');
  await wait(500);
  expect(probe.views.at.height).toBe('apiary');
  (root.querySelector('.hg-ap3-tag:not(.is-active)') as HTMLElement).click();
  await wait(700); // down to stand beside it
  click('[data-play]');
  click('[data-play]');
  esc(); // too late to turn round
  expect(probe.views.at.height).toBe('apiary');
  await wait(1150);
  expect(probe.views.at).toEqual({ height: 'meadow' });
  expect(probe.phase as string).toBe('forage');
  expect(root.querySelectorAll('[inert], .is-diving, .is-leaving').length).toBe(0);
}, 20000); // the animations run here, so it's slower than the rest

const BEES = { breed: 'amm', hive: 'national', keeper: { hair: 0, face: 0, suit: 0, looks: 50, name: '' } } as const;
const TAUGHT = ['fly', 'spray', 'drink', 'dance', 'read', 'call', 'coach-am', 'coach-pm', 'coach-pa', 'coach-patch', 'coach-trap', 'coach-heat', 'coach-focus'];

test('midday has no clock: it lasts till you press Afternoon', async () => {
  localStorage.clear();
  seed(4);
  const { game, root, probe } = await openGame();
  probe.save.tips = [...TAUGHT]; probe.save.bestDay = 9;
  probe.beginDays(true, false, BEES);
  let t = 0;
  const run = (s: number) => { for (let i = 0; i < s * 30; i++) game.update(1 / 30, (t += 1 / 30)); };
  for (let i = 0; i < 4000 && probe.phase !== 'build'; i++) run(1 / 30);
  run(120);
  expect(probe.phase).toBe('build');
  (root.querySelector('[data-done]') as HTMLElement).click();
  expect(probe.phase).toBe('defend');
});

test('the first wasps you meet come slowly, by name, and are seen before they are stung', async () => {
  const firstWave = async (held: number) => {
    localStorage.clear();
    seed(4);
    const { game, root, probe } = await openGame();
    probe.save.tips = [...TAUGHT];
    probe.save.bestDay = held;
    probe.beginDays(true, false, BEES);
    probe.afternoon();
    let t = 0;
    while (!probe.enemies.length) game.update(1 / 30, (t += 1 / 30));
    const v = Math.max(...probe.enemies.map((e) => e.v)), label = root.querySelector('.hg-incoming b')!.textContent;
    // aim straight at the front one and see how near it gets
    const e = probe.enemies[0];
    let near = Infinity;
    while (e.alive && t < 60) { near = Math.hypot(e.x, e.z); Object.assign(probe.mouseAt, { x: e.x, z: e.z, on: true }); game.update(1 / 30, (t += 1 / 30)); }
    return { v, label, near };
  };
  const met = await firstWave(0), old = await firstWave(3);
  expect(met.v).toBeLessThan(3);
  expect(met.label).toContain('Common wasp');
  expect(met.near).toBeLessThan(20);
  expect(old.v).toBeGreaterThan(3.5);
  expect(old.label).not.toContain('Common wasp');
}, 20000);

test('the aim never points back through the hive', async () => {
  seed(4);
  const { game, probe } = await openGame();
  probe.save.tips = [...TAUGHT];
  probe.beginDays(true, false, BEES);
  probe.afternoon();
  let t = 0;
  for (const side of [-1.4, -0.7, 0, 0.7, 1.4]) {
    for (let r = 0; r < 16; r++) {
      const a = (r / 16) * Math.PI * 2;
      probe.P.a = probe.P.ta = side;
      Object.assign(probe.mouseAt, { x: Math.sin(a) * 9, z: -Math.cos(a) * 9, on: true });
      game.update(1 / 30, (t += 1 / 30));
      // away from the hive, from where the swarm is
      expect(probe.aimV.x * Math.sin(side) - probe.aimV.z * Math.cos(side)).toBeGreaterThan(0.3);
    }
  }
}, 20000);

test('a new thing to build each day, and all of them for an old save', async () => {
  seed(4);
  const { game, root, probe } = await openGame();
  const TIPS = TAUGHT.filter((k) => !/patch|trap|heat/.test(k));
  let t = 0;
  const run = (s: number) => { for (let i = 0; i < s * 30; i++) game.update(1 / 30, (t += 1 / 30)); };
  // midday on a day you've got as far as, with pollen to spend
  const midday = (day: number, held: number, pol = 80) => {
    probe.save.tips = [...TIPS]; probe.save.bought = []; probe.save.pol = pol; probe.save.bestDay = held;
    probe.beginDays(true, false, BEES);
    probe.day = day;
    for (let i = 0; i < 4000 && probe.phase !== 'build'; i++) run(1 / 30);
    run(0.5);
  };
  const offered = () => {
    probe.openRadial(1);
    return [...root.querySelectorAll<HTMLElement>('.hg-radial [data-build]')].map((b) => b.dataset.build);
  };
  const lesson = () => (root.querySelector('[data-coach]') as HTMLElement).classList.contains('is-on') ? root.querySelector('[data-coach-t]')!.textContent : null;
  midday(1, 0);
  expect(offered()).toEqual(['guard']);
  midday(2, 1);
  expect(lesson()).toBe('New: propolis');
  expect((root.querySelector('[data-nudge]') as HTMLElement).hidden).toBe(true); // one thing at a time
  expect(offered()).toEqual(['guard', 'patch']);
  run(20);
  expect(lesson()).toBe(null); // it doesn't wait for ever
  midday(3, 2);
  expect(lesson()).toBe('New: hornet trap');
  expect(offered()).toEqual(['guard', 'patch', 'trap']);
  // a player who's been further has the lot from the start, and no lessons
  midday(1, 6);
  expect(offered()).toEqual(['guard', 'patch', 'trap']);
  expect(lesson()).toBe(null);
}, 30000);

test('the guide opens over the day, and what it gives is given on finding it', async () => {
  seed(4);
  const { game, root, probe } = await openGame();
  probe.save.tips = [...TAUGHT];
  let t = 0;
  const run = (s: number) => { for (let i = 0; i < s * 30; i++) game.update(1 / 30, (t += 1 / 30)); };
  const $ = (sel: string) => root.querySelector(sel) as HTMLElement;
  probe.beginDays(true, false, BEES);
  run(1);
  probe.found('lavender');
  // it opens on the newest thing, the day stops, and Back goes straight out to it
  const bank = probe.honey;
  $('[data-guide-open]').click();
  expect(probe.paused).toBe(true);
  expect(probe.views.at.sheet).toBe('book');
  expect($('[data-gread] h4').textContent).toBe('Lavender');
  // the pages it hasn't earned say what they take, and the game's is on a card of its own
  expect([...root.querySelectorAll('.nb-leaf.is-shut')].length).toBe(2);
  expect($('.nb-leaf.is-shut').textContent).toMatch(/Collect \d+ more nectar or pollen from lavender/);
  expect($('.nb-leaf.is-hive h5').textContent).toBe('At your hive');
  // and that's it looked at, with nothing left to catch up on
  expect(probe.save.opened).toEqual(probe.save.guide);
  $('[data-colony-back]').click();
  expect(probe.paused).toBe(false);
  expect(probe.views.at.sheet).toBeUndefined();
  expect(probe.phase).toBe('forage');
  // some are worth something, there and then, and only once
  probe.found('clover');
  expect(probe.honey).toBe(bank + 20);
  $('[data-guide-open]').click();
  $('[data-colony-back]').click();
  probe.found('clover');
  expect(probe.honey).toBe(bank + 20);
  // the night has 1 page, and the rest is a line under it
  probe.levelUp('lavender');
  for (const k of ['borage', 'moth']) probe.found(k);
  expect(root.querySelectorAll('[data-find]').length).toBe(1);
  expect($('[data-find]').dataset.find).toBe('moth');
  expect($('[data-night-finds] p').textContent).toContain('lavender, white clover, borage and the queen');
}, 20000);

test("the first morning's clock waits for a lesson, but not for ever", async () => {
  seed(12);
  const { game, root, probe } = await openGame();
  let t = 0;
  const run = (s: number, each = () => {}) => { for (let i = 0; i < s * 30; i++) { each(); game.update(1 / 30, (t += 1 / 30)); } };
  const clock = () => root.querySelector('[data-clock]')!.textContent!;
  const lesson = () => (root.querySelector('[data-coach]') as HTMLElement).classList.contains('is-on') ? root.querySelector('[data-coach-t]')!.textContent : null;
  probe.save.tips = [];
  probe.beginDays(true, false, BEES);
  // nobody's touched it yet: it waits, and says so
  run(40);
  expect(lesson()).toBe('Fly the swarm');
  expect(clock()).toContain('waiting for you');
  // off they go, nowhere near any flowers
  const away = () => { probe.P.tx = Math.sin(t) * 4; probe.P.tz = 9 + Math.cos(t) * 4; };
  run(8, away);
  expect(lesson()).toBe('Find some flowers');
  expect(clock()).toContain('waiting for you');
  run(14, away);
  expect(clock()).not.toContain('waiting');
  const at = clock();
  run(3, away);
  expect(clock()).not.toBe(at);
  // and the card doesn't hang about either
  run(16, away);
  expect(lesson()).toBe(null);
  run(200, away);
  expect(probe.phase).not.toBe('forage');
}, 30000);

test('one hive in the light: the one the button is for, or the one you point at', async () => {
  seed(9);
  localStorage.setItem('fk-hive-world', JSON.parse(await Bun.file(new URL('phone-save.json', import.meta.url)).text())['fk-hive-world']);
  localStorage.setItem('fk-hive-game', JSON.parse(await Bun.file(new URL('phone-save.json', import.meta.url)).text())['fk-hive-game']);
  const { root, game } = await openGame();
  const lit = () => { for (let i = 0; i < 40; i++) game.update(0.05, i * 0.05); return [...root.querySelectorAll('.hg-ap3-tag.is-lit b')].map((b) => b.firstChild!.textContent); };
  (root.querySelector('[data-title-look]') as HTMLElement).click();
  await Bun.sleep(400);
  const go = root.querySelector('.hg-ap3-goto')!.textContent!;
  const [her] = lit();
  expect(go).toBe(`Go to ${her}`);
  const tag = [...root.querySelectorAll<HTMLElement>('.hg-ap3-tag.is-0, .hg-ap3-tag.is-1, .hg-ap3-tag.is-2')].find((t) => !t.classList.contains('is-lit'))!;
  tag.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
  expect(lit()).toEqual([tag.querySelector('b')!.firstChild!.textContent]);
  tag.dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }));
  expect(lit()).toEqual([her]);
  const names = [...root.querySelectorAll<HTMLElement>('.hg-ap3-tag:not([hidden], .is-shed)')].length, seen = new Set<string>();
  tag.click();
  expect(lit()).toEqual([tag.querySelector('b')!.firstChild!.textContent]);
  // and from there, on to every other place in turn with the chevron, and back to where it began
  const place = () => root.querySelector('[data-ap3-layer]')!;
  // stood in a place, its names are made afresh, so it's known by what it says and who else is there
  const on = () => `${root.querySelector('.hg-ap3-tag.is-sel')!.textContent}|${[...place().querySelectorAll('.hg-ap3-tag')].map((t) => t.textContent + (t.classList.contains('is-sel') ? '*' : ''))}`, first = on();
  for (let i = 0; i < names; i++) { (root.querySelector('[data-ap3-next="1"]') as HTMLElement).click(); seen.add(on()); }
  expect(seen.size).toBe(names);
  expect(on()).toBe(first);
  (root.querySelector('[data-ap3-back]') as HTMLElement).click();
  expect((root.querySelector('[data-ap3-next="1"]') as HTMLElement).hidden).toBe(true);
});

test('nothing in an old save turns up as new', async () => {
  localStorage.setItem('fk-hive-game', JSON.stringify({ guide: ['queen', 'wasp', 'lavender'], bestDay: 5 }));
  const { load } = await import('../src/scripts/hive/saves');
  expect(load().opened).toEqual(['queen', 'wasp', 'lavender']);
  // and nowhere says how much there is to read
  localStorage.setItem('fk-hive-game', JSON.stringify({ guide: ['queen', 'wasp', 'lavender'], opened: ['queen'] }));
  const { root } = await openGame();
  expect(root.querySelector('.hg-ap3-tag.is-shed small')!.textContent).toBe('Jars and guide');
});

test("a queen's first morning flies out of the door, and the clock waits for it", async () => {
  seed(5);
  const { game, root, probe } = await openGame(() => {}, false);
  probe.save.tips = [...TAUGHT];
  probe.beginDays(true, false, BEES);
  let t = 0;
  const run = (s: number) => { for (let i = 0; i < s * 60; i++) game.update(1 / 60, (t += 1 / 60)); };
  const clock = () => { run(0.05); return root.querySelector('[data-clock]')!.textContent; };
  const at = clock();
  expect(probe.firstFlight.on).toBe(true);
  run(4);
  expect(clock()).toBe(at);
  run(2);
  expect(probe.firstFlight.on).toBe(false);
  run(3);
  expect(clock()).not.toBe(at);
  // only the once: the same morning again starts straight in, and a press cuts a flight short
  probe.beginDays(false, false, null);
  expect(probe.firstFlight.on).toBe(false);
  probe.firstFlight.begin();
  run(1);
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' }));
  run(1);
  expect(probe.firstFlight.on).toBe(false);
});

test('the mouse steers the same wherever the view has got to', async () => {
  seed(3);
  const { game, root, probe } = await openGame(() => {}, false);
  root.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1440, height: 900, right: 1440, bottom: 900, x: 0, y: 0 }) as DOMRect;
  game.resize(1440, 900);
  probe.save.tips = [...TAUGHT];
  probe.beginDays(true, false, BEES);
  probe.firstFlight.end(); // no steering till they're out of the door
  let t = 0;
  const run = (s: number) => { for (let i = 0; i < s * 60; i++) game.update(1 / 60, (t += 1 / 60)); };
  const point = (x: number, y: number) => window.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y, pointerType: 'mouse' }));
  const { P } = probe;
  // held still, away from them, they keep flying; on them, they hover
  run(1);
  point(1100, 300);
  run(1);
  const x1 = P.x;
  run(2);
  expect(P.x - x1).toBeGreaterThan(4);
  // the keys take over, and letting go stops them
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyA' }));
  window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyA' }));
  run(1.5);
  const x2 = P.x;
  run(1);
  expect(Math.abs(P.x - x2)).toBeLessThan(0.3);
  // in a fight: the smallest nudge never makes it jump, in the grass or the sky, and it reaches both sides
  probe.afternoon();
  run(4);
  for (const x of [40, 300, 600, 720, 900, 1150, 1400]) for (const y of [30, 300, 620]) {
    if (y === 30) probe.afternoon();
    point(x, y);
    run(2);
    expect(probe.phase).toBe('defend');
    const a = P.ta;
    point(x + 1, y);
    expect(Math.abs(P.ta - a)).toBeLessThan(0.02);
  }
  probe.afternoon();
  run(1);
  point(1420, 300);
  run(2);
  expect(P.a).toBeGreaterThan(0.95);
  point(20, 300);
  run(2);
  expect(P.a).toBeLessThan(-0.95);
}, 20000);

test('giving a hive up is asked first, and only that one goes', async () => {
  seed(5);
  const { root, probe, game } = await openGame();
  const click = (sel: string) => (root.querySelector(sel) as HTMLElement).click();
  const cols = () => JSON.parse(localStorage.getItem('fk-hive-world')!).cols.length;
  probe.beginDays(true, false, BEES);
  probe.beginDays(true, true, BEES);
  game.stop(); game.start();
  click('[data-title-look]');
  const ask = () => { click('[data-ap3-in]'); click('[data-look-give]'); }; // from inside, and answered outside
  click('.hg-ap3-tag');
  ask();
  expect(cols()).toBe(2);
  click('[data-ap3-give="no"]');
  expect(cols()).toBe(2);
  ask();
  click('[data-ap3-give="yes"]');
  expect(cols()).toBe(1);
  expect(root.querySelectorAll('.hg-ap3-tag:not(.is-mark, .is-shed)').length).toBe(1);
});

test('a hive is split once it is too full, by a spare queen and half its bees, into a place of its own, and two in one place share the flowers', async () => {
  seed(5);
  const { root, probe, game } = await openGame();
  const $ = (sel: string) => root.querySelector(sel) as HTMLElement, click = (sel: string) => $(sel).click();
  const world = () => JSON.parse(localStorage.getItem('fk-hive-world')!);
  const nectar = () => probe.patches.reduce((a, p) => a + p.max, 0);
  const ask = () => { click('.hg-ap3-tag'); click('[data-ap3-split="ask"]'); };
  probe.beginDays(true, false, BEES);
  game.stop(); game.start();
  click('[data-title-look]');
  click('.hg-ap3-tag');
  expect($('[data-ap3-split="ask"]')).toBeNull(); // there's room, so it isn't mentioned
  const w = world(), bee = w.cols[0].bees[0];
  Object.assign(w.cols[0], { queens: 1, base: 16, day: 9, breed: 'buckfast', keeper: { ...w.cols[0].keeper, name: 'Sam' }, bees: Array.from({ length: 15 }, (_, i) => ({ ...bee, n: `Bee ${i}`, born: 9 - i })) });
  localStorage.setItem('fk-hive-world', JSON.stringify(w));
  click('[data-ap3-back]');
  ask();
  // next door on either side, and never where there's a hive already
  expect([...root.querySelectorAll<HTMLElement>('[data-at]')].map((b) => b.dataset.at)).toEqual(['1', '2']);
  click('[data-ap3-split="go"]');
  expect(probe.views.at.sheet).toBe('setup');
  expect($('[data-arrive]').hidden).toBe(true); // nobody's asked who they are again
  click('[data-setup-next]'); // only which hive: you're the same beekeeper
  const [was, is] = world().cols;
  expect(is.keeper).toEqual(was.keeper);
  expect(is.keeper.name).toBe('Sam');
  expect([was.bees.length, was.queens, was.base, was.day]).toEqual([8, 0, 8, 9]);
  expect([is.day, is.place, is.breed, is.queen.mum]).toEqual([1, 1, 'buckfast', was.queen.id]);
  expect(is.bees.slice(0, 7).map((b: { n: string; born: number }) => [b.n, b.born])).toEqual([1, 3, 5, 7, 9, 11, 13].map((i) => [`Bee ${i}`, 1 - i]));
  expect(world().active).toBe(is.id);
  // out of the new hive, it's her own sheet and not the split still being asked
  probe.views.go({ height: 'inside', hive: is.id }); probe.views.go({ height: 'apiary' });
  expect($('[data-play]').dataset.play).toBe(is.id);
  // an old game with 2 in 1 place: the same morning, with the other hive there and without it
  const old = world();
  old.cols.forEach((c: { place: number }) => { c.place = 0; });
  localStorage.setItem('fk-hive-world', JSON.stringify(old));
  const morning = () => { seed(8); probe.beginDays(false, false, null); return nectar(); };
  morning(); // moves the page there first, which uses up some of the dice
  const two = morning(), left = world();
  left.cols = [left.cols[1]];
  localStorage.setItem('fk-hive-world', JSON.stringify(left));
  expect(two / morning()).toBeCloseTo(Math.SQRT1_2, 1);
});

test('looking inside a hive buys upgrades, and changes nothing else about it', async () => {
  seed(5);
  const { root, probe, game } = await openGame();
  const $ = (sel: string) => root.querySelector(sel) as HTMLElement, click = (sel: string) => $(sel).click();
  const esc = () => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }));
  probe.beginDays(true, false, BEES);
  game.stop(); game.start();
  probe.save.pol = 50;
  const was = localStorage.getItem('fk-hive-world');
  click('[data-title-look]');
  click('.hg-ap3-tag');
  click('[data-ap3-in]');
  expect($('[data-step="spend"]').hidden).toBe(true);
  click('[data-look-buy]');
  expect($('[data-step="spend"]').hidden).toBe(false);
  expect(root.querySelector('[data-job="treat"]')).toBeNull(); // that's a job for the night
  click('[data-job="stings"]');
  click('[data-job-buy]');
  expect(probe.save.up.stings).toBe(1);
  expect(probe.save.pol).toBeLessThan(50);
  esc(); esc();
  expect(probe.views.at).toEqual({ height: 'apiary' });
  expect($('[data-ap3-in]')).toBeTruthy(); // back on the same hive's sheet
  expect(localStorage.getItem('fk-hive-world')).toBe(was);
});

test('the start: the beekeeper, the box and the queen you name are the first day', async () => {
  seed(5);
  const { root, probe, game } = await openGame();
  const $ = (sel: string) => root.querySelector(sel) as HTMLElement, ar = (k: string) => $(`[data-ar="${k}"]`);
  const world = () => JSON.parse(localStorage.getItem('fk-hive-world') || '{}');
  // each thing to press, once it's there to be pressed. A touch anywhere till then hurries it along
  const press = async (k: string) => { for (let i = 0; i < 900 && !ar(k).classList.contains('is-ready'); i++) { if (i % 20 === 19 && !$('[data-arrive] .is-ready')) $('[data-arrive]').click(); await new Promise((r) => setTimeout(r, 10)); } expect([k, ar(k).classList.contains('is-ready')]).toEqual([k, true]); ar(k).click(); };
  const write = (k: string, x: string) => { (ar(k) as HTMLInputElement).value = x; ar(k).dispatchEvent(new Event('change')); };
  game.stop(); game.start(); // away and back again, and it all still works
  $('[data-start]').click();
  await press('go'); // there's nothing to carve yet, so that only asks for a name
  expect(ar('go').classList.contains('is-ready')).toBe(true);
  write('name', '  Sam <b> ');
  await press('go');
  // the post: the first poster, which goes up on the wall. There's nothing to buy
  await press('mail');
  await press('go');
  expect($('[data-shed-poster]').hidden).toBe(true);
  for (let i = 0; i < 400 && !$('[data-arrive]').classList.contains('is-looking'); i++) await new Promise((r) => setTimeout(r, 10));
  expect($('[data-shed-poster]').hidden).toBe(false);
  // the shed's theirs to look round, and the poster comes off the wall to be read and goes back
  $('[data-shed-go="1"]').click();
  $('[data-shed-poster]').click();
  await press('go');
  for (let i = 0; i < 400 && !$('[data-arrive]').classList.contains('is-looking'); i++) await new Promise((r) => setTimeout(r, 10));
  expect(probe.views.at.sheet).toBe('arrive');
  await press('go');
  await press('lid');
  await press('find');
  for (let i = 0; i < 400 && ar('tag').hidden; i++) await new Promise((r) => setTimeout(r, 10));
  write('queen', 'Bee "<i>');
  await press('go');
  expect(world().cols ?? []).toEqual([]); // nothing's kept till they're outside
  await new Promise((r) => setTimeout(r, 900));
  await press('go');
  await press('doorin');
  for (let i = 0; i < 400 && probe.phase !== 'forage'; i++) await new Promise((r) => setTimeout(r, 10));
  const c = world().cols[0];
  expect(probe.phase).toBe('forage');
  expect(c).toMatchObject({ day: 1, breed: 'buckfast', hiveKind: 'national' });
  expect([probe.save.bob, probe.save.hives, probe.save.traps, probe.save.suit, probe.save.poster]).toEqual([20, ['national'], 0, false, 1]);
  expect(c.keeper.name).toStartWith('Sam');
  expect(c.queen.n).toBe(probe.save.line[0].n);
  expect(c.queen.n).not.toMatch(/[<>"&]/);
  expect(probe.save.keeper).toEqual(c.keeper);
}, 30000);

test('the shed: what you send for comes the next day, and jars sell for bob', async () => {
  seed(9);
  const save: Record<string, string> = await Bun.file(`${import.meta.dir}/phone-save.json`).json();
  for (const k in save) localStorage.setItem(k, save[k]);
  const { root, probe } = await openGame(), $ = (s: string) => root.querySelector(s) as HTMLElement, s = probe.save;
  expect(s.bob).toBe(20); // everyone gets it, and keeps the hives there were
  expect(s.hives).toEqual(expect.arrayContaining(['national', 'skep']));
  $('[data-title-look]').click();
  $('.hg-ap3-tag.is-shed').click();
  $('[data-shed-shop]').click();
  $('[data-fk-open]').click();
  expect($('[data-fk-tick="national"]')).toBeNull(); // you've got one
  const floor = s.up.floor, had = s.traps;
  $('[data-fk-tick="floor"]').click();
  $('[data-fk-tick="trap"]').click();
  $('[data-fk-post]').click();
  expect([s.bob, s.up.floor, s.traps]).toEqual([11, floor, had]);
  expect($('.fk-wait').textContent).toContain('tomorrow');
  $('[data-colony-back]').click();
  expect($('[data-shed-order]').hidden).toBe(true);
  s.stats.days++; // the next day
  $('[data-resume]').click();
  $('.hg-ap3-tag.is-shed').click();
  expect($('[data-shed-order]').hidden).toBe(false);
  $('[data-shed-order]').click();
  expect([s.up.floor, s.traps, s.sent]).toEqual([floor + 1, had + 1, undefined]);
  expect($('[data-shed-say]').textContent).toBe('A mesh floor and a hornet trap. Put the trap out at midday.');
  // a jar off the shelf: asked twice, and it still counts as a harvest
  s.jars.push({ n: 500, key: 'heather', name: 'Heather honey', col: '#b06a1c', say: '', q: 'Ivy', day: 7, season: 1, at: 0, home: [8, 8], when: 0 });
  $('[data-shed-jars]').click();
  const i = s.jars.length - 1, all = () => root.querySelectorAll(`.sh-view [data-jar-open="${i}"]`).length;
  expect(all()).toBe(2);
  $(`.sh-view [data-jar-open="${i}"]`).click();
  $('[data-jar-sell]').click();
  expect(s.bob).toBe(11);
  $('[data-jar-sell]').click();
  expect([s.bob, all(), s.jars.length]).toEqual([16, 1, i + 1]);
}, 20000);

test('an old save never sees the start, and starting again never asks who you are', async () => {
  seed(5);
  const save: Record<string, string> = await Bun.file(`${import.meta.dir}/phone-save.json`).json();
  for (const k in save) localStorage.setItem(k, save[k]);
  const w = JSON.parse(localStorage.getItem('fk-hive-world')!), me = { ...w.cols[0].keeper, hair: 2, face: 1, suit: 1, looks: 50, name: 'Sam' };
  w.cols.forEach((c: { keeper: unknown }) => { c.keeper = me; });
  localStorage.setItem('fk-hive-world', JSON.stringify(w));
  const { root, probe, game } = await openGame();
  const $ = (sel: string) => root.querySelector(sel) as HTMLElement;
  $('[data-start]').click();
  expect($('[data-arrive]').hidden).toBe(true);
  expect(probe.views.at.sheet).not.toBe('arrive');
  await new Promise((r) => setTimeout(r, 1300));
  expect(probe.save.keeper).toEqual(me);
  // every hive's gone: which bees, which hive, and that's all
  localStorage.setItem('fk-hive-world', JSON.stringify({ ...w, cols: [], active: '' }));
  game.stop(); game.start();
  $('[data-title-look]').click();
  $('[data-ap3-new]').click();
  expect(probe.views.at.sheet).toBe('setup');
  $('[data-setup-next]').click();
  $('[data-setup-next]').click();
  expect(probe.phase).toBe('forage');
  expect(JSON.parse(localStorage.getItem('fk-hive-world')!).cols[0].keeper).toEqual(me);
}, 20000);

test('a first game goes straight to its first morning; a fallen hive is gone, and her daughter starts again', async () => {
  seed(5);
  const { root, probe } = await openGame();
  const $ = (sel: string) => root.querySelector(sel) as HTMLElement, click = (sel: string) => $(sel).click();
  const world = () => JSON.parse(localStorage.getItem('fk-hive-world')!);
  click('[data-start]');
  expect(probe.views.at.sheet).toBe('arrive'); // the hut, and everything in it: straight past them
  click('[data-arrive-skip]');
  expect(probe.phase).toBe('forage');
  expect(world().cols[0]).toMatchObject({ day: 1, breed: 'buckfast', hiveKind: 'national' });
  const old = world().cols[0].id, mum = probe.save.line[0], bees = world().cols[0].bees.map((b: { n: string }) => b.n);
  probe.afternoon();
  probe.fall();
  // it's all settled before anything's shown, so closing the page changes nothing
  expect(world().cols.length).toBe(1);
  const now = world().cols[0], girl = probe.save.line[1];
  expect(now.id).not.toBe(old);
  expect(world().active).toBe(now.id);
  expect(now).toMatchObject({ day: 1, towers: [], hiveKind: 'national', place: 0 });
  expect(now.bees.map((b: { n: string }) => b.n)).toEqual(bees);
  expect(mum.end).toBeDefined();
  expect(mum.fell!.out).toBe(bees.length);
  expect(girl).toMatchObject({ mum: mum.id, col: now.id, after: true, n: now.queen.n });
  expect(probe.save.ruins).toMatchObject([{ id: mum.id, at: 0, kind: 'national', days: 1 }]);
  expect($('[data-over-line]').textContent).toBe(`Queen ${mum.n} held the meadow for 1 day.`);
  expect(probe.views.at.sheet).toBe('over');
  expect(root.querySelector('[data-again]')).toBeNull();
  $('[data-over]').click(); // they don't want to wait
  expect($('[data-over]').classList.contains('is-rest')).toBe(true);
  click('[data-follow]');
  await new Promise((r) => setTimeout(r, 1400));
  expect(probe.phase as string).toBe('forage');
  expect(probe.day).toBe(1);
  expect(world().cols.length).toBe(1);
  expect(world().cols[0].queen.id).toBe(girl.id);
}, 20000);

test('when a hive falls and there is another, whoever got out joins it', async () => {
  seed(5);
  const save: Record<string, string> = await Bun.file(`${import.meta.dir}/phone-save.json`).json();
  for (const k in save) localStorage.setItem(k, save[k]);
  const { root, probe } = await openGame();
  const world = () => JSON.parse(localStorage.getItem('fk-hive-world')!);
  const $ = (sel: string) => root.querySelector(sel) as HTMLElement;
  $('[data-start]').click();
  await new Promise((r) => setTimeout(r, 1300));
  const was = world(), me = was.active;
  expect(was.cols.length).toBeGreaterThan(1);
  probe.afternoon();
  const queens = probe.save.line.length;
  probe.fall();
  const w = world();
  expect(w.cols.some((c: { id: string }) => c.id === me)).toBe(false);
  expect(w.cols.length).toBe(was.cols.length - 1);
  expect(probe.save.line.length).toBe(queens); // nobody new
  const to = w.cols.find((c: { id: string }) => c.id === w.active), names = to.bees.map((b: { n: string }) => b.n);
  for (const b of was.cols.find((c: { id: string }) => c.id === me).bees) expect(names).toContain(b.n);
  expect(to.bees.every((b: { born: number }) => b.born <= to.day)).toBe(true);
  $('[data-over]').click();
  $('[data-follow]').click();
  await new Promise((r) => setTimeout(r, 1400));
  expect(probe.views.at).toEqual({ height: 'apiary' });
}, 20000);

test('leaving with the queen saves her and half the bees, and only when there is nothing else for it', async () => {
  seed(5);
  const { root, probe, step } = await openGame() as Awaited<ReturnType<typeof openGame>> & { step?: (n: number) => void };
  void step;
  const world = () => JSON.parse(localStorage.getItem('fk-hive-world')!);
  const $ = (sel: string) => root.querySelector(sel) as HTMLElement;
  $('[data-start]').click();
  $('[data-arrive-skip]').click();
  const was = world().cols[0], q = probe.save.line[0];
  probe.afternoon();
  $('[data-leave]').click();
  expect(probe.views.at.sheet).toBeUndefined(); // the hive's fine
  probe.hp = 4; probe.queens = 1;
  $('[data-leave]').click();
  expect(probe.views.at.sheet).toBeUndefined(); // a spare would take it on
  probe.queens = 0; probe.coachOff();
  $('[data-leave]').click();
  expect(probe.views.at.sheet).toBe('leave');
  expect(probe.paused).toBe(true);
  $('[data-leave-stay]').click();
  expect(probe.paused).toBe(false);
  expect(probe.phase).toBe('defend');
  $('[data-leave]').click();
  $('[data-leave-go]').click();
  const c = world().cols[0];
  expect(world().cols.length).toBe(1);
  expect(c).toMatchObject({ id: was.id, day: was.day + 1, towers: [], moves: 1 });
  expect(c.place).not.toBe(was.place);
  expect(c.queen.id).toBe(q.id);
  expect(c.bees.length).toBe(Math.ceil(was.bees.length / 2));
  expect(q.end).toBeUndefined();
  expect(probe.save.ruins.length).toBe(1);
  $('[data-over]').click();
  $('[data-follow]').click();
  await new Promise((r) => setTimeout(r, 1400));
  expect(probe.phase as string).toBe('forage');
  expect(probe.place).toBe(c.place);
}, 20000);

test('the family tree: every queen is on it, and a favourite stays hung up', async () => {
  seed(5);
  const save: Record<string, string> = await Bun.file(`${import.meta.dir}/phone-save.json`).json();
  for (const k in save) localStorage.setItem(k, save[k]);
  const { root, probe } = await openGame();
  const $ = (sel: string) => root.querySelector(sel) as HTMLElement;
  $('[data-title-look]').click();
  $('.hg-ap3-tag.is-shed').click();
  $('[data-shed-line]').click();
  const all = [...root.querySelectorAll<HTMLElement>('[data-queen]')].map((b) => b.dataset.queen!);
  expect(all.length).toBeGreaterThan(1);
  expect(new Set(all).size).toBe(all.length);
  // a daughter's further along than her mother, and nobody's picture is on it: those are on the wall
  expect(root.querySelector('[data-page="line"] [data-pic]')).toBeNull();
  const kinds = [...root.querySelectorAll<HTMLElement>('[data-kind]')].map((b) => b.dataset.kind);
  expect(kinds.length).toBeGreaterThan(0);
  expect(new Set(kinds).size).toBe(kinds.length);
  expect(root.querySelector('[data-page="line"] [data-jar-open], [data-page="line"] [data-shed-jars]')).toBeNull(); // the jars are only on their shelf
  $(`[data-queen="${all[0]}"]`).click();
  expect($('.tr-card').hidden).toBe(false);
  $('.tr-on.is-next').click(); // on to the next of them and back, without shutting it
  $('.tr-on.is-back').click();
  $('[data-colony-back]').click();
  $('[data-colony-back]').click();
  expect(probe.views.at.sheet).toBe('pause');
  // the pictures: whoever reigns or holds a record is up already, and the rest you hang from their cards
  $('[data-shed-pics]').click();
  const up = () => [...root.querySelectorAll<HTMLElement>('[data-page="pics"] [data-pic]')].map((b) => b.dataset.pic!), first = up();
  expect(first.length).toBeGreaterThan(0);
  expect(first.length).toBeLessThan(all.length);
  const who = all.find((id) => !first.includes(id))!;
  $('[data-colony-back]').click();
  $('[data-shed-line]').click();
  $(`[data-queen="${who}"]`).click();
  $('[data-page="line"] [data-hang]').click();
  expect(probe.save.hung).toEqual([who]);
  expect(JSON.parse(localStorage.getItem('fk-hive-game')!).hung).toEqual([who]);
  $('[data-colony-back]').click();
  $('[data-colony-back]').click();
  $('[data-shed-pics]').click();
  expect(up()).toContain(who);
  $(`[data-page="pics"] [data-pic="${who}"]`).click();
  $('[data-page="pics"] [data-hang]').click(); // and down it comes
  expect(probe.save.hung).toEqual([]);
  expect(up()).toEqual(first);
  expect(probe.views.at.sheet).toBe('book');
  $('[data-colony-back]').click(); // and then the shed
  expect(probe.views.at.sheet).toBe('pause');
});

test('the poster: a new one comes each season, and it stays in the post till you pin it up', async () => {
  seed(5);
  const save: Record<string, string> = await Bun.file(`${import.meta.dir}/phone-save.json`).json();
  for (const k in save) localStorage.setItem(k, save[k]);
  const { root, probe } = await openGame(), $ = (sel: string) => root.querySelector(sel) as HTMLElement;
  probe.save.poster = 1; probe.save.stats.days = 6;
  $('[data-title-look]').click();
  $('.hg-ap3-tag.is-shed').click();
  $('[data-shed-post]').click();
  expect($('[data-letter="poster"]')).toBeNull(); // the first season's still on
  $('[data-colony-back]').click();
  probe.save.stats.days = 7;
  $('[data-shed-post]').click();
  $('[data-letter="poster"]').click();
  expect(probe.save.poster).toBe(1); // reading it isn't pinning it up
  $('[data-pin]').click();
  expect(probe.save.poster).toBe(2);
  expect(JSON.parse(localStorage.getItem('fk-hive-game')!).poster).toBe(2);
  expect(probe.views.at.sheet).toBe('pause');
  $('[data-shed-poster]').click();
  expect($('[data-page="poster"]').textContent).toContain('Summer 1969');
}, 20000);

test('the queen cell: a full hive builds one, and the night after, what happens is up to you', async () => {
  seed(5);
  const { root, probe } = await openGame();
  const $ = (sel: string) => root.querySelector(sel) as HTMLElement, next = () => $('[data-morning]').click();
  const night = (base: number) => { if (probe.phase !== 'forage') probe.beginDays(false, false, null); probe.base = base; probe.night(); };
  const to = (name: string) => { for (let i = 0; i < 6 && $(`[data-step="${name}"]`).hidden; i++) next(); };
  const morning = () => { for (let i = 0; i < 8 && probe.phase === 'night'; i++) next(); };
  probe.beginDays(true, false, BEES);
  night(18);
  expect(probe.cell).toBe(1);
  expect(root.querySelectorAll('[data-cell="cell"]').length).toBe(1);
  morning();
  // room again, after a bad day: they tear it down
  const w = JSON.parse(localStorage.getItem('fk-hive-world')!);
  expect(w.cols[0].cell).toBe(1); // it's still there after a reload
  Object.assign(w.cols[0], { base: 6, bees: w.cols[0].bees.slice(0, 5) });
  localStorage.setItem('fk-hive-world', JSON.stringify(w));
  probe.beginDays(false, false, null);
  night(6);
  expect(probe.cell).toBe(0);
  morning();
  night(18); morning(); night(18);
  expect(probe.cell).toBe(2);
  to('queen');
  expect(($('[data-morning]') as HTMLButtonElement).disabled).toBe(true);
  // changing your mind costs nothing
  $('[data-queen-do="swarm"]').click();
  $('[data-queen-do="keep"]').click();
  const base = probe.base;
  expect(probe.queens).toBe(0);
  next();
  expect([probe.queens, probe.base, probe.cell]).toEqual([1, base - 3, 0]);
  morning();
  expect(probe.place).toBe(0);
  // gone with the swarm, after the scout you picked
  night(18); morning(); night(18);
  to('queen');
  $('[data-queen-do="swarm"]').click();
  next();
  const scouts = [...root.querySelectorAll<HTMLElement>('[data-scout]')];
  expect(scouts.length).toBeGreaterThanOrEqual(2);
  scouts[1].click();
  morning();
  expect(probe.place).toBe(Number(scouts[1].dataset.scout));
  expect(JSON.parse(localStorage.getItem('fk-hive-world')!).cols.length).toBe(2); // the old hive carries on
  // split: straight to where it's done, with enough bees to do it
  night(18); morning(); night(18);
  to('queen');
  $('[data-queen-do="split"]').click();
  for (let i = 0; i < 8 && probe.phase === 'night'; i++) next();
  expect(probe.views.at.height).toBe('apiary');
  expect(root.querySelector('[data-ap3-split="go"]')).toBeTruthy();
});

test('the evening: the day is counted before it, and nothing out there changes it', async () => {
  seed(11);
  const open = await openGame(), { game, root, probe } = open;
  let t = 0;
  const run = (secs: number) => { for (let i = 0; i < secs * 30; i++) game.update(1 / 30, (t += 1 / 30)); };
  const saved = () => JSON.parse(localStorage.getItem('fk-hive-world')!).cols[0];
  probe.beginDays(true, false, { breed: 'amm', hive: 'national', keeper: { hair: 0, face: 0, suit: 0, looks: 50, name: '' } });
  probe.evening();
  expect(probe.phase).toBe('evening');
  expect(saved().day).toBe(2); // closed now, the day still counts
  const was = JSON.stringify([probe.day, probe.save.bank, probe.save.stats, probe.bees, probe.mites, probe.hp, probe.today]);
  // sat in the flowers for 5 minutes: there's no clock, and nothing's drunk
  const pt = probe.patches.find((p) => p.at.length)!, had = pt.n;
  Object.assign(probe.P, { x: pt.x, z: pt.z, tx: pt.x, tz: pt.z });
  run(300);
  expect(probe.phase).toBe('evening');
  expect(pt.n).toBeCloseTo(had, 6);
  expect(JSON.stringify([probe.day, probe.save.bank, probe.save.stats, probe.bees, probe.mites, probe.hp, probe.today])).toBe(was);
  // in, once, however many times it's pressed
  const go = root.querySelector<HTMLElement>('[data-go-in]')!;
  go.click(); go.click();
  expect(probe.phase as string).toBe('night');
  expect(probe.day).toBe(2);
  expect(root.querySelector<HTMLElement>('[data-dusk]')!.hidden).toBe(true);
}, 30000);

test('an evening out: they rest in the flowers, find who is about, and fly home to the door', async () => {
  seed(11);
  const { game, probe, root } = await openGame(() => {}, false);
  let t = 0;
  const run = (secs: number, stop = () => false) => { for (let i = 0; i < secs * 30 && !stop(); i++) game.update(1 / 30, (t += 1 / 30)); };
  const to = (x: number, z: number) => Object.assign(probe.P, { x, z, tx: x, tz: z, vx: 0, vz: 0 });
  const said = () => root.querySelector('[data-dusk-say]')!.textContent!;
  probe.beginDays(true, false, { breed: 'amm', hive: 'national', keeper: { hair: 0, face: 0, suit: 0, looks: 50, name: '' } });
  probe.evening();
  run(4);
  expect(probe.settle.on).toBe(false); // not till they've been somewhere
  const was = JSON.stringify([probe.day, probe.save.bank, probe.save.stats, probe.bees, probe.hp]);
  to(3, -9);
  run(30);
  expect(probe.settle.on).toBe(true);
  run(20);
  expect(probe.settle.asleep).toBe(1);
  // stroked one after another with the space bar, till everybody's been said goodnight to
  for (let i = 0; i < probe.bees; i++) { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' })); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' })); run(0.1); }
  expect(probe.stroked.size).toBe(probe.bees);
  expect(said()).toContain('everybody');
  expect(probe.settle.on).toBe(true); // and nobody's got up
  // any push and they're up, and flown away like that, not just sent somewhere
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyD' }));
  run(1);
  window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyD' }));
  expect(probe.settle.on).toBe(false);
  // whoever's out tonight goes in the guide, once
  const who = probe.visitors.who!, at = probe.visitors.where();
  expect(probe.save.guide).not.toContain(who);
  to(at.x, at.z);
  run(0.2);
  expect(said()).toContain('field guide');
  expect(probe.save.guide.filter((k: string) => k === who).length).toBe(1);
  // home: they walk in by themselves, and that's the night
  to(0, -1.6);
  run(1);
  expect(probe.settle.homing).toBe(true);
  expect(probe.phase).toBe('evening');
  run(30, () => probe.phase !== 'evening');
  expect(probe.phase as string).toBe('night');
  expect(JSON.stringify([probe.day, probe.save.bank, probe.save.stats, probe.bees, probe.hp])).toBe(was);
}, 30000);

test('no bee is towed: up on the wing the morning after a sit down, and facing the way they go in a fight', async () => {
  seed(5);
  const { game, root, probe } = await openGame(() => {}, false);
  let t = 0;
  const run = (secs: number, each = () => {}) => { for (let i = 0; i < secs * 60; i++) { game.update(1 / 60, (t += 1 / 60)); each(); } };
  const hold = (code: string, secs: number, each?: () => void) => { window.dispatchEvent(new KeyboardEvent('keydown', { code })); run(secs, each); window.dispatchEvent(new KeyboardEvent('keyup', { code })); };
  probe.save.tips = [...TAUGHT];
  probe.beginDays(true, false, BEES);
  probe.firstFlight.end();
  // sat in the flowers, then straight in for the night
  probe.evening();
  run(1);
  Object.assign(probe.P, { x: 3, z: -9, tx: 3, tz: -9, vx: 0, vz: 0 });
  run(12);
  expect(probe.swarm.every((b) => b.landed)).toBe(true);
  probe.goIn();
  for (let k = 0; probe.phase === 'night' && k < 12; k++) { (root.querySelector('[data-morning]') as HTMLElement).click(); run(0.5); await Bun.sleep(150); }
  expect(probe.phase as string).toBe('forage');
  run(0.1);
  expect(probe.swarm.some((b) => b.landed)).toBe(false);
  // round the hive and back: how much of it is sideways, going by what's drawn
  probe.firstFlight.end();
  probe.afternoon();
  run(1);
  const m = probe.swarmMesh.front.matrixWorld.clone(), was: { x: number; z: number }[] = [];
  let moved = 0, side = 0;
  const look = () => probe.swarm.forEach((_, i) => {
    probe.swarmMesh.front.getMatrixAt(i, m);
    const [nx, , nz] = m.elements, x = m.elements[12], z = m.elements[14], p = was[i];
    was[i] = { x, z };
    const d = p ? Math.hypot(x - p.x, z - p.z) : 0;
    if (!p || d < 1 / 60) return; // under 1 m a second is hovering
    moved++;
    if ((nx * (x - p.x) + nz * (z - p.z)) / (d * Math.hypot(nx, nz)) < 0.5) side++;
  });
  for (let i = 0; i < 4; i++) hold(i % 2 ? 'KeyD' : 'KeyA', 1.2, look);
  expect(probe.phase as string).toBe('defend');
  expect(moved).toBeGreaterThan(100);
  expect(side / moved).toBeLessThan(0.08);
}, 30000);

test('the harvest: a jar, a winter, and a new season, even if the page is closed on it', async () => {
  seed(12);
  let { root, probe, game } = await openGame();
  const $ = (s: string) => root.querySelector<HTMLElement>(s)!;
  const next = () => { if (($('[data-morning]') as HTMLButtonElement).disabled) root.querySelector<HTMLElement>('[data-gift]')?.click(); $('[data-morning]').click(); };
  const world = () => JSON.parse(localStorage.getItem('fk-hive-world')!).cols[0];
  const to = (step: string) => { for (let i = 0; i < 8 && $(`[data-step="${step}"]`).hidden; i++) next(); };
  const take = (n: number) => { const el = $('[data-hv-take]') as HTMLInputElement; el.value = String(n); el.dispatchEvent(new Event('input', { bubbles: true })); };
  probe.beginDays(true, false, { breed: 'amm', hive: 'national', keeper: { hair: 0, face: 0, suit: 0, looks: 50, name: '' } });
  // the night before says so, and has no harvest in it
  probe.day = 6;
  probe.night();
  expect($('[data-night-tally]').textContent).toContain('Winter tomorrow night');
  expect(probe.due).toBe(false);
  for (let i = 0; i < 8 && probe.phase === 'night'; i++) next();
  expect(probe.day).toBe(7);
  // the 7th: fill a jar, and leave enough
  probe.base = 12;
  Object.assign(probe.season(), { from: 1, honey: 300, flowers: { heather: 8, clover: 2 } });
  probe.save.bank = 600;
  probe.evening();
  probe.goIn();
  to('harvest');
  const bees = Math.max(probe.bees, probe.base);
  take(227);
  expect($('[data-hv-say]').textContent).toBe('Every bee will survive winter.');
  next();
  expect(probe.save.bank).toBe(600 - 227 - bees * 16);
  expect(probe.save.jars.length).toBe(1);
  expect(probe.save.jars[0]).toMatchObject({ n: 227, name: 'Pure heather honey', day: 7, season: 1, home: [bees, bees] });
  expect($('[data-winter-shelf] .is-new')).toBeTruthy();
  expect(Math.max(probe.bees, probe.base)).toBe(bees);
  for (let i = 0; i < 8 && probe.phase === 'night'; i++) next();
  expect([probe.day, probe.season().from, probe.season().honey]).toEqual([8, 8, 0]);
  // the next one: the page is closed in the evening, before it's been taken
  probe.day = 14;
  probe.base = 15;
  Object.assign(probe.season(), { honey: 200 });
  probe.save.bank = 200;
  probe.evening();
  expect(world().due).toBe(true);
  game.stop();
  ({ root, probe, game } = await openGame());
  probe.beginDays(false, false, null);
  expect(probe.phase).toBe('night');
  expect($('[data-step="harvest"]').hidden).toBe(false);
  // greedy: it says who that costs, and it's right
  const n = Math.max(probe.bees, probe.base);
  take(200);
  const said = Number($('[data-hv-say]').textContent!.match(/(\d+) bees? won't/)![1]);
  expect(said).toBe(Math.floor(n / 3));
  next();
  expect(Math.max(probe.bees, probe.base)).toBe(n - said);
  expect([probe.save.jars.length, probe.save.bank, world().due]).toEqual([2, 0, undefined]);
  for (let i = 0; i < 8 && probe.phase === 'night'; i++) next();
  expect([probe.phase as string, probe.day]).toEqual(['forage', 15]);
  // and it's only ever taken once
  game.stop();
  ({ root, probe, game } = await openGame());
  probe.beginDays(false, false, null);
  expect(probe.phase).toBe('forage');
  expect(probe.save.jars.length).toBe(2);
});

test('the harvest gets you 1 of 3 things for good, and a page closed before you pick still owes you it', async () => {
  seed(12);
  let { root, probe, game } = await openGame();
  const $ = (s: string) => root.querySelector<HTMLElement>(s)!;
  const next = () => $('[data-morning]').click();
  const to = (step: string) => { for (let i = 0; i < 9 && $(`[data-step="${step}"]`).hidden; i++) next(); };
  probe.beginDays(true, false, BEES);
  probe.day = 7;
  probe.base = 12;
  Object.assign(probe.season(), { from: 1, honey: 700 });
  probe.save.bank = 900;
  probe.evening();
  probe.goIn();
  to('harvest');
  const el = $('[data-hv-take]') as HTMLInputElement;
  el.value = '454';
  el.dispatchEvent(new Event('input', { bubbles: true }));
  expect($('[data-hv-size]').textContent).toBe('2 jars');
  to('gift');
  // it can't be skipped, and there are 3 of them
  expect(($('[data-morning]') as HTMLButtonElement).disabled).toBe(true);
  expect([...root.querySelectorAll<HTMLElement>('[data-gift]')].map((b) => b.dataset.gift)).toEqual(['stores', 'door', 'guards']);
  // closed here, it's still owed, that night or the next one
  game.stop();
  ({ root, probe, game } = await openGame());
  expect(probe.save.owed).toBe(2);
  probe.beginDays(false, false, null);
  if (probe.phase !== 'night') probe.night();
  to('gift');
  $('[data-gift="stores"]').click();
  next();
  expect([probe.save.gifts, probe.save.owed]).toEqual([['stores'], 0]);
  // with a jar on the shelf, a guard post can grow up
  probe.save.pol = 90;
  for (let i = 0; i < 9 && probe.phase === 'night'; i++) next();
  probe.afternoon();
  probe.queens = 1;
  probe.placeTower(1, 'guard', 3);
  probe.openSlot(1);
  expect(root.querySelectorAll('.hg-pop [data-i]').length).toBe(3);
  const had = probe.canSpend();
  expect(had).toBeGreaterThanOrEqual(90);
  (root.querySelector('.hg-pop [data-i="2"]') as HTMLElement).click();
  const post = probe.towers.find((t) => t.slot === 1)!;
  expect([post.form, probe.queens, had - probe.canSpend()]).toEqual(['queen', 0, 54]);
  expect(post.q).toBeTruthy();
  // no spare queen, no second one
  probe.placeTower(2, 'guard', 3);
  probe.openSlot(2);
  expect((root.querySelector('.hg-pop [data-i="2"]') as HTMLButtonElement).disabled).toBe(true);
});

test('a harvest at a hive you were not at waits until you are', async () => {
  seed(8);
  const { root, probe, game } = await openGame();
  const click = (sel: string) => (root.querySelector(sel) as HTMLElement).click();
  const world = () => JSON.parse(localStorage.getItem('fk-hive-world')!);
  probe.beginDays(true, false, BEES);
  probe.beginDays(true, true, BEES);
  const w = world(), other = w.cols.find((c: { id: string }) => c.id !== w.active);
  Object.assign(other, { day: 7, bees: other.bees, towers: Array.from({ length: 8 }, (_, slot) => ({ slot, kind: 'guard', lvl: 3 })), queens: 3 });
  localStorage.setItem('fk-hive-world', JSON.stringify(w));
  probe.night();
  for (let i = 0; i < 8 && !root.querySelector('.hg-ap3-tag'); i++) { click('[data-morning]'); await Bun.sleep(1); }
  const it = () => world().cols.find((c: { id: string }) => c.id === other.id);
  expect(it().day).toBe(8);
  expect(it().due).toBe(true);
  // going there opens on it, and the jar says which night it was
  game.stop(); game.start();
  probe.beginDays(false, false, null);
  if (world().active !== other.id) { const v = world(); v.active = other.id; localStorage.setItem('fk-hive-world', JSON.stringify(v)); probe.beginDays(false, false, null); }
  expect((root.querySelector('[data-step="harvest"]') as HTMLElement).hidden).toBe(false);
  click('[data-morning]');
  expect(probe.save.jars.at(-1)!.day).toBe(7);
  expect(it().due).toBeUndefined();
});

test('a new thing: 1 guard post drops a wasp with its first volley, even one flying across it', async () => {
  seed(4);
  const { game, probe: g } = await openGame();
  g.beginDays(true, false, BEES);
  g.placeTower(1, 'guard', 1);
  g.afternoon();
  let t = 0;
  const post = g.towers[0], at = post.obj.position;
  // on its own, so nothing else can have done it
  g.enemies.length = 0;
  g.enemies.push({ kind: 'wasp', x: at.x - 4, z: at.z - 3, t: 0, weave: 0, hit: 0, alive: true, hp: 2, hpMax: 2, hx: 1, hz: 0, r: 0.32, scale: 0.6, v: 4 });
  for (let i = 0; i < 60 && !post.kills; i++) { g.mouseAt.on = false; g.P.ta = 1.4; game.update(1 / 60, (t += 1 / 60)); }
  expect(post.kills).toBe(1);
}, 20000);

test('a new thing: a European hornet tears a guard post down, it stays down, and mending it puts it back', async () => {
  seed(4);
  const { game, probe: g } = await openGame();
  g.beginDays(true, false, BEES);
  g.day = 5;
  g.placeTower(1, 'guard', 2);
  g.afternoon();
  let t = 0;
  const post = g.towers[0], at = post.obj.position, hp = post.hp;
  const put = (kind: 'euro' | 'wasp') => { g.enemies.length = 0; g.enemies.push({ kind, x: at.x - 0.5, z: at.z - 0.5, t: 0, weave: 0, hit: 0, alive: true, hp: 999, hpMax: 999, hx: 1, hz: 0, r: 0.5, scale: 1, v: 2.4 }); };
  const run = (s: number) => { for (let i = 0; i < s * 60 && !post.broke; i++) { g.mouseAt.on = false; g.P.ta = 1.4; game.update(1 / 60, (t += 1 / 60)); } };
  put('wasp'); // they're after the honey, not this
  run(1);
  expect(post.hp).toBe(hp);
  put('euro');
  run(0.5);
  expect(post.hp).toBeLessThan(hp);
  run(20);
  expect([post.broke, g.today.broke]).toEqual([true, 1]);
  // mended for half of what its last level cost
  g.enemies.length = 0;
  Object.assign(g.today, { gift: 100 });
  expect(g.mendCost(post)).toBe(5);
  g.mendPost(1);
  expect([g.towers.length, g.towers[0].lvl, !!g.towers[0].broke, g.towers[0].hp, g.today.gift]).toEqual([1, 2, false, hp, 95]);
}, 20000);

test('bee sight in a fight: slows them down, everyone goes for the one picked out, and it has to come back', async () => {
  seed(9);
  const { game, root, probe: g } = await openGame();
  g.beginDays(true, false, BEES);
  const see = root.querySelector('[data-see]') as HTMLButtonElement;
  let t = 0;
  const run = (s: number) => { for (let i = 0; i < s * 60; i++) game.update(1 / 60, (t += 1 / 60)); };
  // not before the first harvest
  g.afternoon();
  g.eye = 1;
  run(1);
  g.see();
  expect([see.hidden, g.focusT]).toEqual([true, 0]);
  g.save.jars.push({ n: 227 } as never);
  g.day = 12;
  g.placeTower(1, 'guard', 3, 'heat');
  g.placeTower(2, 'guard', 3, 'queen', 'Maud');
  g.afternoon();
  run(4);
  expect(see.hidden).toBe(false);
  // half charged isn't enough
  g.eye = 0.5;
  g.see();
  expect(g.focusT).toBe(0);
  g.eye = 1;
  g.see();
  expect(g.focusT).toBeGreaterThan(4);
  run(0.5);
  expect(g.mark).toBeTruthy();
  // it runs out by itself, and can't be used again straight away
  run(5);
  expect([g.focusT, g.mark]).toEqual([0, null]);
  expect(g.eye).toBeLessThan(0.6);
  run(6);
  expect(g.towers.reduce((a, x) => a + (x.kills ?? 0), 0)).toBeGreaterThan(0);
  // and a post that's stopped some can still be opened
  g.openSlot(1);
  expect(root.querySelector('.hg-pop')!.textContent).toContain('Stopped so far');
}, 20000);

test('a pure harvest: 3 quarters from one flower gets a better pick, and older honey waters it down', async () => {
  seed(12);
  const { root, probe } = await openGame();
  const $ = (s: string) => root.querySelector<HTMLElement>(s)!;
  const next = () => { if (($('[data-morning]') as HTMLButtonElement).disabled) root.querySelector<HTMLElement>('[data-gift]')?.click(); $('[data-morning]').click(); };
  const to = (step: string) => { for (let i = 0; i < 9 && $(`[data-step="${step}"]`).hidden; i++) next(); };
  const take = (n: number) => { const el = $('[data-hv-take]') as HTMLInputElement; el.value = String(n); el.dispatchEvent(new Event('input', { bubbles: true })); };
  probe.beginDays(true, false, BEES);
  probe.day = 7;
  probe.base = 12;
  Object.assign(probe.season(), { from: 1, honey: 300, flowers: { gorse: 80, heather: 20 } });
  probe.save.bank = 900;
  probe.evening();
  probe.goIn();
  to('harvest');
  // 3 jars is more than they made, so most of the gorse is lost in the older honey
  take(681);
  expect($('[data-hv-mix]').textContent).toContain('1 jar would be pure.');
  take(227);
  expect($('[data-hv-mix]').textContent).toBe("80% gorse, 20% heather. That's pure.");
  expect($('[data-hv-gets]').textContent).toContain('Pure, so it gets you 1 better thing');
  next();
  expect(probe.save.jars[0]).toMatchObject({ n: 227, key: 'gorse', name: 'Pure gorse honey', pure: true, mix: [['gorse', 0.8], ['heather', 0.2]] });
  expect($('[data-winter-jar]').textContent).toContain('1 of 15 pure honeys');
  expect(probe.save.owed).toBe(2);
  to('gift');
  expect($('[data-gift-say]').textContent).toContain('Pure gorse honey gets you 1 of these');
  expect([...root.querySelectorAll<HTMLElement>('[data-gift]')].map((b) => b.dataset.gift)).toEqual(['stores', 'door', 'guards']);
});

test('3 seasons: spring eases off, and someone with an ordinary aim can get there', async () => {
  seed(7);
  const rows = play(await openGame(), { days: 15, aim: true, build: true, sloppy: true }), came = (d: number) => rows[d - 1].came;
  expect(rows.map((r) => r.day)).toEqual(Array.from({ length: 15 }, (_, i) => i + 1));
  expect(came(8)).toBeLessThan(came(7) * 0.75);
  expect(came(14)).toBeGreaterThan(came(7) * 1.3);
  expect(came(15)).toBeLessThan(came(14) * 0.85);
}, 120000);

test('bee sight comes with the first harvest, shows the patch in full flow, and is only for the morning', async () => {
  const at = async (jars: unknown[]) => {
    localStorage.clear();
    seed(5);
    const g = await openGame();
    g.probe.save.tips = [...TAUGHT, 'coach-see'];
    g.probe.save.jars = jars as typeof g.probe.save.jars;
    g.probe.beginDays(true, false, BEES);
    g.game.update(1 / 60, 1);
    return g;
  };
  const key = () => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyV' }));
  const a = await at([]), was = a.probe.patches.map((p) => p.max);
  expect(a.probe.patches.some((p) => p.flow)).toBe(false);
  expect((a.root.querySelector('[data-see]') as HTMLElement).hidden).toBe(true);
  key();
  expect(a.probe.seeing).toBe(false);
  a.game.stop();
  // the same day with a jar on the shelf: 1 patch has half as much again, and the rest are as they were
  const b = await at([{ n: 60, key: 'clover', name: 'Clover honey', col: '#e8b84a', say: '', q: 'Ada', day: 7, season: 1, at: 0, home: [50, 60], when: 1 }]), now = b.probe.patches;
  expect(now.filter((p) => p.flow).length).toBe(1);
  now.forEach((p, i) => expect(p.max).toBe(p.flow ? Math.round(was[i] * 1.5) : was[i]));
  expect(now.find((p) => p.flow)!.watch).toBe(0); // never the one with somebody guarding it
  expect((b.root.querySelector('[data-see]') as HTMLElement).hidden).toBe(false);
  key();
  expect(b.probe.seeing).toBe(true);
  b.probe.afternoon();
  b.game.update(1 / 60, 2);
  expect(b.probe.seeing).toBe(false);
  b.game.stop();
}, 60000);

test('nothing grows out in the field but flowers with nectar in them, wherever you are', async () => {
  const saved = JSON.parse(await Bun.file(new URL('./phone-save.json', import.meta.url)).text());
  for (const at of [0, 1, 2, 3]) {
    localStorage.clear();
    const w = JSON.parse(saved['fk-hive-world']);
    w.cols.forEach((c: { place: number }) => { c.place = at; });
    for (const k in saved) localStorage.setItem(k, k === 'fk-hive-world' ? JSON.stringify(w) : saved[k]);
    seed(5);
    const { game, root, probe } = await openGame();
    root.querySelector<HTMLElement>('[data-start]')!.click();
    for (let i = 0; i < 90; i++) game.update(1 / 30, i / 30);
    expect(probe.phase).toBe('forage');
    expect(probe.place).toBe(at);
    const far = (m: { count: number; instanceMatrix: { array: ArrayLike<number> } }) => Array.from({ length: m.count }, (_, i) => { const e = m.instanceMatrix.array, n = i * 16; return { d: Math.hypot(e[n + 12], e[n + 14]), size: Math.hypot(e[n], e[n + 2]) }; }).filter((x) => x.size > 0.001).map((x) => x.d);
    // the queen's own keeps to the foot of the hive
    const hers = probe.wildflowers.group.children.flatMap((m: unknown) => far(m as never));
    expect(hers.length).toBeGreaterThan(8);
    expect(Math.max(...hers)).toBeLessThan(2.2);
    // and the bushes to the edge, past where the swarm can go
    expect(Math.min(99, ...far(probe.scene.getObjectByName('scrub') as never))).toBeGreaterThan(44);
    game.stop();
  }
}, 60000);

test('the pollen basket fills with what the bees bring, and empties into a bee tonight', async () => {
  seed(4);
  const { game, root, probe } = await openGame();
  probe.save.tips = [...TAUGHT];
  let t = 0;
  const run = (s: number) => { for (let i = 0; i < s * 30; i++) game.update(1 / 30, (t += 1 / 30)); };
  const $ = (sel: string) => root.querySelector(sel) as HTMLElement;
  const n = () => Number($('[data-pol-n]').textContent), fill = () => Number($('[data-pol-fill]').getAttribute('height'));
  probe.beginDays(true, false, BEES);
  run(0.5);
  expect($('[data-pol]').hidden).toBe(false);
  expect([n(), fill()]).toEqual([0, 0]);
  const poppies = probe.patches.find((p: any) => p.sp === 4);
  let top = 0;
  for (let i = 0; i < 60 && n() < 3; i++) { probe.P.tx = probe.P.x = poppies.x; probe.P.tz = probe.P.z = poppies.z; run(0.2); if (n() < 3) top = Math.max(top, fill()); }
  // nearly full just before the third, then nearly empty again, and it's in the guide
  expect(n()).toBe(3);
  expect(top).toBeGreaterThan(6);
  expect(fill()).toBeLessThan(top / 2);
  expect(probe.save.guide.filter((k: string) => k === 'basket').length).toBe(1);
  // it's for the morning and midday, so it's gone by the afternoon
  probe.afternoon();
  run(0.5);
  expect($('[data-pol]').hidden).toBe(true);
}, 60000);

test('each bee fills up as she works, in the colour of the flower, and has nothing left on her once home', async () => {
  seed(4);
  const { game, root, probe } = await openGame();
  probe.save.tips = [...TAUGHT];
  let t = 0;
  const run = (s: number) => { for (let i = 0; i < s * 30; i++) game.update(1 / 30, (t += 1 / 30)); };
  const heavy = () => probe.swarm.map((b: any) => probe.loads.heavy(b.w));
  const count = root.querySelector('.hg-beestat') as HTMLElement;
  probe.beginDays(true, false, BEES);
  run(0.5);
  expect(Math.max(...heavy())).toBe(0);
  expect(count.hidden).toBe(true); // in the morning you can see them
  const poppies = probe.patches.find((p: any) => p.sp === 4);
  const stay = (s: number) => { for (let i = 0; i < s * 5; i++) { probe.P.tx = probe.P.x = poppies.x; probe.P.tz = probe.P.z = poppies.z; run(0.2); } };
  stay(2);
  const early = Math.max(...heavy());
  expect(early).toBeGreaterThan(0);
  stay(4);
  const later = heavy();
  expect(Math.max(...later)).toBeGreaterThan(early);
  expect(Math.max(...later)).toBeLessThan(1);
  // poppies are all pollen, and it's dark
  const l = probe.loads.look(probe.swarm[later.indexOf(Math.max(...later))].w);
  expect(l.n).toBe(0);
  expect(l.col.r + l.col.g + l.col.b).toBeLessThan(0.6);
  probe.afternoon();
  run(6);
  expect(Math.max(...heavy())).toBe(0);
  expect(count.hidden).toBe(false); // in a fight you want to know
}, 60000);

test('the heat ball holds: they stop dead till the chord lands, then all drop at once', async () => {
  seed(9);
  const { game, probe: g } = await openGame();
  g.beginDays(true, false, BEES);
  let t = 0;
  const step = () => game.update(1 / 60, (t += 1 / 60));
  g.day = 12;
  g.afternoon();
  const inIt = () => g.enemies.filter((e) => e.alive && Math.hypot(e.x - g.P.x, e.z - g.P.z) < 11);
  for (let i = 0; i < 60 * 40 && inIt().length < 3; i++) step();
  const all = inIt().filter((e) => e.kind !== 'giant' && e.kind !== 'prize'), were = all.map((e) => [e.x, e.z, e.hp]);
  expect(all.length).toBeGreaterThan(1);
  g.heat = 1;
  g.heatBall();
  expect(g.heat).toBe(0);
  // paused, they wait
  const esc = () => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }));
  step(); esc();
  for (let i = 0; i < 120; i++) step();
  expect(all.map((e) => [e.alive, e.balled])).toEqual(all.map(() => [true, true]));
  esc();
  let n = 1;
  while (all.every((e) => e.alive) && n++ < 120) { expect(all.map((e) => [e.x, e.z, e.hp])).toEqual(were); step(); }
  expect(all.some((e) => e.alive)).toBe(false);
  expect(Math.abs(n / 60 - 0.6)).toBeLessThan(0.04);
  expect(g.enemies.some((e) => e.balled)).toBe(false);
});

// A sound to play to, whose clock does as it's told. An iPhone's can say it's
// running and stand still, and a raider held for the chord must never wait on that
const withSound = async (o: { clock: (real: number) => number }) => {
  const is = { state: 'running', real: 0, balls: 0, restarts: 0 }, wasFetch = globalThis.fetch, G = globalThis as any;
  const buffer = (n = 4000) => { const a = new Float32Array(n); return { getChannelData: () => a, sampleRate: 8000, duration: n / 8000, length: n }; };
  G.AudioContext = function () {
    return new Proxy({}, { set: () => true, get: (_t, k) => k === 'currentTime' ? o.clock(is.real) : k === 'state' ? is.state : k === 'sampleRate' ? 8000
      : k === 'createBuffer' ? (_c: number, n: number) => buffer(n) : k === 'decodeAudioData' ? async () => buffer()
      : k === 'suspend' ? async () => { is.restarts++; } : k === 'resume' || k === 'close' ? async () => {}
      : k === 'createWaveShaper' ? () => { is.balls++; return blank; } : (blank as any)[k] });
  };
  G.fetch = async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) });
  return { is, off: () => { delete G.AudioContext; globalThis.fetch = wasFetch; } };
};
for (const [name, clock] of Object.entries({
  'keeping time': (s: number) => s,
  'stopped': () => 5,
  'stopping halfway': (s: number) => Math.min(s, 0.3),
  'jumping on a minute': (s: number) => (s > 0.1 ? s + 60 : s),
  'going back to 0': (s: number) => (s > 0.1 ? s - 60 : s),
})) test(`the heat ball lands whatever the sound does: its clock ${name}`, async () => {
  seed(9);
  let set = 0;
  const sound = await withSound({ clock: (real) => 100 + clock(real - set) });
  const { game, probe: g } = await openGame();
  try {
    g.save.tips = [...TAUGHT, 'coach-pa', 'coach-heat', 'coach-focus', 'coach-pm'];
    g.beginDays(true, false, BEES);
    let t = 0;
    const step = () => { sound.is.real += 1 / 60; game.update(1 / 60, (t += 1 / 60)); };
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyZ' }));
    await new Promise((r) => setTimeout(r, 1500)); // the sounds arrive
    g.day = 12;
    g.afternoon();
    const inIt = () => g.enemies.filter((e) => e.alive && Math.hypot(e.x - g.P.x, e.z - g.P.z) < 11);
    for (let i = 0; i < 60 * 40 && inIt().length < 3; i++) step();
    set = sound.is.real;
    g.heat = 1;
    g.heatBall();
    expect(sound.is.balls).toBeGreaterThan(0); // it's really playing
    const held = g.enemies.filter((e) => e.balled);
    expect(held.length).toBeGreaterThan(1);
    let n = 0;
    while (held.some((e) => e.balled) && n++ < 600) step();
    expect(Math.abs(n / 60 - 0.6)).toBeLessThan(name === 'keeping time' ? 0.04 : 0.17);
    // and the day gets to its end, with every ball there is set off
    for (n = 0; g.phase === 'defend' && n++ < 60 * 240;) {
      g.hp = 20;
      const e = g.enemies.filter((x) => x.alive).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0];
      if (e) { g.P.ta = Math.max(-1.4, Math.min(1.4, Math.atan2(e.x, -e.z))); Object.assign(g.mouseAt, { x: e.x, z: e.z, on: true }); }
      if (g.heat >= 1) g.heatBall();
      step();
    }
    expect(g.phase).toBe('evening');
  } finally { game.stop(); sound.off(); }
}, 60000);

test('a dance is earned by finding flowers, and stopping in the air is how you ask for it', async () => {
  seed(4);
  const { game, root, probe } = await openGame();
  probe.save.tips = [...TAUGHT];
  let t = 0;
  const run = (s: number) => { for (let i = 0; i < s * 30; i++) game.update(1 / 30, (t += 1 / 30)); };
  const put = (x: number, z: number) => { probe.P.tx = probe.P.x = x; probe.P.tz = probe.P.z = z; };
  const clear = () => { for (let a = 0; a < 60; a++) { const x = Math.sin(a) * (6 + a * 0.4), z = -Math.abs(Math.cos(a)) * (6 + a * 0.4); if (probe.patches.every((p: any) => Math.hypot(p.x - x, p.z - z) > p.r + 2)) return put(x, z); } };
  probe.beginDays(true, false, BEES);
  run(0.5);
  // waiting gets you nothing, however long
  expect(probe.waggles).toBe(0);
  probe.P.tz -= 5; run(2);
  clear(); run(1); clear(); run(5);
  expect(probe.dance.on).toBe(false);
  // a drink from flowers they found does, once each, and only 1 at a time
  const [a, b] = probe.patches.filter((p: any) => p.max > 6);
  put(a.x, a.z); run(3);
  expect(probe.waggles).toBe(1);
  put(b.x, b.z); run(3);
  expect(probe.waggles).toBe(1);
  // off again before she's started, and it's kept
  clear(); run(1.2);
  expect([probe.dance.on, probe.waggles]).toEqual([false, 1]);
  put(a.x, a.z); run(0.2);
  clear(); run(2.8);
  expect([probe.dance.on, probe.waggles]).toEqual([true, 0]);
  // going back to the same flowers isn't finding any
  run(9);
  put(a.x, a.z); run(2);
  expect(probe.waggles).toBe(0);
  // the map's on the slate in the shed, and the guide's on the bench
  (root.querySelector('[data-pause-open]') as HTMLElement).click(); run(0.1);
  (root.querySelector('[data-shed-slate]') as HTMLElement).click();
  expect((root.querySelector('[data-map]') as HTMLElement).hidden).toBe(false);
  (root.querySelector('[data-map-shut]') as HTMLElement).click();
  (root.querySelector('[data-pause-guide]') as HTMLElement).click();
  expect(probe.views.at.sheet).toBe('book');
  (root.querySelector('[data-colony-back]') as HTMLElement).click();
  expect([probe.views.at.sheet, probe.paused]).toEqual(['pause', true]);
}, 60000);
