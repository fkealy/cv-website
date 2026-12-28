// How hard a day's raid is. The first season climbs a day at a time. After
// that each one starts well below the last one's worst, and builds to a harvest
// day a bit harder than any before it: spring's a rest, and the week has a top.
import { SEASON } from './farm';
import { HORNET_DAY } from './catalogue';

/** how much harder each harvest day is than the last, in first-season days */
const HARDER = 3.25;
/** how far it falls back for the spring */
const REST = 4.5;

/** which day of the first season this one's raid is like: day 8's is like day 6's, day 14's is worse than any in season 1, and day 15's is a rest again */
export const raidOf = (day: number) => {
  const s = Math.floor((day - 1) / SEASON), at = (day - 1) % SEASON;
  return s <= 0 ? day : SEASON + HARDER * s - REST * (1 - at / (SEASON - 1));
};
/** a giant comes with the last wave: days 6 and 7, then the middle and the end of every season */
export const giantOn = (day: number) => {
  const at = ((day - 1) % SEASON) + 1;
  return day >= HORNET_DAY && (at === 6 || at === 7 || (day > SEASON && at === 3));
};
