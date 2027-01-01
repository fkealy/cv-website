// The start of the game. There's a note from the last keeper on the door of the beekeeper's
// hut, in their own writing, and a bare plank over it where your name goes: it's in pencil
// while you write it, and then you cut it in (carve.ts). Nothing's ever on a panel in front
// of the hut. They've left you 20 bob and a small box of bees. The box is on the bench inside. You send for a hive to put them in out of the
// catalogue, it's knocked on the door, and then you open the box, find the queen, name
// her and take them outside. You only ever look 1 way at a time: going from the bench to
// the door is a cut, never a spin round the room. The pictures are made by
// models/start.py (and the bees by models/start-bees.ts), and where things are on
// them is start-where.ts. The room is the real shed (shed.ts), looked at through
// `stand`, and what's out of the door is the real meadow (`out` says where it's seen).
//
// You do it by hand: `haul` has the door, the parcel's string and its paper, and the lid of
// the box of bees follow your finger, each with its own sound (foley.ts), and a press does all
// of it for you. The parcel and what's in it are pictures from the same place, laid over
// each other, so taking 1 off shows the next.
//
// Everything that moves is a number in S, and `draw` puts the scene where the
// numbers say for the size the screen is now. So a move is only a number changing
// (`to`), and turning the phone round halfway through one is only drawing it again.
// Nothing's saved, and it never reads the save: it gives back who you are and what
// she's called. It has dice of its own, never the game's.
import { cleanName, escHTML, type HiveKind, type Keeper, KEEPER_NAMES, KEEPER_ROWS, NAME_MAX, QUEEN_NAMES } from './catalogue';
import { carve, type Plan, pencil, planOf } from './carve';
import { createFinders, GOODS, ON_BENCH, type GoodKey, goodOf, isHive, POCKET } from './finders';
import type { Foley, Rubbed } from './foley';
import { handLong, loadHand, write } from './hand';
import { metre, type Shed, type Stood } from './shed';
import { START } from './start-where';

const DIR = '/assets/hive/start/', DESK = '/assets/hive/shed/desk.webp';
/** the middle of the queens' roll */
const ROLL_Y = 0.32;
/** the middle of the doorway on the pictures of the wall */
const DOOR = { x: 1, y: START.front.doorway[1] * START.front.h + START.door.h / 2 };

/** pressing a bee who isn't the queen */
const NOT_HER = ["That's a worker. The queen's longer.", 'Another worker. There are a lot of them.', 'Not her. The queen has a white dot on her back.'];

/** where things are on a picture, as CSS */
const at = ([l, t, w, h]: readonly number[]) => `left:${+(l * 100).toFixed(3)}%;top:${+(t * 100).toFixed(3)}%;width:${+(w * 100).toFixed(3)}%;height:${+(h * 100).toFixed(3)}%`;
const img = (name: string, set: string) => `<img class="ar-pic" alt="" draggable="false" data-ar-img="${set}:${name}">`;
/** the parcels on the step: their corner on the picture of the step, in metres. The picture of them alone has 8 mm to spare all round */
const PARCEL = { x: START.step.parcel[0] * 2 - 0.008, y: START.step.parcel[1] * 2.8 - 0.008 };

/** what the last keeper left on the door. Each of these is a line of it */
const NOTE = ["The shed's yours", 'now. So are the', 'bees on the bench.', 'Sorry about the', 'state of it.', 'Put your name up', 'over the door.'];
/** the note's paper on the door, in metres: how wide, and how far down from the top */
const PAPER = { w: 0.56, y: 0.1 }, CARD_W = PAPER.w / START.card.paper[2];
const CARD = [0.5 - ((START.card.paper[0] + START.card.paper[2] / 2) * CARD_W) / START.door.w, (PAPER.y - START.card.paper[1] * CARD_W) / START.door.h, CARD_W / START.door.w, CARD_W / START.door.h];
/** the plank over the door, in metres from the middle of it and from the top of the wall: what you can press, which has the board above it too, then how wide a name can be, how high its letters are and where their tops go */
const PLANK = { l: -0.54, w: 1.08, t: 0.27, h: 0.2, name: 0.96, cap: 0.102, y: 0.33 };

