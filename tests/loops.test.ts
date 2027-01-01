import { expect, test } from 'bun:test';
import { DARK, fit, LANDS, LIGHT, midiOf, phraseOf, ROUND, type Part } from '../src/scripts/hive/music/loops';
import { createPilot, createToy } from '../src/scripts/hive/music/loops-toy';

const PARTS: Part[] = ['viola', 'bass', 'clarinet', 'cello', 'box'];
const flown = (n: number, from = 100, gap = 2) => Array.from({ length: n }, (_, i) => ({ step: from + i * gap, deg: i % 9, vel: 0.7 }));

test('a flower keeps what was flown, where it fell in the bar', () => {
  const p = phraseOf(flown(6, 64, 4), 'viola');
  expect(p.map((t) => [t.at, t.deg])).toEqual([[0, 0], [4, 1], [8, 2], [12, 3], [16, 4], [20, 5]]);
});
test('every part gets a tune, however it was flown, and never 2 notes at once', () => {
  for (const part of PARTS) for (const n of [0, 1, 3, 16, 40]) {
    const p = phraseOf(flown(n), part);
    expect(p.length).toBeGreaterThan(1);
    expect(new Set(p.map((t) => t.at)).size).toBe(p.length);
    for (const t of p) { expect(t.at).toBeWithin(0, ROUND); expect(t.len).toBeWithin(1, 16); }
  }
});
test('coming back adds to it, up to a point', () => {
  const a = phraseOf(flown(8, 64, 4), 'viola'), b = phraseOf(flown(8, 66, 4), 'viola', a, 2);
  expect(b.length).toBeGreaterThan(a.length);
  expect(b.length).toBeLessThanOrEqual(13);
});
test('notes land in the chord and in reach', () => {
  for (const c of [...LIGHT, ...DARK]) for (let d = -3; d < 14; d++) { const m = fit(midiOf(d), c.pcs, 57, 79); expect(c.pcs).toContain(m % 12); expect(m).toBeWithin(57, 80); }
});
test('the pilot gets round the flowers and then sees off an afternoon, wide and tall', () => {
  for (const [w, h] of [[16, 9], [8, 14]]) {
    const toy = createToy(w, h), fly = createPilot(toy), got = new Set<string>(), n: Record<string, number> = {};
    for (let i = 0; i < 60 * 200 && !n.over; i++) for (const e of toy.step(1 / 60, fly(1 / 60))) { n[e.what] = (n[e.what] ?? 0) + 1; if (e.what === 'kept') got.add(e.id!); }
    expect(got.size).toBe(5);
    expect(n.cleared).toBe(3);
    expect(n.over).toBe(1);
    expect((n.down ?? 0) + (n.big ?? 0) + (n.inside ?? 0) + (n.caught ?? 0) + (n.cooked ?? 0)).toBe(33);
    expect(n.down + (n.big ?? 0) + (n.cooked ?? 0)).toBeGreaterThan(15);
  }
});
test('nobody drinks in the afternoon, and left alone some get in', () => {
  const toy = createToy(16, 9), seen = new Set<string>();
  toy.s.p.x = toy.s.blooms[1].x; toy.s.p.z = toy.s.blooms[1].z;
  toy.afternoon();
  for (let i = 0; i < 60 * 60 && toy.s.phase === 'afternoon'; i++) for (const e of toy.step(1 / 60, { x: 0, z: 0, push: 0 })) seen.add(e.what);
  expect(seen.has('sip')).toBe(false);
  expect(seen.has('inside')).toBe(true);
});
test('midday: building costs what it does in the game, only then, and only with the honey', () => {
  const toy = createToy(16, 9);
  toy.s.honey = 55;
  expect(toy.build(0, 'guard')).toBe(false); // still morning
  toy.midday();
  expect(toy.build(0, 'guard')).toBe(true);
  expect(toy.s.honey).toBe(25);
  expect(toy.build(0, 'trap')).toBe(false); // that ring's taken
  expect(toy.build(1, 'guard')).toBe(false); // can't afford it
  expect(toy.build(1, 'patch')).toBe(true);
  expect(toy.s.honey).toBe(1);
});
test('defences are worth having', () => {
  const got = (kind: 'guard' | 'patch' | 'trap' | null) => {
    const toy = createToy(16, 9);
    let n = 0;
    toy.midday(); toy.s.honey = 9999; 
    if (kind) toy.s.rings.forEach((_, i) => toy.build(i, kind));
    toy.afternoon();
    for (let i = 0; i < 60 * 90 && toy.s.phase === 'afternoon'; i++) for (const e of toy.step(1 / 60, { x: 0, z: 0, push: 0 })) if (e.what === 'inside') n++;
    return n;
  };
  const none = got(null);
  expect(got('guard')).toBeLessThan(none);
  expect(got('trap')).toBeLessThan(none);
});
test('from midday the swarm keeps to its half circle, and only so far round', () => {
  const toy = createToy(16, 9);
  toy.midday(); toy.afternoon();
  for (let i = 0; i < 180; i++) toy.step(1 / 60, { x: 0, z: 1, push: 1, slide: 1 });
  const { p, hive, arc, a } = toy.s;
  expect(Math.hypot(p.x - hive.x, p.z - hive.z)).toBeCloseTo(arc, 1);
  expect(a).toBeCloseTo(1.4, 1);
  expect(p.x).toBeGreaterThan(hive.x);
});
test('the afternoon has notes the meadow never does', () => {
  const day = new Set([0, 1, 2, 3, 4].map((d) => midiOf(d) % 12).concat(LIGHT.flatMap((c) => c.pcs)));
  expect(DARK.flatMap((c) => c.pcs).filter((n) => !day.has(n)).length).toBeGreaterThan(3);
});
test('the heat ball: only when it is charged, and a giant only loses half', () => {
  const toy = createToy(16, 9), { s } = toy, go = (heat = false) => toy.step(1 / 60, { x: 0, z: 0, push: 0, heat }).map((e) => e.what);
  toy.midday(); toy.afternoon();
  for (let i = 0; i < 90; i++) go();
  const one = (kind: 'wasp' | 'hornet' | 'giant', x: number) => ({ x: s.p.x + x, z: s.p.z - 2, vx: 0, vz: 1, hp: kind === 'giant' ? 36 : 9, kind, hurt: 0, stuck: 0, seed: 1 });
  s.raiders = [one('wasp', -1), one('hornet', 1), one('giant', 2)]; s.volley = 9;
  expect(go(true)).not.toContain('heat');
  s.heat = 1;
  expect(go(true)).toContain('heat');
  // they stop dead, and drop together as the chord lands
  const were = s.raiders.map((r) => [r.x, r.z, r.hp]);
  let n = 0, got: string[] = [];
  while (!got.length && n++ < 60) { expect(s.raiders.map((r) => [r.x, r.z, r.hp])).toEqual(were); got = go().filter((w) => w === 'landed' || w === 'cooked'); }
  expect(got).toEqual(['landed', 'cooked', 'cooked']);
  expect(Math.abs(n / 60 - LANDS)).toBeLessThan(0.02);
  expect(s.raiders.map((r) => [r.kind, r.hp])).toEqual([['giant', 18]]);
  expect(s.heat).toBe(0);
});
test('a crowd of any size comes, all different, and is over in the end', () => {
  for (const n of [1, 10, 160]) {
    const toy = createToy(8, 14);
    toy.rush(n);
    expect(new Set(toy.s.raiders.map((r) => r.seed)).size).toBe(n);
    for (let i = 0; i < 60 * 90 && toy.s.phase === 'afternoon'; i++) toy.step(1 / 60, { x: 0, z: 0, push: 0, to: Math.sin(i / 60) });
    expect(toy.s.phase).toBe('morning');
  }
});
