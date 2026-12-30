// The music: Rimsky-Korsakov's Flight of the Bumblebee (1900, long out of
// copyright), slowed down and arranged for each part of the day. This file is
// only notes and numbers. voices.ts is what the instruments sound like, and
// player.ts plays it.
//
// The notes are his, checked against the flute edition at flutetunes.com: the
// opening run down (R), the tune (A, and D, which is A up a fourth) and the
// middle (B). The chords underneath are ours.
//
// It's written 4 ways: `run` is his semiquavers, `slow` keeps the bones of it
// (the long notes, with the chromatic steps as pickups) for a lullaby, `waltz`
// puts the same bones in 3, and `soul` lays it over a slow groove, a bar to a
// cell, with the fast runs (F, and G up a fourth) at about his own speed.
//
// There are 3 whole arrangements to choose from, in STYLES: storybook (PARTS),
// easy R&B (SOUL) and one piece (ONE). In the first 2 every part of the day is a
// piece of its own. ONE is a single groove that never stops: the same speed,
// chords and 4 players all day, and a part only says how much of each there is
// and what the piano does over it.
//
// To change a part's instruments, try them at /lab/hive-music, press Copy and
// put what it gives you into the arrangement here.
import type { DrumKey, VoiceKey } from './voices';

export type PartKey = 'apiary' | 'morning' | 'midday' | 'afternoon' | 'evening' | 'night' | 'harvest' | 'fallen';
export const ROLES = ['lead', 'answer', 'chords', 'bass', 'pad'] as const;
export type Role = (typeof ROLES)[number];
export type Meter = 'run' | 'slow' | 'waltz' | 'soul';
type Section = 'R' | 'A' | 'D' | 'B' | 'F' | 'G' | 'Z' | '_';

/** one instrument's job: who plays it, how loud (0 to 1), octaves up or down, the pattern, and the longest it holds a note, in steps */
export type Seat = { voice: VoiceKey; vol: number; oct?: number; pat?: string; hold?: number };
export type Part = {
  name: string;
  when: string;
  /** beats a minute; a beat is 4 steps */
  bpm: number;
  meter: Meter;
  /** plain minor, major chords under the same tune, or sevenths and ninths */
  mode: 'minor' | 'warm' | 'soul';
  /** the whole part up or down, so none of them jumps out */
  level?: number;
  /** how loosely it's played: 0 is a machine, 1 is people */
  feel?: number;
  /** how late the off steps come, as a share of a step */
  swing?: number;
  form: Section[];
  /** one of a set that share a groove: going from one to another changes the layers and nothing restarts */
  joined?: boolean;
  /** for those, what the tune plays, a bar each, in place of a form */
  bars?: string[];
  /** the bar it comes in with */
  enter?: string;
  /** started from silence, that bar's played alone */
  solo?: boolean;
  /** the bars are counted from when it came in, and played once. Otherwise they follow the chords */
  own?: boolean;
  /** plays through once and stops */
  once?: boolean;
  /** semitones: the answer doubles the lead at this distance instead of playing its own pattern */
  double?: number;
  seats: Partial<Record<Role, Seat>>;
  drums: { voice: DrumKey; vol: number; pat: string }[];
  /** these come in as things get worse: how much of them there is at the start */
  builds?: Partial<Record<Role | 'drums', number>>;
};

