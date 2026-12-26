import { expect, test } from 'bun:test';
import { spread, type Label } from '../src/scripts/hive/labels';

const band = { l: 6, t: 70, r: 369, b: 690 }; // a phone, between the top bar and the line along the bottom
const boxes = (ls: Label[]) => spread(ls, band).map((s, i) => ({ l: s.x - ls[i].w / 2, r: s.x + ls[i].w / 2, t: s.y - ls[i].h, b: s.y }));

test('labels: one on its own sits over its hive', () => {
  expect(spread([{ x: 200, y: 400, w: 100, h: 50 }], band)).toEqual([{ x: 200, y: 400 }]);
});

test('labels: a crowd never overlaps or leaves the screen', () => {
  // 14 hives, all within a thumb's width of each other at the edge
  const crowd = Array.from({ length: 14 }, (_, i) => ({ x: 20 + (i * 37) % 90, y: 420 + (i * 23) % 60, w: 105, h: 58 }));
  const at = boxes(crowd);
  at.forEach((a, i) => {
    expect(a.l >= band.l && a.r <= band.r && a.t >= band.t && a.b <= band.b).toBe(true);
    at.slice(i + 1).forEach((b) => expect(a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b).toBe(false));
  });
});
