// The shelf of jars, up close. The newest harvest's first, then the empty jars
// waiting for each hive's next one, then the rack of 15 pure honeys, and every
// older jar on the shelves below. A harvest of 4 is 4 jars side by side, with
// the day it was on the shelf's edge under them. Pick 1 up and it comes to the bench in front
// of you with its tag, while the shelf stays where it is. The wall, the boards
// and the little bottles are pictures made in Blender from the shed's own woods.
import { jarHTML, jarsOf, paintJars } from './jars';
import type { Page, ShelfDeps, ShelfJar } from './pages';

const EASE = 'cubic-bezier(0.2, 0.8, 0.25, 1)';
/** how many jars go on a shelf: 3 on any phone, so their labels can be read */
const perShelf = (w: number) => (w < 620 ? 3 : Math.min(7, Math.floor(w / 165)));
const vial = (col: string, got: boolean) => `<span class="sh-vial${got ? ' is-got' : ''}" style="--c:${col}" aria-hidden="true"><i></i></span>`;
const SEAL = '<svg class="sh-seal" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 3c5-1 7 3 11 5s8 3 8 8 3 7 2 11-5 6-7 10-6 6-11 6-8 3-12 1-6-6-9-9-4-7-2-12 1-9 6-12 9-7 14-8z" fill="#8e1f14"/><circle cx="24" cy="24" r="14.5" fill="none" stroke="#5f110a" stroke-width="1.6"/><path d="M24 14l8.5 5v10L24 34l-8.5-5V19z" fill="#a52c1e" stroke="#5f110a" stroke-width="1.6"/><path d="M12 13c3-4 7-6 11-6" fill="none" stroke="#d77062" stroke-width="2" stroke-linecap="round"/></svg>';

/** the shape of an empty jar, behind its picture: only the lights in that are drawn, so the wall shows through */
const GLASS = '<i class="sh-glass" aria-hidden="true"></i>';

type Held = { el: HTMLElement; from: HTMLElement };

