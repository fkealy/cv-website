// The fight at the door, as rules with nothing to do with drawing or sound.
// Seen from above and behind the hive, it's a lane: the door at the bottom,
// wasps streaming down it from the far end. The guard cloud hangs just out
// from the door and you slide it across the lane; it stings straight up the
// lane on its own, more stings the bigger it is. A wasp that flies into the
// cloud dies there but takes a guard with it; one that gets past the cloud
// and in at the door costs the hive a life.
//
// The cloud isn't all out at the start: the hive keeps sending guards out of
// the door, one at a time, up to the cloud wherever it is. A strong colony
// has more to send. Lose guards fast and the stream can't keep up.
//
// Foragers come home down the lane too, in little bunches: catch them in the
// cloud and they join the guard. Going for them means leaving a gap.
// Every wasp stung charges the heat ball. Fire it and a ball of guards rolls
// up the lane cooking everything it touches, the hornet included, and two of
// them don't come back.
//
// The game feeds it the player's input and turns its events into sound and
// pips; a bot harness plays it headless to tune the numbers.
//
// Lane coordinates: u across (negative left, looking out from the door), v out
// from the door. toWorld turns them into the world's x, z: the guard cloud's
// line is the landing board, and the lane funnels in to the board's width, so
// the wasps close in on the door the way real ones do. The numbers below stay
// in lane units.

export const LANE = 2.4; // half the lane's width
export const CLOUD_V = 2.6; // how far out from the door the guard cloud hangs
/** world units per lane unit, out in the meadow */
export const K = 0.6;
/** across the landing board, where the cloud sits: the lane funnels in to the board's width */
export const KB = 0.15;
/** where the guard cloud hangs, out from the front of the hive: past the roof's edge, so it's in sight from over the hive */
export const BOARD_D = 0.7;
const smooth = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
/** world units per lane unit across the lane, this far out: narrow at the board, opening out into the meadow */
export const widthAt = (v: number) => KB + (K - KB) * smooth((v - CLOUD_V) / 4);
/** how far out from the front of the hive, in the world, this far down the lane: the cloud's line is the board */
export const outAt = (v: number) => (v < CLOUD_V ? BOARD_D * Math.max(0, v) / CLOUD_V : BOARD_D + (v - CLOUD_V) * K);

export type FightSetup = {
  /** where the entrance is, its height, and which way it faces (0 north) */
  ex: number; ez: number; ey: number; face: number;
  /** the wind's side, as a facing: wasps come down that side more */
  windFace: number;
  /** the hive's lives: one goes for each wasp that gets in. It falls at none */
  guards: number;
  /** the colony's strength: how many guards the hive can put out over the fight */
  pool: number;
  waspN: number;
  /** 0 still, 1 gusty: the wasps weave harder */
  gust: number;
  /** 0 door back to the wind, 1 straight into it: wasps come in faster */
  doorWind: number;
  /** a hornet turns up at the end */
  hornet: boolean;
};
export type Kind = 'wasp' | 'hornet';
export type Wasp = {
  id: number; kind: Kind;
  u: number; v: number; y: number; hp: number; sp: number; ph: number; u0: number;
  /** seconds since it dropped, 0 while alive */
  dead: number;
  inside: boolean; left: boolean;
  hit: number;
  /** a hornet: seconds hanging about, and till its next snatch */
  hawk: number; snatchT: number;
};
export type Dart = { u: number; v: number; du: number; life: number };
export type Gate = { id: number; u: number; v: number; n: number; got: boolean; gone: boolean };
export type Ball = { u: number; v: number; life: number };
/** a guard on her way out of the door to the cloud */
export type Recruit = { id: number; u: number; v: number; y: number };
export type FightEvent =
  | { e: 'wave' }
  | { e: 'hornet' }
  | { e: 'volley' }
  | { e: 'hit' }
  | { e: 'down'; kind: Kind; heat: boolean }
  | { e: 'clash' }
  | { e: 'gate'; n: number }
  | { e: 'out' }
  | { e: 'joined' }
  | { e: 'charged' }
  | { e: 'heat' }
  | { e: 'snatch' }
  | { e: 'inside' }
  | { e: 'gone' }
  | { e: 'done' };
/** what the player's doing: where across the lane they want the cloud (drag, mouse), a push (keys), and the heat ball */
export type FightInput = { to?: number; push?: number; heat?: boolean };

