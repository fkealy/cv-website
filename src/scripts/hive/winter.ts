// The winter, told in bees. Each of them eats 16g of the honey, and the rest is for jars.
// Honey's never spent, so through the week it only goes up and there's nothing to guess: it
// says how many there's honey for so far, and once that's all of them, how the jars are
// coming on. What it's for is decided once, at the harvest. Only there can somebody not
// make it, and frost grows in round the screen (frost.ts) as far as it's bad.
import { JAR, type JarNow } from './honey';

/** how many of them there's winter honey for */
export const fedOf = (j: JarNow, bees: number) => (j.need ? Math.min(bees, Math.floor((j.fed / j.need) * bees + 1e-6)) : bees);
/** how cold it's got, 0 to 1. The most a winter can take is a third of them */
export const coldOf = (bees: number, lost: number) => (lost ? Math.min(1, 0.5 + 0.5 * (lost / Math.max(1, bees / 3))) : 0);
/** nights to the harvest: 0 is tonight */
export const winterIn = (nights: number) => (nights > 1 ? `Winter in ${nights} days` : nights ? 'Winter tomorrow night' : 'Winter tonight');
/** how it stands, and only 1 thing about it */
export const outlook = (j: JarNow, bees: number, nights: number) => {
  const fed = fedOf(j, bees);
  return fed < bees ? `${winterIn(nights)}: <b>${fed} of ${bees}</b> bees fed` : j.jars ? `All fed, and <b>${j.jars} jar${j.jars === 1 ? '' : 's'}</b> so far` : `All fed, and <b>${j.part}g</b> towards a ${JAR}g jar`;
};
export const FLAKE = '<svg class="hg-flake" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v20M3.300 7l17.400 10M3.300 17l17.400-10M9 3.500l3 3 3-3M9 20.500l3-3 3 3M3 11l4-1.200L6 5.700M21 13l-4 1.200 1 4.100M3 13l4 1.200-1 4.100M21 11l-4-1.200 1-4.100"/></svg>';
/** a jar, as full as the one being filled is (0 to 1), in the colour of what's in it */
export const jarPic = (k: number, col: string) => `<svg class="hg-jarpic" viewBox="0 0 24 28" aria-hidden="true"><path d="M4 ${(25 - 16 * k).toFixed(1)}h16V22a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="${col}"/><path d="M6 2h12v4H6zM6 6C4.500 7 4 8 4 9.500V22a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V9.500C20 8 19.500 7 18 6" fill="none" stroke="#f2efe8" stroke-width="1.700" stroke-linejoin="round"/></svg>`;
