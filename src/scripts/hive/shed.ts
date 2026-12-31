// The beekeeper's shed: where a pause is spent, and where everything you own is
// kept. It's a real room made in Blender (models/shed.py) and taken apart: the
// wall, the bench and each thing on it is a flat picture, stood here at its own
// depth, so moving along gives real perspective and nothing's drawn again. The
// view scrolls as anything does, but what's in it stays put and the room is moved
// past instead: 1 transform, on 2 layers. The 2nd is what's to be touched, over
// all the pictures, so the bench can't cut its tags off. The window's a hole in the wall, so
// whatever's behind it (the stopped meadow, or the country) shows through. The
// queens' roll and the shelves of jars are the very things you go up close to
// (`far` in pages.ts), so moving in (`near`) is only getting nearer.
// This only draws it and moves it: what a touch does is the game's.
import { PARTS, ROOM, WHERE } from './shed-where';

const DIR = '/assets/hive/shed/', PICS = ['wall', 'bench', 'things', 'ends', 'glass'];
/** a phone gets the small ones: the big wall alone takes 55MB once it's unpacked */
const SET = globalThis.screen && Math.min(Math.max(screen.width, innerWidth), Math.max(screen.height, innerHeight)) < 700 ? '-s.webp' : '.webp';
/** how far past the ends of the wall you can stand, in metres, so you see it turn the corner */
const PAST = 0.3;
const SPAN = ROOM.w + PAST * 2, MID = SPAN / 2;

type Part = keyof typeof PARTS;
type Thing = 'family' | 'map' | 'jars' | 'guide' | 'radio' | 'slate' | 'nucs' | 'post';
/** Nothing may lie at the very depth of what's behind it: an iPhone can't tell which is in front, and the queens' wall went missing as you
 *  scrolled. So what's flat on something stands a centimetre off it */
const OFF = 0.01;
/** the queens' roll stands on brackets, so it's further out, and its button's a centimetre in front of it */
const ROLL = 0.05;
const m = (n: number) => `calc(var(--shed-u) * ${+n.toFixed(4)})`;
const pc = (n: number) => `${+(n * 100).toFixed(3)}%`;
/** where a flat thing stands: its top left corner across, down and out from the wall, how big, and how it's turned. All in metres */
const stand = (x: number, y: number, out: number, w: number, h: number, round = 0, back = 0) =>
  `left:${m(x + PAST)};top:${m(y)};width:${m(w)};height:${m(h)}${out || round || back ? `;transform:translateZ(${m(out)})${round ? ` rotateY(${round}deg)` : ''}${back ? ` rotateX(${back}deg)` : ''}` : ''}`;
const part = (k: Part, more = '') => {
  const [pic, l, t, w, h, x, y, out, wide, tall, round, back] = PARTS[k];
  return `<i class="hg-shed-bit"${more} style="${stand(x, k.startsWith('nucs-top') ? y - OFF / 2 : y, out, wide, tall, round, back)};background-image:url(${DIR}${pic}${SET});background-size:${pc(1 / w)} ${pc(1 / h)};background-position:${pc(w < 1 ? l / (1 - w) : 0)} ${pc(h < 1 ? t / (1 - h) : 0)}"></i>`;
};
/** a box that's really a box: you see its near side, its top, and whichever end you're off to */
const solid = (k: 'hive' | 'nuc1' | 'nuc2' | 'nuc3') => (['top', 'left', 'right', 'front'] as const).map((s) => part(`${k}-${s}`)).join('');
const inMetres = (k: Thing | 'window') => { const [l, t, w, h, out] = WHERE[k]; return { x: l * ROOM.w, y: t * ROOM.h, w: w * ROOM.w, h: h * ROOM.h, out, /** how much bigger it looks than it would on the wall */ k: ROOM.eye / (ROOM.eye - out) }; };
const thing = (k: Thing, act: string, inside: string) => {
  const b = inMetres(k), [, , , , , x, y, out, w, h, , back] = PARTS.slate;
  return `<button type="button" class="hg-shed-it is-${k}" style="--k:${+(1 / b.k).toFixed(3)};${k === 'slate' ? stand(x, y, out + 0.004, w, h, 0, back) : stand(b.x, b.y, k === 'family' ? ROLL + OFF : b.out && b.out + 0.004, b.w, b.h)}" ${act}>${inside}</button>`;
};

/** the queens' roll and the jars, drawn from here as they are up close. The roll's rollers stand off the wall */
const far = (k: Thing, what: string, off = OFF) => { const b = inMetres(k); return `<div style="${stand(b.x, b.y, b.out || off, b.w, b.h)}" class="hg-shed-far" aria-hidden="true" data-far="${what}"></div>`; };

