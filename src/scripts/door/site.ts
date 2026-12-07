// Where the hive stands. On the first morning you set the hive down somewhere
// in the meadow and turn its door, and three readings tell you how good a
// spot it is, the way a beekeeper would look at it:
//   sun      the morning sun on the door gets the bees out early: a longer
//            morning and more foragers. Trees to the east shade it.
//   shelter  the wind here comes from the south-west. A hedge or a tree on
//            that side, and a door turned away from it, keep the swarm from
//            being blown about, by day and at the door.
//   flowers  how close the drifts are. Nothing's changed in the rules for it:
//            nearer flowers just mean shorter flights, so more nectar home.
// All in the meadow's own metres, as it's drawn before the hive's set down
// (north is −z, east +x). The hive's door looks along −z turned by face.
import { HX, HY } from './rules';
import { PATCHES } from './meadow';

export const FIELD = 26; // the hedge's radius, in metres, round HEDGE_C
export const HEDGE_C = { x: 0, z: -4 };
export const TREES: [number, number, number][] = [[9.5, -2.5, 1.25], [-7.5, -18.5, 1.4], [-3.2, 3.5, 0.9]];
export const STREAM_PTS: [number, number][] = [[-34, -8], [-22, -9.5], [-12, -10.2], [-6, -11.6], [0, -12.2], [5, -13.2], [10, -13.6], [17, -12.4], [24, -12.8], [34, -11]];
let streamSamples: { x: number; z: number }[] = [];
/** set by the view, which samples the stream's curve */
export const setStream = (pts: { x: number; z: number }[]) => { streamSamples = pts; };
export const streamDist = (x: number, z: number) => { let d = 1e9; for (const p of streamSamples) d = Math.min(d, (p.x - x) ** 2 + (p.z - z) ** 2); return Math.sqrt(d); };

const U = 0.01;
const patchW = (p: (typeof PATCHES)[number]) => ({ x: (p.x0 - HX) * U, z: (p.y0 - HY) * U, r: p.r * U });

/** somewhere a hive can go: inside the hedge, off the flowers, out of the stream and the trees */
export function canStand(x: number, z: number) {
  if (Math.hypot(x - HEDGE_C.x, z - HEDGE_C.z) > FIELD - 2.2) return false;
  if (streamDist(x, z) < 1.6) return false;
  for (const p of PATCHES) { const w = patchW(p); if (Math.hypot(x - w.x, z - w.z) < w.r + 0.7) return false; }
  for (const [tx, tz, k] of TREES) if (Math.hypot(x - tx, z - tz) < k * 1.1 + 0.6) return false;
  return true;
}
/** the nearest spot to (x, z) a hive can stand on, looking outwards a ring at a time */
export function nearestStand(x: number, z: number) {
  if (canStand(x, z)) return { x, z };
  for (let r = 0.3; r < 12; r += 0.3) for (let a = 0; a < 6.28; a += 0.3 / r) { const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (canStand(px, pz)) return { x: px, z: pz }; }
  return { x: 0, z: 0 };
}

export type Reading = { sun: number; shelter: number; flowers: number; shade: boolean; windbreak: string | null; near: string | null; damp: boolean };
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const EAST = { x: 0.94, z: 0.34 }; // where the morning sun comes up, a little south of east
const SW = { x: -0.707, z: 0.707 }; // where the wind comes from

/** the door's direction on the ground, for a hive turned by face */
export const doorDir = (face: number) => ({ x: -Math.sin(face), z: -Math.cos(face) });

