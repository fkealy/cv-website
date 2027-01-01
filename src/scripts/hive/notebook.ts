// The field guide: the notebook on the shed's bench, open in front of you. The
// contents come first, then a page for each thing, and you turn the pages. On a
// wide screen it lies open at 2 (.nb-l and .nb-r), and on a phone it's the same
// 2 halves on 1 page, one above the other. The handwriting, paper, bench and
// little drawings are pictures (public/assets/hive/notebook, made by models/notebook/make.ts). The bars, the
// months and the dabs of colour are drawn here, the same way every time, and what it is
// is painted (paintings.ts). A flower's page is always in the same order: what it is, how to
// work it, what it's worth, when, where, and then what else there is to know.
import type { NoteDeps, NoteEntry, NotePage, Page } from './pages';
import { painting, scrap } from './paintings';

// what's written in names.webp, a line each, and how wide it is in ems
const HAND: [string, number][] = [['Lavender', 3.78], ['Knapweed', 4.14], ['Ox-eye daisies', 5.68], ['Poppies', 3.06], ['White clover', 5.11], ['Foxgloves', 3.77], ['Heather', 3.49], ['Gorse', 2.41], ['Rosebay willowherb', 7.88], ['Apple blossom', 5.58], ['Dandelions', 4.55], ['Borage', 2.98], ['Oilseed rape', 4.93], ['Bramble', 3.51], ['Ivy', 1.44], ['Asian hornet', 5.45], ['European hornet', 6.95], ['Common wasp', 5.76], ['Varroa mite', 5.02], ['Waggle dance', 5.59], ['Heat ball', 3.87], ['Venom', 2.74], ['Swarming', 4.16], ['Pollen basket', 5.43], ['The queen', 4.14], ['Nuc', 1.77], ['Elephant hawk-moth', 8.68], ['Hedgehog', 3.92], ['Barn owl', 3.76], ['Garden snail', 5.27], ['The beekeeper', 5.73], ['Field guide', 4.28], ['Flowers', 3.21], ['Enemies', 3.45], ['The colony', 4.37], ['Evening visitors', 6.48], ['Credits', 3]];
/** a name in the notebook's hand, over the real words. One that hasn't been written out is plain type */
const hand = (n: string) => {
  const i = HAND.findIndex(([w]) => w === n);
  return i < 0 ? `<span class="nb-type">${n}</span>` : `<span class="nb-hand" style="--w:${HAND[i][1]};--i:${i}">${n}</span>`;
};

const PARTS = [['flower', 'Flowers', 'Flowers'], ['foe', 'Enemies', 'Enemies'], ['bee', 'The colony', 'Colony'], ['dusk', 'Evening visitors', 'Evening']] as const;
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
  return `<svg class="nb-year" viewBox="0 0 ${W} 70" aria-hidden="true">${out}</svg>`;
};
/** a dab of 1 colour, tried out on the page */
const dab = (col: string, key: string) => {
  const R = rng(seedOf(key) + 9), q = (k: number) => Array.from({ length: 30 }, (_, i): P => { const t = (i / 30) * 6.283, f = 1 + 0.1 * Math.sin(t * 2 + k) + 0.07 * Math.sin(t * 5 + k * 3) + (R() - 0.5) * 0.04; return [26 + Math.cos(t) * 21 * f, 17 + Math.sin(t) * 12 * f]; });
  return `<svg class="nb-dab" viewBox="0 0 52 34" aria-hidden="true"><path d="${path(q(1))}Z" fill="${col}"/><path d="${path(q(2))}Z" fill="${col}" opacity="0.45"/></svg>`;
};
// what each bar's washed in. Never the flower's own colour: half of them are white or yellow, and that's nothing on cream
const BARS: Record<string, string> = { Nectar: '#dd8f12', Pollen: '#7d9638', Drinking: '#5682a6' };

