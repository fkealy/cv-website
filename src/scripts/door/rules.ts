// The fight at the hive door, as rules only: no drawing, no DOM. Ported from
// the flat prototype at public/lab/door/ (its "meadow" layout), so the balance
// found there with the bots carries over. Everything is in the prototype's
// plan frame: 390 wide, 844 deep, the hive low at y = 700 with its door facing
// up the meadow (towards y = 0), wasps coming in from the top and the sides.
// The 3D view maps this plan onto the ground.
import { flyStep, type Steer } from './flight';

export const W = 390, H = 844;
export const HX = 195, HY = 700, HS = 64; // the hive: centre, half its size
export const DOOR = { x: HX, y: HY - (HS + 10) };

export type Control = 'drag' | 'swipe' | 'throw' | 'tapmove' | 'flick';
/** swipe and throw play by the same rules; only the gestures differ */
const throws = (c: Control) => c === 'throw' || c === 'swipe';

export const DEF = {
  control: 'drag' as Control,
  supply: true,
  forage: false, // no foragers in the fight: the cosy day and the attack are separate
  hornet: true,
  startGuards: 5,
  reserve: 27,
  outEvery: 0.7,
  zoneR: 120,
  tether: 345,
  moveSpeed: 400,
  moveAccel: 1500,
  turnRate: 3.6,
  flickMax: 8,
  flickRange: 340,
  flickSurvive: 0.85,
  throwAuto: 1.5,
  throwWasps: 1.2,
  dragWasps: 1.1,
  launchEvery: 0.7,
  latchNeed: 2,
  survive: 0.85,
  scrumCost: 3,
  waspMul: 1.5,
  hoverMin: 1.5,
  hoverMax: 4.5,
  diveSpeed: 180,
  lives: 6,
  heatNeed: 8,
  heatCost: 3,
  // what the beekeeper's done: wind on the guards (plan px/s, from where the hive stands),
  // a reducer on the door (the chance the guards there turn a wasp back), traps that catch wasps before they arrive
  windX: 0,
  windY: 0,
  reducer: 0,
  traps: 0,
};
export type Settings = typeof DEF;

export type WaspState = 'enter' | 'hover' | 'dive' | 'dead' | 'in' | 'gone' | 'leave';
export type Wasp = {
  kind: 'wasp' | 'hornet'; x: number; y: number; state: WaspState; t: number;
  latched: number; incoming: number; hp: number; hx: number; hy: number; hold: number; ph: number;
  turned?: boolean;
};
export type Launcher = {
  x: number; y: number; vx: number; vy: number; went: number; target: Wasp | null;
  state: 'fly' | 'out' | 'latched' | 'back' | 'dead'; flick: boolean; ox: number; oy: number;
};
export type Recruit = { x: number; y: number };
export type Forager = { x: number; y: number; tx: number; ty: number; n: number };
export type Ball = { x: number; y: number; target: Wasp; t: number };
/** things that happened this step, for the view to show and the speaker to play */
export type Ev =
  | { e: 'turned'; x: number; y: number }
  | { e: 'kill'; x: number; y: number; hornet: boolean }
  | { e: 'in'; x: number; y: number }
  | { e: 'scrum'; x: number; y: number; n: number }
  | { e: 'joined'; x: number; y: number; n: number }
  | { e: 'snatched'; x: number; y: number }
  | { e: 'snap'; x: number; y: number }
  | { e: 'wave'; n: number }
  | { e: 'charged' }
  | { e: 'heat' }
  | { e: 'away' }
  | { e: 'over'; held: boolean };

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const dist = (a: number, b: number, c: number, d: number) => Math.hypot(a - c, b - d);
export const alive = (w: Wasp) => w.state !== 'dead' && w.state !== 'in' && w.state !== 'gone';

