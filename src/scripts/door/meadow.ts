// The cosy half: a morning out in the meadow, as rules only, the way v1's
// morning plays. The field is big (about 50 m across, the hive near the
// bottom) and the flowers grow in drifts out across it, richer the further out
// they are. You fly the swarm with the same slide as the fight. Bring it over
// a drift and the whole swarm comes down onto the flowers: each bee lands on a
// head, drinks, and hops to the next every couple of seconds, packing pollen
// as she goes. What they drink flies home to the door in amber drops of
// nectar. Fly on and they lift off and follow. When the morning's done the
// wasps find the hive. Same plan frame as ./rules.ts: 1 plan px = 1 cm.
import { DOOR, HX, HY, HS } from './rules';
import { flyStep, type Steer } from './flight';

export type Kind = 'clover' | 'buttercup' | 'bramble' | 'redclover' | 'daisy';
export type Head = { x: number; y: number; x0: number; y0: number; h: number; nectar: number; max: number; on: number; turn: number };
export type Patch = { name: string; kind: Kind; x: number; y: number; x0: number; y0: number; r: number; heads: Head[]; rich: number };
export type Bee = {
  x: number; y: number; h: number; vx: number; vy: number;
  head: Head | null; hop: number; landed: boolean; load: number;
  a: number; r: number; w: number; dh: number; ph: number;
};
export type Dot = { x: number; y: number; h: number; v: number; t: number; sx: number; sy: number; sh: number; dur: number };
export type MEv =
  | { e: 'nectar'; v: number }
  | { e: 'land'; x: number; y: number; h: number }
  | { e: 'arrive'; p: Patch }
  | { e: 'dusk' };

// heads stand at these heights (metres); bees land on top
export const HEAD_H: Record<Kind, number> = { clover: 0.12, buttercup: 0.17, bramble: 0.26, redclover: 0.15, daisy: 0.22 };
// how much nectar is in each head, how much of what they take is pollen, how thickly they grow
const KIND: Record<Kind, { nectar: number; pollen: number; density: number }> = {
  clover: { nectar: 1, pollen: 0.2, density: 1.2 },
  buttercup: { nectar: 0.5, pollen: 0.6, density: 0.9 },
  bramble: { nectar: 1.3, pollen: 0.3, density: 0.7 },
  redclover: { nectar: 1.4, pollen: 0.2, density: 0.9 },
  daisy: { nectar: 0.6, pollen: 0.4, density: 0.9 },
};
/** the hedge, in plan px from the hive */
export const FIELD_R = 2600;

let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const rand = (a: number, b: number) => a + Math.random() * (b - a);

const patch = (name: string, kind: Kind, x: number, y: number, r: number): Patch => {
  const heads: Head[] = [];
  const dist = Math.hypot(x - HX, y - HY), rich = 1 + dist / 1600; // further out, richer
  const n = Math.round(((r * r) / 380) * KIND[kind].density);
  for (let i = 0; i < n; i++) {
    // thick in the middle of a drift, thinning to the edge
    const a = rnd() * 6.283, d = Math.pow(rnd(), 0.7) * r;
    const max = KIND[kind].nectar * rich;
    heads.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, x0: x + Math.cos(a) * d, y0: y + Math.sin(a) * d, h: HEAD_H[kind] * (0.8 + rnd() * 0.4) * (1 - (d / r) * 0.2), nectar: max, max, on: 0, turn: rnd() * 6.283 });
  }
  return { name, kind, x, y, x0: x, y0: y, r, heads, rich };
};
// out from the hive (at 195, 700); the meadow runs up the screen, to y < 0
export const PATCHES: Patch[] = [
  patch('White clover', 'clover', HX - 300, HY - 700, 140),
  patch('Ox-eye daisies', 'daisy', HX + 620, HY - 1000, 130),
  patch('Buttercups', 'buttercup', HX - 80, HY - 1600, 160),
  patch('Red clover', 'redclover', HX - 1200, HY - 1350, 130),
  patch('Bramble', 'bramble', HX + 1300, HY - 1900, 170),
  patch('White clover', 'clover', HX + 1400, HY - 500, 130),
  patch('Ox-eye daisies', 'daisy', HX - 1300, HY - 400, 120),
  patch('Red clover', 'redclover', HX + 300, HY - 2300, 140),
];

