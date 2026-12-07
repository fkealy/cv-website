// The keeper's notebook: what's kept between visits, and what's written in it.
// Pages fill in as you play: a flower the first time the swarm comes down on
// it, a wasp the first time one comes for the door, a note on hives the first
// time you do the thing it's about. Every queen the colony has had is in it,
// mother to daughter, and every day gets a line.
const KEY = 'fk-door3d';

export type Ups = { brood: boolean; super: boolean; reducer: boolean };
export type Queen = { id: string; n: string; mum: string | null; from: number; end?: string };
export type Save = {
  day: number; honey: number; site: { x: number; z: number; face: number } | null; ups: Ups;
  found: string[]; queens: Queen[]; days: { d: number; text: string }[]; lost: number; best: number;
};
const fresh = (): Save => ({ day: 1, honey: 0, site: null, ups: { brood: false, super: false, reducer: false }, found: [], queens: [], days: [], lost: 0, best: 0 });

export function load(): Save {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || '');
    const f = fresh();
    return { ...f, ...s, ups: { ...f.ups, ...(s.ups || {}) }, found: Array.isArray(s.found) ? s.found : [], queens: Array.isArray(s.queens) ? s.queens : [], days: Array.isArray(s.days) ? s.days : [] };
  } catch { return fresh(); }
}
export const store = (s: Save) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private browsing */ } };
export const wipe = () => { try { localStorage.removeItem(KEY); } catch { /* fine */ } };

const QUEEN_NAMES = ['Matilda', 'Eleanor', 'Philippa', 'Isabella', 'Margaret', 'Catherine', 'Charlotte', 'Adelaide', 'Caroline', 'Augusta', 'Beatrice', 'Constance', 'Henrietta', 'Theodora', 'Alice', 'Joan', 'Cecily', 'Blanche', 'Edith', 'Emma', 'Maud', 'Sophia', 'Louisa', 'Arabella'];
/** beekeepers mark a queen with a dot of paint, a colour for each year; here, one for each generation */
export const MARKS = [{ c: '#f4f1e8', n: 'white' }, { c: '#f2cf1d', n: 'yellow' }, { c: '#d8402c', n: 'red' }, { c: '#4f9a45', n: 'green' }, { c: '#3d6fd0', n: 'blue' }];

export function newQueen(s: Save, mum: Queen | null, day: number): Queen {
  const used = new Set(s.queens.map((q) => q.n.split(' ')[0]));
  const n = QUEEN_NAMES.find((x) => !used.has(x)) ?? `${QUEEN_NAMES[s.queens.length % QUEEN_NAMES.length]} ${['II', 'III', 'IV'][Math.floor(s.queens.length / QUEEN_NAMES.length) % 3]}`;
  const q = { id: `q${s.queens.length + 1}`, n, mum: mum?.id ?? null, from: day };
  s.queens.push(q);
  return q;
}
export const reigning = (s: Save) => [...s.queens].reverse().find((q) => !q.end) ?? null;
export const depth = (s: Save, q: Queen) => { let d = 0; for (let m = s.queens.find((x) => x.id === q.mum); m && d < 50; m = s.queens.find((x) => x.id === m!.mum)) d++; return d; };