export const TUNING = {
  waves: [{ at: 2, k: 0.25 }, { at: 10, k: 0.35 }, { at: 19, k: 0.4 }],
  horde: 2, // wasps per wasp the day's numbers say: down a lane they come thick
  stream: 0.4, // seconds between wasps in a wave: they come down in a line, not all at once
  hornetAt: 27,
  spawnV: 9,
  speed: [1.1, 1.35] as [number, number],
  doorFast: 0.35,
  weave: 0.5,
  windSide: 0.7, // how far towards the wind's side the wasps come, of the lane's half-width
  hp: 2.4,
  // the cloud
  follow: 0.0004, // what's left of the gap to where you're dragging after a second
  keyRate: 4,
  cloudR: 0.6, // half its width
  contact: 0.45,
  // its stings
  fireEvery: 0.28,
  perVolley: (n: number) => 1 + Math.floor(n / 6),
  spread: 0.22,
  dartSpeed: 6,
  dartDmg: 0.35,
  dartRange: 9,
  homing: 2.5, // how hard a sting bends towards a wasp just off its line
  nectar: 0.12, // grams a sting costs
  // the hive sending guards out
  startOut: 0.25, // of the colony's guards out on the board when the fight starts
  supply: 1.25, // guards the hive can put out over the fight, per guard of colony strength
  outEvery: 0.6, // seconds between guards coming out of the door
  outSpeed: 3.5, // lane units a second, door to cloud
  // foragers coming home
  gateEvery: 6.5,
  gateFirst: 4,
  gateN: [2, 3] as [number, number],
  gateSpeed: 0.9,
  // the heat ball
  heatNeed: 8, // wasps stung to charge it
  heatCost: 2,
  heatR: 0.9,
  heatSpeed: 2,
  heatDps: 30,
  // the hornet
  hornetHp: 30,
  hornetSpeed: 0.9,
  hornetV: 4,
  hornetDmg: 0.1,
  snatchEvery: 4,
  hawkFor: 20,
};

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export function createFight(f: FightSetup, rnd: () => number = Math.random, tune = TUNING) {
  const rand = (a: number, b: number) => a + rnd() * (b - a);
  const wasps: Wasp[] = [], darts: Dart[] = [], gates: Gate[] = [], balls: Ball[] = [], recruits: Recruit[] = [];
  // each wave comes down as a stream, one wasp at a time
  const due: { at: number; kind: Kind; first: boolean }[] = [];
  {
    let left = f.waspN * tune.horde;
    tune.waves.forEach((w, i) => {
      const n = i === tune.waves.length - 1 ? left : Math.round(f.waspN * tune.horde * w.k);
      left -= n;
      for (let j = 0; j < n; j++) due.push({ at: w.at + j * tune.stream, kind: 'wasp', first: j === 0 });
    });
    if (f.hornet) due.push({ at: tune.hornetAt, kind: 'hornet', first: false });
    due.sort((a, b) => a.at - b.at);
  }
  const st = {
    t: 0, stung: 0, gotIn: 0, hp: f.guards, over: false,
    swarm: Math.max(1, Math.round(f.pool * tune.startOut)), reserve: 0, outT: 0.5, sent: 0, u: 0, uTo: 0, lost: 0, joined: 0, snatched: 0, nectar: 0,
    heat: 0, hornetDown: false, fireT: 0, gateT: tune.gateFirst,
  };
  st.reserve = Math.max(0, Math.round(f.pool * tune.supply) - st.swarm);
  const fx = Math.sin(f.face), fz = -Math.cos(f.face), rx = Math.cos(f.face), rz = Math.sin(f.face);
  // the wind's side of the lane, -1 to 1: wasps favour it
  const windSide = clamp(Math.sin(wrap(f.windFace - f.face)), -1, 1) * tune.windSide;
  let ids = 0;

  const spawn = (kind: Kind) => {
    const u = clamp(windSide * LANE * rand(0, 1) + rand(-LANE, LANE) * 0.8, -LANE * 0.9, LANE * 0.9);
    const sp = kind === 'hornet' ? tune.hornetSpeed : rand(tune.speed[0], tune.speed[1]) * (1 + f.doorWind * tune.doorFast * (0.5 + f.gust * 0.5));
    wasps.push({ id: ++ids, kind, u, u0: u, v: tune.spawnV + rand(0, 1), y: rand(0.9, 1.5), hp: kind === 'hornet' ? tune.hornetHp : tune.hp, sp, ph: rand(0, 6.3), dead: 0, inside: false, left: false, hit: 0, hawk: 0, snatchT: tune.snatchEvery });
  };
  const alive = (w: Wasp) => !w.inside && w.dead <= 0 && !w.left;
  const kill = (w: Wasp, heat: boolean, out: FightEvent[]) => {
    w.dead = 0.001;
    if (w.kind === 'hornet') st.hornetDown = true; else st.stung++;
    const was = st.heat;
    st.heat = Math.min(1, st.heat + 1 / tune.heatNeed);
    out.push({ e: 'down', kind: w.kind, heat });
    if (was < 1 && st.heat >= 1) out.push({ e: 'charged' });
  };
  const hurt = (w: Wasp, d: number, out: FightEvent[], heat = false) => {
    w.hp -= w.kind === 'hornet' && !heat ? d * tune.hornetDmg : d;
    w.hit = 0.1;
    if (w.hp <= 0 && w.dead <= 0) kill(w, heat, out);
  };

  const step = (dt: number, input: FightInput = {}, out: FightEvent[] = []) => {
    if (st.over) return out;
    st.t += dt;
    while (due.length && st.t >= due[0].at) {
      const d = due.shift()!;
      spawn(d.kind);
      if (d.kind === 'hornet') out.push({ e: 'hornet' });
      else if (d.first) out.push({ e: 'wave' });
    }

    // ---- the cloud slides to where you want it ----
    if (input.to !== undefined) st.uTo = input.to;
    st.uTo = clamp(st.uTo + (input.push ?? 0) * tune.keyRate * dt, -LANE, LANE);
    st.u += (st.uTo - st.u) * (1 - Math.pow(tune.follow, dt));

    // ---- the hive sends guards out to the cloud ----
    st.outT -= dt;
    if (st.outT <= 0 && st.reserve > 0 && (due.length || wasps.some(alive))) {
      st.outT = tune.outEvery; st.reserve--; st.sent++;
      recruits.push({ id: ++ids, u: rand(-0.15, 0.15), v: 0.3, y: 0 });
      out.push({ e: 'out' });
    }
    for (let i = recruits.length - 1; i >= 0; i--) {
      const r = recruits[i];
      r.v = Math.min(CLOUD_V, r.v + tune.outSpeed * dt);
      const k = clamp(r.v / CLOUD_V, 0, 1);
      r.u += (st.u - r.u) * Math.min(1, dt * (2 + k * 6));
      r.y = Math.sin(k * Math.PI) * 0.12;
      if (r.v >= CLOUD_V && Math.abs(r.u - st.u) < tune.cloudR) { st.swarm++; recruits.splice(i, 1); out.push({ e: 'joined' }); }
    }

    // ---- it stings up the lane on its own ----
    st.fireT -= dt;
    if (st.fireT <= 0 && st.swarm > 0) {
      st.fireT = tune.fireEvery;
      const n = tune.perVolley(st.swarm);
      for (let i = 0; i < n; i++) darts.push({ u: st.u + (n > 1 ? (i / (n - 1) - 0.5) * 2 : 0) * tune.spread, v: CLOUD_V + 0.2, du: 0, life: 0 });
      st.nectar += n * tune.nectar;
      out.push({ e: 'volley' });
    }
    for (let i = darts.length - 1; i >= 0; i--) {
      const d = darts[i];
      d.life += dt;
      // bend a little towards the nearest wasp just off the line ahead
      let best: Wasp | null = null, bd = 1.2;
      for (const w of wasps) { if (!alive(w) || w.v < d.v) continue; const o = Math.abs(w.u - d.u); if (o < bd && w.v - d.v < 6) { bd = o; best = w; } }
      d.du += ((best ? clamp((best.u - d.u) * tune.homing, -3, 3) : 0) - d.du) * Math.min(1, dt * 8);
      d.u += d.du * dt;
      d.v += tune.dartSpeed * dt;
      let gone = d.v > tune.dartRange;
      if (!gone) for (const w of wasps) {
        if (!alive(w)) continue;
        const r = w.kind === 'hornet' ? 0.6 : 0.42;
        if (Math.abs(w.u - d.u) < r && Math.abs(w.v - d.v) < r) { hurt(w, tune.dartDmg, out); out.push({ e: 'hit' }); gone = true; break; }
      }
      if (gone) darts.splice(i, 1);
    }

    // ---- the heat ball ----
    if (input.heat && st.heat >= 1 && st.swarm > tune.heatCost) {
      st.heat = 0; st.swarm -= tune.heatCost; st.lost += tune.heatCost;
      balls.push({ u: st.u, v: CLOUD_V + 0.4, life: 0 });
      out.push({ e: 'heat' });
    }
    for (let i = balls.length - 1; i >= 0; i--) {
      const b = balls[i];
      b.life += dt;
      // rolls up the lane, drifting towards the hornet if she's about
      // and once it reaches her it closes round her and stays till she's cooked
      const h = wasps.find((w) => w.kind === 'hornet' && alive(w));
      if (h && Math.hypot(h.u - b.u, h.v - b.v) < tune.heatR) { b.u = h.u; b.v = h.v; }
      else {
        if (h) b.u += clamp(h.u - b.u, -1, 1) * dt * 2;
        b.v += tune.heatSpeed * dt;
      }
      for (const w of wasps) if (alive(w) && Math.hypot(w.u - b.u, w.v - b.v) < tune.heatR) hurt(w, tune.heatDps * dt, out, true);
      if (b.v > tune.dartRange + 2) balls.splice(i, 1);
    }

    // ---- the wasps ----
    for (const w of wasps) {
      w.hit = Math.max(0, w.hit - dt);
      if (w.inside || w.left) continue;
      if (w.dead > 0) { w.dead += dt; w.y = Math.max(0.05, w.y - dt * 2.5); continue; }
      w.ph += dt * 2.6;
      if (w.kind === 'hornet') {
        // down to hang off the door, swaying, picking off the foragers as they come in
        if (w.hawk > tune.hawkFor) { w.v += w.sp * 1.5 * dt; w.y += dt * 0.5; if (w.v > tune.spawnV) { w.left = true; out.push({ e: 'gone' }); } continue; }
        if (w.v > tune.hornetV) w.v -= w.sp * dt;
        else {
          w.hawk += dt; w.snatchT -= dt;
          if (w.snatchT <= 0) { w.snatchT = tune.snatchEvery; st.snatched++; out.push({ e: 'snatch' }); }
        }
        w.u = clamp(w.u0 * 0.5 + Math.sin(w.ph * 0.35) * LANE * 0.6, -LANE, LANE);
        w.y += (f.ey + 0.6 + Math.sin(w.ph * 0.8) * 0.1 - w.y) * dt * 2;
        continue;
      }
      w.v -= w.sp * dt;
      // weave across, then line up on the door at the end
      const weave = Math.sin(w.ph) * tune.weave * (0.4 + f.gust * 0.6);
      const home = clamp(1 - (w.v - 0.4) / 2, 0, 1);
      w.u += (weave * (1 - home) - w.u * home * 4) * dt;
      w.u = clamp(w.u, -LANE, LANE);
      w.y += (f.ey - 0.03 + clamp((w.v - CLOUD_V) / 5, 0, 1) * 0.5 - w.y) * dt * 2; // down to the board as she comes in
      // into the cloud: she's stung to death there, and takes a guard with her
      if (st.swarm > 0 && Math.abs(w.u - st.u) < tune.cloudR && Math.abs(w.v - CLOUD_V) < tune.contact) {
        st.swarm--; st.lost++; out.push({ e: 'clash' });
        kill(w, false, out);
        continue;
      }
      if (w.v < 0.35) { w.inside = true; st.gotIn++; st.hp = Math.max(0, st.hp - 1); out.push({ e: 'inside' }); }
    }

    // ---- foragers coming home ----
    st.gateT -= dt;
    if (st.gateT <= 0 && (due.length || wasps.some(alive))) {
      st.gateT = tune.gateEvery;
      // out at the edges: going for them leaves the middle open
      gates.push({ id: ++ids, u: (rnd() < 0.5 ? -1 : 1) * rand(1.1, LANE * 0.9), v: tune.spawnV, n: Math.round(rand(tune.gateN[0], tune.gateN[1])), got: false, gone: false });
    }
    for (let i = gates.length - 1; i >= 0; i--) {
      const g = gates[i];
      if (g.got || g.gone) { gates.splice(i, 1); continue; }
      g.v -= tune.gateSpeed * dt;
      if (Math.abs(g.u - st.u) < tune.cloudR + 0.2 && Math.abs(g.v - CLOUD_V) < tune.contact) { g.got = true; st.swarm += g.n; st.joined += g.n; out.push({ e: 'gate', n: g.n }); }
      else if (g.v < 0.3) g.gone = true; // missed: they go in and get on with the day
    }

    const quiet = !due.length && wasps.every((w) => w.inside || w.left || w.dead > 0.8) && !balls.length;
    if (quiet) { st.over = true; out.push({ e: 'done' }); }
    return out;
  };

  return {
    wasps, darts, gates, balls, recruits, st, setup: f, step, tune, alive,
    /** wasps still to come */
    get waiting() { return due.length; },
    /** lane coordinates to the world's x, z */
    toWorld: (u: number, v: number) => { const d = outAt(v), k = widthAt(v); return { x: f.ex + fx * d + rx * u * k, z: f.ez + fz * d + rz * u * k }; },
    /** the world's x, z to how far across the lane, at the board */
    uOf: (x: number, z: number) => ((x - f.ex) * rx + (z - f.ez) * rz) / KB,
  };
}
export type Fight = ReturnType<typeof createFight>;
