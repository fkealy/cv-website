// Nectar runs. A morning has no clock: the bees can
// only carry so much, and you take them home when you like. You start with 1
// run a day and earn the others. Sums and words only, never dice.
import type { Save } from './saves';

/** what 1 more bee can carry, nectar and pollen together, on top of what any swarm can. Set so a day with 1 run, then 2
 *  comes to about what the old 40 second morning did, since the raids and the winter are balanced against that */
export const EACH = 0.5, LEAST = 64;
/** how rich the meadow is, so 2 good patches fill them and there's always more out there than they can bring home: which ones is the choice.
 *  What they've drunk dry stays dry till tomorrow */
export const RICH = 2.2;
/** what the whole swarm can. strong: how many things are helping them carry more, a tenth each */
export const carryOf = (bees: number, strong = 0) => (LEAST + bees * EACH) * (1 + 0.1 * strong);
/** full enough to call it full */
export const isFull = (load: number, room: number) => load >= room - 1e-6;
/** as good as full: what counts towards the next run */
export const GOOD = 0.95;

/** full loads it takes to earn the 2nd run */
export const FULLS = 3;
/** runs a morning: 1, then another for 3 full loads. Never more than 2, or it's a chore */
export const runsOf = (s: Pick<Save, 'fulls'>) => ((s.fulls ?? 0) >= FULLS ? 2 : 1);

/** said as they set off for home */
export function saidHome(full: boolean, fulls: number, left: number): string {
  if (full && fulls === FULLS) return "3 full loads. From tomorrow they'll do a 2nd run";
  if (full && fulls < FULLS) return `A full load. ${FULLS - fulls} more and they'll do a 2nd run every morning`;
  return left ? 'Home to empty out, then back to the flowers' : 'Home to make honey';
}
/** the button: what pressing it does. Only words when they're needed: the comb over it says the rest */
export const homeSay = (load: number) => (load <= 0.5 ? 'Call it a morning' : 'Take them home');
/** how full they are, for anyone who can't see the comb */
export const fullSay = (k: number) => (k >= 1 ? 'Full' : k >= 0.75 ? 'Nearly full' : k >= 0.45 ? 'Half full' : 'Plenty of room');
