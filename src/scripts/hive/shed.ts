// The beekeeper's shed: where a pause is spent, and where everything you own is
// kept. One wide picture made in Blender (models/shed.py) that you drag along,
// with your real jars, queens and map put in it. The window's a hole in the
// picture, so whatever's behind it (the stopped meadow, or the country) shows
// through. This only draws it and moves it: what a touch does is the game's.
import { levelOf } from './harvest';
import { jarsOf, toneOf } from './jars';
import { WHERE } from './shed-where';

const DIR = '/assets/hive/shed/', SLOTS = 8;

type Box = readonly [number, number, number, number];
const pc = (n: number) => `${+(n * 100).toFixed(3)}%`;
const at = ([l, t, w, h]: Box) => `left:${pc(l)};top:${pc(t)};width:${pc(w)};height:${pc(h)}`;
/** row n of a stack of pictures, cut down to `cut`, over its own place in the room */
const piece = (pic: string, whole: Box, cut: Box, row: number, rows: number) => {
  const wide = whole[2] / cut[2];
  return `<i class="hg-shed-bit" style="${at([cut[0], whole[1], cut[2], whole[3]])};background-image:url(${DIR}${pic}.webp);background-size:${pc(wide)} ${rows * 100}%;background-position:${wide > 1 ? pc((cut[0] - whole[0]) / (whole[2] - cut[2])) : '0'} ${pc(row / (rows - 1))}"></i>`;
};
const thing = (k: 'family' | 'map' | 'jars' | 'guide' | 'radio' | 'slate' | 'nucs' | 'post', act: string, inside: string) => `<button type="button" class="hg-shed-it is-${k}" style="${at(WHERE[k])}" ${act}>${inside}</button>`;

export const shedHTML = () => `<div class="hg-shed-view" data-shed-view><div class="hg-shed-room" data-shed-room>
  <img alt="" draggable="false" data-shed-pic><div data-shed-bits></div>
  ${thing('nucs', 'data-shed-spares', '<span class="hg-shed-tag" data-shed-n="spares"></span>')}
  ${thing('family', 'data-shed-line aria-label="Your queens"', '<canvas class="hg-shed-tree" aria-hidden="true" data-shed-tree></canvas><span class="hg-shed-tag">Your queens</span>')}
  ${thing('radio', 'data-music data-radio', '<span class="hg-shed-tag"></span>')}
  ${thing('map', 'data-shed-out', '<span class="hg-shed-tag">The map</span>')}
  ${thing('jars', 'data-shed-jars', '<span class="hg-shed-tag" data-shed-n="jars"></span>')}
  ${thing('post', 'data-shed-post', '<span class="hg-shed-tag">Post<em data-shed-n="post" hidden></em></span>')}
  ${thing('guide', 'data-pause-guide', '<span class="hg-shed-tag">Field guide<em data-pause-n hidden></em></span>')}
  ${thing('slate', 'data-shed-slate', '<span class="hg-shed-chalk" data-shed-chalk></span><canvas data-shed-small hidden></canvas><span class="hg-shed-tag" data-shed-near>What you\'ve found</span>')}
</div></div>
  <button type="button" class="hg-shed-sign is-l" data-shed-go="-1" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg><span></span></button><button type="button" class="hg-shed-sign" data-shed-go="1" hidden><span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>`;

export type ShedLook = {
  /** the shelf, oldest first */
  jars: { n: number; col: string }[];
  spares: number;
  /** letters on the sill, and how many haven't been opened */
  post: [all: number, fresh: number];
  /** draws the family tree, small, for its frame */
  tree: (on: HTMLCanvasElement) => void;
  /** what's chalked on the slate: a big line and a small one */
  chalk: [string, string];
  /** the map of the meadow's on the slate in place of the words */
  near: boolean;
};