// Patterns, a character a step: 0-7 is a note of the chord going up, x all of
// it, r the root and 5 the fifth for the bass, . holds what's playing and
// - stops it. For drums x is a hit and X a hard one.
export const PARTS: Record<PartKey, Part> = {
  apiary: {
    name: 'The apiary', when: 'The title, and choosing a hive', bpm: 66, meter: 'slow', mode: 'warm', form: ['A', '_', 'D', 'B', 'A', '_'],
    seats: {
      lead: { voice: 'bees', vol: 0.75 },
      chords: { voice: 'musicbox', vol: 0.4, pat: '0.1.2.3.4.3.2.1.' },
      bass: { voice: 'clarinet', vol: 0.34, pat: 'r...............', hold: 15 },
      pad: { voice: 'hum', vol: 0.3, pat: 'x...............', hold: 16 },
    },
    drums: [],
  },
  morning: {
    name: 'Morning', when: 'Out over the meadow. The tune comes up as you fly and drops back while you drink', bpm: 80, meter: 'run', mode: 'warm', level: 1.35, form: ['A', '_', 'D', '_', 'B', 'A', '_'],
    seats: {
      lead: { voice: 'flute', vol: 0.55 },
      answer: { voice: 'kalimba', vol: 0.34, oct: 1, pat: '....2.1.' },
      chords: { voice: 'pizzicato', vol: 0.42, pat: '..x...x.' },
      bass: { voice: 'pizzicato', vol: 0.6, pat: 'r...5...' },
      pad: { voice: 'strings', vol: 0.2, pat: 'x.......', hold: 8 },
    },
    drums: [{ voice: 'shaker', vol: 0.16, pat: 'x.x.X.x.' }],
  },
  midday: {
    name: 'Midday', when: 'Back at the hive, spending honey, with the clock going', bpm: 72, meter: 'run', mode: 'warm', swing: 0.22, form: ['A', 'B', '_', 'D', '_'],
    seats: {
      lead: { voice: 'marimba', vol: 0.68 },
      answer: { voice: 'clarinet', vol: 0.22, pat: '1...2...', hold: 3 },
      chords: { voice: 'pizzicato', vol: 0.34, pat: '..x...x.' },
      bass: { voice: 'pizzicato', vol: 0.62, pat: 'r.....5.' },
    },
    drums: [{ voice: 'woodblock', vol: 0.22, pat: 'X...x...' }, { voice: 'shaker', vol: 0.1, pat: '..x...x.' }],
  },
  afternoon: {
    name: 'Afternoon', when: 'The attack. It speeds up and fills out as the waves come and the hive gets hurt', bpm: 112, meter: 'run', mode: 'minor', level: 1.15, form: ['R', 'A', 'D', 'B', 'A', 'D', 'B'], double: 0,
    seats: {
      lead: { voice: 'bees', vol: 0.5, oct: -1 },
      answer: { voice: 'fiddle', vol: 0.3 },
      chords: { voice: 'strings', vol: 0.42, pat: 'x-x-x-x-', hold: 1 },
      bass: { voice: 'cello', vol: 0.5, pat: 'r-..5-..', hold: 2 },
      pad: { voice: 'tremolo', vol: 0.34, pat: 'x.......', hold: 8 },
    },
    drums: [{ voice: 'timpani', vol: 0.55, pat: 'X.....x.' }, { voice: 'shaker', vol: 0.2, pat: 'X.xxX.xx' }],
    builds: { answer: 0.15, pad: 0.1, drums: 0.4 },
  },
  evening: {
    name: 'Evening', when: 'Fireflies, and no clock. A slow waltz', bpm: 84, meter: 'waltz', mode: 'warm', level: 1.6, form: ['A', '_', 'D', 'B', '_'],
    seats: {
      lead: { voice: 'accordion', vol: 0.42 },
      answer: { voice: 'musicbox', vol: 0.2, oct: 1, pat: '........2.1.........3...' },
      chords: { voice: 'pizzicato', vol: 0.36, pat: '....x...x...' },
      bass: { voice: 'pizzicato', vol: 0.58, pat: 'r...........5...........' },
      pad: { voice: 'strings', vol: 0.24, pat: 'x.......................', hold: 24 },
    },
    drums: [],
  },
  night: {
    name: 'Night', when: 'Inside the hive', bpm: 54, meter: 'slow', mode: 'warm', level: 1.2, form: ['A', '_', 'B', '_', 'D', '_'],
    seats: {
      lead: { voice: 'musicbox', vol: 0.5 },
      chords: { voice: 'harp', vol: 0.32, pat: '0...2...1...2...' },
      bass: { voice: 'cello', vol: 0.24, pat: 'r...............', hold: 16 },
      pad: { voice: 'hum', vol: 0.34, pat: 'x...............', hold: 16 },
    },
    drums: [],
  },
  harvest: {
    name: 'Harvest', when: 'The last night of a season, filling the jar', bpm: 92, meter: 'run', mode: 'warm', level: 1.4, swing: 0.12, form: ['A', 'D', 'B', '_'],
    seats: {
      lead: { voice: 'fiddle', vol: 0.42 },
      answer: { voice: 'glockenspiel', vol: 0.16, oct: 1, pat: '0...2...' },
      chords: { voice: 'accordion', vol: 0.26, pat: '-.x--.x-', hold: 1 },
      bass: { voice: 'pizzicato', vol: 0.64, pat: 'r...5...' },
    },
    drums: [{ voice: 'drum', vol: 0.36, pat: 'X..x..x.' }, { voice: 'tambourine', vol: 0.12, pat: '..x...x.' }],
  },
  fallen: {
    name: 'The hive falls', when: 'Once, down to nothing', bpm: 46, meter: 'run', mode: 'minor', level: 1.2, form: ['R', 'Z'], once: true,
    seats: {
      lead: { voice: 'cello', vol: 0.6, oct: -1 },
      pad: { voice: 'strings', vol: 0.24, oct: -1, pat: 'x.......', hold: 8 },
    },
    drums: [],
  },
};

