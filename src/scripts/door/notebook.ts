// The notebook, opened, as a book: contents down the left page, the page
// you're on to the right, ribbons down the edge for the three parts (what
// you've found, the queens' family tree, the days). On a phone it's one page
// at a time: the contents, then a page, with a way back and arrows to turn.
import { ENTRIES, MARKS, depth, type Save, type Queen, type Entry } from './book';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
type Tab = 'found' | 'queens' | 'days';
const PARTS: { k: Entry['kind'][]; title: string; hint: string }[] = [
  { k: ['flower'], title: 'In the meadow', hint: 'Somewhere out in the meadow. Fly the swarm down onto it.' },
  { k: ['foe', 'bee'], title: 'At the door', hint: 'You meet this at the door, in an afternoon.' },
  { k: ['keeping'], title: 'Keeping bees', hint: 'Written in when you first do it.' },
];

/** a small drawing for each page: a flower in its colour, a wasp, or a cell of comb */
const plate = (e: Entry, known: boolean) => {
  const c = known ? e.col : '#d9cba6', ink = known ? '#2a1d12' : '#b9a77d';
  if (e.kind === 'flower') {
    const petals = Array.from({ length: 10 }, (_, i) => `<ellipse cx="60" cy="34" rx="9" ry="22" transform="rotate(${i * 36} 60 60)" fill="${c}" stroke="${ink}" stroke-width="2.5"/>`).join('');
    return `<svg viewBox="0 0 120 120" aria-hidden="true">${petals}<circle cx="60" cy="60" r="13" fill="${known ? '#f0b81c' : c}" stroke="${ink}" stroke-width="2.5"/></svg>`;
  }
  if (e.kind === 'foe') {
    return `<svg viewBox="0 0 120 120" aria-hidden="true"><ellipse cx="52" cy="44" rx="26" ry="11" fill="#fff" fill-opacity="${known ? 0.7 : 0.3}" stroke="${ink}" stroke-width="2.5" transform="rotate(-25 52 44)"/><ellipse cx="68" cy="66" rx="34" ry="19" fill="${c}" stroke="${ink}" stroke-width="2.5"/>${[54, 68, 82].map((x) => `<path d="M${x} 49 q4 17 0 34" stroke="${ink}" stroke-width="6" fill="none"/>`).join('')}<circle cx="30" cy="64" r="12" fill="${ink}"/></svg>`;
  }
  return `<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M60 12 L102 36 L102 84 L60 108 L18 84 L18 36 Z" fill="${c}" stroke="${ink}" stroke-width="3"/><path d="M60 34 L81 46 L81 72 L60 84 L39 72 L39 46 Z" fill="none" stroke="${ink}" stroke-width="2.5" opacity="0.5"/></svg>`;
};

