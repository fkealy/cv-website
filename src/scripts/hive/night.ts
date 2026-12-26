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
  /** honey that went into the bank tonight, and what's in there now */
  banked: number; bank: number;
  /** bees raised overnight, how many of them on pollen, and how many there'll be in the morning, queen included */
  raised: number; onPollen: number; tomorrow: number;
  lost: Gone[]; died: Gone[];
  /** how far through a day's wear the morning's flying took them */
  wear: number;
  mites0: number; mites: number;
  /** there's a new queen, and she has to go or stay */
  crowded: boolean;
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

/** The day told back, a part at a time, in HTML. keeper: their name, already safe, or nothing */
export function storyOf(r: NightReport, keeper: string) {
  const b = (n: number, bad = false) => `<b${bad ? ' class="is-bad"' : ''}>${n.toLocaleString('en-GB')}</b>`;
  const fl = r.flowers.map((f) => f.toLowerCase());
  const morning = r.gathered > 0
    ? `The swarm brought home ${b(r.gathered)} nectar${fl.length ? `, from the ${listOf(fl.length > 3 ? [...fl.slice(0, 3), 'more'] : fl)}` : ''}.`
    : 'No nectar came home this morning.';
  const midday = `${r.made > 0 ? `Back at the hive it became ${b(r.made)} honey.` : 'There was no new honey.'} ${r.built ? `You spent ${b(r.cost)} on ${r.built === 1 ? 'a defence' : `${r.built} defences`}.` : 'Nothing new was built.'}`;
  const names = r.lost.map((x) => x.n);
  let afternoon = cameTotal(r)
    ? `${listOf(r.came.map(([k, n]) => `${b(n)} ${WHO[k][n === 1 ? 0 : 1]}`))} came for the hive. The swarm brought down ${b(r.downed)}.`
    : 'Nothing came for the hive.';
  if (cameTotal(r)) afternoon += r.inside ? ` ${b(r.inside, true)} got in${r.stolen ? ` and took ${b(r.stolen, true)} honey` : ''}.` : ' None got in.';
  if (names.length) afternoon += names.length <= 3 ? ` <em>${listOf(names)}</em> died holding the line.` : ` ${b(names.length, true)} bees died holding the line, <em>${listOf(names.slice(0, 2))}</em> among them.`;
  const banked = r.made - r.spent;
  let night = `${keeper ? `<em>${keeper}</em> shut the hive up for the night. ` : ''}Queen ${r.queen} laid: ${b(r.raised)} more ${r.raised === 1 ? 'bee' : 'bees'} in the morning${r.onPollen ? ', raised on the pollen' : ''}.`;
  if (r.died.length) night += r.died.length === 1 ? ` <em>${r.died[0].n}</em> died of old age, at ${plural(r.died[0].age, 'day')}.` : ` ${b(r.died.length)} bees died of old age.`;
  if (banked > 0) night += ` ${b(banked)} honey went in the bank.`;
  if (r.wear >= 1.4) night += " A long morning's flying wore their wings.";
  return { morning, midday, afternoon, night };
}
