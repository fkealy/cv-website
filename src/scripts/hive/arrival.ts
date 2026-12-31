// The start of the game. You walk up to the beekeeper's hut, meet yourself in the
// mirror, send for a hive out of the catalogue on the bench, and answer a knock:
// it's come, and there's a box of bees with it with your name on. You find the queen, name her, and take them outside. The pictures are made by
// models/start.py (and the bees by models/start-bees.ts), and where things are on
// them is start-where.ts. The room is the real shed (shed.ts), looked at through
// `stand`, and what's out of the door is the real meadow (`out` says where it's seen).
//
// Everything that moves is a number in S, and `draw` puts the scene where the
// numbers say for the size the screen is now. So a move is only a number changing
// (`to`), and turning the phone round halfway through one is only drawing it again.
// Nothing's saved, and it never reads the save: it gives back who you are and what
// she's called. It has dice of its own, never the game's.
import { cleanName, escHTML, type HiveKind, type Keeper, KEEPER_NAMES, KEEPER_ROWS, NAME_MAX, QUEEN_NAMES } from './catalogue';
import { createFinders, GOODS, type GoodKey, isHive, POCKET } from './finders';
import { handLong, loadHand, write } from './hand';
import { metre, type Stood } from './shed';
import { ROOM, THINGS } from './shed-where';
import { START } from './start-where';

const DIR = '/assets/hive/start/', DESK = '/assets/hive/shed/desk.webp';
/** where the mirror hangs on the door's wall, in metres from straight ahead: where the suit goes, which you've got on */
const MIRROR = { x: 0.62, y: 0.12 };
/** the door in that wall, and the floor; the catalogue on the bench; and the middle of the queens' roll */
const DOOR_X = -0.29, FLOOR = -ROOM.eye, BOOK = { x: (THINGS.catalogue[1] + THINGS.catalogue[2]) / 2, y: (THINGS.catalogue[3] + THINGS.catalogue[4]) / 2 }, ROLL_Y = 0.32;
/** the middle of the doorway on the pictures of the wall */
const DOOR = { x: 1, y: START.front.doorway[1] * START.front.h + START.door.h / 2 };

const SAY: Record<string, string[]> = {
  '': ['You look great. Nobody will ever know.'],
  hair: ["Very nice. It's under the hat.", 'Bold. Nobody will see it.', 'Suits you. Well, the hat does.'],
  face: ["Lovely face. It's behind the veil.", 'The bees will never know.', 'Great. Keep the veil on.'],
  suit: ['Bees go for dark colours. So: white.', 'A brave shade of white.', 'Practically a different suit.'],
  name: ['Lovely name. The bees will call you "the big one".', "It's going on the hive. In very small letters.", 'The bees will never use it. Lovely, though.'],
};
/** pressing a bee who isn't the queen */
const NOT_HER = ["That's a worker. The queen's longer.", 'Another worker. There are a lot of them.', 'Not her. The queen has a white dot on her back.'];

/** where things are on a picture, as CSS */
const at = ([l, t, w, h]: readonly number[]) => `left:${+(l * 100).toFixed(3)}%;top:${+(t * 100).toFixed(3)}%;width:${+(w * 100).toFixed(3)}%;height:${+(h * 100).toFixed(3)}%`;
const img = (name: string, set: string) => `<img class="ar-pic" alt="" draggable="false" data-ar-img="${set}:${name}">`;
/** the box on the step: its corner on the picture of the step, in metres. The picture of it alone has 8 mm to spare all round */
const NUC = { x: START.step.nuc[0] * 2 - 0.008, y: START.step.nuc[1] * 2.8 - 0.008 };

// The door swings in a box of its own with nothing else in it: an iPhone sorts what's in 1 by depth, so the dark behind it is outside
export const arrivalHTML = () => `
  <div class="ar-mirror" data-ar="mirror" hidden><div class="ar-glass" style="${at(START.mirror.glass)}">${img('keeper-back', 'mirror')}<div class="ar-you" data-ar="you">${img('keeper', 'mirror')}</div><i class="ar-breath" data-ar="breath"></i></div>${img('mirror', 'mirror')}</div>
  <i class="ar-dim" data-ar="dim"></i><i class="ar-dust" data-ar="dust"><b></b><b></b></i>
  <div class="ar-wall" data-ar="front" hidden><i class="ar-dark" data-ar="dark"></i>
    <div class="ar-doorway" data-ar="outway"><button type="button" class="ar-door" data-ar="door" aria-label="Go in">${img('door', 'front')}<i class="ar-shade" data-ar="doorshade"></i><span class="ar-label">Go in</span></button></div>
    ${img('front', 'front')}<i class="ar-sun"></i>
  </div>
  <div class="ar-wall" data-ar="step" hidden>${img('step', 'step')}<div class="ar-floor" data-ar="floor">${img('floor-shut', 'step')}</div></div>
  <div class="ar-wall" data-ar="nucwall" hidden>${img('nuc', 'step')}<span class="ar-for" data-ar="for"></span></div>
  <button type="button" class="ar-find" data-ar="nuc" hidden></button>
  <div class="ar-wall is-doorwall" data-ar="doorwall" hidden><div class="ar-doorway" data-ar="inway"><button type="button" class="ar-door is-in" data-ar="doorin" aria-label="Answer the door">${img('door-in', 'step')}<i class="ar-shade" data-ar="inshade"></i><span class="ar-label">Answer it</span></button></div></div>
  <div class="ar-bench" data-ar="bench" hidden>
    <div class="ar-wall" data-ar="box">${img('box', 'box')}<button type="button" class="ar-lid" data-ar="lid" aria-label="Lift the lid" style="${at(START.lid.over)}">${img('lid', 'box')}<span class="ar-label">Lift the lid</span></button></div>
    <div class="ar-wall" data-ar="frame">${img('frame', 'box')}</div>
    <canvas class="ar-bees" data-ar="bees" aria-hidden="true"></canvas><i class="ar-near" data-ar="near"></i>
    <button type="button" class="ar-find" data-ar="find" aria-label="Find the queen. She's longer than the rest, with a white dot on her back" hidden></button>
  </div>
  <button type="button" class="ar-find is-book" data-ar="book" hidden><span class="ar-label">Open the catalogue</span></button><div class="hg-page is-finders" data-ar="shop" role="dialog" aria-label="Finders Keepers, the catalogue" hidden></div>
  <i class="ar-day" data-ar="day"></i>
  <div class="ar-tag" data-ar="tag" hidden>${img('tag', 'box')}<div class="ar-write" style="${at(START.tag.write)}"><label for="ar-queen">Queen</label><input id="ar-queen" type="text" maxlength="${NAME_MAX}" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" data-ar="queen"><canvas data-ar="hand" aria-hidden="true"></canvas></div></div>
  <div class="ar-card" data-ar="card" hidden>${img('card', 'mirror')}<div class="ar-lines" style="${at(START.card.write)}">
    <label class="ar-line"><span>Name</span><input type="text" maxlength="${NAME_MAX}" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" data-ar="name"></label>
    ${KEEPER_ROWS.map((r) => `<button type="button" class="ar-line" data-ar-row="${r.key}"><span>${r.label}</span><b></b></button>`).join('')}</div></div>
  <p class="ar-say" data-ar="say" role="status"></p>
  <button type="button" class="ar-go" data-ar="go" hidden></button>
  <button type="button" class="ar-skip" data-arrive-skip aria-label="Skip to the first morning">Skip</button>`;

