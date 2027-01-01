// A small meadow for trying out music made by playing (/lab/hive-loops). The
// swarm steers the way it does in the game, and the afternoon goes the way it does
// there: the swarm's on a half circle round the hive and only slides along it, stinging
// outwards by itself till the venom's gone, while raiders come in waves down lines. Midday between them is for building, with the honey the
// flowers gave, on the rings round the hive. No sound or drawing in here: `step`
// moves it on and says what happened, and `pilot` can fly it by itself.
import { steerSwarm } from '../flight';
import { TOWERS, type TowerKind } from '../catalogue';
import { LANDS, type Part } from './loops';

export const TOP = 7, REACH = 0.95;
export type Bloom = { id: string; name: string; plays: string; part: Part; x: number; z: number; sip: number; full: boolean };
export type Foe = 'wasp' | 'hornet' | 'giant';
/** as in the game: wasps are quick and frail, hornets slow and tough, and there's one giant, at the end */
const FOES: Record<Foe, { hp: number; pace: number; r: number; stuck: number }> = { wasp: { hp: 5, pace: 1.7, r: 0.3, stuck: 0.3 }, hornet: { hp: 9, pace: 1.25, r: 0.4, stuck: 0.4 }, giant: { hp: 36, pace: 0.8, r: 0.6, stuck: 0.6 } };
export type Raider = { x: number; z: number; vx: number; vz: number; hp: number; kind: Foe; hurt: number; stuck: number; seed: number; /** in the heat ball, and stopped dead till it lands */ held?: boolean };
export type Input = { x: number; z: number; push: number; /** from midday on: round to the left or right, -1 to 1 */ slide?: number; /** or straight to an angle, 0 being straight out */ to?: number; /** set off the heat ball */ heat?: boolean };
export type Happened = { what: 'sip' | 'left' | 'kept' | 'down' | 'big' | 'inside' | 'cleared' | 'over' | 'caught' | 'wave' | 'ready' | 'heat' | 'landed' | 'cooked'; id?: string; x: number; z: number };
export type Phase = 'morning' | 'midday' | 'afternoon';
/** a ring by the hive and what's on it. `on`: at work, seconds left of it */
export type Ring = { x: number; z: number; kind: TowerKind | null; lvl: number; on: number; wait: number; caught: number };
export const KINDS_BUILT: TowerKind[] = ['guard', 'patch', 'trap'];
export const reachOf = (k: TowerKind, lvl: number) => (k === 'guard' ? 2.6 + 0.5 * lvl : k === 'patch' ? 1 + 0.25 * lvl : 0.95);
export const trapHolds = (lvl: number) => 1 + 2 * lvl;
type Shot = { x: number; z: number; vx: number; vz: number; t: number };
export const WAVES = [9, 11, 13];
const KINDS: [string, string, string, Part][] = [
  ['bramble', 'Bramble', 'plucked cello', 'bass'], ['clover', 'Clover', 'plucked violas', 'viola'], ['foxglove', 'Foxglove', 'clarinet', 'clarinet'], ['lime', 'Lime', 'bowed cello', 'cello'], ['lavender', 'Lavender', 'music box', 'box'],
];
const SPOTS = [[0.17, 0.72], [0.3, 0.27], [0.54, 0.6], [0.84, 0.74], [0.76, 0.24]], TALL = [[0.24, 0.66], [0.25, 0.15], [0.5, 0.42], [0.77, 0.63], [0.76, 0.2]];
const RINGS = [-1.15, -0.69, -0.23, 0.23, 0.69, 1.15], SWEEP = 1.4, COME = 0.85, AIM = Math.cos((18 * Math.PI) / 180); // angles, as in the game: where the rings are, how far round the swarm goes and raiders come from, and how wide it stings
const GIVES = 30, AGAIN = 10; // honey: from a flower the first time that morning, and after
const SIP = 1.36; // seconds: 2 beats
const CHARGE: Record<Foe, number> = { wasp: 0.09, hornet: 0.14, giant: 0.3 }; // what each one downed adds to the heat ball: far more than in the game, so there's one to hear every afternoon
const EVERY = 0.4, VOLLEY = 4, VENOM = 16; // how often, how many, how far, and how many volleys before it runs dry