export const shedHTML = () => {
  const win = inMetres('window');
  return `<div class="hg-shed-view" data-shed-view><div class="hg-shed-walk" style="--shed-w:${ROOM.w};--shed-span:${SPAN};--shed-h:${ROOM.h};--shed-eye:${ROOM.eye}"><div class="hg-shed-stage"><div class="hg-shed-room" data-shed-room>
  <img class="hg-shed-glass" alt="" draggable="false" style="${stand(win.x, win.y, -OFF, win.w, win.h)}" data-shed-pic="glass"><img class="hg-shed-wall" alt="" draggable="false" style="${stand(-ROOM.lap, 0, 0, ROOM.w + ROOM.lap * 2, ROOM.h)}" data-shed-pic="wall">
  ${(['end-l', 'end-r', 'roof', 'sill-top', 'sill', 'under', 'top', 'front', 'suit', 'shelf', 'crock', 'plane', 'radio', 'mug', 'case-left', 'case-right', 'guide', 'guide-edge', 'slate', 'twine', 'wax', 'smoker', 'tank', 'lids'] as Part[]).map((k) => part(k, k === 'suit' ? ' data-suit' : '')).join('')}${solid('hive')}${part('comb')}<div class="hg-shed-bits" data-shed-bits></div>
  ${far('family', 'line', ROLL)}${far('jars', 'jars')}
  ${part('lamp1')}${part('lamp2')}
</div><div class="hg-shed-room is-near-you" data-shed-room>
  ${thing('family', 'data-shed-line aria-label="Your queens"', '<span class="hg-shed-tag">Your queens</span>')}
  ${thing('map', 'data-shed-out', '<span class="hg-shed-tag">The map</span>')}
  ${thing('nucs', 'data-shed-spares', '<span class="hg-shed-tag" data-shed-n="spares"></span>')}
  ${thing('radio', 'data-music data-radio', '<span class="hg-shed-tag"></span>')}
  ${thing('guide', 'data-pause-guide', '<span class="hg-shed-tag">Field guide<em data-pause-n hidden></em></span>')}
  ${thing('post', 'data-shed-post', '<span class="hg-shed-tag">Post<em data-shed-n="post" hidden></em></span>')}
  ${thing('slate', 'data-shed-slate', '<span class="hg-shed-chalk" data-shed-chalk></span><canvas data-shed-small hidden></canvas><span class="hg-shed-tag" data-shed-near>What you\'ve found</span>')}
  ${thing('jars', 'data-shed-jars', '<span class="hg-shed-tag" data-shed-n="jars"></span>')}
</div></div></div></div>
  <button type="button" class="hg-shed-sign is-l" data-shed-go="-1" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg><span></span></button><button type="button" class="hg-shed-sign" data-shed-go="1" hidden><span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>`;
};

export type ShedLook = {
  /** how many jars there are with honey in */
  jars: number;
  spares: number;
  /** letters in the rack, and how many haven't been opened */
  post: [all: number, fresh: number];
  /** draws the queens' roll or the jars, as they look from here */
  far: (what: 'line' | 'jars', box: HTMLElement) => void;
  /** what's chalked on the slate: a big line and a small one */
  chalk: [string, string];
  /** the map of the meadow's on the slate in place of the words */
  near: boolean;
};

