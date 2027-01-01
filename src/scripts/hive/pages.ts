// The things in the shed you go up close to: the queens' roll on the wall, the
// shelf of jars and the notebook. Each fills the screen, is drawn by a file of
// its own, and is given everything it says by the game (`hive-game.ts`), so none
// of them reads the save or knows the rules.
import type { Moment } from './deeds';
import type { JarLook } from './jars';
import type { Kin } from './family';

export type Page = {
  /** drawn afresh, every time it's opened. at: which queen, jar or entry to open on, if it matters */
  open(at?: string): void;
  /** Esc, or the Back button. True if it had something of its own to close, so you stay */
  back(): boolean;
  /** a key, by its code. True if it was used */
  key(code: string): boolean;
  /** The same thing seen from across the room: draws it to fill this box on the shed's wall, just as it is up close, only
   *  smaller. Nothing in it can be pressed. Called again whenever something's changed or the box is a new size */
  far?(box: HTMLElement): void;
  /** Where on the screen all of that box has come to, now you're up close (most of it's usually off the edges). The shed
   *  moves in to exactly there, so the 2 line up all the way. Right as soon as `open` returns */
  spot?(): DOMRect;
};

// ---- the queens: the family tree on its roll (tree.ts) and the pictures on the wall by it (queens-wall.ts) ----
/** a queen, in the order `familyOf` gives them: down a family, then its next branch, then the next family */
export type TreeQueen = {
  id: string; n: string;
  /** her mother, if she's in the tree */
  mum: string | null;
  /** 0 for the first of a family */
  gen: number;
  /** the first queen of her family */
  root: string;
  /** what she is to the one before her in the list */
  kin: Kin;
  /** she reigns now */
  now: boolean;
  breed: string;
  /** the colour of her paint dot */
  dot: string;
  /** a picture of her, 256 square with nothing behind her, or '' if there isn't one */
  face: string;
  /** the one thing she's known for, such as "Longest reign: 9 days" */
  known: string;
  /** "Reigned 4 days, daughter of Queen Ivy." or '' */
  facts: string;
  days?: number;
  flower: { name: string; col: string };
  /** a favourite: her picture's hung on the wall for good */
  hung: boolean;
};
export type TreeDeps = {
  still: boolean;
  queens(): TreeQueen[];
  /** who holds each record */
  records(): { name: string; say: string; id: string }[];
  /** everything the family's done, in a sentence */
  totals(): string;
  story(id: string): { moments: Moment[]; bees: { n: string; say: string }[] };
  /** hang her picture up, or take it down. It's saved */
  hang(id: string, up: boolean): void;
};

// ---- the shelf (shelf.ts) ----
export type ShelfJar = {
  look: JarLook; name: string; say: string;
  /** "1 jar, 260g, your biggest harvest" */
  honey: string;
  /** what's in it: a bar (html, `.hg-mix`) and words. '' for jars from before it was written down */
  bar: string; flowers: string;
  by: string; taken: string; winter: string;
  pure: boolean;
  /** how many of them are still on the shelf, and what 1 would sell for in bob (0: it wouldn't) */
  left: number; worth: number;
};
export type ShelfDeps = {
  still: boolean;
  /** oldest first */
  jars(): ShelfJar[];
  /** the hives whose harvest is next: whose, and "Harvest in 3 nights" */
  soon(): { name: string; say: string; ripe: boolean }[];
  /** a sentence on the lot of them */
  summary(): string;
  /** the 15 pure honeys there are to collect */
  pure(): { name: string; col: string; say: string; got: boolean }[];
  pureSay(): { count: string; how: string };
  /** 1 of them, the oldest first being 0 */
  sell(i: number): void;
};

// ---- the notebook (notebook.ts) ----
export type NoteEntry = {
  key: string; name: string; kind: 'flower' | 'foe' | 'bee' | 'dusk'; found: boolean;
  /** found, or a new level, and not read yet */
  fresh: boolean;
  /** 1 to 3 for a flower, 0 for things without levels */
  level: number;
  /** not found yet: where to look */
  hint: string;
};
export type NotePage = {
  key: string; name: string; kick: string; latin: string; col: string;
  /** the colour of its pollen and its honey, for a flower */
  pollen: string; honey: string;
  /** what it does, or how to work it */
  tip: string;
  facts: string[];
  /** a present for reading it, just given, or to come */
  gift: string;
  /** the rest are only for flowers */
  level?: { at: number; k: number; say: string };
  bars: { name: string; k: number; say: string }[];
  next: string; where: string; when: string;
  /** 12 characters, 0 to 2: how much it's in flower each month */
  months: string;
  /** where in the world, from level 2: a map (svg), what it says, and its key */
  map?: { svg: string; from: string; native: boolean; taken: boolean };
};
export type NoteDeps = {
  still: boolean;
  /** in the order they go in the contents */
  entries(): NoteEntry[];
  /** opens an entry. It counts as read, and pays out if it pays, so only call it when it's shown */
  read(key: string): NotePage;
  count(): string;
  /** who made the pictures, the music and the maps. It has to be somewhere in the book */
  credits(): string;
};

// ---- the post (post.ts) ----
export type PostDeps = {
  still: boolean;
  /** what's come, the newest last */
  letters(): (Pick<import('./post').Letter, 'key' | 'from' | 'sign' | 'text' | 'reply'> & { fresh: boolean; /** it's not a letter but a poster to pin up, and which */ poster?: number })[];
  /** puts the poster up on the wall, over the last */
  pin(n: number): void;
  /** it's been opened. It's saved */
  read(key: string): void;
};

// ---- the catalogue (finders.ts) ----
export type FindersDeps = {
  /** no moving */
  still: boolean;
  /** which it is: "Spring 1969" */
  when(): string;
  /** what it sounds like */
  foley: import('./foley').Foley;
  bob(): number;
  /** what's in it for you. has: why you can't have another, such as "You've got one". price: if it isn't the usual */
  goods(): Partial<Record<import('./finders').GoodKey, { has?: string; price?: number; say?: string }>>;
  /** a line on what's already been sent for, or '' */
  waiting(): string;
  send(keys: import('./finders').GoodKey[]): void;
};
