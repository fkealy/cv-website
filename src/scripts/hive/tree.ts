// The queens' roll: 1 long sheet of paper wound on 2 rollers, in a frame on the
// shed's wall. Drag it sideways and it winds off one and onto the other. On it,
// from the left, are the family tree, the pictures you've hung and the rosettes
// for the records, and it's as long as it needs to be. All of it fits the
// screen's height, so there's only ever 1 way to go, and the ribbons under it
// wind it to a place.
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
import { PICTURES, context, daysOf, drawPic, fetchPicture, itemsOf, medalOn, paintRoll, picture, portraitOn, sketch, type Item } from './roll-paint';
import { clamp, mix, planRoll, shown, type Pic, type Roll, type Win } from './roll-plan';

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
  let all: TreeQueen[] = [], wins: Win[] = [], b: Board = boardFor(390, 650), r: Roll | null = null, items: Item[] = [], stops: Stop[] = [];
  let on = '', size = '', trip = 0, seen: Set<string> | null = null;
  /** what's moving by itself for now, so it's left out of the paint */
  const loose = new Set<string>();
  /** where it was left when you last stepped back from it, for as long as you're in the shed */
  let left: number | null = null, stepped = 0;
  const far = { box: null as HTMLElement | null, sig: '', k: 1, w: 0, h: 0, at: 0 };
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const of = (id: string) => all.find((q) => q.id === id);
  const wall = () => $('[data-wall]');

  /** the whole of it, worked out for a screen this big */
  const lay = (vw: number, vh: number) => {
    const board = boardFor(vw, vh), queens = d.queens(), records = d.records(), roll = planRoll(queens, records, d.totals(), { w: board.pw, h: board.ph }, Math.min(vw, vh)), f = roll.f;
    // whoever reigns: the last of them to come, if there's more than 1
    const now = roll.spots.filter((s) => s.q.now).sort((a, z) => z.x - a.x)[0] ?? roll.spots[roll.spots.length - 1], first = roll.spots[0], mid = (key: string) => { const s = roll.stretches.find((o) => o.key === key); return s ? (s.x + shown(roll, s) / 2) * f : 0; };
    const list: Stop[] = [];
    if (now) {
      // a family that's more than a screen long has a ribbon for each end of it
      const far = (now.x - first.x) * f > board.pw * 0.9;
      if (far) list.push({ key: 'first', say: 'The first', x: first.x * f });
      list.push({ key: 'now', say: !far ? 'Queens' : now.q.now ? 'Reigning' : 'The last', x: now.x * f }, { key: 'pics', say: 'Pictures', x: mid('pics') });
      if (roll.wins.length) list.push({ key: 'wins', say: 'Rosettes', x: mid('wins') });
    }
    return { board, queens, records, roll, list, start: now ? now.x * f : 0 };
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
    const wait = paintRoll(g, r, items, (i * STRIP) / r.f, ((i + 1) * STRIP) / r.f, loose), mine = r;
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
  /** which ribbon you're at: the stretch in the middle of the window, and in a long family whichever end of it's nearer */
  const tell = (el: ParentNode, x: number, list: Stop[], board: Board, R: Roll) => {
    const mid = (x + board.pw / 2) / R.f, most = R.W * R.f - board.pw - x < 2 && x > 2, is = most ? R.stretches[R.stretches.length - 1] : [...R.stretches].reverse().find((s) => mid >= s.x), near = (s: Stop) => Math.abs(s.x - x - board.pw / 2);
    const here = is?.key === 'tree' ? list.filter((s) => s.key === 'first' || s.key === 'now').sort((p, q) => near(p) - near(q))[0] : list.find((s) => s.key === is?.key);
    el.querySelectorAll<HTMLElement>('[data-stop]').forEach((e) => { const is = e.dataset.stop === here?.key; e.classList.toggle('is-here', is); if (e.tagName === 'BUTTON') { if (is) e.setAttribute('aria-current', 'true'); else e.removeAttribute('aria-current'); } });
  };
  let due = 0;
  const moved = () => { if (!due) due = requestAnimationFrame(() => { due = 0; turn(); tend(); tell(root, wall().scrollLeft, stops, b, r!); }); };

  /** winds it so this place on the paper (px) is in the middle of what you can see of it */
  const windTo = (x: number, ms = 0, then = () => {}) => {
    const w = wall(), from = w.scrollLeft, to = clamp(x - spare(), 0, Math.max(0, long() - b.pw)), t = ++trip, gap = Math.abs(to - from);
    if (d.still || !ms || !w.clientWidth || gap < 2) { w.scrollLeft = to; tend(true, to); tell(root, to, stops, b, r!); then(); return; }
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
  /** what's on the paper, to be pressed and to be read out: everyone in the tree, then the pictures, then the records */
  const paperHTML = (R: Roll) => {
    const f = R.f, kind = (name: string) => `<p class="tr-aloud" data-kind="${name}">${name}</p>`; let was = '';
    const tree = R.spots.map((s) => { const root = s.mum ? '' : s.q.breed !== was ? kind((was = s.q.breed)) : ''; return `${root}<button type="button" class="tr-q${s.q.now ? ' is-now' : ''}" data-queen="${s.q.id}" aria-label="Queen ${s.q.n}${s.q.now ? ', reigning now' : ''}${s.mum ? `, daughter of Queen ${s.mum.q.n}` : ', the first of her family'}" style="${at((s.x - 46) * f, (s.y - 40) * f, 92 * f, 92 * f)}"></button>`; }).join('');
    const box = (p: { x: number; y: number }, w: number, h: number) => at(p.x * f, p.y * f, w * f, h * f);
    return `<div role="group" aria-label="The family tree">${tree || '<p class="tr-aloud">No queens yet. Start day 1.</p>'}</div>
      ${R.spots.length ? `<div role="group" aria-label="Pictures">${R.pics.map((p) => `<button type="button" class="tr-pic" data-pic="${p.q.id}" aria-label="Queen ${p.q.n}'s picture" style="${box(p, p.w, p.h)}"></button>`).join('') || '<p class="tr-aloud">Tap a queen to hang her picture here.</p>'}</div>` : ''}
      ${R.wins.length ? `<div role="group" aria-label="Rosettes">${R.wins.map((o) => `<button type="button" class="tr-win" data-win="${o.win.id}" aria-label="${o.win.name}: ${o.win.say}${o.q ? `, Queen ${o.q.n}` : ''}" style="${box(o, 166 * o.k, 176 * o.k)}"></button>`).join('')}${R.totals && `<p class="tr-aloud">${R.totals}</p>`}</div>` : ''}`;
  };
  /** works it all out again and puts it on the paper, without touching where it's wound to or the card */
  const fill = () => {
    const L = lay(root.clientWidth || 390, root.clientHeight || 650);
    ({ queens: all, records: wins, board: b, roll: r, list: stops } = L); items = itemsOf(L.roll);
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
  /** a picture's gone up or come down */
  const again = () => {
    const x = wall().scrollLeft; wipe(); fill();
    $('[data-paper]').style.width = px(long()); $('[data-paper]').innerHTML = paperHTML(r!); wall().scrollLeft = x; press(); tend(true, x);
  };

  // ---- up close to 1 of them ----
  const card = (id: string) => {
    const q = of(id), el = $('[data-card]');
    if (!q) return;
    const was = el.hidden, before = all.findIndex((x) => x.id === on), i = all.indexOf(q); on = id;
    const { moments, bees } = d.story(id), mum = of(q.mum ?? ''), girls = all.filter((x) => x.mum === id), n = daysOf(q), kin = (x: TreeQueen, say: string) => `<button type="button" class="tr-kin" data-kin="${x.id}"><canvas aria-hidden="true"></canvas><span><small>${say}</small>${x.n}</span></button>`;
    const bud = (gold = false) => `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M3 15c5-1 7-1 11-1" /><g style="fill:${gold ? '#eab43c' : q.flower.col}">${[0, 1, 2, 3, 4].map((k) => `<ellipse cx="17" cy="9.6" rx="3.4" ry="4.2" transform="rotate(${k * 72 + 8} 17 14)"/>`).join('')}</g><circle cx="17" cy="14" r="1.7"/></svg>`;
    const flower = `${q.flower.name[0].toUpperCase()}${q.flower.name.slice(1)}`, on1 = (x: TreeQueen | undefined, way: string) => (x ? `<button type="button" class="tr-on is-${way}" data-on="${x.id}" aria-label="${way === 'next' ? 'Next' : 'Back'}: Queen ${x.n}">${way === 'next' ? `<span>${x.n}</span>` : ''}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${way === 'next' ? 'M9 5l7 7-7 7' : 'M15 5l-7 7 7 7'}"/></svg>${way === 'next' ? '' : `<span>${x.n}</span>`}</button>` : '<span></span>');
    el.innerHTML = `<i class="tr-pin"></i><div class="tr-scroll" data-long data-scroll tabindex="0" aria-label="Queen ${q.n}">
      <div class="tr-who"><canvas data-study aria-hidden="true"></canvas><div><h3>Queen ${q.n}</h3><p class="tr-breed">${q.breed}${q.now ? ' <b>Reigns now</b>' : ''}</p></div></div>
      <p class="tr-known">${q.known}</p>${q.facts && !(q.now && q.facts === 'Reigning now.') ? `<p>${q.facts}</p>` : ''}
      <p class="tr-flower">${bud()}<span>${flower}${n > 1 && (q.days ?? 0) <= 40 ? `, 1 for each of her ${n} days` : ''}.</span></p>
      ${mum || girls.length ? `<div class="tr-kins">${mum ? kin(mum, 'Her mother') : ''}${girls.map((x) => kin(x, 'Her daughter')).join('')}</div>` : ''}
      ${moments.length || q.now ? `<ol class="tr-story">${moments.map((m) => `<li>${bud()}<b>Day ${m.day}</b> ${m.text}</li>`).join('')}${q.now ? `<li>${bud(true)}<b>Now</b> She reigns.</li>` : ''}</ol>` : ''}
      ${bees.length ? `<h4>Her bees, remembered</h4><ul class="tr-bees">${bees.map((x) => `<li><b>${x.n}</b> ${x.say}</li>`).join('')}</ul>` : ''}</div>
      <div class="tr-foot">${on1(all[i - 1], 'back')}<button type="button" class="tr-hang" data-hang>${q.hung ? 'Take picture down' : 'Hang her picture'}</button>${on1(all[i + 1], 'next')}</div>`;
    el.hidden = false; root.classList.add('is-close');
    const study = $<HTMLCanvasElement>('[data-study]'), big = root.clientWidth >= 900;
    if (big) portraitOn(study, q, 400, 176, 236); else portraitOn(study, q, 132, 92, 100);
    el.querySelectorAll<HTMLElement>('[data-kin]').forEach((k) => { medalOn(k.querySelector('canvas')!, of(k.dataset.kin!)!, 2); k.addEventListener('click', () => card(k.dataset.kin!)); });
    el.querySelectorAll<HTMLElement>('[data-on]').forEach((k) => k.addEventListener('click', () => { const next = k.classList.contains('is-next'); card(k.dataset.on!); $(`.tr-on.is-${next ? 'next' : 'back'}`)?.focus({ preventScroll: true }); }));
    $('[data-hang]').addEventListener('click', () => { const up = !of(id)!.hung; d.hang(id, up); if (up) hang(id); else { again(); mark(); $('[data-hang]').textContent = 'Hang her picture'; } });
    mark(); lift();
    const b0 = button(id); if (b0) windTo(placeOf(b0), was ? 380 : 420);
    if (!d.still && el.getBoundingClientRect().width) { const way = was ? 0 : Math.sign(i - before) || 1; el.animate(was ? [{ transform: big ? 'translateX(110%)' : 'translateY(105%)' }, { transform: 'none' }] : [{ transform: `translateX(${way * 26}px) rotate(${way * 0.8}deg)`, opacity: 0.3 }, { transform: 'none', opacity: 1 }], { duration: was ? 320 : 200, easing: 'cubic-bezier(.2,.7,.2,1)' }); }
    $('[data-scroll]').focus({ preventScroll: true });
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
  /** It goes up while you watch: off her card, along to the pictures, and onto its nail */
  const hang = (id: string) => {
    shut(false); if (!d.still) loose.add(`pic-${id}`); again();
    const b1 = root.querySelector<HTMLElement>(`[data-pic="${esc(id)}"]`), p = r!.pics.find((x) => x.q.id === id);
    if (!b1 || !p) { loose.clear(); return; }
    windTo(placeOf(b1), 520, () => {
      b1.focus({ preventScroll: true });
      if (d.still) return;
      const m = 14, c = document.createElement('canvas'), f = r!.f, w = p.w * f + m * 2, h = p.h * f + m * 3, g = context(c, w, h, sharp());
      const done = () => { c.remove(); loose.delete(`pic-${id}`); strips.forEach((_, i) => { if (i * STRIP < (p.x + p.w) * f + 30 && (i + 1) * STRIP > p.x * f - 30) paint(i); }); };
      if (!g) { done(); return; }
      c.className = 'tr-fly'; c.style.left = px(p.x * f - m); c.style.top = px(p.y * f - m); $('[data-paper]').append(c);
      const put = (face: HTMLCanvasElement | null) => { g.setTransform(sharp() * f, 0, 0, sharp() * f, sharp() * m, sharp() * m); g.clearRect(-m, -m, w * 2, h * 2); drawPic({ g, pic: () => face, img: picture }, { ...p, x: 0, y: 0 } as Pic); };
      put(null); if (p.q.face) void sketch(p.q.face, 512).then(put);
      const sway = [0, 6, -4.2, 2.6, -1.2, 0];
      void c.animate([{ transform: 'translateY(70px) scale(1.18)', opacity: 0 }, { transform: 'translateY(-9px) scale(1.04)', opacity: 1, offset: 0.24, easing: 'ease-in' }, ...sway.map((a, i) => ({ transform: `rotate(${a}deg)`, opacity: 1, offset: 0.32 + (0.68 * i) / 5, easing: 'ease-in-out' }))], { duration: 1700, easing: 'ease-out' }).finished.then(done, done);
    });
  };

  // ---- hands on it ----
  let dragged = false;
  const press = () => root.querySelectorAll<HTMLElement>('[data-queen], [data-pic], [data-win]').forEach((e) => {
    e.addEventListener('click', () => { if (!dragged) card(e.dataset.queen ?? e.dataset.pic ?? e.dataset.win!); });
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
    const was = on, k = (wall().scrollLeft + b.pw / 2) / (long() || 1); on = ''; root.classList.remove('is-close'); loose.clear(); draw(); windTo(k * long()); if (was) card(was);
  }).observe(root);

  /** whoever's new since you were last here pops out once you're in */
  const news = () => { const was = seen; seen = new Set(all.map((q) => q.id)); return d.still || !was || !wall().clientWidth ? [] : all.filter((q) => !was.has(q.id)); };
  const greet = (who: TreeQueen[]) => who.forEach((q, i) => {
    const s = r!.spots.find((x) => x.q.id === q.id)!, f = r!.f, c = document.createElement('canvas'); medalOn(c, q, sharp() * f);
    c.className = 'tr-fly'; c.style.cssText += `;left:${px((s.x - 44) * f)};top:${px((s.y - 41) * f)};width:${px(88 * f)};height:${px(74 * f)}`; $('[data-paper]').append(c);
    const done = () => { c.remove(); loose.delete(`her-${q.id}`); strips.forEach((_, n) => { if (n * STRIP < (s.x + 130) * f && (n + 1) * STRIP > (s.x - 130) * f) late.add(n); }); tend(); };
    void c.animate([{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1.08)', opacity: 1, offset: 0.7 }, { transform: 'scale(1)' }], { duration: 380, delay: 700 + i * Math.min(120, 900 / who.length), fill: 'backwards', easing: 'ease-out' }).finished.then(done, done);
  });

  const redrawFar = () => { const x = far.box; if (x && x.isConnected && far.w) { far.sig = ''; paintFar(x, far.w, far.h); } };
  const paintFar = (box: HTMLElement, w: number, h: number) => {
    // as big as the screen it'll fill once you're up to it
    const page = root.closest<HTMLElement>('.hg'), vw = root.clientWidth || page?.clientWidth || window.innerWidth, vh = root.clientHeight || page?.clientHeight || window.innerHeight, L = lay(vw, vh), B = L.board, R = L.roll;
    const m = Math.min(B.wall.w / B.w, B.wall.h / B.h), z = m * Math.min(w / B.wall.w, h / B.wall.h), k = z * sharp(), total = R.W * R.f, x = left ?? clamp(L.start - B.pw / 2, 0, Math.max(0, total - B.pw)), now = JSON.stringify([L.queens, L.records, R.totals, vw, vh, Math.round(x)]);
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
      void loadHand().then(go); go(); tell(el, x, L.list, B, R);
    }
    el.style.transform = `translate(${px((w - B.w * z) / 2)},0) scale(${z.toFixed(5)})`;
  };

  return {
    open(who = '') {
      trip++; on = ''; loose.clear(); root.classList.remove('is-close');
      const L = draw(); PICTURES.forEach((p) => void fetchPicture(p));
      const fresh = who ? [] : news(); fresh.forEach((q) => loose.add(`her-${q.id}`));
      const x = left ?? clamp(L.start - b.pw / 2, 0, Math.max(0, long() - b.pw));
      windTo(x + b.pw / 2);
      void loadHand().then(() => { if (r === L.roll) { strips.forEach((_, i) => late.add(i)); tend(); } });
      if (who && of(who)) { seen = new Set(all.map((q) => q.id)); card(who); } else greet(fresh);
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
