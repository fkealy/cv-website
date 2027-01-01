// What things sound like when you handle them: paper, wood, tin, string, a pencil, a
// rubber stamp and bob. They're all made in code, like the instruments, so there's
// nothing to load. A sound that goes with your finger (a hinge, a lid, a page) is given
// how far it's got, `rub`, and makes as much noise as you've moved it, so holding still is
// silent and pulling hard is louder. Everything goes through 1 small wooden room.
// It's silent until the browser lets it play, and when the sound's off.

export type Rubbed = 'hinge' | 'tin' | 'card' | 'string' | 'page' | 'knife';
export type Foley = ReturnType<typeof createFoley>;

/** noise, the same every time, and never from the game's dice */
const dice = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** for each thing you drag: how far it goes (0 to 1) between 1 little catch and the next, and what a catch rings like */
const RUBS: Record<Rubbed, { step: number; tones: [hz: number, q: number, gain: number][]; hiss: [hz: number, q: number, gain: number]; long: number }> = {
  hinge: { step: 0.0075, tones: [[415, 26, 4.6], [890, 30, 3.4], [1730, 24, 1.5]], hiss: [700, 0.8, 0.06], long: 0.045 },
  tin: { step: 0.02, tones: [[1240, 14, 0.3], [2650, 18, 0.18]], hiss: [2400, 0.7, 0.2], long: 0.05 },
  card: { step: 0.022, tones: [[310, 3, 0.3]], hiss: [1500, 0.6, 0.26], long: 0.07 },
  page: { step: 0.035, tones: [], hiss: [2900, 0.6, 0.15], long: 0.08 },
  // a blade through dry pine: a dull scrape with a tick in it
  knife: { step: 0.02, tones: [[540, 9, 0.5], [1180, 12, 0.22]], hiss: [2100, 0.8, 0.3], long: 0.075 },
  string: { step: 0.03, tones: [[620, 4, 0.2]], hiss: [3300, 0.9, 0.24], long: 0.045 },
};

