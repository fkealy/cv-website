// Passing a run on: the wrap-up slides, the picture and its covers, and the link
import { type Breed, BREEDS, cleanName, escHTML, EURO_DAY, type HiveKind, HIVES, HORNET_DAY, type Keeper } from './catalogue';
import { loadWorld, type Queen, type Royal, type Save, type Tally } from './saves';
import { listOf, LOST, plural, WHO } from './night';

// the share card's covers, as the server draws them (src/server/hive-card.ts), and the paper each is on
// and its painting, shown in the picker until the real cover has been drawn
export const COVER_PICKS = [
  { key: 'queen', label: 'Queen', paper: '#efeae0', art: '/hive-app/card/queen-hero.webp' },
  { key: 'keeper', label: 'Keeper', paper: '#100e10', art: '/hive-app/card/keeper-stand.webp' },
  { key: 'comb', label: 'Comb', paper: '#f7c21b', art: '/hive-app/card/keeper-frame.webp' },
  { key: 'house', label: 'House', paper: '#efeae0', art: '/hive-app/card/queen-crest.webp' },
] as const;
export type CoverKey = (typeof COVER_PICKS)[number]['key'];
export const COVER_KEY = 'fk-hive-cover';

type Deps = {
  hud: HTMLElement;
  reduceMotion: boolean;
  /** the run as it stands: read when it's needed, never kept */
  run: () => { day: number; queen: Queen; place: number; peak: number; keeper: Keeper; breed: Breed; hiveKind: HiveKind; tally: Tally; lastFoe: string; colId: string; save: Save };
  places: { name: string; short: string }[];
};