export function createShelf(root: HTMLElement, d: ShelfDeps): Page {
  let held: Held | null = null, per = 0, rows: HTMLElement[][] = [];
  const move = !d.still;

  /** some of a harvest's jars, or all of them. The keyboard stops at the first, since they're all the same */
  const jarLi = (j: ShelfJar, i: number, k: number) => {
    const one = jarsOf(j.look)[0], clear = one.n < 200;
    const each = (_: unknown, x: number) => `<button type="button" class="sh-jar" data-jar-open="${i}" ${x ? 'tabindex="-1" aria-hidden="true"' : `aria-label="${j.name}, ${j.honey}. ${j.by}, ${j.taken}"`}>${clear ? GLASS : ''}${jarHTML(one)}${j.pure ? SEAL : ''}</button>`;
    return `<li class="sh-spot is-made${clear ? ' is-clear' : ''}" style="--k:${k}"><div class="sh-lot">${Array.from({ length: k }, each).join('')}</div><span class="sh-edge" aria-hidden="true">${j.taken}</span></li>`;
  };
  /** the harvests, newest first, set out along the shelves. Each starts on a shelf it fits on, or a new one if it's
   * more than a shelf's worth. `top` is how many shelves the newest takes, which stay together above the rack */
  const setOut = () => {
    const rows: string[][] = [[]];
    let left = per, top = 1;
    d.jars().map((j, i) => ({ j, i })).reverse().forEach(({ j, i }, nth) => {
      for (let k = jarsOf(j.look).length; k > 0;) {
        if (k > left && left < per) { rows.push([]); left = per; }
        const now = Math.min(k, left);
        rows[rows.length - 1].push(jarLi(j, i, now));
        left -= now; k -= now;
      }
      if (!nth) top = rows.length;
    });
    return { rows, top, first: rows.length > 1 ? 0 : left };
  };
  const soonLi = (s: ReturnType<ShelfDeps['soon']>[number]) => `<li class="sh-spot is-soon is-tied${s.ripe ? ' is-ripe' : ''}"><div class="sh-jar">${GLASS}${jarHTML({ n: 0, col: '#e8a92c' })}<p class="sh-luggage"><b>${s.name}</b> ${s.say}</p></div></li>`;
  const shelf = (items: string[], cls = '', over = '') => `<div class="sh-row ${cls}">${over}<ul class="sh-line">${items.join('')}</ul></div>`;
  const cut = (items: string[], n: number) => Array.from({ length: Math.ceil(items.length / n) }, (_, i) => items.slice(i * n, i * n + n));

  const draw = () => {
    const w = root.clientWidth || 0;
    per = perShelf(w);
    held = null;
    root.style.setProperty('--per', `${per}`);
    const { rows: made, top: newest, first } = setOut(), soon = d.soon().map(soonLi), pure = d.pure(), say = d.pureSay();
    // the ones waiting stand next to the newest if there's room, and have a shelf of their own if there isn't
    const top = made[0], room = first >= soon.length;
    // nothing at all yet: an empty jar stands there, to be going on with
    if (!top.length && !soon.length) top.push(`<li class="sh-spot is-soon"><div class="sh-jar">${GLASS}${jarHTML({ n: 0, col: '#e8a92c' })}</div></li>`);
    const tiers = cut(pure.map((p, i) => `<li><button type="button" class="sh-bottle" data-pure="${i}" aria-label="${p.name}. ${p.say}">${vial(p.col, p.got)}<span class="sh-stuck${p.got ? ' is-got' : ''}">${p.name === 'Not found yet' ? '?' : p.name}</span></button></li>`), w < 900 ? 5 : 15);
    root.innerHTML = `<div class="sh-view" data-long data-shelf-view>
      ${shelf(room ? [...top, ...soon] : top, `is-first${!top.length && soon.length < 3 ? ' is-waiting' : ''}`, `<div class="sh-top"><p class="sh-note">${d.summary()}</p></div>`)}
      ${made.slice(1, newest).map((r) => shelf(r)).join('')}
      ${room ? '' : cut(soon, soon.length > per ? 2 : per).map((r) => shelf(r, r.length < 3 ? 'is-waiting' : '')).join('')}
      <div class="sh-row is-rack"><div class="sh-card"><h3>Pure honeys <b>${say.count}</b></h3><p>${say.how}</p></div>
        <div class="sh-rack">${tiers.map((t) => `<ul class="sh-tier">${t.join('')}</ul>`).join('')}</div></div>
      ${made.slice(newest).map((r) => shelf(r)).join('')}
      <div class="sh-end"></div></div>
      <div class="sh-near" data-shelf-near><i class="sh-shade"></i><i class="sh-bench"></i></div>`;
    rows = [...root.querySelectorAll<HTMLElement>('.sh-line, .sh-tier')].map((r) => [...r.querySelectorAll<HTMLElement>('button:not([tabindex])')]).filter((r) => r.length);
    // a shelf's jars are painted as it comes into view, so 60 of them cost a phone no more than 6
    const lines = [...root.querySelectorAll<HTMLElement>('.sh-line')];
    if (typeof IntersectionObserver === 'undefined') void paintJars(root, d.still);
    else {
      const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { seen.unobserve(e.target); void paintJars(e.target, true); } }), { root: root.querySelector('[data-shelf-view]'), rootMargin: '300px 0px' });
      lines.forEach((l) => seen.observe(l));
    }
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
    const x1 = tag.offsetLeft + tag.offsetWidth / 2, y1 = tag.offsetTop + 19, sag = Math.max(y0, y1) + 14;
    const p = `M${x0} ${y0}C${x0 + (x1 - x0) * 0.3} ${sag} ${x1 - (x1 - x0) * 0.25} ${sag} ${x1} ${y1}`;
    line.innerHTML = `<path d="${p}"/><path d="${p}"/>`;
  };
  const jarTag = (j: ShelfJar) => `<h3>${j.name}</h3>${j.say ? `<p>${j.say}</p>` : ''}
    <p class="sh-honey">${j.honey}</p>${j.flowers ? `<div class="sh-mix">${j.bar}<p>${j.flowers}</p></div>` : ''}
    <p>${j.by}</p><p>${j.taken}. ${j.winter}.</p>${j.pure ? `<p class="sh-pure">${SEAL}Pure</p>` : ''}`;
  const hold = (from: HTMLElement) => {
    if (held?.from === from) { down(); return; }
    down();
    const i = from.dataset.jarOpen, j = i === undefined ? null : d.jars()[Number(i)], p = j ? null : d.pure()[Number(from.dataset.pure)];
    if (!j && !p) return;
    const el = document.createElement('div');
    el.className = `sh-held${p ? ' is-small' : ''}`;
    el.innerHTML = `<div class="sh-pic">${j ? jarHTML(jarsOf(j.look)[0], true) : vial(p!.col, p!.got)}</div><svg class="sh-string" aria-hidden="true"></svg><div class="sh-tag" role="status"><div class="sh-paper">${j ? jarTag(j) : `<h3>${p!.name}</h3><p>${p!.say}</p>`}</div></div>`;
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
    const t = e.target as HTMLElement, b = t.closest?.<HTMLElement>('[data-jar-open], [data-pure]');
    if (b) hold(b);
    else if (!t.closest?.('.sh-tag')) down();
  });
  globalThis.addEventListener?.('resize', () => {
    if (root.hidden || !root.clientWidth || !root.firstElementChild) return;
    if (perShelf(root.clientWidth) !== per) { root.classList.remove('is-holding'); draw(); } else tie();
  });

  return {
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
