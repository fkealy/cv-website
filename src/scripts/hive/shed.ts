// The beekeeper's shed: where a pause is spent, and where everything you own is
// kept. You stand in the middle of it and turn round. It has 4 walls and each
// has 1 job: the bench and the window, the queens, the door, and the jars. It's a
// real room made in Blender (models/shed.py). As you never move, only turn, 1
// flat picture of each wall, taken from right where you stand, is exact at every
// angle, bench, floor and ceiling included. So a frame is 1 transform for each
// wall in sight, and none of it has any depth for a phone to sort.
// What comes and goes (a letter, a box of bees, an order at the door) is a
// picture laid over its wall, with its shadow. The window's a hole, so whatever's
// behind it (the stopped meadow, or the country) shows through. The queens'
// roll and the shelves of jars are the very things you go up close to (`far` in
// pages.ts), so moving in (`near`) is only getting nearer.
// This only draws it and turns it: what a touch does is the game's.
//
// Once it's been swept (the 3rd day on), it's a real room (`room.ts`) that you walk about in. Drag to look any way,
// hold to walk to your finger, and walk into a bench to lean over it. Everything you press is the same, hung in the
// same places, only turned with the room's own camera (`place`) and as far out from the wall as the thing itself is
// (`OUT`). If the room won't load, it's the flat pictures as before.
import { ON_WALL } from './poster';
import { createRoom, type Room } from './room';
import { PICS, ROOM, THINGS, type WallName, WALLS } from './shed-where';

const DIR = '/assets/hive/shed/';
/** a phone gets the small ones */
const SET = globalThis.screen && Math.min(Math.max(screen.width, innerWidth), Math.max(screen.height, innerHeight)) < 700 ? '-s.webp' : '.webp';
/** the walls, in the order you come to them turning left. A quarter turn each */
export const ROUND: WallName[] = ['bench', 'queens', 'door', 'shelves'];
const NAMES: Record<WallName, string> = { bench: 'Bench', queens: 'Queens', door: 'Door', shelves: 'Jars' };
/** how many metres of wall fit up the screen, and the most there's ever across it */
const TALL = 2.7, WIDE = 4.1;
/** pixels to a metre of wall on a screen this big */
export const metre = (w: number, h: number) => Math.max(h / TALL, w / WIDE);
type Pic = keyof typeof PICS;
type Box = readonly [l: number, r: number, b: number, t: number];
/** the hole in the wall, and the front of the case the jars are in */
const WINDOW: Box = [-0.53, 0.53, -0.15, 0.59], CASE: Box = [-0.611, 0.611, -0.8, 1.2];
/** the queens' pictures, and the roll beside them with the family tree on it. On a tall screen the pictures are what you face, and the roll's
 *  just enough in sight that you look along to it. HANG matches the size in queens-wall.ts, and ROLL matches WALL in roll-board.ts */
const ROLL: Record<'tall' | 'wide', Box> = { tall: [0.46, 1.76, -0.43, 1.07], wide: [-0.45, 1.55, -0.4, 1.02] };
export const HANG: Record<'tall' | 'wide', Box> = { tall: [-0.68, 0.38, -0.33, 1.07], wide: [-1.66, -0.56, -0.4, 1.02] };

const m = (n: number) => `calc(var(--shed-u) * ${+n.toFixed(4)})`;
/** where something goes on its wall. 0, 0 is straight ahead of you */
const put = ([l, r, b, t]: Box) => `left:${m(l)};top:${m(-t)};width:${m(r - l)};height:${m(t - b)}`;
const boxOf = (k: keyof typeof THINGS): Box => THINGS[k].slice(1) as unknown as Box;
const join = (...all: Box[]): Box => [Math.min(...all.map((b) => b[0])), Math.max(...all.map((b) => b[1])), Math.min(...all.map((b) => b[2])), Math.max(...all.map((b) => b[3]))];
const thing = (k: string, box: Box, act: string, inside: string) => `<button type="button" class="hg-shed-it is-${k}" style="${put(box)}" ${act}>${inside}</button>`;
const tag = (say: string, more = '') => `<span class="hg-shed-tag"${more}>${say}</span>`;

/** what's pressed, on each wall */
const TOUCH: Record<WallName, () => string> = {
  bench: () => `${thing('radio', boxOf('radio'), 'data-music data-radio', tag(''))}${thing('sheet', boxOf('sheet'), 'data-shed-sheet', tag('What\'s under here?'))}
    ${thing('guide', boxOf('guide'), 'data-pause-guide', tag('Field guide<em data-pause-n hidden></em>'))}${thing('catalogue', boxOf('catalogue'), 'data-shed-shop', tag('Catalogue'))}
    ${thing('post', boxOf('post2'), 'data-shed-post', tag('Post<em data-shed-n="post" hidden></em>'))}
    ${thing('poster', ON_WALL, 'data-shed-poster', `<div class="hg-shed-far" aria-hidden="true" data-far="poster"></div>${tag('Poster')}`)}
    ${thing('slate', boxOf('slate'), 'data-shed-slate', '<span class="hg-shed-chalk" data-shed-chalk></span><canvas data-shed-small hidden></canvas><span class="hg-shed-tag" data-shed-near>What you\'ve found</span>')}`,
  queens: () => `<div class="hg-shed-far" aria-hidden="true" data-far="pics" data-hang-at></div><button type="button" class="hg-shed-it is-pics" data-hang-at data-shed-pics>${tag('Your queens')}</button>
    <div class="hg-shed-far" aria-hidden="true" data-far="line" data-roll></div><button type="button" class="hg-shed-it is-family" data-roll data-shed-line>${tag('Family tree')}</button>
    ${thing('nucs', join(boxOf('nuc1'), boxOf('nuc2'), boxOf('nuc3')), 'data-shed-spares', tag('', ' data-shed-n="spares"'))}`,
  door: () => `${thing('map', boxOf('map'), 'data-shed-out', tag('The map'))}${thing('order', boxOf('order'), 'data-shed-order', tag('Your order'))}`,
  shelves: () => `<div class="hg-shed-far" aria-hidden="true" data-far="jars" style="${put(CASE)}"></div>${thing('jars', CASE, 'data-shed-jars', tag('', ' data-shed-n="jars"'))}`,
};

