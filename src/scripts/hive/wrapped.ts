// The day, told back at night as 3 printed slides, in the same inks as the ones at the end
// of a run (share.ts): the honey, the raid and the bees. Each is 1 big number, 1 picture
// and hardly any words, with the honey first. The honey's picture is a comb filling up: a cell
// for each bee's winter, and the rest for jars, with today's going in as you watch.
// The people and bees are the same print as the raiders' posters: face on and the same
// on both sides, made of fine lines. It only reads what it's given.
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
/** the comb: every cell holds what 1 bee eats in the winter. The bees' own are in the middle at the bottom, 1 each, and the
 * rest are for jars, outside and over them. There's always an empty one or 2 at the top */
export const sharedOut = (t: Told) => {
  const { was, now, bees } = t, fed = fedOf(now, bees), jar = JAR / t.each;
  const cells = (j: JarNow) => Math.floor((j.jars * JAR + j.part) / t.each + 1e-6);
  const yours = cells(now), least = bees + Math.max(yours + 1, Math.round(jar));
  // as few to a row as keeps it a comb and not a tower
  let wide = 7, rows = 0, has = 0;
  for (; ; wide++) { rows = 0; has = 0; while (has < least) has += wide - (rows++ % 2); if (rows <= wide * 0.45 + 1.5) break; }
  return {
    wide, rows, bees, fedCells: fed, wasFed: Math.min(fed, fedOf(was, bees)), yours, wasYours: Math.min(yours, cells(was)),
    take: now.jars ? jars_(now.jars) : `${now.part}g`, and: now.jars && now.part ? `and ${now.part}g` : '',
    keep: fed < bees ? `${fed} of ${bees}` : `All ${bees}`, of: 'bees fed',
  };
};
const HEX = (r: number) => `M0 ${-r}L${(r * 0.866).toFixed(1)} ${-r / 2}V${r / 2}L0 ${r}L${(-r * 0.866).toFixed(1)} ${r / 2}V${-r / 2}z`;
const RINGS = [6.6, 4.2, 1.9].map(HEX).join('');
const combPic = (h: ReturnType<typeof sharedOut>) => {
  const at: string[] = []; let n = 0, fresh = 0;
  for (let y = 0; y < h.rows; y++) {
    const w = h.wide - (y % 2), mid = (w - 1) / 2;
    // each row fills from the middle out
    const row = Array.from({ length: w }, (_, x) => x).sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid) || a - b);
    for (const x of row) {
      const i = n++, mine = i - h.bees, full = mine < 0 ? i < h.fedCells : mine < h.yours, old = mine < 0 ? i < h.wasFed : mine < h.wasYours;
      at.push(`<g transform="translate(${((x - mid) * 17.32).toFixed(1)} ${-y * 15})"><path class="nw-wax" d="${HEX(9.3)}"/>${full ? `<g class="nw-full${mine < 0 ? ' is-bees' : ''}${old ? '' : ' is-new'}"${old ? '' : ` style="--d:${fresh++}"`}><path d="${HEX(9.3)}"/><path d="${RINGS}"/></g>` : mine < 0 ? `<path class="nw-bee" d="${HEX(3)}"/>` : ''}</g>`);
    }
  }
  const W = h.wide * 17.32 + 2, H = (h.rows - 1) * 15 + 21;
  return `<svg viewBox="${-W / 2} ${-H + 10.5} ${W} ${H}" style="--n:${Math.max(1, fresh)};aspect-ratio:${W.toFixed(1)}/${H}" aria-hidden="true">${at.join('')}</svg>`;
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
  const more = !nights ? 'Harvest tonight.' : h.fedCells < t.bees ? "Once they're all fed, the rest is for jars." : now.jars ? '' : `A jar is ${JAR}g.`;
  out.push(slide('honey', `${n_(r.made, true)}${label('Honey made today')}${line(r.stolen ? `${num(r.stolen)} stolen.` : '')}
    <div class="nw-comb" style="--i:3"><div class="nw-take"><span><svg class="nw-key" viewBox="-10 -10 20 20" aria-hidden="true"><path class="is-jar" d="${HEX(8.5)}"/></svg>For jars, so far</span><b>${h.take}</b>${h.and ? `<span>${h.and}</span>` : ''}</div>${combPic(h)}<div class="nw-keep"><span><svg class="nw-key" viewBox="-10 -10 20 20" aria-hidden="true"><path class="is-bee" d="${HEX(8.5)}"/></svg>${winterIn(nights)}</span><b>${h.keep}</b><span>${h.of}</span></div></div>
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
    out.push(slide('raid', `<img class="hg-ws-art" src="/hive-app/card/keeper-guard.webp" alt="" decoding="async">${n_(came)}${label('Came for the hive')}${verdict(r.inside ? `<em>${num(r.inside)} got in.</em>` : 'None got in.')}
      <div class="nw-who" style="--i:3">${r.came.map(([key, n]) => `<span>${scrap(key === 'scout' || key === 'giant' || key === 'prize' ? 'hornet' : key)}${num(n)} ${WHO[key][n === 1 ? 0 : 1]}</span>`).join('')}</div>
      <div class="nw-cells" style="--i:3" aria-hidden="true">${Array.from({ length: cells }, (_, i) => `<i${i >= cells - bad ? ' class="is-in"' : ''} style="--d:${i}"></i>`).join('')}</div>
      ${line(more.join(' '), 5)}`));
  }
  const died = r.died.length === 1 ? `${r.died[0].n} died of old age, at ${plural(r.died[0].age, 'day')}.` : r.died.length ? `${r.died.length} died of old age.` : '';
  out.push(slide('bees', `<img class="hg-ws-art" src="/hive-app/card/queen-puffer.webp" alt="" decoding="async">${n_(r.tomorrow)}${label(`${r.tomorrow === 1 ? 'Bee' : 'Bees'} in the morning`)}
    ${verdict(`Queen ${t.queen} laid ${num(r.raised)} more.`)}${line([died, ...t.notes].filter(Boolean).slice(0, 2).join(' '), 5)}${r.record ? `<div class="hg-ws-mem"><span>A record</span>${r.record}</div>` : ''}`));
  return out;
}
