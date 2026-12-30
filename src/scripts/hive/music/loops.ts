// Music made by playing. Nothing sounds until the swarm moves. Flying plays a
// tune (height is pitch, speed is how many notes, a tight turn runs them
// together), and a flower you drink from keeps the last 2 bars you flew and
// goes round with them on its own instrument, till it's forgotten.
//
// Midday's for building, with the loops turned down. Each defence says itself once
// as it goes up, and the ring it's on gives it its note.
//
// In the afternoon nothing goes round: no beat, no loops, only what's happening. The
// morning's only a memory in it: down one while they're all still well out and a flower
// answers with 3 notes of its tune, turned minor (`recall`). It fades as they get close, so
// the dread comes and goes, and a wave seen off brings one back whole, as it was. The swarm is one held buzz. Where it is on
// its half circle is the note, sliding makes it louder and stinging opens it
// a little: under everything, never over it. The raiders are heard coming. The nearest
// few each have a buzz of their own, that's where they are, climbs as they come in and
// stops when they're downed: thin, high and jittery for a wasp, a low growl for a
// hornet. However many there are, there are only ever `NEAR` of those. The rest are a
// roar behind them that gets a little thicker each time the crowd doubles, so 160 is
// a lot more than 10 without being any harder on the ears (or the phone). Hornets
// also have a thud and a long cello note as they get nearer. One that gets in is a
// thud that muffles everything for a moment, and a wave seen off is the only major
// chord of the afternoon. The defences keep out of the way: a quiet pluck when one
// starts on somebody, then nothing till the next. The heat ball is what real bees
// do, in a second instead of minutes: everything else stops, they shiver, tighter and tighter,
// and then their own buzz lands, slowed right down into one huge short chord. That's when
// the raiders drop (`LANDS`). What a sting sounds like isn't
// settled, so there are a few to pick from (`STINGS`).
//
// The evening is the morning again, about a third slower and much softer (`dusk`). The
// tune they fly is a few quiet notes, and the day's flowers, forgotten ones too, drift
// back a few notes at a time once the bees have settled, never all of them and never
// the same ones twice running. As the bees nod off it thins out to almost nothing.
//
// The morning's in one 5-note scale over chords that all agree with it, so
// there's no wrong way to fly. It doesn't know about the page: it's told what's
// happened, and `tick` hands the notes to the browser a little ahead of time.
import { LOOP, VOICES } from './voices';

export const BPM = 88, STEP = 60 / BPM / 4;
/** a loop is 2 bars of 16 */
export const ROUND = 32;
/** how long a flower remembers, in steps: 16 bars, fading over the second half */
export const LIFE = ROUND * 8;
/** how much longer a step is, of an evening */
const SLOWER = 1.45;
export type Part = 'viola' | 'bass' | 'clarinet' | 'cello' | 'box';
export type Tone = { at: number; deg: number; vel: number; len: number };

const SCALE = [0, 2, 4, 7, 9]; // D E F# A B
type Chord = { root: number; pcs: number[] };
const chord = (root: number, ...pcs: number[]): Chord => ({ root, pcs });
export const LIGHT = [chord(2, 2, 6, 9), chord(11, 11, 2, 6), chord(7, 7, 11, 2), chord(9, 9, 4, 11)];
/** the afternoon: D minor, G minor, B flat and A, so half its notes are ones the meadow never has */
export const DARK = [chord(2, 2, 5, 9), chord(10, 10, 2, 5), chord(7, 7, 10, 2), chord(9, 9, 1, 4)];
const HUNT = [62, 64, 65, 67, 69, 70, 73, 74, 76, 77, 79, 81, 82, 85]; // D minor, with the sharp 7th
const FAST = 60 / 116 / 4; // how quickly a run of them goes
const STAGES = [0.18, 0.34, 0.5, 0.64, 0.78]; // how near they have to get for each thud

/** a step of the scale to a note: 0 is the D above middle C */
export const midiOf = (deg: number) => 62 + 12 * Math.floor(deg / 5) + SCALE[((deg % 5) + 5) % 5];
/** the nearest note to `m` that's in the chord, kept between `lo` and `hi` */
export function fit(m: number, pcs: number[], lo: number, hi: number) {
  while (m < lo) m += 12;
  while (m > hi) m -= 12;
  let best = m, d = 99;
  for (let n = lo; n <= hi; n++) if (pcs.includes(n % 12) && Math.abs(n - m) < d) { d = Math.abs(n - m); best = n; }
  return best;
}
const weight = (at: number) => (at % 16 === 0 ? 5 : at % 8 === 0 ? 4 : at % 4 === 0 ? 3 : at % 2 === 0 ? 2 : 1);
/** no more than `n` of them, keeping the ones on the beat */
const few = (t: Tone[], n: number) => [...t].sort((a, b) => weight(b.at) - weight(a.at) || a.at - b.at).slice(0, n).sort((a, b) => a.at - b.at);
const SEED: [number, number][] = [[0, 3], [6, 4], [12, 2], [16, 5], [22, 4], [28, 1]];
const MOST: Record<Part, number> = { viola: 11, box: 9, bass: 6, clarinet: 5, cello: 2 };