export const shedHTML = () => `<div class="hg-shed-view" data-shed-view><div class="hg-shed-eye">${ROUND.map((w) => `<div class="hg-shed-wall" data-wall="${w}">
  ${w === 'bench' ? `<img class="hg-shed-glass" alt="" draggable="false" style="${put(WINDOW)}" data-shed-pic="glass">` : ''}<img alt="" draggable="false" style="${put(WALLS[w])}" data-shed-wall="${w}">
  ${(Object.keys(PICS) as Pic[]).filter((k) => PICS[k][0] === w).map((k) => `<img alt="" draggable="false" style="${put(PICS[k].slice(1) as unknown as Box)}" data-shed-pic="${k.split('_')[0]}-${w}" data-its="${k.split('_')[0]}" hidden>`).join('')}
  ${TOUCH[w]()}</div>`).join('')}</div></div>
  <button type="button" class="hg-shed-sign is-l" data-shed-go="1"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg><span></span></button><button type="button" class="hg-shed-sign" data-shed-go="-1"><span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>`;

export type ShedLook = {
  /** nobody's been in for years */
  dusty: boolean;
  /** how many jars there are with honey in */
  jars: number;
  spares: number;
  /** letters in the rack, and how many haven't been opened */
  post: [all: number, fresh: number];
  /** still under its sheet */
  covered: boolean;
  /** on the mat: what you sent for */
  order: boolean;
  /** on its hook by the door */
  suit: boolean;
  /** all there is so far is the catalogue, and the last keeper's box of bees */
  first: boolean;
  /** there's a poster up */
  poster: boolean;
  /** draws the queens' pictures, their family tree, the jars or the poster, as they look from here */
  far: (what: 'pics' | 'line' | 'jars' | 'poster', box: HTMLElement) => void;
  /** what's chalked on the slate: a big line and a small one */
  chalk: [string, string];
  /** the map of the meadow's on the slate in place of the words */
  near: boolean;
};
/** Standing somewhere, for the start of the game: facing this wall with x, y on it (metres from straight ahead) at cx, cy (0 to 1) on
 *  the screen, k times nearer. more: turned on from there, in degrees left. down: looking down, in degrees */
export type Stood = { wall: WallName; x: number; y: number; k: number; cx?: number; cy?: number; more?: number; down?: number };

