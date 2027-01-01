// What the harvest is heading for, if nothing else is bought: the honey there
// is now, and a usual day's for each morning still to come, less what the bees
// will eat. There'll be more of them by then, so it counts the ones on the way.
// Sums only, and it only ever says "about".
import { afterWinter } from './harvest';
import { JAR, jarNow } from './honey';

/** what a day came to: which day, the honey it made, and how many bees that night */
export type Day = [day: number, honey: number, bees: number];
/** a day's honey before there's been one to go by */
export const USUAL = 60;
/** bees a night, until there's been 2 nights to go by */
const GROWS = 3;
const MOST_BEES = 60;

/** what a day usually makes, going by the last 3 */
export const usualOf = (days: readonly Day[], before = USUAL) => {
  const last = days.slice(-3);
  return last.length ? last.reduce((n, d) => n + d[1], 0) / last.length : before;
};
export type Course = {
  /** grams there'll be, and how many of them the winter takes */
  pot: number; need: number;
  /** what's left for jars: full ones, and what's in the last */
  spare: number; jars: number; part: number;
  /** grams they'd be short for the winter, how many bees there'll be, and how many of them wouldn't survive it */
  short: number; bees: number; lost: number;
  /** how many bees there are today, and how many of them there's already winter honey for */
  now: number; fed: number;
  /** mornings still to come before the harvest */
  left: number;
  /** how much more each day would feed them all (0: they're fed, or it's too late) */
  feeds: number;
  /** a usual day, and how much more than that each day would fill another jar (0: no mornings left to do it in) */
  usual: number; more: number;
};
export function courseOf(o: { pot: number; bees: number; perBee: number; days: readonly Day[]; /** mornings still to come */ left: number; /** nights the queen still has to lay */ nights: number; before?: number }): Course {
  const usual = usualOf(o.days, o.before), [a, b] = [o.days[0], o.days[o.days.length - 1]];
  const grows = b && b[0] > a[0] ? Math.max(0, Math.min(6, (b[2] - a[2]) / (b[0] - a[0]))) : GROWS;
  const bees = Math.round(Math.max(o.bees, Math.min(MOST_BEES, o.bees + grows * o.nights)));
  const pot = Math.max(0, Math.round(o.pot + usual * o.left)), need = Math.round(bees * o.perBee), { spare, jars, part } = jarNow(pot, need, 1);
  const gap = need + (jars + 1) * JAR - pot;
  const short = Math.max(0, need - pot);
  return { pot, need, spare, jars, part, short, bees, now: o.bees, fed: Math.min(o.bees, Math.floor(o.pot / o.perBee)), left: o.left, lost: afterWinter(pot, 0, bees, o.perBee).lost, feeds: short && o.left > 0 ? Math.ceil(short / o.left / 5) * 5 : 0, usual: Math.round(usual), more: o.left > 0 ? Math.ceil(gap / o.left / 5) * 5 : 0 };
}

const jarsOf = (n: number) => `${n} jar${n === 1 ? '' : 's'}`;
/** what there'll be to take, as short as it goes */
export const brief = (c: Course) => (c.jars ? `${jarsOf(c.jars)}${c.part ? ` ${c.part}g` : ''}` : `${c.spare}g`);
/** and what would get them another one. Only said when it's a day they could have */
export const another = (c: Course) => (c.more > 0 && c.more <= c.usual ? `About ${c.more}g more a day ${c.jars ? `makes it ${c.jars + 1}` : 'fills one'}.` : '');
