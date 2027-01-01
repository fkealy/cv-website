import { expect, test } from 'bun:test';
import { createPace, STEPS } from '../src/scripts/hive/pace';

const run = (ms: (step: number) => number, n = 4000) => {
  let sharp = 1, grass = 1;
  const p = createPace({ set: (s, g) => { sharp = s; grass = g; } });
  for (let i = 0; i < n; i++) p.frame(ms(p.step) / 1000, 'morning', 1);
  return { step: p.step, sharp, grass };
};

test('a phone that keeps up is left alone', () => { expect(run(() => 16.7)).toEqual({ step: 0, sharp: 1, grass: 1 }); });

test('a slow one gets cheaper a step at a time, and stops when it keeps up', () => {
  const r = run((k) => [30, 25, 20, 17, 17, 17][k]);
  expect([r.step, r.sharp, r.grass]).toEqual([2, ...STEPS[2]]);
  expect(run((k) => 60 - k * 5).step).toBe(STEPS.length - 1);
});

test("a phone saving its battery is held to 30 a second whatever's drawn, so it gets the best picture back", () => {
  expect(run(() => 33.3)).toEqual({ step: 0, sharp: 1, grass: 1 });
});

test("1 long frame isn't a slow phone", () => {
  let n = 0;
  expect(run(() => (++n % 120 ? 16.7 : 80)).step).toBe(0);
});
