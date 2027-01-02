// The field guide: the notebook on the shed's bench, open in front of you. Each part's a
// page of pictures (4 parts, the tabs), then everything has a page of its own. What's true
// in real life and what it's worth in the game never share a page: a flower's facts are on 3
// pages, 1 for each level (what it is, when and where, pollen and honey), and the game's on a
// card tucked in after them (At your hive). Its picture starts as pencil and is coloured in as
// you learn it. Nothing in here counts up or waits to be read.
// On a phone you swipe across a flower's pages and the arrows go on to the next flower. On a
// wide screen it lies open at 2 (.nb-l and .nb-r) with all of them on it.
// The paper and bench are pictures (public/assets/hive/notebook, made by models/notebook/make.ts),
// the writing's a font (Keeper), and the bars, months and dabs are drawn here, the same every time.
import type { NoteDeps, NoteEntry, NotePage, Page } from './pages';
import { coloured } from './paintings';

const PARTS = [['flower', 'Flowers', 'Flowers'], ['foe', 'Enemies', 'Enemies'], ['bee', 'The colony', 'Colony'], ['dusk', 'Evening visitors', 'Evening']] as const;
export const LEVELS = ['What it is', 'When and where', 'Pollen and honey'], HIVE = 4;
const END = 'credits'; // the last page
const TURN = 420;

const rng = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const seedOf = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7);
type P = [number, number];
const path = (p: P[]) => `M${p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`;
/** a line that wavers, from a to b */
const line = (R: () => number, [x0, y0]: P, [x1, y1]: P, wob = 0.7): P[] => {
  const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 7)), f = R() * 9, h = R() * 9;
  return Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n + wob * Math.sin(i * 0.9 + f), y0 + ((y1 - y0) * i) / n + wob * Math.sin(i * 0.7 + h)]);
};
/** a bar: a box in ink, washed in as far as k with a darker wet edge */
const bar = (k: number, col: string, key: string) => {
  const R = rng(seedOf(key)), W = 200, H = 14, x = 3 + (W - 6) * k;
  const box = [...line(R, [2, 2], [W - 1, 2.6]), ...line(R, [W - 2, 1], [W - 2.4, H]), ...line(R, [W, H - 1], [1, H - 1.6]), ...line(R, [2.4, H], [2, 1])];
  const wash = [...line(R, [3, 3.4], [x, 3], 0.9), ...line(R, [x + 1.5, 4], [x - 0.5, H - 3], 1), ...line(R, [x, H - 2.6], [3, H - 3], 0.9)];
  return `<svg class="nb-bar" viewBox="0 0 ${W + 2} ${H + 1}" preserveAspectRatio="none" aria-hidden="true">${k > 0.01 ? `<path class="nb-wash" d="${path(wash)}Z" fill="${col}"/><path d="${path(line(R, [x, 4], [x, H - 3], 0.8))}" stroke="${col}" class="nb-wet"/>` : ''}<path class="nb-ink" d="${path(box)}"/></svg>`;
};
/** the year, a stem for each month: nothing but a tick, a bud, or in flower */
const year = (months: string, col: string, key: string) => {
  const R = rng(seedOf(key) + 5), W = 300, step = W / 12, y0 = 47;
  let out = `<path class="nb-ink" d="${path(line(R, [1, y0], [W - 1, y0], 0.6))}"/>`;
  [...months].forEach((m, i) => {
    const x = step * (i + 0.5) + (R() - 0.5) * 3, h = m === '2' ? 28 + R() * 4 : m === '1' ? 15 + R() * 3 : 0, y = y0 - h;
    if (!h) out += `<path class="nb-ink" d="M${x} ${y0 - 2.5}v5"/>`;
    else {
      out += `<path class="nb-ink" d="${path(line(R, [x, y0], [x + (R() - 0.5) * 3, y + 3], 0.6))}"/><path d="M${x} ${y0 - h * 0.35}q5 -5 8 -4q-1 5 -8 5" fill="#7f9a44" class="nb-wash"/>`;
      const n = m === '2' ? 6 : 3, r = m === '2' ? 7.4 : 3.4, t0 = R() * 3;
      for (let k = 0; k < n; k++) { const t = t0 + (k / n) * 6.283; out += `<ellipse cx="${(x + Math.cos(t) * r).toFixed(1)}" cy="${(y + Math.sin(t) * r).toFixed(1)}" rx="${(r * 0.72).toFixed(1)}" ry="${(r * 0.55).toFixed(1)}" transform="rotate(${Math.round((t * 180) / Math.PI)} ${(x + Math.cos(t) * r).toFixed(1)} ${(y + Math.sin(t) * r).toFixed(1)})" fill="${col}" class="nb-petal"/>`; }
      if (m === '2') out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.2" fill="#d99a1e" class="nb-ink-thin"/>`;
    }
    out += `<text x="${(step * (i + 0.5)).toFixed(1)}" y="66">${'JFMAMJJASOND'[i]}</text>`;
  });
  return `<svg class="nb-year" viewBox="0 ${months.includes('2') ? 4 : 22} ${W} ${months.includes('2') ? 66 : 48}" aria-hidden="true">${out}</svg>`;
};
/** a dab of 1 colour, tried out on the page */
const dab = (col: string, key: string) => {
  const R = rng(seedOf(key) + 9), q = (k: number) => Array.from({ length: 30 }, (_, i): P => { const t = (i / 30) * 6.283, f = 1 + 0.1 * Math.sin(t * 2 + k) + 0.07 * Math.sin(t * 5 + k * 3) + (R() - 0.5) * 0.04; return [26 + Math.cos(t) * 21 * f, 17 + Math.sin(t) * 12 * f]; });
  return `<svg class="nb-dab" viewBox="0 0 52 34" aria-hidden="true"><path d="${path(q(1))}Z" fill="${col}"/><path d="${path(q(2))}Z" fill="${col}" opacity="0.45"/></svg>`;
};
const cell = (n: number, on: boolean) => `<span class="nb-cell${on ? ' is-on' : ''}"><svg viewBox="0 0 20 22" aria-hidden="true"><path d="M10 1.5l8 4.700v9.600l-8 4.700-8-4.700V6.200z"/></svg><b>${n}</b></span>`;
const HUT = '<svg class="nb-hut" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500 12 4l8 5.500M5.500 10h13v4.500h-13zM5.500 14.500h13V19h-13zM10 19v-1.800h4V19M7 19v2M17 19v2"/></svg>';
// what each bar's washed in. Never the flower's own colour: half of them are white or yellow, and that's nothing on cream
const BARS: Record<string, string> = { Nectar: '#dd8f12', Pollen: '#7d9638', Drinking: '#5682a6' };

