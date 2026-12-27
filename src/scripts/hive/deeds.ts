// What each queen did: her days added up as they happen, the one thing she's
// known for, her reign told in order, and the family's records with whoever
// holds them. Queens from before this was written down keep what's known, and
// the gaps are left out.
import { LOST, plural } from './night';
import type { Fallen, Royal } from './saves';

/** a number, and the day it happened */
type On = [n: number, day: number];
export type Deeds = {
  /** written down since her first day, so "never" can be believed */
  full: boolean;
  /** the last day that went in, so a day played again only counts once */
  last: number;
  lost: number; honey?: On; stopped?: On;
  /** the day that cost her most */
  hard?: { day: number; lost: number; stopped: number; away: boolean };
};
export type Day = { day: number; honey: number; stopped: number; lost: number; away: boolean };
export const deeds0 = (day: number, full: boolean): Deeds => ({ full, last: day - 1, lost: 0 });

export function addDay(l: Royal, d: Day) {
  const x = (l.deeds ??= deeds0(d.day, false));
  if (d.day <= x.last) return;
  x.last = d.day;
  x.lost += d.lost;
  if (d.honey > (x.honey?.[0] ?? 0)) x.honey = [d.honey, d.day];
  if (d.stopped > (x.stopped?.[0] ?? 0)) x.stopped = [d.stopped, d.day];
  if (d.lost > (x.hard?.lost ?? 0)) x.hard = { day: d.day, lost: d.lost, stopped: d.stopped, away: d.away };
}

/** a queen, and what's known of her reign */
export type Reigned = { l: Royal; days?: number; raised?: number };
export type RecordKey = 'days' | 'stopped' | 'honey' | 'raised';
export type Best = { key: RecordKey; name: string; n: number; say: string; l: Royal };
const RECORDS: [RecordKey, string, (r: Reigned) => number, (n: number) => string][] = [
  ['days', 'Longest reign', (r) => r.days ?? 0, (n) => plural(n, 'day')],
  ['stopped', 'Most raiders in a day', (r) => r.l.deeds?.stopped?.[0] ?? 0, (n) => String(n)],
  ['honey', 'Most honey in a day', (r) => r.l.deeds?.honey?.[0] ?? 0, (n) => String(n)],
  ['raised', 'Most bees raised', (r) => r.raised ?? 0, (n) => String(n)],
];
/** the records, and who holds them. A tie stays with whoever got there first */
export const recordsOf = (all: Reigned[]): Best[] => RECORDS.flatMap(([key, name, of, say]) => {
  let top: Reigned | undefined;
  for (const r of all) if (of(r) > (top ? of(top) : 0)) top = r;
  return top ? [{ key, name, n: of(top), say: say(of(top)), l: top.l }] : [];
});

/** the one thing she's known for */
export function knownFor(r: Reigned, all: Reigned[], reigning: boolean): string {
  const { l, days = 0 } = r, girls = all.filter((x) => x.l.mum === l.id && x.l.id !== l.id).length;
  const mine = all.length > 1 ? recordsOf(all).find((b) => b.l.id === l.id) : undefined;
  if (mine) return `${mine.name}: ${mine.say}`;
  if (l.deeds?.full && !l.deeds.lost && days >= 4) return 'Never lost a bee';
  if (girls > 1) return `Mother of ${girls} queens`;
  if (!l.mum && girls) return 'The family starts with her';
  if (reigning && days <= 1) return 'Her first day';
  if (days) return `Reigned ${plural(days, 'day')}`;
  return reigning ? 'Reigning now' : 'Before the book was kept';
}

