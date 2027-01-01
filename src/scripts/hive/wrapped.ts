// The day, told back at night as 3 printed slides, in the same inks as the ones at the end
// of a run (share.ts): the honey, the raid and the bees. Each is 1 big number, 1 picture
// and hardly any words, with the honey first. The honey's picture is the hive: the bees who'll
// survive the winter in the bottom box and what you can take on top, solid as far as it's got and striped
// as far as it's heading. It only reads what it's given.
import { type Course, another } from './course';
import { filling, late } from './winter';
import { JAR, type JarNow } from './honey';
import { scrap } from './paintings';
import { cameTotal, listOf, type NightReport, plural, WHO } from './night';

export type NightSlide = { key: 'honey' | 'raid' | 'bees'; paper: string; ink: string; under: string; dim: string; html: string };
export type Told = {
  /** the jars before today's honey, and now */
  was: JarNow; now: JarNow;
  /** where they're heading. null on the night of the harvest */
  course: Course | null;
  /** how many there'll be at the harvest, how many won't survive the winter, and what each of them eats */
  winter: { bees: number; lost: number; each: number };
  /** the day it was, and the one the harvest's on */
  day: number; on: number;
  /** anything else to say about the bees, already safe: mites, and a queen cell */
  notes: string[];
  /** her name, already safe */
  queen: string;
};
const INKS = {
  honey: { paper: '#f7c21b', ink: '#141013', under: '#f0612a', dim: '#5a4310' },
  raid: { paper: '#100e10', ink: '#f2efe8', under: '#f0612a', dim: '#a39e97' },
  bees: { paper: '#f0612a', ink: '#141013', under: '#f7c21b', dim: '#4a1d0c' },
} as const;
const num = (n: number) => n.toLocaleString('en-GB');
const k = (n: number) => Math.max(0, Math.min(1, n)).toFixed(3);

const jars_ = (n: number) => `${n} jar${n === 1 ? '' : 's'}`;
/** the hive's honey, the way a real one's shared out: the bottom box is the bees', who eat first, and the boxes on top are
 * yours to take, each of them a jar. Never more than 3 of those: past that, full ones at the bottom are left out */
export const sharedOut = (t: Told) => {
  const { was, now, course: c, winter: w } = t, to = c ?? now;
  const full = (j: { jars: number; part: number }, i: number) => (i < j.jars ? 1 : i === j.jars ? j.part / JAR : 0);
  const n = Math.max(1, now.jars + (now.part ? 1 : 0), to.jars + (to.part ? 1 : 0)), skip = Math.max(0, Math.min(n - 3, now.jars - 1));
  const early = !!c && !late(c), fill = !!c && filling(c);
  const by = t.on - t.day === 1 ? 'at harvest, tomorrow night' : `at harvest, day ${t.on}`;
  return {
    yours: Array.from({ length: Math.min(3, n - skip) }, (_, x) => ({ was: full(was, x + skip), now: full(now, x + skip), to: Math.max(full(now, x + skip), full(to, x + skip)) })),
    /** how much of the bees' box winter takes, once it's near, and how much of it's full till then */
    cold: w.bees && !early ? w.lost / w.bees : 0, fed: fill ? c.fed / Math.max(1, c.now) : 1,
    take: now.jars ? jars_(now.jars) : `${now.part}g`, and: now.jars && now.part ? `and ${now.part}g` : '',
    soon: !c || (fill && c.short) ? '' : c.short ? 'nothing' : `about ${c.jars ? jars_(c.jars) : `${Math.round(c.spare / 5) * 5}g`}`, by,
    who: fill ? 'Fed for winter' : c ? 'On course to survive winter' : 'Survive winter',
    keep: fill ? (c.fed === c.now ? `All ${c.now}` : `${c.fed} of ${c.now}`) : w.lost && !early ? `${w.bees - w.lost} of ${w.bees}` : 'All of them', of: fill ? `${c.left} days to go` : w.lost ? `Each needs ${w.each}g to get through` : `They eat first, ${w.each}g each`,
  };
};
const hivePic = (h: ReturnType<typeof sharedOut>) => {
  const each = 88 / h.yours.length, boxes = h.yours.map((b, i) => ({ ...b, y: 18 + 88 - each * (i + 1), h: each }));
  // the bottom box is the bees, warm as far as they'll survive the winter and ice past that, with a ragged edge
  const ice = 100 - 90 * h.cold, edge = [0, 5.75, 11.5, 17.25, 23, 28.75, 34.5, 40.25, 46].map((y, i) => `${(ice + (i % 2 ? -7 : 3)).toFixed(1)} ${106 + y}`).join('L');
  return `<svg viewBox="0 0 110 170" aria-hidden="true"><defs><pattern id="nw-st" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0h4v8H0z" fill="var(--under)"/></pattern></defs>
  <path d="M18 158v10M92 158v10" stroke="var(--ink)" stroke-width="7"/>
  ${boxes.map((b) => `<path d="M10 ${b.y}h90v${b.h}H10z" fill="#fbdc74"/><path class="nw-to" style="--k:${k(b.to)}" d="M10 ${b.y}h90v${b.h}H10z" fill="url(#nw-st)"/><path class="nw-now" style="--k:${k(b.now)};--was:${k(b.was)}" d="M10 ${b.y}h90v${b.h}H10z" fill="var(--under)"/><path d="M10 ${b.y}h90v${b.h}H10z" fill="none" stroke="var(--ink)" stroke-width="4.5"/>`).join('')}
  <path d="M10 106h90v46H10z" fill="#fbdc74"/><path d="M10 106h${(90 * h.fed).toFixed(1)}v46H10z" fill="var(--under)"/>${h.cold ? `<path d="M100 106L${edge}L100 152z" fill="#d9f0fa" stroke="var(--ink)" stroke-width="2"/><path d="M86 117v24M76 123l20 12M76 135l20-12" stroke="#5b9cbd" stroke-width="2.6" stroke-linecap="round"/>` : ''}<path d="M10 106h90v46H10z" fill="none" stroke="var(--ink)" stroke-width="4.5"/>
  <path d="M4 106h102" stroke="var(--ink)" stroke-width="8"/><path d="M2 155h106" stroke="var(--ink)" stroke-width="8"/>
  <path d="M5 5h100v13H5z" fill="var(--ink)"/></svg>`;
};

