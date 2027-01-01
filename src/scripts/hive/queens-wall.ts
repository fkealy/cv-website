// The queens' pictures, framed and hung on the boards of the shed's wall, beside the
// family tree (tree.ts). Whoever reigns is always up, and so is anyone who holds a
// record, with its rosette pinned to her frame. The rest you hang yourself, from
// their cards. All of them fit the one stretch of wall, however many there are, so
// it's only ever to look at and to press. Where they go's in roll-plan.ts, and
// they're painted by roll-paint.ts, near or far.
import { loadHand } from './hand';
import type { Page, TreeDeps, TreeQueen } from './pages';
import { cardOn } from './queen-card';
import { context, drawPic, FRAMED, fetchPicture, paintWall, picture, sketch } from './roll-paint';
import { clamp, type Pic, planWall } from './roll-plan';

/** how big the stretch of wall is drawn: 390 across. A tall screen has a taller one (HANG in shed.ts) */
const sizeFor = (vw: number, vh: number) => (vh > vw ? { w: 390, h: 513 } : { w: 390, h: 503 });
const px = (n: number) => `${n.toFixed(1)}px`, sharp = () => Math.min(2, window.devicePixelRatio || 1);

export function createQueensWall(root: HTMLElement, d: TreeDeps): Page {
  let all: TreeQueen[] = [], pics: Pic[] = [], size = { w: 390, h: 513 }, z = 1, l = 0, t = 0, on = '', seen: Set<string> | null = null, last = 0;
  const loose = new Set<string>(), $ = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  /** what's up, for a screen this big */
  const plan = (vw: number, vh: number) => {
    const wall = sizeFor(vw, vh), queens = d.queens(), totals = d.totals(), say = /[1-9]/.test(totals) ? totals : '', foot = say ? 66 : 0;
    return { wall, queens, pics: planWall(queens, d.records(), wall.w, wall.h - foot), note: say ? { say, x: wall.w / 2, y: wall.h - 58, w: 340 } : null };
  };
  const place = () => {
    const w = root.clientWidth || 390, h = root.clientHeight || 650, wide = w > h, top = wide ? 14 : 66;
    size = sizeFor(w, h); z = Math.min((w - 12) / size.w, (h - top - 12) / size.h); l = (w - size.w * z) / 2; t = top + (h - top - 12 - size.h * z) / 2;
  };
  const paint = () => {
    const c = root.querySelector<HTMLCanvasElement>('[data-hung]'), P = plan(root.clientWidth || 390, root.clientHeight || 650);
    if (!c) return;
    const g = context(c, size.w * z, size.h * z, sharp()), mine = ++last;
    if (!g) return;
    g.scale(z, z);
    const wait = paintWall(g, pics, P.note, loose);
    if (wait.length) void Promise.all(wait).then(() => { if (mine === last && c.isConnected) paint(); });
  };
  const button = (id: string) => root.querySelector<HTMLElement>(`[data-pic="${id.replace(/["\\]/g, '\\$&')}"]`);
  const draw = () => {
    place();
    const P = plan(root.clientWidth || 390, root.clientHeight || 650); all = P.queens; pics = P.pics;
    const bw = size.w * z * 1.14;
    root.innerHTML = `<div class="tr-room" data-room style="--bw:${px(bw)};--bx:${px(l - (bw - size.w * z) / 2)};--by:${px(t)}"><div class="qw-wall" style="left:${px(l)};top:${px(t)};width:${px(size.w * z)};height:${px(size.h * z)}"><canvas data-hung aria-hidden="true"></canvas>
      ${pics.map((p) => `<button type="button" data-pic="${p.q.id}" aria-label="Queen ${p.q.n}${p.q.now ? ', reigning now' : ''}. ${p.q.known}" style="left:${px(p.x * z)};top:${px(p.y * z)};width:${px(p.w * z)};height:${px(p.h * z)}"></button>`).join('') || '<p class="tr-aloud">No queens yet. Start day 1.</p>'}${P.note ? `<p class="tr-aloud">${P.note.say}</p>` : ''}</div></div>
      <article class="tr-card" data-card tabindex="-1" hidden></article>`;
    $('[data-room]').addEventListener('click', (e) => { const b = (e.target as Element).closest<HTMLElement>('[data-pic]'); if (b) card(b.dataset.pic!); else if (on) shut(); });
    paint();
  };
  const lift = () => {
    const el = $('[data-card]'), b = on ? button(on) : null;
    // on a phone the card covers the bottom, so the wall goes up till you can see whose it is
    const y = b ? t + b.offsetTop : 0, up = b && root.clientWidth < 900 ? clamp(y + b.offsetHeight + 12 - (root.clientHeight - el.offsetHeight - 8), 0, Math.max(0, y - 6)) : 0;
    $('[data-room]').style.transform = up ? `translateY(${px(-up)})` : '';
    root.querySelectorAll('[data-pic].is-on').forEach((x) => x.classList.remove('is-on')); b?.classList.add('is-on');
  };
  const card = (id: string) => {
    const el = $('[data-card]'), up = pics.map((p) => p.q);
    if (!all.some((q) => q.id === id)) return;
    const was = el.hidden ? -1 : up.findIndex((q) => q.id === on); on = id; root.classList.add('is-close');
    cardOn(el, id, all, d, { go: card, was: el.hidden ? -1 : Math.max(0, was), big: root.clientWidth >= 900, hung }, up);
    lift();
  };
  const shut = () => { const id = on; on = ''; root.classList.remove('is-close'); $('[data-card]').hidden = true; lift(); button(id)?.focus({ preventScroll: true }); };
  /** up it goes while you watch, and the others shuffle round for it */
  const hung = (id: string, up: boolean) => {
    const had = pics.some((p) => p.q.id === id), still = plan(root.clientWidth || 390, root.clientHeight || 650).pics.some((p) => p.q.id === id);
    if (had === still) return;
    on = ''; root.classList.remove('is-close');
    if (up && !d.still) loose.add(id);
    draw(); button(id)?.focus({ preventScroll: true });
    if (up && !d.still) swing(id);
  };
  /** her picture, onto its nail. It has to be in `loose` already */
  const swing = (id: string, delay = 0) => {
    const p = pics.find((x) => x.q.id === id), c = document.createElement('canvas'), m = 14;
    const done = () => { c.remove(); loose.delete(id); paint(); };
    if (!p) { loose.delete(id); return; }
    const w = p.w * z + m * 2, h = p.h * z + m * 3, g = context(c, w, h, sharp());
    if (!g) { done(); return; }
    c.className = 'tr-fly'; c.style.left = px(p.x * z - m); c.style.top = px(p.y * z - m); $('.qw-wall').append(c);
    const put = (face: HTMLCanvasElement | null) => { g.setTransform(sharp() * z, 0, 0, sharp() * z, sharp() * m, sharp() * m); g.clearRect(-m, -m, w * 2, h * 2); drawPic({ g, pic: () => face, img: picture }, { ...p, x: 0, y: 0 }); };
    put(null); if (p.q.face) void sketch(p.q.face, 512).then(put);
    const sway = [0, 6, -4.2, 2.6, -1.2, 0];
    void c.animate([{ transform: 'translateY(70px) scale(1.18)', opacity: 0 }, { transform: 'translateY(-9px) scale(1.04)', opacity: 1, offset: 0.24, easing: 'ease-in' }, ...sway.map((a, i) => ({ transform: `rotate(${a}deg)`, opacity: 1, offset: 0.32 + (0.68 * i) / 5, easing: 'ease-in-out' }))], { duration: 1700, delay, fill: 'backwards', easing: 'ease-out' }).finished.then(done, done);
  };
  const step = (way: number) => { const to = pics[pics.findIndex((p) => p.q.id === on) + way]; if (to) card(to.q.id); };
  for (const e of ['click', 'pointerdown', 'wheel'] as const) root.addEventListener(e, (x) => x.stopPropagation(), { passive: true });
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => { const now = `${root.clientWidth}x${root.clientHeight}`; if (!root.clientWidth || !root.firstChild || now === was) return; was = now; const who = on; on = ''; loose.clear(); draw(); if (who) card(who); }).observe(root);
  let was = '';

  const far = { sig: '' };
  return {
    open(who = '') {
      on = ''; loose.clear(); root.classList.remove('is-close'); was = `${root.clientWidth}x${root.clientHeight}`;
      FRAMED.forEach((p) => void fetchPicture(p));
      // whoever's come since you were last here goes up while you watch
      const up = d.queens(), before = seen; seen = new Set(up.map((q) => q.id));
      const fresh = d.still || !before || who || !root.clientWidth ? [] : up.filter((q) => q.now && !before.has(q.id)).map((q) => q.id);
      fresh.forEach((id) => loose.add(id));
      draw(); void loadHand().then(paint); fresh.forEach((id, i) => swing(id, 700 + i * 250));
      if (who) card(who);
    },
    back() { if (on) { shut(); return true; } far.sig = ''; return false; },
    key(code) {
      const way = code === 'ArrowLeft' ? -1 : code === 'ArrowRight' ? 1 : 0, up = code === 'ArrowUp' ? -1 : code === 'ArrowDown' ? 1 : 0;
      if (!on) return false;
      if (way) step(way); else if (up) $('[data-scroll]').scrollBy?.({ top: up * 90, behavior: d.still ? 'auto' : 'smooth' }); else return false;
      return true;
    },
    far(box) {
      const w = box.clientWidth, h = box.clientHeight, page = root.closest<HTMLElement>('.hg');
      if (!w || !h) return;
      const P = plan(page?.clientWidth || innerWidth, page?.clientHeight || innerHeight), k = Math.min(w / P.wall.w, h / P.wall.h), sig = JSON.stringify([P.queens, P.pics.map((p) => p.rose), P.note, w, h]);
      if (sig === far.sig && box.firstChild) return;
      far.sig = sig; box.setAttribute('aria-hidden', 'true');
      const c = (box.querySelector('canvas') ?? box.appendChild(document.createElement('canvas'))) as HTMLCanvasElement;
      const go = () => {
        if (far.sig !== sig || !c.isConnected) return;
        const g = context(c, P.wall.w * k, P.wall.h * k, sharp(), true); if (!g) return;
        c.style.position = 'absolute'; c.style.left = px((w - P.wall.w * k) / 2); c.style.top = '0'; g.scale(k, k);
        const wait = paintWall(g, P.pics, P.note); if (wait.length) void Promise.all(wait).then(go);
      };
      void loadHand().then(go); go();
    },
    spot() { place(); let x = l, y = t; for (let e: HTMLElement | null = root; e; e = e.offsetParent as HTMLElement | null) { x += e.offsetLeft; y += e.offsetTop; } return new DOMRect(x, y, size.w * z, size.h * z); },
  };
}
