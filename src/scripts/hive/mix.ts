// What's in the honey. Every flower the bees drink from is counted, so a jar
// knows its mix. Nearly half from one flower gets its name on the label, and 3
// quarters makes it pure. That's 1 of 15 to collect, and it's hard: the bees
// have to fly past everything else. Sums only, never dice.
import { GUIDE } from './guide';
import { JAR, type Size, sizeOf } from './honey';
import type { Jar } from './saves';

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
export const HONEYS = Object.keys(HONEY);
/** the colour a flower's honey is */
export const honeyCol = (key: string) => HONEY[key]?.[1] ?? '';
/** what's true of its honey in real life, or '' where the label's only about the game. Poppies make none */
export const honeyFact = (key: string) => (/^(poppies|gorse|daisies|apple|bramble|foxgloves|ivy|rape|heather|lavender)$/.test(key) ? '' : HONEY[key]?.[2] ?? '');
/** as it's said in a sentence: "gorse", "apple blossom" */
export const plain = (key: string) => (key === OLD ? 'older honey' : HONEY[key]?.[0].replace(/ honey$/, '').toLowerCase() ?? key);
/** as a real one: nearly half from one flower gets it a name */
export const NAMED = 0.45;
/** 3 quarters makes it pure. Played with a bot, any flower can do it from the 2nd week, for a lot less honey */
export const PURE = 0.75;
/** honey from before this season. Nobody wrote down what was in it, so it can only water a flower down */
export const OLD = 'old';
const OLD_COL = '#d9952c';
/** a flower, and its share of the honey, 0 to 1 */
export type Part = [key: string, share: number];
export type Honey = { key: string; name: string; col: string; say: string; mix: Part[]; pure: boolean };

/** made: the honey this season. n: how much is going in the jars. More than was made, and the rest is older */
export function honeyOf(flowers: Record<string, number>, made = Infinity, n = 0): Honey {
  const all = Object.entries(flowers).filter(([k, v]) => HONEY[k] && v > 0), sum = all.reduce((a, [, v]) => a + v, 0);
  if (!sum) return { key: '', name: 'Honey', col: '#e8a92c', say: '', mix: [], pure: false };
  const older = n > made ? (n - made) / n : 0;
  const parts = all.map(([k, v]): Part => [k, (v / sum) * (1 - older)]).sort((a, b) => b[1] - a[1]), [k, top] = parts[0];
  const mix: Part[] = older ? [...parts, [OLD, older]] : parts;
  // the colour's a mix of everything that went in
  const rgb = [1, 3, 5].map((i) => Math.round(mix.reduce((a, [f, s]) => a + parseInt((HONEY[f]?.[1] ?? OLD_COL).slice(i, i + 2), 16) * s, 0)));
  const col = `#${rgb.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  const pure = top >= PURE && n >= JAR;
  if (top < NAMED) return { key: '', name: 'Wildflower honey', col, say: 'A bit of everything that was out.', mix, pure: false };
  return { key: k, name: pure ? `Pure ${plain(k)} honey` : HONEY[k][0], col, say: HONEY[k][2], mix, pure };
}

/** the most that could go in jars and still be pure, in whole jars */
export const pureJars = (flowers: Record<string, number>, made: number) => {
  const top = honeyOf(flowers).mix[0]?.[1] ?? 0;
  return top >= PURE ? Math.floor((top * made) / PURE / JAR + 1e-9) : 0;
};
/** what a harvest is worth: a pure one counts as the next size up */
export const worthOf = (n: number, pure: boolean) => Math.min(3, sizeOf(n) + (pure && sizeOf(n) ? 1 : 0)) as Size;

/** whole percents. Rounded down, so it never says 75 before it's pure */
export const pct = (share: number) => Math.floor(share * 100 + 1e-6);
/** in words, the biggest first: "62% gorse, 30% heather, 8% clover" */
export const mixSay = (mix: Part[], most = 3) => {
  if (!mix.length) return '';
  const show = mix.slice(0, mix.length > most ? most - 1 : most), rest = mix.length > show.length;
  let left = 100;
  return [...show.map(([k, s], i) => { const n = !rest && i === show.length - 1 ? left : pct(s); left -= n; return `${n}% ${plain(k)}`; }), ...(rest ? [`${left}% other`] : [])].join(', ');
};
const colOf = (key: string) => GUIDE.find((g) => g.key === key)?.col ?? '#6f6253';
/** the mix as a bar in the flowers' own colours, with a notch where it gets a name and where it's pure */
export const mixBar = (mix: Part[]) => `<span class="hg-mix" aria-hidden="true">${mix.map(([k, s]) => `<i style="flex-grow:${s.toFixed(4)};background:${colOf(k)}"></i>`).join('')}</span>`;

/** every honey there is, and the nearest the family's come to a pure jar of it */
export const collection = (jars: readonly Jar[]) => HONEYS.map((key) => ({
  key, col: HONEY[key][1], pure: jars.some((j) => j.pure && j.key === key),
  best: Math.max(0, ...jars.filter((j) => j.n >= JAR).map((j) => j.mix?.find(([k]) => k === key)?.[1] ?? 0)),
}));
export const pureSoFar = (jars: readonly Jar[]) => collection(jars).filter((c) => c.pure).length;
