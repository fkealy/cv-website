// Inside the hive: a frame of comb you can lean in and look round, with the
// whole family walking about on it. At night, what the day came to happens
// here. Honey rises in the cells, new bees chew their way out, and the lost
// leave a lit gap with their names in. The words beside it are the game's own.
//
// The scene is drawn by the page's own renderer, in place of the meadow. On
// top of it is a layer of marks, one for each bee, so she can be found by name
// and met from the keyboard.
import * as THREE from 'three';
import { jobOf } from './catalogue';
import { lookOf, rnd } from './comb';
import { bands, beeModels, BEES, CELLS, combModels, queenCell, DEEP, type BeeSet } from './hive-models';
import type { Gone } from './night';
import type { Queen, Worker } from './saves';

export type NightFrame = {
  /** youngest first */
  ws: Worker[]; q: Queen; d: number;
  gone: Gone[]; raised: number;
  /** what's in the bank, and how much of it went in tonight */
  bank: number; banked: number;
  /** 0 to 100, or null in a skep, where nobody can tell */
  mites: number | null;
  /** a queen cell: 1 being built, 2 she's out of it */
  cell?: 0 | 1 | 2;
  /** her breed's colours, and the paint on the queen's back */
  col: string; band: string; dot: string;
  /** nothing to tell: show how it all is */
  settled?: boolean;
};

/** when each part of the story starts, in seconds: the words use the same times */
export const BEATS = [0.9, 1.7, 2.6, 3.5, 4.3];
/** it's dark by now, on the way in: the meadow's gone and the comb's here */
const DARK = 0.5;

// how full the comb looks for what's banked: quick at first, never quite full
const fullness = (bank: number) => bank / (bank + 160);
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const clamp = THREE.MathUtils.clamp;
const ease = (k: number) => 1 - (1 - clamp(k, 0, 1)) ** 3;
const turn = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const FOV = 30, STEP = 0.866;

/** how one bee's dressed */
export type Coat = { col: string; band: string; fur: string; pollen: string; mite: boolean; dot: string };

type Cell = { x: number; y: number; k: number; kind: 'honey' | 'sealed' | 'brood' | 'larva' | 'pollen' | 'none'; z: number; to: number; at: number; hatch?: number };
type Bug = {
  key: string; x: number; y: number; z: number; h: number; pitch: number;
  tx: number; ty: number; wait: number; going: boolean; dip: boolean; speed: number;
  gait: number; k: number; size: number; fur: THREE.Color; pollen: boolean; mite: boolean; fell: number;
  /** youngest stay round the queen, the oldest work further out */
  far: number; role: 'court' | 'dancer' | 'watcher' | 'worker'; place: number;
  /** still in her cell until then */
  out?: number; cell?: Cell;
};

let made: ReturnType<typeof build> | null = null;
function build(env: THREE.Texture, small: boolean) {
  const scene = new THREE.Scene();
  scene.environment = env;
  scene.environmentIntensity = 0.26;
  scene.fog = new THREE.Fog('#0a0503', 20, 60);
  scene.add(new THREE.HemisphereLight('#ffdcae', '#3a1a06', 0.4));
  const key = new THREE.DirectionalLight('#ffe6c2', 1.65);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(small ? 1024 : 2048);
  key.shadow.radius = 4;
  key.shadow.bias = -0.0008;
  key.shadow.normalBias = 0.03;
  scene.add(key, key.target);
  const lamp = new THREE.PointLight('#ffa552', 11, 0, 1.5);
  scene.add(lamp);
  const comb = combModels(small), workers = beeModels('worker', BEES, small ? 6 : 9), queen = beeModels('queen', 2, 6), cell = queenCell();
  scene.add(cell.group, ...Object.values(comb), ...workers.all, ...queen.all);
  return { scene, key, lamp, comb, workers, queen, cell, camera: new THREE.PerspectiveCamera(FOV, 1, 0.5, 120) };
}

