// Plays the score. It looks a little way ahead and hands the notes to the
// browser with exact times, so a slow frame doesn't trip it up. Each part of
// the day has its own bus: on a change the new part comes in on the next beat
// and the old one fades out under it. Parts that are `joined` are different: it's
// one band that never stops, and a change only moves its layers up and down.
//
// Browsers only allow sound after a touch or a key, so `wake` is called from
// those and nothing is made until then. In the tests there's no sound at all
// and every call here does nothing.
import { type Band, cellsOf, type Cell, hitsOf, loadBand, loadStyle, notesOf, type Part, type PartKey, partOf, type Role, ROLES, roundAt, type StyleKey } from './score';
import { DRUM_ROOT, DRUMS, type DrumKey, fileOf, isVoice, lateOf, level as evenOut, LOOP, RECORDED, VOICES, type VoiceKey } from './voices';
import { createUnstick } from './stuck';

const AHEAD = 0.3, EVERY = 70;
const OPEN = 9500; // the very top taken off, like a room does
const KEY = 'fk-hive-sound';
/** where each of them sits: left to right, and how much of the room you hear on them */
const SEAT: Record<Role | 'drums', [pan: number, room: number]> = { lead: [0.08, 0.28], answer: [-0.35, 0.36], chords: [0.32, 0.24], bass: [-0.06, 0.1], pad: [-0.12, 0.4], drums: [0.18, 0.14] };
/** nobody comes in at the same moment: the bass a hair early, the tune a hair behind it, in seconds */
const LEAN: Record<Role | 'drums', number> = { lead: 0.008, answer: 0.012, chords: 0.004, bass: -0.004, pad: 0, drums: 0 };
/** how far each of them strays from there */
const STRAY: Record<Role | 'drums', number> = { lead: 0.009, answer: 0.014, chords: 0.01, bass: 0.007, pad: 0.02, drums: 0.005 };
const PHRASE = 4; // cells: the tune's written in fours, and it breathes in fours
const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

/** the sounds made so far, for as long as the page is open */
function createShelf(ctx: BaseAudioContext) {
  const kept = new Map<string, AudioBuffer>(), sr = Math.min(44100, ctx.sampleRate);
  const keep = (id: string, make: () => Float32Array) => {
    let b = kept.get(id);
    if (!b) { const a = make(); b = ctx.createBuffer(1, a.length, sr); b.getChannelData(0).set(a); kept.set(id, b); }
    return b;
  };
  const near = (m: number) => Math.round(m / 3) * 3; // one made every 3 semitones
  // the real piano: every note of it or none, so it never changes piano halfway up a run
  let real: Map<number, AudioBuffer[]> | null = null, asked: Promise<void> | null = null;
  const fetchNote = async (m: number, layer: number) => {
    const r = await fetch(RECORDED.dir + fileOf(m, layer));
    if (!r.ok) throw new Error(`${r.status} for a piano note`);
    const raw = await ctx.decodeAudioData(await r.arrayBuffer()), a = raw.getChannelData(0);
    // compressing it puts a sliver of nothing at the front, and how much depends on the browser
    let peak = 0, at = 0;
    for (let i = 0; i < a.length; i++) peak = Math.max(peak, Math.abs(a[i]));
    while (at < a.length && Math.abs(a[at]) < peak * 0.03) at++;
    const from = Math.max(0, at - Math.floor(0.002 * raw.sampleRate)), cut = a.slice(from);
    for (let i = 0, n = Math.min(at - from, cut.length); i < n; i++) cut[i] *= i / n;
    evenOut(cut, 0.16, Math.floor(0.25 * raw.sampleRate));
    const b = ctx.createBuffer(1, cut.length, raw.sampleRate);
    b.getChannelData(0).set(cut);
    return b;
  };
  const recorded = (v: VoiceKey, m: number, vel: number) => {
    if (!real || v !== RECORDED.voice) return null;
    const n = Math.min(RECORDED.to, Math.max(RECORDED.from, near(m)));
    return Math.abs(m - n) > 12 ? null : { buf: real.get(n)![vel > 0.72 ? 1 : 0], rate: Math.pow(2, (m - n) / 12), real: true };
  };
  return {
    /** send for the real piano, if this part has one in it. If it never comes, the made one carries on */
    send(p: Part) {
      if (asked || !Object.values(p.seats).some((s) => s.voice === RECORDED.voice)) return asked ?? Promise.resolve();
      const notes: number[] = [];
      for (let m = RECORDED.from; m <= RECORDED.to; m += 3) notes.push(m);
      return (asked = Promise.all(notes.map(async (m) => [m, await Promise.all(RECORDED.layers.map((_, i) => fetchNote(m, i)))] as const))
        .then((all) => { real = new Map(all); }, () => { asked = null; }));
    },
    get real() { return !!real; },
    // two takes of each struck note, or the same one over and over sounds like a machine
    note: (v: VoiceKey, m: number, take = 0, vel = 0) => recorded(v, m, vel) ?? ({ real: false, buf: keep(`${v}${near(m)}${take ? 'b' : ''}`, () => VOICES[v].make(hz(near(m)), sr)), rate: Math.pow(2, (m - near(m)) / 12) }),
    drum: (d: DrumKey) => keep(d, () => DRUMS[d].make(sr)),
    /** what a part's going to want, one sound at a time, so making them doesn't hold up a frame */
    list(p: Part, cells: Cell[]) {
      const want = new Map<string, () => void>();
      for (const d of p.drums) want.set(d.voice, () => this.drum(d.voice));
      for (const c of cells) for (const h of hitsOf(p, c)) { const v = p.seats[h.role]!.voice, m = near(h.midi); if (recorded(v, m, 0)) continue; for (const take of VOICES[v].kind === 'struck' ? [0, 1] : [0]) { const id = `${v}${m}${take ? 'b' : ''}`; if (!kept.has(id)) want.set(id, () => this.note(v, m, take)); } }
      return [...want.values()];
    },
  };
}
type Shelf = ReturnType<typeof createShelf>;