/** the string round the parcel: done up, coming undone, and loose */
const TWINES = ['twine', 'twine-undone', 'twine-loose'] as const;
// The door swings in a box of its own with nothing else in it: an iPhone sorts what's in 1 by depth, so the dark behind it is outside
export const arrivalHTML = () => `
  <i class="ar-dim" data-ar="dim"></i><i class="ar-dust" data-ar="dust"><b></b><b></b></i>
  <div class="ar-wall" data-ar="front" hidden><i class="ar-dark" data-ar="dark"></i>
    <div class="ar-doorway" data-ar="outway"><div class="ar-door" data-ar="door">${img('door', 'front')}<div class="ar-card" style="${at(CARD)}">${img('card', 'front')}<p class="ar-note" data-ar="note" style="${at(START.card.write)}"><span>${NOTE.join(' ')}</span><canvas aria-hidden="true"></canvas></p></div><i class="ar-shade" data-ar="doorshade"></i></div></div>
    ${img('front', 'front')}<div class="ar-over" data-ar="over">${img('plank', 'front')}</div><i class="ar-sun"></i>
    <div class="ar-plank" data-ar="plank"><canvas aria-hidden="true"></canvas><input type="text" aria-label="Your name, to go over the door" maxlength="${NAME_MAX}" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" data-ar="name"></div>
  </div>
  <div class="ar-wall" data-ar="step" hidden>${img('step', 'step')}<div class="ar-floor" data-ar="floor">${img('floor-shut', 'step')}</div></div>
  <div class="ar-wall" data-ar="parcelwall" hidden>${img('parcel', 'step')}<span class="ar-for" data-ar="for" style="${at(START.parcel.tag)};transform:skewY(${START.parcel.turn}deg)"></span></div>
  <button type="button" class="ar-find" data-ar="parcel" hidden></button>
  <div class="ar-wall is-doorwall" data-ar="doorwall" hidden><div class="ar-doorway" data-ar="inway"><button type="button" class="ar-door is-in" data-ar="doorin" aria-label="Answer the door">${img('door-in', 'step')}<i class="ar-shade" data-ar="inshade"></i></button></div></div>
  <div class="ar-bench" data-ar="bench" hidden>
    <div class="ar-wall" data-ar="box">${img('box', 'box')}<button type="button" class="ar-lid" data-ar="lid" aria-label="Lift the lid" style="${at(START.lid.over)}">${img('lid', 'box')}</button></div>
    <div class="ar-wall" data-ar="frame">${img('frame', 'box')}</div>
    <div class="ar-wall ar-pack" data-ar="pack" hidden><img class="ar-pic" alt="" draggable="false" data-ar="new"><div class="ar-off" data-ar="carton">${img('carton', 'pack')}<span class="ar-for" data-ar="for2" style="${at(START.carton.tag)};transform:skewY(${START.carton.turn}deg)"></span></div><div class="ar-off" data-ar="strings">${TWINES.map((n) => img(n, 'pack')).join('')}</div></div>
    <button type="button" class="ar-find" data-ar="unwrap" hidden></button>
    <canvas class="ar-bees" data-ar="bees" aria-hidden="true"></canvas><i class="ar-near" data-ar="near"></i>
    <button type="button" class="ar-find" data-ar="find" aria-label="Find the queen. She's longer than the rest, with a white dot on her back" hidden></button>
  </div>
  <button type="button" class="ar-find is-book" data-ar="book" aria-label="Pick up the catalogue" hidden></button><div class="hg-page is-finders" data-ar="shop" role="dialog" aria-label="Finders Keepers, the catalogue" hidden></div>
  <i class="ar-day" data-ar="day"></i><i class="ar-cut" data-ar="cut"></i>
  <div class="ar-tag" data-ar="tag" hidden>${img('tag', 'box')}<div class="ar-write" style="${at(START.tag.write)}"><label for="ar-queen">Queen</label><input id="ar-queen" type="text" maxlength="${NAME_MAX}" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" data-ar="queen"><canvas data-ar="hand" aria-hidden="true"></canvas></div></div>
  <canvas class="ar-chips" data-ar="chips" aria-hidden="true"></canvas>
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
    corners: Shed['corners'];
    lend: Shed['lend'];
  };
  /** puts her up on the queens' wall, however that's drawn */
  hang: (name: string) => void;
  /** the hive they've sent for */
  ordered: (k: HiveKind) => void;
  /** what it all sounds like */
  foley: Foley;
  /** the catalogue on the bench gives a little hop, so you know which it is */
  hop: () => void;
  /** how many times the meadow's been drawn */
  drawn: () => number;
};

type Scene = '' | 'front' | 'shop' | 'step' | 'unpack' | 'box' | 'wall';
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

const S0 = { door: 0, walk: 0, lamp: 0, up: 0, carve: 0, cut: 0, open: 0, move: 0, lift: 0, bench: 0, twine: 0, fall: 0, carton: 0, lid: 0, rise: 0, big: 0, way: 0, meet: 0, tag: 0, hand: 0, close: 0, day: 0 };

// the bees on the frame are the game's own, as models/start-bees.ts drew them. EM is a cell of comb, in metres
const CELL = { w: 208, h: 128, em: 48, off: -0.35 }, EM = 0.0062, LONG = EM * 2.05;
type Bee = { x: number; y: number; a: number; want: number; go: number; t: number; v: number; row: number; ph: number };

export function createArrival(root: HTMLElement, d: ArrivalDeps) {
  const el = <T extends HTMLElement = HTMLElement>(k: string) => root.querySelector<T>(`[data-ar="${k}"]`)!;
  const E = {
    dim: el('dim'), dust: el('dust'), front: el('front'), dark: el('dark'), door: el('door'), doorshade: el('doorshade'), outway: el('outway'),
    step: el('step'), floor: el('floor'), parcelwall: el('parcelwall'), parcel: el<HTMLButtonElement>('parcel'), for_: el('for'), doorwall: el('doorwall'), inway: el('inway'), doorin: el<HTMLButtonElement>('doorin'), inshade: el('inshade'), day: el('day'), cut: el('cut'),
    bench: el('bench'), box: el('box'), lid: el<HTMLButtonElement>('lid'), frame: el('frame'), bees: el<HTMLCanvasElement>('bees'), pack: el('pack'), fresh: el<HTMLImageElement>('new'), carton: el('carton'), strings: el('strings'), for2: el('for2'), unwrap: el<HTMLButtonElement>('unwrap'), near: el('near'), find: el<HTMLButtonElement>('find'), tag: el('tag'), queen: el<HTMLInputElement>('queen'), hand: el<HTMLCanvasElement>('hand'),
    over: el('over'), plank: el('plank'), note: el('note'), chips: el<HTMLCanvasElement>('chips'), name: el<HTMLInputElement>('name'), say: el('say'), book: el<HTMLButtonElement>('book'), shop: el('shop'), go: el<HTMLButtonElement>('go'),
  };
  const F = d.foley;
  let order: GoodKey[] = ['national'], sent: (() => void) | null = null;
  let S = { ...S0 }, scene: Scene = '', trip = 0, on = false, R = dice(1);
  let keeper: Keeper = { hair: 0, face: 0, suit: 0, looks: 50, name: '' }, given = { me: 'Sam', her: 'Matilda' };
  /** false: not just now, as something's still opening or shutting */
  let done: (a: Arrived) => boolean = () => true;

  /** the hive they sent for. There's no picture of a top bar unwrapped, as you can't have one yet */
  const hiveSent = () => order.find(isHive) ?? 'national';
  const pics = (set = '') => [...root.querySelectorAll<HTMLImageElement>(`[data-ar-img^="${set}"]`)];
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
    if (set === 'pack') { const s = `${DIR}hive-${hiveSent()}.webp`; if (E.fresh.getAttribute('src') !== s) E.fresh.src = s; all.push(E.fresh); E.bench.style.setProperty('--desk', `url(${DESK})`); }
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
    if (chips.length) drawChips(dt);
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
    if (!on || performance.now() - pulled < 350) return; // that was letting go of something
    const hit = e.target as HTMLElement;
    if (hit.closest('[data-arrive-skip]')) { finish(); return; }
    if (hit.closest('.is-finders')) return;
    if (press?.on === E.go && scene === 'front' && !S.carve && !named() && E.go.contains(hit)) { E.name.focus(); return; } // in the click itself, or a phone won't bring its keyboard up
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
  /** the button along the bottom */
  const lay = () => { const btn = H < 500 ? 46 : 52, bw = Math.min(W - 32, 420); return { btn, bx: (W - bw) / 2, bw, by: H - (H < 500 ? 12 : 22) - btn }; };
  /** close enough to read the note, with all of the plank */
  const nearK = () => Math.max(wallK(), Math.min((W * 0.95) / 1.13, H / 1.5));
  /** the close look at the parcels on the step */
  const parcelK = () => Math.min((W * 0.8) / START.parcel.w, (H * 0.5) / START.parcel.h);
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
  const drawRoom = () => {
    const u = metre(W, H), mid: Pose = { a: 0, x: 0, y: 0, k: 1, cx: 0.5, cy: 0.5 };
    let p: Pose;
    if (scene === 'wall') { // all of the queens' roll that fits, and then a step nearer
      const [w, h] = H > W ? [1.3, 1.5] : [2, 1.42];
      p = { ...mid, a: 90, y: ROLL_Y, k: Math.max(1, Math.min((W * 0.94) / (w * u), (H * 0.7) / (h * u))) * mix(1, 1.08, S.close), cy: 0.44 };
    } else p = from({ ...mid, k: 0.82 }, { ...mid, x: -Math.max(0, 0.86 - W / 2 / u) * 1.6 }, S.walk); // the bench, from the door
    d.shed.stand({ wall: 'bench', x: p.x, y: p.y, k: p.k, cx: p.cx, cy: p.cy, more: p.a });
    E.dim.style.setProperty('--wx', '50%');
  };
  // ---- your name, over the door ----
  let plan: { of: string; p: Plan | null } = { of: '', p: null }, painted = '', rubbed = 0;
  const named = () => cleanName(E.name.value);
  /** the plank, if anything on it's different. Gives back where the knife is, on it */
  const drawPlank = (k: number) => {
    const c = E.plank.firstElementChild as HTMLCanvasElement, name = named(), words = name || 'Your name', key = [words, k, S.carve, name].join('|');
    if (key === painted) return null;
    painted = key;
    if (plan.of !== words) plan = { of: words, p: planOf(words, dice(words.length * 31 + words.charCodeAt(0))) };
    const g = c.getContext('2d'), w = PLANK.w * k, h = PLANK.h * k, z = Math.min(3, (window.devicePixelRatio || 1) * 1.3);
    if (!g) return null;
    c.width = Math.round(w * z); c.height = Math.round(h * z); g.setTransform(z, 0, 0, z, 0, 0);
    const p = plan.p, cap = PLANK.cap * k, ink = name ? 'rgba(34, 26, 24, 0.86)' : 'rgba(34, 26, 24, 0.5)';
    if (!p) { // letters there are no cuts for: in type, dark, from the left
      let size = cap * 1.35; const font = () => { g.font = `700 ${size}px sans-serif`; };
      font(); const long = g.measureText(words).width; if (long > PLANK.name * k) { size *= (PLANK.name * k) / long; font(); }
      const wide = Math.min(long, PLANK.name * k), x = (w - wide) / 2, y = (PLANK.y - PLANK.t) * k + cap;
      E.plank.style.setProperty('--end', `${((x + wide + cap * 0.18) / w) * 100}%`);
      g.fillStyle = ink; g.fillText(words, x, y);
      if (S.carve) { g.save(); g.beginPath(); g.rect(0, 0, x + wide * S.carve, h); g.clip(); g.fillStyle = 'rgba(255, 226, 176, 0.6)'; g.fillText(words, x + 1, y + 1.4); g.fillStyle = '#2c160a'; g.fillText(words, x, y); g.restore(); }
      return S.carve ? { x: x + wide * S.carve, y: y - cap / 2 } : null;
    }
    const size = Math.min(cap, (PLANK.name * k) / Math.max(0.1, p.wide)), x = (w - p.wide * size) / 2, y = (PLANK.y - PLANK.t) * k + (cap - size) / 2;
    E.plank.style.setProperty('--end', `${((x + p.wide * size + cap * 0.18) / w) * 100}%`);
    if (S.carve < 1) pencil(g, p, x, y, size, ink);
    return S.carve ? carve(g, p, x, y, size, S.carve) : null;
  };
  /** the last keeper's note. Until their writing's here, or if it never comes, it's in type */
  let penned = '';
  const drawNote = (k: number) => {
    const c = E.note.lastElementChild as HTMLCanvasElement, w = START.card.write[2] * CARD_W * k, h = START.card.write[3] * CARD_W * k, step = h / NOTE.length, long = Math.max(...NOTE.map((l) => handLong(l, 1)));
    E.note.style.fontSize = `${step * 0.62}px`;
    if (!long || penned === `${k}`) return;
    const g = c.getContext('2d'), z = dots(), size = Math.min(step * 1.12, w / (long + 0.2)), R_ = dice(11);
    if (!g) return;
    penned = `${k}`;
    c.width = Math.round(w * z); c.height = Math.round(h * z); g.setTransform(z, 0, 0, z, 0, 0);
    NOTE.forEach((l, i) => write(g, l, R_() * 2, (i + 0.72) * step, size, R_));
    g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgba(42, 27, 18, 0.95)'; g.fillRect(0, 0, w, h);
    E.note.classList.add('is-penned');
  };
  // what comes off the knife
  type Chip = { x: number; y: number; vx: number; vy: number; a: number; va: number; r: number; c: string; t: number };
  let chips: Chip[] = [];
  const spray = (x: number, y: number, n: number, k: number) => {
    for (; n > 0 && chips.length < 160; n--) chips.push({ x, y, vx: (R() - 0.35) * k * 0.9, vy: -R() * k * 0.75, a: R() * 6.3, va: (R() - 0.5) * 16, r: k * (0.004 + R() * 0.009), c: ['#e9c58c', '#d8a866', '#f3d9a8', '#b98448'][Math.floor(R() * 4)], t: 0 });
  };
  const drawChips = (dt: number) => {
    const c = E.chips, g = c.getContext('2d'), z = Math.min(2, window.devicePixelRatio || 1), cw = Math.round(W * z), ch = Math.round(H * z);
    if (!g) { chips = []; return; }
    if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; }
    g.setTransform(z, 0, 0, z, 0, 0); g.clearRect(0, 0, W, H);
    chips = chips.filter((q) => q.y < H + 20 && q.t < 3);
    for (const q of chips) {
      q.t += dt; q.vy += H * 1.9 * dt; q.vx *= 1 - dt * 1.4; q.x += q.vx * dt; q.y += q.vy * dt; q.a += q.va * dt;
      // a curl of wood, seen from any side as it turns over
      g.save(); g.translate(q.x, q.y); g.rotate(q.a); g.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(q.a * 1.7)));
      g.strokeStyle = q.c; g.lineWidth = q.r * 0.75; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, q.r, 0.4, 3.6); g.stroke(); g.restore();
    }
  };
  const drawFront = () => {
    const k0 = wallK(), kn = nearK(), ks = nearer(k0, kn, S.up), ys = mix(wallY(k0), wallY(kn) > H / 2 / kn ? H / 2 / kn : wallY(kn), across(k0, kn, ks));
    const k1 = Math.max(W / 0.7, H / 1.6) * 1.15, k = nearer(ks, k1, S.walk), way = at((wide ? START['front-wide'] : START.front).doorway), y = mix(ys, DOOR.y, across(ks, k1, k)), mid = wallW() / 2;
    put(E.front, wallW(), 2.8, kn, mid, y, k, W / 2, H / 2); // laid out at the size you read it
    show(E.front, (1 - S.walk) / 0.18);
    E.outway.style.cssText = E.dark.style.cssText = way;
    E.door.style.transform = `rotateY(${S.door * 96}deg)`;
    show(E.doorshade, S.door * 0.75); show(E.dark, 1 - 0.9 * S.walk);
    E.over.style.cssText = at([(mid - START.plank.w / 2) / wallW(), 0, START.plank.w / wallW(), START.plank.h / 2.8]);
    const P = PLANK; for (const [n, v] of [['left', (mid + P.l) / wallW()], ['top', P.t / 2.8], ['width', P.w / wallW()], ['height', P.h / 2.8]] as const) E.plank.style[n] = `${v * 100}%`;
    drawNote(kn);
    const tip = drawPlank(kn), by = S.carve - rubbed;
    if (by > 0 && tip && !d.still) {
      F.rub('knife', S.carve);
      spray(W / 2 + (P.l * kn + tip.x) * (k / kn), H / 2 + (P.t * kn + tip.y - y * kn) * (k / kn), Math.ceil(by * 90), k);
    }
    rubbed = S.carve;
  };
  const drawStep = () => {
    const w = wide ? START['step-wide'] : START.step, k0 = wallK(), k1 = parcelK(), k = nearer(k0, k1, S.move), p = across(k0, k1, k), off = wallW() / 2 - 1;
    const pw = START.parcel.w, ph = START.parcel.h, cx = W / 2, x = mix(1, PARCEL.x + pw / 2, p) + off, y = mix(wallY(k0), PARCEL.y + ph * 0.46, p);
    put(E.step, wallW(), 2.8, k0, x, y, k, cx, H / 2);
    put(E.doorwall, wallW(), 2.8, k0, x, y, k, cx, H / 2);
    // it's what you go up to, so it's laid out big, and it comes off the step towards you, always over the 1 that's painted there
    const up = 1 + 0.2 * S.lift, nx = PARCEL.x + off + pw / 2, ny = PARCEL.y + ph * 0.8;
    put(E.parcelwall, pw, ph, k1 * 0.8, pw / 2, ph * 0.8, k * up, cx + (nx - x) * k, H / 2 + (ny - y + S.lift * 0.015) * k);
    E.inway.style.cssText = at(w.doorway);
    const [, ft, , fh] = START['floor-shut'].over; E.floor.style.cssText = at([off / wallW(), ft, 2 / wallW(), fh]); show(E.floor, 1 - S.open);
    E.doorin.style.transform = `rotateY(${S.open * 112}deg)`;
    show(E.doorin, (1 - S.open) / 0.2); show(E.inshade, S.open * 0.5);
    seenAt = { x: (DOOR.x + off - x) * k + cx, y: (w.horizon * 2.8 - y) * k + H / 2, k };
  };
  /** the parcel, on the bench. The string goes first, and then the paper comes up off what's in it */
  const drawPack = () => {
    const P = START.carton, k = Math.min((W * 1.06) / P.w, (H * 0.74) / P.h), t = S.twine;
    show(E.bench, S.bench);
    put(E.pack, P.w, P.h, k, P.w / 2, P.h / 2, k * mix(1.1, 1, S.bench), W / 2, H * 0.46);
    const s = E.strings.children as unknown as HTMLElement[], a = clamp((t - 0.25) / 0.2, 0, 1), b = clamp((t - 0.72) / 0.2, 0, 1);
    show(s[0], 1 - a); show(s[1], a * (1 - b)); show(s[2], b);
    E.strings.style.transform = `translate(${t * 1.2}%, ${t * 1.6 + S.fall * 22}%) rotate(${S.fall * 7}deg)`; show(E.strings, 1 - S.fall);
    const c = S.carton;
    E.carton.style.transform = `translateY(${-c * 92}%) rotate(${-c * 7}deg) scale(${1 + c * 0.1})`; show(E.carton, (1 - c) / 0.35);
    show(E.near, 0);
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
    const L = lay(), inRoom = (scene === 'front' && S.walk > 0) || scene === 'shop' || scene === 'wall';
    d.room.classList.toggle('is-gone', !inRoom);
    if (inRoom) drawRoom();
    show(E.dim, inRoom && scene !== 'wall' ? 0.96 * (1 - S.lamp) : 0);
    show(E.dust, scene === 'front' ? S.walk * 0.8 : scene === 'shop' ? 0.8 : 0);
    show(E.day, S.day); show(E.cut, S.cut);
    if (scene === 'front') drawFront();
    if (scene === 'step') drawStep();
    if (scene === 'unpack') drawPack();
    const b = scene === 'box' ? drawBench() : null, side = sideways(), low = (wd: number) => ({ bx: (W - wd) / 2, bw: wd, by: H - 14 - L.btn });
    const go = b ? (side ? { bx: b.s.tx - Math.min(W * 0.36, 380) / 2, bw: Math.min(W * 0.36, 380), by: b.s.ty + b.ph / 2 + 24 } : low(Math.min(W - 32, 420))) : scene === 'wall' ? low(Math.min(W - 32, 420)) : { bx: L.bx, bw: L.bw, by: L.by };
    const words = { sx: W / 2, sw: Math.min(W - 24, 460), sy: H - (scene === 'wall' || scene === 'front' ? L.btn + 26 : 18) - 48, sh: 48 };
    for (const [k, v] of Object.entries({ bh: L.btn, ...go, ...words })) root.style.setProperty(`--${k}`, `${v.toFixed(1)}px`);
  };

  // ---- you ----
  const say = (x: string) => { if (E.say.textContent !== x) E.say.textContent = x; };
  const again = (e: HTMLElement, cls: string) => { e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); };
  for (const f of [E.name, E.queen]) f.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); f.blur(); E.go.focus({ preventScroll: true }); } });
  const me = () => cleanName(E.name.value) || given.me, herName = () => queenName(E.queen.value, given.her);
  /** what the button says, outside. There's nothing to cut till there's a name */
  const wording = () => { const yes = !!named(); E.go.textContent = yes ? 'Carve it in' : 'Write your name'; if (scene === 'front') say(yes && root.classList.contains('is-writing') ? 'Drag along the plank, or press the button.' : ''); };
  E.name.addEventListener('input', () => { wording(); if (scene === 'front') draw(); });
  const button = (words: string) => { E.go.textContent = words; return choose(E.go, false).then(() => { E.go.hidden = true; }); };

  // ---- a knock at the door ----
  const knock = (loud = 1) => { F.knock(loud); if (!d.still) again(root, 'is-knock'); return rest(d.still ? 400 : 760); };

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

  // ---- things you pull ----
  type Haul = {
    k: keyof typeof S0;
    /** how many pixels is all of it, and how far along that a finger that's moved x, y has got */
    reach: () => number; by: (x: number, y: number) => number;
    /** let go of past here, it goes the rest of the way. Before, it goes back */
    goes: number;
    sound: Rubbed;
    /** how far it shifts by itself now and then, to show it can */
    nudge: number;
    /** if it doesn't just follow your finger */
    feel?: (p: number) => number;
    /** the first time it shifts, and every time */
    first?: () => void; moved?: () => void;
  };
  let pull: { h: Haul; x: number; y: number; id: number; far: boolean; p: number; begun: boolean } | null = null, hauling: Haul | null = null, pulled = -1e9;
  /** 1 thing to pull, or press. It's as far along as they left it when this is done */
  const haul = async (b: HTMLButtonElement, h: Haul, any = true) => {
    const n = trip; let quiet = 0;
    hauling = h; root.classList.add('is-haul');
    const hint = d.still || !h.nudge ? 0 : setInterval(() => {
      if (n !== trip || hauling !== h || !on) { clearInterval(hint); return; }
      if (pull || quiet++ % 5 !== 1) return;
      void to(h.k, h.nudge, 210, land).then(() => { if (!pull && hauling === h) void to(h.k, 0, 330); });
    }, 520);
    await choose(b, any);
    clearInterval(hint); hauling = null; pull = null; moves = moves.filter((m) => m.k !== h.k); root.classList.remove('is-haul');
  };
  root.addEventListener('pointerdown', (e) => {
    if (!hauling || pull || !press || (e.pointerType === 'mouse' && e.button) || (e.target as HTMLElement).closest('[data-arrive-skip]')) return;
    pull = { h: hauling, x: e.clientX, y: e.clientY, id: e.pointerId, far: false, p: 0, begun: false };
  });
  const onMove = (e: PointerEvent) => {
    const q = pull; if (!q || e.pointerId !== q.id) return;
    const x = e.clientX - q.x, y = e.clientY - q.y;
    if (!q.far && Math.hypot(x, y) < 7) return;
    if (!q.far) { q.far = true; moves = moves.filter((m) => m.k !== q.h.k); }
    q.p = clamp(q.h.by(x, y) / (q.h.reach() || 1), 0, 1);
    if (q.p > 0.02 && !q.begun) { q.begun = true; q.h.first?.(); }
    S[q.h.k] = q.h.feel ? q.h.feel(q.p) : q.p;
    F.rub(q.h.sound, q.p); q.h.moved?.(); draw();
    if (q.p >= 1) letGo();
  };
  const letGo = () => {
    const q = pull; if (!q) return;
    pull = null;
    if (!q.far) return; // a press, and the click does that
    pulled = performance.now();
    if (q.p >= q.h.goes) press?.go();
    else { if (q.begun) F.thud(0.35); void to(q.h.k, 0, 280, land).then(() => q.h.moved?.()); }
  };
  const onUp = (e: PointerEvent) => { if (pull && e.pointerId === pull.id) { if (e.type === 'pointercancel') pull.p = 0; letGo(); } };

  // ---- names, in the beekeeper's hand ----
  /** words written across the middle of a canvas, w by h, no bigger than `most`. z: how many dots to a pixel. false if there's a letter nobody's written */
  const pen = (c: HTMLCanvasElement, words: string, w: number, h: number, most: number, z: number) => {
    const g = c.getContext('2d'), one = handLong(words, 1);
    if (!g || !one || !w) return false;
    const size = Math.min(most, w / (one + 0.45)); // tall letters lean out past the end of the last one
    c.width = Math.round(w * z); c.height = Math.round(h * z); c.style.width = `${w}px`; c.style.height = `${h}px`;
    g.setTransform(z, 0, 0, z, 0, 0);
    write(g, words, (w - one * size) / 2, h / 2 + size * 0.27, size, dice(words.length * 31 + words.charCodeAt(0)));
    g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgba(48, 30, 18, 0.92)'; g.fillRect(0, 0, w, h);
    return true;
  };
  const dots = () => Math.min(3, window.devicePixelRatio || 1);
  /** the label on the parcel. A long name goes on 2 lines, and a letter that can't be written puts all of it in type */
  const address = () => {
    const box = scene === 'unpack' ? E.for2 : E.for_, name = me(), lines = name.length > 7 ? ['For', name] : [`For ${name}`], w = box.clientWidth, h = box.clientHeight / lines.length;
    box.innerHTML = lines.map(() => '<canvas></canvas>').join('');
    if (![...box.children].every((c, i) => pen(c as HTMLCanvasElement, lines[i], w, h, h * 0.92, dots() * 1.7))) box.innerHTML = lines.map((l) => `<b style="font-size:${Math.min(h * 0.6, (w * 1.7) / l.length)}px">${escHTML(l)}</b>`).join('');
    E.parcel.setAttribute('aria-label', `2 parcels. The label says: ${lines.join(' ')}. Bring them in`);
  };

  // ---- the scenes ----
  const go = (s: Scene, name: string) => {
    scene = s;
    E.front.hidden = s !== 'front'; E.shop.hidden = E.book.hidden = true; E.step.hidden = E.parcelwall.hidden = E.doorwall.hidden = s !== 'step'; E.bench.hidden = s !== 'box' && s !== 'unpack'; E.pack.hidden = s !== 'unpack'; E.box.hidden = E.frame.hidden = E.bees.hidden = s !== 'box'; E.unwrap.hidden = true;
    E.tag.hidden = E.go.hidden = E.parcel.hidden = true;
    root.dataset.at = s; root.setAttribute('aria-label', name);
    say(''); draw();
  };
  /** the meadow's been drawn since now, so there's something out there to open on to */
  const meadow = () => mine(new Promise<void>((r) => { const was = d.drawn(), by = performance.now() + (root.clientWidth ? 3000 : 0), look = () => { if (d.drawn() > was + 1 || performance.now() > by) r(); else setTimeout(look, 40); }; look(); }));

  /** from 1 place to another: a blink, so there's never a spin past walls you don't know yet */
  const over = async (then: () => void) => { await to('cut', 1, 300, steady); then(); await rest(120); void to('cut', 0, 420, steady); };
  const outside = async () => {
    go('front', "Outside the beekeeper's hut");
    await mine(Promise.all([load('front'), soonOr(loadHand())]));
    E.name.readOnly = false; wording(); draw();
    root.classList.add('is-in');
    void load('step');
    await rest(650);
    await to('up', 1, 1700);
    root.classList.add('is-writing');
    const ready = haul(E.go, { k: 'carve', reach: () => PLANK.name * nearK() * 0.85, by: (x) => (named() ? x : 0), goes: 0.06, sound: 'knife', nudge: 0 }, false);
    if (!d.still && matchMedia('(hover: hover) and (pointer: fine)').matches) E.name.focus({ preventScroll: true }); // there's a keyboard already, so just type
    await ready;
    E.name.readOnly = true; E.name.blur(); E.go.hidden = true; say('');
    keeper.name = me();
    root.classList.remove('is-writing');
    await to('carve', 1, Math.min(2800, 500 + keeper.name.length * 190) * (1 - S.carve), steady);
    F.brush();
    await rest(750);
    F.latch();
    await rest(150);
    F.creak(1.15);
    void to('door', 1, 1250);
    await rest(620);
    await to('walk', 1, 1700);
    await rest(260);
    void to('lamp', 1, 1500); // your eyes get used to it
  };
  /** the catalogue on the bench: a hive to put them in, and whatever else 20 bob gets */
  const shop = createFinders(E.shop, {
    first: true, still: d.still, foley: d.foley, bob: () => POCKET, waiting: () => '', goods: () => Object.fromEntries(GOODS.filter((g) => g.key !== 'topbar').map((g) => [g.key, {}])),
    send: (keys) => { order = keys; const h = keys.find(isHive); if (h) d.ordered(h); sent?.(); },
  });
  const ordering = async () => {
    shop.warm();
    go('shop', "The bench. There's a box of bees on it, and a catalogue");
    await rest(900);
    say("That small box is a nuc. The bees in it need a proper hive, and you've been left 20 bob and a catalogue.");
    const hops = setInterval(() => { if (on && scene === 'shop' && press?.on === E.book) d.hop(); }, 2600); d.hop();
    await choose(E.book).finally(() => clearInterval(hops));
    E.book.hidden = true; say('');
    // it's the one off the bench: it comes up into your hands, and goes back down when you're done
    const down = d.shed.corners('catalogue', ON_BENCH);
    E.shop.hidden = false; shop.open('');
    d.shed.lend('catalogue', true);
    const posted = mine(new Promise<void>((r) => { sent = r; }));
    await mine(shop.lift(down) ?? Promise.resolve());
    await posted;
    sent = null;
    await mine(shop.lift(d.shed.corners('catalogue', ON_BENCH), true) ?? Promise.resolve());
    d.shed.lend('catalogue', false); E.shop.hidden = true;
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
    await over(() => { go('step', 'Somebody at the door'); E.doorin.disabled = true; address(); });
    void load('box');
    await rest(420);
    await knock();
    await meadow();
    say('Pull the door open.');
    await haul(E.doorin, { k: 'open', reach: () => wallK() * START['door-in'].w * 0.95, by: (x) => x, goes: 0.3, sound: 'hinge', nudge: 0.05, first: F.latch });
    E.doorin.disabled = true; say('');
    const left = 1 - S.open;
    if (left > 0.15) F.creak(1.1 * left);
    await to('open', 1, 350 + 950 * left, left > 0.9 ? ease : land);
    E.doorwall.hidden = true;
    root.setAttribute('aria-label', 'Your order on the step, and nobody there');
    await rest(650);
    await to('move', 1, 1900);
    say('Bring them in.');
    await choose(E.parcel);
    E.parcel.hidden = true; say('');
    F.rustle();
    void to('lift', 1, 520);
    await rest(300);
    await mine(load('pack'));
  };
  /** the string, the paper, and there's your hive */
  const unpack = async () => {
    await over(() => { S.bench = 1; go('unpack', 'The big parcel, on the bench'); address(); draw(); });
    F.thud();
    void load('box');
    E.unwrap.setAttribute('aria-label', 'Undo the string');
    say('Pull the string.');
    await haul(E.unwrap, { k: 'twine', reach: () => Math.min(W * 0.5, 230), by: (x, y) => Math.hypot(x, y), goes: 0.55, sound: 'string', nudge: 0.1 });
    say(''); E.unwrap.hidden = true;
    F.twang();
    await to('twine', 1, 240 * (1 - S.twine) + 40, land);
    await to('fall', 1, 380);
    E.unwrap.setAttribute('aria-label', 'Lift the paper off');
    say('Now lift the paper off.');
    await haul(E.unwrap, { k: 'carton', reach: () => H * 0.6, by: (_x, y) => -y, goes: 0.22, sound: 'card', nudge: 0.025, first: F.rustle });
    E.unwrap.hidden = true; say('');
    F.rustle();
    await to('carton', 1, 260 + 420 * (1 - S.carton), land);
    const it = goodOf(hiveSent())!.full.replace(/^Straw/, 'straw');
    say(`A ${it}, and nobody's lived in it yet.`);
    await rest(1700);
    await mine(load('box'));
    settle();
  };
  const box = async () => {
    await over(() => { go('box', 'The nuc, on the bench'); S.bench = 1; E.lid.disabled = true; E.find.hidden = true; draw(); });
    F.hum(0.02);
    say('Now the bees. Lift the lid off the nuc.');
    await rest(500);
    let stuck = true; // with bee glue, till it cracks
    await haul(E.lid, { k: 'lid', reach: () => E.lid.offsetHeight * 1.35, by: (_x, y) => -y, goes: 0.3, sound: 'tin', nudge: 0.018, feel: (p) => { if (p < 0.2) return p * 0.12; if (stuck) { stuck = false; F.crack(); } return p * 0.75; }, moved: () => F.hum(0.02 + S.lid * 0.7) });
    E.lid.disabled = true; say('');
    if (stuck) F.crack();
    F.hum(0.6);
    await to('lid', 1, 620, land);
    F.tin();
    await rest(260);
    F.rub('card', 0);
    await to('rise', 1, 1000);
    F.hum(1);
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
    say('There she is.'); F.hum(0.35);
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
    if (pen(E.hand, name, w, h * 0.66, h * 0.56, dots())) { root.classList.add('is-written'); F.write((300 + name.length * 85) / 1000); await to('hand', 1, 300 + name.length * 85, steady); }
    await rest(700);
    F.hum(0);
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
    d.hang(herName()); F.pin();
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
    trip++; on = true; moves = []; press = null; quick = 1; S = { ...S0 }; t = 0; done = then;
    R = dice(Date.now() | 0);
    order = ['national']; sent = null; d.ordered('national');
    given = { me: KEEPER_NAMES[Math.floor(R() * KEEPER_NAMES.length)], her: QUEEN_NAMES[Math.floor(R() * QUEEN_NAMES.length)] };
    keeper = { ...from }; for (const x of KEEPER_ROWS) if (x.key !== 'suit') keeper[x.key] = Math.floor(R() * x.opts.length); // nobody can see it, but it's on the card you share
    E.name.value = cleanName(from.name); painted = penned = ''; rubbed = 0; chips = []; E.queen.value = given.her;
    root.classList.remove('is-in', 'is-knock', 'is-written', 'is-writing'); E.note.classList.remove('is-penned');
    d.room.classList.add('is-arrival'); d.room.hidden = false; d.room.inert = true;
    d.shed.load(); d.shed.draw(); wide = roomy();
    cancelAnimationFrame(raf); last = performance.now(); if (root.clientWidth) raf = requestAnimationFrame(frame);
    void (async () => { await outside(); await ordering(); await knocking(); await unpack(); await box(); await naming(); await upOnTheWall(); finish(); })();
  };
  const stop = () => {
    if (!on) return;
    listen(false); F.stop();
    trip++; on = false; scene = ''; pull = null; moves = []; press = null;
    cancelAnimationFrame(raf); raf = 0;
    d.room.classList.remove('is-arrival', 'is-gone'); d.room.querySelector('.ar-was')?.remove(); d.room.inert = false; d.room.style.translate = '';
    d.shed.stand(null); d.shed.lend('catalogue', false);
    // a phone needs the room back
    [...pics(), E.fresh].forEach((i) => i.removeAttribute('src')); bees = null; all = []; E.bees.width = E.bees.height = E.chips.width = E.chips.height = 1; chips = [];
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
    unseen: () => on && (scene === 'box' || scene === 'unpack'),
    get on() { return on; }, get at() { return scene; },
    /** for the tests: where the queen is on the screen */
    get bee() { return { x: view.x + queen.x * view.kx, y: view.y + queen.y * view.ky }; },
  };
}
