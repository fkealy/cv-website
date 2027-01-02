// “Finders Keepers”: the beekeeping supplies catalogue on the shed's bench, and
// bob, what things in it cost. Pollen pays for what bees make. Bob pays for what
// people make: hives, floors, traps and a suit. You start with 20, and get more by
// selling jars off the shelf. What you send for comes the next morning.
// It's set like a real company's catalogue from spring 1969: the name, plain
// words and 1 thing at a time. No jokes in the pictures, and quote marks only
// ever go round the name. It's a real booklet, the same one that's on the bench: `lift`
// takes it by its corners from there to your hands, with the shed still behind it, and
// `leaf` turns its pages, by themselves or under your finger. The drawings' recipe is in docs/looks/finders-keepers.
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
  { key: 'trap', group: 'Extras', name: 'Hornet trap', full: 'Hornet trap', price: 4, say: 'A jar that catches the first few that come close. Put it out at midday, from day 3. It costs no pollen.' },
  { key: 'suit', group: 'Clothing', name: 'Bee suit', full: 'Bee suit', price: 6, say: 'White cotton, with a hat and a veil. Bees go for dark colours, so it only comes in white. It hangs by the door, and makes no difference to the bees.' },
];
export const goodOf = (k: string) => GOODS.find((g) => g.key === k);
export const isHive = (k: string): k is HiveKind => goodOf(k)?.group === 'Hives';
/** a full jar off the shelf, and a pure one */
export const JAR_BOB = 5, PURE_BOB = 9;

/** everything they sell, in the order it goes on the front of the catalogue and the 1st poster, 3 to a row: the suit's 2 rows tall and the top bar hive's 2 wide */
export const SPREAD: GoodKey[] = ['wbc', 'national', 'suit', 'skep', 'trap', 'topbar', 'floor'];

/** bob's mark: a bee from above, in a cell. ink: the cell. The bee's cut out of it in whatever's behind, `cut` */
export const bob = (n: number | string = '', cut = 'var(--cut, #efeae0)') => `<span class="fk-bob"><svg viewBox="0 0 40 42" aria-hidden="true"><path d="M20 1L37 10.700V31.300L20 41L3 31.300V10.700z" fill="currentColor"/><g fill="${cut}"><ellipse cx="11.600" cy="17" rx="7.600" ry="4.100" transform="rotate(28 11.600 17)"/><ellipse cx="28.400" cy="17" rx="7.600" ry="4.100" transform="rotate(-28 28.400 17)"/><circle cx="20" cy="11.600" r="4"/><path d="M20 14.500c5.600 0 7.400 5 7.400 9.400 0 5.600-4.200 9.600-7.400 12.200-3.200-2.600-7.400-6.600-7.400-12.200 0-4.400 1.800-9.400 7.400-9.400z" stroke="currentColor" stroke-width="1.600"/></g><path d="M12 22.300H28M13.400 28H26.600" stroke="currentColor" stroke-width="2.500"/></svg><b>${n}</b><i> bob</i></span>`;
const NAME = '<span class="fk-name">“Finders Keepers”</span>';
/** a pencil tick, done quickly, so it doesn't stay in the box */
const TICK = '<svg class="fk-tk" viewBox="0 0 32 32" aria-hidden="true"><path pathLength="1" d="M5.500 17.200C7.600 18.900 9.700 21.700 11.300 25.200 14.700 16.600 20.300 8.700 29.500 2.300"/></svg>';
const art = (k: string) => `/assets/hive/shop/${k}.webp`;
const things = (n: number) => `${n} thing${n === 1 ? '' : 's'}`;

type At = 'cover' | 'order' | GoodKey;
export type Pt = readonly [x: number, y: number];
/** the corners of its cover on the picture of it on the bench, 0 to 1 across and down: top left, top right, bottom right, bottom left */
export const ON_BENCH: Pt[] = [[0.3013, 0.4004], [0.619, 0.3803], [0.6973, 0.5713], [0.3189, 0.5943]];
/** the transform that puts a w by h box's corners at these 4 points. Its origin has to be its top left */
export const onto = (w: number, h: number, [a, b, c, e]: Pt[]) => {
  const dx1 = b[0] - c[0], dx2 = e[0] - c[0], dx3 = a[0] - b[0] + c[0] - e[0], dy1 = b[1] - c[1], dy2 = e[1] - c[1], dy3 = a[1] - b[1] + c[1] - e[1], by = dx1 * dy2 - dx2 * dy1 || 1e-9;
  const g = (dx3 * dy2 - dx2 * dy3) / by, k = (dx1 * dy3 - dx3 * dy1) / by;
  return `matrix3d(${[(b[0] - a[0] + g * b[0]) / w, (b[1] - a[1] + g * b[1]) / w, 0, g / w, (e[0] - a[0] + k * e[0]) / h, (e[1] - a[1] + k * e[1]) / h, 0, k / h, 0, 0, 1, 0, a[0], a[1], 0, 1].map((x) => +x.toFixed(8)).join(',')})`;
};
const ease = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2);
/** how many strips a page is made of, so it can bend, and how much each bends from the last (the cover's card) */
const STRIPS = 6, BEND = 11, CARD = 3;