/** a wooden room: a few early knocks off the walls, then two seconds dying away and getting duller */
function createRoom(ctx: BaseAudioContext) {
  const sr = ctx.sampleRate, n = Math.floor(2.1 * sr), b = ctx.createBuffer(2, n, sr);
  let s = 7;
  for (let c = 0; c < 2; c++) {
    const a = b.getChannelData(c);
    let lp = 0;
    for (let i = 0; i < n; i++) { s = (Math.imul(s, 1664525) + 1013904223) | 0; const u = i / n; lp += (s / 2147483648 - lp) * (0.5 - 0.38 * u); a[i] = lp * Math.pow(1 - u, 3.2) * Math.min(1, i / (0.03 * sr)); }
    for (const [ms, amp] of c ? [[13, 0.3], [23, -0.22], [37, 0.16], [53, -0.1]] : [[11, 0.3], [19, 0.24], [31, -0.17], [47, 0.11]]) a[Math.floor((ms / 1000) * sr)] += amp;
  }
  const v = ctx.createConvolver();
  v.buffer = b;
  return v;
}

function createDesk(ctx: BaseAudioContext) {
  const master = ctx.createGain(), dull = ctx.createBiquadFilter(), comp = ctx.createDynamicsCompressor(), room = createRoom(ctx);
  dull.type = 'lowpass'; dull.frequency.value = OPEN; dull.Q.value = 0.3;
  comp.threshold.value = -14; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.2;
  master.connect(dull); room.connect(master);
  dull.connect(comp); comp.connect(ctx.destination);
  return { master, dull, room };
}
type Desk = ReturnType<typeof createDesk>;

