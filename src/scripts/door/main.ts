// Hold the hive, the 3D slice: rules (./rules.ts, ./meadow.ts), the 3D view
// (./view.ts), the notebook (./book.ts) and this, the glue. It runs the day:
//   dawn       the first time, you set the hive down and turn its door
//              (./site.ts reads the spot); after that the sun just comes up
//   morning    fly the swarm out over the meadow for nectar
//   midday     the roof comes off and the nectar goes into the comb as honey;
//              then, zoomed out, you can put out wasp traps or fit a reducer
//   afternoon  the wasps come and you fly the guards at the door
//   evening    the tally, and honey spent on the hive itself
// Nothing is bought from a menu: what you can buy shows on the hive as a pale
// ghost of itself with its price, and you tap it. The notebook sits on a log
// by the hive. ?fight skips to the fight, ?new starts over, ?fps shows numbers,
// ?day=N makes the morning N seconds long.
import { createFight, alive } from './rules';
import { createDoorView, ISLE_R, type Part } from './view';
import { createMeadow, relocate } from './meadow';
import { readSite, siteEffects, sayReading, SPOTS, doorDir, type Reading } from './site';
import { load, store, wipe, newQueen, reigning, entry, type Save } from './book';
import { openBook } from './notebook';

type Phase = 'place' | 'dawn' | 'morning' | 'midday' | 'shop' | 'afternoon' | 'evening';
// Balanced on a full morning: about 300 to 390 nectar (./meadow.ts, flown by bots at each spot), so
// about 25 honey a day, 36 with the super. A trap pays for itself if it keeps one wasp out of the door
// (each one in takes 3); for an average player the reducer comes on day 2, the super on day 4, the brood box on day 7.
const PRICE = { brood: 80, super: 50, reducer: 35, trap: 8 };
const RATE = 0.07, RATE_SUPER = 0.1, STOLEN = 3;
const TURN = Math.PI / 4;