export function createShed(root: HTMLElement, still: boolean) {
  const $ = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const view = $('[data-shed-view]'), rooms = [...root.querySelectorAll<HTMLElement>('[data-shed-room]')], room = rooms[0];
  /** fetched before it's wanted, if there's time. It's shown once all of it's here */
  let asked = false;
  const load = () => {
    if (asked) return;
    asked = true;
    root.querySelectorAll<HTMLImageElement>('[data-shed-pic]').forEach((i) => { i.src = `${DIR}${i.dataset.shedPic}${SET}`; });
    void Promise.all(PICS.map((f) => { const i = new Image(); i.src = `${DIR}${f}${SET}`; return i.decode?.().catch(() => {}); })).then(() => root.classList.add('is-ready'));
  };

  // ---- along the bench: a finger scrolls it as it would anything, and the mouse drags it ----
  /** pixels to a metre of wall */
  const unit = () => room.offsetHeight / ROOM.h || 1;
  /** how many metres the middle of the view is from the middle of the window */
  const along = () => (view.clientWidth ? (view.scrollLeft + view.clientWidth / 2) / unit() - MID : 0);
  /** how far it's scrolled to stand in front of x metres */
  const mid = (x: number) => (x + MID) * unit() - view.clientWidth / 2;
  const half = () => view.clientWidth / unit() / 2;
  /** the scroll moves nothing by itself: the room goes past by this much */
  const move = () => { const t = `translate3d(${-view.scrollLeft}px, 0, 0)`; for (const r of rooms) r.style.transform = t; };
  /** where the middle of the screen starts: the window, and as much of the jars as there's room for */
  const rest = () => (half() > 1.6 ? 0.15 : 0);
  // On a screen too narrow for all of it, a sign at the edge says what's over
  // there, and goes to it. Only for things you can use: the suit's a find
  const span = (...ks: (Thing | 'window')[]) => { const all = ks.map(inMetres); return { l: Math.min(...all.map((b) => b.x)) - ROOM.w / 2, r: Math.max(...all.map((b) => b.x + b.w)) - ROOM.w / 2 }; };
  const stop1 = (say: string, b: { l: number; r: number }, at = () => (b.l + b.r) / 2) => ({ say, ...b, at });
  const stops = [stop1('Queens', span('family')), stop1('Map', span('map')), stop1('Window', span('guide', 'window'), rest), stop1('Jars', span('jars'))];
  const signs = [...root.querySelectorAll<HTMLElement>('[data-shed-go]')];
  const next = (dir: number) => {
    const at = along(), l = at - half(), r = at + half();
    // hidden enough to need saying: more than a third of it's off the screen
    const off = stops.filter((s) => Math.max(0, l - s.l) + Math.max(0, s.r - r) > (s.r - s.l) / 3 && (s.at() - at) * dir > 0.14);
    return view.clientWidth ? (dir < 0 ? off.at(-1) : off[0]) : undefined;
  };
  const sign = () => signs.forEach((b) => {
    const to = next(Number(b.dataset.shedGo));
    b.hidden = !to;
    if (to) b.querySelector('span')!.textContent = to.say;
  });
  signs.forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); const to = next(Number(b.dataset.shedGo)); if (to) glide(mid(to.at()), 700); }));
  const onScroll = () => { move(); sign(); };
  view.addEventListener('scroll', onScroll, { passive: true });
  // what's on the wall is drawn to fit, so a new size draws it again. You stay where you were along it
  let far = () => {}, size = 0, later = 0, was = 0;
  const onSize = () => {
    if (!stood && view.clientWidth && size && room.offsetHeight !== size) view.scrollLeft = mid(was);
    onScroll();
    clearTimeout(later); later = window.setTimeout(() => { if (room.offsetHeight && room.offsetHeight !== size) far(); }, 160);
  };
  window.addEventListener('resize', onSize);
  view.addEventListener('scroll', () => { if (room.offsetHeight === size) was = along(); }, { passive: true });
  // on to something with the keyboard that's off the edge: go to it
  view.addEventListener('focusin', (e) => {
    const b = (e.target as HTMLElement).getBoundingClientRect(), v = view.getBoundingClientRect();
    if (b.width && (b.left < v.left || b.right > v.right) && (e.target as HTMLElement).matches(':focus-visible')) glide(view.scrollLeft + b.left + b.width / 2 - v.left - v.width / 2, 380);
  });
  let seen = false; // the first time in, a look along all of it
  let gliding = 0;
  const stop = () => { cancelAnimationFrame(gliding); gliding = 0; };
  const glide = (to: number, ms: number, wait = 0) => {
    stop();
    if (still) { view.scrollLeft = to; move(); return; }
    const from = view.scrollLeft, t0 = performance.now() + wait;
    const go = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - t0) / ms));
      view.scrollLeft = from + (to - from) * (p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2);
      move();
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

  // The start of the game stands where it likes (arrival.ts): in front of x, y in metres, k times nearer
  let stood: { x: number; y: number; k: number; cx?: number; cy?: number } | null = null, off = { x: 0, y: 0, k: 1 };
  const stand = (to: typeof stood) => {
    if (!to && !stood) return;
    stood = to;
    const w = view.clientWidth, h = view.clientHeight, u = unit();
    if (!to || !w) { off = { x: 0, y: 0, k: 1 }; view.style.transform = ''; return; }
    const { x, y, k, cx = 0.5, cy = 0.5 } = to, hold = (v: number, size: number) => (k >= 1 ? Math.min(0, Math.max(size - size * k, v)) : v); // never past the edge of the picture
    view.scrollLeft = (x + PAST) * u - cx * w;
    move();
    off = { k, x: hold(cx * w - k * ((x + PAST) * u - view.scrollLeft), w), y: hold(cy * h - k * (room.offsetTop + y * u), h) };
    view.style.transform = `translate(${off.x}px, ${off.y}px) scale(${k})`;
  };

  return {
    load,
    along,
    stand,
    /** where x, y on the wall is on the screen just now, and how many pixels a metre is */
    where: (x: number, y: number) => { const u = unit(); return view.clientWidth ? { x: off.x + off.k * ((x + PAST) * u - view.scrollLeft), y: off.y + off.k * (room.offsetTop + y * u), u: u * off.k } : null; },
    /** in through the door: it slides along from the map to the window */
    open: () => {
      load();
      const first = !seen;
      seen = true;
      view.scrollLeft = still ? mid(rest()) : mid(first ? stops[0].at() : rest() - 0.45);
      if (!still) glide(mid(rest()), first ? 1500 : 700, first ? 700 : 0);
      onScroll();
    },
    /** the arrow keys */
    nudge: (dir: number) => glide(Math.max(0, Math.min(view.scrollWidth - view.clientWidth, view.scrollLeft + dir * view.clientWidth * 0.5)), 380),
    draw: (l: ShedLook) => {
      const full = l.jars, boxes = Math.min(3, l.spares);
      $('[data-shed-bits]').innerHTML = (boxes ? part(`nucs-top${boxes as 1 | 2 | 3}`) + ([1, 2, 3] as const).slice(0, boxes).map((n) => solid(`nuc${n}`)).join('') : '') + part(l.post[0] > 1 ? 'post2' : 'post1');
      $('[data-shed-n="post"]').hidden = !l.post[1];
      $('[data-shed-n="post"]').textContent = String(l.post[1]);
      $('[data-shed-n="jars"]').textContent = full ? `${full} jar${full > 1 ? 's' : ''}` : 'No jars yet';
      $('[data-shed-spares]').hidden = !boxes;
      $('[data-shed-n="spares"]').textContent = `${l.spares} spare queen${l.spares > 1 ? 's' : ''}`;
      far = () => { size = room.offsetHeight; if (size) root.querySelectorAll<HTMLElement>('[data-far]').forEach((b) => l.far(b.dataset.far as 'line', b)); };
      far();
      $('[data-shed-chalk]').innerHTML = `<b>${l.chalk[0]}</b><small>${l.chalk[1]}</small>`;
      $('[data-shed-chalk]').hidden = l.near;
      $('[data-shed-small]').hidden = $('[data-shed-near]').hidden = !l.near;
      const slate = $<HTMLButtonElement>('[data-shed-slate]');
      slate.disabled = !l.near;
    },
    /** Going up to something, or back from it (`out`). The room and the page over it move as 1: the thing's box in the shed goes to `spot`, which
     *  is where it is up close, and the page fades in over it on the way. Resolves once you're there. spot: null for things that are only near it */
    near: async (what: Element, page: HTMLElement, spot: DOMRect | null, out = false) => {
      if (still || !view.animate) return;
      root.classList.add('is-near'); // it may be hidden, and has to be there to be measured
      move();
      const b = what.getBoundingClientRect(), w = view.clientWidth, h = view.clientHeight;
      if (!b.width) { root.classList.remove('is-near'); return; }
      if (!spot) { const k = Math.min((w * 0.94) / b.width, (h * 0.86) / b.height); spot = new DOMRect((w - b.width * k) / 2, (h - b.height * k) / 2, b.width * k, b.height * k); }
      const k = spot.width / b.width, o: KeyframeAnimationOptions = { duration: out ? 460 : 620, easing: 'cubic-bezier(0.5, 0, 0.2, 1)', direction: out ? 'reverse' : 'normal', fill: 'both' };
      const to = (x: number, y: number, s: number) => ({ transform: `translate(${x}px, ${y}px) scale(${s})`, transformOrigin: '0 0' });
      // both go in a straight line at the same pace, so they never come apart
      const all = [
        view.animate([to(0, 0, 1), to(spot.left - k * b.left, spot.top - k * b.top, k)], o),
        page.animate([to(b.left - spot.left / k, b.top - spot.top / k, 1 / k), to(0, 0, 1)], o),
        page.animate([{ opacity: 0 }, { opacity: 0, offset: 0.3 }, { opacity: 1, offset: 0.75 }, { opacity: 1 }], { ...o, easing: 'linear' }),
      ];
      await Promise.race([Promise.all(all.map((a) => a.finished)), new Promise((r) => setTimeout(r, 900))]).catch(() => {});
      all.forEach((a) => a.cancel());
      root.classList.remove('is-near');
    },
    /** the way out through the map: it grows from where it's pinned */
    aim: () => {
      const b = $('[data-shed-out]').getBoundingClientRect(), v = root.getBoundingClientRect();
      root.style.setProperty('--mx', `${b.left + b.width / 2 - v.left}px`);
      root.style.setProperty('--my', `${b.top + b.height / 2 - v.top}px`);
    },
    stop: () => { stop(); window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('resize', onSize); clearTimeout(later); },
  };
}
