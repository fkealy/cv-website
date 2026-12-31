// The jar shelves on the shed's wall, from across the room (`far`) and up close.
// Both are the same set of shelves from the same few lines here, only bigger or
// smaller, so moving up to them is all one move. Everything's measured in em, and
// 1em is `emOf` the screen: 3 jars to a shelf and the same words on the same lines
// wherever it is. The newest harvest's at the top, then the empty jars waiting for
// each hive's next one, then the rack of 15 pure honeys, then every older jar. A
// harvest of 4 is 4 jars side by side with its day on the shelf's edge. Pick 1 up
// and it comes to the bench in front of you with its tag, while the shelves stay put.
// The wood, bottles, papers and tags are pictures from models/shelf.py.
import { bob } from './finders';
import { jarHTML, jarsOf, paintJars } from './jars';
import type { Page, ShelfDeps, ShelfJar } from './pages';

const EASE = 'cubic-bezier(0.2, 0.8, 0.25, 1)';
/** jars to a shelf. 3, so their labels can be read on the narrowest phone */
const PER = 3;
/** how wide the shelves are, with the bit of wall that shows either side, in em */
const WIDE = 20.4;
/** a jar's shelf, and the rack, from under one board to under the next. As in models/shelf.py and shelf.css */
const ROW = 7.9;
/** the shape of the bit of wall they have in the shed, until it's been seen */
const SHAPE = 1.38 / 1.1;
/** 1em up close: right across a phone, and in the middle of anything wider */
const emOf = (w: number, h: number) => Math.min(w, Math.max(320, Math.min(h * 0.72, 640))) / WIDE;
/** the honey in each of the 15 bottles in vials.webp, in order */
const BOTTLES = ['#f0c65a', '#d99a3c', '#e0a22e', '#eec04a', '#c98436', '#f4d57c', '#a8501c', '#cf9430', '#f5e4ac', '#f3e2a0', '#efac18', '#f2e6c0', '#e2ab4c', '#e6b858', '#d8bf80'];
const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const bottleOf = (col: string) => {
  const c = rgb(col), off = BOTTLES.map((b) => rgb(b).reduce((a, v, i) => a + (v - c[i]) ** 2, 0));
  return off.indexOf(Math.min(...off));
};
/** a little bottle: the one with this honey in, or 1 of the 6 empty ones */
const vial = (col: string, got: boolean, i: number) => {
  const n = got ? bottleOf(col) : 15 + (i * 5) % 6;
  return `<span class="sh-vial${got ? ' is-got' : ''}" style="--c:${col};--x:${n % 7};--y:${Math.floor(n / 7)}" aria-hidden="true"><i></i></span>`;
};
const SEAL = '<i class="sh-seal" aria-hidden="true"></i>', PIN = '<i class="sh-pin" aria-hidden="true"></i>';
/** the jar's glass, seen through. The jars' own pictures have a dark room in the empty part */
const GLASS = '<i class="sh-glass" aria-hidden="true"></i>';
/** no 2 stand quite in line. Worked out from which it is, so it's the same near and far */
const nudge = (n: number) => `--dx:${(((n * 37) % 11) / 10 - 0.5) * 0.3}em;--dy:${(((n * 53) % 7) / 6) * 0.16}em`;
const cut = <T,>(items: T[], n: number) => Array.from({ length: Math.ceil(items.length / n) }, (_, i) => items.slice(i * n, i * n + n));

type Held = { el: HTMLElement; from: HTMLElement };