/** what a flower keeps of the way you flew to it. Barely flown at all, it fills in with a tune of its own */
export function phraseOf(flown: { step: number; deg: number; vel: number }[], part: Part, old: Tone[] = [], level = 1): Tone[] {
  const last = flown.at(-1)?.step ?? 0, by = new Map<number, Tone>();
  for (const f of flown) if (f.step > last - ROUND) by.set(f.step % ROUND, { at: f.step % ROUND, deg: f.deg, vel: f.vel, len: 2 });
  if (by.size < 4) for (const [at, deg] of SEED) if (!by.has(at)) by.set(at, { at, deg, vel: 0.7, len: 2 });
  for (const o of old) if (!by.has(o.at)) by.set(o.at, o);
  let t = [...by.values()];
  if (part === 'bass') { t = t.filter((x) => x.at % 2 === 0); if (!by.has(0)) t.push({ at: 0, deg: 0, vel: 0.9, len: 4 }); }
  if (part === 'cello') { const a = few(t, 9); t = [0, 16].map((at) => ({ at, deg: (a.find((x) => x.at >= at) ?? a[0]).deg, vel: 0.8, len: 15 })); }
  t = few(t, MOST[part] + (part === 'cello' ? 0 : 2 * (level - 1)));
  // the clarinet holds each one till the next
  if (part === 'clarinet') t = t.map((x, i) => ({ ...x, len: Math.min(14, ((t[(i + 1) % t.length].at - x.at + ROUND - 1) % ROUND) + 1) }));
  return t;
}

// ---- the sounds ----
type Take = { buf: AudioBuffer; from: number; secs: number; midi: number };
type Sheet = 'viola' | 'bass' | 'clarinet' | 'cello' | 'knock' | 'violins';
const GAP = 0.2; // of nothing between the notes in each file
const SHEETS: Record<Sheet, { secs: number; notes: number[] }> = {
  viola: { secs: 1.1, notes: [55.18, 55.21, 58.76, 58.94, 62.24, 62.06, 64.94, 65.06, 68.97, 69, 72.03, 72, 75.67, 75.97, 79, 79] },
  bass: { secs: 1.6, notes: [36.06, 36.09, 38.94, 39.03, 42.06, 42.09, 44.82, 44.82, 47.91, 47.88, 51, 51.03, 54.15, 54.12, 56.97, 56.97] },
  clarinet: { secs: 3.6, notes: [62.03, 65.06, 70.03, 74.03, 77.03, 82.03] },
  cello: { secs: 3.8, notes: [36.03, 39, 41.94, 45, 47.97, 51.03, 54.03, 57, 60] },
  knock: { secs: 0.7, notes: [36, 36, 39.21, 39, 41.94, 41.85, 45, 44.97, 48, 47.94, 51, 51.03, 54, 54.06, 56.97, 57.09] },
  violins: { secs: 0.6, notes: [61.88, 61.94, 65.94, 65.94, 69, 69.09, 71.94, 71.97, 75.94, 75.91, 78.97, 79, 83, 82.97] },
};
const PIANO: [string, number][] = ['c4', 'ds4', 'fs4', 'a4', 'c5', 'ds5', 'fs5', 'a5', 'c6'].map((n, i) => [n, 60 + 3 * i]);
export type Bank = Record<Sheet | 'piano' | 'box', Take[]> & { hum: AudioBuffer; wasp: AudioBuffer; room: AudioBuffer };

