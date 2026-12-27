// What the band sounds like. Only the piano is recorded (RECORDED, and until it's
// loaded there's one made here to stand in). The rest is worked out in code the
// first time it's wanted, kept, and played back a semitone either way.
// That way a phone plays a finished sound for each note, not a stack of
// oscillators. No Math.random in here: the game's tests own that.
export type Voice = {
  name: string;
  /** rings and dies away, or lasts as long as it's held */
  kind: 'struck' | 'held';
  attack: number;
  release: number;
  /** how much vibrato the player puts on a long note, in cents */
  vib?: number;
  /** evens them out, so swapping one for another keeps the balance */
  gain: number;
  make: (f: number, sr: number) => Float32Array;
};
const TAU = Math.PI * 2;
let s0 = 1;
const noise = () => { s0 = (Math.imul(s0, 1664525) + 1013904223) | 0; return s0 / 2147483648; };

/** every sound comes out at the same level, and none of them so sharp it clips */
export const level = (a: Float32Array, to: number, over = a.length) => {
  let sum = 0;
  const n = Math.min(over, a.length);
  for (let i = 0; i < n; i++) sum += a[i] * a[i];
  let peak = 0;
  for (let i = 0; i < a.length; i++) peak = Math.max(peak, Math.abs(a[i]));
  const k = Math.min(to / (Math.sqrt(sum / n) || 1), 0.9 / (peak || 1));
  for (let i = 0; i < a.length; i++) a[i] *= k;
  return a;
};

// ---- struck: a few pure tones, each dying at its own rate ----
type Mode = [ratio: number, amp: number, secs: number];
const bars = (modes: Mode[], len: number, knock = 0) => (f: number, sr: number) => {
  const n = Math.floor(len * sr), a = new Float32Array(n);
  for (const [r, amp, secs] of modes) {
    const w = (TAU * f * r) / sr;
    if (w > 2.8) continue;
    // a tone turned round a step at a time: far cheaper than a sine a sample
    const c = Math.cos(w), s = Math.sin(w), d = Math.exp(-1 / ((secs * sr) / 3));
    let x = 0, y = amp;
    for (let i = 0; i < n; i++) { a[i] += x; const nx = (x * c + y * s) * d; y = (y * c - x * s) * d; x = nx; }
  }
  if (knock) { let lp = 0; for (let i = 0; i < 0.02 * sr; i++) { lp += (noise() - lp) * 0.25; a[i] += lp * knock * (1 - i / (0.02 * sr)); } }
  for (let i = 0; i < 0.05 * sr; i++) a[n - 1 - i] *= i / (0.05 * sr);
  return level(a, 0.16, Math.floor(0.25 * sr));
};
// ---- plucked: a burst of noise going round a string, losing its top each time ----
const pluck = (secs: number, bright: number) => (f: number, sr: number) => {
  const n = Math.floor(secs * 1.25 * sr), a = new Float32Array(n);
  const damp = 0.5, P = sr / f - damp, N = Math.floor(P), frac = P - N; // the averaging below is half a sample late
  const buf = new Float32Array(N + 1);
  let lp = 0, mean = 0;
  for (let k = 0; k < 6; k++) noise();
  for (let i = 0; i <= N; i++) { lp += (noise() - lp) * bright; buf[i] = lp; mean += lp; }
  mean /= N + 1;
  for (let i = 0; i <= N; i++) buf[i] -= mean;
  const keep = Math.pow(0.001, 1 / (secs * f));
  let p = 0, prev = 0;
  for (let i = 0; i < n; i++) {
    const q = (p + 1) % (N + 1), v = buf[q] * (1 - frac) + buf[p] * frac; // N and a bit samples ago
    a[i] = v;
    buf[p] = keep * 0.5 * (v + prev);
    prev = v;
    p = q;
  }
  // the box it's strung on: a little of the string's own low end back again, and no click at the front
  let b1 = 0, b2 = 0;
  for (let i = 0; i < n; i++) { b1 += (a[i] - b1) * 0.05; b2 += (b1 - b2) * 0.05; a[i] = (a[i] * 0.75 + b2 * 0.9) * Math.min(1, i / (0.0025 * sr)); }
  for (let i = 0; i < 0.05 * sr; i++) a[n - 1 - i] *= i / (0.05 * sr);
  return level(a, 0.16, Math.floor(0.25 * sr));
};