export function createShare({ hud, reduceMotion, run, places: PLACES }: Deps) {
  const $ = <T extends HTMLElement>(s: string) => hud.querySelector<T>(s)!;
  // ---------------- the share card ----------------
  // The server draws it (src/server/hive-card.ts) from the run's details, saved
  // under a random id; the link and the picture both use that id
  // the whole family tree, mothers before daughters, as the card draws it
  const familyTree = () => {
    const { save, queen, place } = run();
    const line = save.line.length ? save.line : [{ id: queen.id ?? 'q', n: queen.n, mum: null, at: place, day: queen.since, col: '' } as Royal];
    const at = new Map(line.map((l, i) => [l.id, i] as const));
    const reigning = new Set(loadWorld().cols.map((c) => c.queen?.id));
    if (queen?.id) reigning.add(queen.id);
    return { tree: line.slice(-24).map((l) => ({ n: l.n, m: l.mum != null && at.has(l.mum) ? at.get(l.mum)! - Math.max(0, line.length - 24) : -1, at: l.at, day: l.day, live: reigning.has(l.id), end: l.end ?? '' })), me: queen?.id && at.has(queen.id) ? at.get(queen.id)! - Math.max(0, line.length - 24) : -1 };
  };
  const runDetails = () => { const { queen, place, peak, keeper, breed, hiveKind } = run(); return { d: daysHeld(), q: queen.n, p: place, b: peak, k: cleanName(keeper.name), kh: keeper.hair, kf: keeper.face, ks: keeper.suit, kl: keeper.looks, br: breed, h: hiveKind, ...familyTree() }; };
  // night has already moved the day on, and a lost day wasn't held: either way, the one before
  const daysHeld = () => run().day - 1;
  // who they held it against, by how far they got
  const against = () => { const d = daysHeld(); return d >= EURO_DAY ? 'wasps and two kinds of hornet' : d >= HORNET_DAY ? 'wasps and Asian hornets' : 'wasps'; };
  const shareScore = () => { const { queen, place, peak } = run(); return { n: daysHeld(), line: `${daysHeld() === 1 ? 'day' : 'days'} with the hive held`, who: `Queen ${queen.n} · ${PLACES[place].short}`, sub: `Against ${against()}. ${peak} bees at the biggest.`, q: `days=${daysHeld()}&q=${encodeURIComponent(queen.n)}&p=${place}&b=${peak}`, text: `I held the hive for ${daysHeld()} ${daysHeld() === 1 ? 'day' : 'days'} against ${against()}. Beat it.` }; };
  // the share sheet: the picture, the message, and the ways to send it
  const elSheet = $('[data-sheet]'), elSheetImg = $<HTMLImageElement>('[data-sheet-img]'), elSheetSave = $<HTMLAnchorElement>('[data-sheet-save]');
  const elSheetShare = $<HTMLButtonElement>('[data-sheet-share]'), elSheetCopy = $<HTMLButtonElement>('[data-sheet-copy]');
  let sheetFile: File | null = null, sheetText = '', sheetUrl = '', sheetFrom: HTMLElement | null = null;
  const closeSheet = () => {
    if (elSheet.hidden) return;
    elSheet.hidden = true;
    if (elSheetImg.src) URL.revokeObjectURL(elSheetImg.src);
    elSheetImg.removeAttribute('src');
    sheetFrom?.focus();
  };
  // a run shared twice gets the same id, card and link
  let lastShare: { key: string; id: Promise<string | null> } | null = null;
  let sheetDetails: unknown = null;
  const saveRun = async (body: string) => {
    try {
      const r = await fetch('/hive/api/share', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
      return r.ok ? ((await r.json()) as { id: string }).id : null;
    } catch { return null; }
  };
  const share = async () => {
    const s = shareScore();
    sheetFrom = document.activeElement as HTMLElement | null;
    sheetText = s.text;
    sheetFile = null;
    const key = JSON.stringify(runDetails());
    if (lastShare?.key !== key) lastShare = { key, id: saveRun(key) };
    const mine = lastShare;
    sheetDetails = JSON.parse(key);
    $('[data-sheet-msg]').textContent = s.text;
    $('[data-sheet-url]').textContent = 'Making your card…';
    elSheetCopy.textContent = 'Copy link';
    elSheetShare.hidden = !navigator.share;
    elSheetSave.hidden = true;
    // the link has to exist before it can be sent
    elSheetCopy.disabled = elSheetShare.disabled = true;
    elSheet.hidden = false;
    $('[data-sheet-close]').focus();
    sheetId = '';
    const id = await mine.id;
    if (lastShare !== mine || elSheet.hidden) return;
    // no server to save it (offline, say): the plain link still works, without a card
    sheetUrl = id ? `${location.origin}/hive/?s=${id}` : `${location.origin}/hive/?${s.q}`;
    $('[data-sheet-url]').textContent = sheetUrl.replace(/^https?:\/\//, '');
    elSheetCopy.disabled = elSheetShare.disabled = false;
    if (!id) return;
    if (thumbsFor !== id) resetThumbs(id);
    sheetId = id;
    showCover(cover).then(() => drawThumbs(id));
  };
  // ---- the covers: one picked, drawn here in the browser the first time, then kept ----
  let cover: CoverKey = (() => { try { const c = localStorage.getItem(COVER_KEY); return COVER_PICKS.some((p) => p.key === c) ? (c as CoverKey) : 'queen'; } catch { return 'queen'; } })();
  let sheetId = '';
  const coverPics = new Map<string, Promise<Blob | null>>();
  const elSheetPic = $('[data-sheet-pic]');
  const markCover = () => elSheet.querySelectorAll<HTMLButtonElement>('[data-cover]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cover === cover)));
  markCover();
  // each button shows its cover: the painting on its paper at first, then the
  // real cover, drawn one after another once the picked one is up
  const thumbUrls: string[] = [];
  let thumbsFor = '';
  const thumbOf = (c: CoverKey) => elSheet.querySelector<HTMLImageElement>(`[data-cover="${c}"] [data-cover-thumb]`)!;
  const resetThumbs = (id: string) => {
    thumbsFor = id;
    thumbUrls.splice(0).forEach((u) => URL.revokeObjectURL(u));
    COVER_PICKS.forEach((p) => { const t = thumbOf(p.key); t.src = p.art; t.parentElement!.classList.remove('is-real'); });
  };
  const setThumb = (c: CoverKey, pic: Blob) => {
    const t = thumbOf(c);
    if (t.parentElement!.classList.contains('is-real')) return;
    const u = URL.createObjectURL(pic);
    thumbUrls.push(u);
    t.src = u;
    t.parentElement!.classList.add('is-real');
  };
  const coverPic = (id: string, c: CoverKey) => {
    const key = `${id}-${c}`;
    if (!coverPics.has(key)) { const d = sheetDetails; coverPics.set(key, import('../hive-card-draw').then((m) => m.drawCover(id, d, c)).catch(() => null)); }
    return coverPics.get(key)!;
  };
  const drawThumbs = async (id: string) => {
    for (const p of COVER_PICKS) {
      if (sheetId !== id || elSheet.hidden) return;
      const pic = await coverPic(id, p.key);
      if (pic && sheetId === id) setThumb(p.key, pic);
    }
  };
  const showCover = async (c: CoverKey) => {
    cover = c;
    try { localStorage.setItem(COVER_KEY, c); } catch { /* private mode */ }
    markCover();
    const id = sheetId;
    if (!id) return;
    const key = `${id}-${c}`;
    const drawing = coverPic(id, c);
    elSheetPic.classList.add('is-loading');
    sheetFile = null;
    elSheetSave.hidden = true;
    const pic = await drawing;
    if (!pic) coverPics.delete(key); // try again next time
    else if (sheetId === id) setThumb(c, pic);
    // they may have picked another, or closed it, while this one was drawn
    if (cover !== c || sheetId !== id || elSheet.hidden) return;
    elSheetPic.classList.remove('is-loading');
    if (!pic) return;
    const s = shareScore();
    sheetFile = new File([pic], `hold-the-hive-${s.n}-${c}-${id}.jpg`, { type: 'image/jpeg' });
    if (elSheetImg.src) URL.revokeObjectURL(elSheetImg.src);
    const url = URL.createObjectURL(pic);
    elSheetImg.src = url;
    elSheetImg.alt = `Hold the hive, the ${c} cover: ${s.n} ${s.line}. ${s.who}. Card ${id}.`;
    elSheetSave.href = url;
    elSheetSave.download = sheetFile.name;
    elSheetSave.hidden = false;
  };
  elSheet.querySelectorAll<HTMLButtonElement>('[data-cover]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.cover !== cover) showCover(b.dataset.cover as CoverKey); }));
  elSheetShare.addEventListener('click', async () => {
    try {
      if (sheetFile && navigator.canShare?.({ files: [sheetFile] })) await navigator.share({ files: [sheetFile], text: `${sheetText} ${sheetUrl}` });
      else await navigator.share({ text: sheetText, url: sheetUrl });
      closeSheet();
    } catch { /* they changed their mind */ }
  });
  elSheetCopy.addEventListener('click', async () => {
    const all = `${sheetText} ${sheetUrl}`;
    try { await navigator.clipboard.writeText(all); elSheetCopy.textContent = 'Copied'; return; } catch { /* older browsers, or no focus */ }
    const ta = Object.assign(document.createElement('textarea'), { value: all });
    ta.style.cssText = 'position:fixed;opacity:0';
    elSheet.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    if (ok) { elSheetCopy.textContent = 'Copied'; return; }
    // last resort: select the link so it can be copied by hand
    getSelection()?.selectAllChildren($('[data-sheet-url]'));
    elSheetCopy.textContent = 'Link selected';
  });
  $('[data-sheet-close]').addEventListener('click', closeSheet);
  elSheet.addEventListener('click', (e) => { if (e.target === elSheet) closeSheet(); });
  elSheet.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); closeSheet(); return; }
    if (e.key !== 'Tab') return;
    // keep focus inside the sheet
    const f = [...elSheet.querySelectorAll<HTMLElement>('button:not([hidden]), a[href]')];
    const i = f.indexOf(document.activeElement as HTMLElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
  });

  // ---------------- the wrap-up: a run in five slides, then the cover ----------------
  // Each slide is one number, printed like the covers, with a true thing about bees
  // under it. They move on by themselves (the bar along the top is the clock), a
  // tap on the left goes back, and holding anywhere stops the clock
  const elWrap = $('[data-wrap]'), elWrapStage = $('[data-wrap-stage]'), elWrapBars = $('[data-wrap-bars]');
  const WRAP_MS = 5200;
  type Slide = { paper: string; ink: string; under: string; dim: string; art?: string; tag: string; n?: number; label?: string; line: string; extra?: string; fact?: string; end?: boolean };
  let slides: Slide[] = [], slideAt = 0, wrapFrom: HTMLElement | null = null;
  const wrapSlides = (): Slide[] => {
    const { keeper, tally, save, colId, queen, place, lastFoe, day, breed, hiveKind, peak } = run();
    const d = daysHeld(), keeperName = escHTML(cleanName(keeper.name));
    const came = Object.entries(tally.came).filter(([k, n]) => k in WHO && n > 0).sort((x, y) => y[1] - x[1]);
    const cameLine = came.length ? `${listOf(came.slice(0, 3).map(([k, n]) => `${n.toLocaleString('en-GB')} ${WHO[k][n === 1 ? 0 : 1]}`))} came for the hive.` : 'Nothing much came for the hive.';
    const mine = save.fallen.filter((f) => f.col === colId);
    const fell = mine.find((f) => f.how === LOST) ?? mine[0];
    const lost = tally.lost;
    return [
      { paper: '#efeae0', ink: '#141013', under: '#f7c21b', dim: '#6f6a64', art: '/hive-app/card/queen-hero.webp', tag: 'Your run', n: d, label: d === 1 ? 'Day held' : 'Days held', line: `Queen ${escHTML(queen.n)}'s colony, ${place === 1 ? 'on' : place === 3 ? 'at' : 'in'} ${PLACES[place].name}. The ${lastFoe} got in on day ${day}.`, fact: 'In summer a worker bee lives about six weeks, and works for most of them.' },
      { paper: '#100e10', ink: '#f2efe8', under: '#f0612a', dim: '#8f8a84', art: '/hive-app/card/keeper-stand.webp', tag: 'The afternoons', n: tally.down, label: 'Brought down', line: cameLine, fact: "A honeybee's sting is barbed. In your skin it stays put and she dies. In a wasp she can pull it out and go again." },
      { paper: '#f7c21b', ink: '#141013', under: '#f0612a', dim: '#5a4310', art: '/hive-app/card/keeper-frame.webp', tag: 'The mornings', n: tally.honey, label: 'Honey made', line: `${BREEDS[breed].many} in a ${HIVES[hiveKind].short}${keeperName ? `, kept by ${keeperName}` : ''}.`, fact: 'One bee makes about a twelfth of a teaspoon of honey in her whole life.' },
      { paper: '#f0612a', ink: '#141013', under: '#f7c21b', dim: '#4a1d0c', art: '/hive-app/card/queen-crest.webp', tag: 'The nights', n: tally.raised, label: tally.raised === 1 ? 'Bee raised' : 'Bees raised', line: `${lost ? `${plural(lost, 'bee')} lost` : 'Not one bee lost'}. ${plural(peak, 'bee')} at the biggest.`,
        extra: fell ? `<p class="hg-ws-mem"><span>Remembered</span><b>${escHTML(fell.n)}</b>${plural(fell.age, 'day')} old. ${escHTML(fell.how)}${fell.at !== undefined ? `, ${PLACES[fell.at]?.short ?? ''}` : ''}, day ${fell.day}.</p>` : '', fact: 'In high summer a queen can lay 2,000 eggs a day.' },
      { paper: '#100e10', ink: '#f2efe8', under: '#f0612a', dim: '#8f8a84', tag: 'Hold the hive', line: 'Pick a cover and send it to someone who thinks they would last longer.', end: true },
    ];
  };
  const slideHTML = (sl: Slide, i: number) => {
    const { tally } = run();
    const style = `--paper:${sl.paper};--ink:${sl.ink};--under:${sl.under};--dim:${sl.dim}`;
    if (sl.end) {
      const nums: [number, string][] = [[daysHeld(), 'days held'], [tally.down, 'brought down'], [tally.honey, 'honey made'], [tally.raised, 'bees raised']];
      return `<section class="hg-ws is-end" style="${style}" aria-roledescription="slide" aria-label="${i + 1} of ${slides.length}">
        <p class="hg-ws-tag" style="--i:0">${sl.tag}</p>
        <h2 class="hg-ws-h" style="--i:1">Pass it on<span class="dot">.</span></h2>
        <dl class="hg-ws-sum" style="--i:2">${nums.map(([n, l]) => `<div><dt>${l}</dt><dd>${n.toLocaleString('en-GB')}</dd></div>`).join('')}</dl>
        <p class="hg-ws-line" style="--i:3">${sl.line}</p>
        <div class="hg-ws-btns" style="--i:4"><button type="button" class="hg-primary" data-wrap-cover>Make your cover</button><button type="button" data-wrap-done>Done</button></div>
        <i class="hg-ws-tape" aria-hidden="true"></i>
      </section>`;
    }
    return `<section class="hg-ws" style="${style}" aria-roledescription="slide" aria-label="${i + 1} of ${slides.length}">
      ${sl.art ? `<img class="hg-ws-art" src="${sl.art}" alt="" decoding="async">` : ''}
      <p class="hg-ws-tag" style="--i:0">${sl.tag}<span>${String(i + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}</span></p>
      <p class="hg-ws-n" style="--i:1"><b data-n="${sl.n}">${(sl.n ?? 0).toLocaleString('en-GB')}</b></p>
      <p class="hg-ws-label" style="--i:2">“${sl.label}”</p>
      <p class="hg-ws-line" style="--i:3">${sl.line}</p>
      ${sl.extra ?? ''}
      ${sl.fact ? `<p class="hg-ws-fact" style="--i:5"><span>Bee fact</span>${sl.fact}</p>` : ''}
      <i class="hg-ws-tape" aria-hidden="true"></i>
    </section>`;
  };
  const countUp = (el: HTMLElement, to: number) => {
    if (reduceMotion || to <= 0) { el.textContent = to.toLocaleString('en-GB'); return; }
    const t0 = performance.now() + 250, dur = Math.min(1400, 600 + to * 8);
    const step = (now: number) => {
      if (!el.isConnected) return;
      const k = Math.max(0, Math.min(1, (now - t0) / dur));
      el.textContent = Math.round(to * (1 - (1 - k) ** 4)).toLocaleString('en-GB');
      if (k < 1) requestAnimationFrame(step);
    };
    el.textContent = '0';
    requestAnimationFrame(step);
  };
  const showSlide = (i: number) => {
    slideAt = Math.max(0, Math.min(slides.length - 1, i));
    const sl = slides[slideAt];
    elWrapStage.innerHTML = slideHTML(sl, slideAt);
    elWrap.classList.toggle('is-end', !!sl.end);
    $('[data-wrap-deck]').style.setProperty('--deck-ink', sl.ink);
    elWrapBars.querySelectorAll('i').forEach((b, j) => { b.className = j < slideAt || (sl.end && j === slideAt) ? 'is-done' : j === slideAt ? 'is-on' : ''; });
    const n = elWrapStage.querySelector<HTMLElement>('[data-n]');
    if (n) countUp(n, Number(n.dataset.n));
    // the finale's buttons take the focus; on the others it stays on the deck
    if (sl.end) elWrapStage.querySelector<HTMLElement>('[data-wrap-cover]')?.focus();
    elWrapStage.querySelector('[data-wrap-cover]')?.addEventListener('click', (e) => { e.stopPropagation(); closeWrap(false); share(); });
    elWrapStage.querySelector('[data-wrap-done]')?.addEventListener('click', (e) => { e.stopPropagation(); closeWrap(); });
  };
  const openWrap = () => {
    if (daysHeld() < 1) return;
    wrapFrom = document.activeElement as HTMLElement | null;
    slides = wrapSlides();
    elWrapBars.innerHTML = slides.map(() => `<i style="--ms:${WRAP_MS}ms"></i>`).join('');
    elWrap.classList.toggle('is-still', reduceMotion);
    elWrap.hidden = false;
    showSlide(0);
    $<HTMLButtonElement>('[data-wrap-next]').focus();
  };
  const closeWrap = (refocus = true) => {
    if (elWrap.hidden) return;
    elWrap.hidden = true;
    elWrapStage.innerHTML = '';
    if (refocus) (wrapFrom?.isConnected ? wrapFrom : hud.querySelector<HTMLElement>('[data-over-share]'))?.focus();
  };
  const nextSlide = () => { if (slideAt < slides.length - 1) showSlide(slideAt + 1); };
  const prevSlide = () => showSlide(slideAt - 1);
  // the bar filling up is the clock: when it's full, on to the next
  elWrapBars.addEventListener('animationend', (e) => { if ((e.target as HTMLElement).classList.contains('is-on')) nextSlide(); });
  // holding stops the clock; a long hold isn't a tap
  let heldAt = 0;
  const hold = (on: boolean) => elWrap.classList.toggle('is-held', on);
  elWrap.querySelectorAll<HTMLButtonElement>('.hg-wrap-tap').forEach((b) => {
    b.addEventListener('pointerdown', () => { heldAt = performance.now(); hold(true); });
    b.addEventListener('pointerup', () => hold(false));
    b.addEventListener('pointerleave', () => hold(false));
    b.addEventListener('pointercancel', () => hold(false));
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      if (heldAt && performance.now() - heldAt > 350) { heldAt = 0; return; }
      heldAt = 0;
      if (b.dataset.wrapPrev !== undefined) prevSlide(); else nextSlide();
    });
  });
  $('[data-wrap-close]').addEventListener('click', (e) => { e.stopPropagation(); closeWrap(); });
  elWrap.addEventListener('click', (e) => { e.stopPropagation(); if (e.target === elWrap) closeWrap(); });
  elWrap.addEventListener('keydown', (e) => {
    e.stopPropagation(); // none of it reaches the swarm
    if (e.key === 'Escape') { e.preventDefault(); closeWrap(); return; }
    if (e.key === 'ArrowRight') { e.preventDefault(); nextSlide(); return; }
    if (e.key === 'ArrowLeft') { e.preventDefault(); prevSlide(); return; }
    if (e.key !== 'Tab') return;
    const f = [...elWrap.querySelectorAll<HTMLElement>('button')].filter((b) => b.offsetParent);
    const i = f.indexOf(document.activeElement as HTMLElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
  });
  elWrap.addEventListener('keyup', (e) => e.stopPropagation());
  // the end of a hive: her run told first, with the cover at the end of it. A first day has nothing to tell
  const shareRun = () => { if (daysHeld() < 1) share(); else openWrap(); };

  return { share, shareRun };
}