/** one part of the day, playing */
function createRun(ctx: BaseAudioContext, desk: Desk, shelf: Shelf, key: PartKey, part: Part, from: number, clock = () => ctx.currentTime) {
  const bus = ctx.createGain(), wet = ctx.createGain();
  bus.connect(desk.master); wet.connect(desk.room);
  bus.gain.value = wet.gain.value = part.level ?? 1;
  const seat = {} as Record<Role | 'drums', GainNode>;
  for (const r of [...ROLES, 'drums'] as const) {
    const g = ctx.createGain(), p = ctx.createStereoPanner(), s = ctx.createGain();
    p.pan.value = SEAT[r][0]; s.gain.value = SEAT[r][1];
    g.connect(p); p.connect(bus); p.connect(s); s.connect(wet);
    seat[r] = g;
  }
  let cells = cellsOf(part);
  const level = {} as Record<Role | 'drums', number>, joined = !!part.joined;
  // joined, how loud a player is belongs to the player and not the note, so it can change under notes already on their way
  const full = (r: Role | 'drums') => (joined && r !== 'drums' ? part.seats[r]?.vol ?? 0 : 1);
  for (const r of [...ROLES, 'drums'] as const) { level[r] = part.builds?.[r] ?? 1; seat[r].gain.value = level[r] * full(r); }
  const kit = joined ? part.drums.map((d) => { const g = ctx.createGain(); g.gain.value = d.vol; g.connect(seat.drums); return g; }) : [];
  const loud = Object.fromEntries([...ROLES, 'drums' as const].map((r) => [r, level[r] * full(r)])) as Record<Role | 'drums', number>, struck = part.drums.map((d) => d.vol);
  let bars = 0; // since this part came in
  let fresh = true; // and whether that was out of silence
  let i = part.solo ? -1 : 0, t = from, done = false, press = 0;

  // ---- how it's played ----
  // a run of numbers of its own, so a part's never played quite the same way twice
  let r0 = (Math.floor(from * 1000) ^ 0x9e37) | 1;
  const rnd = () => { r0 ^= r0 << 13; r0 ^= r0 >>> 17; r0 ^= r0 << 5; return r0 / 2147483648; }; // -1 to 1
  const near0 = () => (rnd() + rnd()) / 2; // the same, but mostly small
  const feel = part.feel ?? 1;
  const wob = ctx.createOscillator();
  wob.frequency.value = 5.3; wob.start(from);
  let was = -1; // the note the tune was on

  type Shape = { vol: number; soft: number; attack: number; len: number; release: number; hold: boolean; vib: number };
  const play = (buf: AudioBuffer, rate: number, at0: number, to: AudioNode, s: Shape) => {
    const at = Math.max(at0, ctx.currentTime);
    const n = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter(), end = at + Math.max(s.attack, s.len);
    n.buffer = buf; n.playbackRate.value = rate;
    // played softly it's duller, not only quieter, and a held note opens up as it speaks
    const top = 900 + 9000 * Math.pow(1 - s.soft, 1.6);
    f.type = 'lowpass'; f.Q.value = 0.2;
    if (s.hold) { f.frequency.setValueAtTime(top * 0.45, at); f.frequency.setTargetAtTime(top, at, 0.05); } else { f.frequency.setValueAtTime(top * 1.3, at); f.frequency.setTargetAtTime(top * 0.6, at, 0.25); }
    if (s.hold) { n.loop = true; n.loopEnd = LOOP; }
    if (s.attack) { g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(s.vol, at + s.attack); } else g.gain.setValueAtTime(s.vol, at);
    // a long note leans in and settles
    if (s.hold && s.len > 0.6) g.gain.setTargetAtTime(s.vol * 0.78, at + s.attack, s.len * 0.5);
    else g.gain.setValueAtTime(s.vol, end);
    g.gain.setTargetAtTime(0, end, s.release / 3);
    let w: GainNode | null = null;
    if (s.vib) { // not till it's been held a moment
      w = ctx.createGain();
      w.gain.setValueAtTime(0, at + 0.16);
      w.gain.linearRampToValueAtTime(rate * (Math.pow(2, s.vib / 1200) - 1), at + 0.55);
      wob.connect(w); w.connect(n.playbackRate);
    }
    n.connect(f); f.connect(g); g.connect(to);
    // held notes don't all start at the same place in the loop, or a chord would throb
    n.start(at, s.hold ? (0.5 + rnd() / 2) * LOOP * 0.99 : 0);
    n.stop(end + s.release * 2);
    n.onended = () => { g.disconnect(); if (w) { wob.disconnect(w); w.disconnect(); } };
  };
  const cell = (c: Cell, k: number, at: number, step: number) => {
    const sw = part.swing ?? 0;
    // swung: each pair of steps leans on the first, and faster notes are carried along with them
    const when = (s: number) => { const u = s % 2; return at + (s - u + (u <= 1 ? u * (1 + sw) : 1 + sw + (u - 1) * (1 - sw))) * step; };
    // a phrase grows to its third bar and falls away again
    const swell = (s: number) => { const u = ((k % PHRASE) + s / c.steps) / PHRASE; return 1 - feel * 0.26 * (1 - Math.sin(Math.PI * Math.pow(u, 1.25))); };
    const many = new Map<string, number>(), stray = new Map<string, number>();
    for (const h of hitsOf(part, c)) {
      const s = part.seats[h.role]!, v = VOICES[s.voice], held = v.kind === 'held', tune = h.role === 'lead' || (h.role === 'answer' && part.double !== undefined);
      if (!s.vol && !joined) continue;
      // a chord is one hand: it strays together, and rolls from the bottom up
      const id = `${h.role}${h.at}`, nth = many.get(id) ?? 0;
      many.set(id, nth + 1);
      if (!nth) stray.set(id, near0() * STRAY[h.role]);
      if (h.role === 'answer' && !tune && h.at && rnd() > 1 - 0.3 * feel) continue; // not every time
      const roll = held ? 0 : nth * (0.011 + 0.004 * rnd());
      const t = when(h.at) + feel * (LEAN[h.role] + stray.get(id)! + roll);
      let vel = h.vel * swell(h.at) * (1 + feel * 0.16 * near0()), len = h.len * step, attack = v.attack, release = v.release;
      if (tune) {
        vel *= 1 + feel * 0.018 * Math.max(-8, Math.min(8, h.midi - 74 - 12 * (s.oct ?? 0))); // it leans on the high notes
        // slurred in fours: only the first is tongued or bowed, and the last is let go early
        const first = h.at % 4 === 0 || was < 0, last = (h.at + h.len) % 4 === 0;
        if (held && !first) { attack = Math.min(0.05, len * 0.45); vel *= 1 - 0.12 * feel; }
        if (held) { len *= last ? 1 - 0.14 * feel : 1.06; release = Math.max(release, 0.1); }
        if (h.role === 'lead') was = h.midi;
        if (k % PHRASE === PHRASE - 1 && h.at + h.len >= c.steps) { len *= 1 - 0.25 * feel; was = -1; } // and breathe
      } else if (held) len *= 0.97;
      attack = Math.min(attack, h.len * step * 0.6);
      const { buf, rate, real } = shelf.note(s.voice, h.midi, held ? 0 : rnd() > 0 ? 1 : 0, vel);
      play(buf, rate * Math.pow(2, (feel * 5 * near0()) / 1200), t, seat[h.role], {
        vol: vel * (joined ? 1 : s.vol) * v.gain, soft: Math.min(1, Math.max(0, 1.05 - vel * 0.75)) * (real ? 0.35 : 1), attack, len: held ? len : Math.max(len, 0.12), release, hold: held, vib: held && len > 0.32 ? (v.vib ?? 0) * feel : 0,
      });
    }
    if (!c.notes.length) was = -1;
    for (const [n, d] of part.drums.entries()) {
      if ((!d.vol && !joined) || c.bare) continue;
      const buf = shelf.drum(d.voice);
      for (let s = 0; s < c.steps; s++) {
        const x = d.pat[s % d.pat.length];
        if (x !== 'x' && x !== 'X') continue;
        const vel = (x === 'X' ? 1 : 0.6) * swell(s) * (1 + feel * 0.3 * near0()), rate = DRUMS[d.voice].tuned ? Math.pow(2, (c.chord.root - DRUM_ROOT) / 12) : 1 + feel * 0.05 * near0();
        play(buf, rate, when(s) + feel * (near0() * STRAY.drums + lateOf(d.voice)), kit[n] ?? seat.drums, { vol: (joined ? 1 : d.vol) * vel, soft: Math.max(0, 0.7 - vel * 0.7), attack: 0, len: buf.duration / rate, release: 0.05, hold: false, vib: 0 });
      }
    }
  };
  const step = () => 60 / (part.bpm * (1 + (part.builds && !joined ? press * 0.12 : 0))) / 4;
  // the next bar of the groove: the chords go round whatever happens, and the tune is this part's
  const bar = (): Cell => {
    const n = cells.length, at = part.own ? bars : i;
    const notes = !bars && part.enter ? notesOf(part.enter) : part.own && bars >= n ? [] : cells[((at % n) + n) % n].notes;
    return { steps: 16, notes, chord: roundAt(i), bare: fresh && !bars && part.solo };
  };
  return {
    get key() { return key; },
    joined,
    /** the same band, on to another part of the day. What's leaving goes now, and what's coming waits for the bar */
    become(k: PartKey, p: Part, again = false) {
      key = k; part = p; cells = cellsOf(p); fresh = false; bars = again ? 1 : 0;
      const now = clock(), move = (g: GainNode, was: number, v: number) => { g.gain.cancelScheduledValues(now); if (v > was && !again) g.gain.setTargetAtTime(v, Math.max(now, t - 0.03), 0.06); else g.gain.setTargetAtTime(v, now, 0.5); };
      for (const r of [...ROLES, 'drums'] as const) {
        const was = loud[r] ?? 0;
        level[r] = p.builds ? p.builds[r] === undefined ? 1 : p.builds[r]! + (1 - p.builds[r]!) * press : 1;
        move(seat[r], was, (loud[r] = level[r] * full(r)));
      }
      p.drums.forEach((d, n) => { move(kit[n], struck[n], d.vol); struck[n] = d.vol; });
    },
    /** hand over everything up to a time. Cells are short, so the tempo can move between them */
    fill(until: number) {
      while (!done && t < until) {
        // the last bar of a phrase takes its time, and the one after picks up again. Not in a fight
        const c = joined ? bar() : cells[i], k = (i + PHRASE) % PHRASE, give = joined ? 0.15 : part.builds ? 0.35 : 1;
        const s = step() * (1 + feel * give * ([0.012, -0.022, -0.012, 0.045][k] + 0.008 * near0()));
        cell(c, c.bare && joined ? 1 : k, t, s);
        t += c.steps * s;
        if (joined) { i++; bars++; continue; }
        if (++i >= cells.length) { if (part.once) done = true; i = 0; }
      }
    },
    /** the page was asleep, so don't try to catch up */
    skipTo(now: number) { if (t < now) t = now + 0.05; },
    set(r: Role | 'drums', v: number) {
      if (Math.abs(v - level[r]) < 0.03) return;
      level[r] = v; loud[r] = v * full(r);
      if (joined) seat[r].gain.cancelScheduledValues(clock());
      seat[r].gain.setTargetAtTime(loud[r], clock(), 0.45);
    },
    press(k: number) {
      press = k;
      for (const [r, low] of Object.entries(part.builds ?? {})) this.set(r as Role | 'drums', low! + (1 - low!) * k);
    },
    /** the start of the beat after `now` */
    beat(now: number) { const b = step() * 4; return Math.max(now + 0.06, t - Math.floor((t - now - 0.06) / b) * b); },
    end(at: number, fade: number) {
      bus.gain.setTargetAtTime(0, at, fade / 3); wet.gain.setTargetAtTime(0, at, fade / 3);
      setTimeout(() => { wob.stop(); bus.disconnect(); wet.disconnect(); }, (at - ctx.currentTime + fade * 2.5) * 1000);
    },
  };
}

