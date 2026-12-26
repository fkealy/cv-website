// The comb and the bees on it, drawn in SVG: shared by the book's look inside a
// hive and by the night, so a bee looks the same wherever you meet her.
import { habit, jobOf, TRAITS } from './catalogue';
import { plural } from './night';
import type { Queen, Worker } from './saves';
import type { Part, Sheet } from '../bee-view';

/** a cell's size, middle to corner, in the drawing's own units */
export const S = 24;
export const SQ = Math.sqrt(3);
export const hex = Array.from({ length: 6 }, (_, k) => { const a = (Math.PI / 180) * (60 * k - 30); return `${(Math.cos(a) * S * 0.97).toFixed(1)},${(Math.sin(a) * S * 0.97).toFixed(1)}`; }).join(' ');
/** where a cell sits: column and row, sharing walls */
export const cellAt = (cq: number, cr: number): [number, number] => [S * SQ * (cq + cr / 2), S * 1.5 * cr];
/** the same number between 0 and 1 for the same cell, every time */
export const rnd = (k: number) => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const wall = `<polygon class="hg-wall" points="${hex}"/><polygon class="hg-pit" points="${hex}" transform="scale(.82)"/>`;
export const placeAt = (x: number, y: number) => `translate(${x.toFixed(1)} ${y.toFixed(1)})`;

// the queen is long: lift her and shrink her so her body stays in her cell
const QDY = 4;
const QFIT = (k: number) => `translate(0 ${(-QDY * k).toFixed(1)}) scale(${k})`;
export const queenCell = (q: Queen, x: number, y: number) => `<g class="hg-cell is-queen" data-cell="q" tabindex="0" role="button" aria-label="Queen ${q.n}" transform="${placeAt(x, y)}">${wall}<g class="hg-wig is-slow"><use href="#hg-queen" transform="rotate(${(rnd(0) * 30 - 15).toFixed(0)}) ${QFIT(0.8)}"/></g><text class="hg-cell-name" y="${(S * 0.82).toFixed(1)}">Queen ${q.n}</text></g>`;
/** young bees are fuzzy and pale; old foragers go shiny, with frayed wings */
export const lookOf = (w: Worker, age: number) => (age <= 3 ? 'young' : age + (w.worn ?? 0) >= 30 ? 'old' : 'adult');
/** k: which cell, for its own bit of wobble. i: her place in the list. face: which way she's turned. more: anything on top of her */
export const beeCell = (w: Worker, d: number, k: number, i: number, x: number, y: number, face: number, more = '') => {
  const age = Math.max(0, d - w.born), job = jobOf(age);
  return `<g class="hg-cell is-${job.toLowerCase()}" data-cell="${i}" tabindex="0" role="button" aria-label="${w.n}, ${job.toLowerCase()}" transform="${placeAt(x, y)}">${wall}<g class="hg-wig" style="animation-delay:-${(rnd(k) * 3).toFixed(2)}s"><use href="#hg-w-${lookOf(w, age)}" transform="rotate(${face.toFixed(0)}) scale(${(0.92 + rnd(k + 3) * 0.1).toFixed(2)})"/>${more}</g><text class="hg-cell-name" y="${(S * 0.82).toFixed(1)}">${w.n}</text></g>`;
};

