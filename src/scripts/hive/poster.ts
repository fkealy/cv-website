// The Finders Keepers poster. The firm sends a new one every season (7 days you've
// played, 1 to an edition), it comes in the post, and you pin it up on the wall by
// the bench over the last. It's only to look at: what's on it is bought in the
// catalogue (finders.ts), and its prices are the catalogue's own. It's set by hand
// in the same 4 inks (docs/looks/finders-keepers) at 1 size, and made bigger or
// smaller from there, so it's the same thing on the wall as it is up close.
import { bob, type Good, goodOf, type GoodKey, GOODS } from './finders';
import type { Page } from './pages';

/** how big it's set, and where it goes on the shed's wall: left, right, bottom and top, in metres on the bench's wall */
export const SHEET = { w: 360, h: 514 }, ON_WALL = [0.86, 1.42, 0.14, 0.94] as const;
/** what each puts first, and what it says about it */
const LEADS: [GoodKey, string][] = [
  ['wbc', 'The white one with the pointed roof.'], ['trap', 'Catches the first few that come close.'], ['floor', "Mites drop through it and can't climb back."],
  ['suit', 'White cotton, with a hat and a veil.'], ['skep', 'Woven straw, the old way.'], ['topbar', 'A long box with bars across the top.'],
];
const GROUNDS = ['sun', 'paper', 'orange'];
export type Edition = { n: number; when: string; lead: Good; say: string; ground: string };
/** the nth there's been. The first's from spring 1969, like the catalogue it goes with */
export const editionOf = (n: number): Edition => {
  const [k, say] = LEADS[(n - 1) % LEADS.length];
  return { n, when: `${['Spring', 'Summer', 'Autumn', 'Winter'][(n - 1) % 4]} ${1969 + Math.floor((n - 1) / 4)}`, lead: goodOf(k)!, say, ground: GROUNDS[(n - 1) % GROUNDS.length] };
};
/** which is out, after this many days */
export const editionAt = (days: number, season: number) => 1 + Math.floor(Math.max(0, days) / season);

export const posterHTML = (n: number) => {
  const e = editionOf(n), rest = GOODS.filter((g) => g !== e.lead);
  return `<div class="ps-sheet is-${e.ground}"><b class="ps-name">“Finders Keepers”</b><p class="ps-when"><span>Beekeeping supplies</span><span>${e.when}</span></p>
    <img alt="" draggable="false" src="/assets/hive/shop/${e.lead.key}.webp"><div class="ps-lead"><b>${e.lead.name}</b>${bob(e.lead.price)}</div><p class="ps-say">${e.say}</p>
    <ul>${rest.map((g) => `<li><span>${g.name}</span>${bob(g.price)}</li>`).join('')}</ul></div>`;
};
/** what it says, in words, for a button that's the whole of it */
export const posterSay = (n: number) => { const e = editionOf(n); return `The Finders Keepers poster, ${e.when.toLowerCase()}: ${e.lead.full}, ${e.lead.price} bob`; };
/** the sheet, from w by h of room: how much bigger it goes */
export const posterFit = (w: number, h: number) => Math.max(0.3, Math.min(w / SHEET.w, h / SHEET.h, 1.7));

/** up close to the one on the wall */
export function createPoster(root: HTMLElement, d: { /** which is up */ up: () => number }): Page {
  let z = 1;
  const lay = () => {
    const e = root.querySelector<HTMLElement>('.ps-sheet'), w = root.clientWidth, h = root.clientHeight, wide = w > h;
    if (!e || !w) return new DOMRect(0, 0, 1, 1);
    // under the Back button, unless there's room beside it
    const top = wide ? 16 : 68;
    z = posterFit(w - 24, h - top - 16);
    const l = (w - SHEET.w * z) / 2, t = top + (h - top - 16 - SHEET.h * z) / 2;
    e.style.transform = `translate(${l}px, ${t}px) scale(${z})`;
    return new DOMRect(l, t, SHEET.w * z, SHEET.h * z);
  };
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(lay).observe(root);
  return {
    open() { root.innerHTML = posterHTML(d.up()); root.setAttribute('aria-label', posterSay(d.up())); lay(); },
    back: () => false,
    key: () => false,
    far(box) {
      const n = d.up();
      if (!n) { box.innerHTML = ''; delete box.dataset.n; return; }
      if (box.dataset.n !== `${n}`) { box.innerHTML = `${posterHTML(n)}<i></i><i></i>`; box.dataset.n = `${n}`; }
      if (box.clientWidth) (box.firstElementChild as HTMLElement).style.transform = `scale(${box.clientWidth / SHEET.w})`;
    },
    spot: lay,
  };
}