export function createFight(over: Partial<Settings> = {}) {
  const S: Settings = { ...DEF, ...over };
  const manual = () => S.control === 'flick';
  const home = () => S.control === 'flick';
  const moves = () => S.control !== 'flick';

  const fresh = () => {
    const m = S.waspMul * (throws(S.control) ? S.throwWasps : S.control === 'drag' ? S.dragWasps : 1);
    const sizes = [5, 8, 11].map((n) => Math.max(1, Math.round(n * m)));
    const due: { at: number; kind: 'wasp' | 'hornet'; wave: number }[] = [];
    [2, 17, 32].forEach((at, i) => { for (let j = 0; j < sizes[i]; j++) due.push({ at: at + j * 0.7, kind: 'wasp', wave: i + 1 }); });
    // each trap catches a few, spread over the waves
    let caught = 0;
    for (let k = 0; k < S.traps * 3; k++) { const i = due.length - 1 - k * 2; if (i >= 0 && due[i]) { due.splice(i, 1); caught++; } }
    if (S.hornet) due.push({ at: 44, kind: 'hornet', wave: 3 });
    return {
      t: 0, due, wave: 0, n: S.startGuards, reserve: S.supply ? S.reserve : 0, outT: 0.5,
      gx: DOOR.x, gy: DOOR.y - 10, gxTo: DOOR.x, gyTo: DOOR.y - 10, vx: 0, vy: 0, turn: 0, flying: false, steer: null as Steer,
      lives: S.lives, gotIn: 0, kills: 0, lost: 0, joined: 0, snatched: 0,
      heat: 0, launchT: 0, forT: 6, stop: 0, over: false,
      wasps: [] as Wasp[], launchers: [] as Launcher[], recruits: [] as Recruit[], foragers: [] as Forager[], balls: [] as Ball[],
      total: sizes.reduce((a, b) => a + b, 0) - caught, trapped: caught, turned: 0,
      events: [] as Ev[],
    };
  };
  let G = fresh();
  const ev = (e: Ev) => G.events.push(e);

  /** the guard cloud's half-width, growing with its size */
  const half = () => clamp(10 + G.n * 1.4, 10, 60);
  const C = () => ({ x: G.gx, y: G.gy });

  const edgePoint = () => {
    const side = [0, 0, 1, 3][Math.floor(rand(0, 4))];
    if (side !== 0) return { x: side === 1 ? W + 20 : -20, y: rand(60, HY - 160) };
    return { x: rand(0, W), y: -20 };
  };

  const spawn = (kind: 'wasp' | 'hornet') => {
    const w: Wasp = { kind, x: 0, y: -20, state: 'enter', t: 0, latched: 0, incoming: 0, hp: kind === 'hornet' ? 30 : 3,
      hx: 0, hy: 0, hold: rand(S.hoverMin, Math.max(S.hoverMin, S.hoverMax)), ph: rand(0, 6.3) };
    const e = edgePoint(); w.x = e.x; w.y = e.y;
    // hang about somewhere between the hive and where she came in
    const a = Math.atan2(e.y - HY, e.x - HX) + rand(-0.5, 0.5), r = rand(200, 520);
    w.hx = clamp(HX + Math.cos(a) * r, 24, W - 24); w.hy = clamp(HY + Math.sin(a) * r, 80, H - 30);
    if (kind === 'hornet') { w.hold = 25; w.hx = HX; w.hy = HY - 320; }
    G.wasps.push(w);
  };

  const kill = (w: Wasp) => {
    w.state = 'dead'; w.t = 0; G.stop = 0.05;
    if (w.kind === 'wasp') G.kills++;
    ev({ e: 'kill', x: w.x, y: w.y, hornet: w.kind === 'hornet' });
    const was = G.heat; G.heat = Math.min(1, G.heat + 1 / S.heatNeed);
    if (was < 1 && G.heat >= 1) ev({ e: 'charged' });
    // the guards hanging on her let go and fly home, most of them
    for (const l of G.launchers) if (l.target === w && l.state !== 'back') {
      if (Math.random() < (l.flick ? S.flickSurvive : S.survive)) l.state = 'back'; else { l.state = 'dead'; G.lost++; }
    }
  };

  const launch = (w: Wasp) => {
    if (G.n <= 0) return;
    G.n--; w.incoming++;
    const h = half() * 0.6, c = C();
    G.launchers.push({ x: c.x + rand(-h, h), y: c.y + rand(-h, h), vx: 0, vy: 0, went: 0, target: w, state: 'out', flick: false, ox: rand(-7, 7), oy: rand(-5, 5) });
  };

  /** the heat ball: guards ball up round the hornet (or the nearest wasp) and cook her */
  const fireHeat = () => {
    if (G.heat < 1 || G.n < S.heatCost || G.over) return false;
    const c = C();
    let target = G.wasps.find((w) => w.kind === 'hornet' && alive(w));
    if (!target) { let best = 1e9; for (const w of G.wasps) if (alive(w)) { const d = dist(w.x, w.y, c.x, c.y); if (d < best) { best = d; target = w; } } }
    if (!target) return false;
    G.heat = 0; G.n -= S.heatCost; G.lost += S.heatCost;
    G.balls.push({ x: c.x, y: c.y - 10, target, t: 0 });
    ev({ e: 'heat' });
    return true;
  };

  /** where the guards should go (tapmove, throw), kept within reach of the hive */
  const aim = (x: number, y: number) => {
    if (!moves()) return;
    let dx = x - HX, dy = y - HY; const d = Math.hypot(dx, dy);
    if (d > S.tether) { dx *= S.tether / d; dy *= S.tether / d; }
    G.gxTo = clamp(HX + dx, 16, W - 16); G.gyTo = clamp(HY + dy, 70, HY - HS); // never behind the hive, where the camera can't see them
  };

  /** a drag turned into a squad: direction, and how many go (longer drag, more bees) */
  const squadOf = (dx: number, dy: number) => {
    const len = Math.hypot(dx, dy);
    if (len < 18) return null;
    return { x: dx / len, y: dy / len, n: clamp(Math.round(len / 22), 1, Math.min(S.flickMax, G.n)), len };
  };
  const sendSquad = (f: { x: number; y: number; n: number }) => {
    const c = C();
    for (let i = 0; i < f.n && G.n > 0; i++) {
      G.n--;
      const sp = 380, a = Math.atan2(f.y, f.x) + (i - (f.n - 1) / 2) * 0.07;
      G.launchers.push({ x: c.x + rand(-6, 6), y: c.y + rand(-6, 6), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, went: -i * 14, target: null, state: 'fly', flick: true, ox: rand(-7, 7), oy: rand(-5, 5) });
    }
  };

  const end = () => {
    if (G.over) return;
    G.over = true;
    ev({ e: 'over', held: G.lives > 0 });
  };

  const step = (dt: number) => {
    if (G.over) return;
    if (G.stop > 0) { G.stop -= dt; return; }
    G.t += dt;
    while (G.due.length && G.t >= G.due[0].at) {
      const d = G.due.shift()!;
      if (d.wave !== G.wave) { G.wave = d.wave; ev({ e: 'wave', n: d.wave }); }
      spawn(d.kind);
    }

    // the guards fly to where you want them: they speed up, cruise, and slow as they arrive, so it feels like flying, not dragging
    if (home()) { G.gxTo = DOOR.x; G.gyTo = DOOR.y - 10; }
    {
      const px = G.gx, py = G.gy;
      flyStep(G, moves() ? G.steer : null, dt, S.moveSpeed, S.moveAccel, S.turnRate);
      const gust = 0.6 + 0.4 * Math.sin(G.t * 0.9);
      G.gx += S.windX * dt * gust; G.gy += S.windY * dt * gust;
      // the same bounds as aim(): on a tether to the hive, never behind it; scrape along the edge
      let dx = G.gx - HX, dy = G.gy - HY; const d = Math.hypot(dx, dy);
      if (d > S.tether) { dx *= S.tether / d; dy *= S.tether / d; }
      const cx = clamp(HX + dx, 16, W - 16), cy = clamp(HY + dy, 70, HY - HS);
      if (Math.abs(cx - G.gx) > 0.01 || Math.abs(cy - G.gy) > 0.01) { G.gx = cx; G.gy = cy; G.vx = (cx - px) / dt; G.vy = (cy - py) / dt; if (G.flying) { G.gxTo = cx; G.gyTo = cy; } }
    }
    const c = C();

    // more guards out of the door
    const busy = G.due.length > 0 || G.wasps.some(alive);
    G.outT -= dt;
    if (G.reserve > 0 && G.outT <= 0 && busy) { G.outT = S.outEvery; G.reserve--; G.recruits.push({ x: DOOR.x + rand(-10, 10), y: DOOR.y }); }
    for (let i = G.recruits.length - 1; i >= 0; i--) {
      const r = G.recruits[i], dx = c.x - r.x, dy = c.y - r.y, d = Math.hypot(dx, dy) || 1;
      if (d < half()) { G.n++; G.recruits.splice(i, 1); continue; }
      const sp = Math.min(d, 160 * dt); r.x += dx / d * sp; r.y += dy / d * sp;
    }

    // guards go for whatever's in the ring
    G.launchT -= dt;
    if (!manual() && G.launchT <= 0 && G.n > 0) {
      let best: Wasp | null = null, bd = S.zoneR;
      for (const w of G.wasps) {
        if (!alive(w)) continue;
        if (w.kind === 'wasp' && w.latched + w.incoming >= S.latchNeed) continue;
        const d = dist(w.x, w.y, c.x, c.y); if (d < bd) { bd = d; best = w; }
      }
      if (best) { G.launchT = S.launchEvery * (throws(S.control) ? S.throwAuto : 1) / (1 + G.n / 12); launch(best); }
    }

    for (let i = G.launchers.length - 1; i >= 0; i--) {
      const l = G.launchers[i], w = l.target;
      if (l.state === 'fly') {
        // a thrown squad: straight out, grabbing the first thing it meets, home if it meets nothing
        l.x += l.vx * dt; l.y += l.vy * dt; l.went += 380 * dt;
        let hitW: Wasp | null = null;
        for (const o of G.wasps) if (alive(o) && dist(o.x, o.y, l.x, l.y) < (o.kind === 'hornet' ? 20 : 15) && (o.kind === 'hornet' || o.latched < S.latchNeed)) { hitW = o; break; }
        if (hitW) {
          if (hitW.kind === 'hornet') { l.state = 'dead'; G.lost++; ev({ e: 'snap', x: hitW.x, y: hitW.y }); continue; }
          l.target = hitW; l.state = 'latched'; hitW.latched++;
          if (hitW.latched >= S.latchNeed) kill(hitW);
        } else if (l.went > S.flickRange || l.x < -20 || l.x > W + 20 || l.y < -20 || l.y > H + 20) l.state = 'back';
        continue;
      }
      if (l.state === 'out' && w) {
        if (!alive(w)) { l.state = 'back'; w.incoming = Math.max(0, w.incoming - 1); continue; }
        const dx = w.x - l.x, dy = w.y - l.y, d = Math.hypot(dx, dy) || 1, sp = 380 * dt;
        if (d < 10) {
          w.incoming = Math.max(0, w.incoming - 1);
          if (w.kind === 'hornet') { l.state = 'dead'; G.lost++; ev({ e: 'snap', x: w.x, y: w.y }); continue; }
          l.state = 'latched'; w.latched++;
          if (w.latched >= S.latchNeed) kill(w);
        } else { l.x += dx / d * sp; l.y += dy / d * sp; }
      } else if (l.state === 'latched' && w) {
        if (!alive(w)) { l.state = 'back'; continue; }
        l.x = w.x + l.ox; l.y = w.y + l.oy;
      } else if (l.state === 'back') {
        const dx = c.x - l.x, dy = c.y - 6 - l.y, d = Math.hypot(dx, dy) || 1, sp = 260 * dt;
        if (d < 12) { G.n++; G.launchers.splice(i, 1); } else { l.x += dx / d * sp; l.y += dy / d * sp; }
      } else G.launchers.splice(i, 1);
    }

    // the wasps
    const atDoor = (w: Wasp) => {
      // a scrum at the door if the guards are there: she dies, and takes some with her
      if (G.n > 0 && dist(w.x, w.y, c.x, c.y) < half() + 8) {
        const k = Math.min(G.n, S.scrumCost); G.n -= k; G.lost += k; kill(w);
        if (k) ev({ e: 'scrum', x: w.x, y: w.y, n: k });
        return true;
      }
      return false;
    };
    for (const w of G.wasps) {
      w.t += dt; w.ph += dt * 3;
      if (w.state === 'dead') { if (w.t > 0.8) w.state = 'gone'; continue; }
      if (!alive(w)) continue;
      const slow = 1 / (1 + 0.7 * w.latched);
      if (w.state === 'enter') {
        const dx = w.hx - w.x, dy = w.hy - w.y, d = Math.hypot(dx, dy) || 1;
        if (d < 6) { w.state = 'hover'; w.t = 0; } else { w.x += dx / d * 160 * dt * slow; w.y += dy / d * 160 * dt * slow; }
      } else if (w.state === 'hover') {
        if (w.kind === 'hornet') {
          w.x = HX + Math.sin(w.t * 0.35) * 150; w.y = HY - 320 + Math.cos(w.t * 0.7) * 50;
          for (const f of G.foragers) if (f.n > 0 && dist(f.x, f.y, w.x, w.y) < 46) { f.n--; G.snatched++; ev({ e: 'snatched', x: f.x, y: f.y }); }
          if (w.t > w.hold) { w.state = 'leave'; ev({ e: 'away' }); }
          continue;
        }
        w.x = w.hx + Math.sin(w.ph) * 16; w.y = w.hy + Math.cos(w.ph * 1.3) * 8;
        if (w.t > w.hold) w.state = 'dive';
      } else if (w.state === 'leave') {
        const dx = w.x - HX, dy = w.y - HY, d = Math.hypot(dx, dy) || 1;
        w.x += dx / d * 90 * dt; w.y += dy / d * 90 * dt;
        if (w.x < -40 || w.x > W + 40 || w.y < -40 || w.y > H + 40) w.state = 'gone';
      } else if (w.state === 'dive') {
        const sp = S.diveSpeed * slow;
        // in towards the door, curving round the hive to come at it from the front
        let tx = DOOR.x, ty = DOOR.y - 4;
        const front = w.y < HY - HS;
        if (!front && Math.abs(w.x - HX) < HS + 30) { tx = w.x < HX ? HX - HS - 34 : HX + HS + 34; ty = HY - (HS + 20); }
        const dx = tx - w.x, dy = ty - w.y, d = Math.hypot(dx, dy) || 1;
        if (atDoor(w)) continue;
        if (dist(w.x, w.y, DOOR.x, DOOR.y - 4) < 8 && S.reducer && !w.turned && Math.random() < S.reducer) { w.turned = true; w.state = 'leave'; G.turned++; ev({ e: 'turned', x: DOOR.x, y: DOOR.y }); }
        else if (dist(w.x, w.y, DOOR.x, DOOR.y - 4) < 8) { w.state = 'in'; G.gotIn++; G.lives--; ev({ e: 'in', x: DOOR.x, y: DOOR.y }); }
        else { w.x += dx / d * sp * dt; w.y += dy / d * sp * dt; }
      }
    }

    // foragers coming home; fly them through the guards and they join
    if (S.forage && busy) {
      G.forT -= dt;
      if (G.forT <= 0) {
        G.forT = rand(5, 8);
        const e = edgePoint();
        G.foragers.push({ x: e.x, y: e.y, tx: DOOR.x, ty: DOOR.y, n: Math.round(rand(2, 4)) });
      }
    }
    for (let i = G.foragers.length - 1; i >= 0; i--) {
      const f = G.foragers[i], dx = f.tx - f.x, dy = f.ty - f.y, d = Math.hypot(dx, dy) || 1;
      if (f.n <= 0) { G.foragers.splice(i, 1); continue; }
      if (dist(f.x, f.y, c.x, c.y) < half() + 14) { G.n += f.n; G.joined += f.n; ev({ e: 'joined', x: f.x, y: f.y, n: f.n }); G.foragers.splice(i, 1); continue; }
      if (d < 6) G.foragers.splice(i, 1); // missed: they go in and get on with the day
      else { f.x += dx / d * 85 * dt; f.y += dy / d * 85 * dt; }
    }

    // the heat ball
    for (let i = G.balls.length - 1; i >= 0; i--) {
      const b = G.balls[i], w = b.target; b.t += dt;
      if (!alive(w)) { G.balls.splice(i, 1); continue; }
      const d = dist(b.x, b.y, w.x, w.y);
      if (d < 14) { b.x = w.x; b.y = w.y; w.hp -= 12 * dt; if (w.kind === 'wasp') w.hp = 0; if (w.hp <= 0) kill(w); }
      else { b.x += (w.x - b.x) / d * 300 * dt; b.y += (w.y - b.y) / d * 300 * dt; }
      for (const o of G.wasps) if (o !== w && o.kind === 'wasp' && alive(o) && dist(o.x, o.y, b.x, b.y) < 34) kill(o);
    }

    if (G.lives <= 0 || (!G.due.length && !G.wasps.some(alive) && !G.balls.length)) end();
  };

  return {
    get G() { return G; },
    S,
    reset: (o: Partial<Settings> = {}) => { Object.assign(S, o); G = fresh(); },
    step, aim, fly: (st: Steer) => { G.steer = st; }, squadOf, sendSquad, fireHeat, half,
    door: () => DOOR,
  };
}
export type Fight = ReturnType<typeof createFight>;