export type Finders = Page & {
  /** Picks it up from here, its corners on the screen, or puts it back (`out`). Null if nothing's to move, or else resolves when it's there */
  lift(from: Pt[] | null, out?: boolean): Promise<void> | null;
  /** its pictures, got ready before it's picked up */
  warm(): void;
};
export function createFinders(root: HTMLElement, d: FindersDeps): Finders {
  let at: At = 'cover', opened = false;
  const order = new Set<GoodKey>();
  root.innerHTML = '<i class="fk-dim"></i><div class="fk-hand"><div class="fk-left" aria-hidden="true"></div><div class="fk-sheet"></div></div>';
  const q = (c: string) => root.querySelector<HTMLElement>(c)!, dim = q('.fk-dim'), hand = q('.fk-hand'), left = q('.fk-left'), sheet = q('.fk-sheet');
  const moves = () => !d.still && root.clientWidth > 0;
  const goods = () => { const have = d.goods(); return GOODS.filter((g) => have[g.key]).map((g) => ({ ...g, ...have[g.key]! })); };
  type Shown = ReturnType<typeof goods>[number];
  const cost = () => goods().reduce((a, g) => a + (order.has(g.key) ? g.price : 0), 0);
  const head = (right: string) => `<header class="fk-head">${NAME}<span>${right}</span></header>`;
  /** what's stopping it being posted, if anything */
  const why = () => {
    const short = cost() - d.bob();
    return short > 0 ? `You're ${short} bob short` : !order.size ? 'Nothing ordered yet' : '';
  };
  const cell = (g: Shown) => {
    const on = order.has(g.key), name = `${g.name}, ${g.price} bob`;
    return `<li class="${on ? 'is-on' : ''}${g.has ? ' is-has' : ''}"><button type="button" class="fk-pic" data-fk-see="${g.key}" aria-label="About the ${g.full}"><img alt="" draggable="false" decoding="sync" src="${art(g.key)}"></button><b>${g.name}</b>
      ${g.has ? `<p class="fk-has">${g.has}</p>` : `<button type="button" class="fk-tick" role="checkbox" aria-checked="${on}" aria-label="${name}" data-fk-tick="${g.key}">${bob(g.price)}<span class="fk-box">${on ? TICK : ''}</span></button>`}</li>`;
  };
  /** your bob, laid out in a row, with what you're about to spend slid out of it. Any more than this and it's only a number */
  const purse = () => { const n = d.bob(), left = Math.max(0, n - cost()); return n > 0 && n <= 20 ? `<div class="fk-purse" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i class="${i < left ? '' : 'is-out'}">${bob('')}</i>`).join('')}</div>` : ''; };
  let clinks: ReturnType<typeof setTimeout>[] = [];
  /** the ones that have changed go over 1 at a time, and the number goes with them */
  const count = (was: number, now: number) => {
    clinks.forEach(clearTimeout); clinks = [];
    if (was === now || !moves()) return;
    const row = [...sheet.querySelectorAll('.fk-purse > i')], say = sheet.querySelector('[data-fk-left]'), way = now < was ? -1 : 1, n = Math.abs(now - was), gap = Math.min(48, 420 / n);
    const at_ = (k: number) => { row.forEach((x, i) => x.classList.toggle('is-out', i >= k)); if (say) say.textContent = k >= 0 ? `${k} bob left over` : ''; };
    at_(was);
    for (let i = 1; i <= n; i++) clinks.push(setTimeout(() => { at_(was + way * i); if (was + way * i >= 0) d.foley.bob(way < 0 ? i : n - i); }, 170 + i * gap));
  };
  const foot = () => {
    const stop = why(), left = d.bob() - cost();
    return `<footer class="fk-foot">${purse()}<p><span>${things(order.size)}</span><span data-fk-left>${left >= 0 ? `${left} bob left over` : ''}</span></p><button type="button" class="fk-go" data-fk-post ${stop ? 'disabled' : ''}><span>${stop || 'Post the order'}</span>${cost() ? bob(cost(), 'var(--ink)') : ''}</button></footer>`;
  };
  /** its pages, front to back */
  const all = (): At[] => ['cover', 'order', ...['Extras', 'Clothing', 'Hives'].flatMap((w) => goods().filter((g) => g.group === w).map((g) => g.key))];
  const CHEV = (way: string) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${way}"/></svg>`;
  const draw = (keep = false) => {
    const top = keep ? sheet.querySelector('.fk-body')?.scrollTop ?? 0 : 0, active = (document.activeElement as HTMLElement | null)?.closest?.('[data-fk-see], [data-fk-tick]')?.getAttributeNames().filter((x) => x.startsWith('data-fk')).map((x) => `[${x}="${(document.activeElement as HTMLElement).getAttribute(x)}"]`)[0];
    const kind = at === 'cover' || at === 'order' ? at : 'good';
    sheet.dataset.at = left.dataset.at = kind; hand.classList.toggle('is-shut', at === 'cover');
    if (at === 'cover') { sheet.innerHTML = `<button type="button" class="fk-cover" data-fk-open aria-label="Finders Keepers. Beekeeping supplies, ${d.when().toLowerCase()}. Open the catalogue">${NAME}<span class="fk-when"><span>Beekeeping supplies</span><span>${d.when()}</span></span><span class="fk-all" aria-hidden="true">${SPREAD.map((k) => `<img class="is-${k}" alt="" draggable="false" decoding="sync" src="${art(k)}">`).join('')}</span><span class="fk-open">Open it</span></button>`; left.innerHTML = ''; }
    else if (at === 'order') {
      const its = goods(), wait = d.waiting();
      sheet.innerHTML = `${head(`You have ${bob(d.bob())}`)}<div class="fk-body" data-long>${wait ? `<p class="fk-wait">${wait}</p>` : ''}${(['Everything else', 'Hives'] as const).map((w) => `<h3>${w}</h3><ul class="fk-list">${its.filter((g) => (g.group === 'Hives') === (w === 'Hives')).map(cell).join('')}</ul>`).join('')}<p class="fk-how">Sell jars from your shelf to get more bob.</p></div>${foot()}`;
      left.innerHTML = `<h3>How to order</h3><p>Tick what you want.</p><p>Post the order.</p><p>It comes to the door.</p><span class="fk-mark">${bob('', 'var(--sun)')}</span>`;
      sheet.querySelector('.fk-body')!.scrollTop = top;
    } else {
      const g = goods().find((x) => x.key === at)!, on = order.has(g.key), after = goodOf(all()[all().indexOf(at) + 1] ?? '');
      sheet.innerHTML = `${head(g.group)}<nav class="fk-nav"><button type="button" class="fk-back" data-fk-back>${CHEV('M15 5l-7 7 7 7')}All of it</button>${after ? `<button type="button" class="fk-back is-next" data-fk-next="${after.key}" aria-label="Next page: ${after.name}">${after.name}${CHEV('M9 5l7 7-7 7')}</button>` : ''}</nav><img class="fk-one" alt="" draggable="false" decoding="sync" src="${art(g.key)}"><div class="fk-about"><h3>${g.full}</h3><p>${g.say}</p></div>
        <footer class="fk-foot">${g.has ? `<p class="fk-has">${g.has}</p>` : `<button type="button" class="fk-go" data-fk-add="${g.key}"><span>${on ? 'Take it off the order' : 'Add to order'}</span>${bob(g.price, 'var(--ink)')}</button>`}</footer>`;
      left.innerHTML = `<img alt="" draggable="false" decoding="sync" src="${art(g.key)}">`;
    }
    if (active) sheet.querySelector<HTMLElement>(active)?.focus({ preventScroll: true });
  };

  // ---- turning a page ----
  type Leaf = { set(p: number): void; done(): void; p: number };
  let leaf: Leaf | null = null, raf = 0, landed: (() => void) | null = null;
  /** A page as it is now, to be looked at and nothing else. Nothing in it can move or scroll: Safari gives what does a layer
   *  of its own, and that shows from behind and comes in late */
  const copy = (e: HTMLElement) => {
    const c = e.cloneNode(true) as HTMLElement, top = e.querySelector('.fk-body')?.scrollTop ?? 0;
    c.inert = true; c.setAttribute('aria-hidden', 'true');
    c.querySelectorAll('button').forEach((b) => b.getAttributeNames().forEach((n) => { if (n.startsWith('data-fk')) b.removeAttribute(n); }));
    const body = c.querySelector<HTMLElement>('.fk-body'); if (body && top) body.style.cssText = `overflow:hidden`, body.style.setProperty('--top', `${-top}px`), body.classList.add('is-at');
    return c;
  };
  /** Turns to a page: it's there underneath straight away, and the leaf goes over (or comes back) on top of it as `set` says, 0 to 1 */
  const begin = (to: At): Leaf => {
    const fwd = all().indexOf(to) > all().indexOf(at), card = at === 'cover' || to === 'cover', w = sheet.offsetWidth, h = sheet.offsetHeight;
    const wasR = copy(sheet), wasL = copy(left);
    const one = root.clientWidth >= 640 && !matchMedia('(min-width: 900px) and (min-aspect-ratio: 5/4)').matches; // as in finders.css
    at = to; draw();
    const front = fwd ? wasR : copy(sheet), back = fwd ? copy(left) : wasL, x = (i: number) => Math.round((i * w) / STRIPS); // whole pixels, or the joins show
    const over = document.createElement('div'); over.className = 'fk-turning'; over.inert = true;
    const under = document.createElement('i'); under.className = 'fk-under';
    // what the leaf hasn't uncovered or covered yet
    if (fwd) { if (wasL.innerHTML) over.append(wasL); left.style.visibility = 'hidden'; } else over.append(wasR.cloneNode(true));
    over.append(under);
    const strips: { e: HTMLElement; a: HTMLElement; b: HTMLElement }[] = [];
    const page = document.createElement('div'); page.className = 'fk-leaf'; over.append(page);
    let into: HTMLElement = page;
    for (let i = 0; i < STRIPS; i++) {
      const e = document.createElement('div'); e.className = 'fk-strip'; e.style.cssText = `width:${x(i + 1) - x(i)}px;height:${h}px;left:${i ? x(i) - x(i - 1) : 0}px`;
      const face = (of: HTMLElement, from: number, cls: string) => { const f = document.createElement('div'), p = of.cloneNode(true) as HTMLElement, sh = document.createElement('i'); f.className = `fk-face ${cls}`; p.style.cssText = `width:${w}px;height:${h}px;left:${-from}px`; f.append(p, sh); e.append(f); return sh; };
      strips.push({ e, a: face(front, x(i), ''), b: face(back, w - x(i + 1), 'is-back') });
      into.append(e); into = e;
    }
    hand.append(over); hand.classList.toggle('is-opening', fwd && !wasL.innerHTML);
    const bend = card ? CARD : BEND;
    const it: Leaf = {
      p: 0,
      set(p) {
        it.p = p;
        const g = fwd ? p : 1 - p, b = bend * Math.sin(Math.PI * g);
        let turned = 0;
        // how far round each strip is, and so how dark. It's blended from one to the next, or the page would show its strips
        const dark = strips.map(({ e }, i) => { const by = i ? -b : -180 * g + (b * (STRIPS - 1)) / 2; turned += by; e.style.transform = `rotateY(${by.toFixed(2)}deg)`; return Math.sin((Math.min(180, Math.max(0, -turned)) * Math.PI) / 180); });
        const mid = (i: number) => ((dark[Math.max(0, i - 1)] + dark[Math.min(STRIPS - 1, i)]) / 2);
        const shade = (way: string, l: number, k: number, by: number) => `linear-gradient(${way}, rgba(42, 22, 4, ${(l * by).toFixed(3)}), rgba(42, 22, 4, ${(k * by).toFixed(3)}))`;
        strips.forEach(({ a, b: k }, i) => { a.style.background = shade('90deg', mid(i), mid(i + 1), 0.42); k.style.background = shade('270deg', mid(i), mid(i + 1), 0.3); });
        under.style.opacity = (Math.sin(Math.PI * Math.min(1, g * 1.25)) * 0.5).toFixed(3);
        if (one) page.style.opacity = String(Math.min(1, (1 - g) * 3.2)); // no room beside it to lie down in, so it goes round the back
      },
      done() { if (leaf !== it) return; cancelAnimationFrame(raf); over.remove(); hand.classList.remove('is-opening'); left.style.visibility = ''; leaf = null; const f = landed; landed = null; f?.(); },
    };
    it.set(0);
    return (leaf = it);
  };
  /** from however far it's got, the rest of the way */
  const run = (it: Leaf, to: 0 | 1, ms: number) => new Promise<void>((r) => {
    const from = it.p, t0 = performance.now(), long = Math.max(140, ms * Math.abs(to - from));
    landed = r;
    const go = (now: number) => {
      if (leaf !== it) return;
      const p = Math.min(1, Math.max(0, now - t0) / long), e = from ? 1 - (1 - p) ** 3 : ease(p);
      it.set(from + (to - from) * e);
      if (p < 1 && root.isConnected) raf = requestAnimationFrame(go); else it.done();
    };
    raf = requestAnimationFrame(go);
    setTimeout(() => it.done(), long + 700); // a page that's stalled still gets there
  });
  const turn = (to: At, ms = 680) => {
    leaf?.done();
    if (to === at) return Promise.resolve();
    if (to !== 'cover') opened = true;
    if (!moves()) { at = to; draw(); return Promise.resolve(); }
    d.foley.page(at === 'cover' || to === 'cover');
    return run(begin(to), 1, ms);
  };
  // ---- or with a finger ----
  let held: { x: number; y: number; id: number; w: number; from: At; leaf: Leaf | null; dir: number; at: number; v: number; last: number } | null = null, dragged = 0;
  hand.addEventListener('pointerdown', (e) => { if (held || lifting || posting || !moves() || (e.pointerType === 'mouse' && e.button)) return; held = { x: e.clientX, y: e.clientY, id: e.pointerId, w: sheet.offsetWidth, from: at, leaf: null, dir: 0, at: performance.now(), v: 0, last: e.clientX }; });
  root.addEventListener('pointermove', (e) => {
    const h = held; if (!h || e.pointerId !== h.id) return;
    if (e.pointerType === 'mouse' && !(e.buttons & 1)) { up(e); return; }
    const dx = e.clientX - h.x, dy = e.clientY - h.y;
    if (!h.leaf) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { held = null; return; } // that's scrolling
      if (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      leaf?.done();
      h.dir = dx < 0 ? 1 : -1; h.from = at;
      const to = all()[all().indexOf(at) + h.dir];
      if (!to) { held = null; return; }
      d.foley.rub('page', 0); h.leaf = begin(to); h.x = e.clientX; h.last = e.clientX; h.at = performance.now();
      try { hand.setPointerCapture(h.id); } catch { /* it's gone already */ }
      return;
    }
    const now = performance.now(), dt = Math.max(4, now - h.at); h.v = h.v * 0.5 + ((e.clientX - h.last) / dt) * 0.5; h.last = e.clientX; h.at = now;
    if (leaf === h.leaf) d.foley.rub('page', h.leaf.p), h.leaf.set(Math.min(0.98, Math.max(0, (-dx * h.dir) / (h.w * 1.15))));
  });
  const up = (e: PointerEvent) => {
    const h = held; if (!h || e.pointerId !== h.id) return;
    held = null;
    if (!h.leaf || leaf !== h.leaf) return;
    dragged = performance.now(); d.foley.drop();
    const goes = e.type !== 'pointercancel' && (h.leaf.p > 0.4 || (-h.v * h.dir > 0.25 && performance.now() - h.at < 120));
    if (goes) { if (at !== 'cover') opened = true; void run(h.leaf, 1, 620); }
    else void run(h.leaf, 0, 420).then(() => { at = h.from; draw(); });
  };
  root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
  root.addEventListener('click', (e) => { if (performance.now() - dragged < 350) { e.stopPropagation(); e.preventDefault(); } }, true);

  // ---- picking it up ----
  let kept: HTMLImageElement[] = [];
  const warm = () => { if (d.still || kept.length) return; kept = SPREAD.map((k) => { const i = new Image(); i.src = art(k); i.decode?.().catch(() => {}); return i; }); };
  let lifting = false, posting = false;
  const lift = (from: Pt[] | null, out = false) => (moves() && from ? carry(from, out) : null);
  const carry = async (from: Pt[], out: boolean) => {
    lifting = true; if (!out) d.foley.lift();
    if (out && at !== 'cover') { hand.classList.add('is-quick'); await turn('cover', 420); }
    hand.style.transition = 'none'; hand.style.transform = '';
    const w = hand.offsetWidth, h = hand.offsetHeight, o = root.getBoundingClientRect(), b = hand.getBoundingClientRect(), l = b.left - o.left, t = b.top - o.top;
    const a = from.map(([x, y]) => [x - l, y - t] as Pt), z: Pt[] = [[0, 0], [w, 0], [w, h], [0, h]];
    await new Promise<void>((r) => {
      const t0 = performance.now(), ms = out ? 520 : 760;
      let over = false;
      const end = () => { if (over) return; over = true; hand.style.transform = hand.style.transition = ''; dim.style.opacity = out ? '0' : ''; r(); };
      const go = (now: number) => {
        if (over) return;
        const p = Math.min(1, Math.max(0, now - t0) / ms), g = out ? 1 - ease(p) : ease(p), up_ = Math.sin(Math.PI * g) * h * 0.05;
        // the edge nearest you comes up first, which stands it up
        const near = Math.min(1, g * 1.12);
        hand.style.transform = onto(w, h, a.map((c, i) => { const k = i > 1 ? near : g; return [c[0] + (z[i][0] - c[0]) * k, c[1] + (z[i][1] - c[1]) * k - up_] as Pt; }));
        dim.style.opacity = g.toFixed(3);
        if (p < 1 && root.isConnected) requestAnimationFrame(go); else end();
      };
      go(t0); requestAnimationFrame(go);
      setTimeout(end, ms + 700);
    });
    lifting = false; hand.classList.remove('is-quick'); if (out) d.foley.drop();
    if (!out && opened) void turn('order');
  };
  /** stamped, and off it goes */
  const post = () => {
    const its = [...order], gone = () => { posting = false; order.clear(); d.send(its); draw(); };
    if (!moves()) { gone(); return; }
    posting = true;
    sheet.insertAdjacentHTML('beforeend', `<div class="fk-stamp" aria-hidden="true"><b>Posted</b></div>`);
    setTimeout(() => d.foley.stamp(), 130); // as it lands
    setTimeout(gone, 980);
  };
  /** a tick, or it's rubbed out */
  const mark = (k: GoodKey) => {
    const was = d.bob() - cost(); put(k);
    if (order.has(k)) d.foley.tick(); else d.foley.rubOut();
    return () => count(was, d.bob() - cost());
  };
  const put = (k: GoodKey) => {
    if (order.has(k)) order.delete(k);
    else order.add(k);
  };
  const focus = (s: string) => sheet.querySelector<HTMLElement>(s)?.focus({ preventScroll: true });
  root.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('button');
    if (!b || !root.contains(b)) return;
    e.stopPropagation();
    if (lifting || posting) return;
    const { fkSee, fkTick, fkAdd, fkNext } = b.dataset;
    if ('fkOpen' in b.dataset) { void turn('order'); focus('[data-fk-tick]'); }
    else if (fkSee || fkNext) { void turn((fkSee ?? fkNext) as GoodKey); focus('[data-fk-back]'); }
    else if (fkTick) { const go = mark(fkTick as GoodKey); draw(true); sheet.querySelector(`[data-fk-tick="${fkTick}"] .fk-tk`)?.classList.add('is-new'); go(); }
    else if (fkAdd) { const go = mark(fkAdd as GoodKey); void turn('order').then(go); focus(`[data-fk-tick="${fkAdd}"]`); }
    else if ('fkBack' in b.dataset) { const was = at; void turn('order'); focus(`[data-fk-see="${was}"]`); }
    else if ('fkPost' in b.dataset && !why()) post();
  });
  return {
    // seen before, it's picked up shut and falls open at the list
    open: () => { leaf?.done(); order.clear(); at = opened && !moves() ? 'order' : 'cover'; draw(); dim.style.opacity = ''; focus('[data-fk-open], [data-fk-tick]'); },
    back: () => { if (lifting || posting) return true; if (at === 'cover' || at === 'order') return false; void turn('order'); return true; },
    key: (code) => {
      const to = code === 'ArrowRight' ? 1 : code === 'ArrowLeft' ? -1 : 0, next = to && !lifting && !posting && all()[all().indexOf(at) + to];
      if (next) void turn(next);
      return !!to;
    },
    lift, warm,
  };
}
