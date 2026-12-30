// The score has to add up: every cell as long as it says, every part with
// something to play, and nobody asked for a note they can't reach.
import { expect, test } from 'bun:test';
import { cellsOf, chordOf, hitsOf, type PartKey, partOf, PARTS, notesOf, ONE, SOUL, STYLES } from '../src/scripts/hive/music/score';
import { existsSync } from 'node:fs';
import { DRUMS, fileOf, isVoice, LOOP, RECORDED, VOICES } from '../src/scripts/hive/music/voices';

const KEYS = Object.keys(PARTS) as PartKey[];
const ALL = Object.values(STYLES).flatMap((s) => KEYS.map((k) => [`${s.name}, ${k}`, s.parts[k]] as const));

test('the score: every cell is full, with no gaps', () => {
  for (const [k, p] of ALL) for (const c of cellsOf(p)) {
    let at = 0;
    for (const n of c.notes) { expect(n.at).toBe(at); at += n.len; }
    if (c.notes.length) expect([k, at]).toEqual([k, c.steps]);
  }
});

test('the score: it opens the way he wrote it', () => {
  const run = cellsOf(PARTS.afternoon);
  expect(run[0].notes.map((n) => n.midi)).toEqual([88, 87, 86, 85, 86, 85, 84, 83]);
  expect(run[4].notes.map((n) => n.midi)).toEqual([76, 75, 74, 73, 72, 77, 76, 75]); // E D# D C# C F E D#
  expect(chordOf('Am').tones).toEqual([57, 60, 64]);
  // the R&B one opens with the same run, in a bar, on its own
  const soul = cellsOf(SOUL.apiary);
  expect(soul[0].bare).toBe(true);
  expect(soul[0].notes.slice(0, 8).map((n) => n.midi)).toEqual(run[0].notes.map((n) => n.midi));
  expect(soul[2].notes.slice(0, 8).map((n) => n.midi)).toEqual(run[4].notes.map((n) => n.midi));
});

test('the score: patterns fit their cells and notes stay in reach', () => {
  for (const [k, p] of ALL) {
    const cells = cellsOf(p);
    for (const s of [...Object.values(p.seats).map((x) => x.pat), ...p.drums.map((d) => d.pat)]) if (s) expect([k, s, cells[0].steps % s.length === 0 || s.length % cells[0].steps === 0]).toEqual([k, s, true]);
    for (const c of cells) for (const h of hitsOf(p, c)) { expect([k, h.midi >= 33]).toEqual([k, true]); expect(h.midi).toBeLessThanOrEqual(103); expect(h.at + h.len).toBeLessThanOrEqual(c.steps); }
  }
});

test('the band: a change is kept, and nonsense is left out', () => {
  const p = partOf('morning', { morning: { bpm: 9999, seats: { lead: { voice: 'accordion', vol: 0.2 }, bass: { voice: 'tuba' as never } } } }, isVoice, 'story');
  expect(p.bpm).toBe(200);
  expect(p.seats.lead).toMatchObject({ voice: 'accordion', vol: 0.2 });
  expect(p.seats.bass!.voice).toBe(PARTS.morning.seats.bass!.voice);
  expect(partOf('morning', {}, isVoice, 'story')).toBe(PARTS.morning);
});

// how far out of tune it is, in cents: which pitch near the right one there's most of
const cents = (a: Float32Array, f: number, sr: number) => {
  const n = Math.min(a.length, Math.floor(0.7 * sr));
  const h = Float64Array.from({ length: n }, (_, i) => a[i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n)));
  let best = -1, at = 0;
  for (let c = -60; c <= 60; c += 2) {
    const w = (2 * Math.PI * f * 2 ** (c / 1200)) / sr;
    let x = 0, y = 0;
    // a turn at a time, not a sine a sample
    const C = Math.cos(w), S = Math.sin(w);
    let co = 1, si = 0;
    for (let i = 0; i < n; i++) { x += h[i] * co; y += h[i] * si; const q = co * C - si * S; si = co * S + si * C; co = q; }
    if (x * x + y * y > best) { best = x * x + y * y; at = c; }
  }
  return at;
};
test('the instruments: in tune, not silent, and the held ones join up with themselves', () => {
  const sr = 44100;
  for (const [k, v] of Object.entries(VOICES)) for (const midi of [48, 60, 72, 84]) {
    const f = 440 * 2 ** ((midi - 69) / 12), a = v.make(f, sr);
    let peak = 0, sum = 0;
    for (const x of a) { peak = Math.max(peak, Math.abs(x)); sum += x * x; }
    expect(Number.isFinite(sum)).toBe(true);
    expect([k, midi, peak > 0.1 && peak < 1.6]).toEqual([k, midi, true]);
    if (Math.abs(cents(a, f, sr)) > 18) throw new Error(`${k} at ${midi} is ${cents(a, f, sr).toFixed(0)} cents out`);
    if (v.kind === 'held') {
      expect(a.length).toBe(Math.floor(LOOP * sr));
      let step = 0;
      for (let i = 1; i < a.length; i++) step = Math.max(step, Math.abs(a[i] - a[i - 1]));
      expect([k, midi, Math.abs(a[0] - a[a.length - 1]) <= step * 1.2]).toEqual([k, midi, true]);
    }
  }
  for (const d of Object.values(DRUMS)) expect(Math.max(...d.make(sr))).toBeGreaterThan(0.1);
}, 30000);

test('the piano: every recorded note is there, and covers what the tune asks for', () => {
  for (let m = RECORDED.from; m <= RECORDED.to; m += 3) for (const l of [0, 1]) expect([fileOf(m, l), existsSync(`${import.meta.dir}/../public${RECORDED.dir}${fileOf(m, l)}`)]).toEqual([fileOf(m, l), true]);
  for (const p of [...Object.values(SOUL), ...Object.values(ONE)]) for (const c of cellsOf(p)) for (const h of hitsOf(p, c)) if (p.seats[h.role]!.voice === 'piano') expect(h.midi >= RECORDED.from - 1 && h.midi <= RECORDED.to + 1).toBe(true);
});

test('one piece: the same speed, players and drums all day, and every way in is a whole bar', () => {
  const same = (p: (typeof ONE)[PartKey]) => [p.bpm, p.swing, p.joined, ...Object.entries(p.seats).map(([r, s]) => r + s.voice), ...p.drums.map((d) => d.voice)];
  for (const p of Object.values(ONE)) {
    expect(same(p)).toEqual(same(ONE.apiary));
    if (p.enter) expect(notesOf(p.enter).reduce((n, x) => n + x.len, 0)).toBe(16);
    expect(p.own || 16 % p.bars!.length === 0).toBe(true);
  }
});