export function createNotebook(root: HTMLElement, d: NoteDeps): Page {
  const wide = matchMedia('(min-width: 1000px)');
  /** what's open ('' is a page of pictures, and part says which), and what it was opened at, which Back leaves from */
  let on = '', start = '', part = 'flower', leaf = 1, sheet: HTMLElement | null = null, timer = 0, turned = 0;
  /** what had colour put on it since the book was last open */
  let fresh = new Set<string>();
  const arrow = (by: number, d: string, say: string) => `<button type="button" class="nb-turn is-${by < 0 ? 'l' : 'r'}" data-nb-turn="${by}" aria-label="${say}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg></button>`;
  root.innerHTML = `<div class="nb-book">
    <nav class="nb-tabs" aria-label="Parts of the guide">${PARTS.map(([k, name, tab], i) => `<button type="button" class="is-${k}" data-nb-part="${k}" aria-label="${name}" style="--n:${i}"><i></i><span>${tab}</span></button>`).join('')}</nav>
    <div class="nb-cover"></div><div class="nb-leaves"></div><i class="nb-ribbon"></i>
    <div class="nb-foot">${arrow(-1, 'M20 12.4C15 11.6 9 12.6 4 12M10 5.6C8 8 6.4 10 3.8 12c2.4 1.6 4.6 3.8 6 6.3', 'Before')}<div class="nb-pick" role="group" aria-label="Its pages"></div>${arrow(1, 'M4 12.4C9 11.6 15 12.6 20 12M14 5.6C16 8 17.6 10 20.2 12c-2.4 1.6-4.6 3.8-6 6.3', 'Next')}</div>
    <svg class="nb-defs" aria-hidden="true"><filter id="nb-paint" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="9"/></filter></svg>
  </div>`;
  const $ = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const book = $('.nb-book'), leaves = $('.nb-leaves'), foot = $('.nb-foot'), pick = $('.nb-pick');
  const [prevB, nextB] = [...root.querySelectorAll<HTMLButtonElement>('[data-nb-turn]')];

  /** everything that can be turned to from here: the other things you've found, or the other parts */
  const order = (es: NoteEntry[]) => es.filter((e) => e.found).map((e) => e.key);
  const walls = PARTS.map(([k]) => k as string);

  const wall = (es: NoteEntry[], kind: string) => {
    const its = es.filter((e) => e.kind === kind);
    return `<section data-nb-sect="${kind}"><h3>${PARTS.find(([k]) => k === kind)![1]}</h3><ul class="nb-wall${its.length > 9 ? ' is-many' : ''}">${its.map((e) => e.found
      ? `<li><button type="button" data-g="${e.key}"${fresh.has(e.key) ? ' class="is-fresh"' : ''}>${coloured(e.key, e.painted)}<b><span>${e.name}</span></b></button></li>`
      : `<li class="nb-blank"><i></i><b>${e.hint}</b></li>`).join('')}</ul></section>`;
  };
  const credit = `<button type="button" class="nb-credit" data-nb-open="${END}">Credits</button>`;
  const pictures = (es: NoteEntry[]) => wide.matches
    ? `<div class="nb-l">${wall(es, 'flower')}</div><div class="nb-r">${walls.slice(1).map((k) => wall(es, k)).join('')}${credit}</div>`
    : `${wall(es, part)}${part === 'dusk' ? credit : ''}`;

  const words = (...t: string[]) => t.filter(Boolean).map((x) => `<p class="nb-say">${x}</p>`).join('');
  const thing = (p: NotePage) => {
    const f = p.flower, lv = f?.level ?? 0, head = `<header class="nb-head"><h4>${p.name}</h4>${p.latin ? `<p>${p.latin}</p>` : ''}</header>`;
    const pic = `<figure class="nb-plate">${coloured(p.key, p.painted, p.name)}</figure>`;
    const hive = `<section class="nb-leaf is-hive" data-leaf="${HIVE}"><h5>${HUT}At your hive</h5>${words(p.tip)}${f ? `<dl class="nb-bars">${f.bars.map((b) => `<div><dt>${b.name}</dt><dd>${bar(b.k, BARS[b.name] ?? '#dd8f12', p.key + b.name)}<span>${b.say}</span></dd></div>`).join('')}</dl><p>Grows in: ${f.where}.</p>${f.pure ? `<p>${f.pure}</p>` : ''}<p>${f.bonus}</p>` : ''}</section>`;
    if (!f) {
      const it = `<section class="nb-leaf is-1" data-leaf="1">${wide.matches ? '' : pic}${words(...p.facts)}</section>`;
      return wide.matches ? `<div class="nb-l is-plate">${head}${pic}</div><div class="nb-r">${it}${hive}</div>` : `${head}<div class="nb-one">${it}${hive}</div>`;
    }
    const page = (n: number, body: () => string, gap: string) => `<section class="nb-leaf is-${n}${n > lv ? ' is-shut' : ''}" data-leaf="${n}"><h5>${cell(n, n <= lv)}${LEVELS[n - 1]}</h5>${n > lv ? `<div class="nb-gap">${gap}</div>${words(`Nothing here yet. ${f.need[n - 2]}`)}` : body()}</section>`;
    const dabs = () => `<div class="nb-dabs"><p>${dab(f.pollen, `${p.key}p`)}Its pollen</p>${f.honey ? `<p>${dab(f.honey, `${p.key}h`)}Its honey</p>` : ''}</div>`;
    const [a, b, c] = [
      page(1, () => pic + words(p.facts[0]), ''),
      page(2, () => `${words(`In flower: ${f.when.replace(/^All/, 'all')}.`)}${year(f.months, p.col, p.key)}${f.map ? `<figure class="nb-map">${f.map.svg}<figcaption><span class="nb-key">${f.map.native ? '<i class="is-native"></i>Native' : ''}${f.map.taken ? '<i class="is-taken"></i>Taken by people' : ''}</span>${f.map.from}</figcaption></figure>` : ''}${words(p.facts[1])}`, '<i>when it flowers</i><i class="is-big">where in the world it grows</i>'),
      page(3, () => `${wide.matches ? '' : pic}${dabs()}${words(f.honeySay && `The honey: ${f.honeySay[0].toLowerCase()}${f.honeySay.slice(1)}`, p.facts[2])}`, '<i class="is-big">the last of the colour</i><i>its pollen and honey</i>')];
    return wide.matches ? `<div class="nb-l">${head}${a}${hive}</div><div class="nb-r">${b}${c}</div>` : `${head}<div class="nb-pages">${a}${b}${c}${hive}</div>`;
  };
  /** which of its pages you're on */
  const drawPick = () => pick.querySelectorAll<HTMLElement>('[data-nb-leaf]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.nbLeaf! === leaf)));

  /** put a page down. dir: which way it's turned to, 0 for none */
  const show = (key: string, dir = 0) => {
    settle();
    const old = sheet, es = d.entries(), e = es.find((x) => x.key === key);
    on = key;
    if (e) part = e.kind;
    const el = document.createElement('article');
    el.className = `nb-sheet ${key === END ? 'is-end' : key ? 'is-thing' : 'is-wall'}`;
    el.tabIndex = -1;
    sheet = el;
    leaves.append(el);
    let level = 0;
    if (e) {
      const p = d.read(key);
      el.dataset.gread = key;
      el.innerHTML = thing(p);
      level = p.flower?.level ?? 0;
    } else el.innerHTML = key ? `<div class="nb-l"><h3>Credits</h3></div><div class="nb-r">${d.credits()}</div>` : pictures(es);
    for (const x of [el, ...el.querySelectorAll<HTMLElement>('.nb-l, .nb-r, .nb-leaf, .nb-one')]) x.dataset.long = '';
    // the credits are 2 lots: the words on the left, the photos on the right
    if (key === END) el.querySelector('.nb-l')!.append(...[...el.querySelectorAll('.nb-r > p')]);
    root.classList.toggle('is-reading', !!e);
    tabs();
    const o = order(es), at = o.indexOf(key), name = (k?: string) => es.find((x) => x.key === k)?.name ?? '';
    foot.hidden = !e;
    prevB.disabled = at <= 0;
    nextB.disabled = at === o.length - 1;
    prevB.setAttribute('aria-label', `Before: ${name(o[at - 1])}`);
    nextB.setAttribute('aria-label', `Next: ${name(o[at + 1])}`);
    // it opens at whatever's new on it
    leaf = level && fresh.has(key) ? level : 1;
    fresh.delete(key);
    const ps = el.querySelector<HTMLElement>('.nb-pages');
    pick.innerHTML = ps ? [...LEVELS, 'At your hive'].map((t, i) => `<button type="button" data-nb-leaf="${i + 1}" aria-label="${i + 1 === HIVE ? t : `Page ${i + 1}: ${t}${i + 1 > level ? ', not filled in yet' : ''}`}">${i + 1 === HIVE ? HUT : cell(i + 1, i < level)}</button>`).join('') : '';
    drawPick();
    if (ps) {
      if (leaf > 1) ps.scrollLeft = (leaf - 1) * ps.clientWidth;
      ps.addEventListener('scroll', () => { const n = Math.round(ps.scrollLeft / (ps.clientWidth || 1)) + 1; if (n !== leaf) { leaf = n; drawPick(); } }, { passive: true });
    }
    if (old) {
      delete old.dataset.gread;
      old.inert = true;
      if (!dir || d.still) old.remove();
      else {
        book.classList.add('is-turning', dir > 0 ? 'is-on' : 'is-back');
        old.classList.add('is-old');
        turned = Date.now();
        timer = window.setTimeout(settle, TURN + 40);
      }
    }
    return el;
  };
  /** the page that was being turned is over */
  const settle = () => {
    clearTimeout(timer);
    leaves.querySelectorAll('.is-old').forEach((x) => x.remove());
    book.classList.remove('is-turning', 'is-on', 'is-back');
  };
  const busy = () => book.classList.contains('is-turning') && Date.now() - turned < TURN / 2;
  const tabs = () => root.querySelectorAll<HTMLElement>('[data-nb-part]').forEach((b) => b.classList.toggle('is-here', b.dataset.nbPart === part));

  const go = (key: string) => {
    if (busy() || key === on) return;
    const o = order(d.entries());
    show(key, on && key !== END && o.indexOf(key) < o.indexOf(on) ? -1 : 1).focus?.({ preventScroll: true });
  };
  const turn = (by: number) => {
    if (busy() || on === END) return false;
    if (!on) { // the next part along
      const to = walls[walls.indexOf(part) + by];
      if (!to || wide.matches) return false;
      toPart(to);
      return true;
    }
    const o = order(d.entries()), to = o[o.indexOf(on) + by];
    if (!to) return false;
    const held = document.activeElement?.closest?.<HTMLButtonElement>('[data-nb-turn]');
    const el = show(to, by);
    if (!held || held.disabled) el.focus?.({ preventScroll: true });
    return true;
  };
  /** back to the pictures, at the part it's in */
  const toWall = () => {
    const from = on;
    start = '';
    if (from === END) part = 'dusk';
    const b = show('', -1).querySelector<HTMLElement>(from === END ? `[data-nb-open="${END}"]` : `[data-g="${from}"]`);
    b?.scrollIntoView?.({ block: 'nearest' });
    b?.focus?.({ preventScroll: true });
  };
  /** a tab: its page of pictures */
  const toPart = (kind: string) => {
    if (busy() || (!on && kind === part && !wide.matches)) return;
    const by = walls.indexOf(kind) < walls.indexOf(part) || (!!on && kind === part) ? -1 : 1, turns = !!on || !wide.matches;
    part = kind;
    start = '';
    const el = turns ? show('', by) : sheet!;
    tabs();
    const s = el.querySelector<HTMLElement>(`[data-nb-sect="${kind}"]`)!;
    el.querySelectorAll('.is-here').forEach((x) => x.classList.remove('is-here'));
    if (wide.matches) { s.classList.add('is-here'); s.scrollIntoView?.({ block: 'nearest' }); }
    s.querySelector<HTMLElement>('button')?.focus?.({ preventScroll: true });
  };
  const toLeaf = (n: number) => { const ps = sheet?.querySelector<HTMLElement>('.nb-pages'); ps?.scrollTo?.({ left: (n - 1) * ps.clientWidth, behavior: d.still ? 'auto' : 'smooth' }); };
  wide.addEventListener?.('change', () => { if (sheet?.isConnected) show(on); });

  // ---- hands ----
  let swiped = false;
  root.addEventListener('click', (e) => {
    e.stopPropagation();
    if (swiped) { swiped = false; e.preventDefault(); return; }
    const t = e.target as HTMLElement, b = t.closest<HTMLElement>('button, a');
    if (!b) { // the edge of the page turns it too
      const r = leaves.getBoundingClientRect();
      if (r.width && e.clientY > r.top && e.clientX > r.right - 26 && e.clientX < r.right + 12) turn(1);
      else if (r.width && e.clientY > r.top && e.clientX < r.left + 26 && e.clientX > r.left - 12) turn(-1);
      return;
    }
    const k = b.dataset;
    if (k.g ?? k.nbOpen) go((k.g ?? k.nbOpen)!);
    else if (k.nbTurn) turn(+k.nbTurn);
    else if (k.nbPart) toPart(k.nbPart);
    else if (k.nbLeaf) toLeaf(+k.nbLeaf);
  });
  // a swipe lifts the page as it goes, and lets it fall if you think better of it
  let down: { id: number; x: number; y: number; t: number; dx: number; on: boolean } | null = null;
  const drop = () => { down = null; book.classList.remove('is-lifting'); if (!book.classList.contains('is-turning')) sheet?.style.removeProperty('--lift'); };
  leaves.addEventListener('pointerdown', (e) => { swiped = false; if (e.isPrimary && !e.button && !(e.target as Element).closest('.nb-pages')) down = { id: e.pointerId, x: e.clientX, y: e.clientY, t: Date.now(), dx: 0, on: false }; });
  root.addEventListener('pointermove', (e) => {
    if (!down || e.pointerId !== down.id) return;
    const dx = (down.dx = e.clientX - down.x), dy = e.clientY - down.y;
    if (!down.on && Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) return drop();
    if (Math.abs(dx) > 12) down.on = true;
    if (down.on && !d.still && dx < 0 && (on ? on !== END && !nextB.disabled : !wide.matches && part !== 'dusk')) { book.classList.add('is-lifting'); sheet?.style.setProperty('--lift', `${Math.max(-32, (dx / (leaves.clientWidth || 1)) * 60).toFixed(1)}deg`); }
  });
  root.addEventListener('pointerup', (e) => {
    if (!down || e.pointerId !== down.id) return;
    const { dx, on: moved, t } = down;
    if (moved) { swiped = true; setTimeout(() => (swiped = false), 60); }
    if (moved && (Math.abs(dx) > 70 || (Math.abs(dx) > 30 && Date.now() - t < 350))) turn(dx < 0 ? 1 : -1);
    drop();
  });
  root.addEventListener('pointercancel', drop);
  root.addEventListener('dragstart', (e) => e.preventDefault());

  return {
    open: (at = '') => {
      settle();
      sheet?.remove();
      sheet = null;
      const es = d.entries(), e = at && es.find((x) => x.key === at);
      fresh = new Set(es.filter((x) => x.fresh).map((x) => x.key));
      start = e && e.found ? at : '';
      if (!start) part = 'flower';
      show(start);
      d.seen();
    },
    back: () => {
      if (!on || on === start) return false;
      toWall();
      return true;
    },
    key: (code) => {
      if (code === 'ArrowRight' || code === 'ArrowLeft') { turn(code === 'ArrowRight' ? 1 : -1); return true; }
      if (code !== 'ArrowDown' && code !== 'ArrowUp') return false;
      const by = code === 'ArrowDown' ? 90 : -90;
      for (const x of [sheet, ...(sheet?.querySelectorAll<HTMLElement>('.nb-l, .nb-r, .nb-leaf, .nb-one') ?? [])]) x?.scrollBy?.({ top: by });
      return true;
    },
  };
}