// Easy listening, R&B: a piano has the tune, over an electric piano playing
// sevenths and ninths, a round bass and a soft kit that sits behind the beat.
const KIT = (vol: number): Part['drums'] => [{ voice: 'kick', vol: 0.62 * vol, pat: 'X......x..X.....' }, { voice: 'rim', vol: 0.34 * vol, pat: '....X.......X...' }, { voice: 'hat', vol: 0.13 * vol, pat: 'x.X.x.Xxx.X.x.X.' }];
const KEYS = 'x.....x-..x.....', BASS = 'r.....-r..5...r.';
export const SOUL: Record<PartKey, Part> = {
  apiary: {
    ...PARTS.apiary, bpm: 76, meter: 'soul', mode: 'soul', swing: 0.16, level: 1, form: ['R', 'A', '_', 'F', 'B', '_'],
    seats: {
      lead: { voice: 'piano', vol: 0.72 },
      answer: { voice: 'clarinet', vol: 0.16, pat: '........2...1...', hold: 6 },
      chords: { voice: 'epiano', vol: 0.5, pat: KEYS },
      bass: { voice: 'bass', vol: 0.6, pat: BASS },
      pad: { voice: 'hum', vol: 0.24, pat: 'x...............', hold: 16 },
    },
    drums: KIT(0.75),
  },
  morning: {
    ...PARTS.morning, bpm: 84, meter: 'soul', mode: 'soul', swing: 0.18, level: 1, form: ['A', '_', 'F', 'B', '_', 'D', '_'],
    seats: {
      lead: { voice: 'piano', vol: 0.7 },
      answer: { voice: 'flute', vol: 0.15, oct: 1, pat: '........0.1.2...', hold: 5 },
      chords: { voice: 'epiano', vol: 0.46, pat: 'x.....x-..x...x-' },
      bass: { voice: 'bass', vol: 0.62, pat: 'r.....-r..5.r...' },
      pad: { voice: 'strings', vol: 0.14, pat: 'x...............', hold: 16 },
    },
    drums: [...KIT(0.9), { voice: 'shaker', vol: 0.1, pat: 'x.x.X.x.' }],
  },
  midday: {
    ...PARTS.midday, bpm: 74, meter: 'soul', mode: 'soul', swing: 0.26, level: 1, form: ['B', '_', 'A', '_'],
    seats: {
      lead: { voice: 'epiano', vol: 0.62 },
      answer: { voice: 'kalimba', vol: 0.24, oct: 1, pat: '......2...3.1...' },
      chords: { voice: 'pizzicato', vol: 0.36, pat: '..x...x...x..x..' },
      bass: { voice: 'bass', vol: 0.64, pat: 'r..r..-...5.r...' },
    },
    drums: [{ voice: 'kick', vol: 0.46, pat: 'X.......x.x.....' }, { voice: 'woodblock', vol: 0.15, pat: '....X.......X..x' }, { voice: 'shaker', vol: 0.12, pat: 'x.x.X.x.' }],
  },
  afternoon: {
    ...PARTS.afternoon, bpm: 92, meter: 'soul', mode: 'soul', swing: 0.06, level: 1, form: ['R', 'F', 'A', 'G', 'B'], double: 0,
    seats: {
      lead: { voice: 'piano', vol: 0.74 },
      answer: { voice: 'bees', vol: 0.3, oct: -1 },
      chords: { voice: 'epiano', vol: 0.46, pat: 'x..x..x-..x..x-.' },
      bass: { voice: 'bass', vol: 0.68, pat: 'r..r..r.5..r..5.' },
      pad: { voice: 'tremolo', vol: 0.28, pat: 'x...............', hold: 16 },
    },
    drums: [{ voice: 'kick', vol: 0.66, pat: 'X..x..X...x.....' }, { voice: 'rim', vol: 0.38, pat: '....X.......X..x' }, { voice: 'hat', vol: 0.15, pat: 'xxX.xxXxxxX.xxXx' }],
    builds: { answer: 0.1, pad: 0.1, drums: 0.55 },
  },
  evening: {
    ...PARTS.evening, when: 'Fireflies, and no clock. A slow one', bpm: 62, meter: 'soul', mode: 'soul', swing: 0.14, level: 1.15, form: ['B', '_', 'A', '_'],
    seats: {
      lead: { voice: 'piano', vol: 0.56 },
      answer: { voice: 'clarinet', vol: 0.16, pat: '........1.......', hold: 8 },
      chords: { voice: 'epiano', vol: 0.46, pat: 'x.........x.....' },
      bass: { voice: 'bass', vol: 0.5, pat: 'r.........5.....' },
      pad: { voice: 'hum', vol: 0.24, pat: 'x...............', hold: 16 },
    },
    drums: [{ voice: 'kick', vol: 0.32, pat: 'X.........x.....' }, { voice: 'rim', vol: 0.16, pat: '........X.......' }],
  },
  night: {
    ...PARTS.night, bpm: 54, mode: 'soul', level: 1.15,
    seats: {
      lead: { voice: 'epiano', vol: 0.6 },
      chords: { voice: 'harp', vol: 0.24, pat: '0...2...1...3...' },
      bass: { voice: 'bass', vol: 0.4, pat: 'r...............', hold: 14 },
      pad: { voice: 'hum', vol: 0.32, pat: 'x...............', hold: 16 },
    },
  },
  harvest: {
    ...PARTS.harvest, bpm: 88, meter: 'soul', mode: 'soul', swing: 0.2, level: 1, form: ['A', 'F', 'B', '_'],
    seats: {
      lead: { voice: 'piano', vol: 0.7 },
      answer: { voice: 'glockenspiel', vol: 0.1, oct: 1, pat: '....2.....1.....' },
      chords: { voice: 'epiano', vol: 0.46, pat: 'x.....x-..x...x-' },
      bass: { voice: 'bass', vol: 0.64, pat: 'r..r..5...r.5...' },
      pad: { voice: 'accordion', vol: 0.12, pat: 'x...............', hold: 16 },
    },
    drums: [...KIT(1), { voice: 'tambourine', vol: 0.08, pat: '....x.......x...' }],
  },
  fallen: {
    ...PARTS.fallen, bpm: 50, level: 1,
    seats: { lead: { voice: 'piano', vol: 0.66, oct: -1 }, pad: { voice: 'hum', vol: 0.3, oct: -1, pat: 'x.......', hold: 8 } },
  },
};

