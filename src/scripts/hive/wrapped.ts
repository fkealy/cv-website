// The day, told back at night as 3 printed slides, in the same inks as the ones at the end
// of a run (share.ts): the honey, the raid and the bees. Each is 1 big number, 1 picture
// and hardly any words, with the honey first. The honey's picture is the jars by the hive:
// the winter's, then the ones to keep, solid as far as they've got and striped as far as
// they're heading. It only reads what it's given.
import { type Course, another, headed } from './course';
import { JAR, type JarNow } from './honey';
import { cameTotal, listOf, type NightReport, plural, WHO } from './night';

export type NightSlide = { key: 'honey' | 'raid' | 'bees'; paper: string; ink: string; under: string; dim: string; html: string };
export type Told = {
  /** the jars before today's honey, and now */
  was: JarNow; now: JarNow;
  /** where they're heading. null on the night of the harvest */
  course: Course | null;
  /** the day the harvest's on */
  on: number;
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

/** how full each one is, the winter's first, and never more than 3 of them: once the winter's is full it makes room, and then full ones at the front are 1 jar with a count on it */
export const jarsFor = (t: Told) => {
  const { was, now, course: c } = t, full = (j: { jars: number; part: number }, i: number) => (i < j.jars ? 1 : i === j.jars ? j.part / JAR : 0), need = Math.max(1, now.need);
  const to = c ?? now, n = Math.max(1, now.jars + (now.part ? 1 : 0), to.jars + (to.part ? 1 : 0)), skip = Math.max(0, Math.min(n - 3, now.jars - 1));
  const keep = Array.from({ length: Math.min(3, n - skip) }, (_, i) => { const at = i + skip; return { name: skip && !i ? `${at + 1} jars` : n > 1 ? `Jar ${at + 1}` : 'Your jar', was: full(was, at), now: full(now, at), to: Math.max(full(now, at), full(to, at)), says: full(now, at) >= 1 ? 'Full' : `${at === now.jars ? now.part : 0} of ${JAR}g` }; });
  const fed = Math.min(need, now.fed);
  const winter = { name: 'Winter food', winter: true, was: Math.min(need, was.fed) / need, now: fed / need, to: c ? Math.max(fed / need, c.short ? 1 - c.short / c.need : 1) : fed / need, says: fed >= need ? 'Full' : `${fed} of ${need}g` };
  return fed >= need && keep.length > 2 ? keep : [winter, ...keep.slice(0, 2)];
};
const jarPic = (j: { was: number; now: number; to: number }, i: number, winter: boolean) => `<svg viewBox="0 0 100 132" preserveAspectRatio="xMidYMax" aria-hidden="true"><defs><clipPath id="nw-j${i}"><path d="M20 24h60c9 4 14 9 14 20v66c0 11-5 16-16 16H22c-11 0-16-5-16-16V44c0-11 5-16 14-20z"/></clipPath><pattern id="nw-s${i}" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0h4.5v9H0z" fill="var(--under)"/></pattern></defs>
  <g clip-path="url(#nw-j${i})"><path d="M0 20h100v112H0z" fill="#fff" opacity="0.38"/><rect class="nw-to" style="--k:${k(j.to)}" y="26" width="100" height="100" fill="url(#nw-s${i})"/><rect class="nw-now" style="--k:${k(j.now)};--was:${k(j.was)}" y="26" width="100" height="100" fill="var(--under)"/></g>
  <path d="M20 24h60c9 4 14 9 14 20v66c0 11-5 16-16 16H22c-11 0-16-5-16-16V44c0-11 5-16 14-20z" fill="none" stroke="var(--ink)" stroke-width="5"/><path d="M17 50v44" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity="0.75"/>${winter || j.now >= 1 ? `<rect x="15" y="5" width="70" height="18" rx="4" fill="${winter ? '#fffaf0' : 'var(--ink)'}" stroke="var(--ink)" stroke-width="5"/>` : ''}</svg>`;

const slide = (key: NightSlide['key'], body: string): NightSlide => ({ key, ...INKS[key], html: body });
const n_ = (n: number, plus = false) => `<div class="hg-ws-n" style="--i:1">${plus && n > 0 ? '<span>+</span>' : ''}<b data-n="${n}">${num(n)}</b></div>`;
const label = (x: string) => `<div class="hg-ws-label" style="--i:2">${x}</div>`;
const line = (x: string, i = 3) => (x ? `<div class="hg-ws-line" style="--i:${i}">${x}</div>` : '');
const verdict = (x: string) => `<div class="nw-say" style="--i:4">${x}</div>`;

export function slidesOf(r: NightReport, t: Told): NightSlide[] {
  const out: NightSlide[] = [], c = t.course, jars = jarsFor(t);
  // what was made, and how near that gets them
  const went = [r.cost ? `${num(r.cost)} spent` : '', r.stolen ? `${num(r.stolen)} stolen` : ''].filter(Boolean).join(', ');
  const soon = t.on - r.day, by = soon === 1 ? 'Harvest tomorrow night.' : `Harvest on day ${t.on}.`;
  out.push(slide('honey', `${n_(r.made, true)}${label('Honey made')}${line(went && `${went}.`)}
    <div class="nw-jars" style="--n:${jars.length}" role="img" aria-label="${jars.map((j) => `${j.name}: ${j.says}`).join('. ')}">${jars.map((j, i) => `<figure>${jarPic(j, i, 'winter' in j)}<figcaption><b>${j.name}</b>${j.says}</figcaption></figure>`).join('')}</div>
    ${verdict(c ? headed(c).replace('On course', 'Heading') : 'Harvest tonight.')}${c ? line(`${by} ${another(c)}`.trim(), 5) : ''}`));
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
      <div class="nw-who" style="--i:3">${r.came.map(([key, n]) => `<span><img src="/assets/hive/guide/${key === 'scout' || key === 'giant' || key === 'prize' ? 'hornet' : key}.webp" alt="" width="44" height="44">${num(n)} ${WHO[key][n === 1 ? 0 : 1]}</span>`).join('')}</div>
      <div class="nw-cells" style="--i:3" aria-hidden="true">${Array.from({ length: cells }, (_, i) => `<i${i >= cells - bad ? ' class="is-in"' : ''} style="--d:${i}"></i>`).join('')}</div>
      ${line(more.join(' '), 5)}`));
  }
  const died = r.died.length === 1 ? `${r.died[0].n} died of old age, at ${plural(r.died[0].age, 'day')}.` : r.died.length ? `${r.died.length} died of old age.` : '';
  out.push(slide('bees', `<img class="hg-ws-art" src="/hive-app/card/queen-crest.webp" alt="" decoding="async">${n_(r.tomorrow)}${label(`${r.tomorrow === 1 ? 'Bee' : 'Bees'} in the morning`)}
    ${verdict(`Queen ${t.queen} laid ${num(r.raised)} more.`)}${line([died, ...t.notes].filter(Boolean).slice(0, 2).join(' '), 5)}${r.record ? `<div class="hg-ws-mem"><span>A record</span>${r.record}</div>` : ''}`));
  return out;
}