export function createNotebook(root: HTMLElement, d: NoteDeps): Page {
  /** what's open ('' is the contents), and the page it was opened at, which Back leaves from */
  let on = '', start = '', part = '', away = 0, sheet: HTMLElement | null = null, timer = 0, turned = 0;
  root.innerHTML = `<div class="nb-book">
    <nav class="nb-tabs" aria-label="Parts of the guide">${PARTS.map(([k, name, tab], i) => `<button type="button" class="is-${k}" data-nb-part="${k}" aria-label="${name}" style="--n:${i}"><i></i><span>${tab}</span></button>`).join('')}</nav>
    <div class="nb-cover"></div><div class="nb-leaves"></div><i class="nb-ribbon"></i>
    <div class="nb-foot">
      <button type="button" class="nb-turn is-l" data-nb-turn="-1" aria-label="Page before"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12.4C15 11.6 9 12.6 4 12M10 5.6C8 8 6.4 10 3.8 12c2.4 1.6 4.6 3.800 6 6.300"/></svg></button>
      <button type="button" class="nb-all" data-g-all>Contents</button><span class="nb-no" aria-live="polite"></span>
      <button type="button" class="nb-turn is-r" data-nb-turn="1" aria-label="Next page"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12.400C9 11.600 15 12.600 20 12M14 5.600C16 8 17.600 10 20.200 12c-2.400 1.600-4.600 3.800-6 6.300"/></svg></button>
    </div>
    <svg class="nb-defs" aria-hidden="true"><filter id="nb-paint" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="9"/></filter></svg>
  </div>`;
  const $ = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const book = $('.nb-book'), leaves = $('.nb-leaves'), no = $('.nb-no'), all = $('.nb-all');
  const [prevB, nextB] = [...root.querySelectorAll<HTMLButtonElement>('[data-nb-turn]')];

  const pageNo = (es: NoteEntry[], key: string) => (!key ? 1 : key === END ? es.length + 2 : es.findIndex((e) => e.key === key) + 2);
  /** every page that can be turned to, in order */
  const order = (es: NoteEntry[]) => ['', ...es.filter((e) => e.found).map((e) => e.key), END];

  const contents = (es: NoteEntry[]) => {
    const fresh = es.filter((e) => e.fresh);
    const row = (e: NoteEntry) => {
      const n = `<i class="nb-dots"></i><b>${pageNo(es, e.key)}</b>`;
      return e.found
        ? `<li><button type="button" data-g="${e.key}"${e.fresh ? ' class="is-fresh"' : ''}>${scrap(e.key)}${hand(e.name)}${e.fresh ? '<em>New</em>' : ''}${e.level ? `<small>Level ${e.level}</small>` : ''}${n}</button></li>`
        : `<li class="nb-blank"><i class="nb-gap"></i><span>${e.hint}</span>${n}</li>`;
    };
    const sect = ([kind, name]: (typeof PARTS)[number]) => {
      const its = es.filter((e) => e.kind === kind);
      return `<section data-nb-sect="${kind}"><h3><i class="nb-mark is-${kind}"></i>${hand(name)}<small>${its.filter((e) => e.found).length} of ${its.length}</small></h3><ul>${its.map(row).join('')}</ul></section>`;
    };
    return `<div class="nb-l"><header class="nb-title"><h2>${hand('Field guide')}</h2><p>${d.count()} found</p></header>
      ${fresh.length ? `<button type="button" class="nb-slip" data-nb-open="${fresh[0].key}"><b>${fresh.length} new to read</b><span>Start with ${/^The /.test(fresh[0].name) ? fresh[0].name.replace('The', 'the') : fresh[0].name}</span></button>` : ''}
      ${sect(PARTS[0])}</div>
      <div class="nb-r">${PARTS.slice(1).map(sect).join('')}<ul class="nb-last"><li><button type="button" data-nb-open="${END}">${hand('Credits')}<i class="nb-dots"></i><b>${es.length + 2}</b></button></li></ul></div>`;
  };

  const gift = (say: string) => {
    if (!say) return '';
    const got = say.startsWith('For reading it: ');
    return got ? `<p class="nb-gift is-got"><small>For reading it</small><b>${say.slice(16).replace(/\.$/, '')}</b></p>` : `<p class="nb-gift">${say}</p>`;
  };
  const thing = (p: NotePage) => {
    const lv = p.level, head = `<header class="nb-head"><h4>${hand(p.name)}</h4><p class="nb-kick${p.kick.startsWith('New') ? ' is-new' : ''}">${p.kick}</p>${p.latin ? `<p class="nb-latin">${p.latin}</p>` : ''}</header>`;
    const notes = `<section class="nb-notes"><h5>Notes</h5><div class="nb-facts">${p.facts.map((f) => `<p>${f}</p>`).join('')}</div></section>`, tip = `${p.tip ? `<p class="nb-tip">${p.tip}</p>` : ''}${gift(p.gift)}`;
    if (!lv) return `<div class="nb-l">${head}<figure class="nb-plate is-big">${painting(p.key, p.name)}</figure></div><div class="nb-r">${tip}${notes}</div>`;
    return `<div class="nb-l">${head}
      <div class="nb-top"><figure class="nb-plate">${painting(p.key, p.name)}</figure>
        <div class="nb-side"><div class="nb-level"><b>Level ${lv.at} of 3</b>${bar(lv.k, '#dd8f12', `${p.key}lv`)}<span>${lv.say}</span></div>
        <p class="nb-dabs">${dab(p.pollen, `${p.key}p`)}<span>Its pollen</span></p><p class="nb-dabs">${dab(p.honey, `${p.key}h`)}<span>Its honey</span></p></div></div>
      ${tip}
      <section><h5>For the bees</h5><dl class="nb-bars">${p.bars.map((b) => `<div><dt>${b.name}</dt><dd>${bar(b.k, BARS[b.name] ?? '#dd8f12', p.key + b.name)}<span>${b.say}</span></dd></div>`).join('')}</dl></section>
      <section class="nb-when"><h5>In flower</h5><p>${p.when}</p>${year(p.months, p.col, p.key)}</section></div>
      <div class="nb-r"><section><h5>Where</h5><p>${p.where}</p>${p.map ? `<figure class="nb-map">${p.map.svg}<figcaption>${p.map.from}<span class="nb-key">${p.map.native ? '<i class="is-native"></i>Native' : ''}${p.map.taken ? '<i class="is-taken"></i>Taken by people' : ''}</span></figcaption></figure>` : ''}</section>
      ${notes}${p.next ? `<p class="nb-next">${p.next}</p>` : ''}</div>`;
  };

  /** put a page down. dir: which way it's turned to, 0 for none */
  const show = (key: string, dir = 0) => {
    settle();
    const old = sheet, es = d.entries();
    if (old && !on) away = old.scrollTop;
    on = key;
    const el = document.createElement('article');
    el.className = `nb-sheet${key ? '' : ' is-contents'}${key === END ? ' is-end' : ''}`;
    el.tabIndex = -1;
    if (key && key !== END) {
      el.dataset.gread = key;
      el.innerHTML = thing(d.read(key));
    } else el.innerHTML = key ? `<div class="nb-l"><h4>${hand('Credits')}</h4></div><div class="nb-r">${d.credits()}</div>` : contents(es);
    for (const x of [el, ...el.querySelectorAll<HTMLElement>('.nb-l, .nb-r')]) x.dataset.long = '';
    // the credits are 2 lots: the words on the left, the photos on the right
    if (key === END) el.querySelector('.nb-l')!.append(...[...el.querySelectorAll('.nb-r > p')]);
    sheet = el;
    leaves.append(el);
    root.classList.toggle('is-reading', !!key && key !== END);
    part = es.find((e) => e.key === key)?.kind ?? '';
    tabs();
    const o = order(es), at = o.indexOf(key);
    no.textContent = `Page ${pageNo(es, key)}`;
    all.hidden = !key;
    prevB.disabled = at <= 0;
    nextB.disabled = at === o.length - 1;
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
    show(key, o.indexOf(key) > o.indexOf(on) ? 1 : -1).focus?.({ preventScroll: true });
  };
  const turn = (by: number) => {
    const o = order(d.entries()), to = o[o.indexOf(on) + by];
    if (busy() || to === undefined) return false;
    const held = document.activeElement?.closest?.('[data-nb-turn]');
    const from = on, el = to ? show(to, by) : (toContents(from), sheet!);
    if (!held || (held as HTMLButtonElement).disabled) el.focus?.({ preventScroll: true });
    return true;
  };
  /** back to the contents, where you left them, with the line you've been reading in sight */
  const toContents = (from = on) => {
    start = '';
    const el = show('', -1);
    el.scrollTop = away;
    const b = el.querySelector<HTMLElement>(from === END ? `[data-nb-open="${END}"]` : `[data-g="${from}"]`);
    b?.focus?.({ preventScroll: true });
    const r = b?.getBoundingClientRect(), v = el.getBoundingClientRect();
    if (r && (r.top < v.top + 60 || r.bottom > v.bottom - 70)) el.scrollTop += r.top - v.top - v.height * 0.4;
    away = el.scrollTop;
  };
  /** a tab: its part of the contents */
  const toPart = (kind: string) => {
    if (busy()) return;
    const slide = !on;
    if (on) toContents();
    part = kind;
    tabs();
    const s = sheet!.querySelector<HTMLElement>(`[data-nb-sect="${kind}"]`);
    if (!s) return;
    sheet!.querySelectorAll('.is-here').forEach((x) => x.classList.remove('is-here'));
    s.classList.add('is-here');
    const box = s.closest<HTMLElement>('.nb-l, .nb-r')!, scrolls = box.scrollHeight > box.clientHeight + 2 && box.clientHeight > 0 && getComputedStyle(box).overflowY === 'auto' ? box : sheet!;
    scrolls.scrollTo?.({ top: scrolls.scrollTop + s.getBoundingClientRect().top - scrolls.getBoundingClientRect().top - 10, behavior: slide && !d.still ? 'smooth' : 'auto' });
    s.querySelector<HTMLElement>('button')?.focus?.({ preventScroll: true });
  };

  // on 1 long page the tab that's up is the part you've scrolled to
  leaves.addEventListener('scroll', (e) => {
    if (on || e.target !== sheet) return;
    const mid = sheet!.getBoundingClientRect().top + sheet!.clientHeight * 0.4;
    const now = [...sheet!.querySelectorAll<HTMLElement>('[data-nb-sect]')].filter((s) => s.getBoundingClientRect().top < mid).at(-1)?.dataset.nbSect ?? '';
    if (now !== part) { part = now; tabs(); }
  }, { capture: true, passive: true });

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
    else if ('gAll' in k) toContents();
  });
  // a swipe lifts the page as it goes, and lets it fall if you think better of it
  let down: { id: number; x: number; y: number; t: number; dx: number; on: boolean } | null = null;
  const drop = () => { down = null; book.classList.remove('is-lifting'); if (!book.classList.contains('is-turning')) sheet?.style.removeProperty('--lift'); };
  leaves.addEventListener('pointerdown', (e) => { swiped = false; if (e.isPrimary && !e.button) down = { id: e.pointerId, x: e.clientX, y: e.clientY, t: Date.now(), dx: 0, on: false }; });
  root.addEventListener('pointermove', (e) => {
    if (!down || e.pointerId !== down.id) return;
    const dx = (down.dx = e.clientX - down.x), dy = e.clientY - down.y;
    if (!down.on && Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) return drop();
    if (Math.abs(dx) > 12) down.on = true;
    if (down.on && !d.still && dx < 0 && !nextB.disabled) { book.classList.add('is-lifting'); sheet?.style.setProperty('--lift', `${Math.max(-32, (dx / (leaves.clientWidth || 1)) * 60).toFixed(1)}deg`); }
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
      away = 0;
      const e = at && d.entries().find((x) => x.key === at);
      start = e && e.found ? at : '';
      show(start);
    },
    back: () => {
      if (!on || on === start) return false;
      toContents();
      return true;
    },
    key: (code) => {
      if (code === 'ArrowRight' || code === 'ArrowLeft') { turn(code === 'ArrowRight' ? 1 : -1); return true; }
      if (code !== 'ArrowDown' && code !== 'ArrowUp') return false;
      const by = code === 'ArrowDown' ? 90 : -90;
      for (const x of [sheet, ...(sheet?.querySelectorAll<HTMLElement>('.nb-l, .nb-r') ?? [])]) x?.scrollBy?.({ top: by });
      return true;
    },
  };
}
