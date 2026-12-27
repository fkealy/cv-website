// The end of a hive. No box pops up: the raiders go, the light goes, and the
// view crosses from the broken hive to a branch where whoever got out has
// gathered. What was lost is settled and saved before any of this starts
// (`settleFall` in the game), so nothing here can change it.
//
// Also the empty hive itself, which stays in the meadow and at the apiary.
//
// Only looks, with its own random numbers.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { seeded } from './grass';

type Windy = <M extends THREE.Material>(mat: M, k?: number, glow?: number, soft?: boolean) => M;

/** the last of the summer gone out of it: grey wood, one side sunk, bits of comb in the grass. In place */
export function wreck(g: THREE.Object3D, k = 1) {
  g.traverse((x: THREE.Object3D) => {
    if (!(x instanceof THREE.Mesh)) return;
    const was = x.material as THREE.MeshStandardMaterial, m = (x.material = was.clone());
    m.onBeforeCompile = was.onBeforeCompile; m.customProgramCacheKey = was.customProgramCacheKey; // a copy leaves its grain behind
    m.color.lerp(new THREE.Color('#4a463f'), 0.5 * k).multiplyScalar(1 - 0.18 * k);
  });
  return g;
}
/** how it leans, k from standing to down */
export const lean = (g: THREE.Object3D, k: number) => { g.rotation.z = -0.3 * k; g.rotation.x = 0.07 * k; g.position.y = -0.16 * k; };

/** broken comb in the grass round it */
export function crumbs(id: string) {
  let n = 11;
  for (const c of id) n = (n * 31 + c.charCodeAt(0)) % 2147483646;
  const rnd = seeded(n + 1), g = new THREE.Group(), geo = new THREE.CylinderGeometry(0.12, 0.12, 0.05, 6);
  const mats = ['#c98a2c', '#8f6a34', '#6d5330'].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.6 }));
  for (let i = 0; i < 11; i++) {
    const m = new THREE.Mesh(geo, mats[i % 3]), a = rnd() * 6.283, d = 0.95 + rnd() * 0.75;
    m.position.set(Math.cos(a) * d + 0.25, 0.05 + rnd() * 0.05, Math.sin(a) * d);
    m.rotation.set((rnd() - 0.5) * 0.9, rnd() * 3, (rnd() - 0.5) * 0.9);
    m.scale.setScalar(0.7 + rnd() * 0.7);
    g.add(m);
  }
  return g;
}

// ---- the scene, in seconds from the moment it falls ----
/** the hive's down and the first line's up; the view leaves it; it's at the branch and they can go on */
export const BEATS = { line: 1.3, turn: 4.4, there: 7.2 };
const smooth = (t: number, a: number, b: number) => THREE.MathUtils.smoothstep(t, a, b);