/** where a sound really starts, near where it should: compressing it can shift it, and by how much depends on the browser */
function onsetIn(a: Float32Array, from: number, to: number) {
  let peak = 0, i = Math.max(0, from);
  for (let k = i; k < Math.min(a.length, to); k++) peak = Math.max(peak, Math.abs(a[k]));
  while (i < to && Math.abs(a[i] ?? 1) < peak * 0.03) i++;
  return Math.max(0, i);
}
export async function loadBank(ctx: BaseAudioContext): Promise<Bank> {
  const get = async (url: string) => { const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} for ${url}`); return ctx.decodeAudioData(await r.arrayBuffer()); };
  const sr = Math.min(44100, ctx.sampleRate);
  const made = (a: Float32Array) => { const b = ctx.createBuffer(1, a.length, sr); b.getChannelData(0).set(a); return b; };
  const sheets = Object.entries(SHEETS).map(async ([k, s]) => {
    const buf = await get(`/assets/hive/strings/${k}.m4a`), a = buf.getChannelData(0), r = buf.sampleRate;
    return [k, s.notes.map((midi, i) => { const at = GAP + i * (s.secs + GAP), from = onsetIn(a, Math.floor((at - 0.08) * r), Math.floor((at + 0.25) * r)) / r - 0.002; return { buf, from, secs: s.secs, midi }; })] as const;
  });
  const piano = PIANO.map(async ([n, midi]) => { const buf = await get(`/assets/hive/piano/${n}-soft.m4a`); return { buf, from: onsetIn(buf.getChannelData(0), 0, buf.sampleRate / 4) / buf.sampleRate, secs: buf.duration, midi }; });
  const all = Object.fromEntries(await Promise.all(sheets)) as Record<Sheet, Take[]>;
  const hzOf = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
  const box = [76, 79, 82, 85, 88, 91, 94, 97].map((midi) => { const buf = made(VOICES.musicbox.make(hzOf(midi), sr)); return { buf, from: 0, secs: buf.duration, midi }; });
  let s = 7;
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) | 0; return s / 2147483648; };
  const n = Math.floor(2.4 * ctx.sampleRate), room = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const a = room.getChannelData(c); for (let i = 0, lp = 0; i < n; i++) { const u = i / n; lp += (rnd() - lp) * (0.45 - 0.35 * u); a[i] = lp * (1 - u) ** 3.4 * Math.min(1, i / (0.02 * ctx.sampleRate)); } }
  return { ...all, piano: await Promise.all(piano), box, hum: made(VOICES.hum.make(hzOf(50), sr)), wasp: made(VOICES.bees.make(hzOf(63), sr)), room };
}

// ---- the band ----
type Inst = Sheet | 'piano' | 'box';
const GAIN: Record<Inst, number> = { piano: 1.1, viola: 1.15, bass: 1.25, clarinet: 0.42, cello: 0.62, box: 0.34, knock: 1.2, violins: 0.85 };
const WET: Record<Inst, number> = { piano: 0.4, viola: 0.34, bass: 0.16, clarinet: 0.5, cello: 0.4, box: 0.6, knock: 0.24, violins: 0.4 };
const PLAYS: Record<Part, Inst> = { viola: 'viola', bass: 'bass', clarinet: 'clarinet', cello: 'cello', box: 'box' };
type Kept = { part: Part; tones: Tone[]; born: number; level: number; pan: number; bus: GainNode };
/** a note as it's handed over, so the page can light it up. `by` is the flower, or the swarm, or `sting`, `down` or `ring` and its number */
export type Built = { ring: number; kind: 'guard' | 'patch' | 'trap'; lvl: number; pan: number; on: boolean }
export type Foe = 'wasp' | 'hornet' | 'giant';
/** seconds from setting off the heat ball to its chord landing, which is when whoever's in it should drop */
export const LANDS = 0.6;
export const STINGS = { knock: 'Knock', drip: 'Drip', piano: 'Piano', quiet: 'Nothing' };
export type Sting = keyof typeof STINGS;
/** a raider, for hearing: which way, from -1 to 1, and how close, 0 to 1 */
export type Flier = { id: number; kind: Foe; pan: number; near: number };
/** how many are heard one by one */
export const NEAR = 8;
export type Heard = { by: string; at: number; time: number; vel: number };

export function createLoops(ctx: BaseAudioContext, bank: Bank, heard: (h: Heard) => void = () => {}) {
  const master = ctx.createGain(), comp = ctx.createDynamicsCompressor(), room = ctx.createConvolver();
  room.buffer = bank.room;
  comp.threshold.value = -12; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.18;
  room.connect(master); const lid = ctx.createBiquadFilter(); lid.type = 'lowpass'; lid.Q.value = 0.4; lid.frequency.value = 18000;
  master.connect(lid); lid.connect(comp); const free = ctx.createGain(); free.gain.value = 0.8; free.connect(comp); comp.connect(ctx.destination); // round the lid, for what's to be heard while that's shut
  master.gain.value = 0.8;
  const kept = new Map<string, Kept>(), sent: Partial<Record<Inst, GainNode>> = {};
  const wetOf = (i: Inst) => { let g = sent[i]; if (!g) { g = sent[i] = ctx.createGain(); g.gain.value = WET[i]; g.connect(room); } return g; };
  let seed = 11;
  const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed / 2147483648; };

  // the swarm's own hum: the root and the fifth, louder and brighter the faster they go
  const drone = (buf: AudioBuffer, vol: number) => { const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), p = ctx.createStereoPanner(); n.buffer = buf; n.loop = true; n.loopEnd = LOOP; f.type = 'lowpass'; f.frequency.value = 400; g.gain.value = vol; n.connect(f); f.connect(g); g.connect(p); p.connect(master); p.connect(wetOf('viola')); n.start(0, 0.2); return { n, f, g, p }; };
  const low = drone(bank.hum, 0), high = drone(bank.hum, 0), wasp = drone(bank.wasp, 0), hornet = drone(bank.wasp, 0), hornet2 = drone(bank.wasp, 0), swarm = drone(bank.wasp, 0);
  high.n.playbackRate.value = 1.5;
  const voices = Array.from({ length: NEAR }, () => ({ ...drone(bank.wasp, 0), id: -1, free: 0 }));
  /** the nearest get a voice each and keep it till they're gone, or somebody much nearer needs it */
  function crowd(all: Flier[], now: number) {
    const here = all.filter((r) => r.near > 0).sort((a, b) => b.near - a.near), by = new Map(here.map((r) => [r.id, r]));
    for (const v of voices) if (v.id >= 0 && !by.has(v.id)) { v.id = -1; v.free = now + 0.12; v.g.gain.setTargetAtTime(0, now, 0.025); }
    const held = new Set(voices.map((v) => v.id));
    for (const r of here.slice(0, NEAR)) {
      if (held.has(r.id)) continue;
      let v = voices.find((v) => v.id < 0 && v.free <= now);
      if (!v) { const far = voices.filter((v) => v.id >= 0).sort((a, b) => by.get(a.id)!.near - by.get(b.id)!.near)[0]; if (far && by.get(far.id)!.near < r.near - 0.12) { far.id = -1; far.free = now + 0.12; far.g.gain.setTargetAtTime(0, now, 0.025); } continue; }
      v.id = r.id; held.add(r.id);
    }
    // all of them together are only as loud as the nearest, and a bit more for each doubling
    const on = voices.filter((v) => v.id >= 0), power = Math.sqrt(on.reduce((n, v) => n + by.get(v.id)!.near ** 2, 0)) || 1, top = here[0]?.near ?? 0, many = 1 + 0.22 * Math.log2(Math.max(1, here.length));
    for (const v of on) {
      const r = by.get(v.id)!, q = (r.id * 0.618) % 1, n = r.near, wob = Math.sin(now * (17 + 9 * q) + r.id) * 0.5 + Math.sin(now * (6 + 4 * q) + r.id * 2) * 0.7;
      const [midi, vol, bright] = r.kind === 'wasp' ? [62 + 6 * q + 11 * n + wob, 0.16, 1300 + 3000 * n] : r.kind === 'hornet' ? [37 + 5 * q + 13 * n + wob * 0.25, 0.3, 350 + 1300 * n] : [25 + 10 * n + wob * 0.15, 0.5, 300 + 800 * n];
      v.g.gain.setTargetAtTime(vol * (0.12 + 0.88 * top) * many * (n / power), now, 0.07);
      v.f.frequency.setTargetAtTime(bright, now, 0.08); v.n.playbackRate.setTargetAtTime(Math.pow(2, (midi - 63) / 12), now, 0.02); v.p.pan.setTargetAtTime(Math.max(-0.85, Math.min(0.85, r.pan)), now, 0.06);
    }
    // and the roar behind them, for whoever's left. It starts before they're in sight
    const seen = new Set(here.slice(0, NEAR)), rest = all.filter((r) => r.near > -0.8 && !seen.has(r)), w = rest.filter((r) => r.kind === 'wasp').length, h = rest.length - w, mid = rest.length ? rest.reduce((n, r) => n + Math.max(0, r.near), 0) / rest.length : 0;
    wasp.g.gain.setTargetAtTime(0.02 * Math.max(0, Math.log2(1 + w) - 1), now, 0.5); wasp.f.frequency.setTargetAtTime(700 + 1800 * mid, now, 0.4); wasp.n.playbackRate.setTargetAtTime(Math.pow(2, (61 + 6 * mid - 63) / 12), now, 0.3);
    for (const [d, off] of [[hornet, 0], [hornet2, 0.4]] as const) { d.g.gain.setTargetAtTime(0.042 * Math.max(0, Math.log2(1 + h) - 1), now, 0.5); d.f.frequency.setTargetAtTime(240 + 600 * mid, now, 0.4); d.n.playbackRate.setTargetAtTime(Math.pow(2, (33 + 8 * mid + off - 63) / 12), now, 0.4); }
  }

  let step = 0, next = -1, speed = 0, height = 0.5, pan = 0, turn = 0, lastDeg = -1, same = 0;
  let late = false, settled = 0, nodding = 0;
  const faded = new Map<string, Kept>(); // forgotten in the morning, for the evening to remember
  let sipping: { id: string; part: Part; n: number } | null = null;
  let flown: { step: number; deg: number; vel: number }[] = [];
  /** a flower's tune of an evening: its few strongest notes, one instrument to a note, quietly */
  function drift(id: string, k: Kept, at: number, t: number, c: Chord) {
    const life = 1 - 0.6 * nodding;
    for (const x of few(k.tones, nodding > 0.6 ? 2 : 4)) {
      if (x.at !== at) continue;
      const v = x.vel * 0.88 * life, m = midiOf(x.deg), o = { pan: k.pan, to: k.bus, dull: 2600 }, len = Math.max(0.6, x.len * STEP * SLOWER * 0.96);
      if (k.part === 'clarinet') play('clarinet', fit(m, c.pcs, 60, 77), t, v, { ...o, len, rise: 0.12 });
      else if (k.part === 'cello') play('cello', fit(43, [c.root], 38, 50), t, v, { ...o, len, rise: 0.25 });
      else play(PLAYS[k.part], k.part === 'bass' ? fit(m - 24, c.pcs, 38, 54) : k.part === 'box' ? fit(m + 12, c.pcs, 74, 91) : fit(m, c.pcs, 57, 76), t, v, o);
      heard({ by: id, at, time: t, vel: v });
    }
  }
  // the morning, heard from the fight: far off, and gone when they're close
  const past = ctx.createGain(), pastRoom = ctx.createGain(); past.gain.value = 0; pastRoom.gain.value = 0.7; past.connect(master); past.connect(pastRoom); pastRoom.connect(room);
  let calm = 0, whose = 0, pastTill = -9, tunes = true;
  /** a flower's tune, or a few notes of it, each flower taking its turn */
  function recall(t: number, whole = false) {
    const all = [...kept];
    if (!tunes || !all.length || t < pastTill || (!whole && calm < 0.15)) return;
    const [id, k] = all[whose++ % all.length], half = 16 * (Math.floor(whose / all.length) % 2), bar = k.tones.filter((x) => x.at >= half && x.at < half + 16), some = few(whole || bar.length < 2 ? k.tones : bar, whole ? 7 : 3);
    for (const x of some) {
      const at = t + (x.at - some[0].at) * STEP, day = midiOf(x.deg), m = whole ? day : day - ([6, 11].includes(day % 12) ? 1 : 0); // F sharp and B are what make it sunny
      const v = x.vel * (whole ? 0.95 : 0.8) * (k.part === 'box' ? 1.5 : 1), o = { pan: k.pan * 0.8, to: past, dull: whole ? 4200 : 2400 };
      if (k.part === 'clarinet' || k.part === 'cello') play(PLAYS[k.part], k.part === 'cello' ? m - 12 : m, at, v, { ...o, len: Math.max(0.35, x.len * STEP), rise: 0.06 });
      else play(PLAYS[k.part], k.part === 'bass' ? m - 24 : k.part === 'box' ? m + 12 : m, at, v, o);
      heard({ by: id, at: x.at, time: at, vel: v });
      pastTill = at + (whole ? 1 : 1.6);
    }
  }
  // the fight
  const doing = new Map<number, { lvl: number; on: boolean }>(); // what each ring was at, a frame ago
  let fight = false, still = false, caught: number[] = [], downs: { kind: Foe; pan: number }[] = [], stage = 0, mood = 0, tick16 = STEP, call: { pan: number; wasps: boolean; hornets: boolean } | null = null, hot = -9, stingIs: Sting = 'quiet', thudAt = -9, inAt = -9;

  const takes = new Map<string, number>();
  function play(inst: Inst, midi: number, t: number, vel: number, o: { pan?: number; len?: number; to?: AudioNode; rise?: number; dull?: number } = {}) {
    const all = bank[inst];
    let near = 99;
    for (const x of all) near = Math.min(near, Math.abs(Math.round(x.midi) - midi));
    const pick = all.filter((x) => Math.abs(Math.round(x.midi) - midi) === near), k = `${inst}${midi}`, i = (takes.get(k) ?? 0) + 1;
    takes.set(k, i);
    const s = pick[i % pick.length], n = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(), f = ctx.createBiquadFilter();
    const at = Math.max(ctx.currentTime, t + 0.004 * rnd() + 0.004), v = vel * GAIN[inst] * (1 + 0.07 * rnd()), rate = Math.pow(2, (midi - s.midi) / 12), held = o.len !== undefined, long = s.secs / rate;
    n.buffer = s.buf; n.playbackRate.value = rate;
    f.type = 'lowpass'; f.frequency.value = o.dull ?? 1400 + 9000 * vel * vel; f.Q.value = 0.2; // softly is duller, too
    p.pan.value = Math.max(-0.8, Math.min(0.8, o.pan ?? 0));
    const rise = o.rise ?? (held ? 0.06 : 0.001), end = at + Math.max(rise, Math.min(o.len ?? long, long - 0.02));
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + rise);
    g.gain.setValueAtTime(v, end); g.gain.linearRampToValueAtTime(0, end + (o.rise ? 0.04 : held ? 0.16 : 0.02));
    n.connect(f); f.connect(g); g.connect(p); p.connect(o.to ?? master);
    if (!o.to) p.connect(wetOf(inst));
    n.start(at, Math.max(0, s.from)); n.stop(end + 0.2);
    n.onended = () => { p.disconnect(); };
  }
  const chordAt = (s: number) => fight ? DARK[mood % 4] : LIGHT[Math.floor(s / 16) % 4];
  /** 1 while it's fresh, down to nothing as it's forgotten */
  const left = (k: Kept) => { const u = (step - k.born) / LIFE; return u < 0.5 ? 1 : Math.max(0, 1 - (u - 0.5) * 2); };

  function one(id: string, k: Kept, at: number, t: number, c: Chord) {
    const life = left(k), to = k.bus, w = { pan: k.pan, to };
    for (const x of k.tones) {
      if (x.at !== at || (life < 0.35 && weight(at) < 3)) continue; // the last of it is only the beats
      const v = x.vel * (0.45 + 0.55 * life), m = midiOf(x.deg);
      if (k.part === 'viola') { play('viola', at % 8 ? m : fit(m, c.pcs, 57, 79), t, v, w); if (k.level > 1 && at % 4 === 0) play('viola', fit(m - 5, c.pcs, 57, 74), t + 0.012, v * 0.6, w); }
      else if (k.part === 'box') { play('box', at % 8 ? m + 12 : fit(m + 12, c.pcs, 76, 96), t, v, w); if (k.level > 1 && at % 8 === 0) play('box', fit(m + 17, c.pcs, 81, 98), t + 0.02, v * 0.5, w); }
      else if (k.part === 'bass') play('bass', at % 16 ? fit(m - 24, c.pcs, 38, 54) : fit(43, [c.root], 36, 50), t, v, w);
      else if (k.part === 'clarinet') { play('clarinet', at % 8 ? m : fit(m, c.pcs, 62, 83), t, v, { ...w, len: x.len * STEP * 0.96 }); if (k.level > 2) play('clarinet', fit(m - 4, c.pcs, 62, 76), t + 0.01, v * 0.5, { ...w, len: x.len * STEP * 0.9 }); }
      else { play('cello', fit(43, [c.root], 38, 50), t - 0.03, v, { ...w, len: x.len * STEP }); if (k.level > 1) play('cello', fit(m - 12, c.pcs, 50, 61), t, v * 0.7, { ...w, len: x.len * STEP }); }
      heard({ by: id, at, time: t, vel: v });
    }
  }
  // for the heat ball: round the lid, so it's heard while that's shut, but still in the room
  const deep = ctx.createGain(), deepRoom = ctx.createGain(); deepRoom.gain.value = 0.6; deep.connect(free); deep.connect(deepRoom); deepRoom.connect(room);
  const drive = new Float32Array(1025).map((_, i) => Math.tanh(3.2 * (i / 512 - 1)));
  /** the bees' buzz slowed right down, 5 to 40 times, and stacked up: at that speed every wingbeat's a rasp, and all of them together are a wall of brass */
  function slowed(t: number, len: number, vel: number) {
    const mix = ctx.createGain(), hard = ctx.createWaveShaper(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    hard.curve = drive; hard.oversample = '2x'; f.type = 'lowpass'; f.Q.value = 0.8;
    f.frequency.setValueAtTime(160, t); f.frequency.exponentialRampToValueAtTime(3600, t + 0.16); f.frequency.exponentialRampToValueAtTime(420, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + 0.05); g.gain.setTargetAtTime(vel * 0.6, t + 0.15, 0.3); g.gain.setTargetAtTime(0, t + len * 0.6, len * 0.16);
    for (const [m, v] of [[26, 0.5], [26.13, 0.5], [33, 0.36], [38, 0.42], [38.1, 0.42], [45, 0.26], [50, 0.2], [53, 0.12]]) {
      const n = ctx.createBufferSource(), e = ctx.createGain(), rate = Math.pow(2, (m - 63) / 12);
      n.buffer = bank.wasp; n.loop = true; n.loopEnd = LOOP; e.gain.value = v;
      n.playbackRate.setValueAtTime(rate * 1.06, t); n.playbackRate.setTargetAtTime(rate, t, 0.06); // it leans down into the note
      n.connect(e); e.connect(mix); n.start(t, 0.3 * (1 + rnd())); n.stop(t + len * 1.6); n.onended = () => e.disconnect();
    }
    mix.connect(hard); hard.connect(f); f.connect(g); g.connect(deep);
  }
  /** a drop falling into something: one round note that dips as it goes */
  function drip(hz: number, t: number, vel: number, len: number, at: number) {
    const n = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner();
    t = Math.max(ctx.currentTime, t);
    n.frequency.setValueAtTime(hz * (1 + 0.05 * rnd()), t); n.frequency.exponentialRampToValueAtTime(hz * 0.45, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + 0.004); g.gain.setTargetAtTime(0, t + 0.02, len * 0.35);
    p.pan.value = Math.max(-0.8, Math.min(0.8, at));
    n.connect(g); g.connect(p); p.connect(master); p.connect(wetOf('knock')); n.start(t); n.stop(t + len * 3); n.onended = () => p.disconnect();
  }
  /** one downed */
  function sting(kind: Foe, t: number, at: number) {
    const size = { wasp: 0, hornet: 1, giant: 2 }[kind];
    if (stingIs === 'knock') play('knock', [50, 42, 33][size], t, [0.5, 0.75, 1][size], { pan: at, dull: [1500, 1000, 700][size] });
    else if (stingIs === 'drip') drip([640, 330, 150][size], t, [0.2, 0.3, 0.45][size], [0.09, 0.14, 0.3][size], at);
    // where it fell is which note, so they never run up in order
    else if (stingIs === 'piano') play('piano', HUNT[Math.round((at + 1) * 3)] - 12 * size, t, [0.36, 0.48, 0.8][size], { pan: at, dull: [2200, 1500, 1100][size] });
  }
  /** the bees packed round something, shaking to heat it: their buzz held down on one note, trembling faster and pressing harder till it stops */
  function shiver(t: number, len: number, vel: number) {
    const shake = ctx.createGain(), wob = ctx.createOscillator(), deepBy = ctx.createGain(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    wob.frequency.setValueAtTime(13, t); wob.frequency.linearRampToValueAtTime(27, t + len); deepBy.gain.value = 0.42; shake.gain.value = 0.58; wob.connect(deepBy); deepBy.connect(shake.gain);
    f.type = 'lowpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(420, t); f.frequency.exponentialRampToValueAtTime(2200, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel * 0.35, t + 0.05); g.gain.exponentialRampToValueAtTime(vel, t + len - 0.02); g.gain.linearRampToValueAtTime(0, t + len);
    for (const [m, at] of [[50, -0.3], [50.2, 0.3], [57, 0]]) {
      const n = ctx.createBufferSource(), p = ctx.createStereoPanner();
      n.buffer = bank.wasp; n.loop = true; n.loopEnd = LOOP; n.playbackRate.value = Math.pow(2, (m - 63) / 12); p.pan.value = at;
      n.connect(p); p.connect(shake); n.start(t, 0.3 * (1 + rnd())); n.stop(t + len + 0.02);
    }
    shake.connect(f); f.connect(g); g.connect(free); wob.start(t); wob.stop(t + len + 0.02); wob.onended = () => g.disconnect();
  }
  function heatBall(t: number) {
    // everything else stops first, and the shiver does too, just before it lands. That's what makes the rest of it big
    lid.frequency.cancelScheduledValues(ctx.currentTime); lid.frequency.setTargetAtTime(40, t, 0.018); lid.frequency.setTargetAtTime(18000, t + LANDS + 0.6, 0.4);
    shiver(t, LANDS - 0.12, 1.15);
    slowed(t + LANDS - 0.04, 1.05, 1); // it takes that long to be at its loudest
    hot = t + LANDS + 0.9;
  }
  /** whoever's been seen off  /** whoever's been seen off, one at a time, so a crowd going down together can still be counted */
  function siege(t: number, c: Chord) {
    // who's coming, and which way from: a semitone, high for wasps and low for hornets
    if (call) {
      const o = { pan: call.pan * 0.8 }, late = call.hornets ? 0.5 : 0;
      if (call.hornets) { play('cello', 38, t, 0.95, { ...o, dull: 1300, len: 0.7, rise: 0.08 }); play('cello', 39, t + 0.85, 1, { ...o, dull: 1700, len: 1.5, rise: 0.12 }); }
      if (call.wasps) [77, 76].forEach((m, i) => play('clarinet', m, t + late + i * 0.5, 0.8, { ...o, dull: 2600, len: i ? 0.9 : 0.42, rise: 0.05 }));
      call = null;
    }
    const d = downs.shift();
    if (d) {
      sting(d.kind, t, d.pan * 0.6);
      heard({ by: 'down', at: 0, time: t, vel: 1 });
      if (t > hot) recall(t + 0.12);
    }
    const shut = caught.shift();
    if (shut !== undefined) play('knock', 45, t, 0.6, { pan: shut, dull: 1800 }); // in, and the lid down
  }
  /** a defence, once: going up at midday, or starting on somebody */
  function guard(b: Built, t: number, up: boolean) {
    const c = up ? LIGHT[0] : DARK[mood % 4], o = { pan: b.pan }, v = up ? 0.7 : 0.3;
    if (b.kind === 'guard') for (let k = 0; k < (up ? 1 + b.lvl : 1); k++) play('violins', fit(66 + 3 * b.ring + 4 * k, c.pcs, 66, 84), t + k * 0.12, v, { ...o, dull: up ? undefined : 2200 });
    else if (b.kind === 'patch') for (const [k, late] of (up ? [0, 0.13, 0.36] : [0]).entries()) play('knock', fit(43 + 2 * b.ring, c.pcs, 43, 57), t + late, v * (1 - 0.15 * k), { ...o, dull: 1300 });
    else if (up) for (const k of [0, 1]) play('viola', fit(76 + b.ring, c.pcs, 76, 88), t + k * 0.12, v, { ...o, len: 0.05, rise: 0.001, dull: 3200 });
    heard({ by: `ring${b.ring}`, at: 0, time: t, vel: v });
  }
  function beat(t: number) {
    const at = step % ROUND, c = chordAt(step);
    if (step % 16 === 0) for (const d of [low, high]) { const r = fit(50, [c.root], 45, 56); d.n.playbackRate.setTargetAtTime(Math.pow(2, (r - 50) / 12) * (d === high ? 1.5 : 1), t, 0.12); }
    // the tune you're flying
    const gap = turn > 0.5 && speed > 0.45 ? 1 : speed > 0.62 ? 2 : speed > 0.3 ? 4 : 8, every = late ? Math.max(4, gap) : gap;
    if (!fight && !still && speed > 0.1 && !sipping && step % every === 0) {
      let deg = Math.round(height * 9);
      if (deg === lastDeg) deg += [1, -1, 2, -2][same++ % 4]; else { lastDeg = deg; same = 0; }
      const vel = (weight(at) > 3 ? 0.85 : weight(at) > 1 ? 0.66 : 0.5) * (0.75 + 0.25 * speed), m = midiOf(deg);
      play('piano', at % 8 ? m : fit(m, c.pcs, 60, 86), t, vel * (late ? 0.75 : kept.size > 2 ? 0.72 : 0.9), { pan: pan * 0.7, ...(late && { dull: 2800 }) });
      flown.push({ step, deg, vel });
      if (flown.length > 48) flown = flown.slice(-32);
      heard({ by: 'swarm', at, time: t, vel });
    }
    // drinking: up its chord, on the instrument it's about to be
    if (sipping && step % 2 === 0) {
      const n = sipping.n++, inst = PLAYS[sipping.part], base = { viola: 57, bass: 38, clarinet: 62, cello: 45, box: 76 }[sipping.part];
      const notes: number[] = [];
      for (let m = base; notes.length < 8; m++) if (c.pcs.includes(m % 12)) notes.push(m);
      play(inst, notes[Math.min(7, n)], t, 0.4 + 0.05 * Math.min(7, n), { pan, ...(inst === 'cello' || inst === 'clarinet' ? { len: STEP * 2.2 } : {}) });
    }
    // of an evening they take turns: one while they're flying, and up to 3 once they've settled
    const some = 1 + Math.round(settled * Math.min(2, kept.size - 1) * (1 - nodding)), round = Math.floor(step / ROUND);
    let i = 0;
    for (const [id, k] of kept) {
      if (fight || still || late) k.born++; // nothing's forgotten after the morning
      if (step - k.born >= LIFE) { kept.delete(id); faded.set(id, k); k.bus.gain.setTargetAtTime(0, t, 0.4); continue; }
      if (late) { if ((i++ + round) % kept.size < some && t > pastTill) drift(id, k, at, t, c); }
      else if (!fight) one(id, k, at, t, c);
    }
    if (fight) siege(t, c);
    tick16 = fight ? FAST : late ? STEP * SLOWER : STEP;
    step++;
  }

  return {
    get step() { return step; },
    /** every frame: how the swarm's going. All 0 to 1, but pan, -1 to 1 */
    fly(o: { speed: number; height: number; pan: number; turn: number }, now = ctx.currentTime) {
      ({ speed, height, pan, turn } = o);
      low.g.gain.setTargetAtTime(0.05 + 0.1 * speed, now, 0.15); high.g.gain.setTargetAtTime(0.012 + 0.05 * speed, now, 0.2);
      for (const d of [low, high]) { d.f.frequency.setTargetAtTime(320 + 900 * speed, now, 0.15); d.p.pan.setTargetAtTime(pan * 0.6, now, 0.1); }
    },
    /** sat on a flower and drinking, or not */
    sip(id: string | null, part: Part = 'viola') { if (id === (sipping?.id ?? null)) return; sipping = id ? { id, part, n: 0 } : null; },
    /** drunk from: it keeps how you got there. Again, and it keeps more of it */
    keep(id: string, part: Part, at: number, now = ctx.currentTime) {
      faded.delete(id);
      const old = kept.get(id), level = Math.min(3, (old?.level ?? 0) + 1);
      let bus = old?.bus;
      if (!bus) { bus = ctx.createGain(); bus.connect(master); const s = ctx.createGain(); s.gain.value = WET[PLAYS[part]]; bus.connect(s); s.connect(room); }
      kept.set(id, { part, tones: phraseOf(flown, part, old?.tones, level), born: step, level, pan: at, bus });
      bus.gain.setTargetAtTime(1, now, 0.05);
      flown = [];
      sipping = null;
    },
    /** every frame of a fight. `wasps`, `hornets`: how close the nearest of each has got to the hive, 0 to 1, 0 for none (a giant's a hornet); `fliers`: every one of them; `sting`: how much of the swarm's stinging, 0 for not; `angle`: where it is on its half circle, -1 to 1; `built`: the defences, and which are at it; `still`: it's midday */
    battle(o: { on: boolean; wasps: number; hornets: number; fliers: Flier[]; sting: number; angle: number; still: boolean; built: Built[] }, now = ctx.currentTime) {
      if (o.on !== fight || o.still !== still) for (const k of kept.values()) k.bus.gain.setTargetAtTime(o.on ? 0 : o.still ? 0.5 : 1, now, o.on ? 0.25 : 0.7);
      if (o.on !== fight) { step = Math.ceil(step / 16) * 16; stage = 0; }
      fight = o.on; still = o.still;
      const near = Math.max(o.wasps, o.hornets);
      const w = o.wasps, h = o.hornets;
      crowd(o.on ? o.fliers : [], now);
      calm = Math.max(0, Math.min(1, (0.72 - near) / 0.3)); past.gain.setTargetAtTime(fight ? calm : late ? 1 : 0, now, 0.35); // the end of the fight rings on into the evening
      // a step nearer. They only count down again once they've been pushed well back
      const to = STAGES.filter((x) => near > x).length;
      if (fight && to > stage) {
        mood++;
        const root = fit(40, [DARK[mood % 4].root], 36, 47), v = 0.45 + 0.1 * to;
        if (h && h >= w && now - thudAt > 2.5) { thudAt = now; play('knock', 26, now, v, { dull: 420 }); play('knock', 38, now, v * 0.6, { dull: 900 }); play('cello', root, now, v, { len: 2.4, rise: 0.25, pan: 0.2 }); }
        stage = to;
      } else if (!to || near < STAGES[stage - 1] - 0.12) stage = to;
      // the swarm: one buzz, that goes where they go
      const note = HUNT[Math.round(((Math.max(-1, Math.min(1, o.angle)) + 1) / 2) * 9) + 1], open = o.sting ? 1 : 0;
      swarm.g.gain.setTargetAtTime(fight ? 0.015 + 0.03 * speed + 0.1 * open : 0, now, open ? 0.18 : 0.35);
      swarm.f.frequency.setTargetAtTime(420 + 300 * speed + 750 * open, now, open ? 0.2 : 0.35);
      swarm.n.playbackRate.setTargetAtTime(Math.pow(2, (note - 63) / 12), now, 0.05); swarm.p.pan.setTargetAtTime(o.angle * 0.7, now, 0.08);
      for (const b of o.built) {
        const was = doing.get(b.ring);
        if (still && was?.lvl !== b.lvl) guard(b, now, true);
        else if (fight && b.on && !was?.on) guard(b, now, false);
        doing.set(b.ring, { lvl: b.lvl, on: b.on });
      }
      for (const k of doing.keys()) if (!o.built.some((b) => b.ring === k)) doing.delete(k);
    },
    /** every frame, before `battle`: whether it's evening, how settled the bees are and how many have nodded off, 0 to 1 */
    dusk(on: boolean, rest = 0, asleep = 0, now = ctx.currentTime) {
      settled = rest; nodding = asleep;
      if (on === late) return;
      late = on;
      if (!on) return;
      for (const [id, k] of faded) if (!kept.has(id)) kept.set(id, k);
      faded.clear();
      for (const k of kept.values()) { k.born = step; k.bus.gain.cancelScheduledValues(now); k.bus.gain.setTargetAtTime(1, now, 1.2); }
    },
    /** one of them's down */
    down(kind: Foe, at = 0) { if (downs.length < 4) downs.push({ kind, pan: at }); },
    /** the heat ball's charged: 2 warm notes, low enough not to be a kill */
    ready(now = ctx.currentTime) { play('clarinet', 62, now, 0.9, { len: 0.22, rise: 0.03, dull: 2200 }); play('clarinet', 69, now + 0.2, 1, { len: 0.8, rise: 0.05, dull: 2600 }); },
    /** and it's been set off. It lands `LANDS` later */
    heat(now = ctx.currentTime) { downs = []; heatBall(now); },
    /** which sting to use, and `hear` plays that or the heat ball there and then */
    pick(o: Sting) { stingIs = o; },
    /** whether the morning's tunes come into the fight */
    tunes(on: boolean) { tunes = on; },
    hear(what: 'heat' | 'sting', now = ctx.currentTime) { if (what === 'heat') heatBall(now + 0.02); else { sting('wasp', now + 0.02, -0.4); sting('hornet', now + 0.55, 0.4); } },
    /** a trap's got one */
    trapped(at = 0) { if (caught.length < 4) caught.push(at); },
    /** a wave's on its way, from -1, the left, to 1 */
    wave(from: number, wasps: boolean, hornets: boolean) { call = { pan: from, wasps, hornets }; },
    /** one's got into the hive: a thud, and everything's muffled for a moment */
    inside(now = ctx.currentTime) {
      if (now - inAt < 0.7) return; // a crowd getting in together is one thud
      inAt = now;
      play('knock', 24, now, 1, { dull: 500 }); play('knock', 36, now, 1, { dull: 1500 });
      lid.frequency.cancelScheduledValues(now); lid.frequency.setTargetAtTime(420, now, 0.03); lid.frequency.setTargetAtTime(18000, now + 0.7, 0.5);
    },
    /** the wave's been seen off: the strings breathe out */
    cleared(now = ctx.currentTime) {
      stage = 0;
      if (hot + 0.4 > now) now = hot + 0.4; // not over the heat ball
      for (const [m, v] of [[38, 0.9], [45, 0.8], [54, 0.8]]) play('cello', m, now + 0.15, v, { len: 2.9, rise: 0.4 });
      for (const m of [69, 74]) play('clarinet', m, now + 0.5, 0.7, { len: 2.4, rise: 0.3, pan: m === 69 ? -0.2 : 0.2 });
      pastTill = -9; recall(now + 1.7, true);
    },
    /** for drawing the ring round a flower */
    ring(id: string) { const k = kept.get(id); return k ? { tones: k.tones, left: left(k), level: k.level } : null; },
    get singing() { return [...kept.keys()]; },
    clear(now = ctx.currentTime) { for (const k of kept.values()) k.bus.gain.setTargetAtTime(0, now, 0.15); kept.clear(); faded.clear(); downs = []; caught = []; flown = []; sipping = null; },
    loud(v: number, now = ctx.currentTime, over = 0.08) { for (const g of [master, free]) g.gain.setTargetAtTime(v * 0.8, now, over); },
    /** hand over everything up to a moment from now. Short, so what you do is heard at once */
    tick(now = ctx.currentTime, ahead = 0.09) {
      if (next < 0) next = now + 0.1;
      if (next < now - 0.3) next = now + 0.03; // asleep: don't try to catch up
      while (next < now + ahead) { beat(next); next += tick16; }
    },
  };
}
export type Loops = ReturnType<typeof createLoops>;
