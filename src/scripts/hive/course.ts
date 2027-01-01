// What the harvest is heading for, if nothing else is bought: the honey there
// is now, and a usual day's for each morning still to come, less what the bees
// will eat. There'll be more of them by then, so it counts the ones on the way.
// Sums only, and it only ever says "about".
import { SEASON } from './farm';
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
  /** grams they'd be short for the winter */
  short: number;
  /** a usual day, and how much more than that each day would fill another jar (0: no mornings left to do it in) */
  usual: number; more: number;
};
export function courseOf(o: { pot: number; bees: number; perBee: number; days: readonly Day[]; /** mornings still to come */ left: number; /** nights the queen still has to lay */ nights: number; before?: number }): Course {
  const usual = usualOf(o.days, o.before), [a, b] = [o.days[0], o.days[o.days.length - 1]];
  const grows = b && b[0] > a[0] ? Math.max(0, Math.min(6, (b[2] - a[2]) / (b[0] - a[0]))) : GROWS;
  const bees = Math.max(o.bees, Math.min(MOST_BEES, o.bees + grows * o.nights));
  const pot = Math.max(0, Math.round(o.pot + usual * o.left)), need = Math.round(bees * o.perBee), { spare, jars, part } = jarNow(pot, need, 1);
  const gap = need + (jars + 1) * JAR - pot;
  return { pot, need, spare, jars, part, short: Math.max(0, need - pot), usual: Math.round(usual), more: o.left > 0 ? Math.ceil(gap / o.left / 5) * 5 : 0 };
}

const jarsOf = (n: number) => `${n} jar${n === 1 ? '' : 's'}`;
/** where it's heading, in a few words */
export const headed = (c: Course) => (c.short ? `On course to be about <b>${c.short}g</b> short for the winter` : c.jars ? `On course for <b>${jarsOf(c.jars)}</b>` : `On course for about <b>${Math.round(c.spare / 5) * 5}g</b>, not quite a jar`);
/** the same, as short as it goes */
export const brief = (c: Course) => (c.short ? `${c.short}g short` : c.jars ? `${jarsOf(c.jars)}${c.part ? ` ${c.part}g` : ''}` : `${c.spare}g`);
/** and what would get them another one. Only said when it's a day they could have */
export const another = (c: Course) => (c.more > 0 && c.more <= c.usual ? `About ${c.more}g more a day ${c.jars ? `makes it ${c.jars + 1}` : 'fills one'}.` : '');

/** The season as a strip of comb: a cell a day, as full as the day was good,
 *  the days to come as full as a usual one, then the jars it's heading for.
 *  day: the last one that's done */
export function weekHTML(days: readonly Day[], day: number, now: { jars: number; part: number }, c: Course) {
  const first = day - ((day - 1) % SEASON), top = Math.max(c.usual, ...days.map((d) => d[1]), 1) * 1.12;
  const cells = Array.from({ length: SEASON }, (_, i) => {
    const on = first + i, made = days.find((d) => d[0] === on)?.[1], to = on > day;
    const n = to ? c.usual : made ?? 0;
    return `<li class="${to ? 'is-to' : on === day ? 'is-now' : ''}" style="--k:${Math.max(0, Math.min(1, n / top)).toFixed(3)};--i:${i}"><i></i><small>${to ? `~${n}` : made === undefined ? '' : n}</small></li>`;
  }).join('');
  const most = Math.max(1, Math.min(4, c.jars + (c.part > 0 && c.jars < 4 ? 1 : 0)));
  const full = (jars: number, part: number, i: number) => (i < jars ? 1 : i === jars ? part / JAR : 0);
  const jars = Array.from({ length: most }, (_, i) => `<i style="--now:${full(now.jars, now.part, i).toFixed(3)};--to:${full(c.jars, c.part, i).toFixed(3)}"></i>`).join('');
  const past = days.filter((d) => d[0] >= first && d[0] <= day).map((d) => `day ${d[0]}, ${d[1]}g`).join('; ');
  return `<div class="hg-week" role="img" aria-label="Honey this season: ${past || 'none yet'}. About ${c.usual}g a day to come."><ol>${cells}</ol><span class="hg-week-jars">${jars}${c.jars > 4 ? `<b>+${c.jars - 4}</b>` : ''}</span></div>`;
}
