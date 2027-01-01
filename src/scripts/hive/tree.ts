// The queens' roll: 1 long sheet of paper wound on 2 rollers, in a frame on the
// shed's wall. Drag it sideways and it winds off one and onto the other. It's the
// family tree and nothing else, as names on a vine (the queens' pictures hang on the
// wall beside it: queens-wall.ts), and it's as long as it needs to be. It fits the
// screen's height, so there's only ever 1 way to go, and in a long family the
// ribbons under it wind it to either end.
//   roll-plan.ts   where everything goes on the paper
//   roll-paint.ts  the paint and the writing
//   roll-board.ts  how big it all is, and the rollers
// The paper's an ordinary scroller, so a finger flicks it as it would anything.
// Only the strips of it near the screen are painted. The buttons on it are bare:
// what you see is all in the paint. From across the shed (`far`) it's the same
// board, painted by the same code, wound to the same place.
import { boardFor, drawRoller, wound, type Board } from './roll-board';
import { loadHand } from './hand';
import type { Page, TreeDeps, TreeQueen } from './pages';
import { cardOn } from './queen-card';
import { PICTURES, context, fetchPicture, itemsOf, paintRoll, picture, type Item } from './roll-paint';
import { clamp, mix, planRoll, type Roll } from './roll-plan';

