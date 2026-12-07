// Sound, made in the browser: no files to load. The hive's hum is the main
// readout: calm and low when all's well, higher and brighter when the colony
// is upset. A wasp's drone comes from the side it's on. Nothing plays until
// the first tap or key, as browsers require.
export function createSound() {
  let ctx: AudioContext | null = null;
  let master: GainNode;
  let hum: { a: OscillatorNode; b: OscillatorNode; f: BiquadFilterNode; g: GainNode };
  let drone: { o: OscillatorNode; lfo: OscillatorNode; g: GainNode; p: StereoPannerNode };
  let muted = false;
  try { muted = localStorage.getItem('fk-hive2-mute') === '1'; } catch { /* private mode */ }

  const start = () => {
    if (ctx) { if (ctx.state === 'suspended') void ctx.resume(); return; }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.9;
    master.connect(ctx.destination);
    // the hum: two saws a few hertz apart, so it beats like a crowd of wings, through a soft filter
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 520; f.Q.value = 0.8;
    const g = ctx.createGain(); g.gain.value = 0;
    const a = ctx.createOscillator(), b = ctx.createOscillator();
    a.type = b.type = 'sawtooth';
    a.frequency.value = 222; b.frequency.value = 226.5;
    a.connect(f); b.connect(f); f.connect(g); g.connect(master);
    a.start(); b.start();
    hum = { a, b, f, g };
    // the wasp: thinner and higher, with a fast wobble, panned to where it is
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 170;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 23;
    const lg = ctx.createGain(); lg.gain.value = 9;
    lfo.connect(lg); lg.connect(o.frequency);
    const df = ctx.createBiquadFilter(); df.type = 'bandpass'; df.frequency.value = 900; df.Q.value = 0.9;
    const dg = ctx.createGain(); dg.gain.value = 0;
    const p = ctx.createStereoPanner();
    o.connect(df); df.connect(dg); dg.connect(p); p.connect(master);
    o.start(); lfo.start();
    drone = { o, lfo, g: dg, p };
  };

  const glide = (param: AudioParam, v: number, s = 0.25) => { if (ctx) param.setTargetAtTime(v, ctx.currentTime, s); };

  /** near: how close the camera is to the hive, 0 to 1. upset: 0 calm, 1 furious */
  const setHum = (near: number, upset: number) => {
    if (!ctx) return;
    glide(hum.g.gain, 0.012 + near * 0.05);
    glide(hum.a.frequency, 222 + upset * 70, 0.6);
    glide(hum.b.frequency, 226.5 + upset * 74, 0.6);
    glide(hum.f.frequency, 520 + upset * 1100, 0.5);
  };
  /** the nearest wasp: how loud (0 to 1) and where across the screen (-1 left, 1 right) */
  const setDrone = (loud: number, pan: number) => {
    if (!ctx) return;
    glide(drone.g.gain, loud * 0.07, 0.08);
    glide(drone.p.pan, Math.max(-1, Math.min(1, pan)), 0.08);
  };

  const blip = (freq: number, dur: number, type: OscillatorType = 'sine', vol = 0.2, slide = 0) => {
    if (!ctx) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  };
  const noise = (dur: number, vol: number, freq: number) => {
    if (!ctx) return;
    const t = ctx.currentTime, n = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t);
  };

  return {
    start, setHum, setDrone,
    thunk: () => { blip(110, 0.25, 'sine', 0.35, -50); noise(0.12, 0.25, 300); }, // a box set down on its stand
    pop: () => { blip(700, 0.12, 'triangle', 0.25, -400); noise(0.05, 0.2, 2500); }, // the cork
    sting: () => blip(1800 + Math.random() * 500, 0.05, 'square', 0.04, -900),
    down: () => { blip(320, 0.3, 'sawtooth', 0.06, -220); }, // a wasp down
    inside: () => { blip(140, 0.4, 'square', 0.08, 40); }, // one got in
    tick: () => blip(1320, 0.08, 'sine', 0.08), // a good spot, found
    /** a squad leaving the board: more bees, a fuller whoosh */
    send: (n: number, heat: boolean) => { noise(0.12 + n * 0.03, 0.06 + n * 0.02, heat ? 700 : 2200); blip(heat ? 300 : 700 + n * 60, 0.12, 'triangle', 0.05, heat ? -80 : 400); },
    heat: () => { noise(0.9, 0.18, 260); blip(90, 0.9, 'sawtooth', 0.05, 30); }, // a heat ball closing round its target
    puff: () => noise(0.04, 0.04, 3600), // a volley of stings leaving the cloud
    snatch: () => blip(520, 0.25, 'sine', 0.08, -300), // the hornet takes a forager
    hornet: () => { blip(80, 1.2, 'sawtooth', 0.07, 20); noise(0.8, 0.08, 180); }, // the hornet arrives
    chime: () => { blip(660, 0.5, 'sine', 0.12); setTimeout(() => blip(990, 0.7, 'sine', 0.1), 120); },
    get muted() { return muted; },
    toggle: () => {
      muted = !muted;
      try { localStorage.setItem('fk-hive2-mute', muted ? '1' : '0'); } catch { /* private mode */ }
      if (ctx) glide(master.gain, muted ? 0 : 0.9, 0.05);
      return muted;
    },
  };
}