export function createMusic(o: { band?: () => Band; style?: () => StyleKey } = {}) {
  const style = o.style ?? loadStyle, band = o.band ?? (() => loadBand(style()));
  let off = false;
  try { off = localStorage.getItem(KEY) === 'off'; } catch { /* private mode */ }
  let ctx: AudioContext | null = null, desk: Desk, shelf: Shelf;
  let want: PartKey | null = null, run: ReturnType<typeof createRun> | null = null, hush = false, flying = 1, press = 0;
  let timer = 0, making = 0;
  const unstick = createUnstick();
  const VOL = 0.9;

  const tick = () => {
    if (!ctx || ctx.state !== 'running' || off) return;
    run?.skipTo(ctx.currentTime);
    run?.fill(ctx.currentTime + AHEAD);
  };
  // in the pieces that are all one, the piano goes altogether while you drink
  const flown = (r: { joined: boolean }) => (r.joined ? Math.max(0, (flying - 0.3) / 0.7) : flying);
  const change = (again = false) => {
    if (!ctx || off || (!again && (run?.key ?? null) === want)) return;
    const key = want;
    clearTimeout(making);
    const p = key && partOf(key, band(), isVoice, style());
    const jobs = p ? shelf.list(p, cellsOf(p)) : [];
    // it opens with the piano on its own, so the first time, give the real one a moment to arrive
    let hold = !run;
    if (p) void Promise.race([shelf.send(p), new Promise((ok) => setTimeout(ok, 1500))]).then(() => { hold = false; });
    const go = () => {
      // its sounds first, a few milliseconds at a time, then it comes in
      for (const t0 = performance.now(); jobs.length && performance.now() - t0 < 5;) jobs.shift()!();
      if (jobs.length || (p && hold)) { making = window.setTimeout(go, 12); return; }
      if (run?.joined && p?.joined) {
        run.become(key!, p, again);
        if (key === 'morning' || key === 'evening') run.set('lead', flown(run));
        return;
      }
      const now = ctx!.currentTime, at = run ? run.beat(now) : now + 0.08;
      run?.end(at, key === 'fallen' ? 0.5 : 1.6);
      run = key && p ? createRun(ctx!, desk, shelf, key, p, at) : null;
      run?.press(press);
      if (run && (key === 'morning' || key === 'evening')) run.set('lead', flown(run));
      tick();
    };
    go();
  };
  const sleepy = () => { if (!ctx) return; if (off || document.hidden) void ctx.suspend(); else void ctx.resume(); };
  const quiet = () => {
    if (!ctx) return;
    desk.master.gain.setTargetAtTime(hush ? VOL * 0.45 : VOL, ctx.currentTime, 0.12);
    desk.dull.frequency.setTargetAtTime(hush ? 700 : OPEN, ctx.currentTime, 0.12);
  };

  return {
    /** goes up if this file ever needs a new address: Cloudflare once kept the home page under the old one */
    address: 2,
    get on() { return !off; },
    /** whether the recorded piano has arrived */
    get piano() { return !!ctx && shelf.real; },
    /** what's playing now */
    get playing() { return ctx?.state === 'running' && !off ? run?.key ?? null : null; },
    /** from a touch or a key: the first one starts it */
    wake() {
      if (off) return;
      if (!ctx) {
        if (typeof AudioContext === 'undefined') return;
        ctx = new AudioContext({ latencyHint: 'playback' });
        desk = createDesk(ctx); shelf = createShelf(ctx);
        quiet();
        timer = window.setInterval(tick, EVERY);
        document.addEventListener('visibilitychange', sleepy);
        change();
      }
      if (ctx.state !== 'running' && !document.hidden) void ctx.resume();
      const c = ctx;
      unstick.free(c, () => ctx === c && !off && !document.hidden);
    },
    toggle() {
      off = !off;
      try { localStorage.setItem(KEY, off ? 'off' : 'on'); } catch { /* private mode */ }
      if (off) sleepy(); else { this.wake(); sleepy(); change(); }
      return !off;
    },
    /** which part of the day it is. Safe to call every frame */
    part(k: PartKey | null) { unstick.look(ctx); if (k !== want) { want = k; change(); } },
    /** start the part again, with whatever's been changed in the band */
    again() {
      if (run?.joined && want && partOf(want, band(), isVoice, style()).joined) { change(true); return; }
      if (run) { run.end(ctx!.currentTime, 0.25); run = null; }
      change();
    },
    /** paused: quieter, as if from another room */
    hush(v: boolean) { if (v !== hush) { hush = v; quiet(); } },
    /** the tune is the swarm: 0 sat on a flower, 1 at full speed. asleep: how much of it is, and there's less of the tune for it */
    fly(k: number, asleep = 0) { flying = (0.3 + 0.7 * Math.min(1, Math.max(0, k))) * (1 - 0.75 * asleep); if (run?.key === 'morning' || run?.key === 'evening') run.set('lead', flown(run)); },
    /** how badly the afternoon's going, 0 to 1 */
    press(k: number) { press = Math.min(1, Math.max(0, k)); run?.press(press); },
    stop() { clearInterval(timer); clearTimeout(making); document.removeEventListener('visibilitychange', sleepy); void ctx?.close(); ctx = null; run = null; want = null; },
  };
}