// ---------------- the tune ----------------
// each string is a cell, with one chord under it. note:steps, 1 step if it doesn't say
const T1 = 'E5 D#5 D5 C#5 C5 F5 E5 D#5', T2 = 'E5 D#5 D5 C#5 C5 C#5 D5 D#5', T3 = 'E5 D#5 D5 C#5 D5 C#5 C5 B4', T4 = 'C5 C#5 D5 D#5 E5 F5 E5 D#5';
const S1 = 'E5:3 D#5 D5:3 C#5 C5:4 F5:2 E5 D#5', S2 = 'E5:3 D#5 D5:3 C#5 C5:5 C#5 D5 D#5', S3 = 'E5:3 D#5 D5:3 C#5 D5:3 C#5 C5:3 B4', S4 = 'C5:5 C#5 D5 D#5 E5:4 F5:2 E5 D#5';
const W1 = 'E5:3 D#5 D5:3 C#5 C5:4 F5:4 E5:4 D#5:4', W2 = 'E5:3 D#5 D5:3 C#5 C5:4 C5:6 C#5:2 D5:2 D#5:2', W3 = 'E5:3 D#5 D5:3 C#5 D5:4 D5:3 C#5 C5:3 B4 C5:4', W4 = 'C5:2 C#5:2 D5:2 D#5:2 E5:4 F5:4 E5:4 D#5:4';
const TUNE = [T1, T2, T1, T2, T3, T4, T3, T4];
const LEADIN = 'C5 C#5 D5 D#5 E5 F#5 G5 G#5'; // the end of the tune when it's about to go up a fourth
const RUN = ['E6 D#6 D6 C#6 D6 C#6 C6 B5', 'C6 B5 A#5 A5 G#5 G5 F#5 F5', 'E5 D#5 D5 C#5 D5 C#5 C5 B4', 'C5 B4 A#4 A4 G#4 G4 F#4 F4'];
const MID = ['A4 A#4 A4 G#4 A4 A#4 A4 G#4', 'A4 A#4 B4 C5 C#5 C5 B4 A#4', 'D5 D#5 D5 C#5 D5 D#5 D5 C#5', 'D5 D#5 E5 F5 F#5 F5 E5 D#5',
  'D5 C#5 C5 B4 A#4 D#5 D5 C#5', 'D5 C#5 C5 B4 C5 B4 A#4 A4', 'A#4 B4 C5 C#5 C5 C#5 D5 D#5', T3];
