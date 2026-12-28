// What's in the game and what it costs: the bees' names and habits, the breeds,
// the hives, the beekeeper, the upgrades and the defences. Numbers and words only

import type { Run } from './saves';

// venom, counted in volleys: it runs down as the swarm stings and fills again
// once it stops, so the swarm can't run out for the day, only for a moment
export const VENOM0 = 24, VENOM_UP = 6, VENOM_FILL = 0.3; // the store, each upgrade's extra, and the share of it back a second

export type TowerKind = 'guard' | 'patch' | 'trap';

// Workers are all sisters, daughters of the queen. Names and habits are made
// up; the jobs by age and the lifespans are real
export const NAMES = ['Ada', 'Agnes', 'Babs', 'Bea', 'Beryl', 'Cass', 'Clem', 'Connie', 'Della', 'Dolly', 'Dot', 'Edie', 'Elsie', 'Enid', 'Fay', 'Flo', 'Freda', 'Gert', 'Greta', 'Gwen', 'Hattie', 'Hazel', 'Hilda', 'Ida', 'Irene', 'Jean', 'Jess', 'Joan', 'Kath', 'Kit', 'Lil', 'Lottie', 'Lou', 'Mabel', 'Madge', 'Mags', 'Maud', 'Nancy', 'Nell', 'Nora', 'Olive', 'Pam', 'Pat', 'Peggy', 'Rita', 'Rose', 'Ruby', 'Sal', 'Shirl', 'Sybil', 'Tess', 'Thea', 'Trudy', 'Una', 'Val', 'Vera', 'Vi', 'Wendy', 'Win', 'Wyn', 'Zelda', 'Bunty', 'Cissie', 'Dilys', 'Effie', 'Glad', 'Hester', 'Ivy', 'Josie', 'Lettice', 'Minnie', 'Ottilie', 'Pearl', 'Queenie', 'Renee', 'Sadie', 'Tilly', 'Violet', 'Winnie', 'Yvonne'];
export const QUEEN_NAMES = ['Matilda', 'Eleanor', 'Philippa', 'Isabella', 'Margaret', 'Catherine', 'Charlotte', 'Adelaide', 'Caroline', 'Augusta', 'Beatrice', 'Constance', 'Henrietta', 'Theodora', 'Alice', 'Joan', 'Cecily', 'Blanche', 'Edith', 'Emma', 'Maud', 'Sophia', 'Louisa', 'Arabella'];
export const NUMERALS = ['', ' II', ' III', ' IV', ' V', ' VI', ' VII', ' VIII', ' IX', ' X', ' XI', ' XII'];
export const TRAITS = [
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
export const habit = (t: number, age: number) => (age < 18 && TRAITS[t][2]) || TRAITS[t][1];
// what a worker does at her age, in a real summer colony
export const jobOf = (age: number) => (age <= 2 ? 'Cleaner' : age <= 11 ? 'Nurse' : age <= 17 ? 'Builder' : age <= 21 ? 'Guard' : 'Forager');
export const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];

// hive upgrades, bought with banked honey between runs (and at night)
export const UPGRADES = [
  { key: 'bees', name: 'Bigger colony', what: (l: number) => `Start with ${5 + (l + 1) * 2} bees. More bees carry more nectar home`, cost: (l: number) => 40 + l * 40, max: 5 },
  { key: 'stings', name: 'Bigger venom sacs', what: (l: number) => `Venom for ${Math.round((VENOM0 + (l + 1) * VENOM_UP) * 0.4)} seconds of stinging`, cost: (l: number) => 30 + l * 30, max: 5 },
  { key: 'heat', name: 'Warmer hive', what: (l: number) => `Heat ball charges ${(l + 1) * 20}% faster`, cost: (l: number) => 50 + l * 50, max: 4 },
  // a beekeeper's fix: mites that fall off the bees drop through the mesh and can't climb back
  { key: 'floor', name: 'Mesh floor', what: (l: number) => `Mites build up ${(l + 1) * 30}% slower`, cost: (l: number) => 60 + l * 60, max: 2 },
  // what beekeepers actually do about spray: get the farmer to ring first, and shut the bees in that day
  { key: 'farmer', name: 'Word with the farmer', what: (l: number) => (l === 0 ? 'The farmer rings before spraying. Half as much spray' : 'Bees shut in on spray days. No spray at the hive'), cost: (l: number) => 45 + l * 45, max: 2 },
] as const;