export function startDoor(root: HTMLElement) {
  const q = new URLSearchParams(location.search);
  if (q.has('new')) { wipe(); q.delete('new'); history.replaceState(null, '', location.pathname + (q.size ? '?' + q : '')); }
  const save: Save = load();
  const F = createFight({ control: 'drag' });
  const Mo = createMeadow(q.has('day') ? Number(q.get('day')) || 90 : 90);
  const canvas = root.querySelector<HTMLCanvasElement>('.dr-gl')!;
  let V: ReturnType<typeof createDoorView>;
  try { V = createDoorView(canvas, F); } catch {
    root.querySelector<HTMLElement>('.dr-nogl')!.hidden = false;
    return;
  }

  const $ = <T extends HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const hud = {
    wave: $('.dr-wave'), guards: $('.dr-guards b'), lives: $('.dr-lives'), heat: $<HTMLButtonElement>('.dr-heat'), hint: $('.dr-hint'),
    banner: $('.dr-banner'), pops: $('.dr-pops'), stats: $('.dr-stats'), stick: $('.dr-stick'), tags: $('.dr-tags'), honey: $('.dr-honey b'),
    say: $('.dr-say'), root, toast: $<HTMLButtonElement>('.dr-toast'), book: $('.dr-book'),
  };
  const desk = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches || q.has('static');
  const label = $('.dr-guards small');
  let phase: Phase = 'place';
  /** what's running underneath: the meadow, the fight, or just the hive standing there */
  const sim = () => (phase === 'morning' ? 'meadow' : phase === 'afternoon' ? 'fight' : 'still');

  // ---------- words over the world ----------
  const pop = (px: number, py: number, text: string, cls = '') => {
    const s = V.toScreen(px, py), el = document.createElement('span');
    el.className = 'dr-pop ' + cls; el.textContent = text;
    el.style.left = Math.max(70, Math.min(innerWidth - 70, s.x)) + 'px'; el.style.top = s.y + 'px';
    hud.pops.append(el);
    setTimeout(() => el.remove(), 1100);
  };
  let bannerT = 0;
  const banner = (text: string, cls = '') => {
    hud.banner.textContent = text; hud.banner.className = 'dr-banner is-on ' + cls;
    clearTimeout(bannerT); bannerT = window.setTimeout(() => { hud.banner.className = 'dr-banner'; }, 1400);
  };
  const say = (text: string) => { hud.say.textContent = text; hud.say.classList.toggle('is-on', !!text); };
  const buzz = (ms: number) => { try { navigator.vibrate?.(ms); } catch { /* not allowed yet */ } };
  const showHoney = () => { hud.honey.textContent = String(save.honey); afford(); };
  const bumpHoney = () => { showHoney(); hud.honey.classList.remove('is-bump'); void hud.honey.offsetWidth; hud.honey.classList.add('is-bump'); };

  // ---------- tags: labels that sit on things in the world, and buttons that are those things ----------
  type Tag = { el: HTMLElement; at: () => { x: number; y: number; z: number } };
  let tags: Tag[] = [];
  const clearTags = () => { for (const t of tags) t.el.remove(); tags = []; };
  const tag = (html: string, at: Tag['at'], on?: () => void, cls = '') => {
    const el = document.createElement(on ? 'button' : 'div');
    if (on) (el as HTMLButtonElement).type = 'button';
    el.className = 'dr-tag ' + cls; el.innerHTML = html;
    if (on) el.addEventListener('click', (e) => { e.stopPropagation(); on(); });
    hud.tags.append(el); tags.push({ el, at });
    return el;
  };
  const placeTags = () => {
    const pins: { el: HTMLElement; x: number; y: number; w: number; h: number }[] = [];
    for (const t of tags) {
      const a = t.at(), p = V.project(a as any);
      t.el.style.visibility = p.on ? '' : 'hidden';
      if (t.el.classList.contains('is-pin') && t.el.offsetWidth) { pins.push({ el: t.el, x: p.x, y: p.y, w: t.el.offsetWidth, h: t.el.offsetHeight }); continue; }
      t.el.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px)`;
    }
    // the spot tags mustn't hide each other: top to bottom, any that would sit on one above drops below it
    pins.sort((a, b) => a.y - b.y);
    pins.forEach((p, i) => {
      for (let j = 0; j < i; j++) { const o = pins[j]; if (p.x < o.x + o.w && o.x < p.x + p.w && p.y < o.y + o.h + 3) p.y = o.y + o.h + 3; }
      // hung off the stake a little to the right, at a tilt
      p.el.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px) translate(0.35rem, -0.3rem) rotate(var(--r, -3deg))`;
    });
  };

  // ---------- the notebook ----------
  let toastKey = '', toastT = 0;
  /** a page filled in: it goes in the save, and a note pops up that you can tap to read it */
  const find = (key: string) => {
    if (save.found.includes(key)) return;
    save.found.push(key); store(save);
    const e = entry(key); if (!e) return;
    toastKey = key;
    hud.toast.innerHTML = `<i style="--c:${e.col}"></i><span><small>"IN THE NOTEBOOK"</small><b>${e.name}</b></span>`;
    hud.toast.classList.add('is-on');
    clearTimeout(toastT); toastT = window.setTimeout(() => hud.toast.classList.remove('is-on'), 3600);
  };
  let closeBook: (() => void) | null = null;
  const book = (o: Parameters<typeof openBook>[2] = {}) => { closeBook = openBook(hud.book, save, o); };
  hud.toast.addEventListener('click', () => { hud.toast.classList.remove('is-on'); book({ tab: 'found', key: toastKey }); });
  const bookTag = () => tag('<b>Notebook</b>', () => V.hive.anchor('book'), () => book(), 'is-book');

  // ---------- buying: a ghost of the thing with its price on it; tap to have it ----------
  // what you can afford glows and says so; what you can't is greyed, with how much more honey it needs
  const offers: { el: HTMLElement; p: Part; price: number }[] = [];
  const afford = () => {
    for (let i = offers.length - 1; i >= 0; i--) {
      const o = offers[i];
      if (!o.el.isConnected) { offers.splice(i, 1); continue; }
      const can = save.honey >= o.price;
      o.el.classList.toggle('is-short', !can);
      o.el.style.setProperty('--have', String(Math.min(1, save.honey / o.price)));
      o.el.querySelector('em')!.textContent = can ? 'Tap to buy' : `Need ${o.price - save.honey} more`;
      o.el.setAttribute('aria-label', `${o.el.querySelector('b')!.textContent}, ${o.price} honey. ${can ? 'Buy it' : `You need ${o.price - save.honey} more honey`}`);
      if (V.hive.state[o.p] !== 'on') V.hive.setPart(o.p, can ? 'ghost' : 'short');
    }
  };
  const buy = (p: Part, price: number, key: string, done: () => void) => {
    V.hive.setPart(p, 'ghost');
    const el = tag(`<b>${entry(key)?.name ?? p}</b><span><i class="dr-hex"></i>${price}</span><em></em><s aria-hidden="true"></s>`, () => V.hive.anchor(p), () => {
      if (save.honey < price) { el.classList.remove('is-no'); void el.offsetWidth; el.classList.add('is-no'); say(`Not enough honey yet: ${price - save.honey} more for that.`); return; }
      save.honey -= price; bumpHoney();
      V.hive.setPart(p, 'on'); buzz(15);
      el.remove(); tags = tags.filter((t) => t.el !== el);
      find(key); done(); store(save); afford();
    }, 'is-buy');
    offers.push({ el, p, price });
    afford();
  };
  const showOwned = () => {
    V.hive.setPart('brood', save.ups.brood ? 'on' : 'off');
    V.hive.setPart('super', save.ups.super ? 'on' : 'off');
    V.hive.setPart('reducer', save.ups.reducer ? 'on' : 'off');
  };
  let traps = 0;

  // ---------- dawn, the first time: where the hive goes ----------
  // It opens on the whole meadow, floating in the dawn haze, with a stake knocked in on each of five spots
  // a beekeeper might choose, a strip of cloth tied round the top and a tag with its number. Tap one and the camera
  // goes down to it, the hive's there for real and a card under it reads the spot (sun, shelter, flowers),
  // turns the door, steps to the next spot, goes back up to all of them, or sets it down. You can drag the
  // hive too: it follows your finger and drops onto the nearest spot.
  let spot = { x: 0, z: 0, face: 0 }, spotI = -1;
  let reading: Reading = readSite(0, 0, 0);
  const zoomOut = () => 1 / Math.min(1, V.cam.aspect * 1.5);
  // over the whole meadow, from low down to the south (a little west), with the sky along the top
  const overShot = (snap = false) => {
    // the whole slab of meadow, soil and all, so it reads as a small world; on a tall screen that would be a
    // sliver, so there it's the five spots and the near edge, and the sides run off the screen
    const yaw = -0.35, tall = V.cam.aspect < 0.85;
    const rim = (a: number, y: number) => ({ x: Math.cos(a) * ISLE_R, y, z: Math.sin(a) * ISLE_R - 4 });
    const toCam = Math.atan2(Math.cos(yaw), Math.sin(yaw)); // the way round the rim that faces the camera
    const pts = tall
      ? [...SPOTS.flatMap((p) => [{ x: p.x, y: 0, z: p.z }, { x: p.x, y: 3, z: p.z }]), ...[-0.25, 0, 0.25].map((k) => rim(toCam + k, -1.8))]
      : Array.from({ length: 32 }, (_, i) => [rim((i / 32) * Math.PI * 2, 0), rim((i / 32) * Math.PI * 2, -1.8)]).flat();
    const pitch = tall ? 0.5 : 0.4, fov = 50;
    V.setShot({ ...V.fitShot(pts, [yaw], pitch, tall ? 0.86 : 0.94, 0.62, -0.92, fov), speed: 0.2 }, snap);
  };
  const spotShot = () => {
    const yaw = SPOTS[Math.max(0, spotI)].look, k = V.cam.aspect < 0.85 ? 2.6 : 1.4;
    V.setShot({ x: spot.x + Math.sin(yaw) * k, z: spot.z + Math.cos(yaw) * k, y: 0, dist: 8.5 * zoomOut(), pitch: 0.85, yaw, speed: 0.12 });
  };
  let cardEl: HTMLElement | null = null;
  const READ_IDS = ['sun', 'shelter', 'flowers'] as const;
  const showReading = () => {
    reading = readSite(spot.x, spot.z, spot.face);
    const w = sayReading(reading);
    const rows = cardEl?.querySelector('.dr-rows');
    // each scored out of five, as dots, with what's behind the score underneath
    const pips = (v: number) => Math.max(1, Math.min(5, Math.round(v * 5)));
    if (rows) rows.innerHTML = READ_IDS.map((k) => { const n = pips(reading[k]); return `<p class="is-${w[k].lvl}"><b>${{ sun: 'Sun', shelter: 'Shelter', flowers: 'Flowers' }[k]}</b><i role="img" aria-label="${n} out of 5">${[1, 2, 3, 4, 5].map((j) => `<s class="${j <= n ? 'on' : ''}"></s>`).join('')}</i><span>${w[k].say}</span></p>`; }).join('');
    const d = doorDir(spot.face), dirs = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
    const a = Math.round(((Math.atan2(d.x, -d.z) / (Math.PI * 2)) * 8 + 8)) % 8;
    const df = cardEl?.querySelector('.dr-door b'); if (df) df.textContent = dirs[a];
  };
  // moving from one spot to another carries the hive there: it lifts, goes over and is put down again
  let hop: { fx: number; fz: number; fy: number; t: number } | null = null;
  const stepHop = (dt: number) => {
    if (!hop) return;
    hop.t = Math.min(1, hop.t + dt / 0.85);
    const k = hop.t < 0.5 ? 2 * hop.t * hop.t : 1 - (-2 * hop.t + 2) ** 2 / 2;
    if (hop.t >= 1) { hop = null; V.setSite(spot.x, spot.z, spot.face, false); return; }
    V.hive.rig.position.set(hop.fx + (spot.x - hop.fx) * k, hop.fy * (1 - k) + Math.sin(hop.t * Math.PI) * 0.45, hop.fz + (spot.z - hop.fz) * k);
  };
  const stakesFor = () => { V.stakes.set(SPOTS); SPOTS.forEach((_, j) => V.stakes.show(j, j !== spotI)); };
  const pickSpot = (i: number, carry = spotI >= 0) => {
    const r = V.hive.rig.position, from = { x: r.x, y: r.y, z: r.z };
    spotI = i; spot = { x: SPOTS[i].x, z: SPOTS[i].z, face: spot.face };
    V.hive.rig.visible = true;
    if (carry && !reduceMotion) { hop = { fx: from.x, fz: from.z, fy: from.y, t: 0 }; V.hive.rig.rotation.y = spot.face; }
    else { hop = null; V.setSite(spot.x, spot.z, spot.face, false); }
    stakesFor(); V.fadeOnly(null);
    spotShot();
    hud.root.classList.add('is-picked');
    cardEl!.querySelector('h3')!.textContent = SPOTS[i].name;
    cardEl!.querySelector('.dr-of')!.textContent = `Spot ${i + 1} of ${SPOTS.length}`;
    cardEl!.hidden = false;
    showReading();
    say('');
  };
  /** back up over the whole meadow, the hive not yet anywhere, a stake on every spot */
  const overview = (snap = false) => {
    spotI = -1; hop = null;
    V.hive.rig.visible = false;
    stakesFor(); V.fadeOnly(SPOTS.map((p) => ({ x: p.x, y: 1, z: p.z })));
    overShot(snap);
    hud.root.classList.remove('is-picked');
    if (cardEl) cardEl.hidden = true;
    say('Day 1. Where will the hive go? Tap one to look closer.');
  };
  const turn = (k: number) => { spot.face += k * TURN; hop = null; V.setSite(spot.x, spot.z, spot.face, false); stakesFor(); showReading(); };
  /** the spot whose stake (or the hive, if it's standing there) is under a point on the screen */
  const spotUnder = (sx: number, sy: number) => {
    let best = -1, bd = 1e9;
    SPOTS.forEach((p, i) => {
      const top = V.project(V.fromWorld(p.x, p.z, i === spotI ? 1.5 : V.stakes.top)), c = V.project(V.fromWorld(p.x, p.z, i === spotI ? 0.6 : V.stakes.top * 0.5));
      const r = Math.max(34, Math.abs(c.y - top.y) * 1.1), d = Math.hypot(sx - c.x, sy - c.y);
      if (c.on && d < r && d < bd) { bd = d; best = i; }
    });
    return best;
  };
  const startPlace = () => {
    phase = 'place'; setMode();
    spot = { x: 0, z: 0, face: -Math.PI / 2 }; // door to the east to begin with
    V.setSun(0.12);
    clearTags(); cardEl?.remove();
    // the sun coming up and the wind, on the ground round the hive once you're looking at a spot
    tag('<i aria-hidden="true">☀</i><span>Morning sun</span>', () => V.fromWorld(spot.x + 1.7, spot.z + 0.6, 0.05) as any, undefined, 'is-cue is-sun');
    tag('<i aria-hidden="true" style="transform:rotate(-45deg)">➜</i><span>Wind</span>', () => V.fromWorld(spot.x - 1.3, spot.z + 1.3, 0.05) as any, undefined, 'is-cue is-wind');
    // over the whole meadow, a paper tag hanging off each stake with its number and name, which you can tap as well
    SPOTS.forEach((p, i) => {
      const el = tag(`<span>${i + 1}</span><b>${p.name}</b>`, () => V.fromWorld(p.x, p.z, V.stakes.top * 0.5) as any, () => pickSpot(i, false), 'is-pin');
      el.setAttribute('aria-label', `Look at spot ${i + 1}, ${p.name}`);
      el.style.setProperty('--r', `${[-5, 3, -2, 4, -4][i % 5]}deg`);
    });
    // the card docks along the bottom of the screen, under the hive
    cardEl = document.createElement('div'); cardEl.className = 'dr-card';
    cardEl.innerHTML = `<button type="button" class="dr-all" data-all>‹ All spots</button><p class="dr-of"></p><h3></h3><div class="dr-rows"></div>
      <div class="dr-door"><button type="button" data-turn="1" aria-label="Turn the door left">↺</button><span>Door faces <b></b></span><button type="button" data-turn="-1" aria-label="Turn the door right">↻</button></div>
      <div class="dr-acts"><button type="button" data-step="-1" aria-label="The spot before">‹</button><button type="button" data-set>Set it down here</button><button type="button" data-step="1" aria-label="The next spot">›</button></div>`;
    hud.tags.append(cardEl);
    cardEl.addEventListener('click', (e) => {
      const t = (e.target as HTMLElement).closest<HTMLElement>('button'); if (!t) return;
      e.stopPropagation();
      if (t.dataset.turn) turn(Number(t.dataset.turn));
      else if (t.dataset.step) pickSpot((spotI + Number(t.dataset.step) + SPOTS.length) % SPOTS.length);
      else if ('all' in t.dataset) overview();
      else if ('set' in t.dataset) settle();
    });
    overview(true);
  };
  // turning the phone round while choosing: frame it again for the new shape
  addEventListener('resize', () => requestAnimationFrame(() => { if (phase !== 'place') return; if (spotI < 0) overShot(); else spotShot(); }));
  const settle = () => {
    if (spotI < 0) return;
    hud.root.classList.remove('is-picked'); cardEl?.remove(); cardEl = null;
    hop = null; V.hive.rig.visible = true; V.stakes.set([]); V.fadeOnly(null);
    clearTags();
    save.site = { ...spot };
    relocate(spot.x, spot.z, spot.face);
    V.setSite(spot.x, spot.z, spot.face, true);
    if (!reigning(save)) newQueen(save, null, save.day);
    const w = sayReading(reading);
    save.days.push({ d: save.day, text: `Set the hive down. ${w.sun.say}. ${w.shelter.say}. ${w.flowers.say}.` });
    store(save);
    find('siting');
    clearTags();
    startMorning();
  };

  // ---------- morning ----------
  let fx = siteEffects(reading, 0);
  const startMorning = () => {
    phase = 'morning';
    fx = siteEffects(readSite(spot.x, spot.z, spot.face), spot.face);
    Mo.reset({ len: q.has('day') ? Number(q.get('day')) || fx.morning : fx.morning, swarm: fx.swarm, wind: fx.wind });
    V.setShot(null); V.setSun(0.25);
    clearTags(); showOwned();
    setMode();
    say('');
    banner(`"DAY ${save.day}"`);
  };

  // ---------- midday: the nectar into the comb ----------
  let combT = -1, gain = 0, cellsN = 0;
  const startMidday = () => {
    phase = 'midday'; setMode();
    const nectar = Mo.M.nectar;
    gain = Math.round(nectar * (save.ups.super ? RATE_SUPER : RATE));
    cellsN = Math.max(4, Math.min(V.hive.comb.cells, Math.round(nectar)));
    V.setSun(0.5);
    V.setShot({ x: 0, y: 1.15, z: 0, dist: 2.7 * zoomOut(), pitch: 0.3, yaw: -0.5, speed: 0.15 });
    V.hive.openRoof(true);
    setTimeout(() => V.hive.liftComb(true), 500);
    combT = 0;
    say(`Midday. ${Math.round(nectar)} nectar goes in the comb.`);
  };
  const stepComb = (dt: number) => {
    if (combT < 0) return;
    combT += dt;
    const k = (a: number, b: number) => Math.max(0, Math.min(1, (combT - a) / (b - a)));
    const n = Math.round(cellsN * k(1.0, 2.4)), h = Math.round(cellsN * k(2.6, 4.0)), c = Math.round(cellsN * k(4.0, 5.0));
    V.hive.comb.draw(n, h, c);
    if (combT > 2.6 && combT - dt <= 2.6) say('The bees fan it till it’s thick, then cap it with wax.');
    if (combT > 5.0 && combT - dt <= 5.0) {
      save.honey += gain; bumpHoney(); find('honey');
      const s = V.project(V.hive.anchor('comb') as any); popAt(s.x, s.y, `+${gain} HONEY`);
      say(`${gain} honey.`);
    }
    if (combT > 6.6) { combT = -1; V.hive.liftComb(false); setTimeout(() => V.hive.openRoof(false), 400); setTimeout(startShop, 900); }
  };
  const popAt = (x: number, y: number, text: string) => {
    const el = document.createElement('span'); el.className = 'dr-pop is-big is-gold'; el.textContent = text;
    el.style.left = x + 'px'; el.style.top = y + 'px'; hud.pops.append(el); setTimeout(() => el.remove(), 1100);
  };

  // ---------- after midday: ready the door ----------
  const startShop = () => {
    phase = 'shop'; setMode();
    V.setShot({ x: 0, y: 0.2, z: -1.0, dist: 5.2 * zoomOut(), pitch: 0.62, yaw: Math.PI - 0.45, speed: 0.15 });
    clearTags(); traps = 0;
    const trapAt = (i: number) => {
      const p = (['trap1', 'trap2', 'trap3'] as Part[])[i];
      buy(p, PRICE.trap, 'traps', () => { traps++; if (i < 2) trapAt(i + 1); });
    };
    trapAt(0);
    if (!save.ups.reducer) buy('reducer', PRICE.reducer, 'reducer', () => { save.ups.reducer = true; });
    bookTag();
    tag('<b>Let them come</b>', () => V.hive.anchor('hive'), startAfternoon, 'is-go');
    say(save.day === 1 ? 'Wasps will come this afternoon. Spend honey on the door, or keep it.' : 'The wasps are coming. Ready the door.');
  };

  // ---------- afternoon: the fight ----------
  let seenHornet = false;
  const startAfternoon = () => {
    phase = 'afternoon';
    clearTags();
    for (let i = 0; i < 3; i++) if (i >= traps) V.hive.setPart((['trap1', 'trap2', 'trap3'] as Part[])[i], 'off');
    F.reset({
      reserve: 27 + (save.ups.brood ? 12 : 0),
      windX: fx.wind.x * 0.6, windY: fx.wind.y * 0.6,
      reducer: save.ups.reducer ? 0.45 : 0,
      traps,
      hornet: save.day >= 2,
      waspMul: 1.5 + (save.day - 1) * 0.12,
    });
    V.setShot(null); V.setSun(0.72);
    seenHornet = false;
    setMode();
    say('');
    banner('WASPS', 'is-tape'); buzz(80);
    find('wasp');
    if (traps) setTimeout(() => pop(F.G.gx, F.G.gy - 120, `${F.G.trapped} IN THE TRAPS`, 'is-good'), 900);
  };

  // ---------- evening: the tally, and the hive itself ----------
  const startEvening = (held: boolean) => {
    phase = 'evening'; setMode();
    const G = F.G;
    const stolen = Math.min(save.honey, G.gotIn * STOLEN);
    save.honey -= stolen;
    const lostQ = !held ? reigning(save) : null;
    let line = `${gain} honey in the comb. ${G.kills} wasps stopped${G.trapped ? `, ${G.trapped} in the traps` : ''}${G.turned ? `, ${G.turned} turned back at the door` : ''}.`;
    if (G.gotIn) line += ` ${G.gotIn} got in and took ${stolen} honey.`;
    if (lostQ) {
      lostQ.end = `Lost to wasps on day ${save.day}`;
      const d = newQueen(save, lostQ, save.day + 1);
      save.honey = Math.floor(save.honey / 2);
      line += ` The hive fell, and Queen ${lostQ.n} with it. Her daughter ${d.n} takes over tomorrow, with half the honey.`;
    }
    save.days.push({ d: save.day, text: line });
    save.lost += G.lost; save.best = Math.max(save.best, save.day);
    store(save); showHoney();
    for (const p of ['trap1', 'trap2', 'trap3'] as Part[]) V.hive.setPart(p, 'off');
    V.setSun(0.93);
    V.setShot({ x: 0, y: 0.3, z: -0.4, dist: 4.6 * zoomOut(), pitch: 0.6, yaw: -0.5, speed: 0.15 });
    clearTags();
    tag(`<p class="dr-eye">"DAY ${save.day}"</p><h2>${held ? 'The hive held' : 'The hive fell'}</h2><p>${line}</p>`, () => { const a = V.hive.anchor('hive'); return { x: a.x, y: a.y + 0.55, z: a.z }; }, undefined, 'is-tally');
    if (!save.ups.brood) buy('brood', PRICE.brood, 'brood', () => { save.ups.brood = true; });
    if (!save.ups.super) buy('super', PRICE.super, 'super', () => { save.ups.super = true; });
    if (!save.ups.reducer) buy('reducer', PRICE.reducer, 'reducer', () => { save.ups.reducer = true; });
    bookTag();
    tag('<b>Sleep</b>', () => V.fromWorld(spot.x, spot.z, -0.1) as any, nextDay, 'is-go');
    say('Evening. Spend honey on the hive, or save it.');
  };
  const nextDay = () => {
    save.day++; store(save);
    clearTags();
    phase = 'dawn'; setMode();
    say(`Day ${save.day}.`);
    // the sun comes up over the hedge, then out you go
    let k = 0.93;
    const t0 = performance.now();
    const up = () => {
      const e = Math.min(1, (performance.now() - t0) / 1400);
      V.setSun(k + (1.0 - k) * e);
      if (e < 1) requestAnimationFrame(up);
      else { k = 0; V.setSun(0); startMorning(); }
    };
    up();
  };

  // ---------- the HUD for each part of the day ----------
  const setMode = () => {
    const m = sim();
    root.classList.toggle('is-day', m === 'meadow');
    root.classList.toggle('is-still', m === 'still');
    hud.hint.textContent = m === 'meadow' ? (desk ? 'Hold the mouse where to fly · or WASD' : 'Hold and slide to fly · stop over flowers') : m === 'fight' ? (desk ? 'Hold the mouse where to fly · or WASD' : 'Hold and slide to fly') : '';
    hud.hint.classList.remove('is-off');
    label.textContent = m === 'meadow' ? '"NECTAR"' : '"GUARDS"';
    hud.lives.innerHTML = Array.from({ length: F.S.lives }, () => '<i></i>').join('');
    lastHud = '';
  };

  // ---------- events from the rules ----------
  let nectarShown = 0;
  const handle = () => {
    for (const e of Mo.M.events) {
      if (e.e === 'arrive') { pop(e.p.x, e.p.y, `"${e.p.name.toUpperCase()}"`, 'is-good'); find(e.p.kind); }
      else if (e.e === 'land') V.burst(e.x, e.y, e.h);
      else if (e.e === 'dusk' && phase === 'morning') setTimeout(startMidday, 700);
    }
    Mo.M.events.length = 0;
    const G = F.G;
    for (const e of G.events) {
      if (e.e === 'kill') pop(e.x, e.y, e.hornet ? 'HORNET DOWN' : '+1', e.hornet ? 'is-big' : '');
      else if (e.e === 'in') { pop(e.x, e.y, 'IN!', 'is-bad is-big'); V.shake(); buzz(60); }
      else if (e.e === 'turned') pop(e.x, e.y, 'TURNED BACK', 'is-good');
      else if (e.e === 'scrum') pop(e.x, e.y, '−' + e.n, 'is-bad');
      else if (e.e === 'joined') pop(e.x, e.y, '+' + e.n, 'is-good');
      else if (e.e === 'snatched') pop(e.x, e.y, '−1', 'is-bad');
      else if (e.e === 'snap') pop(e.x, e.y, 'snap', 'is-bad');
      else if (e.e === 'wave') banner(`"WAVE ${e.n}"`);
      else if (e.e === 'heat') { banner('HEAT BALL', 'is-tape'); buzz(30); find('heat'); }
      else if (e.e === 'away') banner('"SHE GOT AWAY"');
      else if (e.e === 'over' && phase === 'afternoon') setTimeout(() => startEvening(e.held), 1200);
    }
    G.events.length = 0;
    if (phase === 'afternoon' && !seenHornet && G.wasps.some((w) => w.kind === 'hornet' && alive(w))) { seenHornet = true; find('hornet'); }
  };

  // ---------- touch and mouse ----------
  let down: { x: number; y: number; cx: number; cy: number; dragged: boolean; id: number; mouse: boolean; t: number } | null = null;
  const swarmAt = () => (sim() === 'meadow' ? { x: Mo.M.gx, y: Mo.M.gy } : { x: F.G.gx, y: F.G.gy });
  canvas.addEventListener('pointerdown', (e) => {
    down = { x: e.clientX, y: e.clientY, cx: e.clientX, cy: e.clientY, dragged: false, id: e.pointerId, mouse: e.pointerType === 'mouse', t: performance.now() };
    try { canvas.setPointerCapture(e.pointerId); } catch { /* fine without */ }
  });
  // placing: picking up the hive (or a stake) and dragging it carries it with your finger
  let carrying = false;
  canvas.addEventListener('pointermove', (e) => {
    if (!down || e.pointerId !== down.id) return;
    down.cx = e.clientX; down.cy = e.clientY;
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) down.dragged = true;
    if (phase === 'place' && down.dragged) {
      if (!carrying && spotUnder(down.x, down.y) >= 0) { carrying = true; hop = null; V.hive.rig.visible = true; V.hive.rig.rotation.y = spot.face; }
      const g = carrying && V.groundAt(e.clientX, e.clientY);
      if (g) V.hive.rig.position.set(g.x, 0.35, g.z);
    }
  });
  const up = (e: PointerEvent) => {
    if (!down || e.pointerId !== down.id) return;
    if (phase === 'place') {
      if (carrying) {
        // let go: it drops onto whichever spot is nearest where you let go
        const r = V.hive.rig.position;
        let n = 0; SPOTS.forEach((p, i) => { if (Math.hypot(p.x - r.x, p.z - r.z) < Math.hypot(SPOTS[n].x - r.x, SPOTS[n].z - r.z)) n = i; });
        carrying = false;
        const same = n === spotI;
        pickSpot(n, true);
        // dropped back where it was: the other spots are off the screen, so say where to find them
        if (same) say('The hive goes on one of five spots. Tap All spots to see them.');
      } else if (!down.dragged) {
        const i = spotUnder(e.clientX, e.clientY);
        if (i >= 0 && i !== spotI) pickSpot(i, spotI >= 0);
        else if (i < 0 && spotI < 0) { hud.tags.classList.remove('is-nudge'); void hud.tags.offsetWidth; hud.tags.classList.add('is-nudge'); }
      }
      down = null;
      return;
    }
    if (sim() !== 'still') {
      // a quick tap or click: fly there; letting go after flying: they glide on and hang there
      const quick = performance.now() - down.t < 220 && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 10;
      if (quick) { const p = V.toPlan(down.x, down.y, sim() === 'meadow' ? 0.15 : undefined); if (p) (sim() === 'meadow' ? Mo.aim(p.x, p.y) : F.aim(p.x, p.y)); }
    }
    down = null;
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', (e) => { if (down && e.pointerId === down.id) { down = null; hud.stick.hidden = true; } });
  hud.heat.addEventListener('click', () => { if (sim() === 'fight') F.fireHeat(); });
  const keys = new Set<string>();
  const STEER_KEYS = ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'];
  addEventListener('keydown', (e) => {
    if (!hud.book.hidden) return;
    if (e.key === ' ' && sim() === 'fight') { F.fireHeat(); e.preventDefault(); return; }
    if (e.key.toLowerCase() === 'n' && sim() === 'still') { book(); return; }
    const k = e.key.toLowerCase();
    if (STEER_KEYS.includes(k)) { keys.add(k); e.preventDefault(); }
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => keys.clear());

  // ---------- the clock ----------
  const STEP = 1 / 60;
  let acc = 0, prev = performance.now(), lastHud = '';
  const showStats = q.has('fps');
  hud.stats.hidden = !showStats;
  let fpsN = 0, fpsT = 0, slowT = 0;
  const loop = (now: number) => {
    const dt = Math.min(0.1, (now - prev) / 1000); prev = now;
    const m = sim();
    let st: { x: number; y: number; k: number } | null = null;
    const toGround = (sx: number, sy: number, k: number) => {
      const ax = V.groundAxes(), l = Math.hypot(sx, sy) || 1, ux = sx / l, uy = -sy / l;
      return { x: ax.rx * ux + ax.fx * uy, y: ax.rz * ux + ax.fz * uy, k };
    };
    const kx = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
    const ky = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
    hud.stick.hidden = true;
    if (m !== 'still') {
      if (kx || ky) st = toGround(kx, ky, 1);
      else if (down && down.mouse) {
        // the mouse: they fly towards the pointer, easing off as they reach it
        const at = swarmAt(), c = V.toScreen(at.x, at.y), dx = down.cx - c.x, dy = down.cy - c.y, len = Math.hypot(dx, dy);
        st = len > 6 ? toGround(dx, dy, Math.min(1, len / 180)) : { x: 0, y: 0, k: 0 };
      } else if (down) {
        // the thumbstick: the way you slide is the way they fly, faster the further you've slid
        const dx = down.cx - down.x, dy = down.cy - down.y, len = Math.hypot(dx, dy);
        if (down.dragged && len > 10) st = toGround(dx, dy, Math.min(1, (len - 10) / 70));
        const kl = Math.min(len, 60), sx = len ? dx / len * kl : 0, sy = len ? dy / len * kl : 0;
        hud.stick.hidden = !down.dragged;
        hud.stick.style.transform = `translate(${down.x}px, ${down.y}px)`;
        (hud.stick.firstElementChild as HTMLElement).style.transform = `translate(${sx}px, ${sy}px)`;
      }
    }
    if (m === 'meadow') { Mo.fly(st); F.fly(null); } else { F.fly(st); Mo.fly(null); }
    acc += dt;
    let n = 0;
    while (acc >= STEP && n < 5) { if (m === 'meadow') Mo.step(STEP); else if (m === 'fight') F.step(STEP); acc -= STEP; n++; }
    if (n === 5) acc = 0;
    handle();
    stepComb(dt);
    stepHop(dt);
    V.frame(now, m === 'meadow' ? Mo : null, m === 'still');
    placeTags();

    const G = F.G;
    if (m === 'meadow') {
      const M = Mo.M, hour = 9 + (M.t / Mo.dayLen) * 3, hh = Math.floor(hour), mm = Math.floor((hour - hh) * 4) * 15;
      const hn = Math.floor(M.nectar);
      const h = `day|${hh}:${mm}|${hn}`;
      if (h !== lastHud) {
        lastHud = h;
        hud.wave.textContent = `${hh > 12 ? hh - 12 : hh}:${String(mm).padStart(2, '0')}${hh >= 12 ? 'PM' : 'AM'}`;
        hud.guards.textContent = String(hn);
        if (hn > nectarShown) { hud.guards.classList.remove('is-bump'); void hud.guards.offsetWidth; hud.guards.classList.add('is-bump'); }
        nectarShown = hn;
      }
      const c = V.toScreen(M.gx, M.gy, 0.72);
      hud.guards.parentElement!.style.transform = `translate(${c.x}px, ${c.y}px)`;
      hud.hint.classList.toggle('is-off', M.t > 15 && M.nectar > 3);
    } else if (m === 'fight') {
      const h = `${G.wave}|${G.n}|${G.lives}|${Math.round(G.heat * 20)}`;
      if (h !== lastHud) {
        lastHud = h;
        hud.wave.textContent = `WAVE ${Math.max(1, G.wave)}/3`;
        hud.guards.textContent = String(G.n);
        [...hud.lives.children].forEach((el, i) => el.classList.toggle('is-gone', i >= G.lives));
        hud.heat.style.setProperty('--heat', String(G.heat));
        hud.heat.classList.toggle('is-ready', G.heat >= 1 && G.n >= F.S.heatCost);
      }
      hud.hint.classList.toggle('is-off', G.wave >= 2 || G.over);
      const c = V.toScreen(G.gx, G.gy, 0.75);
      hud.guards.parentElement!.style.transform = `translate(${c.x}px, ${c.y}px)`;
    }

    // frame-rate guard: if a phone runs slow for two seconds, drop the resolution a step
    fpsN++; fpsT += dt;
    if (dt > 1 / 45) slowT += dt; else slowT = Math.max(0, slowT - dt * 0.5);
    if (slowT > 2 && V.dpr > 1.25) { V.setDpr(V.dpr - 0.25); slowT = 0; }
    if (fpsT >= 1) {
      if (showStats) { const i = V.renderer.info.render; hud.stats.textContent = `${Math.round(fpsN / fpsT)} fps · ${V.dpr.toFixed(2)}x · ${i.calls} calls · ${(i.triangles / 1000).toFixed(1)}k tris`; }
      fpsN = 0; fpsT = 0;
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  document.addEventListener('visibilitychange', () => { prev = performance.now(); acc = 0; });

  // ---------- off we go ----------
  showHoney();
  if (save.site) {
    spot = { ...save.site };
    relocate(spot.x, spot.z, spot.face);
    V.setSite(spot.x, spot.z, spot.face, true);
    reading = readSite(spot.x, spot.z, spot.face);
    if (!reigning(save)) newQueen(save, null, save.day);
    if (q.has('fight')) { fx = siteEffects(reading, spot.face); showOwned(); startAfternoon(); }
    else startMorning();
  } else startPlace();
  (window as any).__door3d = { F, V, Mo, alive, save, get phase() { return phase; }, get mode() { return sim(); }, go: { startMidday, startShop, startAfternoon, startEvening, nextDay, startPlace } };
  void closeBook;
}
