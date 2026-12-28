// Where honey comes from, and what it's for. Flowers are the main income, and
// a bigger colony carries more home. Raiders have a little on them, less and
// less as the day goes on. All of it goes one of 3 ways: spent, eaten over the
// winter, or in the jar. Sums only, never dice.
/** how much more a colony this size gets out of a flower than a new one does */
export const haul = (bees: number) => 1 + Math.max(0, Math.min(60, bees) - 8) * 0.023;

/** honey off a day's raiders, once this many drops of it have come home */
export const lootOf = (drops: number) => 14 * Math.log(1 + drops / 14);

/** 1 honey is 1 gram, and this is a half-pound jar of it */
export const JAR = 227;
export type Size = 0 | 1 | 2 | 3;
/** full jars, and what filling this many at a harvest is worth: better things each time */
export const SIZES: readonly { jars: number; at: number }[] = [1, 2, 4].map((jars) => ({ jars, at: jars * JAR }));
export const sizeOf = (n: number): Size => SIZES.filter((s) => n >= s.at).length as Size;
export const jarsIn = (n: number) => Math.floor(n / JAR);
/** in words: "3 jars", or the grams if it never filled one */
export const inJars = (n: number) => { const j = jarsIn(n); return j ? `${j} jar${j > 1 ? 's' : ''}` : `${n}g`; };

export type JarNow = {
  /** grams the winter takes, and how much of that there is so far */
  need: number; fed: number;
  /** what could go in jars if the harvest were now: all of it, however old */
  spare: number;
  /** full jars, and what's in the one being filled */
  jars: number; part: number;
};
/** the honey there is, as jars: the winter eats first */
export function jarNow(pot: number, bees: number, perBee: number): JarNow {
  const need = bees * perBee, fed = Math.min(need, pot), spare = Math.max(0, pot - need);
  return { need, fed, spare, jars: jarsIn(spare), part: spare % JAR };
}
