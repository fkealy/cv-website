// The music made by playing (`loops.ts`), in the game. The game says how things
// stand each frame (`frame`) and tells it the few things that happen between
// frames. Morning, midday, the afternoon and the evening are this; for the night and the
// apiary it's quiet and the score in `player.ts` plays, which is also what's left if its sounds
// don't arrive. It only listens: nothing here changes the game, apart from
// `toLand`, which says when the heat ball's chord lands so the raiders can drop on it. The game
// only goes by it if it's about right: an iPhone's sound can say it's running with its clock stopped.
//
// Browsers only allow sound after a touch or a key, so nothing's made until `wake`.
// In the tests there's no sound and every call does nothing.
import { type Built, createLoops, type Flier, type Foe, LANDS, loadBank, type Loops, type Part } from './loops';
import { createUnstick } from './stuck';

/** how far off a raider starts being heard for itself, in metres. The swarm can sting at 18, so there's calm to be had */
export const EARSHOT = 28;
const SIP = 1.36; // seconds at a flower before it keeps the tune: 2 beats
const SETTLE = 6; // seconds from stopping of an evening to as much music as there is
const SPREAD = 16; // metres from the middle to as far left or right as it goes
const TOP = 7.5; // the swarm's top speed

const LIKES: Record<string, Part> = {
  clover: 'viola', foxgloves: 'clarinet', lavender: 'box', bramble: 'bass', heather: 'cello', knapweed: 'viola', daisies: 'box', poppies: 'clarinet',
  gorse: 'bass', willowherb: 'clarinet', borage: 'box', dandelions: 'viola', rape: 'cello', apple: 'cello', ivy: 'bass',
};
const PARTS: Part[] = ['viola', 'bass', 'clarinet', 'cello', 'box'];
/** which instrument each of today's flowers is: the one it likes if it's going, or else one nobody has */
export function seats(flowers: string[]): Record<string, Part> {
  const got: Record<string, Part> = {}, kinds = [...new Set(flowers)], free = new Set(PARTS);
  for (const k of kinds) if (LIKES[k] && free.has(LIKES[k])) { got[k] = LIKES[k]; free.delete(LIKES[k]); }
  for (const k of kinds) if (!got[k]) { const p = [...free][0] ?? LIKES[k] ?? 'viola'; got[k] = p; free.delete(p); }
  return got;
}
/** the game's raiders come in more kinds than there are sounds for */
export const foeOf = (kind: string): Foe | null => (kind === 'prize' ? null : kind === 'wasp' || kind === 'giant' ? kind : 'hornet');
const side = (x: number) => Math.max(-1, Math.min(1, x / SPREAD));

type Raider = { kind: string; x: number; z: number };
export type Scene = {
  /** null when it's none of these: the night, the apiary */
  at: 'morning' | 'midday' | 'afternoon' | 'evening' | null;
  paused: boolean; dt: number;
  /** which day at which hive. A new one starts with nothing kept */
  day: string;
  flowers: string[];
  /** the one being drunk from */
  on: { key: string; x: number } | null;
  vx: number; vz: number; turn: number;
  /** on the half circle, in the afternoon: where, -1 to 1, and how fast */
  angle: number; slide: number; stinging: boolean;
  raiders: Raider[];
  /** seconds till the next wave, if there's one to come */
  rest: number;
  ready: boolean;
  /** of an evening: whether they've stopped somewhere, and how many are asleep, 0 to 1 */
  settled: boolean; asleep: number;
  built: { slot: number; kind: Built['kind']; lvl: number; x: number; on: boolean }[];
};