const slide = (key: NightSlide['key'], body: string): NightSlide => ({ key, ...INKS[key], html: body });
const n_ = (n: number, plus = false) => `<div class="hg-ws-n" style="--i:1">${plus && n > 0 ? '<span>+</span>' : ''}<b data-n="${n}">${num(n)}</b></div>`;
const label = (x: string) => `<div class="hg-ws-label" style="--i:2">${x}</div>`;
const line = (x: string, i = 3) => (x ? `<div class="hg-ws-line" style="--i:${i}">${x}</div>` : '');
const verdict = (x: string) => `<div class="nw-say" style="--i:4">${x}</div>`;

export function slidesOf(r: NightReport, t: Told): NightSlide[] {
  const out: NightSlide[] = [], c = t.course;
  // what was made, then what stays in the hive and what can be taken
  const h = sharedOut(t);
  const more = !c ? 'Harvest tonight.' : filling(c) ? "Once they're all fed, the rest is for jars." : c.short ? (c.feeds && c.feeds <= c.usual ? `About ${c.feeds}g more a day feeds them all.` : 'Spend less and more of them get through.') : `${c.jars ? '' : `A jar is ${JAR}g. `}${another(c)}`.trim();
  out.push(slide('honey', `${n_(r.made, true)}${label('Honey made today')}${line(r.stolen ? `${num(r.stolen)} stolen.` : '')}
    <div class="nw-hive" style="--i:3">${hivePic(h)}<div class="nw-take"><span>You can take</span><b>${h.take}</b>${h.and ? `<span>${h.and}</span>` : ''}${h.soon ? `<em><i aria-hidden="true"></i>${h.soon} <span>${h.by}</span></em>` : ''}</div><div class="nw-keep"><span>${h.who}</span><b>${h.keep}</b><span>${h.of}</span></div></div>
    ${line(more, 5)}`));
  // who came, each a cell, and the ones who got past
  const came = cameTotal(r), lost = r.lost.map((x) => x.n);
  if (came || lost.length || r.broke) {
    const cells = Math.min(came, 60), bad = came ? Math.min(cells, r.inside && Math.max(1, Math.round((r.inside / came) * cells))) : 0;
    const more = [
      lost.length ? (lost.length <= 2 ? `${listOf(lost)} died holding the line.` : `${lost.length} bees died holding the line.`) : '',
      r.broke ? `${plural(r.broke, 'guard post')} torn down. Mend ${r.broke === 1 ? 'it' : 'them'} at midday.` : '',
      r.best ? `${r.best[0]} stopped the most, ${num(r.best[1])}.` : '',
    ].filter(Boolean).slice(0, 2);
    out.push(slide('raid', `<img class="hg-ws-art" src="/hive-app/card/keeper-stand.webp" alt="" decoding="async">${n_(came)}${label('Came for the hive')}${verdict(r.inside ? `<em>${num(r.inside)} got in.</em>` : 'None got in.')}
      <div class="nw-who" style="--i:3">${r.came.map(([key, n]) => `<span>${scrap(key === 'scout' || key === 'giant' || key === 'prize' ? 'hornet' : key)}${num(n)} ${WHO[key][n === 1 ? 0 : 1]}</span>`).join('')}</div>
      <div class="nw-cells" style="--i:3" aria-hidden="true">${Array.from({ length: cells }, (_, i) => `<i${i >= cells - bad ? ' class="is-in"' : ''} style="--d:${i}"></i>`).join('')}</div>
      ${line(more.join(' '), 5)}`));
  }
  const died = r.died.length === 1 ? `${r.died[0].n} died of old age, at ${plural(r.died[0].age, 'day')}.` : r.died.length ? `${r.died.length} died of old age.` : '';
  out.push(slide('bees', `<img class="hg-ws-art" src="/hive-app/card/queen-crest.webp" alt="" decoding="async">${n_(r.tomorrow)}${label(`${r.tomorrow === 1 ? 'Bee' : 'Bees'} in the morning`)}
    ${verdict(`Queen ${t.queen} laid ${num(r.raised)} more.`)}${line([died, ...t.notes].filter(Boolean).slice(0, 2).join(' '), 5)}${r.record ? `<div class="hg-ws-mem"><span>A record</span>${r.record}</div>` : ''}`));
  return out;
}
