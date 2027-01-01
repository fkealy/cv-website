// The end of a season: 7 days, then the harvest. The honey in the bank feeds
// the bees through the winter, and some of it can go in a jar instead, which
// is yours to keep. Nothing here is a dice roll: the screen says what will
// happen before you choose it, from the same sums (`afterWinter`).
import { seasonDay, SEASON } from './farm';
import { JAR } from './honey';
import type { Jar, Season } from './saves';

/** honey each bee needs to see the spring */
export const PER_BEE = 16;
/** with too little for a whole jar, it fills in steps of this much */
export const STEP = 10;
/** however short they are, this many always make it */
const FEWEST = 5;

/** nights from a day's evening to the harvest: 0 is tonight */
export const nightsTo = (day: number) => SEASON - 1 - seasonDay(day);
export const isHarvest = (day: number) => nightsTo(day) === 0;
/** the last harvest night before a morning: last night, unless it's been waiting */
export const harvestDay = (day: number) => Math.max(1, day - 1 - ((seasonDay(day - 1) + 1) % SEASON));
/** which season of the hive's life a day is in, from 1 */
export const seasonOf = (day: number) => Math.floor((Math.max(1, day) - 1) / SEASON) + 1;

/** jars are filled whole, or if there isn't a jarful, a bit of one */
export const stepOf = (bank: number) => (bank >= JAR ? JAR : STEP);
/** the most that can go in jars: everything in the bank, however long it's been there */
export const mostOf = (bank: number) => Math.max(0, Math.floor(bank / stepOf(bank)) * stepOf(bank));

export type Winter = { need: number; eaten: number; short: number; lost: number; left: number };
/** what a jar of this size leaves: honey eaten, bees who won't see the spring, and what's left to spend */
export function afterWinter(bank: number, take: number, bees: number, perBee = PER_BEE): Winter {
  const need = bees * perBee, kept = Math.max(0, bank - take), eaten = Math.min(need, kept), short = need - eaten;
  const lost = Math.max(0, Math.min(Math.ceil(short / perBee), Math.floor(bees / 3), bees - FEWEST));
  return { need, eaten, short, lost, left: kept - eaten };
}
/** where it starts: every jar they can spare, and nobody goes hungry by accident */
export const startAt = (bank: number, bees: number, perBee = PER_BEE) => {
  const step = stepOf(bank);
  return Math.max(0, Math.floor((bank - bees * perBee) / step) * step);
};

export const season0 = (from: number): Season => ({ from, honey: 0, flowers: {} });
export const biggest = (jars: Jar[]) => jars.reduce<Jar | undefined>((a, j) => (j.n > (a?.n ?? 0) ? j : a), undefined);

/** how full the front jar looks: brim full once there's a jarful, and to the gram before that */
export const levelOf = (n: number) => (n > 0 ? Math.max(0.06, Math.min(1, n / JAR)) : 0);
