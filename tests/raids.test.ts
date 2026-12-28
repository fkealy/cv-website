import { expect, test } from 'bun:test';
import { giantOn, raidOf } from '../src/scripts/hive/raids';
import { createFlock, steerSwarm } from '../src/scripts/hive/flight';

const days = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

test('raids climb to each harvest, then ease off for spring', () => {
  expect(days(1, 7).map(raidOf)).toEqual(days(1, 7)); // season 1 is as it always was
  for (let s = 1; s < 8; s++) {
    const first = s * 7 + 1, harvest = first + 6;
    for (const d of days(first, harvest - 1)) expect(raidOf(d + 1)).toBeGreaterThan(raidOf(d));
    expect(raidOf(first)).toBeLessThan(raidOf(first - 1) - 1); // a rest
    expect(raidOf(harvest)).toBeGreaterThan(raidOf(harvest - 7) + 2); // and a harder top
    expect(raidOf(first)).toBeGreaterThan(raidOf(first - 7)); // but never back to the start
  }
  expect(days(1, 21).filter(giantOn)).toEqual([6, 7, 10, 13, 14, 17, 20, 21]);
});

test('the swarm is flown: it comes round at a rate, and glides when let go', () => {
  const p = { x: 0, z: 0, vx: 0, vz: 0 }, dt = 1 / 60;
  const on = (s: number, to: Parameters<typeof steerSwarm>[1], brake = false) => { for (let i = 0; i < s * 60; i++) steerSwarm(p, to, 7.5, dt, brake); };
  on(1, { x: 0, z: -1, push: 1 });
  expect(Math.hypot(p.vx, p.vz)).toBeGreaterThan(7.2); // eases up to it
  // turned back on itself, it swings round and never stops dead or jumps
  let was = Math.atan2(p.vx, -p.vz), slow = 9;
  for (let i = 0; i < 90; i++) {
    steerSwarm(p, { x: 0.01, z: 1, push: 1 }, 7.5, dt, false);
    const h = Math.atan2(p.vx, -p.vz);
    expect(Math.abs(Math.atan2(Math.sin(h - was), Math.cos(h - was)))).toBeLessThan(0.2);
    was = h; slow = Math.min(slow, Math.hypot(p.vx, p.vz));
  }
  expect(slow).toBeGreaterThan(2);
  expect(p.vz).toBeGreaterThan(7);
  const z = p.z;
  on(0.2, null);
  expect(p.z).toBeGreaterThan(z + 0.8);
  on(1.4, null);
  expect(Math.hypot(p.vx, p.vz)).toBe(0);
});

test('the bees in it keep up, keep apart, and lean into their turns', () => {
  const f = createFlock(), n = 40, dt = 1 / 60;
  let x = 0, z = 0, bank = 0, wrong = 0, turns = 0;
  for (let i = 0; i < n; i++) f.from(i, 0, 0.7, 0, 0);
  for (let k = 0; k < 600; k++) {
    const a = k < 300 ? 0 : 1.5, v = k < 480 ? 7.5 : 0, vx = Math.sin(a) * v, vz = -Math.cos(a) * v;
    x += vx * dt; z += vz * dt;
    f.apart(n, () => true);
    for (let i = 0; i < n; i++) {
      const h = f.wings[i].h, w = f.fly(i, { x, y: 0.75, z, vx, vz, a, count: n, loose: 1 }, dt), d = Math.atan2(Math.sin(w.h - h), Math.cos(w.h - h));
      expect(Number.isFinite(w.x + w.y + w.z + w.h + w.bank + w.pitch)).toBe(true);
      expect(Math.abs(w.bank)).toBeLessThanOrEqual(1.06); // about 60 degrees
      bank = Math.max(bank, Math.abs(w.bank));
      if (Math.abs(d) > 0.1) { turns++; if (Math.sign(w.bank) === Math.sign(d)) wrong++; }
      if (k > 120) expect(Math.hypot(w.x - x, w.z - z)).toBeLessThan(7);
    }
  }
  expect(bank).toBeGreaterThan(0.6);
  expect(turns).toBeGreaterThan(200);
  expect(wrong / turns).toBeLessThan(0.25); // only while she's still rolling out of the last one
  const home = f.wings.filter((w) => Math.hypot(w.x - x, w.z - z) < 3.5).length;
  expect(home).toBe(n); // stopped, they gather
});
