// Where honey comes from, and what it's for. Flowers are the main income, and
// a bigger colony carries more home. Raiders have a little on them, less and
// less as the day goes on. All of it goes one of 3 ways: spent, eaten over the
// winter, or in the jar. Sums only, never dice.
import { mostOf } from './harvest';

/** how much more a colony this size gets out of a flower than a new one does */
export const haul = (bees: number) => 1 + Math.max(0, Math.min(60, bees) - 8) * 0.023;

/** honey off a day's raiders, once this many drops of it have come home */
export const lootOf = (drops: number) => 14 * Math.log(1 + drops / 14);

export type Size = 0 | 1 | 2 | 3;
/** the jars, and the honey it takes to fill each */
export const SIZES: readonly { name: string; at: number }[] = [{ name: 'Small', at: 60 }, { name: 'Medium', at: 250 }, { name: 'Large', at: 700 }];
export const sizeOf = (n: number): Size => SIZES.filter((s) => n >= s.at).length as Size;

export type JarNow = {
  /** what the winter takes, and how much of that there is so far */
  need: number; fed: number;
  /** what could go in the jar if the harvest were now */
  spare: number;
  /** the size it's got to, and the next one up (the biggest again, once it's there) */
  size: Size; next: { name: string; at: number };
  /** how full the jar in the meadow looks, 0 to 1, and how far up the winter's line is */
  level: number; line: number;
};
/** the season so far, as a jar. made: this season's honey, today's included */
export function jarNow(pot: number, made: number, bees: number, perBee: number): JarNow {
  const need = bees * perBee, fed = Math.min(need, pot), spare = mostOf(made, Math.max(0, pot - need)), size = sizeOf(spare);
  const next = SIZES[Math.min(size, SIZES.length - 1)];
  // the winter's share is always the bottom 2 fifths, so the line's somewhere you can see it
  const line = 0.4, level = pot < need ? (need ? pot / need : 0) * line : line + (1 - line) * Math.min(1, spare / next.at);
  return { need, fed, spare, size, next, level, line };
}
