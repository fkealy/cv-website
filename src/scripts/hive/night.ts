// What a day came to, worked out once when the last hornet's down. The rules
// (createHiveGame's settleNight) fill one of these in; whatever shows the
// night only reads it, so the screen can change without touching the rules.

/** a bee who didn't see tomorrow */
export type Gone = { n: string; age: number; how: 'fight' | 'age' | 'worn' | 'mites' };
export type NightReport = {
  day: number;
  queen: string;
  /** morning: nectar brought in, and the flowers it came from */
  gathered: number; flowers: string[];
  /** midday: honey made from it, and what was built */
  made: number; spent: number; built: number; cost: number;
  /** afternoon: who came, most first, how many fell to the bees, how many got in, and what they took */
  came: [kind: string, n: number][]; downed: number; inside: number; stolen: number;
  /** guard posts torn down */
  broke?: number;
  /** honey that went into the bank tonight, and what's in there now */
  banked: number; bank: number;
  /** the outpost that stopped the most, and how many */
  best?: [name: string, n: number];
  /** bees raised overnight, how many of them on pollen, and how many there'll be in the morning, queen included */
  raised: number; onPollen: number; tomorrow: number;
  lost: Gone[]; died: Gone[];
  /** how far through a day's wear the morning's flying took them */
  wear: number;
  mites0: number; mites: number;
  /** a queen cell: 1 being built, 2 she's out and it's your choice. tore: it was there, and they took it down */
  cell: 0 | 1 | 2; tore?: boolean;
  /** the queen did something no queen had before her */
  record?: string;
};

export const WHO: Record<string, [one: string, many: string]> = {
  wasp: ['wasp', 'wasps'], hornet: ['Asian hornet', 'Asian hornets'], euro: ['European hornet', 'European hornets'],
  scout: ['hornet scout', 'hornet scouts'], giant: ['giant hornet', 'giant hornets'], prize: ['glowing one', 'glowing ones'],
};
/** how a bee's death reads in the book, when it was the hornets */
export const LOST = 'Lost defending the hive';
export const listOf = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs[0] ?? '');
export const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-GB')} ${n === 1 ? one : many}`;
export const cameTotal = (r: NightReport) => r.came.reduce((a, [, n]) => a + n, 0);

/** The day told back in 3 short parts, in HTML. keeper: their name, already safe, or nothing */
export function storyOf(r: NightReport, keeper: string) {
  const b = (n: number, bad = false) => `<b${bad ? ' class="is-bad"' : ''}>${n.toLocaleString('en-GB')}</b>`;
  // what came in, and what's left of it
  const honey = [r.made > 0 ? `${b(r.made)} made from the morning's nectar.` : 'None made today.'];
  if (r.built) honey.push(`You spent ${b(r.cost)} on ${r.built === 1 ? 'a defence' : `${r.built} defences`}.`);
  if (r.stolen) honey.push(`${b(r.stolen, true)} was stolen.`);
  // who came, and who didn't come back
  const names = r.lost.map((x) => x.n);
  let attack = cameTotal(r) ? `${listOf(r.came.map(([k, n]) => `${b(n)} ${WHO[k][n === 1 ? 0 : 1]}`))}. ${r.inside ? `${b(r.inside, true)} got in.` : 'None got in.'}` : 'Nothing came for the hive.';
  if (names.length) attack += names.length <= 2 ? ` <em>${listOf(names)}</em> died holding the line.` : ` ${b(names.length, true)} bees died holding the line, <em>${names[0]}</em> among them.`;
  let bees = `Queen ${r.queen} laid ${b(r.raised)} more for the morning${r.onPollen ? ', raised on the pollen' : ''}.`;
  if (r.died.length) bees += r.died.length === 1 ? ` <em>${r.died[0].n}</em> died of old age, at ${plural(r.died[0].age, 'day')}.` : ` ${b(r.died.length)} died of old age.`;
  else if (keeper) bees += ` <em>${keeper}</em> shut them in for the night.`;
  if (r.broke) attack += ` ${b(r.broke, true)} guard ${r.broke === 1 ? 'post was' : 'posts were'} torn down. Mend ${r.broke === 1 ? 'it' : 'them'} at midday.`;
  if (r.best) attack += ` <em>${r.best[0]}</em> stopped the most, ${b(r.best[1])}.`;
  return { honey: honey.join(' '), attack, bees };
}