// defences, bought with honey at midday
export const TOWERS: Record<TowerKind, { name: string; what: string; cost: number[] }> = {
  guard: { name: 'Guard post', what: 'Guard bees that sting anything in reach', cost: [30, 40, 60] },
  patch: { name: 'Propolis', what: 'Sticky ground. Anything crossing it slows right down', cost: [20, 30, 160] },
  trap: { name: 'Hornet trap', what: 'A jar that catches the first few that come close', cost: [25, 35, 160] },
};
/** the last level of these waits for a harvest */
export const LAST: Partial<Record<TowerKind, { lvl: number; name: string; what: string }>> = {
  patch: { lvl: 3, name: 'Propolis bog', what: "Wider, and nothing small gets out of it" },
  trap: { lvl: 3, name: 'Bottomless trap', what: 'It empties itself between waves' },
};
// one new thing to build a day, so each gets learned: guard posts, propolis, then traps the day before the hornets
export const BUILD_DAY: Record<TowerKind, number> = { guard: 1, patch: 2, trap: 3 };
export const REDUCER_COST = 50;
// a forager's dances, bought at midday: a few at a time, called in the morning when you want one
export const DANCE_COST = 15, DANCE_PACK = 3, DANCE_MAX = 9;

// ---- a new colony: which bees, which hive, and the beekeeper ----
// Each kind of honeybee gets one small thing it's really known for. Colonies
// from before there was a choice are a local mix, with nothing extra
export type Breed = 'local' | 'amm' | 'buckfast' | 'carnica' | 'ligustica' | 'caucasica' | 'siciliana';
export type HiveKind = 'skep' | 'national' | 'wbc' | 'topbar';
export type Keeper = { hair: number; face: number; suit: number; looks: number; name?: string };
export const BREEDS: Record<Breed, { name: string; many: string; latin: string; col: string; band: string; trait: string; fact: string }> = {
  amm: { name: 'British black bee', many: 'British black bees', latin: 'Apis mellifera mellifera', col: '#4a3c30', band: '#1a130d', trait: 'Mornings last 5 seconds longer', fact: "Britain's own honeybee. Dark and hardy, and out foraging on cool, damp days when other bees stay in." },
  buckfast: { name: 'Buckfast', many: 'Buckfast bees', latin: 'Bred in Devon', col: '#c98a3a', band: '#2a1a0c', trait: 'Mites build up a quarter slower', fact: 'Bred by Brother Adam, a monk at Buckfast Abbey, to be gentle and to fight off disease.' },
  carnica: { name: 'Carniolan', many: 'Carniolan bees', latin: 'Apis mellifera carnica', col: '#9a8a76', band: '#231c15', trait: 'Starts with 2 extra bees', fact: 'From the Slovenian Alps. Quiet all winter, then the colony grows fast as soon as spring comes.' },
  ligustica: { name: 'Italian', many: 'Italian bees', latin: 'Apis mellifera ligustica', col: '#e9b44c', band: '#3a2410', trait: '10% more nectar from every flower', fact: 'The most widely kept honeybee in the world. Gentle, and makes a lot of honey.' },
  // these 2 come out of a large jar (`gifts.ts`)
  caucasica: { name: 'Caucasian', many: 'Caucasian bees', latin: 'Apis mellifera caucasica', col: '#8d8781', band: '#1c1917', trait: 'Propolis costs half as much', fact: 'From the mountains of Georgia. Gentle, with a very long tongue, and they put propolis on everything.' },
  siciliana: { name: 'Sicilian', many: 'Sicilian black bees', latin: 'Apis mellifera siciliana', col: '#5a4028', band: '#120c08', trait: '1 extra bee every night', fact: 'Dark bees from Sicily. In November, with the summer long gone, they still raise more young than Italian bees do.' },
  local: { name: 'Local mix', many: 'A local mix of bees', latin: 'Whatever turned up', col: '#d39a3c', band: '#24170b', trait: 'Nothing extra', fact: 'A bit of everything, like most bees in Britain.' },
};
export const BREED_PICKS: Breed[] = ['amm', 'buckfast', 'carnica', 'ligustica'];
export const RARE: Breed[] = ['caucasica', 'siciliana'];
// Hives are trade-offs, not upgrades: each is better at one thing and worse at
// another. The skep and the National are there from the start; the other two
// are bought once, with banked honey, and then every new colony can have one
export const HIVES: Record<HiveKind, { name: string; short: string; fact: string; up: string; down: string; cost: number }> = {
  national: { name: 'National', short: 'National', fact: 'The square cedar box most British beekeepers use.', up: 'The standard box', down: 'Nothing extra', cost: 0 },
  wbc: { name: 'WBC', short: 'WBC', fact: 'The white garden hive with the pointed roof. Double walls keep the bees warm.', up: 'The hive takes 15% less damage', down: '1 fewer ring to build on', cost: 80 },
  topbar: { name: 'Top bar', short: 'top bar hive', fact: 'A long box with bars across the top. The bees hang their own comb from each one.', up: '1 extra bee every night', down: '10% less honey from nectar', cost: 80 },
  skep: { name: 'Skep', short: 'skep', fact: "Woven straw, the old way. Lovely, and you can't open it to look inside.", up: 'Fills up sooner, so new queens come sooner', down: "You can't see the mites, or a queen cell", cost: 0 },
};
// the ring a WBC hasn't room for: the far right flank
export const WBC_NO_RING = 8;
export const HIVE_PICKS: HiveKind[] = ['national', 'wbc', 'topbar', 'skep'];
// "Carniolan bees in a WBC". Colonies from before the choice: a local mix in a skep
export const breedOf = (r: Run): Breed => (r.breed && r.breed in BREEDS ? r.breed : 'local');
export const hiveOf = (r: Run): HiveKind => (r.hiveKind && r.hiveKind in HIVES ? r.hiveKind : 'skep');
// the beekeeper's name, as typed: trimmed, kept short, and safe to put in HTML
export const NAME_MAX = 18;
export const cleanName = (x?: string) => (x ?? '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
export const escHTML = (x: string) => x.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
export const kindLine = (r: Run) => `${BREEDS[breedOf(r)].many} in a ${HIVES[hiveOf(r)].short}${cleanName(r.keeper?.name) ? `, kept by ${escHTML(cleanName(r.keeper?.name))}` : ''}`;
export const KEEPER0: Keeper = { hair: 0, face: 0, suit: 0, looks: 50, name: '' };
// for Randomise: names a beekeeper might have
export const KEEPER_NAMES = ['Sam', 'Robin', 'Jo', 'Frankie', 'Alex', 'Hazel', 'Rowan', 'Morgan', 'Ash', 'Charlie', 'Bramble', 'Kit', 'Ellis', 'Jules', 'Sky', 'Billie'];
// the character creator. Every option is real, and every one of them is under the suit
export const KEEPER_ROWS: { key: Exclude<keyof Keeper, 'looks' | 'name'>; label: string; under: string; opts: string[] }[] = [
  { key: 'hair', label: 'Hair', under: 'under the hat', opts: ['Short', 'Curly', 'Long', 'Mohican', 'Bald', 'Bun', 'Mullet'] },
  { key: 'face', label: 'Face', under: 'behind the veil', opts: ['Freckles', 'Beard', 'Big grin', 'Moustache', 'Stern', 'Winking'] },
  { key: 'suit', label: 'Suit', under: 'bees go for dark colours', opts: ['White', 'Also white', 'Ivory', 'Brilliant white', 'Eggshell', 'Magnolia'] },
];
// at midday the hive spends today's honey on defences, plus this much from the bank.
// Only until the family's first harvest: after that it's all theirs to spend, or not
export const FROM_BANK = 40;
// who comes for the hive, by day: wasps first (the raiders every beekeeper
// knows), then the Asian hornet turns up, then Britain's own hornet joins in
export const HORNET_DAY = 4;
export const EURO_DAY = 7;
// day 1's midday: the beekeeper puts in enough for one defence, so the first
// build teaches building. Only spendable that midday; it never reaches the bank
export const STARTER = 30;
// where defences can go: rings in front of the hive, on the hornets' way in
export const SLOTS = [
  { a: -0.7, d: 6.4 }, { a: -0.23, d: 6.4 }, { a: 0.23, d: 6.4 }, { a: 0.7, d: 6.4 },
  { a: -0.46, d: 10 }, { a: 0, d: 10 }, { a: 0.46, d: 10 },
  // the flanks, for hornets that come in wide (added last so saved defences keep their rings)
  { a: -0.74, d: 11.5 }, { a: 0.74, d: 11.5 },
].map((s) => ({ ...s, x: Math.sin(s.a) * s.d, z: -Math.cos(s.a) * s.d }));
