// Nectar runs, on trial at /hive/?runs. A morning has no clock: the bees can
// only carry so much, and you take them home when you like. You start with 1
// run a day and earn the others. Sums and words only, never dice.
import type { Save } from './saves';
import { JAR } from './honey';

/** what 1 more bee can carry, nectar and pollen together, on top of what any swarm can: a few bees still get a proper first morning */
export const EACH = 3, LEAST = 18;
/** how much of itself a flower fills back up by while they're home */
export const REFILL = 0.6;
/** what the whole swarm can. strong: how many things are helping them carry more, a tenth each */
export const carryOf = (bees: number, strong = 0) => (LEAST + bees * EACH) * (1 + 0.1 * strong);
/** full enough to call it full */
export const isFull = (load: number, room: number) => load >= room - 1e-6;
/** as good as full: what counts towards the next run */
export const GOOD = 0.95;

/** full loads it takes to earn the 2nd run */
export const FULLS = 3;
/** runs a morning: 1, then another for 3 full loads, then another for a full jar at a harvest */
export const runsOf = (s: Pick<Save, 'fulls' | 'jars'>) => 1 + ((s.fulls ?? 0) >= FULLS ? 1 : 0) + ((s.fulls ?? 0) >= FULLS && s.jars.some((j) => j.n >= JAR) ? 1 : 0);

/** said as they set off for home */
export function saidHome(full: boolean, fulls: number, left: number): string {
  if (full && fulls === FULLS) return "3 full loads. From tomorrow they'll do a 2nd run";
  if (full && fulls < FULLS) return `A full load. ${FULLS - fulls} more and they'll do a 2nd run every morning`;
  return left ? 'Home to empty out, then back to the flowers' : 'Home to make honey';
}
/** the button: what pressing it does */
export const homeSay = (load: number) => (load > 0.5 ? 'Take them home' : 'Call it a morning');

/** a bee with a bar: amber for nectar, paler for pollen */
export const LOAD_HTML = `<span class="hg-stat hg-load" data-load role="img" aria-label="Nothing yet" hidden><i class="hg-beeic"></i><span class="hg-load-bar" aria-hidden="true"><s class="is-p"></s><s class="is-n"></s></span><b aria-hidden="true">0%</b></span>`;