// ---- held: one turn of the wave, read round and round. Everything in it comes
// back to where it started after LOOP seconds, so it can go on for ever ----
export const LOOP = 1.5;
type Reed = {
  /** how strong the nth harmonic is, and what the body does at that pitch */
  harm: (n: number) => number;
  body?: (hz: number) => number;
  /** vibrato in cents, and turns of it a loop */
  vib?: number; turns?: number;
  /** more than one of them, this many cents apart */
  crowd?: number; apart?: number;
  /** breath, and a flutter in how loud it is: [how much, times a loop] */
  air?: number; flutter?: [number, number];
};
const held = (r: Reed) => (f: number, sr: number) => {
  const n = Math.floor(LOOP * sr), a = new Float32Array(n), T = 2048, table = new Float32Array(T + 1);
  const top = Math.min(48, Math.floor((sr * 0.42) / f));
  for (let h = 1; h <= top; h++) {
    const amp = r.harm(h) * (r.body?.(f * h) ?? 1);
    if (amp < 0.0005) continue;
    const ph = h * h * 0.7; // spread out, so the peaks don't pile up
    for (let i = 0; i < T; i++) table[i] += amp * Math.sin((TAU * h * i) / T + ph);
  }
  table[T] = table[0];
  const crowd = r.crowd ?? 1, turns = r.turns ?? 8;
  for (let c = 0; c < crowd; c++) {
    const cents = crowd > 1 ? (c / (crowd - 1) - 0.5) * 2 * (r.apart ?? 8) : 0;
    const k = Math.round(f * Math.pow(2, cents / 1200) * LOOP); // whole turns only
    const t = turns + (c % 3) - (crowd > 1 ? 1 : 0);
    const dep = (f * (Math.pow(2, (r.vib ?? 0) / 1200) - 1) * LOOP) / (TAU * t);
    for (let i = 0; i < n; i++) {
      const u = i / n;
      let x = (k * u + dep * Math.sin(TAU * (t * u + c * 0.37)) + c * 0.31 + 8) * T;
      x -= Math.floor(x / T) * T;
      const j = x | 0;
      a[i] += table[j] + (table[j + 1] - table[j]) * (x - j);
    }
  }
  if (r.flutter) for (let i = 0; i < n; i++) a[i] *= 1 - r.flutter[0] * (0.5 + 0.5 * Math.cos((TAU * r.flutter[1] * i) / n));
  // nobody holds a note at quite the same strength
  const d1 = noise() * 3, d2 = noise() * 3;
  for (let i = 0; i < n; i++) { const u = (TAU * i) / n; a[i] *= 1 + 0.07 * Math.sin(u + d1) + 0.05 * Math.sin(3 * u + d2); }
  level(a, 0.16);
  if (r.air) {
    // breath that joins up with itself: the end fades into what came before the start
    const m = Math.floor(0.1 * sr), b = new Float32Array(n + m);
    let lp = 0, lp2 = 0;
    for (let i = 0; i < n + m; i++) { lp += (noise() - lp) * 0.35; lp2 += (lp - lp2) * 0.04; b[i] = lp - lp2; }
    for (let i = 0; i < n; i++) a[i] += r.air * (i < m ? b[i] * (i / m) + b[n + i] * (1 - i / m) : b[i]);
  }
  return a;
};
const hump = (hz: number, at: number, wide: number, up: number) => up * Math.exp(-(((hz - at) / wide) ** 2));
const wood = (hz: number) => 0.35 + hump(hz, 300, 160, 0.8) + hump(hz, 700, 300, 0.7) + hump(hz, 2600, 900, 0.6);

// ---- the piano: 2 or 3 strings to a note, very slightly apart, each harmonic a
// touch sharp and dying at its own rate, hit by a felt hammer an eighth of the way along ----
const piano = (f: number, sr: number) => {
  const modes: Mode[] = [], stiff = 0.0004 * Math.pow(f / 262, 1.4), long = Math.min(6, 4.4 * Math.pow(262 / f, 0.45));
  for (let n = 1; n <= 22 && f * n < sr * 0.42; n++) {
    const r = (n * Math.sqrt(1 + stiff * n * n)) / Math.sqrt(1 + stiff);
    const amp = (Math.abs(Math.sin((n * Math.PI) / 8.3)) + 0.08) * Math.exp(-(f * n) / 2300) / Math.pow(n, 0.5), secs = long / (1 + 0.32 * (n - 1));
    // it falls quickly at first, then hangs on: that's most of what says piano
    modes.push([r * 1.0002, amp * 0.65, secs * 0.4], [r * 0.99985, amp * 0.35, secs], [r * 1.0006, amp * 0.22, secs * 0.8]);
  }
  const a = bars(modes, Math.min(3.2, long), 0.55)(f, sr);
  for (let i = 0; i < 0.0015 * sr; i++) a[i] *= i / (0.0015 * sr);
  return a;
};
// a finger on a flatwound string: round, with the click taken off
const finger = (f: number, sr: number) => {
  const a = bars([[1, 1, 1.9], [2, 0.42, 1.1], [3, 0.16, 0.6], [4, 0.07, 0.35], [5, 0.03, 0.2]], 1.8, 0.4)(f, sr);
  for (let i = 0; i < 0.006 * sr; i++) a[i] *= i / (0.006 * sr);
  return a;
};

