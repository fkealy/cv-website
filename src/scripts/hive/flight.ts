// How the bees fly. Two halves: steering the swarm, and what each bee in it
// does. The second is only looks: the game goes by its own places for them.
//
// It's copied from real ones, from what's been filmed:
// - They fly nearly straight and then turn all at once, rolling into it, up to
//   about 60 degrees. They hardly ever slide sideways, and slow down for a
//   sharp turn (Mahadeeswara and Srinivasan 2018, on honeybees loitering).
// - A swarm on the move is led by a few fast ones, "streakers", that shoot
//   through the top of it the way it's going. The ones below go slower and any
//   way they like (Schultz, Passino and Seeley 2008).
// - Coming in to land they slow steadily to a hover just before they touch
//   (Srinivasan 2000, Evangelista 2010).
// On top of that is the hum, from Hold the hive v2: none of them ever holds a
// line. Each goes round a small loop of her own, nosing from side to side.
/** how far to ease this frame, the same at any frame rate */
const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
/** the same number between 0 and 1 for the same k, so none of the game's dice are used */
const nth = (k: number) => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export type Steer = { x: number; z: number; /** 0 to 1 */ push: number };
/** Steering: a heading and a speed, never a place to be dragged to. The turn itself builds up and dies away, so they come round
 *  in a curve, tighter when they're slow, and they glide when you let go. `brake`: over flowers, where it should stop */
export function steerSwarm(p: { x: number; z: number; vx: number; vz: number; /** how fast they're coming round, radians a second */ turn?: number }, to: Steer | null, top: number, dt: number, brake: boolean) {
  let s = Math.hypot(p.vx, p.vz), turn = p.turn ?? 0;
  const on = !!to && to.push > 0.02, still = s < 0.5;
  let h = still ? 0 : Math.atan2(p.vx, -p.vz);
  if (to && on) {
    const want = Math.atan2(to.x, -to.z);
    if (still) { h = want; turn = 0; } // from a hover they can set off any way
    const off = wrap(want - h), most = 9 - 4 * Math.min(1, s / top);
    turn += (clamp(off * 7, -most, most) - turn) * ease(12, dt);
    const pace = top * to.push * Math.max(0.3, Math.cos(off * 0.75)); // slower into a sharp one, not swinging wide
    s += (pace - s) * ease(pace < s ? 6 : 4.2, dt);
  } else {
    turn *= 1 - ease(5, dt); // the end of the curve they were on
    s = Math.max(0, s * (1 - ease(brake ? 7 : 2.1, dt)) - (brake ? 3 : 0.8) * dt);
  }
  h += turn * dt;
  p.turn = s > 0 ? turn : 0;
  p.vx = Math.sin(h) * s; p.vz = -Math.cos(h) * s;
  p.x += p.vx * dt; p.z += p.vz * dt;
}

/** The hum. How far off her line she is just now, which way she's nosing and how she's rolled. `go`: 0 hovering, 1 flat out, when
 *  there's less of it. Worked out from the time, so it never builds up and never moves where the game thinks she is */
export function hum(i: number, t: number, go: number) {
  const a = nth(i + 21) * 6.283 + t * (2.2 + nth(i + 31) * 1.5) * (i % 2 ? 1 : -1), b = nth(i + 41) * 6.283, wide = 0.17 - 0.07 * go;
  // a bee's never quite still, even when she's hanging in the air
  const shake = Math.sin(t * 47 + b * 5) * 0.6 + Math.sin(t * 71 + b * 9) * 0.4;
  const swing = Math.sin(t * (6.5 + nth(i + 51) * 2.5) + b);
  return {
    x: Math.cos(a) * wide + swing * 0.035 + shake * 0.007,
    y: Math.sin(t * 3 + b) * 0.05 + Math.sin(a * 1.7 + b) * 0.035 + Math.sin(t * 59 + b * 7) * 0.006,
    z: Math.sin(a) * wide * 0.7,
    nose: Math.sin(a) * (0.34 - 0.2 * go) + swing * 0.1, roll: -swing * 0.17 + shake * 0.035, shake,
  };
}

export type Wing = {
  x: number; y: number; z: number; /** heading, 0 straight down the meadow */ h: number; s: number; vy: number;
  bank: number; pitch: number; turning: number; /** how fast she's coming round */ va: number; /** where she's making for, from the middle of the swarm: along, across, up */ along: number; across: number; up: number; next: number; n: number;
};
export type Cloud = { x: number; y: number; z: number; vx: number; vz: number; /** the way the swarm faces */ a: number; count: number; /** 1 loose, less for closer in */ loose: number };