/** a part played straight into a file's worth of samples, for listening to away from the game and for checking levels */
export async function renderPart(key: PartKey, secs: number, o: { band?: Band; press?: number; style?: StyleKey } = {}) {
  const ctx = new OfflineAudioContext(2, Math.ceil(secs * 44100), 44100);
  const part = partOf(key, o.band ?? {}, isVoice, o.style), shelf = createShelf(ctx);
  await shelf.send(part);
  const run = createRun(ctx, createDesk(ctx), shelf, key, part, 0.05);
  if (o.press) run.press(o.press);
  run.fill(secs);
  return ctx.startRendering();
}

/** a stretch of play with its changes in it, the way the game would ask for them: for judging the joins. Only for parts that are `joined` */
export async function renderDay(steps: { at: number; key?: PartKey; fly?: number; press?: number }[], secs: number, style: StyleKey = 'one') {
  const ctx = new OfflineAudioContext(2, Math.ceil(secs * 44100), 44100), shelf = createShelf(ctx), get = (k: PartKey) => partOf(k, {}, isVoice, style);
  let now = 0;
  const first = get(steps[0].key!);
  await shelf.send(first);
  const run = createRun(ctx, createDesk(ctx), shelf, steps[0].key!, first, 0.05, () => now);
  const left = steps.slice(1);
  for (; now < secs; now += EVERY / 1000) {
    while (left.length && left[0].at <= now) {
      const s = left.shift()!;
      if (s.key) run.become(s.key, get(s.key));
      if (s.press !== undefined) run.press(s.press);
      if (s.fly !== undefined) run.set('lead', s.fly);
    }
    run.fill(now + AHEAD);
  }
  return ctx.startRendering();
}