/** how wide a strip of the paper is, in pixels */
const STRIP = 320;
const esc = (id: string) => id.replace(/["\\]/g, '\\$&'), px = (n: number) => `${n.toFixed(1)}px`;
const sharp = () => Math.min(2, window.devicePixelRatio || 1);
const at = (x: number, y: number, w: number, h: number) => `left:${px(x)};top:${px(y)};width:${px(w)};height:${px(h)}`;

/** a phone gets the small pictures of the frame */
const SMALL = globalThis.screen && Math.max(screen.width, screen.height) < 1000 ? '-s' : '';
/** the ribbons: a name, and where on the paper it winds to */
type Stop = { key: string; say: string; x: number };
/** the frame, and whatever's between the rollers. Near or far, it's this */
const boardHTML = (b: Board, stops: Stop[], live: boolean, inside: string) => {
  const n = stops.length, gap = 7, w = n ? Math.min(118, (b.pw + b.x * 0.9 - gap * (n - 1)) / n) : 0, from = (b.w - w * n - gap * (n - 1)) / 2, foot = b.y + b.ph + b.lip, block = b.rail * 1.28 * 2.13, pic = (f: string, b1 = false) => `background-image:url(/assets/hive/tree/${f}${SMALL}.webp)${b1 ? ';background-position:16% 0' : ''}`;
  const rail = (y: number) => `<i class="tr-rail" style="${at(b.x - b.fat, y, b.w - (b.x - b.fat) * 2, b.rail)};${pic('rail', y > b.h / 2)}"></i>${[b.x, b.w - b.x].map((x) => `<i class="tr-block" style="${at(x - block / 2, y - b.rail * 0.14, block, b.rail * 1.28)};${pic('block')}"></i>`).join('')}`;
  return `<i class="tr-shade" style="${at(b.x - b.fat, b.knob, b.w - (b.x - b.fat) * 2, foot + b.rail - b.knob)}"></i>${inside}
    <canvas class="tr-roller" data-roller="0" aria-hidden="true" style="left:${px(b.x - b.fat - 3)}"></canvas><canvas class="tr-roller" data-roller="1" aria-hidden="true" style="left:${px(b.w - b.x - b.fat - 3)}"></canvas>
    <div class="tr-tabs"${live ? ' role="group" aria-label="Wind it to"' : ''}>${stops.map((s, i) => { const css = at(from + i * (w + gap), foot + b.rail - 7, w, b.ribbon + 3) + `;${pic('ribbon')}`; return live ? `<button type="button" class="tr-tab" data-stop="${s.key}" style="${css}"><span>${s.say}</span></button>` : `<span class="tr-tab" data-stop="${s.key}" style="${css}"><span>${s.say}</span></span>`; }).join('')}</div>
    ${rail(b.knob)}${rail(foot)}`;
};

export function createTree(root: HTMLElement, d: TreeDeps): Page {
  let all: TreeQueen[] = [], b: Board = boardFor(390, 650), r: Roll | null = null, items: Item[] = [], stops: Stop[] = [];
  let on = '', size = '', trip = 0;
  /** where it was left when you last stepped back from it, for as long as you're in the shed */
  let left: number | null = null, stepped = 0;
  const far = { box: null as HTMLElement | null, sig: '', k: 1, w: 0, h: 0, at: 0 };
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const of = (id: string) => all.find((q) => q.id === id);
  const wall = () => $('[data-wall]');

  /** the whole of it, worked out for a screen this big */
  const lay = (vw: number, vh: number) => {
    const board = boardFor(vw, vh), queens = d.queens(), roll = planRoll(queens, { w: board.pw, h: board.ph }, Math.min(vw, vh)), f = roll.f;
    // whoever reigns: the last of them to come, if there's more than 1
    const now = roll.spots.filter((s) => s.q.now).sort((a, z) => z.x - a.x)[0] ?? roll.spots[roll.spots.length - 1], first = roll.spots[0];
    const list: Stop[] = [];
    // a family that's more than a screen long has a ribbon for each end of it
    if (now && (now.x - first.x) * f > board.pw * 0.9) list.push({ key: 'first', say: 'The first', x: first.x * f }, { key: 'now', say: now.q.now ? 'Reigning' : 'The last', x: now.x * f });
    return { board, queens, roll, list, start: now ? now.x * f : 0 };
  };
  const long = () => (r ? r.W * r.f : 0);
  const hold = (x: number, w = b.pw) => clamp(x - w / 2, 0, Math.max(0, long() - b.pw));

  // ---- the paper: strips of it, painted as they come near and let go of once they're well past ----
  const strips = new Map<number, HTMLCanvasElement>();
  let busy = 0, fast = false;
  const paint = (i: number) => {
    const c = strips.get(i) ?? document.createElement('canvas'), g = context(c, STRIP, b.ph, sharp());
    if (!g || !r) return;
    c.style.left = `${i * STRIP}px`;
    if (!strips.has(i)) { strips.set(i, c); $('[data-paper]').append(c); }
    g.scale(r.f, r.f);
    const wait = paintRoll(g, r, items, (i * STRIP) / r.f, ((i + 1) * STRIP) / r.f), mine = r;
    // its pictures are still coming: do it again when they're here
    if (wait.length) void Promise.all(wait).then(() => { if (r === mine && strips.get(i) === c) { late.add(i); tend(); } });
  };
  const late = new Set<number>();
  const drop = (i: number) => { const c = strips.get(i); if (c) { c.remove(); c.width = c.height = 0; strips.delete(i); late.delete(i); } };
  const wipe = () => { [...strips.keys()].forEach(drop); late.clear(); };
  /** what ought to be painted, the nearest first, 1 to a frame so nothing sticks. now: all of what you can see, at once */
  const tend = (now = false, x = wall()?.scrollLeft ?? 0) => {
    if (!r) return;
    const w = b.pw, last = Math.ceil(long() / STRIP) - 1, mid = x + w / 2, need = (a: number, z: number) => { const out: number[] = []; for (let i = Math.max(0, Math.floor(a / STRIP)); i <= Math.min(last, Math.floor(z / STRIP)); i++) out.push(i); return out.sort((p, q) => Math.abs((p + 0.5) * STRIP - mid) - Math.abs((q + 0.5) * STRIP - mid)); };
    const todo = need(x - (now ? 40 : w * 0.9), x + w + (now ? 40 : w * 0.9)).filter((i) => !strips.has(i) || late.has(i));
    if (!fast) [...strips.keys()].forEach((i) => { if ((i + 1) * STRIP < x - w * 1.8 || i * STRIP > x + w * 2.8) drop(i); });
    if (now) { todo.forEach((i) => { late.delete(i); paint(i); }); turn(); tend(); return; }
    if (todo.length && !busy && !fast) busy = requestAnimationFrame(() => { busy = 0; const i = todo[0]; late.delete(i); paint(i); turn(); tend(); });
  };

  // ---- the rollers, which go by where the paper is ----
  const rollers = (on: ParentNode, board: Board, x: number, total: number, k: number, slow: boolean, bit: (g: CanvasRenderingContext2D, from: number, wide: number, X: number, y: number, w: number, h: number) => void) => on.querySelectorAll<HTMLCanvasElement>('[data-roller]').forEach((c, i) => {
    const g = c.width === Math.round((board.fat * 2 + 6) * k) && c.height === Math.round(board.h * k) ? c.getContext('2d') : context(c, board.fat * 2 + 6, board.h, k, slow);
    if (g) drawRoller(g, board, !!i, i ? x + board.pw : x, wound(board, i ? total - x - board.pw : x, total), k, (...a) => bit(g, ...a));
  });
  const turn = () => {
    const w = wall(), K = sharp();
    if (!w || !r) return;
    rollers(root, b, w.scrollLeft, long(), K, false, (g, from, wide, X, y, W, h) => {
      const i = Math.floor(from / STRIP), c = strips.get(i), blank = picture('paper');
      if (c) g.drawImage(c, clamp((from - i * STRIP) * K, 0, c.width - 1), 0, Math.max(1, Math.min(wide * K, c.width - (from - i * STRIP) * K)), c.height, X, y, W, h);
      else if (blank) g.drawImage(blank, 300 + (((from % 300) + 300) % 300), 0, 4, 1200, X, y, W, h); else { g.fillStyle = '#e6d6b0'; g.fillRect(X, y, W, h); }
    });
  };
  /** which ribbon you're at: whichever end of it's nearer */
  const tell = (el: ParentNode, x: number, list: Stop[], board: Board) => {
    const near = (s: Stop) => Math.abs(s.x - x - board.pw / 2), here = [...list].sort((p, q) => near(p) - near(q))[0];
    el.querySelectorAll<HTMLElement>('[data-stop]').forEach((e) => { const is = e.dataset.stop === here?.key; e.classList.toggle('is-here', is); if (e.tagName === 'BUTTON') { if (is) e.setAttribute('aria-current', 'true'); else e.removeAttribute('aria-current'); } });
  };
  let due = 0;
  const moved = () => { if (!due) due = requestAnimationFrame(() => { due = 0; turn(); tend(); tell(root, wall().scrollLeft, stops, b); }); };

  /** winds it so this place on the paper (px) is in the middle of what you can see of it */
  const windTo = (x: number, ms = 0, then = () => {}) => {
    const w = wall(), from = w.scrollLeft, to = clamp(x - spare(), 0, Math.max(0, long() - b.pw)), t = ++trip, gap = Math.abs(to - from);
    if (d.still || !ms || !w.clientWidth || gap < 2) { w.scrollLeft = to; tend(true, to); tell(root, to, stops, b); then(); return; }
    // a long way takes a bit longer, and what's there is painted before it sets off
    const time = ms + Math.min(700, gap * 0.12), t0 = performance.now(); let start = 0; fast = gap > b.pw * 2;
    if (fast) { const s = strips.size; tend(true, to); if (s) tend(true, from); }
    const go = (n: number) => { if (t !== trip) { fast = false; return; } start ||= Math.max(t0, n - 16); const k = clamp((n - start) / time, 0, 1), e = k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2; w.scrollLeft = mix(from, to, e); turn(); if (k < 1) requestAnimationFrame(go); else { fast = false; moved(); then(); } };
    requestAnimationFrame(go);
  };
  /** the middle of what the card leaves showing, on a wide screen */
  const spare = () => (on && root.clientWidth >= 900 ? clamp((root.clientWidth - 470) / 2 - b.l - b.x, 80, b.pw / 2) : b.pw / 2);
  const button = (id: string) => root.querySelector<HTMLElement>(`[data-queen="${esc(id)}"]`);
  const placeOf = (el: HTMLElement) => parseFloat(el.style.left) + parseFloat(el.style.width) / 2;

  // ---- putting it up ----
  /** what's on the paper, to be pressed and to be read out: everyone in the family */
  const paperHTML = (R: Roll) => {
    const f = R.f, kind = (name: string) => `<p class="tr-aloud" data-kind="${name}">${name}</p>`; let was = '';
    const tree = R.spots.map((s) => { const root = s.mum ? '' : s.q.breed !== was ? kind((was = s.q.breed)) : ''; return `${root}<button type="button" class="tr-q${s.q.now ? ' is-now' : ''}" data-queen="${s.q.id}" aria-label="Queen ${s.q.n}${s.q.now ? ', reigning now' : ''}${s.mum ? `, daughter of Queen ${s.mum.q.n}` : ', the first of her family'}" style="${at((s.x - 62) * f, (s.y - 32) * f, 124 * f, 86 * f)}"></button>`; }).join('');
    return `<div role="group" aria-label="The family">${tree || '<p class="tr-aloud">No queens yet. Start day 1.</p>'}</div>`;
  };
  /** works it all out again and puts it on the paper, without touching where it's wound to or the card */
  const fill = () => {
    const L = lay(root.clientWidth || 390, root.clientHeight || 650);
    ({ queens: all, board: b, roll: r, list: stops } = L); items = itemsOf(L.roll);
    return L;
  };
  const draw = () => {
    wipe();
    const L = fill(), z = 1 / (Math.min(b.wall.w / b.w, b.wall.h / b.h)), bw = b.wall.w * z;
    root.innerHTML = `<div class="tr-room" data-room style="--bw:${px(bw)};--bx:${px(b.l + (b.w - bw) / 2)};--by:${px(b.t)}"><div class="tr-board" data-board style="${at(b.l, b.t, b.w, b.h)}">${boardHTML(b, stops, true, `<div class="tr-wall" data-long data-wall tabindex="-1" style="${at(b.x, b.y, b.pw, b.ph)}"><div class="tr-paper" data-paper style="width:${px(long())}">${paperHTML(L.roll)}</div></div>`)}</div></div>
      <article class="tr-card" data-card tabindex="-1" hidden></article>`;
    wire(); size = `${root.clientWidth}x${root.clientHeight}`;
    return L;
  };
  // ---- up close to 1 of them ----
  const card = (id: string) => {
    const el = $('[data-card]');
    if (!of(id)) return;
    const was = el.hidden, before = all.findIndex((x) => x.id === on); on = id;
    root.classList.add('is-close');
    cardOn(el, id, all, d, { go: card, hung: () => { all = d.queens(); }, was: was ? -1 : before, big: root.clientWidth >= 900 });
    mark(); lift();
    const b0 = button(id); if (b0) windTo(placeOf(b0), was ? 380 : 420);
  };
  const mark = () => { root.querySelectorAll('.tr-q.is-on').forEach((x) => x.classList.remove('is-on')); if (on) button(on)?.classList.add('is-on'); };
  /** The board goes up out of the way of the card, just far enough that you can still see who it's about */
  const lift = () => {
    const el = $('[data-card]'), who = on ? button(on) : null; let up = 0;
    if (who && root.clientWidth < 900) up = clamp(b.t + b.y + parseFloat(who.style.top) + parseFloat(who.style.height) + 16 - (root.clientHeight - el.offsetHeight - 8), 0, b.h);
    $('[data-room]').style.transform = up ? `translateY(${px(-up)})` : '';
  };
  const shut = (focus = true) => {
    const id = on, el = $('[data-card]'); on = ''; root.classList.remove('is-close'); mark(); lift(); el.hidden = true;
    if (focus) button(id)?.focus({ preventScroll: true });
  };
  // ---- hands on it ----
  let dragged = false;
  const press = () => root.querySelectorAll<HTMLElement>('[data-queen]').forEach((e) => {
    e.addEventListener('click', () => { if (!dragged) card(e.dataset.queen!); });
    e.addEventListener('focus', () => { if (e.matches(':focus-visible') && !on) windTo(placeOf(e), 260); });
  });
  const wire = () => {
    press();
    root.querySelectorAll<HTMLElement>('button[data-stop]').forEach((e) => e.addEventListener('click', () => {
      if (on) shut(false);
      const s = stops.find((x) => x.key === e.dataset.stop)!, x = wall().scrollLeft;
      // there already, and more than 1 of them reigns: on to the next
      const reign = r!.spots.filter((q) => q.q.now).map((q) => q.x * r!.f).sort((p, q) => q - p);
      windTo(s.key === 'now' && reign.length > 1 && Math.abs(hold(s.x) - x) < 4 ? reign.find((p) => Math.abs(hold(p) - x) > 4 && p < s.x) ?? s.x : s.x, 520);
    }));
    // a finger scrolls it as it would anything. The mouse drags it, and it runs on a bit when let go
    const w = wall(); let from: { x: number; l: number; id: number } | null = null, pace = 0, when = 0, lastX = 0;
    w.addEventListener('scroll', moved, { passive: true });
    w.addEventListener('pointerdown', (e) => { trip++; fast = false; dragged = false; if (e.pointerType === 'mouse' && e.button === 0) { from = { x: e.clientX, l: w.scrollLeft, id: e.pointerId }; pace = 0; when = e.timeStamp; lastX = e.clientX; } });
    w.addEventListener('wheel', (e) => { trip++; if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { w.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
    w.addEventListener('pointermove', (e) => {
      if (!from) return;
      if (!dragged && Math.abs(e.clientX - from.x) < 6) return;
      if (!dragged) { dragged = true; w.setPointerCapture?.(from.id); w.classList.add('is-drag'); }
      const dt = Math.max(1, e.timeStamp - when); pace = mix(pace, (lastX - e.clientX) / dt, 0.4); when = e.timeStamp; lastX = e.clientX;
      w.scrollLeft = from.l - (e.clientX - from.x);
    });
    const up = (e: PointerEvent) => {
      if (from && dragged && !d.still && e.timeStamp - when < 60 && Math.abs(pace) > 0.1) { const t = ++trip; let v = pace, x = w.scrollLeft, last = performance.now(); const go = (n: number) => { const dt = Math.min(40, Math.max(0, n - last)); last = n; if (t !== trip || Math.abs(v) < 0.02) return; x += v * dt; v *= Math.exp(-dt / 380); w.scrollLeft = x; requestAnimationFrame(go); }; requestAnimationFrame(go); }
      from = null; w.classList.remove('is-drag'); setTimeout(() => { dragged = false; }); // after the click that a drag ends in
    };
    w.addEventListener('pointerup', up); w.addEventListener('pointercancel', up);
    // off the card, anywhere there isn't somebody else
    $('[data-room]').addEventListener('click', (e) => { if (on && !dragged && !(e.target as Element).closest('button')) shut(); });
    // her card goes sideways to the next of them, too
    const c = $('[data-card]'); let sw: { x: number; y: number } | null = null;
    c.addEventListener('touchstart', (e) => { sw = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
    c.addEventListener('touchend', (e) => { const t = e.changedTouches[0]; if (!sw || !t) return; const dx = t.clientX - sw.x, dy = t.clientY - sw.y; sw = null; if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 2) step(dx < 0 ? 1 : -1); }, { passive: true });
  };
  const step = (way: number) => { const to = all[all.findIndex((q) => q.id === on) + way]; if (to) card(to.id); };
  for (const e of ['click', 'pointerdown', 'wheel'] as const) root.addEventListener(e, (x) => x.stopPropagation(), { passive: true });
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => {
    if (!root.clientWidth || !size || size === `${root.clientWidth}x${root.clientHeight}`) return;
    // whatever was in the middle stays there
    const was = on, k = (wall().scrollLeft + b.pw / 2) / (long() || 1); on = ''; root.classList.remove('is-close'); draw(); windTo(k * long()); if (was) card(was);
  }).observe(root);

  const redrawFar = () => { const x = far.box; if (x && x.isConnected && far.w) { far.sig = ''; paintFar(x, far.w, far.h); } };
  const paintFar = (box: HTMLElement, w: number, h: number) => {
    // as big as the screen it'll fill once you're up to it
    const page = root.closest<HTMLElement>('.hg'), vw = root.clientWidth || page?.clientWidth || window.innerWidth, vh = root.clientHeight || page?.clientHeight || window.innerHeight, L = lay(vw, vh), B = L.board, R = L.roll;
    const m = Math.min(B.wall.w / B.w, B.wall.h / B.h), z = m * Math.min(w / B.wall.w, h / B.wall.h), k = z * sharp(), total = R.W * R.f, x = left ?? clamp(L.start - B.pw / 2, 0, Math.max(0, total - B.pw)), now = JSON.stringify([L.queens, vw, vh, Math.round(x)]);
    Object.assign(far, { box, w, h });
    let el = box.querySelector<HTMLElement>('.tr-board');
    // only painted again if something's changed, or it's a good bit bigger or smaller
    if (!el || far.sig !== now || Math.abs(k / far.k - 1) > 0.08) {
      Object.assign(far, { sig: now, k, at: x }); box.setAttribute('aria-hidden', 'true');
      box.innerHTML = `<div class="tr-board is-far" style="width:${px(B.w)};height:${px(B.h)}">${boardHTML(B, L.list, false, `<div class="tr-window" style="${at(B.x, B.y, B.pw, B.ph)}"><canvas data-sheet></canvas></div>`)}</div>`;
      el = box.firstElementChild as HTMLElement;
      const c = el.querySelector<HTMLCanvasElement>('[data-sheet]')!, its = itemsOf(R, !!R.spots.length), more = Math.ceil(B.fat * 1.6);
      const go = () => {
        if (far.sig !== now || !c.isConnected) return;
        // a bit past each end too, for what goes round the rollers
        const g = context(c, B.pw + more * 2, B.ph, k, true); if (!g) return;
        c.style.left = px(-more); g.scale(R.f, R.f);
        const wait = paintRoll(g, R, its, (x - more) / R.f, (x + B.pw + more) / R.f);
        rollers(el!, B, x, total, k, true, (G, from, wide, X, y, W, H) => { const s = clamp((from - x + more) * k, 0, c.width - 1); G.drawImage(c, s, 0, Math.max(1, Math.min(wide * k, c.width - s)), c.height, X, y, W, H); });
        if (wait.length) void Promise.all(wait).then(go);
      };
      void loadHand().then(go); go(); tell(el, x, L.list, B);
    }
    el.style.transform = `translate(${px((w - B.w * z) / 2)},0) scale(${z.toFixed(5)})`;
  };

  return {
    open(who = '') {
      trip++; on = ''; root.classList.remove('is-close');
      const L = draw(); PICTURES.forEach((p) => void fetchPicture(p));
      const x = left ?? clamp(L.start - b.pw / 2, 0, Math.max(0, long() - b.pw));
      windTo(x + b.pw / 2);
      void loadHand().then(() => { if (r === L.roll) { strips.forEach((_, i) => late.add(i)); tend(); } });
      if (who && of(who)) card(who);
    },
    back() {
      if (on) { shut(); return true; }
      // the 1 in the shed's wound to where this is, so stepping back from it lines up
      if (r && wall()) { left = wall().scrollLeft; stepped = performance.now(); redrawFar(); }
      return false;
    },
    key(code) {
      const way = code === 'ArrowLeft' ? -1 : code === 'ArrowRight' ? 1 : 0, up = code === 'ArrowUp' ? -1 : code === 'ArrowDown' ? 1 : 0;
      if (on) { if (way) step(way); else if (up) $('[data-scroll]').scrollBy?.({ top: up * 90, behavior: d.still ? 'auto' : 'smooth' }); else return false; return true; }
      if (!way) return false;
      windTo(wall().scrollLeft + b.pw / 2 + way * b.pw * 0.7, 300);
      return true;
    },
    far(box) {
      const w = box.clientWidth, h = box.clientHeight;
      if (!w || !h) return;
      // it stays as you left it until you've been back out of the shed
      if (left !== null && performance.now() - stepped > 1500) left = null;
      paintFar(box, w, h);
    },
    // worked out and not measured, so it's right even while the page is still coming in
    spot() { const z = 1 / Math.min(b.wall.w / b.w, b.wall.h / b.h); let x = b.l + (b.w - b.wall.w * z) / 2, y = b.t; for (let e: HTMLElement | null = root; e; e = e.offsetParent as HTMLElement | null) { x += e.offsetLeft; y += e.offsetTop; } return new DOMRect(x, y, b.wall.w * z, b.wall.h * z); },
  };
}