const legs = '<g stroke="#1a1208" stroke-width=".9" stroke-linecap="round" fill="none"><path d="M-2.4-3.6-5.6-6.8-6.6-6.6M2.4-3.6 5.6-6.8 6.6-6.6M-3-1.8-7.2-1.4-8-.2M3-1.8 7.2-1.4 8-.2M-2.6.4-6.4 4.4-6.8 5.8M2.6.4 6.4 4.4 6.8 5.8"/></g>';
const head = '<ellipse cy="-7.3" rx="2.7" ry="2.3" fill="#1a1208"/><ellipse cx="-1.75" cy="-7.5" rx="1.05" ry="1.6" fill="#2b2b34"/><ellipse cx="1.75" cy="-7.5" rx="1.05" ry="1.6" fill="#2b2b34"/><circle cx="-1.9" cy="-8" r=".35" fill="#cfd6e6"/><circle cx="1.6" cy="-8" r=".35" fill="#cfd6e6"/><path d="M-.9-9.2q-1.2-2.6-3.4-3.4M.9-9.2q1.2-2.6 3.4-3.4" stroke="#1a1208" stroke-width=".75" fill="none" stroke-linecap="round"/>';
const wing = (frayed: boolean) => `<g>${[-1, 1].map((sx) => `<g transform="scale(${sx} 1)"><path d="${frayed ? 'M-1.2-3.4C-5-6.5-10.5-5.6-11.2-2.4l-.9.5.6.9c-.5 1.6-1.6 1.8-.4 2.6l-1.6.4c-2 .4-5-.4-8.1-3.4' : 'M-1.2-3.4C-5-6.5-10.8-5.4-11.6-1.6-12 1.6-6 2.4-1.4-1z'}" fill="url(#hg-wingfill)" stroke="#e9eef8" stroke-width=".35" opacity=".85"/><path d="M-2-2.6-9.6-3.2M-3.2-2.2-7.8.2M-6-3.6-6.4.6" stroke="#c9d3e6" stroke-width=".3" fill="none" opacity=".7"/><path d="M-1.6.4C-4.2-.4-7.6 1-7.6 3.2-7.4 4.6-3.6 3.6-1.4 1.4z" fill="url(#hg-wingfill)" stroke="#e9eef8" stroke-width=".3" opacity=".7"/></g>`).join('')}</g>`;
const abd = (id: string, top: string, mid: string, ry: number, bands: number) => `<linearGradient id="hg-abd-${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${mid}"/><stop offset=".5" stop-color="${top}"/><stop offset="1" stop-color="${mid}"/></linearGradient><clipPath id="hg-clip-${id}"><ellipse cy="${(ry * 0.78).toFixed(1)}" rx="4.4" ry="${ry}"/></clipPath><g clip-path="url(#hg-clip-${id})"><ellipse cy="${(ry * 0.78).toFixed(1)}" rx="4.4" ry="${ry}" fill="url(#hg-abd-${id})"/>${Array.from({ length: bands }, (_, b) => `<rect x="-5" y="${(1.2 + b * ((ry * 1.5) / bands)).toFixed(1)}" width="10" height="${((ry * 0.55) / bands + 0.6).toFixed(1)}" fill="#1a1208" opacity=".9"/>`).join('')}<ellipse cx="-1.6" cy="${(ry * 0.5).toFixed(1)}" rx="1" ry="${(ry * 0.5).toFixed(1)}" fill="#fff" opacity=".18"/></g>`;
const thorax = (fur: string, dark: string, r: number, shiny: boolean) => `<circle cy="-2.7" r="${r}" fill="${dark}"/><circle cy="-2.7" r="${r}" fill="none" stroke="${fur}" stroke-width="${shiny ? 0.5 : 1.3}" stroke-dasharray=".5 .7" opacity="${shiny ? 0.5 : 0.95}"/><circle cx="-.8" cy="-3.6" r="${(r * 0.45).toFixed(1)}" fill="${fur}" opacity="${shiny ? 0.15 : 0.4}"/>`;
const pollens = [['#f2c21d', '#e0a417', '#f7d75a'], ['#e98a2a', '#d46e1c', '#f2a24d'], ['#b8c23a', '#9aa52a', '#d0d860']];
export const combDefs = `<defs>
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

// ---- what there is to say about each of them ----
export const DO: Record<string, string> = { Cleaner: 'Cleaning out cells so the queen can lay in them.', Nurse: 'Feeding the young.', Builder: 'Making wax and building comb.', Guard: 'Checking everyone who comes to the door.', Forager: 'Out in the meadow for nectar and pollen.' };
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
// how long she's got: her life, less what flying and mites have used up
export const lifeLeft = (w: Worker, age: number) => {
  const left = Math.round(w.life - age - (w.worn ?? 0));
  return left <= 1 ? 'her last day or so' : `about ${plural(left, 'day')} left`;
};
/** the pages of the close-up: the queen first, then her daughters, youngest first, as on the comb */
export function beePages(ws: Worker[], q: Queen | null, d: number, spare: number) {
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
  return { keys, sheet };
}
