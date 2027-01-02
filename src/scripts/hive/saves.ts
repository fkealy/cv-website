import type { Deeds } from './deeds';
import type { Size } from './honey';
import { POCKET } from './finders';
import type { Form } from './posts';
import { type Breed, habit, type HiveKind, type Keeper, type TowerKind } from './catalogue';

// ---------------- saved between visits ----------------
// Three save slots, each a whole game: its own colonies, bank, upgrades and
// field guide. Slot 1 keeps the keys from before there were slots, so an old
// save is simply slot 1. The others put -2 or -3 on the end
export const SAVE_SLOTS = 3;
export const SLOT_KEY = 'fk-hive-slot';
export const PLAYED_KEY = 'fk-hive-played';
export let slot = (() => { try { const n = Number(localStorage.getItem(SLOT_KEY)); return n >= 1 && n <= SAVE_SLOTS ? n : 1; } catch { return 1; } })();
// a trial of something keeps its games to itself (`?runs`), so yours aren't touched
let shelf = '';
export const useShelf = (s: string) => { shelf = s; try { const n = Number(localStorage.getItem(shelf + SLOT_KEY)); slot = n >= 1 && n <= SAVE_SLOTS ? n : 1; } catch { slot = 1; } };
export const keyOf = (k: string, n = slot) => shelf + (n === 1 ? k : `${k}-${n}`);
export const played = (): Record<string, number> => { try { return JSON.parse(localStorage.getItem(shelf + PLAYED_KEY) || '{}') || {}; } catch { return {}; } };
export const markPlayed = () => { try { localStorage.setItem(shelf + PLAYED_KEY, JSON.stringify({ ...played(), [slot]: Date.now() })); } catch { /* private mode */ } };
export const useSlot = (n: number) => { slot = n; try { localStorage.setItem(shelf + SLOT_KEY, String(n)); } catch { /* private mode */ } };
export const slotEmpty = (n: number) => { try { return !localStorage.getItem(keyOf(SAVE, n)) && !localStorage.getItem(keyOf(WORLD, n)) && !localStorage.getItem(keyOf(RUN, n)); } catch { return true; } };
export const wipeSlot = (n: number) => {
  try {
    [SAVE, WORLD, RUN].forEach((k) => localStorage.removeItem(keyOf(k, n)));
    const p = played(); delete p[n]; localStorage.setItem(shelf + PLAYED_KEY, JSON.stringify(p));
  } catch { /* private mode */ }
};
// a peek at a slot without switching to it, for the saves list
export const peekSlot = (n: number) => {
  const read = (k: string) => { try { return JSON.parse(localStorage.getItem(keyOf(k, n)) || 'null'); } catch { return null; } };
  const s = read(SAVE) as Partial<Save> | null, w = read(WORLD) as World | null;
  const cols = Array.isArray(w?.cols) ? w!.cols : [];
  const run = cols.find((c) => c.id === w!.active) ?? cols[0] ?? null;
  return { run, cols: cols.length, bestDay: s?.bestDay ?? 0, best: s?.best ?? 0, at: played()[n] ?? 0 };
};
export const SAVE = 'fk-hive-game';
// the colony: every worker has a name, a habit and an age; so does the queen
// worn: days of life used up early, by flying and by mites
export type Worker = { n: string; t: number; born: number; life: number; held: number; worn?: number };
export type Queen = { n: string; born: number; since: number; raised: number; id?: string; mum?: string | null };
// every queen there's been, so the colonies have a family tree
export type Royal = { id: string; n: string; mum: string | null; at: number; day: number; col: string; end?: string; br?: Breed;
  /** how long she reigned, how many she raised and her last day, once it's over */
  days?: number; raised?: number; endDay?: number;
  /** where the swarm took her, and when */
  moved?: [day: number, at: number][]; deeds?: Deeds;
  /** the last place she's had her first flight in */
  out?: number;
  /** her mother's hive fell, and she started again with whoever got out */
  after?: boolean;
  /** hives she got out of before they fell, and how many went with her */
  fled?: [day: number, at: number, bees: number][];
  /** the afternoon her hive fell, in numbers */
  fell?: { came: number; stopped: number; inside: number; lost: number; out: number } };
