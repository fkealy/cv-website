// The day, told back at night as 3 printed slides, in the same inks as the ones at the end
// of a run (share.ts): the honey, the raid and the bees. Each is 1 big number, 1 picture
// and hardly any words, with the honey first. The honey's picture is the hive: the bees who'll
// survive the winter in the bottom box and what you can take on top, solid as far as it's got and striped
// as far as it's heading. It only reads what it's given.
import { fedOf, winterIn } from './winter';
import { JAR, type JarNow } from './honey';
import { scrap } from './paintings';
import { cameTotal, listOf, type NightReport, plural, WHO } from './night';

export type NightSlide = { key: 'honey' | 'raid' | 'bees'; paper: string; ink: string; under: string; dim: string; html: string };
export type Told = {
  /** the jars before today's honey, and now */
  was: JarNow; now: JarNow;
  /** how many bees there are to feed, and what each of them eats */
  bees: number; each: number;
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
  const { was, now, bees } = t, fed = fedOf(now, bees);
  const full = (j: { jars: number; part: number }, i: number) => (i < j.jars ? 1 : i === j.jars ? j.part / JAR : 0);
  const n = Math.max(1, now.jars + (now.part ? 1 : 0)), skip = Math.max(0, Math.min(n - 3, now.jars - 1));
  return {
    yours: Array.from({ length: Math.min(3, n - skip) }, (_, x) => ({ was: full(was, x + skip), now: full(now, x + skip) })),
    /** how much of the bees' box is full */
    fed: fed / Math.max(1, bees),
    take: now.jars ? jars_(now.jars) : `${now.part}g`, and: now.jars && now.part ? `and ${now.part}g` : '',
    keep: fed < bees ? `${fed} of ${bees}` : `All ${bees}`, of: `bees fed, ${t.each}g each`,
  };
};
const hivePic = (h: ReturnType<typeof sharedOut>) => {
  const each = 88 / h.yours.length, boxes = h.yours.map((b, i) => ({ ...b, y: 18 + 88 - each * (i + 1), h: each }));
  return `<svg viewBox="0 0 110 170" aria-hidden="true">
  <path d="M18 158v10M92 158v10" stroke="var(--ink)" stroke-width="7"/>
  ${boxes.map((b) => `<path d="M10 ${b.y}h90v${b.h}H10z" fill="#fbdc74"/><path class="nw-now" style="--k:${k(b.now)};--was:${k(b.was)}" d="M10 ${b.y}h90v${b.h}H10z" fill="var(--under)"/><path d="M10 ${b.y}h90v${b.h}H10z" fill="none" stroke="var(--ink)" stroke-width="4.5"/>`).join('')}
  <path d="M10 106h90v46H10z" fill="#fbdc74"/><path d="M10 106h${(90 * h.fed).toFixed(1)}v46H10z" fill="var(--under)"/><path d="M10 106h90v46H10z" fill="none" stroke="var(--ink)" stroke-width="4.5"/>
  <path d="M4 106h102" stroke="var(--ink)" stroke-width="8"/><path d="M2 155h106" stroke="var(--ink)" stroke-width="8"/>
  <path d="M5 5h100v13H5z" fill="var(--ink)"/></svg>`;
};

const slide = (key: NightSlide['key'], body: string): NightSlide => ({ key, ...INKS[key], html: body });
const n_ = (n: number, plus = false) => `<div class="hg-ws-n" style="--i:1">${plus && n > 0 ? '<span>+</span>' : ''}<b data-n="${n}">${num(n)}</b></div>`;
const label = (x: string) => `<div class="hg-ws-label" style="--i:2">${x}</div>`;
const line = (x: string, i = 3) => (x ? `<div class="hg-ws-line" style="--i:${i}">${x}</div>` : '');
const verdict = (x: string) => `<div class="nw-say" style="--i:4">${x}</div>`;

export function slidesOf(r: NightReport, t: Told): NightSlide[] {
  const out: NightSlide[] = [], nights = t.on - t.day;
  // what was made, then what stays in the hive and what can be taken
  const h = sharedOut(t), { now } = t;
  const more = !nights ? 'Harvest tonight.' : h.fed < 1 ? "Once they're all fed, the rest is for jars." : now.jars ? '' : `A jar is ${JAR}g.`;
  out.push(slide('honey', `${n_(r.made, true)}${label('Honey made today')}${line(r.stolen ? `${num(r.stolen)} stolen.` : '')}
    <div class="nw-hive" style="--i:3">${hivePic(h)}<div class="nw-take"><span>For jars, so far</span><b>${h.take}</b>${h.and ? `<span>${h.and}</span>` : ''}</div><div class="nw-keep"><span>${winterIn(nights)}</span><b>${h.keep}</b><span>${h.of}</span></div></div>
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
