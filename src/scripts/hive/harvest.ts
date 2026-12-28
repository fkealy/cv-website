// The end of a season: 7 days, then the harvest. The honey in the bank feeds
// the bees through the winter, and some of it can go in a jar instead, which
// is yours to keep. Nothing here is a dice roll: the screen says what will
// happen before you choose it, from the same sums (`afterWinter`).
import { seasonDay, SEASON } from './farm';
import type { Jar, Season } from './saves';

/** honey each bee needs to see the spring */
export const PER_BEE = 8;
/** the jar fills in steps of this much */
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

/** the most that can go in the jar: what they made this season, if it's still in the bank */
export const mostOf = (made: number, bank: number) => Math.max(0, Math.floor(Math.min(made, bank) / STEP) * STEP);

export type Winter = { need: number; eaten: number; short: number; lost: number; left: number };
/** what a jar of this size leaves: honey eaten, bees who won't see the spring, and what's left to spend */
export function afterWinter(bank: number, take: number, bees: number): Winter {
  const need = bees * PER_BEE, kept = Math.max(0, bank - take), eaten = Math.min(need, kept), short = need - eaten;
  const lost = Math.max(0, Math.min(Math.ceil(short / PER_BEE), Math.floor(bees / 3), bees - FEWEST));
  return { need, eaten, short, lost, left: kept - eaten };
}
/** where the jar starts: half of what they can spare, so nobody goes hungry by accident */
export const startAt = (made: number, bank: number, bees: number) => {
  const spare = Math.max(0, Math.min(mostOf(made, bank), bank - bees * PER_BEE));
  return Math.floor(spare / 2 / STEP) * STEP;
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

/** how full a jar of this much looks: every bit shows, and it never quite runs over */
const levelOf = (n: number) => (n > 0 ? 0.1 + 0.9 * (1 - Math.exp(-n / 180)) : 0);
let ids = 0;
/** a jar, drawn. `[data-fill]` is the honey in it: `fillJar` moves it */
export function jarSVG(n: number, col: string) {
  const id = `hgj${ids++}`, body = 'M13 25h54c5 4 7 8 7 14v44c0 7-4 10-10 10H16c-6 0-10-3-10-10V39c0-6 2-10 7-14z';
  return `<svg viewBox="0 0 80 98" aria-hidden="true"><defs><clipPath id="${id}"><path d="${body}"/></clipPath></defs>
    <path d="${body}" fill="#fff6df" fill-opacity=".09"/>
    <g clip-path="url(#${id})"><g data-fill style="transform:translateY(${(1 - levelOf(n)) * 66}px)"><rect data-honey x="4" y="27" width="72" height="70" fill="${col}"/><rect x="4" y="27" width="72" height="3" fill="#fff" fill-opacity=".45"/></g><path d="M13 36c-2 3-2 6-2 10v34" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round" fill="none"/></g>
    <path d="${body}" fill="none" stroke="#fff6df" stroke-opacity=".5" stroke-width="1.6"/>
    <rect x="12" y="8" width="56" height="15" rx="3.5" fill="#b5793f"/><path d="M12 13h56M12 18h56" stroke="#7d4d22" stroke-width="1.4"/>
    <rect x="21" y="49" width="38" height="26" rx="2" fill="#fbf4e2"/><path d="M40 54l7 4v8l-7 4-7-4v-8z" fill="${col}" stroke="#4b3320" stroke-width="1.4" data-honey/></svg>`;
}
export const fillJar = (el: Element, n: number) => { const f = el.querySelector<SVGElement>('[data-fill]'); if (f) f.style.transform = `translateY(${(1 - levelOf(n)) * 66}px)`; };