/** twice as fast, for the runs */
const fast = (...cells: string[]) => cells.join(' ').split(' ').map((n) => `${n}:.5`).join(' ');
const two = (a: string, b: string) => `${a} ${b}`;
const PICKUP = '-:8 G4:2 A4:2 B4 C5 C#5 D#5';
const CELLS: Record<Meter, { steps: number; A: string[]; B: string[]; F?: string[] }> = {
  run: { steps: 8, A: TUNE, B: MID },
  slow: {
    steps: 16, A: [S1, S2, S1, S2, S3, S4, S3, S4],
    B: ['A4:6 A#4 G#4 A4:8', 'A4:3 A#4 B4:3 C5 C#5:4 C5:2 B4 A#4', 'D5:6 D#5 C#5 D5:8', 'D5:3 D#5 E5:3 F5 F#5:4 F5:2 E5 D#5', 'D5:3 C#5 C5:3 B4 A#4:4 D#5:2 D5 C#5', 'D5:3 C#5 C5:3 B4 C5:3 B4 A#4:3 A4', 'A#4:4 B4:2 C5:2 C#5:4 D5:2 D#5:2', S3],
  },
  waltz: {
    steps: 24, A: [W1, W2, W1, W2, W3, W4, W3, W4],
    B: ['A4:8 A#4:2 G#4:2 A4:12', 'A4:3 A#4 B4:3 C5 C#5:4 C#5:4 C5:4 B4:2 A#4:2', 'D5:8 D#5:2 C#5:2 D5:12', 'D5:3 D#5 E5:3 F5 F#5:4 F#5:4 F5:4 E5:2 D#5:2', 'D5:3 C#5 C5:3 B4 A#4:4 D#5:4 D5:4 C#5:4', 'D5:3 C#5 C5:3 B4 C5:4 C5:3 B4 A#4:3 A4 A4:4', 'A#4:4 B4:4 C5:4 C#5:4 D5:4 D#5:4', W3],
  },
  // 4 bars of him, then 4 of the piano answering in its own time
  soul: {
    steps: 16, A: [two(T1, T2), two(T1, T2), two(T3, T4), two(T3, T4), S1, 'C5:3 B4 G#4:4 E4:8', `${fast(T3, T4)} E5:8`, PICKUP],
    B: [two(MID[0], MID[1]), two(MID[2], MID[3]), two(MID[4], MID[5]), two(MID[6], MID[7]), 'C5:6 B4 A4 G4:4 E4:4', 'F4:2 A4:2 C5:4 E5:8', `${fast(MID[2], MID[3])} D5:8`, PICKUP],
    F: [fast(...RUN), 'E4:6 A4:2 C5:2 E5:6', fast(T1, T2, T1, T2), fast(T3, T4, T3, T4), two(T1, T2), two(T3, T4), fast(...MID.slice(0, 4)), fast(...MID.slice(4))],
  },
};