export function openBook(el: HTMLElement, s: Save, start: { tab?: Tab; key?: string } = {}) {
  let tab: Tab = start.tab ?? 'found';
  const found = new Set(s.found);
  let key = start.key ?? ENTRIES.find((e) => found.has(e.key))?.key ?? ENTRIES[0].key;
  // on a phone: the contents first, unless we were sent to a page
  let onPage = !!start.key;
  const narrow = () => innerWidth < 720;

  const contents = () => {
    if (tab === 'found') {
      return PARTS.map((p) => {
        const es = ENTRIES.filter((e) => p.k.includes(e.kind));
        return `<h3>${p.title}<small>${es.filter((e) => found.has(e.key)).length}/${es.length}</small></h3><ol>${es.map((e) => `<li><button type="button" data-k="${e.key}"${e.key === key ? ' aria-current="page"' : ''} class="${found.has(e.key) ? '' : 'is-unknown'}"><i style="--c:${found.has(e.key) ? e.col : 'transparent'}"></i>${found.has(e.key) ? esc(e.name) : 'Not found yet'}</button></li>`).join('')}</ol>`;
      }).join('');
    }
    if (tab === 'queens') return `<h3>The queens</h3><p>Every queen this colony has had, mother to daughter. When a hive falls, a daughter carries on.</p><p>Beekeepers mark a queen with a dot of paint so they can find her. The colour gives her year: ${MARKS.map((m) => `<span class="nb-dot" style="--m:${m.c}"></span>${m.n}`).join(', ')}, then round again. Here it's one colour a generation.</p>`;
    return `<h3>The days</h3><p>A line for every day the hive has stood: what came in, what came to the door, and what happened.</p>`;
  };

  const page = () => {
    if (tab === 'found') {
      const e = ENTRIES.find((x) => x.key === key)!, known = found.has(e.key), part = PARTS.find((p) => p.k.includes(e.kind))!;
      const i = ENTRIES.indexOf(e);
      return `<figure class="nb-plate">${plate(e, known)}</figure>
        <p class="nb-kind">${part.title}</p>
        <h2>${known ? esc(e.name) : 'Not found yet'}</h2>
        ${known ? `<p class="nb-fact">${esc(e.fact)}</p><p class="nb-here"><b>In the game</b>${esc(e.here)}</p>${e.more ? `<p class="nb-more"><b>And</b>${esc(e.more)}</p>` : ''}` : `<p class="nb-fact">${part.hint}</p>`}
        <p class="nb-turn"><button type="button" data-go="${ENTRIES[(i + ENTRIES.length - 1) % ENTRIES.length].key}" aria-label="Previous page">‹</button><span>${i + 1} / ${ENTRIES.length}</span><button type="button" data-go="${ENTRIES[(i + 1) % ENTRIES.length].key}" aria-label="Next page">›</button></p>`;
    }
    if (tab === 'queens') {
      if (!s.queens.length) return '<p class="nb-fact">No queen yet. She comes with the hive.</p>';
      const node = (q: Queen): string => {
        const kids = s.queens.filter((k) => k.mum === q.id), m = MARKS[depth(s, q) % MARKS.length];
        return `<li><span class="nb-q${q.end ? '' : ' is-alive'}"><i style="--m:${m.c}" title="${m.n} mark"></i><b>Queen ${esc(q.n)}</b><small>${q.end ? esc(q.end) : `Reigning since day ${q.from}`}</small></span>${kids.length ? `<ul>${kids.map(node).join('')}</ul>` : ''}</li>`;
      };
      return `<ul class="nb-tree">${s.queens.filter((q) => !q.mum).map(node).join('')}</ul>`;
    }
    return s.days.length
      ? `<ol class="nb-days">${[...s.days].reverse().map((d) => `<li><b>Day ${d.d}</b><span>${esc(d.text)}</span></li>`).join('')}</ol>`
      : '<p class="nb-fact">Nothing written yet. Each evening gets a line.</p>';
  };

  const draw = (turn = 0) => {
    const one = narrow(), showPage = !one || onPage || tab !== 'found';
    el.innerHTML = `<div class="nb${one ? ' is-one' : ''}" role="dialog" aria-modal="true" aria-label="The keeper's notebook">
      <nav class="nb-ribbons">${(['found', 'queens', 'days'] as Tab[]).map((t) => `<button type="button" data-tab="${t}"${t === tab ? ' aria-current="true"' : ''}>${{ found: 'Found', queens: 'Queens', days: 'Days' }[t]}</button>`).join('')}<button type="button" class="nb-x" aria-label="Close the notebook">×</button></nav>
      ${!one || !showPage ? `<section class="nb-left"><p class="nb-eye">The keeper's notebook</p>${contents()}</section>` : ''}
      ${showPage ? `<section class="nb-right${turn ? ' is-turn' : ''}" style="--dir:${turn}">${one && tab === 'found' ? '<button type="button" class="nb-back">‹ Contents</button>' : ''}${one && tab !== 'found' ? contents() : ''}${page()}</section>` : ''}
    </div>`;
    el.querySelector<HTMLElement>('[aria-current="page"], .nb-x')?.focus({ preventScroll: true });
  };
  const close = () => { el.classList.remove('is-open'); setTimeout(() => { el.hidden = true; el.innerHTML = ''; }, 220); el.onclick = null; removeEventListener('keydown', onKey); };
  const go = (k: string, dir: number) => { key = k; onPage = true; draw(dir); };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') close();
    if (tab !== 'found') return;
    const i = ENTRIES.findIndex((x) => x.key === key);
    if (e.key === 'ArrowRight') go(ENTRIES[(i + 1) % ENTRIES.length].key, 1);
    if (e.key === 'ArrowLeft') go(ENTRIES[(i + ENTRIES.length - 1) % ENTRIES.length].key, -1);
  };
  el.onclick = (e) => {
    const t = e.target as HTMLElement;
    if (t === el || t.closest('.nb-x')) return close();
    const b = t.closest<HTMLElement>('[data-tab]');
    if (b) { tab = b.dataset.tab as Tab; onPage = false; draw(); return; }
    if (t.closest('.nb-back')) { onPage = false; draw(); return; }
    const g = t.closest<HTMLElement>('[data-go]');
    if (g) { const dir = ENTRIES.findIndex((x) => x.key === g.dataset.go) > ENTRIES.findIndex((x) => x.key === key) ? 1 : -1; go(g.dataset.go!, dir); return; }
    const c = t.closest<HTMLElement>('[data-k]');
    if (c) go(c.dataset.k!, 0);
  };
  // swipe a page to turn it
  let sx = 0;
  el.onpointerdown = (e) => { sx = e.clientX; };
  el.onpointerup = (e) => {
    const dx = e.clientX - sx;
    if (tab !== 'found' || Math.abs(dx) < 60 || !(e.target as HTMLElement).closest('.nb-right')) return;
    onKey(new KeyboardEvent('keydown', { key: dx < 0 ? 'ArrowRight' : 'ArrowLeft' }));
  };
  addEventListener('keydown', onKey);
  el.hidden = false;
  draw();
  requestAnimationFrame(() => el.classList.add('is-open'));
  return close;
}