const V = <T extends Record<string, Voice>>(v: T): { [K in keyof T]: Voice } => v;
export const VOICES = V({
  piano: { name: 'Piano', kind: 'struck', attack: 0, release: 0.22, gain: 1.05, make: piano },
  epiano: { name: 'Electric piano', kind: 'struck', attack: 0, release: 0.2, gain: 0.95, make: bars([[1, 1, 2.8], [1.0012, 0.35, 2.4], [2, 0.3, 1.3], [3, 0.1, 0.7], [7.1, 0.09, 0.16], [14.3, 0.03, 0.07]], 2.8, 0.12) },
  bass: { name: 'Round bass', kind: 'struck', attack: 0, release: 0.12, gain: 1.15, make: finger },
  musicbox: { name: 'Music box', kind: 'struck', attack: 0, release: 0.5, gain: 0.8, make: bars([[1, 1, 2.2], [2.01, 0.28, 1.1], [5.4, 0.2, 0.35], [8.9, 0.08, 0.12]], 2.4) },
  glockenspiel: { name: 'Glockenspiel', kind: 'struck', attack: 0, release: 0.5, gain: 0.7, make: bars([[1, 1, 1.6], [2.76, 0.45, 0.8], [5.4, 0.22, 0.4]], 1.8) },
  kalimba: { name: 'Kalimba', kind: 'struck', attack: 0, release: 0.35, gain: 1, make: bars([[1, 1, 1.3], [2, 0.12, 0.5], [6.2, 0.16, 0.12], [9.1, 0.05, 0.06]], 1.5, 0.35) },
  marimba: { name: 'Marimba', kind: 'struck', attack: 0, release: 0.25, gain: 1.05, make: bars([[1, 1, 0.75], [3.98, 0.3, 0.2], [9.8, 0.08, 0.06]], 0.95, 0.5) },
  pizzicato: { name: 'Pizzicato strings', kind: 'struck', attack: 0, release: 0.15, gain: 1, make: pluck(0.75, 0.3) },
  harp: { name: 'Harp', kind: 'struck', attack: 0, release: 0.6, gain: 0.95, make: pluck(2.6, 0.22) },
  mandolin: { name: 'Mandolin', kind: 'struck', attack: 0, release: 0.2, gain: 0.8, make: pluck(1.3, 0.85) },
  flute: { name: 'Flute', kind: 'held', vib: 13, attack: 0.045, release: 0.09, gain: 0.95, make: held({ harm: (n) => [0, 1, 0.34, 0.14, 0.05, 0.02][n] ?? 0, vib: 3, turns: 7, air: 0.09 }) },
  clarinet: { name: 'Clarinet', kind: 'held', vib: 5, attack: 0.03, release: 0.07, gain: 0.85, make: held({ harm: (n) => (n % 2 ? 1 / Math.pow(n, 1.35) : 0.05 / n), vib: 2, air: 0.035 }) },
  fiddle: { name: 'Fiddle', kind: 'held', vib: 17, attack: 0.035, release: 0.08, gain: 0.7, make: held({ harm: (n) => 1 / Math.pow(n, 1.15), body: wood, vib: 4, turns: 7, air: 0.03 }) },
  cello: { name: 'Cello', kind: 'held', vib: 14, attack: 0.07, release: 0.16, gain: 0.9, make: held({ harm: (n) => 1 / Math.pow(n, 1.35), body: wood, vib: 4, turns: 7, air: 0.03 }) },
  strings: { name: 'Strings', kind: 'held', attack: 0.09, release: 0.4, gain: 0.75, make: held({ harm: (n) => 1 / Math.pow(n, 1.4), body: wood, vib: 8, crowd: 4, apart: 9 }) },
  tremolo: { name: 'Tremolo strings', kind: 'held', attack: 0.12, release: 0.3, gain: 0.75, make: held({ harm: (n) => 1 / Math.pow(n, 1.25), body: wood, vib: 6, crowd: 3, apart: 10, flutter: [0.75, 18] }) },
  accordion: { name: 'Accordion', kind: 'held', attack: 0.05, release: 0.1, gain: 0.62, make: held({ harm: (n) => 0.9 / Math.pow(n, 1.05), body: (hz) => 0.4 + hump(hz, 900, 700, 0.8), crowd: 2, apart: 7 }) },
  hum: { name: 'Bees humming', kind: 'held', attack: 0.5, release: 0.9, gain: 0.85, make: held({ harm: (n) => 1 / Math.pow(n, 1.7), body: (hz) => 0.3 + hump(hz, 260, 180, 1), vib: 14, turns: 6, crowd: 5, apart: 14, flutter: [0.18, 21] }) },
  bees: { name: 'Bees buzzing', kind: 'held', attack: 0.02, release: 0.06, gain: 0.7, make: held({ harm: (n) => 1 / Math.pow(n, 0.9), body: (hz) => 0.25 + hump(hz, 500, 350, 1) + hump(hz, 1700, 600, 0.45), vib: 18, turns: 11, crowd: 3, apart: 11, flutter: [0.35, 36] }) },
});
export type VoiceKey = keyof typeof VOICES;

