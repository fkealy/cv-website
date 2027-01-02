// The jar shelves on the shed's wall, from across the room (`far`) and up close.
// Both are the same set of shelves from the same few lines here, only bigger or
// smaller, so moving up to them is all one move. Everything's measured in em, and
// 1em is `emOf` the screen: 3 jars to a shelf and the same words on the same lines
// wherever it is. There's only ever a jar on it that somebody filled, and 1 that's being filled now: no empty
// ones, and no list of what there is to get. The case is always 3 shelves or more, and the ones with nothing on are
// just bare. The one filling's first, then the newest harvest. A harvest of 4 is 4 jars side by side with its day on the shelf's edge.
// Pick 1 up and it comes to the bench in front of you with its tag, while the shelves stay put.
// What it all comes to is on a strip tacked along the top board, and a note's only ever pinned to bare wall, under the case: the
// case stands out from the wall, so a note behind it can't hang over the front.
// The wood, papers and tags are pictures from models/shelf.py.
import { bob } from './finders';
import { jarHTML, jarsOf, paintJars } from './jars';
import type { Page, ShelfDeps, ShelfJar } from './pages';

const EASE = 'cubic-bezier(0.2, 0.8, 0.25, 1)';
/** jars to a shelf. 3, so their labels can be read on the narrowest phone */
const PER = 3;
/** how wide the shelves are, with the bit of wall that shows either side, in em */
const WIDE = 20.4;
/** the fewest shelves there are, which is all there's room for over the bench. The case has to cover the one in the room's own picture */
const LEAST = 3;
/** the shape of the bit of wall they have in the shed, until it's been seen */
const SHAPE = 2 / 1.222;
/** 1em up close: right across a phone, and in the middle of anything wider */
const emOf = (w: number, h: number) => Math.min(w, Math.max(320, Math.min(h * 0.72, 640))) / WIDE;
const SEAL = '<i class="sh-seal" aria-hidden="true"></i>', PIN = '<i class="sh-pin" aria-hidden="true"></i>';
/** the jar's glass, seen through. The jars' own pictures have a dark room in the empty part */
const GLASS = '<i class="sh-glass" aria-hidden="true"></i>';
/** no 2 stand quite in line. Worked out from which it is, so it's the same near and far */
const nudge = (n: number) => `--dx:${(((n * 37) % 11) / 10 - 0.5) * 0.3}em;--dy:${(((n * 53) % 7) / 6) * 0.16}em`;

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
  /** the one being filled: as full as it is, with no lid on yet, and when it will be */
  const soonLi = (near: boolean) => {
    const s = d.soon();
    if (!s) return '';
    const how = `class="sh-jar" style="--c:${s.look.col};${nudge(3)}"`, inside = `${GLASS}${jarHTML(s.look)}`;
    return `<li class="sh-spot is-soon is-clear${s.look.n ? '' : ' is-bare'}" style="--k:1"><div class="sh-lot">${near ? `<button type="button" ${how} data-jar-open="soon" aria-label="${s.name}, still filling. ${s.honey}. ${s.taken}">${inside}</button>` : `<div ${how}>${inside}</div>`}</div><span class="sh-edge" aria-hidden="true"><span class="sh-t">${s.taken}</span></span></li>`;
  };
  /** the one being filled, then the harvests, newest first. Each starts on a shelf it fits on, or a new one if it's more than
   *  a shelf's worth. One that never got any honey isn't there */
  const setOut = (near: boolean) => {
    const soon = soonLi(near), rows: string[][] = [soon ? [soon] : []];
    let left = PER - rows[0].length;
    d.jars().map((j, i) => ({ j, i })).filter(({ j }) => j.look.n).reverse().forEach(({ j, i }) => {
      for (let k = j.left, from = 0; k > 0;) {
        if (k > left && left < PER) { rows.push([]); left = PER; }
        const now = Math.min(k, left);
        rows[rows.length - 1].push(jarLi(j, i, now, from, near));
        left -= now; k -= now; from += now;
      }
    });
    return rows;
  };
  const shelf = (items: string[], pic: number) => `<div class="sh-row" style="--pic:${pic}"><ul class="sh-line">${items.join('')}</ul></div>`;
  /** all of it, or what there's room for over the bench */
  const stage = (near: boolean) => {
    const rows = setOut(near);
    while (rows.length < LEAST) rows.push([]);
    const { say, more } = d.summary();
    return `<div class="sh-stage"><div class="sh-top"></div>
      <div class="sh-case"><div class="sh-crown"><p class="sh-edge is-top"><span class="sh-t">${say}</span></p></div>${rows.slice(0, near ? Infinity : LEAST).map((r, i) => shelf(r, i % 5)).join('')}<i class="sh-foot"></i></div>
      <div class="sh-end">${near && more ? `<p class="sh-note">${PIN}<span class="sh-t">${more}</span></p>` : ''}</div></div>`;
  };

  const draw = () => {
    const [w, h] = size();
    em = emOf(w, h);
    held = null;
    root.style.setProperty('--em', `${em}px`);
    root.innerHTML = `<div class="sh-view" data-long data-shelf-view>${stage(true)}</div>
      <div class="sh-near" data-shelf-near><i class="sh-shade"></i><i class="sh-bench"></i></div>`;
    rows = [...root.querySelectorAll<HTMLElement>('.sh-line')].map((r) => [...r.querySelectorAll<HTMLElement>('button:not([tabindex])')]).filter((r) => r.length);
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
    const pic = h.el.querySelector<HTMLElement>('.sh-pic'), a = pic?.getBoundingClientRect?.(), b = (h.from.querySelector('.hg-jarpic') as HTMLElement | null)?.getBoundingClientRect?.();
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
    const x0 = pic.offsetLeft + pic.offsetWidth * 0.84, y0 = pic.offsetTop + pic.offsetHeight * 0.14;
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
    const i = from.dataset.jarOpen!, j = i === 'soon' ? d.soon() : d.jars()[Number(i)];
    if (!j) return;
    const el = document.createElement('div');
    el.className = 'sh-held';
    el.innerHTML = `<div class="sh-pic">${jarHTML(jarsOf(j.look)[0], true)}</div><svg class="sh-string" aria-hidden="true"></svg><div class="sh-tag" role="status"><div class="sh-paper">${jarTag(j) + sellHTML(j, i)}</div></div>`;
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
    const t = e.target as HTMLElement, b = t.closest?.<HTMLElement>('[data-jar-open]');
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
      box.innerHTML = `<div class="sh-far" style="--em:${e}px;height:${h / k}px;transform:scale(${k})">${stage(false)}</div>`;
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
      const at = held?.from ?? (document.activeElement as HTMLElement | null), on = at?.closest?.('.sh-spot')?.querySelector<HTMLElement>('button') ?? at, r = rows.findIndex((x) => x.includes(on!));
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