export function createToy(w: number, h: number) {
  const s = {
    w, h, t: 0, p: { x: w / 2, z: h * 0.42, vx: 0, vz: 0, turn: 0 }, raiders: [] as Raider[], shots: [] as Shot[],
    hive: { x: w / 2, z: h, hurt: 0 }, rings: RINGS.map(() => ({ x: 0, z: 0, kind: null, lvl: 0, on: 0, wait: 0, caught: 0 })) as Ring[], honey: 0, fed: [] as string[], phase: 'morning' as Phase, a: 0, ta: 0, va: 0, arc: 2, wave: 0, next: 0, volley: 0, stinging: 0, venom: VENOM, dry: false, idle: 0, heat: 0, land: 0,
    blooms: KINDS.map(([id, name, plays, part]) => ({ id, name, plays, part, x: 0, z: 0, sip: 0, full: false })) as Bloom[], sent: 0,
  };
  const size = (w: number, h: number) => {
    const kx = w / s.w, kz = h / s.h;
    for (const o of [s.p, ...s.raiders]) { o.x *= kx; o.z *= kz; }
    s.w = w; s.h = h;
    s.blooms.forEach((b, i) => { const [x, z] = (w < h ? TALL : SPOTS)[i]; b.x = x * w; b.z = z * h; });
    s.hive.x = w / 2; s.hive.z = h * 0.93;
    s.arc = Math.min(2.2, w * 0.25);
    const out = Math.min(4.4, w * 0.42);
    s.rings.forEach((q, i) => { q.x = s.hive.x + Math.sin(RINGS[i]) * out; q.z = s.hive.z - Math.cos(RINGS[i]) * out; });
  };
  size(w, h);
  /** the next wave, from the far side, in one of the game's shapes: a file down one line, both sides at once, or a line right across. Says where from */
  const send = (n: number) => {
    const wide = Math.min(COME, Math.atan((s.w * 0.46) / (s.h * 0.85))), k = ++s.sent, a = wide * (k % 2 ? -0.7 : 0.6), shape = (s.wave - 1) % 3;
    for (let i = 0; i < n; i++) {
      const at = shape === 0 ? a : shape === 1 ? wide * 0.75 * (i % 2 ? 1 : -1) : -wide + ((n > 16 ? (i * 0.618) % 1 : i / Math.max(1, n - 1))) * wide * 2, row = shape === 0 ? i * 0.8 : shape === 1 ? Math.floor(i / 2) * 0.9 : (i % 4) * 1.1 + Math.floor(i / 16) * 1.6, r = s.h * 0.98 + row, kind: Foe = s.wave === 1 ? 'wasp' : s.wave === 2 ? 'hornet' : i === n - 1 ? 'giant' : i % 2 ? 'hornet' : 'wasp';
      s.raiders.push({ x: s.hive.x + Math.sin(at) * r, z: s.hive.z - Math.cos(at) * r, vx: 0, vz: 1, hp: Math.ceil(FOES[kind].hp / Math.max(1, n / 16) ** 0.7), kind, hurt: 0, stuck: 0, seed: k * 1000 + i });
    }
    return shape === 0 ? Math.sin(a) : 0;
  };
  /** what's next for a ring: its price, or null if it can't go further */
  const priceOf = (i: number, kind: TowerKind) => { const q = s.rings[i]; return q.kind && q.kind !== kind ? null : (TOWERS[kind].cost[q.lvl] ?? 0) * 6 || null; }; // here they're paid for in honey
  /** put one up, or build it up. Says whether it could */
  const build = (i: number, kind: TowerKind) => { const cost = priceOf(i, kind), q = s.rings[i]; if (s.phase !== 'midday' || cost === null || cost > s.honey) return false; s.honey -= cost; q.kind = kind; q.lvl++; return true; };
  const midday = () => { if (s.phase !== 'morning') return; s.phase = 'midday'; s.a = s.ta = 0; for (const b of s.blooms) b.sip = 0; };
  const afternoon = () => { if (s.phase === 'afternoon') return; s.phase = 'afternoon'; s.wave = 0; s.next = 1.5; s.heat = 0; s.land = 0; s.venom = VENOM; s.dry = false; for (const b of s.blooms) b.sip = 0; for (const q of s.rings) { q.caught = 0; q.on = 0; q.wait = 0; } };

  /** a crowd of any size, now, for hearing what it's like: the last wave's mix, frailer the more there are */
  const rush = (n: number) => { s.phase = 'midday'; afternoon(); s.raiders = []; s.shots = []; s.wave = WAVES.length; send(n); return n; };

  function step(dt: number, i: Input): Happened[] {
    const out: Happened[] = [], p = s.p, say = (what: Happened['what'], o: { x: number; z: number }, id?: string) => out.push({ what, id, x: (o.x / s.w) * 2 - 1, z: o.z });
    s.t += dt;
    const near = s.blooms.find((b) => Math.hypot(b.x - p.x, b.z - p.z) < REACH);
    if (s.phase !== 'morning') {
      if (i.to !== undefined) s.ta = i.to;
      s.ta = Math.max(-SWEEP, Math.min(SWEEP, s.ta + (i.slide ?? 0) * 2.6 * dt));
      const was = s.a, k = 1 - Math.pow(0.0008, dt);
      s.a += (s.ta - s.a) * k; s.va = (s.a - was) / dt;
      p.x += (s.hive.x + Math.sin(s.a) * s.arc - p.x) * Math.min(1, k * 2.5); p.z += (s.hive.z - Math.cos(s.a) * s.arc - p.z) * Math.min(1, k * 2.5);
      p.vx = p.vz = 0;
    } else {
    steerSwarm(p, i.push > 0.02 ? i : null, TOP, dt, !!near);
    if (p.x < 0.3 || p.x > s.w - 0.3) p.vx *= 0.5;
    if (p.z < 0.3 || p.z > s.h - 0.3) p.vz *= 0.5;
    p.x = Math.max(0.3, Math.min(s.w - 0.3, p.x)); p.z = Math.max(0.3, Math.min(s.h - 0.3, p.z));
    }
    const slow = Math.hypot(p.vx, p.vz) < TOP * 0.4;
    for (const b of s.blooms) {
      const here = b === near;
      if (!here) { if (b.sip && !b.full) say('left', b, b.id); b.sip = 0; b.full = false; continue; }
      if (b.full || !slow || s.phase !== 'morning') continue; // drinking's for the morning
      if (!b.sip) say('sip', b, b.id);
      b.sip = Math.min(1, b.sip + dt / SIP);
      if (b.sip === 1) { b.full = true; s.honey += s.fed.includes(b.id) ? AGAIN : GIVES; s.fed.push(b.id); say('kept', b, b.id); }
    }
    // ---- the afternoon ----
    s.hive.hurt = Math.max(0, s.hive.hurt - dt * 1.5);
    s.stinging = Math.max(0, s.stinging - dt); s.volley -= dt; s.idle += dt;
    if (s.idle > 0.5) s.venom = Math.min(VENOM, s.venom + VENOM * 0.4 * dt);
    if (s.dry && s.venom >= VENOM * 0.4) s.dry = false;
    if (s.phase === 'afternoon' && !s.raiders.length && (s.next -= dt) <= 0) {
      if (s.wave < WAVES.length) { const x = send(WAVES[s.wave++]); out.push({ what: 'wave', x, z: 0 }); }
      else { s.phase = 'morning'; s.fed = []; say('over', s.hive); }
    }
    const downed = (r: Raider) => { const was = s.heat; s.heat = Math.min(1, s.heat + CHARGE[r.kind]); say(r.kind === 'giant' ? 'big' : 'down', r, r.kind); if (was < 1 && s.heat === 1) say('ready', p); };
    const fire = (from: { x: number; z: number }, to: Raider, n: number) => { for (let k = 0; k < n; k++) { const a = Math.atan2(to.z - from.z, to.x - from.x) + (k - (n - 1) / 2) * 0.05; s.shots.push({ x: from.x + Math.sin(k * 5) * 0.3, z: from.z + Math.cos(k * 7) * 0.3, vx: Math.cos(a) * 14, vz: Math.sin(a) * 14, t: 0 }); } };
    const seen = s.raiders.filter((r) => !r.held && r.z > 0.1 && r.x > 0.1 && r.x < s.w - 0.1), ux = Math.sin(s.a), uz = -Math.cos(s.a), far = s.h * 0.68; // never sting what you can't see
    if (s.volley <= 0 && !s.dry) {
      // whatever's nearest the line straight out
      let to: Raider | null = null, best = -9;
      for (const r of seen) { const dx = r.x - p.x, dz = r.z - p.z, d = Math.hypot(dx, dz) || 1, c = (dx * ux + dz * uz) / d; if (d < far && c > AIM && c - d * 0.004 > best) { best = c - d * 0.004; to = r; } }
      if (to) { fire(p, to, VOLLEY); s.volley = EVERY; s.stinging = 0.55; s.idle = 0; if (--s.venom <= 0) s.dry = true; }
    }
    // the heat ball: everything near stops where it is, and it's all cooked at once when the chord lands. A giant only loses half
    if (s.land > 0 && (s.land -= dt) <= 0) {
      say('landed', p);
      for (const r of s.raiders) if (r.held) { r.held = false; r.hp -= r.kind === 'giant' ? FOES.giant.hp / 2 : 999; r.hurt = 1; if (r.hp <= 0) say('cooked', r, r.kind); } // these don't charge the next one
    }
    if (i.heat && s.heat === 1 && s.phase === 'afternoon') {
      s.heat = 0; s.land = LANDS; say('heat', p);
      for (const r of seen) if (r.hp > 0 && Math.hypot(r.x - p.x, r.z - p.z) < heats()) r.held = true;
    }
    for (const q of s.rings) {
      q.wait -= dt; q.on = Math.max(0, q.on - dt);
      if (!q.kind) continue;
      const reach = reachOf(q.kind, q.lvl), got = seen.filter((r) => r.hp > 0 && Math.hypot(r.x - q.x, r.z - q.z) < reach);
      if (q.kind === 'guard' && got.length && q.wait <= 0) { fire(q, got[0], 1 + q.lvl); q.wait = 0.7 / (1 + 0.35 * (q.lvl - 1)); q.on = 0.9; }
      if (q.kind === 'patch') for (const r of got) { r.stuck = 0.1; q.on = 0.3; }
      if (q.kind === 'trap' && q.caught < trapHolds(q.lvl)) for (const r of got) if (r.kind !== 'giant' && q.caught < trapHolds(q.lvl)) { r.hp = 0; q.caught++; say('caught', q); }
    }
    for (const q of s.shots) {
      q.x += q.vx * dt; q.z += q.vz * dt; q.t += dt;
      const r = s.raiders.find((r) => r.hp > 0 && !r.held && Math.hypot(r.x - q.x, r.z - q.z) < FOES[r.kind].r);
      if (r) { r.hp--; r.hurt = 1; q.t = 9; if (r.hp <= 0) downed(r); }
    }
    s.shots = s.shots.filter((q) => q.t < 0.9);
    for (const r of s.raiders) {
      if (r.hp <= 0 || r.held) continue;
      r.hurt = Math.max(0, r.hurt - dt * 4); r.stuck -= dt;
      const dx = s.hive.x - r.x, dz = s.hive.z - r.z, d = Math.hypot(dx, dz) || 1, pace = FOES[r.kind].pace * (r.stuck > 0 ? FOES[r.kind].stuck : 1), w = Math.cos(s.t * 2.2 + r.seed) * 0.6;
      r.vx = (dx / d) * pace - (dz / d) * w; r.vz = (dz / d) * pace + (dx / d) * w;
      r.x += r.vx * dt; r.z += r.vz * dt;
      if (d < 0.6) { r.hp = 0; s.hive.hurt = 1; say('inside', r); }
    }
    const had = s.raiders.length;
    s.raiders = s.raiders.filter((r) => r.hp > 0);
    if (had && !s.raiders.length) { s.next = 5.5; say('cleared', s.hive); }
    return out;
  }
  /** how far the heat ball gets */
  const heats = () => s.h * 0.55;
  /** how close the nearest has got, 0 to 1: of all of them, or only the wasps, or only the hornets */
  const near = (small?: boolean) => s.raiders.filter((r) => small === undefined || (r.kind === 'wasp') === small).reduce((n, r) => Math.max(n, 1 - Math.hypot(r.x - s.hive.x, r.z - s.hive.z) / s.h), 0);
  return { s, size, step, midday, afternoon, build, priceOf, near, heats, rush };
}
export type Toy = ReturnType<typeof createToy>;

