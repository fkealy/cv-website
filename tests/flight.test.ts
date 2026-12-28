import { expect, test } from 'bun:test';
import { hum, steerSwarm, type Steer } from '../src/scripts/hive/flight';

const TOP = 7.5;
/** flown like this, one leg after another, at this many frames a second */
const fly = (hz: number, legs: [Steer | null, number][]) => {
  const p = { x: 0, z: 0, vx: 0, vz: 0, turn: 0 }, turns: number[] = [];
  for (const [to, secs] of legs) for (let i = 0; i < Math.round(secs * hz); i++) { steerSwarm(p, to, TOP, 1 / hz, false); turns.push(p.turn); }
  return { p, turns };
};
const north: Steer = { x: 0, z: -1, push: 1 }, east: Steer = { x: 1, z: 0, push: 1 }, west: Steer = { x: -1, z: 0, push: 1 };

test('the swarm comes round in a curve, and soon enough', () => {
  const { p, turns } = fly(60, [[north, 1.5], [east, 0.5]]);
  expect(p.vx).toBeGreaterThan(5);
  expect(Math.abs(p.vz)).toBeLessThan(1);
  // the turn builds up: no frame where it's suddenly on
  expect(Math.max(...turns.slice(1).map((v, i) => Math.abs(v - turns[i])))).toBeLessThan(1.5);
  // right back the other way takes well under a second
  expect(fly(60, [[east, 1.5], [west, 0.8]]).p.vx).toBeLessThan(-5);
});

test('it flies the same at 30 frames a second as at 120', () => {
  const legs: [Steer | null, number][] = [[north, 1], [east, 1], [null, 2]], a = fly(30, legs).p, b = fly(120, legs).p;
  expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.5);
});

test('let go and they glide a little way, then stop', () => {
  const a = fly(60, [[north, 1.5]]).p, b = fly(60, [[north, 1.5], [null, 2]]).p;
  expect(a.z - b.z).toBeGreaterThan(1.5);
  expect(a.z - b.z).toBeLessThan(4);
  expect(Math.hypot(b.vx, b.vz)).toBe(0);
});

test('the hum keeps every bee moving, and near her own line', () => {
  for (let i = 0; i < 40; i++) {
    let far = 0, went = 0, was = hum(i, 0, 0);
    for (let t = 0; t < 20; t += 1 / 60) {
      const h = hum(i, t, 0);
      far = Math.max(far, Math.hypot(h.x, h.y, h.z));
      went += Math.hypot(h.x - was.x, h.y - was.y, h.z - was.z);
      was = h;
    }
    expect(far).toBeLessThan(0.35);
    expect(went / 20).toBeGreaterThan(0.2);
  }
  // no two alike
  expect(new Set(Array.from({ length: 40 }, (_, i) => hum(i, 3, 0).x.toFixed(5))).size).toBe(40);
});
