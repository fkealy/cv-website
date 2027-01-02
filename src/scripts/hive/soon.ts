// The last thing every night: 1 thing that's nearly there, so there's always a reason for 1 more day. What's sure to happen
// tomorrow comes first, then whatever's furthest along, then how long it is to the harvest. It's only ever 1, as a
// picture that's as full or as coloured in as the real thing is. It says how things stand and never warns.
import { JAR, type JarNow } from './honey';
import { FULLS } from './runs';
import { outlook } from './winter';

export type Near = {
  key: 'harvest' | 'queen' | 'order' | 'jar' | 'flower' | 'runs';
  /** in capitals, over the picture, and a line under it */
  big: string; say: string;
  /** the flower it's about */
  of?: string;
};
export type Going = {
  /** nights to the harvest from tonight: 1 is tomorrow */
  nights: number;
  jar: JarNow; bees: number; /** what the honey so far would be called */ honey: string;
  /** a queen cell's being built, and it can be seen */
  cell: boolean;
  /** what's coming from the catalogue tomorrow */
  order: string[];
  /** the flowers with a page still to fill: how much more it takes, out of how much, and what the page is */
  flowers: { key: string; name: string; left: number; of: number; page: string }[];
  /** full loads so far, if it's nectar runs */
  fulls?: number;
};
/** how far along something has to be before it's "nearly" */
const NEARLY = 0.5;

export function nearest(g: Going): Near {
  const stands = `${outlook(g.jar, g.bees, g.nights)}.`;
  if (g.nights <= 1) return { key: 'harvest', big: 'Harvest tomorrow', say: stands };
  if (g.cell) return { key: 'queen', big: '1 more night', say: "There's a new queen in the cell. She'll be out tomorrow night if the hive's still full." };
  if (g.order.length) return { key: 'order', big: 'In the post', say: g.order.length > 1 ? `${g.order.length} things from Finders Keepers come tomorrow.` : `Your ${g.order[0]} comes tomorrow.` };
  const all: (Near & { k: number })[] = [];
  const { jar } = g;
  if (jar.fed >= jar.need && jar.part) all.push({ key: 'jar', k: jar.part / JAR, big: `${JAR - jar.part}g to go`, say: `That fills ${jar.jars ? 'another' : 'a'} jar of ${g.honey.toLowerCase()}.` });
  for (const f of g.flowers) all.push({ key: 'flower', of: f.key, k: 1 - f.left / f.of, big: `${f.left} more`, say: `Nectar or pollen, from ${f.name.toLowerCase()}. That fills in “${f.page}” in the field guide.` });
  if (g.fulls && g.fulls < FULLS) all.push({ key: 'runs', k: g.fulls / FULLS, big: `${FULLS - g.fulls} more full load${FULLS - g.fulls > 1 ? 's' : ''}`, say: "Then they'll do a 2nd run every morning." });
  all.sort((a, b) => b.k - a.k);
  // with nothing near and no honey for a jar yet, a flower still makes a better end to the day than an empty one
  const top = all[0]?.k >= NEARLY ? all[0] : jar.fed < jar.need ? all.find((x) => x.key === 'flower') : undefined;
  if (!top) return { key: 'harvest', big: `Harvest in ${g.nights} nights`, say: stands };
  const { k: _, ...it } = top;
  return it;
}