export function createEnding(o: { windy: Windy; still: boolean }) {
  const AT = new THREE.Vector3(-15, 0, 1.5), SEAT = new THREE.Vector3(AT.x + 1.15, 2.02, AT.z + 0.1);
  const group = new THREE.Group();
  group.position.copy(AT);
  group.visible = false;
  // a small old tree, out of sight behind the hive until the view goes to it
  const rnd = seeded(77), col = new THREE.Color();
  const flat = (g: THREE.BufferGeometry) => { const f = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(f.attributes)) if (a !== 'position' && a !== 'normal') f.deleteAttribute(a); return f; };
  const paint = (g: THREE.BufferGeometry, of: (y: number, i: number) => THREE.Color) => {
    const p = g.attributes.position, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) of(p.getY(i), i).toArray(c, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return g;
  };
  const limb = (pts: [number, number, number][], r: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 14, r, 7);
  const wood = paint(mergeGeometries([
    limb([[0, -0.1, 0], [0.06, 0.8, 0.02], [-0.05, 1.7, 0], [0.05, 2.9, -0.1]], 0.15),
    limb([[-0.02, 1.75, 0], [0.55, 2.12, 0.08], [1.2, 2.14, 0.1], [2.1, 2.42, 0.02]], 0.062),
    limb([[-0.03, 2.1, 0], [-0.6, 2.6, -0.1], [-1.2, 2.9, -0.1]], 0.06),
  ].map(flat))!, (y) => col.set('#3d2c1e').lerp(new THREE.Color('#6b5138'), Math.min(1, Math.max(0, y / 3))));
  // leaves: small ones, in handfuls along the limbs, none where the bees are
  const leaves: THREE.BufferGeometry[] = [];
  const tuft = (x: number, y: number, z: number, n: number, r: number) => {
    for (let i = 0; i < n; i++) {
      const u = rnd() * 2 - 1, a = rnd() * 6.283, d = r * Math.cbrt(rnd()), s = Math.sqrt(1 - u * u), size = 0.13 + rnd() * 0.09;
      const g = new THREE.CircleGeometry(size, 5).scale(0.55, 1, 1).rotateX(rnd() * 3).rotateY(rnd() * 6.3).translate(x + s * Math.cos(a) * d, y + u * d * 0.75, z + s * Math.sin(a) * d);
      const shade = 0.25 + 0.75 * THREE.MathUtils.clamp((u + 1) / 2 + rnd() * 0.3, 0, 1);
      leaves.push(paint(flat(g), () => col.set('#2c3f17').lerp(new THREE.Color('#93a84e'), shade)));
    }
  };
  tuft(0, 3.3, -0.1, 260, 1.05); tuft(-1.25, 3.05, -0.1, 150, 0.72); tuft(0.95, 3.2, -0.2, 190, 0.8); tuft(2.15, 2.6, 0, 110, 0.48); tuft(0.35, 2.45, -0.1, 26, 0.34);
  const leafy = mergeGeometries(leaves)!;
  group.add(new THREE.Mesh(wood, o.windy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), 0.1)));
  group.add(new THREE.Mesh(leafy, o.windy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), 0.12, 0.12, true)));

  let t = -1, gone = -1;
  const from = { p: new THREE.Vector3(), q: new THREE.Quaternion() }, m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), look = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const shot = (camera: THREE.Camera, at: [number, number, number], to: [number, number, number], k: number) => {
    if (k <= 0) return;
    p.set(...at);
    q.setFromRotationMatrix(m.lookAt(p, look.set(...to), UP));
    camera.position.lerp(p, k);
    camera.quaternion.slerp(q, k);
  };
  return {
    group,
    get on() { return t >= 0; },
    get t() { return t; },
    begin() { t = o.still ? BEATS.there : 0; gone = -1; group.visible = true; },
    /** they've seen enough of the hive */
    skip() { if (t >= 0) t = Math.max(t, BEATS.there - 0.9); },
    /** off they go */
    fly() { if (gone < 0) gone = 0; },
    end() { t = gone = -1; group.visible = false; },
    tick(dt: number) { if (t < 0) return; t += dt; if (gone >= 0) gone += dt; },
    /** the hive, going over: a lurch, and then it settles */
    get down() { const k = Math.min(1, Math.max(0, (t - 0.15) / 1.1)); return t < 0 ? 0 : k * k * (1 + 0.12 * Math.sin(Math.min(1, Math.max(0, (t - 1.25) / 0.5)) * Math.PI)); },
    /** where the ith of n bees hangs on the branch, or is on the way off it */
    seat(i: number, n: number, time: number) {
      const s = Math.min(1.7, Math.max(0.55, Math.cbrt(n / 14))), k = (i + 0.5) / n, a = i * 2.39996;
      // a hanging drop, widest a third of the way down
      const r = 0.27 * s * Math.sqrt(Math.sin(Math.PI * Math.pow(k, 0.7))), stir = o.still ? 0 : 0.012;
      const x = SEAT.x + Math.cos(a) * r + Math.sin(time * 2 + i) * stir, y = SEAT.y + 0.03 - k * 0.72 * s, z = SEAT.z + Math.sin(a) * r + 0.06;
      if (gone < 0) return { x, y, z, off: 0 };
      const f = Math.max(0, gone - (1 - k) * 0.25) ** 2;
      return { x: x + f * (3.2 + Math.sin(i * 1.7) * 1.1), y: y + f * (1.5 + Math.cos(i * 2.1) * 0.5), z: z - f * (5 + Math.sin(i * 2.9) * 1.6), off: Math.min(1, gone * 3) };
    },
    /** the view: in on the hive, then across to them */
    view(camera: THREE.Camera, aspect: number) {
      if (t < 0) return;
      from.p.copy(camera.position); from.q.copy(camera.quaternion);
      const tall = aspect < 0.8, creep = o.still ? 0 : Math.min(1, t / 14);
      shot(camera, tall ? [0.7, 2.1, 6.4] : [1.0, 1.7, 5.0], [0.05, tall ? 0.05 : 0.2, 0], smooth(t, 0.2, 2.6));
      const x = SEAT.x + (tall ? 0.05 : 0.15), d = (tall ? 4.6 : 4.1) - creep * 0.5;
      shot(camera, [x + 0.5, 1.75, SEAT.z + d], [x, tall ? 1.05 : 1.2, SEAT.z], smooth(t, BEATS.turn, BEATS.there));
    },
  };
}
export type Ending = ReturnType<typeof createEnding>;

// ---- the words ----
/** one line about her. at: "the orchard" */
export const lineFor = (q: string, at: string, days: number, left: boolean) =>
  left ? `Queen ${q} left ${at} after ${days} ${days === 1 ? 'day' : 'days'}.` : `Queen ${q} held ${at} for ${days} ${days === 1 ? 'day' : 'days'}.`;
/** who's left, and where they're going. to: the queen they're joining. girl: the daughter who starts again */
export function restFor(n: number, x: { left?: boolean; to?: string; girl?: string }) {
  const bees = `${n} ${n === 1 ? 'bee' : 'bees'}`;
  if (x.left) return `She got out with ${bees}. A scout has found them somewhere new.`;
  if (x.girl) return n ? `${bees} got out, and so did her daughter, ${x.girl}.` : `Only her daughter got out. She's called ${x.girl}.`;
  return n ? `${bees} got out. Queen ${x.to} has room for ${n === 1 ? 'her' : 'them'}.` : `Nobody got out. Queen ${x.to} is still holding hers.`;
}
export const goFor = (n: number, x: { left?: boolean; girl?: string }) => (n || x.left ? 'Follow them' : x.girl ? 'Follow her' : 'Back to the apiary');
