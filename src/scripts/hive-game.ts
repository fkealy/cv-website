// Hold the hive: a game at /hive/, out the back of the journey's hive.
//
// Two ways to play.
//
// Days. Each level is a day in the life of the hive, the way it goes for real
// bees with Asian hornets about:
//   morning    the hornets aren't out yet. The swarm flies out over the meadow
//              to the flower patches for nectar, and a forager's waggle dance
//              shows where the next patch is. It's the quiet part of the day:
//              nothing hunts the swarm, there's just the odd drift of spray,
//              and one rich patch that some wasps guard if you want it
//   midday     back at the hive, the nectar's made into honey, and honey buys
//              defences on the rings round it (today's honey plus a little
//              from the bank, so savings can't buy the whole meadow on day 1)
//   afternoon  the hornets come, from down the meadow, and the swarm keeps a
//              half circle in front of the hive and stings whatever comes
//   night      the tally. Honey that wasn't spent goes in the bank and
//              the queen lays, so there's one more bee in the morning
// Lose the hive and that day can be tried again.
//
// Some hornets glow and carry something: bring one down and the hive keeps it.
// Honey charges the heat ball: the swarm balls up and shivers until it's too
// hot for anything near it, which is what real honeybees do to hornets.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Bee } from './bee';
import { openBeeView, type Part, type Sheet } from './bee-view';
import { createApiary3D, type ApHive } from './hive-apiary3d';
import { queenStill, DOTS } from './hive-queen-still';
import { KEEPER_ART } from './hive-keeper-art';

type Opts = {
  bee: Bee;
  env: THREE.Texture;
  texLoader: THREE.TextureLoader;
  root: HTMLElement; // the HUD goes in here
  reduceMotion: boolean;
  exitLabel: string;
  onExit: () => void;
  /** someone else's score, from a shared link: days held */
  beatDays?: number;
  /** who sent it: their queen, the place they ended in, bees at the biggest */
  from?: { q?: string; p?: number; b?: number; k?: string };
};

// ---------------- saved between visits ----------------
// Three save slots, each a whole game: its own colonies, bank, upgrades and
// field guide. Slot 1 keeps the keys from before there were slots, so an old
// save is simply slot 1. The others put -2 or -3 on the end
const SAVE_SLOTS = 3;
const SLOT_KEY = 'fk-hive-slot';
const PLAYED_KEY = 'fk-hive-played';
let slot = (() => { try { const n = Number(localStorage.getItem(SLOT_KEY)); return n >= 1 && n <= SAVE_SLOTS ? n : 1; } catch { return 1; } })();
const keyOf = (k: string, n = slot) => (n === 1 ? k : `${k}-${n}`);
const played = (): Record<string, number> => { try { return JSON.parse(localStorage.getItem(PLAYED_KEY) || '{}') || {}; } catch { return {}; } };
const markPlayed = () => { try { localStorage.setItem(PLAYED_KEY, JSON.stringify({ ...played(), [slot]: Date.now() })); } catch { /* private mode */ } };
const useSlot = (n: number) => { slot = n; try { localStorage.setItem(SLOT_KEY, String(n)); } catch { /* private mode */ } };
const slotEmpty = (n: number) => { try { return !localStorage.getItem(keyOf(SAVE, n)) && !localStorage.getItem(keyOf(WORLD, n)) && !localStorage.getItem(keyOf(RUN, n)); } catch { return true; } };
const wipeSlot = (n: number) => {
  try {
    [SAVE, WORLD, RUN].forEach((k) => localStorage.removeItem(keyOf(k, n)));
    const p = played(); delete p[n]; localStorage.setItem(PLAYED_KEY, JSON.stringify(p));
  } catch { /* private mode */ }
};
// a peek at a slot without switching to it, for the saves list
const peekSlot = (n: number) => {
  const read = (k: string) => { try { return JSON.parse(localStorage.getItem(keyOf(k, n)) || 'null'); } catch { return null; } };
  const s = read(SAVE) as Partial<Save> | null, w = read(WORLD) as World | null;
  const cols = Array.isArray(w?.cols) ? w!.cols : [];
  const run = cols.find((c) => c.id === w!.active) ?? cols[0] ?? null;
  return { run, cols: cols.length, bestDay: s?.bestDay ?? 0, best: s?.best ?? 0, at: played()[n] ?? 0 };
};
const SAVE = 'fk-hive-game';
// the colony: every worker has a name, a habit and an age; so does the queen
// worn: days of life used up early, by flying and by mites
type Worker = { n: string; t: number; born: number; life: number; held: number; worn?: number };
type Queen = { n: string; born: number; since: number; raised: number; id?: string; mum?: string | null };
// every queen there's been, so the colonies have a family tree
type Royal = { id: string; n: string; mum: string | null; at: number; day: number; col: string; end?: string; br?: Breed };
type Fallen = { n: string; age: number; day: number; how: string; at?: number; col?: string };
type Reign = { n: string; days: number; raised: number; how: string };
type Stats = { honey: number; down: number; lost: number; raised: number; days: number };
type Save = { best: number; bestDay: number; bank: number; up: { bees: number; stings: number; heat: number; floor: number; farmer: number }; guide: string[]; worked: Record<string, number>; read: string[]; fallen: Fallen[]; reigns: Reign[]; stats: Stats; places: number[]; line: Royal[]; bought: string[]; tips: string[]; hives: string[] };
const STATS0: Stats = { honey: 0, down: 0, lost: 0, raised: 0, days: 0 };
// one run's own numbers, for the wrap-up at the end of it: the stats, and who came
type Tally = Stats & { came: Record<string, number> };
const tally0 = (): Tally => ({ ...STATS0, came: {} });
const load = (): Save => {
  try {
    const s = JSON.parse(localStorage.getItem(keyOf(SAVE)) || '');
    return { best: s.best || 0, bestDay: s.bestDay || 0, bank: s.bank || 0, up: { bees: s.up?.bees || 0, stings: s.up?.stings || 0, heat: s.up?.heat || 0, floor: s.up?.floor || 0, farmer: s.up?.farmer || 0 }, guide: Array.isArray(s.guide) ? s.guide : [], worked: s.worked && typeof s.worked === 'object' ? s.worked : {}, read: Array.isArray(s.read) ? s.read : [], fallen: Array.isArray(s.fallen) ? s.fallen : [], reigns: Array.isArray(s.reigns) ? s.reigns : [], stats: { ...STATS0, ...(s.stats || {}) }, places: Array.isArray(s.places) ? s.places : [0], line: Array.isArray(s.line) ? s.line : [], bought: Array.isArray(s.bought) ? s.bought : [], tips: Array.isArray(s.tips) ? s.tips : [], hives: Array.isArray(s.hives) ? s.hives : [] };
  } catch {
    return { best: 0, bestDay: 0, bank: 0, up: { bees: 0, stings: 0, heat: 0, floor: 0, farmer: 0 }, guide: [], worked: {}, read: [], fallen: [], reigns: [], stats: { ...STATS0 }, places: [0], line: [], bought: [], tips: [], hives: [] };
  }
};
const store = (s: Save) => { try { localStorage.setItem(keyOf(SAVE), JSON.stringify(s)); markPlayed(); } catch { /* private mode */ } };
// a run of days, saved each morning so a lost day can be tried again
const RUN = 'fk-hive-run';
type TowerKind = 'guard' | 'patch' | 'trap';
type Run = { day: number; base: number; honey: number; reducer: boolean; dmg: number; fireEvery: number; towers: { slot: number; kind: TowerKind; lvl: number }[]; place?: number; queens?: number; moves?: number; bees?: Worker[]; queen?: Queen; id?: string; mites?: number; venomBonus?: number; venomFill?: number; breed?: Breed; hiveKind?: HiveKind; keeper?: Keeper; waggles?: number; tally?: Tally; weak?: boolean; stock?: { day: number; spent: number } };
// Every colony you've founded, each with its own run. A swarm leaves the old
// hive behind with a daughter queen, so the map fills up as you play
const WORLD = 'fk-hive-world';
// away: what happened at the colonies the keeper didn't visit, for the board next morning
type Away = { id: string; q: string; lvl: 0 | 1 | 2 | 3; say: string };
type World = { active: string; cols: Run[]; away?: Away[] };
const newId = () => Math.random().toString(36).slice(2, 8);
const storeWorld = (w: World) => { try { localStorage.setItem(keyOf(WORLD), JSON.stringify(w)); localStorage.removeItem(keyOf(RUN)); markPlayed(); } catch { /* private mode */ } };
// An old single-run save gets moved into the world once and stored straight
// away. (It used to get a new id on every read, so saving it added a copy.)
const loadWorld = (): World => {
  try {
    const w: World = JSON.parse(localStorage.getItem(keyOf(WORLD)) || '');
    if (w && Array.isArray(w.cols)) {
      // tidy up those copies: same queen, same day, one of them never given an id
      const twin = (a: Run, b: Run) => a !== b && a.day === b.day && a.place === b.place && a.queen?.n === b.queen?.n && a.queen?.born === b.queen?.born;
      const cols = w.cols.filter((c) => !(c.id !== w.active && !c.queen?.id && w.cols.some((o) => twin(c, o))));
      if (cols.length !== w.cols.length) { w.cols = cols; storeWorld(w); }
      return w;
    }
  } catch { /* none yet */ }
  try { const r = JSON.parse(localStorage.getItem(keyOf(RUN)) || ''); if (r && r.day) { r.id = r.id || newId(); const w = { active: r.id, cols: [r] }; storeWorld(w); return w; } } catch { /* none */ }
  return { active: '', cols: [] };
};
const loadRun = (): Run | null => { const w = loadWorld(); return w.cols.find((c) => c.id === w.active) ?? null; };
// null gives up the colony you're playing; any others carry on without you
const storeRun = (r: Run | null) => {
  const w = loadWorld();
  if (!r) { w.cols = w.cols.filter((c) => c.id !== w.active); w.active = w.cols[0]?.id ?? ''; }
  else { r.id = r.id || newId(); const i = w.cols.findIndex((c) => c.id === r.id); if (i >= 0) w.cols[i] = r; else w.cols.push(r); w.active = r.id; }
  storeWorld(w);
};
const addColony = (r: Run) => { const w = loadWorld(); w.cols.push(r); storeWorld(w); };

// Workers are all sisters, daughters of the queen. Names and habits are made
// up; the jobs by age and the lifespans are real
const NAMES = ['Ada', 'Agnes', 'Babs', 'Bea', 'Beryl', 'Cass', 'Clem', 'Connie', 'Della', 'Dolly', 'Dot', 'Edie', 'Elsie', 'Enid', 'Fay', 'Flo', 'Freda', 'Gert', 'Greta', 'Gwen', 'Hattie', 'Hazel', 'Hilda', 'Ida', 'Irene', 'Jean', 'Jess', 'Joan', 'Kath', 'Kit', 'Lil', 'Lottie', 'Lou', 'Mabel', 'Madge', 'Mags', 'Maud', 'Nancy', 'Nell', 'Nora', 'Olive', 'Pam', 'Pat', 'Peggy', 'Rita', 'Rose', 'Ruby', 'Sal', 'Shirl', 'Sybil', 'Tess', 'Thea', 'Trudy', 'Una', 'Val', 'Vera', 'Vi', 'Wendy', 'Win', 'Wyn', 'Zelda', 'Bunty', 'Cissie', 'Dilys', 'Effie', 'Glad', 'Hester', 'Ivy', 'Josie', 'Lettice', 'Minnie', 'Ottilie', 'Pearl', 'Queenie', 'Renee', 'Sadie', 'Tilly', 'Violet', 'Winnie', 'Yvonne'];
const QUEEN_NAMES = ['Matilda', 'Eleanor', 'Philippa', 'Isabella', 'Margaret', 'Catherine', 'Charlotte', 'Adelaide', 'Caroline', 'Augusta', 'Beatrice', 'Constance', 'Henrietta', 'Theodora', 'Alice', 'Joan', 'Cecily', 'Blanche', 'Edith', 'Emma', 'Maud', 'Sophia', 'Louisa', 'Arabella'];
const NUMERALS = ['', ' II', ' III', ' IV', ' V', ' VI', ' VII', ' VIII', ' IX', ' X', ' XI', ' XII'];
const TRAITS = [
  ['Brave', 'First out of the door when the hornets come.'],
  ['Fussy', 'Prefers purple flowers. Will settle for others.', 'Already fussy about which cells she cleans.'],
  ['Chatty', 'Dances for longer than she needs to.'],
  ['Tidy', 'Keeps her side of the comb spotless.'],
  ['Sleepy', 'Last out in the morning, every morning.', 'Naps in empty cells when nobody is looking.'],
  ['Nosy', 'Has been to every patch at least twice.', 'Has looked in every cell on the frame.'],
  ['Steady', 'Nothing seems to bother her.'],
  ['Homesick', 'Always first back to the hive.', "Hasn't left the hive yet, and is in no hurry."],
  ['Greedy', 'Drinks a bit on the way home.', 'Helps herself to the honey stores.'],
  ['Bossy', 'Tells the young ones where to stand.'],
] as readonly (readonly [string, string, string?])[];
// a habit, as it shows at her age: some only make sense once she's flying
const habit = (t: number, age: number) => (age < 18 && TRAITS[t][2]) || TRAITS[t][1];
// what a worker does at her age, in a real summer colony
const jobOf = (age: number) => (age <= 2 ? 'Cleaner' : age <= 11 ? 'Nurse' : age <= 17 ? 'Builder' : age <= 21 ? 'Guard' : 'Forager');
const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];

// The field guide: what you've come across so far. Each card is one real
// fact and what it means in the game, and you only get it by running into
// the thing itself. Kept between visits.
type Entry = { key: string; kind: 'flower' | 'foe' | 'bee'; name: string; fact: string; does: string; col: string; more?: [string, string] };
const GUIDE: Entry[] = [
  { key: 'lavender', kind: 'flower', name: 'Lavender', col: '#8a70d6', fact: 'Flowers for weeks through the summer, and bees work it from morning to evening.', does: 'Steady nectar.', more: ['It isn\'t from England at all. English lavender comes from the Mediterranean.', 'Lavender honey is a speciality of Provence, in the south of France.'] },
  { key: 'knapweed', kind: 'flower', name: 'Knapweed', col: '#b0479c', fact: 'One of the best nectar plants in a British meadow.', does: 'Rich in nectar.', more: ['Also called hardheads, after its tough, knobbly flower heads.', 'It flowers from June to September, long after many meadow flowers are over.'] },
  { key: 'daisies', kind: 'flower', name: 'Ox-eye daisies', col: '#efeadb', fact: "Flat and open, so anything can land and drink. There isn't much in each one.", does: 'Quick to drink. Not much in it.', more: ['The yellow middle is hundreds of tiny flowers packed together.', 'Often one of the first wild flowers on a new road verge.'] },
  { key: 'poppies', kind: 'flower', name: 'Poppies', col: '#d63b26', fact: 'No nectar at all. Bees come for the pollen, which is what the young are fed on.', does: 'Pollen only. Pollen means more bees.', more: ['Their seeds can lie in the soil for decades and come up when it\'s dug.', 'Their pollen is dark, nearly black, so the bees come home with sooty legs.'] },
  { key: 'clover', kind: 'flower', name: 'White clover', col: '#eedde2', fact: 'Once the biggest source of honey in Britain. It grows low, in lawns and pasture.', does: 'Rich in nectar.', more: ['It feeds the soil as well. Its roots take nitrogen from the air.', 'Honeybees go for white clover. Red clover\'s flowers are mostly too deep for them.'] },
  { key: 'foxgloves', kind: 'flower', name: 'Foxgloves', col: '#d8679c', fact: 'Built for bumblebees. A honeybee has to climb right in to reach the nectar.', does: 'Slow to drink.', more: ['Every part of it is poisonous. It\'s also where the heart drug digitalis comes from.', 'The spots inside each bell lead a bee in to the nectar.'] },
  { key: 'heather', kind: 'flower', name: 'Heather', col: '#b45ea8', fact: 'Heather honey is so thick it has to be pressed out of the comb rather than spun.', does: 'Rich, but slow to drink.', more: ['Beekeepers carry their hives up onto the moors in August just for it.', 'Ling, the commonest heather, turns whole hillsides purple in late summer.'] },
  { key: 'gorse', kind: 'flower', name: 'Gorse', col: '#f4c41c', fact: 'In flower almost all year. Most of what bees get from it is pollen.', does: 'Mostly pollen.', more: ['Hence the old saying: when gorse is out of bloom, kissing\'s out of fashion.', 'On a warm day its flowers smell of coconut.'] },
  { key: 'willowherb', kind: 'flower', name: 'Rosebay willowherb', col: '#d35a9c', fact: "First to grow back after a fire, which is why it's also called fireweed.", does: 'Good nectar.', more: ['It spread across London\'s bomb sites during the Second World War.', 'Each seed has a tuft of silky hairs and can drift a long way.'] },
  { key: 'apple', kind: 'flower', name: 'Apple blossom', col: '#eec9d4', fact: 'Out for a week or two, then gone. Bees have to be quick.', does: 'Goes over on its own. Get there early.', more: ['Most apple trees can\'t pollinate themselves. They need pollen from a different variety.', 'Some orchards bring hives in each spring just for the blossom.'] },
  { key: 'dandelions', kind: 'flower', name: 'Dandelions', col: '#f5c418', fact: 'Each head is 100 or more tiny flowers, and one of the first big feeds of spring.', does: 'Nectar and some pollen.', more: ['A dandelion closes up at night and in dull weather.', 'Each seed rides its own tiny parachute, and can travel a long way.'] },
  { key: 'borage', kind: 'flower', name: 'Borage', col: '#5b7fe2', fact: 'Refills its nectar within a couple of minutes of being drunk.', does: 'Refills while you wait.', more: ['Its flowers are edible and taste faintly of cucumber.', 'It\'s also called starflower, for the shape of its flowers.'] },
  { key: 'rape', kind: 'flower', name: 'Oilseed rape', col: '#f4d71f', fact: 'Its honey sets hard in the comb within days, so beekeepers take it off quickly.', does: 'Rich in nectar.', more: ['The bright yellow fields of spring are nearly all oilseed rape, grown for cooking oil.', 'One field can keep a hive busy for weeks in April and May.'] },
  { key: 'bramble', kind: 'flower', name: 'Bramble', col: '#f3dde6', fact: 'Flowers for months and is the big summer feed in a hedgerow.', does: 'Good nectar.', more: ['There are more than 300 kinds of bramble in Britain, and experts argue over plenty of them.', 'A well-visited flower makes a full, plump blackberry. A missed one makes a lumpy one.'] },
  { key: 'ivy', kind: 'flower', name: 'Ivy', col: '#c3cc62', fact: 'The last big feed of the year, in autumn. Ivy honey sets rock hard.', does: 'Rich in nectar.', more: ['Ivy doesn\'t feed off the tree it climbs. It just uses it to reach the light.', 'Its berries ripen in winter, when birds have little else to eat.'] },
  { key: 'hornet', kind: 'foe', name: 'Asian hornet', col: '#d97f24', fact: 'Hangs about outside a hive and picks off bees as they fly in and out. It reached Britain in 2016.', does: 'Hunts the swarm, then the hive.' },
  { key: 'euro', kind: 'foe', name: 'European hornet', col: '#c99a3a', fact: "Britain's own hornet. Bigger than the Asian one and slower, and it only takes the odd bee.", does: 'Tough and slow. Hits the hive hard.' },
  { key: 'wasp', kind: 'foe', name: 'Common wasp', col: '#f2c21d', fact: 'Late in summer, wasps raid hives for honey. A narrow entrance is easier for the guards to hold.', does: 'Goes for the honey: each one that reaches the hive takes some. The entrance reducer keeps most out.' },
  { key: 'dance', kind: 'bee', name: 'Waggle dance', col: '#f5b942', fact: 'A forager dances to show the others where the flowers are. The straight run points the way, and the longer it lasts, the further it is.', does: 'Follow the line.' },
  { key: 'heat', kind: 'bee', name: 'Heat ball', col: '#ff8a3c', fact: "Honeybees can cook a hornet. They ball up round it and shiver until it's about 46°C, which they can survive and it can't.", does: 'Clears everything near the swarm.' },
  { key: 'venom', kind: 'bee', name: 'Venom', col: '#f5b942', fact: "A worker's sting is barbed. In a mammal's skin the barbs catch, the sting tears out when she pulls away, and she dies. In another insect it slides back out, so she can sting again.", does: 'Runs low while the swarm stings, and fills again when it stops.' },
  { key: 'swarm', kind: 'bee', name: 'Swarming', col: '#f5b942', fact: 'When a hive gets crowded, the workers raise a new queen. Then the old queen leaves with about half the bees to find a new home.', does: 'Roll 4 to 6 and you go with her.' },
  { key: 'queen', kind: 'bee', name: 'The queen', col: '#f5b942', fact: "A queen never forages. She stays in the hive and can lay up to 2,000 eggs a day in summer.", does: 'She waits at the hive while the swarm goes out.' },
  { key: 'nuc', kind: 'bee', name: 'Nuc', col: '#e0a24a', fact: 'A small box of bees with a spare queen, kept in case a hive loses its own.', does: 'If the hive falls, she takes over.' },
  { key: 'varroa', kind: 'foe', name: 'Varroa mite', col: '#b5523a', fact: "A mite about the size of a pinhead. It rides on adult bees, breeds in the cells with the young, and spreads a virus that leaves bees with crumpled wings.", does: 'Shortens every bee\'s life. Treat for them at night, or swarm: a swarm leaves most of them behind.' },
];
// a real photo of it, from Wikimedia Commons (credits in the guide)
// CREDITS:START
const CREDITS: Record<string, { by: string; licence: string; url: string }> = {
  lavender: { by: "Andrey Butko", licence: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Lavandula_angustifolia_in_Sedovo_1.jpg" },
  knapweed: { by: "Robert Flogaus-Faust", licence: "CC BY 4.0", url: "https://commons.wikimedia.org/wiki/File:Centaurea_nigra_RF.jpg" },
  daisies: { by: "The Cosmonaut", licence: "CC BY-SA 2.5", url: "https://commons.wikimedia.org/wiki/File:Leucanthemum_vulgare.jpeg" },
  poppies: { by: "Robert Flogaus-Faust", licence: "CC BY 4.0", url: "https://commons.wikimedia.org/wiki/File:Papaver_rhoeas_RF.jpg" },
  clover: { by: "Hans Hillewaert", licence: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Trifolium_repens_(inflorescense)_Edit.jpg" },
  foxgloves: { by: "H. Zell", licence: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Digitalis_purpurea_-_Panoramic_trail_-_Northern_Black_Forest_01.jpg" },
  heather: { by: "Dietmar Rabich", licence: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Haltern_am_See,_Westruper_Heide,_Besenheide_--_2025_--_8735.jpg" },
  gorse: { by: "Fernando Losada Rodríguez", licence: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Ulex_europaeus.003_-_Zapateira.JPG" },
  willowherb: { by: "kallerna", licence: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Maitohorsma_(Epilobium_angustifolium).JPG" },
  apple: { by: "George Chernilevsky", licence: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Apple-tree_blossoms_2017_G3.jpg" },
  dandelions: { by: "Ivar Leidus", licence: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Bombus_ruderarius_-_Taraxacum_officinale_-_Keila.jpg" },
  borage: { by: "PROPOLI87", licence: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Borago_officinalis_-_Fior_di_Borraggine.jpg" },
  rape: { by: "Didier Descouens", licence: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:(MHNT)_Brassica_napus_-_Flower.jpg" },
  bramble: { by: "Evelyn Simak", licence: "CC BY-SA 2.0", url: "https://commons.wikimedia.org/wiki/File:Blackberry_(Rubus_fruticosus)_-_flowers_-_geograph.org.uk_-_5798992.jpg" },
  ivy: { by: "Krzysztof Ziarnek (Kenraiz)", licence: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Hedera_helix_kz16.jpg" },
  hornet: { by: "Vespa-Watch", licence: "CC0", url: "https://commons.wikimedia.org/wiki/File:Vespa_velutina_165382529.jpg" },
  euro: { by: "Aconcagua", licence: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:European_hornet_090621.jpg" },
  wasp: { by: "Magne Flåten", licence: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Vespula_vulgaris-m.jpg" },
  dance: { by: "J. Tautz and M. Kleinhenz, Beegroup Würzburg", licence: "CC BY 2.5", url: "https://commons.wikimedia.org/wiki/File:Waggle_dance_photo.png" },
  heat: { by: "Takahashi", licence: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Honeybee_thermal_defence01_cropped.jpg" },
  swarm: { by: "Bob Embleton", licence: "CC BY-SA 2.0", url: "https://commons.wikimedia.org/wiki/File:Swarm_of_Bees,_Watery_Lane_-_geograph.org.uk_-_442465.jpg" },
  nuc: { by: "CityBeeSavers", licence: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Nucleus_hives_CityBeeSavers.jpg" },
  varroa: { by: "Eric Erbe, Christopher Pooley: USDA, ARS, EMU", licence: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Varroa_destructor_on_honeybee_host.jpg" },
  queen: { by: "Scott Bauer, USDA Agricultural Research Service", licence: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Apis_mellifera_scutellata_1355021.jpg" },
};
// CREDITS:END
const STING_PIC = '<svg class="hg-photo" viewBox="0 0 40 40" aria-hidden="true"><path d="M8 20h18l8-0.6v1.2L26 20" fill="none" stroke="#f5b942" stroke-width="2.2" stroke-linecap="round"/><path d="M14 20l-2.4-2.2M18 20l-2.4-2.2M22 20l-2.4-2.2M14 20l-2.4 2.2M18 20l-2.4 2.2M22 20l-2.4 2.2" stroke="#f5b942" stroke-width="1.3" stroke-linecap="round"/></svg>';
const photo = (g: Entry) => g.key === 'venom' ? STING_PIC : `<img class="hg-photo" src="/assets/hive/guide/${g.key}.webp" alt="${g.name}" width="240" height="240" loading="lazy" decoding="async">`;
const glyph = (g: Entry | null) => {
  if (!g) return '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="14" fill="none" stroke="#6b6672" stroke-dasharray="2 3"/><text x="20" y="25" text-anchor="middle" fill="#8b8692" font-size="14">?</text></svg>';
  if (g.kind === 'flower') return `<svg viewBox="0 0 40 40" aria-hidden="true">${[0, 1, 2, 3, 4].map((i) => `<circle cx="${20 + Math.sin(i * 1.2566) * 8}" cy="${20 - Math.cos(i * 1.2566) * 8}" r="7" fill="${g.col}"/>`).join('')}<circle cx="20" cy="20" r="4.5" fill="#f5b942"/></svg>`;
  if (g.kind === 'foe') return `<svg viewBox="0 0 40 40" aria-hidden="true"><g transform="rotate(-30 20 20)"><ellipse cx="18" cy="20" rx="12" ry="6.5" fill="${g.col}"/><path d="M13 13.8v12.4M19 13.6v12.8" stroke="#160c06" stroke-width="2.6"/><circle cx="31" cy="20" r="4.5" fill="#160c06"/><circle cx="32.5" cy="18.8" r="1.4" fill="#ff3a1c"/></g></svg>`;
  return `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 6l12 7v14l-12 7-12-7V13z" fill="none" stroke="${g.col}" stroke-width="2.4"/><circle cx="20" cy="20" r="4.5" fill="${g.col}"/></svg>`;
};

// hive upgrades, bought with banked honey between runs (and at night)
const UPGRADES = [
  { key: 'bees', name: 'Bigger colony', what: (l: number) => `Start with ${5 + (l + 1) * 2} bees`, cost: (l: number) => 40 + l * 40, max: 5 },
  { key: 'stings', name: 'Bigger venom sacs', what: (l: number) => `Venom for ${Math.round((VENOM0 + (l + 1) * VENOM_UP) * 0.4)} seconds of stinging`, cost: (l: number) => 30 + l * 30, max: 5 },
  { key: 'heat', name: 'Warmer hive', what: (l: number) => `Heat ball charges ${(l + 1) * 20}% faster`, cost: (l: number) => 50 + l * 50, max: 4 },
  // a beekeeper's fix: mites that fall off the bees drop through the mesh and can't climb back
  { key: 'floor', name: 'Mesh floor', what: (l: number) => `Mites build up ${(l + 1) * 30}% slower`, cost: (l: number) => 60 + l * 60, max: 2 },
  // what beekeepers actually do about spray: get the farmer to ring first, and shut the bees in that day
  { key: 'farmer', name: 'Word with the farmer', what: (l: number) => (l === 0 ? 'The farmer rings before spraying. Half as much spray' : 'Bees shut in on spray days. No spray at the hive'), cost: (l: number) => 45 + l * 45, max: 2 },
] as const;

// defences, bought with honey at midday
const TOWERS: Record<TowerKind, { name: string; what: string; cost: number[] }> = {
  guard: { name: 'Guard post', what: 'Guard bees that sting anything in reach', cost: [30, 40, 60] },
  patch: { name: 'Propolis', what: 'Sticky ground. Anything crossing it slows right down', cost: [20, 30] },
  trap: { name: 'Hornet trap', what: 'A jar that catches the first few that come close', cost: [25, 35] },
};
const REDUCER_COST = 50;
// a forager's dances, bought at midday: a few at a time, called in the morning when you want one
const DANCE_COST = 15, DANCE_PACK = 3, DANCE_MAX = 9;

// ---- a new colony: which bees, which hive, and the beekeeper ----
// Each kind of honeybee gets one small thing it's really known for. Colonies
// from before there was a choice are a local mix, with nothing extra
type Breed = 'local' | 'amm' | 'buckfast' | 'carnica' | 'ligustica';
type HiveKind = 'skep' | 'national' | 'wbc' | 'topbar';
type Keeper = { hair: number; face: number; suit: number; looks: number; name?: string };
const BREEDS: Record<Breed, { name: string; many: string; latin: string; col: string; band: string; trait: string; fact: string }> = {
  amm: { name: 'British black bee', many: 'British black bees', latin: 'Apis mellifera mellifera', col: '#4a3c30', band: '#1a130d', trait: 'Mornings last 5 seconds longer', fact: "Britain's own honeybee. Dark and hardy, and out foraging on cool, damp days when other bees stay in." },
  buckfast: { name: 'Buckfast', many: 'Buckfast bees', latin: 'Bred in Devon', col: '#c98a3a', band: '#2a1a0c', trait: 'Mites build up a quarter slower', fact: 'Bred by Brother Adam, a monk at Buckfast Abbey, to be gentle and to fight off disease.' },
  carnica: { name: 'Carniolan', many: 'Carniolan bees', latin: 'Apis mellifera carnica', col: '#9a8a76', band: '#231c15', trait: 'Starts with 2 extra bees', fact: 'From the Slovenian Alps. Quiet all winter, then the colony grows fast as soon as spring comes.' },
  ligustica: { name: 'Italian', many: 'Italian bees', latin: 'Apis mellifera ligustica', col: '#e9b44c', band: '#3a2410', trait: '10% more nectar from every flower', fact: 'The most widely kept honeybee in the world. Gentle, and makes a lot of honey.' },
  local: { name: 'Local mix', many: 'A local mix of bees', latin: 'Whatever turned up', col: '#d39a3c', band: '#24170b', trait: 'Nothing extra', fact: 'A bit of everything, like most bees in Britain.' },
};
const BREED_PICKS: Breed[] = ['amm', 'buckfast', 'carnica', 'ligustica'];
// Hives are trade-offs, not upgrades: each is better at one thing and worse at
// another. The skep and the National are there from the start; the other two
// are bought once, with banked honey, and then every new colony can have one
const HIVES: Record<HiveKind, { name: string; short: string; fact: string; up: string; down: string; cost: number }> = {
  national: { name: 'National', short: 'National', fact: 'The square cedar box most British beekeepers use.', up: 'The standard box', down: 'Nothing extra', cost: 0 },
  wbc: { name: 'WBC', short: 'WBC', fact: 'The white garden hive with the pointed roof. Double walls keep the bees warm.', up: 'The hive takes 15% less damage', down: '1 fewer ring to build on', cost: 80 },
  topbar: { name: 'Top bar', short: 'top bar hive', fact: 'A long box with bars across the top. The bees hang their own comb from each one.', up: '1 extra bee every night', down: '10% less honey from nectar', cost: 80 },
  skep: { name: 'Skep', short: 'skep', fact: "Woven straw, the old way. Lovely, and you can't open it to look inside.", up: 'Swarms more, so your map fills faster', down: "You can't see the mite level", cost: 0 },
};
// the ring a WBC hasn't room for: the far right flank
const WBC_NO_RING = 8;
const HIVE_PICKS: HiveKind[] = ['national', 'wbc', 'topbar', 'skep'];
// "Carniolan bees in a WBC". Colonies from before the choice: a local mix in a skep
const breedOf = (r: Run): Breed => (r.breed && r.breed in BREEDS ? r.breed : 'local');
const hiveOf = (r: Run): HiveKind => (r.hiveKind && r.hiveKind in HIVES ? r.hiveKind : 'skep');
// the beekeeper's name, as typed: trimmed, kept short, and safe to put in HTML
const NAME_MAX = 18;
const cleanName = (x?: string) => (x ?? '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
const escHTML = (x: string) => x.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const kindLine = (r: Run) => `${BREEDS[breedOf(r)].many} in a ${HIVES[hiveOf(r)].short}${cleanName(r.keeper?.name) ? `, kept by ${escHTML(cleanName(r.keeper?.name))}` : ''}`;
const KEEPER0: Keeper = { hair: 0, face: 0, suit: 0, looks: 50, name: '' };
// the share card's covers, as the server draws them (src/server/hive-card.ts), and the paper each is on
// and its painting, shown in the picker until the real cover has been drawn
const COVER_PICKS = [
  { key: 'queen', label: 'Queen', paper: '#efeae0', art: '/hive-app/card/queen-hero.webp' },
  { key: 'keeper', label: 'Keeper', paper: '#100e10', art: '/hive-app/card/keeper-stand.webp' },
  { key: 'comb', label: 'Comb', paper: '#f7c21b', art: '/hive-app/card/keeper-frame.webp' },
  { key: 'house', label: 'House', paper: '#efeae0', art: '/hive-app/card/queen-crest.webp' },
] as const;
type CoverKey = (typeof COVER_PICKS)[number]['key'];
const COVER_KEY = 'fk-hive-cover';
// for Randomise: names a beekeeper might have
const KEEPER_NAMES = ['Sam', 'Robin', 'Jo', 'Frankie', 'Alex', 'Hazel', 'Rowan', 'Morgan', 'Ash', 'Charlie', 'Bramble', 'Kit', 'Ellis', 'Jules', 'Sky', 'Billie'];
// the character creator. Every option is real, and every one of them is under the suit
const KEEPER_ROWS: { key: Exclude<keyof Keeper, 'looks' | 'name'>; label: string; under: string; opts: string[] }[] = [
  { key: 'hair', label: 'Hair', under: 'under the hat', opts: ['Short', 'Curly', 'Long', 'Mohican', 'Bald', 'Bun', 'Mullet'] },
  { key: 'face', label: 'Face', under: 'behind the veil', opts: ['Freckles', 'Beard', 'Big grin', 'Moustache', 'Stern', 'Winking'] },
  { key: 'suit', label: 'Suit', under: 'bees go for dark colours', opts: ['White', 'Also white', 'Ivory', 'Brilliant white', 'Eggshell', 'Magnolia'] },
];
// at midday the hive spends today's honey on defences, plus this much from the bank
const FROM_BANK = 40;
// who comes for the hive, by day: wasps first (the raiders every beekeeper
// knows), then the Asian hornet turns up, then Britain's own hornet joins in
const HORNET_DAY = 4;
const EURO_DAY = 7;
// day 1's midday: the beekeeper puts in enough for one defence, so the first
// build teaches building. Only spendable that midday; it never reaches the bank
const STARTER = 30;
// where defences can go: rings in front of the hive, on the hornets' way in
const SLOTS = [
  { a: -0.7, d: 6.4 }, { a: -0.23, d: 6.4 }, { a: 0.23, d: 6.4 }, { a: 0.7, d: 6.4 },
  { a: -0.46, d: 10 }, { a: 0, d: 10 }, { a: 0.46, d: 10 },
  // the flanks, for hornets that come in wide (added last so saved defences keep their rings)
  { a: -0.74, d: 11.5 }, { a: 0.74, d: 11.5 },
].map((s) => ({ ...s, x: Math.sin(s.a) * s.d, z: -Math.cos(s.a) * s.d }));

type Prize = { label: string; apply: () => void };
type Enemy = {
  kind: 'hornet' | 'scout' | 'giant' | 'prize' | 'euro' | 'wasp';
  x: number; z: number; t: number; v: number; weave: number;
  hp: number; hpMax: number; r: number; scale: number; hit: number; alive: boolean;
  hx: number; hz: number; // heading, for drawing
  sick?: number; // seconds of looking sprayed left
  prize?: Prize; tag?: THREE.Sprite; glow?: THREE.Sprite;
  guard?: number; ga?: number; // on guard over a patch in the morning: which, and where round it
};
type Shot = { x: number; z: number; vx: number; vz: number; dmg: number; life: number };
type Drop = { x: number; z: number; y: number; vx: number; vz: number; spin: number };
type Cloud = { x: number; z: number; tx: number; tz: number; r: number; hold: number; sprites: THREE.Sprite[]; tick: number; fade: number; mark: THREE.Mesh; tag: HTMLElement; warned: boolean; wall: boolean; ang: number; half: number; side: number };
type Spark = { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; max: number; col: THREE.Color; g?: number };
type Tower = { slot: number; kind: TowerKind; lvl: number; cd: number; caught: number; obj: THREE.Object3D; fill?: THREE.Mesh };

const MAX_SWARM = 60;
const MAX_GUARDS = 40; // guard bees round the posts, drawn with the swarm
const MAX_ENEMY = 160;
const MAX_SHOT = 900;
const MAX_DROP = 160;
const MAX_SPARK = 1400;
const FLY = 0.7; // how high everything flies
// venom, counted in volleys: it runs down as the swarm stings and fills again
// once it stops, so the swarm can't run out for the day, only for a moment
const VENOM0 = 24, VENOM_UP = 6, VENOM_FILL = 0.3; // the store, each upgrade's extra, and the share of it back a second
const ARC = 3.3; // the swarm's half circle round the hive
const SWEEP = 1.4; // how far round it goes each way, in radians (about 80°): well past where anything comes from, so you can meet the edge of an attack head on
const CAM_TURN = 0.5; // how much of the swarm's turn the view follows, round the hive
const COME = 0.85; // how far round the hornets come from, each way (about 50°): not from the sides, where there's no time to see them
const HIVE_HP = 20;
const HIVE_CELLS = 10; // the hive's health shown as comb cells, 2 each
const FORAGE_T = 40;
const SICK = new THREE.Color('#9fcf6a');
const SPRAY_DMG = 1.2; // hit points a second, to anything flying through spray
const BUILD_T = 30;
const FIELD = 44; // how far out the swarm can forage

export function createHiveGame(o: Opts) {
  const { bee } = o;
  const scene = new THREE.Scene();
  const HAZE = new THREE.Color('#2f2622');
  scene.fog = new THREE.Fog(HAZE, 30, 330); // out to near the ground's far edge, so it fades into the hills with no strip
  scene.environment = o.env;
  scene.environmentIntensity = 0.5;
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 500);
  const hemi = new THREE.HemisphereLight('#ffe1b8', '#2a1c10', 1.5);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffc48a', 2.4);
  sun.position.set(-3, 8, -6);
  scene.add(sun);

  // ---------------- the sky: morning, sunset and night, crossfaded ----------------
  const skyPlane = (name: string, order: number, opaque: boolean) => {
    const t = o.texLoader.load(`/assets/journey/${name}.webp`);
    t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, fog: false, depthWrite: false, transparent: !opaque, opacity: opaque ? 1 : 0 }));
    m.position.z = -390;
    m.renderOrder = order;
    scene.add(m);
    return m;
  };
  const sky = skyPlane('sky', -10, true); // sunset, underneath the others
  const skyAm = skyPlane('sky-morning', -9, false);
  const skyPm = skyPlane('sky-night', -8, false);
  const skies = [sky, skyAm, skyPm];

  // ---------------- the meadow ----------------
  const groundTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 1024;
    const g = c.getContext('2d')!;
    g.fillStyle = '#3d4a1f';
    g.fillRect(0, 0, 1024, 1024);
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 9000; i++) {
      const x = rnd() * 1024, y = rnd() * 1024;
      g.strokeStyle = `hsl(${70 + rnd() * 35}, ${30 + rnd() * 25}%, ${16 + rnd() * 22}%)`;
      g.lineWidth = 1 + rnd() * 2;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (rnd() - 0.5) * 6, y - 6 - rnd() * 14);
      g.stroke();
    }
    const petals = ['#f4f0e6', '#e9a6c4', '#b98ad8', '#f2c94c', '#f6e7a8', '#e7798f'];
    for (let i = 0; i < 500; i++) {
      g.fillStyle = petals[Math.floor(rnd() * petals.length)];
      g.globalAlpha = 0.3 + rnd() * 0.35;
      g.beginPath();
      g.arc(rnd() * 1024, rnd() * 1024, 1.5 + rnd() * 3.5, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(26, 26);
    t.anisotropy = 8;
    return t;
  })();
  // broad light and dark drifts across it, so the grass texture doesn't read as tiles
  const groundGeo = new THREE.PlaneGeometry(400, 400, 160, 160);
  {
    const p = groundGeo.attributes.position as THREE.BufferAttribute;
    const c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = -p.getY(i) - 180;
      const n = 0.5 + 0.22 * Math.sin(x * 0.085 + Math.sin(z * 0.05) * 2) + 0.18 * Math.sin(z * 0.11 + x * 0.03) + 0.1 * Math.sin((x + z) * 0.23);
      c.set([0.78 + n * 0.45, 0.8 + n * 0.38, 0.72 + n * 0.25], i * 3);
    }
    groundGeo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  }
  const ground = new THREE.Mesh(groundGeo, new THREE.MeshStandardMaterial({ map: groundTex, vertexColors: true, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, -180);
  scene.add(ground);
  const paintGeo = (g: THREE.BufferGeometry, hex: string) => {
    const c = new THREE.Color(hex);
    const n = g.attributes.position.count;
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    g.deleteAttribute('uv');
    return g;
  };
  const m4 = new THREE.Matrix4();
  const m4b = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e3 = new THREE.Euler();
  const v3 = new THREE.Vector3();
  const s3 = new THREE.Vector3();
  const col = new THREE.Color();
  const UP = new THREE.Vector3(0, 1, 0);
  const col2 = new THREE.Color();
  // everything that grows moves in the same breeze, in the shader, so none of
  // it costs anything per frame. Taller things sway more, from the ground up.
  const wind = { value: 0 };
  const cloud = { value: 1 }; // how strong the cloud shadows are: none at night
  // Cloud shadows drift across the meadow: broad soft patches of shade,
  // the same on the grass, the flowers, the hedge and the trees.
  const CLOUDS = `
    uniform float uWind;
    uniform float uCloud;
    varying vec2 vGround;
    float cloudShade(vec2 p) {
      p += vec2(uWind * 1.1, uWind * 0.35);
      float n = sin(p.x * 0.045 + sin(p.y * 0.03) * 1.7) + sin(p.y * 0.052 - p.x * 0.021 + 1.3) + 0.6 * sin((p.x + p.y) * 0.09 + 2.1);
      return mix(1.0, 0.6, smoothstep(0.3, 1.3, n) * uCloud);
    }
  `;
  const windy = <M extends THREE.Material>(mat: M, k = 1) => {
    mat.onBeforeCompile = (sh: { uniforms: Record<string, unknown>; vertexShader: string; fragmentShader: string }) => {
      sh.uniforms.uWind = wind;
      sh.uniforms.uCloud = cloud;
      sh.vertexShader = 'uniform float uWind;\nvarying vec2 vGround;\n' + sh.vertexShader
        .replace('#include <begin_vertex>', k ? `#include <begin_vertex>
          #ifdef USE_INSTANCING
            vec3 wp = instanceMatrix[3].xyz;
          #else
            vec3 wp = vec3(0.0);
          #endif
          float sway = sin(uWind * 1.3 + wp.x * 0.31 + wp.z * 0.23) + 0.45 * sin(uWind * 2.7 + wp.x * 0.83 - wp.z * 0.4);
          float hh = max(position.y, 0.0);
          transformed.x += sway * ${(0.06 * k).toFixed(3)} * hh * hh;
          transformed.z += sway * ${(0.035 * k).toFixed(3)} * hh * hh;` : '#include <begin_vertex>')
        .replace('#include <project_vertex>', `#include <project_vertex>
          #ifdef USE_INSTANCING
            vGround = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xz;
          #else
            vGround = (modelMatrix * vec4(transformed, 1.0)).xz;
          #endif`);
      sh.fragmentShader = CLOUDS + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb *= cloudShade(vGround);');
    };
    mat.customProgramCacheKey = () => `meadow-${k}`;
    return mat;
  };
  windy(ground.material as THREE.Material, 0);
  const rand = (a: number, b: number) => a + Math.random() * (b - a);
  const nearRing = (x: number, z: number, r = 2.2) => SLOTS.some((s) => (s.x - x) ** 2 + (s.z - z) ** 2 < r);
  // lumpy, the same way at the same point, so shared corners stay joined
  const jitter = (g: THREE.BufferGeometry, k: number) => {
    const p = g.attributes.position as THREE.BufferAttribute, seed = rand(0, 100);
    const n = (x: number, y: number, z: number, o: number) => { const s = Math.sin((x * 12.99 + y * 78.23 + z * 37.72) * 3.1 + seed + o) * 43758.5; return (s - Math.floor(s)) * 2 - 1; };
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 1 + n(x, y, z, 0) * k;
      p.setXYZ(i, x * f, y * f, z * f);
    }
    return g;
  };
  const solid = (parts: THREE.BufferGeometry[]) => {
    const m = mergeGeometries(parts.map((g) => { g.deleteAttribute('normal'); return g.index ? g.toNonIndexed() : g; }))!;
    m.computeVertexNormals();
    return m;
  };
  // ---- the grass: tufts of blades, thick everywhere the camera goes ----
  const TUFTS = 4000;
  const tuftGeo = (() => {
    const pos: number[] = [], cols: number[] = [];
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + rand(-0.4, 0.4);
      const lean = rand(0.15, 0.4), w = 0.03, cx = Math.cos(a), cz = Math.sin(a), h = rand(0.6, 1);
      pos.push(-cz * w, 0, cx * w, cz * w, 0, -cx * w, cx * lean, h, cz * lean);
      cols.push(0.16, 0.2, 0.07, 0.16, 0.2, 0.07, 0.55, 0.62, 0.26);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    g.computeVertexNormals();
    return g;
  })();
  const tuftMesh = new THREE.InstancedMesh(tuftGeo, windy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), 0.8), TUFTS);
  tuftMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(TUFTS * 3), 3);
  for (let i = 0; i < TUFTS; i++) {
    let x = 0, z = 0;
    for (let k = 0; k < 10; k++) {
      x = rand(-46, 46); z = rand(-50, 7);
      if (Math.hypot(x, z) > 1.6 && !nearRing(x, z, 1.4)) break;
    }
    const near = Math.hypot(x, z) < ARC + 1.5;
    q.setFromAxisAngle(UP, rand(0, 6.3));
    const w = rand(0.5, 0.9);
    m4.compose(v3.set(x, 0, z), q, s3.set(w, near ? rand(0.07, 0.14) : rand(0.16, 0.42), w));
    tuftMesh.setMatrixAt(i, m4);
    tuftMesh.setColorAt(i, col.setHSL(rand(0.17, 0.25), rand(0.35, 0.6), rand(0.32, 0.55)));
  }
  tuftMesh.frustumCulled = false;
  scene.add(tuftMesh);

  // ---- wild flowers, everywhere, for colour. The nectar's in the patches ----
  const FLOWERS = 340;
  const petalHead = (r: number, n: number, y: number, petal: string, eye: string) => {
    const ps: THREE.BufferGeometry[] = [];
    for (let i = 0; i < n; i++) {
      const p = new THREE.CircleGeometry(r * 0.32, 5);
      p.scale(1, 1.9, 1);
      p.translate(0, r * 0.55, 0);
      p.rotateZ((i / n) * Math.PI * 2);
      p.rotateX(-Math.PI / 2 + 0.25);
      ps.push(paintGeo(p, petal));
    }
    const c = new THREE.SphereGeometry(r * 0.3, 6, 4);
    c.scale(1, 0.6, 1);
    ps.push(paintGeo(c, eye));
    ps.forEach((g) => g.translate(0, y, 0));
    return ps;
  };
  const tube = (pts: number[][], r: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(q[0], q[1], q[2]))), 10, r, 5);
  const stemGeo = (h: number, lean = 0, r = 0.016) => {
    const s = new THREE.CylinderGeometry(r * 0.8, r, h, 4);
    s.translate(0, h / 2, 0);
    s.rotateZ(lean);
    return paintGeo(s, '#4f6a2a');
  };
  const flowerGeo = solid([stemGeo(1), ...petalHead(0.13, 7, 1.0, '#e8e4d6', '#e8a92a')]);
  const flowerMesh = new THREE.InstancedMesh(flowerGeo, windy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide })), FLOWERS);
  flowerMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(FLOWERS * 3), 3);
  flowerMesh.frustumCulled = false;
  scene.add(flowerMesh);
  for (let i = 0; i < FLOWERS; i++) {
    let x = 0, z = 0;
    for (let k = 0; k < 20; k++) {
      const a = (Math.random() * 2 - 1) * 1.9, d = 2.2 + Math.pow(Math.random(), 0.7) * 50;
      x = Math.sin(a) * d; z = -Math.cos(a) * d;
      if (!nearRing(x, z)) break;
    }
    const h = Math.hypot(x, z) < ARC + 1.5 ? rand(0.12, 0.27) : rand(0.3, 0.9);
    q.setFromAxisAngle(UP, rand(0, 6.3));
    m4.compose(v3.set(x, 0, z), q, s3.set(1, h, 1));
    flowerMesh.setMatrixAt(i, m4);
    flowerMesh.setColorAt(i, col.set(['#f4f0e6', '#f6d6e4', '#d9c4f0', '#f7e08a', '#f2a7b6', '#ffffff'][i % 6]));
  }

  // ---- the hedge round the meadow, and trees in and behind it ----
  // Foliage: soft round lumps, welded so they shade smooth, coloured by
  // height and by which way they face: shadowed underneath, sunlit on top.
  const lumps = (n: number, spread: number, rad: number, y: number, detail: number) => Array.from({ length: n }, (_, k) => {
    const b = jitter(new THREE.IcosahedronGeometry(rad * (k ? rand(0.65, 0.95) : 1), detail), 0.1);
    if (k) b.translate(rand(-spread, spread), y + rand(-0.2, 0.35) * rad, rand(-spread, spread) * 0.7);
    else b.translate(0, y, 0);
    return b;
  });
  const leafy = (parts: THREE.BufferGeometry[], dark: string, light: string) => {
    const g = mergeVertices(mergeGeometries(parts.map((p) => { for (const a of Object.keys(p.attributes)) if (a !== 'position') p.deleteAttribute(a); return p.index ? p.toNonIndexed() : p; }))!, 1e-4);
    g.computeVertexNormals();
    g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    const pos = g.attributes.position as THREE.BufferAttribute, nor = g.attributes.normal as THREE.BufferAttribute;
    const c = new Float32Array(pos.count * 3), a = new THREE.Color(dark), b = new THREE.Color(light);
    for (let i = 0; i < pos.count; i++) {
      const h = (pos.getY(i) - min.y) / (max.y - min.y || 1);
      const lit = THREE.MathUtils.clamp(nor.getY(i) * 0.5 + 0.5 + nor.getZ(i) * 0.15, 0, 1);
      const k = THREE.MathUtils.clamp(h * 0.55 + lit * 0.55 - 0.1, 0, 1);
      col.copy(a).lerp(b, k * k);
      c.set([col.r, col.g, col.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return g.toNonIndexed();
  };
  const bushGeo = leafy(lumps(5, 0.55, 0.55, 0.42, 1), '#16260d', '#8aa046');
  const treeGeo = (() => {
    const crown = leafy(lumps(7, 0.75, 0.7, 1.95, 2), '#142209', '#9db054');
    const trunk = new THREE.CylinderGeometry(0.09, 0.17, 1.6, 7);
    trunk.translate(0, 0.8, 0);
    trunk.deleteAttribute('uv');
    paintGeo(trunk, '#3b2a1c');
    return mergeGeometries([crown, trunk.toNonIndexed()])!;
  })();
  const leafMat = windy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 0.12);
  const HEDGE_R = FIELD + 4.5; // the hedge is the edge of the meadow: the swarm goes no further
  // Each place has its own edge and its own things growing in and past it.
  // These are the same few meshes moved about: the meadow's hedge and trees,
  // a pale tree for orchard blossom, and low scrub (heather, gorse, bracken)
  // in a near-white green that each bush gets its own colour over.
  const paleGeo = (() => {
    const crown = leafy(lumps(7, 0.8, 0.62, 1.55, 2), '#5a4a4e', '#fff7f4');
    const trunk = new THREE.CylinderGeometry(0.08, 0.15, 1.3, 7);
    trunk.translate(0, 0.65, 0);
    trunk.deleteAttribute('uv');
    paintGeo(trunk, '#4a3324');
    return mergeGeometries([crown, trunk.toNonIndexed()])!;
  })();
  const scrubGeo = leafy(lumps(5, 0.5, 0.45, 0.28, 1), '#26261e', '#f4f1e4');
  const HEDGE = 200, TREES = 120, PALE = 90, SCRUB = 260;
  const hedgeMesh = new THREE.InstancedMesh(bushGeo, leafMat, HEDGE);
  const treeMesh = new THREE.InstancedMesh(treeGeo, leafMat, TREES);
  const paleMesh = new THREE.InstancedMesh(paleGeo, leafMat, PALE);
  const scrubMesh = new THREE.InstancedMesh(scrubGeo, leafMat, SCRUB);
  for (const m of [hedgeMesh, treeMesh, paleMesh, scrubMesh]) {
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count * 3).fill(1), 3);
    m.frustumCulled = false;
    scene.add(m);
  }
  const at = (a: number, r: number) => [Math.sin(a) * r, -Math.cos(a) * r] as const;
  const put = (m: THREE.InstancedMesh, x: number, z: number, sx: number, sy: number, c: string) => {
    if (m.count >= m.instanceMatrix.count) return;
    q.setFromAxisAngle(UP, rand(0, 6.3));
    m4.compose(v3.set(x, 0, z), q, s3.set(sx, sy, sx));
    m.setMatrixAt(m.count, m4);
    m.setColorAt(m.count, col.set(c));
    m.count++;
  };
  const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];
  // the edge of the field: a hedge, with trees standing in it
  const hedgeRing = (tint: string, tall: number) => {
    for (let i = 0; i < HEDGE; i++) {
      const a = -1.8 + (i / HEDGE) * 3.6, r = HEDGE_R + Math.sin(a * 3.1) * 1.2 + rand(-0.5, 0.5);
      const w = rand(1.6, 2.4);
      put(hedgeMesh, ...at(a, r), w, w * rand(0.75, 1.05) * tall, tint);
    }
    for (let i = 0; i < 9; i++) {
      const a = -1.6 + (i / 8) * 3.2 + rand(-0.12, 0.12), s = rand(2.4, 3.6);
      put(treeMesh, ...at(a, HEDGE_R + 1 + Math.sin(a * 3.1) * 1.2), s, s, tint);
    }
  };
  const sceneryFor = (p: number) => {
    for (const m of [hedgeMesh, treeMesh, paleMesh, scrubMesh]) m.count = 0;
    if (p === 1) {
      // the heath: open moor, no hedge. Heather and gorse everywhere, low,
      // thicker at the edge, and a few wind-bent pines a long way off
      for (let i = 0; i < 70; i++) {
        const a = rand(-1.85, 1.85), r = HEDGE_R + rand(-2.5, 3), w = rand(1.1, 2);
        put(scrubMesh, ...at(a, r), w, w * rand(0.6, 0.95), Math.random() < 0.4 ? '#f2c21d' : pick(['#b45ea8', '#9c4d93', '#c879b8']));
      }
      for (let i = 0; i < 110; i++) {
        const a = rand(-1.6, 1.6), r = rand(ARC + 5, HEDGE_R - 2), w = rand(0.5, 1.05);
        put(scrubMesh, ...at(a, r), w, w * rand(0.5, 0.8), Math.random() < 0.25 ? '#e8b81a' : pick(['#b45ea8', '#9c4d93', '#c879b8', '#a8628f']));
      }
      for (let i = 0; i < 70; i++) {
        const a = rand(-1.8, 1.8), r = rand(HEDGE_R + 4, 110), w = rand(1.4, 3);
        put(scrubMesh, ...at(a, r), w, w * 0.6, pick(['#9c4d93', '#7d4a74', '#b45ea8', '#c9a23a']));
      }
      for (let i = 0; i < 7; i++) {
        const s = rand(2.6, 3.6);
        put(treeMesh, ...at(rand(-1.5, 1.5), rand(70, 125)), s * 0.55, s * 1.5, '#7c8c6a');
      }
    } else if (p === 2) {
      // the orchard: the hedge, and past it apple trees in rows, in blossom
      hedgeRing('#e8f0d0', 0.85);
      for (let x = -84; x <= 84; x += 8) {
        for (let z = -112; z <= 30; z += 8) {
          const r = Math.hypot(x, z), a = Math.atan2(x, -z);
          if (r < HEDGE_R + 4 || r > 95 || Math.abs(a) > 1.75) continue;
          const s = rand(1.7, 2.2);
          put(paleMesh, x + rand(-0.4, 0.4), z + rand(-0.4, 0.4), s, s, pick(['#ffffff', '#fbe3ea', '#f6d0dc', '#fff4f6']));
        }
      }
      for (let i = 0; i < 10; i++) { const s = rand(3, 4.4); put(treeMesh, ...at(rand(-1.75, 1.75), rand(100, 140)), s, s, '#ffffff'); }
    } else if (p === 3) {
      // the wood's edge: a tall dark hedge with the wood right behind it,
      // close and thick, and bracken coming out into the field
      hedgeRing('#9aa88a', 1.25);
      for (let i = 0; i < TREES - 9; i++) {
        // thickest on the far side, thinning towards the sides
        const a = rand(-1.8, 1.8) * Math.sqrt(Math.random()), r = HEDGE_R + 2.5 + Math.pow(Math.random(), 1.6) * 55;
        const s = rand(3.6, 5.8);
        put(treeMesh, ...at(a, r), s * rand(0.85, 1.1), s, pick(['#6f8466', '#5d7258', '#82946e', '#58684f']));
      }
      for (let i = 0; i < 90; i++) {
        const a = rand(-1.7, 1.7), r = HEDGE_R - Math.pow(Math.random(), 2) * 14, w = rand(0.7, 1.4);
        put(scrubMesh, ...at(a, r), w, w * rand(0.55, 0.85), pick(['#6f8a3a', '#869b45', '#a0763a', '#7a8f3c']));
      }
    } else {
      // the meadow: a hedge all round, trees in it, more trees far off
      hedgeRing('#ffffff', 1);
      for (let i = 0; i < 25; i++) { const s = rand(3, 4.6); put(treeMesh, ...at(rand(-1.75, 1.75), rand(75, 135)), s, s, '#ffffff'); }
    }
    for (const m of [hedgeMesh, treeMesh, paleMesh, scrubMesh]) { m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true; }
  };
  sceneryFor(0);

  const puffTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d')!;
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  // the swarm's shadow on the grass, so it reads as up in the air
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: puffTex, color: '#000000', transparent: true, opacity: 0.3, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.renderOrder = 1;
  scene.add(shadow);

  // ---- the flower patches: where the nectar is. New ones each morning ----
  type Species = { key: string; name: string; geo: THREE.BufferGeometry; h: [number, number]; mote: string; head?: number; per?: number; nectar: number; sip: number; pollen: number; pb?: number; refill?: boolean; fade?: boolean };
  const clump = (n: number, make: (k: number) => THREE.BufferGeometry[]) => {
    const parts: THREE.BufferGeometry[] = [];
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2, d = k ? 0.16 : 0, h = k ? rand(0.75, 0.95) : 1;
      make(k).forEach((g) => { g.scale(1, h, 1); g.translate(Math.cos(a) * d, 0, Math.sin(a) * d); parts.push(g); });
    }
    return solid(parts);
  };
  // Real flowers, doing what they really do. Nectar's how much is in a patch,
  // sip how fast bees can drink it, pollen the share that's pollen (it feeds
  // the young: more bees). Borage refills; apple blossom goes over on its own.
  const NORMAL = { nectar: 1, sip: 1, pollen: 0 };
  const SPECIES: Species[] = [
    { key: 'lavender', name: 'lavender', h: [0.8, 1.1], mote: '#c9b6ff', ...NORMAL, pb: 0.06, geo: clump(4, (k) => {
      const lean = (k - 1.5) * 0.08;
      const parts = [stemGeo(0.62, lean, 0.012)];
      for (let i = 0; i < 9; i++) {
        const b = new THREE.SphereGeometry(0.045 * (1 - i / 14), 5, 4);
        b.scale(1, 1.4, 1);
        b.translate(0, 0.6 + i * 0.05, 0);
        b.rotateZ(lean);
        parts.push(paintGeo(b, i % 2 ? '#8a70d6' : '#7b5fc9'));
      }
      return parts;
    }) },
    { key: 'foxgloves', name: 'foxgloves', h: [1.2, 1.6], mote: '#ffb3d1', head: 0.72, ...NORMAL, pb: 0.08, sip: 0.45, geo: clump(2, () => {
      const parts = [stemGeo(1, 0, 0.018)];
      for (let i = 0; i < 8; i++) {
        const bell = new THREE.ConeGeometry(0.06, 0.15, 7, 1, true);
        bell.rotateZ(Math.PI + 0.5);
        bell.translate(0.06, 0.42 + i * 0.07, 0);
        bell.rotateY(i * 2.4);
        parts.push(paintGeo(bell, i % 3 ? '#d8679c' : '#c9558c'));
      }
      const bud = new THREE.ConeGeometry(0.025, 0.1, 5);
      bud.translate(0, 1.02, 0);
      parts.push(paintGeo(bud, '#6b8a3a'));
      return parts;
    }) },
    { key: 'knapweed', name: 'knapweed', h: [0.6, 0.9], mote: '#e7a3ff', ...NORMAL, pb: 0.1, nectar: 1.35, geo: clump(4, (k) => {
      const lean = Math.sin(k * 2.1) * 0.15;
      const head = jitter(new THREE.IcosahedronGeometry(0.075, 1), 0.15);
      head.translate(0, 1, 0);
      head.rotateZ(lean);
      const cup = new THREE.SphereGeometry(0.05, 6, 4);
      cup.translate(0, 0.95, 0);
      cup.rotateZ(lean);
      return [stemGeo(0.95, lean, 0.012), paintGeo(head, '#b0479c'), paintGeo(cup, '#3e5422')];
    }) },
    { key: 'daisies', name: 'ox-eye daisies', h: [0.55, 0.8], mote: '#fff1b0', ...NORMAL, pb: 0.12, nectar: 0.8, sip: 1.6, geo: clump(5, (k) => {
      const lean = Math.sin(k * 1.7) * 0.14;
      const ps = [stemGeo(1, lean, 0.012), ...petalHead(0.16, 12, 1, '#e6e1cf', '#e8a92a')];
      ps.slice(1).forEach((g) => g.rotateZ(lean));
      return ps;
    }) },
    { key: 'poppies', name: 'poppies', h: [0.6, 0.85], mote: '#ffc2a0', ...NORMAL, nectar: 0.6, pollen: 1, geo: clump(3, (k) => {
      const lean = Math.sin(k * 2.3) * 0.18;
      const cup = new THREE.CylinderGeometry(0.13, 0.05, 0.11, 9, 1, true);
      cup.translate(0, 1.0, 0);
      cup.rotateZ(lean);
      const eye = new THREE.SphereGeometry(0.04, 6, 4);
      eye.translate(0, 1.0, 0);
      eye.rotateZ(lean);
      return [stemGeo(0.96, lean, 0.012), paintGeo(cup, '#d63b26'), paintGeo(eye, '#1c1410')];
    }) },
    { key: 'clover', name: 'white clover', h: [0.3, 0.42], mote: '#f3e9f0', ...NORMAL, pb: 0.08, nectar: 1.4, geo: clump(6, (k) => {
      const lean = Math.sin(k * 1.9) * 0.2;
      const head = jitter(new THREE.IcosahedronGeometry(0.075, 1), 0.12);
      head.translate(0, 1, 0);
      head.rotateZ(lean);
      const parts = [stemGeo(0.95, lean, 0.014), paintGeo(head, k % 2 ? '#f1ece4' : '#eedde2')];
      for (let i = 0; i < 3; i++) {
        const leaf = new THREE.CircleGeometry(0.07, 6);
        leaf.translate(0, 0.06, 0);
        leaf.rotateX(-Math.PI / 2);
        leaf.rotateY((i / 3) * Math.PI * 2 + k);
        leaf.translate(0, 0.3, 0);
        parts.push(paintGeo(leaf, '#4e7a2e'));
      }
      return parts;
    }) },
    { key: 'heather', name: 'heather', h: [0.55, 0.8], mote: '#e6a6e0', ...NORMAL, pb: 0.08, nectar: 1.7, sip: 0.6, geo: clump(1, () => {
      const base = jitter(new THREE.IcosahedronGeometry(0.42, 1), 0.2);
      base.scale(1.2, 0.55, 1.2);
      base.translate(0, 0.3, 0);
      const parts = [paintGeo(base, '#3d4a28')];
      for (let s = 0; s < 9; s++) {
        const a = s * 2.4, r = 0.12 + (s % 3) * 0.13, lean = (s % 2 ? 1 : -1) * 0.25;
        for (let i = 0; i < 6; i++) {
          const b = new THREE.SphereGeometry(0.035, 5, 4);
          b.translate(Math.cos(a) * r + Math.sin(lean) * i * 0.04, 0.55 + i * 0.075, Math.sin(a) * r);
          parts.push(paintGeo(b, (i + s) % 2 ? '#b45ea8' : '#c97bbb'));
        }
      }
      return parts;
    }) },
    { key: 'gorse', name: 'gorse', h: [0.85, 1.15], mote: '#ffe066', ...NORMAL, nectar: 0.9, pollen: 0.6, geo: clump(1, () => {
      const bush = jitter(new THREE.IcosahedronGeometry(0.5, 2), 0.18);
      bush.scale(1, 0.85, 1);
      bush.translate(0, 0.45, 0);
      const parts = [paintGeo(bush, '#3a5524')];
      for (let i = 0; i < 26; i++) {
        const a = i * 2.39996, y = 0.2 + (i / 26) * 0.75, r = Math.sqrt(Math.max(0, 1 - ((y - 0.45) / 0.45) ** 2)) * 0.5 + 0.01;
        const b = new THREE.SphereGeometry(0.045, 5, 4);
        b.translate(Math.cos(a) * r, y, Math.sin(a) * r);
        parts.push(paintGeo(b, i % 3 ? '#f4c41c' : '#f8d84a'));
      }
      return parts;
    }) },
    { key: 'willowherb', name: 'rosebay willowherb', h: [1.2, 1.55], mote: '#ff9fd0', head: 0.8, ...NORMAL, pb: 0.14, nectar: 1.15, geo: clump(3, (k) => {
      const lean = (k - 1) * 0.06;
      const parts = [stemGeo(1, lean, 0.016)];
      for (let i = 0; i < 11; i++) {
        const f = new THREE.SphereGeometry(0.05 * (1 - i / 16), 5, 4);
        f.scale(1, 0.7, 1);
        f.translate(Math.cos(i * 2.4) * 0.05, 0.6 + i * 0.04, Math.sin(i * 2.4) * 0.05);
        f.rotateZ(lean);
        parts.push(paintGeo(f, i > 8 ? '#a5406e' : i % 2 ? '#d35a9c' : '#e070ad'));
      }
      return parts;
    }) },
    { key: 'borage', name: 'borage', h: [0.6, 0.85], mote: '#a8c0ff', ...NORMAL, pb: 0.08, refill: true, geo: clump(3, (k) => {
      const lean = Math.sin(k * 2.1) * 0.15;
      const parts = [stemGeo(0.95, lean, 0.02)];
      for (let i = 0; i < 4; i++) {
        const head = petalHead(0.1, 5, 0, '#5b7fe2', '#25233a');
        head.forEach((g) => { g.rotateX(0.9 + i * 0.2); g.rotateY(i * 1.7); g.translate(Math.cos(i * 1.7) * 0.08, 0.85 + (i % 2) * 0.1, Math.sin(i * 1.7) * 0.08); g.rotateZ(lean); parts.push(g); });
      }
      return parts;
    }) },
    { key: 'dandelions', name: 'dandelions', h: [0.35, 0.55], mote: '#ffe14a', ...NORMAL, nectar: 0.9, pollen: 0.35, geo: clump(4, (k) => {
      const lean = Math.sin(k * 1.3) * 0.22;
      const ps = [stemGeo(1, lean, 0.014), ...petalHead(0.13, 16, 1, '#f5c418', '#e8a50f')];
      ps.slice(1).forEach((g) => g.rotateZ(lean));
      const leaf = new THREE.CircleGeometry(0.1, 5);
      leaf.scale(0.5, 2.2, 1);
      leaf.rotateX(-Math.PI / 2 + 0.2);
      leaf.translate(0, 0.02, 0.12);
      leaf.rotateY(k * 1.6);
      ps.push(paintGeo(leaf, '#4b6f2a'));
      return ps;
    }) },
    { key: 'rape', name: 'oilseed rape', h: [1.1, 1.4], mote: '#fff06a', ...NORMAL, pb: 0.12, nectar: 1.5, geo: clump(3, (k) => {
      const lean = (k - 1) * 0.07;
      const parts = [stemGeo(0.9, lean, 0.016)];
      for (let i = 0; i < 12; i++) {
        const b = new THREE.SphereGeometry(0.04, 5, 4);
        const r = 0.02 + (i % 4) * 0.025;
        b.translate(Math.cos(i * 2.4) * r, 0.88 + Math.floor(i / 4) * 0.06, Math.sin(i * 2.4) * r);
        b.rotateZ(lean);
        parts.push(paintGeo(b, i % 2 ? '#f4d71f' : '#f9e449'));
      }
      return parts;
    }) },
    { key: 'apple', name: 'apple blossom', h: [1.5, 1.9], mote: '#ffe0ea', head: 0.85, per: 7, ...NORMAL, pb: 0.12, nectar: 1.3, fade: true, geo: clump(1, () => {
      const trunk = new THREE.CylinderGeometry(0.04, 0.07, 0.8, 6);
      trunk.translate(0, 0.4, 0);
      const parts = [paintGeo(trunk, '#4a3424')];
      lumps(6, 0.35, 0.26, 0.85, 1).forEach((b, i) => { b.scale(1, 0.75, 1); parts.push(paintGeo(b, i % 3 === 2 ? '#7d9a4e' : i % 2 ? '#f3e2e7' : '#eec9d4')); });
      return parts;
    }) },
    { key: 'bramble', name: 'bramble', h: [0.7, 1], mote: '#ffd6e6', ...NORMAL, pb: 0.1, nectar: 1.25, geo: clump(3, (k) => {
      const s = k % 2 ? 1 : -1;
      const parts = [paintGeo(tube([[0, 0, 0], [0.1 * s, 0.7, 0.05], [0.35 * s, 0.85, 0.1], [0.55 * s, 0.45, 0.12]], 0.018), '#5b3b34')];
      for (let i = 0; i < 4; i++) {
        const head = petalHead(0.09, 5, 0, '#f3dde6', '#e6d27a');
        const at = [[0.12 * s, 0.78], [0.3 * s, 0.9], [0.45 * s, 0.75], [0.2 * s, 0.6]][i];
        head.forEach((g) => { g.translate(at[0], at[1], 0.08); parts.push(g); });
      }
      return parts;
    }) },
    { key: 'ivy', name: 'ivy', h: [0.8, 1.1], mote: '#e4f08a', ...NORMAL, pb: 0.08, nectar: 1.4, geo: clump(1, () => {
      const parts = lumps(4, 0.35, 0.28, 0.4, 1).map((b) => paintGeo(b, '#1f3a1a'));
      for (let u = 0; u < 7; u++) {
        const a = u * 0.9, r = 0.1 + (u % 3) * 0.12;
        for (let i = 0; i < 5; i++) {
          const b = new THREE.SphereGeometry(0.03, 5, 4);
          b.translate(Math.cos(a) * r + Math.cos(i * 1.26) * 0.05, 0.78 + Math.sin(i * 1.7) * 0.02, Math.sin(a) * r + Math.sin(i * 1.26) * 0.05);
          parts.push(paintGeo(b, '#c3cc62'));
        }
      }
      return parts;
    }) },
  ];
  const PATCHES = 6;
  const workedIn = new Float32Array(SPECIES.length);
  const PER = 22; // clumps in a patch
  const patchMat = windy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }));
  const speciesMesh = SPECIES.map((s) => {
    const m = new THREE.InstancedMesh(s.geo, patchMat, PER * 2);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(PER * 2 * 3).fill(1), 3);
    m.count = 0;
    m.frustumCulled = false;
    scene.add(m);
    return m;
  });
  // ---- places: where the hive is. A swarm moves it on to the next ----
  type Foe = 'hornet' | 'euro' | 'wasp';
  // grass: hue from, hue to, saturation from, to, then lightness from, to. air: a tint over the light and the haze
  type Place = { name: string; short: string; flowers: string[]; foes: Partial<Record<Foe, number>>; ground: string; grass: [number, number, number, number, number, number]; leaf: string; wild: string[]; air: string };
  const PLACES: Place[] = [
    { name: 'the meadow', short: 'Meadow', flowers: ['lavender', 'knapweed', 'daisies', 'poppies', 'clover', 'foxgloves'], foes: { hornet: 1 }, ground: '#ffffff', grass: [0.17, 0.25, 0.35, 0.6, 0.32, 0.55], leaf: '#ffffff', wild: ['#f4f0e6', '#f6d6e4', '#d9c4f0', '#f7e08a', '#f2a7b6', '#ffffff'], air: '#ffffff' },
    { name: 'the heath', short: 'Heath', flowers: ['heather', 'gorse', 'willowherb', 'foxgloves', 'clover'], foes: { hornet: 0.6, euro: 0.4 }, ground: '#b98c86', grass: [0.07, 0.13, 0.25, 0.45, 0.28, 0.46], leaf: '#ffffff', wild: ['#c879b8', '#b45ea8', '#f2c21d', '#c879b8', '#d35a9c', '#b45ea8'], air: '#f2e6f4' },
    { name: 'the orchard', short: 'Orchard', flowers: ['apple', 'dandelions', 'borage', 'rape', 'clover'], foes: { hornet: 0.5, wasp: 0.5 }, ground: '#f4ffd0', grass: [0.2, 0.27, 0.45, 0.7, 0.4, 0.6], leaf: '#ffffff', wild: ['#f5c418', '#ffffff', '#f5c418', '#f5c418', '#f3e2e7', '#ffffff'], air: '#fff6ee' },
    { name: "the wood's edge", short: "Wood's edge", flowers: ['bramble', 'ivy', 'willowherb', 'foxgloves', 'knapweed'], foes: { hornet: 0.4, euro: 0.3, wasp: 0.3 }, ground: '#8a9478', grass: [0.22, 0.32, 0.3, 0.5, 0.24, 0.42], leaf: '#ffffff', wild: ['#f3dde6', '#e070ad', '#c3cc62', '#ffffff', '#d8679c', '#f3dde6'], air: '#dfe9d8' },
  ];
  // where the places sit on the map: next door to two, a long way from one
  const NEAR = [[1, 2], [0, 3], [0, 3], [1, 2]];
  const FAR = [3, 2, 1, 0];
  const MAP_AT = [[112, 196], [116, 74], [296, 200], [292, 78]];
  const MAP_COL = ['#5f8f3e', '#7d5a78', '#7ea24c', '#3f6236'];
  // The map is comb. Each place is a cluster of cells with its own ground:
  // flowers in the meadow, heather on the heath, blossom trees in rows in the
  // orchard, dark trees along the wood's edge. What the colony hasn't seen is
  // empty comb fading into the dark, so there's no telling how far it goes.
  // choose: places you can pick; sel: the one picked; wind: gusts heading off
  // into the fog; fly: the swarm flying from one place to another, and the
  // new place filling in cell by cell as it lands
  let mapN = 0;
  const dirTo = (a: number, b: number) => {
    const dx = MAP_AT[b][0] - MAP_AT[a][0], dy = MAP_AT[b][1] - MAP_AT[a][1];
    return `${dy < -40 ? 'north' : dy > 40 ? 'south' : ''}${Math.abs(dx) > 40 && Math.abs(dy) > 40 ? '-' : ''}${dx > 40 ? 'east' : dx < -40 ? 'west' : ''}`;
  };
  const HR = 8.5, HW = HR * Math.sqrt(3); // cell radius and width
  const hexPts = (r: number) => Array.from({ length: 6 }, (_, k) => { const a = (Math.PI / 3) * k + Math.PI / 6; return `${(Math.cos(a) * r).toFixed(2)},${(Math.sin(a) * r).toFixed(2)}`; }).join(' ');
  const HEX_IN = hexPts(HR * 0.9), HEX_OUT = hexPts(HR * 0.94);
  const mrnd = (k: number) => { const x = Math.sin(k * 91.7 + 13.1) * 43758.5453; return x - Math.floor(x); };
  // every cell in the world, and which place it belongs to (worked out once)
  type Cell = { x: number; y: number; k: number; own: number; d: number[] };
  const CELLS: Cell[] = (() => {
    const out: Cell[] = [];
    for (let r = -14; r < 52; r++) for (let q = -26; q < 46; q++) {
      const x = HW * (q + r / 2), y = HR * 1.5 * r;
      if (x < -140 || x > 560 || y < -120 || y > 420) continue;
      const k = (q + 100) * 1000 + r + 100;
      // how far into each place, 1 at its edge, wobbled so the edges aren't round
      const d = MAP_AT.map(([cx, cy]) => Math.hypot((x - cx) / 74, (y - cy) / 50) - (mrnd(k * 3.1 + cx) - 0.5) * 0.28);
      const best = d.indexOf(Math.min(...d));
      out.push({ x, y, k, own: d[best] < 1 ? best : -1, d });
    }
    return out;
  })();
  // what grows where: ground colour, how many trees, what the trees look like
  const LOOK = [
    { ground: ['#5c8c3a', '#6a9a42', '#527f33'], trees: 0.04, tree: '#3f6a2a', bloom: '' },
    { ground: ['#6e4f6c', '#7d5a78', '#5f445e'], trees: 0.02, tree: '#4d3a3c', bloom: '' },
    { ground: ['#7a9e48', '#86aa52', '#6e9240'], trees: 0.3, tree: '#55803a', bloom: '#f6e3ea' },
    { ground: ['#4a6e3e', '#557a46', '#405f36'], trees: 0.5, tree: '#1f3a1c', bloom: '' },
  ];
  const mapFrame = (vis: number[]) => {
    const xs = vis.map((i) => MAP_AT[i][0]), ys = vis.map((i) => MAP_AT[i][1]);
    const x0 = Math.min(...xs) - 112, x1 = Math.max(...xs) + 112, y0 = Math.min(...ys) - 78, y1 = Math.max(...ys) + 84;
    // keep it from getting too tall and thin, or too wide and flat
    const w = Math.max(x1 - x0, (y1 - y0) * 1.25), h = Math.max(y1 - y0, w / 1.75);
    return [(x0 + x1) / 2 - w / 2, (y0 + y1) / 2 - h / 2, w, h];
  };
  const mapSVG = (opt: { choose?: number[]; sel?: number; wind?: boolean; fly?: [number, number] } = {}) => {
    const w = loadWorld();
    const id = `m${++mapN}`;
    const still = o.reduceMotion;
    const known = (i: number) => save.places.includes(i);
    const fly = opt.fly, to = fly?.[1];
    const arriving = (i: number) => i === to && !known(i) && !still;
    const lit = (i: number) => known(i) || i === to || (!!fly && i === fly[0]);
    const choice = (i: number) => !!opt.choose?.includes(i) && !lit(i);
    const vis = PLACES.map((_, i) => i).filter((i) => lit(i) || choice(i) || (opt.choose?.includes(i) ?? false));
    const [fx, fy, fw, fh] = mapFrame(vis);
    const T0 = 1.7; // when the swarm gets there
    let ground = '', fog = '', trees = '';
    for (const c of CELLS) {
      if (c.x < fx - HW || c.x > fx + fw + HW || c.y < fy - HR * 2 || c.y > fy + fh + HR * 2) continue;
      const tr = `translate(${c.x.toFixed(1)} ${c.y.toFixed(1)})`;
      if (c.own >= 0 && lit(c.own)) {
        const L = LOOK[c.own], pl = PLACES[c.own], v = mrnd(c.k);
        // a new place fills in from the middle out, as the swarm lands
        const anim = arriving(c.own) ? ` class="hg-hx-in" style="animation-delay:${(T0 + c.d[c.own] * 0.9).toFixed(2)}s"` : '';
        let deco = '';
        const tv = mrnd(c.k + 7);
        // trees: the wood's are thick on its far side, the orchard's in rows
        const treeHere = c.own === 2 ? Math.round(c.y / (HR * 1.5)) % 2 === 0 && tv < 0.55 : c.own === 3 ? tv < L.trees + (c.y < MAP_AT[3][1] ? 0.35 : -0.25) : tv < L.trees;
        if (treeHere) {
          deco = `<ellipse rx="${(HR * 0.6).toFixed(1)}" ry="${(HR * 0.3).toFixed(1)}" cy="3" fill="#000" opacity=".3"/><circle r="${(HR * 0.66).toFixed(1)}" cy="-1" fill="${L.tree}" stroke="#0d1a0b" stroke-width=".6"/><circle r="${(HR * 0.32).toFixed(1)}" cx="-1.8" cy="-3" fill="#fff" opacity=".18"/>${L.bloom ? [0, 1, 2].map((n) => `<circle r="1" cx="${((mrnd(c.k + n) - 0.5) * 8).toFixed(1)}" cy="${((mrnd(c.k + n + 4) - 0.5) * 7 - 1).toFixed(1)}" fill="${L.bloom}"/>`).join('') : ''}`;
          trees += `<g transform="${tr}"><g${anim}>${deco}</g></g>`;
          deco = '';
        } else {
          const n = c.own === 1 ? 4 : 1 + Math.floor(mrnd(c.k + 2) * 3);
          deco = Array.from({ length: n }, (_, m) => `<circle r="${(c.own === 1 ? 1.1 : 1.3 + mrnd(c.k + m) * 0.6).toFixed(1)}" cx="${((mrnd(c.k + m + 11) - 0.5) * 10).toFixed(1)}" cy="${((mrnd(c.k + m + 17) - 0.5) * 9).toFixed(1)}" fill="${pl.wild[Math.floor(mrnd(c.k + m + 23) * pl.wild.length)]}"/>`).join('');
        }
        ground += `<g transform="${tr}"><g${anim}><polygon points="${HEX_IN}" fill="${L.ground[Math.floor(v * 3)]}"/>${deco}</g></g>`;
        // under the new place, the empty comb it was before
        if (arriving(c.own)) fog += `<polygon class="hg-hx-fog hg-hx-out" style="animation-delay:${(T0 + c.d[c.own] * 0.9).toFixed(2)}s" transform="${tr}" points="${HEX_OUT}" opacity=".5"/>`;
        continue;
      }
      // a place you could swarm to: its cells outlined, waiting
      if (c.own >= 0 && choice(c.own)) {
        fog += `<polygon class="hg-hx-choice${opt.sel === c.own ? ' is-sel' : ''}" data-cell-of="${c.own}" transform="${tr}" points="${HEX_OUT}"/>`;
        continue;
      }
      // empty comb, fading out the further it is from anything the colony knows
      const near = Math.min(...vis.map((i) => c.d[i]));
      const fade = 1 - (near - 1) / 0.85;
      if (fade > 0.05) fog += `<polygon class="hg-hx-fog" transform="${tr}" points="${HEX_OUT}" opacity="${(Math.min(1, fade) ** 1.6 * 0.45).toFixed(2)}"/>`;
    }
    // flight lines between places the colony knows, and trails off into the fog
    const ROUTES = [[0, 1], [0, 2], [1, 3], [2, 3]];
    const routes = ROUTES.map(([a, b]) => {
      const [ax, ay] = MAP_AT[a], [bx, by] = MAP_AT[b];
      if (lit(a) && lit(b) && !arriving(a) && !arriving(b)) return `<path class="hg-route" d="M${ax} ${ay} L${bx} ${by}"/>`;
      // a trail of dots heading off, getting fainter
      const [sx, sy, ex, ey] = lit(a) && !arriving(a) ? [ax, ay, bx, by] : lit(b) && !arriving(b) ? [bx, by, ax, ay] : [0, 0, 0, 0];
      if (!sx && !sy) return '';
      return Array.from({ length: 7 }, (_, k) => { const t = 0.36 + k * 0.06; return `<circle class="hg-trail" cx="${(sx + (ex - sx) * t).toFixed(1)}" cy="${(sy + (ey - sy) * t).toFixed(1)}" r="1.5" opacity="${(0.6 - k * 0.08).toFixed(2)}"/>`; }).join('');
    }).join('');
    // the names, on labels, and the colonies' skeps
    const pins = vis.map((i) => {
      const [x, y] = MAP_AT[i], pl = PLACES[i];
      const cols = lit(i) ? w.cols.filter((c) => (c.place ?? 0) === i) : [];
      const name = lit(i) ? pl.short : `To the ${dirTo(place, i)}`;
      const sub = lit(i) && !arriving(i) ? (cols.length ? cols.map((c) => `Queen ${c.queen?.n ?? ''}`.trim()).slice(0, 2).join(', ') + (cols.length > 2 ? ` +${cols.length - 2}` : '') : '') : !lit(i) ? (known(i) ? '' : 'Not been yet') : '';
      const nw = name.length * 6.4 + 20;
      const skeps = cols.map((c, k) => `<g class="hg-skep${c.id === w.active ? ' is-active' : ''}" transform="translate(${x - (cols.length - 1) * 14 + k * 28} ${y - 4})">${c.id === w.active ? '<circle class="hg-skep-ring" r="13"/>' : ''}<path d="M-10 7a10 10 0 0 1 20 0z" fill="${c.id === w.active ? '#f5b942' : '#d9a04a'}" stroke="#1a1208" stroke-width="1"/><path d="M-8 3h16M-5.5-1h11" stroke="#8a5a1c" stroke-width="1.3"/><circle cy="5" r="1.8" fill="#1a1208"/></g>`).join('');
      const pinAnim = arriving(i) ? ` class="hg-hx-in" style="animation-delay:${(T0 + 0.8).toFixed(2)}s"` : '';
      return `<g class="hg-pin${choice(i) ? ' is-choice' : ''}${opt.sel === i ? ' is-sel' : ''}"${choice(i) || (opt.choose?.includes(i) ?? false) ? ` data-place="${i}" tabindex="0" role="button" aria-label="${lit(i) ? pl.short : `The place to the ${dirTo(place, i)}`}"` : ''}>
        ${choice(i) ? `<ellipse cx="${x}" cy="${y}" rx="80" ry="54" fill="transparent"/><text class="hg-pin-q" x="${x}" y="${y + 6}">?</text>` : ''}
        ${skeps}
        <g transform="translate(${x} ${y + 26})"><g${pinAnim}><rect x="${-nw / 2}" y="-10" width="${nw}" height="20" rx="10"/><text class="hg-pin-name" y="4.6">${name}</text>${sub ? `<text class="hg-pin-sub" y="21">${sub}</text>` : ''}</g></g>
      </g>`;
    }).join('');
    const wind = opt.wind && !fly ? (() => {
      const [ax, ay] = MAP_AT[place], far = MAP_AT[FAR[place]];
      const dx = far[0] - ax, dy = far[1] - ay, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
      const bx = ax + ux * 170, by = ay + uy * 170;
      return `<path class="hg-wind" d="M${ax} ${ay} Q${(ax + bx) / 2 - uy * 40} ${(ay + by) / 2 + ux * 40} ${bx} ${by}"/>${[0, 1, 2].map((k) => `<path class="hg-gust" d="M${ax + ux * (50 + k * 32) - uy * (22 - k * 14)} ${ay + uy * (50 + k * 32) + ux * (22 - k * 14)} q10 -7 20 0 t20 0" />`).join('')}`;
    })() : '';
    // the swarm on the wing: a cloud of bees, strung out a little, landing at the new place
    const swarmGo = fly ? (() => {
      const [ax, ay] = MAP_AT[fly[0]], [bx, by] = MAP_AT[fly[1]];
      const len = Math.hypot(bx - ax, by - ay), bend = opt.wind ? 80 : 30;
      const path = `M${ax} ${ay - 6} Q${(ax + bx) / 2 - ((by - ay) / len) * bend} ${(ay + by) / 2 + ((bx - ax) / len) * bend - 6} ${bx} ${by - 6}`;
      const bees = Array.from({ length: 22 }, (_, k) => {
        const ox = (mrnd(k + 900) - 0.5) * 20, oy = (mrnd(k + 950) - 0.5) * 13, lag = 0.1 + mrnd(k + 990) * 0.14;
        if (still) return `<circle cx="${bx + ox}" cy="${by + oy - 6}" r="1.8"/>`;
        return `<g transform="translate(${ox.toFixed(1)} ${oy.toFixed(1)})"><circle r="1.8"><animateMotion dur="${T0 + 0.5}s" fill="freeze" path="${path}" keyPoints="0;0;1" keyTimes="0;${lag.toFixed(2)};1" calcMode="spline" keySplines="0 0 1 1;.45 0 .25 1"/><animate attributeName="r" values="1.8;1.2;1.8" dur="${(0.16 + mrnd(k) * 0.12).toFixed(2)}s" repeatCount="indefinite"/></circle></g>`;
      }).join('');
      return `<path class="hg-flightpath${still ? '' : ' is-drawing'}" d="${path}" pathLength="1"/><g class="hg-flyswarm">${bees}</g>`;
    })() : '';
    const vig = `<defs><radialGradient id="${id}v" gradientUnits="userSpaceOnUse" cx="${(fx + fw / 2).toFixed(1)}" cy="${(fy + fh / 2).toFixed(1)}" r="${(Math.max(fw, fh) * 0.62).toFixed(1)}"><stop offset=".55" stop-color="#0d0c10" stop-opacity="0"/><stop offset="1" stop-color="#0d0c10" stop-opacity=".95"/></radialGradient></defs>`;
    const pad = 200;
    return `<svg class="hg-world-map" viewBox="${fx.toFixed(1)} ${fy.toFixed(1)} ${fw.toFixed(1)} ${fh.toFixed(1)}" data-frame="${[fx, fy, fw, fh].map((n) => n.toFixed(1)).join(' ')}" role="img" aria-label="Map">${vig}
      <rect x="${fx - pad}" y="${fy - pad}" width="${fw + pad * 2}" height="${fh + pad * 2}" fill="#100f14"/>
      <g class="hg-fogcells">${fog}</g><g>${ground}</g>${routes}<g>${trees}</g>${wind}${swarmGo}${pins}
      <rect class="hg-vig" x="${fx - pad}" y="${fy - pad}" width="${fw + pad * 2}" height="${fh + pad * 2}" fill="url(#${id}v)"/>
      <g class="hg-compass" transform="translate(${(fx + fw - 18).toFixed(1)} ${(fy + 20).toFixed(1)})"><path d="M0 -9 L3 1 L0 -1 L-3 1z"/><text y="11">N</text></g>
    </svg>`;
  };
  let place = 0;
  const spIndex = (key: string) => SPECIES.findIndex((sp) => sp.key === key);
  // dress the ground, the grass, the wild flowers and the hedge for a place
  const dressPlace = () => {
    const pl = PLACES[place];
    (ground.material as THREE.MeshStandardMaterial).color.set(pl.ground);
    leafMat.color.set(pl.leaf);
    for (let i = 0; i < TUFTS; i++) tuftMesh.setColorAt(i, col.setHSL(rand(pl.grass[0], pl.grass[1]), rand(pl.grass[2], pl.grass[3]), rand(pl.grass[4], pl.grass[5])));
    tuftMesh.instanceColor!.needsUpdate = true;
    for (let i = 0; i < FLOWERS; i++) flowerMesh.setColorAt(i, col.set(pl.wild[i % pl.wild.length]));
    flowerMesh.instanceColor!.needsUpdate = true;
    sceneryFor(place);
    air.set(pl.air);
    setTod(todShown);
    elMapLabel.textContent = pl.short;
  };
  // watch: how many wasps or hornets are guarding it. danced: you read a dance for it, so the bees know the way in and drink it faster
  type Patch = { x: number; z: number; r: number; sp: number; n: number; max: number; known: boolean; seen: number; at: Flower[]; shown: number; watch: number; danced: boolean };
  // one clump in a patch: its own nectar, and where a bee lands on it
  type Flower = { m: number; i: number; mat: THREE.Matrix4; x: number; z: number; hy: number; n: number; max: number; shown: number; on: number };
  const patches: Patch[] = [];
  const MOTES = 18; // pollen rising off each patch
  const moteGeo = new THREE.BufferGeometry();
  const motePos = new Float32Array(PATCHES * MOTES * 3);
  const moteCol = new Float32Array(PATCHES * MOTES * 3);
  const moteSeed = Array.from({ length: PATCHES * MOTES }, () => ({ a: rand(0, 6.3), d: Math.sqrt(Math.random()), ph: Math.random() }));
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  moteGeo.setAttribute('color', new THREE.BufferAttribute(moteCol, 3));
  const motePts = new THREE.Points(moteGeo, new THREE.PointsMaterial({ size: 0.16, map: puffTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }));
  motePts.frustumCulled = false;
  scene.add(motePts);
  const growPatches = () => {
    speciesMesh.forEach((m) => (m.count = 0));
    patches.length = 0;
    const order = PLACES[place].flowers.map(spIndex).sort(() => Math.random() - 0.5);
    for (let p = 0; p < PATCHES; p++) {
      let x = 0, z = 0;
      for (let k = 0; k < 60; k++) {
        // the first one near enough to find, the rest further out, richer the further
        const d = p === 0 ? rand(12.5, 15) : rand(15, FIELD - 3), a = rand(-1.2, 1.2);
        x = Math.sin(a) * d; z = -Math.cos(a) * d;
        if (!patches.some((o) => (o.x - x) ** 2 + (o.z - z) ** 2 < 9 * 9)) break;
      }
      const d = Math.hypot(x, z);
      const sp = order[p % order.length];
      const max = Math.round((7 + d * 0.3 + rand(0, 4)) * SPECIES[sp].nectar);
      const pt: Patch = { x, z, r: rand(2.2, 2.9), sp, n: max, max, known: false, seen: 0, at: [], shown: 1, watch: 0, danced: false };
      const sm = speciesMesh[sp], s = SPECIES[sp];
      for (let i = 0; i < (s.per ?? PER) && sm.count < PER * 2; i++) {
        const a = rand(0, 6.3), rr = pt.r * Math.sqrt(Math.random()) * (i ? 1 : 0);
        q.setFromAxisAngle(UP, rand(0, 6.3));
        const w = rand(0.85, 1.2);
        const fx = x + Math.cos(a) * rr, fz = z + Math.sin(a) * rr, h = rand(s.h[0], s.h[1]) * (1 - (rr / pt.r) * 0.3);
        const mat = new THREE.Matrix4().compose(v3.set(fx, 0, fz), q, s3.set(w, h, w));
        sm.setMatrixAt(sm.count, mat);
        sm.setColorAt(sm.count, col.setRGB(1, 1, 1));
        pt.at.push({ m: sp, i: sm.count, mat, x: fx, z: fz, hy: h * (s.head ?? 1), n: 0, max: 0, shown: 1, on: 0 });
        sm.count++;
      }
      patches.push(pt);
    }
    // From day 2 the furthest patch is guarded, and worth it: more nectar
    // than anywhere else, if the swarm wants to take it off them. Only the
    // one: the morning's meant to be the calm part of the day
    const far = patches.filter((pt) => Math.hypot(pt.x, pt.z) > 24).sort((a, b) => Math.hypot(b.x, b.z) - Math.hypot(a.x, a.z));
    far.slice(0, day >= 2 ? 1 : 0).forEach((pt) => {
      pt.watch = Math.min(4, 2 + Math.floor(day / 4));
      pt.max = pt.n = Math.round(pt.max * 1.6);
    });
    // the patch's nectar, shared out over its flowers
    patches.forEach((pt) => pt.at.forEach((f) => { f.n = f.max = pt.max / pt.at.length; }));
    speciesMesh.forEach((m) => { m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true; });
  };
  // a flower that's been drunk goes over: browner, and droops
  const wilt = (a: Flower, k: number) => {
    {
      const m = speciesMesh[a.m];
      m.setColorAt(a.i, col.setRGB(1, 1, 1).lerp(col2.setRGB(0.55, 0.42, 0.3), k));
      m4.copy(a.mat);
      m4.scale(s3.set(1, 1 - k * 0.25, 1));
      m.setMatrixAt(a.i, m4);
      m.instanceMatrix.needsUpdate = true;
      m.instanceColor!.needsUpdate = true;
    }
  };

  // ---- the air: pollen and dust in the sun, and butterflies ----
  const AIR = 110;
  const airGeo = new THREE.BufferGeometry();
  const airPos = new Float32Array(AIR * 3);
  const airSeed = Array.from({ length: AIR }, () => ({ x: rand(-18, 18), y: rand(1, 4.5), z: rand(-24, 6), ph: rand(0, 6.3) }));
  airGeo.setAttribute('position', new THREE.BufferAttribute(airPos, 3));
  const airMat = new THREE.PointsMaterial({ size: 0.05, map: puffTex, color: new THREE.Color(1.6, 1.4, 0.9), transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const airPts = new THREE.Points(airGeo, airMat);
  airPts.frustumCulled = false;
  scene.add(airPts);
  const wingGeoB = new THREE.CircleGeometry(0.16, 8);
  wingGeoB.scale(1, 0.8, 1);
  wingGeoB.translate(0.15, 0, 0);
  wingGeoB.rotateX(-Math.PI / 2);
  const butterflies = ['#f4f1e6', '#f4f1e6', '#f4f1e6', '#e98a2a', '#e98a2a', '#8fb0ea', '#f2d74e'].map((c) => {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, side: THREE.DoubleSide });
    const wings = [1, -1].map((s) => { const w = new THREE.Mesh(wingGeoB, mat); w.scale.x = s; g.add(w); return w; });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.12, 2, 4), new THREE.MeshStandardMaterial({ color: '#1c1610' }));
    body.rotation.x = Math.PI / 2;
    g.add(body);
    scene.add(g);
    return { g, wings, x: rand(-14, 14), z: rand(-22, 2), ph: rand(0, 6.3) };
  });

  // ---------------- the hive: a straw skep on a board ----------------
  const strawMat = new THREE.MeshStandardMaterial({ color: '#c79a52', roughness: 0.95 });
  const skep = (k = 1) => {
    const g = new THREE.Group();
    for (let i = 0; i < 9; i++) {
      const f = i / 9;
      const r = 0.8 * Math.cos(f * Math.PI * 0.5) + 0.05;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.1, 8, 36), strawMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.13 + Math.sin(f * Math.PI * 0.5) * 0.9;
      ring.scale.z = 1.25;
      g.add(ring);
    }
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 8), strawMat);
    cap.position.y = 1.06;
    g.add(cap);
    const board = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.16, 0.1, 32), new THREE.MeshStandardMaterial({ color: '#5a3c22', roughness: 0.8 }));
    g.add(board);
    const door = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16, 0, Math.PI), new THREE.MeshBasicMaterial({ color: '#120a05' }));
    door.position.set(0, 0.06, -0.9);
    door.rotation.y = Math.PI;
    g.add(door);
    g.scale.setScalar(k);
    return g;
  };
  // the other hives you can pick for a new colony. Each keeps its door
  // facing the meadow, about where the skep's is
  const mat = (color: string, roughness = 0.8) => new THREE.MeshStandardMaterial({ color, roughness });
  const box = (g: THREE.Group, w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    b.position.set(x, y, z);
    g.add(b);
    return b;
  };
  const legs = (g: THREE.Group, w: number, d: number, h: number, m: THREE.Material) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, 0.09, h, 0.09, m, sx * w, h / 2, sz * d);
  };
  const doorMat = new THREE.MeshBasicMaterial({ color: '#120a05' });
  const hiveModels: Record<HiveKind, () => { g: THREE.Group; door: [number, number] }> = {
    skep: () => ({ g: skep(), door: [0.12, -0.95] }),
    national: () => {
      const g = new THREE.Group(), cedar = mat('#b5793f'), cedar2 = mat('#c58a4c'), dark = mat('#4b3320');
      legs(g, 0.55, 0.55, 0.24, dark);
      box(g, 1.3, 0.08, 1.3, dark, 0, 0.28, 0);
      box(g, 1.24, 0.52, 1.24, cedar, 0, 0.58, 0);
      box(g, 1.24, 0.32, 1.24, cedar2, 0, 1.0, 0);
      box(g, 1.42, 0.16, 1.42, mat('#8f949a', 0.45), 0, 1.24, 0);
      box(g, 0.6, 0.07, 0.04, doorMat, 0, 0.36, -0.63);
      box(g, 0.7, 0.04, 0.22, dark, 0, 0.3, -0.75);
      return { g, door: [0.37, -0.68] };
    },
    wbc: () => {
      const g = new THREE.Group(), white = mat('#a9a79f', 0.95), dark = mat('#4b3320');
      legs(g, 0.48, 0.48, 0.22, dark);
      box(g, 1.2, 0.1, 1.2, white, 0, 0.27, 0);
      // the lifts, each one flared at the bottom
      [0.32, 0.62, 0.92].forEach((y, i) => {
        box(g, 1.18 - i * 0.02, 0.28, 1.18 - i * 0.02, white, 0, y + 0.1, 0);
        box(g, 1.3 - i * 0.02, 0.06, 1.3 - i * 0.02, white, 0, y, 0);
      });
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.02, 0.5, 4), white);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 1.43;
      g.add(roof);
      box(g, 0.08, 0.14, 0.08, white, 0, 1.72, 0);
      box(g, 0.5, 0.07, 0.04, doorMat, 0, 0.36, -0.66);
      box(g, 0.66, 0.04, 0.24, white, 0, 0.3, -0.76);
      return { g, door: [0.37, -0.7] };
    },
    topbar: () => {
      const g = new THREE.Group(), wood = mat('#a8743f'), dark = mat('#4b3320');
      legs(g, 0.85, 0.32, 0.42, dark);
      box(g, 2.0, 0.5, 0.9, wood, 0, 0.67, 0);
      // a long ridge roof: a 3-sided cylinder laid on its side, ridge up
      const roofGeo = new THREE.CylinderGeometry(0.62, 0.62, 2.12, 3);
      roofGeo.rotateY(Math.PI / 2);
      const roof = new THREE.Mesh(roofGeo, mat('#6f7b5a', 0.6));
      roof.rotation.z = Math.PI / 2;
      roof.scale.set(0.5, 1, 1);
      roof.position.y = 1.08;
      g.add(roof);
      [-0.3, 0, 0.3].forEach((x) => {
        const hole = new THREE.Mesh(new THREE.CircleGeometry(0.06, 12), doorMat);
        hole.position.set(x, 0.56, -0.46);
        hole.rotation.y = Math.PI;
        g.add(hole);
      });
      return { g, door: [0.56, -0.5] };
    },
  };
  const hive = new THREE.Group();
  scene.add(hive);
  // the entrance reducer, when there is one: a strip of wood across the door
  const reducerMesh = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.14, 0.1), new THREE.MeshStandardMaterial({ color: '#7a5532', roughness: 0.7 }));
  reducerMesh.position.set(0, 0.12, -0.95);
  reducerMesh.visible = false;
  scene.add(reducerMesh);
  let hiveShown: HiveKind | '' = '';
  const setHiveLook = (k: HiveKind) => {
    if (k === hiveShown) return;
    hiveShown = k;
    hive.children.slice().forEach((c: THREE.Object3D) => { hive.remove(c); c.traverse((m: THREE.Object3D) => { if (m instanceof THREE.Mesh) m.geometry.dispose(); }); });
    const { g, door } = hiveModels[k]();
    // the boxes are bigger than a skep: a bit smaller, so they don't fill the view
    const sc = k === 'skep' ? 1 : 0.78;
    g.scale.multiplyScalar(sc);
    hive.add(g);
    reducerMesh.position.set(0, door[0] * sc, door[1] * sc - 0.02);
    reducerMesh.scale.setScalar(sc);
  };
  setHiveLook('skep');

  // ---------------- rings, where defences go ----------------
  const ringGeo = new THREE.RingGeometry(0.85, 1, 6);
  ringGeo.rotateX(-Math.PI / 2);
  const rings = SLOTS.map((s) => {
    const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.6, 0.6), transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false }));
    m.position.set(s.x, 0.04, s.z);
    m.rotation.y = Math.PI / 6;
    scene.add(m);
    return m;
  });
  // at midday an empty ring is a socket of comb with a + in it, so it reads as
  // somewhere to build before you've touched anything
  const socketGeo = new THREE.CircleGeometry(0.85, 6);
  socketGeo.rotateX(-Math.PI / 2);
  const plusTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    g.fillStyle = '#fff';
    g.fillRect(28, 12, 8, 40);
    g.fillRect(12, 28, 40, 8);
    return new THREE.CanvasTexture(c);
  })();
  const plusGeo = new THREE.PlaneGeometry(0.9, 0.9);
  plusGeo.rotateX(-Math.PI / 2);
  const sockets = SLOTS.map((s) => {
    const fill = new THREE.Mesh(socketGeo, new THREE.MeshBasicMaterial({ color: '#f5b942', transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false }));
    fill.position.set(s.x, 0.035, s.z);
    fill.rotation.y = Math.PI / 6;
    const plus = new THREE.Mesh(plusGeo, new THREE.MeshBasicMaterial({ map: plusTex, color: new THREE.Color(2, 1.5, 0.6), transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false }));
    plus.position.set(s.x, 0.05, s.z);
    scene.add(fill, plus);
    return { fill, plus };
  });
  // how far the defence you're looking at reaches, drawn round its ring
  const reach = new THREE.Group();
  const reachLine = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 96), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.15, 0.45), transparent: true, opacity: 0.75, depthWrite: false, toneMapped: false, fog: false }));
  const reachFill = new THREE.Mesh(new THREE.CircleGeometry(1, 72), new THREE.MeshBasicMaterial({ color: '#f5b942', transparent: true, opacity: 0.07, depthWrite: false, toneMapped: false, fog: false }));
  reachLine.rotation.x = reachFill.rotation.x = -Math.PI / 2;
  reachLine.position.y = 0.07; reachFill.position.y = 0.06;
  reach.add(reachFill, reachLine);
  reach.visible = false;
  scene.add(reach);

  // ---------------- insects, instanced ----------------
  const stripes = (bands: string[]) => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 16;
    const x = c.getContext('2d')!;
    bands.forEach((b, i) => { x.fillStyle = b; x.fillRect((i * 256) / bands.length, 0, 256 / bands.length + 1, 16); });
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  // stripes run along the abdomen from the tail (u = 0) to the waist (u = 1)
  const stripeUV = (g: THREE.BufferGeometry) => {
    g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    const pos = g.attributes.position as THREE.BufferAttribute;
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - min.x) / (max.x - min.x), 0.5);
    return g;
  };
  // wings: clear, veined, with a faint rainbow sheen, fading out at the edges
  const wingUV = (g: THREE.BufferGeometry) => {
    g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    const pos = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - min.x) / (max.x - min.x), (pos.getY(i) - min.y) / (max.y - min.y));
    return g;
  };
  const wingTex = (() => {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 128;
    const x = c.getContext('2d')!;
    const gr = x.createLinearGradient(0, 128, 0, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0.55)');
    gr.addColorStop(0.5, 'rgba(225,235,255,0.32)');
    gr.addColorStop(0.8, 'rgba(255,220,240,0.24)');
    gr.addColorStop(1, 'rgba(255,255,255,0.12)');
    x.fillStyle = gr;
    x.fillRect(0, 0, 64, 128);
    x.strokeStyle = 'rgba(40,30,20,0.75)';
    x.lineWidth = 2;
    x.beginPath();
    x.moveTo(32, 128); x.bezierCurveTo(26, 80, 22, 40, 26, 6); // the leading vein
    x.moveTo(32, 128); x.bezierCurveTo(40, 90, 44, 60, 40, 30);
    x.moveTo(26, 70); x.lineTo(40, 58);
    x.moveTo(24, 40); x.lineTo(40, 34);
    x.stroke();
    x.lineWidth = 3;
    x.strokeStyle = 'rgba(40,30,20,0.5)';
    x.beginPath(); x.ellipse(32, 64, 30, 62, 0, 0, Math.PI * 2); x.stroke();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  // a warm rim of light round the edges, as if the sun's behind them: lifts
  // them off the grass at any size
  const rimmed = <M extends THREE.MeshStandardMaterial>(m: M, rim: string, k: number) => {
    const rc = new THREE.Color(rim);
    m.onBeforeCompile = (sh: { fragmentShader: string }) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float rimF = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.5);
        totalEmissiveRadiance += vec3(${rc.r.toFixed(3)}, ${rc.g.toFixed(3)}, ${rc.b.toFixed(3)}) * rimF * ${k.toFixed(2)};`);
    };
    m.customProgramCacheKey = () => `rim-${rim}-${k}`;
    return m;
  };
  type Geo = { ab: THREE.BufferGeometry; front: THREE.BufferGeometry; wing: THREE.BufferGeometry; eyes?: THREE.BufferGeometry };
  // a honeybee, nose to +x, about 1 unit long
  const beeGeo = (): Geo => {
    const ab = new THREE.SphereGeometry(0.22, 16, 12);
    ab.scale(0.5 / 0.22, 0.82, 0.82);
    ab.translate(-0.28, -0.02, 0);
    stripeUV(ab);
    const th = new THREE.SphereGeometry(0.17, 14, 10);
    th.translate(0.06, 0.02, 0);
    const hd = new THREE.SphereGeometry(0.13, 14, 10);
    hd.translate(0.3, 0, 0);
    const parts = [paintGeo(th, '#5a3a16'), paintGeo(hd, '#16110b')];
    [-1, 1].forEach((k) => {
      // big dark eyes, feelers, and legs folded under with pollen on the back pair
      const eye = new THREE.SphereGeometry(0.07, 10, 8);
      eye.scale(0.7, 1.2, 0.6);
      eye.translate(0.33, 0.03, 0.09 * k);
      parts.push(paintGeo(eye, '#050407'));
      parts.push(paintGeo(tube([[0.4, 0.06, 0.04 * k], [0.47, 0.2, 0.08 * k], [0.6, 0.22, 0.14 * k]], 0.012), '#16110b'));
      for (let l = 0; l < 3; l++) {
        const x0 = 0.12 - l * 0.1;
        parts.push(paintGeo(tube([[x0, -0.1, 0.05 * k], [x0 - 0.02, -0.2, 0.16 * k], [x0 - 0.1 - l * 0.06, -0.3, 0.13 * k]], 0.016), '#1e150c'));
      }
      const pollen = new THREE.SphereGeometry(0.05, 8, 6);
      pollen.translate(-0.12, -0.28, 0.12 * k);
      parts.push(paintGeo(pollen, '#f2b330'));
    });
    const front = mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)))!;
    const s = new THREE.Shape();
    s.absellipse(0, 0.4, 0.16, 0.42, 0, Math.PI * 2, false, 0);
    const wing = wingUV(new THREE.ShapeGeometry(s, 12));
    wing.rotateZ(0.5); // swept back
    wing.rotateX(Math.PI / 2); // flat, out to +z
    wing.translate(0.04, 0.12, 0);
    return { ab, front, wing };
  };
  // the Asian hornet, the one after British bees, and nothing cuddly about
  // it: a long tapered body that ends in a sting, a hunched black thorax, a
  // wide orange face with big eyes, splayed jaws, elbowed feelers and long
  // yellow legs trailing under it. Nose to +x, about 1.1 units long.
  type HornetLook = { head: string; thorax: string; jaw: string; legs: string; bulk: number };
  const ASIAN: HornetLook = { head: '#c0681f', thorax: '#1b110b', jaw: '#e0902e', legs: '#d9a838', bulk: 1 };
  // Britain's own hornet: bigger and heavier, chestnut-red up front, mostly yellow behind
  const EURO: HornetLook = { head: '#c25a26', thorax: '#6e2a12', jaw: '#e8b040', legs: '#8a3a18', bulk: 1.18 };
  const hornetGeo = (look: HornetLook = ASIAN): Geo => {
    const prof = [[0, -0.66], [0.04, -0.62], [0.1, -0.54], [0.16, -0.42], [0.2, -0.28], [0.2, -0.14], [0.16, -0.04], [0.08, 0.03], [0.03, 0.05], [0, 0.06]].map(([r, y]) => new THREE.Vector2(r, y));
    const ab = new THREE.LatheGeometry(prof, 16);
    ab.scale(look.bulk, 1, 0.88 * look.bulk);
    ab.rotateZ(-Math.PI / 2); // along +x
    ab.translate(-0.12, -0.04, 0);
    stripeUV(ab);
    const parts: THREE.BufferGeometry[] = [];
    const th = new THREE.SphereGeometry(0.17, 14, 10);
    th.scale(1.15 * look.bulk, 1.1 * look.bulk, 0.95 * look.bulk);
    th.translate(0.06, 0.03, 0);
    parts.push(paintGeo(th, look.thorax));
    const hd = new THREE.SphereGeometry(0.14, 14, 10);
    hd.scale(0.75, 0.95, 1.2);
    hd.translate(0.3, 0.0, 0);
    parts.push(paintGeo(hd, look.head));
    const sting = new THREE.ConeGeometry(0.022, 0.16, 6);
    sting.rotateZ(Math.PI / 2); // point -x
    sting.translate(-0.84, -0.05, 0);
    parts.push(paintGeo(sting, '#120a06'));
    const eyes: THREE.BufferGeometry[] = [];
    [-1, 1].forEach((k) => {
      const eye = new THREE.SphereGeometry(0.07, 12, 8);
      eye.scale(0.75, 1.4, 0.7);
      eye.translate(0.33, 0.04, 0.115 * k);
      eyes.push(eye);
      // jaws: curved, open, pointing in
      parts.push(paintGeo(tube([[0.38, -0.07, 0.07 * k], [0.47, -0.1, 0.08 * k], [0.5, -0.1, 0.01 * k]], 0.022), look.jaw));
      parts.push(paintGeo(tube([[0.37, 0.09, 0.04 * k], [0.43, 0.25, 0.08 * k], [0.62, 0.3, 0.2 * k]], 0.013), '#140c08'));
      for (let l = 0; l < 3; l++) {
        const x0 = 0.13 - l * 0.08;
        parts.push(paintGeo(tube([[x0, -0.1, 0.06 * k], [x0 - 0.04, -0.2, 0.17 * k], [x0 - 0.2 - l * 0.1, -0.36, 0.17 * k], [x0 - 0.34 - l * 0.14, -0.44, 0.12 * k]], 0.017), look.legs)); // trailing back under the body
      }
    });
    const front = mergeGeometries(parts)!;
    const s = new THREE.Shape();
    s.absellipse(0, 0.42, 0.12, 0.46, 0, Math.PI * 2, false, 0);
    const wing = wingUV(new THREE.ShapeGeometry(s, 12));
    wing.rotateZ(1.0); // laid well back
    wing.rotateX(Math.PI / 2);
    wing.translate(0.06, 0.15, 0);
    return { ab, front, wing, eyes: mergeGeometries(eyes)! };
  };
  // the common wasp: smaller and slimmer than either hornet, hard and shiny
  // rather than furry, lemon yellow and black in sharp bands, with the pinched
  // waist, a yellow face with a black anchor mark on it, yellow legs and
  // smoky wings folded lengthwise. Nose to +x, about 0.9 units long
  const waspGeo = (): Geo => {
    const prof = [[0, -0.5], [0.05, -0.46], [0.11, -0.38], [0.155, -0.26], [0.165, -0.14], [0.14, -0.05], [0.08, 0.01], [0.03, 0.035], [0, 0.04]].map(([r, y]) => new THREE.Vector2(r, y));
    const ab = new THREE.LatheGeometry(prof, 16);
    ab.scale(1, 1, 0.9);
    ab.rotateZ(-Math.PI / 2);
    ab.translate(-0.17, -0.03, 0);
    stripeUV(ab);
    const Y = '#f2cc10', K = '#120c04';
    const parts: THREE.BufferGeometry[] = [];
    const waist = new THREE.CylinderGeometry(0.025, 0.03, 0.09, 8);
    waist.rotateZ(Math.PI / 2);
    waist.translate(-0.12, -0.02, 0);
    parts.push(paintGeo(waist, K));
    const th = new THREE.SphereGeometry(0.13, 14, 10);
    th.scale(1.15, 1, 0.95);
    th.translate(0.02, 0.02, 0);
    parts.push(paintGeo(th, K));
    // the yellow marks on its back
    [-1, 1].forEach((k) => { const m = new THREE.SphereGeometry(0.035, 8, 6); m.scale(1.6, 0.5, 0.8); m.translate(0.04, 0.13, 0.06 * k); parts.push(paintGeo(m, Y)); });
    const hd = new THREE.SphereGeometry(0.11, 14, 10);
    hd.scale(0.7, 0.95, 1.15);
    hd.translate(0.22, 0, 0);
    parts.push(paintGeo(hd, Y));
    const anchor = new THREE.SphereGeometry(0.035, 8, 6);
    anchor.scale(0.4, 1.3, 0.8);
    anchor.translate(0.295, 0.01, 0);
    parts.push(paintGeo(anchor, K));
    [-1, 1].forEach((k) => {
      const eye = new THREE.SphereGeometry(0.055, 10, 8);
      eye.scale(0.7, 1.35, 0.6);
      eye.translate(0.24, 0.03, 0.085 * k);
      parts.push(paintGeo(eye, '#0a0705'));
      parts.push(paintGeo(tube([[0.28, 0.07, 0.03 * k], [0.34, 0.2, 0.07 * k], [0.5, 0.22, 0.16 * k]], 0.011), K));
      parts.push(paintGeo(tube([[0.3, -0.06, 0.05 * k], [0.35, -0.08, 0.02 * k]], 0.016), K));
      for (let l = 0; l < 3; l++) {
        const x0 = 0.08 - l * 0.07;
        parts.push(paintGeo(tube([[x0, -0.08, 0.05 * k], [x0 - 0.03, -0.17, 0.14 * k], [x0 - 0.14 - l * 0.06, -0.3, 0.14 * k]], 0.013), '#e8c020'));
      }
    });
    const front = mergeGeometries(parts)!;
    const sh = new THREE.Shape();
    sh.absellipse(0, 0.36, 0.08, 0.38, 0, Math.PI * 2, false, 0);
    const wing = wingUV(new THREE.ShapeGeometry(sh, 12));
    wing.rotateZ(1.15); // folded right back along the body
    wing.rotateX(Math.PI / 2);
    wing.translate(0.04, 0.12, 0);
    return { ab, front, wing };
  };
  const insectSet = (geo: Geo, abdoTex: THREE.Texture, cap: number, wingTint: string, wingOpacity: number, rim: string, rimK: number, glossy = false) => {
    // bees are furry; a wasp is hard and shiny
    const skin = glossy ? { roughness: 0.28, sheen: 0, clearcoat: 0.8, clearcoatRoughness: 0.2 } : { roughness: 0.6, sheen: 1, sheenRoughness: 0.45 };
    const fuzz = (opts: THREE.MeshPhysicalMaterialParameters) => rimmed(new THREE.MeshPhysicalMaterial({ ...skin, sheenColor: new THREE.Color(rim), ...opts }), rim, rimK);
    const ab = new THREE.InstancedMesh(geo.ab, fuzz({ map: abdoTex }), cap);
    const front = new THREE.InstancedMesh(geo.front, fuzz({ vertexColors: true }), cap);
    const wings = new THREE.InstancedMesh(geo.wing, new THREE.MeshBasicMaterial({ map: wingTex, color: wingTint, transparent: true, opacity: wingOpacity, side: THREE.DoubleSide, depthWrite: false }), cap * 2);
    // a glint of red in the eyes: they read as eyes, and as unfriendly, even small
    const eyes = geo.eyes ? new THREE.InstancedMesh(geo.eyes, new THREE.MeshStandardMaterial({ color: '#1a0402', emissive: new THREE.Color('#ff2a0c'), emissiveIntensity: 0.2, roughness: 0.15 }), cap) : null;
    for (const m of [ab, front, wings, eyes]) { if (!m) continue; m.count = 0; m.frustumCulled = false; scene.add(m); }
    return { ab, front, wings, eyes };
  };
  const swarmTex = stripes(['#1a1208', '#e9a21a', '#1a1208', '#f0b02a', '#1a1208', '#e09a18', '#1a1208', '#e9a21a']);
  const swarmMesh = insectSet(beeGeo(), swarmTex, MAX_SWARM + MAX_GUARDS + 1, '#ffffff', 1, '#ffc865', 0.9); // + 1 for the dancer
  // the swarm wears the colours of the bees picked for the colony: a black bee
  // colony really is dark, an Italian one golden. A local mix is the old amber
  const paintSwarm = (b: Breed) => {
    const B = BREEDS[b], c = swarmTex.image as HTMLCanvasElement, x = c.getContext('2d')!;
    const lift = (hex: string, k: number) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
    const bands = b === 'local'
      ? ['#1a1208', '#e9a21a', '#1a1208', '#f0b02a', '#1a1208', '#e09a18', '#1a1208', '#e9a21a']
      : [B.band, B.col, B.band, lift(B.col, 1.08), B.band, lift(B.col, 0.94), B.band, B.col];
    bands.forEach((col, i) => { x.fillStyle = col; x.fillRect((i * c.width) / bands.length, 0, c.width / bands.length + 1, c.height); });
    swarmTex.needsUpdate = true;
  };
  // tail to waist: a dark tip, the wide orange band, then black with thin yellow edges
  const enemyMesh = insectSet(hornetGeo(), stripes(['#160c06', '#d97f24', '#e8902c', '#e8902c', '#160c06', '#160c06', '#b88a2c', '#160c06', '#160c06', '#b88a2c', '#160c06', '#160c06']), MAX_ENEMY, '#d9a66a', 1, '#ff6a2a', 0.45);
  // the common wasp: even yellow and black bands, black at the very tip
  const waspMesh = insectSet(waspGeo(), stripes(['#120c04', '#f5d000', '#120c04', '#f5d000', '#120c04', '#f5d000', '#120c04', '#f5d000', '#f5d000', '#120c04']), MAX_ENEMY, '#a8946a', 0.95, '#ffe25a', 0.35, true);
  // the European hornet: yellow behind with brown bands, chestnut where it meets the waist
  const euroMesh = insectSet(hornetGeo(EURO), stripes(['#e8c020', '#e8c020', '#3a1c0a', '#e8c020', '#3a1c0a', '#e8c020', '#3a1c0a', '#e8c020', '#6b2a12', '#6b2a12']), MAX_ENEMY, '#c98a5a', 1, '#ff7a3a', 0.4);
  const foeSets = [enemyMesh, waspMesh, euroMesh];
  foeSets.forEach((m) => (m.ab.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_ENEMY * 3).fill(1), 3)));

  // the yaw that points a model (nose down -z at 0) along (dx, dz)
  const yawOf = (dx: number, dz: number) => Math.atan2(-dx, -dz);
  // one insect, heading `yaw`, banked by `bank`, nose lifted by `pitch`, wings beating
  const putInsect = (set: typeof swarmMesh, i: number, x: number, y: number, z: number, scale: number, yaw: number, bank: number, flap: number, pitch = 0) => {
    e3.set(bank, yaw + Math.PI / 2, pitch, 'YXZ'); // the model's nose is +x; +π/2 turns it to -z
    q.setFromEuler(e3);
    m4.compose(v3.set(x, y, z), q, s3.setScalar(scale));
    set.ab.setMatrixAt(i, m4);
    set.front.setMatrixAt(i, m4);
    set.eyes?.setMatrixAt(i, m4);
    const a = 0.15 + (flap * 0.5 + 0.5) * 0.9;
    m4b.makeRotationX(-a);
    set.wings.setMatrixAt(i * 2, m4b.premultiply(m4));
    m4b.makeRotationX(Math.PI + a);
    set.wings.setMatrixAt(i * 2 + 1, m4b.premultiply(m4));
  };

  // ---------------- stings, honey, sparks ----------------
  const shotGeo = new THREE.ConeGeometry(0.04, 0.45, 6);
  shotGeo.rotateX(-Math.PI / 2); // point down -z
  const shotMesh = new THREE.InstancedMesh(shotGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.9, 0.7), toneMapped: false, fog: false }), MAX_SHOT);
  shotMesh.count = 0;
  shotMesh.frustumCulled = false;
  scene.add(shotMesh);
  const dropGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.07, 6);
  dropGeo.rotateX(Math.PI / 2);
  const dropMesh = new THREE.InstancedMesh(dropGeo, new THREE.MeshStandardMaterial({ color: '#f0a92a', roughness: 0.25, metalness: 0.1, emissive: new THREE.Color('#7a4300'), emissiveIntensity: 0.8 }), MAX_DROP);
  dropMesh.count = 0;
  dropMesh.frustumCulled = false;
  scene.add(dropMesh);
  const sparkGeo = new THREE.BufferGeometry();
  const sparkPos = new Float32Array(MAX_SPARK * 3);
  const sparkCol = new Float32Array(MAX_SPARK * 3);
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkCol, 3));
  const sparkPts = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ size: 0.12, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }));
  sparkPts.frustumCulled = false;
  scene.add(sparkPts);
  // the heat ball: a hot ring out across the meadow from the swarm
  const heatGeo = new THREE.RingGeometry(0.88, 1, 96);
  heatGeo.rotateX(-Math.PI / 2);
  const heatMesh = new THREE.Mesh(heatGeo, new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.4, 0.3), transparent: true, opacity: 0, toneMapped: false, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  scene.add(heatMesh);
  // the venom ring: a faint full ring, and over it the venom left, drawn by segments from the front
  const VENOM_SEG = 48, VENOM_ON = new THREE.Color(0.96, 0.66, 0.18), VENOM_DRY = new THREE.Color(1, 0.36, 0.28);
  const venomGeo = new THREE.RingGeometry(0.86, 1, VENOM_SEG, 1, Math.PI / 2, Math.PI * 2);
  venomGeo.rotateX(-Math.PI / 2);
  const venomMat = new THREE.MeshBasicMaterial({ color: VENOM_ON.clone(), transparent: true, opacity: 0, toneMapped: false, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const venomRing = new THREE.Mesh(venomGeo, venomMat);
  const venomBack = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, VENOM_SEG).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#f2efe8', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  venomRing.renderOrder = venomBack.renderOrder = 2;
  venomRing.visible = venomBack.visible = false;
  scene.add(venomBack, venomRing);
  let venomShow = 0;
  // the aim: a faint wedge on the grass the width of the cone, fading out
  // with distance, and a ring under whatever it's locked on to
  const fadeTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!, gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, '#fff'); gr.addColorStop(1, '#000');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const AIM_HALF = THREE.MathUtils.degToRad(18);
  const aimGeo = new THREE.CircleGeometry(1, 20, Math.PI / 2 - AIM_HALF, AIM_HALF * 2);
  aimGeo.rotateX(-Math.PI / 2);
  const aimMat = new THREE.MeshBasicMaterial({ color: '#f5b942', alphaMap: fadeTex, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const aimMesh = new THREE.Mesh(aimGeo, aimMat);
  const lockGeo = new THREE.RingGeometry(0.42, 0.54, 32);
  lockGeo.rotateX(-Math.PI / 2);
  const lockMat = new THREE.MeshBasicMaterial({ color: '#f5b942', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const lockMesh = new THREE.Mesh(lockGeo, lockMat);
  aimMesh.renderOrder = lockMesh.renderOrder = 2;
  aimMesh.visible = lockMesh.visible = false;
  scene.add(aimMesh, lockMesh);
  let aimShow = 0, lockShow = 0;

  // ---------------- the view ----------------
  // Behind the hive and above it, looking out over the meadow: the hive near
  // the bottom, the whole half circle across the screen, the horizon near the
  // top. In the morning it follows the swarm out over the meadow.
  let aspect = 1, viewW = 1, viewH = 1;
  const camBase = new THREE.Vector3();
  const camQ = new THREE.Quaternion(), qYaw = new THREE.Quaternion();
  let camYaw = 0; // the view's turn round the hive, following the swarm in a fight
  const camTurn = () => (o.reduceMotion ? 0 : CAM_TURN);
  const camOff = new THREE.Vector3();
  // at midday the view pulls back along its own line until every ring fits, whatever the screen's shape
  const buildPull = new THREE.Vector3(), camPull = new THREE.Vector3(), v0 = new THREE.Vector3();
  const project = (x: number, y: number, z: number) => v3.set(x, y, z).project(camera);
  const aim = (dist: number, tz: number, pitch: number) => {
    camera.position.set(0, Math.sin(pitch) * dist, -tz + Math.cos(pitch) * dist);
    camera.lookAt(0, 0, -tz);
    camera.updateMatrixWorld();
  };
  let baseFov = 48; // the dance's trail widens it a little, for the rush
  const resize = (w: number, h: number) => {
    viewW = w; viewH = h;
    if (apOn) apFit();
    aspect = w / h;
    camera.aspect = aspect;
    camera.fov = baseFov = aspect < 0.8 ? 64 : 48;
    camera.updateProjectionMatrix();
    const pitch = THREE.MathUtils.degToRad(camera.fov / 2) * 0.82; // the horizon a little under the top edge
    // the nearest camera that keeps the arc's ends on screen, with the hive low
    for (let dist = 6; dist < 60; dist += 0.25) {
      let lo = -6, hi = Math.cos(pitch) * dist - 1; // never so far on that the hive is behind the camera
      for (let k = 0; k < 24; k++) {
        const tz = (lo + hi) / 2;
        aim(dist, tz, pitch);
        if (project(0, 0, 0).y > -0.8) lo = tz; else hi = tz;
      }
      aim(dist, (lo + hi) / 2, pitch);
      // framed as it always was, for the old 60° each way, and no closer: the
      // view turns to follow the swarm past that, so the ends stay well inside
      const ea = Math.max(1.05, SWEEP * (1 - camTurn())), ex = Math.sin(ea) * (ARC + 0.5), ez = -Math.cos(ea) * (ARC + 0.5);
      if (Math.abs(project(ex, FLY, ez).x) < 0.94 && Math.abs(project(-ex, FLY, ez).x) < 0.94) break;
    }
    camBase.copy(camera.position);
    const back = camera.getWorldDirection(new THREE.Vector3()).negate();
    let pull = 0;
    // every ring above the strip along the bottom (and a build menu's height
    // clear of it), and under the clock along the top
    const yLo = Math.min(0.2, -1 + (2 * ((w < 520 ? 92 : 100) + 64)) / h), yHi = Math.max(yLo + 0.4, 1 - (2 * 96) / h);
    for (; pull < 30; pull += 0.25) {
      camera.position.copy(camBase).addScaledVector(back, pull);
      camera.updateMatrixWorld();
      if (SLOTS.every((sl) => { const q = project(sl.x, 0, sl.z); return Math.abs(q.x) < 0.9 && q.y > yLo && q.y < yHi; })) break;
    }
    buildPull.copy(back).multiplyScalar(pull);
    camera.position.copy(camBase);
    camQ.copy(camera.quaternion);
    camera.updateMatrixWorld();
    // the skies, wide enough for the view at their distance, with the hills
    // in the photos (62% of the way down) on the meadow's horizon
    const d = camera.position.z - sky.position.z;
    const vh = 2 * d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const ww = Math.max(vh * aspect * 1.6, vh * 1.6 * (16 / 9));
    const H = ww / (16 / 9);
    for (const s of skies) {
      s.scale.set(ww, H, 1);
      s.position.y = camera.position.y + H * 0.12;
    }
  };

  // ---------------- time of day ----------------
  // 0 morning, 0.5 midday, 1 sundown, 1.4 night
  const LIGHT = {
    am: { hemi: new THREE.Color('#eef2ff'), ground: new THREE.Color('#3a3420'), hemiI: 1.7, sun: new THREE.Color('#fff1da'), sunI: 2.6, haze: new THREE.Color('#9fb0b4') },
    pm: { hemi: new THREE.Color('#ffe1b8'), ground: new THREE.Color('#2a1c10'), hemiI: 1.5, sun: new THREE.Color('#ffc48a'), sunI: 2.4, haze: new THREE.Color('#2f2622') },
    nt: { hemi: new THREE.Color('#7f90c8'), ground: new THREE.Color('#10121c'), hemiI: 0.55, sun: new THREE.Color('#a8b8ff'), sunI: 0.5, haze: new THREE.Color('#0c0f1a') },
  };
  let tod = 0.8, todShown = 0.8;
  const air = new THREE.Color('#ffffff'); // the place's own light: the heath's a little purple, the wood a little green
  const setTod = (k: number) => {
    const am = THREE.MathUtils.clamp(1 - k / 0.6, 0, 1); // morning photo, gone by early afternoon
    const nt = THREE.MathUtils.clamp((k - 1.05) / 0.3, 0, 1); // night photo, after sundown
    (skyAm.material as THREE.MeshBasicMaterial).opacity = am;
    (skyPm.material as THREE.MeshBasicMaterial).opacity = nt;
    const a = nt > 0 ? LIGHT.pm : LIGHT.am, b = nt > 0 ? LIGHT.nt : LIGHT.pm, f = nt > 0 ? nt : 1 - am;
    hemi.color.copy(a.hemi).lerp(b.hemi, f);
    hemi.groundColor.copy(a.ground).lerp(b.ground, f);
    hemi.intensity = THREE.MathUtils.lerp(a.hemiI, b.hemiI, f);
    sun.color.copy(a.sun).lerp(b.sun, f);
    sun.intensity = THREE.MathUtils.lerp(a.sunI, b.sunI, f);
    (scene.fog as THREE.Fog).color.copy(a.haze).lerp(b.haze, f).multiply(air);
    hemi.color.multiply(air);
    sun.position.set(-3, 8 - Math.min(1, k) * 4, -6);
  };

  // ---------------- state ----------------
  const save = load();
  // the heat ball is for hornets: it isn't mentioned until you've met one
  const metHornets = () => save.guide.includes('hornet') || save.guide.includes('euro');
  type Phase = 'menu' | 'forage' | 'home' | 'build' | 'defend' | 'night' | 'over';
  let phase: Phase = 'menu';
  let active = false;
  // the swarm's centre and the way it faces (a: 0 = down the meadow). On the
  // arc in the afternoon, anywhere over the meadow in the morning
  const P = { a: 0, ta: 0, va: 0, inv: 0, x: 0, z: -ARC, tx: 0, tz: -ARC, vx: 0, vz: 0 };
  // each bee: where it is, its slot in the swarm, and, over flowers, the one it's working
  type SwarmBee = { x: number; z: number; y: number; ox: number; oz: number; ph: number; yaw: number; f: Flower | null; hop: number; landed: boolean; w: Worker };
  let swarm: SwarmBee[] = [];
  const enemies: Enemy[] = [];
  const shots: Shot[] = [];
  const drops: Drop[] = [];
  const clouds: Cloud[] = [];
  const sparks: Spark[] = [];
  const towers: Tower[] = [];
  let venom = VENOM0, venomBonus = 0, venomFill = VENOM_FILL, venomIdle = 0, dry = false, honey = 0, heat = 0, time = 0, volleyT = 0, fireEvery = 0.4, dmg = 1, wave = 0, peak = 1, hiveHp = HIVE_HP, base = 5;
  let nextWave = 1.5, nextPrize = 9, nextCloud = 34, nextBoss = 60, nextBee = 3;
  let shake = 0, heatT = -1, slow = 1, hiveHit = 0;
  // the last kill of the afternoon: a beat of slow motion to see it go, before the night
  let finale = -1, lastX = 0, lastZ = 0;
  // days
  let day = 1, stageT = 0, nectar = 0, reducer = false, waggles = 1, waves = 0, wavesDone = 0;
  // spare queens (lives), swarms so far, pollen gathered today, and whether
  // tonight's roll sent the swarm somewhere new
  let queens = 0, moves = 0, pollen = 0, moveNext = false, rolled = true;
  // what the swarm's getting from the patch it's on: for the label over it and the numbers that pop up
  // the patch you're drinking from, and what it's given that hasn't been drawn flying home yet
  let tagPatch: Patch | null = null, tagT = 0, dotN = 0, dotP = 0;
  // varroa: how badly the colony has mites, 0 to 100. And how far the swarm flew this morning
  let mites = 4, flown = 0, treated = false;
  // the colony's kind of bee, its hive, and its beekeeper (who looks exactly like every other beekeeper)
  let breed: Breed = 'local', hiveKind: HiveKind = 'skep', keeper: Keeper = { ...KEEPER0 };
  // the beekeeper by name if they've got one, in HTML-safe form
  const who = () => escHTML(cleanName(keeper.name)) || 'the beekeeper';
  // a hive's ups and downs only count if it was picked: colonies from before the choice just look like a skep
  let hiveChosen = false;
  const trait = (k: HiveKind) => hiveChosen && hiveKind === k;
  const blind = () => trait('skep'); // no looking inside a skep
  // the black bee's out on cool mornings when others stay in: a longer morning
  const forageT = () => FORAGE_T + (breed === 'amm' ? 5 : 0);
  const TREAT_COST = 40;
  // a forager's wings last for roughly 800 km of flying; here, this far is a day's worth of wear
  const WEAR_DAY = 100;
  const CROWD = 16; // bees, queen included, before the hive raises a new queen
  // (and, for the night's story, the flowers worked, what was built, who came, who got in)
  const today = { down: 0, lost: 0, gathered: 0, honey0: 0, made: 0, spent: 0, stolen: 0, gift: 0, flowers: [] as string[], built: 0, cost: 0, came: {} as Record<string, number>, downPM: 0, inside: 0 };
  // who did it, if the hive falls
  let lastFoe = 'hornets';
  const keys = { l: false, r: false, u: false, d: false };
  // Where the stings go. With a mouse, at the pointer; with a finger or the
  // keys, the way the swarm faces (out from the hive in the afternoon, the way
  // it's flying in the morning). Only something inside the cone gets stung
  const AIM_COS = Math.cos(THREE.MathUtils.degToRad(18));
  const mouseAt = { x: 0, z: -10, on: false };
  let drinkK = 0, edgeT = 0, focusY = 0.3;

  // each bee's slot round the swarm's centre: across, and back behind it
  const slotOf = (i: number) => {
    const a = i * 2.39996;
    const r = 0.34 * Math.sqrt(i + 1);
    return { ox: Math.sin(a) * r * 1.4, oz: Math.abs(Math.cos(a)) * r * 0.55 + 0.25 };
  };
  const reslot = () => swarm.forEach((s, j) => Object.assign(s, slotOf(j)));
  // round the hive the swarm sits on the arc and the queen hangs back behind
  // it, by the hive. She never forages: the rest of the day she sits on the
  // hive, with the workers round her
  // and the workers go out without her. Either way the swarm is centred on
  const venomCap = () => VENOM0 + save.up.stings * VENOM_UP + venomBonus;
  const REACH = () => (phase === 'forage' ? 14 : 30);
  // the way the stings go, as a unit vector: to the pointer, or the way the swarm faces
  const aimV0 = { x: 0, z: -1 };
  const aimDir = (ux: number, uz: number) => {
    const dx = mouseAt.x - P.x, dz = mouseAt.z - P.z, d = Math.hypot(dx, dz);
    if (mouseAt.on && d > 1.2) { aimV0.x = dx / d; aimV0.z = dz / d; } else { aimV0.x = ux; aimV0.z = uz; }
    return aimV0;
  };
  let aimLock: Enemy | null = null;
  const aimTarget = (): Enemy | null => {
    let tgt: Enemy | null = null, score = -Infinity;
    const reach = REACH();
    for (const e of enemies) {
      if (!e.alive) continue;
      const dx = e.x - P.x, dz = e.z - P.z, d = Math.hypot(dx, dz) || 1;
      const c = (dx * aimV0.x + dz * aimV0.z) / d;
      if (d > reach || c < AIM_COS) continue;
      const sc = c - d * 0.004; // nearest the line, and nearer breaks a tie
      if (sc > score) { score = sc; tgt = e; }
    }
    return tgt;
  };
  // where it's steered
  const QBACK = 1.5;
  const qBack = QBACK;
  let qEase = 1; // eases up after she lifts off the hive, so she flies to her place rather than jumping
  const slotPos = (b: { ox: number; oz: number }) => {
    const ux = Math.sin(P.a), uz = -Math.cos(P.a); // the way it faces
    const oz = b.oz - (qBack / QBACK) * 0.5;
    return { x: P.x + Math.cos(P.a) * b.ox - ux * oz, z: P.z + Math.sin(P.a) * b.ox - uz * oz };
  };

  // ---------------- HUD ----------------
  // the colony book's four places: the same buttons on the menu and along the top of the book
  const PLACES_OF_BOOK: [string, string, string][] = [
    ['comb', 'Colony', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3.5l4 2.3v4.6l-4 2.3-4-2.3V5.8zM16 3.5l4 2.3v4.6l-4 2.3-4-2.3V5.8zM12 10.5l4 2.3v4.6l-4 2.3-4-2.3v-4.6z"/></svg>'],
    ['map', 'Apiary', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 20h19M4.5 20a4 4.5 0 0 1 8 0M11.5 20a4 4.5 0 0 1 8 0M8 9.5a4 4.5 0 0 1 8 0v1.5H8z"/></svg>'],
    ['guide', 'Guide', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z"/></svg>'],
    ['hive', 'Records', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20V11M12 20V4M19 20v-6"/></svg>'],
  ];
  const coarse = matchMedia('(pointer: coarse)').matches;
  const run0 = loadRun();
  const hud = document.createElement('div');
  hud.className = 'hg';
  // a score someone sent: the menu leads with it
  // a name off the list, maybe with a number after it: Cecily, or Cecily II
  const fromQ = o.from?.q && /^[A-Za-z]+( [IVXLC]{1,6})?$/.test(o.from.q) && QUEEN_NAMES.includes(o.from.q.split(' ')[0]) ? o.from.q : '';
  const fromP = o.from?.p != null && PLACES[o.from.p] ? o.from.p : -1;
  const fromK = escHTML(cleanName(o.from?.k));
  function challengeHTML() {
    const n = o.beatDays;
    if (!n) return '';
    const at = fromP >= 0 ? `${['In', 'On', 'In', 'At'][fromP]} ${PLACES[fromP].name}` : '';
    const sub = [at, o.from?.b ? `${o.from.b} bees at the biggest` : ''].filter(Boolean).join(', ');
    return `<div class="hg-challenge">
      <p class="hg-challenge-from">${fromQ ? `From Queen ${fromQ}'s colony` : 'Someone sent you this'}${fromK ? `, kept by ${fromK}` : ''}</p>
      <p class="hg-challenge-n"><b>${n.toLocaleString('en-GB')}</b><span>${n === 1 ? 'day with the hive held' : 'days with the hive held'}</span></p>
      <p class="hg-challenge-sub">${sub ? `${sub}. ` : ''}Beat it.</p>
    </div>`;
  }
  hud.innerHTML = `
    <div class="hg-hurt" data-hurt aria-hidden="true"></div>
    <div class="hg-world" aria-hidden="true">
      <div class="hg-hivebar" data-hivebar>
        <div class="hg-hp"><span>Hive <b data-hivebar-num>${HIVE_HP}</b>/${HIVE_HP}</span><i class="hg-cells">${'<s><u></u><em></em></s>'.repeat(HIVE_CELLS)}</i></div>
      </div>
      <div class="hg-badge" data-badge><b>1</b><small>bees</small></div>
      <div class="hg-patchtag" data-patchtag><b data-pt-name></b><span data-pt-note></span><em data-pt-risk></em><i class="hg-pt-bar"><s data-pt-bar></s></i><p class="hg-pt-new" data-pt-new hidden><span data-pt-new-t></span><button type="button" data-pt-read>${coarse ? 'Read' : 'Read <kbd>L</kbd>'}</button></p></div>
    </div>
    <div class="hg-bar">
      <span class="hg-stat hg-honeyp" title="Honey: pays for upgrades and mite treatment. In the morning, the nectar coming home sits beside it"><i class="hg-hex"></i><span class="hg-lbl">Honey</span> <b data-honey>0</b><span class="hg-nec" data-nec-stat hidden><i class="hg-drop"></i><b>+<span data-nec>0</span></b><span class="hg-lbl">nectar</span></span></span>
      <span class="hg-stat hg-hive">Hive <b data-hive>${HIVE_HP}</b></span>
      <span class="hg-stat hg-beestat" title="Bees in the swarm"><i class="hg-beeic"></i><span class="hg-lbl">Bees</span> <b data-bees>1</b></span>
      <span class="hg-stat hg-brood" data-brood hidden title="Every 3 pollen raises a bee overnight"><i class="hg-broodcell" data-brood-cell><s data-brood-fill></s></i><span class="hg-lbl">Brood</span> <b data-brood-n>0</b></span>
      <span class="hg-stat hg-queens" data-queens hidden title="Spare queens: each one can start a new colony"><svg class="hg-crown" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 15h14l1-9-4.5 3.5L10 4 6.5 9.5 2 6z"/></svg><span class="hg-lbl">Spare queens</span> <b>0</b></span>
      <button class="hg-x hg-menub" type="button" data-pause-open aria-keyshortcuts="Escape" aria-label="Back to the hive: pause"><i aria-hidden="true"></i><span>Hive</span></button>
    </div>
    <div class="hg-time" data-time><span aria-hidden="true"></span><p class="hg-clock" data-clock></p></div>
    <p class="hg-count" data-count aria-live="polite"></p>
    <p class="hg-hint" data-hint></p>
    <div class="hg-coach" data-coach hidden aria-live="polite"><ol class="hg-coach-pips" data-coach-pips aria-hidden="true"></ol><p class="hg-coach-kick" data-coach-kick></p><h3 class="hg-coach-t" data-coach-t></h3><p class="hg-coach-s" data-coach-s></p><div class="hg-coach-do" data-coach-do></div><button type="button" class="hg-coach-skip" data-coach-skip>Skip the tips</button></div>
    <div class="hg-speed" data-speed aria-hidden="true"></div>
    <button type="button" class="hg-map" data-map aria-label="Map of the meadow: tap for a bigger one"><canvas></canvas><span>Meadow</span></button>
    <div class="hg-arrow" data-arrow aria-hidden="true"><i></i><span></span></div>
    <div class="hg-stick" data-stick aria-hidden="true"><i></i></div>
    <button class="hg-call" type="button" data-call hidden><span class="hg-call-hex"><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 27c4-9 8 9 12 0s8 9 12 0" fill="none" stroke="#f5b942" stroke-width="2.2" stroke-linecap="round" opacity=".75"/><g transform="translate(20 14) rotate(90)"><ellipse rx="4.8" ry="3.2" fill="#f5b942"/><path d="M-1-3v6M1.7-2.8v5.6" stroke="#0a0a0e" stroke-width="1.3"/></g></svg><b data-call-n>1</b></span><span class="hg-call-txt">Dance</span>${coarse ? '' : '<kbd>F</kbd>'}</button>
    ${coarse
      ? '<button class="hg-heat" type="button" data-heat aria-label="Heat ball"><span class="hg-heat-fill"></span><span class="hg-heat-label">Heat ball</span></button>'
      : '<div class="hg-heatbar" data-heat aria-hidden="true"><span class="hg-heat-label">Heat ball</span><span class="hg-heatbar-track"><span class="hg-heat-fill"></span></span><kbd>Space</kbd></div>'}
    <p class="hg-toast" data-toast></p>
    <aside class="hg-card" data-card aria-live="polite" hidden></aside>
    <aside class="hg-foes" data-foes aria-live="polite" hidden></aside>
    <div class="hg-shop" data-buildbar hidden>
      <div class="hg-shop-head">
        <div class="hg-purse">
          <p class="hg-purse-n"><i class="hg-hex"></i><b data-allow-n>0</b><span class="hg-purse-after" data-purse-after></span></p>
          <p class="hg-purse-say" data-allow></p>
          <span class="hg-purse-bar" aria-hidden="true"><s data-purse-fill></s><u data-purse-cost></u></span>
        </div>
        <div class="hg-shop-items" data-shop role="group" aria-label="For the hive"></div>
        <button type="button" class="hg-ready" data-done>
          <span class="hg-ready-fill" data-go-fill aria-hidden="true"></span>
          <svg class="hg-ready-sun" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="19" r="6.5" fill="currentColor"/><g stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M16 5.5v3.2M6.5 9.5l2.2 2.2M25.5 9.5l-2.2 2.2M3 19h3.2M25.8 19H29"/></g><path d="M2 27h28" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>
          <span class="hg-ready-txt"><b>Afternoon</b><small data-go-t></small></span>
          ${coarse ? '' : '<kbd>Enter</kbd>'}
        </button>
      </div>
      <p class="hg-shop-tip" data-shop-tip aria-live="polite" hidden></p>
      <div class="hg-nudge" data-nudge hidden role="note"><p data-nudge-text></p><button type="button" data-nudge-ok>Got it</button></div>
    </div>
    <div class="hg-pop" data-pop hidden></div>
    <div class="hg-radial" data-radial role="group" aria-label="Build on this ring" hidden></div>
    <div class="hg-panel hg-menu" data-menu>
      <p class="hg-menu-kick">A game about keeping bees</p>
      <h1>Hold the hive<span class="dot">.</span></h1>
      ${challengeHTML()}
      <div class="hg-colcard" data-col-card hidden></div>
      <ol class="hg-steps">
        <li>
          <span class="hg-step-hex"><svg viewBox="0 0 48 48" aria-hidden="true">
            <path d="M4 14c3-7 9-7 9 0s6 7 9 0" fill="none" stroke="#f5b942" stroke-width="1.6" stroke-dasharray="2 3"/>
            <path d="M24 46V28" stroke="#7da04a" stroke-width="2"/>
            <g fill="#e9a6c4"><circle cx="24" cy="19" r="5"/><circle cx="31" cy="23.5" r="5"/><circle cx="17" cy="23.5" r="5"/><circle cx="20" cy="31" r="5"/><circle cx="28" cy="31" r="5"/></g>
            <circle cx="24" cy="25.5" r="4" fill="#f5b942"/>
            <g transform="translate(37 10) rotate(20)"><ellipse cx="-1" cy="-4.6" rx="3.2" ry="2" fill="#f2efe8" opacity=".75"/><ellipse rx="5.2" ry="3.4" fill="#f5b942"/><path d="M-1-3.3v6.6M2.2-3v6" stroke="#0a0a0e" stroke-width="1.5"/></g>
          </svg></span>
          <span class="hg-step-when">Morning</span>
          <span class="hg-step-what">Gather nectar</span>
        </li>
        <li>
          <span class="hg-step-hex"><svg viewBox="0 0 48 48" aria-hidden="true">
            <g fill="none" stroke="#f5b942" stroke-width="1.8"><path d="M9 11l5 3v6l-5 3-5-3v-6z"/><path d="M24 4l5 3v6l-5 3-5-3V7z"/><path d="M39 11l5 3v6l-5 3-5-3v-6z"/></g>
            <path d="M24 16v6M12 22l5 5M36 22l-5 5" stroke="#f2efe8" stroke-width="1.4" stroke-dasharray="1.5 2.5" opacity=".6"/>
            <path d="M12 44a12 12 0 0 1 24 0z" fill="#e0a24a"/><path d="M15 38h18M17.5 33h13" stroke="#b97a2a" stroke-width="1.4"/>
          </svg></span>
          <span class="hg-step-when">Midday</span>
          <span class="hg-step-what">Build defences</span>
        </li>
        <li>
          <span class="hg-step-hex"><svg viewBox="0 0 48 48" aria-hidden="true">
            <g transform="translate(10 9) rotate(35)"><ellipse rx="6" ry="3" fill="#f2c21d"/><path d="M-2-3v6M1.5-3v6" stroke="#160c06" stroke-width="1.6"/><circle cx="6" cy="0" r="2.2" fill="#160c06"/><circle cx="6.8" cy="-.6" r=".8" fill="#ff3a1c"/></g>
            <g transform="translate(38 8) rotate(145)"><ellipse rx="6" ry="3" fill="#f2c21d"/><path d="M-2-3v6M1.5-3v6" stroke="#160c06" stroke-width="1.6"/><circle cx="6" cy="0" r="2.2" fill="#160c06"/><circle cx="6.8" cy=".6" r=".8" fill="#ff3a1c"/></g>
            <path d="M10 33a14 14 0 0 1 28 0" fill="none" stroke="#f5b942" stroke-width="1.4" stroke-dasharray="1 3.2" stroke-linecap="round"/>
            <path d="M16 27l-3-7M32 27l3-7" stroke="#ffd27a" stroke-width="1.6" stroke-linecap="round"/>
            <path d="M15 46a9 9 0 0 1 18 0z" fill="#e0a24a"/>
          </svg></span>
          <span class="hg-step-when">Afternoon</span>
          <span class="hg-step-what">Hold the hive</span>
        </li>
      </ol>
      <p class="hg-keys">${coarse
        ? `<span><i class="hg-drag"></i>Hold and push to fly</span>${(run0?.day ?? 1) >= HORNET_DAY ? '<span><i class="hg-hex"></i>Heat ball</span>' : ''}`
        : `<span><kbd>Mouse</kbd> or <kbd>WASD</kbd> to fly</span>${(run0?.day ?? 1) >= HORNET_DAY ? '<span><kbd>Space</kbd> heat ball</span>' : ''}`}</p>
      <div class="hg-menu-go">
        <button type="button" class="hg-primary hg-big hg-start" data-start>
          <svg class="hg-start-sun" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="19" r="6.5" fill="currentColor"/><g stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M16 5.5v3.2M6.5 9.5l2.2 2.2M25.5 9.5l-2.2 2.2M3 19h3.2M25.8 19H29"/></g><path d="M2 27h28" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>
          <span class="hg-start-txt"><b data-start-t>${run0 && run0.day > 1 ? 'Carry on' : 'Start day 1'}</b><small data-start-s>${run0 && run0.day > 1 ? `Day ${run0.day}, morning` : 'The meadow first'}</small></span>
          ${coarse ? '' : '<kbd>Enter</kbd>'}
        </button>
        <div class="hg-menu-more"><button type="button" data-fresh${run0 && run0.day > 1 ? '' : ' hidden'}>New colony</button><button type="button" data-saves-open>Saves</button><button type="button" data-exit>${o.exitLabel}</button></div>
      </div>
      <nav class="hg-dock" aria-label="Your colony">
        ${PLACES_OF_BOOK.filter(([k]) => k !== 'comb').map(([k, label, icon]) => `<button type="button" data-book="${k}">${icon}${label}${k === 'map' ? '<span data-world-n></span>' : k === 'guide' ? '<span data-guide-n></span>' : k === 'hive' ? '<span data-ups-n title="Upgrades you can afford"></span>' : ''}</button>`).join('')}
      </nav>
    </div>
    <div class="hg-panel hg-setup" data-setup hidden role="dialog" aria-labelledby="hg-setup-h">
      <ol class="hg-stepdots" data-setup-dots aria-hidden="true"><li></li><li></li><li></li></ol>
      <p class="hg-setup-kick" data-setup-kick></p>
      <h2 id="hg-setup-h" data-setup-title></h2>
      <p class="hg-setup-sub" data-setup-sub></p>
      <div class="hg-setup-body" data-setup-body></div>
      <div class="hg-actions"><button type="button" data-setup-next>Next</button><button type="button" data-setup-back>Back</button></div>
    </div>
    <div class="hg-panel hg-worldp hg-saves" data-saves hidden role="dialog" aria-labelledby="hg-saves-h">
      <h2 id="hg-saves-h">Saves<span class="dot">.</span></h2>
      <p class="hg-small">${SAVE_SLOTS} games, kept apart. Each has its own colonies, honey, upgrades and field guide, and saves itself as you play.</p>
      <ul class="hg-cols" data-saves-list></ul>
      <div class="hg-actions"><button type="button" data-saves-back>Back</button></div>
    </div>
    <div class="hg-panel hg-pause" data-pause hidden role="dialog" aria-labelledby="hg-pause-h">
      <p class="hg-menu-kick" data-pause-when></p>
      <h2 id="hg-pause-h">Paused<span class="dot">.</span></h2>
      <button type="button" class="hg-big hg-resume" data-resume>Carry on${coarse ? '' : ' <kbd>Esc</kbd>'}</button>
      <nav class="hg-dock" aria-label="Your colony">
        ${PLACES_OF_BOOK.filter(([k]) => k !== 'comb').map(([k, label, icon]) => `<button type="button" data-pbook="${k}">${icon}${label}</button>`).join('')}
      </nav>
      <div class="hg-menu-more"><button type="button" data-pause-saves>Saves</button><button type="button" data-pause-leave>${o.exitLabel}</button></div>
    </div>
    <div class="hg-panel hg-guide hg-colony" data-colony hidden>
      <h2 data-book-title>Your colony<span class="dot">.</span></h2>
      <div class="hg-tabs hg-dock" role="tablist">
        ${PLACES_OF_BOOK.filter(([k]) => k !== 'comb').map(([k, label, icon]) => `<button type="button" role="tab" data-tab="${k}">${icon}${label}</button>`).join('')}
      </div>
      <div class="hg-tab-body" data-colony-body></div>
      <div class="hg-actions"><button type="button" data-colony-back>Back</button></div>
    </div>
    <div class="hg-ap3" data-ap3 hidden>
      <div class="hg-ap3-layer" data-ap3-layer></div>
      <div class="hg-ap3-top">
        <button type="button" class="hg-ap3-back" data-ap3-back aria-label="Back"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
        <div><h2>The apiary<span class="dot">.</span></h2><p data-ap3-strip></p></div>
        <span class="hg-ap3-bank" data-ap3-bank></span>
      </div>
      <div class="hg-ap3-sheet" data-ap3-sheet></div>
      <div class="hg-line" data-line hidden role="dialog" aria-modal="true" aria-labelledby="hg-line-h">
        <div class="hg-line-top">
          <button type="button" class="hg-ap3-back" data-line-back aria-label="Back to the apiary"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
          <div><h2 id="hg-line-h">The line<span class="dot">.</span></h2><p data-line-sub></p></div>
        </div>
        <div class="hg-line-tree" data-line-tree></div>
        <div class="hg-line-card" data-line-card aria-live="polite"></div>
      </div>
    </div>
    <div class="hg-panel hg-nightp" data-night hidden>
      <ol class="hg-stepdots" data-night-dots aria-hidden="true"></ol>
      <p class="hg-menu-kick hg-night-kick" data-night-kick>Sundown</p>
      <h2 data-night-title>Day 1 held<span class="dot">.</span></h2>
      <section data-step="tally">
        <div class="hg-nstats" data-night-stats></div>
        <div data-night-tally></div>
        <div data-night-mites></div>
        <p class="hg-small" data-night-more></p>
      </section>
      <section class="hg-roll" data-step="roll" data-roll hidden>
        <p data-roll-text></p>
        <div class="hg-roll-row"><div class="hg-die" data-die aria-hidden="true"></div><button type="button" class="hg-primary" data-roll-go>Roll</button></div>
        <div class="hg-rollmap" data-rollmap hidden></div>
        <p class="hg-small hg-roll-key" data-roll-key></p>
      </section>
      <section data-step="finds" hidden>
        <p class="hg-small">New in the field guide. ${coarse ? 'Tap' : 'Click'} one to read it.</p>
        <div class="hg-finds" data-night-finds></div>
      </section>
      <section data-step="flight" hidden>
        <div class="hg-flightmap" data-flightmap></div>
        <p data-flight-text></p>
      </section>
      <section data-step="spend" hidden>
        <p class="hg-small" data-spend-intro>You're the beekeeper. Banked honey pays for the hive's upkeep, and upgrades that last between runs.</p>
        <div class="hg-ups hg-treat" data-night-treat hidden><button type="button" data-treat></button></div>
        <div class="hg-ups" data-night-ups></div>
      </section>
      <div class="hg-actions hg-night-actions"><button type="button" class="hg-primary hg-night-go" data-morning><span data-morning-t>Next</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>${coarse ? '' : '<kbd>Enter</kbd>'}</button><button type="button" data-colony-night>Colony</button><button type="button" data-share2>Share</button><button type="button" data-leave2>${o.exitLabel}</button></div>
    </div>
    <div class="hg-panel" data-over hidden>
      <h2 data-over-title>The hornets got in<span class="dot">.</span></h2>
      <p class="hg-score" data-over-score></p>
      <div class="hg-ups" data-ups></div>
      <div class="hg-actions"><button type="button" data-again>Again</button><button type="button" data-fresh2 hidden>Start over</button><button type="button" data-world-over hidden>Another colony</button><button type="button" data-wrap-open hidden>Your run</button><button type="button" data-share>Share</button><button type="button" data-leave>${o.exitLabel}</button></div>
    </div>
    <div class="hg-sheet" data-sheet hidden role="dialog" aria-modal="true" aria-labelledby="hg-sheet-h">
      <div class="hg-sheet-box">
        <button type="button" class="hg-card-close hg-sheet-x" data-sheet-close aria-label="Close">✕</button>
        <div class="hg-sheet-left">
          <div class="hg-sheet-pic" data-sheet-pic><img data-sheet-img alt="" width="1080" height="1350"></div>
          <div class="hg-covers" role="group" aria-label="Pick a cover">${COVER_PICKS.map((c) => `<button type="button" data-cover="${c.key}" aria-pressed="false"><span class="hg-cover-pic" style="background:${c.paper}"><img data-cover-thumb src="${c.art}" alt="" loading="lazy" decoding="async"></span><span class="hg-cover-name">${c.label}</span></button>`).join('')}</div>
        </div>
        <div class="hg-sheet-side">
          <h2 id="hg-sheet-h">Pass it on<span class="dot">.</span></h2>
          <p class="hg-sheet-msg" data-sheet-msg></p>
          <p class="hg-sheet-url" data-sheet-url></p>
          <div class="hg-sheet-btns">
            <button type="button" class="hg-primary" data-sheet-share hidden>Share</button>
            <button type="button" data-sheet-copy>Copy link</button>
            <a data-sheet-save download>Save picture</a>
          </div>
          <p class="hg-small">The link opens the game with your score to beat.</p>
        </div>
      </div>
    </div>
    <div class="hg-wrap" data-wrap hidden role="dialog" aria-modal="true" aria-label="Your run">
      <div class="hg-wrap-deck" data-wrap-deck>
        <div class="hg-wrap-bars" data-wrap-bars aria-hidden="true"></div>
        <div class="hg-wrap-stage" data-wrap-stage aria-live="polite"></div>
        <button type="button" class="hg-wrap-tap hg-wrap-prev" data-wrap-prev aria-label="Back"></button>
        <button type="button" class="hg-wrap-tap hg-wrap-next" data-wrap-next aria-label="Next"></button>
        <button type="button" class="hg-card-close hg-wrap-x" data-wrap-close aria-label="Close">✕</button>
      </div>
    </div>`;
  o.root.appendChild(hud);
  const $ = <T extends HTMLElement>(s: string) => hud.querySelector<T>(s)!;
  const elTag = $('[data-patchtag]'), elTagName = $('[data-pt-name]'), elTagNote = $('[data-pt-note]'), elTagBar = $('[data-pt-bar]'), elTagRisk = $('[data-pt-risk]');
  const elTagNew = $('[data-pt-new]'), elTagNewT = $('[data-pt-new-t]');
  const elNecStat = $('[data-nec-stat]'), elNec = $('[data-nec]'), elBrood = $('[data-brood]'), elBroodCell = $('[data-brood-cell]'), elBroodFill = $('[data-brood-fill]'), elBroodN = $('[data-brood-n]');
  // what the bees drink flies home as dots: amber nectar into the nectar count, yellow pollen into
  // the brood cell. The counts only go up as the dots land, so you can see what each flower is worth
  type Dot = { el: HTMLElement; k: 'n' | 'p'; amt: number; sx: number; sy: number; cx: number; cy: number; t: number; dur: number };
  const dots: Dot[] = [];
  let flyN = 0, flyP = 0, broodWas = 0, fedAt = { n: 0, p: 0 };
  const elHurt = $('[data-hurt]'), elWorld = $('.hg-world'), elHiveBar = $('[data-hivebar]'), elHiveNum = $('[data-hivebar-num]'), elBadge = $('[data-badge]');
  const elHiveCells = [...elHiveBar.querySelectorAll<HTMLElement>('.hg-cells s')].map((c) => ({ c, fill: c.querySelector('em')!, lag: c.querySelector('u')! }));
  // numbers that float up from where something happened: a hit on the hive,
  // a bee lost or gained. Anchored in the world, so they ride with the camera
  type Float = { el: HTMLElement; x: number; y: number; z: number; t: number; px?: { x: number; y: number } };
  const floats: Float[] = [];
  const float = (text: string, x: number, y: number, z: number, cls: string, px?: { x: number; y: number }) => {
    if (floats.length > 24) { floats[0].el.remove(); floats.shift(); }
    const el = document.createElement('span');
    el.className = `hg-float ${cls}`;
    el.textContent = text;
    elWorld.appendChild(el);
    floats.push({ el, x, y, z, t: 0, px });
  };
  const bump = (el: HTMLElement, up: boolean) => {
    el.classList.remove('is-up', 'is-down');
    void el.offsetWidth;
    el.classList.add(up ? 'is-up' : 'is-down');
    clearTimeout(bumpT.get(el));
    bumpT.set(el, window.setTimeout(() => el.classList.remove('is-up', 'is-down'), 700));
  };
  const bumpT = new WeakMap<HTMLElement, number>();
  // Spending honey you can see: a "−N" coin leaves what you bought and flies
  // into the honey count, which then ticks down. lastTap is the button the
  // purchase came from (caught before its own click handler runs)
  let lastTap: DOMRect | null = null;
  const rollNum = (el: Element, from: number, to: number) => {
    if (o.reduceMotion || from === to) { el.textContent = String(to); return; }
    const t0 = performance.now(), dur = 550;
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / dur);
      if (!el.isConnected) return;
      el.textContent = String(Math.round(from + (to - from) * (1 - (1 - k) ** 3)));
      if (k < 1) requestAnimationFrame(step);
    };
    el.textContent = String(from);
    requestAnimationFrame(step);
  };
  const spendFx = (cost: number, bankFrom?: number) => {
    if (cost <= 0) return;
    // the honey at the top counts down from what it showed
    honeyFrom = Number(elHoney.textContent) || 0; honeyRollT = o.reduceMotion ? 0 : HONEY_ROLL * 0.75;
    try { navigator.vibrate?.(15); } catch { /* not on this phone */ }
    const root = o.root.getBoundingClientRect();
    // fly to the banked count on the panel you're in, if one's showing, else the honey at the top
    const banks = Array.from(hud.querySelectorAll<HTMLElement>('[data-bank]')).filter((b) => b.offsetParent !== null);
    const goal = banks[0] ?? elHoney;
    const pill = goal === elHoney ? elHoney.parentElement! : goal.closest<HTMLElement>('.hg-bank') ?? goal;
    const from = lastTap ?? goal.getBoundingClientRect(), to = goal.getBoundingClientRect();
    const coin = document.createElement('span');
    coin.className = 'hg-spend';
    coin.innerHTML = `<i class="hg-hex"></i>−${cost}`;
    hud.appendChild(coin);
    const x0 = from.left + from.width / 2 - root.left, y0 = from.top + from.height / 2 - root.top;
    const x1 = to.left + to.width / 2 - root.left, y1 = to.top + to.height / 2 - root.top;
    const land = () => {
      coin.remove();
      bump(pill, false);
      if (bankFrom !== undefined && goal !== elHoney) rollNum(goal, bankFrom, bankFrom - cost);
    };
    if (o.reduceMotion) {
      coin.style.transform = `translate(${x0}px, ${y0}px) translate(-50%, -50%)`;
      coin.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900 }).onfinish = land;
      return;
    }
    // up off the button first, then a curve into the count
    const mx = (x0 + x1) / 2, my = Math.min(y0, y1) - 60;
    coin.animate([
      { transform: `translate(${x0}px, ${y0}px) translate(-50%, -50%) scale(0.6)`, opacity: 0 },
      { transform: `translate(${x0}px, ${y0 - 28}px) translate(-50%, -50%) scale(1.15)`, opacity: 1, offset: 0.25 },
      { transform: `translate(${mx}px, ${my}px) translate(-50%, -50%) scale(1)`, opacity: 1, offset: 0.6 },
      { transform: `translate(${x1}px, ${y1}px) translate(-50%, -50%) scale(0.55)`, opacity: 0.9 },
    ], { duration: 820, easing: 'cubic-bezier(.45,0,.3,1)' }).onfinish = land;
  };
  const num = (n: number) => (Math.abs(n - Math.round(n)) < 0.05 ? String(Math.round(n)) : n.toFixed(1));
  let lastHp = HIVE_HP, lagHp = HIVE_HP, lastBees = 1, hurtT = 0;
  const elHoney = $('[data-honey]'), elBees = $('[data-bees]'), elHive = $('[data-hive]'), elClock = $('[data-clock]');
  const elTime = $('[data-time]'), elTimeFill = elTime.firstElementChild as HTMLElement, elCount = $('[data-count]');
  let countShown = -1;
  const elHeat = $<HTMLElement>('[data-heat]'), elHeatFill = $('.hg-heat-fill'), elToast = $('[data-toast]');
  const elMenu = $('[data-menu]'), elOver = $('[data-over]'), elNight = $('[data-night]'), elBuild = $('[data-buildbar]'), elPop = $('[data-pop]'), elRadial = $('[data-radial]');
  // the ring the build menu is open on, and (on a touch screen) the option tapped once to see it
  let radialSlot = -1, radialPick: TowerKind | null = null;
  // the reach of the defence being looked at, drawn on the ground round its ring
  let reachOf: { slot: number; r: number } | null = null;
  function closeRadial() { elRadial.hidden = true; radialSlot = -1; radialPick = null; reachOf = null; }
  // the apiary in 3D: its own little scene, shown in place of the meadow
  const elAp3 = $('[data-ap3]'), elAp3Sheet = $('[data-ap3-sheet]');
  let apOn = false;
  const apFlat = false; // the flat board, kept for if the 3D one ever can't be shown
  let apPick: (id: string) => void = () => {};
  const ap3 = createApiary3D({
    models: hiveModels, tree: treeGeo, pale: paleGeo, scrub: scrubGeo, leafMat, env: o.env,
    places: MAP_AT.map((at, i) => ({ at: at as [number, number], col: MAP_COL[i] })),
    layer: $('[data-ap3-layer]'), reduceMotion: o.reduceMotion,
    onPick: (id) => apPick(id),
    onSocket: (i) => apSocket(i),
  });
  let apSocket: (i: number) => void = () => {};
  // the island fits between the top bar and the sheet
  const apFit = () => ap3.resize(viewW, viewH, ($('.hg-ap3-top').getBoundingClientRect().bottom - elAp3.getBoundingClientRect().top) + 8, elAp3Sheet.offsetHeight + 12);
  const elSetup = $('[data-setup]'), elSaves = $('[data-saves]'), elPause = $('[data-pause]');
  // A list that runs past the bottom of the screen says so: a "More" pill just
  // above the buttons (a tap scrolls on), and the list itself fades out at the
  // bottom edge. Both go once you've reached the end
  const moreCue = (scroller: HTMLElement, anchor: HTMLElement, fade: boolean) => {
    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = 'hg-more';
    pill.tabIndex = -1;
    pill.setAttribute('aria-hidden', 'true');
    pill.textContent = 'More';
    anchor.appendChild(pill);
    const check = () => {
      const more = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight > 12;
      pill.classList.toggle('is-on', more);
      if (fade) scroller.classList.toggle('is-more', more);
    };
    pill.addEventListener('click', (e) => { e.stopPropagation(); scroller.scrollBy({ top: scroller.clientHeight * 0.7, behavior: o.reduceMotion ? 'auto' : 'smooth' }); });
    scroller.addEventListener('scroll', check, { passive: true });
    new ResizeObserver(check).observe(scroller);
    new MutationObserver(() => requestAnimationFrame(check)).observe(scroller, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
    requestAnimationFrame(check);
  };
  moreCue(elNight, elNight.querySelector<HTMLElement>(':scope > .hg-actions')!, false);
  moreCue(elOver, elOver.querySelector<HTMLElement>(':scope > .hg-actions')!, false);
  moreCue(elSetup.querySelector<HTMLElement>('[data-setup-body]')!, elSetup.querySelector<HTMLElement>(':scope > .hg-actions')!, true);
  { const col = hud.querySelector<HTMLElement>('[data-colony]')!; moreCue(col.querySelector<HTMLElement>('[data-colony-body]')!, col.querySelector<HTMLElement>(':scope > .hg-actions')!, true); }
  const elShop = $('[data-shop]'), elShopTip = $('[data-shop-tip]'), elNudge = $('[data-nudge]');
  const elGo = $('[data-done]'), elGoFill = $('[data-go-fill]'), elGoT = $('[data-go-t]');
  let peek: 'reducer' | 'dance' | TowerKind | null = null; // the shop item under the mouse or the keyboard
  let allow0 = 1; // what there was to spend when midday began: the honey meter's full width
  const elCall = $<HTMLButtonElement>('[data-call]'), elCallN = $('[data-call-n]');
  const elHint = $('[data-hint]'), elMap = $('[data-map]'), elArrow = $('[data-arrow]'), elStick = $('[data-stick]');
  const mapCv = elMap.querySelector('canvas')!, mapCx = mapCv.getContext('2d')!;
  const elArrowName = elArrow.querySelector('span')!;
  const elCoach = $('[data-coach]'), elCoachPips = $('[data-coach-pips]'), elCoachKick = $('[data-coach-kick]'), elCoachT = $('[data-coach-t]'), elCoachS = $('[data-coach-s]'), elCoachDo = $('[data-coach-do]'), elSpeed = $('[data-speed]');
  let toastT = 0;
  // Everything the game tells you goes in one slot under the clock, one at a time,
  // and fades on its own. Only the day's big moments get the big caption mid-screen
  const msgQ: { m: string; d: number }[] = [];
  let msgText = '', msgT = 0, msgOn = 0;
  const toast = (msg: string, long = false, big = false) => {
    if (big) { elToast.textContent = msg; elToast.classList.toggle('is-long', msg.length > 34); elToast.classList.add('is-on'); toastT = long ? 3.2 : 1.8; return; }
    const d = long ? 3.6 : 2.4;
    if (msgT > 0 && msgText === msg) { msgT = Math.max(msgT, d); return; }
    if (msgQ.some((q) => q.m === msg)) return;
    msgQ.push({ m: msg, d });
    if (msgQ.length > 3) msgQ.shift(); // old news goes first
  };
  // tips you only need until you've done the thing once, kept with the save
  const learned = (k: string) => save.tips.includes(k);
  const learn = (k: string) => { if (!learned(k)) { save.tips.push(k); store(save); } };
  const elQueens = $('[data-queens]'), elCard = $('[data-card]'), elColony = $('[data-colony]'), elMapLabel = elMap.querySelector('span')!;
  const elRoll = $('[data-roll]'), elRollText = $('[data-roll-text]'), elDie = $('[data-die]'), elRollGo = $<HTMLButtonElement>('[data-roll-go]'), elMorningBtn = $<HTMLButtonElement>('[data-morning]'), elRollMap = $('[data-rollmap]');
  // ---- the field guide ----
  const KIND = { flower: 'Flower', foe: 'Enemy', bee: 'Bees' } as const;
  // Flowers have 3 levels: found, then a second and a third fact as the
  // swarm works more of them, over every run. By the third the foragers know
  // it well and drink it faster (real bees stick to one flower and get quicker).
  const TIER = [12, 40]; // nectar and pollen worked, for levels 2 and 3
  const tierOf = (key: string) => {
    if (!save.guide.includes(key)) return 0;
    const g = GUIDE.find((e) => e.key === key);
    if (!g?.more) return 1;
    const w = save.worked[key] || 0;
    return 1 + (w >= TIER[0] ? 1 : 0) + (w >= TIER[1] ? 1 : 0);
  };
  const pips = (g: Entry) => g.more ? `<span class="hg-pips" aria-label="${tierOf(g.key)} of 3">${[1, 2, 3].map((i) => `<i${i <= tierOf(g.key) ? ' class="on"' : ''}></i>`).join('')}</span>` : '';
  const cardHTML = (g: Entry, kick: string | false) => {
    const t = tierOf(g.key);
    const facts = [g.fact, ...(g.more && t >= 2 ? [g.more[0]] : []), ...(g.more && t >= 3 ? [g.more[1]] : [])];
    const next = g.more && t < 3 ? '<p class="hg-card-next">Work more of it to learn more.</p>' : '';
    const known = g.more && t >= 3 ? ' Known well: drunk 25% faster.' : '';
    return `${photo(g)}<div><p class="hg-card-kick">${kick || KIND[g.kind]}${pips(g)}</p><h3>${g.name}</h3>${facts.map((f) => `<p>${f}</p>`).join('')}<p class="hg-card-does">${g.does}${known}</p>${next}</div>`;
  };
  const where = (g: Entry) => {
    const at = PLACES.filter((pl, i) => save.places.includes(i) && (g.kind === 'flower' ? pl.flowers.includes(g.key) : g.kind === 'foe' ? g.key in pl.foes : false)).map((pl) => pl.short);
    return at.length ? `Found in: ${at.join(', ')}` : g.kind === 'bee' ? 'Keep playing' : "Somewhere you haven't been";
  };

  const cardQ: string[] = [];
  let cardT = 0, cardGap = 0;
  // a small note that something's gone in the guide; the fact is there if you
  // want it, on L (so the mouse doesn't have to cross the meadow and drag the
  // swarm with it), and the game holds still while you read
  let cardKey = '', cardKick = '', reading = false;
  // Some cards pay for reading, once per save, and the gift follows from the
  // fact: read about wasps and you fit the narrow entrance it talks about
  const gift = (key: string): Prize | null => {
    if (save.read.includes(key)) return null;
    switch (key) {
      case 'wasp': return reducer ? { label: '+20 honey', apply: () => { honey += 20; } } : { label: 'a free entrance reducer', apply: () => { reducer = true; reducerMesh.visible = true; drawShop(); } };
      case 'hornet': return { label: 'more venom', apply: () => { venomBonus += VENOM_UP; venom += VENOM_UP; } };
      case 'venom': return { label: 'quicker venom', apply: () => { venomFill *= 1.3; } };
      case 'dance': return { label: '+3 bees', apply: () => setSwarm(swarm.length + 3) };
      case 'swarm': return { label: '+5 bees', apply: () => setSwarm(swarm.length + 5) };
      case 'heat': return { label: 'heat +50%', apply: () => { heat = Math.min(1, heat + 0.5); } };
      case 'varroa': return { label: 'mites halved', apply: () => { mites *= 0.5; } };
      case 'queen': return { label: 'hive +2', apply: () => { hiveHp = Math.min(HIVE_HP, hiveHp + 2); } };
      case 'clover': case 'borage': case 'ivy': return { label: '+20 honey', apply: () => { honey += 20; } };
      default: return null;
    }
  };
  const closeCard = () => {
    if (!reading) return;
    reading = false;
    cardT = 0.01;
  };
  const openCard = () => {
    const g = GUIDE.find((e) => e.key === cardKey);
    if (!g || reading || !elCard.classList.contains('is-on')) return;
    reading = true;
    keys.l = keys.r = keys.u = keys.d = false;
    stickOff();
    elCard.classList.add('is-open');
    const gf = gift(cardKey);
    if (gf) { gf.apply(); save.read.push(cardKey); store(save); }
    elCard.innerHTML = `${cardHTML(g, cardKick)}<button type="button" class="hg-card-close" aria-label="Close">✕</button>${gf ? `<p class="hg-card-gift">For reading it: ${gf.label}.</p>` : ''}<p class="hg-card-paused">Paused. ${coarse ? 'Close it' : 'Press <kbd>L</kbd>'} to carry on.</p>`;
    elCard.querySelector('button')!.addEventListener('click', (ev) => { ev.stopPropagation(); closeCard(); });
    cardT = Infinity;
  };
  const showCard = (key: string) => {
    const g = GUIDE.find((e) => e.key === key);
    if (!g) return;
    cardKey = key;
    elCard.classList.remove('is-open');
    const t = tierOf(key);
    cardKick = t > 1 ? `Level ${t} of 3` : 'New in the field guide';
    elCard.innerHTML = `${photo(g)}<div><p class="hg-card-kick">${t > 1 ? `Level ${t} in the guide` : 'New in the guide'}${pips(g)}</p><h3>${g.name}</h3>${gift(key) ? `<p class="hg-card-gift">Read it for ${gift(key)!.label}</p>` : ''}</div><button type="button" class="hg-card-more">${coarse ? 'Read' : 'Press <kbd>L</kbd> to learn more'}</button><button type="button" class="hg-dismiss" aria-label="Close">✕</button>`;
    elCard.querySelector('.hg-card-more')!.addEventListener('click', (e) => { e.stopPropagation(); openCard(); });
    elCard.querySelector('.hg-dismiss')!.addEventListener('click', (e) => { e.stopPropagation(); cardT = 0.01; }); // it's in the guide either way
    elCard.hidden = false;
    requestAnimationFrame(() => elCard.classList.add('is-on'));
    cardT = coarse ? 4.5 : 6;
  };
  // Every find gets its own small card, one at a time with a breath between
  // them, so they never pile up. Up to 3 wait their turn; anything past that
  // goes quietly in the guide and the night lists it
  const todayNew: string[] = [];
  const nameList = (keys: string[]) => {
    const ns = keys.map((k) => GUIDE.find((e) => e.key === k)!.name);
    return ns.length > 1 ? `${ns.slice(0, -1).join(', ')} and ${ns[ns.length - 1]}` : ns[0];
  };
  // tonight's finds, as small cards you can open in the guide
  const renderNew = () => {
    const el = hud.querySelector<HTMLElement>('[data-night-finds]');
    if (!el) return;
    el.innerHTML = todayNew.map((k) => { const g = GUIDE.find((e) => e.key === k)!; const t = tierOf(k); return `<button type="button" class="hg-find" data-find="${k}">${photo(g)}<span><b>${g.name}</b><small>${g.more && t > 1 ? `Level ${t} of 3` : ({ flower: 'New flower', foe: 'New enemy', bee: 'New in the hive' } as const)[g.kind]}</small></span></button>`; }).join('');
    el.querySelectorAll<HTMLElement>('[data-find]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); guideSel = b.dataset.find!; openBook('guide', elNight); }));
    if (phase === 'night') drawDots();
  };
  const found = (key: string) => {
    if (!GUIDE.some((e) => e.key === key) || save.guide.includes(key)) return;
    save.guide.push(key);
    store(save);
    todayNew.push(key);
    note(key);
  };
  // a flower worked up a level
  const levelUp = (key: string) => {
    store(save);
    if (!todayNew.includes(key)) todayNew.push(key);
    note(key);
  };
  // A flower found in the morning says so on its own label over the patch,
  // with Read there, rather than a second card naming it again. Anything
  // else (a wasp, the dance) gets the card
  let tagNew = '';
  const note = (key: string) => {
    if (phase === 'forage' && SPECIES.some((sp) => sp.key === key)) tagNew = key;
    else if ((phase === 'forage' || phase === 'defend') && !cardQ.includes(key) && cardQ.length < 3) cardQ.push(key);
    renderNew();
  };
  const readTag = () => {
    const key = tagNew;
    if (!key || reading) return;
    cardKey = key;
    const t = tierOf(key);
    cardKick = t > 1 ? `Level ${t} of 3` : 'New in the field guide';
    cardQ.splice(0, cardQ.length, ...cardQ.filter((k) => k !== key));
    elCard.hidden = false;
    elCard.classList.add('is-on');
    tagNew = '';
    openCard();
  };
  const guideCount = () => `${GUIDE.filter((g) => save.guide.includes(g.key)).length} of ${GUIDE.length}`;
  // The guide reads like a real one: plates to pick from, and one entry open
  // at a time beside them (above them on a phone)
  let guideSel = '';
  const guideHTML = () => {
    const has = (g: Entry) => save.guide.includes(g.key);
    const esc = (x: string) => x.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
    const GROUPS: [Entry['kind'], string][] = [['flower', 'Flowers'], ['foe', 'Enemies'], ['bee', 'The colony']];
    const tile = (g: Entry) => has(g)
      ? `<button type="button" class="hg-gtile${todayNew.includes(g.key) ? ' is-new' : ''}" data-g="${g.key}" aria-pressed="false">${photo(g)}<b>${g.name}</b>${pips(g)}</button>`
      : `<div class="hg-gtile is-unknown" title="${where(g)}"><span>?</span><b>Not found yet</b><small>${where(g).replace('Found in: ', '')}</small></div>`;
    return `<div class="hg-gbook">
      <div class="hg-gread" data-gread></div>
      <div class="hg-gplates">
        <p class="hg-small">${guideCount()} found. You find them by playing.</p>
        ${GROUPS.map(([k, label]) => { const gs = GUIDE.filter((g) => g.kind === k); return `<h3>${label} <span>${gs.filter(has).length} of ${gs.length}</span></h3><div class="hg-gtiles">${[...gs.filter(has), ...gs.filter((g) => !has(g))].map(tile).join('')}</div>`; }).join('')}
        <details class="hg-credits"><summary>Photo credits</summary><p>Photos from Wikimedia Commons.</p><ul>${GUIDE.filter((g) => CREDITS[g.key]).map((g) => { const c = CREDITS[g.key]; return `<li>${g.name}: <a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.by || 'Unknown')}</a>, ${esc(c.licence)}</li>`; }).join('')}</ul></details>
      </div>
    </div>`;
  };
  const readGuide = (body: HTMLElement, key: string, scroll = false) => {
    const g = GUIDE.find((e) => e.key === key);
    const pane = body.querySelector<HTMLElement>('[data-gread]');
    if (!g || !pane) return;
    guideSel = key;
    const t = tierOf(key);
    const facts = [g.fact, ...(g.more && t >= 2 ? [g.more[0]] : []), ...(g.more && t >= 3 ? [g.more[1]] : [])];
    // a gift that still makes sense when read at night
    const gf = phase === 'night' && key === 'varroa' ? gift(key) : null;
    if (gf) { gf.apply(); save.read.push(key); store(save); }
    pane.innerHTML = `${photo(g)}<div class="hg-gread-text"><p class="hg-card-kick">${todayNew.includes(key) ? 'New today' : KIND[g.kind]}${pips(g)}</p><h4>${g.name}</h4>${facts.map((f) => `<p>${f}</p>`).join('')}<p class="hg-gread-does">${g.does}${g.more && t >= 3 ? ' Known well: drunk 25% faster.' : ''}</p>${g.more && t < 3 ? '<p class="hg-gread-next">Work more of it to learn more.</p>' : ''}${gf ? `<p class="hg-card-gift">Read it: ${gf.label}</p>` : ''}</div>`;
    body.querySelectorAll<HTMLElement>('[data-g]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.g === key)));
    if (scroll && matchMedia('(max-width: 760px)').matches) body.scrollTo({ top: 0, behavior: o.reduceMotion ? 'auto' : 'smooth' });
  };
  // ---- the die, for a new queen ----
  const PIPS = [[4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
  const setDie = (v: number) => { elDie.innerHTML = Array.from({ length: 9 }, (_, i) => `<i${PIPS[v - 1].includes(i) ? ' class="on"' : ''}></i>`).join(''); };
  const roll = () => {
    if (rolled) return;
    rolled = true;
    elRollGo.disabled = true;
    const v = 1 + Math.floor(Math.random() * 6);
    const land = () => {
      setDie(v);
      elDie.classList.remove('is-rolling');
      elDie.classList.add('is-landed');
      if (v <= (blind() ? 2 : 3)) { // a skep's small, so it swarms more
        queens = Math.min(3, queens + 1);
        base = Math.max(4, base - 3);
        setSwarm(swarm.length - 3);
        elRollText.textContent = `${v}. She stays, in a nuc beside the hive with a few bees of her own. If the hive falls, she takes over.`;
        found('nuc');
      } else if (v < 6) {
        // a swarm settles somewhere close: you pick which way
        moveNext = true;
        const near = NEAR[place];
        moveTo = near[0];
        const pickHome = () => {
          elRollText.innerHTML = `${v}. Swarm. The old queen leaves with half the bees and you go with her. A daughter queen keeps the old hive going. Pick a new home: <b>${save.places.includes(moveTo) ? PLACES[moveTo].short : `to the ${dirTo(place, moveTo)}`}</b>.`;
          elRollMap.innerHTML = mapSVG({ choose: near, sel: moveTo });
          elRollMap.querySelectorAll<SVGElement>('[data-place], [data-cell-of]').forEach((g) => g.addEventListener('click', (e) => { e.stopPropagation(); moveTo = Number(g.dataset.place ?? g.dataset.cellOf); pickHome(); }));
        };
        pickHome();
        elRollMap.hidden = false;
      } else {
        // high winds: no choosing, and it's a long way
        moveNext = true;
        moveTo = FAR[place];
        elRollText.innerHTML = '6. Swarm, in high winds. The swarm is blown a long way off course. A daughter queen keeps the old hive going, and you find out where the rest come down.';
        elRollMap.innerHTML = mapSVG({ wind: true });
        elRollMap.hidden = false;
      }
      drawDots();
    };
    if (o.reduceMotion) return land();
    elDie.classList.add('is-rolling');
    let n = 0;
    const spin = setInterval(() => {
      setDie(1 + Math.floor(Math.random() * 6));
      if (++n >= 12) { clearInterval(spin); land(); }
    }, 70);
  };
  // the upgrades on show (the heat ball's is for hornets: no use before you've met one), and how many you can buy now
  const upsShown = () => UPGRADES.filter((u) => u.key !== 'heat' || metHornets());
  // hives you haven't got yet, bought once with banked honey for every colony after
  const hiveLocked = (k: HiveKind) => HIVES[k].cost > 0 && !save.hives.includes(k);
  const hivesToBuy = () => HIVE_PICKS.filter(hiveLocked);
  const unlockHive = (k: HiveKind) => {
    if (!hiveLocked(k) || save.bank < HIVES[k].cost) return false;
    const was = save.bank;
    save.bank -= HIVES[k].cost;
    save.hives.push(k);
    store(save);
    hud.querySelectorAll('[data-bank]').forEach((x) => (x.textContent = String(save.bank)));
    toast(`${HIVES[k].name} hive: yours for every new colony`, true);
    queueMicrotask(() => spendFx(HIVES[k].cost, was));
    return true;
  };
  const upsCan = () => upsShown().filter((u) => save.up[u.key] < u.max && save.bank >= u.cost(save.up[u.key])).length + hivesToBuy().filter((k) => save.bank >= HIVES[k].cost).length;
  // what you can buy first, then what you're saving for, then what's done
  const drawUps = (ups: HTMLElement, just = '') => {
    ups.innerHTML = '';
    const rank = (u: (typeof UPGRADES)[number]) => { const l = save.up[u.key]; return l >= u.max ? 2 : save.bank >= u.cost(l) ? 0 : 1; };
    const note = document.createElement('p');
    note.className = 'hg-bank';
    note.innerHTML = `<i class="hg-hex"></i>Honey banked <b data-bank>${save.bank}</b>`;
    ups.appendChild(note);
    upsShown().slice().sort((a, b) => rank(a) - rank(b)).forEach((u) => {
      const lvl = save.up[u.key];
      const b = document.createElement('button');
      b.type = 'button';
      const maxed = lvl >= u.max;
      const cost = u.cost(lvl), short = cost - save.bank;
      b.disabled = maxed || short > 0;
      b.className = maxed ? 'is-max' : short > 0 ? '' : 'is-can';
      if (u.key === just) b.classList.add('is-just');
      const pips = `<span class="hg-up-lvl" aria-label="Level ${lvl} of ${u.max}">${Array.from({ length: u.max }, (_, i) => `<i${i < lvl ? ' class="on"' : ''}></i>`).join('')}</span>`;
      b.innerHTML = `<span class="hg-up-name">${u.name}${pips}</span><span class="hg-up-what">${maxed ? 'As good as it gets' : `Next: ${u.what(lvl)}`}</span><span class="hg-up-cost">${maxed ? 'Done' : `<i class="hg-hex"></i>${cost}`}</span>${!maxed && short > 0 ? `<span class="hg-up-short">${short} more honey</span>` : ''}`;
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        if (b.disabled) return;
        const was = save.bank;
        save.bank -= cost;
        save.up[u.key] = lvl + 1;
        store(save);
        if (u.key === 'bees') base += 2;
        hud.querySelectorAll('[data-bank]').forEach((x) => (x.textContent = String(save.bank)));
        toast(`${u.name}: level ${lvl + 1}`);
        drawUps(ups, u.key);
        menuUps();
        spendFx(cost, was);
      });
      ups.appendChild(b);
    });
    // the hives still to buy: for new colonies, so they say so
    hivesToBuy().forEach((k) => {
      const H = HIVES[k], short = H.cost - save.bank;
      const b = document.createElement('button');
      b.type = 'button';
      b.disabled = short > 0;
      b.className = `hg-up-hive${short > 0 ? '' : ' is-can'}`;
      b.innerHTML = `<span class="hg-up-name">${H.name} hive</span><span class="hg-up-what">For new colonies. ${H.up}, but ${H.down.charAt(0).toLowerCase()}${H.down.slice(1)}</span><span class="hg-up-cost"><i class="hg-hex"></i>${H.cost}</span>${short > 0 ? `<span class="hg-up-short">${short} more honey</span>` : ''}`;
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!unlockHive(k)) return;
        drawUps(ups);
        menuUps();
      });
      ups.appendChild(b);
    });
  };
  // a count on the Records button when there's an upgrade you can afford
  const menuUps = () => { const el = hud.querySelector<HTMLElement>('[data-ups-n]'); if (el) el.textContent = upsCan() ? String(upsCan()) : ''; };

  // ---------------- the colony ----------------
  let colonyFrom: HTMLElement = elMenu, bookTab = 'comb';
  let combFor = ''; // the hive whose comb is shown, when you've gone into one from the apiary
  const BOOK: Record<string, string> = { comb: 'Your colony', map: 'The apiary', guide: 'Field guide', hive: 'Records' };
  const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-GB')} ${n === 1 ? one : many}`;
  // from the menu it's the saved run; during one, the bees flying now
  // how long she's got: her life, less what flying and mites have used up
  const lifeLeft = (w: Worker, age: number) => {
    const left = Math.round(w.life - age - (w.worn ?? 0));
    return left <= 1 ? 'her last day or so' : `about ${plural(left, 'day')} left`;
  };
  const colonyNow = () => {
    const look = combFor ? loadWorld().cols.find((c) => c.id === combFor) : undefined;
    if (look && (phase === 'menu' || phase === 'over' || look.id !== loadWorld().active)) return { bees: look.bees ?? [], q: look.queen ?? null, d: look.day ?? 1, spare: look.queens ?? 0, mt: look.mites ?? 4, sk: look.hiveKind === 'skep' };
    if (phase === 'menu') { const r = loadRun(); return { bees: r?.bees ?? [], q: r?.queen ?? null, d: r?.day ?? 1, spare: r?.queens ?? 0, mt: r?.mites ?? 4, sk: r?.hiveKind === 'skep' }; }
    return { bees: swarm.map((b) => b.w), q: queen, d: day, spare: queens, mt: mites, sk: blind() };
  };
  // the queens' family tree, under the map: a swarm or a fallen hive passes the crown on
  const queensHTML = () => {
    const { q } = colonyNow();
    // the family tree: every queen, who her mother was, and how it ended
    const line = save.line.length ? save.line : q ? [{ id: q.id ?? 'q', n: q.n, mum: null, at: 0, day: q.since, col: '' } as Royal] : [];
    if (line.length < 2) return ''; // one queen is just the one on the comb
    const ids = new Set(line.map((l) => l.id));
    const reigning = new Map(loadWorld().cols.map((c) => [c.queen?.id, c] as const));
    if (q?.id && phase !== 'menu') reigning.set(q.id, { place } as Run);
    const node = (l: Royal): string => {
      const kids = line.filter((k) => k.mum === l.id);
      const now = reigning.get(l.id);
      const st = now ? `reigns in ${PLACES[now.place ?? 0].short} now` : l.end ? l.end.toLowerCase() : 'her hive was given up';
      return `<li><span class="hg-royal${now ? ' is-alive' : ''}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 15h14l1-9-4.5 3.5L10 4 6.5 9.5 2 6z" fill="${now ? '#f5b942' : 'none'}" stroke="#f5b942" stroke-width="1.4" stroke-linejoin="round"/></svg><b>Queen ${l.n}</b><small>${PLACES[l.at]?.short ?? ''}, from day ${l.day}. ${st[0].toUpperCase()}${st.slice(1)}.</small></span>${kids.length ? `<ul>${kids.map(node).join('')}</ul>` : ''}</li>`;
    };
    const roots = line.filter((l) => !l.mum || !ids.has(l.mum));
    return `<h3>Queens</h3><p class="hg-small">Every queen your colonies have had. A swarm or a fallen hive passes the crown to a daughter.</p><ul class="hg-tree">${roots.map(node).join('')}</ul>`;
  };
  // every bee lost, under the records
  const fallenHTML = () => {
    const fl = save.fallen;
    if (!fl.length) return '';
    const names = fl.map((f) => `<p><b>${f.n}</b><span>${plural(f.age, 'day')} old. ${f.how}${f.at !== undefined ? `, ${PLACES[f.at]?.short ?? ''}` : ''}, day ${f.day}.</span></p>`).join('');
    const roll = fl.length > 7 && !o.reduceMotion;
    return `<h3>Remembered</h3><div class="hg-memorial"><p class="hg-mem-count"><b>${fl.length.toLocaleString('en-GB')}</b>${fl.length === 1 ? 'bee' : 'bees'} remembered</p>
      <div class="hg-names${roll ? ' is-rolling' : ''}"><div class="hg-names-track" style="--dur:${Math.max(18, fl.length * 2.4)}s">${names}${roll ? names : ''}</div></div>
      <p class="hg-small hg-fact">In a real hive, undertaker bees carry the dead out and drop them well away from home.</p></div>`;
  };
  // ---- the apiary: every colony at a glance, as cells of comb ----
  // Each colony is at its own day, so what's coming is that colony's own:
  // the hornets turn up on HORNET_DAY, the European ones on EURO_DAY, a giant
  // on the days bossToday() says. Mites and an empty set of rings make it worse
  type Watch = { lvl: 0 | 1 | 2; say: string };
  const watchOf = (r: Run): Watch => {
    const d = r.day, mt = r.mites ?? 4;
    const inDays = (n: number) => (n === 1 ? 'tomorrow' : `in ${n} days`);
    if (r.weak) return { lvl: 2, say: 'Weakened. Another bad day and it falls' };
    if (d >= HORNET_DAY && !r.towers.length) return { lvl: 2, say: 'Hornets about, nothing built' };
    if (d >= HORNET_DAY && (d % 3 === 0 || d >= 7)) return { lvl: 2, say: 'A giant hornet today' };
    if (mt >= 40) return { lvl: 2, say: 'Bad with mites' };
    if (d < HORNET_DAY) return { lvl: HORNET_DAY - d <= 1 ? 1 : 0, say: `Hornets ${inDays(HORNET_DAY - d)}` };
    if (d < EURO_DAY && (PLACES[r.place ?? 0].foes.euro ?? 0) > 0) return { lvl: EURO_DAY - d <= 1 ? 1 : 0, say: `European hornets ${inDays(EURO_DAY - d)}` };
    if (mt >= 15) return { lvl: 1, say: 'Mites building up' };
    return { lvl: 0, say: 'Holding' };
  };
  const WATCH_CLS = ['is-calm', 'is-watch', 'is-danger'];
  // ---- the forecast: how a colony's afternoon goes if the keeper isn't there ----
  // The afternoon itself is worked out the way the game works it out (how many
  // waves, how big, how tough on this day, this place's mix, the giant, what
  // each kind does to the hive). What stops them is an estimate: guard posts
  // and the swarm sting a share of the time they could, traps fill up, and
  // bees on the hive trade themselves for what they hit. FC holds the shares,
  // to be tuned by playing
  const FC = { guard: 0.35, swarm: 0.08, contact: 0.5, trapShare: 0.3, patch: 0.15, holds: 7, close: 15 };
  type FKind = Foe | 'scout' | 'giant';
  const FC_HP: Record<FKind, number> = { wasp: 1.5, hornet: 3, euro: 7, scout: 1, giant: 90 };
  const FC_HARM: Record<FKind, number> = { wasp: 0.6, hornet: 1, euro: 1.5, scout: 1, giant: 4 };
  type Forecast = { lvl: 0 | 1 | 2; harm: number; stolen: number; foes: number; giant: boolean; waves: number };
  // foeMix() for any day and place
  const mixOn = (d: number, pl: number): Partial<Record<Foe, number>> => {
    if (d < HORNET_DAY) return { wasp: 1 };
    const m: Partial<Record<Foe, number>> = { ...PLACES[pl].foes };
    if (d < EURO_DAY) delete m.euro;
    else m.euro = Math.max(m.euro ?? 0, 0.25);
    m.wasp = Math.max(m.wasp ?? 0, 0.3);
    const sum = Object.values(m).reduce((a, b) => a + (b ?? 0), 0);
    for (const k of Object.keys(m) as Foe[]) m[k] = m[k]! / sum;
    return m;
  };
  const forecastOf = (r: Run): Forecast => {
    const d = r.day, dd = Math.max(1, d - (r.moves ?? 0) * 2), late = Math.max(0, dd - 4), out = d >= HORNET_DAY;
    const waves = 2 + d, T = waves * Math.max(3, 8 - d * 0.45) + 8;
    const tg = 1 + (dd - 1) * 0.25 + late ** 2 * 0.08 + T / 2 / 240; // as tough() is halfway through
    const hp = (k: FKind) => (k === 'wasp' || k === 'scout' ? Math.max(1, Math.round(FC_HP[k] * tg)) : Math.round(FC_HP[k] * tg));
    const mix = mixOn(d, r.place ?? 0);
    const n: Record<FKind, number> = { wasp: 0, hornet: 0, euro: 0, scout: 0, giant: 0 };
    const small: FKind = out ? 'scout' : 'wasp';
    for (let w = 0; w < waves; w++) {
      const k = Math.min(30, 1 + d + Math.floor(late * 1.5) + w * 2);
      // after the first, about one wave in four is scouts, three more of them
      const sc = w === 0 ? 0 : 0.26;
      for (const f of Object.keys(mix) as Foe[]) n[f] += k * (1 - sc) * mix[f]!;
      n[small] += sc * (k + 3);
      if (d >= 5) n[small] += d - 3; // the ones that slip in round the edges
    }
    const giant = out && (d % 3 === 0 || d >= 7);
    if (giant) n.giant = 1;
    const kinds = Object.keys(n) as FKind[];
    const foes = kinds.reduce((a, k) => a + n[k], 0);
    // what stops them
    const bees = r.bees?.length ?? r.base;
    const patch = 1 + FC.patch * r.towers.filter((t) => t.kind === 'patch').reduce((a, t) => a + t.lvl, 0);
    let budget = r.towers.filter((t) => t.kind === 'guard').reduce((a, t) => a + (((1 + t.lvl) * (1 + 0.35 * (t.lvl - 1))) / 0.7) * (0.8 + 0.4 * (t.lvl - 1)), 0) * T * FC.guard;
    budget += (((bees + 1) * (r.dmg ?? 1)) / (r.fireEvery || 0.4)) * T * FC.swarm;
    budget *= patch;
    // traps and bees on the hive take out whole ones, not hit points
    const caught = Math.min(r.towers.filter((t) => t.kind === 'trap').reduce((a, t) => a + 3 + (t.lvl - 1) * 2, 0), (foes - n.giant) * FC.trapShare) + bees * FC.contact;
    const left = Math.max(0, 1 - caught / Math.max(1, foes - n.giant));
    const totalHp = kinds.reduce((a, k) => a + n[k] * (k === 'giant' ? 1 : left) * hp(k), 0);
    const through = 1 - Math.min(1, budget / Math.max(1, totalHp));
    const shell = hiveOf(r) === 'wbc' ? 0.85 : 1;
    const red = (k: FKind) => (r.reducer ? (k === 'wasp' ? 0.2 : 0.5) : 1);
    const harm = kinds.reduce((a, k) => a + n[k] * (k === 'giant' ? 1 : left) * through * FC_HARM[k] * red(k) * shell, 0);
    const stolen = n.wasp * left * through * (r.reducer ? 1 : 3);
    return { lvl: harm < FC.holds ? 0 : harm < FC.close ? 1 : 2, harm, stolen, foes, giant, waves };
  };
  const FC_SAY = ['Holds', 'Close call', 'At risk'];
  // how the colony's doing on the board: the forecast, made worse by bad mites
  const levelOf = (r: Run) => Math.max(forecastOf(r).lvl, (r.mites ?? 4) >= 40 || r.weak ? 2 : 0) as 0 | 1 | 2;
  // ---- one visit a day: the colonies the keeper didn't go to have their day without them ----
  // The morning brings in about half what you'd bring home yourself (your own
  // average, so it keeps up as you get better). The afternoon goes as the
  // forecast says. A hive that's overrun isn't lost straight away: it's
  // weakened, loses bees, and only falls if it's overrun again while it's
  // weak. Then the night, as at home: the queen lays, old bees go, mites grow
  const AWAY_HONEY = 0.5;
  const awayDay = (c: Run): Away & { gone: boolean } => {
    const fc = forecastOf(c), d = c.day, qn = `Queen ${c.queen?.n ?? 'unknown'}`;
    const bees = [...(c.bees ?? [])];
    const avg = save.stats.days ? save.stats.honey / save.stats.days : 20;
    const made = Math.max(0, Math.round(avg * AWAY_HONEY * (breedOf(c) === 'ligustica' ? 1.1 : 1)));
    const stolen = Math.min(Math.round(fc.stolen), save.bank + made);
    save.bank = Math.max(0, save.bank + made - stolen);
    const harm = Math.round(fc.harm), overrun = harm >= HIVE_HP;
    const fall = (n: number, how: string) => {
      for (let i = 0; i < n && bees.length; i++) {
        const w = bees.splice(Math.floor(Math.random() * bees.length), 1)[0];
        save.fallen.unshift({ n: w.n, age: Math.max(0, d - w.born), day: d, how, at: c.place ?? 0, col: c.id });
      }
      save.fallen.length = Math.min(save.fallen.length, 500);
    };
    const honeyBit = `${made > 0 ? ` ${plural(made, 'honey', 'honey')} banked` : ''}${stolen > 0 ? `${made > 0 ? ',' : ''} ${stolen} taken by wasps` : ''}`;
    if (overrun && c.weak) {
      // overrun twice: a spare queen takes the hive on, or it's lost
      if ((c.queens ?? 0) > 0 && c.queen) {
        const l = save.line.find((x) => x.id === c.queen!.id);
        if (l) l.end = 'Her hive fell while the keeper was away';
        const q = newQueen(d, c.queen.id ?? null);
        q.since = d;
        enrol(q, c.id!, c.place ?? 0);
        c.queen = q; c.queens = (c.queens ?? 1) - 1;
        fall(Math.ceil(bees.length * 0.5), 'Lost defending the hive');
        c.weak = false;
        c.bees = bees; c.day = d + 1;
        return { id: c.id!, q: `Queen ${q.n}`, lvl: 2, say: `${qn}'s hive fell. Queen ${q.n}, a spare, has taken it on with the bees that were left.`, gone: false };
      }
      const l = save.line.find((x) => x.id === c.queen?.id);
      if (l) l.end = 'Her hive fell while the keeper was away';
      if (c.queen) save.reigns.unshift({ n: c.queen.n, days: Math.max(1, d - c.queen.since + 1), raised: c.queen.raised, how: 'Fell while the keeper was away' });
      save.reigns.length = Math.min(save.reigns.length, 12);
      fall(bees.length, 'Lost when the hive fell');
      return { id: c.id!, q: qn, lvl: 3, say: `${qn}'s hive fell while you were away.`, gone: true };
    }
    let lvl: 0 | 1 | 2 = 0, say: string;
    if (overrun) {
      const n = Math.ceil(bees.length * 0.4);
      fall(n, 'Lost defending the hive');
      c.weak = true; lvl = 2;
      say = `${qn}'s hive was overrun. ${plural(n, 'bee')} lost. Another day like that and it falls.${honeyBit ? `${honeyBit}.` : ''}`;
    } else {
      const n = Math.min(bees.length, Math.round(harm / 4));
      fall(n, 'Lost defending the hive');
      if (harm < FC.holds) c.weak = false;
      lvl = harm < FC.holds ? 0 : 1;
      say = `${qn}'s hive held${lvl ? ', just' : ''}.${n ? ` ${plural(n, 'bee')} lost.` : ''}${honeyBit ? `${honeyBit}.` : ''}`;
    }
    // the night: one more bee (two in a top bar), the old ones go, mites grow
    const taken = new Set(bees.map((b) => b.n));
    const mt = c.mites ?? 4;
    const born = 1 + (hiveOf(c) === 'topbar' ? 1 : 0);
    for (let i = 0; i < born; i++) {
      const free = NAMES.filter((x) => !taken.has(x));
      const nm = free.length ? pick(free) : `${pick(NAMES)} ${['II', 'III', 'IV'][Math.floor(Math.random() * 3)]}`;
      taken.add(nm);
      bees.push({ n: nm, t: Math.floor(Math.random() * TRAITS.length), born: d + 1, life: Math.round((32 + Math.random() * 14) * (1 - mt / 250)), held: 0 });
    }
    bees.forEach((b) => { b.worn = (b.worn ?? 0) + mt / 100; });
    const old = bees.filter((b) => d - b.born + (b.worn ?? 0) >= b.life);
    if (old.length) {
      old.forEach((b) => save.fallen.unshift({ n: b.n, age: Math.max(0, d - b.born), day: d, how: mt >= 40 ? 'Mites and worn wings' : 'Old age', at: c.place ?? 0, col: c.id }));
      save.fallen.length = Math.min(save.fallen.length, 500);
    }
    const miteK = breedOf(c) === 'buckfast' ? 0.75 : 1;
    c.mites = Math.round(Math.min(100, mt * (1 + 0.16 * (1 - 0.3 * save.up.floor) * miteK) + 1.2 * miteK) * 10) / 10;
    c.bees = bees.filter((b) => !old.includes(b));
    c.base = Math.max(c.base, c.bees.length);
    if (c.queen) c.queen.raised += born;
    c.day = d + 1;
    return { id: c.id!, q: qn, lvl, say, gone: false };
  };
  // every colony but the one you were at has its day
  const awayDays = () => {
    const w = loadWorld();
    const away: Away[] = [];
    w.cols = w.cols.filter((c) => {
      if (c.id === w.active) return true;
      const r = awayDay(c);
      away.push(r);
      return !r.gone;
    });
    w.away = away.sort((a, b) => b.lvl - a.lvl);
    storeWorld(w);
    store(save);
  };
  let apiarySel = '';
  // mites as a row of 10 cells, one per 10%
  const miteCells = (mt: number) => `<span class="hg-ap-mites" aria-label="Mites ${Math.round(mt)}%">${Array.from({ length: 10 }, (_, i) => `<i${i < Math.round(mt / 10) ? ' class="on"' : ''}></i>`).join('')}</span>`;
  // ---- stocking a colony's rings from the board ----
  // A hive you're not visiting can still have defences sent over, paid from
  // the bank. Like a midday at the hive, each one can take only so much from
  // the bank in a day (FROM_BANK), so savings can't build everything at once
  let stockRing = -1;
  const stockLeft = (c: Run) => Math.max(0, FROM_BANK - (c.stock?.day === c.day ? c.stock.spent : 0));
  const stockHTML = (c: Run) => {
    const left = Math.min(stockLeft(c), save.bank);
    const wbc = hiveOf(c) === 'wbc';
    // the rings, seen from above: the hive at the bottom, the meadow up the top
    const H = 10.5, hexAt = (x: number, y: number, r: number) => Array.from({ length: 6 }, (_, k) => { const a = (Math.PI / 3) * k + Math.PI / 6; return `${(x + Math.cos(a) * r).toFixed(1)},${(y + Math.sin(a) * r).toFixed(1)}`; }).join(' ');
    const rings = SLOTS.map((sl, i) => {
      if (wbc && i === WBC_NO_RING) return '';
      const x = sl.x * 9, y = sl.z * 9, t = c.towers.find((tw) => tw.slot === i);
      const pips = t ? Array.from({ length: TOWERS[t.kind].cost.length }, (_, k) => `<circle cx="${(x - 5 + k * 5).toFixed(1)}" cy="${(y + H + 4).toFixed(1)}" r="1.5" class="${k < t.lvl ? 'on' : ''}"/>`).join('') : '';
      return `<g class="hg-st-ring${t ? ' is-built' : ''}${stockRing === i ? ' is-sel' : ''}" data-ring="${i}" role="button" tabindex="0" aria-label="${t ? `${TOWERS[t.kind].name}, level ${t.lvl}` : 'Empty ring'}">
        <polygon points="${hexAt(x, y, H)}"/>${t ? `<g transform="translate(${x - 7} ${y - 7}) scale(.35)">${iconOf(t.kind).replace('<svg', '<svg width="40" height="40"')}</g>${pips}` : `<path d="M${x - 3.5} ${y}h7M${x} ${y - 3.5}v7" class="hg-st-plus"/>`}
      </g>`;
    }).join('');
    const map = `<svg class="hg-st-map" viewBox="-84 -104 168 86" aria-label="Its rings">
      <path d="M-14 -20a14 12 0 0 1 28 0z" class="hg-st-hive"/>${rings}</svg>`;
    let pickHTML = `<p class="hg-small">Pick a ring to build on it or upgrade it.</p>`;
    if (stockRing >= 0) {
      const t = c.towers.find((tw) => tw.slot === stockRing);
      const btn = (k: TowerKind, cost: number, label: string, act: string) => `<button type="button" class="hg-st-buy" data-stock="${act}" data-kind="${k}"${cost > left ? ' disabled' : ''}>${iconOf(k)}<span>${label}</span><b><i class="hg-hex"></i>${cost}</b></button>`;
      if (!t) pickHTML = `<div class="hg-st-opts">${(['guard', 'patch', 'trap'] as TowerKind[]).map((k) => btn(k, TOWERS[k].cost[0], TOWERS[k].name, 'build')).join('')}</div>`;
      else if (t.lvl < TOWERS[t.kind].cost.length) pickHTML = `<div class="hg-st-opts">${btn(t.kind, TOWERS[t.kind].cost[t.lvl], `${TOWERS[t.kind].name} to level ${t.lvl + 1}`, 'up')}</div>`;
      else pickHTML = `<p class="hg-small">That ${TOWERS[t.kind].name.toLowerCase()} is fully upgraded.</p>`;
    }
    const reducerHTML = c.reducer ? '' : `<button type="button" class="hg-st-buy is-reducer" data-stock="reducer"${REDUCER_COST > save.bank ? ' disabled' : ''}>${iconOf('reducer')}<span>Entrance reducer<small>Fitted once, outside the daily limit</small></span><b><i class="hg-hex"></i>${REDUCER_COST}</b></button>`;
    return `<div class="hg-stock">
      <p class="hg-card-kick">Send defences over</p>
      <p class="hg-small">Paid from the bank: up to ${plural(left, 'honey', 'honey')} for this hive today${save.bank < stockLeft(c) ? ` (that's all that's in the bank)` : ''}.</p>
      ${map}${pickHTML}${reducerHTML}
    </div>`;
  };
  // buy for colony `id`: build on the picked ring, upgrade it, or fit the reducer
  const stockBuy = (id: string, act: string, kind: TowerKind) => {
    const w = loadWorld();
    const c = w.cols.find((x) => x.id === id);
    if (!c) return;
    const t = c.towers.find((tw) => tw.slot === stockRing);
    const cost = act === 'reducer' ? REDUCER_COST : act === 'up' && t ? TOWERS[t.kind].cost[t.lvl] : TOWERS[kind].cost[0];
    // the reducer is fitted once, so it sits outside the day's allowance
    if (cost > (act === 'reducer' ? save.bank : Math.min(stockLeft(c), save.bank))) return;
    if (act === 'reducer') { if (c.reducer) return; c.reducer = true; }
    else if (act === 'up' && t) t.lvl++;
    else if (stockRing >= 0 && !t) c.towers.push({ slot: stockRing, kind, lvl: 1 });
    else return;
    save.bank -= cost;
    if (act !== 'reducer') c.stock = { day: c.day, spent: (c.stock?.day === c.day ? c.stock.spent : 0) + cost };
    storeWorld(w);
    store(save);
    toast(act === 'reducer' ? 'Reducer sent over' : act === 'up' ? `${TOWERS[kind].name} upgraded` : `${TOWERS[kind].name} sent over`);
  };
  // what today brings a colony, and how it goes without the keeper, in a sentence
  const fcLineOf = (sel: Run) => {
    const fc = forecastOf(sel);
    const harmN = Math.min(HIVE_HP, Math.round(fc.harm)), stolenN = Math.round(Math.min(fc.stolen, save.bank + (sel.honey ?? 0)));
    return `Today: ${plural(fc.waves, 'wave')}, about ${Math.round(fc.foes / 5) * 5 || Math.round(fc.foes)} ${fc.foes >= 1.5 ? 'raiders' : 'raider'}${fc.giant ? ' and a giant hornet' : ''}. Without you, the hive ${harmN >= HIVE_HP ? 'probably falls' : harmN < 1 ? 'should come through untouched' : `takes about ${harmN} of ${HIVE_HP} damage`}${stolenN > 0 && harmN < HIVE_HP ? ` and wasps take about ${plural(stolenN, 'honey', 'honey')}` : ''}.`;
  };
  const apiaryHTML = (canPlay: boolean) => {
    const w = loadWorld();
    if (!w.cols.length) return '<p class="hg-small">No colonies yet. Start day 1.</p>';
    // the colonies in danger first, then the one you're playing
    const cols = [...w.cols].sort((a, b) => levelOf(b) - levelOf(a) || Number(b.id === w.active) - Number(a.id === w.active));
    if (!cols.some((c) => c.id === apiarySel)) apiarySel = (cols.find((c) => c.id === w.active) ?? cols[0]).id!;
    const cells = cols.map((c) => {
      const wt = watchOf(c), fc = forecastOf(c), bees = (c.bees?.length ?? c.base) + 1;
      const defs = c.towers.length + (c.reducer ? 1 : 0);
      return `<button type="button" class="hg-ap-cell ${WATCH_CLS[levelOf(c)]}${c.id === w.active ? ' is-active' : ''}${c.id === apiarySel ? ' is-sel' : ''}" data-ap="${c.id}" aria-pressed="${c.id === apiarySel}">
        <span class="hg-ap-in">
          <small class="hg-ap-place">${c.id === w.active ? '<b>Playing</b>' : PLACES[c.place ?? 0].short} · day ${c.day}</small>
          <b class="hg-ap-queen">Queen ${c.queen?.n ?? 'unknown'}</b>
          <span class="hg-ap-nums"><span><i>${bees}</i>bees</span><span><i>${defs}</i>${defs === 1 ? 'defence' : 'defences'}</span></span>
          ${miteCells(c.mites ?? 4)}
          <em class="hg-ap-watch">${wt.say}</em>
          <span class="hg-ap-fc is-${fc.lvl}">Without you: <b>${FC_SAY[fc.lvl].toLowerCase()}</b></span>
        </span>
      </button>`;
    }).join('');
    // one more cell, waiting: where the next swarm's colony will go
    const next = '<div class="hg-ap-cell is-empty" aria-hidden="true"><span class="hg-ap-in"><b>+</b><small>A swarm founds the next one</small></span></div>';
    const sel = w.cols.find((c) => c.id === apiarySel)!;
    const wt = watchOf(sel), fc = forecastOf(sel);
    // wasps can only take what there is: the bank, and the colony's own unspent honey
    const fcLine = fcLineOf(sel);
    const detail = `<div class="hg-ap-detail ${WATCH_CLS[levelOf(sel)]}">
        <div><b>Queen ${sel.queen?.n ?? 'unknown'}</b><span>${PLACES[sel.place ?? 0].name[0].toUpperCase()}${PLACES[sel.place ?? 0].name.slice(1)}, day ${sel.day}. ${kindLine(sel)}.</span>
        <span>${plural((sel.bees?.length ?? sel.base) + 1, 'bee')}, ${sel.towers.length ? plural(sel.towers.length, 'defence') + ' on the rings' : 'nothing on the rings'}${sel.reducer ? ', reducer fitted' : ''}. Mites at ${Math.round(sel.mites ?? 4)}%.</span>
        <span class="hg-ap-fcline">${fcLine}</span>
        <em>${wt.say}.</em></div>
        ${canPlay ? `<button type="button" data-play="${sel.id}">${sel.id === w.active ? 'Carry on' : 'Play this one'}</button>` : sel.id === w.active ? '<em class="hg-ap-now">Playing</em>' : ''}
      </div>`;
    const away = w.away?.length ? `<div class="hg-ap-away"><p class="hg-card-kick">While you were away</p><ul>${w.away.map((a) => `<li class="is-${a.lvl}">${a.say}</li>`).join('')}</ul></div>` : '';
    const ask = w.cols.length > 1 && canPlay ? `<p class="hg-small hg-ap-ask">The keeper can be at one hive a day. The others have their day without you, as the forecast says.</p>` : '';
    const stock = canPlay && sel.id !== w.active ? stockHTML(sel) : '';
    return `${away}${ask}<div class="hg-apiary" role="group" aria-label="Your colonies">${cells}${next}</div>${detail}${stock}${canPlay ? '' : '<p class="hg-small">You can switch colonies from the menu.</p>'}`;
  };
  // ---- the 3D apiary's sheet: the island overview, or the hive picked ----
  let apSel = '';
  const apOpen = new Set<string>(); // which of the sheet's sections are open
  const AP_SAY = ['holds', 'close call', 'at risk'];
  // last night, in a few words, on the hive's own label
  const AP_NEWS = ['Held last night', 'Held last night, just', 'Overrun last night', 'Fell last night'];
  const apHives = (): ApHive[] => {
    const w = loadWorld();
    const news = new Map((w.away ?? []).map((a) => [a.id, a] as const));
    return w.cols.map((c) => {
      const a = news.get(c.id!);
      return { id: c.id!, place: c.place ?? 0, kind: hiveOf(c), lvl: levelOf(c), name: `Queen ${c.queen?.n ?? 'unknown'}`, say: AP_SAY[levelOf(c)], active: c.id === w.active, bees: (c.bees?.length ?? c.base) + 1, news: a ? { lvl: a.lvl, say: AP_NEWS[a.lvl] } : undefined };
    });
  };
  const apSec = (key: string, title: string, inner: string) => `<details class="hg-ap3-sec" data-sec="${key}"${apOpen.has(key) ? ' open' : ''}><summary>${title}</summary><div>${inner}</div></details>`;
  const apSheetHTML = () => {
    const w = loadWorld(), canPlay = phase === 'menu' || phase === 'over';
    const sel = w.cols.find((c) => c.id === apSel);
    if (!sel) {
      // one line: what matters most today, and a way straight to it
      const fell = (w.away ?? []).filter((a) => a.lvl === 3).map((a) => `<p class="hg-ap3-fell">${a.say}</p>`).join('');
      const worst = [...w.cols].sort((a, b) => levelOf(b) - levelOf(a) || Number(a.id === w.active) - Number(b.id === w.active))[0];
      const atRisk = w.cols.filter((c) => levelOf(c) === 2).length;
      const one = w.cols.length > 1 ? ' You can be at one hive a day.' : '';
      const say = !worst ? 'No colonies yet.'
        : levelOf(worst) === 2 ? `${atRisk > 1 ? `${atRisk} hives are at risk today, Queen ${worst.queen?.n ?? 'unknown'}'s worst.` : `Queen ${worst.queen?.n ?? 'unknown'}'s hive is at risk today.`}${one}`
        : levelOf(worst) === 1 ? `Queen ${worst.queen?.n ?? 'unknown'}'s hive is a close call today.${one}`
        : `Every hive should hold today.${one}`;
      const go = worst ? `<button type="button" class="hg-ap3-goto is-${levelOf(worst)}" data-ap3-pick="${worst.id}">Go to Queen ${worst.queen?.n ?? 'unknown'}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>` : '';
      return `${fell}<div class="hg-ap3-brief"><p>${say}</p>${go}</div>`;
    }
    const lvl = levelOf(sel), wt = watchOf(sel), pl = PLACES[sel.place ?? 0];
    const isActive = sel.id === w.active;
    const act = canPlay ? `<button type="button" class="hg-ap3-go" data-play="${sel.id}">${isActive ? 'Carry on' : 'Visit today'}</button>` : isActive ? '<em class="hg-ap-now">Playing</em>' : '';
    const defences = canPlay && !isActive ? `<button type="button" class="hg-ap3-line hg-ap3-defbtn" data-ap3-def><span class="hg-ap3-defic">${iconOf('guard')}</span><span><b>Send defences</b><small>${sel.towers.length ? `${plural(sel.towers.length, 'defence')} on the rings` : 'Nothing on the rings yet'} · up to ${plural(Math.min(stockLeft(sel), save.bank), 'honey', 'honey')} today</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>` : '';
    const line = lineOf(), me = line.find((l) => l.id === qKey(sel));
    const ancestors: Royal[] = [];
    for (let r = me; r && ancestors.length < 3; r = line.find((x) => x.id === r!.mum)) ancestors.push(r);
    const queen = `<button type="button" class="hg-ap3-line" data-ap3-line="${qKey(sel)}"><span class="hg-ap3-faces">${ancestors.map((r) => lineFace(r, line)).join('')}</span><span><b>Queen line</b><small>${ancestors.length > 1 ? `Queen ${sel.queen?.n} and ${plural(ancestors.length - 1, 'mother')} before her` : 'The first of her line'}</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>`;
    const n = (sel.bees?.length ?? sel.base) + 1;
    const bees = `<button type="button" class="hg-ap3-line" data-ap3-in><span class="hg-ap3-defic hg-ap3-comb">${PLACES_OF_BOOK[0][2]}</span><span><b>Look inside</b><small>Queen ${sel.queen?.n ?? 'unknown'} and ${plural(n - 1, 'daughter')} on the comb</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>`;
    return `<div class="hg-ap3-head">
        <div><small>${pl.short}, day ${sel.day}${isActive ? ' · playing' : ''}</small><h3>Queen ${sel.queen?.n ?? 'unknown'}</h3>
        <p>${kindLine(sel)}. ${plural((sel.bees?.length ?? sel.base) + 1, 'bee')}, ${sel.towers.length ? plural(sel.towers.length, 'defence') : 'no defences'}${sel.reducer ? ', reducer fitted' : ''}. Mites at ${Math.round(sel.mites ?? 4)}%.</p></div>
        <button type="button" class="hg-ap3-x" data-ap3-pick="" aria-label="Back to the whole apiary"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      </div>
      <p class="hg-ap3-fc is-${lvl}"><b>${FC_SAY[lvl]}.</b> ${fcLineOf(sel)} <em>${wt.say}.</em></p>
      ${act}${bees}${defences}${queen}`;
  };
  const apDraw = () => {
    const w = loadWorld();
    elAp3.querySelector('[data-ap3-strip]')!.textContent = `${plural(w.cols.length, 'colony', 'colonies')} · ${plural(save.places.length, 'place')} reached`;
    elAp3.querySelector('[data-ap3-bank]')!.innerHTML = `<i class="hg-hex"></i>${save.bank.toLocaleString('en-GB')}`;
    elAp3Sheet.innerHTML = apSheetHTML();
    elAp3Sheet.classList.toggle('is-hive', !!apSel);
    const sh = elAp3Sheet;
    sh.querySelectorAll<HTMLElement>('[data-ap3-pick]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); apPick(b.dataset.ap3Pick!); }));
    sh.querySelectorAll<HTMLDetailsElement>('[data-sec]').forEach((dd) => dd.addEventListener('toggle', () => { if (dd.open) apOpen.add(dd.dataset.sec!); else apOpen.delete(dd.dataset.sec!); apFit(); ap3.select(apSel); }));
    sh.querySelectorAll<HTMLElement>('[data-play]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      const ww = loadWorld();
      ww.active = b.dataset.play!;
      storeWorld(ww);
      startDays(false);
    }));
    sh.querySelector<HTMLElement>('[data-ap3-def]')?.addEventListener('click', (e) => { e.stopPropagation(); apDef = true; stockRing = -1; apDefDraw(); });
    sh.querySelector<HTMLElement>('[data-ap3-line]')?.addEventListener('click', (e) => { e.stopPropagation(); openLine((e.currentTarget as HTMLElement).dataset.ap3Line ?? ''); });
    sh.querySelector('[data-ap3-in]')?.addEventListener('click', (e) => { e.stopPropagation(); goInside(apSel); });
    sh.querySelectorAll<HTMLElement>('[data-ring]').forEach((g) => {
      const go = (e: Event) => { e.stopPropagation(); const i = Number(g.dataset.ring); stockRing = stockRing === i ? -1 : i; apRedraw(`[data-ring="${i}"]`); };
      g.addEventListener('click', go);
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(e); } });
    });
    sh.querySelectorAll<HTMLElement>('[data-stock]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      stockBuy(apSel, b.dataset.stock!, (b.dataset.kind ?? 'guard') as TowerKind);
      ap3.show(apHives(), save.places, apSel); // its ring may change colour
      apRedraw(stockRing >= 0 ? `[data-ring="${stockRing}"]` : '');
    }));
  };
  // drawn again in place: the sheet keeps where it was scrolled to
  const apRedraw = (focus = '') => {
    const top = elAp3Sheet.scrollTop;
    apDraw();
    elAp3Sheet.scrollTop = top;
    if (focus) elAp3Sheet.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
    apFit();
    ap3.select(apSel);
  };
  apPick = (id: string) => {
    if (id === apSel) return;
    if (apDef) { apDef = false; ap3.sockets(apSel, null); }
    apSel = id;
    stockRing = -1;
    if (id) apiarySel = id;
    apDraw();
    elAp3Sheet.scrollTop = 0;
    apFit();
    ap3.select(id);
  };
  // ---- sending defences, down on the hive's own rings ----
  let apDef = false;
  const RING_K = 0.22; // the game's rings, brought down to the model's size
  const apSockets = (c: Run) => {
    const wbc = hiveOf(c) === 'wbc';
    return SLOTS.flatMap((sl, i) => {
      if (wbc && i === WBC_NO_RING) return [];
      const t = c.towers.find((tw) => tw.slot === i);
      const pips = t ? `<span class="hg-sock-pips">${Array.from({ length: TOWERS[t.kind].cost.length }, (_, k) => `<i class="${k < t.lvl ? 'on' : ''}"></i>`).join('')}</span>` : '';
      // the hive on the island faces the other way to the one in the meadow
      return [{ i, dx: -sl.x * RING_K, dz: -sl.z * RING_K, cls: `${t ? 'is-built' : ''}${stockRing === i ? ' is-sel' : ''}`,
        html: t ? `${iconOf(t.kind)}${pips}` : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7v10M7 12h10"/></svg>',
        label: t ? `${TOWERS[t.kind].name}, level ${t.lvl}` : 'Empty ring' }];
    });
  };
  const apDefHTML = (c: Run) => {
    const left = Math.min(stockLeft(c), save.bank), lvl = levelOf(c);
    const t = stockRing >= 0 ? c.towers.find((tw) => tw.slot === stockRing) : undefined;
    const btn = (k: TowerKind, cost: number, label: string, act: string) => `<button type="button" class="hg-st-buy" data-stock="${act}" data-kind="${k}"${cost > left ? ' disabled' : ''}>${iconOf(k)}<span>${label}</span><b><i class="hg-hex"></i>${cost}</b></button>`;
    let pick = `<p class="hg-small">Tap a ring in front of the hive to build on it, or one with a defence to upgrade it.</p>`;
    if (stockRing >= 0 && !t) pick = `<div class="hg-st-opts">${(['guard', 'patch', 'trap'] as TowerKind[]).map((k) => btn(k, TOWERS[k].cost[0], TOWERS[k].name, 'build')).join('')}</div>`;
    else if (t && t.lvl < TOWERS[t.kind].cost.length) pick = `<div class="hg-st-opts">${btn(t.kind, TOWERS[t.kind].cost[t.lvl], `${TOWERS[t.kind].name} to level ${t.lvl + 1}`, 'up')}</div>`;
    else if (t) pick = `<p class="hg-small">That ${TOWERS[t.kind].name.toLowerCase()} is fully upgraded.</p>`;
    const reducer = c.reducer ? '' : `<button type="button" class="hg-st-buy is-reducer" data-stock="reducer"${REDUCER_COST > save.bank ? ' disabled' : ''}>${iconOf('reducer')}<span>Entrance reducer<small>Fitted once, outside the daily limit</small></span><b><i class="hg-hex"></i>${REDUCER_COST}</b></button>`;
    return `<div class="hg-ap3-head"><div><small>Send defences · Queen ${c.queen?.n ?? 'unknown'}</small><h3>${t ? TOWERS[t.kind].name : stockRing >= 0 ? 'An empty ring' : 'Pick a ring'}</h3>
        <p>Paid from the bank: up to ${plural(left, 'honey', 'honey')} more for this hive today.</p></div>
        <button type="button" class="hg-ap3-x" data-ap3-done aria-label="Done"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5 9-10"/></svg></button></div>
      <p class="hg-ap3-fc is-${lvl}"><b>${FC_SAY[lvl]}.</b> ${fcLineOf(c)}</p>
      ${pick}${reducer}`;
  };
  const apDefDraw = (focus = '') => {
    const c = loadWorld().cols.find((x) => x.id === apSel);
    if (!c) { apDef = false; return; }
    elAp3Sheet.innerHTML = apDefHTML(c);
    elAp3Sheet.classList.add('is-hive');
    elAp3Sheet.querySelector('[data-ap3-done]')?.addEventListener('click', (e) => { e.stopPropagation(); apDefEnd(); });
    elAp3Sheet.querySelectorAll<HTMLElement>('[data-stock]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      stockBuy(apSel, b.dataset.stock!, (b.dataset.kind ?? 'guard') as TowerKind);
      ap3.restyle(apHives());
      apDefDraw(stockRing >= 0 ? `ring` : '');
    }));
    apFit();
    ap3.sockets(apSel, apSockets(c));
    if (focus) d3Focus();
  };
  // after a buy, keyboard focus back on the ring it went on
  const d3Focus = () => elAp3.querySelector<HTMLElement>('.hg-ap3-sock.is-sel')?.focus({ preventScroll: true });
  const apDefEnd = () => {
    apDef = false;
    stockRing = -1;
    ap3.sockets(apSel, null);
    apDraw();
    apFit();
    ap3.select(apSel);
    elAp3Sheet.querySelector<HTMLElement>('[data-ap3-def]')?.focus({ preventScroll: true });
  };
  apSocket = (i: number) => { stockRing = stockRing === i ? -1 : i; apDefDraw(); d3Focus(); };
  const goInside = (id: string) => {
    const go = () => {
      if (!apOn) return;
      combFor = id; // set first, so the island stays behind the comb, at the hive's door
      openBook('comb', elAp3);
    };
    ap3.dive(id);
    if (o.reduceMotion) go(); else setTimeout(go, 650);
  };
  const openApiary = (at = '') => {
    apOn = true;
    apDef = false;
    elLine.hidden = true;
    elAp3.classList.remove('is-line');
    panels(elAp3);
    apSel = at && loadWorld().cols.some((c) => c.id === at) ? at : '';
    if (apSel) apiarySel = apSel;
    stockRing = -1;
    apDraw();
    apFit();
    ap3.show(apHives(), save.places, apSel);
    // in from the meadow: up from the hive you're on. Out of a hive: back up from its door
    if (apSel) ap3.leave(apSel); else ap3.enter();
    elAp3.querySelector<HTMLElement>('[data-ap3-back]')?.focus({ preventScroll: true });
  };
  // ---- the queen line: every queen there's been, as a family tree of portraits ----
  // Each queen is a still of the 3D queen in her breed's colours, with her
  // paint dot in the beekeepers' colour for her generation. Tap one for her
  // story, her breed, and something true about queens.
  const elLine = $('[data-line]');
  let lineSel = '';
  const QUEEN_FACTS = [
    'A queen mates once in her life, on a few flights in her first couple of weeks, with a dozen or more drones. She keeps what she gets for the rest of her life.',
    'In early summer a queen can lay up to 2,000 eggs a day, more than her own weight.',
    'Any worker egg could have been a queen. The bees make one by feeding the larva royal jelly the whole time it grows.',
    'A new queen pipes when she comes out of her cell: a high, sharp sound you can hear through the side of the hive.',
    'A queen can live for several years. A summer worker lives about six weeks.',
    'The first new queen out usually stings her unhatched rivals in their cells. A queen can sting again and again; her sting is smooth.',
  ];
  const lineOf = (): Royal[] => {
    const line = [...save.line];
    // a queen reigning now belongs in it, even from a save from before the tree
    for (const c of loadWorld().cols) {
      const q = c.queen;
      if (q && !line.some((l) => l.id === qKey(c))) line.push({ id: qKey(c), n: q.n, mum: q.mum ?? null, at: c.place ?? 0, day: q.since, col: c.id ?? '', br: breedOf(c) });
    }
    return line;
  };
  // her breed: as written down, or her mother's, or her colony's
  const breedOfRoyal = (l: Royal, line: Royal[]): Breed => {
    for (let r: Royal | undefined = l, k = 0; r && k < 50; r = line.find((x) => x.id === r!.mum), k++) if (r.br) return r.br;
    const c = loadWorld().cols.find((x) => x.id === l.col);
    return c ? breedOf(c) : 'local';
  };
  const depthOf = (l: Royal, line: Royal[]) => { let d = 0; for (let r = line.find((x) => x.id === l.mum); r && d < 50; r = line.find((x) => x.id === r!.mum)) d++; return d; };
  const stillOf = (l: Royal, line: Royal[]) => queenStill(BREEDS[breedOfRoyal(l, line)].col, DOTS[depthOf(l, line) % DOTS.length].col);
  const qKey = (c: Run) => c.queen?.id ?? `q-${c.id}`; // her place in the tree
  const reigningIn = () => new Map(loadWorld().cols.map((c) => [qKey(c), c] as const));
  const lineFace = (l: Royal, line: Royal[], cls = '') => {
    const src = stillOf(l, line), dot = DOTS[depthOf(l, line) % DOTS.length];
    return `<span class="hg-ln-face ${cls}" style="--dot:${dot.col}">${src ? `<img src="${src}" alt="" width="256" height="256">` : '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 15h14l1-9-4.5 3.5L10 4 6.5 9.5 2 6z"/></svg>'}</span>`;
  };
  const NODE_W = 128, NODE_H = 176;
  const drawLine = () => {
    const line = lineOf(), alive = reigningIn();
    const ids = new Set(line.map((l) => l.id));
    const kids = (id: string) => line.filter((k) => k.mum === id).sort((a, b) => a.day - b.day);
    const roots = line.filter((l) => !l.mum || !ids.has(l.mum));
    // a tidy tree: daughters side by side, each mother over the middle of hers
    const at = new Map<string, { x: number; y: number }>();
    let slot = 0, deep = 0;
    const lay = (l: Royal, y: number) => {
      deep = Math.max(deep, y);
      const ks = kids(l.id);
      if (!ks.length) { at.set(l.id, { x: slot++, y }); return; }
      ks.forEach((k) => lay(k, y + 1));
      const xs = ks.map((k) => at.get(k.id)!.x);
      at.set(l.id, { x: (Math.min(...xs) + Math.max(...xs)) / 2, y });
    };
    roots.forEach((r) => { lay(r, 0); slot += 0.35; });
    const W = Math.max(1, slot - 0.35) * NODE_W, H = (deep + 1) * NODE_H;
    // the living line: from every reigning queen back up to the first
    const live = new Set<string>();
    line.forEach((l) => { if (!alive.has(l.id)) return; for (let r: Royal | undefined = l; r && !live.has(r.id); r = line.find((x) => x.id === r!.mum)) live.add(r.id); });
    const links = line.filter((l) => l.mum && at.has(l.mum)).map((l) => {
      const a = at.get(l.mum!)!, b = at.get(l.id)!;
      const x1 = a.x * NODE_W + NODE_W / 2, y1 = a.y * NODE_H + 112, x2 = b.x * NODE_W + NODE_W / 2, y2 = b.y * NODE_H + 8;
      const my = (y1 + y2) / 2;
      return `<path d="M${x1} ${y1}C${x1} ${my} ${x2} ${my} ${x2} ${y2}" class="${live.has(l.id) ? 'is-live' : ''}"/>`;
    }).join('');
    const nodes = line.map((l) => {
      const p = at.get(l.id)!, c = alive.get(l.id);
      const sub = c ? `Reigns · ${PLACES[c.place ?? 0].short}` : `From day ${l.day}`;
      return `<button type="button" class="hg-ln-node${c ? ' is-alive' : ' is-gone'}${l.id === lineSel ? ' is-sel' : ''}" data-ln="${l.id}" style="left:${p.x * NODE_W}px;top:${p.y * NODE_H}px" aria-pressed="${l.id === lineSel}">
        ${lineFace(l, line)}<b>Queen ${l.n}</b><small>${sub}</small></button>`;
    }).join('');
    const tree = $('[data-line-tree]');
    tree.innerHTML = `<div class="hg-ln-canvas" style="width:${W}px;height:${H}px"><svg class="hg-ln-links" width="${W}" height="${H}" aria-hidden="true">${links}</svg>${nodes}</div>`;
    tree.querySelectorAll<HTMLElement>('[data-ln]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); lineSel = b.dataset.ln!; drawLine(); }));
    const gens = deep + 1;
    $('[data-line-sub]').textContent = `${plural(line.length, 'queen')} over ${plural(gens, 'generation')} · ${line.filter((l) => alive.has(l.id)).length} reigning now`;
    drawLineCard(line, alive);
    tree.querySelector<HTMLElement>('.is-sel')?.scrollIntoView({ block: 'center', inline: 'center', behavior: o.reduceMotion ? 'auto' : 'smooth' });
  };
  const drawLineCard = (line: Royal[], alive: Map<string | undefined, Run>) => {
    const l = line.find((x) => x.id === lineSel) ?? line[0];
    const card = $('[data-line-card]');
    if (!l) { card.innerHTML = '<p class="hg-small">No queens yet. Start day 1.</p>'; return; }
    const br = BREEDS[breedOfRoyal(l, line)], gen = depthOf(l, line), dot = DOTS[gen % DOTS.length];
    const c = alive.get(l.id), mum = line.find((x) => x.id === l.mum), daughters = line.filter((x) => x.mum === l.id);
    const reign = save.reigns.find((r) => r.n === l.n);
    const story = [
      `Her reign began on day ${l.day}, in ${PLACES[l.at]?.name ?? 'the meadow'}.`,
      mum ? `Daughter of Queen ${mum.n}.` : 'The first of the line.',
      daughters.length ? `Mother of ${daughters.map((d) => `Queen ${d.n}`).join(', ')}.` : '',
      c ? `She reigns now in ${PLACES[c.place ?? 0].name}, day ${c.day}, with ${plural((c.bees?.length ?? c.base) + 1, 'bee')}.` : `${l.end ?? 'Her hive was given up'}.`,
      reign ? `${plural(reign.raised, 'bee')} raised over ${plural(reign.days, 'day')}.` : '',
    ].filter(Boolean).join(' ');
    const fact = QUEEN_FACTS[[...l.id].reduce((a, ch) => a + ch.charCodeAt(0), 0) % QUEEN_FACTS.length];
    card.innerHTML = `<div class="hg-lc-head">${lineFace(l, line, 'is-big')}<div>
        <small>Generation ${gen + 1} · ${dot.name} dot</small>
        <h3>Queen ${l.n}</h3>
        <p class="hg-lc-breed"><i style="background:${br.col}"></i>${br.name} <em>${br.latin}</em></p>
      </div></div>
      <p>${story}</p>
      <div class="hg-lc-facts">
        <p><b>${br.many}</b>${br.fact} <span class="hg-lc-trait">${br.trait}</span></p>
        <p><b>The ${dot.name} dot</b>Beekeepers paint a dot on the queen so she's easy to find, in a colour for the year she was born: white, yellow, red, green, blue, then round again. Here each generation takes the next.</p>
        <p><b>Queens</b>${fact}</p>
      </div>`;
  };
  const openLine = (queenId: string) => {
    lineSel = queenId || lineOf().find((l) => reigningIn().has(l.id))?.id || lineOf()[0]?.id || '';
    elLine.hidden = false;
    elAp3.classList.add('is-line');
    drawLine();
    elLine.querySelector<HTMLElement>('[data-line-back]')?.focus({ preventScroll: true });
  };
  const closeLine = () => { elLine.hidden = true; elAp3.classList.remove('is-line'); elAp3Sheet.querySelector<HTMLElement>('[data-ap3-line]')?.focus({ preventScroll: true }); };
  const drawColony = (tab: string) => {
    bookTab = tab;
    elColony.querySelectorAll<HTMLElement>('[data-tab]').forEach((b) => { b.setAttribute('aria-selected', String(b.dataset.tab === tab)); if (b.dataset.tab === tab) b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); });
    const inside = tab === 'comb' && combFor ? loadWorld().cols.find((c) => c.id === combFor) : undefined;
    $('[data-book-title]').innerHTML = `${inside ? `Queen ${inside.queen?.n ?? 'unknown'}'s hive` : BOOK[tab]}<span class="dot">.</span>`;
    const body = $('[data-colony-body]');
    body.scrollTop = 0;
    if (tab === 'guide') {
      body.innerHTML = guideHTML();
      body.querySelectorAll<HTMLElement>('[data-g]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); readGuide(body, b.dataset.g!, true); }));
      const first = save.guide.includes(guideSel) ? guideSel : todayNew[0] ?? GUIDE.find((g) => save.guide.includes(g.key))?.key;
      if (first) readGuide(body, first);
      else body.querySelector('[data-gread]')!.innerHTML = '<p class="hg-small">Nothing found yet. Fly the meadow and it fills up.</p>';
      return;
    }
    if (tab === 'map' && !apFlat) { openApiary(); return; }
    if (tab === 'map') {
      // you can only change colonies between days, not in the middle of one
      const canPlay = phase === 'menu' || phase === 'over';
      body.innerHTML = `${apiaryHTML(canPlay)}
        <h3>Where they are</h3><p class="hg-small">Every swarm leaves a colony behind with a daughter queen. ${plural(save.places.length, 'place')} reached so far. A swarm takes you next door; high winds take you further, into the fog.</p>${mapSVG()}
        ${queensHTML()}`;
      const redraw = (focus = '') => { const top = body.scrollTop; drawColony('map'); body.scrollTop = top; if (focus) body.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true }); };
      body.querySelectorAll<HTMLElement>('[data-ring]').forEach((g) => {
        const go = (e: Event) => { e.stopPropagation(); const i = Number(g.dataset.ring); stockRing = stockRing === i ? -1 : i; redraw(`[data-ring="${i}"]`); };
        g.addEventListener('click', go);
        g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(e); } });
      });
      body.querySelectorAll<HTMLElement>('[data-stock]').forEach((b) => b.addEventListener('click', (e) => {
        e.stopPropagation();
        stockBuy(apiarySel, b.dataset.stock!, (b.dataset.kind ?? 'guard') as TowerKind);
        redraw(stockRing >= 0 ? `[data-ring="${stockRing}"]` : '');
      }));
      body.querySelectorAll<HTMLElement>('[data-ap]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); stockRing = -1; apiarySel = b.dataset.ap!; const top = body.scrollTop; drawColony('map'); body.scrollTop = top; body.querySelector('.hg-ap-detail')?.scrollIntoView({ block: 'nearest', behavior: o.reduceMotion ? 'auto' : 'smooth' }); }));
      body.querySelectorAll<HTMLElement>('[data-play]').forEach((b) => b.addEventListener('click', (e) => {
        e.stopPropagation();
        const ww = loadWorld();
        ww.active = b.dataset.play!;
        storeWorld(ww);
        startDays(false);
      }));
      return;
    }
    const { bees, q, d, spare, mt, sk } = colonyNow();
    const none = '<p class="hg-small">No colony yet. Start day 1 and you\'ll meet them.</p>';
    if (tab === 'comb') {
      if (!bees.length && !q) { body.innerHTML = none; return; }
      // the brood nest: the queen in the middle, the young ones round her,
      // the foragers out at the edge by the door, and stores beyond them
      const ws = [...bees].sort((a, b) => b.born - a.born);
      const need = ws.length + 1;
      let R = 1;
      while (3 * R * (R + 1) + 1 < need) R++;
      R += ws.length < 30 ? 2 : 1;
      const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
      const at: [number, number][] = [[0, 0]];
      for (let k = 1; k <= R; k++) {
        let h: [number, number] = [DIRS[4][0] * k, DIRS[4][1] * k];
        for (let side = 0; side < 6; side++) for (let st = 0; st < k; st++) { at.push(h); h = [h[0] + DIRS[side][0], h[1] + DIRS[side][1]]; }
      }
      const S = 24, SQ = Math.sqrt(3);
      // the queen is long: lift her and shrink her so her body stays in her cell
      const QDY = 4;
      const QFIT = (k: number) => `translate(0 ${(-QDY * k).toFixed(1)}) scale(${k})`;
      const hex = Array.from({ length: 6 }, (_, k) => { const a = (Math.PI / 180) * (60 * k - 30); return `${(Math.cos(a) * S * 0.97).toFixed(1)},${(Math.sin(a) * S * 0.97).toFixed(1)}`; }).join(' ');
      const pos = at.map(([cq, cr]) => [S * SQ * (cq + cr / 2), S * 1.5 * cr]);
      const ext = Math.max(...pos.map(([x, y]) => Math.max(Math.abs(x), Math.abs(y)))) + S + 4;
      const rnd = (k: number) => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
      const honeyCells = Math.min(0.7, 0.2 + save.stats.honey / 400);
      const stores = pos.length - (ws.length + 1);
      const cells = pos.map(([x, y], k) => {
        const w = k > 0 ? ws[k - 1] : null;
        const tr = `translate(${x.toFixed(1)} ${y.toFixed(1)})`;
        const wall = `<polygon class="hg-wall" points="${hex}"/><polygon class="hg-pit" points="${hex}" transform="scale(.82)"/>`;
        if (k === 0 && q) return `<g class="hg-cell is-queen" data-cell="q" tabindex="0" role="button" aria-label="Queen ${q.n}" transform="${tr}">${wall}<g class="hg-wig is-slow"><use href="#hg-queen" transform="rotate(${(rnd(k) * 30 - 15).toFixed(0)}) ${QFIT(0.8)}"/></g><text class="hg-cell-name" y="${(S * 0.82).toFixed(1)}">Queen ${q.n}</text></g>`;
        if (w) {
          const age = Math.max(0, d - w.born), job = jobOf(age);
          // the queen's court: the ones next to her turn to face her
          const face = k <= 6 && q ? (Math.atan2(-y, -x) * 180) / Math.PI + 90 : rnd(k + 9) * 360;
          // young bees are fuzzy and pale; old foragers go shiny, with frayed wings
          const look = age <= 3 ? 'young' : age + (w.worn ?? 0) >= 30 ? 'old' : 'adult';
          return `<g class="hg-cell is-${job.toLowerCase()}" data-cell="${k - 1}" tabindex="0" role="button" aria-label="${w.n}, ${job.toLowerCase()}" transform="${tr}">${wall}<g class="hg-wig" style="animation-delay:-${(rnd(k) * 3).toFixed(2)}s"><use href="#hg-w-${look}" transform="rotate(${face.toFixed(0)}) scale(${(0.92 + rnd(k + 3) * 0.1).toFixed(2)})"/></g><text class="hg-cell-name" y="${(S * 0.82).toFixed(1)}">${w.n}</text></g>`;
        }
        // a real frame: brood in the middle, a band of pollen round it, honey arched outside
        const f = (k - ws.length - 1) / Math.max(1, stores), v = rnd(k + 50);
        let inner = '', cls = 'is-empty';
        if (f < 0.38) {
          if (v < 0.62) { cls = 'is-brood'; inner = '<use href="#hg-cap"/>'; }
          else if (v < 0.9) { cls = 'is-larva'; inner = `<use href="#hg-larva" transform="rotate(${(rnd(k) * 360).toFixed(0)})"/>`; }
        } else if (f < 0.62) {
          if (v < 0.85) { cls = 'is-pollen'; inner = `<use href="#hg-pollen-${Math.floor(rnd(k + 7) * 3)}" transform="rotate(${(rnd(k + 2) * 360).toFixed(0)})"/>`; }
        } else if (v < 0.25 + honeyCells) {
          cls = v < 0.1 + honeyCells * 0.6 ? 'is-capped' : 'is-honey';
          inner = cls === 'is-capped' ? '<use href="#hg-honeycap"/>' : '<use href="#hg-honey"/>';
        }
        return `<g class="hg-cell ${cls}" transform="${tr}">${wall}${inner}</g>`;
      }).join('');
      const legs = '<g stroke="#1a1208" stroke-width=".9" stroke-linecap="round" fill="none"><path d="M-2.4-3.6-5.6-6.8-6.6-6.6M2.4-3.6 5.6-6.8 6.6-6.6M-3-1.8-7.2-1.4-8-.2M3-1.8 7.2-1.4 8-.2M-2.6.4-6.4 4.4-6.8 5.8M2.6.4 6.4 4.4 6.8 5.8"/></g>';
      const head = '<ellipse cy="-7.3" rx="2.7" ry="2.3" fill="#1a1208"/><ellipse cx="-1.75" cy="-7.5" rx="1.05" ry="1.6" fill="#2b2b34"/><ellipse cx="1.75" cy="-7.5" rx="1.05" ry="1.6" fill="#2b2b34"/><circle cx="-1.9" cy="-8" r=".35" fill="#cfd6e6"/><circle cx="1.6" cy="-8" r=".35" fill="#cfd6e6"/><path d="M-.9-9.2q-1.2-2.6-3.4-3.4M.9-9.2q1.2-2.6 3.4-3.4" stroke="#1a1208" stroke-width=".75" fill="none" stroke-linecap="round"/>';
      const wing = (frayed: boolean) => `<g>${[-1, 1].map((sx) => `<g transform="scale(${sx} 1)"><path d="${frayed ? 'M-1.2-3.4C-5-6.5-10.5-5.6-11.2-2.4l-.9.5.6.9c-.5 1.6-1.6 1.8-.4 2.6l-1.6.4c-2 .4-5-.4-8.1-3.4' : 'M-1.2-3.4C-5-6.5-10.8-5.4-11.6-1.6-12 1.6-6 2.4-1.4-1z'}" fill="url(#hg-wingfill)" stroke="#e9eef8" stroke-width=".35" opacity=".85"/><path d="M-2-2.6-9.6-3.2M-3.2-2.2-7.8.2M-6-3.6-6.4.6" stroke="#c9d3e6" stroke-width=".3" fill="none" opacity=".7"/><path d="M-1.6.4C-4.2-.4-7.6 1-7.6 3.2-7.4 4.6-3.6 3.6-1.4 1.4z" fill="url(#hg-wingfill)" stroke="#e9eef8" stroke-width=".3" opacity=".7"/></g>`).join('')}</g>`;
      const abd = (id: string, top: string, mid: string, ry: number, bands: number) => `<linearGradient id="hg-abd-${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${mid}"/><stop offset=".5" stop-color="${top}"/><stop offset="1" stop-color="${mid}"/></linearGradient><clipPath id="hg-clip-${id}"><ellipse cy="${(ry * 0.78).toFixed(1)}" rx="4.4" ry="${ry}"/></clipPath><g clip-path="url(#hg-clip-${id})"><ellipse cy="${(ry * 0.78).toFixed(1)}" rx="4.4" ry="${ry}" fill="url(#hg-abd-${id})"/>${Array.from({ length: bands }, (_, b) => `<rect x="-5" y="${(1.2 + b * ((ry * 1.5) / bands)).toFixed(1)}" width="10" height="${((ry * 0.55) / bands + 0.6).toFixed(1)}" fill="#1a1208" opacity=".9"/>`).join('')}<ellipse cx="-1.6" cy="${(ry * 0.5).toFixed(1)}" rx="1" ry="${(ry * 0.5).toFixed(1)}" fill="#fff" opacity=".18"/></g>`;
      const thorax = (fur: string, dark: string, r: number, shiny: boolean) => `<circle cy="-2.7" r="${r}" fill="${dark}"/><circle cy="-2.7" r="${r}" fill="none" stroke="${fur}" stroke-width="${shiny ? 0.5 : 1.3}" stroke-dasharray=".5 .7" opacity="${shiny ? 0.5 : 0.95}"/><circle cx="-.8" cy="-3.6" r="${(r * 0.45).toFixed(1)}" fill="${fur}" opacity="${shiny ? 0.15 : 0.4}"/>`;
      const pollens = [['#f2c21d', '#e0a417', '#f7d75a'], ['#e98a2a', '#d46e1c', '#f2a24d'], ['#b8c23a', '#9aa52a', '#d0d860']];
      const defs = `<defs>
          <radialGradient id="hg-pitfill" cx=".5" cy=".42" r=".6"><stop offset="0" stop-color="#140c04"/><stop offset=".8" stop-color="#2b1c0b"/><stop offset="1" stop-color="#4a3214"/></radialGradient>
          <radialGradient id="hg-honeyfill" cx=".38" cy=".34" r=".7"><stop offset="0" stop-color="#ffe08a"/><stop offset=".45" stop-color="#f0a92a"/><stop offset="1" stop-color="#b8670e"/></radialGradient>
          <radialGradient id="hg-capfill" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fff4cf"/><stop offset="1" stop-color="#e3c47e"/></radialGradient>
          <radialGradient id="hg-broodfill" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#e8b779"/><stop offset="1" stop-color="#a9703a"/></radialGradient>
          <linearGradient id="hg-wingfill" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f8ff" stop-opacity=".55"/><stop offset="1" stop-color="#cfe0ff" stop-opacity=".25"/></linearGradient>
          <symbol id="hg-honey" overflow="visible"><polygon points="${hex}" transform="scale(.8)" fill="url(#hg-honeyfill)"/><ellipse cx="-5" cy="-6" rx="4.5" ry="2.2" fill="#fff" opacity=".45" transform="rotate(-25 -5 -6)"/></symbol>
          <symbol id="hg-honeycap" overflow="visible"><polygon points="${hex}" transform="scale(.82)" fill="url(#hg-capfill)"/><path d="M-9-2c3 1.5 6-1.5 9 0s6 1.5 9 0M-7 4c3 1.2 5-1 7 0s4 1 7 0" stroke="#cfa857" stroke-width=".6" fill="none" opacity=".55"/></symbol>
          <symbol id="hg-cap" overflow="visible"><polygon points="${hex}" transform="scale(.8)" fill="url(#hg-broodfill)"/><circle r="3" fill="#8f5a2a" opacity=".35"/><circle cx="-3.5" cy="-4" r="2.4" fill="#fff" opacity=".18"/></symbol>
          <symbol id="hg-larva" overflow="visible"><circle r="10" fill="#f6e7b8" opacity=".35"/><path d="M5.5 1.5A5.8 5.8 0 1 1 2-5.2" fill="none" stroke="#fbf6ea" stroke-width="4.6" stroke-linecap="round"/><path d="M4.2-1.8 3.4.6M.4-5.1l-.3 2.4M-3.6-3.6-2-2M-5 .8l2.4-.2M-2.6 4.6l1-2" stroke="#e4d8bd" stroke-width=".6"/></symbol>
          ${pollens.map((c, n) => `<symbol id="hg-pollen-${n}" overflow="visible"><polygon points="${hex}" transform="scale(.78)" fill="${c[1]}"/>${Array.from({ length: 9 }, (_, g) => `<circle cx="${(Math.cos(g * 2.4) * (g * 1.3)).toFixed(1)}" cy="${(Math.sin(g * 2.4) * (g * 1.3)).toFixed(1)}" r="${(2.6 - g * 0.12).toFixed(1)}" fill="${c[g % 3]}"/>`).join('')}</symbol>`).join('')}
          <symbol id="hg-w-young" overflow="visible">${legs}${abd('y', '#f2c060', '#c98a2a', 6.4, 3)}${wing(false)}${thorax('#efe2c0', '#8a744c', 3.6, false)}${head}</symbol>
          <symbol id="hg-w-adult" overflow="visible">${legs}${abd('a', '#f0a92a', '#b8700e', 6.4, 3)}${wing(false)}${thorax('#d9b46a', '#4a3518', 3.5, false)}${head}</symbol>
          <symbol id="hg-w-old" overflow="visible">${legs}${abd('o', '#d9921f', '#8f5208', 6.2, 3)}${wing(true)}${thorax('#8a6a3a', '#24180a', 3.4, true)}${head}</symbol>
          <symbol id="hg-queen" overflow="visible"><g stroke="#1a1208" stroke-width="1" stroke-linecap="round" fill="none"><path d="M-2.6-3.6-6.4-7.4-7.4-7.2M2.6-3.6 6.4-7.4 7.4-7.2M-3.2-1.6-8.2-1.2-9-.2M3.2-1.6 8.2-1.2 9-.2M-2.8.6-7.4 5.6-7.8 7M2.8.6 7.4 5.6 7.8 7"/></g>${abd('q', '#e58f1c', '#9a5208', 11.5, 4)}<g transform="scale(.82) translate(0 -1)">${wing(false)}</g>${thorax('#c99a52', '#3a2410', 4.1, false)}<circle cy="-2.9" r="2" fill="#ff6fb1" stroke="#fff" stroke-width=".4"/><circle cx="-.6" cy="-3.5" r=".6" fill="#fff" opacity=".7"/>${head}</symbol>
        </defs>`;
      body.innerHTML = `<p class="hg-small">${q ? `Queen ${q.n} and ${plural(ws.length, 'daughter')}` : plural(ws.length, 'worker')}. The young ones stay by her; the foragers work out by the door.${q ? (sk ? ' Mites: no telling, in a skep.' : ` Mites: ${Math.round(mt)}%.`) : ''}</p>
        <div class="hg-comb-wrap"><svg class="hg-comb" viewBox="${-ext} ${-ext} ${ext * 2} ${ext * 2}" role="group" aria-label="The comb">${defs}${cells}</svg></div>
        <ul class="hg-jobs">${['Cleaner', 'Nurse', 'Builder', 'Guard', 'Forager'].map((j) => `<li class="is-${j.toLowerCase()}">${j}</li>`).join('')}</ul>
        <div class="hg-who" data-who aria-live="polite"></div>`;
      const who = $('[data-who]');
      const DO: Record<string, string> = { Cleaner: 'Cleaning out cells so the queen can lay in them.', Nurse: 'Feeding the young.', Builder: 'Making wax and building comb.', Guard: 'Checking everyone who comes to the door.', Forager: 'Out in the meadow for nectar and pollen.' };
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
      // the queen first, then her daughters youngest first, as on the comb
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
      const close = (key: string) => {
        const panel = body.closest<HTMLElement>('.hg-colony')!;
        openBeeView(panel, { count: keys.length, index: Math.max(0, keys.indexOf(key)), sheet, reduceMotion: o.reduceMotion, onClose: () => body.querySelector<SVGGElement>(`[data-cell="${key}"]`)?.focus({ preventScroll: true }) });
      };
      // hovering says who she is; clicking brings her up close
      const show = (key: string) => {
        body.querySelectorAll('.hg-cell.is-on').forEach((c) => c.classList.remove('is-on'));
        body.querySelector<SVGGElement>(`[data-cell="${key}"]`)?.classList.add('is-on');
        const tap = `<p class="hg-hint-tap">${o.reduceMotion ? 'Select' : 'Tap'} a bee to see her up close.</p>`;
        if (key === 'q' && q) {
          const age = Math.max(0, d - q.born);
          who.innerHTML = `<p class="hg-bee-top"><b>Queen ${q.n}</b><span>Queen</span></p><p class="hg-bee-meta">${plural(age, 'day')} old${age >= 300 ? ', about a year' : ''} · reigning since day ${q.since} · ${plural(q.raised, 'bee')} raised</p>${tap}`;
        } else {
          const w = ws[Number(key)];
          if (!w) return;
          const age = Math.max(0, d - w.born), job = jobOf(age);
          who.innerHTML = `<p class="hg-bee-top"><b>${w.n}</b><span>${TRAITS[w.t][0]}</span></p><p class="hg-bee-meta">${plural(age, 'day')} old · ${job} · ${lifeLeft(w, age)}</p><p>${habit(w.t, age)} ${DO[job]}</p>${tap}`;
        }
      };
      body.querySelectorAll<SVGGElement>('[data-cell]').forEach((c) => {
        const k = c.dataset.cell!;
        c.addEventListener('click', (e) => { e.stopPropagation(); show(k); close(k); });
        c.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(k); close(k); } });
        c.addEventListener('mouseenter', () => show(k));
        c.addEventListener('focus', () => show(k));
      });
      show(q ? 'q' : '0');
    } else {
      const st = save.stats;
      body.innerHTML = `<dl class="hg-records hg-records-big">
          <div><dt>Honey made</dt><dd>${st.honey.toLocaleString('en-GB')}</dd></div>
          <div><dt>Wasps and hornets downed</dt><dd>${st.down.toLocaleString('en-GB')}</dd></div>
          <div><dt>Bees raised</dt><dd>${st.raised.toLocaleString('en-GB')}</dd></div>
          <div><dt>Bees lost</dt><dd>${st.lost.toLocaleString('en-GB')}</dd></div>
          <div><dt>Days held</dt><dd>${st.days.toLocaleString('en-GB')}</dd></div>
          <div><dt>Longest run</dt><dd>${plural(save.bestDay, 'day')}</dd></div>
        </dl>
        <h3>Upgrades</h3><p class="hg-small">Paid for with banked honey. They last between runs.</p><div class="hg-ups" data-colony-ups></div>
        ${fallenHTML()}`;
      drawUps($('[data-colony-ups]'));
    }
  };
  // the book: the same four places as the menu's buttons
  const bookTabs = () => [...elColony.querySelectorAll<HTMLElement>('[data-tab]')].filter((b) => !b.hidden);
  const openBook = (tab: string, from: HTMLElement) => {
    colonyFrom = from;
    elColony.classList.toggle('is-inside', tab === 'comb'); // a hive's comb is somewhere you go, not a tab
    bookTabs().forEach((b, i) => b.setAttribute('aria-keyshortcuts', String(i + 1)));
    panels(elColony);
    drawColony(tab);
  };
  const closeBook = () => {
    const from = combFor;
    combFor = '';
    elColony.classList.remove('is-inside');
    if (colonyFrom === elAp3) { openApiary(from); return; }
    if (colonyFrom === elMenu) menuCard();
    panels(colonyFrom);
  };

  // ---------------- the share card ----------------
  // The server draws it (src/server/hive-card.ts) from the run's details, saved
  // under a random id; the link and the picture both use that id
  // the whole family tree, mothers before daughters, as the card draws it
  const familyTree = () => {
    const line = save.line.length ? save.line : [{ id: queen.id ?? 'q', n: queen.n, mum: null, at: place, day: queen.since, col: '' } as Royal];
    const at = new Map(line.map((l, i) => [l.id, i] as const));
    const reigning = new Set(loadWorld().cols.map((c) => c.queen?.id));
    if (queen?.id) reigning.add(queen.id);
    return { tree: line.slice(-24).map((l) => ({ n: l.n, m: l.mum != null && at.has(l.mum) ? at.get(l.mum)! - Math.max(0, line.length - 24) : -1, at: l.at, day: l.day, live: reigning.has(l.id), end: l.end ?? '' })), me: queen?.id && at.has(queen.id) ? at.get(queen.id)! - Math.max(0, line.length - 24) : -1 };
  };
  const runDetails = () => ({ d: daysHeld(), q: queen.n, p: place, b: peak, k: cleanName(keeper.name), kh: keeper.hair, kf: keeper.face, ks: keeper.suit, kl: keeper.looks, br: breed, h: hiveKind, ...familyTree() });
  // night has already moved the day on, and a lost day wasn't held: either way, the one before
  const daysHeld = () => day - 1;
  // who they held it against, by how far they got
  const against = () => { const d = daysHeld(); return d >= EURO_DAY ? 'wasps and two kinds of hornet' : d >= HORNET_DAY ? 'wasps and Asian hornets' : 'wasps'; };
  const shareScore = () => ({ n: daysHeld(), line: `${daysHeld() === 1 ? 'day' : 'days'} with the hive held`, who: `Queen ${queen.n} · ${PLACES[place].short}`, sub: `Against ${against()}. ${peak} bees at the biggest.`, q: `days=${daysHeld()}&q=${encodeURIComponent(queen.n)}&p=${place}&b=${peak}`, text: `I held the hive for ${daysHeld()} ${daysHeld() === 1 ? 'day' : 'days'} against ${against()}. Beat it.` });
  // the share sheet: the picture, the message, and the ways to send it
  const elSheet = $('[data-sheet]'), elSheetImg = $<HTMLImageElement>('[data-sheet-img]'), elSheetSave = $<HTMLAnchorElement>('[data-sheet-save]');
  const elSheetShare = $<HTMLButtonElement>('[data-sheet-share]'), elSheetCopy = $<HTMLButtonElement>('[data-sheet-copy]');
  let sheetFile: File | null = null, sheetText = '', sheetUrl = '', sheetFrom: HTMLElement | null = null;
  const closeSheet = () => {
    if (elSheet.hidden) return;
    elSheet.hidden = true;
    if (elSheetImg.src) URL.revokeObjectURL(elSheetImg.src);
    elSheetImg.removeAttribute('src');
    sheetFrom?.focus();
  };
  // a run shared twice gets the same id, card and link
  let lastShare: { key: string; id: Promise<string | null> } | null = null;
  let sheetDetails: unknown = null;
  const saveRun = async (body: string) => {
    try {
      const r = await fetch('/hive/api/share', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
      return r.ok ? ((await r.json()) as { id: string }).id : null;
    } catch { return null; }
  };
  const share = async () => {
    const s = shareScore();
    sheetFrom = document.activeElement as HTMLElement | null;
    sheetText = s.text;
    sheetFile = null;
    const key = JSON.stringify(runDetails());
    if (lastShare?.key !== key) lastShare = { key, id: saveRun(key) };
    const mine = lastShare;
    sheetDetails = JSON.parse(key);
    $('[data-sheet-msg]').textContent = s.text;
    $('[data-sheet-url]').textContent = 'Making your card…';
    elSheetCopy.textContent = 'Copy link';
    elSheetShare.hidden = !navigator.share;
    elSheetSave.hidden = true;
    // the link has to exist before it can be sent
    elSheetCopy.disabled = elSheetShare.disabled = true;
    elSheet.hidden = false;
    $('[data-sheet-close]').focus();
    sheetId = '';
    const id = await mine.id;
    if (lastShare !== mine || elSheet.hidden) return;
    // no server to save it (offline, say): the plain link still works, without a card
    sheetUrl = id ? `${location.origin}/hive/?s=${id}` : `${location.origin}/hive/?${s.q}`;
    $('[data-sheet-url]').textContent = sheetUrl.replace(/^https?:\/\//, '');
    elSheetCopy.disabled = elSheetShare.disabled = false;
    if (!id) return;
    if (thumbsFor !== id) resetThumbs(id);
    sheetId = id;
    showCover(cover).then(() => drawThumbs(id));
  };
  // ---- the covers: one picked, drawn here in the browser the first time, then kept ----
  let cover: CoverKey = (() => { try { const c = localStorage.getItem(COVER_KEY); return COVER_PICKS.some((p) => p.key === c) ? (c as CoverKey) : 'queen'; } catch { return 'queen'; } })();
  let sheetId = '';
  const coverPics = new Map<string, Promise<Blob | null>>();
  const elSheetPic = $('[data-sheet-pic]');
  const markCover = () => elSheet.querySelectorAll<HTMLButtonElement>('[data-cover]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cover === cover)));
  markCover();
  // each button shows its cover: the painting on its paper at first, then the
  // real cover, drawn one after another once the picked one is up
  const thumbUrls: string[] = [];
  let thumbsFor = '';
  const thumbOf = (c: CoverKey) => elSheet.querySelector<HTMLImageElement>(`[data-cover="${c}"] [data-cover-thumb]`)!;
  const resetThumbs = (id: string) => {
    thumbsFor = id;
    thumbUrls.splice(0).forEach((u) => URL.revokeObjectURL(u));
    COVER_PICKS.forEach((p) => { const t = thumbOf(p.key); t.src = p.art; t.parentElement!.classList.remove('is-real'); });
  };
  const setThumb = (c: CoverKey, pic: Blob) => {
    const t = thumbOf(c);
    if (t.parentElement!.classList.contains('is-real')) return;
    const u = URL.createObjectURL(pic);
    thumbUrls.push(u);
    t.src = u;
    t.parentElement!.classList.add('is-real');
  };
  const coverPic = (id: string, c: CoverKey) => {
    const key = `${id}-${c}`;
    if (!coverPics.has(key)) { const d = sheetDetails; coverPics.set(key, import('./hive-card-draw').then((m) => m.drawCover(id, d, c)).catch(() => null)); }
    return coverPics.get(key)!;
  };
  const drawThumbs = async (id: string) => {
    for (const p of COVER_PICKS) {
      if (sheetId !== id || elSheet.hidden) return;
      const pic = await coverPic(id, p.key);
      if (pic && sheetId === id) setThumb(p.key, pic);
    }
  };
  const showCover = async (c: CoverKey) => {
    cover = c;
    try { localStorage.setItem(COVER_KEY, c); } catch { /* private mode */ }
    markCover();
    const id = sheetId;
    if (!id) return;
    const key = `${id}-${c}`;
    const drawing = coverPic(id, c);
    elSheetPic.classList.add('is-loading');
    sheetFile = null;
    elSheetSave.hidden = true;
    const pic = await drawing;
    if (!pic) coverPics.delete(key); // try again next time
    else if (sheetId === id) setThumb(c, pic);
    // they may have picked another, or closed it, while this one was drawn
    if (cover !== c || sheetId !== id || elSheet.hidden) return;
    elSheetPic.classList.remove('is-loading');
    if (!pic) return;
    const s = shareScore();
    sheetFile = new File([pic], `hold-the-hive-${s.n}-${c}-${id}.jpg`, { type: 'image/jpeg' });
    if (elSheetImg.src) URL.revokeObjectURL(elSheetImg.src);
    const url = URL.createObjectURL(pic);
    elSheetImg.src = url;
    elSheetImg.alt = `Hold the hive, the ${c} cover: ${s.n} ${s.line}. ${s.who}. Card ${id}.`;
    elSheetSave.href = url;
    elSheetSave.download = sheetFile.name;
    elSheetSave.hidden = false;
  };
  elSheet.querySelectorAll<HTMLButtonElement>('[data-cover]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.cover !== cover) showCover(b.dataset.cover as CoverKey); }));
  elSheetShare.addEventListener('click', async () => {
    try {
      if (sheetFile && navigator.canShare?.({ files: [sheetFile] })) await navigator.share({ files: [sheetFile], text: `${sheetText} ${sheetUrl}` });
      else await navigator.share({ text: sheetText, url: sheetUrl });
      closeSheet();
    } catch { /* they changed their mind */ }
  });
  elSheetCopy.addEventListener('click', async () => {
    const all = `${sheetText} ${sheetUrl}`;
    try { await navigator.clipboard.writeText(all); elSheetCopy.textContent = 'Copied'; return; } catch { /* older browsers, or no focus */ }
    const ta = Object.assign(document.createElement('textarea'), { value: all });
    ta.style.cssText = 'position:fixed;opacity:0';
    elSheet.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    if (ok) { elSheetCopy.textContent = 'Copied'; return; }
    // last resort: select the link so it can be copied by hand
    getSelection()?.selectAllChildren($('[data-sheet-url]'));
    elSheetCopy.textContent = 'Link selected';
  });
  $('[data-sheet-close]').addEventListener('click', closeSheet);
  elSheet.addEventListener('click', (e) => { if (e.target === elSheet) closeSheet(); });
  elSheet.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); closeSheet(); return; }
    if (e.key !== 'Tab') return;
    // keep focus inside the sheet
    const f = [...elSheet.querySelectorAll<HTMLElement>('button:not([hidden]), a[href]')];
    const i = f.indexOf(document.activeElement as HTMLElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
  });

  // ---------------- the wrap-up: a run in five slides, then the cover ----------------
  // Each slide is one number, printed like the covers, with a true thing about bees
  // under it. They move on by themselves (the bar along the top is the clock), a
  // tap on the left goes back, and holding anywhere stops the clock
  const elWrap = $('[data-wrap]'), elWrapStage = $('[data-wrap-stage]'), elWrapBars = $('[data-wrap-bars]');
  const WRAP_MS = 5200;
  type Slide = { paper: string; ink: string; under: string; dim: string; art?: string; tag: string; n?: number; label?: string; line: string; extra?: string; fact?: string; end?: boolean };
  let slides: Slide[] = [], slideAt = 0, wrapFrom: HTMLElement | null = null;
  const wrapSlides = (): Slide[] => {
    const d = daysHeld(), keeperName = escHTML(cleanName(keeper.name));
    const came = Object.entries(tally.came).filter(([k, n]) => k in WHO && n > 0).sort((x, y) => y[1] - x[1]);
    const cameLine = came.length ? `${listOf(came.slice(0, 3).map(([k, n]) => `${n.toLocaleString('en-GB')} ${WHO[k as Enemy['kind']][n === 1 ? 0 : 1]}`))} came for the hive.` : 'Nothing much came for the hive.';
    const mine = save.fallen.filter((f) => f.col === colId);
    const fell = mine.find((f) => f.how === 'Lost defending the hive') ?? mine[0];
    const lost = tally.lost;
    return [
      { paper: '#efeae0', ink: '#141013', under: '#f7c21b', dim: '#6f6a64', art: '/hive-app/card/queen-hero.webp', tag: 'Your run', n: d, label: d === 1 ? 'Day held' : 'Days held', line: `Queen ${escHTML(queen.n)}'s colony, ${place === 1 ? 'on' : place === 3 ? 'at' : 'in'} ${PLACES[place].name}. The ${lastFoe} got in on day ${day}.`, fact: 'In summer a worker bee lives about six weeks, and works for most of them.' },
      { paper: '#100e10', ink: '#f2efe8', under: '#f0612a', dim: '#8f8a84', art: '/hive-app/card/keeper-stand.webp', tag: 'The afternoons', n: tally.down, label: 'Brought down', line: cameLine, fact: "A honeybee's sting is barbed. In your skin it stays put and she dies. In a wasp she can pull it out and go again." },
      { paper: '#f7c21b', ink: '#141013', under: '#f0612a', dim: '#5a4310', art: '/hive-app/card/keeper-frame.webp', tag: 'The mornings', n: tally.honey, label: 'Honey made', line: `${BREEDS[breed].many} in a ${HIVES[hiveKind].short}${keeperName ? `, kept by ${keeperName}` : ''}.`, fact: 'One bee makes about a twelfth of a teaspoon of honey in her whole life.' },
      { paper: '#f0612a', ink: '#141013', under: '#f7c21b', dim: '#4a1d0c', art: '/hive-app/card/queen-crest.webp', tag: 'The nights', n: tally.raised, label: tally.raised === 1 ? 'Bee raised' : 'Bees raised', line: `${lost ? `${plural(lost, 'bee')} lost` : 'Not one bee lost'}. ${plural(peak, 'bee')} at the biggest.`,
        extra: fell ? `<p class="hg-ws-mem"><span>Remembered</span><b>${escHTML(fell.n)}</b>${plural(fell.age, 'day')} old. ${escHTML(fell.how)}${fell.at !== undefined ? `, ${PLACES[fell.at]?.short ?? ''}` : ''}, day ${fell.day}.</p>` : '', fact: 'In high summer a queen can lay 2,000 eggs a day.' },
      { paper: '#100e10', ink: '#f2efe8', under: '#f0612a', dim: '#8f8a84', tag: 'Hold the hive', line: 'Pick a cover and send it to someone who thinks they would last longer.', end: true },
    ];
  };
  const slideHTML = (sl: Slide, i: number) => {
    const style = `--paper:${sl.paper};--ink:${sl.ink};--under:${sl.under};--dim:${sl.dim}`;
    if (sl.end) {
      const nums: [number, string][] = [[daysHeld(), 'days held'], [tally.down, 'brought down'], [tally.honey, 'honey made'], [tally.raised, 'bees raised']];
      return `<section class="hg-ws is-end" style="${style}" aria-roledescription="slide" aria-label="${i + 1} of ${slides.length}">
        <p class="hg-ws-tag" style="--i:0">${sl.tag}</p>
        <h2 class="hg-ws-h" style="--i:1">Pass it on<span class="dot">.</span></h2>
        <dl class="hg-ws-sum" style="--i:2">${nums.map(([n, l]) => `<div><dt>${l}</dt><dd>${n.toLocaleString('en-GB')}</dd></div>`).join('')}</dl>
        <p class="hg-ws-line" style="--i:3">${sl.line}</p>
        <div class="hg-ws-btns" style="--i:4"><button type="button" class="hg-primary" data-wrap-cover>Make your cover</button><button type="button" data-wrap-done>Done</button></div>
        <i class="hg-ws-tape" aria-hidden="true"></i>
      </section>`;
    }
    return `<section class="hg-ws" style="${style}" aria-roledescription="slide" aria-label="${i + 1} of ${slides.length}">
      ${sl.art ? `<img class="hg-ws-art" src="${sl.art}" alt="" decoding="async">` : ''}
      <p class="hg-ws-tag" style="--i:0">${sl.tag}<span>${String(i + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}</span></p>
      <p class="hg-ws-n" style="--i:1"><b data-n="${sl.n}">${(sl.n ?? 0).toLocaleString('en-GB')}</b></p>
      <p class="hg-ws-label" style="--i:2">“${sl.label}”</p>
      <p class="hg-ws-line" style="--i:3">${sl.line}</p>
      ${sl.extra ?? ''}
      ${sl.fact ? `<p class="hg-ws-fact" style="--i:5"><span>Bee fact</span>${sl.fact}</p>` : ''}
      <i class="hg-ws-tape" aria-hidden="true"></i>
    </section>`;
  };
  const countUp = (el: HTMLElement, to: number) => {
    if (o.reduceMotion || to <= 0) { el.textContent = to.toLocaleString('en-GB'); return; }
    const t0 = performance.now() + 250, dur = Math.min(1400, 600 + to * 8);
    const step = (now: number) => {
      if (!el.isConnected) return;
      const k = Math.max(0, Math.min(1, (now - t0) / dur));
      el.textContent = Math.round(to * (1 - (1 - k) ** 4)).toLocaleString('en-GB');
      if (k < 1) requestAnimationFrame(step);
    };
    el.textContent = '0';
    requestAnimationFrame(step);
  };
  const showSlide = (i: number) => {
    slideAt = Math.max(0, Math.min(slides.length - 1, i));
    const sl = slides[slideAt];
    elWrapStage.innerHTML = slideHTML(sl, slideAt);
    elWrap.classList.toggle('is-end', !!sl.end);
    $('[data-wrap-deck]').style.setProperty('--deck-ink', sl.ink);
    elWrapBars.querySelectorAll('i').forEach((b, j) => { b.className = j < slideAt || (sl.end && j === slideAt) ? 'is-done' : j === slideAt ? 'is-on' : ''; });
    const n = elWrapStage.querySelector<HTMLElement>('[data-n]');
    if (n) countUp(n, Number(n.dataset.n));
    // the finale's buttons take the focus; on the others it stays on the deck
    if (sl.end) elWrapStage.querySelector<HTMLElement>('[data-wrap-cover]')?.focus();
    elWrapStage.querySelector('[data-wrap-cover]')?.addEventListener('click', (e) => { e.stopPropagation(); closeWrap(false); share(); });
    elWrapStage.querySelector('[data-wrap-done]')?.addEventListener('click', (e) => { e.stopPropagation(); closeWrap(); });
  };
  const openWrap = () => {
    if (daysHeld() < 1) return;
    wrapFrom = document.activeElement as HTMLElement | null;
    slides = wrapSlides();
    elWrapBars.innerHTML = slides.map(() => `<i style="--ms:${WRAP_MS}ms"></i>`).join('');
    elWrap.classList.toggle('is-still', o.reduceMotion);
    elWrap.hidden = false;
    showSlide(0);
    $<HTMLButtonElement>('[data-wrap-next]').focus();
  };
  const closeWrap = (refocus = true) => {
    if (elWrap.hidden) return;
    elWrap.hidden = true;
    elWrapStage.innerHTML = '';
    if (refocus) (wrapFrom?.isConnected ? wrapFrom : elOver.querySelector<HTMLElement>('[data-share]'))?.focus();
  };
  const nextSlide = () => { if (slideAt < slides.length - 1) showSlide(slideAt + 1); };
  const prevSlide = () => showSlide(slideAt - 1);
  // the bar filling up is the clock: when it's full, on to the next
  elWrapBars.addEventListener('animationend', (e) => { if ((e.target as HTMLElement).classList.contains('is-on')) nextSlide(); });
  // holding stops the clock; a long hold isn't a tap
  let heldAt = 0;
  const hold = (on: boolean) => elWrap.classList.toggle('is-held', on);
  elWrap.querySelectorAll<HTMLButtonElement>('.hg-wrap-tap').forEach((b) => {
    b.addEventListener('pointerdown', () => { heldAt = performance.now(); hold(true); });
    b.addEventListener('pointerup', () => hold(false));
    b.addEventListener('pointerleave', () => hold(false));
    b.addEventListener('pointercancel', () => hold(false));
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      if (heldAt && performance.now() - heldAt > 350) { heldAt = 0; return; }
      heldAt = 0;
      if (b.dataset.wrapPrev !== undefined) prevSlide(); else nextSlide();
    });
  });
  $('[data-wrap-close]').addEventListener('click', (e) => { e.stopPropagation(); closeWrap(); });
  elWrap.addEventListener('click', (e) => { e.stopPropagation(); if (e.target === elWrap) closeWrap(); });
  elWrap.addEventListener('keydown', (e) => {
    e.stopPropagation(); // none of it reaches the swarm
    if (e.key === 'Escape') { e.preventDefault(); closeWrap(); return; }
    if (e.key === 'ArrowRight') { e.preventDefault(); nextSlide(); return; }
    if (e.key === 'ArrowLeft') { e.preventDefault(); prevSlide(); return; }
    if (e.key !== 'Tab') return;
    const f = [...elWrap.querySelectorAll<HTMLElement>('button')].filter((b) => b.offsetParent);
    const i = f.indexOf(document.activeElement as HTMLElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
  });
  elWrap.addEventListener('keyup', (e) => e.stopPropagation());
  $('[data-wrap-open]').addEventListener('click', (e) => { e.stopPropagation(); openWrap(); });

  // ---------------- prizes: what a glowing hornet carries ----------------
  const prizes = (): Prize[] => [
    { label: '+3 bees', apply: () => setSwarm(swarm.length + 3) },
    { label: '+5 bees', apply: () => setSwarm(swarm.length + 5) },
    { label: 'More venom', apply: () => { venomBonus += VENOM_UP; venom = venomCap(); dry = false; } },
    { label: 'Quicker venom', apply: () => { venomFill *= 1.3; } },
    { label: 'Faster stings', apply: () => { fireEvery = Math.max(0.15, fireEvery * 0.85); } },
    { label: 'Sharper stings', apply: () => { dmg *= 1.3; } },
    { label: 'Heat +50%', apply: () => { heat = Math.min(1, heat + 0.5); } },
    { label: 'Hive +2', apply: () => { hiveHp = Math.min(HIVE_HP, hiveHp + 2); } },
  ];
  const pickPrize = (): Prize => {
    const all = prizes();
    if (hiveHp <= 6 && Math.random() < 0.4) return all[7];
    return all[Math.floor(Math.random() * (hornetsOut() ? 7 : 6))]; // heat is no use until the hornets come
  };
  const tagSprite = (label: string) => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const g = c.getContext('2d')!;
    g.fillStyle = 'rgba(20, 12, 4, 0.72)';
    g.beginPath();
    g.roundRect(6, 14, 500, 100, 50);
    g.fill();
    g.strokeStyle = 'rgba(255, 206, 110, 0.95)';
    g.lineWidth = 6;
    g.stroke();
    g.fillStyle = '#ffe2a0';
    g.font = '800 70px "Big Shoulders Display", Archivo, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(label.toUpperCase(), 256, 68);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, fog: false }));
    s.scale.set(2.2, 0.55, 1);
    s.renderOrder = 20;
    scene.add(s);
    return s;
  };
  const glowSprite = () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: new THREE.Color(2.2, 1.5, 0.5), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }));
    s.scale.setScalar(2.2);
    scene.add(s);
    return s;
  };
  const dropSprites = (e: Enemy) => {
    for (const s of [e.tag, e.glow]) {
      if (!s) continue;
      scene.remove(s);
      if (s.material.map !== puffTex) s.material.map?.dispose();
      s.material.dispose();
    }
    e.tag = e.glow = undefined;
  };

  // ---------------- enemies ----------------
  // they come in from angle `a` (0 = straight down the meadow), from far off:
  // furthest straight ahead, where the meadow runs to the horizon
  const spawnDist = (a: number) => 24 + 18 * Math.cos(Math.min(Math.abs(a), 1.5));
  // gentle for the first few days, then it bites: the swarm and the defences
  // keep growing, so the hornets have to grow faster
  // a swarm to a new place costs half the bees and every defence, so the
  // hornets there ease off a little to match
  const dd = () => Math.max(1, day - moves * 2);
  const late = () => Math.max(0, dd() - 4);
  const tough = () => 1 + (dd() - 1) * 0.25 + late() ** 2 * 0.08 + time / 240;
  const pace = () => 1 + Math.min(0.9, (dd() - 1) * 0.08);
  const makeEnemy = (kind: Enemy['kind'], x: number, z: number, extra: Partial<Enemy> = {}) => {
    if (enemies.length >= MAX_ENEMY) return null;
    const tg = tough(), pc = pace();
    const b = kind === 'giant'
      ? { hp: Math.round(90 * tg), r: 1.0, scale: 2.4, v: 2.2 }
      : kind === 'scout'
        ? { hp: Math.max(1, Math.round(tg)), r: 0.34, scale: 0.75, v: 5 * pc }
        : kind === 'prize'
          ? { hp: Math.round(10 * tg), r: 0.5, scale: 1.25, v: 2.4 * pc }
          : kind === 'wasp'
            ? { hp: Math.max(1, Math.round(1.5 * tg)), r: 0.32, scale: 0.6, v: (3.8 + Math.random() * 0.8) * pc }
            : kind === 'euro'
              ? { hp: Math.round(7 * tg), r: 0.58, scale: 1.3, v: (2.3 + Math.random() * 0.4) * pc }
          : { hp: Math.round(3 * tg), r: 0.45, scale: 1, v: (3.2 + Math.random() * 0.8) * pc };
    const e: Enemy = { kind, x, z, t: Math.random() * 6, weave: kind === 'scout' ? 1 : kind === 'prize' ? 0.6 : 0, hit: 0, alive: true, hpMax: b.hp, hx: 0, hz: 1, ...b, ...extra };
    if (kind === 'prize') {
      e.prize = pickPrize();
      e.tag = tagSprite(e.prize.label);
      e.glow = glowSprite();
    }
    enemies.push(e);
    if (phase === 'defend' && kind !== 'prize') { const k = kind === 'scout' ? 'hornet' : kind; today.came[k] = (today.came[k] ?? 0) + 1; }
    if (kind === 'hornet' || kind === 'euro' || kind === 'wasp') found(kind);
    return e;
  };
  const spawn = (kind: Enemy['kind'], a: number, extraDist = 0, extra: Partial<Enemy> = {}) => {
    const d = spawnDist(a) + extraDist;
    return makeEnemy(kind, Math.sin(a) * d, -Math.cos(a) * d, extra);
  };
  const randA = (k = 1) => (Math.random() * 2 - 1) * COME * k;
  // what comes, in the days: the place's own mix
  // what comes, in the days: wasps alone at first, then the place's own mix,
  // always with some wasps in it, and the European hornet only from EURO_DAY
  const hornetsOut = () => day >= HORNET_DAY;
  const foeMix = (): Partial<Record<Foe, number>> => {
    if (day < HORNET_DAY) return { wasp: 1 };
    const m: Partial<Record<Foe, number>> = { ...PLACES[place].foes };
    if (day < EURO_DAY) delete m.euro;
    else m.euro = Math.max(m.euro ?? 0, 0.25);
    m.wasp = Math.max(m.wasp ?? 0, 0.3);
    const sum = Object.values(m).reduce((a, b) => a + (b ?? 0), 0);
    for (const k of Object.keys(m) as Foe[]) m[k] = m[k]! / sum;
    return m;
  };
  // today's, most first
  const foesToday = () => { const m = foeMix(); return (Object.keys(m) as Foe[]).sort((a, b) => m[b]! - m[a]!); };
  const foe = (): Enemy['kind'] => {
    const mix = foeMix();
    let r = Math.random();
    for (const k of Object.keys(mix) as Foe[]) if ((r -= mix[k]!) <= 0) return k;
    return 'wasp';
  };
  // small, fast, weaving ones: hornet scouts once the hornets are out, wasps before
  const scout = (a: number, extraDist = 0) => (hornetsOut() ? spawn('scout', a, extraDist) : spawn('wasp', a, extraDist, { weave: 0.8 }));
  // a giant every third day once the hornets are out, then every day from day 7
  // the heat ball is the bees' answer to hornets, so it turns up with them, and only for the afternoon
  const heatOn = () => phase === 'defend' && hornetsOut();
  const bossToday = () => day >= HORNET_DAY && (day % 3 === 0 || day >= 7);
  // each wave says what it is and where it's coming from, and a marker rides
  // over its front runner (or sits at the screen's edge, pointing) until it's close
  const WHO: Record<Enemy['kind'], [string, string]> = { wasp: ['wasp', 'wasps'], hornet: ['Asian hornet', 'Asian hornets'], euro: ['European hornet', 'European hornets'], scout: ['hornet scout', 'hornet scouts'], giant: ['giant hornet', 'giant hornets'], prize: ['glowing one', 'glowing ones'] };
  let waveMsg = '', waveMsgT = 0;
  type Incoming = { e: Enemy; el: HTMLElement; w: number; h: number };
  const incoming: Incoming[] = [];
  const tagged = new Set<Enemy['kind']>(); // kinds that have had their 'after the honey' line this afternoon
  const AFTER_TAG: Partial<Record<Enemy['kind'], string>> = { wasp: 'After the honey', hornet: 'After your bees', euro: 'After the hive' };
  const dropIncoming = (i: number) => { incoming[i].el.remove(); incoming.splice(i, 1); };
  const callWave = (es: Enemy[], where: string, leads: number[]) => {
    if (!es.length) return;
    const count = new Map<Enemy['kind'], number>();
    es.forEach((e) => count.set(e.kind, (count.get(e.kind) ?? 0) + 1));
    const parts = [...count].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${n} ${WHO[k][n === 1 ? 0 : 1]}`);
    const what = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts[0];
    waveMsg = `Wave ${wavesDone + 1} of ${waves}: ${what}, ${where}`;
    waveMsgT = 4;
    const top = [...count].sort((a, b) => b[1] - a[1])[0][0];
    for (const i of leads) {
      const e = es[i];
      if (!e) continue;
      const el = document.createElement('div');
      el.className = `hg-incoming is-${top}`;
      const g = !tagged.has(top) && AFTER_TAG[top] ? GUIDE.find((x) => x.key === top) : undefined;
      el.innerHTML = `<span>${g ? photo(g) : ''}<b>${count.get(top)} ${WHO[top][count.get(top) === 1 ? 0 : 1]}${g ? `<small>${AFTER_TAG[top]}</small>` : ''}</b></span><i></i>`;
      if (g) el.classList.add('is-rich');
      elWorld.appendChild(el);
      const sp = el.firstElementChild as HTMLElement;
      incoming.push({ e, el, w: sp.offsetWidth, h: sp.offsetHeight });
    }
    if (leads.length) tagged.add(top);
  };
  const formation = () => {
    wave++;
    const n0 = enemies.length;
    let where = '', leads: number[] = [];
    const n = Math.min(30, 1 + day + Math.floor(late() * 1.5) + wavesDone * 2);
    const kind = Math.random();
    if (kind < 0.3 || wave < 2) {
      // a file down one line
      const a = randA();
      const f = foe();
      for (let i = 0; i < n; i++) spawn(f, a + (Math.random() - 0.5) * 0.06, i * 1.5);
      where = Math.abs(a) < 0.2 ? 'straight down the meadow' : a < 0 ? 'from the left' : 'from the right';
      leads = [0];
    } else if (kind < 0.52) {
      // from both sides at once
      const a = 0.35 + Math.random() * (COME - 0.35);
      const f = foe();
      for (let i = 0; i < n; i++) spawn(f, (i % 2 ? a : -a) + (Math.random() - 0.5) * 0.06, Math.floor(i / 2) * 1.5);
      where = 'from both sides';
      leads = n > 1 ? [0, 1] : [0];
    } else if (kind < 0.74) {
      // a line right across
      for (let i = 0; i < n; i++) spawn(foe(), -COME + (i / Math.max(1, n - 1)) * COME * 2, (i % 3) * 1.2);
      where = 'in a line right across';
      leads = [Math.floor(n / 2)];
    } else {
      // scouts: small, fast, weaving, from all over
      for (let i = 0; i < n + 3; i++) scout(randA(), Math.random() * 8);
      where = 'from all over';
    }
    callWave(enemies.slice(n0), where, leads);
    // later days, scouts slip in round the edges while the swarm's busy
    if (day >= 5) for (let i = 0; i < day - 3; i++) scout((i % 2 ? 1 : -1) * COME * (0.7 + Math.random() * 0.3), 3 + Math.random() * 6);
  };

  // ---------------- effects ----------------
  const burst = (x: number, y: number, z: number, n: number, hex: string, sp = 3) => {
    col.set(hex);
    for (let i = 0; i < n && sparks.length < MAX_SPARK; i++) {
      const a = Math.random() * Math.PI * 2, b = Math.random() * Math.PI - Math.PI / 2, s = sp * (0.3 + Math.random());
      sparks.push({ x, y, z, vx: Math.cos(a) * Math.cos(b) * s, vy: Math.sin(b) * s + 1, vz: Math.sin(a) * Math.cos(b) * s, life: 0, max: 0.4 + Math.random() * 0.4, col: col.clone() });
    }
  };
  // the colony's names: a newborn gets one nobody in the swarm has
  const newWorker = (born = day): Worker => {
    const taken = new Set(swarm.map((b) => b.w.n));
    const free = NAMES.filter((x) => !taken.has(x));
    return { n: free.length ? pick(free) : `${pick(NAMES)} ${['II', 'III', 'IV'][Math.floor(Math.random() * 3)]}`, t: Math.floor(Math.random() * TRAITS.length), born, life: Math.round((32 + Math.random() * 14) * (1 - mites / 250)), held: 0 };
  };
  // queens are named like royals: a name that's been used before gets a numeral
  const newQueen = (born: number, mum: string | null = null): Queen => {
    const used = (x: string) => save.line.filter((l) => l.n === x || l.n.startsWith(`${x} `)).length;
    const least = Math.min(...QUEEN_NAMES.map(used));
    const nm = pick(QUEEN_NAMES.filter((x) => used(x) <= least + 1));
    const k = used(nm);
    return { n: nm + (NUMERALS[k] ?? ` ${k + 1}`), born, since: day, raised: 0, id: newId(), mum };
  };
  // into the family tree, once she's really reigning somewhere
  const enrol = (q: Queen, col: string, at = place) => {
    if (!q.id || save.line.some((l) => l.id === q.id)) return;
    save.line.push({ id: q.id, n: q.n, mum: q.mum ?? null, at, day, col, br: breed });
  };
  let colId = '', moveTo = 0;
  let tally = tally0();
  // a day's numbers into this run's tally
  const addTally = (x: Partial<Stats>) => {
    Object.entries(x).forEach(([k, v]) => { tally[k as keyof Stats] += v ?? 0; });
    Object.entries(today.came).forEach(([k, n]) => { tally.came[k] = (tally.came[k] ?? 0) + n; });
  };
  let queen: Queen = null as unknown as Queen;
  let reserve: Worker[] = []; // a saved roster, waiting to fly again
  const remember = (w: Worker, how: string) => {
    save.fallen.unshift({ n: w.n, age: Math.max(0, day - w.born), day, how, at: place, col: colId });
    save.fallen.length = Math.min(save.fallen.length, 500);
  };
  const endReign = (how: string) => {
    if (!queen) return;
    save.reigns.unshift({ n: queen.n, days: Math.max(1, day - queen.since + 1), raised: queen.raised, how });
    save.reigns.length = Math.min(save.reigns.length, 12);
    const l = save.line.find((x) => x.id === queen.id);
    if (l) l.end = how;
  };
  const setSwarm = (n: number, how = '') => {
    n = Math.max(0, Math.min(MAX_SWARM, Math.round(n)));
    while (swarm.length < n) {
      // new bees come out of the hive
      swarm.push({ x: (Math.random() - 0.5) * 0.4, z: -0.9, y: 0.4, ...slotOf(swarm.length), ph: Math.random() * 6, yaw: 0, f: null, hop: 0, landed: false, w: reserve.shift() ?? newWorker() });
    }
    while (swarm.length > n) {
      const b = swarm.pop()!;
      burst(b.x, FLY, b.z, 10, '#e9a21a');
      if (how) remember(b.w, how);
    }
    peak = Math.max(peak, swarm.length + 1);
  };
  const kill = (e: Enemy) => {
    e.alive = false;
    lastX = e.x; lastZ = e.z;
    today.down++;
    if (phase === 'defend') today.downPM++;
    const big = e.kind === 'giant';
    burst(e.x, FLY, e.z, big ? 70 : e.kind === 'prize' ? 40 : 14, e.kind === 'prize' ? '#ffd27a' : '#f1c040', big ? 7 : 3);
    const n = big ? 18 : e.kind === 'prize' ? 5 : e.kind === 'scout' ? (Math.random() < 0.4 ? 1 : 0) : 1;
    for (let i = 0; i < n && drops.length < MAX_DROP; i++) drops.push({ x: e.x, z: e.z, y: FLY, vx: (Math.random() - 0.5) * 3, vz: (Math.random() - 0.5) * 3, spin: Math.random() * 6 });
    heat = Math.min(1, heat + (big ? 0.3 : 0.01) * (1 + save.up.heat * 0.2));
    if (big) { shake = 0.6; toast('Giant hornet down', false, true); }
    if (e.prize) { e.prize.apply(); toast(e.prize.label); }
    dropSprites(e);
  };
  const lose = (x: number, z: number) => {
    if (P.inv > 0) return;
    if (swarm.length === 0) { P.inv = 0.8; shake = Math.max(shake, 0.25); return; } // the lead bee is knocked about, but carries on
    let bi = 0, bd = 1e9;
    swarm.forEach((b, i) => { const d = (b.x - x) ** 2 + (b.z - z) ** 2; if (d < bd) { bd = d; bi = i; } });
    const b = swarm.splice(bi, 1)[0];
    reslot();
    today.lost++;
    remember(b.w, 'Lost defending the hive');
    burst(b.x, FLY, b.z, 12, '#e9a21a');
    P.inv = 0.3;
    shake = Math.max(shake, 0.2);
  };
  const hitHive = (e: Enemy) => {
    const harm = e.kind === 'giant' ? 4 : e.kind === 'wasp' ? 0.6 : e.kind === 'euro' ? 1.5 : 1;
    hiveHp = Math.max(0, hiveHp - harm * (reducer ? (e.kind === 'wasp' ? 0.2 : 0.5) : 1) * (trait('wbc') ? 0.85 : 1)); // a WBC's double walls
    lastFoe = e.kind === 'wasp' ? 'wasps' : 'hornets';
    today.inside++;
    // a wasp is after the honey: each one that gets in takes some, fewer past a narrow entrance
    if (e.kind === 'wasp') {
      const take = Math.min(reducer ? 1 : 3, Math.max(0, purse()));
      if (take > 0) {
        honey -= take;
        today.stolen += take;
        float(`-${take} honey`, 0, 1.6, 0, 'is-bad');
        bump(elHoney.parentElement!, false);
      }
    }
    hiveHit = 0.5;
    shake = Math.max(shake, 0.45);
    burst(e.x, 0.9, e.z, 24, '#f0a92a', 3);
    e.alive = false;
    dropSprites(e);
    if (hiveHp <= 0 && queens > 0 && phase === 'defend') {
      // the hive's lost, but there's a spare queen in the nuc: her bees carry on
      queens--;
      endReign(`The ${lastFoe} took the hive`);
      queen = newQueen(day - 4 - Math.floor(Math.random() * 10), queen.id ?? null);
      enrol(queen, colId);
      hiveHp = HIVE_HP * 0.5;
      for (const o2 of enemies) if (o2.alive && Math.hypot(o2.x, o2.z) < 6) { o2.alive = false; burst(o2.x, FLY, o2.z, 8, '#f1c040'); }
      shake = 0.7;
      toast(`The hive fell. Queen ${queen.n} takes over`, true, true);
    } else if (hiveHp <= 0) gameOver();
  };

  // ---------------- defences ----------------
  const towerObj = (kind: TowerKind, lvl: number) => {
    const g = new THREE.Group();
    if (kind === 'guard') {
      g.add(skep(0.42 + lvl * 0.05));
    } else if (kind === 'patch') {
      const r = 1.4 + (lvl - 1) * 0.5;
      const m = new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshStandardMaterial({ color: '#8a4a16', roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.85, emissive: new THREE.Color('#3a1a04') }));
      m.rotation.x = -Math.PI / 2;
      m.position.y = 0.03;
      g.add(m);
    } else {
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.85, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#cfe6f0', transparent: true, opacity: 0.3, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }));
      glass.position.y = 0.45;
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.08, 20), new THREE.MeshStandardMaterial({ color: '#b07a2a', roughness: 0.5, metalness: 0.4 }));
      lid.position.y = 0.9;
      g.add(glass, lid);
    }
    return g;
  };
  const placeTower = (slot: number, kind: TowerKind, lvl: number) => {
    const old = towers.findIndex((t) => t.slot === slot);
    if (old >= 0) { scene.remove(towers[old].obj); towers.splice(old, 1); }
    const obj = towerObj(kind, lvl);
    obj.position.set(SLOTS[slot].x, 0, SLOTS[slot].z);
    scene.add(obj);
    const t: Tower = { slot, kind, lvl, cd: Math.random() * 0.5, caught: 0, obj };
    if (kind === 'trap') {
      // the jar fills with what it catches
      t.fill = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 1, 18), new THREE.MeshStandardMaterial({ color: '#d98a1c', roughness: 0.3, emissive: new THREE.Color('#4a2400') }));
      t.fill.position.y = 0.06;
      t.fill.scale.y = 0.02;
      obj.add(t.fill);
    }
    towers.push(t);
    return t;
  };
  const trapCap = (t: Tower) => 3 + (t.lvl - 1) * 2;
  const clearTowers = () => { towers.forEach((t) => scene.remove(t.obj)); towers.length = 0; };

  // ---------------- the morning's flowers ----------------
  growPatches();

  // ---------------- the waggle dance ----------------
  // How bees tell each other where the flowers are. A forager back from a
  // patch runs straight, waggling, in the patch's direction, then loops back
  // round to the start, one side then the other: a figure of eight. The
  // longer the waggle run, the further away the patch. Real bees dance it on
  // the comb, relative to the sun; this one dances it on the grass in front
  // of the swarm, and leaves a trail of pollen so it can be read.
  const DANCE_LAP = 1.5;
  const DANCE_LAPS = 3;
  // read: -1 nothing to read, 0 waiting for you, 1 read right. ox/oz: where
  // the swarm was when the first waggle run finished, to judge which way it went
  const dance = { on: false, t: 0, x: 0, z: 0, ux: 0, uz: -1, L: 1, wag: 3, patch: -1, lx: 0, lz: 0, beam: -1, bx: 0, bz: 0, bd: 0, read: -1, ox: 0, oz: 0, after: 0 };
  let nextDance = 0, dances = 0, drank = 0, misread = 0;
  const READ_COS = Math.cos((35 * Math.PI) / 180); // within 35° of the waggle run counts: it is foreshortened, seen from behind
  const READ_GO = 4; // how far the swarm has to go before it counts as having picked a way
  const startDance = () => {
    // the best patch going: what's left in it, how rich the flower is in nectar
    // and pollen, and how far it is. Foragers dance hardest for the best ones
    let best = -1, top = 0;
    patches.forEach((pt, i) => {
      const d = Math.hypot(pt.x - P.x, pt.z - P.z);
      if (pt.n <= 0 || d <= pt.r + 1) return;
      const sp = SPECIES[pt.sp];
      const worth = (pt.n * sp.nectar * (1 + sp.pollen * 2) * (pt.known ? 1 : 1.25)) / (1 + d / 25);
      if (worth > top) { top = worth; best = i; }
    });
    if (best < 0) return false;
    const pt = patches[best];
    // past the swarm as the camera sees it, clear of the lead bee and the hive
    const cx = P.x - camera.position.x, cz = P.z - camera.position.z, cl = Math.hypot(cx, cz) || 1;
    Object.assign(dance, { on: true, t: 0, patch: best, x: P.x + (cx / cl) * 3.5, z: P.z + (cz / cl) * 3.5, beam: -1, read: -1, after: 0 });
    const dx = pt.x - dance.x, dz = pt.z - dance.z, d = Math.hypot(dx, dz) || 1;
    dance.ux = dx / d; dance.uz = dz / d;
    dance.L = 0.55 + d * 0.028;
    dance.wag = Math.round(THREE.MathUtils.clamp(d / 5, 2, 8));
    dance.bd = d;
    dance.lx = dance.x; dance.lz = dance.z;
    track.on = false; // a new dance, a new way
    if (dances++ === 0 && !learned('dance') && !coach) toast("A forager's dancing. The waggle run points the way to the flowers, and the longer it is, the further", true);
    found('dance');
    return true;
  };
  // a dance on call: one of the ones bought at midday
  const callDance = () => {
    if (phase !== 'forage' || dance.on || dance.read === 0) return;
    if (waggles <= 0) { toast('No dances left. Buy more at midday'); return; }
    if (!startDance()) { toast('Nothing out there worth dancing for'); return; }
    waggles--;
    if (learned('dance')) learn('call');
    storeRun(snapshot());
  };
  // where the dancer is, and which way it faces, `tau` seconds in
  const dancePose = (tau: number) => {
    const { ux, uz, L } = dance, nx = -uz, nz = ux;
    const lap = Math.floor(tau / DANCE_LAP), f = (tau % DANCE_LAP) / DANCE_LAP, side = lap % 2 ? 1 : -1;
    if (f < 0.45) {
      const s = f / 0.45, along = -L / 2 + s * L, lat = Math.sin(s * Math.PI * 2 * dance.wag) * 0.09;
      return { x: dance.x + ux * along + nx * lat, z: dance.z + uz * along + nz * lat, hx: ux, hz: uz, run: true, lat };
    }
    const th = ((f - 0.45) / 0.55) * Math.PI, R = 0.5;
    const ax = -ux * (L / 2) * Math.sin(th) + nx * side * R * Math.cos(th), az = -uz * (L / 2) * Math.sin(th) + nz * side * R * Math.cos(th);
    return { x: dance.x + ux * (L / 2) * Math.cos(th) + nx * side * R * Math.sin(th), z: dance.z + uz * (L / 2) * Math.cos(th) + nz * side * R * Math.sin(th), hx: ax, hz: az, run: false, lat: 0 };
  };
  const trail = (x: number, z: number, hex: string, life: number, y = 0.06) => {
    if (sparks.length >= MAX_SPARK) return;
    sparks.push({ x, y, z, vx: 0, vy: 0.05, vz: 0, life: 0, max: life, col: new THREE.Color(hex), g: 0 });
  };

  // ---------------- the dance's trail ----------------
  // A dance you've read leaves a lane of light from where she danced to the
  // flowers. On it the bees know the way: they ride it, faster, with the
  // chevrons running ahead of them
  const LANE_W = 2.6, LANE_BOOST = 0.9;
  const laneMat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uBoost: { value: 0 }, uFade: { value: 0 }, uLen: { value: 10 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uT, uBoost, uFade, uLen; varying vec2 vUv;
      void main() {
        float x = abs(vUv.x - 0.5) * 2.0;
        float y = vUv.y * uLen;
        float ch = fract((y + x * 1.1) / 1.7 - uT * (0.8 + uBoost * 2.6));
        float chev = smoothstep(0.0, 0.06, ch) * (1.0 - smoothstep(0.2, 0.32, ch)) * (1.0 - smoothstep(0.55, 0.85, x));
        float edge = smoothstep(0.8, 0.94, x) * (1.0 - smoothstep(0.94, 1.0, x));
        float ends = smoothstep(0.0, 1.8, y) * (1.0 - smoothstep(uLen - 2.2, uLen, y));
        float a = (chev * (0.5 + uBoost * 0.5) + edge * (0.45 + uBoost * 0.3) + (1.0 - x) * 0.1) * ends * uFade;
        gl_FragColor = vec4(mix(vec3(1.0, 0.7, 0.22), vec3(1.0, 0.93, 0.62), chev * uBoost), a);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const laneGeo = new THREE.PlaneGeometry(1, 1);
  laneGeo.rotateX(-Math.PI / 2);
  laneGeo.translate(0, 0, -0.5); // from its start, out along -z
  const lane = new THREE.Mesh(laneGeo, laneMat);
  lane.visible = false;
  lane.renderOrder = 3;
  scene.add(lane);
  const track = { on: false, x: 0, z: 0, ux: 0, uz: -1, len: 0, patch: -1, fade: 0 };
  let boost = 0, boostShown = 0, boostWas = false, boostT = 0;
  const startTrack = (pt: Patch) => {
    const i = patches.indexOf(pt);
    if (i < 0) return;
    const x = dance.x, z = dance.z, dx = pt.x - x, dz = pt.z - z, d = Math.hypot(dx, dz) || 1;
    Object.assign(track, { on: true, x, z, ux: dx / d, uz: dz / d, len: Math.max(2, d - pt.r * 0.5), patch: i });
    lane.position.set(x, 0.09, z);
    lane.rotation.y = Math.atan2(-track.ux, -track.uz);
    lane.scale.set(LANE_W, 1, track.len);
    laneMat.uniforms.uLen.value = track.len;
  };
  // how far onto the lane the swarm is: 1 in the middle of it, 0 off it
  const onLane = () => {
    if (!track.on || phase !== 'forage') return false;
    const rx = P.x - track.x, rz = P.z - track.z, s = rx * track.ux + rz * track.uz;
    return s > -1.2 && s < track.len - 0.3 && Math.abs(rx * track.uz - rz * track.ux) < LANE_W * 0.7;
  };

  // ---------------- the first day's coach ----------------
  // A new player's first go, one thing at a time: a card says what to do and
  // shows the keys (they light up as you press them), a beam of light stands
  // over where to go, and the clock waits until it's done. Each day part is
  // taught once per save, and "Skip the tips" drops the lot
  type Step = { kick: string; t: string; s: string; off?: () => string | null; do?: string; done: () => boolean; enter?: () => boolean | void; hold?: boolean; glow?: () => HTMLElement | null; at?: () => Patch | null };
  let coach: { key: string; phase: Phase; steps: Step[]; i: number; t: number; ok: number; wait: number } | null = null;
  let coachFrom = 0, coachPatch: Patch | null = null, coachGlow: HTMLElement | null = null, drinkingNow: Patch | null = null;
  const COACH_KEYS = ['coach-am', 'coach-pm', 'coach-pa'];
  const keysDo = (row = false) => coarse
    ? `<span class="hg-coach-thumb${row ? ' is-side' : ''}"></span>`
    : `<span class="hg-coach-keys${row ? ' is-row' : ''}">${row ? '' : '<kbd class="is-up" data-k="u">W</kbd>'}<kbd class="is-l" data-k="l">A</kbd>${row ? '' : '<kbd class="is-d" data-k="d">S</kbd>'}<kbd class="is-r" data-k="r">D</kbd></span><span class="hg-coach-or">or</span><span class="hg-coach-mouse"></span>`;
  const nearestLive = () => {
    let best: Patch | null = null, bd = Infinity;
    for (const pt of patches) { const d = Math.hypot(pt.x - P.x, pt.z - P.z); if (pt.n > 0 && d < bd) { bd = d; best = pt; } }
    return best;
  };
  const NEC_GOAL = 4;
  const amSteps = (): Step[] => [
    {
      kick: 'Your first morning', t: 'Fly the swarm',
      s: coarse ? 'Put a thumb down anywhere and push the way you want to go.' : 'Point with the mouse, or use WASD or the arrow keys.',
      do: keysDo(), hold: true,
      enter: () => { coachFrom = flown; },
      done: () => flown - coachFrom > 7,
    },
    {
      kick: 'Nectar', t: 'Find some flowers', s: "Head for the beam of light. When the flowers are off screen, the arrow at the edge points to them.", hold: true,
      enter: () => { coachPatch = nearestLive(); if (!coachPatch) return false; coachPatch.known = true; },
      at: () => coachPatch,
      done: () => !!drinkingNow,
    },
    {
      kick: 'Nectar', t: 'Hover to drink', s: "Stay over the flowers. The bees land and drink, and the nectar adds up next to your honey.", hold: true,
      do: `<span class="hg-coach-bar"><s data-coach-bar></s></span><b data-coach-n>0 / ${NEC_GOAL}</b>`,
      glow: () => hud.querySelector<HTMLElement>('.hg-honeyp'),
      off: () => (drinkingNow ? null : 'Back over the flowers. The bees only drink while the swarm stays on them.'),
      done: () => nectar >= NEC_GOAL || !coachPatch || coachPatch.n <= 0,
    },
    {
      kick: 'The waggle dance', t: 'Watch her dance', s: 'A forager has found more flowers. Her straight, waggling run points at them. The longer the run, the further away they are.', hold: true,
      enter: () => { waggles = Math.max(waggles, 1); callDance(); if (!dance.on) return false; },
      done: () => (track.on && !!coach && coach.t > 4) || (!dance.on && dance.read !== 0 && !track.on),
    },
    {
      kick: 'The waggle dance', t: 'Ride her trail', s: 'Fly onto the golden trail. The bees know the way now, so they fly faster on it, and drink quicker when they get there.', hold: true,
      enter: () => { if (!track.on) return false; boostT = 0; },
      at: () => patches[track.patch] ?? null,
      done: () => !track.on || boostT > 1.4,
    },
    {
      kick: 'Until midday', t: 'Fill up on nectar', s: 'The bar at the top is your morning. When it runs out, the swarm flies home and the nectar is made into honey.',
      glow: () => elTime,
      done: () => !!coach && coach.t > 7,
    },
  ];
  const pmSteps = (): Step[] => [{
    kick: 'Midday', t: 'Spend your honey', s: `${coarse ? 'Tap' : 'Click'} a glowing ring to build on it. The wasps come when the Afternoon button fills.`,
    hold: true,
    enter: () => { coachFrom = today.built; },
    done: () => today.built > coachFrom,
  }];
  const paSteps = (): Step[] => [{
    kick: 'Afternoon', t: 'Hold the hive', s: coarse ? 'Drag left and right to swing the swarm round the hive. It stings anything in the pale wedge in front of it by itself. The ring under it is its venom: it runs down as it stings and comes back when it stops.' : 'Move the mouse to swing the swarm round the hive. It stings whatever you point at, in the pale wedge, by itself. The ring under it is its venom: it runs down as it stings and comes back when it stops.',
    do: keysDo(true),
    done: () => !!coach && ((today.down > 0 && coach.t > 5) || coach.t > 12),
  }];
  const unglow = () => { coachGlow?.classList.remove('is-coached'); coachGlow = null; };
  const showCoachStep = () => {
    if (!coach) return;
    // a step that can't happen just now (no flowers left, no dance) is passed over
    while (coach.i < coach.steps.length && coach.steps[coach.i].enter?.() === false) coach.i++;
    if (coach.i >= coach.steps.length) { endCoach(); return; }
    const st = coach.steps[coach.i], n = coach.steps.length;
    coach.t = 0; coach.ok = 0;
    elCoachPips.innerHTML = n > 1 ? coach.steps.map((_, i) => `<li class="${i < coach!.i ? 'is-done' : i === coach!.i ? 'is-now' : ''}"></li>`).join('') : '';
    elCoachKick.textContent = st.kick;
    elCoachT.textContent = st.t;
    elCoachS.textContent = st.s;
    elCoachDo.innerHTML = st.do ?? '';
    unglow();
    coachGlow = st.glow?.() ?? null;
    coachGlow?.classList.add('is-coached');
    elCoach.classList.remove('is-done', 'is-on');
    elCoach.classList.toggle('is-top', coach.phase === 'build');
    elCoach.classList.toggle('is-high', coach.phase === 'defend'); // over the hive's bar
    elCoach.hidden = false;
    void elCoach.offsetWidth;
    elCoach.classList.add('is-on');
  };
  const startCoach = (key: string, steps: Step[], wait = 0) => {
    if (learned(key) || coach) return;
    coach = { key, phase, steps, i: 0, t: 0, ok: 0, wait };
    if (!wait) showCoachStep();
  };
  const endCoach = (all = false) => {
    if (!coach) return;
    (all ? COACH_KEYS : [coach.key]).forEach(learn);
    coach = null; coachPatch = null;
    unglow();
    elCoach.classList.remove('is-on');
    setTimeout(() => { if (!coach) elCoach.hidden = true; }, 350);
  };
  // the clock and the spray both wait while there's something to learn
  const coachHold = () => !!coach && (coach.wait > 0 || (coach.steps[coach.i]?.hold ?? false));
  const coachTick = (dt: number) => {
    if (!coach) return;
    if (phase !== coach.phase) { endCoach(); return; }
    if (coach.wait > 0) { if ((coach.wait -= dt) <= 0) showCoachStep(); return; }
    const st = coach.steps[coach.i];
    if (!st) return;
    coach.t += dt;
    if (coach.ok > 0) {
      if ((coach.ok -= dt) <= 0) { coach.i++; showCoachStep(); }
      return;
    }
    const say = st.off?.() ?? st.s;
    if (elCoachS.textContent !== say) elCoachS.textContent = say;
    // the keys you're pressing light up, and the nectar fills its bar
    elCoachDo.querySelectorAll<HTMLElement>('kbd[data-k]').forEach((k) => k.classList.toggle('is-hit', keys[k.dataset.k as keyof typeof keys]));
    const bar = elCoachDo.querySelector<HTMLElement>('[data-coach-bar]');
    if (bar) {
      const n = Math.min(NEC_GOAL, Math.floor(nectar));
      bar.style.transform = `scaleX(${Math.min(1, nectar / NEC_GOAL).toFixed(3)})`;
      const nb = elCoachDo.querySelector('[data-coach-n]')!;
      if (nb.textContent !== `${n} / ${NEC_GOAL}`) nb.textContent = `${n} / ${NEC_GOAL}`;
    }
    if (coach.t > 0.6 && st.done()) {
      coach.ok = 1.1;
      elCoach.classList.add('is-done');
      elCoachPips.children[coach.i]?.classList.replace('is-now', 'is-done');
      if (phase === 'forage') burst(P.x, FLY + 0.3, P.z, 18, '#ffd27a', 2.4);
    }
  };
  // the beam of light over where the coach wants you to go
  const beamMat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uFade: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uT, uFade; varying vec2 vUv;
      void main() {
        float a = pow(1.0 - vUv.y, 1.8) * (0.4 + 0.15 * sin(uT * 4.0 + vUv.y * 9.0)) * uFade;
        gl_FragColor = vec4(1.0, 0.8, 0.35, a);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const beacon = new THREE.Group();
  const beaconPillar = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 9, 32, 1, true), beamMat);
  beaconPillar.position.y = 4.5;
  const beaconRingGeo = new THREE.RingGeometry(0.92, 1, 48);
  beaconRingGeo.rotateX(-Math.PI / 2);
  const beaconRings = [0, 1].map(() => new THREE.Mesh(beaconRingGeo, new THREE.MeshBasicMaterial({ color: '#ffc865', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  beacon.add(beaconPillar, ...beaconRings);
  beacon.visible = false;
  scene.add(beacon);
  let beaconFade = 0;
  const beaconTick = (dt: number, t: number) => {
    const at = coach && !coach.wait ? coach.steps[coach.i]?.at?.() ?? null : null;
    if (at && at.n > 0) { beacon.position.set(at.x, 0.1, at.z); beaconPillar.scale.set(at.r * 0.85, 1, at.r * 0.85); }
    beaconFade += ((at && at.n > 0 && coach && !coach.ok ? 1 : 0) - beaconFade) * Math.min(1, dt * 4);
    beacon.visible = beaconFade > 0.01;
    if (!beacon.visible) return;
    beamMat.uniforms.uT.value = t;
    beamMat.uniforms.uFade.value = beaconFade;
    const r = at ? at.r : 2;
    beaconRings.forEach((m, i) => {
      const k = (t * 0.6 + i * 0.5) % 1;
      m.scale.setScalar(r * (0.9 + k * 0.9));
      (m.material as THREE.MeshBasicMaterial).opacity = (1 - k) * 0.8 * beaconFade;
    });
  };
  elCoach.querySelector('[data-coach-skip]')!.addEventListener('click', (e) => { e.stopPropagation(); endCoach(true); });
  elCoach.addEventListener('pointerdown', (e) => e.stopPropagation());

  // ---------------- runs ----------------
  const snapshot = (): Run => ({ day, base, honey, reducer, dmg, fireEvery, towers: towers.map(({ slot, kind, lvl }) => ({ slot, kind, lvl })), place, queens, moves, bees: swarm.map((b) => b.w), queen, id: colId, mites: Math.round(mites * 10) / 10, venomBonus, venomFill, breed, hiveKind: hiveChosen ? hiveKind : undefined, keeper, waggles, tally });
  const restore = (r: Run) => {
    day = r.day; base = r.base; honey = r.honey; reducer = r.reducer; dmg = r.dmg; fireEvery = r.fireEvery; venomBonus = r.venomBonus ?? 0; venomFill = r.venomFill ?? VENOM_FILL;
    waggles = r.waggles ?? 1;
    place = r.place ?? 0; queens = r.queens ?? 0; moves = r.moves ?? 0; mites = r.mites ?? 4;
    breed = breedOf(r);
    paintSwarm(breed);
    hiveKind = hiveOf(r);
    hiveChosen = !!r.hiveKind;
    keeper = { ...KEEPER0, ...(r.keeper || {}) };
    setHiveLook(hiveKind);
    colId = r.id ?? newId();
    tally = { ...tally0(), ...(r.tally || {}), came: { ...(r.tally?.came || {}) } };
    if (r.queen) { queen = r.queen; queen.id = queen.id ?? newId(); }
    if (r.bees?.length) { reserve = r.bees.slice(); swarm = []; setSwarm(r.bees.length); reserve = []; reslot(); }
    dressPlace();
    clearTowers();
    r.towers.forEach((t) => placeTower(t.slot, t.kind, t.lvl));
  };

  // ---------------- flow ----------------
  const clearCloud = (c: Cloud) => {
    c.sprites.forEach((s) => { scene.remove(s); s.material.dispose(); });
    scene.remove(c.mark);
    (c.mark.material as THREE.Material).dispose();
    c.tag.remove();
  };
  const clearField = () => {
    while (incoming.length) dropIncoming(0);
    waveMsgT = 0;
    enemies.forEach(dropSprites);
    enemies.length = 0; shots.length = 0; drops.length = 0;
    clouds.forEach(clearCloud);
    clouds.length = 0;
  };
  const panels = (show: HTMLElement | null) => {
    for (const p of [elMenu, elOver, elNight, elColony, elSetup, elSaves, elPause, elAp3]) p.hidden = p !== show;
    if (show !== elAp3 && apOn && !(show === elColony && combFor)) { apOn = false; ap3.clear(); }
    hud.classList.toggle('is-ap3', show === elAp3);
    if (show) { elCard.classList.remove('is-on'); cardT = 0; reading = false; }
    elBuild.hidden = true;
    elPop.hidden = true;
    closeRadial();
    hideFoes();
  };
  const putSwarmHome = () => {
    P.a = P.ta = P.va = 0; P.x = P.tx = 0; P.z = P.tz = -ARC; P.vx = P.vz = 0;
    swarm.forEach((b) => Object.assign(b, slotPos(b)));
    bee.place(v3.set(0, FLY, -ARC), s3.set(0, FLY, -20));
  };
  // a fresh hive, for a new run of days
  const freshHive = () => {
    clearField();
    sparks.length = 0;
    clearTowers();
    swarm = [];
    venomBonus = 0; venomFill = VENOM_FILL;
    base = 4 + save.up.bees * 2;
    honey = 0; today.honey0 = 0; heat = 0; time = 0; volleyT = 0; fireEvery = 0.4; dmg = 1; wave = 0; peak = 1; hiveHp = HIVE_HP;
    day = 1; nectar = 0; reducer = false; waggles = 1; // the first one's on the house
    breed = 'local'; hiveKind = 'skep'; keeper = { ...KEEPER0 }; hiveChosen = false;
    paintSwarm('local');
    setHiveLook('skep');
    queens = 0; moves = 0; pollen = 0; moveNext = false; rolled = true; mites = 4; flown = 0;
    if (place !== 0) { place = 0; dressPlace(); }
    shake = 0; heatT = -1; slow = 1; hiveHit = 0;
    // a colony that's been going a while: workers of every age, and a queen of about a year
    reserve = [];
    colId = newId();
    tally = tally0();
    queen = newQueen(1 - 240 - Math.floor(Math.random() * 200));
    setSwarm(base);
    swarm.forEach((b) => { b.w.born = 1 - 10 - Math.floor(Math.random() * 20); });
    putSwarmHome();
  };
  // the menu leads with the colony you're on, and one big button to carry on
  const menuCard = () => {
    const rr = loadRun(), nc = loadWorld().cols.length, going = !!(rr && rr.day > 1);
    $('[data-guide-n]').textContent = String(GUIDE.filter((g) => save.guide.includes(g.key)).length);
    $('[data-world-n]').textContent = nc > 1 ? String(nc) : '';
    menuUps();
    $('[data-start-t]').textContent = going ? 'Carry on' : 'Start day 1';
    $('[data-start-s]').textContent = going ? `Day ${rr!.day}, morning` : 'The meadow first';
    hud.querySelector<HTMLElement>('[data-fresh]')?.toggleAttribute('hidden', !going);
    const card = $('[data-col-card]');
    card.hidden = !going;
    elMenu.classList.toggle('has-run', going);
    if (going) {
      const q = rr!.queen, n = (rr!.bees?.length ?? rr!.base) + 1;
      card.innerHTML = `${photo(GUIDE.find((g) => g.key === 'queen')!)}<div><p class="hg-card-kick">Your colony${nc > 1 ? `, 1 of ${nc}` : ''}</p><h3>Queen ${q?.n ?? 'unknown'}</h3><p>${PLACES[rr!.place ?? 0].short} · day ${rr!.day} · ${plural(n, 'bee')}${rr!.towers.length ? ` · ${plural(rr!.towers.length, 'defence')}` : ''}</p><p class="hg-colcard-kind">${kindLine(rr!)}</p></div>`;
    }
  };
  const menu = () => {
    unpause();
    phase = 'menu';
    freshHive();
    const r0 = loadRun();
    setHiveLook(r0 ? hiveOf(r0) : 'skep'); // the hive you're on, behind the menu
    tod = 0.8;
    panels(elMenu);
    menuCard();
    hud.classList.remove('is-playing');
  };
  // ---- saves ----
  // a slot to delete asks once, in its own row, before it goes
  let savesAsk = 0;
  const savesList = () => {
    const when = (t: number) => (t ? new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '');
    const rows = Array.from({ length: SAVE_SLOTS }, (_, i) => {
      const n = i + 1, on = n === slot, empty = slotEmpty(n);
      const cls = on ? ' class="is-active"' : '';
      if (savesAsk === n) {
        return `<li${cls}><div><b>Delete save ${n}?</b><span>Its colonies, honey, upgrades and field guide all go. You can't get them back.</span></div><div class="hg-save-btns"><button type="button" class="hg-save-del" data-save-yes="${n}">Delete</button><button type="button" data-save-no>Keep</button></div></li>`;
      }
      if (empty) {
        return `<li${cls}><div><b>Save ${n}</b><span>Empty</span></div><div class="hg-save-btns">${on ? '<em>This one</em>' : ''}<button type="button" data-save-new="${n}">New game</button></div></li>`;
      }
      const p = peekSlot(n), r = p.run;
      const line = r ? `Queen ${r.queen?.n ?? 'unknown'} · ${PLACES[r.place ?? 0].short} · day ${r.day}` : 'No colony going';
      const more = [p.cols > 1 ? plural(p.cols, 'colony', 'colonies') : '', p.bestDay ? `best ${plural(p.bestDay, 'day')}` : '', p.at ? `played ${when(p.at)}` : ''].filter(Boolean).join(' · ');
      return `<li${cls}><div><b>Save ${n}</b><span>${line}</span>${more ? `<span>${more}</span>` : ''}</div><div class="hg-save-btns">${on ? '<em>Playing</em>' : `<button type="button" data-save-play="${n}">Play</button>`}<button type="button" class="hg-save-del" data-save-del="${n}" aria-label="Delete save ${n}">Delete</button></div></li>`;
    });
    const list = $('[data-saves-list]');
    list.innerHTML = rows.join('');
    const btn = (sel: string, fn: (n: number) => void) => list.querySelectorAll<HTMLElement>(sel).forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      const k = Object.keys(b.dataset)[0];
      fn(Number(b.dataset[k]));
    }));
    btn('[data-save-play]', (n) => { switchSlot(n); menu(); if (savesFrom === elPause) openSaves(); });
    btn('[data-save-new]', (n) => { switchSlot(n); menu(); startDays(true); });
    btn('[data-save-del]', (n) => { savesAsk = n; savesList(); list.querySelector<HTMLElement>('[data-save-no]')?.focus(); });
    list.querySelector('[data-save-no]')?.addEventListener('click', (e) => { e.stopPropagation(); savesAsk = 0; savesList(); });
    btn('[data-save-yes]', (n) => {
      savesAsk = 0;
      wipeSlot(n);
      // the save you're on, wiped: carry on in the same slot, from nothing
      if (n === slot) {
        // mid-day, from the pause menu: that day's gone with it, so back to the title
        if (paused) { menu(); savesFrom = elMenu; panels(elSaves); }
        switchSlot(n); freshHive(); setHiveLook('skep'); menuCard();
      }
      toast(`Save ${n} deleted`);
      savesList();
    });
  };
  const switchSlot = (n: number) => { useSlot(n); Object.assign(save, load()); };
  // the saves list opens from the title or from the pause menu, and Back goes back there
  let savesFrom: HTMLElement = elMenu;
  const openSaves = (from: HTMLElement = elMenu) => { savesFrom = from; savesAsk = 0; savesList(); panels(elSaves); };
  const savesBack = () => { savesAsk = 0; if (savesFrom === elPause && paused) panels(elPause); else menu(); };
  // ---- the pause menu ----
  // Menu (or Esc) mid-day stops everything and opens the book, the saves and
  // the way out; Carry on (or Esc again) puts the day back as it was
  let paused = false;
  const PAUSE_WHEN: Partial<Record<Phase, string>> = { forage: 'morning', home: 'morning', build: 'midday', defend: 'afternoon' };
  const pause = () => {
    if (paused || !hud.classList.contains('is-playing') || !PAUSE_WHEN[phase]) return;
    paused = true;
    keys.l = keys.r = keys.u = keys.d = false;
    stickOff();
    touch = null;
    mouseAt.on = false;
    $('[data-pause-when]').textContent = `Day ${day}, ${PAUSE_WHEN[phase]}`;
    hud.classList.add('is-paused');
    panels(elPause);
    $<HTMLButtonElement>('[data-resume]').focus({ preventScroll: true });
  };
  const unpause = () => {
    if (!paused) return;
    paused = false;
    hud.classList.remove('is-paused');
    panels(null);
    if (phase === 'build') { elBuild.hidden = false; drawShop(); }
  };
  // ---- days ----
  const morning = () => {
    phase = 'forage';
    clearField();
    // last night's swarm: half the bees, a new place, and no defences yet
    const moved = moveNext;
    if (moveNext) {
      moveNext = false;
      // the old hive carries on without you: the bees who stayed, a daughter
      // queen, and the defences you built. It's on the map to come back to
      const keep = Math.ceil(swarm.length / 2);
      const stay = swarm.slice(keep).map((b) => b.w);
      swarm.length = keep;
      reslot();
      enrol(queen, colId);
      const princess = newQueen(day - 7, queen.id ?? null);
      const home: Run = { ...snapshot(), id: newId(), bees: stay, queen: princess, queens: 0, base: Math.max(4, Math.ceil(base / 2)), mites: Math.round(mites * 0.6) };
      mites *= 0.35;
      enrol(princess, home.id!);
      addColony(home);
      store(save);
      place = moveTo;
      moves++;
      clearTowers();
      reducer = false;
      base = Math.max(4, Math.ceil(base / 2));
      dressPlace();
      if (!save.places.includes(place)) { save.places.push(place); store(save); }
    }
    pollen = 0;
    flown = 0;
    tagPatch = null; tagT = 0; tagNew = '';
    treated = false;
    todayNew.length = 0;
    reducerMesh.visible = reducer;
    hiveHp = HIVE_HP;
    venom = venomCap(); dry = false; venomIdle = 0; // a night's rest fills it
    setSwarm(Math.max(swarm.length, base));
    enrol(queen, colId);
    store(save);
    storeRun(snapshot());
    putSwarmHome();
    growPatches();
    patches.forEach((pt, i) => {
      for (let k = 0; k < pt.watch; k++) {
        const a = (k / pt.watch) * Math.PI * 2;
        makeEnemy('wasp', pt.x + Math.cos(a) * (pt.r + 1.3), pt.z + Math.sin(a) * (pt.r + 1.3), { guard: i, ga: a });
      }
    });
    dance.on = false; dance.beam = -1; dance.read = -1; nextDance = 3.4; drinkK = 0; misread = 0;
    towers.forEach((t) => { t.caught = 0; if (t.fill) t.fill.scale.y = 0.02; });
    Object.assign(today, { down: 0, lost: 0, gathered: 0, honey0: honey, made: 0, spent: 0, stolen: 0, gift: 0, flowers: [], built: 0, cost: 0, came: {}, downPM: 0, inside: 0 });
    nectar = 0; time = 0; wave = 0; wavesDone = 0;
    stageT = forageT(); nextCloud = 14 * (1 + Math.min(1, save.up.farmer));
    tod = 0;
    panels(null);
    hud.classList.add('is-playing');
    toast(moved ? `Day ${day}. A new home: ${PLACES[place].name}` : `Day ${day}. Morning: out for nectar`, true, true);
    found('queen');
    track.on = false; track.fade = 0; boost = 0;
    // a first go: the coach takes them through the morning once the day's title has had its moment
    if (!learned('fly')) startCoach('coach-am', amSteps(), 1.6);
  };
  // nectar into honey: drops pour out of the hive into the honey count, and it counts up as they land
  const HONEY_ROLL = 1.4;
  let honeyFrom = 0, honeyRollT = 0, necPour = 0; // necPour: the morning's nectar, draining out of the pill as the honey counts up
  const pourHoney = (n: number, from: number) => {
    if (n <= 0) return;
    honeyFrom = from;
    honeyRollT = o.reduceMotion ? 0 : HONEY_ROLL;
    if (o.reduceMotion) return;
    const rr = o.root.getBoundingClientRect(), hp = project(0, 1.2, 0), pill = elHoney.parentElement!.getBoundingClientRect();
    const sx = ((hp.x + 1) / 2) * rr.width, sy = ((1 - hp.y) / 2) * rr.height;
    const tx = pill.left - rr.left + 18, ty = pill.top - rr.top + pill.height / 2;
    for (let k = 0; k < Math.min(n, 16); k++) {
      const el = document.createElement('i');
      el.className = 'hg-dot is-n';
      elWorld.appendChild(el);
      const jx = (Math.random() - 0.5) * 70, mx = (sx + tx) / 2 + (Math.random() - 0.5) * 180, my = Math.min(sy, ty) + 40 + Math.random() * 80;
      el.animate([
        { transform: `translate(${sx + jx}px, ${sy}px) scale(1.4)`, opacity: 0 },
        { transform: `translate(${mx}px, ${my}px) scale(1)`, opacity: 1, offset: 0.45 },
        { transform: `translate(${tx}px, ${ty}px) scale(0.6)`, opacity: 1 },
      ], { duration: 800 + Math.random() * 250, delay: 120 + k * 50, easing: 'ease-in', fill: 'both' }).onfinish = () => el.remove();
    }
  };
  // who's coming this afternoon, from midday (so there's time to build for them)
  // until the first wave is in. New ones are marked, and the hornets' first
  // day says what the bees can do about them
  const elFoes = $('[data-foes]');
  let foesT = 0;
  const AFTER: Record<Foe, string> = { wasp: 'After the honey', hornet: 'After your bees', euro: 'After the hive' };
  const showFoes = () => {
    const ks = foesToday();
    const fresh = ks.filter((k) => !save.guide.includes(k));
    const many = (k: Foe) => `${GUIDE.find((g) => g.key === k)!.name}s`;
    elFoes.innerHTML = `<p class="hg-card-kick">${fresh.length ? 'New this afternoon' : 'Coming this afternoon'}</p>
      <ul>${ks.map((k) => `<li${fresh.includes(k) ? ' class="is-new"' : ''}>${photo(GUIDE.find((g) => g.key === k)!)}<div><b>${many(k)}</b><small>${AFTER[k]}</small></div></li>`).join('')}</ul>
      ${bossToday() ? '<p class="hg-foes-note">And a giant hornet with the last wave.</p>' : ''}
      ${day === HORNET_DAY ? `<p class="hg-foes-note is-heat">Your bees can cook a hornet: they ball up round it and shiver. That's the <b>heat ball</b> (${coarse ? 'the button, bottom right' : '<kbd>Space</kbd>'}), and it's ready.</p>` : ''}
      <button type="button" class="hg-dismiss" aria-label="Close">✕</button>`;
    elFoes.querySelector('.hg-dismiss')!.addEventListener('click', (e) => { e.stopPropagation(); hideFoes(); });
    elFoes.hidden = false;
    requestAnimationFrame(() => elFoes.classList.add('is-on'));
    foesT = 0;
  };
  const hideFoes = () => { elFoes.classList.remove('is-on'); foesT = 0; };
  const goHome = (why = 'Midday. Back to the hive') => {
    phase = 'home'; stickOff();
    enemies.forEach((e) => { if (e.alive) { e.alive = false; burst(e.x, FLY, e.z, 6, '#f1c040'); } }); // the patch's wasps go back to their nest
    clouds.forEach((c) => (c.fade = Math.min(c.fade, 0.5)));
    toast(why, false, true);
    store(save);
  };
  const midday = () => {
    phase = 'build';
    putSwarmHome();
    setSwarm(Math.max(swarm.length, base)); // the hive tops the swarm up
    stageT = BUILD_T;
    tod = 0.45;
    panels(null);
    elBuild.hidden = false;
    closeRadial(); peek = null;
    // home: the nectar's made into honey, and that's what defences cost
    today.made = Math.floor(nectar * (trait('topbar') ? 0.9 : 1) + 1e-6); // a top bar's bees spend more on building comb
    today.gathered = Math.max(today.gathered, today.made); // per-frame rounding can slip past the running count
    const before = purse();
    honey += today.made;
    necPour = o.reduceMotion ? 0 : Math.floor(nectar + 1e-6);
    nectar = 0;
    today.gift = day === 1 && moves === 0 ? STARTER : 0;
    allow0 = canSpend();
    drawAllow();
    showFoes();
    nudge();
    pourHoney(today.made + today.gift, before);
    toast(today.made > 0 ? `${today.made} nectar made into honey` : 'No nectar today');
  };
  const afternoon = () => {
    phase = 'defend';
    qEase = 0;
    elBuild.hidden = true;
    elPop.hidden = true;
    closeRadial();
    waves = 2 + day;
    wavesDone = 0;
    finale = -1;
    today.gift = 0;
    hideFoes(); // the first wave of each kind says who they are and what they're after
    tagged.clear();
    if (day === HORNET_DAY) heat = 1;
    // a spray at the hive most afternoons from day 2; the farmer's warning halves that, shutting the bees in stops it
    nextWave = 2; nextPrize = 9; nextBee = 3; nextCloud = day >= 2 && (save.up.farmer === 0 || (save.up.farmer === 1 && day % 2 === 0)) ? 18 : 999;
    nextBoss = bossToday() ? 1 : 999; // a giant with the last wave
    stageT = 0;
    tod = 0.55;
    toast('Afternoon. Here they come', false, true);
    startCoach('coach-pa', paSteps(), 1.2);
  };
  // the mite level, and which way it went overnight
  const miteBar = (was: number) => {
    if (blind()) return '<div class="hg-mites is-blind"><p><b>Mites</b><span>?</span></p><i><s style="width:0"></s></i><small>No way of knowing in a skep. Treating now and then is a guess, but a fair one.</small></div>';
    const m = Math.round(mites), up = m - Math.round(was);
    const say = m >= 50 ? 'Bad. Bees are being born weak and dying young' : m >= 25 ? 'Getting high. They shorten every bee\'s life' : m >= 10 ? 'Some. Keep an eye on them' : 'Hardly any';
    return `<div class="hg-mites${m >= 50 ? ' is-bad' : m >= 25 ? ' is-high' : ''}"><p><b>Mites</b><span>${m}%${up > 0 ? ` (up ${up})` : up < 0 ? ` (down ${-up})` : ''}</span></p><i><s style="width:${Math.max(2, m)}%"></s></i><small>${say}.</small></div>`;
  };
  // the beekeeper's job at night: treat for mites (oxalic acid, in real life) if it's worth it
  const drawTreat = () => {
    const el = $('[data-night-treat]');
    el.hidden = mites < 10 && !treated && !blind();
    if (el.hidden) return;
    const b = el.querySelector<HTMLButtonElement>('button')!;
    b.disabled = treated || save.bank < TREAT_COST;
    b.innerHTML = `<span class="hg-up-name">${treated ? 'Treated tonight' : 'Treat for mites'}</span><span class="hg-up-what">${blind() ? (treated ? 'Done. Somewhere in there, fewer mites' : 'Kills about 80% of them, if there are any') : treated ? `Mites down to ${Math.round(mites)}%` : `Mites at ${Math.round(mites)}%. Kills about 80% of them`}</span><span class="hg-up-cost">${treated ? '' : `<i class="hg-hex"></i>${TREAT_COST}`}</span>`;
  };
  // the day told back, one part at a time, under the same pictures as the menu's three steps
  const MOON = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M29 7a15 15 0 1 0 12 23A13 13 0 0 1 29 7z" fill="#f2efe8" opacity=".85"/><g fill="#f5b942"><circle cx="9" cy="10" r="1.2"/><circle cx="16" cy="5" r=".8"/><circle cx="40" cy="12" r=".9"/></g><path d="M15 46a9 9 0 0 1 18 0z" fill="#e0a24a"/></svg>';
  const listOf = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs[0] ?? '');
  const story = (born: number, died: Worker[], wear: number) => {
    const art = [...elMenu.querySelectorAll('.hg-steps svg')].map((x) => x.outerHTML);
    const b = (n: number, bad = false) => `<b${bad ? ' class="is-bad"' : ''}>${n.toLocaleString('en-GB')}</b>`;
    // morning
    const nec = Math.round(today.gathered), fl = today.flowers.map((f) => f.toLowerCase());
    const morning = nec > 0
      ? `The swarm brought home ${b(nec)} nectar${fl.length ? `, from the ${listOf(fl.length > 3 ? [...fl.slice(0, 3), 'more'] : fl)}` : ''}.`
      : 'No nectar came home this morning.';
    // midday
    const midday = `${today.made > 0 ? `Back at the hive it became ${b(today.made)} honey.` : 'There was no new honey.'} ${today.built ? `You spent ${b(today.cost)} on ${today.built === 1 ? 'a defence' : `${today.built} defences`}.` : 'Nothing new was built.'}`;
    // afternoon: who came, what the swarm did, what got through, and who didn't come home
    const came = Object.entries(today.came).filter(([k]) => k in WHO).sort((x, y) => y[1] - x[1]);
    const total = came.reduce((a, [, n]) => a + n, 0);
    const lostNames = save.fallen.filter((f) => f.day === day && f.how === 'Lost defending the hive').map((f) => f.n);
    let afternoon = total
      ? `${listOf(came.map(([k, n]) => `${b(n)} ${WHO[k as Enemy['kind']][n === 1 ? 0 : 1]}`))} came for the hive. The swarm brought down ${b(today.downPM)}.`
      : 'Nothing came for the hive.';
    if (total) afternoon += today.inside ? ` ${b(today.inside, true)} got in${today.stolen ? ` and took ${b(today.stolen, true)} honey` : ''}.` : ' None got in.';
    if (lostNames.length) afternoon += lostNames.length <= 3 ? ` <em>${listOf(lostNames)}</em> died holding the line.` : ` ${b(lostNames.length, true)} bees died holding the line, <em>${listOf(lostNames.slice(0, 2))}</em> among them.`;
    // night
    const banked = today.made - today.spent;
    let nightLine = `${cleanName(keeper.name) ? `<em>${who()}</em> shut the hive up for the night. ` : ''}Queen ${queen.n} laid: ${b(1 + born)} more ${1 + born === 1 ? 'bee' : 'bees'} in the morning${born ? ', raised on the pollen' : ''}.`;
    if (died.length) nightLine += died.length === 1 ? ` <em>${died[0].n}</em> died of old age, at ${plural(day - died[0].born, 'day')}.` : ` ${b(died.length)} bees died of old age.`;
    if (banked > 0) nightLine += ` ${b(banked)} honey went in the bank.`;
    if (wear >= 1.4) nightLine += " A long morning's flying wore their wings.";
    const beats: [string, string, string][] = [['Morning', art[0] ?? '', morning], ['Midday', art[1] ?? '', midday], ['Afternoon', art[2] ?? '', afternoon], ['Night', MOON, nightLine]];
    return `<ol class="hg-story">${beats.map(([when, pic, text], i) => `<li style="--i:${i}"><span class="hg-story-hex">${pic}</span><div><span class="hg-story-when">${when}</span><p>${text}</p></div></li>`).join('')}</ol>`;
  };
  // the day in three numbers, big, in cells of comb: what it made, what it stopped, who's up tomorrow
  const nightStats = (born: number) => {
    const came = Object.values(today.came).reduce((a, n) => a + n, 0), banked = today.made - today.spent;
    const tomorrow = Math.max(swarm.length, base) + 1;
    const cell = (n: number, label: string, sub: string, tone = '') => `<div class="hg-nstat${tone}"><span class="hg-nstat-hex"><b data-to="${n}">0</b></span><span class="hg-nstat-l">${label}</span><small>${sub || '&nbsp;'}</small></div>`;
    return cell(today.made, 'Honey made', banked > 0 ? `${banked} banked` : '')
      + cell(today.downPM, 'Brought down', !came ? 'Quiet day' : today.inside ? `${today.inside} got in` : 'None got in', came && !today.inside ? ' is-clean' : today.inside ? ' is-hurt' : '')
      + cell(tomorrow, 'Bees tomorrow', `${1 + born} new`);
  };
  const night = () => {
    phase = 'night';
    clearField();
    save.bank += honey - today.honey0;
    save.bestDay = Math.max(save.bestDay, day);
    save.best = Math.max(save.best, honey);
    // pollen feeds the young: a new bee for every 3
    // (and in a top bar hive, where the bees build their own comb, one more)
    const born = Math.floor(pollen / 3) + (trait('topbar') ? 1 : 0);
    base += 1 + born;
    pollen = 0;
    queen.raised += 1 + born;
    // the ones who made it through the afternoon, and the ones whose summer is over
    // flying wears their wings out, and mites (and the virus they carry) shorten every life a bit
    const wear = flown / WEAR_DAY, miteWear = mites / 100;
    swarm.forEach((b) => { b.w.held++; b.w.worn = (b.w.worn ?? 0) + wear + miteWear; });
    const old = swarm.filter((b) => day - b.w.born + (b.w.worn ?? 0) >= b.w.life);
    old.forEach((b) => remember(b.w, mites >= 40 ? 'Mites and worn wings' : (b.w.worn ?? 0) >= 4 ? 'Worn out with flying' : 'Old age'));
    const mites0 = mites;
    const miteK = breed === 'buckfast' ? 0.75 : 1; // Buckfast: bred to fight off disease
    mites = Math.min(100, mites * (1 + 0.16 * (1 - 0.3 * save.up.floor) * miteK) + 1.2 * miteK);
    if (mites >= 15) found('varroa');
    if (old.length) { swarm = swarm.filter((b) => !old.includes(b)); reslot(); }
    const dayStats = { honey: honey - today.honey0 + today.spent, down: today.down, lost: today.lost, raised: 1 + born, days: 1 };
    Object.entries(dayStats).forEach(([k, v]) => { save.stats[k as keyof Stats] += v; });
    addTally(dayStats);
    today.honey0 = honey; // it's in the bank now
    store(save);
    $('[data-night-title]').innerHTML = `Day ${day} held<span class="dot">.</span>`;
    $('[data-spend-intro]').innerHTML = `You're ${cleanName(keeper.name) ? `${who()}, the beekeeper` : 'the beekeeper'}. Banked honey pays for the hive's upkeep, and upgrades that last between runs.`;
    if (o.beatDays && day === o.beatDays + 1) toast(`Beaten: they held it for ${plural(o.beatDays, 'day')}`, true, true);
    $('[data-night-stats]').innerHTML = nightStats(born);
    $('[data-night-tally]').innerHTML = story(born, old.map((b) => b.w), wear);
    $('[data-night-mites]').innerHTML = miteBar(mites0);
    $('[data-night-more]').textContent = '';
    // a crowded hive raises a new queen, and then it's down to the dice
    const crowded = Math.max(swarm.length, base) + 1 >= CROWD;
    elRoll.hidden = !crowded;
    elRollMap.hidden = true;
    rolled = !crowded;
    elRollGo.disabled = !crowded;
    if (crowded) {
      elDie.classList.remove('is-landed', 'is-rolling');
      setDie(6);
      elRollText.textContent = "The hive's crowded, so the workers have raised a new queen.";
      $('[data-roll-key]').textContent = blind()
        ? '1 or 2: she stays, as a spare queen. 3 to 5: a skep swarms easily, and you pick a new home next door. 6: high winds blow the swarm somewhere far.'
        : '1 to 3: she stays, as a spare queen. 4 or 5: the hive swarms and you pick a new home next door. 6: high winds blow the swarm somewhere far.';
      found('swarm');
    }
    drawUps($('[data-night-ups]'));
    nectar = 0;
    day++;
    tod = 1.4;
    panels(elNight);
    showStep('tally');
    hud.classList.remove('is-playing');
  };
  // the night, one thing at a time: the tally, the dice if there's a new
  // queen, what went in the guide today, then what to spend honey on
  let step = 'tally';
  const nightSteps = () => ['tally', ...(elRoll.hidden ? [] : ['roll']), ...(todayNew.length ? ['finds'] : []), 'spend', ...(moveNext ? ['flight'] : [])];
  const drawDots = () => {
    const st = nightSteps(), i = st.indexOf(step);
    $('[data-night-dots]').innerHTML = st.map((_, n) => `<li${n === i ? ' class="is-on"' : n < i ? ' class="is-done"' : ''}></li>`).join('');
    // with other colonies, the night ends at the board, to pick where to go
    $('[data-morning-t]').textContent = i < st.length - 1 ? 'Next' : !moveNext && loadWorld().cols.some((c) => c.id !== colId) ? 'To the apiary' : 'Next morning';
    elMorningBtn.disabled = step === 'roll' && !rolled;
  };
  const showStep = (name: string) => {
    step = name;
    // the roll keeps its hidden flag (it says whether there's a queen to roll for), so it's shown by display
    elNight.querySelectorAll<HTMLElement>('[data-step]').forEach((s) => { if (s === elRoll) s.style.display = name === 'roll' ? '' : 'none'; else s.hidden = s.dataset.step !== name; });
    $('[data-night-kick]').hidden = name !== 'tally';
    elNight.classList.toggle('is-tally', name === 'tally');
    const title: Record<string, string> = { tally: `Day ${day - 1} held`, roll: 'A new queen', finds: 'Found today', spend: 'Spend honey', flight: save.places.includes(moveTo) ? 'Off they go' : 'Somewhere new' };
    $('[data-night-title]').innerHTML = `${title[name]}<span class="dot">.</span>`;
    if (name === 'finds') renderNew();
    if (name === 'spend') { drawUps($('[data-night-ups]')); drawTreat(); }
    if (name === 'flight') {
      // the swarm flies to its new home, and the fog lifts off it if it's new
      const fresh = !save.places.includes(moveTo), wind = moveTo === FAR[place] && !NEAR[place].includes(moveTo);
      const fm = $('[data-flightmap]');
      fm.innerHTML = mapSVG({ fly: [place, moveTo], wind });
      const msvg = fm.querySelector<SVGSVGElement>('svg');
      msvg?.setCurrentTime?.(0);
      if (msvg && !o.reduceMotion) {
        const end = msvg.dataset.frame!.split(' ').map(Number), start = mapFrame([place]);
        // start close on the old hive (same shape as the end frame), then pull back as the swarm goes
        const sw = Math.min(end[2], start[2] * 1.1), sh = sw * (end[3] / end[2]);
        const from = [MAP_AT[place][0] - sw / 2, MAP_AT[place][1] - sh / 2 + 6, sw, sh];
        const t0 = performance.now();
        const step = (now: number) => {
          const k = Math.min(1, Math.max(0, (now - t0 - 250) / 1700)), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
          msvg.setAttribute('viewBox', from.map((v, i) => v + (end[i] - v) * e).join(' '));
          if (k < 1 && msvg.isConnected) requestAnimationFrame(step);
        };
        msvg.setAttribute('viewBox', from.join(' '));
        requestAnimationFrame(step);
      }
      $('[data-flight-text]').innerHTML = `The swarm ${wind ? 'comes down, a long way from home,' : 'settles'} in <b>${PLACES[moveTo].name}</b>.${fresh ? ' Nobody from the colony has been here before.' : ''} A daughter queen keeps the old hive in ${PLACES[place].name}.`;
    }
    if (name === 'tally') {
      // count up, so the day's work lands
      const els = [...elNight.querySelectorAll<HTMLElement>('[data-to]')];
      const t0 = performance.now();
      const tick = (now: number) => {
        const k = o.reduceMotion ? 1 : Math.min(1, (now - t0) / 800), e = 1 - Math.pow(1 - k, 3);
        els.forEach((x) => (x.textContent = Math.round(Number(x.dataset.to) * e).toLocaleString('en-GB')));
        if (k < 1 && phase === 'night') requestAnimationFrame(tick);
      };
      tick(t0);
      setTimeout(() => tick(t0 + 9999), 1200); // in case frames stall
    }
    drawDots();
    elMorningBtn.focus({ preventScroll: true });
  };
  const nightNext = () => {
    const st = nightSteps(), i = st.indexOf(step);
    if (step === 'roll' && !rolled) return;
    if (i >= st.length - 1) endNight();
    else showStep(st[i + 1]);
  };
  // The night's over. With other colonies, they have their day now, and the
  // keeper picks where to go tomorrow from the board. A swarm takes the keeper
  // with it, so that one goes straight on to its new home
  const endNight = () => {
    if (!loadWorld().cols.some((c) => c.id !== colId)) { morning(); return; }
    awayDays();
    if (moveNext) { morning(); return; }
    storeRun(snapshot());
    menu();
    openBook('map', elMenu);
  };
  const gameOver = () => {
    if (phase !== 'defend' && phase !== 'forage') return;
    phase = 'over';
    slow = 0.25;
    burst(0, 1, 0, 50, '#f0b02a', 4);
    save.best = Math.max(save.best, honey);
    addTally({ honey: Math.max(0, honey - today.honey0 + today.spent), down: today.down, lost: today.lost });
    save.bank += honey - today.honey0;
    today.honey0 = honey;
    save.stats.down += today.down; save.stats.lost += today.lost;
    endReign(`The ${lastFoe} took the hive`);
    store(save);
    hud.classList.remove('is-playing');
    setTimeout(() => {
      if (!active) return;
      $('[data-over-title]').innerHTML = `The ${lastFoe} got in<span class="dot">.</span>`;
      $('[data-over-score]').innerHTML = `<span>Day <b>${day}</b></span><span><b>${honey}</b> honey</span><span>Most days held <b>${save.bestDay}</b></span>`;
      $('[data-again]').textContent = `Try day ${day} again`;
      $('[data-fresh2]').hidden = false;
      $('[data-world-over]').hidden = loadWorld().cols.length < 2;
      drawUps($('[data-ups]'));
      panels(elOver);
      $('[data-wrap-open]').hidden = daysHeld() < 1;
      if (daysHeld() >= 1) openWrap();
    }, 900);
  };
  const again = () => {
    const r = loadRun();
    // trying the day again: the queen and the bees lost in it never happened
    if (r) {
      if (r.queen && save.reigns[0]?.n === r.queen.n) save.reigns.shift();
      const l = save.line.find((x) => x.id === r.queen?.id);
      if (l) delete l.end;
      save.line = save.line.filter((x) => !(x.col === r.id && x.day === r.day && x.id !== r.queen?.id));
      save.fallen = save.fallen.filter((f) => !(f.day === r.day && f.how === 'Lost defending the hive'));
      store(save);
    }
    freshHive();
    if (r) restore(r);
    morning();
  };
  // a new colony gets its bees, hive and beekeeper picked first
  const startDays = (fresh: boolean, keep = false) => {
    if (fresh || !loadRun()) { openSetup((c) => beginDays(fresh, keep, c)); return; }
    beginDays(false, false, null);
  };
  const beginDays = (fresh: boolean, keep: boolean, c: Choice | null) => {
    // off to a hive: last night's news from the others has been read
    const w0 = loadWorld();
    if (w0.away) { delete w0.away; storeWorld(w0); }
    freshHive();
    const founded = () => {
      if (!c) return;
      breed = c.breed; hiveKind = c.hive; keeper = { ...c.keeper }; hiveChosen = true;
      paintSwarm(breed);
      setHiveLook(hiveKind);
      if (breed === 'carnica') { setSwarm(base + 2); reslot(); putSwarmHome(); } // Carniolans build up fast
    };
    if (fresh && keep) {
      // the old colony carries on without you; this one starts on its own
      const w = loadWorld();
      w.active = '';
      storeWorld(w);
      founded();
      morning();
      return;
    }
    if (fresh) {
      const old = loadRun();
      const l = save.line.find((x) => x.id === old?.queen?.id);
      if (l && !l.end) { l.end = 'Her hive was given up'; store(save); }
    }
    const r = fresh ? null : loadRun();
    if (r) restore(r);
    else { storeRun(null); founded(); }
    morning();
  };
  // ---------------- a new colony: bees, hive, beekeeper ----------------
  type Choice = { breed: Breed; hive: HiveKind; keeper: Keeper };
  const choice: Choice = { breed: 'amm', hive: 'national', keeper: { ...KEEPER0 } };
  let setupStep = 0, setupGo: ((c: Choice) => void) | null = null, setupFrom: HTMLElement | null = null, setupHive: HiveKind = 'skep';
  const beeArt = (b: Breed) => { const B = BREEDS[b]; return `<svg viewBox="0 0 48 48" aria-hidden="true"><g transform="translate(23 26) rotate(-18) scale(2.5)"><ellipse cx="-1.2" cy="-4.4" rx="3.4" ry="2" fill="#f2efe8" opacity=".7"/><ellipse cx="1.8" cy="-4" rx="2.6" ry="1.6" fill="#f2efe8" opacity=".5"/><ellipse rx="5.2" ry="3.3" fill="${B.col}"/><path d="M-1.6-3.2v6.4M1.4-3.2v6.4" stroke="${B.band}" stroke-width="1.3"/><circle cx="5.6" cy="0" r="2.1" fill="${B.band}"/><path d="M-5.2 0l-1.6 .3" stroke="${B.band}" stroke-width=".8"/></g></svg>`; };
  const HIVE_ART: Record<HiveKind, string> = {
    national: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M12 44v-5M36 44v-5" stroke="#4b3320" stroke-width="2.4"/><rect x="10" y="36" width="28" height="3" fill="#4b3320"/><rect x="11" y="22" width="26" height="14" fill="#b5793f"/><rect x="11" y="13" width="26" height="9" fill="#c58a4c"/><rect x="9" y="9" width="30" height="4.5" rx="1" fill="#8f949a"/><rect x="18" y="33" width="12" height="1.8" fill="#120a05"/></svg>',
    wbc: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M13 45v-5M35 45v-5" stroke="#4b3320" stroke-width="2.4"/><g fill="#ecebe4"><path d="M10 40h28l-2-8H12z"/><path d="M11 32h26l-2-8H13z"/><path d="M12 24h24l-2-7H14z"/><path d="M9 17L24 6l15 11z"/><rect x="23" y="3" width="2" height="4"/></g><rect x="19" y="37.5" width="10" height="1.8" fill="#120a05"/></svg>',
    topbar: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 44l2-12M40 44l-2-12" stroke="#4b3320" stroke-width="2.4"/><path d="M5 22h38l-4 11H9z" fill="#a8743f"/><path d="M3 22L24 13l21 9z" fill="#6f7b5a"/><g fill="#120a05"><circle cx="18" cy="27" r="1.3"/><circle cx="24" cy="27" r="1.3"/><circle cx="30" cy="27" r="1.3"/></g></svg>',
    skep: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 40c0-16 7-28 16-28s16 12 16 28z" fill="#c79a52"/><g fill="none" stroke="#9c7536" stroke-width="1.3"><path d="M9 35h30M10.5 30h27M12.5 25h23M15.5 20h17M19.5 15.5h9"/></g><circle cx="24" cy="11" r="2.6" fill="#c79a52"/><rect x="5" y="40" width="38" height="3" rx="1" fill="#5a3c22"/><path d="M20 40a4 4 0 0 1 8 0z" fill="#120a05"/></svg>',
  };
  const SAY: Record<string, string[]> = {
    hair: ["Very nice. It's under the hat.", 'Bold. Nobody will see it.', 'Suits you. Well, the hat does.'],
    face: ["Lovely face. It's behind the veil.", 'The bees will never know.', 'Great. Keep the veil on.'],
    suit: ['Bees go for dark colours. So: white.', 'A brave shade of white.', 'Practically a different suit.'],
    rand: ['A whole new you. Same suit.', 'Transformed. Somehow exactly the same.', 'Completely different, honestly.'],
    name: ['Lovely name. The bees will call you "the big one".', "It's going on the hive. In very small letters.", 'The bees will never use it. Lovely, though.'],
  };
  let sayN = 0;
  const say = (k: string) => {
    const fig = hud.querySelector<HTMLElement>('[data-kp-fig]');
    if (!fig) return;
    fig.querySelector('figcaption')!.textContent = SAY[k][sayN++ % SAY[k].length];
    // it "updates", the way a character creator does. Nothing changes
    fig.classList.remove('is-redo');
    void fig.offsetWidth;
    fig.classList.add('is-redo');
  };
  const keeperRows = () => KEEPER_ROWS.map((r) => `<div class="hg-kp-row"><span class="hg-kp-label">${r.label}</span>
      <button type="button" data-kp="${r.key}" data-d="-1" aria-label="Previous ${r.label.toLowerCase()}">‹</button>
      <output data-kp-out="${r.key}"><b>${r.opts[choice.keeper[r.key] % r.opts.length]}</b><small>${r.under}</small></output>
      <button type="button" data-kp="${r.key}" data-d="1" aria-label="Next ${r.label.toLowerCase()}">›</button></div>`).join('');
  const SETUP = [
    { kick: 'New colony · 1 of 3', title: 'Your bees', sub: 'Each kind is good at one thing.' },
    { kick: 'New colony · 2 of 3', title: 'Your hive', sub: 'Each one is better at something and worse at something else. They all keep the rain off.' },
    { kick: 'New colony · 3 of 3', title: 'The beekeeper', sub: 'Make them your own.' },
  ];
  const drawSetup = () => {
    const st = SETUP[setupStep];
    elSetup.querySelectorAll('[data-setup-dots] li').forEach((li, i) => { li.className = i === setupStep ? 'is-on' : i < setupStep ? 'is-done' : ''; });
    $('[data-setup-kick]').textContent = st.kick;
    $('[data-setup-title]').innerHTML = `${st.title}<span class="dot">.</span>`;
    $('[data-setup-sub]').textContent = st.sub;
    $('[data-setup-next]').textContent = setupStep === 2 ? 'Start day 1' : 'Next';
    const body = $('[data-setup-body]');
    if (setupStep === 0) {
      body.innerHTML = `<div class="hg-picks" role="radiogroup" aria-label="Your bees">${BREED_PICKS.map((k, i) => { const B = BREEDS[k]; return `<button type="button" role="radio" aria-checked="${choice.breed === k}" data-pick="${k}"${coarse ? '' : ` aria-keyshortcuts="${i + 1}"`}>${beeArt(k)}<span class="hg-pick-text"><b>${B.name}</b><small>${B.latin}</small><span class="hg-pick-trait">${B.trait}</span><span class="hg-pick-fact">${B.fact}</span></span></button>`; }).join('')}</div>`;
    } else if (setupStep === 1) {
      body.innerHTML = `<div class="hg-picks" role="radiogroup" aria-label="Your hive">${HIVE_PICKS.map((k, i) => {
        const H = HIVES[k], locked = hiveLocked(k), short = H.cost - save.bank;
        const lock = !locked ? '' : short > 0
          ? `<span class="hg-pick-lock">Unlock with ${H.cost} banked honey. ${short} more to go</span>`
          : `<span class="hg-pick-lock is-can"><i class="hg-hex"></i>${coarse ? 'Tap' : 'Click'} to unlock for ${H.cost} banked honey</span>`;
        return `<button type="button" role="radio" aria-checked="${choice.hive === k}" data-pick="${k}"${locked ? ' aria-disabled="true" class="is-locked"' : ''}${coarse ? '' : ` aria-keyshortcuts="${i + 1}"`}>${HIVE_ART[k]}<span class="hg-pick-text"><b>${H.name}</b><span class="hg-pick-fact">${H.fact}</span><span class="hg-pick-up">+ ${H.up}</span><span class="hg-pick-down">− ${H.down}</span>${lock}</span></button>`;
      }).join('')}</div>`;
    } else {
      body.innerHTML = `<div class="hg-keeper">
        <figure class="hg-kp-fig" data-kp-fig><span class="hg-kp-tag">Preview</span>${KEEPER_ART}<figcaption>You look great. Nobody will ever know.</figcaption></figure>
        <div class="hg-kp-rows">
          <label class="hg-kp-row hg-kp-name"><span class="hg-kp-label">Name</span><input type="text" maxlength="${NAME_MAX}" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" placeholder="Your name" value="${escHTML(cleanName(choice.keeper.name))}" data-kp-name></label>
          ${keeperRows()}
          <label class="hg-kp-row hg-kp-slide"><span class="hg-kp-label">Good looks</span><input type="range" min="0" max="100" value="${choice.keeper.looks}" data-kp-looks><output data-kp-looks-n>${choice.keeper.looks}</output></label>
          <button type="button" class="hg-kp-rand" data-kp-rand>Randomise</button>
        </div>
      </div>`;
      const nameIn = body.querySelector<HTMLInputElement>('[data-kp-name]')!;
      nameIn.addEventListener('input', () => { choice.keeper.name = nameIn.value.slice(0, NAME_MAX); });
      nameIn.addEventListener('change', () => { choice.keeper.name = cleanName(nameIn.value); nameIn.value = choice.keeper.name; if (choice.keeper.name) say('name'); });
      nameIn.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); nameIn.blur(); } });
      const range = body.querySelector<HTMLInputElement>('[data-kp-looks]')!;
      range.addEventListener('input', () => {
        choice.keeper.looks = Number(range.value);
        body.querySelector('[data-kp-looks-n]')!.textContent = range.value;
        const fig = hud.querySelector<HTMLElement>('[data-kp-fig]')!;
        fig.querySelector('figcaption')!.textContent = 'You look great. Nobody will ever know.';
        fig.classList.remove('is-redo'); void fig.offsetWidth; fig.classList.add('is-redo');
      });
    }
  };
  const setPick = (k: string) => {
    if (setupStep === 0 && k in BREEDS) choice.breed = k as Breed;
    else if (setupStep === 1 && k in HIVES) { if (hiveLocked(k as HiveKind)) return; choice.hive = k as HiveKind; setHiveLook(choice.hive); }
    else return;
    elSetup.querySelectorAll<HTMLElement>('[data-pick]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.pick === k)));
  };
  const turnKeeper = (key: Exclude<keyof Keeper, 'looks' | 'name'>, d: number) => {
    const row = KEEPER_ROWS.find((r) => r.key === key)!;
    choice.keeper[key] = (choice.keeper[key] + d + row.opts.length) % row.opts.length;
    hud.querySelector(`[data-kp-out="${key}"] b`)!.textContent = row.opts[choice.keeper[key]];
    say(key);
  };
  const openSetup = (go: (c: Choice) => void) => {
    setupGo = go;
    setupFrom = [elMenu, elOver].find((p) => !p.hidden) ?? elMenu;
    setupHive = hiveShown || 'skep';
    // last time's picks to start from, if there were any
    const last = loadRun();
    if (last?.breed && last.breed !== 'local') { choice.breed = last.breed; choice.hive = hiveOf(last); choice.keeper = { ...KEEPER0, ...(last.keeper || {}) }; }
    if (hiveLocked(choice.hive)) choice.hive = 'national';
    setupStep = 0;
    panels(elSetup);
    drawSetup();
  };
  const setupBack = () => {
    if (setupStep > 0) { setupStep--; drawSetup(); return; }
    setHiveLook(setupHive);
    panels(setupFrom ?? elMenu);
  };
  const setupNext = () => {
    if (setupStep < 2) { setupStep++; if (setupStep === 1) setHiveLook(choice.hive); drawSetup(); return; }
    elSetup.hidden = true;
    choice.keeper.name = cleanName(choice.keeper.name);
    setupGo?.({ ...choice, keeper: { ...choice.keeper } });
  };
  elSetup.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const b = t.closest<HTMLElement>('button');
    if (!b) return;
    e.stopPropagation();
    if (b.matches('[data-setup-next]')) setupNext();
    else if (b.matches('[data-setup-back]')) setupBack();
    else if (b.dataset.pick && b.classList.contains('is-locked')) {
      // a locked hive you can afford: the card says the price, and a click buys it
      const k = b.dataset.pick as HiveKind;
      if (unlockHive(k)) { choice.hive = k; setHiveLook(k); drawSetup(); menuUps(); }
      else toast(`${HIVES[k].cost - save.bank} more banked honey for the ${HIVES[k].name}`);
    } else if (b.dataset.pick) setPick(b.dataset.pick);
    else if (b.dataset.kp) turnKeeper(b.dataset.kp as Exclude<keyof Keeper, 'looks' | 'name'>, Number(b.dataset.d));
    else if (b.matches('[data-kp-rand]')) {
      KEEPER_ROWS.forEach((r) => { choice.keeper[r.key] = Math.floor(Math.random() * r.opts.length); hud.querySelector(`[data-kp-out="${r.key}"] b`)!.textContent = r.opts[choice.keeper[r.key]]; });
      choice.keeper.looks = Math.floor(Math.random() * 101);
      choice.keeper.name = KEEPER_NAMES[Math.floor(Math.random() * KEEPER_NAMES.length)];
      hud.querySelector<HTMLInputElement>('[data-kp-name]')!.value = choice.keeper.name;
      hud.querySelector<HTMLInputElement>('[data-kp-looks]')!.value = String(choice.keeper.looks);
      hud.querySelector('[data-kp-looks-n]')!.textContent = String(choice.keeper.looks);
      say('rand');
    }
  });
  // keys: 1 to 4 pick, arrows move between them, Enter goes on, Esc goes back
  const setupKey = (e: KeyboardEvent) => {
    const k = e.code, onCtl = (e.target as HTMLElement).closest?.('button, input');
    if (k === 'Enter' && !onCtl) { e.preventDefault(); setupNext(); }
    else if (k === 'Escape') { e.preventDefault(); setupBack(); }
    else if (setupStep < 2 && /^(Digit|Numpad)[1-4]$/.test(k)) { e.preventDefault(); setPick((setupStep ? HIVE_PICKS : BREED_PICKS)[Number(k.slice(-1)) - 1]); }
    else if (setupStep < 2 && (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown')) {
      e.preventDefault();
      const list: string[] = setupStep ? HIVE_PICKS : BREED_PICKS, cur = setupStep ? choice.hive : choice.breed;
      const d = k === 'ArrowLeft' || k === 'ArrowUp' ? -1 : 1;
      const open = list.filter((x) => !(setupStep === 1 && hiveLocked(x as HiveKind)));
      setPick(open[(open.indexOf(cur) + d + open.length) % open.length]);
      elSetup.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
    }
  };
  const heatBall = () => {
    if (!heatOn() || heat < 1) return;
    heat = 0;
    heatT = 0;
    shake = 0.5;
    for (const e of enemies) {
      if (!e.alive || (e.x - P.x) ** 2 + (e.z - P.z) ** 2 > 12 * 12) continue;
      e.hp -= e.kind === 'giant' ? e.hpMax * 0.5 : e.kind === 'prize' ? e.hpMax * 0.6 : 999;
      e.hit = 0.2;
      if (e.hp <= 0) kill(e);
    }
    for (const c of clouds) c.fade = Math.min(c.fade, 0.3); // and it burns off the spray
    toast('46°C. Hornets can\'t take it.', false, true);
    found('heat');
  };
  // where spray will settle, marked on the ground from the start: a red hazard ring, dashed and hatched
  const markTex = (() => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 256;
    const g = cv.getContext('2d')!;
    g.save();
    g.beginPath(); g.arc(128, 128, 112, 0, Math.PI * 2); g.clip();
    g.strokeStyle = 'rgba(255, 90, 60, 0.35)'; g.lineWidth = 7;
    for (let k = -256; k < 512; k += 26) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 256, 256); g.stroke(); }
    g.restore();
    g.strokeStyle = '#ff5a3c'; g.lineWidth = 12; g.setLineDash([26, 16]);
    g.beginPath(); g.arc(128, 128, 118, 0, Math.PI * 2); g.stroke();
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const markGeo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const spray = (x: number, z: number, tx: number, tz: number, hold: number) => {
    const mark = new THREE.Mesh(markGeo, new THREE.MeshBasicMaterial({ map: markTex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false }));
    const tag = document.createElement('span');
    tag.className = 'hg-sprtag';
    tag.textContent = 'Spray';
    elWorld.appendChild(tag);
    // at the hive it settles on the swarm's half circle and walls off that stretch of it
    const wall = phase === 'defend';
    const c: Cloud = { x, z, tx, tz, r: 1.3 + Math.random() * 0.4, hold, sprites: [], tick: 0, fade: 1, mark, tag, warned: false, wall, ang: Math.atan2(tx, -tz), half: 0, side: 0 };
    c.half = Math.asin(Math.min(1, c.r / Math.hypot(tx, tz))) + 0.1;
    mark.position.set(tx, 0.06, tz);
    mark.scale.setScalar(c.r);
    scene.add(mark);
    for (let i = 0; i < 8; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, color: '#a7b88a', transparent: true, opacity: 0.5, depthWrite: false }));
      s.userData.o = { x: (Math.random() - 0.5) * c.r * 1.4, y: Math.random() * 0.8, z: (Math.random() - 0.5) * c.r * 1.4, s: c.r * (1.2 + Math.random()), p: Math.random() * 6 };
      scene.add(s);
      c.sprites.push(s);
    }
    clouds.push(c);
  };

  // ---------------- building ----------------
  const ray = new THREE.Raycaster();
  const flyPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -FLY);
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const ndc = new THREE.Vector2();
  const onPlane = (cx: number, cy: number, plane: THREE.Plane) => {
    const r = o.root.getBoundingClientRect();
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.ray.intersectPlane(plane, v3) ? v3 : null;
  };
  // what's in the pot (the bank and today's honey), and how much of it the hive will spend today
  const purse = () => save.bank + honey - today.honey0;
  const canSpend = () => today.gift + Math.max(0, Math.min(purse(), today.made + FROM_BANK - today.spent));
  // the beekeeper's starter goes first
  const spend = (cost: number) => {
    const allow = canSpend();
    today.built++; today.cost += cost; const g = Math.min(today.gift, cost); today.gift -= g; honey -= cost - g; today.spent += cost - g; drawAllow();
    spendFx(cost);
    // the shop's "to spend" number ticks down too
    const n = hud.querySelector('[data-allow-n]');
    if (n) rollNum(n, allow, canSpend());
  };
  function drawAllow() {
    const el = hud.querySelector('[data-allow]');
    if (!el) return;
    const n = canSpend();
    $('[data-allow-n]').textContent = String(n);
    el.innerHTML = today.gift > 0
      ? (n === today.gift ? `to spend, from ${who()} to get you started` : `to spend, ${today.gift} of it from ${who()}`)
      : n > 0 ? 'to spend today' : 'to spend. Bring nectar home in the morning to make honey';
    drawShop();
  }
  // what a defence does at a level, as numbers you can compare
  const towerStats = (k: TowerKind, l: number): [string, number, string][] => k === 'guard'
    ? [['Stings a second', Math.round(((1 + l) * (1 + 0.35 * (l - 1))) / 0.7 * 10) / 10, ''], ['Reach', Math.round((5 + l * 1.2) * 10) / 10, 'm']]
    : k === 'patch' ? [['Width', Math.round((1.4 + (l - 1) * 0.5) * 20) / 10, 'm']]
      : [['Holds', 3 + (l - 1) * 2, '']];
  const pipsOf = (l: number, max: number) => `<span class="hg-lvl" aria-label="Level ${l} of ${max}">${Array.from({ length: max }, (_, i) => `<i${i < l ? ' class="on"' : ''}></i>`).join('')}</span>`;
  // how far a defence reaches at a level, for the ring drawn round it
  const reachR = (k: TowerKind, l: number) => (k === 'guard' ? 5 + l * 1.2 : k === 'patch' ? 1.4 + (l - 1) * 0.5 : 0.9);
  // the card beside a built ring: what it does now, and what an upgrade gets
  // (an empty ring opens the build menu round it instead)
  const openSlot = (slot: number) => {
    const t = towers.find((x) => x.slot === slot);
    if (!t) { openRadial(slot); return; }
    closeRadial();
    const s = SLOTS[slot];
    const n = canSpend();
    const opts: { kind: TowerKind; cost: number; act: () => void }[] = [];
    let body = '';
    if (!t) {
      (Object.keys(TOWERS) as TowerKind[]).forEach((k) => opts.push({ kind: k, cost: TOWERS[k].cost[0], act: () => placeTower(slot, k, 1) }));
      body = `<div class="hg-pop-head"><p class="hg-pop-title">Build here</p></div>
        <div class="hg-pop-opts">${opts.map((x, i) => { const short = x.cost - n; return `<button type="button" class="hg-pop-opt" data-i="${i}" ${short > 0 ? 'disabled' : ''}>${iconOf(x.kind)}<span class="hg-up-name">${TOWERS[x.kind].name}</span><span class="hg-up-what">${TOWERS[x.kind].what}</span><span class="hg-up-cost">${short > 0 ? `<em>${short} short</em>` : ''}<i class="hg-hex"></i>${x.cost}</span></button>`; }).join('')}</div>`;
    } else {
      const def = TOWERS[t.kind], max = def.cost.length, next = t.lvl + 1;
      const now = towerStats(t.kind, t.lvl), then = t.lvl < max ? towerStats(t.kind, next) : null;
      if (then) opts.push({ kind: t.kind, cost: def.cost[t.lvl], act: () => placeTower(slot, t.kind, next) });
      const short = then ? def.cost[t.lvl] - n : 0;
      body = `<div class="hg-pop-head">${iconOf(t.kind)}<div><p class="hg-pop-title">${def.name}</p>${pipsOf(t.lvl, max)}</div></div>
        <dl class="hg-pop-stats">${now.map(([label, v, unit], i) => `<div><dt>${label}</dt><dd>${then ? `<span>${v}${unit}</span><i aria-label="to">→</i><b>${then[i][1]}${unit}</b>` : `<b>${v}${unit}</b>`}</dd></div>`).join('')}</dl>
        ${then
          ? `<button type="button" class="hg-pop-buy" data-i="0" ${short > 0 ? 'disabled' : ''}><span>${short > 0 ? `${short} more honey for level ${next}` : `Upgrade to level ${next}`}</span><span class="hg-up-cost"><i class="hg-hex"></i>${def.cost[t.lvl]}</span></button>`
          : '<p class="hg-pop-max">Fully upgraded</p>'}`;
    }
    elPop.innerHTML = `${body}<button type="button" class="hg-dismiss" aria-label="Close">✕</button>`;
    reachOf = { slot, r: reachR(t.kind, Math.min(t.lvl + 1, TOWERS[t.kind].cost.length)) };
    elPop.querySelector('.hg-dismiss')!.addEventListener('click', (e) => { e.stopPropagation(); elPop.hidden = true; });
    elPop.querySelectorAll<HTMLButtonElement>('button[data-i]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      const x = opts[Number(b.dataset.i)];
      if (canSpend() < x.cost) return;
      spend(x.cost);
      x.act();
      if (!t) markBought(x.kind);
      drawShop();
      burst(s.x, 0.6, s.z, 20, '#f0b02a', 2);
      elPop.hidden = true;
      if (t) toast(`${TOWERS[t.kind].name}, level ${t.lvl + 1}`);
    }));
    // above the ring, its tail pointing down at it
    const p = project(s.x, 0.5, s.z);
    const r = o.root.getBoundingClientRect();
    elPop.hidden = false;
    hideFoes(); // one card at a time
    const pw = elPop.offsetWidth, ph = elPop.offsetHeight;
    const rx = ((p.x + 1) / 2) * r.width, ry = ((1 - p.y) / 2) * r.height;
    const left = THREE.MathUtils.clamp(rx - pw / 2, 8, r.width - pw - 8);
    // below the clock, and above the shop
    const floor = (elBuild.hidden ? r.bottom : elBuild.getBoundingClientRect().top) - r.top;
    const top = THREE.MathUtils.clamp(ry - ph - 22, 84, Math.max(84, floor - ph - 8));
    elPop.style.left = `${left}px`;
    elPop.style.top = `${top}px`;
    elPop.style.setProperty('--tail', `${THREE.MathUtils.clamp(rx - left, 22, pw - 22)}px`);
    elPop.classList.toggle('has-tail', top + ph < ry - 4);
  };
  // ---- the midday shop: everything on sale, always on screen along the bottom ----
  // The reducer is bought outright. A defence is picked here, then put on a
  // ring: tap a glowing ring, or pick it again for the next free one
  type ShopKey = 'reducer' | 'dance' | TowerKind;
  const SHOP: { key: ShopKey; name: string; does: string; icon: string }[] = [
    { key: 'reducer', name: 'Reducer', does: 'Narrows the way in. Wasps steal far less, and anything that gets in does half the damage. It goes on straight away', icon: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8 30a12 12 0 0 1 24 0z" fill="#e0a24a"/><path d="M11 24h18M14 19h12" stroke="#b97a2a" stroke-width="1.6"/><rect x="12" y="27" width="16" height="4" rx="1" fill="#7a5532"/><rect x="18" y="28" width="4" height="2.4" fill="#120a05"/></svg>' },
    { key: 'guard', name: TOWERS.guard.name, does: `${TOWERS.guard.what}. Upgrade it for more of them, further out`, icon: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 7l11 6.4v12.8L20 32.6 9 26.2V13.4z" fill="none" stroke="#f5b942" stroke-width="2"/><g transform="translate(20 20)"><ellipse rx="5.4" ry="3.6" fill="#f5b942"/><path d="M-1-3.4v6.8M2-3.1v6.2" stroke="#0a0a0e" stroke-width="1.4"/></g></svg>' },
    { key: 'patch', name: TOWERS.patch.name, does: TOWERS.patch.what, icon: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="25" rx="14" ry="6" fill="#8a4f1c"/><ellipse cx="17" cy="23.5" rx="6" ry="2" fill="#c27a32" opacity=".8"/><path d="M14 18c0-4 3-5 3-9M24 18c0-3 2-4 2-7" stroke="#c27a32" stroke-width="2" fill="none" stroke-linecap="round"/></svg>' },
    { key: 'trap', name: TOWERS.trap.name, does: `${TOWERS.trap.what}. Bigger jars hold more`, icon: '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="12" y="11" width="16" height="22" rx="4" fill="rgba(242,239,232,.12)" stroke="#f2efe8" stroke-width="1.6"/><rect x="11" y="8" width="18" height="4" rx="1" fill="#c9c5cf"/><rect x="13.5" y="24" width="13" height="7.5" rx="2.5" fill="#e0a24a" opacity=".85"/></svg>' },
    { key: 'dance', name: 'Dances', does: `A forager who knows where the best flowers are. Call her in the morning and she dances the way. Bees that follow it drink half as fast again. Comes in threes`, icon: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M7 29c4-10 9 10 13 0s9 10 13 0" fill="none" stroke="#f5b942" stroke-width="2" stroke-linecap="round" opacity=".7"/><g transform="translate(20 15) rotate(90)"><ellipse rx="5.4" ry="3.6" fill="#f5b942"/><path d="M-1-3.4v6.8M2-3.1v6.2" stroke="#0a0a0e" stroke-width="1.4"/></g></svg>' },
  ];
  const iconOf = (k: ShopKey) => SHOP.find((x) => x.key === k)!.icon;
  // the strip holds what isn't put on a ring; the defences are built from the rings themselves
  const STRIP = SHOP.filter((x) => x.key === 'reducer' || x.key === 'dance');
  const STRIP_KEY: Partial<Record<ShopKey, string>> = { reducer: '4', dance: '5' };
  const BUILDS: TowerKind[] = ['guard', 'patch', 'trap'];
  // the build option the pointer or the keyboard is on, for the honey meter and the reach ring
  let radialPeek: TowerKind | null = null;
  // the rings, front and middle first, for "the next free one"
  const RING_ORDER = [1, 2, 0, 3, 5, 4, 6, 7, 8];
  const ringOpen = (i: number) => !(i === WBC_NO_RING && trait('wbc'));
  const freeRing = () => RING_ORDER.find((i) => ringOpen(i) && !towers.some((t) => t.slot === i)) ?? -1;
  const shopCost = (k: ShopKey) => (k === 'reducer' ? REDUCER_COST : k === 'dance' ? DANCE_COST : TOWERS[k].cost[0]);
  const isTower = (k: ShopKey): k is TowerKind => k !== 'reducer' && k !== 'dance';
  const wantReducer = () => !reducer && foesToday().includes('wasp');
  const nudgeOn = () => !elNudge.hidden;
  // Each defence is a cell of comb: its picture, its name and its price. What
  // it does is said once, in the line under the row, for the one you're on
  function drawShop() {
    if (!elShop) return;
    const n = canSpend();
    elShop.innerHTML = STRIP.map((it) => {
      const done = (it.key === 'reducer' && reducer) || (it.key === 'dance' && waggles >= DANCE_MAX);
      const cost = shopCost(it.key), short = cost - n;
      const built = it.key === 'dance' ? waggles : 0;
      const flag = done ? '' : it.key === 'reducer' && wantReducer() ? '<em class="is-warn">Wasps today</em>' : !save.bought.includes(it.key) && short <= 0 ? '<em>New</em>' : '';
      const cls = ['hg-buy', done ? 'is-done' : short <= 0 ? 'is-can' : 'is-short', it.key === 'reducer' && nudgeOn() ? 'is-nudged' : ''].filter(Boolean).join(' ');
      const kb = STRIP_KEY[it.key]!;
      return `<button type="button" class="${cls}" data-buy="${it.key}"${done ? ' aria-disabled="true"' : ''}${coarse ? '' : ` aria-keyshortcuts="${kb}"`}>
        ${flag}
        <span class="hg-buy-hex">${it.icon}${built ? `<i class="hg-buy-n">×${built}</i>` : ''}${done ? '<i class="hg-buy-tick" aria-hidden="true"></i>' : ''}${coarse ? '' : `<kbd>${kb}</kbd>`}</span>
        <span class="hg-buy-name">${it.name}</span>
        <span class="hg-buy-cost">${done ? (it.key === 'dance' ? 'Full' : 'Fitted') : `<i class="hg-hex"></i>${cost}`}</span>
      </button>`;
    }).join('');
    drawTip();
  }
  // the line over the strip, and the honey meter's preview of what a pick would cost
  function drawTip() {
    const k = peek;
    const it = k ? SHOP.find((x) => x.key === k)! : null;
    const n = canSpend();
    const done = (k === 'reducer' && reducer) || (k === 'dance' && waggles >= DANCE_MAX);
    const how = !it ? '' : done ? (k === 'dance' ? ` You've ${waggles} saved, which is plenty.` : ' Fitted.') : shopCost(it.key) > n ? ` ${shopCost(it.key) - n} more honey for this one.` : it.key === 'dance' && waggles ? ` You've ${waggles} saved.` : '';
    // until the first thing's built, the line says where building happens
    const hint = !it && !towers.length && radialSlot < 0 && !coach ? `${coarse ? 'Tap' : 'Click'} a glowing ring to build on it.` : '';
    elShopTip.innerHTML = it ? `<b>${it.key === 'reducer' ? 'Entrance reducer' : it.name}</b> ${it.does}.${how}` : hint;
    elShopTip.hidden = !elShopTip.innerHTML;
    const cost = it && !done ? shopCost(it.key) : radialPeek ? TOWERS[radialPeek].cost[0] : 0;
    const full = Math.max(allow0, n, 1);
    const fill = hud.querySelector<HTMLElement>('[data-purse-fill]'), ghost = hud.querySelector<HTMLElement>('[data-purse-cost]'), after = hud.querySelector<HTMLElement>('[data-purse-after]');
    if (!fill || !ghost || !after) return;
    fill.style.width = `${(n / full) * 100}%`;
    const c = Math.min(cost, n);
    ghost.style.left = `${((n - c) / full) * 100}%`;
    ghost.style.width = `${(c / full) * 100}%`;
    ghost.classList.toggle('is-short', cost > n);
    after.innerHTML = cost ? (cost > n ? `<small>${cost - n} short</small>` : `<i aria-hidden="true">→</i>${n - cost}`) : '';
  }
  // ---- the build menu: tap an empty ring and its three defences fan out round it ----
  // With a mouse, pointing at one shows its reach and price and a click builds
  // it. On a touch screen the first tap shows it and a second tap builds it,
  // so a thumb never buys something it hasn't seen
  const RADIAL_R = 68; // px from the ring to each option
  let radialUp = true; // the fan opens above the ring, or below it when the ring's near the top
  const radialPreview = (k: TowerKind | null) => {
    radialPeek = k;
    reachOf = k && radialSlot >= 0 ? { slot: radialSlot, r: reachR(k, 1) } : null;
    const n = canSpend();
    const say = elRadial.querySelector<HTMLElement>('.hg-radial-say');
    if (say) {
      const short = k ? TOWERS[k].cost[0] - n : 0;
      say.innerHTML = k
        ? `<b>${TOWERS[k].name}</b><span>${TOWERS[k].what}.</span>${short > 0 ? `<em>${short} more honey</em>` : coarse && radialPick === k ? `<strong>Tap again to build</strong>` : ''}`
        : `<b>Build here</b><span>${coarse ? 'Tap a defence to see what it does' : 'Point at a defence to see its reach'}</span>`;
    }
    elRadial.querySelectorAll<HTMLElement>('[data-build]').forEach((b) => b.classList.toggle('is-picked', b.dataset.build === k));
    drawTip();
  };
  function openRadial(slot: number) {
    if (phase !== 'build' || !ringOpen(slot) || towers.some((t) => t.slot === slot)) return;
    unnudge();
    elPop.hidden = true;
    hideFoes(); // one card at a time
    radialSlot = slot; radialPick = null;
    const n = canSpend();
    // the fan's three spokes: up-left, up and up-right (or the same, down)
    const angs = [-150, -90, -30];
    elRadial.innerHTML = BUILDS.map((k, i) => {
      const short = TOWERS[k].cost[0] - n;
      return `<button type="button" class="hg-rad-opt${short > 0 ? ' is-short' : ''}" data-build="${k}" data-ang="${angs[i]}" aria-label="${TOWERS[k].name}, ${TOWERS[k].cost[0]} honey"${coarse ? '' : ` aria-keyshortcuts="${i + 1}"`}>
        <span class="hg-rad-hex">${iconOf(k)}${coarse ? '' : `<kbd>${i + 1}</kbd>`}</span>
        <span class="hg-rad-cost"><i class="hg-hex"></i>${TOWERS[k].cost[0]}</span>
      </button>`;
    }).join('') + '<p class="hg-radial-say" aria-live="polite"></p>';
    elRadial.hidden = false;
    placeRadial(true);
    radialPreview(null);
  }
  // keep the fan on its ring (the camera eases back at midday), and on screen
  const placeRadial = (fresh = false) => {
    if (radialSlot < 0) return;
    const s = SLOTS[radialSlot];
    const p = project(s.x, 0, s.z);
    const r = o.root.getBoundingClientRect();
    const rx = ((p.x + 1) / 2) * r.width, ry = ((1 - p.y) / 2) * r.height;
    if (fresh) radialUp = ry - RADIAL_R - 44 > 90; // room above, under the clock?
    const cx = THREE.MathUtils.clamp(rx, RADIAL_R + 36, r.width - RADIAL_R - 36);
    elRadial.style.left = `${cx}px`;
    elRadial.style.top = `${ry}px`;
    elRadial.classList.toggle('is-down', !radialUp);
    if (fresh) elRadial.querySelectorAll<HTMLElement>('[data-ang]').forEach((b) => {
      const a = THREE.MathUtils.degToRad(Number(b.dataset.ang) * (radialUp ? 1 : -1));
      b.style.setProperty('--x', `${(Math.cos(a) * RADIAL_R + (rx - cx)).toFixed(1)}px`);
      b.style.setProperty('--y', `${(Math.sin(a) * RADIAL_R).toFixed(1)}px`);
    });
  };
  const buildFromRadial = (k: TowerKind) => {
    if (radialSlot < 0) return;
    const c = TOWERS[k].cost[0];
    if (canSpend() < c) { radialPick = k; radialPreview(k); toast(`${c - canSpend()} more honey for that`); return; }
    buyTower(radialSlot, k);
  };
  elRadial.addEventListener('pointerover', (e) => {
    if ((e as PointerEvent).pointerType !== 'mouse') return;
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-build]');
    radialPreview((b?.dataset.build as TowerKind) ?? null);
  });
  elRadial.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') radialPreview(radialPick); });
  elRadial.addEventListener('focusin', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-build]'); if (b && !coarse) radialPreview(b.dataset.build as TowerKind); });
  elRadial.addEventListener('pointerdown', (e) => e.stopPropagation());
  elRadial.addEventListener('click', (e) => {
    e.stopPropagation();
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-build]');
    if (!b) return;
    const k = b.dataset.build as TowerKind;
    if (coarse && radialPick !== k) { radialPick = k; radialPreview(k); return; }
    buildFromRadial(k);
  });
  // the first midday with wasps coming: a pointer at the reducer, and the clock waits
  const nudge = () => {
    if (save.tips.includes('reducer') || !wantReducer()) return;
    const short = REDUCER_COST - canSpend();
    $('[data-nudge-text]').innerHTML = `<b>Wasps are coming for your honey.</b> Fit the entrance reducer and they steal far less. ${short <= 0 ? 'You can afford it now.' : `You're ${short} honey short today, so it's worth saving for.`}`;
    // it only counts as seen once it's been shown on a day you could buy it
    elNudge.dataset.can = short <= 0 ? '1' : '';
    elNudge.hidden = false;
    drawShop();
    // the pointer's tail over the reducer's cell
    requestAnimationFrame(() => {
      const b = elShop.querySelector<HTMLElement>('[data-buy="reducer"]');
      if (!b || elNudge.hidden) return;
      const x = b.getBoundingClientRect(), nb = elNudge.getBoundingClientRect();
      elNudge.style.setProperty('--tip', `${THREE.MathUtils.clamp(x.left + x.width / 2 - nb.left, 18, nb.width - 18)}px`);
    });
  };
  const unnudge = () => {
    if (elNudge.hidden) return;
    elNudge.hidden = true;
    if (elNudge.dataset.can && !save.tips.includes('reducer')) { save.tips.push('reducer'); store(save); }
    drawShop();
  };
  const markBought = (k: ShopKey) => { if (!save.bought.includes(k)) { save.bought.push(k); store(save); } };
  const buyTower = (slot: number, k: TowerKind) => {
    const c = TOWERS[k].cost[0];
    if (canSpend() < c) { toast(`${c - canSpend()} more honey for that`); return; }
    spend(c);
    placeTower(slot, k, 1);
    markBought(k);
    const s = SLOTS[slot];
    burst(s.x, 0.6, s.z, 20, '#f0b02a', 2);
    elPop.hidden = true;
    closeRadial();
    drawShop();
  };
  const buy = (k: ShopKey) => {
    if (phase !== 'build') return;
    unnudge();
    if (k === 'reducer') {
      if (reducer) { toast('Already fitted'); return; }
      if (canSpend() < REDUCER_COST) { toast(purse() >= REDUCER_COST ? `Only ${canSpend()} to spend today` : `${REDUCER_COST - canSpend()} more honey for that`); return; }
      spend(REDUCER_COST);
      reducer = true;
      reducerMesh.visible = true;
      markBought('reducer');
      burst(0, 0.4, -1, 24, '#f0b02a', 2);
      drawShop();
      toast('Wasps take less honey, and anything that gets in does half the damage', true);
      return;
    }
    if (k === 'dance') {
      if (waggles >= DANCE_MAX) { toast(`${waggles} saved already. Use some first`); return; }
      if (canSpend() < DANCE_COST) { toast(`${DANCE_COST - canSpend()} more honey for that`); return; }
      spend(DANCE_COST);
      waggles = Math.min(DANCE_MAX, waggles + DANCE_PACK);
      markBought('dance');
      burst(0, 0.6, -1, 18, '#ffd27a', 1.6);
      drawShop();
      toast(`${waggles} dances for tomorrow morning. Call one when you want to know where to go`, true);
      return;
    }
  };
  // 1 to 3: the build menu's options, or with it shut, open it on the next free ring
  const buildKey = (i: number) => {
    if (radialSlot >= 0) { buildFromRadial(BUILDS[i]); return; }
    const f = freeRing();
    if (f < 0) { toast('Every ring is taken. Click one to upgrade it'); return; }
    openRadial(f);
    radialPreview(BUILDS[i]);
    elRadial.querySelector<HTMLElement>(`[data-build="${BUILDS[i]}"]`)?.focus();
  };
  const peekAt = (e: Event) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-buy]');
    const k = (b?.dataset.buy as ShopKey) ?? null;
    if (k !== peek) { peek = k; drawTip(); }
  };
  elShop.addEventListener('pointerover', (e) => { if ((e as PointerEvent).pointerType === 'mouse') peekAt(e); });
  elShop.addEventListener('pointerleave', () => { if (peek) { peek = null; drawTip(); } });
  elShop.addEventListener('focusin', peekAt);
  elShop.addEventListener('focusout', () => { if (peek) { peek = null; drawTip(); } });
  elShop.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-buy]');
    if (!b) return;
    e.stopPropagation();
    buy(b.dataset.buy as ShopKey);
  });
  $('[data-nudge-ok]').addEventListener('click', (e) => { e.stopPropagation(); unnudge(); });
  $('[data-done]').addEventListener('click', (e) => { e.stopPropagation(); if (phase === 'build') { unnudge(); afternoon(); } });

  // ---------------- input ----------------
  // In the afternoon the swarm goes round the arc: to the pointer's side of
  // the hive with a mouse, or by as much as a finger drags across. In the
  // morning it flies anywhere: to the pointer, or with a thumbstick that
  // appears wherever a finger goes down. Hold and push to fly; let go to stop.
  let touch: { id: number; x: number; y: number } | null = null;
  let stick: { id: number; ox: number; oy: number; x: number; y: number } | null = null;
  const STICK_R = 46; // px of push for full speed
  const stickOff = () => { stick = null; elStick.classList.remove('is-on'); };
  const onDown = (e: PointerEvent) => {
    if (!active || paused || (e.target as HTMLElement).closest('button, a, .hg-pop, .hg-radial, .hg-panel, .hg-shop, .hg-card')) return;
    if (phase === 'build') {
      const g = onPlane(e.clientX, e.clientY, groundPlane);
      let best = -1, bd = 2.2 * 2.2;
      if (g) SLOTS.forEach((s, i) => { if (!ringOpen(i)) return; const d = (s.x - g.x) ** 2 + (s.z - g.z) ** 2; if (d < bd) { bd = d; best = i; } });
      unnudge();
      // the same ring again shuts its menu; anywhere else on the grass shuts both
      if (best >= 0 && best === radialSlot) closeRadial();
      else if (best >= 0) openSlot(best);
      else { elPop.hidden = true; closeRadial(); drawTip(); }
      return;
    }
    if (e.pointerType === 'mouse') return;
    mouseAt.on = false;
    e.preventDefault();
    if (phase === 'forage' && !reading && !paused) {
      if (stick) return;
      const r = o.root.getBoundingClientRect();
      stick = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY };
      elStick.style.transform = `translate(${(e.clientX - r.left).toFixed(0)}px, ${(e.clientY - r.top).toFixed(0)}px)`;
      (elStick.firstElementChild as HTMLElement).style.transform = '';
      elStick.classList.add('is-on');
    } else touch = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  const onMove = (e: PointerEvent) => {
    if (!active || reading || paused || (phase !== 'defend' && phase !== 'forage')) return;
    if (e.pointerType === 'mouse') {
      const p = onPlane(e.clientX, e.clientY, flyPlane);
      if (!p) return;
      mouseAt.x = p.x; mouseAt.z = p.z; mouseAt.on = true;
      if (phase === 'defend') P.ta = Math.atan2(p.x, -Math.min(p.z, -0.6));
      else { P.tx = p.x; P.tz = p.z; }
    } else if (stick && e.pointerId === stick.id) {
      // the stick's origin follows a thumb that pushes past the rim, so it never runs out of travel
      let dx = e.clientX - stick.ox, dy = e.clientY - stick.oy;
      const d = Math.hypot(dx, dy);
      if (d > STICK_R * 1.6) { const k = (d - STICK_R * 1.6) / d; stick.ox += dx * k; stick.oy += dy * k; dx = e.clientX - stick.ox; dy = e.clientY - stick.oy; }
      stick.x = e.clientX; stick.y = e.clientY;
      const r = o.root.getBoundingClientRect(), m = Math.min(1, STICK_R / Math.max(1, Math.hypot(dx, dy)));
      elStick.style.transform = `translate(${(stick.ox - r.left).toFixed(0)}px, ${(stick.oy - r.top).toFixed(0)}px)`;
      (elStick.firstElementChild as HTMLElement).style.transform = `translate(${(dx * m).toFixed(0)}px, ${(dy * m).toFixed(0)}px)`;
      e.preventDefault();
    } else if (touch && e.pointerId === touch.id) {
      const r = o.root.getBoundingClientRect();
      const dx = (e.clientX - touch.x) / r.width, dy = (e.clientY - touch.y) / r.width;
      if (phase === 'defend') P.ta += dx * 2.75;
      else { P.tx += dx * 22; P.tz += dy * 22; }
      touch.x = e.clientX;
      touch.y = e.clientY;
      e.preventDefault();
    }
  };
  const onUp = (e: PointerEvent) => {
    if (touch && e.pointerId === touch.id) touch = null;
    if (stick && e.pointerId === stick.id) {
      stickOff();
      // stop about where it is, rather than flying on to wherever the target got to
      P.tx = P.x + P.vx * 0.12; P.tz = P.z + P.vz * 0.12;
    }
  };
  const onKey = (e: KeyboardEvent, down: boolean) => {
    if (!active) return;
    if ((e.target as HTMLElement).closest?.('input[type="text"], textarea')) return;
    const k = e.code;
    if (k === 'KeyL' || (k === 'Escape' && reading)) {
      if (down) { e.preventDefault(); if (reading) closeCard(); else if (tagNew && !elTagNew.hidden) readTag(); else openCard(); }
      return;
    }
    if (reading) return;
    if (!elSetup.hidden) { if (down) setupKey(e); return; }
    // paused: Esc carries on, and nothing reaches the swarm
    if (!elPause.hidden) {
      if (down && k === 'Escape') { e.preventDefault(); unpause(); }
      return;
    }
    // the saves list: buttons work as buttons, Esc goes back (or backs out of a delete)
    if (!elSaves.hidden) {
      if (down && k === 'Escape') { e.preventDefault(); if (savesAsk) { savesAsk = 0; savesList(); } else savesBack(); }
      return;
    }
    // the book is open: Esc or Back closes it, numbers switch tabs
    if (!elColony.hidden) {
      if (!down) return;
      if (k === 'Escape' || k === 'Backspace') { e.preventDefault(); closeBook(); }
      else if (/^Digit[1-4]$/.test(k)) { const t = bookTabs()[Number(k.slice(5)) - 1]; if (t) { e.preventDefault(); drawColony(t.dataset.tab!); } }
      else if (k === 'ArrowLeft' || k === 'ArrowRight') { const ts = bookTabs(), i = ts.findIndex((b) => b.dataset.tab === bookTab); const t = ts[(i + (k === 'ArrowLeft' ? ts.length - 1 : 1)) % ts.length]; e.preventDefault(); drawColony(t.dataset.tab!); }
      return;
    }
    if (down && /^(Arrow(Left|Right|Up|Down)|Key[WASD])$/.test(k)) mouseAt.on = false;
    if (k === 'ArrowLeft' || k === 'KeyA') { keys.l = down; e.preventDefault(); }
    else if (k === 'ArrowRight' || k === 'KeyD') { keys.r = down; e.preventDefault(); }
    else if (k === 'ArrowUp' || k === 'KeyW') { keys.u = down; e.preventDefault(); }
    else if (k === 'ArrowDown' || k === 'KeyS') { keys.d = down; e.preventDefault(); }
    else if (!down) return;
    else if (k === 'Space' || k === 'KeyE' || k === 'Enter') {
      e.preventDefault();
      if (phase === 'menu' && k === 'Enter') startDays(false);
      else if (phase === 'night' && k === 'Enter') { if (step === 'roll' && !rolled) roll(); else if (!elMorningBtn.disabled) nightNext(); }
      else if (phase === 'build' && k === 'Enter') { unnudge(); afternoon(); }
      else if (phase === 'over' && k === 'Enter') again();
      else heatBall();
    } else if (k === 'KeyF' && phase === 'forage') {
      e.preventDefault();
      callDance();
    } else if (phase === 'build' && /^(Digit|Numpad)[1-5]$/.test(k)) {
      e.preventDefault();
      const d = Number(k.slice(-1));
      if (d <= 3) buildKey(d - 1); else buy(d === 4 ? 'reducer' : 'dance');
    } else if (k === 'Escape') {
      if (nudgeOn()) unnudge();
      else if (!elPop.hidden) elPop.hidden = true;
      else if (radialSlot >= 0) { closeRadial(); drawTip(); }
      else if (phase === 'menu') o.onExit();
      else pause();
    }
  };
  const onKeyDown = (e: KeyboardEvent) => onKey(e, true);
  const onTapFrom = (e: PointerEvent) => {
    const b = (e.target as HTMLElement).closest?.('button');
    lastTap = b && hud.contains(b) ? b.getBoundingClientRect() : new DOMRect(e.clientX - 1, e.clientY - 1, 2, 2);
  };
  const onKeyFrom = () => { lastTap = null; };
  const onKeyUp = (e: KeyboardEvent) => onKey(e, false);
  const on = (sel: string, fn: () => void) => hud.querySelector(sel)?.addEventListener('click', (e) => { e.stopPropagation(); fn(); });
  elHeat.addEventListener('click', (e) => { e.stopPropagation(); heatBall(); });
  elCall.addEventListener('click', (e) => { e.stopPropagation(); callDance(); });
  $('[data-pt-read]').addEventListener('click', (e) => { e.stopPropagation(); readTag(); });
  on('[data-exit]', o.onExit);
  on('[data-leave]', o.onExit);
  on('[data-leave2]', o.onExit);
  on('[data-start]', () => startDays(false));
  on('[data-fresh]', () => startDays(true, true));
  on('[data-fresh2]', () => startDays(true));
  on('[data-saves-open]', () => openSaves());
  on('[data-pause-open]', pause);
  on('[data-resume]', unpause);
  on('[data-pause-saves]', () => openSaves(elPause));
  on('[data-pause-leave]', o.onExit);
  hud.querySelectorAll<HTMLElement>('[data-pbook]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); openBook(b.dataset.pbook!, elPause); }));
  on('[data-map]', () => elMap.classList.toggle('is-big'));
  on('[data-saves-back]', savesBack);
  hud.querySelectorAll<HTMLElement>('[data-book]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); openBook(b.dataset.book!, elMenu); }));
  on('[data-world-over]', () => openBook('map', elOver));
  on('[data-colony-night]', () => openBook('comb', elNight));
  on('[data-colony-back]', closeBook);
  // back from a hive to the whole apiary, then out
  on('[data-ap3-back]', () => { if (apDef) apDefEnd(); else if (apSel) apPick(''); else closeBook(); });
  on('[data-line-back]', closeLine);
  elColony.querySelectorAll<HTMLElement>('[data-tab]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); drawColony(b.dataset.tab!); }));
  on('[data-roll-go]', roll);
  on('[data-treat]', () => {
    if (treated || save.bank < TREAT_COST || phase !== 'night') return;
    const was = save.bank;
    save.bank -= TREAT_COST;
    store(save);
    mites *= 0.2;
    treated = true;
    storeRun(snapshot());
    hud.querySelectorAll('[data-bank]').forEach((x) => (x.textContent = String(save.bank)));
    drawTreat();
    drawUps($('[data-night-ups]'));
    spendFx(TREAT_COST, was);
  });
  on('[data-again]', again);
  on('[data-morning]', nightNext);
  on('[data-share]', share);
  on('[data-share2]', share);

  // ---------------- the loop ----------------
  const ahead = new THREE.Vector3();
  const clock = (label: string, secs: number) => {
    const s = Math.max(0, Math.ceil(secs));
    return `${label} · ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };
  // ---------------- the map of the meadow ----------------
  // Up the map is up the screen (the camera always looks down the meadow).
  // The hive at the bottom, the hedge round the edge, the patches you know
  // about in their colours, how much is left in each, the swarm, and any
  // hornets about.
  const drawMap = (t: number, aimAt: Patch | null) => {
    const dpr = Math.min(2, devicePixelRatio || 1);
    const W = Math.round(mapCv.clientWidth * dpr), H = Math.round(mapCv.clientHeight * dpr);
    if (!W || !H) return;
    if (mapCv.width !== W || mapCv.height !== H) { mapCv.width = W; mapCv.height = H; }
    const g = mapCx, R = HEDGE_R + 1.5;
    const k = Math.min(W / (2 * R + 2), H / (R + 6)), cx = W / 2, cy = H - 5.5 * k;
    const X = (x: number) => cx + x * k, Y = (z: number) => cy + z * k;
    g.clearRect(0, 0, W, H);
    // the meadow inside the hedge
    g.save();
    g.beginPath();
    g.arc(cx, cy, FIELD * k, Math.PI * 0.95, Math.PI * 2.05);
    g.closePath();
    g.fillStyle = 'rgba(132, 160, 70, 0.32)';
    g.fill();
    g.restore();
    // the hedge
    g.beginPath();
    g.arc(cx, cy, HEDGE_R * k, Math.PI * 0.93, Math.PI * 2.07);
    g.lineWidth = 3.2 * k;
    g.strokeStyle = 'rgba(70, 104, 42, 0.95)';
    g.setLineDash([2.2 * k, 1.2 * k]);
    g.stroke();
    g.setLineDash([]);
    // the patches you know
    for (const pt of patches) {
      if (!pt.known) continue;
      const left = pt.n / pt.max;
      g.beginPath();
      g.arc(X(pt.x), Y(pt.z), Math.max(4.5 * dpr, pt.r * k * 1.6), 0, Math.PI * 2);
      if (left > 0) {
        g.fillStyle = SPECIES[pt.sp].mote;
        g.globalAlpha = 0.35 + 0.65 * left;
        g.fill();
        g.globalAlpha = 1;
        if (pt === aimAt) { g.lineWidth = 1.5 * dpr; g.strokeStyle = `rgba(245, 185, 66, ${0.6 + Math.sin(t * 6) * 0.4})`; g.stroke(); }
        if (pt.watch && phase === 'forage') {
          g.beginPath();
          g.arc(X(pt.x), Y(pt.z), Math.max(4.5 * dpr, pt.r * k * 1.6) + 2.5 * dpr, 0, Math.PI * 2);
          g.setLineDash([2 * dpr, 2 * dpr]);
          g.lineWidth = 1.4 * dpr;
          g.strokeStyle = 'rgba(255, 106, 74, 0.95)';
          g.stroke();
          g.setLineDash([]);
        }
      } else {
        g.lineWidth = 1 * dpr;
        g.strokeStyle = 'rgba(242, 239, 232, 0.3)';
        g.stroke();
      }
    }
    // the dance, pointing out across the map
    if (dance.beam >= 0) {
      const pt = patches[dance.patch];
      if (pt) {
        // the patch she's dancing for, lit up whether you've found it or not
        const pr = Math.max(5 * dpr, pt.r * k * 1.6), pulse = 0.5 + Math.sin(t * 5) * 0.5;
        g.beginPath();
        g.arc(X(pt.x), Y(pt.z), pr + pulse * 4 * dpr, 0, Math.PI * 2);
        g.lineWidth = 1.6 * dpr;
        g.strokeStyle = `rgba(245, 185, 66, ${0.35 + pulse * 0.6})`;
        g.stroke();
        g.beginPath();
        g.arc(X(pt.x), Y(pt.z), pr, 0, Math.PI * 2);
        g.fillStyle = SPECIES[pt.sp].mote;
        g.fill();
        // a pin above it
        g.beginPath();
        g.moveTo(X(pt.x), Y(pt.z) - pr - 1 * dpr);
        g.lineTo(X(pt.x) - 3.5 * dpr, Y(pt.z) - pr - 7 * dpr);
        g.lineTo(X(pt.x) + 3.5 * dpr, Y(pt.z) - pr - 7 * dpr);
        g.closePath();
        g.fillStyle = '#f5b942';
        g.fill();
        g.beginPath();
        g.moveTo(X(dance.x), Y(dance.z));
        g.lineTo(X(pt.x), Y(pt.z));
        g.setLineDash([2 * dpr, 2.5 * dpr]);
        g.lineDashOffset = -t * 12 * dpr;
        g.lineWidth = 1.4 * dpr;
        g.strokeStyle = 'rgba(245, 185, 66, 0.9)';
        g.stroke();
        g.setLineDash([]);
      }
    }
    // the trail of a dance you've read, to its flowers
    if (track.on && patches[track.patch]) {
      g.beginPath();
      g.moveTo(X(track.x), Y(track.z));
      g.lineTo(X(track.x + track.ux * track.len), Y(track.z + track.uz * track.len));
      g.lineWidth = 3 * dpr;
      g.strokeStyle = `rgba(255, 210, 122, ${0.55 + boost * 0.4})`;
      g.stroke();
    }
    // spray, and hornets
    for (const c of clouds) {
      g.beginPath();
      g.arc(X(c.x), Y(c.z), c.r * k, 0, Math.PI * 2);
      g.fillStyle = 'rgba(167, 184, 138, 0.35)';
      g.fill();
    }
    g.fillStyle = '#ff6a4a';
    for (const e of enemies) {
      if (!e.alive) continue;
      g.beginPath();
      g.arc(X(e.x), Y(e.z), 2 * dpr, 0, Math.PI * 2);
      g.fill();
    }
    // the hive
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i + Math.PI / 6;
      g.lineTo(X(0) + Math.cos(a) * 4.5 * dpr, Y(0) + Math.sin(a) * 4.5 * dpr);
    }
    g.closePath();
    g.fillStyle = '#f0a92a';
    g.fill();
    // the swarm: an arrowhead, the way it's flying
    g.save();
    g.translate(X(P.x), Y(P.z));
    g.rotate(P.a);
    g.beginPath();
    g.moveTo(0, -6 * dpr);
    g.lineTo(4.2 * dpr, 4.5 * dpr);
    g.lineTo(0, 2.4 * dpr);
    g.lineTo(-4.2 * dpr, 4.5 * dpr);
    g.closePath();
    g.fillStyle = '#f2efe8';
    g.fill();
    g.restore();
  };

  const update = (dtRaw: number, t: number) => {
    if (apOn) { wind.value = o.reduceMotion ? 0 : t; ap3.update(Math.min(0.1, dtRaw), t); return; }
    if (!active) return;
    const dt = reading || paused ? 0 : Math.min(0.05, dtRaw) * slow;
    if (phase === 'over') slow += (1 - slow) * 0.02;
    const fighting = phase === 'defend' || phase === 'forage';
    if (fighting) time += dt;

    // the time of day, eased
    todShown += (tod - todShown) * Math.min(1, dtRaw * 1.5);
    setTod(todShown);

    // the meadow sways (in the shaders)
    wind.value = o.reduceMotion ? 0 : t;
    // the hive shudders when it's hit
    hiveHit = Math.max(0, hiveHit - dtRaw);
    hive.rotation.z = Math.sin(t * 60) * hiveHit * 0.08;
    hive.scale.setScalar(1 + hiveHit * 0.08);

    // ---- stages ----
    if (phase === 'forage') {
      if (!coachHold()) stageT -= dt;
      tod = 0.05 + (1 - Math.max(0, stageT) / forageT()) * 0.3;
      // time's up: home for midday (the patch's wasps stay with their patch).
      // No foragers left and there's no one to drink, so home early too
      if (stageT <= 0) goHome();
      else if (!swarm.length) goHome('No foragers left. Back to the hive');
      // the odd drift of spray
      if (stageT > 0 && !coachHold() && (nextCloud -= dt) <= 0) {
        nextCloud = (16 + Math.random() * 8) * (1 + Math.min(1, save.up.farmer));
        const ux = Math.sin(P.a), uz = -Math.cos(P.a);
        spray(P.x + ux * 9, P.z + uz * 9, P.x + ux * 6, P.z + uz * 6, 8);
        if (!learned('spray')) { toast('Spray ahead. Steer round the red ring', true); learn('spray'); }
      }
    } else if (phase === 'home') {
      P.tx = 0; P.tz = -ARC;
      if (Math.hypot(P.x, P.z + ARC) < 0.6) midday();
    } else if (phase === 'build') {
      // the first midday: once the reducer's dealt with, the coach shows how to build, and the clock waits for a first defence
      if (!coach && !nudgeOn() && !learned('coach-pm') && stageT > 6) {
        const cheap = Math.min(...Object.values(TOWERS).map((tw) => tw.cost[0]));
        if (canSpend() >= cheap) startCoach('coach-pm', pmSteps());
      }
      if (!nudgeOn() && !coachHold()) stageT -= dtRaw;
      if (stageT <= 0) afternoon();
    } else if (phase === 'defend') {
      if (wavesDone < waves && (nextWave -= dt) <= 0) {
        formation();
        wavesDone++;
        nextWave = Math.max(3, 8 - day * 0.45);
        if (wavesDone === waves && nextBoss < 999) { spawn('giant', randA(0.5)); toast('Giant hornet', false, true); nextBoss = 999; }
      }
      // the sun goes down as the waves go by
      const left = waves - wavesDone;
      tod = 0.55 + (wavesDone / waves) * 0.4 - (left === 0 ? 0 : Math.max(0, nextWave) * 0.004);
      if (wavesDone >= waves && enemies.length === 0) {
        if (finale < 0) {
          finale = 1.6;
          slow = 0.3;
          shake = Math.max(shake, 0.25);
          burst(lastX, FLY, lastZ, 36, '#ffd27a', 4);
        } else {
          slow += (1 - slow) * Math.min(1, dtRaw * 1.2);
          if ((finale -= dtRaw) <= 0) { finale = -1; slow = 1; tod = 1; night(); }
        }
      }
    }

    // ---- moving the swarm ----
    if (phase === 'defend') {
      if (keys.l) P.ta -= 2.6 * dt;
      if (keys.r) P.ta += 2.6 * dt;
      P.ta = THREE.MathUtils.clamp(P.ta, -SWEEP, SWEEP);
      // spray on the half circle is a wall: the swarm stays on its side of it
      for (const c of clouds) {
        if (!c.wall || c.fade <= 0.5 || Math.hypot(c.tx - c.x, c.tz - c.z) > 2) { c.side = 0; continue; }
        if (!c.side) c.side = P.a < c.ang ? -1 : 1;
        const edge = c.ang + c.side * c.half, want = P.ta;
        P.ta = c.side < 0 ? Math.min(P.ta, edge) : Math.max(P.ta, edge);
        if (Math.abs(want - P.ta) > 0.08 && !c.warned) {
          c.warned = true;
          toast(`The bees won't fly into spray. ${heatOn() && heat >= 1 ? `${coarse ? 'The heat ball' : 'Space'} burns it off` : 'It clears in a few seconds'}`, true);
        }
      }
      const na = P.a + (P.ta - P.a) * (1 - Math.pow(0.0008, dt));
      P.va = (na - P.a) / Math.max(dt, 1e-4);
      P.a = na;
      P.x = Math.sin(P.a) * ARC;
      P.z = -Math.cos(P.a) * ARC;
    } else if (phase === 'forage' || phase === 'home') {
      // on a dance's trail the bees fly faster, and it carries them on towards the flowers
      const lan = onLane();
      boost += ((lan ? 1 : 0) - boost) * Math.min(1, dt * (lan ? 5 : 2.5));
      const fast = 1 + boost * LANE_BOOST;
      if (lan) {
        const tw = boost * 4.5 * dt;
        P.x += track.ux * tw; P.z += track.uz * tw; P.tx += track.ux * tw; P.tz += track.uz * tw;
      }
      if (phase === 'forage') {
        P.tx += ((keys.r ? 1 : 0) - (keys.l ? 1 : 0)) * 9 * fast * dt;
        if (stick) {
          // the thumbstick: past a small dead zone, the further it's pushed the faster.
          // The target stays just ahead of the swarm, so letting go stops it on the spot
          const dx = stick.x - stick.ox, dy = stick.y - stick.oy, d = Math.hypot(dx, dy);
          const push = THREE.MathUtils.clamp((d - 6) / (STICK_R - 6), 0, 1);
          if (push > 0) {
            P.tx = P.x + (dx / d) * push * 2.4 * fast;
            P.tz = P.z + (dy / d) * push * 2.4 * fast;
          } else { P.tx = P.x; P.tz = P.z; }
        }
        P.tz += ((keys.d ? 1 : 0) - (keys.u ? 1 : 0)) * 9 * fast * dt;
        const d = Math.hypot(P.tx, P.tz);
        if (d > FIELD) { P.tx *= FIELD / d; P.tz *= FIELD / d; }
        if (d > FIELD - 0.5 || P.tz > 3.9) edgeT = 1.8;
        P.tz = Math.min(P.tz, 4);
      }
      // fly at it, up to a top speed
      const dx = P.tx - P.x, dz = P.tz - P.z, d = Math.hypot(dx, dz);
      const top = phase === 'home' ? 12 : 7.5 * fast;
      const sp = Math.min(top, d * 3);
      const wx = d > 0.01 ? (dx / d) * sp : 0, wz = d > 0.01 ? (dz / d) * sp : 0;
      P.vx += (wx - P.vx) * Math.min(1, dt * 5);
      P.vz += (wz - P.vz) * Math.min(1, dt * 5);
      P.x += P.vx * dt;
      P.z += P.vz * dt;
      if (phase === 'forage') flown += Math.hypot(P.vx, P.vz) * dt;
      const moving = Math.hypot(P.vx, P.vz);
      if (moving > 0.4) {
        let da = Math.atan2(P.vx, -P.vz) - P.a;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        P.va = da * 4;
        P.a += da * Math.min(1, dt * 4);
      } else P.va *= 0.9;
    } else if (phase === 'menu') {
      P.a = Math.sin(t * 0.5) * 0.7;
      P.va = Math.cos(t * 0.5) * 0.35;
      P.x = Math.sin(P.a) * ARC;
      P.z = -Math.cos(P.a) * ARC;
    }
    P.inv = Math.max(0, P.inv - dt);
    const ux = Math.sin(P.a), uz = -Math.cos(P.a); // facing
    const bob = Math.sin(t * 3) * 0.06;
    ahead.set(P.x + ux * 10 + Math.cos(P.a) * P.va * 2, FLY, P.z + uz * 10 + Math.sin(P.a) * P.va * 2);
    if (phase === 'forage' || phase === 'home' || phase === 'build' || phase === 'night') {
      bee.steer(v3.set(0, 1.2, -0.1), { t, ease: 0.04, face: s3.set(0, 1.2, -20), faceAmount: 1, settled: 1 });
      bee.body.rotation.z *= 0.9;
    } else {
      qEase = Math.min(1, qEase + dt * 0.7);
      bee.steer(v3.set(P.x - ux * qBack, FLY + bob + (phase === 'over' ? -0.6 : 0), P.z - uz * qBack), { t, ease: 0.03 + qEase * qEase * 0.97, face: ahead, faceAmount: 1 });
      bee.body.rotation.z = THREE.MathUtils.clamp(-P.va * 0.25, -0.5, 0.5);
    }
    bee.bee.scale.setScalar(0.6);
    bee.bee.visible = P.inv > 0 ? Math.floor(t * 20) % 2 === 0 : phase !== 'over';

    // over a patch with nectar left, the swarm works it
    let drinking: Patch | null = null;
    if (phase === 'forage') {
      for (const pt of patches) if (pt.n > 0 && (pt.x - P.x) ** 2 + (pt.z - P.z) ** 2 < (pt.r + 0.4) ** 2) { drinking = pt; pt.known = true; found(SPECIES[pt.sp].key); if (!today.flowers.includes(SPECIES[pt.sp].name)) today.flowers.push(SPECIES[pt.sp].name); }
    }
    drinkingNow = drinking;
    if (track.on && (phase !== 'forage' || !(patches[track.patch]?.n > 0))) track.on = false;
    let sipped = 0, pollenIn = 0;
    workedIn.fill(0);
    // ---- the swarm ----
    // In flight each bee keeps its slot round the lead bee. Over flowers each
    // one picks a flower of its own, lands on it and drinks, then hops to the
    // next: the more bees, the more flowers worked at once, and the faster a
    // patch is done. Midday and night, they're home: fanning at the door to
    // dry the nectar into honey, and the rest clustered round the hive.
    const home = phase === 'build' || phase === 'night';
    const kFly = 1 - Math.pow(0.004, dt), kHop = 1 - Math.pow(0.03, dt), kY = 1 - Math.pow(0.002, dt);
    let fanners = 0;
    swarm.forEach((b, bi) => {
      let tx: number, tz: number, ty = FLY + Math.sin(t * 3 + b.ph) * 0.07, ease = kFly;
      if (b.f && (!drinking || !drinking.at.includes(b.f))) { b.f.on--; b.f = null; }
      if (drinking) {
        b.hop -= dt;
        if (!b.f || b.f.n <= 0 || b.hop <= 0) {
          // somewhere new: a flower with nectar left, one nobody's on if there is one
          if (b.f) b.f.on--;
          let pick: Flower | null = null, best = Infinity;
          for (const f of drinking.at) {
            if (f.n <= 0 || f === b.f) continue;
            const score = f.on * 40 + (f.x - b.x) ** 2 + (f.z - b.z) ** 2 + Math.random() * 3;
            if (score < best) { best = score; pick = f; }
          }
          b.f = pick;
          if (pick) pick.on++;
          b.hop = rand(1.6, 3);
          b.landed = false;
        }
      }
      const f = b.f;
      if (f) {
        const ox = Math.sin(b.ph * 3.7) * 0.05, oz = Math.cos(b.ph * 2.3) * 0.05;
        tx = f.x + ox; tz = f.z + oz;
        const d = Math.hypot(b.x - tx, b.z - tz);
        ease = kHop;
        if (d < 0.1) {
          if (!b.landed) { b.landed = true; burst(tx, f.hy + 0.05, tz, 3, '#ffd27a', 0.7); }
          ty = f.hy * (1 - 0.25 * (1 - f.n / f.max)) + 0.05 + Math.abs(Math.sin(t * 9 + b.ph)) * 0.012;
          const spc = SPECIES[f.m];
          const take = Math.min(f.n, dt * 0.42 * spc.sip * (tierOf(spc.key) >= 3 ? 1.25 : 1) * (drinking?.danced ? 1.5 : 1));
          workedIn[f.m] += take;
          f.n -= take;
          if (take > 0 && !today.flowers.includes(spc.name)) today.flowers.push(spc.name); // for the night's story
          sipped += take * (1 - spc.pollen);
          // pollen-only flowers trade nectar for it; the rest give a little pollen on top
          pollenIn += take * (spc.pollen + (spc.pb ?? 0));
          if (Math.random() < dt * 0.8) burst(tx, f.hy + 0.08, tz, 1, '#ffd27a', 0.5);
        } else {
          b.landed = false;
          ty = f.hy + 0.12 + Math.min(1, d) * 0.45; // a little hop up and over
        }
      } else if (home) {
        // on the board round the hive. The first dozen fan at the door
        const fan = fanners < 12;
        const a = fan ? -0.95 + (fanners / 11) * 1.9 : ((bi * 2.39996) % (Math.PI * 2));
        if (fan) fanners++;
        const r = fan ? 1.02 : 0.95 + (bi % 3) * 0.08;
        tx = Math.sin(a) * r; tz = -Math.cos(a) * r;
        ty = fan ? 0.11 : 0.11 + (bi % 3) * 0.22;
        ease = kHop;
      } else {
        const s = slotPos(b);
        tx = s.x + Math.sin(t * 2.1 + b.ph) * 0.06; tz = s.z + Math.cos(t * 2.7 + b.ph) * 0.06;
      }
      const dx = tx - b.x, dz = tz - b.z;
      b.x += dx * ease;
      b.z += dz * ease;
      b.y += (ty - b.y) * kY;
      // face the way it's going over flowers; at home, face the hive
      if (home && !f) b.yaw = yawOf(-b.x, -b.z);
      else if (f && !b.landed && dx * dx + dz * dz > 0.0004) {
        let da = yawOf(dx, dz) - b.yaw;
        da = Math.atan2(Math.sin(da), Math.cos(da));
        b.yaw += da * Math.min(1, dt * 10);
      } else if (!f) b.yaw = -P.a;
    });
    // the lead bee drinks too, a little, alongside the rest
    if (drinking && swarm.length) {
      const f = drinking.at.find((x) => x.n > 0);
      if (f) { const take = Math.min(f.n, dt * 0.35); f.n -= take; sipped += take; }
    }

    // ---- nectar: what the bees drank this frame ----
    if (sipped > 0) {
      const before = Math.floor(nectar);
      nectar += sipped * (breed === 'ligustica' ? 1.1 : 1); // Italians: big honey makers
      if (Math.floor(nectar) > before) today.gathered += Math.floor(nectar) - before;
    }
    // pollen is the young's food: every 3 is another bee tonight
    pollen += pollenIn;
    if (drinking) {
      tagPatch = drinking; tagT = 1.4;
      if (!drank++ && !learned('fly') && !coach) toast('Stay over the flowers. The bees drink while you wait', true);
      if (track.on && drinking === patches[track.patch]) track.on = false; // there: the trail's done its job
      learn('fly');
      dotN += sipped; dotP += pollenIn;
    } else {
      // coming up to one: its tag says what it's worth before you land
      let near: Patch | null = null, nd = Infinity;
      if (phase === 'forage') for (const pt of patches) { const d = Math.hypot(pt.x - P.x, pt.z - P.z) - pt.r; if (pt.n > 0 && d < 6 && d < nd) { nd = d; near = pt; } }
      if (near) { tagPatch = near; tagT = 1.4; } else tagT = Math.max(0, tagT - dt);
    }
    workedIn.forEach((w, i) => {
      if (!w) return;
      const key = SPECIES[i].key, before = tierOf(key);
      save.worked[key] = (save.worked[key] || 0) + w;
      if (tierOf(key) > before && before > 0) levelUp(key);
    });
    for (const pt of patches) {
      if (pt.n <= 0) continue;
      const spc = SPECIES[pt.sp];
      if (phase === 'forage') {
        // borage fills back up once the bees move off; apple blossom goes over whether it's drunk or not
        if (spc.refill) for (const f of pt.at) if (f.on === 0 && f.n < f.max) f.n = Math.min(f.max, f.n + (dt * f.max) / 20);
        if (spc.fade) for (const f of pt.at) f.n = Math.max(0, f.n - (dt * f.max) / 38);
      }
      pt.n = pt.at.reduce((a, f) => a + Math.max(0, f.n), 0);
      // flowers go over as they're drunk
      for (const f of pt.at) {
        const left = f.max ? Math.max(0, f.n) / f.max : 0;
        if (Math.abs(left - f.shown) > 0.2 || (left === 0 && f.shown !== 0)) { f.shown = left; wilt(f, 1 - left); }
      }
      if (pt.n <= 0.01) {
        pt.n = 0;
        pt.at.forEach((f) => { f.n = 0; if (f.shown !== 0) { f.shown = 0; wilt(f, 1); } });
        toast(`That's the ${SPECIES[pt.sp].name} done`);
        learn('drink');
        nextDance = Math.min(nextDance, 0.5);
      }
    }
    drinkK += ((drinking ? 1 : 0) - drinkK) * Math.min(1, dt * 4);
    if (phase === 'forage') {
      // a patch you've flown near is on the map from then on
      for (const pt of patches) if (!pt.known && (pt.x - P.x) ** 2 + (pt.z - P.z) ** 2 < 8 * 8) pt.known = true;
      if (patches.every((pt) => pt.n <= 0)) { toast('Every patch is dry. Home early'); goHome(); }
    }

    // ---- the dance: when the swarm's not drinking, a forager shows it where to go next ----
    if (phase === 'forage') {
      // the free one on the first morning comes by itself, once, so you see what it is
      if (!dance.on && !drinking && !learned('dance') && !coach && waggles > 0 && (nextDance -= dt) <= 0) callDance();
    } else dance.on = false;
    let dancer: ReturnType<typeof dancePose> | null = null;
    if (dance.on) {
      dance.t += dt;
      const fly = 0.45, laps = DANCE_LAP * DANCE_LAPS;
      if (dance.t < fly) {
        // out of the swarm and down onto the grass
        const p0 = dancePose(0), k = dance.t / fly;
        dancer = { ...p0, x: P.x + (p0.x - P.x) * k, z: P.z + (p0.z - P.z) * k, run: false };
      } else if (dance.t < fly + laps) {
        dancer = dancePose(dance.t - fly);
        if ((dancer.x - dance.lx) ** 2 + (dancer.z - dance.lz) ** 2 > 0.045 ** 2) {
          trail(dancer.x, dancer.z, dancer.run ? '#ffc23d' : '#8a7a58', dancer.run ? 3.2 : 1.6);
          dance.lx = dancer.x; dance.lz = dancer.z;
        }
        // once the first waggle run's done, it's yours to read. The very
        // first dance ever shows the way itself, so you know what to look for
        if (dance.read < 0 && dance.t > fly + DANCE_LAP * 0.45) {
          if (!learned('dance')) {
            learn('dance'); dance.beam = 0; dance.read = 1;
            const pt = patches[dance.patch];
            if (pt) { pt.danced = true; startTrack(pt); }
          }
          else { dance.read = 0; dance.ox = P.x; dance.oz = P.z; }
        }
      } else {
        dance.on = false;
        dance.after = 4; // a few seconds after it stops to set off
      }
    }
    // which way did the swarm go? Along the waggle run, it's read
    if (dance.read === 0 && phase === 'forage') {
      if (!dance.on && (dance.after -= dt) <= 0) dance.read = -1; // never set off: no harm done
      const dx = P.x - dance.ox, dz = P.z - dance.oz, go = Math.hypot(dx, dz);
      if (dance.read === 0 && go > READ_GO) {
        const pt = patches[dance.patch];
        const right = (dx * dance.ux + dz * dance.uz) / go >= READ_COS;
        const far = dance.bd > 30 ? 'a long way out' : dance.bd > 18 ? 'a fair way out' : 'not far';
        if (right && pt) {
          dance.read = 1; dance.beam = 0; misread = 0;
          pt.danced = true;
          startTrack(pt);
          burst(P.x, FLY + 0.4, P.z, 22, '#ffd27a', 2);
          toast(`Read it. ${SPECIES[pt.sp].name.charAt(0).toUpperCase()}${SPECIES[pt.sp].name.slice(1)}, ${far}${pt.watch ? `, and it's guarded` : ''}. Get on her trail and the bees fly faster, and drink quicker when they get there`, true);
          learn('read');
        } else {
          dance.read = -1;
          misread++;
          // twice wrong while still learning: show where it was pointing
          if (misread >= 2 && !learned('read') && pt) { dance.beam = 0; pt.known = true; misread = 0; toast("That's where it was pointing. Follow the straight part, the waggle, not the loops", true); }
          else toast('Not the way the waggle pointed', false);
        }
      }
    }
    if (dance.beam >= 0) {
      const was = dance.beam;
      dance.beam += dt * 26;
      const end = Math.min(dance.beam, dance.bd - patches[dance.patch]?.r);
      for (let d = Math.ceil(was / 0.7) * 0.7; d < end; d += 0.7) trail(dance.x + dance.ux * d, dance.z + dance.uz * d, '#ffd27a', 2.4, 0.1);
      if (dance.beam >= dance.bd) { dance.beam = -1; if (patches[dance.patch]) patches[dance.patch].known = true; }
    }
    nectar = Math.round(nectar * 100) / 100;

    // ---- what comes for the hive ----
    if (phase === 'defend') {
      if ((nextPrize -= dt) <= 0) { spawn('prize', randA(0.85)); nextPrize = 10 + Math.random() * 5; }
      if ((nextBee -= dt) <= 0) {
        // the hive sends out a new bee now and then, up to the colony's size
        nextBee = 3;
        if (swarm.length < base) setSwarm(swarm.length + 1);
      }
      if ((nextCloud -= dt) <= 0) {
        // somewhere along the half circle, but never on top of the swarm: it takes away ground, it doesn't ambush
        let a = 0, best = -1;
        for (let k = 0; k < 12; k++) {
          const tryA = (Math.random() * 2 - 1) * SWEEP * 0.85, gap = Math.abs(tryA - P.ta);
          if (gap > best) { best = gap; a = tryA; }
          if (gap > 0.75) break;
        }
        spray(Math.sin(a) * 22, -Math.cos(a) * 22, Math.sin(a) * (ARC + 0.2), -Math.cos(a) * (ARC + 0.2), 9);
        nextCloud = 999; // one spray an afternoon
        toast('Spray coming. Your bees won\'t fly through it, but anything that does slows down and gets weaker', true);
      }
    }

    aimDir(ux, uz);
    // ---- stings: a volley at a time, each one a drop of venom, when there's something to sting ----
    // Venom comes back once the swarm has stopped stinging for a moment. Run it
    // dry and it stops until a good part has come back, so it pauses rather than stutters
    if (fighting) {
      const cap = venomCap();
      volleyT -= dt;
      venomIdle += dt;
      if (venomIdle > 0.5) venom = Math.min(cap, venom + cap * venomFill * dt);
      if (dry && venom >= cap * 0.4) dry = false;
      if (volleyT <= 0 && !dry) {
        // whatever's nearest the line it's aimed along, inside the cone and in reach
        const tgt = aimTarget(), best = tgt ? Math.hypot(tgt.x - P.x, tgt.z - P.z) : 0;
        if (tgt) {
          volleyT = fireEvery;
          venomIdle = 0;
          venom = Math.max(0, venom - 1);
          if (venom <= 0) { dry = true; found('venom'); }
          const n = swarm.length + 1;
          const shotsN = Math.min(n, 24);
          const each = (dmg * n) / shotsN;
          for (let i = 0; i < shotsN && shots.length < MAX_SHOT; i++) {
            const from = i === 0 ? P : swarm[Math.floor(Math.random() * swarm.length)];
            const lead = best / 24;
            let sx = tgt.x + tgt.hx * tgt.v * lead - from.x, sz = tgt.z + tgt.hz * tgt.v * lead - from.z;
            const d = Math.hypot(sx, sz) || 1, sp = (Math.random() - 0.5) * 0.06;
            sx /= d; sz /= d;
            shots.push({ x: from.x, z: from.z, vx: (sx - sz * sp) * 24, vz: (sz + sx * sp) * 24, dmg: each, life: 0 });
          }
        }
      }
    }

    // ---- defences ----
    let gi = swarm.length; // guard bees are drawn after the swarm
    for (const tw of towers) {
      const s = SLOTS[tw.slot];
      if (tw.kind === 'guard') {
        const range = 5 + tw.lvl * 1.2;
        tw.cd -= dt;
        if (phase === 'defend' && tw.cd <= 0) {
          let tgt: Enemy | null = null, bd = range;
          for (const e of enemies) { if (!e.alive) continue; const d = Math.hypot(e.x - s.x, e.z - s.z); if (d < bd) { bd = d; tgt = e; } }
          if (tgt) {
            tw.cd = 0.7 / (1 + 0.35 * (tw.lvl - 1));
            const n = 1 + tw.lvl;
            for (let i = 0; i < n && shots.length < MAX_SHOT; i++) {
              const sx = tgt.x - s.x, sz = tgt.z - s.z, d = Math.hypot(sx, sz) || 1, sp = (Math.random() - 0.5) * 0.1;
              shots.push({ x: s.x, z: s.z, vx: (sx / d - (sz / d) * sp) * 24, vz: (sz / d + (sx / d) * sp) * 24, dmg: 0.8 + 0.4 * (tw.lvl - 1), life: 0 });
            }
          }
        }
        // the guards, circling their post
        const n = 1 + tw.lvl;
        for (let i = 0; i < n && gi < MAX_SWARM + MAX_GUARDS; i++, gi++) {
          const a = t * 1.6 + (i / n) * Math.PI * 2 + tw.slot;
          putInsect(swarmMesh, gi, s.x + Math.cos(a) * 0.9, FLY + 0.2 + Math.sin(t * 3 + i) * 0.08, s.z + Math.sin(a) * 0.9, 0.45, yawOf(-Math.sin(a), Math.cos(a)), 0.3, Math.sin(t * 50 + i));
        }
      } else if (tw.kind === 'trap' && tw.fill) {
        tw.fill.scale.y = Math.max(0.02, (tw.caught / trapCap(tw)) * 0.8);
        tw.fill.position.y = 0.06 + tw.fill.scale.y / 2;
      }
    }

    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i];
      s.x += s.vx * dt;
      s.z += s.vz * dt;
      s.life += dt;
      let gone = s.life > 2;
      if (!gone) {
        for (const e of enemies) {
          if (!e.alive) continue;
          const dx = s.x - e.x, dz = s.z - e.z;
          if (dx * dx + dz * dz < e.r * e.r * 1.4) {
            e.hp -= s.dmg;
            e.hit = 0.08;
            if (e.hp <= 0) kill(e);
            else if (Math.random() < 0.25) burst(s.x, FLY, s.z, 2, '#ffd27a', 1.5);
            gone = true;
            break;
          }
        }
      }
      if (gone) shots.splice(i, 1);
    }

    // ---- hornets: for the hive in the afternoon, for the swarm in the morning ----
    for (const e of enemies) {
      if (!e.alive) continue;
      e.t += dt;
      e.hit = Math.max(0, e.hit - dt);
      if (e.sick) e.sick = Math.max(0, e.sick - dt);
      // in the afternoon they go for the hive, but an Asian hornet that comes
      // close to the swarm goes for the bees instead: that's how they hunt
      const hunt = phase === 'defend' && (e.kind === 'hornet' || e.kind === 'scout') && (e.x - P.x) ** 2 + (e.z - P.z) ** 2 < 9;
      let gx = phase === 'defend' && !hunt ? 0 : P.x, gz = phase === 'defend' && !hunt ? 0 : P.z, pace = 1;
      // a patch's guards go round it, and only come for the swarm once it's close
      const gp = e.guard !== undefined && phase === 'forage' ? patches[e.guard] : null;
      if (gp && (P.x - gp.x) ** 2 + (P.z - gp.z) ** 2 > (gp.r + 5) ** 2) {
        const a = (e.ga ?? 0) + e.t * 0.6, rr = gp.r + 1.3;
        gx = gp.x + Math.cos(a) * rr; gz = gp.z + Math.sin(a) * rr; pace = 0.5;
      }
      const d = Math.hypot(e.x - gx, e.z - gz) || 1;
      let ix = (gx - e.x) / d, iz = (gz - e.z) / d;
      // stuck in propolis?
      let slowBy = 1;
      for (const tw of towers) {
        if (tw.kind !== 'patch') continue;
        const r = 1.4 + (tw.lvl - 1) * 0.5, s = SLOTS[tw.slot];
        if ((e.x - s.x) ** 2 + (e.z - s.z) ** 2 < r * r) slowBy = e.kind === 'giant' ? 0.6 : 0.3;
      }
      // spray gets them too: they slow down in it, and it wears them down while they're in it
      let sprayed = false;
      for (const c of clouds) {
        if (c.fade > 0.5 && (e.x - c.x) ** 2 + (e.z - c.z) ** 2 < c.r * c.r) { sprayed = true; slowBy = Math.min(slowBy, e.kind === 'giant' ? 0.8 : 0.5); break; }
      }
      if (e.kind === 'giant') {
        // it comes most of the way, then holds off, sending hornets in and lunging now and then
        const hold = ARC + 5;
        const want = d > hold + 0.5 ? d - e.v * slowBy * dt : hold - Math.max(0, Math.sin(e.t * 0.5)) ** 8 * 4.5;
        const k = want / d;
        e.x *= k; e.z *= k;
        if (phase === 'defend' && Math.random() < dt * 0.6) makeEnemy('hornet', e.x, e.z);
      } else {
        const tx = -iz, tz = ix; // across
        const w = e.weave * Math.cos(e.t * 2.2) * 1.6;
        const v = e.v * slowBy * pace;
        e.x += (ix * v + tx * w) * dt;
        e.z += (iz * v + tz * w) * dt;
        ix = ix * v + tx * w; iz = iz * v + tz * w;
      }
      const hl = Math.hypot(ix, iz) || 1;
      e.hx += (ix / hl - e.hx) * Math.min(1, dt * 6);
      e.hz += (iz / hl - e.hz) * Math.min(1, dt * 6);
      if (!fighting) continue;
      if (sprayed) {
        e.hp -= SPRAY_DMG * dt;
        e.sick = 0.25;
        if (e.hp <= 0) { kill(e); continue; }
      }
      // traps
      if (e.kind !== 'giant') {
        const tr = towers.find((tw) => tw.kind === 'trap' && tw.caught < trapCap(tw) && (e.x - SLOTS[tw.slot].x) ** 2 + (e.z - SLOTS[tw.slot].z) ** 2 < 0.9 * 0.9);
        if (tr) { tr.caught++; kill(e); continue; }
      }
      if (phase === 'defend' && Math.hypot(e.x, e.z) < 0.9 + e.r * 0.5) { hitHive(e); continue; }
      const rr = e.r + 0.3;
      if ((e.x - P.x) ** 2 + (e.z - P.z) ** 2 < rr * rr) {
        lose(e.x, e.z);
        e.hp -= 2;
        if (e.kind !== 'giant' && e.kind !== 'prize') { e.alive = false; burst(e.x, FLY, e.z, 8, '#f1c040'); }
        else if (e.hp <= 0) kill(e);
      } else {
        for (let i = swarm.length - 1; i >= 0; i--) {
          const b = swarm[i];
          if ((e.x - b.x) ** 2 + (e.z - b.z) ** 2 < (e.r + 0.18) ** 2) {
            swarm.splice(i, 1);
            today.lost++;
            remember(b.w, 'Lost defending the hive');
            reslot();
            burst(b.x, FLY, b.z, 10, '#e9a21a');
            e.hp -= 2;
            if (e.hp <= 0) { kill(e); break; }
          }
        }
      }
    }
    for (let i = enemies.length - 1; i >= 0; i--) if (!enemies[i].alive) { dropSprites(enemies[i]); enemies.splice(i, 1); }

    // ---- honey: flies home to the hive ----
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      const dist = Math.hypot(d.x, d.z) || 1;
      const pull = dist > 12 ? 30 : 14;
      d.vx += (-d.x / dist) * pull * dt;
      d.vz += (-d.z / dist) * pull * dt;
      d.vx *= 1 - dt * 1.2;
      d.vz *= 1 - dt * 1.2;
      d.x += d.vx * dt;
      d.z += d.vz * dt;
      d.y = FLY + 0.3 + Math.min(1, dist / 6) * 0.4;
      d.spin += dt * 4;
      if (dist < 0.7) {
        if (phase !== 'menu') { honey++; heat = Math.min(1, heat + 0.035 * (1 + save.up.heat * 0.2)); }
        burst(d.x, 1, d.z, 4, '#f0a92a', 1.2);
        drops.splice(i, 1);
      }
    }

    // ---- spray: drifts in and sits; a bee lost every so often while the swarm's in it ----
    for (let i = clouds.length - 1; i >= 0; i--) {
      const c = clouds[i];
      const dx = c.tx - c.x, dz = c.tz - c.z, d = Math.hypot(dx, dz);
      if (d > 0.1) { c.x += (dx / d) * Math.min(d, 2.4 * dt); c.z += (dz / d) * Math.min(d, 2.4 * dt); }
      else if ((c.hold -= dt) <= 0) c.fade -= dt * 0.5;
      if (c.fade < 1) c.fade -= dt * 0.5;
      c.sprites.forEach((s) => {
        const u = s.userData.o;
        s.position.set(c.x + u.x + Math.sin(t * 0.7 + u.p) * 0.2, FLY + u.y, c.z + u.z);
        s.scale.setScalar(u.s * (1 + Math.sin(t + u.p) * 0.05));
        s.material.opacity = 0.5 * Math.max(0, c.fade);
      });
      const inIt = fighting && !c.wall && c.fade > 0.5 && (P.x - c.x) ** 2 + (P.z - c.z) ** 2 < c.r * c.r;
      if (inIt) {
        c.tick -= dt;
        if (c.tick <= 0) { c.tick = 0.7; P.inv = 0; lose(P.x, P.z); }
        if (!c.warned) {
          c.warned = true;
          toast(`In the spray. Fly out of it${heatOn() && heat >= 1 ? `, or ${coarse ? 'the heat ball' : 'Space'} burns it off` : ''}`, true);
        }
      } else c.tick = 0.9; // a moment's grace on the way in, to get out again
      // the ground marker turns slowly, and pulses while the spray's on its way or the swarm's in it
      const on = Math.max(0, Math.min(1, c.fade * 1.5 - 0.3));
      const pulse = d > 0.1 || inIt ? 0.5 + Math.sin(t * (inIt ? 14 : 6)) * 0.5 : 0.6;
      (c.mark.material as THREE.MeshBasicMaterial).opacity = (0.55 + pulse * 0.4) * on;
      c.mark.rotation.y = t * 0.25;
      if (c.fade <= 0) { clearCloud(c); clouds.splice(i, 1); }
    }

    // ---- the heat ball ----
    const hm = heatMesh.material as THREE.MeshBasicMaterial;
    if (heatT >= 0) {
      heatT += dtRaw;
      const k = heatT / 1.0;
      heatMesh.position.set(P.x, FLY, P.z);
      heatMesh.scale.setScalar(0.5 + k * 13);
      hm.opacity = Math.max(0, 1 - k) * 0.85;
      for (const b of swarm) { b.x += (P.x - b.x) * 0.2 * (1 - k); b.z += (P.z - b.z) * 0.2 * (1 - k); }
      if (k >= 1) heatT = -1;
    } else hm.opacity = 0;

    // sparks
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.life += dt;
      if (s.life > s.max) { sparks.splice(i, 1); continue; }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      s.vy -= 4 * dt * (s.g ?? 1);
    }

    // ---------- draw ----------
    const homeNow = phase === 'build' || phase === 'night';
    swarm.forEach((b, i) => {
      if (b.landed) {
        // head down in the flower, wings still but for the odd flick
        putInsect(swarmMesh, i, b.x, b.y, b.z, 0.5, b.yaw, Math.sin(t * 2 + b.ph) * 0.08, -0.75 + Math.max(0, Math.sin(t * 3 + b.ph * 5) - 0.85) * 4, -0.35);
      } else if (b.f) {
        putInsect(swarmMesh, i, b.x, b.y, b.z, 0.5, b.yaw, 0, Math.sin(t * 50 + b.ph));
      } else if (homeNow) {
        // fanning: tail up, wings going hard
        const fan = i < 12 && Math.hypot(b.x, b.z) < 1.1 && b.y < 0.2;
        putInsect(swarmMesh, i, b.x, b.y, b.z, 0.5, b.yaw, 0, fan ? Math.sin(t * 70 + b.ph) : -0.7 + Math.sin(t * 4 + b.ph) * 0.1, fan ? -0.2 : 0);
      } else {
        putInsect(swarmMesh, i, b.x, b.y, b.z, 0.5, b.yaw, THREE.MathUtils.clamp(-P.va * 0.3, -0.6, 0.6), Math.sin(t * 50 + b.ph));
      }
    });
    if (dancer) {
      // on the grass, buzzing its wings and shaking its body through the waggle run
      const k = Math.min(1, dance.t / 0.45);
      putInsect(swarmMesh, gi++, dancer.x, FLY + (0.13 - FLY) * k, dancer.z, 0.55, yawOf(dancer.hx, dancer.hz), dancer.run ? dancer.lat * 5 : 0, dancer.run ? Math.sin(t * 90) * 0.5 + 0.5 : -0.6 + Math.sin(t * 30) * 0.2);
    }
    swarmMesh.ab.count = swarmMesh.front.count = gi;
    swarmMesh.wings.count = gi * 2;
    // each kind in its own model: wasps, European hornets, and the Asian hornet for the rest
    const used = new Map(foeSets.map((m) => [m, 0]));
    enemies.forEach((e) => {
      const y = FLY + Math.sin(e.t * 4) * 0.08 + (e.kind === 'giant' ? 0.9 : e.kind === 'prize' ? 0.2 : 0);
      const set = e.kind === 'wasp' || (e.kind === 'prize' && !hornetsOut()) ? waspMesh : e.kind === 'euro' ? euroMesh : enemyMesh;
      const i = used.get(set)!;
      used.set(set, i + 1);
      // nose down, swooping in: from above that shows the striped back as well as the face. Wasps' wings beat faster
      // far off they'd be a few pixels against the hedge, so they're drawn bigger out there and true size by the time they're close
      const far = THREE.MathUtils.clamp(camera.position.distanceTo(v3.set(e.x, y, e.z)) / 16, 1, 2.2);
      putInsect(set, i, e.x, y, e.z, e.scale * 1.35 * far, yawOf(e.hx, e.hz), Math.sin(e.t * 5) * 0.12, Math.sin(t * (set === waspMesh ? 60 : 46) + e.t * 3), -0.22);
      col.set(e.kind === 'scout' ? '#ffd890' : '#ffffff');
      if (e.kind === 'prize') col.setScalar(1.5);
      if (e.sick) col.multiply(SICK); // sprayed: a sickly green, the spray's own colour
      if (e.hit > 0) col.setScalar(2.2);
      set.ab.setColorAt(i, col);
      if (e.tag) {
        // grows with distance, so it reads the same far off as close up
        const k = THREE.MathUtils.clamp(camera.position.distanceTo(v3.set(e.x, y, e.z)) / 11, 1, 1.8);
        e.tag.position.set(e.x, y + 0.75 + 0.3 * k, e.z);
        e.tag.scale.set(2.2 * k, 0.55 * k, 1);
      }
      if (e.glow) {
        e.glow.position.set(e.x, y, e.z);
        e.glow.material.opacity = 0.4 + Math.sin(t * 5) * 0.12;
      }
    });
    for (const [set, n] of used) {
      set.ab.count = set.front.count = n;
      if (set.eyes) set.eyes.count = n;
      set.wings.count = n * 2;
      if (set.ab.instanceColor) set.ab.instanceColor.needsUpdate = true;
    }
    for (const set of [swarmMesh, ...foeSets]) {
      set.ab.instanceMatrix.needsUpdate = true;
      set.front.instanceMatrix.needsUpdate = true;
      set.wings.instanceMatrix.needsUpdate = true;
      if (set.eyes) set.eyes.instanceMatrix.needsUpdate = true;
    }
    shots.forEach((s, i) => {
      q.setFromAxisAngle(UP, yawOf(s.vx, s.vz));
      m4.compose(v3.set(s.x, FLY, s.z), q, s3.setScalar(1));
      shotMesh.setMatrixAt(i, m4);
    });
    shotMesh.count = shots.length;
    shotMesh.instanceMatrix.needsUpdate = true;
    drops.forEach((d, i) => {
      e3.set(0.2, d.spin, 0, 'XYZ');
      q.setFromEuler(e3);
      m4.compose(v3.set(d.x, d.y, d.z), q, s3.setScalar(1));
      dropMesh.setMatrixAt(i, m4);
    });
    dropMesh.count = drops.length;
    dropMesh.instanceMatrix.needsUpdate = true;
    sparks.forEach((s, i) => {
      sparkPos.set([s.x, s.y, s.z], i * 3);
      const k = 1 - s.life / s.max;
      sparkCol.set([s.col.r * k * 2, s.col.g * k * 2, s.col.b * k * 2], i * 3);
    });
    sparkGeo.setDrawRange(0, sparks.length);

    // the meadow's life: pollen over the patches, dust in the sun, butterflies, the swarm's shadow
    const morningish = phase === 'forage' || phase === 'home' ? 1 : phase === 'menu' ? 0.4 : 0.15;
    patches.forEach((pt, p) => {
      const glow = (pt.known ? 1 : 0.22) * (pt.n / pt.max) * morningish;
      for (let i = 0; i < MOTES; i++) {
        const m = moteSeed[p * MOTES + i], f = (t * 0.22 + m.ph) % 1, j = (p * MOTES + i) * 3;
        motePos[j] = pt.x + Math.cos(m.a + f * 2) * m.d * pt.r * 0.8;
        motePos[j + 1] = 0.7 + f * 3.2;
        motePos[j + 2] = pt.z + Math.sin(m.a + f * 2) * m.d * pt.r * 0.8;
        const b = glow * Math.sin(f * Math.PI) * 1.6;
        col.set(SPECIES[pt.sp].mote);
        moteCol[j] = col.r * b; moteCol[j + 1] = col.g * b; moteCol[j + 2] = col.b * b;
      }
    });
    moteGeo.setDrawRange(0, patches.length * MOTES);
    moteGeo.attributes.position.needsUpdate = true;
    moteGeo.attributes.color.needsUpdate = true;
    const fx = camOff.x, fz = camOff.z - ARC;
    airSeed.forEach((a, i) => {
      // they drift with the breeze, and wrap round the view
      const x = a.x + t * 0.25 + Math.sin(t * 0.3 + a.ph) * 0.6, z = a.z + Math.cos(t * 0.23 + a.ph) * 0.6;
      airPos[i * 3] = fx + ((((x - fx) % 36) + 54) % 36) - 18;
      airPos[i * 3 + 1] = a.y + Math.sin(t * 0.5 + a.ph) * 0.25;
      airPos[i * 3 + 2] = fz + ((((z - fz) % 30) + 54) % 30) - 24;
    });
    airGeo.attributes.position.needsUpdate = true;
    airMat.opacity = 0.45 * THREE.MathUtils.clamp(1.15 - todShown, 0, 1);
    cloud.value = THREE.MathUtils.clamp(1.2 - todShown, 0, 1);
    butterflies.forEach((b, i) => {
      if (Math.abs(b.x - fx) > 20 || b.z - fz > 8 || b.z - fz < -28) { b.x = fx + rand(-14, 14); b.z = fz + rand(-24, -4); }
      const tt = t * 0.5 + b.ph;
      const x = b.x + Math.sin(tt) * 2.2 + Math.sin(tt * 2.3) * 0.6, z = b.z + Math.cos(tt * 0.8) * 2.2;
      const dx = Math.cos(tt) * 2.2 + Math.cos(tt * 2.3) * 1.4, dz = -Math.sin(tt * 0.8) * 1.76;
      b.g.position.set(x, 0.6 + Math.abs(Math.sin(t * 2.2 + i)) * 0.5, z);
      b.g.rotation.y = Math.atan2(dx, dz);
      const flap = 0.15 + (Math.sin(t * 13 + i * 2) * 0.5 + 0.5) * 1.1;
      b.wings[0].rotation.z = flap;
      b.wings[1].rotation.z = -flap;
      b.g.visible = todShown < 1.1;
    });
    shadow.position.set(P.x, 0.03, P.z + 0.35);
    shadow.scale.set(2.2 + swarm.length * 0.04 + drinkK, 1.6 + swarm.length * 0.03 + drinkK, 1);
    (shadow.material as THREE.MeshBasicMaterial).opacity = 0.28 * (1 - Math.max(0, todShown - 1) * 2);
    sparkGeo.attributes.position.needsUpdate = true;
    sparkGeo.attributes.color.needsUpdate = true;
    // the rings glow at midday, and show where something's built the rest of the time
    rings.forEach((r, i) => {
      const built = towers.some((tw) => tw.slot === i);
      const on = i === radialSlot;
      const pulse = o.reduceMotion ? 0.7 : 0.55 + Math.sin(t * 4 + i) * 0.25;
      (r.material as THREE.MeshBasicMaterial).opacity = !ringOpen(i) ? 0 : phase === 'build' ? (on ? 1 : built ? 0.35 : pulse) : 0;
      const empty = phase === 'build' && ringOpen(i) && !built;
      (sockets[i].fill.material as THREE.MeshBasicMaterial).opacity = empty ? (on ? 0.32 : 0.12) : 0;
      (sockets[i].plus.material as THREE.MeshBasicMaterial).opacity = empty && !on ? pulse : 0;
    });
    // the reach of what's being looked at
    reach.visible = phase === 'build' && !!reachOf && (!elRadial.hidden || !elPop.hidden);
    if (reach.visible && reachOf) {
      const s = SLOTS[reachOf.slot];
      reach.position.set(s.x, 0, s.z);
      const k = reach.scale.x + (reachOf.r - reach.scale.x) * Math.min(1, dtRaw * 14);
      reach.scale.set(k, 1, k);
    } else reach.scale.set(0.5, 1, 0.5);
    if (!elRadial.hidden) placeRadial();

    // the first day's coach, its beam of light, and the dance's trail
    coachTick(dt);
    beaconTick(dtRaw, t);
    track.fade += ((track.on ? 1 : 0) - track.fade) * Math.min(1, dtRaw * (track.on ? 3 : 1.6));
    lane.visible = track.fade > 0.01;
    if (lane.visible) {
      laneMat.uniforms.uT.value = t;
      laneMat.uniforms.uBoost.value = boost;
      laneMat.uniforms.uFade.value = track.fade;
    }
    if (boost > 0.6) boostT += dt;
    boostShown += (boost - boostShown) * Math.min(1, dtRaw * 6);
    if (boost > 0.5 && !boostWas) {
      // onto the trail: a rush of gold, and the swarm picks up
      boostWas = true;
      burst(P.x, FLY, P.z, 24, '#ffe08a', 3.2);
      if (!o.reduceMotion) shake = Math.max(shake, 0.18);
      learn('lane');
    } else if (boost < 0.2) boostWas = false;
    if (boostShown > 0.3 && !o.reduceMotion) {
      // gold left hanging in the air behind every few bees, so the swarm streaks
      for (let k = 0; k < 4; k++) { const b = swarm[Math.floor(Math.random() * swarm.length)]; if (b) trail(b.x, b.z, '#ffd27a', 0.5, b.y); }
      trail(P.x, P.z, '#fff1c4', 0.6, FLY);
    }
    elSpeed.style.opacity = o.reduceMotion ? '0' : (boostShown * 0.9).toFixed(3);
    const fov = baseFov + (o.reduceMotion ? 0 : boostShown * 7);
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }

    // the view: out over the meadow with the swarm in the morning, back at the hive after
    const followMeadow = phase === 'forage' || phase === 'home';
    const ox = followMeadow ? P.x : 0, oz = followMeadow ? P.z + ARC : 0;
    const kc = 1 - Math.pow(0.02, dtRaw);
    camOff.x += (ox - camOff.x) * kc;
    camOff.z += (oz - camOff.z) * kc;
    shake = Math.max(0, shake - dtRaw);
    const sh = o.reduceMotion ? 0 : shake * shake * 0.5;
    camPull.lerp(phase === 'build' ? buildPull : v0, 1 - Math.pow(0.03, dtRaw));
    camera.position.set(camBase.x + camOff.x + camPull.x + (Math.random() - 0.5) * sh, camBase.y + camPull.y, camBase.z + camOff.z + camPull.z);
    for (const s of skies) s.position.x = camOff.x;
    // in a fight the view swings part way round the hive after the swarm, so
    // whatever it's turned to meet is in front of it, not at the edge
    camYaw += ((phase === 'defend' ? P.a * camTurn() : 0) - camYaw) * (1 - Math.pow(0.08, dtRaw));
    qYaw.setFromAxisAngle(UP, -camYaw);
    camera.position.applyQuaternion(qYaw);
    camera.quaternion.copy(camQ).premultiply(qYaw);
    // the sky turns with it, nearly: it's far off, but the photo has edges
    for (const s of skies) {
      const sa = -camYaw * 0.88, sz = s.position.z;
      s.position.x = camOff.x * Math.cos(sa) + sz * Math.sin(sa);
      s.rotation.y = sa;
    }

    // HUD
    // one honey: what's banked plus what's been made today, so the number you see is the number you spend
    // (plus day 1's starter, at midday, so the number you see is the number you can spend)
    const honeyNow = save.bank + honey - today.honey0 + today.gift;
    let honeyShown = honeyNow;
    if (honeyRollT > 0) {
      honeyRollT = Math.max(0, honeyRollT - dtRaw);
      // holds while the first drops are in the air, then counts up as they land
      const k = THREE.MathUtils.clamp((1 - honeyRollT / HONEY_ROLL - 0.35) / 0.65, 0, 1);
      honeyShown = Math.round(honeyFrom + (honeyNow - honeyFrom) * k);
      if (necPour) elNec.textContent = String(Math.round(necPour * (1 - k)));
      if (honeyRollT === 0) { bump(elHoney.parentElement!, honeyNow >= honeyFrom); necPour = 0; }
    } else necPour = 0;
    elHoney.textContent = String(honeyShown);
    elHive.textContent = String(Math.ceil(hiveHp));
    elHive.parentElement!.classList.toggle('is-out', hiveHp <= 5);
    elBees.textContent = String(swarm.length + 1);

    // what's happening, shown where it happens
    const onStage = hud.classList.contains('is-playing') && phase !== 'over';
    const rr = o.root.getBoundingClientRect();
    const at = (x: number, y: number, z: number) => { const p = project(x, y, z); return { x: ((p.x + 1) / 2) * rr.width, y: ((1 - p.y) / 2) * rr.height, on: p.z < 1 }; };
    const bees = swarm.length + 1;
    // the label over the patch you're on: what it is, what's left, what you've had, and how close the next bee is
    const showTag = onStage && phase === 'forage' && tagPatch && tagT > 0;
    elTag.classList.toggle('is-on', !!showTag);
    if (showTag && tagPatch) {
      const pt = tagPatch, spc = SPECIES[pt.sp], g = GUIDE.find((x) => x.key === spc.key);
      const q = at(pt.x, 2.2, pt.z);
      const tw = elTag.offsetWidth / 2 + 8, tx = THREE.MathUtils.clamp(q.x, tw, rr.width - tw);
      elTag.style.transform = `translate(${tx}px, ${q.y}px) translate(-50%, -100%)`;
      elTag.style.setProperty('--nub', `${THREE.MathUtils.clamp(q.x - tx, -tw + 18, tw - 18).toFixed(0)}px`);
      const dry = pt.at.every((f) => f.n <= 0.01);
      elTagName.textContent = g?.name ?? spc.name;
      const left = pt.max > 0 ? THREE.MathUtils.clamp(pt.n / pt.max, 0, 1) : 0;
      const on = drinkK > 0.5 && pt.at.some((f) => f.on > 0);
      const worth = pt.max >= 30 ? 'Very rich' : pt.max >= 20 ? 'Rich' : pt.max >= 12 ? 'Good' : 'A little';
      const pollenToo = spc.pollen > 0 || (spc.pb ?? 0) >= 0.1;
      const note = dry ? 'Drunk dry' : on ? `Drinking${pt.danced ? ' fast' : ''} · ${Math.max(1, Math.round(left * 100))}% left` : `${worth} nectar${spc.pollen >= 1 ? ' (all pollen)' : pollenToo ? ', and pollen' : ''}${pt.danced ? ' · you know the way in' : ''}`;
      if (elTagNote.textContent !== note) elTagNote.textContent = note;
      const guards = pt.watch ? enemies.filter((e) => e.alive && e.guard === patches.indexOf(pt)).length : 0;
      const risk = guards ? `${guards} on guard` : '';
      if (elTagRisk.textContent !== risk) elTagRisk.textContent = risk;
      elTag.classList.toggle('is-guarded', guards > 0);
      // new in the guide (or a level up): said here, with Read
      const fresh = tagNew === spc.key;
      if (elTagNew.hidden === fresh) elTagNew.hidden = !fresh;
      if (fresh) {
        const t = tierOf(spc.key), gf = gift(spc.key);
        const say = `${t > 1 ? `Level ${t} in the guide` : 'New in the guide'}${gf ? ` · read it for ${gf.label}` : ''}`;
        if (elTagNewT.textContent !== say) elTagNewT.textContent = say;
      }
      elTag.classList.toggle('is-new', fresh);
      elTagBar.style.transform = `scaleX(${left.toFixed(3)})`;
      elTag.classList.toggle('is-dry', dry);
      elTag.classList.toggle('is-drinking', !dry && drinkK > 0.5);
    }
    // spray's name, in the middle of its ring
    for (const c of clouds) {
      const show = onStage && c.fade > 0.4;
      c.tag.classList.toggle('is-on', show);
      // on its way, it's spray; once it's settled, how long until it clears
      const settled = Math.hypot(c.tx - c.x, c.tz - c.z) <= 0.1;
      const txt = settled && c.fade >= 1 ? `Spray · clears in ${Math.max(1, Math.ceil(c.hold))}` : 'Spray';
      if (c.tag.textContent !== txt) c.tag.textContent = txt;
      if (show) { const q = at(c.tx, 0.1, c.tz); c.tag.style.transform = `translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px) translate(-50%, -50%)`; }
    }
    // the haul, flying home
    const gathering = onStage && (phase === 'forage' || phase === 'home');
    elNecStat.hidden = !(gathering || necPour > 0); // nectar is only nectar until it's home, then it pours into the honey
    elBrood.hidden = !gathering;
    // the top bar only carries what matters now. The hive's health is by the hive in the
    // afternoon, the venom's round the swarm and its size floats over it, so none of them go up here
    elHive.parentElement!.hidden = true;
    elBees.parentElement!.hidden = !(onStage && (phase === 'forage' || phase === 'home' || phase === 'defend'));
    // the top bar says what each number is on the first day, then it's icons
    hud.classList.toggle('is-new', day <= 1);
    if (!gathering || o.reduceMotion) { dotN = 0; dotP = 0; }
    const nr = elNecStat.getBoundingClientRect(), cr = elBroodCell.getBoundingClientRect();
    const goal = { n: { x: nr.left - rr.left + 16, y: nr.top - rr.top + nr.height / 2 }, p: { x: cr.left - rr.left + cr.width / 2, y: cr.top - rr.top + cr.height / 2 } };
    const flyHome = (k: 'n' | 'p', amt: number) => {
      if (!tagPatch || dots.length >= 80) return false;
      const a = Math.random() * Math.PI * 2, r = Math.random() * 0.9;
      const q = at(tagPatch.x + Math.cos(a) * r, 0.6, tagPatch.z + Math.sin(a) * r), g = goal[k];
      const el = document.createElement('i');
      el.className = `hg-dot is-${k}`;
      elWorld.appendChild(el);
      dots.push({ el, k, amt, sx: q.x, sy: q.y, cx: q.x + (g.x - q.x) * 0.3 + (Math.random() - 0.5) * 140, cy: Math.min(q.y, g.y) - 40 - Math.random() * 90, t: -Math.random() * 0.3, dur: 0.8 + Math.random() * 0.35 });
      return true;
    };
    while (dotN >= 0.5 && flyHome('n', 0.5)) { dotN -= 0.5; flyN += 0.5; }
    while (dotP >= 0.1 && flyHome('p', 0.1)) { dotP -= 0.1; flyP += 0.1; }
    const now = performance.now();
    for (let i = dots.length - 1; i >= 0; i--) {
      const d = dots[i];
      d.t += dtRaw;
      const k = Math.max(0, d.t / d.dur);
      if (k >= 1 || !gathering) {
        d.el.remove(); dots.splice(i, 1);
        if (d.k === 'n') flyN -= d.amt; else flyP -= d.amt;
        // a little pulse where it lands, not one per dot
        const el = d.k === 'n' ? elNecStat : elBroodCell;
        if (gathering && now - fedAt[d.k] > 140) { fedAt[d.k] = now; el.classList.remove('is-fed'); void el.offsetWidth; el.classList.add('is-fed'); }
        continue;
      }
      const g = goal[d.k], e = k * k * 0.65 + k * 0.35, u = 1 - e;
      const x = u * u * d.sx + 2 * u * e * d.cx + e * e * g.x, y = u * u * d.sy + 2 * u * e * d.cy + e * e * g.y;
      d.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${(1.2 - e * 0.6).toFixed(2)})`;
      d.el.style.opacity = d.t < 0 ? '0' : String(Math.min(1, k * 6));
    }
    if (!dots.length) { flyN = 0; flyP = 0; }
    const shownP = Math.max(0, pollen - flyP - dotP), brood = Math.floor(shownP / 3 + 1e-6);
    if (!necPour) elNec.textContent = String(Math.floor(Math.max(0, nectar - flyN - dotN) + 1e-6));
    elBroodN.textContent = String(brood);
    elBroodFill.style.height = `${(((shownP / 3) % 1) * 100).toFixed(0)}%`;
    if (brood > broodWas && gathering) { bump(elBrood, true); elBroodCell.classList.remove('is-full'); void elBroodCell.offsetWidth; elBroodCell.classList.add('is-full'); }
    broodWas = brood;
    if (onStage && phase !== 'forage' && Math.abs(hiveHp - lastHp) > 0.01) {
      const d = hiveHp - lastHp;
      // beside the hive's bar, where the eye already is
      const br = elHiveBar.getBoundingClientRect();
      float(d < 0 ? `-${num(-d)}` : `+${num(d)}`, 0, 0, 0, d < 0 ? 'is-bad is-big' : 'is-good', { x: br.right - rr.left + 28 + (Math.random() - 0.5) * 16, y: br.top - rr.top + br.height / 2 });
      bump(elHive.parentElement!, d > 0);
      if (d < 0) { hurtT = 0.55; bump(elHiveBar, false); }
    }
    if (onStage && bees !== lastBees) {
      const d = bees - lastBees;
      float(d > 0 ? `+${d}` : `${d}`, P.x, FLY + 0.5, P.z, d > 0 ? 'is-good' : 'is-bad');
      bump(elBees.parentElement!, d > 0);
      bump(elBadge, d > 0);
    }
    lastHp = hiveHp; lastBees = bees;
    // the hive's health over the hive, with a pale trail that catches up so a hit reads as a chunk gone
    const showBar = onStage && (phase === 'defend' || (phase === 'home' && hiveHp < HIVE_HP)); // midday has the build bar there
    lagHp = lagHp < hiveHp ? hiveHp : lagHp + (hiveHp - lagHp) * Math.min(1, dtRaw * 2.5);
    const hf = hiveHp / HIVE_HP;
    elHiveBar.classList.toggle('is-on', showBar && phase !== 'forage');
    elHiveBar.classList.toggle('is-low', hf <= 0.3);
    elHiveBar.classList.toggle('is-mid', hf > 0.3 && hf <= 0.6);
    // each cell holds HIVE_HP / HIVE_CELLS: full, part full or empty, with
    // the pale trail behind showing what just went
    const per = HIVE_HP / HIVE_CELLS;
    elHiveCells.forEach((x, k) => {
      const v = THREE.MathUtils.clamp((hiveHp - k * per) / per, 0, 1), l = THREE.MathUtils.clamp((lagHp - k * per) / per, 0, 1);
      x.fill.style.transform = `scaleY(${v.toFixed(3)})`;
      x.lag.style.transform = `scaleY(${l.toFixed(3)})`;
      x.c.classList.toggle('is-empty', v <= 0);
    });
    elHiveNum.textContent = String(Math.ceil(hiveHp));
    // the venom left, as a ring on the grass under the swarm: there all afternoon,
    // and in the morning only while it's filling again
    const vf = venom / venomCap();
    const vOn = onStage && (phase === 'defend' || (phase === 'forage' && vf < 0.999));
    venomShow += ((vOn ? 1 : 0) - venomShow) * Math.min(1, dtRaw * 6);
    venomBack.visible = venomRing.visible = venomShow > 0.01;
    if (venomBack.visible) {
      const vs = 0.9 + 0.22 * Math.sqrt(swarm.length + 1);
      venomBack.position.set(P.x, 0.04, P.z);
      venomRing.position.set(P.x, 0.05, P.z);
      venomBack.scale.setScalar(vs);
      venomRing.scale.setScalar(vs);
      venomGeo.setDrawRange(0, Math.round(vf * VENOM_SEG) * 6);
      const pulse = o.reduceMotion ? 1 : 0.7 + Math.sin(t * 10) * 0.3;
      venomMat.color.copy(dry ? VENOM_DRY : VENOM_ON);
      venomMat.opacity = venomShow * (dry || vf < 0.25 ? pulse : 0.8);
      (venomBack.material as THREE.MeshBasicMaterial).opacity = venomShow * (dry ? 0.28 : 0.14);
    }
    // the aim: all afternoon, and in the morning only when something's in reach
    const fightingNow = onStage && (phase === 'defend' || phase === 'forage');
    const near = fightingNow && enemies.some((e) => e.alive && Math.hypot(e.x - P.x, e.z - P.z) < REACH());
    const aOn = fightingNow && (phase === 'defend' || near);
    aimShow += ((aOn ? 1 : 0) - aimShow) * Math.min(1, dtRaw * 6);
    aimMesh.visible = aimShow > 0.01;
    aimLock = aOn && !dry ? aimTarget() : null;
    if (aimMesh.visible) {
      aimMesh.position.set(P.x, 0.03, P.z);
      aimMesh.rotation.y = -Math.atan2(aimV0.x, -aimV0.z);
      aimMesh.scale.setScalar(phase === 'forage' ? 9 : 12);
      aimMat.opacity = aimShow * (dry ? 0.05 : aimLock ? 0.26 : 0.12);
    }
    lockShow += ((aimLock ? 1 : 0) - lockShow) * Math.min(1, dtRaw * 10);
    lockMesh.visible = lockShow > 0.01;
    if (aimLock) { lockMesh.position.set(aimLock.x, FLY - 0.35, aimLock.z); }
    if (lockMesh.visible) {
      // bigger further off, so it still reads down the meadow
      const far = 1.3 + Math.hypot(lockMesh.position.x - P.x, lockMesh.position.z - P.z) * 0.06;
      lockMesh.scale.setScalar(far * (o.reduceMotion ? 1 : 1 + Math.sin(t * 8) * 0.08));
      lockMat.opacity = lockShow * 0.85;
    }
    // the swarm's size over the swarm
    const sb = at(P.x, FLY + 0.75, P.z);
    elBadge.classList.remove('is-on'); // the count's in the top bar now
    elBadge.querySelector('b')!.textContent = String(bees);
    const bw = elBadge.offsetWidth / 2 + 8;
    elBadge.style.transform = `translate(${THREE.MathUtils.clamp(sb.x, bw, rr.width - bw)}px, ${Math.max(70, sb.y)}px) translate(-50%, -100%)`;
    for (let i = floats.length - 1; i >= 0; i--) {
      const fl = floats[i];
      fl.t += dtRaw;
      if (fl.t > 1.1) { fl.el.remove(); floats.splice(i, 1); continue; }
      const q = fl.px ?? at(fl.x, fl.y, fl.z);
      fl.el.style.transform = `translate(${q.x}px, ${q.y - fl.t * 46}px) translate(-50%, -50%) scale(${fl.t < 0.12 ? 0.6 + fl.t * 4 : 1})`;
      fl.el.style.opacity = String(fl.t < 0.7 ? 1 : 1 - (fl.t - 0.7) / 0.4);
    }
    // red at the edges when the hive's hit, and a slow pulse when it's nearly gone
    hurtT = Math.max(0, hurtT - dtRaw);
    const low = onStage && phase === 'defend' && hf <= 0.3 ? (o.reduceMotion ? 0.4 : 0.34 + Math.sin(t * 5) * 0.14) : 0;
    elHurt.style.opacity = String(Math.max(hurtT * 1.5, low));
    elHeatFill.style.transform = coarse ? `scaleY(${heat})` : `scaleX(${heat})`;
    elHeat.classList.toggle('is-full', heat >= 1);
    elHeat.style.display = heatOn() ? '' : 'none';
    if (elHeat instanceof HTMLButtonElement) elHeat.disabled = heat < 1 || !fighting || !heatOn();
    if (foesT > 0 && (foesT -= dtRaw) <= 0) hideFoes();
    elQueens.hidden = queens === 0;
    elQueens.querySelector('b')!.textContent = String(queens);
    if (cardT > 0 && (cardT -= dtRaw) <= 0) { elCard.classList.remove('is-on'); cardGap = 2.5; }
    // new guide finds wait for a lull: not while there's anything left to sting
    const lull = phase !== 'defend' || !enemies.some((e) => e.alive);
    if (cardT <= 0 && (cardGap -= dtRaw) <= 0 && cardQ.length && lull && !paused && hud.classList.contains('is-playing')) showCard(cardQ.shift()!);
    elClock.textContent = phase === 'forage' ? (stageT > 0 ? clock(`Day ${day}, morning`, stageT) : `Day ${day}, midday`)
        : phase === 'home' ? `Day ${day}, midday`
          : phase === 'build' ? `Day ${day}, midday`
            : phase === 'defend' ? `Day ${day}, afternoon · ${waves - wavesDone ? `${waves - wavesDone} ${waves - wavesDone === 1 ? 'wave' : 'waves'} to sundown` : 'last of them'}`
              : '';
    // the time left, as a bar that drains: red for the last 10 seconds, and
    // the last 5 of midday counted down big in the middle
    const timed = phase === 'forage' || phase === 'defend';
    // midday's clock is the Afternoon button: it fills as midday runs out, and goes when it's full
    if (phase === 'build') {
      const waiting = nudgeOn() || coachHold(), left = Math.max(0, Math.ceil(stageT));
      elGoFill.style.transform = `scaleX(${THREE.MathUtils.clamp(1 - stageT / BUILD_T, 0, 1).toFixed(4)})`;
      const say = waiting ? 'Waiting for you' : `Starts in 0:${String(left).padStart(2, '0')}`;
      if (elGoT.textContent !== say) elGoT.textContent = say;
      elGo.classList.toggle('is-low', !waiting && stageT <= 5);
    }
    elTime.classList.toggle('is-on', timed || !!elClock.textContent);
    elTime.classList.toggle('is-timed', timed);
    if (timed) {
      const frac = phase === 'forage' ? Math.min(1, Math.max(0, stageT) / forageT()) : 1 - wavesDone / Math.max(1, waves);
      elTimeFill.style.transform = `scaleX(${THREE.MathUtils.clamp(frac, 0, 1)})`;
      elTime.classList.toggle('is-low', phase !== 'defend' && stageT <= 10);
    }
    const cnt = phase === 'build' && stageT <= 5 ? Math.max(1, Math.ceil(stageT)) : 0;
    if (cnt !== countShown) {
      countShown = cnt;
      elCount.innerHTML = cnt ? `<small>${GUIDE.find((g) => g.key === foesToday()[0])!.name}s in</small>${cnt}` : '';
      elCount.classList.remove('is-tick');
      if (cnt) { void elCount.offsetWidth; elCount.classList.add('is-tick'); }
    }
    if (toastT > 0 && (toastT -= dtRaw) <= 0) elToast.classList.remove('is-on');
    // the message slot: something waiting cuts the one showing short, once it's had a second
    if (msgT > 0) { msgT -= dtRaw; msgOn += dtRaw; if (msgQ.length && msgOn > 1.1) msgT = Math.min(msgT, 0); }
    if (msgT <= 0 && msgQ.length) { const q = msgQ.shift()!; msgText = q.m; msgT = q.d; msgOn = 0; }

    // ---- the meadow: what to do, where the flowers are, how far you can go ----
    edgeT = Math.max(0, edgeT - dtRaw);
    const meadow = phase === 'forage' || phase === 'home';
    const live = patches.filter((pt) => pt.known && pt.n > 0);
    let aimAt: Patch | null = null;
    if (phase === 'forage' && !drinking) {
      const danced = patches[dance.patch];
      if (dance.read === 0) aimAt = null; // watch the dance, not the arrow
      else if (danced && danced.n > 0 && danced.danced) aimAt = danced;
      else for (const pt of live) if (!aimAt || (pt.x - P.x) ** 2 + (pt.z - P.z) ** 2 < (aimAt.x - P.x) ** 2 + (aimAt.z - P.z) ** 2) aimAt = pt;
    }
    waveMsgT = Math.max(0, waveMsgT - dtRaw);
    const hint = coach ? ''
      : phase === 'home' ? 'Back to the hive for midday'
      : phase === 'defend' ? (waveMsgT > 0 ? waveMsg : '')
      : phase !== 'forage' ? ''
        : edgeT > 0 ? "That's the hedge. The meadow stops here"
          : boost > 0.5 ? 'On her trail. The bees fly faster here'
          : track.on && !learned('lane') ? 'Get on the golden trail. The bees fly faster on it'
          : dance.read === 0 && patches[dance.patch] ? (learned('read') ? `A dance. It smells of ${SPECIES[patches[dance.patch].sp].name}` : `A dance. Fly the way its waggle run points`)
            : dance.on && patches[dance.patch] ? `A dance. It smells of ${SPECIES[patches[dance.patch].sp].name}`
            : drinking ? (learned('drink') ? '' : 'Stay here. The bees are drinking')
              : aimAt ? (learned('fly') ? '' : `Fly over the flowers and stay there. ${coarse ? 'Hold and push to fly' : 'The map shows the patches you know'}`)
                : waggles > 0 && learned('dance') && !learned('call') ? `Not sure where to go? Call a dance${coarse ? '' : ' with F'}`
                  : learned('dance') ? '' : 'Look about. A forager will be along';
    const news = msgT > 0;
    elHint.textContent = news ? msgText : hint;
    elHint.classList.toggle('is-news', news);
    camera.updateMatrixWorld();
    focusY = project(P.x, FLY, P.z).y * 0.5 + 0.5;
    // a pointer at the screen's edge when the flowers it's heading for are off it
    let arrowOn = false;
    if (aimAt) {
      const sx = v3.copy(project(P.x, FLY, P.z)).x, sy = v3.y;
      const pp = project(aimAt.x, 0.6, aimAt.z), behind = pp.z > 1;
      if (behind || Math.abs(pp.x) > 0.86 || Math.abs(pp.y) > 0.72) {
        const W = o.root.clientWidth, H = o.root.clientHeight;
        let dx = (behind ? -pp.x : pp.x) - sx, dy = (behind ? -pp.y : pp.y) - sy;
        const m = Math.max(Math.abs(dx) / 0.82, Math.abs(dy) / 0.62) || 1;
        dx /= m; dy /= m;
        const low = coach && !elCoach.hidden && !elCoach.classList.contains('is-top') ? -0.2 : -0.62; // clear of the coach's card
        const px = ((sx + dx) * 0.5 + 0.5) * W, py = (1 - ((THREE.MathUtils.clamp(sy + dy, low, 0.62)) * 0.5 + 0.5)) * H;
        const ax = THREE.MathUtils.clamp(px, 56, W - 56);
        elArrow.style.transform = `translate(${ax.toFixed(0)}px, ${py.toFixed(0)}px)`;
        (elArrow.firstElementChild as HTMLElement).style.transform = `rotate(${Math.atan2(-dy * H, dx * W).toFixed(3)}rad)`;
        elArrowName.textContent = SPECIES[aimAt.sp].name;
        arrowOn = true;
      }
    }
    elArrow.classList.toggle('is-on', arrowOn && !elMap.classList.contains('is-big')); // the big map shows the way itself
    // incoming waves: over the front runner while it's far off, pinned to the edge if it's off screen
    for (let i = incoming.length - 1; i >= 0; i--) {
      const { e, el, w, h } = incoming[i];
      if (!e.alive || phase !== 'defend' || Math.hypot(e.x, e.z) < ARC + 6) { dropIncoming(i); continue; }
      const p = project(e.x, FLY + 1.1, e.z), W = o.root.clientWidth, H = o.root.clientHeight;
      const behind = p.z > 1, sx = ((behind ? -p.x : p.x) + 1) / 2 * W, sy = (1 - (behind ? -p.y : p.y)) / 2 * H;
      // the box the tag keeps to: below the clock and the wave's line, clear of the bottom bar
      const x0 = 12 + w / 2, x1 = W - 12 - w / 2, y0 = 170, y1 = H - 140;
      const edge = behind || sx < x0 || sx > x1 || sy < y0 || sy > y1;
      el.classList.toggle('is-edge', edge);
      if (!edge) { el.style.transform = `translate(${sx.toFixed(0)}px, ${sy.toFixed(0)}px)`; continue; }
      // off screen: along the line from the middle towards them, to the box's edge, the arrow pointing their way
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, dx = sx - cx, dy = sy - cy;
      const k = Math.min(dx ? Math.abs((x1 - cx) / dx) : Infinity, dy ? Math.abs((y1 - cy) / dy) : Infinity);
      el.style.transform = `translate(${(cx + dx * k).toFixed(0)}px, ${(cy + dy * k).toFixed(0)}px)`;
      const a = Math.atan2(dy, dx), ux = Math.cos(a), uy = Math.sin(a);
      const r = 1 / Math.hypot(ux / (w / 2 + 9), uy / (h / 2 + 9)); // just outside the tag, all the way round
      el.style.setProperty('--a', `${(a - Math.PI / 2).toFixed(3)}rad`);
      el.style.setProperty('--r', `${r.toFixed(1)}px`);
    }
    elMap.classList.toggle('is-on', meadow);
    elMap.classList.toggle('is-dance', dance.beam >= 0);
    elCall.hidden = phase !== 'forage';
    elCall.disabled = waggles <= 0 || dance.on || dance.read === 0;
    elCall.classList.toggle('is-ask', waggles > 0 && !elCall.disabled && learned('dance') && !learned('call'));
    if (elCallN.textContent !== String(waggles)) elCallN.textContent = String(waggles);
    elCall.setAttribute('aria-label', waggles ? `Call a dance: ${waggles} left` : 'No dances left. Buy more at midday');
    if (meadow) drawMap(t, aimAt);
  };

  const start = () => {
    active = true;
    hud.classList.add('is-on');
    scene.add(bee.bee);
    bee.setReal(1);
    window.addEventListener('pointerdown', onTapFrom, true);
    window.addEventListener('keydown', onKeyFrom, true);
    window.addEventListener('pointerdown', onDown, { passive: false });
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    menu();
  };
  const stop = () => {
    active = false;
    hud.classList.remove('is-on', 'is-playing');
    window.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointerdown', onTapFrom, true);
    window.removeEventListener('keydown', onKeyFrom, true);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
  };

  // For tests/hive.test.ts only: the state a bot needs to see, and the moves it can make
  const probe = {
    P, enemies, patches, towers, today, save, mouseAt, RING_ORDER, TOWERS,
    get phase() { return phase; }, get day() { return day; }, get bees() { return swarm.length; }, get base() { return base; },
    get hp() { return hiveHp; }, get honey() { return honey; }, get mites() { return mites; }, get queens() { return queens; },
    get reducer() { return reducer; }, get place() { return place; }, get moves() { return moves; }, get heat() { return heat; },
    beginDays, canSpend, buyTower, buy, afternoon, heatBall,
  };
  return { scene, camera, start, stop, update, resize, view: () => (apOn ? ap3 : { scene, camera }), focus: () => (apOn ? ap3.focus() : focusY), probe };
}