// ---------- the pages ----------
export type Entry = { key: string; kind: 'flower' | 'foe' | 'bee' | 'keeping'; name: string; col: string; fact: string; here: string; more?: string };
export const ENTRIES: Entry[] = [
  { key: 'clover', kind: 'flower', name: 'White clover', col: '#eedde2', fact: 'For a long time the biggest source of honey in Britain. It grows low, in lawns and grazed fields.', here: 'Thick on the ground and full of nectar. A good first stop.', more: 'Each head is dozens of small flowers, so a bee can stay on one a while. Its roots take nitrogen out of the air and feed the soil.' },
  { key: 'daisy', kind: 'flower', name: 'Ox-eye daisies', col: '#efeadb', fact: "Flat and open, so anything can land and drink. There isn't much in each one.", here: 'Quick to drink, soon empty.', more: 'The yellow middle is hundreds of tiny flowers packed together. They are often the first wild flowers on a new road verge.' },
  { key: 'buttercup', kind: 'flower', name: 'Buttercups', col: '#f4cc22', fact: 'Bees come to buttercups mostly for pollen. There is only a little nectar in each.', here: 'More pollen than nectar. Pollen is what the young are fed on.', more: 'The whole plant is poisonous, so cattle and horses leave it alone. That is why a grazed field can still be yellow with them.' },
  { key: 'redclover', kind: 'flower', name: 'Red clover', col: '#c94f7c', fact: 'Its nectar is at the bottom of tubes longer than most honeybee tongues. They take what they can reach.', here: 'Far out, and rich if you get there.', more: 'Bumblebees have longer tongues and do much better on it. Farmers sow it for hay and to put goodness back in the soil.' },
  { key: 'bramble', kind: 'flower', name: 'Bramble', col: '#f3dde6', fact: 'In flower for months. The big summer feed in a hedgerow.', here: 'The richest drift in the meadow, and the furthest from the hive.', more: 'There are more than 300 kinds of bramble in Britain. A well-visited flower makes a plump blackberry. A missed one makes a lumpy one.' },
  { key: 'wasp', kind: 'foe', name: 'Common wasp', col: '#f2c21d', fact: 'Late in summer, when their own nest stops feeding them, wasps come to hives for the honey.', here: 'Each one that gets in the door takes honey with her.', more: 'A strong colony keeps guards on the door and sees most of them off. A weak one can be robbed out in a few days.' },
  { key: 'hornet', kind: 'foe', name: 'Asian hornet', col: '#d97f24', fact: 'Hangs about in front of a hive and picks bees out of the air as they come and go. It reached Britain in 2016.', here: 'Takes foragers until you see her off. The heat ball will.' },
  { key: 'heat', kind: 'bee', name: 'Heat ball', col: '#ff8a3c', fact: "Honeybees can cook a hornet. They ball up round her and shiver until it's about 46°C, which they can survive and she can't.", here: 'Fills as the guards stop wasps. Clears everything close to the swarm.' },
  { key: 'queen', kind: 'bee', name: 'The queen', col: '#f5b942', fact: 'A queen never forages. She stays in the hive and can lay up to 2,000 eggs a day in summer.', here: 'If the hive falls, a daughter of hers carries on.', more: 'Any worker egg could have been a queen. The bees make one by feeding the larva royal jelly the whole time it grows.' },
  { key: 'siting', kind: 'keeping', name: 'Where a hive goes', col: '#9cc463', fact: 'Morning sun on the door gets the bees out early. Keep its back to the wind, which in most of Britain comes from the south-west, and keep it off damp ground.', here: 'Sun gives you a longer morning and more foragers. Shelter keeps the wind off the swarm.', more: 'Once a hive is down, leave it there. Move it more than three feet and less than three miles and the foragers fly back to where it used to be.' },
  { key: 'honey', kind: 'keeping', name: 'Making honey', col: '#e8a33a', fact: 'Nectar is mostly water. The bees fan it with their wings until it is under a fifth water, then seal each cell with a wax cap.', here: 'Each morning’s nectar goes in the comb at midday and comes out as honey.' },
  { key: 'reducer', kind: 'keeping', name: 'Entrance reducer', col: '#b98352', fact: 'A block of wood that narrows the door. Fewer bees can get in and out at once, but there is less door for the guards to hold.', here: 'The guards on the door turn some wasps back.' },
  { key: 'brood', kind: 'keeping', name: 'Brood box', col: '#f3ecdc', fact: 'The deep boxes at the bottom of a hive are for the queen to lay in. A second one gives her room, and the colony grows.', here: 'More bees come out to guard the door.' },
  { key: 'super', kind: 'keeping', name: 'The super', col: '#f3ecdc', fact: 'A shallower box on top of the hive, just for honey. Beekeepers put a grid under it so the queen can’t get up to lay there.', here: 'More room to store means more of the nectar ends up as honey.' },
  { key: 'traps', kind: 'keeping', name: 'Wasp traps', col: '#e9d48a', fact: 'A jar of something sweet with a way in and no easy way out. Put out away from the hive in late summer, they thin out the wasps before they find it.', here: 'Each one catches a few wasps before the afternoon. They are used up by the evening.' },
  { key: 'marks', kind: 'keeping', name: 'Marking the queen', col: '#f2cf1d', fact: 'Beekeepers put a dot of paint on a queen so they can find her among the thousands. The colour gives her year: white, yellow, red, green, blue, then round again.', here: 'Each generation in the family tree has its colour.' },
];
export const entry = (k: string) => ENTRIES.find((e) => e.key === k);
