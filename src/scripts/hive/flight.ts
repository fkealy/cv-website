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
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
/** the same number between 0 and 1 for the same k, so none of the game's dice are used */
const nth = (k: number) => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export type Steer = { x: number; z: number; /** 0 to 1 */ push: number };
/** Steering: a heading and a speed, never a place to be dragged to. It comes round at a limited rate and glides when you let go. `brake`: over flowers, where it should stop */
export function steerSwarm(p: { x: number; z: number; vx: number; vz: number }, to: Steer | null, top: number, dt: number, brake: boolean) {
  let s = Math.hypot(p.vx, p.vz);
  if (to && to.push > 0.02) {
    const want = Math.atan2(to.x, -to.z);
    let h = s > 0.5 ? Math.atan2(p.vx, -p.vz) : want; // from a hover they can set off any way
    const d = wrap(want - h), rate = 6 * (1.8 - 0.8 * Math.min(1, s / top));
    h += clamp(d, -rate * dt, rate * dt);
    const goal = top * to.push * (1 - 0.45 * Math.min(1, Math.abs(d) / 2));
    s += clamp(goal - s, -20 * dt, 16 * dt);
    p.vx = Math.sin(h) * s; p.vz = -Math.cos(h) * s;
  } else {
    const k = s > 0 ? Math.max(0, s - (brake ? 26 : 11) * dt) / s : 0;
    p.vx *= k; p.vz *= k;
  }
  p.x += p.vx * dt; p.z += p.vz * dt;
}

export type Wing = {
  x: number; y: number; z: number; /** heading, 0 straight down the meadow */ h: number; s: number; vy: number;
  bank: number; pitch: number; turning: number; /** where she's making for, from the middle of the swarm: along, across, up */ along: number; across: number; up: number; next: number; n: number;
};
export type Cloud = { x: number; y: number; z: number; vx: number; vz: number; /** the way the swarm faces */ a: number; count: number; /** 1 loose, less for closer in */ loose: number };

const TOP = 7.5;
export function createFlock() {
  const wings: Wing[] = [];
  const at = (i: number) => (wings[i] ??= { x: 0, y: 0, z: 0, h: 0, s: 0, vy: 0, bank: 0, pitch: 0, turning: 0, along: 0, across: 0, up: 0, next: 0, n: 0 });
  /** about 1 in 5 knows the way */
  const streaks = (i: number) => nth(i + 3) < 0.2;
  return {
    wings,
    /** she's just taken off, or isn't flying: start from here */
    from(i: number, x: number, y: number, z: number, h: number) { const w = at(i); w.x = x; w.y = y; w.z = z; w.h = h; w.s = 0; w.vy = 0; w.bank = 0; w.next = 0; w.turning = 0; return w; },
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
      const step = w.turning ? clamp(err, -13 * dt, 13 * dt) : 0;
      w.h = wrap(w.h + step);
      const target = want * (1 - 0.6 * Math.min(1, Math.abs(err) / 1.8));
      w.s += clamp(target - w.s, -32 * dt, 26 * dt);
      w.x += Math.sin(w.h) * w.s * dt; w.z -= Math.cos(w.h) * w.s * dt;
      const vy = clamp((c.y + w.up - w.y) * 4.5, -1.6, 1.6);
      w.vy += (vy - w.vy) * Math.min(1, dt * 9);
      w.y += w.vy * dt;
      // rolled into the turn, and tail down when she's slow: level only at speed
      const roll = dt > 0 ? clamp((-step / dt) * 0.09 * (0.45 + 0.55 * Math.min(1, w.s / 4)), -1.05, 1.05) : 0;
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