export function createNightComb(el: HTMLElement, o: { env: THREE.Texture; reduceMotion: boolean; onBee: (key: string) => void }) {
  let now: NightFrame | null = null, clock = 0, seed = 1;
  let w = 1200, h = 800, px = 40, dist = 20, halfW = 10, halfH = 8;
  const middle = { x: 0, y: 0 }; // where the queen is, in pixels from the corner
  let cells: Cell[] = [], stores: Cell[] = [], bugs: Bug[] = [], gaps: { x: number; y: number; at: number; n: string }[] = [], hatching: Cell[] = [];
  let hang: { x: number; y: number } | null = null, young: Bug | null = null; // the queen cell, and the queen who was in it
  let her: Bug | null = null, dancer: Bug | null = null, treated = -1, moving = true, frames = 0;
  // the words come up over the comb on a small phone: how far she's moved up out of their way
  let up = 0, upTo = 0;
  const say = el.parentElement!.querySelector<HTMLElement>('.hg-nsay');
  // looking round: where the camera's gone, and where it's going
  const look = { yaw: 0, pitch: 0, zoom: 1 }, want = { yaw: 0, pitch: 0, zoom: 1 };
  // the same hive comes out the same way, and none of the game's own dice are used
  const roll = () => rnd((seed = (seed + 1) % 100000) * 0.731);
  const M = new THREE.Matrix4(), N = new THREE.Matrix4(), L = new THREE.Matrix4(), V = new THREE.Vector3(), C = new THREE.Color(), Q = new THREE.Quaternion(), E = new THREE.Euler(), ONE = new THREE.Vector3(1, 1, 1);
  const HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
  const at = (m: THREE.Matrix4, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s = 1) => m.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), s === 1 ? ONE : new THREE.Vector3(s, s, s));

  const clearPart = () => {
    const tall = w < 760;
    // the part of the screen the words leave clear
    const c = tall ? { x0: 0, x1: w, y0: 0, y1: h * 0.46 } : { x0: Math.max(430, w * 0.36), x1: w, y0: 0, y1: h };
    middle.x = (c.x0 + c.x1) / 2;
    middle.y = tall ? c.y1 * 0.5 : h / 2;
    return { cw: c.x1 - c.x0, ch: c.y1 - c.y0 };
  };

  // ---- laying out the frame ----
  const fill = (g: (typeof made & object)['comb'], from: Cell[]) => {
    const n: Record<string, number> = { honey: 0, sealed: 0, brood: 0, larva: 0, pollen: 0 };
    const POLLEN = ['#e8a21c', '#d9701c', '#f0cf3c', '#a9a03a', '#c9571e'];
    for (const c of from) {
      if (c.kind === 'none') continue;
      const i = n[c.kind]++, m = g[c.kind], v = rnd(c.k + 5);
      if (c.kind === 'honey') C.setHSL(0.085 + v * 0.02, 0.95, 0.4 + v * 0.08);
      else if (c.kind === 'sealed') C.set('#f3d9a0').lerp(new THREE.Color('#d9a758'), v * 0.7);
      else if (c.kind === 'brood') C.set('#b98046').lerp(new THREE.Color('#8f5a2a'), v * 0.8);
      else if (c.kind === 'pollen') C.set(POLLEN[Math.floor(rnd(Math.floor(c.k / 3)) * 5)]);
      else C.set('#ffffff');
      m.setColorAt(i, C);
      const turnBy = c.kind === 'larva' || c.kind === 'pollen' ? v * 6.28 : Math.floor(v * 6) * (Math.PI / 3);
      m.setMatrixAt(i, at(M, c.x, c.y, c.z, 0, 0, turnBy, c.hatch !== undefined && clock > c.hatch ? Math.max(0.001, 1 - (clock - c.hatch) * 2.2) : 1));
    }
    for (const kind of Object.keys(n) as (keyof typeof n & keyof typeof g)[]) { const m = g[kind]; m.count = n[kind]; m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true; }
  };
  const levels = (settle = false) => {
    if (!now) return;
    const full = Math.round(stores.length * fullness(now.bank)), before = now.banked > 0 ? Math.min(full - 1, Math.round(stores.length * fullness(Math.max(0, now.bank - now.banked)))) : full;
    stores.forEach((c, i) => {
      const fresh = i >= before && i < full, top = -0.1 - rnd(c.k + 2) * 0.12;
      // the oldest honey has been sealed over with wax
      c.kind = i < Math.min(before, full) * 0.6 ? 'sealed' : 'honey';
      c.to = c.kind === 'sealed' ? 0 : i < full ? top : -DEEP - 0.35;
      c.at = fresh && !settle ? BEATS[1] + (i - before) * Math.min(0.09, 0.9 / Math.max(1, full - before)) : 0;
      if (!fresh || settle) c.z = c.to; else c.z = -DEEP - 0.35;
    });
  };
  const layout = () => {
    const g = made!, f = now!, { cw, ch } = clearPart();
    const newborn = Math.min(f.raised, 12), family = 1 + newborn + f.ws.length + f.gone.length * 2;
    // as close as it can be with room for everyone: a small family is seen close to
    px = clamp(Math.sqrt((cw * ch) / (46 + family * 4)), 15, 105);
    halfW = cw / px / 2; halfH = ch / px / 2;
    dist = h / px / 2 / Math.tan((FOV * Math.PI) / 360);
    const { scene, camera, key } = g;
    up = upTo = 0;
    (scene.fog as THREE.Fog).near = dist * 1.05;
    (scene.fog as THREE.Fog).far = dist * 1.75;
    camera.aspect = w / h;
    const s = key.shadow.camera, reach = Math.max(halfW, halfH) + 3;
    Object.assign(s, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 80 });
    s.updateProjectionMatrix();
    key.position.set(-14, 17, 22);

    // the names of the lost, spread about where they can be read
    gaps = [];
    const apartX = Math.min(halfW * 0.8, 92 / px), apartY = Math.max(1.3, 26 / px);
    let fights = 0, olds = 0;
    f.gone.forEach((one, n) => {
      let best = { x: 0, y: 0 }, bestD = -1;
      for (let k = 0; k < 60; k++) {
        const x = (rnd(n * 71 + k + 0.2) * 2 - 1) * (halfW - 46 / px), y = (rnd(n * 53 + k + 0.7) * 2 - 1) * (halfH - 34 / px);
        const d = Math.min(Math.hypot(x / 3, y / 2.4), ...gaps.map((p) => Math.hypot((x - p.x) / apartX, (y - p.y) / apartY)));
        if (d > bestD) { bestD = d; best = { x, y }; }
        if (d > 1.05) break;
      }
      gaps.push({ ...best, n: one.n, at: one.how === 'fight' ? BEATS[2] + fights++ * 0.18 : BEATS[3] + olds++ * 0.18 });
    });

    // a queen cell hangs low down on the comb, clear of the names
    hang = null;
    if (f.cell) {
      const spots = [0.42, -0.5, 0.6, -0.3, 0.2].map((k) => ({ x: k * halfW, y: -halfH * 0.12 }));
      hang = spots.find((p) => !gaps.some((q) => Math.hypot(q.x - p.x, q.y - p.y + 1) < 2.6)) ?? spots[0];
      g.cell.group.position.set(hang.x, hang.y, 0.5);
      g.cell.group.rotation.set(-0.12, 0.5, 0.07);
      g.cell.lid.rotation.z = f.cell === 2 ? -1.25 : 0;
    }
    g.cell.group.visible = !!hang;

    // cells, laid out the way bees do: brood in the middle, a band of pollen, honey over the top and out to the edges
    cells = [];
    const x0 = -middle.x / px - halfW * 0.5 - 3, x1 = (w - middle.x) / px + halfW * 0.5 + 3, y1 = middle.y / px + halfH * 0.5 + 3, y0 = -(h - middle.y) / px - 4;
    let n = 0;
    for (let r = Math.floor(y0 / STEP); r <= y1 / STEP; r++) for (let c = Math.floor(x0); c <= x1; c++) {
      if (n >= CELLS) break;
      const x = c + (r & 1 ? 0.5 : 0), y = r * STEP, k = (r + 200) * 401 + c + 200, v = rnd(k);
      const out = Math.hypot(x / (halfW * 0.82), (y + halfH * 0.16) / (halfH * 0.78)) + (rnd(Math.floor(k / 2)) - 0.5) * 0.14;
      const gap = gaps.some((p) => Math.hypot(p.x - x, p.y - y) < 0.75);
      const kind = gap ? 'none' : out < 0.74 ? (rnd(Math.floor(c / 3) * 13 + Math.floor(r / 3) * 7) < 0.62 ? (v < 0.86 ? 'brood' : 'none') : v < 0.5 ? 'larva' : 'none') : out < 0.95 ? (v < 0.62 ? 'pollen' : 'none') : 'honey';
      cells.push({ x, y, k, kind, z: kind === 'larva' ? -DEEP + 0.1 : kind === 'pollen' ? -0.32 - v * 0.4 : 0, to: 0, at: 0 });
      // old brood comb is dark, new honey comb is pale
      C.set('#7d4a1c').lerp(new THREE.Color('#e9b45c'), clamp((out - 0.35) / 0.85, 0, 1)).multiplyScalar(0.86 + v * 0.24);
      g.comb.wax.setColorAt(n, C);
      g.comb.wax.setMatrixAt(n++, at(M, x, y, (rnd(k + 8) - 0.5) * 0.012));
    }
    g.comb.wax.count = n;
    g.comb.wax.instanceMatrix.needsUpdate = g.comb.wax.instanceColor!.needsUpdate = true;
    // honey you can see counts; the rest of the frame is as good as sealed
    const seen = (c: Cell) => Math.abs(c.x) < halfW + 0.4 && Math.abs(c.y) < halfH + 0.4;
    stores = cells.filter((c) => c.kind === 'honey' && seen(c)).sort((a, b) => b.y + Math.abs(b.x) * 0.3 + rnd(b.k) * 1.6 - (a.y + Math.abs(a.x) * 0.3 + rnd(a.k) * 1.6));
    cells.forEach((c) => { if (c.kind === 'honey' && !seen(c)) { c.kind = rnd(c.k) < 0.6 ? 'sealed' : 'none'; c.z = c.to = 0; } });
    hatching = [];
    if (newborn) {
      const near = cells.filter((c) => { const d = Math.hypot(c.x, c.y); return d > 2.4 && Math.abs(c.x) < halfW - 1 && Math.abs(c.y) < halfH - 1 && !gaps.some((p) => Math.hypot(p.x - c.x, p.y - c.y) < 1.8); }).sort((a, b) => Math.hypot(a.x, a.y) + rnd(a.k) * 3 - Math.hypot(b.x, b.y) - rnd(b.k) * 3);
      for (const c of near) {
        if (hatching.length >= newborn) break;
        if (hatching.some((p) => Math.hypot(p.x - c.x, p.y - c.y) < 1.5)) continue;
        stores = stores.filter((x) => x !== c);
        c.kind = 'brood'; c.z = c.to = 0; c.hatch = BEATS[3] + hatching.length * 0.18;
        hatching.push(c);
      }
    }
  };

  // ---- the family ----
  const FUR = { young: '#f2dfb2', adult: '#c8984a', old: '#5e4020' };
  const bug = (key: string, i: number, n: number, wk: Worker | null, d: number): Bug => {
    const k = wk ? wk.born * 37 + wk.n.length * 11 + i * 3 : i * 3 + 900, age = wk ? Math.max(0, d - wk.born) : 0, far = n > 1 ? i / (n - 1) : 0;
    const b: Bug = {
      key, x: 0, y: 0, z: 0, h: rnd(k) * 6.28, pitch: 0, tx: 0, ty: 0, wait: rnd(k + 1) * 4, going: false, dip: false, speed: 1.1 + rnd(k + 2) * 0.7,
      gait: rnd(k + 3) * 6, k, size: 0.95 + rnd(k + 4) * 0.08, fur: new THREE.Color(wk ? FUR[lookOf(wk, age)] : '#fff3d2').lerp(new THREE.Color(now!.col), wk ? 0.28 : 0.08),
      pollen: !!wk && jobOf(age) === 'Forager' && rnd(k + 6) < 0.7, mite: now!.mites !== null && !!wk && rnd(k + 17) * 100 < now!.mites, fell: 0, far, role: 'worker', place: 0,
    };
    return b;
  };
  const free = (x: number, y: number) => !(hang && Math.hypot(hang.x - x, (hang.y - 1.2 - y) / 1.6) < 1.5) && !gaps.some((p) => Math.hypot((p.x - x) / 1.5, p.y - y) < 1.25);
  const wander = (b: Bug) => {
    for (let k = 0; k < 12; k++) {
      const a = roll() * 6.28, r = clamp(0.3 + b.far * 0.45 + (roll() - 0.5) * 0.5, 0.25, 0.94);
      b.tx = Math.cos(a) * r * (halfW - 0.7); b.ty = Math.sin(a) * r * (halfH - 0.7);
      if (free(b.tx, b.ty) && Math.hypot(b.tx - her!.x, b.ty - her!.y) > 2.5) return;
    }
  };
  const populate = () => {
    const f = now!, n = f.ws.length;
    seed = f.d * 97 + n;
    her = { ...bug('q', 0, 1, null, 0), size: 1.06, speed: 0.42, wait: 1.5, h: 0.5, gait: 0 };
    bugs = f.ws.map((x, i) => bug(String(i), i, n, x, f.d));
    // her court, and someone just in with news of flowers
    const court = Math.min(8, Math.floor(n * 0.5));
    bugs.slice(0, court).forEach((b, i) => { b.role = 'court'; b.place = (i / court) * 6.28; });
    dancer = null;
    if (n >= 7 && halfW > 6) {
      dancer = bugs[n - 1];
      dancer.role = 'dancer';
      dancer.tx = halfW * 0.62; dancer.ty = -halfH * 0.5;
      for (let k = 0; k < 8 && !free(dancer.tx, dancer.ty); k++) { dancer.tx = (k & 1 ? -1 : 1) * halfW * 0.62; dancer.ty = halfH * (0.5 - k * 0.14); }
      bugs.slice(n - 1 - Math.min(3, Math.floor((n - court - 1) / 3)), n - 1).forEach((b, i) => { b.role = 'watcher'; b.place = 2 + i * 1.3; });
    }
    bugs.forEach((b) => { wander(b); if (b.role === 'worker') { b.x = b.tx; b.y = b.ty; } else { b.x = her!.x + Math.cos(b.place) * 2.6; b.y = her!.y + Math.sin(b.place) * 2.6; } if (b.role === 'dancer' || b.role === 'watcher') { b.x = dancer!.tx; b.y = dancer!.ty + (b.role === 'watcher' ? 1.6 : 0); } });
    hatching.forEach((c, i) => bugs.push({ ...bug('', i, hatching.length, null, 0), x: c.x, y: c.y, out: c.hatch!, cell: c, far: 0.4, size: 0.92 }));
    bugs.length = Math.min(bugs.length, BEES);
    young = f.cell === 2 && hang ? { ...bug('young', 1, 2, null, 0), size: 1, speed: 0.6, wait: 1, x: hang.x + 1.6, y: hang.y - 2.4, tx: hang.x + 1.6, ty: hang.y - 2.4 } : null;
    // they've been at it all evening before you look in
    const t = clock;
    clock = -1;
    for (let k = 0; k < 90; k++) walk(1 / 12);
    clock = t;
  };

  // ---- a moment in their lives ----
  const walk = (dt: number) => {
    const q = her!;
    const goTo = (b: Bug, tx: number, ty: number, face: number | null, near: number) => {
      const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy);
      if (b.going ? d < near * 0.4 : d < near) {
        b.going = false;
        if (face !== null) { const a = turn(b.h, face); b.h += clamp(a, -2.4 * dt, 2.4 * dt); if (Math.abs(a) > 0.15) b.gait += dt * 7; }
        return true;
      }
      b.going = true;
      const a = turn(b.h, Math.atan2(dy, dx));
      b.h += clamp(a, -3.4 * dt, 3.4 * dt);
      const v = b.speed * Math.max(0.12, Math.cos(a)) * Math.min(1, d / 0.5 + 0.3);
      b.x += Math.cos(b.h) * v * dt; b.y += Math.sin(b.h) * v * dt;
      b.gait += dt * (5 + v * 9);
      return false;
    };
    if (goTo(q, q.tx, q.ty, null, 0.3) && (q.wait -= dt) < 0) { q.wait = 3 + roll() * 5; const a = roll() * 6.28, r = roll(); q.tx = Math.cos(a) * r * halfW * 0.3; q.ty = Math.sin(a) * r * halfH * 0.26; }
    q.dip = !q.going && q.wait > 1 && q.wait < 3; // looking into a cell before she lays in it
    // the new queen keeps near her cell, and out of the old one's way
    if (young && hang && goTo(young, young.tx, young.ty, null, 0.3) && (young.wait -= dt) < 0) { young.wait = 2 + roll() * 4; const a = roll() * 6.28; young.tx = hang.x + Math.cos(a) * 2; young.ty = hang.y - 1.6 + Math.sin(a) * 2; }
    for (const b of bugs) {
      if (b.out !== undefined) {
        // chewing her way out, head first
        const k = (clock - b.out - 0.15) / 1.3;
        if (k < 1) { b.z = -1.7 + 1.7 * ease(k); b.pitch = -1.45 * (1 - clamp((k - 0.45) / 0.55, 0, 1)); continue; }
        b.out = undefined; b.pitch = 0; wander(b); b.wait = 1;
      }
      if (b.role === 'court') {
        // round her in a ring: longer behind, where her body is
        const a = b.place + q.h, mx = q.x - Math.cos(q.h) * 0.55, my = q.y - Math.sin(q.h) * 0.55, rx = 2.65 + rnd(b.k) * 0.35, ry = 1.75 + rnd(b.k + 1) * 0.3;
        const lx = Math.cos(b.place) * rx, ly = Math.sin(b.place) * ry, tx = mx + Math.cos(q.h) * lx - Math.sin(q.h) * ly, ty = my + Math.sin(q.h) * lx + Math.cos(q.h) * ly;
        goTo(b, tx, ty, Math.atan2(my - b.y, mx - b.x) + Math.sin(a) * 0.1, 0.55);
      } else if (b.role === 'dancer') {
        // the waggle dance: a shaking run up the comb, then round to do it again, left and right by turns
        const T = 4.4, p = ((clock + 50) % (T * 2)) / T, side = p < 1 ? 1 : -1, u = p % 1, up = 1.25, run = 0.36;
        let x: number, y: number, a: number;
        if (u < run) { const s = u / run; x = 0; y = (s - 0.5) * 1.5; a = Math.PI / 2 + Math.sin(clock * 62) * 0.26; x += Math.sin(clock * 62) * 0.06; } else { const s = ((u - run) / (1 - run)) * Math.PI; x = side * Math.sin(s) * 0.95; y = Math.cos(s) * 0.75; a = Math.PI / 2 - side * s * 1.0; if (s > 2.4) a = Math.PI / 2 - side * (s + (s - 2.4) * ((Math.PI * 2 - Math.PI) / (Math.PI - 2.4))); }
        const tilt = -0.5, c = Math.cos(tilt), s = Math.sin(tilt);
        b.x += (b.tx + x * c - y * s * up - b.x) * Math.min(1, dt * 14); b.y += (b.ty + x * s + y * c * up - b.y) * Math.min(1, dt * 14);
        b.h += turn(b.h, a + tilt) * Math.min(1, dt * 26); b.gait += dt * 11; b.going = true;
      } else if (b.role === 'watcher' && dancer) {
        goTo(b, dancer.tx + Math.cos(b.place) * 2.1, dancer.ty + Math.sin(b.place) * 1.9, Math.atan2(dancer.y - b.y, dancer.x - b.x), 0.5);
      } else if (goTo(b, b.tx, b.ty, null, 0.3) && (b.wait -= dt) < 0) { b.wait = 1.5 + roll() * 6; b.dip = false; wander(b); } else if (!b.going) b.dip = rnd(b.k + Math.floor(b.tx * 10)) < 0.55 && b.wait > 0.6;
    }
    // too close: shuffle apart, or climb over whoever's in the way
    const everyone = [q, ...bugs, ...(young ? [young] : [])];
    everyone.forEach((b, i) => {
      if (b.out !== undefined) return;
      let up = 0;
      for (let j = 0; j < everyone.length; j++) {
        const c = everyone[j];
        if (i === j || c.out !== undefined) continue;
        const dx = b.x - c.x, dy = b.y - c.y, d = Math.hypot(dx, dy) || 0.01, near = j ? 1.15 : 1.5;
        if (d > near) continue;
        const k = 1 - d / near;
        if (b !== q && b.role !== 'dancer') { const push = k * (b.going ? 0.7 : 1.7) * dt; b.x += (dx / d) * push; b.y += (dy / d) * push; }
        if (i > j || b.going && !c.going && j) up = Math.max(up, Math.min(0.55, k * 1.1) + (i > j ? c.z * 0.5 : 0));
      }
      gaps.forEach((p) => { const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx / 1.5, dy) || 0.01; if (d < 1.3) { b.x += (dx / d) * dt * 1.2; b.y += (dy / d) * dt * 1.2; } });
      if (hang) { const dx = b.x - hang.x, dy = (b.y - hang.y + 1.2) / 1.6, d = Math.hypot(dx, dy) || 0.01; if (d < 1.1) { b.x += (dx / d) * dt * 2; b.y += (dy / d) * dt * 2; } }
      b.x = clamp(b.x, -halfW + 0.5, halfW - 0.5); b.y = clamp(b.y, -halfH + 0.5, halfH - 0.5);
      const k = Math.min(1, dt * 5), z0 = b.z;
      b.z += (up - b.z) * k;
      b.pitch += ((b.dip ? 0.3 : clamp(-(b.z - z0) / Math.max(dt, 0.001) * 0.35, -0.45, 0.45)) - b.pitch) * k;
    });
  };

  // ---- putting them where they are ----
  const pose = (s: BeeSet, i: number, b: Bug, t: number) => {
    const still = !moving, k = b.k, g = Math.sin(b.gait), low = 0.4;
    at(M, b.x, b.y, b.z + low * b.size - (b.dip ? 0.07 : 0), 0, 0, b.h, b.size);
    M.multiply(at(N, 0, 0, 0, 0, b.pitch, 0));
    const put = (m: THREE.InstancedMesh, l: THREE.Matrix4) => m.setMatrixAt(i, N.multiplyMatrices(M, l));
    // she breathes with her abdomen
    const breath = still ? 0 : Math.sin(t * 5 + k) * 0.03, wag = b.role === 'dancer' && !still ? Math.sin(t * 62) * 0.12 : 0;
    at(L, -0.24, 0, 0.0, 0, (s.long > 1.5 ? -0.06 : -0.11) + breath, wag);
    for (const m of [s.ab, ...s.abFur]) put(m, L);
    at(L, 0, 0, 0.02);
    for (const m of [s.th, ...s.thFur]) put(m, L);
    at(L, 0.46, 0, -0.02, 0, 0.12 + (b.dip ? 0.25 : 0), still ? 0 : Math.sin(t * 1.7 + k * 3) * 0.16 * Math.sin(t * 0.6 + k));
    put(s.head, L);
    // her feet move and her hips don't: three down, three swinging
    for (const [m, a] of [[s.legsA, g], [s.legsB, -g]] as const) { L.identity(); L.elements[8] = -a * 0.32; L.elements[14] = Math.max(0, Math.cos(b.gait) * (a === g ? 1 : -1)) * 0.03; put(m, L); }
    at(L, 0, 0, 0, b.role === 'dancer' && !still ? Math.sin(t * 90) * 0.12 : 0);
    put(s.wings, L);
    s.pollen.setMatrixAt(i, b.pollen ? M : HIDE);
    if (b.mite) {
      // treated: it lets go and drops
      const f = treated < 0 ? 0 : Math.max(0, clock - treated - rnd(k) * 0.8);
      at(L, b.x + Math.cos(b.h) * 0.02, b.y + Math.sin(b.h) * 0.02 - f * f * 9, b.z + 0.86 * b.size + f * 1.2, f * 5, f * 3, b.h + 0.6);
      s.mite.setMatrixAt(i, treated > 0 && !moving ? HIDE : L);
    } else s.mite.setMatrixAt(i, HIDE);
    if (s.long > 1.5) put(s.dot, at(L, 0, 0, 0.02)); else s.dot.setMatrixAt(i, HIDE);
  };
  // what she's wearing: the comb and the close-up both go by this, so she's the same bee in each
  const coat = (key: string): Coat => {
    const f = now!, b = bugs.find((x) => x.key === key);
    return b
      ? { col: f.col, band: f.band, fur: `#${b.fur.getHexString()}`, pollen: pollenOf(b.k), mite: b.mite && treated < 0, dot: f.dot }
      : { col: royalCol(f.col), band: f.band, fur: '#b5742c', pollen: '#f2b01e', mite: false, dot: f.dot };
  };
  const pollenOf = (k: number) => ['#f2b01e', '#e8781e', '#f4d64a'][Math.floor(rnd(k + 8) * 3)];
  const royalCol = (col: string) => `#${new THREE.Color(col).lerp(new THREE.Color('#d9771c'), 0.55).getHexString()}`;
  const paintBees = () => {
    const g = made!, f = now!;
    for (const s of [g.workers, g.queen]) bands(s.skin, s === g.queen ? royalCol(f.col) : f.col, f.band, s === g.queen);
    bugs.forEach((b, i) => { g.workers.thFur.forEach((m) => m.setColorAt(i, b.fur)); g.workers.pollen.setColorAt(i, C.set(pollenOf(b.k))); });
    g.workers.thFur.forEach((m) => (m.instanceColor!.needsUpdate = true));
    g.workers.pollen.instanceColor!.needsUpdate = true;
    g.queen.thFur.forEach((m) => { m.setColorAt(0, C.set('#b5742c')); m.setColorAt(1, C.set('#d9a75a')); m.instanceColor!.needsUpdate = true; });
    g.queen.dot.setColorAt(0, C.set(f.dot));
    g.queen.dot.instanceColor!.needsUpdate = true;
  };

  // ---- the marks on top: who's who ----
  let marks = new Map<string, HTMLElement>(), names: HTMLElement[] = [], over = '', focused = '';
  const label = (key: string, name: string, what: string) => `<i class="hg-nb${key === 'q' ? ' is-queen' : ''}" data-cell="${key}" tabindex="0" role="button" aria-label="${esc(what)}"><b>${esc(name)}</b></i>`;
  const drawMarks = () => {
    const f = now!;
    el.innerHTML = `<div class="hg-ncomb" role="group" aria-label="Inside the hive">${label('q', `Queen ${f.q.n}`, `Queen ${f.q.n}`)}${f.ws.map((x, i) => label(String(i), x.n, `${x.n}, ${jobOf(Math.max(0, f.d - x.born)).toLowerCase()}`)).join('')}${f.cell === 1 ? label('cell', "A queen cell. If the hive stays full, she's out tomorrow night", 'A queen cell') : young ? label('young', 'The new queen, just out of her cell', 'The new queen') : ''}${gaps.map((p) => `<span class="hg-gone-name" style="opacity:0">${esc(p.n)}</span>`).join('')}</div>`;
    marks = new Map([...el.querySelectorAll<HTMLElement>('[data-cell]')].map((x) => [x.dataset.cell!, x]));
    names = [...el.querySelectorAll<HTMLElement>('.hg-gone-name')];
    over = focused = '';
  };
  const onScreen = (x: number, y: number, z: number) => { V.set(x, y, z).project(made!.camera); return { x: (V.x * 0.5 + 0.5) * w, y: (0.5 - V.y * 0.5) * h }; };
  const placeMarks = () => {
    const put = (key: string, b: Bug, drop: number) => { const m = marks.get(key); if (!m) return; const p = onScreen(b.x, b.y, 0.5); m.style.transform = `translate(${p.x.toFixed(1)}px, ${(p.y + drop).toFixed(1)}px)`; };
    if (her) put('q', her, px * 0.45);
    if (young) put('young', young, px * 0.45);
    const wax = hang && marks.get('cell');
    if (wax && hang) { const p = onScreen(hang.x, hang.y - 1.2, 0.5); wax.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`; }
    for (const b of bugs) if (b.key && (frames % 10 === 0 || b.key === over || b.key === focused)) put(b.key, b, 0);
    gaps.forEach((p, i) => { const s = onScreen(p.x, p.y, 0.1); names[i].style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px) translate(-50%, -50%)`; names[i].style.opacity = String(clamp((clock - p.at) / 0.8, 0, 1)); });
  };
  const beeAt = (x: number, y: number) => {
    let best = '', d = Math.max(30, px * 0.95);
    const r = el.getBoundingClientRect();
    if (marks.has('cell') && hang) { const p = onScreen(hang.x, hang.y - 1.2, 0.5), q = Math.hypot(p.x + r.left - x, (p.y + r.top - y) / 1.6); if (q < d) { d = q; best = 'cell'; } }
    for (const b of [her!, ...bugs, ...(young ? [young] : [])]) {
      if (!b?.key) continue;
      const p = onScreen(b.x - Math.cos(b.h) * (b === her ? 0.5 : 0.15), b.y - Math.sin(b.h) * (b === her ? 0.5 : 0.15), 0.5 + b.z), q = Math.hypot(p.x + r.left - x, p.y + r.top - y) - (b === her ? 12 : 0);
      if (q < d) { d = q; best = b.key; }
    }
    return best;
  };
  // the cell and the new queen have no close-up: a tap says what they are
  const pick = (key: string) => {
    const own = key === 'cell' || key === 'young', was = marks.get(key)?.classList.contains('is-told');
    marks.forEach((m) => m.classList.remove('is-told'));
    if (!own) o.onBee(key); else if (!was) marks.get(key)?.classList.add('is-told');
  };
  const hover = (key: string) => {
    if (key === over) return;
    marks.get(over)?.classList.remove('is-on');
    over = key;
    marks.get(key)?.classList.add('is-on');
    el.style.cursor = key ? 'pointer' : 'grab';
  };
  let drag: { x: number; y: number; yaw: number; pitch: number; far: boolean; id: number } | null = null;
  el.addEventListener('pointerdown', (e) => { if (now) { drag = { x: e.clientX, y: e.clientY, yaw: want.yaw, pitch: want.pitch, far: false, id: e.pointerId }; try { el.setPointerCapture(e.pointerId); } catch { /* it's gone already */ } } });
  el.addEventListener('pointermove', (e) => {
    if (!now) return;
    if (!drag) { if (e.pointerType === 'mouse') hover(beeAt(e.clientX, e.clientY)); return; }
    if (e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) > 8) { drag.far = true; hover(''); }
    if (!drag.far) return;
    const k = 1.5 / Math.min(w, 700);
    want.yaw = clamp(drag.yaw - dx * k, -0.75, 0.75); want.pitch = clamp(drag.pitch + dy * k, -0.55, 0.75);
  });
  const letGo = (e: PointerEvent) => {
    const d = drag;
    drag = null;
    if (!now || !d || d.far || e.type === 'pointercancel') return;
    const key = beeAt(e.clientX, e.clientY);
    if (key) { e.stopPropagation(); pick(key); }
  };
  el.addEventListener('pointerup', letGo);
  el.addEventListener('pointercancel', letGo);
  el.addEventListener('pointerleave', () => hover(''));
  el.addEventListener('wheel', (e) => { if (!now) return; e.preventDefault(); want.zoom = clamp(want.zoom * Math.exp(e.deltaY * 0.001), 0.45, 1.15); }, { passive: false });
  el.addEventListener('focusin', (e) => { focused = (e.target as HTMLElement).dataset.cell ?? ''; });
  el.addEventListener('focusout', () => { focused = ''; });
  el.addEventListener('keydown', (e) => {
    const c = (e.target as Element).closest<HTMLElement>('[data-cell]');
    if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); pick(c.dataset.cell!); }
  });

  const draw = (settled: boolean) => {
    if (!now) return;
    made ??= build(o.env, w < 760);
    moving = !o.reduceMotion;
    if (settled || !moving) clock = 99;
    layout();
    levels(settled || !moving);
    drawMarks();
    populate();
    paintBees();
    fill(made.comb, cells);
    // on the whole scene, so the lamplight and the words' own movements stay with her
    el.parentElement!.style.setProperty('--mx', `${middle.x.toFixed(0)}px`);
    el.parentElement!.style.setProperty('--my', `${middle.y.toFixed(0)}px`);
    update(0, 0);
  };

  const update = (dt: number, t: number) => {
    const g = made;
    if (!now || !g || !her) return;
    const live = moving && dt > 0;
    if (live) { clock += dt; walk(Math.min(dt, 0.05)); }
    frames++;
    // honey finding its level, and lids coming off
    let stir = false;
    for (const c of stores) if (clock >= c.at && Math.abs(c.z - c.to) > 0.002) { c.z += (c.to - c.z) * (moving ? Math.min(1, dt * 4) : 1); stir = true; }
    if (stir || (hatching.length && clock > BEATS[3] && clock < BEATS[3] + 3.5)) fill(g.comb, cells);
    const G = g.comb.gone;
    G.count = gaps.length;
    gaps.forEach((p, i) => { const k = clamp((clock - p.at) / 0.8, 0, 1); G.setMatrixAt(i, at(M, p.x, p.y, 0.04, 0, 0, 0, Math.max(1, 34 / px))); G.setColorAt(i, C.setScalar(k * (0.5 + (moving ? Math.sin(t * 1.4 + i * 2) * 0.06 : 0)))); });
    if (gaps.length) G.instanceMatrix.needsUpdate = G.instanceColor!.needsUpdate = true;
    pose(g.queen, 0, her, t);
    if (young) { pose(g.queen, 1, young, t); g.queen.dot.setMatrixAt(1, HIDE); }
    bugs.forEach((b, i) => pose(g.workers, i, b, t));
    g.queen.all.forEach((m) => { m.count = young ? 2 : 1; m.instanceMatrix.needsUpdate = true; });
    g.workers.all.forEach((m) => { m.count = m === g.workers.dot ? 0 : bugs.length; m.instanceMatrix.needsUpdate = true; });
    // the camera: in close from the dark, then settling, and never quite still
    const k = moving ? Math.min(1, dt * 7) : 1, came = moving ? ease((clock - DARK) / 2.2) : 1;
    look.yaw += (want.yaw - look.yaw) * k; look.pitch += (want.pitch - look.pitch) * k; look.zoom += (want.zoom - look.zoom) * k;
    const yaw = 0.16 + look.yaw + (1 - came) * 0.7 + (moving ? Math.sin(t * 0.21) * 0.035 : 0), pitch = -0.3 + look.pitch - (1 - came) * 0.25 + (moving ? Math.sin(t * 0.17) * 0.025 : 0);
    if (w < 760 && say && frames % 8 === 1) upTo = Math.max(0, middle.y - (say.offsetTop || h) * 0.5);
    if (w >= 760) upTo = 0;
    up += (upTo - up) * (moving ? Math.min(1, dt * 5) : 1);
    g.camera.setViewOffset(w, h, w / 2 - middle.x, h / 2 - middle.y + up, w, h);
    // and a step back, so there's as much to see in what's left
    const r = dist * look.zoom * (0.5 + 0.5 * came) * (1 + (up / Math.max(1, middle.y)) * 0.55);
    // closer in, it's her you're looking at
    const tx = her.x * (1 - look.zoom) * 1.6, ty = her.y * (1 - look.zoom) * 1.6;
    g.camera.position.set(tx + Math.sin(yaw) * Math.cos(pitch) * r, ty + Math.sin(pitch) * r, Math.cos(yaw) * Math.cos(pitch) * r);
    g.camera.lookAt(tx, ty, 0);
    g.camera.updateMatrixWorld();
    g.lamp.position.set(her.x * 0.5 + halfW * 0.35, her.y * 0.5 - halfH * 0.3, 3.4);
    placeMarks();
  };

  return {
    coat,
    show(f: NightFrame) { now = f; clock = 0; treated = -1; w = el.clientWidth || w; h = el.clientHeight || h; Object.assign(look, { yaw: 0, pitch: 0, zoom: 1 }); Object.assign(want, look); draw(false); if (f.settled && moving) { levels(true); fill(made!.comb, cells); } },
    /** honey spent: that much of it drains out of the comb */
    spend(bank: number) {
      if (!now) return;
      now = { ...now, bank, banked: 0 };
      const full = Math.round(stores.length * fullness(bank));
      stores.forEach((c, i) => { if (i < full) return; if (c.kind === 'sealed') { c.kind = 'honey'; c.z = -0.1; } c.to = -DEEP - 0.35; c.at = 0; });
      if (!moving) update(0, 0);
    },
    /** treated: the mites let go and drop */
    treat(mites: number | null) { if (now) { now = { ...now, mites }; treated = clock; if (!moving) update(0, 0); } },
    /** the family's changed (some went to the spare hive): draw it as it is, already settled */
    redraw(f: Partial<NightFrame>) { if (!now) return; now = { ...now, ...f }; draw(true); },
    focus(key: string) { marks.get(key)?.focus({ preventScroll: true }); },
    clear() { now = null; her = young = null; hang = null; bugs = []; gaps = []; el.innerHTML = ''; },
    update,
    resize() {
      if (!now || !el.clientWidth || (el.clientWidth === w && el.clientHeight === h)) return;
      w = el.clientWidth; h = el.clientHeight;
      draw(true); // turned the phone round: the same night, already told
    },
    /** the comb's what there is to see, once it's dark enough to have come in */
    on: () => !!now && !!made && (clock >= DARK || !moving),
    get scene() { return made!.scene; },
    get camera() { return made!.camera; },
    /** the height on screen that's sharpest, 0 at the bottom */
    focusY: () => 1 - (middle.y - up) / h,
  };
}