export function createShed(root: HTMLElement, still: boolean) {
  const $ = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const view = $('[data-shed-view]'), room = $('[data-shed-room]'), pic = $<HTMLImageElement>('[data-shed-pic]');
  /** fetched before it's wanted, if there's time */
  const load = () => {
    if (pic.src) return;
    pic.onload = () => root.classList.add('is-ready');
    pic.src = `${DIR}room.webp`;
    for (const f of ['jars', 'nucs', 'post']) new Image().src = `${DIR}${f}.webp`;
  };

  // ---- along the bench: a finger scrolls it as it would anything, and the mouse drags it ----
  const mid = (x: number) => x * room.offsetWidth - view.clientWidth / 2;
  /** where the middle of the screen starts: the window, with all of the slate in and, if there's room, the edge of the map */
  const rest = () => Math.min(0.5, Math.max(0.468, 0.612 - view.clientWidth / (room.offsetWidth || 1) / 2));
  // On a screen too narrow for all of it, a sign at the edge says what's over
  // there, and goes to it. Only for things you can use: the suit's a find
  const [fam, map, guide, slate] = [WHERE.family, WHERE.map, WHERE.guide, WHERE.slate];
  const stops = [
    { at: () => 0.235, l: fam[0], r: map[0] + map[2], say: 'Map and queens' },
    { at: rest, l: guide[0], r: slate[0] + slate[2], say: 'Jars and guide' },
  ];
  const signs = [...root.querySelectorAll<HTMLElement>('[data-shed-go]')];
  const next = (dir: number) => {
    const w = room.offsetWidth || 1, l = view.scrollLeft / w, r = l + view.clientWidth / w, half = (r - l) / 2, mid1 = l + half;
    // hidden enough to need saying: more than a third of it's off the screen
    const off = stops.filter((s) => Math.max(0, l - s.l) + Math.max(0, s.r - r) > (s.r - s.l) / 3 && (s.at() - mid1) * dir > 0.02);
    return view.clientWidth ? (dir < 0 ? off.at(-1) : off[0]) : undefined;
  };
  const sign = () => signs.forEach((b) => {
    const to = next(Number(b.dataset.shedGo));
    b.hidden = !to;
    if (to) b.querySelector('span')!.textContent = to.say;
  });
  signs.forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); const to = next(Number(b.dataset.shedGo)); if (to) glide(mid(to.at()), 700); }));
  view.addEventListener('scroll', sign, { passive: true });
  window.addEventListener('resize', sign);
  let seen = false; // the first time in, a look along all of it
  let gliding = 0;
  const stop = () => { cancelAnimationFrame(gliding); gliding = 0; };
  const glide = (to: number, ms: number, wait = 0) => {
    stop();
    if (still) { view.scrollLeft = to; return; }
    const from = view.scrollLeft, t0 = performance.now() + wait;
    const go = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - t0) / ms));
      view.scrollLeft = from + (to - from) * (p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2);
      gliding = p < 1 && root.isConnected ? requestAnimationFrame(go) : 0;
    };
    gliding = requestAnimationFrame(go);
  };
  let held: { x: number; from: number; moved: boolean } | null = null;
  view.addEventListener('pointerdown', (e) => { stop(); held = e.pointerType === 'mouse' && e.button === 0 ? { x: e.clientX, from: view.scrollLeft, moved: false } : null; });
  const onMove = (e: PointerEvent) => {
    if (!held) return;
    if (!(e.buttons & 1)) { held = null; view.classList.remove('is-held'); return; }
    if (Math.abs(e.clientX - held.x) > 6) { held.moved = true; view.classList.add('is-held'); }
    if (held.moved) view.scrollLeft = held.from - (e.clientX - held.x);
  };
  const onUp = () => { if (held && !held.moved) held = null; view.classList.remove('is-held'); };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  // letting go of a drag over something isn't pressing it
  view.addEventListener('click', (e) => { if (held?.moved) { e.stopPropagation(); e.preventDefault(); } held = null; }, true);
  view.addEventListener('wheel', (e) => { stop(); if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { view.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });

  return {
    load,
    /** in through the door: it slides along from the map to the window */
    open: () => {
      load();
      const first = !seen;
      seen = true;
      view.scrollLeft = still ? mid(rest()) : mid(first ? 0.235 : rest() - 0.06);
      if (!still) glide(mid(rest()), first ? 1500 : 700, first ? 700 : 0);
      sign();
    },
    /** the arrow keys */
    nudge: (dir: number) => glide(Math.max(0, Math.min(view.scrollWidth - view.clientWidth, view.scrollLeft + dir * view.clientWidth * 0.5)), 380),
    draw: (l: ShedLook) => {
      const all = l.jars.flatMap(jarsOf), full = all.filter((j) => j.n).length, shelf = all.slice(-SLOTS), boxes = Math.min(3, l.spares);
      $('[data-shed-bits]').innerHTML = shelf.map((j, i) => piece('jars', WHERE.jars, WHERE[`jar${i}` as 'jar0'], Math.round(toneOf(j.col)) * 2 + (levelOf(j.n) > 0.7 ? 1 : 0), 6)).join('')
        + (boxes ? piece('nucs', WHERE.nucs, WHERE.nucs, boxes - 1, 3) : '')
        + piece('post', WHERE.post, WHERE.post, l.post[0] > 1 ? 1 : 0, 2);
      $('[data-shed-n="post"]').hidden = !l.post[1];
      $('[data-shed-n="post"]').textContent = String(l.post[1]);
      $('[data-shed-n="jars"]').textContent = full ? `${full} jar${full > 1 ? 's' : ''}` : 'No jars yet';
      $('[data-shed-spares]').hidden = !boxes;
      $('[data-shed-n="spares"]').textContent = `${l.spares} spare queen${l.spares > 1 ? 's' : ''}`;
      l.tree($<HTMLCanvasElement>('[data-shed-tree]'));
      $('[data-shed-chalk]').innerHTML = `<b>${l.chalk[0]}</b><small>${l.chalk[1]}</small>`;
      $('[data-shed-chalk]').hidden = l.near;
      $('[data-shed-small]').hidden = $('[data-shed-near]').hidden = !l.near;
      const slate = $<HTMLButtonElement>('[data-shed-slate]');
      slate.disabled = !l.near;
    },
    /** the way out through the map: it grows from where it's pinned */
    aim: () => {
      const [x, y, w, h] = WHERE.map;
      root.style.setProperty('--mx', `${(x + w / 2) * room.offsetWidth - view.scrollLeft}px`);
      root.style.setProperty('--my', `${(y + h / 2) * room.offsetHeight + room.offsetTop}px`);
    },
    stop: () => { stop(); window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('resize', sign); },
  };
}