const TOP = 7.5;
export function createFlock() {
  const wings: Wing[] = [];
  const at = (i: number) => (wings[i] ??= { x: 0, y: 0, z: 0, h: 0, s: 0, vy: 0, bank: 0, pitch: 0, turning: 0, va: 0, along: 0, across: 0, up: 0, next: 0, n: 0 });
  /** about 1 in 5 knows the way */
  const streaks = (i: number) => nth(i + 3) < 0.2;
  return {
    wings,
    /** she's just taken off, or isn't flying: start from here */
    from(i: number, x: number, y: number, z: number, h: number) { const w = at(i); w.x = x; w.y = y; w.z = z; w.h = h; w.s = 0; w.vy = 0; w.bank = 0; w.next = 0; w.turning = 0; w.va = 0; return w; },
    fly(i: number, c: Cloud, dt: number) {
      const w = at(i), going = Math.hypot(c.vx, c.vz), k = Math.min(1, going / TOP), size = (0.5 + 0.23 * Math.sqrt(c.count)) * c.loose, lead = streaks(i);
      const fx = Math.sin(c.a), fz = -Math.cos(c.a);
      w.next -= dt;
      if (w.next <= 0) {
        // pick somewhere new and go straight there
        const r = i * 61 + ++w.n * 17, turn = nth(r) * 6.283, far = Math.sqrt(nth(r + 1)) * size;
        w.along = Math.cos(turn) * far * (1 + 0.7 * k) - k * 0.25 * size; w.across = Math.sin(turn) * far * (1 - 0.35 * k);
        w.up = (nth(i + 9) - 0.35) * 0.55 + (nth(r + 2) - 0.5) * 0.3;
        w.next = 0.3 + nth(r + 3) * (0.75 - 0.25 * k);
        if (lead && k > 0.35) {
          // over the top to the front, then back low down for another go
          const out = w.n % 2 === 0;
          w.along = out ? size * 1.9 : -size * 0.9; w.across *= out ? 0.35 : 0.9; w.up = out ? 0.42 + nth(i) * 0.2 : -0.1;
          w.next = out ? 0.55 : 0.4;
        }
      }
      const dx = c.x + fx * w.along - fz * w.across - w.x, dz = c.z + fz * w.along + fx * w.across - w.z, d = Math.hypot(dx, dz) || 1e-4;
      // she flies with the rest, and across them at a pace of her own; anyone left behind hurries
      const own = Math.min(lead ? 4.2 : 2.6, d * 5) + Math.max(0, d - size * 2.2) * (c.loose < 1 ? 9 : 4);
      const wx = c.vx + (dx / d) * own, wz = c.vz + (dz / d) * own, want = Math.hypot(wx, wz);
      const err = want > 0.25 ? wrap(Math.atan2(wx, -wz) - w.h) : 0;
      // straight until she's well off it, then round in one go
      if (Math.abs(err) > 0.32) w.turning = 1; else if (Math.abs(err) < 0.06) w.turning = 0;
      w.va += ((w.turning ? clamp(err * 9, -10, 10) : 0) - w.va) * ease(16, dt);
      w.h = wrap(w.h + w.va * dt);
      const target = want * (1 - 0.6 * Math.min(1, Math.abs(err) / 1.8));
      w.s += (target - w.s) * ease(target < w.s ? 9 : 7, dt);
      w.x += Math.sin(w.h) * w.s * dt; w.z -= Math.cos(w.h) * w.s * dt;
      const vy = clamp((c.y + w.up - w.y) * 4.5, -1.6, 1.6);
      w.vy += (vy - w.vy) * Math.min(1, dt * 9);
      w.y += w.vy * dt;
      // rolled into the turn, and tail down when she's slow: level only at speed
      const roll = clamp(-w.va * 0.11 * (0.45 + 0.55 * Math.min(1, w.s / 4)), -1.05, 1.05);
      w.bank += (roll - w.bank) * Math.min(1, dt * 14);
      w.pitch += (0.5 * (1 - Math.min(1, w.s / 4.5)) + w.vy * 0.12 - w.pitch) * Math.min(1, dt * 8);
      return w;
    },
    /** nobody flies through anybody */
    apart(n: number, flying: (i: number) => boolean) {
      for (let i = 0; i < n; i++) if (wings[i] && flying(i)) for (let j = i + 1; j < n; j++) {
        if (!wings[j] || !flying(j)) continue;
        const a = wings[i], b = wings[j], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz);
        if (d > 0.4 || d < 1e-4) continue;
        const p = ((0.4 - d) / d) * 0.12;
        a.x -= dx * p; a.y -= dy * p; a.z -= dz * p; b.x += dx * p; b.y += dy * p; b.z += dz * p;
      }
    },
  };
}
