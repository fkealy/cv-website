// The winter, told in bees. Each of them eats 8g, out of the same honey as the jars and
// everything you buy. If they'll all be fine there's nothing to know, so nothing's said and
// it's only the jars. If they won't, it gets cold: frost grows in round the screen (frost.ts)
// and it says how many. It's the same at midday, on the price of things, at night and at the
// harvest. The sums are harvest.ts and course.ts.
import { brief, type Course } from './course';

const bees_ = (n: number) => `${n} bee${n === 1 ? '' : 's'}`;
/** how cold it's got, 0 to 1. The most a winter can take is a third of them */
export const coldOf = (bees: number, lost: number) => (lost ? Math.min(1, 0.5 + 0.5 * (lost / Math.max(1, bees / 3))) : 0);

/** where the harvest's heading, and nothing else: who won't survive, or else what there'll be to take */
export const outlook = (c: Course) => (c.lost ? `About <b>${bees_(c.lost)}</b> won't survive winter` : c.short ? 'Enough to survive winter, and none for a jar' : c.jars ? `About <b>${c.jars} jar${c.jars === 1 ? '' : 's'}</b> at harvest` : `About <b>${brief(c)}</b> at harvest, not quite a jar`);
export const FLAKE = '<svg class="hg-flake" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v20M3.300 7l17.400 10M3.300 17l17.400-10M9 3.500l3 3 3-3M9 20.500l3-3 3 3M3 11l4-1.200L6 5.700M21 13l-4 1.200 1 4.100M3 13l4 1.200-1 4.100M21 11l-4-1.200 1-4.100"/></svg>';
/** a jar, as full as the one being filled is (0 to 1), in the colour of what's in it */
export const jarPic = (k: number, col: string) => `<svg class="hg-jarpic" viewBox="0 0 24 28" aria-hidden="true"><path d="M4 ${(25 - 16 * k).toFixed(1)}h16V22a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="${col}"/><path d="M6 2h12v4H6zM6 6C4.500 7 4 8 4 9.500V22a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V9.500C20 8 19.500 7 18 6" fill="none" stroke="#f2efe8" stroke-width="1.700" stroke-linejoin="round"/></svg>`;
/** what a price does to the harvest, from one course to the other */
export const costs = (a: Course, b: Course): { bees: boolean; say: string } =>
  b.lost ? { bees: true, say: outlook(b) } : { bees: false, say: `Harvest: about ${brief(a)} <i aria-label="to">→</i> <b>${brief(b)}</b>` };
