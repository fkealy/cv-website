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