export type Arrived = { keeper: Keeper; queen: string; /** what they sent for */ order: GoodKey[] };
export type ArrivalDeps = {
  /** no moving: everything's there at once */
  still: boolean;
  /** the shed's own panel, behind all this */
  room: HTMLElement;
  shed: {
    load: () => void;
    /** put what's on its walls there. They need to be on the screen first, to be measured */
    draw: () => void;
    /** stand somewhere in it. null: as it was */
    stand: (to: Stood | null) => void;
  };
  /** puts her up on the queens' wall, however that's drawn */
  hang: (name: string) => void;
  /** the hive they've sent for */
  ordered: (k: HiveKind) => void;
  /** what to play a knock on, if the sound's on */
  ctx: () => AudioContext | null;
  /** how many times the meadow's been drawn */
  drawn: () => number;
};

type Scene = '' | 'front' | 'mirror' | 'shop' | 'step' | 'box' | 'wall';
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const mix = (a: number, b: number, p: number) => a + (b - a) * p;
/** nearer by the same amount each moment, which is what walking up to something looks like */
const nearer = (a: number, b: number, p: number) => a * (b / a) ** p;
/** how far across to be when you're at k, so what you're going to comes straight at you */
const across = (k0: number, k1: number, k: number) => (Math.abs(k1 - k0) < 1e-6 ? 1 : (1 / k0 - 1 / k) / (1 / k0 - 1 / k1));
const ease = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2);
const land = (p: number) => 1 - (1 - p) ** 3;
const steady = (p: number) => p;
const dice = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** a queen's name goes in a lot of places, so nothing in it can be mistaken for the page's own code */
export const queenName = (x: string, or: string) => cleanName(x.replace(/[<>&"`]/g, '')) || or;

const S0 = { door: 0, walk: 0, lamp: 0, glide: 0, near: 0, desk: 0, turn: 0, open: 0, move: 0, lift: 0, bench: 0, lid: 0, rise: 0, big: 0, way: 0, meet: 0, tag: 0, hand: 0, close: 0, day: 0 };

// the bees on the frame are the game's own, as models/start-bees.ts drew them. EM is a cell of comb, in metres
const CELL = { w: 208, h: 128, em: 48, off: -0.35 }, EM = 0.0062, LONG = EM * 2.05;
type Bee = { x: number; y: number; a: number; want: number; go: number; t: number; v: number; row: number; ph: number };

export function createArrival(root: HTMLElement, d: ArrivalDeps) {
  const el = <T extends HTMLElement = HTMLElement>(k: string) => root.querySelector<T>(`[data-ar="${k}"]`)!;
  const E = {
    mirror: el('mirror'), you: el('you'), breath: el('breath'), dim: el('dim'), dust: el('dust'), front: el('front'), dark: el('dark'), door: el<HTMLButtonElement>('door'), doorshade: el('doorshade'), outway: el('outway'),
    step: el('step'), floor: el('floor'), nucwall: el('nucwall'), nuc: el<HTMLButtonElement>('nuc'), for_: el('for'), doorwall: el('doorwall'), inway: el('inway'), doorin: el<HTMLButtonElement>('doorin'), inshade: el('inshade'), day: el('day'),
    bench: el('bench'), box: el('box'), lid: el<HTMLButtonElement>('lid'), frame: el('frame'), bees: el<HTMLCanvasElement>('bees'), near: el('near'), find: el<HTMLButtonElement>('find'), tag: el('tag'), queen: el<HTMLInputElement>('queen'), hand: el<HTMLCanvasElement>('hand'),
    card: el('card'), name: el<HTMLInputElement>('name'), say: el('say'), book: el<HTMLButtonElement>('book'), shop: el('shop'), go: el<HTMLButtonElement>('go'),
  };
  let order: GoodKey[] = ['national'], sent: (() => void) | null = null;
  let S = { ...S0 }, scene: Scene = '', trip = 0, on = false, R = dice(1);
  let keeper: Keeper = { hair: 0, face: 0, suit: 0, looks: 50, name: '' }, given = { me: 'Sam', her: 'Matilda' };
  /** false: not just now, as something's still opening or shutting */
  let done: (a: Arrived) => boolean = () => true;

  // the mirror hangs in the room itself, so it turns with it
  const pics = (set = '') => [root, E.mirror].flatMap((r) => [...r.querySelectorAll<HTMLImageElement>(`[data-ar-img^="${set}"]`)]);
  // ---- pictures, fetched a scene ahead ----
  /** a big screen with room at the sides gets the wide walls. A phone never does */
  const roomy = () => Math.min(root.clientWidth, root.clientHeight) >= 600 && root.clientWidth / root.clientHeight > 0.9;
  let wide = false, bees: HTMLImageElement | null = null;
  const src = (i: HTMLImageElement) => { const n = i.dataset.arImg!.split(':')[1]; return `${DIR}${wide && (n === 'front' || n === 'step') ? `${n}-wide` : n}.webp`; };
  /** if it never comes, go on without it */
  const soonOr = (p: Promise<unknown>) => (root.clientWidth ? Promise.race([p.catch(() => {}), new Promise((r) => setTimeout(r, 6000))]).then(() => {}) : Promise.resolve());
  const load = (set: string) => {
    if (!root.clientWidth) return Promise.resolve();
    const all = pics(`${set}:`);
    all.forEach((i) => { if (i.getAttribute('src') !== src(i)) i.src = src(i); });
    if (set === 'box') { if (!bees) { bees = new Image(); bees.src = `${DIR}bees.webp`; } E.bench.style.setProperty('--desk', `url(${DESK})`); all.push(bees); }
    return soonOr(Promise.all(all.map((i) => i.decode?.().catch(() => {}))));
  };

  // ---- time: numbers that move, and pressing to hurry them ----
  let quick = 1, raf = 0, last = 0, t = 0;
  type Move = { k: keyof typeof S0; from: number; to: number; ms: number; at: number; by: (p: number) => number; end: () => void };
  let moves: Move[] = [];
  /** anything still going when you skip or leave never finishes, so nothing after it happens */
  const mine = <T,>(p: Promise<T>) => { const n = trip; return new Promise<T>((r) => { void p.then((v) => { if (n === trip) r(v); }); }); };
  const to = (k: keyof typeof S0, v: number, ms: number, by = ease) => mine(new Promise<void>((r) => {
    moves = moves.filter((x) => x.k !== k);
    if (d.still || !root.clientWidth) { S[k] = v; draw(); r(); return; }
    const m: Move = { k, from: S[k], to: v, ms, at: 0, by, end: () => { if (!moves.includes(m)) return; moves = moves.filter((x) => x !== m); S[k] = v; draw(); r(); } };
    moves.push(m);
    setTimeout(m.end, ms * 2 + 1200); // a page that's stalled still gets there
  }));
  const rest = (ms: number) => mine(new Promise<void>((r) => { let left = ms; const go = () => { left -= 30 * quick; if (left <= 0) r(); else setTimeout(go, 30); }; go(); }));
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0, now - last) / 1000); last = now; t += dt;
    if (moves.length) {
      const over: Move[] = [];
      for (const m of moves) { m.at += dt * 1000 * quick; const p = Math.min(1, m.at / m.ms); S[m.k] = mix(m.from, m.to, m.by(p)); if (p >= 1) over.push(m); }
      draw(); over.forEach((m) => m.end());
    }
    if (scene === 'mirror' && !d.still) idle();
    if (S.rise > 0 && scene === 'box') { crowd(d.still ? 0 : dt); drawBees(); }
  };

  // ---- pressing ----
  let press: { on: HTMLElement; any: boolean; go: (e?: Event) => void } | null = null;
  /** 1 thing to press. any: anywhere will do, as it's the only thing there is */
  const choose = (b: HTMLButtonElement, any = true) => {
    quick = 1;
    b.hidden = b.disabled = false;
    b.classList.add('is-ready');
    b.focus({ preventScroll: true });
    return mine(new Promise<Event | undefined>((r) => { press = { on: b, any, go: (e) => { press = null; b.classList.remove('is-ready'); r(e); } }; }));
  };
  root.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!on) return;
    const hit = e.target as HTMLElement;
    if (hit.closest('[data-arrive-skip]')) { finish(); return; }
    if (hit.closest('.is-finders')) return;
    const row = hit.closest<HTMLElement>('[data-ar-row]');
    if (row) { turn(row.dataset.arRow as 'hair'); return; }
    if (press && (press.any || press.on.contains(hit))) { press.go(e); return; }
    if (!press && !hit.closest('input, label')) quick = 7;
  });

  // ---- where everything is ----
  let W = 0, H = 0;
  /** a picture w by h metres, with x, y on it at cx, cy on the screen and k pixels to a metre. base: how big it's really laid out, so it's sharp at that */
  const put = (e: HTMLElement, w: number, h: number, base: number, x: number, y: number, k: number, cx: number, cy: number) => {
    e.style.width = `${w * base}px`; e.style.height = `${h * base}px`;
    e.style.transform = `translate(${cx - x * k}px, ${cy - y * k}px) scale(${k / base})`;
  };
  const wallW = () => (wide ? START['front-wide'].w : START.front.w), wallK = () => Math.max(H / 2.8, W / wallW());
  const wallY = (k: number) => clamp(1.4, H / 2 / k, 2.8 - H / 2 / k);
  const sideways = () => W > H * 1.05;
  /** the mirror, the card and the button, each as big as there's room for. The frame round the glass is what's fitted, not its shadow */
  const lay = () => {
    const side = sideways(), btn = H < 500 ? 46 : 52, row = side ? clamp(H * 0.072, 42, 56) : clamp(H * 0.069, 42, 58);
    const [pl, pt, ppw, pph] = START.card.paper, ph = (4 * row) / START.card.write[3], pw = Math.min((ph * START.card.w) / START.card.h, side ? W * 0.5 : W * 1.1);
    const wood = START.mirror.wood, tall = wood[3] * START.mirror.h, broad = wood[2] * START.mirror.w, mid = (wood[1] + wood[3] / 2) * START.mirror.h;
    if (side) {
      const say = 44, k = Math.min((H - 24 - say) / tall, (W * 0.42) / broad, 1050), gap = clamp(W * 0.05, 16, 70), mw = broad * k, l = Math.max(10, (W - mw - gap - pw * ppw) / 2), top = Math.max(8, (H - ph * pph - 18 - btn) / 2);
      return { side, k, mid, cx: l + mw / 2, cy: 12 + (tall * k) / 2, pw, ph, px: l + mw + gap - pw * pl, py: top - ph * pt, btn, bx: l + mw + gap, bw: pw * ppw, by: top + ph * pph + 18, sx: l + mw / 2, sw: Math.max(mw, 260), sy: 12 + tall * k + 4, say };
    }
    const say = W < 400 && H < 600 ? 36 : 30, by = H - 12 - btn, paper = by - 10 - ph * pph, room = paper - say - 4, k = clamp((room - 8) / tall, Math.max((W * 0.36) / broad, (H / 2.75) * 1.62), // near enough that the shed can move up to put it at the top
        (W * 0.86) / broad), bw = Math.min(W - 32, 420);
    return { side, k, mid, cx: W / 2, cy: tall * k > room - 8 ? 4 + (tall * k) / 2 : room / 2 + 2, // short of room, it's the bottom that goes: the hat's the point
      pw, ph, px: W / 2 - pw * (pl + ppw / 2), py: paper - ph * pt, btn, bx: (W - bw) / 2, bw, by, sx: W / 2, sw: Math.min(W - 24, 460), sy: paper - say - 2, say };
  };
  /** the close look at the box on the step */
  const nucK = () => Math.min((W * 0.36) / 0.075, (H * 1.45) / START.nuc.h);
  const boxK = () => Math.min((W * 0.97) / START.box.w, (H * 0.66) / START.box.h, 1700);
  const frameK = () => Math.min(Math.max((H * 0.94) / START.frame.h, (W * 0.9) / START.frame.w), 3400);
  /** where she ends up on the screen, and where the tag goes */
  const spot = () => (sideways() ? { x: W * 0.27, y: H * 0.5, pw: Math.min(W * 0.52, H * 1.1, 660), tx: W * 0.68, ty: H * 0.42 } : { x: W / 2, y: H * 0.2, pw: Math.min(W * 1.2, 700, H * 0.92), tx: W / 2, ty: H * 0.5 });
  let view = { x: 0, y: 0, kx: 1, ky: 1, cut: Infinity }; // the frame: where its corner is, how big, and the edge it's coming up from behind
  let her = { x: 0, y: 0 }, seenAt = { x: 0, y: 0, k: 1 };
  const show = (e: HTMLElement, v: number) => { e.style.opacity = String(+clamp(v, 0, 1).toFixed(3)); };
  /** where you're stood in the room: a is which way you're facing, in degrees round to the left of the window. k is how much nearer than usual what's at x, y looks */
  type Pose = { a: number; x: number; y: number; k: number; cx: number; cy: number };
  const from = (p: Pose, q: Pose, s_: number): Pose => ({ a: mix(p.a, q.a, s_), k: nearer(p.k, q.k, s_), x: mix(p.x, q.x, s_), y: mix(p.y, q.y, s_), cx: mix(p.cx, q.cx, s_), cy: mix(p.cy, q.cy, s_) });
  const drawRoom = (L: ReturnType<typeof lay>) => {
    const u = metre(W, H), mid: Pose = { a: 0, x: 0, y: 0, k: 1, cx: 0.5, cy: 0.5 };
    let p: Pose;
    if (scene === 'wall') { // all of the queens' roll that fits, and then a step nearer
      const [w, h] = H > W ? [1.3, 1.5] : [2, 1.42];
      p = { ...mid, a: 90, y: ROLL_Y, k: Math.max(1, Math.min((W * 0.94) / (w * u), (H * 0.7) / (h * u))) * mix(1, 1.08, S.close), cy: 0.44 };
    } else {
      p = from({ ...mid, k: 0.82 }, mid, S.walk);
      if (S.glide) p = { ...mid, a: 180 * S.glide };
      if (S.near) p = from({ ...mid, a: 180 }, { a: 180, x: MIRROR.x, y: MIRROR.y + START.mirror.h / 2 - L.mid, k: Math.max(1, L.k / u), cx: L.cx / W, cy: L.cy / H }, S.near);
      const desk: Pose = { a: 360, x: BOOK.x, y: BOOK.y, k: 1.9, cx: 0.5, cy: 0.56 };
      if (S.desk) p = from(p, desk, S.desk);
      // the same way on round to the door, which ends up just where the picture of it is
      if (S.turn) { const k0 = wallK(); p = from(desk, { a: 540, x: DOOR_X, y: FLOOR + (2.8 * (START.front.doorway[1] + START.front.doorway[3]) - wallY(k0)), k: k0 / u, cx: 0.5, cy: 0.5 }, S.turn); }
    }
    d.shed.stand({ wall: 'bench', x: p.x, y: p.y, k: p.k, cx: p.cx, cy: p.cy, more: p.a });
    const b = L.k, w = START.mirror.w, h = START.mirror.h;
    E.mirror.style.width = `${w * b}px`; E.mirror.style.height = `${h * b}px`;
    E.mirror.style.transform = `translate(${(MIRROR.x - w / 2) * u}px, ${-(MIRROR.y + h / 2) * u}px) scale(${u / b})`;
    E.dim.style.setProperty('--wx', '50%');
  };
  const drawFront = () => {
    const k0 = wallK(), k1 = Math.max(W / 0.7, H / 1.6) * 1.15, k = nearer(k0, k1, S.walk), way = at((wide ? START['front-wide'] : START.front).doorway);
    put(E.front, wallW(), 2.8, k0, wallW() / 2, mix(wallY(k0), DOOR.y, across(k0, k1, k)), k, W / 2, H / 2);
    show(E.front, (1 - S.walk) / 0.18);
    E.outway.style.cssText = E.dark.style.cssText = way;
    E.door.style.transform = `rotateY(${S.door * 96}deg)`;
    show(E.doorshade, S.door * 0.75); show(E.dark, 1 - 0.9 * S.walk);
  };
  const drawStep = () => {
    const w = wide ? START['step-wide'] : START.step, k0 = wallK(), k1 = nucK(), k = nearer(k0, k1, S.move), p = across(k0, k1, k), off = wallW() / 2 - 1, side = sideways();
    for (const e of [E.step, E.nucwall, E.doorwall]) show(e, (S.turn - 0.86) / 0.14); // over the room's own door, once you're square on to it
    // the tag ends up a bit above the middle, so there's room under it for a thumb
    const [tl, tt, tw, th] = START.nuc.tag, cx = W / 2, x = mix(1, NUC.x + START.nuc.w * (tl + tw / 2) + (side ? 0.1 : 0.03), p) + off, y = mix(wallY(k0), NUC.y + START.nuc.h * (tt + th / 2) - (side ? 0.09 : 0.04), p);
    put(E.step, wallW(), 2.8, k0, x, y, k, cx, H / 2);
    put(E.doorwall, wallW(), 2.8, k0, x, y, k, cx, H / 2);
    // it's what you go up to, so it's laid out big, and it comes off the step towards you, always over the 1 that's painted there
    const up = 1 + 0.2 * S.lift, nx = NUC.x + off + START.nuc.w / 2, ny = NUC.y + START.nuc.h * 0.8;
    put(E.nucwall, START.nuc.w, START.nuc.h, k1 * 0.6, START.nuc.w / 2, START.nuc.h * 0.8, k * up, cx + (nx - x) * k, H / 2 + (ny - y + S.lift * 0.015) * k);
    E.inway.style.cssText = at(w.doorway);
    const [, ft, , fh] = START['floor-shut'].over; E.floor.style.cssText = at([off / wallW(), ft, 2 / wallW(), fh]); show(E.floor, 1 - S.open);
    E.doorin.style.transform = `rotateY(${S.open * 112}deg)`;
    show(E.doorin, (1 - S.open) / 0.2); show(E.inshade, S.open * 0.5);
    seenAt = { x: (DOOR.x + off - x) * k + cx, y: (w.horizon * 2.8 - y) * k + H / 2, k };
  };
  const drawBench = () => {
    const k = boxK(), mx = W / 2, my = H * 0.5, F = START.frame, B = START.box, f3 = B.frame3;
    show(E.bench, S.bench);
    put(E.box, B.w, B.h, k, B.w / 2, B.h / 2, k * mix(1.12, 1, S.bench), mx, my + S.big * H * 0.5);
    show(E.box, 1 - S.big);
    E.lid.style.transform = `translateY(${-S.lid * 135}%) rotate(${-S.lid * 5}deg) scale(${1 + S.lid * 0.12})`;
    show(E.lid, (1 - S.lid) / 0.3);
    // the middle frame comes up out of the box, seen from above and then face on, and then it's all there is
    const base = frameK(), K = nearer((k * f3[2] * B.w) / F.w, base, S.big), z = nearer(1, W > H ? 1.7 : 1.55, S.meet), kx = K * z, ky = kx * mix(mix(0.45, 0.8, S.rise), 1, S.big), lip = my + (f3[1] + f3[3] - 0.5) * B.h * k;
    const s = spot(), cx = mix(F.w / 2, her.x, S.meet), cy = mix(F.h / 2, her.y, S.meet), x = mix(mx, s.x, S.meet) - cx * kx, y = mix(mix(lip - F.h * ky * S.rise, H / 2 - cy * ky, S.big), s.y - cy * ky, S.meet);
    view = { x, y, kx, ky, cut: S.big ? Infinity : lip };
    E.frame.style.width = `${F.w * base}px`; E.frame.style.height = `${F.h * base}px`;
    E.frame.style.transform = `translate(${x}px, ${y}px) scale(${kx / base}, ${ky / base})`;
    E.frame.style.clipPath = S.big ? '' : `inset(0 0 ${clamp((1 - (lip - y) / (F.h * ky)) * 100, 0, 100)}% 0)`;
    E.frame.style.visibility = S.rise ? '' : 'hidden';
    show(E.near, S.big * 0.75 + S.meet * 0.25);
    E.near.style.setProperty('--hx', `${mix(W / 2, s.x, S.meet)}px`); E.near.style.setProperty('--hy', `${mix(H / 2, s.y, S.meet)}px`);
    const ph = (s.pw * START.tag.h) / START.tag.w, mid = START.tag.card[0] + START.tag.card[2] / 2;
    E.tag.style.cssText = `width:${s.pw}px;height:${ph}px;left:${s.tx - mid * s.pw}px;top:${s.ty - ph / 2}px;transform:translateX(${(1 - S.tag) * (W - s.tx + s.pw)}px) rotate(${(1 - S.tag) * 9 - 1.5}deg);--em:${s.pw / 100}px`;
    E.hand.style.clipPath = `inset(-20% ${(1 - S.hand) * 100}% -20% 0)`;
    return { s, ph };
  };
  const draw = () => {
    W = root.clientWidth; H = root.clientHeight;
    if (!W || !on) return;
    if (roomy() !== wide) { wide = roomy(); for (const set of ['front', 'step']) if (root.querySelector(`[data-ar-img^="${set}:"][src]`)) void load(set); }
    const L = lay(), inRoom = scene === 'front' || scene === 'mirror' || scene === 'shop' || scene === 'wall' || (scene === 'step' && S.turn < 1);
    d.room.classList.toggle('is-gone', !inRoom);
    if (inRoom) drawRoom(L);
    show(E.dim, inRoom && scene !== 'wall' ? 0.96 * (1 - S.lamp) : 0);
    show(E.dust, scene === 'front' ? S.walk * 0.8 : scene === 'mirror' ? 1 - S.near : 0);
    show(E.day, S.day);
    if (scene === 'front') drawFront();
    if (scene === 'step') drawStep();
    const b = scene === 'box' ? drawBench() : null, side = L.side, low = (wd: number) => ({ bx: (W - wd) / 2, bw: wd, by: H - 14 - L.btn });
    const go = b ? (side ? { bx: b.s.tx - Math.min(W * 0.36, 380) / 2, bw: Math.min(W * 0.36, 380), by: b.s.ty + b.ph / 2 + 24 } : low(Math.min(W - 32, 420))) : scene === 'wall' ? low(Math.min(W - 32, 420)) : { bx: L.bx, bw: L.bw, by: L.by };
    const words = b || scene === 'wall' ? { sx: W / 2, sw: Math.min(W - 24, 460), sy: H - (b ? 18 : L.btn + 26) - 48, sh: 48 } : { sx: L.sx, sw: L.sw, sy: L.sy, sh: L.say };
    for (const [k, v] of Object.entries({ px: L.px, py: L.py, pw: L.pw, ph: L.ph, bh: L.btn, ...go, ...words })) root.style.setProperty(`--${k}`, `${v.toFixed(1)}px`);
  };

  // ---- you ----
  let sayN = 0, stir = 0, stirs = 0;
  const say = (x: string) => { if (E.say.textContent !== x) E.say.textContent = x; };
  const again = (e: HTMLElement, cls: string) => { e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); };
  const quip = (k: string) => { say(SAY[k][sayN++ % SAY[k].length]); stir = t; stirs++; if (!d.still && stirs % 3 === 0) again(E.breath, 'is-on'); };
  /** you, in the glass: breathing, shifting your weight, and a bit of a pose when you've changed something nobody can see */
  const idle = () => {
    const p = Math.min(1, (t - stir) / 0.9), pose = stirs && p < 1 ? Math.sin(p * Math.PI) : 0, way = stirs % 2 ? 1 : -1;
    E.you.style.transform = `translate(${(Math.sin(t * 0.55) * 0.7 + pose * way * 1.6).toFixed(2)}%, ${(Math.sin(t * 1.5) * 0.35 + pose * 0.9).toFixed(2)}%) rotate(${(Math.sin(t * 0.4 + 1) * 0.35 + pose * way * 2.6).toFixed(2)}deg)`;
  };
  const rows = () => KEEPER_ROWS.forEach((r) => {
    const b = root.querySelector<HTMLElement>(`[data-ar-row="${r.key}"]`)!, n = keeper[r.key] % r.opts.length;
    b.querySelector('b')!.textContent = r.opts[n];
    b.setAttribute('aria-label', `${r.label}: ${r.opts[n]}. Change to ${r.opts[(n + 1) % r.opts.length]}`);
  });
  const turn = (k: 'hair' | 'face' | 'suit') => { keeper[k] = (keeper[k] + 1) % KEEPER_ROWS.find((r) => r.key === k)!.opts.length; rows(); quip(k); };
  E.name.addEventListener('change', () => { const was = keeper.name; keeper.name = cleanName(E.name.value) || given.me; E.name.value = keeper.name; if (keeper.name !== was) quip('name'); });
  for (const f of [E.name, E.queen]) f.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); f.blur(); E.go.focus({ preventScroll: true }); } });
  const me = () => cleanName(E.name.value) || given.me, herName = () => queenName(E.queen.value, given.her);
  const button = (words: string) => { E.go.textContent = words; return choose(E.go, false).then(() => { E.go.hidden = true; }); };

  // ---- a knock at the door ----
  const thump = (loud: number) => {
    const c = d.ctx();
    if (!c || c.state !== 'running') return;
    for (let i = 0; i < 3; i++) {
      const when = c.currentTime + 0.02 + i * 0.21, o = c.createOscillator(), g = c.createGain(), nz = c.createBufferSource(), ng = c.createGain(), lp = c.createBiquadFilter();
      const buf = c.createBuffer(1, Math.floor(c.sampleRate * 0.05), c.sampleRate), ch = buf.getChannelData(0); for (let j = 0; j < ch.length; j++) ch[j] = (R() * 2 - 1) * (1 - j / ch.length) ** 3;
      o.frequency.setValueAtTime(190 - i * 8, when); o.frequency.exponentialRampToValueAtTime(82, when + 0.09);
      g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(0.42 * loud, when + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, when + 0.17);
      nz.buffer = buf; lp.type = 'lowpass'; lp.frequency.value = 1500; ng.gain.value = 0.3 * loud;
      o.connect(g).connect(c.destination); nz.connect(lp).connect(ng).connect(c.destination);
      o.start(when); o.stop(when + 0.2); nz.start(when);
    }
  };
  const knock = (loud = 1) => { thump(loud); if (!d.still) again(root, 'is-knock'); return rest(d.still ? 400 : 760); };

  // ---- the bees on the frame ----
  let all: Bee[] = [], queen: Bee = { x: 0, y: 0, a: 0, want: 0, go: 1, t: 2, v: 0, row: 3, ph: 0 }, yard = { l: 0, t: 0, r: 0, b: 0 };
  const settle = () => {
    const c = START.frame.comb, F = START.frame, k = frameK(), hw = Math.min(F.w / 2, W / 2 / k + LONG), hh = Math.min(F.h / 2, H / 2 / k + LONG);
    yard = { l: Math.max(c[0] * F.w, F.w / 2 - hw), r: Math.min((c[0] + c[2]) * F.w, F.w / 2 + hw), t: Math.max(c[1] * F.h, F.h / 2 - hh) + LONG * 0.3, b: Math.min((c[1] + c[3]) * F.h, F.h / 2 + hh) - LONG * 0.4 };
    // off to one side or the other, and never down where the words are
    const vw = Math.min(yard.r - yard.l, (W / k) * 0.9), side = R() < 0.5 ? -1 : 1, a0 = R() * 6.28;
    queen = { x: F.w / 2 + side * vw * mix(0.12, 0.27, R()), y: mix(yard.t, yard.b, mix(0.3, 0.62, R())), a: a0, want: a0, go: 1, t: 1, v: 0.42, row: 3, ph: 0 };
    her = { x: queen.x, y: queen.y };
    const gap = Math.max(LONG * 0.86, Math.sqrt(((yard.r - yard.l) * (yard.b - yard.t)) / 230)); all = [];
    for (let y = yard.t, j = 0; y < yard.b; y += gap * 0.88, j++) for (let x = yard.l + (j % 2) * gap * 0.5; x < yard.r; x += gap) {
      if (R() < 0.08 || Math.hypot(x - queen.x, y - queen.y) < LONG * 0.8) continue;
      const a = R() * 6.28; all.push({ x: x + (R() - 0.5) * gap * 0.5, y: y + (R() - 0.5) * gap * 0.5, a, want: a, go: R() < 0.5 ? 1 : 0, t: R() * 2.5, v: 0.35 + R() * 0.6, row: Math.floor(R() * 3), ph: R() * 4 });
    }
  };
  const crowd = (dt: number) => {
    const slow = 1 - 0.75 * S.meet;
    for (const b of [...all, queen]) {
      const q = b === queen;
      if ((b.t -= dt) < 0) { b.go = b.go ? 0 : 1; b.t = b.go ? 0.6 + R() * 1.8 : (q ? 0.3 : 0.5) + R() * (q ? 0.8 : 2.4); if (b.go) b.want = b.a + (R() - 0.5) * 2.6; }
      const pad = q ? LONG * 2.6 : LONG * 0.4;
      if (b.x < yard.l + pad || b.x > yard.r - pad || b.y < yard.t + pad || b.y > yard.b - pad) b.want = Math.atan2((yard.t + yard.b) / 2 - b.y, (yard.l + yard.r) / 2 - b.x);
      if (!q) { // whoever's by the queen turns to face her, which is what they do
        const dx = queen.x - b.x, dy = queen.y - b.y, far = Math.hypot(dx, dy) || 1e-6, ring = LONG * mix(1.05, 2, S.way);
        if (far < ring + LONG * 0.45) { b.want = Math.atan2(dy, dx); if (far < ring) { const push = ((ring - far) / far) * Math.min(1, dt * 2.6); b.x -= dx * push; b.y -= dy * push; b.ph += dt * 5; } else b.go = 0; }
      }
      b.a += Math.atan2(Math.sin(b.want - b.a), Math.cos(b.want - b.a)) * Math.min(1, dt * (q ? 1.1 : 2.2));
      if (b.go) { const v = b.v * dt * slow; b.x += Math.cos(b.a) * v * LONG; b.y += Math.sin(b.a) * v * LONG; b.ph += v * 9; }
    }
    const min = LONG * 0.66;
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = all[i], b = all[j], dx = b.x - a.x; if (dx > min || dx < -min) continue;
      const dy = b.y - a.y; if (dy > min || dy < -min) continue;
      const far = Math.hypot(dx, dy); if (far >= min || !far) continue;
      const p = ((min - far) / far) * Math.min(0.5, dt * 4); a.x -= dx * p; a.y -= dy * p; b.x += dx * p; b.y += dy * p;
    }
    if (S.meet === 0) her = { x: queen.x, y: queen.y };
  };
  const drawBees = () => {
    const g = E.bees.getContext('2d'), z = Math.min(2, window.devicePixelRatio || 1);
    if (!g || !bees?.naturalWidth || !W) return;
    const cw = Math.round(W * z), ch = Math.round(H * z);
    if (E.bees.width !== cw || E.bees.height !== ch) { E.bees.width = cw; E.bees.height = ch; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cw, ch);
    g.save();
    if (view.cut < Infinity) { g.beginPath(); g.rect(0, 0, cw, view.cut * z); g.clip(); }
    const r = LONG * view.kx, e = (EM * z) / CELL.em;
    for (const b of [...all, queen]) {
      const x = view.x + b.x * view.kx, y = view.y + b.y * view.ky, q = b === queen;
      if (x < -r || x > W + r || y < -r || y > H + r) continue;
      const c = Math.cos(b.a) * e, s = Math.sin(b.a) * e, set = (o: number) => g.setTransform(c * view.kx, s * view.ky, -s * view.kx, c * view.ky, (x + o * 0.6) * z, (y + o) * z);
      set(r * 0.08); g.fillStyle = 'rgba(20, 8, 0, 0.32)'; g.beginPath(); g.ellipse(q ? -30 : -18, 0, q ? 66 : 48, 21, 0, 0, 6.29); g.fill();
      set(0); g.drawImage(bees, (Math.floor(b.ph) % 4) * CELL.w, b.row * CELL.h, CELL.w, CELL.h, -CELL.w / 2 + CELL.off * CELL.em, -CELL.h / 2, CELL.w, CELL.h);
    }
    g.restore();
  };

  // ---- the lid can be dragged off, too ----
  let drag: { y: number; id: number; far: boolean } | null = null;
  E.lid.addEventListener('pointerdown', (e) => { if (press?.on === E.lid) drag = { y: e.clientY, id: e.pointerId, far: false }; });
  const onMove = (e: PointerEvent) => { if (!drag || e.pointerId !== drag.id) return; const by = drag.y - e.clientY; if (Math.abs(by) > 6) drag.far = true; if (drag.far) { S.lid = clamp(by / (E.lid.offsetHeight * 1.35 || 1), 0, 0.6); draw(); } };
  const onUp = (e: PointerEvent) => { if (!drag || e.pointerId !== drag.id) return; const far = drag.far; drag = null; if (far && press?.on === E.lid) press.go(); };

  // ---- names, in the beekeeper's hand ----
  /** words written across the middle of a canvas, w by h, no bigger than `most`. z: how many dots to a pixel. false if there's a letter nobody's written */
  const pen = (c: HTMLCanvasElement, words: string, w: number, h: number, most: number, z: number) => {
    const g = c.getContext('2d'), one = handLong(words, 1);
    if (!g || !one || !w) return false;
    const size = Math.min(most, (w * 0.96) / one);
    c.width = Math.round(w * z); c.height = Math.round(h * z); c.style.width = `${w}px`; c.style.height = `${h}px`;
    g.setTransform(z, 0, 0, z, 0, 0);
    write(g, words, (w - one * size) / 2, h / 2 + size * 0.27, size, dice(words.length * 31 + words.charCodeAt(0)));
    g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgba(48, 30, 18, 0.92)'; g.fillRect(0, 0, w, h);
    return true;
  };
  const dots = () => Math.min(3, window.devicePixelRatio || 1);
  /** the tag on the box. A long name goes on 2 lines, and a letter that can't be written puts all of it in type */
  const address = () => {
    const name = me(), lines = name.length > 7 ? ['For', name] : [`For ${name}`], w = E.for_.clientWidth, h = E.for_.clientHeight / lines.length;
    E.for_.innerHTML = lines.map(() => '<canvas></canvas>').join('');
    if (![...E.for_.children].every((c, i) => pen(c as HTMLCanvasElement, lines[i], w, h, h * 0.92, dots() * 1.7))) E.for_.innerHTML = lines.map((l) => `<b style="font-size:${Math.min(h * 0.6, (w * 1.7) / l.length)}px">${escHTML(l)}</b>`).join('');
    E.nuc.setAttribute('aria-label', `A box of bees. The tag says: ${lines.join(' ')}. Pick it up`);
  };

  // ---- the scenes ----
  const go = (s: Scene, name: string) => {
    scene = s;
    E.front.hidden = s !== 'front'; E.mirror.hidden = s === 'box'; E.shop.hidden = E.book.hidden = true; E.step.hidden = E.nucwall.hidden = E.doorwall.hidden = s !== 'step'; E.bench.hidden = s !== 'box';
    E.card.hidden = E.tag.hidden = E.go.hidden = E.nuc.hidden = true;
    root.dataset.at = s; root.setAttribute('aria-label', name);
    say(''); draw();
  };
  /** the meadow's been drawn since now, so there's something out there to open on to */
  const meadow = () => mine(new Promise<void>((r) => { const was = d.drawn(), by = performance.now() + (root.clientWidth ? 3000 : 0), look = () => { if (d.drawn() > was + 1 || performance.now() > by) r(); else setTimeout(look, 40); }; look(); }));

  const outside = async () => {
    go('front', "Outside the beekeeper's hut");
    await mine(load('front'));
    draw();
    root.classList.add('is-in');
    void load('mirror');
    await choose(E.door);
    void to('door', 1, 1250);
    await rest(620);
    await to('walk', 1, 1700);
    await rest(260);
    void to('lamp', 1, 1500); // your eyes get used to it
    await rest(1300);
    await mine(load('mirror'));
    go('mirror', 'The mirror');
    await to('glide', 1, 2600);
    await rest(100);
    await to('near', 1, 1100);
  };
  const looking = async () => {
    rows(); E.name.value = keeper.name || given.me; keeper.name = E.name.value;
    E.card.hidden = false; quip(''); stirs = 0;
    void load('step'); loadHand().catch(() => {});
    await button("That's me");
    keeper.name = me();
    E.name.blur();
  };
  /** the catalogue on the bench: a hive to put them in, and whatever else 20 bob gets */
  const shop = createFinders(E.shop, {
    first: true, bob: () => POCKET, waiting: () => '', goods: () => Object.fromEntries(GOODS.filter((g) => g.key !== 'topbar').map((g) => [g.key, {}])),
    send: (keys) => { order = keys; const h = keys.find(isHive); if (h) d.ordered(h); sent?.(); },
  });
  const ordering = async () => {
    E.card.hidden = true; say('');
    go('shop', 'The bench');
    await to('desk', 1, 2400);
    say("You'll want a hive. There's a catalogue, and 20 bob in your pocket.");
    await choose(E.book);
    E.book.hidden = true; say('');
    E.shop.hidden = false;
    await mine(new Promise<void>((r) => { sent = r; shop.open(''); }));
    sent = null;
    E.shop.hidden = true;
    say("That's in the post, then.");
  };
  const knocking = async () => {
    await rest(1300);
    say('');
    await rest(300);
    await knock(0.75);
    say('That was quick.');
    await rest(900);
    await mine(Promise.all([load('step'), soonOr(loadHand())]));
    go('step', 'Somebody at the door');
    E.doorin.disabled = true;
    address();
    void load('box');
    await to('turn', 1, 2300);
    await knock();
    await choose(E.doorin);
    E.doorin.disabled = true;
    await meadow();
    void to('day', 0.45, 260, land).then(() => to('day', 0, 1500));
    await to('open', 1, 1300);
    E.doorwall.hidden = true;
    root.setAttribute('aria-label', 'Your order on the step, a box of bees with it, and nobody there');
    await rest(650);
    await to('move', 1, 1900);
    await choose(E.nuc);
    E.nuc.hidden = true;
    void to('lift', 1, 520);
    await rest(300);
    await mine(load('box'));
    settle();
    await to('day', 1, 260);
  };
  const box = async () => {
    go('box', 'The box, on the bench');
    S.bench = 1; E.lid.disabled = true; E.find.hidden = true; draw();
    await to('day', 0, 520);
    await choose(E.lid);
    E.lid.disabled = true;
    await to('lid', 1, 620, land);
    await rest(260);
    await to('rise', 1, 1000);
    await to('big', 1, 1100);
    root.setAttribute('aria-label', 'A frame of bees');
    say('Buckfasts. Good-natured, as bees go.');
    let wrong = 0;
    const n = trip, since = performance.now(), looking_ = () => n === trip && S.meet === 0;
    const hints = [setTimeout(() => { if (looking_() && !wrong) say("The queen's in there somewhere."); }, 2000), setTimeout(() => { if (!looking_()) return; say("They're making way for her."); void to('way', 1, 1600); }, 4200)];
    for (;;) {
      const e = (await choose(E.find)) as MouseEvent | undefined, r = root.getBoundingClientRect();
      const by = Math.hypot((e?.clientX ?? 0) - r.left - (view.x + queen.x * view.kx), (e?.clientY ?? 0) - r.top - (view.y + queen.y * view.ky));
      // from the keyboard there's nowhere to point, so that finds her
      if (!e?.detail || by < Math.max(38, LONG * view.kx * 0.95) || performance.now() - since > 8000) break;
      say(NOT_HER[wrong++ % NOT_HER.length]);
    }
    hints.forEach(clearTimeout);
    E.find.hidden = true;
    her = { x: queen.x, y: queen.y };
    say('There she is.');
    void to('way', 1, 700);
    await to('meet', 1, 1100);
  };
  const naming = async () => {
    root.setAttribute('aria-label', 'Her name');
    E.queen.value = given.her; E.hand.hidden = true;
    say(''); draw();
    E.tag.hidden = false;
    await to('tag', 1, 760, land);
    await button("That's her");
    E.queen.blur();
    const name = herName(), into = E.hand.parentElement!, w = into.clientWidth, h = into.clientHeight; E.queen.value = name;
    E.hand.hidden = false;
    if (pen(E.hand, name, w, h * 0.66, h * 0.56, dots())) { root.classList.add('is-written'); await to('hand', 1, 300 + name.length * 85, steady); }
    await rest(700);
    await to('day', 1, 420);
  };
  /** the queens' wall as it is now, laid over itself, so what's new on it comes up through this */
  const asItIs = () => {
    const box = d.room.querySelector<HTMLElement>('[data-far="line"]');
    if (!box || d.still || !root.clientWidth) return null;
    const old = box.cloneNode(true) as HTMLElement, was = box.querySelectorAll('canvas');
    old.querySelectorAll('canvas').forEach((c, i) => { if (was[i].width && was[i].height) c.getContext('2d')?.drawImage(was[i], 0, 0); });
    old.removeAttribute('data-far'); old.classList.add('ar-was');
    box.after(old);
    return old;
  };
  const upOnTheWall = async () => {
    S.lamp = 1;
    go('wall', "The queens' wall"); // with nobody on it yet
    await to('day', 0, 520);
    await rest(550);
    const bare = asItIs();
    d.hang(herName());
    if (bare) requestAnimationFrame(() => { bare.style.opacity = '0'; });
    await to('close', 1, 1500);
    bare?.remove();
    say(`Queen ${herName()}. The first one up there.`);
    await button('Take them outside');
  };

  const onSize = () => { requestAnimationFrame(draw); };
  /** only while it's on */
  const listen = (yes: boolean) => {
    const f = yes ? window.addEventListener : window.removeEventListener;
    f.call(window, 'pointermove', onMove as EventListener); f.call(window, 'pointerup', onUp as EventListener); f.call(window, 'pointercancel', onUp as EventListener); f.call(window, 'resize', onSize);
  };
  /** all of it, from outside the door. `then` gets who they are and what she's called */
  const start = (from: Keeper, then: typeof done) => {
    listen(true);
    trip++; on = true; moves = []; press = null; quick = 1; S = { ...S0 }; sayN = 0; stir = -9; stirs = 0; t = 0; done = then;
    R = dice(Date.now() | 0);
    order = ['national']; sent = null; d.ordered('national');
    given = { me: KEEPER_NAMES[Math.floor(R() * KEEPER_NAMES.length)], her: QUEEN_NAMES[Math.floor(R() * QUEEN_NAMES.length)] };
    keeper = { ...from, name: cleanName(from.name) || given.me }; E.name.value = keeper.name!; E.queen.value = given.her;
    root.classList.remove('is-in', 'is-knock', 'is-written');
    d.room.classList.add('is-arrival'); d.room.hidden = false; d.room.inert = true;
    d.room.querySelector('[data-wall="door"]')?.append(E.mirror);
    d.shed.load(); d.shed.draw(); wide = roomy();
    cancelAnimationFrame(raf); last = performance.now(); if (root.clientWidth) raf = requestAnimationFrame(frame);
    void (async () => { await outside(); await looking(); await ordering(); await knocking(); await box(); await naming(); await upOnTheWall(); finish(); })();
  };
  const stop = () => {
    if (!on) return;
    listen(false);
    trip++; on = false; scene = ''; drag = null; moves = []; press = null;
    cancelAnimationFrame(raf); raf = 0;
    d.room.classList.remove('is-arrival', 'is-gone'); d.room.querySelector('.ar-was')?.remove(); d.room.inert = false; d.room.style.translate = '';
    d.shed.stand(null);
    // a phone needs the room back
    pics().forEach((i) => i.removeAttribute('src')); root.prepend(E.mirror); bees = null; all = []; E.bees.width = E.bees.height = 1;
  };
  const finish = () => { const a = { keeper: { ...keeper, name: me() }, queen: herName(), order }; if (done(a)) { trip++; moves = []; press = null; } };

  return {
    /** the hut's front is what a first game sees next, so it's fetched while they look at the title */
    soon: () => { if (innerWidth) { wide = Math.min(innerWidth, innerHeight) >= 600 && innerWidth / innerHeight > 0.9; new Image().src = `${DIR}${wide ? 'front-wide' : 'front'}.webp`; } },
    start,
    stop,
    /** Enter and the space bar do the 1 thing there is to do, or hurry it along */
    key(e: KeyboardEvent) {
      if (e.repeat || !/^(Enter|NumpadEnter|Space)$/.test(e.code) || (e.target as HTMLElement).closest?.('button, input')) return;
      e.preventDefault();
      if (press) press.on.click(); else quick = 7;
    },
    /** where the meadow's seen: the middle of the doorway, how far down eye level is, and pixels to a metre there. null when it isn't through the door */
    out: () => (on && scene === 'step' ? seenAt : null),
    /** nothing of the meadow's on the screen */
    unseen: () => on && (scene === 'box' || (scene === 'mirror' && S.near === 1)),
    get on() { return on; }, get at() { return scene; },
    /** for the tests: where the queen is on the screen */
    get bee() { return { x: view.x + queen.x * view.kx, y: view.y + queen.y * view.ky }; },
  };
}