/** a real grand: Salamander Grand Piano by Alexander Holm, CC BY 3.0 (see CREDITS.txt beside the files).
 * Every third semitone from `from` to `to`, each played softly and at medium strength */
export const RECORDED = { voice: 'piano' as VoiceKey, dir: '/assets/hive/piano/', from: 51, to: 93, layers: ['soft', 'mid'] as const };
const NAMES: Record<number, string> = { 0: 'c', 3: 'ds', 6: 'fs', 9: 'a' };
export const fileOf = (m: number, layer: number) => `${NAMES[m % 12]}${Math.floor(m / 12) - 1}-${RECORDED.layers[layer]}.m4a`;
export const isVoice = (k: string): k is VoiceKey => Object.hasOwn(VOICES, k);

// ---- drums ----
const hiss = (secs: number, hi: number, attack = 0.002) => (sr: number) => {
  const n = Math.floor(secs * sr), a = new Float32Array(n);
  let lp = 0;
  for (let i = 0; i < n; i++) { const x = noise(); lp += (x - lp) * hi; a[i] = (x - lp) * Math.min(1, i / (attack * sr)) * Math.pow(1 - i / n, 3); }
  return level(a, 0.16);
};
const skin = (hz: number, drop: number, secs: number, slap: number) => (sr: number) => {
  const n = Math.floor(secs * sr), a = new Float32Array(n);
  let ph = 0, lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    ph += (hz * (1 + drop * Math.exp(-t * 28))) / sr;
    lp += (noise() - lp) * 0.2;
    a[i] = (Math.sin(TAU * ph) + 0.35 * Math.sin(TAU * ph * 1.5) * Math.exp(-t * 9)) * Math.exp((-t * 5) / secs) + lp * slap * Math.exp(-t * 60);
  }
  for (let i = 0; i < 0.02 * sr; i++) a[n - 1 - i] *= i / (0.02 * sr);
  return level(a, 0.16);
};
export const DRUMS = {
  kick: { name: 'Soft kick', tuned: false, make: skin(52, 1.1, 0.3, 0.35) },
  rim: { name: 'Rim and brush', tuned: false, late: 0.014, make: (sr: number) => { const a = bars([[1, 1, 0.06], [1.7, 0.6, 0.05], [3.1, 0.3, 0.03]], 0.22, 0.5)(430, sr), b = hiss(0.22, 0.35, 0.004)(sr); return level(a.map((x, i) => x * 0.7 + (b[i] ?? 0) * 0.6), 0.16); } },
  hat: { name: 'Hi-hat', tuned: false, late: 0.004, make: hiss(0.06, 0.9, 0.001) },
  shaker: { name: 'Shaker', tuned: false, make: hiss(0.09, 0.55, 0.018) },
  woodblock: { name: 'Woodblock', tuned: false, make: (sr: number) => bars([[1, 1, 0.09], [1.52, 0.5, 0.06], [2.6, 0.2, 0.03]], 0.14, 0.2)(880, sr) },
  tambourine: { name: 'Tambourine', tuned: false, make: hiss(0.2, 0.8, 0.003) },
  drum: { name: 'Hand drum', tuned: false, make: skin(92, 0.5, 0.4, 0.6) },
  /** made at a low A, and played at the root of the chord */
  timpani: { name: 'Timpani', tuned: true, make: skin(110, 0.06, 1.1, 0.35) },
};
export type DrumKey = keyof typeof DRUMS;
/** how far behind the beat a drum sits, in seconds: the backbeat's what makes it easy */
export const lateOf = (d: DrumKey) => { const x = DRUMS[d]; return 'late' in x ? x.late : 0; };
export const DRUM_ROOT = 45;