/** flies it by itself, the way someone might: round the flowers by curling routes, then building, then an afternoon, then the flowers again */
export function createPilot(toy: Toy) {
  const ORDER = [1, 0, 2, 4, 3, 2, 1];
  const PLAN: [number, TowerKind][] = [[1, 'guard'], [4, 'guard'], [2, 'patch'], [3, 'trap'], [5, 'guard'], [0, 'patch']];
  let n = 0, stay = 0, way = 0, wait = 0, put = 0, full = 0;
  return (dt: number): Input => {
    const { s } = toy, p = s.p, go = (x: number, z: number, curl: number, push: number) => { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz) || 1; return { x: dx / d - (dz / d) * curl, z: dz / d + (dx / d) * curl, push }; };
    if (s.phase === 'midday') {
      if ((wait += dt) > 2.2) { // one at a time, so each can be heard
        wait = 0;
        while (put < 12) { const [i, k] = PLAN[put++ % PLAN.length]; if (toy.build(i, k)) return { x: 0, z: 0, push: 0 }; }
        put = 0; toy.afternoon();
      }
      return { x: 0, z: 0, push: 0, to: Math.sin(s.t * 0.6) * 0.4 };
    }
    if (s.phase === 'afternoon') {
      n = 0; stay = 0; way = 0;
      // round to whoever's furthest in
      const r = s.raiders.filter((r) => r.z > 0).sort((a, b) => Math.hypot(a.x - s.hive.x, a.z - s.hive.z) - Math.hypot(b.x - s.hive.x, b.z - s.hive.z))[0];
      full = s.heat === 1 ? full + dt : 0;
      const heat = full > 1.2 && s.raiders.filter((r) => r.z > 0 && Math.hypot(r.x - p.x, r.z - p.z) < toy.heats()).length > 2;
      return { x: 0, z: 0, push: 0, heat, to: r ? Math.atan2(r.x - s.hive.x, s.hive.z - r.z) : Math.sin(s.t * 0.9) * 0.6 };
    }
    if (n >= ORDER.length) { toy.midday(); return { x: 0, z: 0, push: 0 }; }
    const b = s.blooms[ORDER[n]], d = Math.hypot(b.x - p.x, b.z - p.z);
    if (d < 0.6) { stay += dt; if (b.full && stay > 1.9) { n++; stay = 0; way = 0; } return { x: 0, z: 0, push: 0 }; }
    if (stay) return go(b.x, b.z, 0, 0.2);
    way += dt;
    return go(b.x, b.z, way < 4.5 ? Math.sin(way * 2.1 + n) * 1.5 : 0, way > 4.5 && d < 2.4 ? 0.4 : 0.92); // the long way round at first
  };
}
