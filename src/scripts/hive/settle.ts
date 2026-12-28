// The swarm, sat down of an evening. Stop over any flowers and they each find
// one of their own, tidy themselves up and nod off, one after another, with the
// view down in the grass beside them. Then, when you fly them back to the door,
// they walk in one at a time, and the last one has a look back.
//
// Sat there, they can be stroked (`pat`): she lifts up into it, gives her wings
// a shiver, and the ones beside her shuffle up.
//
// Only looks: nothing's drunk, and it has no dice of its own.
import * as THREE from 'three';

export type Perch = { x: number; y: number; z: number };
type Seat = Perch & { wait: number; /** when she nods off, from landing */ nod: number; turn: number };

/** how far round them they'll look for a flower */
export const REACH = 2.9;
const near = (k: number) => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const { smoothstep, clamp } = THREE.MathUtils;

/** the thickest of the flowers within reach, so they sit in those and not beside them */
export function thickest(at: { x: number; z: number }, perches: Perch[]) {
  const here = perches.filter((p) => (p.x - at.x) ** 2 + (p.z - at.z) ** 2 < 3.4 * 3.4);
  let best = { x: at.x, z: at.z }, most = 0;
  for (const p of here) {
    const by = here.filter((q) => (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < 1.3 * 1.3), score = by.length - Math.hypot(p.x - at.x, p.z - at.z) * 0.8;
    if (score > most) { most = score; best = { x: by.reduce((a, q) => a + q.x, 0) / by.length, z: by.reduce((a, q) => a + q.z, 0) / by.length }; }
  }
  return best;
}
/** the highest bit of any flower close to (x, z), out of the places that are ok to sit */
export type Top = (x: number, z: number, ok: (x: number, z: number) => boolean) => Perch | null;
/** a place for each of n bees near (x, z), nearest the view first, and none right up against it. gap: leave a space in the middle for the ones who aren't here. top: moves each up onto the highest blossom beside her, so nobody's sat under someone else's petals */
export function seatsFor(n: number, at: { x: number; z: number }, perches: Perch[], gap: boolean, top?: Top): Perch[] {
  const here = perches.filter((p) => (p.x - at.x) ** 2 + (p.z - at.z) ** 2 < REACH * REACH && p.z - at.z < 1).sort((a, b) => (a.x - at.x) ** 2 + (a.z - at.z) ** 2 - (b.x - at.x) ** 2 - (b.z - at.z) ** 2);
  const out: Perch[] = [], hole = gap ? here[0] ?? { ...at, y: 0 } : null;
  const room = (p: Perch, d: number) => (!hole || Math.hypot(p.x - hole.x, p.z - hole.z) > 0.55) && out.every((s) => Math.hypot(p.x - s.x, p.z - s.z) > d);
  // well apart if they can be, closer if they can't
  for (const d of [0.34, 0.24]) for (const p of here) { if (out.length >= n) break; if (!out.includes(p) && room(p, d)) out.push(p); }
  // and the rest in the grass between
  for (let i = 0, tries = 0; out.length < n && tries < 900; tries++, i++) {
    const a = i * 2.39996, r = 0.35 + 0.17 * Math.sqrt(i) * (1 + (i % 3) * 0.12), p = { x: at.x + Math.cos(a) * r, z: at.z + Math.min(0.9, Math.sin(a) * r * 0.8), y: 0.2 + near(i) * 0.1 };
    if (room(p, tries < 500 ? 0.24 : 0.1)) out.push(p);
  }
  if (top) for (let i = 0; i < out.length; i++) {
    const p = out[i], up = top(p.x, p.z, (x, z) => (!hole || Math.hypot(x - hole.x, z - hole.z) > 0.5) && out.every((s) => s === p || Math.hypot(x - s.x, z - s.z) > 0.32));
    if (up && up.y > p.y) out[i] = up;
  }
  return out.sort((a, b) => b.z - a.z);
}

export function createSettle(o: { still: boolean }) {
  let seats: Seat[] = [], t = -1, k = 0, wide = 0.7; // wide: how far the middle of them reaches, either way
  let pats: { i: number; t: number }[] = [];
  const eye = new THREE.Vector3(), at = new THREE.Vector3(), mid = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), m = new THREE.Matrix4();
  // ---- going in ----
  let inT = -1, count = 0, door = { y: 0.12, z: -0.95 };
  const gap = () => Math.min(0.34, 4.2 / Math.max(1, count));
  const starts = (i: number) => (i === count - 1 && count > 1 ? 1 + (count - 1) * gap() + 0.7 : 1 + i * gap());
  const LOOK = 1.5; // how long the last one stops for
  const doorShot = { eye: new THREE.Vector3(), at: new THREE.Vector3() };
  return {
    get on() { return t >= 0; },
    get t() { return t; },
    /** how far down in the grass the view is */
    get k() { return Math.max(k, inT >= 0 ? 1 : 0); },
    sit(n: number, by: { x: number; z: number }, perches: Perch[], left: boolean, top?: Top) {
      const x = thickest(by, perches);
      const s = seatsFor(n, x, perches, left, top);
      seats = s.map((p, i) => ({ ...p, wait: near(i + n) * 1.6, nod: 9 + ((i * 7) % Math.max(1, n)) * Math.min(1.3, 22 / Math.max(1, n)), turn: Math.PI + (near(i * 3 + 1) - 0.5) * 2.6 }));
      if (seats[0]) seats[0].nod = 9 + Math.min(1.3 * n, 22) + 3; // the one doing the talking is last off
      t = 0; pats = [];
      // the view's on the ones in the middle. With a big swarm the rest go off the sides
      const close = [...s].sort((a, b) => Math.hypot(a.x - x.x, a.z - x.z) - Math.hypot(b.x - x.x, b.z - x.z)).slice(0, 14), m = Math.max(1, close.length);
      mid.set(close.reduce((a, p) => a + p.x, 0) / m, close.reduce((a, p) => a + p.y, 0) / m, close.reduce((a, p) => a + p.z, 0) / m);
      wide = clamp(Math.max(0, ...close.map((p) => Math.abs(p.x - mid.x))), 0.45, 1.1);
    },
    /** up and off again */
    rise() { t = -1; seats = []; pats = []; },
    /** a stroke, for whoever's in the ith seat */
    pat(i: number) { if (t >= 0 && seats[i] && !pats.some((p) => p.i === i && t - p.t < 0.45)) pats.push({ i, t }); },
    /** how much she's making of it, 0 to 1, and a bit for a neighbour having a fuss made of her */
    fuss(i: number) {
      let most = 0;
      for (const p of pats) {
        const far = p.i === i ? 0 : Math.hypot(seats[p.i].x - seats[i].x, seats[p.i].z - seats[i].z);
        if (far > 0.75) continue;
        const a = t - p.t - far * 0.5;
        most = Math.max(most, smoothstep(a, 0, 0.22) * (1 - smoothstep(a, 1.3, 2.6)) * (far ? 0.4 : 1));
      }
      return most;
    },
    end() { this.rise(); k = 0; inT = -1; },
    seat: (i: number): Seat | undefined => (t >= 0 ? seats[i] : undefined),
    /** how much of the swarm's asleep, 0 to 1 */
    get asleep() { return t < 0 || !seats.length ? 0 : seats.filter((s) => t > s.nod + s.wait).length / seats.length; },
    /** how a bee sits: washing her face, then her head going, then asleep */
    pose(i: number, time: number) {
      const s = seats[i], a = t - s.wait - 1.2, ph = i * 1.7;
      if (o.still) return { bank: 0, flap: -1.2, pitch: -0.22 + 0.3 * this.fuss(i), lift: 0 };
      const wash = smoothstep(a, 0.6, 1.4) * (1 - smoothstep(a, s.nod - 4.5, s.nod - 3.5)) * smoothstep(Math.sin(time * 0.9 + ph), -0.2, 0.4);
      // twice her head goes, and she catches it. The third time she doesn't
      const w = a - (s.nod - 3.4), drop = (from: number) => smoothstep(w, from, from + 0.9) * (1 - smoothstep(w, from + 0.95, from + 1.12)), gone = smoothstep(w, 2.6, 3.8);
      const fuss = this.fuss(i), shiver = fuss * fuss * Math.max(0, Math.sin(time * 5 + ph)); // up into it, and a shiver
      const breath = Math.sin(time * 1.3 + ph) * 0.018 * gone;
      return {
        bank: Math.sin(time * 17 + ph) * 0.05 * wash + Math.sin(time * 9 + ph) * 0.13 * fuss,
        flap: -1.2 + (1 - gone) * Math.max(0, Math.sin(time * 1.1 + ph * 3) - 0.96) * 14 + shiver * (0.35 + 0.3 * Math.sin(time * 60)),
        pitch: -0.12 - wash * (0.16 + 0.05 * Math.sin(time * 17 + ph)) - 0.2 * Math.max(drop(0), drop(1.3)) - 0.26 * gone + breath + fuss * (0.24 + 0.2 * gone),
        lift: breath * 0.25 - 0.012 * gone + 0.035 * fuss,
      };
    },
    // ---- in at the door ----
    /** n of them, in at this door: how high it is, and how far in front of the middle of the hive */
    goIn(n: number, d: { y: number; z: number }) { count = n; door = d; inT = 0; this.rise(); },
    get homing() { return inT >= 0; },
    /** the queen goes first: down off the lid, and in */
    get led() { return inT; },
    /** the middle of where they're sat */
    get mid() { return mid; },
    /** that's all of them */
    get done() { return inT >= 0 && inT > (count ? starts(count - 1) + (count > 1 ? LOOK : 0) + 1.7 : 0.6); },
    /** where the ith is: up to the board, along it and in. gone: through the door */
    walk(i: number) {
      const last = i === count - 1 && count > 1, a = inT - starts(i), pause = last ? LOOK : 0;
      const side = ((i % 3) - 1) * 0.13, from = door.z - 0.5;
      const land = smoothstep(a, -0.9, 0), w = a <= 0.25 ? 0 : last && a > 0.25 ? clamp((a - 0.25 - (a > 0.6 ? Math.min(pause, a - 0.6) : 0)) / 0.95, 0, 1) : clamp((a - 0.25) / 0.95, 0, 1);
      const back = last ? smoothstep(a, 0.6, 0.85) * (1 - smoothstep(a, 0.6 + pause - 0.3, 0.6 + pause)) : 0;
      return { x: side * (1 - w * 0.75), y: door.y + (1 - land) * 0.5, z: from + w * 0.62, land, w, back, gone: w >= 1, off: a < -0.9 };
    },
    tick(dt: number, moving: boolean) {
      if (inT >= 0) inT += dt;
      if (t >= 0) t += dt;
      if (pats.length) pats = pats.filter((p) => t - p.t < 3.2);
      const want = t >= 0 && !moving ? 1 : 0;
      k = o.still ? want : clamp(k + (want ? dt / 2.6 : -dt / 0.8), 0, 1);
    },
    /** moves the camera, which is already where the swarm's flown from */
    view(camera: THREE.PerspectiveCamera) {
      const tall = camera.aspect < 0.8;
      if (k > 0) {
        const e = k * k * (3 - 2 * k), creep = o.still || t < 0 ? 0 : 1 - Math.exp(-t / 14);
        // looking down on them from in front, over the tops of the flowers: near
        // enough to fill the view, never down among the stems. It wanders a little
        const away = Math.max(tall ? 2 : 2.1, (wide + 0.3) / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect)) * (1.1 - creep * 0.1), round = o.still || t < 0 ? 0.1 : 0.1 + Math.sin(t * 0.07) * 0.16;
        eye.set(mid.x + Math.sin(round) * away, mid.y + away * 0.4, mid.z + Math.cos(round) * away);
        at.set(mid.x, mid.y + away * 0.07, mid.z);
        camera.position.lerp(eye, e);
        camera.quaternion.slerp(q.setFromRotationMatrix(m.lookAt(eye, at, up)), e);
      }
      if (inT >= 0) {
        // beside the door, low down, with the light coming out of it
        const e = o.still ? 1 : smoothstep(inT, 0, 1.5);
        doorShot.eye.set(tall ? 1.9 : 2.2, 1.45, door.z - (tall ? 3.1 : 3.2)); // short of the garden
        doorShot.at.set(tall ? 0.05 : 0.1, 0.34, door.z + 0.1);
        camera.position.lerp(doorShot.eye, e);
        camera.quaternion.slerp(q.setFromRotationMatrix(m.lookAt(doorShot.eye, doorShot.at, up)), e);
      }
      camera.updateMatrixWorld();
    },
  };
}
