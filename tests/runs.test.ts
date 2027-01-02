import { expect, test } from 'bun:test';
import * as THREE from 'three';
import { seed } from './hive-harness';
import { carryOf, FULLS, runsOf, saidHome } from '../src/scripts/hive/runs';
const { createBee } = await import('../src/scripts/bee');
const { createHiveGame } = await import('../src/scripts/hive-game');

test('the 2nd run is earned with 3 full loads, and there is never a 3rd', () => {
  expect(runsOf({})).toBe(1);
  expect(runsOf({ fulls: FULLS - 1 })).toBe(1);
  expect(runsOf({ fulls: FULLS })).toBe(2);
  expect(runsOf({ fulls: FULLS * 9 })).toBe(2);
  expect(carryOf(10)).toBeGreaterThan(carryOf(4));
  expect(saidHome(true, 1, 0)).toContain('2 more');
});

test('a morning has no clock, stops at full, and goes again when there is a run left', () => {
  seed(4); localStorage.clear();
  const root = document.createElement('section'); document.body.replaceChildren(root);
  const game = createHiveGame({ bee: createBee(), env: new THREE.Texture(), texLoader: { load: () => new THREE.Texture() } as unknown as THREE.TextureLoader, root, reduceMotion: true, exitLabel: 'Out', onExit() {}, runs: true });
  game.resize(1200, 900); game.start();
  const g = game.probe;
  g.save.tips = ['fly', 'spray', 'drink', 'dance', 'read', 'call', 'coach-am', 'coach-pm', 'coach-pa', 'coach-patch', 'coach-trap', 'coach-heat', 'coach-focus', 'coach-see'];
  g.save.fulls = FULLS;
  let t = 0;
  const wait = (s: number) => { for (let i = 0; i < s * 30; i++) game.update(1 / 30, (t += 1 / 30)); };
  g.beginDays(true, false, { breed: 'amm', hive: 'national', keeper: { hair: 0, face: 0, suit: 0, looks: 50, name: '' } });
  expect(g.run.of).toBe(2);
  g.found('dance'); // its 3 bees come now, so how much they can carry stays put
  g.P.tx = 0; g.P.tz = 9; // nowhere near a flower
  wait(90);
  expect(g.phase).toBe('forage');
  const drink = () => { for (let i = 0; i < 3600 && !g.run.full; i++) { const p = g.patches.filter((x) => x.n > 0.05 && !x.watch)[0]; if (p) { g.P.tx = p.x; g.P.tz = p.z; } game.update(1 / 30, (t += 1 / 30)); } };
  drink();
  expect(g.run.full).toBe(true);
  const left = g.patches.reduce((a, p) => a + p.n, 0);
  wait(4); // over the flowers still, and none of it goes
  expect(g.patches.reduce((a, p) => a + p.n, 0)).toBe(left);
  g.takeHome(); wait(8);
  expect(g.phase).toBe('forage');
  expect(g.run.no).toBe(2);
  expect(g.run.load).toBeLessThan(1);
  expect(g.patches.reduce((a, p) => a + p.n, 0)).toBe(left); // what's gone is gone till tomorrow
  drink();
  expect(g.run.full).toBe(true);
  expect(g.patches.reduce((a, p) => a + p.n, 0)).toBeGreaterThan(left * 0.2); // and there's always some they couldn't carry
  g.takeHome(); wait(8);
  expect(g.phase).toBe('build');
  expect(g.save.fulls).toBe(FULLS + 2);
  expect(localStorage.getItem('fk-hive-game')).toBeNull(); // `runs` is the old trial's games, kept apart from everybody's own
}, 60000);