// ---------------- one piece ----------------
/** 8 bars of chords, round and round all day. E is in every one of them, so a run that lands on E lands anywhere */
const ROUND = 'Fj9 E7+ Am9 C9 Fj9 E7+ Am9 E7+'.split(' ');
export const roundAt = (bar: number): Chord => chordOf(ROUND[((bar % 8) + 8) % 8]);
const REST = '-:16', UP = `-:12 ${fast(T4)}`; // a rest, and a rest with the run up to E at the end of it
/** the famous 2 bars, at his speed */
const BUZZ = [fast(T1, T2, T1, T2), `${fast(T3, T4)} E5:8`];
const joined = (key: PartKey, vol: { lead: number; chords: number; bass: number; pad: number; drums: number }, bars: string[], o: Partial<Part> & { keys?: string; low?: string; kit?: string[] } = {}): Part => {
  const { keys = KEYS, low = BASS, kit = [], ...rest } = o;
  return {
    name: PARTS[key].name, when: PARTS[key].when, bpm: 80, meter: 'soul', mode: 'soul', swing: 0.16, form: [], joined: true, bars,
    seats: {
      lead: { voice: 'piano', vol: vol.lead },
      chords: { voice: 'epiano', vol: vol.chords, pat: keys },
      bass: { voice: 'bass', vol: vol.bass, pat: low },
      pad: { voice: 'hum', vol: vol.pad, pat: 'x...............', hold: 16 },
    },
    drums: KIT(vol.drums).map((d, i) => ({ ...d, pat: kit[i] ?? d.pat })),
    ...rest,
  };
};
export const ONE: Record<PartKey, Part> = {
  apiary: joined('apiary', { lead: 0.7, chords: 0.5, bass: 0.55, pad: 0.24, drums: 0.6 }, [
    'E4:6 A4:2 C5:2 E5:6', 'D5:6 B4:2 G#4:8', 'G4:4 B4:4 C5:8', UP, ...BUZZ, REST, '-:8 G#4:2 B4:2 C5:2 D5:2',
    'E5:6 C5:2 A4:8', REST, 'G4:2 A4:2 C5:4 B4:8', REST, `${fast(MID[0], MID[1])} D5:8`, `${fast(MID[2], MID[3])} E5:8`, REST, REST,
  ], { enter: fast(...RUN), solo: true }),
  // the piano is the swarm: there when you fly, gone while you drink
  morning: joined('morning', { lead: 0.72, chords: 0.46, bass: 0.6, pad: 0.16, drums: 0.8 }, [
    ...BUZZ, 'C5:3 B4 G4:4 E4:8', UP, `${fast(T1, T2)} E5:2 C5:2 A4:4`, 'G#4:4 B4:4 D5:8', 'C5:6 B4:2 G4:8', REST,
    fast(MID[0], MID[1], MID[2], MID[3]), 'E5:8 D5:4 B4:4', REST, '-:8 G4:2 A#4:2 C5:2 E5:2', 'A5:6 G5:2 E5:8', BUZZ[1], 'E5:4 C5:4 B4:8', UP,
  ], { enter: `-:10 ${fast('E4 F4 F#4 G4 G#4 A4 A#4 B4 C5 C#5 D5 D#5')}` }),
  midday: joined('midday', { lead: 0.5, chords: 0.5, bass: 0.58, pad: 0, drums: 0.45 }, [REST, '-:8 G#4:2 B4:2 D5:4', 'C5:8 -:8', REST, `${fast(T1, T2)} E5:8`, REST, 'G4:4 B4:4 C5:8', REST]),
  afternoon: joined('afternoon', { lead: 0.76, chords: 0.46, bass: 0.66, pad: 0.3, drums: 1 }, [
    BUZZ[0], fast(T3, T4, T3, T4), `E5:4 -:4 ${fast(T1, T2)}`, `C5:4 -:8 ${fast(T4)}`, fast(...RUN), 'E4:4 -:4 G#4:2 B4:2 D5:2 D#5:2', `${fast(MID[0], MID[1])} A4:4 -:4`, `${fast(MID[2], MID[3])} E5:4 ${fast(T4)}`,
  ], { enter: fast(...RUN), low: 'r..r..r.5..r..5.', kit: ['X..x..X...x.....', '....X.......X..x', 'xxX.xxXxxxX.xxXx'], builds: { lead: 0.75, pad: 0.3, drums: 0.6 } }),
  evening: joined('evening', { lead: 0.56, chords: 0.44, bass: 0.4, pad: 0.26, drums: 0 }, ['E5:6 D5:2 C5:8', REST, 'B4:4 C5:4 E5:8', REST, 'E5:3 D#5 D5:3 C#5 C5:8', '-:8 B4:4 G#4:4', 'A4:16', REST], { keys: 'x.........x.....', low: 'r.........5.....' }),
  night: joined('night', { lead: 0, chords: 0.62, bass: 0, pad: 0.44, drums: 0 }, [REST], { keys: '0...2...1...3...' }),
  harvest: joined('harvest', { lead: 0.72, chords: 0.5, bass: 0.62, pad: 0.2, drums: 0.9 }, ['E5:6 C5:2 A4:8', 'G#4:4 B4:4 D5:8', 'C5:3 B4 G4:4 E4:8', UP, ...BUZZ, 'E5:4 C5:4 B4:8', REST]),
  // his run at a quarter of the speed, and then only the bees
  fallen: joined('fallen', { lead: 0.76, chords: 0, bass: 0, pad: 0.38, drums: 0 }, [two(RUN[2], RUN[3]), 'E4:16'], { own: true }),
};

