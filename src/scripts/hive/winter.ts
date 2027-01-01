// The winter, told in bees. Each of them eats 8g, out of the same honey as the jars
// and everything you buy, so what anyone wants to know is who survives it, and never
// how many grams are put by. It's said the same way everywhere: over the hive at midday,
// on the price of things, at night, at the harvest and on the shelf. The sums are
// harvest.ts and course.ts; this is only the words and the row of bees.
import { brief, type Course } from './course';

const bees_ = (n: number) => `${n} bee${n === 1 ? '' : 's'}`;
/** a bee each, up to this many, and past that each of them stands for a few */
export const MOST = 12;
/** how many to draw, and how many of those don't make it: never none when there's somebody */
export const marksOf = (bees: number, lost: number) => {
  const n = Math.min(MOST, bees), out = lost ? Math.min(n, Math.max(1, Math.round((lost / bees) * n))) : 0;
  return { n, out };
};
/** a row of them, with the ones who won't survive left as an outline */
export const rowHTML = (bees: number, lost: number) => { const { n, out } = marksOf(bees, lost); return `<span class="hg-wrow" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i${i >= n - out ? ' class="is-out"' : ''}></i>`).join('')}</span>`; };

/** who'll survive, going by where it's heading */
export const survive = (c: Course) => (c.lost ? `About <b>${bees_(c.lost)}</b> won't survive winter` : 'All your bees survive winter');
/** and what that leaves for jars */
export const forJars = (c: Course) => (c.short ? 'No honey left for a jar' : c.jars ? `About <b>${brief(c)}</b> to take` : `About <b>${brief(c)}</b> to take, not quite a jar`);
/** what a price does to the harvest, from one course to the other. '' if it's nothing to speak of */
export const costs = (a: Course, b: Course): { bees: boolean; say: string } =>
  b.lost ? { bees: true, say: survive(b) } : { bees: false, say: `Harvest: about ${brief(a)} <i aria-label="to">→</i> <b>${brief(b)}</b>` };
