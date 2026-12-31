// “Finders Keepers”: the beekeeping supplies catalogue on the shed's bench, and
// bob, what things in it cost. Honey pays for what bees make. Bob pays for what
// people make: hives, floors, traps and a suit. You start with 20, and get more by
// selling jars off the shelf. What you send for comes the next morning.
// It's set like a real company's catalogue from spring 1969: the name, plain
// words and 1 thing at a time. No jokes in the pictures, and quote marks only
// ever go round the name. The drawings' recipe is in docs/looks/finders-keepers.
import type { HiveKind } from './catalogue';
import type { FindersDeps, Page } from './pages';

export type GoodKey = HiveKind | 'floor' | 'trap' | 'suit';
export type Good = { key: GoodKey; group: 'Hives' | 'Extras' | 'Clothing'; name: string; full: string; price: number; say: string };
/** what you walk in with */
export const POCKET = 20;
export const GOODS: Good[] = [
  { key: 'national', group: 'Hives', name: 'National', full: 'National hive', price: 10, say: 'The box most people start with. Flat metal roof, and room to add more boxes as the colony grows.' },
  { key: 'wbc', group: 'Hives', name: 'WBC', full: 'WBC hive', price: 16, say: 'The white one with the pointed roof. It has 2 walls, so it takes 15% less damage. There\'s room for 1 fewer ring of defences.' },
  { key: 'skep', group: 'Hives', name: 'Skep', full: 'Straw skep', price: 6, say: "Woven straw, the old way. It fills up sooner, so new queens come sooner. You can't open it to look for mites." },
  { key: 'topbar', group: 'Hives', name: 'Top bar', full: 'Top bar hive', price: 14, say: 'A long box with bars across the top. You get 1 extra bee every night, and 10% less honey from nectar.' },
  { key: 'floor', group: 'Extras', name: 'Mesh floor', full: 'Mesh floor', price: 5, say: "Mites that fall off the bees drop through it and can't climb back. They build up 30% slower in every hive you have." },
  { key: 'trap', group: 'Extras', name: 'Hornet trap', full: 'Hornet trap', price: 4, say: 'A jar that catches the first few that come close. Put it out at midday, from day 3. It costs no honey.' },
  { key: 'suit', group: 'Clothing', name: 'Bee suit', full: 'Bee suit', price: 6, say: 'White cotton, with a hat and a veil. Bees go for dark colours, so it only comes in white. It hangs by the door, and makes no difference to the bees.' },
];
export const goodOf = (k: string) => GOODS.find((g) => g.key === k);
export const isHive = (k: string): k is HiveKind => goodOf(k)?.group === 'Hives';
/** a full jar off the shelf, and a pure one */
export const JAR_BOB = 5, PURE_BOB = 9;

/** bob's mark: a bee from above, in a cell. ink: the cell. The bee's cut out of it in whatever's behind, `cut` */
export const bob = (n: number | string = '', cut = 'var(--cut, #efeae0)') => `<span class="fk-bob"><svg viewBox="0 0 40 42" aria-hidden="true"><path d="M20 1L37 10.700V31.300L20 41L3 31.300V10.700z" fill="currentColor"/><g fill="${cut}"><ellipse cx="11.600" cy="17" rx="7.600" ry="4.100" transform="rotate(28 11.600 17)"/><ellipse cx="28.400" cy="17" rx="7.600" ry="4.100" transform="rotate(-28 28.400 17)"/><circle cx="20" cy="11.600" r="4"/><path d="M20 14.500c5.600 0 7.400 5 7.400 9.400 0 5.600-4.200 9.600-7.400 12.200-3.200-2.600-7.400-6.600-7.400-12.200 0-4.400 1.800-9.400 7.400-9.400z" stroke="currentColor" stroke-width="1.600"/></g><path d="M12 22.300H28M13.400 28H26.600" stroke="currentColor" stroke-width="2.500"/></svg><b>${n}</b><i> bob</i></span>`;
const NAME = '<span class="fk-name">“Finders Keepers”</span>';
const TICK = '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 9.500L7.500 14 15.500 4"/></svg>';
const art = (k: string) => `/assets/hive/shop/${k}.webp`;
const things = (n: number) => `${n} thing${n === 1 ? '' : 's'}`;