export type StyleKey = 'soul' | 'story' | 'one';
export const STYLES: Record<StyleKey, { name: string; parts: Record<PartKey, Part> }> = { soul: { name: 'Easy R&B', parts: SOUL }, story: { name: 'Storybook', parts: PARTS }, one: { name: 'One piece', parts: ONE } };

const CHORDS: Record<Part['mode'], { A: string; B: string }> = {
  minor: { A: 'Am Am F E7 Am F Dm E7', B: 'A7 A7 Dm Dm Gm Dm E7 Am' },
  warm: { A: 'C Am F G C F Dm G', B: 'F F A# A# Gm Dm C7 C' },
  soul: { A: 'Fj9 E7+ Am9 C9 Fj9 E7+ Am9 E7+', B: 'Fj9 A#j9 Gm9 C9 Am9 Dm9 G9 E7+' },
};

const PC: Record<string, number> = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
export type Note = { midi: number; at: number; len: number };
/** a cell's notes, `at` and `len` in steps from its start. A rest is note 0 */
export const notesOf = (cell: string): Note[] => {
  let at = 0;
  return cell.split(' ').map((s) => {
    const m = /^(-|[A-G]#?)(\d?)(?::([\d.]+))?$/.exec(s);
    if (!m) throw new Error(`not a note: ${s}`);
    const n = { midi: m[1] === '-' ? 0 : PC[m[1]] + 12 * (Number(m[2]) + 1), at, len: Number(m[3] ?? 1) };
    at += n.len;
    return n;
  });
};
export type Chord = { root: number; tones: number[] };
/** the chord kept close round middle C, so changing chord moves each note as little as it can. The root is for the bass */
export const chordOf = (name: string, up = 0): Chord => {
  const m = /^([A-G]#?)(m9|m|j9|7\+|7|9|)$/.exec(name);
  if (!m) throw new Error(`not a chord: ${name}`);
  // the big chords leave the root to the bass, the way a keys player does
  const shape: Record<string, number[]> = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], 9: [4, 7, 10, 14], j9: [4, 7, 11, 14], m9: [3, 7, 10, 14], '7+': [4, 8, 10, 15] };
  const root = (PC[m[1]] + up) % 12;
  const tones = shape[m[2]].map((i) => 53 + ((root + i - 53 + 1200) % 12)).sort((a, b) => a - b);
  return { root: 36 + root, tones };
};

/** bare: the tune on its own, and everyone else waits */
export type Cell = { steps: number; notes: Note[]; chord: Chord; bare?: boolean };
/** the whole of a part, cell by cell, in the order it's played */
export function cellsOf(p: Part): Cell[] {
  if (p.bars) return p.bars.map((x, i) => ({ steps: 16, notes: notesOf(x), chord: roundAt(i) }));
  const c = CELLS[p.meter], h = CHORDS[p.mode], out: Cell[] = [];
  let last: Section = 'A';
  p.form.forEach((s, at) => {
    if (s === 'R' && p.meter === 'soul') { // the famous bit, on its own, and a bar to land in
      [fast(...RUN), 'E4:6 A4:2 C5:2 E5:6'].forEach((x, i) => out.push({ steps: 16, notes: notesOf(x), chord: chordOf(['E7+', 'Am9'][i]), bare: !i }));
      return;
    }
    if (s === 'R' || s === 'Z') {
      const cells = s === 'R' ? RUN : ['E4:8', 'A4:8', 'A4:8'], ch = s === 'R' ? ['Am', 'Dm', 'Am', 'E7'] : ['Am', 'Dm', 'Am'];
      cells.forEach((x, i) => out.push({ steps: 8, notes: notesOf(x), chord: chordOf(ch[i]) }));
      return;
    }
    // a rest from the tune: the band goes round once more on the chords it just played
    const from: Section = s === '_' ? last : s, up = from === 'D' || from === 'G' ? 5 : 0;
    const cells = [...(from === 'B' ? c.B : (from === 'F' || from === 'G') && c.F ? c.F : c.A)];
    if (p.meter === 'run' && s === 'A' && p.form[at + 1] === 'D') cells[7] = LEADIN;
    const names = (from === 'B' ? h.B : h.A).split(' ');
    cells.forEach((x, i) => out.push({ steps: c.steps, notes: s === '_' ? [] : notesOf(x).map((n) => ({ ...n, midi: n.midi && n.midi + up })), chord: chordOf(names[i], up) }));
    last = from;
  });
  return out;
}

