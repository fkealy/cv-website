// Runs Hold the hive with no browser: happy-dom for the page, and a canvas
// that takes every call and draws nothing. Math.random is seeded, so the same
// seed always plays out the same way.
import { GlobalRegistrator } from '@happy-dom/global-registrator';
import type * as THREE_NS from 'three';

if (!('document' in globalThis)) GlobalRegistrator.register({ url: 'http://localhost/hive/', width: 1200, height: 900 });

export const blank: unknown = new Proxy(function () {}, {
  get: (_t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'data' ? new Uint8ClampedArray(4) : k === 'width' ? 10 : blank),
  set: () => true,
  apply: () => blank,
});
HTMLCanvasElement.prototype.getContext = (() => blank) as never;
Element.prototype.animate = (() => ({ onfinish: null, cancel() {}, finished: Promise.resolve() })) as never;
Element.prototype.scrollIntoView = () => {};

// loaded up front: loading them uses random numbers too, and that must not depend on which test runs first
const THREE: typeof THREE_NS = await import('three');
const { createBee } = await import('../src/scripts/bee');
const { createHiveGame } = await import('../src/scripts/hive-game');

export const seed = (n: number) => {
  let s = n >>> 0;
  const next = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  // three.js draws an id for everything it makes. Those stay out of the game's
  // numbers, so a new petal or blade of grass doesn't change how a day plays
  Math.random = () => ((new Error().stack ?? '').includes('generateUUID') ? 0.5 : next());
};

export async function openGame(onExit = () => {}, reduceMotion = true) {
  const root = document.createElement('section');
  document.body.replaceChildren(root);
  const texLoader = { load: () => new THREE.Texture() } as unknown as THREE_NS.TextureLoader;
  const game = createHiveGame({ bee: createBee(), env: new THREE.Texture(), texLoader, root, reduceMotion, exitLabel: 'Out', onExit });
  game.resize(1200, 900);
  game.start();
  return { game, root, probe: game.probe };
}

type Open = Awaited<ReturnType<typeof openGame>>;
export type Row = { day: number; bees: number; made: number; towers: number; came: number; downed: number; inside: number; broke: number; lost: number; hp: number; mites: number; bank: number; place: number; end: string };

/** Plays whole days. aim: steer at whatever reaches the hive soonest. build: fill the rings with guard posts */
export function play({ game, root, probe: g }: Open, o: { days: number; aim: boolean; build: boolean; /** aims like a person: a second late, and a bit off */ sloppy?: boolean; stopAtNight?: boolean; queen?: 'keep' | 'split' | 'swarm' }) {
  const DT = 1 / 30, rows: Row[] = [];
  let t = 0, looks = 0;
  const step = () => game.update(DT, (t += DT));
  const click = (sel: string) => (root.querySelector(sel) as HTMLElement).click();
  g.save.tips = ['fly', 'spray', 'drink', 'dance', 'read', 'call', 'coach-am', 'coach-pm', 'coach-pa', 'coach-patch', 'coach-trap', 'coach-heat', 'coach-focus', 'coach-see'];
  g.beginDays(true, false, { breed: 'amm', hive: 'national', keeper: { hair: 0, face: 0, suit: 0, looks: 50, name: '' } });
  for (let d = 0; d < o.days; d++) {
    let n = 0, at: (typeof g.patches)[number] | null = null;
    while ((g.phase === 'forage' || g.phase === 'home') && n++ < 6000) {
      if (!at || at.n <= 0.05) at = g.patches.filter((p) => p.n > 0.05 && !p.watch).sort((a, b) => b.n / (3 + Math.hypot(b.x - g.P.x, b.z - g.P.z)) - a.n / (3 + Math.hypot(a.x - g.P.x, a.z - g.P.z)))[0] ?? null;
      if (at && g.phase === 'forage') { g.P.tx = at.x; g.P.tz = at.z; }
      if (g.phase === 'forage' && (g.run.full || !at)) { g.takeHome(); at = null; }
      step();
    }
    if (o.build) {
      for (const x of [...g.towers]) if (x.broke) g.mendPost(x.slot);
      if (!g.reducer && g.day > 1 && g.canSpend() >= 9) g.buy('reducer');
      for (const ring of g.RING_ORDER) if (g.canSpend() >= g.TOWERS.guard.cost[0] && !g.towers.some((x) => x.slot === ring)) g.buyTower(ring, 'guard');
    }
    g.afternoon();
    const day = g.day;
    for (let k = 0; g.phase === 'defend' && k < 9000; k++) {
      if (o.aim && k % (o.sloppy ? 30 : 8) === 0) {
        const e = g.enemies.filter((x) => x.alive).sort((a, b) => Math.hypot(a.x, a.z) / a.v - Math.hypot(b.x, b.z) / b.v)[0];
        // off by up to 20 degrees either way, by its own sums and not the game's dice
        const off = o.sloppy ? Math.sin(++looks * 12.9898) * 0.35 : 0;
        if (e) { const a = Math.atan2(e.x, -e.z) + off, far = Math.hypot(e.x, e.z); g.P.ta = Math.max(-1.4, Math.min(1.4, a)); Object.assign(g.mouseAt, { x: Math.sin(a) * far, z: -Math.cos(a) * far, on: true }); }
        if (g.heat >= 1) g.heatBall();
      }
      step();
    }
    if ((g.phase as string) === 'evening') g.goIn(); // no hurry, but a bot has nothing to look at
    rows.push({ day, bees: g.bees, made: g.today.made, towers: g.towers.length, came: Object.values(g.today.came).reduce((a, b) => a + b, 0), downed: g.today.downPM, inside: g.today.inside, broke: g.today.broke, lost: g.today.lost, hp: Math.round(g.hp * 10) / 10, mites: Math.round(g.mites * 10) / 10, bank: g.save.bank, place: g.place, end: g.phase });
    if (g.phase !== 'night' || o.stopAtNight) break;
    // through the night the way a player goes, choosing when there's a new queen
    for (let k = 0; g.phase === 'night' && k < 12; k++) {
      if ((root.querySelector('[data-morning]') as HTMLButtonElement).disabled) click((root.querySelector('[data-step="gift"]') as HTMLElement).hidden ? `[data-queen-do="${o.queen ?? 'keep'}"]` : '[data-gift]');
      // what pollen's left raises bees, last thing
      if (!(root.querySelector('[data-step="spend"]') as HTMLElement).hidden) for (let i = 0; i < 60; i++) g.raise(1);
      click('[data-morning]');
    }
    // with other colonies the night ends at the apiary: stay with this one
    if ((g.phase as string) === 'menu') g.beginDays(false, false, null);
  }
  return rows;
}

// play a day and throw it away: the game keeps some things from the first time
// it needs them, using random numbers, so without this a test plays differently
// depending on whether another ran before it
seed(1);
play(await openGame(), { days: 1, aim: true, build: true });
localStorage.clear();