export function createFinders(root: HTMLElement, d: FindersDeps): Page {
  let at: 'cover' | 'order' | GoodKey = 'cover', opened = false;
  const order = new Set<GoodKey>();
  const goods = () => { const have = d.goods(); return GOODS.filter((g) => have[g.key]).map((g) => ({ ...g, ...have[g.key]! })); };
  type Shown = ReturnType<typeof goods>[number];
  const cost = () => goods().reduce((a, g) => a + (order.has(g.key) ? g.price : 0), 0);
  const head = (right: string) => `<header class="fk-head">${NAME}<span>${right}</span></header>`;
  /** what's stopping it being posted, if anything */
  const why = () => {
    const short = cost() - d.bob();
    return short > 0 ? `You're ${short} bob short` : !order.size ? (d.first ? 'Pick a hive' : 'Nothing ordered yet') : d.first && ![...order].some(isHive) ? 'You need a hive too' : '';
  };
  const cell = (g: Shown) => {
    const on = order.has(g.key), name = `${g.name}, ${g.price} bob`;
    return `<li class="${on ? 'is-on' : ''}${g.has ? ' is-has' : ''}"><button type="button" class="fk-pic" data-fk-see="${g.key}" aria-label="About the ${g.full}"><img alt="" draggable="false" src="${art(g.key)}"></button><b>${g.name}</b>
      ${g.has ? `<p class="fk-has">${g.has}</p>` : `<button type="button" class="fk-tick" role="checkbox" aria-checked="${on}" aria-label="${name}" data-fk-tick="${g.key}">${bob(g.price)}<span class="fk-box">${on ? TICK : ''}</span></button>`}</li>`;
  };
  const foot = () => {
    const stop = why(), left = d.bob() - cost();
    return `<footer class="fk-foot"><p><span>${things(order.size)}</span><span>${left >= 0 ? `${left} bob left over` : ''}</span></p><button type="button" class="fk-go" data-fk-post ${stop ? 'disabled' : ''}><span>${stop || 'Post the order'}</span>${cost() ? bob(cost(), 'var(--ink)') : ''}</button></footer>`;
  };
  const draw = (keep = false) => {
    const top = keep ? root.querySelector('.fk-body')?.scrollTop ?? 0 : 0, active = (document.activeElement as HTMLElement | null)?.closest?.('[data-fk-see], [data-fk-tick]')?.getAttributeNames().filter((x) => x.startsWith('data-fk')).map((x) => `[${x}="${(document.activeElement as HTMLElement).getAttribute(x)}"]`)[0];
    root.dataset.at = at === 'cover' || at === 'order' ? at : 'good';
    if (at === 'cover') root.innerHTML = `<div class="fk-sheet"><button type="button" class="fk-cover" data-fk-open aria-label="Finders Keepers. Beekeeping supplies, spring 1969. Open the catalogue">${NAME}<span class="fk-when"><span>Beekeeping supplies</span><span>Spring 1969</span></span><img alt="" draggable="false" src="${art('cover')}"><span class="fk-open">Open it</span></button></div>`;
    else if (at === 'order') {
      const all = goods(), wait = d.waiting();
      root.innerHTML = `<div class="fk-sheet">${head(`You have ${bob(d.bob())}`)}<div class="fk-body" data-long>${wait ? `<p class="fk-wait">${wait}</p>` : ''}${(d.first ? (['Hives', 'Clothing', 'Extras'] as const) : (['Extras', 'Clothing', 'Hives'] as const)).map((w) => `<h3>${w}</h3><ul class="fk-list">${all.filter((g) => g.group === w).map(cell).join('')}</ul>`).join('')}${d.first ? '' : `<p class="fk-how">Sell jars from your shelf to get more bob.</p>`}</div>${foot()}</div>`;
      root.querySelector('.fk-body')!.scrollTop = top;
    } else {
      const g = goods().find((x) => x.key === at)!, on = order.has(g.key);
      root.innerHTML = `<div class="fk-sheet">${head(g.group)}<button type="button" class="fk-back" data-fk-back><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>All of it</button><img class="fk-one" alt="" draggable="false" src="${art(g.key)}"><div class="fk-about"><h3>${g.full}</h3><p>${g.say}</p></div>
        <footer class="fk-foot">${g.has ? `<p class="fk-has">${g.has}</p>` : `<button type="button" class="fk-go" data-fk-add="${g.key}"><span>${on ? 'Take it off the order' : 'Add to order'}</span>${bob(g.price, 'var(--ink)')}</button>`}</footer></div>`;
    }
    if (active) root.querySelector<HTMLElement>(active)?.focus({ preventScroll: true });
  };
  const put = (k: GoodKey) => {
    if (order.has(k)) order.delete(k);
    else { if (d.first && isHive(k)) [...order].filter(isHive).forEach((x) => order.delete(x)); order.add(k); } // 1 box of bees, so 1 hive
  };
  const focus = (s: string) => root.querySelector<HTMLElement>(s)?.focus({ preventScroll: true });
  root.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('button');
    if (!b || !root.contains(b)) return;
    e.stopPropagation();
    const { fkSee, fkTick, fkAdd } = b.dataset;
    if ('fkOpen' in b.dataset) { opened = true; at = 'order'; draw(); focus('[data-fk-tick]'); }
    else if (fkSee) { at = fkSee as GoodKey; draw(); focus('[data-fk-back]'); }
    else if (fkTick) { put(fkTick as GoodKey); draw(true); }
    else if (fkAdd) { put(fkAdd as GoodKey); at = 'order'; draw(); focus(`[data-fk-tick="${fkAdd}"]`); }
    else if ('fkBack' in b.dataset) { const was = at; at = 'order'; draw(); focus(`[data-fk-see="${was}"]`); }
    else if ('fkPost' in b.dataset && !why()) { const all = [...order]; order.clear(); d.send(all); if (!d.first) draw(); }
  });
  return {
    open: () => { order.clear(); at = opened ? 'order' : 'cover'; draw(); focus('[data-fk-open], [data-fk-tick]'); },
    back: () => { if (at === 'cover' || at === 'order') return false; at = 'order'; draw(); return true; },
    key: () => false,
  };
}