export function createFoley(ctx: () => AudioContext | null) {
  let of: AudioContext | null = null, out: GainNode, noise: AudioBuffer, R = dice(7);
  /** the sound's on, and everything it's played through is there */
  const on = () => {
    const c = ctx();
    if (!c || c.state !== 'running') return null;
    if (of !== c) {
      of = c; R = dice(7);
      noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
      const n = noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = R() * 2 - 1;
      // the room: a third of a second, and duller as it goes
      const len = Math.floor(c.sampleRate * 0.34), ir = c.createBuffer(2, len, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); let low = 0; for (let i = 0; i < len; i++) { const p = i / len; low += (R() * 2 - 1 - low) * (0.55 - 0.45 * p); d[i] = low * (1 - p) ** 3.2; } }
      const room = c.createConvolver(), wet = c.createGain(), most = c.createDynamicsCompressor();
      room.buffer = ir; wet.gain.value = 0.32; most.threshold.value = -14; most.ratio.value = 5; most.attack.value = 0.002; most.release.value = 0.12;
      out = c.createGain(); out.gain.value = 1.35;
      out.connect(most); out.connect(room).connect(wet).connect(most); most.connect(c.destination);
    }
    return c;
  };

  // ---- what they're made of ----
  /** a bit of noise through a filter. to: where the filter ends up. swell: how much of it is getting louder */
  const hiss = (c: AudioContext, at: number, long: number, hz: number, q: number, gain: number, more: { to?: number; swell?: number; type?: BiquadFilterType } = {}) => {
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), up = Math.max(0.002, long * (more.swell ?? 0.04));
    s.buffer = noise; f.type = more.type ?? 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(hz, at);
    if (more.to) f.frequency.exponentialRampToValueAtTime(more.to, at + long);
    g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(gain, at + up); g.gain.exponentialRampToValueAtTime(0.0001, at + long);
    s.connect(f).connect(g).connect(out); s.start(at, R() * 1.5, long + 0.05);
  };
  /** something solid being hit: a tone that drops and dies */
  const knock = (c: AudioContext, at: number, hz: number, long: number, gain: number, drop = 0.55, type: OscillatorType = 'sine') => {
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(hz, at); o.frequency.exponentialRampToValueAtTime(Math.max(20, hz * drop), at + long * 0.6);
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(gain, at + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, at + long);
    o.connect(g).connect(out); o.start(at); o.stop(at + long + 0.03);
  };
  /** a few small snaps, for paper creasing and wax letting go */
  const crackle = (c: AudioContext, at: number, long: number, n: number, hz: number, gain: number) => {
    for (let i = 0; i < n; i++) hiss(c, at + R() * long, 0.006 + R() * 0.012, hz * (0.6 + R() * 0.9), 2.5, gain * (0.3 + R() * 0.7));
  };
  const play = (f: (c: AudioContext, t: number) => void) => { const c = on(); if (c) f(c, c.currentTime + 0.005); };

  // ---- the ones that go with your finger ----
  const was = new Map<Rubbed, { p: number; owed: number; at: number }>();
  const rub = (what: Rubbed, p: number) => {
    const o = was.get(what), now = performance.now();
    if (!o || now - o.at > 400) { was.set(what, { p, owed: 0, at: now }); return; }
    const r = RUBS[what], by = Math.abs(p - o.p), quick = Math.min(1, by / Math.max(0.004, (now - o.at) / 1000) / 2.2);
    o.owed += by; o.p = p; o.at = now;
    let n = Math.min(4, Math.floor(o.owed / r.step));
    if (!n) return;
    o.owed %= r.step;
    play((c, t) => {
      for (; n > 0; n--) {
        const at = t + R() * 0.02, loud = 0.35 + quick * 0.65, bend = 0.9 + p * 0.22 + R() * 0.05;
        const s = c.createBufferSource(), e = c.createGain(); s.buffer = noise;
        e.gain.setValueAtTime(loud, at); e.gain.exponentialRampToValueAtTime(0.0001, at + 0.007);
        s.connect(e);
        for (const [hz, q, g] of r.tones) { const f = c.createBiquadFilter(), a = c.createGain(); f.type = 'bandpass'; f.frequency.value = hz * bend; f.Q.value = q; a.gain.value = g * 1.5; e.connect(f).connect(a).connect(out); }
        s.start(at, R() * 1.5, 0.012);
        hiss(c, at, r.long, r.hiss[0] * bend, r.hiss[1], r.hiss[2] * loud, { swell: 0.4 });
      }
    });
  };

  // ---- bees in a box ----
  let bees: { g: GainNode; f: BiquadFilterNode; stop: () => void } | null = null;
  /** how loud they are, 0 to 1. 0 puts them away */
  const hum = (k: number) => {
    const c = on();
    if (!c) return;
    if (!bees) {
      if (k <= 0) return;
      const g = c.createGain(), f = c.createBiquadFilter(), all = [196, 203, 211, 223, 239, 251].map((hz, i) => {
        const o = c.createOscillator(), l = c.createOscillator(), d = c.createGain(), a = c.createGain();
        o.type = 'sawtooth'; o.frequency.value = hz; l.frequency.value = 0.6 + i * 0.37; d.gain.value = 3 + i; a.gain.value = 0.17;
        l.connect(d).connect(o.frequency); o.connect(a).connect(f); o.start(); l.start(); return [o, l];
      }).flat();
      f.type = 'lowpass'; f.frequency.value = 260; f.Q.value = 0.8; g.gain.value = 0.0001; f.connect(g).connect(out);
      bees = { g, f, stop: () => { g.gain.setTargetAtTime(0, c.currentTime, 0.25); all.forEach((o) => o.stop(c.currentTime + 1.6)); } };
    }
    if (k <= 0) { bees.stop(); bees = null; return; }
    // through a lid it's only the bottom of it
    bees.g.gain.setTargetAtTime(0.03 + k * 0.13, c.currentTime, 0.12); bees.f.frequency.setTargetAtTime(260 + k * 900, c.currentTime, 0.12);
  };

  return {
    rub, hum,
    /** three on the door, from the other side of it */
    knock: (loud = 1) => play((c, t) => { for (let i = 0; i < 3; i++) { const at = t + i * 0.21; knock(c, at, 188 - i * 7, 0.17, 0.5 * loud, 0.45); hiss(c, at, 0.045, 900, 0.7, 0.4 * loud); } }),
    /** the iron latch: up, and back down */
    latch: () => play((c, t) => { for (const [at, k] of [[0, 0.8], [0.085, 1]]) { knock(c, t + at, 1480 * k, 0.07, 0.1, 0.92, 'triangle'); knock(c, t + at, 2710 * k, 0.05, 0.05, 0.95); hiss(c, t + at, 0.018, 3000, 1.2, 0.4); knock(c, t + at, 230, 0.06, 0.2); } }),
    /** wood coming to a stop on wood */
    thud: (loud = 1) => play((c, t) => { knock(c, t, 128, 0.2, 0.62 * loud, 0.5); knock(c, t, 290, 0.1, 0.34 * loud, 0.75); hiss(c, t, 0.05, 620, 0.7, 0.4 * loud); }),
    /** a door opened by nobody: all of the creak, over so many seconds */
    creak: (long = 1.1) => play((c, t) => { const n = Math.round(long * 34); for (let i = 0; i < n; i++) { const p = i / n, at = t + (p + (R() - 0.5) * 0.012) * long, k = Math.sin(Math.PI * Math.min(1, p * 1.1)) ** 0.7 * 0.55; if (at < t) continue; for (const [hz, q, g] of RUBS.hinge.tones) hiss(c, at, 0.035, hz * (0.86 + p * 0.3), q, g * k * 1.5); } }),
    /** bee glue letting go of the lid */
    crack: () => play((c, t) => { hiss(c, t, 0.03, 2100, 1.2, 0.8); knock(c, t, 340, 0.07, 0.45, 0.6); crackle(c, t + 0.015, 0.13, 7, 2300, 0.4); }),
    /** the lid's put down out of the way */
    tin: () => play((c, t) => { for (const [hz, g] of [[523, 0.13], [1187, 0.09], [1934, 0.05], [3110, 0.025]]) knock(c, t, hz, 0.34, g, 0.985); hiss(c, t, 0.06, 1500, 0.6, 0.35); knock(c, t, 140, 0.13, 0.35); }),
    /** off the bench, or back on it */
    lift: () => play((c, t) => { hiss(c, t, 0.26, 1500, 0.6, 0.16, { to: 3600, swell: 0.55 }); crackle(c, t, 0.2, 4, 3000, 0.12); }),
    drop: () => play((c, t) => { hiss(c, t, 0.07, 1000, 0.6, 0.42); knock(c, t, 150, 0.1, 0.32); hiss(c, t + 0.02, 0.12, 2800, 0.7, 0.1); }),
    /** a page going over: it swishes, and then it lands. card: the cover, which is stiffer */
    page: (card = false) => play((c, t) => { const k = card ? 0.7 : 1; hiss(c, t, 0.4, 1200 * k, 0.55, 0.19, { to: 4600 * k, swell: 0.6 }); crackle(c, t + 0.02, 0.34, card ? 3 : 9, 3600 * k, 0.12); hiss(c, t + 0.44, 0.09, 1300 * k, 0.6, card ? 0.32 : 0.2); if (card) knock(c, t + 0.44, 170, 0.08, 0.22); }),
    /** 2 strokes of a pencil, the second longer */
    tick: () => play((c, t) => { hiss(c, t, 0.075, 2700, 1.3, 0.42, { to: 2000, swell: 0.3 }); hiss(c, t + 0.095, 0.15, 2100, 1.3, 0.5, { to: 3700, swell: 0.45 }); knock(c, t + 0.095, 210, 0.04, 0.09); }),
    /** and rubbed out again */
    rubOut: () => play((c, t) => { for (let i = 0; i < 4; i++) hiss(c, t + i * 0.062, 0.058, i % 2 ? 900 : 1150, 0.9, 0.3, { swell: 0.5 }); }),
    /** a rubber stamp: off the pad, down, and up */
    stamp: () => play((c, t) => { knock(c, t, 112, 0.17, 0.85, 0.5); hiss(c, t, 0.05, 760, 0.7, 0.75); knock(c, t, 330, 0.07, 0.36, 0.75); hiss(c, t + 0.13, 0.05, 2100, 1.4, 0.13, { swell: 0.5 }); }),
    /** 1 bob put down on the last one. n: which it is, as each is a touch higher */
    bob: (n = 0) => play((c, t) => { const up = 1 + (n % 12) * 0.022; for (const [hz, g, l] of [[2190, 0.2, 0.17], [3420, 0.13, 0.12], [5230, 0.06, 0.08]]) knock(c, t, hz * up, l, g, 0.995); hiss(c, t, 0.014, 4800, 1, 0.45); }),
    /** the knot goes, and the string runs off */
    twang: () => play((c, t) => { knock(c, t, 390, 0.13, 0.2, 0.45, 'triangle'); hiss(c, t, 0.24, 3900, 0.8, 0.26, { to: 1500, swell: 0.2 }); hiss(c, t + 0.22, 0.06, 1300, 0.7, 0.16); }),
    /** brown paper, pulled about */
    rustle: () => play((c, t) => { for (let i = 0; i < 3; i++) hiss(c, t + i * 0.13 + R() * 0.04, 0.2, 1500 + R() * 900, 0.55, 0.2, { swell: 0.5, to: 2900 }); crackle(c, t, 0.46, 20, 2700, 0.26); }),
    /** a pen writing a name, for so many seconds */
    write: (long: number) => play((c, t) => { for (let at = 0; at < long; at += 0.085 + R() * 0.07) hiss(c, t + at, 0.05 + R() * 0.06, 2500 + R() * 1500, 1.5, 0.1 + R() * 0.08, { swell: 0.4 }); }),
    /** the chips blown off, and a hand over it */
    brush: () => play((c, t) => { hiss(c, t, 0.34, 1300, 0.5, 0.24, { to: 3200, swell: 0.35 }); hiss(c, t + 0.4, 0.2, 2600, 0.7, 0.13, { to: 1500, swell: 0.4 }); }),
    /** a pin going into wood */
    pin: () => play((c, t) => { knock(c, t, 560, 0.06, 0.4, 0.75); hiss(c, t, 0.03, 1900, 1, 0.7); }),
    stop: () => { bees?.stop(); bees = null; was.clear(); },
  };
}