export function createShelf(root: HTMLElement, d: ShelfDeps): Page {
  let held: Held | null = null, em = 0, rows: HTMLElement[][] = [], shape = SHAPE;
  const move = !d.still;
  const size = () => [root.clientWidth || root.parentElement?.clientWidth || globalThis.innerWidth || 0, root.clientHeight || root.parentElement?.clientHeight || globalThis.innerHeight || 0] as const;

  // ---- the shelves themselves. `near` is up close, where things can be picked up ----
  /** some of a harvest's jars, or all of them. The keyboard stops at the first, since they're all the same */
  const jarLi = (j: ShelfJar, i: number, k: number, from: number, near: boolean) => {
    const one = jarsOf(j.look)[0], clear = one.n < 200, inside = `${clear ? GLASS : ''}${jarHTML(one)}${j.pure ? SEAL : ''}`;
    const each = (_: unknown, x: number) => {
      const how = `class="sh-jar" style="--c:${j.look.col};${nudge(i * 4 + from + x)}"`;
      return near ? `<button type="button" ${how} data-jar-open="${i}" ${x ? 'tabindex="-1" aria-hidden="true"' : `aria-label="${j.name}, ${j.honey}. ${j.by}, ${j.taken}"`}>${inside}</button>` : `<div ${how}>${inside}</div>`;
    };
    return `<li class="sh-spot is-made${clear ? ' is-clear' : ''}${one.n ? '' : ' is-bare'}" style="--k:${k}"><div class="sh-lot">${Array.from({ length: k }, each).join('')}</div><span class="sh-edge" aria-hidden="true"><span class="sh-t">${j.taken}</span></span></li>`;
  };
  /** the harvests, newest first, set out along the shelves. Each starts on a shelf it fits on, or a new one if it's
   * more than a shelf's worth. `top` is how many shelves the newest takes, which stay together above the rack */
  const setOut = (near: boolean) => {
    const rows: string[][] = [[]];
    let left = PER, top = 1;
    d.jars().map((j, i) => ({ j, i })).reverse().forEach(({ j, i }, nth) => {
      for (let k = j.left, from = 0; k > 0;) {
        if (k > left && left < PER) { rows.push([]); left = PER; }
        const now = Math.min(k, left);
        rows[rows.length - 1].push(jarLi(j, i, now, from, near));
        left -= now; k -= now; from += now;
      }
      if (!nth) top = rows.length;
    });
    return { rows, top, room: rows.length > 1 ? 0 : left };
  };
  /** an empty jar, with whose it is and when tied round its neck */
  const soonLi = (s: ReturnType<ShelfDeps['soon']>[number], i: number) => `<li class="sh-spot is-soon${s.ripe ? ' is-ripe' : ''}"><div class="sh-jar" style="${nudge(i + 3)}"><p class="sh-luggage"><b>${s.name.replace(/^Queen /, '')}</b> <span class="sh-t">${s.say}</span></p></div></li>`;
  const shelf = (items: string[], pic: number) => `<div class="sh-row" style="--pic:${pic}"><ul class="sh-line">${items.join('')}</ul></div>`;
  const rackHTML = (near: boolean) => {
    const say = d.pureSay(), all = d.pure().map((p, i) => {
      const name = p.name === 'Not found yet' ? '?' : p.name, inside = `${vial(p.col, p.got, i)}<span class="sh-stuck${p.got ? ' is-got' : ''}${name.includes(' ') ? ' is-long' : name.length > 9 ? ' is-wide' : ''}" style="--s:${(i * 3 + (i >> 2)) % 4}"><span>${name}</span></span>`;
      return `<li>${near ? `<button type="button" class="sh-bottle" data-pure="${i}" aria-label="${p.name}. ${p.say}">${inside}</button>` : `<div class="sh-bottle">${inside}</div>`}</li>`;
    });
    // the card has the left half of the first shelf
    const tiers = [all.slice(0, 3), ...cut(all.slice(3), 6)];
    return `<div class="sh-rack"><div class="sh-card">${PIN}<h3>Pure honeys <b>${say.count}</b></h3><p>${say.how}</p></div>${tiers.map((t) => `<ul class="sh-tier">${t.join('')}</ul>`).join('')}</div>`;
  };
  /** all of it, down to `most` shelves */
  const stage = (near: boolean, most = Infinity) => {
    const { rows: made, top: newest, room } = setOut(near), soon = d.soon().map(soonLi);
    const above = made.slice(0, newest).filter((r) => r.length);
    // the ones waiting stand next to the newest if there's room, and have a shelf of their own if there isn't
    if (above.length && room >= soon.length) above[0].push(...soon);
    else above.push(...cut(soon, soon.length === 4 ? 2 : PER));
    // nothing at all yet: an empty jar stands there, to be going on with
    if (!above.length) above.push([`<li class="sh-spot is-soon is-spare"><div class="sh-jar">${GLASS}</div></li>`]);
    let next = newest;
    if (above.length < 2 && made[next]?.length) above.push(made[next++]);
    // what the harvests got the family is on a paper of its own at the bottom, so the one at the top stays short
    const [say, got = ''] = d.summary().split(/ (?=They've got )/);
    return `<div class="sh-stage"><div class="sh-top"><p class="sh-note">${PIN}<span class="sh-t">${say}</span></p></div>
      <div class="sh-case"><i class="sh-crown"></i>${above.slice(0, most).map((r, i) => shelf(r, i % 3)).join('')}${above.length < most ? rackHTML(near) : ''}${near ? made.slice(next).map((r, i) => shelf(r, [3, 4, 0, 1, 2][i % 5])).join('') : ''}<i class="sh-foot"></i></div>
      <div class="sh-end">${got ? `<p class="sh-note">${PIN}<span class="sh-t">${got.replace(/^They've/, 'Your harvests have')}</span></p>` : ''}</div></div>`;
  };

  const draw = () => {
    const [w, h] = size();
    em = emOf(w, h);
    held = null;
    root.style.setProperty('--em', `${em}px`);
    root.innerHTML = `<div class="sh-view" data-long data-shelf-view>${stage(true)}</div>
      <div class="sh-near" data-shelf-near><i class="sh-shade"></i><i class="sh-bench"></i></div>`;
    rows = [...root.querySelectorAll<HTMLElement>('.sh-line, .sh-tier')].map((r) => [...r.querySelectorAll<HTMLElement>('button:not([tabindex])')]).filter((r) => r.length);
    // the jars on the screen are painted now, and a shelf further down as it comes into view, so 60 of them cost a phone no more than 6
    const lines = [...root.querySelectorAll<HTMLElement>('.sh-line')];
    if (typeof IntersectionObserver === 'undefined') { void paintJars(root, d.still); return; }
    lines.slice(0, 3).forEach((l) => void paintJars(l, true));
    const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { seen.unobserve(e.target); void paintJars(e.target, true); } }), { root: root.querySelector('[data-shelf-view]'), rootMargin: '300px 0px' });
    lines.slice(3).forEach((l) => seen.observe(l));
  };

  // ---- in your hand ----
  /** from where it stands on the shelf to where it's held, or back */
  const fly = (h: Held, back: boolean, done?: () => void) => {
    const pic = h.el.querySelector<HTMLElement>('.sh-pic'), a = pic?.getBoundingClientRect?.(), b = (h.from.querySelector('.hg-jarpic, .sh-vial') as HTMLElement | null)?.getBoundingClientRect?.();
    if (!move || !pic?.animate || !a?.width || !b?.width) { done?.(); return; }
    const there = { transform: `translate(${b.left - a.left}px, ${b.top - a.top}px) scale(${b.width / a.width})` }, here = { transform: 'none' };
    const go = pic.animate(back ? [here, there] : [there, here], { duration: back ? 260 : 380, easing: EASE, fill: 'both' });
    if (done) { go.onfinish = done; setTimeout(done, 500); } // if the frames stall
  };
  const down = () => {
    if (!held) return;
    const h = held;
    held = null;
    h.el.classList.add('is-going');
    h.from.setAttribute('aria-pressed', 'false');
    root.classList.remove('is-holding');
    fly(h, true, () => { h.el.remove(); if (held?.from !== h.from) h.from.classList.remove('is-out'); });
  };
  /** the string, from the neck of what's held and up behind its tag. The end of it comes over the top and through the hole */
  const tie = () => {
    const el = held?.el, pic = el?.querySelector<HTMLElement>('.sh-pic'), tag = el?.querySelector<HTMLElement>('.sh-tag'), line = el?.querySelector('.sh-string');
    if (!pic?.offsetWidth || !tag || !line) return;
    const small = !pic.querySelector('.hg-jarpic');
    const x0 = pic.offsetLeft + pic.offsetWidth * (small ? 0.68 : 0.84), y0 = pic.offsetTop + pic.offsetHeight * (small ? 0.16 : 0.14);
    const x1 = tag.offsetLeft + tag.offsetWidth / 2, y1 = tag.offsetTop + tag.offsetWidth * 0.088, sag = Math.max(y0, y1) + 14;
    const p = `M${x0} ${y0}C${x0 + (x1 - x0) * 0.3} ${sag} ${x1 - (x1 - x0) * 0.25} ${sag} ${x1} ${y1}`;
    line.innerHTML = `<path d="${p}"/><path d="${p}"/>`;
  };
  const jarTag = (j: ShelfJar) => `<h3>${j.name}</h3>${j.say ? `<p>${j.say}</p>` : ''}
    <p class="sh-honey">${j.honey}</p>${j.flowers ? `<div class="sh-mix">${j.bar}<p>${j.flowers}</p></div>` : ''}
    <p>${j.by}</p><p>${j.taken}. ${j.winter}.</p>${j.pure ? `<p class="sh-pure">${SEAL}Pure</p>` : ''}`;
  const sellHTML = (j: ShelfJar, i: string, sure = false) => (j.worth ? `<button type="button" class="sh-sell${sure ? ' is-sure' : ''}" data-jar-sell="${i}">${sure ? 'Sell it? ' : 'Sell a jar '}${bob(j.worth, sure ? '#2a211a' : '#f1e6ca')}</button>` : '');
  const hold = (from: HTMLElement) => {
    if (held?.from === from) { down(); return; }
    down();
    const i = from.dataset.jarOpen, j = i === undefined ? null : d.jars()[Number(i)], p = j ? null : d.pure()[Number(from.dataset.pure)];
    if (!j && !p) return;
    const el = document.createElement('div');
    el.className = `sh-held${p ? ' is-small' : ''}`;
    el.innerHTML = `<div class="sh-pic">${j ? jarHTML(jarsOf(j.look)[0], true) : vial(p!.col, p!.got, Number(from.dataset.pure))}</div><svg class="sh-string" aria-hidden="true"></svg><div class="sh-tag" role="status"><div class="sh-paper">${j ? jarTag(j) + sellHTML(j, i!) : `<h3>${p!.name}</h3><p>${p!.say}</p>`}</div></div>`;
    root.querySelector('[data-shelf-near]')!.append(el);
    held = { el, from };
    from.setAttribute('aria-pressed', 'true');
    root.classList.add('is-holding');
    void paintJars(el, true);
    tie();
    fly(held, false);
    from.classList.add('is-out');
  };

  root.addEventListener('click', (e) => {
    e.stopPropagation();
    const sell = (e.target as HTMLElement).closest?.<HTMLElement>('[data-jar-sell]');
    if (sell) { // twice, so a slip never sells one
      const i = Number(sell.dataset.jarSell), j = d.jars()[i];
      if (!sell.classList.contains('is-sure')) { sell.outerHTML = sellHTML(j, String(i), true); root.querySelector<HTMLElement>('[data-jar-sell]')?.focus({ preventScroll: true }); return; }
      held = null; root.classList.remove('is-holding');
      d.sell(i); const top = root.querySelector('[data-shelf-view]')?.scrollTop ?? 0; draw(); root.querySelector('[data-shelf-view]')!.scrollTop = top;
      return;
    }
    const t = e.target as HTMLElement, b = t.closest?.<HTMLElement>('[data-jar-open], [data-pure]');
    if (b) hold(b);
    else if (!t.closest?.('.sh-tag')) down();
  });
  globalThis.addEventListener?.('resize', () => {
    if (root.hidden || !root.clientWidth || !root.firstElementChild) return;
    if (Math.abs(emOf(...size()) - em) > 0.01) { root.classList.remove('is-holding'); draw(); } else tie();
  });

  return {
    /** drawn at exactly the size it'll be up close and then shrunk, so every line of writing breaks in the same place */
    far: (box) => {
      const w = box.clientWidth, h = box.clientHeight;
      if (!w || !h) return;
      const e = emOf(...size()) || 16, k = w / (e * WIDE);
      shape = h / w;
      box.setAttribute('aria-hidden', 'true');
      box.innerHTML = `<div class="sh-far" style="--em:${e}px;height:${h / k}px;transform:scale(${k})">${stage(false, Math.ceil((shape * WIDE) / ROW))}</div>`;
      // each jar's only as sharp as it'll be seen, twice over, so its label shrinks cleanly
      const px = Math.min(280, Math.ceil(5.7 * e * k * 2));
      box.querySelectorAll('canvas').forEach((c) => { c.width = px; c.height = Math.round(px * 1.05); });
      void paintJars(box, true);
    },
    spot: () => {
      const [w, h] = size(), e = em || emOf(w, h), r = root.parentElement?.getBoundingClientRect(), wide = e * WIDE;
      return new DOMRect((r?.left ?? 0) + (w - wide) / 2, (r?.top ?? 0) - (root.querySelector('[data-shelf-view]')?.scrollTop ?? 0), wide, wide * shape);
    },
    open: (at) => {
      root.classList.remove('is-holding');
      draw();
      const b = at ? root.querySelector<HTMLElement>(`[data-jar-open="${at}"]`) : null;
      if (b) { b.scrollIntoView?.({ block: 'center' }); hold(b); }
    },
    back: () => { if (!held) return false; const { from } = held; down(); from.focus?.({ preventScroll: true }); return true; },
    key: (code) => {
      const way = ({ ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] } as Record<string, [number, number]>)[code];
      if (!way || !rows.length) return false;
      const at = held?.from ?? (document.activeElement as HTMLElement | null), on = at?.closest?.('.is-made')?.querySelector<HTMLElement>('button') ?? at, r = rows.findIndex((x) => x.includes(on!));
      let to = rows[0][0];
      if (r >= 0) {
        const row = rows[r], c = row.indexOf(on!), next = rows[r + way[0]];
        // off the end of a shelf is the start of the next. Up and down keep to the nearest one above or below
        to = way[1] ? row[c + way[1]] ?? (way[1] > 0 ? rows[r + 1]?.[0] : rows[r - 1]?.at(-1)) ?? on!
          : next ? next[Math.round((c / Math.max(1, row.length - 1)) * (next.length - 1))] : on!;
      }
      if (to === on) return true;
      to.focus?.({ preventScroll: true });
      to.scrollIntoView?.({ block: 'nearest' });
      if (held) hold(to);
      return true;
    },
  };
}
