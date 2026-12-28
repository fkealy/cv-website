// The end of a season: 7 days, then the harvest. The honey in the bank feeds
// the bees through the winter, and some of it can go in a jar instead, which
// is yours to keep. Nothing here is a dice roll: the screen says what will
// happen before you choose it, from the same sums (`afterWinter`).
import { seasonDay, SEASON } from './farm';
import { JAR } from './honey';
import type { Jar, Season } from './saves';

/** honey each bee needs to see the spring */
export const PER_BEE = 8;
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

/** the honey each flower makes: what's on the label, its colour in the jar, and what to know about it */
const HONEY: Record<string, [name: string, col: string, say: string]> = {
  lavender: ['Lavender honey', '#f0c65a', 'Pale gold, and it does taste of lavender.'],
  foxgloves: ['Foxglove honey', '#d99a3c', 'Bumblebees usually get there first.'],
  knapweed: ['Knapweed honey', '#e0a22e', 'Golden, and a bit sharp.'],
  daisies: ['Daisy honey', '#eec04a', 'It takes a lot of daisies.'],
  poppies: ['Poppy honey', '#c98436', 'Poppies are mostly pollen, so this took some doing.'],
  clover: ['Clover honey', '#f4d57c', 'Pale and mild. Goes with anything.'],
  heather: ['Heather honey', '#a8501c', 'So thick it sets like jelly.'],
  gorse: ['Gorse honey', '#cf9430', 'Gorse is mostly pollen, so this took some doing.'],
  willowherb: ['Willowherb honey', '#f5e4ac', 'Almost as clear as water.'],
  borage: ['Borage honey', '#f3e2a0', 'Nearly clear, and slow to set.'],
  dandelions: ['Dandelion honey', '#efac18', 'Strong, and very yellow.'],
  rape: ['Rapeseed honey', '#f2e6c0', 'Sets hard in the comb if you leave it.'],
  apple: ['Apple blossom honey', '#e2ab4c', "Hard to get. The blossom's over in days."],
  bramble: ['Bramble honey', '#e6b858', 'From the hedges.'],
  ivy: ['Ivy honey', '#d8bf80', 'The last of the year, and a bit bitter.'],
};
/** one flower has to be nearly half of it for its name to go on the label, as on a real one */
const ONE = 0.45;
export function honeyOf(flowers: Record<string, number>): { key: string; name: string; col: string; say: string } {
  const all = Object.entries(flowers).filter(([k, n]) => HONEY[k] && n > 0).sort((a, b) => b[1] - a[1]);
  const sum = all.reduce((a, [, n]) => a + n, 0);
  if (!sum) return { key: '', name: 'Honey', col: '#e8a92c', say: '' };
  // the colour's a mix of everything that went in
  const rgb = [1, 3, 5].map((i) => Math.round(all.reduce((a, [k, n]) => a + parseInt(HONEY[k][1].slice(i, i + 2), 16) * (n / sum), 0)));
  const col = `#${rgb.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  const [k, n] = all[0];
  return n / sum >= ONE ? { key: k, name: HONEY[k][0], col, say: HONEY[k][2] } : { key: '', name: 'Wildflower honey', col, say: 'A bit of everything that was out.' };
}

export const season0 = (from: number): Season => ({ from, honey: 0, flowers: {} });
export const biggest = (jars: Jar[]) => jars.reduce<Jar | undefined>((a, j) => (j.n > (a?.n ?? 0) ? j : a), undefined);

/** how full the front jar looks: brim full once there's a jarful, and to the gram before that */
export const levelOf = (n: number) => (n > 0 ? Math.max(0.06, Math.min(1, n / JAR)) : 0);