/** what tonight did to the records, if anything. n: the queen of the night, before and after the day went in */
export function newRecord(was: Reigned[], now: Reigned[], id: string): string {
  const before = recordsOf(was), me = now.find((r) => r.l.id === id);
  if (!me) return '';
  const q = `Queen ${me.l.n}`;
  for (const b of recordsOf(now)) {
    const old = before.find((x) => x.key === b.key);
    if (b.l.id !== id || !old || old.l.id === id) continue;
    if (b.key === 'days') return `${q} has now reigned longer than any queen you've had.`;
    if (b.key === 'stopped') return `${q}'s bees stopped ${b.n} raiders today. It was ${old.n}, under Queen ${old.l.n}.`;
    if (b.key === 'honey') return `${b.n} honey in a day is a new best. It was ${old.n}, under Queen ${old.l.n}.`;
    return `${q} has now raised more bees than any queen you've had.`;
  }
  const mum = now.find((r) => r.l.id === me.l.mum);
  return mum?.days && me.days === mum.days + 1 ? `${q} has now held longer than her mother, Queen ${mum.l.n}.` : '';
}

/** whose bee she was: written down, or worked out from the hive and the day */
export const queenOf = (f: Fallen, line: Royal[]): string | undefined =>
  f.q ?? (f.col ? line.filter((l) => l.col === f.col && l.day <= f.day).sort((a, b) => b.day - a.day)[0]?.id : undefined);

export type Moment = { day: number; text: string };
/** her reign, in order. place: where a hive is, as "in the meadow" */
export function reignStory(r: Reigned, all: Reigned[], place: (at: number) => string, fallen: Fallen[]): Moment[] {
  const { l } = r, d = l.deeds, out: (Moment & { k: number })[] = [], add = (k: number, day: number, text: string) => out.push({ k, day, text });
  const mum = all.find((x) => x.l.id === l.mum)?.l;
  add(0, l.day, mum && l.after ? `Started again ${place(l.at)} with the bees who got out when Queen ${mum.n}'s hive fell.` : mum ? (mum.col === l.col ? `Took over the hive from her mother, Queen ${mum.n}.` : `Took on the hive ${place(l.at)} when Queen ${mum.n}, her mother, left with the swarm.`) : `Began ${place(l.at)}, the first of her family.`);
  if (d?.honey) add(1, d.honey[1], `${d.honey[0]} honey, the most in a day under her.`);
  const h = d?.hard, s = d?.stopped;
  if (h) {
    // who they were, if it's only a few
    const names = fallen.filter((f) => f.day === h.day && f.how === LOST).map((f) => f.n);
    add(2, h.day, `Her hardest day. ${names.length && names.length <= 3 && names.length === h.lost ? `${names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0]} didn't come home.` : `${plural(h.lost, 'bee')} didn't come home.`}${h.away ? ' You were at another hive.' : h.stopped ? ` The rest stopped ${plural(h.stopped, 'raider')}.` : ''}`);
  }
  if (s && s[1] !== h?.day) add(2, s[1], `${plural(s[0], 'raider')} stopped, the most in a day under her.`);
  all.filter((x) => x.l.mum === l.id && x.l.id !== l.id && !x.l.after).forEach((x) => add(3, x.l.day, x.l.col === l.col ? `Her daughter, Queen ${x.l.n}, took over.` : `The hive swarmed. She left the old one to her daughter, Queen ${x.l.n}.`));
  l.moved?.forEach(([day, at]) => add(3.5, day, `Settled ${place(at)}.`));
  l.fled?.forEach(([day, at, n]) => add(3.4, day, `The hive ${place(at)} was nearly gone. She left it, with ${plural(n, 'bee')}.`));
  // the last thing that happened, wherever the days before it got to
  const over = l.end !== undefined;
  const end = Math.max(l.day, l.endDay ?? 0, over ? l.day + (r.days ?? 1) - 1 : 0);
  if (over && l.end) add(4, end, `${l.end}.${l.fell ? ` ${plural(l.fell.came, 'raider')} came. ${l.fell.stopped} were stopped, and ${l.fell.inside} got in. ${l.fell.out ? `${plural(l.fell.out, 'bee')} got out.` : 'Nobody got out.'}` : ''}`);
  // her daughter's days start from 1 again, so it goes by hers
  all.filter((x) => x.l.mum === l.id && x.l.after).forEach((x) => add(5, end, `Her daughter, Queen ${x.l.n}, started again with the bees who were left.`));
  return out.sort((a, b) => a.day - b.day || a.k - b.k).map(({ day, text }) => ({ day, text }));
}