export type Shed = ReturnType<typeof createShed>;
export function createShed(root: HTMLElement, still: boolean) {
  const $ = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  // ---- the real room ----
  const P0 = ROOM.half, restAt = (deg: number) => (Math.abs(wrap(deg)) < 45 ? -4 : 0); // where you look when you've just turned to a wall: a touch down at the bench, and straight at the rest
  const canvas = document.createElement('canvas');
  canvas.className = 'hg-shed-room';
  let room: Room | null = null, canRoom = typeof WebGL2RenderingContext !== 'undefined', real = false;
  /** where your eyes are, from the middle of the room, and how far up you're looking (degrees) */
  const eye = { x: 0, y: 0, z: 0 };
  let pitch = 0;
  const view = $('[data-shed-view]'), walls = ROUND.map((w) => $(`[data-wall="${w}"]`));
  let look: ShedLook | null = null;

  // ---- the pictures ----
  let asked = false, dusty: boolean | null = null;
  const fetchPic = (i: HTMLImageElement, name: string) => { const src = `${DIR}${name}${SET}`; if (i.getAttribute('src') !== src) i.src = src; return i.decode?.().catch(() => {}); };
  /** what's in it now, and nothing that isn't */
  let loading: Promise<void> | null = null;
  const dress = (): Promise<void> => {
    if (!asked || !look) return Promise.resolve(); // what's in it says which shed to fetch, so `draw` comes before `load`
    const l = look, was = dusty, now = !!l?.dusty, wants = !!l && !now && !l.first && canRoom;
    if (wants && !room) {
      loading ??= createRoom(canvas, still).then((r) => { room = r; }, () => { canRoom = false; });
      return loading.then((): Promise<void> => dress());
    }
    setReal(wants);
    dusty = now;
    const on: Record<Pic, boolean> = {
      catalogue: true, sheet: !!l?.covered, radio: !l?.covered, guide: !l?.first, slate: !l?.first, post1: !!l && !l.first && l.post[0] < 2, post2: !!l && !l.first && l.post[0] > 1,
      nuc1: !!l && l.spares > 0, nuc2: !!l && l.spares > 1, nuc3: !!l && l.spares > 2, suit: !!l?.suit, nuc: !!l?.first, map: !l?.first, order: !!l?.order, tank: !!l?.jars, smoker: !!l && !l.first && !l.dusty,
    };
    if (real) {
      for (const k of ['radio', 'suit', 'nuc1', 'nuc2', 'nuc3', 'tank'] as const) room!.show(k, on[k]);
      // the 2 that are only here for a day or so are still pictures
      return Promise.all((['order', 'sheet'] as const).map((k) => { const i = $<HTMLImageElement>(`[data-its="${k}"]`); i.hidden = !on[k]; return on[k] ? fetchPic(i, i.dataset.shedPic!) : undefined; })).then(() => {});
    }
    const wait: (Promise<void> | undefined)[] = [];
    root.querySelectorAll<HTMLImageElement>('[data-shed-wall]').forEach((i) => {
      if (was && !now && !still && i.getAttribute('src')) { // it's had a sweep since you were last in
        const old = i.cloneNode() as HTMLImageElement;
        old.removeAttribute('data-shed-wall'); i.after(old); wait.push(fetchPic(i, `full-${i.dataset.shedWall}`));
        setTimeout(() => { old.classList.add('is-going'); setTimeout(() => old.remove(), 1700); }, 700);
      } else wait.push(fetchPic(i, `${now ? 'bare' : 'full'}-${i.dataset.shedWall}`));
    });
    root.querySelectorAll<HTMLImageElement>('[data-its]').forEach((i) => { i.hidden = !on[i.dataset.its as Pic]; if (!i.hidden) wait.push(fetchPic(i, i.dataset.shedPic!)); });
    wait.push(fetchPic($('[data-shed-pic="glass"]'), 'glass'));
    return Promise.all(wait).then(() => {});
  };
  /** fetched before it's wanted, if there's time. It's shown once all of it's here */
  const load = () => {
    if (asked || !look || !view.isConnected) return;
    asked = true;
    void dress().then(() => root.classList.add('is-ready'));
  };

  // ---- turning ----
  /** which way you're facing, in degrees round to the left from the window */
  let a = 0, speed = 0, W = 0, H = 0, u = 1;
  let stood: Stood | null = null;
  const RAD = Math.PI / 180, wrap = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;
  const tall = () => H > W;
  const measure = () => {
    W = view.clientWidth; H = view.clientHeight;
    if (!W || !H) return false;
    const was = u; u = metre(W, H);
    if (was !== u || !view.style.getPropertyValue('--shed-u')) {
      view.style.setProperty('--shed-u', `${u}px`);
      for (const [s, b] of [['roll', ROLL], ['hang-at', HANG]] as const) root.querySelectorAll<HTMLElement>(`[data-${s}]`).forEach((e) => { e.style.cssText = put(b[tall() ? 'tall' : 'wide']); });
      if (real) hang();
    }
    return true;
  };
  /** where the picture of it is on the screen when you're not just stood in the middle: how much bigger, and shifted by how much */
  const lens = () => {
    if (!stood) return { k: 1, x: 0, y: 0, down: 0 };
    const { x, y, k, cx = 0.5, cy = 0.5, down = 0 } = stood;
    return { k, x: (cx - 0.5) * W - x * u * k, y: (cy - 0.5) * H + y * u * k, down };
  };
  const signs = [...root.querySelectorAll<HTMLElement>('[data-shed-go]')];
  const facing = () => ROUND[((Math.round(a / 90) % 4) + 4) % 4];
  const signSay = () => {
    const at = Math.round(a / 90);
    signs.forEach((b) => { const say = NAMES[ROUND[(((at + Number(b.dataset.shedGo)) % 4) + 4) % 4]], s = b.querySelector('span')!; if (s.textContent !== say) { s.textContent = say; b.setAttribute('aria-label', `Turn to the ${say.toLowerCase()}`); } });
  };
  /** a place on a wall (metres from straight ahead, and out from the wall) in the room */
  const onWall = (i: number, x: number, y: number, out = 0) => { const t = (i * Math.PI) / 2, o = P0 - out; return { x: x * Math.cos(t) - o * Math.sin(t), y, z: -x * Math.sin(t) - o * Math.cos(t) }; };
  /** and where that is on the screen. z is how far in front of you */
  const toScreen = (p: { x: number; y: number; z: number }) => {
    const dx = p.x - eye.x, dy = p.y - eye.y, dz = p.z - eye.z, c = Math.cos(a * RAD), q = Math.sin(a * RAD), cp = Math.cos(pitch * RAD), sp = Math.sin(pitch * RAD);
    const x = dx * c - dz * q, z = dx * q + dz * c, y = dy * cp + z * sp, far = -(z * cp - dy * sp), f = (u * P0) / Math.max(0.02, far);
    return { x: W / 2 + x * f, y: H / 2 - y * f, z: far };
  };
  /** how far out from its wall each thing is. What isn't here is on the wall itself */
  const OUT: Partial<Record<string, number>> = { radio: 0.25, guide: 0.38, catalogue: 0.42, post: 0.36, slate: 0.2, nucs: 0.28, jars: 0.2, order: 0.25, sheet: 0.33 };
  let hung: { e: HTMLElement; i: number; x: number; y: number; out: number; k: number }[] = [];
  const num = (v: string) => Number(v.match(/\* (-?[\d.]+)/)?.[1] ?? 0);
  /** everything in its place. It was all measured as it looks from the middle, so further out it's that much smaller */
  const hang = () => {
    root.querySelectorAll<HTMLElement>('.hg-shed-it, [data-far="jars"], [data-its="order"], [data-its="sheet"]').forEach((e) => {
      const out = OUT[e.dataset.far ?? e.dataset.its ?? [...e.classList].find((c) => c.startsWith('is-'))?.slice(3) ?? ''] ?? 0;
      e.style.transform = real && out ? `translateZ(calc(var(--shed-u) * ${out})) scale(${(P0 - out) / P0})` : '';
      e.style.transformOrigin = real && out ? `calc(-1 * ${e.style.left}) calc(-1 * ${e.style.top})` : '';
    });
    hung = real ? [...root.querySelectorAll<HTMLElement>('.hg-shed-it')].map((e) => {
      const out = OUT[[...e.classList].find((c) => c.startsWith('is-'))?.slice(3) ?? ''] ?? 0, s = (P0 - out) / P0, i = ROUND.indexOf(e.closest<HTMLElement>('[data-wall]')!.dataset.wall as WallName);
      return { e, i, out, x: (num(e.style.left) + num(e.style.width) / 2) * s, y: -(num(e.style.top) + num(e.style.height) / 2) * s, k: 0 };
    }) : [];
  };
  const setReal = (on: boolean) => {
    if (on === real) return;
    real = on;
    stop(); stood = null; Object.assign(eye, { x: 0, y: 0, z: 0 }); feet.x = feet.z = 0; pitch = on ? restAt(a) : 0;
    if (on && !canvas.isConnected) view.prepend(canvas);
    view.classList.toggle('is-real', on);
    measure(); hang(); move();
    if (on) { last = performance.now(); requestAnimationFrame(walk); }
  };
  /** the walls, where the room's camera has them */
  const place = () => {
    const P = u * P0, seen = (i: number) => [-2, -1, 0, 1, 2].some((x) => [-1.4, 0, 1.3].some((y) => { const q = toScreen(onWall(i, x, y)); return q.z > 0.05 && q.x > -W * 0.3 && q.x < W * 1.3 && q.y > -H * 0.3 && q.y < H * 1.3; }));
    const from = `perspective(${P}px) translateZ(${P}px) rotateX(${pitch.toFixed(3)}deg) rotateY(${(-a).toFixed(3)}deg) translate3d(${(-eye.x * u).toFixed(2)}px, ${(eye.y * u).toFixed(2)}px, ${(-eye.z * u).toFixed(2)}px)`;
    walls.forEach((w, i) => { const on = seen(i); w.style.visibility = on ? '' : 'hidden'; if (!on) return; w.style.transform = `${from} rotateY(${i * 90}deg) translateZ(${-P}px)`; w.style.setProperty('--face', `rotateY(${(a - i * 90).toFixed(2)}deg) rotateX(${(-pitch).toFixed(2)}deg)`); });
    // the signs stay the size you can read, however near you are
    for (const h of hung) { const k = Math.round(Math.max(0.3, Math.min(1.7, (toScreen(onWall(h.i, h.x, h.y, h.out)).z / (P0 - h.out)))) * 25) / 25; if (k !== h.k) { h.k = k; h.e.style.setProperty('--k', String(k)); } }
    signSay();
    if (going || busy) paint();
  };
  const move = () => {
    if (!W && !measure()) return;
    if (real) { place(); return; }
    const P = u * ROOM.half, l = lens(), half = Math.atan((W / 2 + Math.abs(l.x)) / l.k / P) / RAD;
    walls.forEach((w, i) => {
      const off = wrap(a - i * 90), on = l.down ? Math.abs(off) < 120 : Math.abs(off) < 46 + half;
      w.style.visibility = on ? '' : 'hidden';
      if (on) w.style.transform = `translate(${l.x.toFixed(2)}px, ${l.y.toFixed(2)}px) scale(${l.k}) perspective(${P}px) translateZ(${P}px) rotateX(${-l.down}deg) rotateY(${(-off).toFixed(3)}deg) translateZ(${-P}px)`;
    });
    signSay();
  };
  let going = 0, end: (() => void) | null = null;
  const stop = () => { cancelAnimationFrame(going); going = 0; speed = nod = 0; end?.(); end = null; };
  /** round to face this, by the short way */
  const turnTo = (to: number, ms: number) => {
    stop();
    const from = a, by = wrap(to - from), was = { ...eye, p: pitch }, rest = real ? restAt(to) : 0;
    const back = (p: number) => { eye.x = was.x * (1 - p); eye.y = was.y * (1 - p); eye.z = was.z * (1 - p); pitch = was.p + (rest - was.p) * p; feet.x = most(eye.x, -SIDE, SIDE); feet.z = most(eye.z, -AHEAD, BACK); pace.x = pace.z = 0; }; // and to the middle of the room
    lean.x = lean.z = 0;
    if (still || !W || (Math.abs(by) < 0.05 && Math.hypot(eye.x, eye.y, eye.z) < 0.01 && Math.abs(pitch - rest) < 0.5)) { a = to; back(1); move(); return Promise.resolve(); }
    return new Promise<void>((r) => {
      const t0 = performance.now();
      end = r;
      const go = (now: number) => {
        const p = Math.min(1, Math.max(0, (now - t0) / ms));
        const q = p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2;
        a = from + by * q; back(q);
        move();
        if (p < 1 && root.isConnected) going = requestAnimationFrame(go); else { going = 0; end = null; r(); }
      };
      going = requestAnimationFrame(go);
      setTimeout(() => { if (end === r) { a = from + by; back(1); stop(); move(); } }, ms + 800); // a page that's stalled still gets there
    });
  };
  /** the ways you can face on a wall and still have only its own things in front of you, as degrees. On a wide screen that's just square on */
  const within = (i: number): [lo: number, hi: number] => {
    const P = u * ROOM.half, half = Math.atan(W / 2 / P) / RAD - 1.5, w = walls[((i % 4) + 4) % 4];
    let l = 0, r = 0;
    w.querySelectorAll<HTMLElement>('.hg-shed-it:not([hidden])').forEach((e) => { l = Math.max(l, Math.atan(-e.offsetLeft / P) / RAD - half); r = Math.max(r, Math.atan((e.offsetLeft + e.offsetWidth) / P) / RAD - half); });
    return [i * 90 - r, i * 90 + l];
  };
  /** Let go of: it always ends up looking at a wall, never at a corner. `was` is the wall you were on. A swipe goes to the next, and a small drag looks along this one */
  const coast = (was = Math.round(a / 90)) => {
    const aim = a + speed / 3.2, [lo, hi] = within(was);
    let to = Math.max(lo, Math.min(hi, aim));
    if (Math.abs(aim - to) > 12) { // off this one
      const on = Math.round(aim / 90), i = on === was ? was + Math.sign(aim - to) : on, b = within(i);
      to = Math.round(a / 90) === i ? Math.max(b[0], Math.min(b[1], a)) : i * 90;
    }
    const square = Math.round(to / 90) * 90;
    if (Math.abs(to - square) < 6) to = square;
    if (still) { a = to; speed = 0; move(); return; }
    let last = performance.now();
    const go = (now: number) => { // a spring that doesn't bounce, carrying on at the speed it was let go at
      const dt = Math.min(0.033, (now - last) / 1000), k = 7.5; last = now;
      const off = a - to, c = speed + k * off, f = Math.exp(-k * dt);
      a = to + (off + c * dt) * f; speed = (speed - k * c * dt) * f;
      const there = Math.abs(a - to) < 0.04 && Math.abs(speed) < 0.6;
      if (there) { a = to; speed = 0; }
      move();
      going = !there && root.isConnected ? requestAnimationFrame(go) : 0;
    };
    going = requestAnimationFrame(go);
  };
  const step = (dir: number, ms = 620) => void turnTo((Math.round(a / 90) + dir) * 90, ms);
  signs.forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); step(Number(b.dataset.shedGo)); }));

  let held: { x: number; y: number; id: number; from: number; at: number; t0: number; moved: boolean; walk: boolean } | null = null, dragged = 0;
  view.addEventListener('pointerdown', (e) => { if (stood || held || (e.pointerType === 'mouse' && e.button)) return; stop(); held = { x: e.clientX, y: e.clientY, id: e.pointerId, from: a, at: performance.now(), t0: performance.now(), moved: false, walk: false }; });
  const onMove = (e: PointerEvent) => {
    if (!held || e.pointerId !== held.id) return;
    if (e.pointerType === 'mouse' && !(e.buttons & 1)) { onUp(e); return; }
    if (held.walk) { held.x = e.clientX; held.y = e.clientY; return; }
    if (real) {
      const dx = e.clientX - held.x, dy = e.clientY - held.y;
      if (!held.moved) { if (Math.hypot(dx, dy) < 8) return; held.moved = true; held.x = e.clientX; held.y = e.clientY; view.classList.add('is-held'); return; }
      const k = 1 / (u * P0) / RAD, now = performance.now(), dt = Math.max(5, now - held.at) / 1000;
      held.x = e.clientX; held.y = e.clientY; held.at = now;
      a += dx * k; pitch = Math.max(-72, Math.min(63, pitch + dy * k));
      speed = speed * 0.5 + ((dx * k) / dt) * 0.5; nod = nod * 0.5 + ((dy * k) / dt) * 0.5;
      move();
      return;
    }
    if (!held.moved) { if (Math.abs(e.clientX - held.x) < 7) return; held.moved = true; held.x = e.clientX; view.classList.add('is-held'); }
    // what's under your finger stays under it
    const to = held.from + Math.atan((e.clientX - held.x) / (u * ROOM.half)) / RAD, now = performance.now(), dt = Math.max(4, now - held.at) / 1000;
    speed = speed * 0.55 + ((to - a) / dt) * 0.45; held.at = now;
    a = to; move();
  };
  const onUp = (e: PointerEvent) => {
    if (!held || e.pointerId !== held.id) return;
    const was = held; held = null; view.classList.remove('is-held');
    if (real) {
      if (was.moved || was.walk) dragged = performance.now();
      if (!was.moved || still || performance.now() - was.at > 90) speed = nod = 0;
      return; // the room carries on turning by itself (`walk`)
    }
    if (!was.moved) { coast(); return; } // pressed while it was still turning
    dragged = performance.now();
    if (performance.now() - was.at > 90) speed = 0; // stopped before letting go
    speed = Math.max(-260, Math.min(260, speed));
    coast(Math.round(was.from / 90));
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  // letting go of a drag over something isn't pressing it
  view.addEventListener('click', (e) => { if (performance.now() - dragged < 350) { e.stopPropagation(); e.preventDefault(); } }, true);
  // ---- walking about in it ----
  // like the bees in the meadow: it goes to your finger, coming round in a curve, and slows down when you let go.
  // Holding at the very foot of the screen is a step back
  const SIDE = 1.15, AHEAD = 1, BACK = 1.3, LEAN = 0.42, FAST = 1.35; // how far you can get before you're against a bench, or the door
  const pace = { x: 0, z: 0 }, feet = { x: 0, z: 0 }, lean = { x: 0, z: 0 }, keys = new Set<string>();
  const soft = (rate: number, dt: number) => 1 - Math.exp(-rate * dt), most = (x: number, l: number, h: number) => Math.max(l, Math.min(h, x));
  let nod = 0, paces = 0, last = 0, secs = 0, near = false, busy = false;
  const walk = (now: number) => {
    if (!real || !root.isConnected) return;
    requestAnimationFrame(walk);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (root.hidden || !view.clientWidth || !room) { keys.clear(); held = null; pace.x = pace.z = 0; return; }
    secs += dt;
    if (!W) measure();
    if (held && !held.moved && !held.walk && performance.now() - held.t0 > 200) { held.walk = true; view.classList.add('is-held'); }
    if (!going && !near) {
      let push = 0, side = 0;
      const half = W / 2 / (u * P0);
      if (held?.walk) { side = most((held.x / W - 0.5) * 2, -1, 1); push = held.y > H * 0.86 ? -0.6 : 1; }
      if (keys.has('on')) push = 1; if (keys.has('back')) push = -0.6;
      if (keys.has('left')) side -= 0.7; if (keys.has('right')) side += 0.7;
      const r = a * RAD, was = { x: eye.x, y: eye.y, z: eye.z, a, pitch };
      if (push || side) { speed += (-side * Math.abs(side) * 110 - speed) * soft(7, dt); nod *= 1 - soft(7, dt); }
      if (push) { const w = r - Math.atan(side * half), k = soft(4, dt); pace.x += (-Math.sin(w) * FAST * push - pace.x) * k; pace.z += (-Math.cos(w) * FAST * push - pace.z) * k; }
      else { const k = 1 - soft(3.4, dt); pace.x *= k; pace.z *= k; }
      if (!held?.moved) { a += speed * dt; pitch = most(pitch + nod * dt, -72, 63); if (!push && !side) { const k = 1 - soft(4.5, dt); speed *= k; nod *= k; } }
      const wx = feet.x + pace.x * dt, wz = feet.z + pace.z * dt;
      feet.x = most(wx, -SIDE, SIDE); feet.z = most(wz, -AHEAD, BACK);
      // against a bench and still going: you lean in over it, and straighten up when you turn away or step back
      const at = (over: number, edge: number, pushing: number, facing: number) => (facing <= 0.2 ? 0 : push > 0 && Math.abs(over) > 1e-5 ? 1 : push >= 0 && edge < 0.04 ? pushing : 0) * Math.max(0, facing);
      const sx = Math.sign(feet.x) || 1;
      const lz = at(wz - feet.z, feet.z + AHEAD, -lean.z, Math.cos(r)), lx = at(wx - feet.x, SIDE - Math.abs(feet.x), Math.abs(lean.x), -Math.sin(r) * sx);
      if (wx !== feet.x) pace.x *= 0.2; if (wz !== feet.z) pace.z *= 0.2; // and slide along it
      lean.z += ((wz > feet.z ? 0 : -lz) - lean.z) * soft(-lz < lean.z ? 2.6 : 5, dt); lean.x += (lx * sx - lean.x) * soft(lx > Math.abs(lean.x) ? 2.6 : 5, dt);
      const fast = Math.hypot(pace.x, pace.z); paces += fast * dt;
      const bent = Math.min(1, Math.abs(lean.x) + Math.abs(lean.z)), k = still ? 1 : soft(12, dt);
      eye.x += (feet.x + lean.x * LEAN - eye.x) * k; eye.z += (feet.z + lean.z * LEAN - eye.z) * k;
      eye.y += (-bent * 0.08 + (still ? 0 : Math.sin(paces * 8.5) * 0.011 * Math.min(1, fast / FAST)) - eye.y) * k; // your head goes up and down a little as you walk
      if (Math.abs(was.x - eye.x) + Math.abs(was.y - eye.y) + Math.abs(was.z - eye.z) > 2e-5 || Math.abs(was.a - a) + Math.abs(was.pitch - pitch) > 2e-3) place();
    } else { feet.x = most(eye.x, -SIDE, SIDE); feet.z = most(eye.z, -AHEAD, BACK); lean.x = (eye.x - feet.x) / LEAN; lean.z = (eye.z - feet.z) / LEAN; pace.x = pace.z = 0; }
    if (!going && !busy) paint(); // or it's drawn once it's moved (`place`), so it's never a frame behind the signs
  };
  const paint = () => room?.draw(eye, a * RAD, pitch * RAD, (2 * Math.atan(H / 2 / (u * P0))) / RAD, W, H, secs);
  const KEYS: Record<string, string> = { ArrowUp: 'on', KeyW: 'on', ArrowDown: 'back', KeyS: 'back', KeyA: 'left', KeyD: 'right' };
  const onKey = (e: KeyboardEvent) => {
    const k = KEYS[e.code];
    if (!k) return;
    if (e.type === 'keyup') { keys.delete(k); return; }
    if (!real || root.hidden || root.inert || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault(); if (!e.repeat) stop(); keys.add(k);
  };
  window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKey);
  let wheel = 0;
  view.addEventListener('wheel', (e) => { if (stood) return; e.preventDefault(); stop(); if (real) { const d = Math.max(-60, Math.min(60, -e.deltaY)) * 0.012; pace.x -= Math.sin(a * RAD) * d; pace.z -= Math.cos(a * RAD) * d; return; } a -= ((Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) / (u * ROOM.half)) / RAD; move(); clearTimeout(wheel); wheel = window.setTimeout(() => coast(), 140); }, { passive: false });
  // on to something with the keyboard that's off the edge: turn to it
  view.addEventListener('focusin', (e) => {
    const it = e.target as HTMLElement, b = it.getBoundingClientRect(), v = view.getBoundingClientRect();
    if (b.width && !held && it.matches(':focus-visible') && (b.left < v.left || b.right > v.right)) void turnTo(angleOf(it), 380);
  });
  /** which way to face to have this in front of you */
  const angleOf = (it: Element) => {
    const i = ROUND.indexOf((it.closest<HTMLElement>('[data-wall]')?.dataset.wall ?? 'bench') as WallName), e = it as HTMLElement;
    return i * 90 - Math.atan((e.offsetLeft + e.offsetWidth / 2) / (u * ROOM.half)) / RAD;
  };

  /** where points on something on a wall are on the screen now, however you're turned. They're 0 to 1 across and down it */
  const placeOn = ([w, x0, x1, y0, y1]: readonly [WallName, number, number, number, number], at: readonly (readonly [number, number])[]) => {
    if (!W && !measure()) return null;
    if (real) return at.map(([fx, fy]) => { const q = toScreen(onWall(ROUND.indexOf(w), x0 + (x1 - x0) * fx, y1 - (y1 - y0) * fy)); return [q.x, q.y] as [number, number]; });
    const l_ = lens(), off = wrap(a - ROUND.indexOf(w) * 90) * RAD, P = ROOM.half;
    return at.map(([fx, fy]) => { const x = x0 + (x1 - x0) * fx, y = y1 - (y1 - y0) * fy, z = P * Math.cos(off) - x * Math.sin(off), s = (P / z) * u * l_.k; return [W / 2 + l_.x + (x * Math.cos(off) + P * Math.sin(off)) * s, H / 2 + l_.y - y * s] as const; });
  };
  const toSee = (s: string) => { if (!W && !measure()) return 0; const e = $(s), was = e.hidden; e.hidden = false; const c = angleOf(e), [lo, hi] = within(Math.round(c / 90)); e.hidden = was; return Math.max(lo, Math.min(hi, c)); };

  /** In the real room you walk up to a thing. What hangs flat on a wall ends up exactly where the page has it, so 1 turns into the other.
   *  For a thing on the bench you lean over it instead, and the page comes up as you get there. `was` is where you were, to go back to */
  let was: { x: number; y: number; z: number; a: number; pitch: number } | null = null;
  const goUp = async (what: HTMLElement, page: HTMLElement, spot: DOMRect | null, out: boolean) => {
    const i = ROUND.indexOf(what.closest<HTMLElement>('[data-wall]')!.dataset.wall as WallName), it = what.matches('.hg-shed-it') ? what : null;
    const d = OUT[what.dataset.far ?? [...what.classList].find((c) => c.startsWith('is-'))?.slice(3) ?? ''] ?? 0, s = (P0 - d) / P0;
    const at = { x: (num(what.style.left) + num(what.style.width) / 2) * s, y: -(num(what.style.top) + num(what.style.height) / 2) * s, w: num(what.style.width) * s, h: num(what.style.height) * s };
    stop(); near = busy = true;
    const f = u * P0, over = !spot && !!it && d > 0;
    if (!spot) { const k = Math.min((W * 0.94) / at.w, (H * 0.86) / at.h); spot = new DOMRect((W - at.w * k) / 2, (H - at.h * k) / 2, at.w * k, at.h * k); }
    const v = view.getBoundingClientRect(), far = Math.max(0.3, (at.w * f) / spot.width);
    let to: NonNullable<typeof was>;
    if (over) {
      const dip = -46, c = onWall(i, at.x, at.y, d), r = (i * Math.PI) / 2, off = Math.max(0.5, far * 0.9), flat = off * Math.cos(dip * RAD);
      to = { x: c.x + Math.sin(r) * flat, y: c.y - off * Math.sin(dip * RAD), z: c.z + Math.cos(r) * flat, a: i * 90, pitch: dip };
    } else {
      const sx = spot.left + spot.width / 2 - v.left - W / 2, sy = spot.top + spot.height / 2 - v.top - H / 2;
      to = { ...onWall(i, at.x - (sx * far) / f, at.y + (sy * far) / f, d + far), a: i * 90, pitch: 0 };
    }
    const here = { ...eye, a, pitch }, home = was ?? { x: 0, y: 0, z: 0, a: i * 90, pitch: restAt(i * 90) };
    if (out) was = null; else was = here;
    const from = out ? to : here, end = out ? home : to, by = wrap(end.a - from.a);
    const ms = Math.min(1100, 480 + Math.hypot(end.x - from.x, end.y - from.y, end.z - from.z) * 180 + Math.abs(by) * 3);
    const t0 = performance.now(), S = spot;
    page.style.transformOrigin = '0 0';
    await new Promise<void>((done) => {
      let over_ = false;
      const end_ = () => { if (!over_) { over_ = true; done(); } };
      const set = (p: number) => {
        const q = p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2, mix = (x: number, y: number) => x + (y - x) * q;
        eye.x = mix(from.x, end.x); eye.y = mix(from.y, end.y); eye.z = mix(from.z, end.z); a = from.a + by * q; pitch = mix(from.pitch, end.pitch);
        place();
        const b = what.getBoundingClientRect(), up = out ? 1 - q : q, pull = over ? up : 0, k0 = Math.max(0.05, b.width / S.width), k = k0 + (1 - k0) * pull;
        page.style.transform = `translate(${((b.left - S.left * k0) * (1 - pull)).toFixed(1)}px, ${((b.top - S.top * k0) * (1 - pull)).toFixed(1)}px) scale(${k.toFixed(4)})`;
        page.style.opacity = String(most((up - 0.72) / 0.24, 0, 1));
      };
      const frame = (now: number) => { if (over_) return; const p = most((now - t0) / ms, 0, 1); set(p); if (p < 1 && root.isConnected) requestAnimationFrame(frame); else end_(); };
      set(0); requestAnimationFrame(frame);
      setTimeout(() => { if (!over_) { set(1); end_(); } }, ms + 700); // a page that's stalled still gets there
    });
    busy = false;
    page.style.transform = page.style.transformOrigin = page.style.opacity = '';
    if (out) { a = end.a; near = false; }
  };

  // what's on the wall is drawn to fit, so a new size draws it again
  let size = 0, later = 0;
  const far = () => { if (!measure() || !look) return; size = u; root.querySelectorAll<HTMLElement>('[data-far]').forEach((b) => look!.far(b.dataset.far as 'line', b)); };
  const onSize = () => { if (!measure()) return; move(); clearTimeout(later); later = window.setTimeout(() => { if (u !== size) far(); }, 160); };
  window.addEventListener('resize', onSize);

  return {
    load,
    /** which way you're facing (radians, to the left of the window), how much you can see up and down (degrees), and whether that takes in the window */
    look: () => ({ yaw: a * RAD, pitch: pitch * RAD, eye, fov: (2 * Math.atan(H / 2 / (u * ROOM.half) / lens().k)) / RAD, window: real ? [-0.53, 0, 0.53].some((x) => [-0.15, 0.22, 0.59].some((y) => { const q = toScreen(onWall(0, x, y)); return q.z > 0.05 && q.x > -W * 0.2 && q.x < W * 1.2 && q.y > -H * 0.2 && q.y < H * 1.2; })) : Math.abs(wrap(a)) < 18 + Math.atan(W / 2 / (u * ROOM.half) / lens().k) / RAD }),
    /** null: as it was, by the window. stay: still facing this way, but free to turn from it */
    stand: (to: Stood | null, stay = false) => {
      if (!to && !stood) return;
      stop();
      stood = to;
      measure();
      if (to) a = ROUND.indexOf(to.wall) * 90 + (to.more ?? 0); else if (!stay) a = 0;
      move();
    },
    /** where x, y on the wall you're facing is on the screen just now, and how many pixels a metre is */
    where: (x: number, y: number) => { if (!W && !measure()) return null; const l = lens(); return { x: W / 2 + l.x + x * u * l.k, y: H / 2 + l.y - y * u * l.k, u: u * l.k }; },
    /** where points on the picture of something are on the screen now, however you're turned. They're 0 to 1 across and down it */
    corners: (k: Pic, at: readonly (readonly [number, number])[]) => {
      if (!real || k !== 'catalogue') return placeOn(PICS[k], at);
      // the booklet itself, lying on the bench a little askew
      const [x0, , z0, x1, y1, z1] = room!.boxes.catalogue, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, c = Math.cos(0.06), q = Math.sin(0.06);
      return ([[-0.1, -0.1375], [0.1, -0.1375], [0.1, 0.1375], [-0.1, 0.1375]] as const).map(([x, z]) => { const p = toScreen({ x: cx + x * c + z * q, y: y1, z: cz - x * q + z * c }); return [p.x, p.y] as const; });
    },
    /** the corners of the poster */
    posterAt: () => placeOn(['bench', ...ON_WALL], [[0, 0], [1, 0], [1, 1], [0, 1]]),
    /** which way to face to see this, without looking further along its wall than you can */
    toSee,
    /** round to it */
    see: (s: string, ms = 620) => turnTo(toSee(s), ms),
    /** it's in your hands, so it isn't there */
    lend: (k: Pic, gone: boolean) => { if (real) room!.show(k, !gone); root.querySelectorAll<HTMLElement>(`[data-its="${k.split('_')[0]}"]`).forEach((i) => { i.style.visibility = gone ? 'hidden' : ''; }); },
    /** it gives a little hop, to be noticed */
    hop: (k: Pic) => { if (!still) root.querySelectorAll<HTMLElement>(`[data-its="${k.split('_')[0]}"]`).forEach((i) => i.animate?.([{ translate: '0 0' }, { translate: '0 -5%', offset: 0.35 }, { translate: '0 0', offset: 0.65 }, { translate: '0 -1.4%', offset: 0.8 }, { translate: '0 0' }], { duration: 520, easing: 'ease-out' })); },
    get facing() { return facing(); },
    /** round to a wall */
    face: (w: WallName, ms = 620) => turnTo(ROUND.indexOf(w) * 90, ms),
    /** in through the door, to the window, or to whatever's come */
    open: (w: WallName = 'bench') => {
      load();
      measure();
      if (real) { stop(); Object.assign(eye, { x: 0, y: 0, z: 0 }); pitch = restAt(ROUND.indexOf(w) * 90); near = busy = false; feet.x = feet.z = lean.x = lean.z = 0; was = null; }
      const to = ROUND.indexOf(w) * 90;
      a = still ? to : to + 14;
      move();
      if (!still) void turnTo(to, 700);
    },
    /** the arrow keys: a wall at a time */
    nudge: (dir: number) => step(-dir, 480),
    draw: (l: ShedLook) => {
      look = l;
      void dress();
      const its = (s: string, on: boolean) => { $(s).hidden = !on; };
      its('[data-shed-sheet]', l.covered && !l.first); its('[data-radio]', !l.covered);
      for (const s of ['[data-pause-guide]', '[data-shed-post]', '[data-shed-slate]', '[data-shed-out]']) its(s, !l.first);
      its('[data-shed-order]', l.order); its('[data-shed-poster]', l.poster);
      $('[data-shed-n="post"]').hidden = !l.post[1];
      $('[data-shed-n="post"]').textContent = String(l.post[1]);
      $('[data-shed-n="jars"]').textContent = l.jars ? `${l.jars} jar${l.jars > 1 ? 's' : ''}` : 'No jars yet';
      its('[data-shed-spares]', l.spares > 0);
      $('[data-shed-n="spares"]').textContent = `${l.spares} spare queen${l.spares > 1 ? 's' : ''}`;
      far();
      $('[data-shed-chalk]').innerHTML = `<b>${l.chalk[0]}</b><small>${l.chalk[1]}</small>`;
      $('[data-shed-chalk]').hidden = l.near;
      $('[data-shed-small]').hidden = $('[data-shed-near]').hidden = !l.near;
      $<HTMLButtonElement>('[data-shed-slate]').disabled = !l.near;
      move();
    },
    /** Going up to something, or back from it (`out`). The room and the page over it move as 1: the thing's box in the shed goes to `spot`, which
     *  is where it is up close, and the page fades in over it on the way. Resolves once you're there. spot: null for things that are only near it */
    near: async (what: Element, page: HTMLElement, spot: DOMRect | null, out = false) => {
      if (still || !view.animate) return;
      root.classList.add('is-near'); // it may be hidden, and has to be there to be measured
      const w = what.closest<HTMLElement>('[data-wall]')?.dataset.wall as WallName, square = ROUND.indexOf(w) * 90;
      measure();
      if (real) { await goUp(what as HTMLElement, page, spot, out); root.classList.remove('is-near'); return; }
      if (out) { stop(); a = square; }
      move();
      if (Math.abs(wrap(a - square)) > 0.05) { // square on to it first
        page.style.visibility = 'hidden';
        await turnTo(square, 200 + Math.abs(wrap(a - square)) * 5);
        page.style.visibility = '';
      }
      stop();
      const b = what.getBoundingClientRect(), vw = view.clientWidth, vh = view.clientHeight;
      if (!b.width) { root.classList.remove('is-near'); return; }
      if (!spot) { const k = Math.min((vw * 0.94) / b.width, (vh * 0.86) / b.height); spot = new DOMRect((vw - b.width * k) / 2, (vh - b.height * k) / 2, b.width * k, b.height * k); }
      const k = spot.width / b.width, o: KeyframeAnimationOptions = { duration: out ? 460 : 620, easing: 'cubic-bezier(0.5, 0, 0.2, 1)', direction: out ? 'reverse' : 'normal', fill: 'both' };
      const to = (x: number, y: number, s: number) => ({ transform: `translate(${x}px, ${y}px) scale(${s})`, transformOrigin: '0 0' });
      // both go in a straight line at the same pace, so they never come apart
      const all = [
        view.animate([to(0, 0, 1), to(spot.left - k * b.left, spot.top - k * b.top, k)], o),
        page.animate([to(b.left - spot.left / k, b.top - spot.top / k, 1 / k), to(0, 0, 1)], o),
        page.animate([{ opacity: 0 }, { opacity: 0, offset: 0.3 }, { opacity: 1, offset: 0.75 }, { opacity: 1 }], { ...o, easing: 'linear' }),
      ];
      await Promise.race([Promise.all(all.map((x) => x.finished)), new Promise((r) => setTimeout(r, 900))]).catch(() => {});
      all.forEach((x) => x.cancel());
      root.classList.remove('is-near');
    },
    /** the way out through the map: it grows from where it's pinned */
    aim: () => {
      const b = $('[data-shed-out]').getBoundingClientRect(), v = root.getBoundingClientRect();
      root.style.setProperty('--mx', `${b.left + b.width / 2 - v.left}px`);
      root.style.setProperty('--my', `${b.top + b.height / 2 - v.top}px`);
    },
    stop: () => { stop(); real = false; room?.gone(); window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKey); window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp); window.removeEventListener('resize', onSize); clearTimeout(later); },
  };
}