export function createSong(on: () => boolean) {
  let ctx: AudioContext | null = null, band: Loops | null = null, failed = false, timer = 0;
  let now: Scene['at'] = null, day = '', parts: Record<string, Part> = {}, vol = -1;
  let sip = 0, at: string | null = null, full = false, up = 0, across = 0, gone = 0, calm = 0, had = 0, ready = false, landsAt = 0, rest = 0;
  const ids = new WeakMap<object, number>(), unstick = createUnstick();
  let last = 0;
  const idOf = (r: object) => { let i = ids.get(r); if (!i) ids.set(r, (i = ++last)); return i; };
  const playing = () => (ctx?.state === 'running' && on() ? band : null);
  const sleepy = () => { if (!ctx) return; if (!on() || document.hidden) void ctx.suspend(); else void ctx.resume(); };

  return {
    wake() {
      if (!on() || failed || typeof AudioContext === 'undefined') return;
      if (!ctx) {
        const c = (ctx = new AudioContext({ latencyHint: 'interactive' }));
        document.addEventListener('visibilitychange', sleepy);
        loadBank(c).then((bank) => {
          if (ctx !== c) return; // the game's been left
          band = createLoops(c, bank); band.loud(0); vol = 0;
          timer = window.setInterval(() => { if (c.state === 'running') band?.tick(); }, 20);
        }, () => { failed = true; });
      }
      if (ctx.state !== 'running' && !document.hidden) void ctx.resume();
      const c = ctx;
      unstick.free(c, () => ctx === c && on() && !document.hidden);
    },
    /** the music's been turned on or off */
    turned() { if (on()) this.wake(); sleepy(); },
    /** every frame. Says whether this is what should be playing, so the score knows to keep quiet */
    frame(s: Scene): boolean {
      if (failed) return false;
      unstick.look(ctx);
      const { dt } = s;
      now = s.at;
      const m = playing(), v = !now ? 0 : s.paused ? 0.3 : 1;
      if (m && v !== vol) { m.loud(v, undefined, v && vol > 0 ? 0.08 : 0.5); vol = v; }
      if (s.at && s.at !== 'evening' && s.day !== day) { day = s.day; parts = seats(s.flowers); band?.clear(); at = null; }
      if (!m) return !!now;

      // the flower they're at. It has to be stopped at, not flown over
      const speed = s.paused || !s.at ? 0 : Math.min(1, Math.hypot(s.vx, s.vz) / TOP), key = now === 'morning' && !s.paused ? s.on?.key ?? null : null;
      if (key !== at) { m.sip(null); at = key; sip = 0; full = false; }
      if (key && !full && (sip || speed < 0.4)) {
        if (!sip) m.sip(key, parts[key] ?? 'viola');
        if ((sip += dt) >= SIP) { full = true; m.keep(key, parts[key] ?? 'viola', side(s.on!.x) * 0.7); }
      }
      // The meadow's too wide for where they are in it to be the note. It's the way they're
      // going: up as they fly away, down as they come back, and rolling a little on the straight
      const k = 1 - Math.exp(-dt / 0.35);
      up += (Math.max(-1, Math.min(1, -s.vz / TOP)) - up) * k; across += (Math.max(-1, Math.min(1, s.vx / TOP)) - across) * k;
      gone += Math.hypot(s.vx, s.vz) * dt;
      const evening = now === 'evening';
      rest = evening && s.settled ? Math.min(1, rest + dt / SETTLE) : Math.max(0, rest - dt / 2);
      // nothing kept all day: a couple of today's flowers have a plain tune, or there'd be nothing to settle to
      if (evening && !m.singing.length) for (const f of [...new Set(s.flowers)].slice(0, 3)) m.keep(f, parts[f] ?? 'viola', 0);
      m.dusk(evening, rest, s.asleep);
      const fight = now === 'afternoon', slide = Math.min(1, Math.abs(s.slide) / 2.5);
      m.fly(fight ? { speed: s.at && !s.paused ? slide : 0, height: 0.5, pan: s.angle, turn: 0 }
        : { speed: now === 'morning' || evening ? speed : 0, height: Math.max(0, Math.min(1, 0.5 + 0.3 * up + 0.22 * Math.sin(gone / 3.5))), pan: across * 0.6, turn: Math.min(1, Math.abs(s.turn) / 5) });

      // the fight
      const fliers: Flier[] = [];
      if (fight) for (const r of s.raiders) { const kind = foeOf(r.kind); if (kind) fliers.push({ id: idOf(r), kind, pan: side(r.x), near: 1 - Math.hypot(r.x, r.z) / EARSHOT }); }
      const near = (wasp: boolean) => fliers.reduce((n, f) => ((f.kind === 'wasp') === wasp ? Math.max(n, f.near) : n), 0);
      m.battle({ on: fight, still: now === 'midday', wasps: near(true), hornets: near(false), fliers, sting: s.stinging && !s.paused ? 1 : 0, angle: s.angle, built: s.built.map((b) => ({ ring: b.slot, kind: b.kind, lvl: b.lvl, pan: b.x / 6, on: fight && b.on })) });
      calm += dt;
      if (fight && s.at) {
        if (had && !fliers.length && s.rest > 3.5 && calm > 7) { calm = 0; m.cleared(); } // not if there's another lot on their way in
        if (s.ready && !ready) m.ready();
      }
      had = fliers.length; ready = s.ready;
      return !!now;
    },
    /** one of them's down, or in a trap */
    down(kind: string, x: number, trap = false) { const f = foeOf(kind), m = now === 'afternoon' && f ? playing() : null; if (!m || ctx!.currentTime < landsAt + 0.05) return; if (trap) m.trapped(side(x)); else m.down(f!, side(x)); },
    inside() { if (now === 'afternoon') playing()?.inside(); },
    /** a wave's just set off: everyone who's out */
    wave(all: Raider[]) {
      const far = all.filter((r) => foeOf(r.kind) && Math.hypot(r.x, r.z) > EARSHOT);
      if (far.length) playing()?.wave(far.reduce((n, r) => n + side(r.x), 0) / far.length, far.some((r) => r.kind === 'wasp'), far.some((r) => r.kind !== 'wasp'));
    },
    heat() { const m = playing(); landsAt = m ? ctx!.currentTime + LANDS : 0; m?.heat(); },
    /** seconds till the chord lands, by the sound's own clock, or null if there isn't any sound */
    toLand() { return landsAt && playing() ? landsAt - ctx!.currentTime : null; },
    /** for looking into on the dev server */
    get band() { return band; }, get ctx() { return ctx; }, get at() { return now; },
    stop() { clearInterval(timer); document.removeEventListener('visibilitychange', sleepy); void ctx?.close(); ctx = null; band = null; now = null; day = ''; vol = -1; },
  };
}