export function readSite(x: number, z: number, face: number): Reading {
  const d = doorDir(face);
  // sun: the door turned to the morning, and nothing tall between it and the sun
  let shade = false;
  for (const [tx, tz, k] of TREES) {
    const ox = tx - x, oz = tz - z, along = ox * EAST.x + oz * EAST.z, side = Math.abs(ox * EAST.z - oz * EAST.x);
    if (along > 0 && along < 7 * k && side < k * 1.3) shade = true;
  }
  const facing = (d.x * EAST.x + d.z * EAST.z + 1) / 2;
  const sun = clamp01(facing * 0.75 + (shade ? 0 : 0.3) - 0.05);
  // shelter: a windbreak on the south-west side, and a door that isn't looking into the wind
  let brk = 0, windbreak: string | null = null;
  for (let s = 0.5; s <= 8; s += 0.25) {
    const px = x + SW.x * s, pz = z + SW.z * s;
    const tree = TREES.find(([tx, tz, k]) => Math.hypot(px - tx, pz - tz) < k * 1.4);
    const hedge = Math.hypot(px - HEDGE_C.x, pz - HEDGE_C.z) > FIELD - 0.6;
    if (tree || hedge) { brk = 1 - (s - 0.5) / 8; windbreak = tree ? 'tree' : 'hedge'; break; }
  }
  const into = Math.max(0, d.x * SW.x + d.z * SW.z);
  const damp = streamDist(x, z) < 3.2;
  const shelter = clamp01(brk * 0.8 + (1 - into) * 0.3 - (damp ? 0.15 : 0));
  // flowers: the three nearest drifts, nearer is better
  const ds = PATCHES.map((p) => { const w = patchW(p); return { n: p.name, d: Math.max(0, Math.hypot(x - w.x, z - w.z) - w.r) }; }).sort((a, b) => a.d - b.d);
  const c = ds.slice(0, 3).map((p) => 1 / (1 + p.d / 5));
  const flowers = clamp01((c[0] * 0.6 + (c[1] + c[2]) * 0.2 - 0.2) / 0.4);
  return { sun, shelter, flowers, shade, windbreak, near: ds[0]?.n ?? null, damp };
}

/** what the spot does to the game: how long the morning is, how many go out, the wind they fly in */
export function siteEffects(r: Reading, face: number) {
  // the wind, blowing to the north-east, turned into the hive's frame (plan px per second)
  const w = (1 - r.shelter) * 110, wx = -SW.x * w, wz = -SW.z * w;
  const c = Math.cos(face), s = Math.sin(face);
  return {
    morning: Math.round(70 + r.sun * 35),
    swarm: 18 + Math.round(r.sun * 8),
    wind: { x: c * wx - s * wz, y: s * wx + c * wz },
  };
}

/** the readings in words, short, for the tags over the hive */
export function sayReading(r: Reading) {
  const lvl = (v: number) => (v > 0.7 ? 'good' : v > 0.4 ? 'fair' : 'poor');
  return {
    sun: { lvl: lvl(r.sun), say: r.shade ? 'Shaded by a tree in the morning' : r.sun > 0.7 ? 'Morning sun on the door' : r.sun > 0.4 ? 'Some morning sun' : 'Door turned from the morning' },
    shelter: { lvl: lvl(r.shelter), say: r.damp ? 'Damp, by the stream' : r.windbreak && r.shelter > 0.6 ? `Out of the wind, behind the ${r.windbreak}` : r.shelter > 0.4 ? 'A bit of wind' : 'Open to the south-west wind' },
    flowers: { lvl: lvl(r.flowers), say: r.flowers > 0.7 ? `Close to the ${r.near?.toLowerCase()}` : r.flowers > 0.4 ? 'A short flight to flowers' : 'A long way to flowers' },
  };
}

/** the places a beekeeper might put a hive in this meadow, each good for something and poor for something */
export const SPOTS: { name: string; x: number; z: number; look: number }[] = [
  // look: which way the camera looks at it from (radians round from the south), so nothing tall is in the way
  { name: 'Out in the open', x: 0, z: -2, look: 0 },
  { name: 'In the lee of the oak', x: 11, z: -4.5, look: 0.85 },
  { name: 'Down by the stream', x: 2, z: -9.7, look: 0 },
  { name: 'Under the hedge', x: -15, z: 10, look: 2.4 },
  { name: 'By the little tree', x: -4.8, z: 3, look: -0.75 },
];
