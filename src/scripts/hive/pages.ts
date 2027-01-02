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
  /** the one that's being filled now: `taken` is "Harvest in 3 nights", and `winter` how it stands */
  soon(): ShelfJar | null;
  /** the lot of them: what's on the strip along the top, and what's on the note under the case, if anything */
  summary(): { say: string; more: string };
  /** 1 of them, the oldest first being 0 */
  sell(i: number): void;
};

// ---- the notebook (notebook.ts) ----
export type NoteEntry = {
  key: string; name: string; kind: 'flower' | 'foe' | 'bee' | 'dusk'; found: boolean;
  /** found, or a new level, since the book was last open. It's underlined, and that's all */
  fresh: boolean;
  /** how much of its picture's been coloured in, 0 (all pencil) to 1 */
  painted: number;
  /** not found yet: where to look, or that it isn't */
  hint: string;
};
export type NotePage = {
  key: string; name: string; latin: string; col: string; painted: number;
  /** real life, and nothing about the game. A flower's are 1 to a level ('' for none), and anything else's all go on 1 page */
  facts: string[];
  /** at your hive: what it does, or how to work it. This is only ever the game */
  tip: string;
  /** the rest are only for flowers */
  flower?: {
    /** 1 to 3 */
    level: number;
    /** what it takes to fill in pages 2 and 3, for whichever aren't */
    need: string[];
    when: string;
    /** 12 characters, 0 to 2: how much it's in flower each month */
    months: string;
    /** where in the world, from level 2: a map (svg), what it says, and its key */
    map?: { svg: string; from: string; native: boolean; taken: boolean };
    /** the colour of its pollen and its honey ('' for none), and what the honey's like */
    pollen: string; honey: string; honeySay: string;
    bars: { name: string; k: number; say: string }[];
    where: string;
    /** what knowing all 3 pages is worth */
    /** how near they've come to a pure jar of it */
    pure: string;
    bonus: string;
  };
};
export type NoteDeps = {
  still: boolean;
  /** in the order they go in the book */
  entries(): NoteEntry[];
  read(key: string): NotePage;
  /** the book's been opened, so nothing in it's new any more */
  seen(): void;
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
