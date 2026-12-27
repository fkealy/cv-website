// The queens' family: the order you swipe through them, and what each one is
// to the one before her. Mothers come before their daughters, and a family
// finishes before the next one starts, so the thread between two portraits
// only ever breaks where the family does.
import type { Royal } from './saves';

/** what she is to the queen before her. Nothing: the first of a new family */
export type Kin = 'daughter' | 'sister' | 'aunt' | 'great-aunt' | null;
export type Kept = { l: Royal; gen: number; root: Royal; kin: Kin };

export function familyOf(line: Royal[]): Kept[] {
  const byId = new Map(line.map((l) => [l.id, l] as const));
  const mumOf = (l: Royal) => (l.mum && l.mum !== l.id ? byId.get(l.mum) : undefined);
  const out: Kept[] = [], done = new Set<string>();
  const walk = (l: Royal, gen: number, root: Royal) => {
    if (done.has(l.id)) return;
    done.add(l.id);
    const was = out[out.length - 1]?.l;
    let kin: Kin = null;
    if (gen > 0 && was) {
      // how far up from the last one their shared mother is
      let up = 0;
      for (let m: Royal | undefined = was; m && m.id !== l.mum; m = mumOf(m)) up++;
      kin = up === 0 ? 'daughter' : up === 1 ? 'sister' : up === 2 ? 'aunt' : 'great-aunt';
    }
    out.push({ l, gen, root, kin });
    line.filter((k) => mumOf(k) === l).sort((a, b) => a.day - b.day).forEach((k) => walk(k, gen + 1, root));
  };
  line.filter((l) => !mumOf(l)).forEach((l) => walk(l, 0, l));
  line.forEach((l) => walk(l, 0, l)); // a save with a loop in it still shows everyone
  return out;
}

// ---- each queen's own flower, which spreads for as long as she reigns ----
export const FLOWERS = [
  { name: 'cornflowers', col: '#7d97ff' }, { name: 'red campions', col: '#f58bb4' }, { name: 'buttercups', col: '#ffdc3a' },
  { name: 'harebells', col: '#a894ff' }, { name: 'forget-me-nots', col: '#a9d4ff' }, { name: 'corn marigolds', col: '#ffae3d' },
];
/** which is hers: always the same one, and never the same as her mother's */
export function flowerOf(line: Royal[], id: string): number {
  // from the first mother anyone wrote down, so each daughter can miss her own mother's
  const up: string[] = [];
  for (let at: string | null | undefined = id; at && !up.includes(at); at = line.find((l) => l.id === at)?.mum) up.push(at);
  let f = -1;
  for (const who of up.reverse()) {
    let n = 7;
    for (const c of who) n = (n * 33 + c.charCodeAt(0)) % 100003;
    n %= FLOWERS.length;
    f = n === f ? (n + 1) % FLOWERS.length : n;
  }
  return f;
}

/** what a queen's days here have grown. days: nights since she came */
export type Bed = { id: string; flower: number; days: number; now: boolean };
/** the flowers round a hive this morning: the queen's, then those who had it before her, latest first */
export function bedsAt(line: Royal[], col: string, queen: string, at: number, day: number): Bed[] {
  const hers = line.filter((l) => l.col === col).sort((a, b) => a.day - b.day), out: Bed[] = [];
  const add = (l: Royal, until: number) => {
    // she may have been somewhere else before, or after
    const stays = [[l.day, l.at] as [number, number], ...(l.moved ?? [])];
    const days = stays.reduce((n, [from, where], i) => n + (where === at ? Math.max(0, Math.min(until, stays[i + 1]?.[0] ?? until) - from) : 0), 0);
    const now = l.id === queen;
    if (now || days > 0) out.push({ id: l.id, flower: flowerOf(line, l.id), days, now });
  };
  hers.forEach((l, i) => add(l, l.id === queen ? day : l.endDay ?? hers[i + 1]?.day ?? day));
  // the old hive a swarm left behind: her mother had it until the day she flew
  const first = hers[0], mum = first && line.find((l) => l.id === first.mum && l.col !== col);
  if (mum?.moved?.some(([d]) => d === first.day)) add(mum, first.day);
  const place = (b: Bed) => (b.now ? -1 : hers.length - hers.findIndex((l) => l.id === b.id) + (hers.some((l) => l.id === b.id) ? 0 : 99));
  return out.sort((a, b) => place(a) - place(b));
}