/** an empty hive, where it stood. days: how long she had it */
export type Ruin = { id: string; n: string; at: number; kind: HiveKind; days: number; day: number };
export type Fallen = { n: string; age: number; day: number; how: string; at?: number; col?: string; /** the queen she served */ q?: string };
export type Reign = { n: string; days: number; raised: number; how: string };
export type Stats = { honey: number; down: number; lost: number; raised: number; days: number; /** honey, as if every day had the flowers to itself */ alone?: number };
/** what a hive has made since its last harvest, and how much its bees drank from each flower */
export type Season = { from: number; honey: number; flowers: Record<string, number>; /** each day's honey, for the forecast (`course.ts`). Seasons from before it was written down have none */ days?: [day: number, honey: number, bees: number][] };
/** a harvest, for good. n: the honey in it. home: bees who saw the spring, out of how many */
export type Jar = { n: number; key: string; name: string; col: string; say: string; q: string; day: number; season: number; at: number; home: [saw: number, of: number]; when: number; /** what's in it, the biggest first (`mix.ts`). Jars from before it was written down have none */ mix?: [key: string, share: number][]; /** 3 quarters of it is one flower */ pure?: boolean; /** how many full jars of it have been sold */ sold?: number };
export type Save = { /** who you are, so nobody's asked twice */ keeper?: Keeper; /** what the family's harvests have got it, for good (`gifts.ts`) */ gifts: string[]; /** full loads brought home, which is what earns another run (`runs.ts`) */ fulls?: number; /** what's in your pocket, for the catalogue (finders.ts) */ bob: number; /** pollen in the hive, to spend */ pol: number; /** what's been sent for, and how many days there'd been: it comes the next morning */ sent?: { keys: string[]; day: number }; /** hornet traps you've bought and not put out */ traps: number; /** the sheet's off the radio */ radio: boolean; /** there's a suit on the hook by the door */ suit: boolean; /** a jar's been filled and nothing's been picked for it yet: its size */ owed: Size; /** the shelf, oldest first */ jars: Jar[]; /** the queens whose pictures are up by the family tree */ hung: string[]; /** letters that have been opened */ post: string[]; /** which Finders Keepers poster's up in the shed, or 0 */ poster: number; /** the hives that fell, oldest first */ ruins: Ruin[]; best: number; bestDay: number; bank: number; up: { bees: number; stings: number; heat: number; floor: number; farmer: number }; guide: string[]; worked: Record<string, number>; read: string[]; opened: string[]; fallen: Fallen[]; reigns: Reign[]; stats: Stats; places: number[]; line: Royal[]; bought: string[]; tips: string[]; hives: string[] };
/** games from before pollen was for spending start with a bit of it */
const POLLEN0 = 18;
export const STATS0 = { honey: 0, down: 0, lost: 0, raised: 0, days: 0 };
// one run's own numbers, for the wrap-up at the end of it: the stats, and who came
export type Tally = Stats & { came: Record<string, number> };
export const tally0 = (): Tally => ({ ...STATS0, came: {} });
export const load = (): Save => {
  try {
    const s = JSON.parse(localStorage.getItem(keyOf(SAVE)) || '');
    // before the catalogue, everyone had a National and a skep
    const old = s.bob === undefined, hives: string[] = Array.isArray(s.hives) ? s.hives : [];
    return { fulls: s.fulls ?? ((s.stats?.days ?? 0) >= 3 ? 3 : 0) /* a game from when a morning was timed has done its 3 days */, bob: s.bob ?? POCKET, pol: s.pol ?? (s.stats?.days ? POLLEN0 : 0), sent: Array.isArray(s.sent?.keys) ? s.sent : undefined, traps: s.traps || 0, radio: s.radio ?? !!s.stats?.days, suit: s.suit ?? !!s.stats?.days, keeper: s.keeper, gifts: Array.isArray(s.gifts) ? s.gifts : [], owed: s.owed || 0, jars: Array.isArray(s.jars) ? s.jars : [], hung: Array.isArray(s.hung) ? s.hung : [], post: Array.isArray(s.post) ? s.post : [], poster: s.poster || 0, ruins: Array.isArray(s.ruins) ? s.ruins : [], best: s.best || 0, bestDay: s.bestDay || 0, bank: s.bank || 0, up: { bees: s.up?.bees || 0, stings: s.up?.stings || 0, heat: s.up?.heat || 0, floor: s.up?.floor || 0, farmer: s.up?.farmer || 0 }, guide: Array.isArray(s.guide) ? s.guide : [], worked: s.worked && typeof s.worked === 'object' ? s.worked : {}, read: Array.isArray(s.read) ? s.read : [], opened: Array.isArray(s.opened) ? s.opened : Array.isArray(s.guide) ? [...s.guide] : [], fallen: Array.isArray(s.fallen) ? s.fallen : [], reigns: Array.isArray(s.reigns) ? s.reigns : [], stats: { ...STATS0, ...(s.stats || {}) }, places: Array.isArray(s.places) ? s.places : [0], line: Array.isArray(s.line) ? s.line : [], bought: Array.isArray(s.bought) ? s.bought : [], tips: Array.isArray(s.tips) ? s.tips : [], hives: old ? [...new Set([...hives, 'national', 'skep'])] : hives };
  } catch {
    return { bob: POCKET, pol: 0, traps: 0, radio: false, suit: false, keeper: undefined, gifts: [], owed: 0, jars: [], hung: [], post: [], poster: 0, ruins: [], best: 0, bestDay: 0, bank: 0, up: { bees: 0, stings: 0, heat: 0, floor: 0, farmer: 0 }, guide: [], worked: {}, read: [], opened: [], fallen: [], reigns: [], stats: { ...STATS0 }, places: [0], line: [], bought: [], tips: [], hives: [] };
  }
};
export const store = (s: Save) => { try { localStorage.setItem(keyOf(SAVE), JSON.stringify(s)); markPlayed(); } catch { /* private mode */ } };
// a run of days, saved each morning. A hive that falls is taken out the moment it does
export const RUN = 'fk-hive-run';
/** a defence on its ring. form: what a guard post grew into. q: the queen who moved in */
export type Built = { slot: number; kind: TowerKind; lvl: number; form?: Form; q?: string; /** how many it's ever stopped */ k?: number; /** torn down, and not mended yet */ broke?: boolean };
export type Run = { day: number; base: number; honey: number; reducer: boolean; dmg: number; fireEvery: number; towers: Built[]; place?: number; queens?: number; /** a queen cell: 1 being built, 2 she's out */ cell?: 0 | 1 | 2; season?: Season; /** the season's over, and the harvest hasn't been taken yet */ due?: boolean; moves?: number; bees?: Worker[]; queen?: Queen; id?: string; mites?: number; venomBonus?: number; venomFill?: number; breed?: Breed; hiveKind?: HiveKind; keeper?: Keeper; waggles?: number; tally?: Tally; weak?: boolean; stock?: { day: number; spent: number } };
// Every colony you've founded, each with its own run. A swarm leaves the old
// hive behind with a daughter queen, so the map fills up as you play
export const WORLD = 'fk-hive-world';
// away: what happened at the colonies the keeper didn't visit, for the board next morning
export type Away = { id: string; q: string; lvl: 0 | 1 | 2 | 3; say: string };
export type World = { active: string; cols: Run[]; away?: Away[] };
export const newId = () => Math.random().toString(36).slice(2, 8);
export const storeWorld = (w: World) => { try { localStorage.setItem(keyOf(WORLD), JSON.stringify(w)); localStorage.removeItem(keyOf(RUN)); markPlayed(); } catch { /* private mode */ } };
// An old single-run save gets moved into the world once and stored straight
// away. (It used to get a new id on every read, so saving it added a copy.)
export const loadWorld = (): World => {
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
export const loadRun = (): Run | null => { const w = loadWorld(); return w.cols.find((c) => c.id === w.active) ?? null; };
// null gives up the colony you're playing; any others carry on without you
export const storeRun = (r: Run | null) => {
  const w = loadWorld();
  if (!r) { w.cols = w.cols.filter((c) => c.id !== w.active); w.active = w.cols[0]?.id ?? ''; }
  else { r.id = r.id || newId(); const i = w.cols.findIndex((c) => c.id === r.id); if (i >= 0) w.cols[i] = r; else w.cols.push(r); w.active = r.id; }
  storeWorld(w);
};
export const addColony = (r: Run) => { const w = loadWorld(); w.cols.push(r); storeWorld(w); };
