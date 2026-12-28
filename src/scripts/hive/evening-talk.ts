// What the bees have to say for themselves of an evening. Every line is
// something that happened today or is true of the bee it's about: if nothing
// was written down, nothing's said.
import type { NightReport } from './night';
import { listOf, plural } from './night';
import type { Worker } from './saves';

export type Line = { /** who it's about, if it's one of them */ who?: string; say: string };

/** what there is to say about her when she's stroked. again: it isn't the first time tonight */
export function strokeSay(w: Worker, day: number, again: boolean): string {
  const age = Math.max(0, day - w.born), old = plural(age, 'day');
  if (again) return `${w.n} again. She shuffles closer.`;
  if (w.life - age - (w.worn ?? 0) <= 1) return `${w.n}, ${old} old. Her wings are nearly worn out.`;
  if (!age) return `${w.n}. Today was her first day.`;
  if (!w.held) return `${w.n}, ${old} old. She hasn't had to fight yet.`;
  return `${w.n}, ${old} old. She's held the hive ${w.held === 1 ? 'once' : w.held === 2 ? 'twice' : `${w.held} times`}.`;
}

/** day: the one that's just been. first: which bee was first to each kind of flower this morning */
export function linesFor(ws: Worker[], day: number, first: Record<string, string>, r: Pick<NightReport, 'lost' | 'inside' | 'came'>): Line[] {
  const out: Line[] = [], used = new Set<string>(), age = (w: Worker) => Math.max(0, day - w.born);
  const about = (w: Worker | undefined, say: (w: Worker) => string) => { if (w && !used.has(w.n)) { used.add(w.n); out.push({ who: w.n, say: say(w) }); } };
  // the ones who aren't here come first
  const gone = r.lost.map((x) => x.n);
  if (gone.length) out.push({ say: gone.length < 4 ? `They've left a gap for ${listOf(gone)}.` : `They've left a gap for the ${gone.length} who didn't come back.` });
  for (const [flower, n] of Object.entries(first).slice(0, 2)) about(ws.find((w) => w.n === n), () => `${n} was first to the ${flower.toLowerCase()} this morning.`);
  const by = (f: (w: Worker) => number) => [...ws].sort((a, b) => f(b) - f(a));
  const left = (w: Worker) => w.life - age(w) - (w.worn ?? 0);
  about(ws.filter((w) => left(w) <= 1).sort((a, b) => left(a) - left(b))[0], (w) => `${w.n} is ${plural(age(w), 'day')} old. This is probably her last evening.`);
  about(ws.find((w) => w.held === 1), (w) => `That was ${w.n}'s first afternoon holding the hive.`);
  about(by((w) => w.held).find((w) => w.held > 2), (w) => `${w.n} has held the hive ${w.held} afternoons. Nobody else here has done more.`);
  if (!r.inside && r.came.length) out.push({ say: 'Not one of them got into the hive today.' });
  about(by(age)[0], (w) => `${w.n} is the oldest here. She's ${plural(age(w), 'day')} old.`);
  return out;
}