/** the middle of the hedge, in plan px; it moves when the hive's set down somewhere else */
export const FIELD_C = { x: HX, y: HY - 400, x0: HX, y0: HY - 400 };
/**
 * The meadow is drawn once, as if the hive stood at the plan's hive point. Set
 * the hive down somewhere else (spot, in metres from there, and turned by face)
 * and everything in the meadow moves round it instead, so the rules can go on
 * treating the hive as the middle of the plan.
 */
export function relocate(spotX: number, spotZ: number, face: number) {
  const c = Math.cos(face), s = Math.sin(face);
  const to = (x0: number, y0: number) => {
    const lx = (x0 - HX) / 100 - spotX, lz = (y0 - HY) / 100 - spotZ;
    // into the hive's own frame: undo its turn (three's rotation.y = face)
    const hx = c * lx - s * lz, hz = s * lx + c * lz;
    return { x: HX + hx * 100, y: HY + hz * 100 };
  };
  for (const p of PATCHES) {
    Object.assign(p, to(p.x0, p.y0));
    for (const h of p.heads) Object.assign(h, to(h.x0, h.y0));
  }
  Object.assign(FIELD_C, to(FIELD_C.x0, FIELD_C.y0));
}

export function createMeadow(dayLen = 90) {
  let SWARM = 22;
  const SPEED = 420, HALF = 40;
  const fresh = () => {
    const bees: Bee[] = [];
    for (let i = 0; i < SWARM; i++) bees.push({ x: DOOR.x + rand(-10, 10), y: DOOR.y - rand(0, 20), h: 0.4, vx: 0, vy: 0, head: null, hop: 0, landed: false, load: 0, a: rand(0, 6.28), r: Math.sqrt(Math.random()), w: rand(0.7, 1.4) * (Math.random() < 0.5 ? -1 : 1), dh: rand(-1, 1), ph: rand(0, 6.28) });
    for (const p of PATCHES) for (const h of p.heads) { h.nectar = h.max; h.on = 0; }
    return {
      t: 0, nectar: 0, pollen: 0, over: false, gx: DOOR.x, gy: DOOR.y - 380, gxTo: DOOR.x, gyTo: DOOR.y - 380, vx: 0, vy: 0, turn: 0, flying: false, steer: null as Steer,
      bees, dots: [] as Dot[], patches: PATCHES, events: [] as MEv[], drinking: null as Patch | null,
    };
  };
  let M = fresh();
  /** inside the hedge, out of the hive */
  const keepIn = (x: number, y: number) => {
    let dx = x - FIELD_C.x, dy = y - FIELD_C.y; const d = Math.hypot(dx, dy) || 1;
    if (d > FIELD_R - 200) { dx *= (FIELD_R - 200) / d; dy *= (FIELD_R - 200) / d; }
    let ex = FIELD_C.x + dx - HX, ey = FIELD_C.y + dy - HY; const e = Math.hypot(ex, ey) || 1;
    if (e < HS + 50) { ex *= (HS + 50) / e; ey *= (HS + 50) / e; }
    return { x: HX + ex, y: HY + ey };
  };

  /** where the swarm should go: anywhere inside the hedge, but not into the hive */
  const aim = (x: number, y: number) => {
    const p = keepIn(x, y);
    M.gxTo = p.x; M.gyTo = p.y;
  };

  const step = (dt: number) => {
    if (M.over) return;
    M.t += dt;
    // you fly the swarm (./flight.ts); it stays inside the hedge and out of the hive
    {
      const px = M.gx, py = M.gy;
      flyStep(M, M.steer, dt, SPEED, 700, 2.4);
      // the wind: a sheltered hive's foragers hardly feel it
      const gust = 0.6 + 0.4 * Math.sin(M.t * 0.7);
      M.gx += wind.x * dt * gust; M.gy += wind.y * dt * gust;
      const k = keepIn(M.gx, M.gy);
      if (Math.abs(k.x - M.gx) > 0.01 || Math.abs(k.y - M.gy) > 0.01) { M.gx = k.x; M.gy = k.y; M.vx = (M.gx - px) / dt; M.vy = (M.gy - py) / dt; if (M.flying) { M.gxTo = M.gx; M.gyTo = M.gy; } }
    }
    const over = M.patches.find((p) => Math.hypot(M.gx - p.x, M.gy - p.y) < p.r * 0.95) ?? null;
    if (over && over !== M.drinking) M.events.push({ e: 'arrive', p: over });
    M.drinking = over;

    const kHop = 1 - Math.pow(0.02, dt), kFly = 1 - Math.pow(0.004, dt);
    for (const b of M.bees) {
      b.ph += dt;
      // off the drift: let go of the head and fly with the swarm
      if (b.head && (!over || !over.heads.includes(b.head))) { b.head.on--; b.head = null; b.landed = false; }
      if (over) {
        b.hop -= dt;
        // every bee comes down: a head with nectar, one nobody's on if she can, near where she is
        if (!b.head || b.head.nectar <= 0.02 || b.hop <= 0) {
          if (b.head) b.head.on--;
          if (b.load > 0.06) { M.dots.push({ x: b.x, y: b.y, h: b.h, v: b.load, t: 0, sx: b.x, sy: b.y, sh: b.h, dur: 0.9 + Math.hypot(DOOR.x - b.x, DOOR.y - b.y) / 1100 }); b.load = 0; }
          let pick: Head | null = null, best = Infinity;
          for (const h of over.heads) {
            if (h.nectar <= 0.05 || h === b.head) continue;
            const s = h.on * 5000 + (h.x - b.x) ** 2 + (h.y - b.y) ** 2 + Math.random() * 1200 - h.nectar / h.max * 600;
            if (s < best) { best = s; pick = h; }
          }
          b.head = pick; if (pick) pick.on++;
          b.hop = rand(1.6, 3); b.landed = false;
        }
      }
      const h = b.head;
      let tx: number, ty: number, th: number, ease: number;
      if (h) {
        tx = h.x; ty = h.y; ease = kHop;
        const d = Math.hypot(b.x - tx, b.y - ty);
        if (d < 3) {
          // on the head: drink, and pack pollen
          if (!b.landed) { b.landed = true; M.events.push({ e: 'land', x: h.x, y: h.y, h: h.h }); }
          th = h.h + 0.012;
          const k = KIND[over!.kind], take = Math.min(h.nectar, dt * 0.45);
          h.nectar -= take;
          b.load += take * (1 - k.pollen);
          M.pollen += take * k.pollen;
        } else { b.landed = false; th = h.h + 0.06 + Math.min(1, d / 90) * 0.3; } // a little hop up and over
      } else {
        // her place in the swarm turns round its middle; she chases it, so the swarm streams behind when it moves
        b.a += b.w * dt * 1.6;
        tx = M.gx + Math.cos(b.a) * b.r * HALF; ty = M.gy + Math.sin(b.a) * b.r * HALF * 0.8;
        th = 0.45 + b.dh * 0.1 + Math.sin(b.ph * 3) * 0.04;
        ease = kFly;
      }
      const px = b.x, py = b.y;
      b.x += (tx - b.x) * ease; b.y += (ty - b.y) * ease;
      b.h = b.landed ? th : b.h + (th - b.h) * Math.min(1, ease * 1.6);
      b.vx = (b.x - px) / dt; b.vy = (b.y - py) / dt;
    }

    // nectar flying home: an arc from the flower to the door
    for (let i = M.dots.length - 1; i >= 0; i--) {
      const d = M.dots[i];
      d.t += dt;
      const k = Math.min(1, d.t / d.dur), e = k * k * (3 - 2 * k);
      d.x = d.sx + (DOOR.x - d.sx) * e; d.y = d.sy + (DOOR.y - d.sy) * e;
      d.h = d.sh + (0.3 - d.sh) * e + Math.sin(k * Math.PI) * (0.4 + d.dur * 0.5);
      if (k >= 1) { M.nectar += d.v; M.events.push({ e: 'nectar', v: d.v }); M.dots.splice(i, 1); }
    }
    for (const p of M.patches) for (const h of p.heads) if (!h.on) h.nectar = Math.min(h.max, h.nectar + dt * 0.02 * h.max);

    if (M.t >= len) {
      M.over = true; M.events.push({ e: 'dusk' });
      for (const b of M.bees) { if (b.head) b.head.on--; b.head = null; b.landed = false; }
    }
  };

  let len = dayLen;
  const wind = { x: 0, y: 0 };
  /** a new morning: how long it lasts, how many bees go out, and the wind they fly in (plan px/s) */
  const reset = (o: { len?: number; swarm?: number; wind?: { x: number; y: number } } = {}) => {
    len = o.len ?? dayLen; SWARM = o.swarm ?? 22; Object.assign(wind, o.wind ?? { x: 0, y: 0 });
    M = fresh();
  };
  return { get M() { return M; }, step, aim, fly: (st: Steer) => { M.steer = st; }, reset, get dayLen() { return len; } };
}
export type Meadow = ReturnType<typeof createMeadow>;
