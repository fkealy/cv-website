// Flying the swarm, shared by the day and the fight. You don't move the swarm,
// you fly it: it has a heading and a speed, your stick (or mouse, or keys)
// says which way you want to go and how hard, and it banks round towards that
// at a limited turn rate, so it carves arcs instead of sliding about. Let go
// and it glides to a stop and hangs there.
export type Steer = { x: number; y: number; k: number } | null;
export type Flyer = { gx: number; gy: number; gxTo: number; gyTo: number; vx: number; vy: number; turn: number; flying: boolean };

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export function flyStep(b: Flyer, steer: Steer, dt: number, speed: number, accel: number, turnRate: number) {
  if (steer && steer.k > 0.02) {
    let s = Math.hypot(b.vx, b.vy);
    const want = Math.atan2(steer.y, steer.x);
    let h = s > 25 ? Math.atan2(b.vy, b.vx) : want; // from a hover she can set off any way
    // tighter turns when slow, wider when flat out
    const rate = turnRate * (1.7 - 0.7 * Math.min(1, s / speed));
    const d = wrap(want - h), turn = Math.max(-rate * dt, Math.min(rate * dt, d));
    h += turn;
    b.turn += (turn / dt - b.turn) * Math.min(1, dt * 8);
    // ease off the throttle in a hard turn, like a bee banking round
    const target = speed * steer.k * (1 - 0.35 * Math.min(1, Math.abs(d) / 2));
    s += Math.max(-accel * dt, Math.min(accel * dt, target - s));
    b.vx = Math.cos(h) * s; b.vy = Math.sin(h) * s;
    b.gx += b.vx * dt; b.gy += b.vy * dt;
    b.flying = true;
    b.gxTo = b.gx; b.gyTo = b.gy;
    return;
  }
  if (b.flying) {
    // let go: glide on to where she'd stop
    b.flying = false;
    const s = Math.hypot(b.vx, b.vy), stop = (s * s) / (2 * accel) * 0.8;
    if (s > 1) { b.gxTo = b.gx + (b.vx / s) * stop; b.gyTo = b.gy + (b.vy / s) * stop; }
  }
  // flying to a point (a tap, or after letting go): speed up, cruise, slow as she arrives
  const dx = b.gxTo - b.gx, dy = b.gyTo - b.gy, d = Math.hypot(dx, dy) || 1;
  const want = Math.min(speed, d * 4), wx = (dx / d) * want, wy = (dy / d) * want;
  const ax = wx - b.vx, ay = wy - b.vy, al = Math.hypot(ax, ay) || 1, k = Math.min(al, accel * dt);
  const h0 = Math.atan2(b.vy, b.vx);
  b.vx += (ax / al) * k; b.vy += (ay / al) * k;
  b.gx += b.vx * dt; b.gy += b.vy * dt;
  const s1 = Math.hypot(b.vx, b.vy);
  b.turn += ((s1 > 25 ? wrap(Math.atan2(b.vy, b.vx) - h0) / dt : 0) - b.turn) * Math.min(1, dt * 8);
}