export type Hit = { role: Role; midi: number; at: number; len: number; vel: number };
/** everything one cell asks the band to play, drums apart. `at` and `len` are in steps */
export function hitsOf(p: Part, cell: Cell): Hit[] {
  const out: Hit[] = [], beat = (at: number) => (at % (p.meter === 'waltz' ? 12 : 8) === 0 ? 1 : at % 4 === 0 ? 0.88 : 0.74);
  for (const role of ROLES) {
    const s = p.seats[role];
    if (!s) continue;
    const up = 12 * (s.oct ?? 0);
    if (role === 'lead' || (role === 'answer' && p.double !== undefined)) {
      const by = role === 'lead' ? 0 : p.double!;
      for (const n of cell.notes) if (n.midi) out.push({ role, midi: n.midi + up + by, at: n.at, len: n.len, vel: beat(n.at) });
      continue;
    }
    if (cell.bare) continue;
    const pat = s.pat ?? '';
    for (let at = 0; at < cell.steps && pat; at++) {
      const c = pat[at % pat.length];
      if (c === '.' || c === '-') continue;
      let len = 1;
      while (at + len < cell.steps && pat[(at + len) % pat.length] === '.') len++;
      len = Math.min(len, s.hold ?? len);
      const t = cell.chord.tones;
      const midis = c === 'x' ? t : c === 'r' ? [cell.chord.root] : role === 'bass' ? [cell.chord.root + (cell.chord.root > 41 ? -5 : 7)] : [t[Number(c) % t.length] + 12 * Math.floor(Number(c) / t.length)];
      for (const m of midis) out.push({ role, midi: m + up, at, len, vel: beat(at) / Math.sqrt(midis.length) });
    }
  }
  return out;
}

// ---------------- your own band ----------------
// What's been changed at /lab/hive-music, kept in this browser. The game reads
// it too, so a change can be heard in play before it's written in above
export type Tweak = { bpm?: number; feel?: number; seats?: Partial<Record<Role, { voice?: VoiceKey; vol?: number; oct?: number }>>; drums?: number[] };
export type Band = Partial<Record<PartKey, Tweak>>;
const KEY = (s: StyleKey) => (s === 'story' ? 'fk-hive-band' : `fk-hive-band-${s}`), STYLE = 'fk-hive-style';
export const loadBand = (s: StyleKey): Band => { try { return (JSON.parse(localStorage.getItem(KEY(s)) || '{}') as Band) || {}; } catch { return {}; } };
export const storeBand = (b: Band, s: StyleKey) => { try { localStorage.setItem(KEY(s), JSON.stringify(b)); } catch { /* private mode */ } };
/** which arrangement the game plays, unless another's been picked at /lab/hive-music */
const STYLE0: StyleKey = 'soul';
export const loadStyle = (): StyleKey => { try { const s = localStorage.getItem(STYLE); return s && Object.hasOwn(STYLES, s) ? (s as StyleKey) : STYLE0; } catch { return STYLE0; } };
export const storeStyle = (s: StyleKey) => { try { localStorage.setItem(STYLE, s); } catch { /* private mode */ } };

const num = (v: unknown, lo: number, hi: number, or: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or);
/** a part with the changes to it put in. Anything that makes no sense is left as it was */
export function partOf(key: PartKey, band: Band, known: (v: string) => boolean, style: StyleKey = STYLE0): Part {
  const p = STYLES[style].parts[key], w = band[key];
  if (!w) return p;
  const seats: Part['seats'] = {};
  for (const r of ROLES) {
    const s = p.seats[r], x = w.seats?.[r];
    if (s) seats[r] = x ? { ...s, voice: x.voice && known(x.voice) ? x.voice : s.voice, vol: num(x.vol, 0, 1, s.vol), oct: num(x.oct, -2, 2, s.oct ?? 0) } : s;
  }
  return { ...p, bpm: num(w.bpm, 30, 200, p.bpm), feel: num(w.feel, 0, 1.5, p.feel ?? 1), seats, drums: p.drums.map((d, i) => ({ ...d, vol: num(w.drums?.[i], 0, 1, d.vol) })) };
}
