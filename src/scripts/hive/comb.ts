// Who's in the hive, and what there is to say about each of them.
import { habit, jobOf, TRAITS } from './catalogue';
import { plural } from './night';
import type { Queen, Worker } from './saves';
import type { Part, Sheet } from '../bee-view';

/** the same number between 0 and 1 for the same cell, every time */
export const rnd = (k: number) => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
/** young bees are fuzzy and pale; old foragers go shiny, with frayed wings */
export const lookOf = (w: Worker, age: number) => (age <= 3 ? 'young' : age + (w.worn ?? 0) >= 30 ? 'old' : 'adult');

// ---- what there is to say about each of them ----
export const DO: Record<string, string> = { Cleaner: 'Cleaning out cells so the queen can lay in them.', Nurse: 'Feeding the young.', Builder: 'Making wax and building comb.', Guard: 'Checking everyone who comes to the door.', Forager: 'Out in the meadow for nectar and pollen.' };
// up close: a few true things about the bee you're looking at
const MORE: Record<string, string[]> = {
  Cleaner: ["She's too young to fly and hasn't been outside yet.", 'A cell has to be polished clean before the queen will lay an egg in it.'],
  Nurse: ['Nurses make royal jelly in glands in their heads and feed it to the young.', 'A larva gets fed hundreds of times a day.'],
  Builder: ['Wax comes out of 8 glands under her belly, in tiny flakes.', 'She chews the flakes soft and shapes them into six-sided cells.'],
  Guard: ['Guards smell every bee at the door. Each colony has its own scent.', "Her sting is barbed. If she stings a mammal, it pulls out and she dies."],
  Forager: ['She carries pollen home packed into baskets on her back legs.', "A forager's wings wear out. Most die in the field after 2 or 3 weeks of it."],
};
// labels for the close-up, on the parts they name
const BODY: [Part, string][] = [['antennae', 'Antennae: smell, taste, touch'], ['eyes', '2 big eyes'], ['ocelli', '3 tiny eyes on top, for light'], ['wings', '4 wings, hooked in pairs']];
const JOB_BODY: Record<string, [Part, string]> = {
  Cleaner: ['thorax', 'Still fuzzy: brand new'],
  Nurse: ['headGlands', 'Royal jelly glands in her head'],
  Builder: ['waxGlands', 'Wax glands under her belly'],
  Guard: ['sting', 'Barbed sting'],
  Forager: ['basket', 'Pollen basket on each back leg'],
};
const QUEEN_BODY: [Part, string][] = [['dot', "The beekeeper's paint dot"], ['wings', 'Wings shorter than her body'], ['abdomen', 'Long body for laying eggs'], ['sting', 'Smooth sting: she can use it again'], ['antennae', 'Antennae: smell, taste, touch']];
const JOBS = ['Cleaner', 'Nurse', 'Builder', 'Guard', 'Forager'];
// how long she's got: her life, less what flying and mites have used up
export const lifeLeft = (w: Worker, age: number) => {
  const left = Math.round(w.life - age - (w.worn ?? 0));
  return left <= 1 ? 'her last day or so' : `about ${plural(left, 'day')} left`;
};
/** the pages of the close-up: the queen first, then her daughters, youngest first, as on the comb */
export function beePages(ws: Worker[], q: Queen | null, d: number, spare: number) {
  const keys = [...(q ? ['q'] : []), ...ws.map((_, i) => String(i))];
  const sheet = (i: number): Sheet => {
    const key = keys[i];
    if (key === 'q' && q) {
      const age = Math.max(0, d - q.born);
      return {
        name: `Queen ${q.n}`, kicker: 'Queen', look: 'queen', pollen: false, pins: QUEEN_BODY,
        meta: `${plural(age, 'day')} old${age >= 300 ? ', about a year' : ''} · reigning since day ${q.since} · ${plural(q.raised, 'bee')} raised${spare ? ` · ${plural(spare, 'spare queen')}` : ''}`,
        facts: ['Every worker here is her daughter. A queen can live for several years and lay up to 2,000 eggs a day in summer.', "The bees round her are her court. They feed her, groom her and spread her scent through the hive, which is how the colony knows she's there."],
      };
    }
    const w = ws[Number(key)];
    const age = Math.max(0, d - w.born), job = jobOf(age), worn = age + (w.worn ?? 0) >= 30;
    return {
      name: w.n, kicker: TRAITS[w.t][0], look: age <= 3 ? 'young' : worn ? 'old' : 'adult', pollen: job === 'Forager',
      meta: `${plural(age, 'day')} old · ${job}${w.held ? ` · held ${plural(w.held, 'afternoon')}` : ''}`,
      life: { lived: age + (w.worn ?? 0), total: w.life, note: lifeLeft(w, age) },
      jobs: { list: JOBS, at: JOBS.indexOf(job) },
      facts: [`${habit(w.t, age)} ${DO[job]}`, ...MORE[job]],
      pins: [...BODY, worn && job === 'Forager' ? ['wings', 'Frayed wings: worn out with flying'] as [Part, string] : JOB_BODY[job]],
    };
  };
  return { keys, sheet };
}
