// The fight at the door in 3D, in the toon diorama look: flat warm colours in
// three bands of light, a dark outline on the things that matter, one real
// shadow (the hive's) and soft discs under everything that flies. The camera
// is v1's: behind and above the hive, looking up the meadow, so the wasps come
// down the screen towards your thumb. The rules are ./rules.ts, in the
// prototype's plan frame; this maps that plan onto the ground, one plan pixel
// to a centimetre.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { HX, HY, DOOR, type Fight, type Wasp } from './rules';
import { PATCHES, type Meadow } from './meadow';
import { buildFlowers } from './flowers';
import { TREES, setStream } from './site';

export const U = 0.01; // plan px → metres
export const AIR = 0.5; // the height everything flies at, more or less
const HIVE_K = 0.8; // the hive's drawn a little smaller than its footprint in the rules, so the door isn't hidden
const ENTRANCE_Y = 0.36 * HIVE_K, ENTRANCE_Z = -0.54 * HIVE_K;
const wx = (px: number) => (px - HX) * U;
const wz = (py: number) => (py - HY) * U;

// ---------- the palette (warm, flat, British black bees) ----------
export const P = {
  skyTop: '#efd3a0', skyLow: '#fbefd6',
  grass: '#9cc463', grassDark: '#86b352', grassLight: '#b7d57b', worn: '#c9cf86',
  blade: '#6f9e3e', bladeTip: '#a9cf6a',
  hedge: ['#4c7a37', '#57873c', '#436e31'],
  hive: '#f3ecdc', hiveShade: '#e4d9c1', roof: '#6d8f86', stand: '#8f6640', board: '#b98352', slot: '#2a1d12',
  stone: '#d6c8a6', stoneDark: '#b9a982', slate: '#6b6f75', trunk: '#7a5a3d', tree: ['#5f8f45', '#6c9a4b'],
  bee: '#2b231d', beeBand: '#6e5638', beeFur: '#8a6d45',
  wasp: '#ffd81a', waspBlack: '#1a1612',
  hornet: '#2a1f18', hornetBand: '#e8941c', hornetFace: '#f0b23a',
  ink: '#2a1d12', amber: '#e8a33a', rust: '#b5420f',
};

export const ramp = (() => {
  // three bands of light: shadow, mid, lit
  const t = new THREE.DataTexture(new Uint8Array([110, 110, 110, 255, 190, 190, 190, 255, 255, 255, 255, 255]), 3, 1, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
  return t;
})();
export const toon = (extra: THREE.MeshToonMaterialParameters = {}) => new THREE.MeshToonMaterial({ gradientMap: ramp, vertexColors: true, ...extra });

/** paint every vertex one colour, or by a function of its position */
export const paint = (g: THREE.BufferGeometry, c: string | ((x: number, y: number, z: number) => string)) => {
  if (g.index) g = g.toNonIndexed();
  const pos = g.attributes.position, n = pos.count, a = new Float32Array(n * 3), col = new THREE.Color();
  for (let i = 0; i < n; i++) {
    col.set(typeof c === 'string' ? c : c(pos.getX(i), pos.getY(i), pos.getZ(i)));
    a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g;
};
export const merge = (gs: THREE.BufferGeometry[]) => mergeGeometries(gs.map((g) => (g.index ? g.toNonIndexed() : g)))!;
export const at = (g: THREE.BufferGeometry, x: number, y: number, z: number, sx = 1, sy = sx, sz = sx) => g.scale(sx, sy, sz).translate(x, y, z);

/** the outline: the back faces, pushed out along their normals and drawn dark */
export const outlineMat = (w: number) => {
  const m = new THREE.MeshBasicMaterial({ color: P.ink, side: THREE.BackSide });
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed += normalize(normal) * ${w.toFixed(4)};`); };
  return m;
};
const withOutline = (mesh: THREE.Mesh, w: number) => {
  const o = new THREE.Mesh(mesh.geometry, outlineMat(w));
  o.position.copy(mesh.position); o.rotation.copy(mesh.rotation); o.scale.copy(mesh.scale);
  return o;
};

// ---------- small seeded random, so the meadow is the same every time ----------
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const rr = (a: number, b: number) => a + rnd() * (b - a);
const noise = (x: number, z: number) => Math.sin(x * 1.7 + Math.sin(z * 0.9)) * 0.5 + Math.sin(z * 1.3 + x * 0.6) * 0.5;

// ---------- the insects ----------
type Kind = 'bee' | 'wasp' | 'hornet';
export const stick = (from: number[], to: number[], r: number, c: string) => {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), len = a.distanceTo(b);
  const g = new THREE.CylinderGeometry(r, r * 0.8, len, 4).translate(0, len / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()));
  return paint(g.translate(a.x, a.y, a.z), c);
};
function beeGeo() {
  // a British black bee, close up: dark abdomen with thin furry bands, a brown fuzzy thorax,
  // big dark eyes, elbowed antennae, legs (the back pair broad, for the pollen baskets); nose along +x
  const abG = new THREE.SphereGeometry(1, 14, 10), ap = abG.attributes.position;
  for (let i = 0; i < ap.count; i++) { const x = ap.getX(i), k = x < 0 ? 1 + x * 0.35 : 1; ap.setY(i, ap.getY(i) * k); ap.setZ(i, ap.getZ(i) * k); }
  at(abG, -0.6, -0.03, 0, 0.6, 0.42, 0.42);
  const ab = paint(abG, (x) => { const u = (x + 1.2) / 1.2; return u > 0.92 ? P.beeFur : (u * 5) % 1 > 0.74 ? P.beeBand : P.bee; });
  // fur: the thorax's surface roughed up so the outline and the light catch it
  const thG = new THREE.SphereGeometry(1, 14, 10), tp = thG.attributes.position;
  for (let i = 0; i < tp.count; i++) { const f = 1 + Math.sin(i * 12.9898) * 0.07; tp.setXYZ(i, tp.getX(i) * f, tp.getY(i) * f, tp.getZ(i) * f); }
  const th = paint(at(thG, 0.02, 0.04, 0, 0.36, 0.36, 0.38), (_x, y) => (y < -0.12 ? '#3a2c20' : P.beeFur));
  const hd = paint(at(new THREE.SphereGeometry(1, 12, 8), 0.43, 0, 0, 0.22, 0.27, 0.28), P.bee);
  const parts = [ab, th, hd];
  for (const s of [-1, 1]) {
    parts.push(paint(at(new THREE.SphereGeometry(1, 8, 6), 0.47, 0.04, s * 0.16, 0.1, 0.17, 0.08), '#0d0a08'));
    parts.push(stick([0.6, 0.12, s * 0.07], [0.72, 0.36, s * 0.14], 0.02, P.bee), stick([0.72, 0.36, s * 0.14], [0.95, 0.4, s * 0.2], 0.018, P.bee));
    parts.push(stick([0.15, -0.22, s * 0.12], [0.22, -0.5, s * 0.22], 0.025, '#2a211a'));
    parts.push(stick([0.0, -0.24, s * 0.13], [-0.12, -0.52, s * 0.24], 0.025, '#2a211a'));
    parts.push(stick([-0.12, -0.24, s * 0.12], [-0.38, -0.5, s * 0.22], 0.045, '#2a211a'));
  }
  const g = merge(parts);
  g.computeVertexNormals();
  return g;
}
function waspGeo(hornet: boolean) {
  // a wasp's shape: pointed, banded abdomen on a thin waist, black thorax, big face, antennae, legs hanging
  const body = hornet ? P.hornet : P.waspBlack;
  const abG = new THREE.SphereGeometry(1, 16, 10);
  const pos = abG.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), k = x < 0 ? 1 + x * 0.6 : 1 - x * x * 0.15; // tapers to a point at the tail
    pos.setY(i, pos.getY(i) * k); pos.setZ(i, pos.getZ(i) * k);
  }
  at(abG, -0.74, -0.04, 0, 0.62, 0.36, 0.36);
  const ab = paint(abG, (x) => {
    const u = (x + 1.36) / 1.24; // 0 at the sting, 1 at the waist
    if (hornet) return u > 0.22 && u < 0.42 ? P.hornetBand : u < 0.22 ? P.hornetFace : body;
    if (u > 0.86) return P.waspBlack;
    return (u * 4.6) % 1 < 0.34 ? P.waspBlack : P.wasp;
  });
  const waist = paint(new THREE.CylinderGeometry(0.06, 0.06, 0.22, 6).rotateZ(Math.PI / 2).translate(-0.12, -0.02, 0), body);
  const th = paint(at(new THREE.SphereGeometry(1, 12, 8), 0.06, 0.02, 0, 0.32, 0.3, 0.3), (x, y) => (!hornet && (x > 0.3 || y < -0.18) ? P.wasp : body));
  const hd = paint(at(new THREE.SphereGeometry(1, 12, 8), 0.44, 0, 0, 0.18, 0.26, 0.3), (x) => (x > 0.5 ? (hornet ? P.hornetFace : P.wasp) : body));
  const parts = [ab, waist, th, hd];
  for (const s of [-1, 1]) {
    parts.push(stick([0.55, 0.12, s * 0.1], [0.75, 0.42, s * 0.22], 0.022, body), stick([0.75, 0.42, s * 0.22], [0.98, 0.38, s * 0.3], 0.02, body));
    for (const [x, back] of [[0.16, 0.05], [0.04, 0.2], [-0.06, 0.4]]) {
      const leg = hornet ? P.hornetFace : P.wasp;
      parts.push(stick([x, -0.18, s * 0.12], [x - back, -0.58, s * 0.22], 0.025, leg));
    }
  }
  const g = merge(parts);
  g.computeVertexNormals();
  return g;
}
const insectGeo = (kind: Kind) => (kind === 'bee' ? beeGeo() : waspGeo(kind === 'hornet'));
function wingGeo(kind: Kind) {
  // two wings over the thorax, spread sideways and tipped up; flapped by squashing y.
  // wasps' are long and narrow and swept back; bees' rounder
  const slim = kind !== 'bee';
  const one = (s: number) => {
    const g = new THREE.CircleGeometry(1, 12);
    g.scale(slim ? 0.6 : 0.42, slim ? 0.14 : 0.22, 1).rotateX(-Math.PI / 2).translate(slim ? -0.45 : -0.3, 0, s * (slim ? 0.26 : 0.42));
    g.rotateY(slim ? s * 0.35 : 0).rotateX(s * 0.5);
    return g;
  };
  const g = merge([one(1), one(-1)]);
  g.translate(0, 0.28, 0);
  return g;
}
/** clear wings with dark veins, fading at the edge */
const veinTex = (() => {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(64, 64, 10, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(0.85, 'rgba(235,240,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.beginPath(); x.arc(64, 64, 63, 0, 7); x.fill();
  x.strokeStyle = 'rgba(40,30,20,0.55)'; x.lineWidth = 2;
  x.beginPath(); x.moveTo(64, 64); x.lineTo(124, 60); x.moveTo(64, 64); x.quadraticCurveTo(95, 40, 118, 34); x.moveTo(64, 64); x.quadraticCurveTo(95, 85, 116, 92);
  x.moveTo(90, 50); x.lineTo(96, 76); x.moveTo(104, 40); x.lineTo(108, 66); x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();

const SIZE: Record<Kind, number> = { bee: 0.075, wasp: 0.15, hornet: 0.26 };
class Swarm {
  body: THREE.InstancedMesh; line: THREE.InstancedMesh; wings: THREE.InstancedMesh;
  n = 0; cap: number; m = new THREE.Matrix4(); w = new THREE.Matrix4(); q = new THREE.Quaternion(); e = new THREE.Euler(); v = new THREE.Vector3(); s = new THREE.Vector3(); f = new THREE.Matrix4();
  constructor(scene: THREE.Scene, public kind: Kind, cap: number) {
    this.cap = cap;
    const g = insectGeo(kind);
    this.body = new THREE.InstancedMesh(g, toon(), cap);
    this.line = new THREE.InstancedMesh(g, outlineMat(kind === 'bee' ? 0.06 : 0.035), cap);
    this.line.instanceMatrix = this.body.instanceMatrix;
    this.wings = new THREE.InstancedMesh(wingGeo(kind), new THREE.MeshBasicMaterial({ map: veinTex, color: '#ffffff', transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false }), cap);
    for (const o of [this.body, this.line, this.wings]) { o.frustumCulled = false; o.count = 0; scene.add(o); }
  }
  begin() { this.n = 0; }
  /** one insect at a world point, facing yaw (0 = +x), its wings at flap (0..1) */
  put(x: number, y: number, z: number, yaw: number, flap: number, roll = 0, scale = 1) {
    if (this.n >= this.cap) return;
    const k = SIZE[this.kind] * scale;
    this.e.set(roll, yaw, 0, 'YXZ'); this.q.setFromEuler(this.e);
    this.m.compose(this.v.set(x, y, z), this.q, this.s.set(k, k, k));
    this.body.setMatrixAt(this.n, this.m);
    this.f.makeScale(1, 0.25 + 0.75 * flap, 1);
    this.w.multiplyMatrices(this.m, this.f);
    this.wings.setMatrixAt(this.n, this.w);
    this.n++;
  }
  end() {
    for (const o of [this.body, this.line, this.wings]) { o.count = this.n; o.instanceMatrix.needsUpdate = true; }
  }
}

// ---------- the world ----------
// The hive sits near the bottom of a big meadow, about 50 m across inside a
// ring of hedge, with drifts of flowers out across it, a stream winding
// through the middle, a couple of big trees to fly past, and beyond the hedge
// the hills and the church tower. The fight only ever looks at the near end.
export const FIELD = 26; // the hedge's radius round the hive, in metres
export const ISLE_R = FIELD + 3.6; // the meadow's edge, where the ground's cut away
const STREAM = new THREE.CatmullRomCurve3([[-34, -8], [-22, -9.5], [-12, -10.2], [-6, -11.6], [0, -12.2], [5, -13.2], [10, -13.6], [17, -12.4], [24, -12.8], [34, -11]].map(([x, z]) => new THREE.Vector3(x, 0, z)));
const streamPts = STREAM.getSpacedPoints(240);
/** how far a ground point is from the middle of the stream */
const streamDist = (x: number, z: number) => { let d = 1e9; for (const p of streamPts) d = Math.min(d, (p.x - x) ** 2 + (p.z - z) ** 2); return Math.sqrt(d); };
setStream(streamPts.map((p) => ({ x: p.x, z: p.z })));

function buildWorld(scene: THREE.Object3D) {
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), e = new THREE.Euler();
  const patchNear = (x: number, z: number, pad: number) => PATCHES.some((p) => Math.hypot(x - (p.x - HX) * U, z - (p.y - HY) * U) < p.r * U + pad);
  // the hive's footprint and the worn patch before its door, wherever it's been set down
  const hs = { x: 0, z: 0, c: 1, s: 0 };
  const underHive = (x: number, z: number, pad = 0) => {
    const lx = x - hs.x, lz = z - hs.z, hx = hs.c * lx - hs.s * lz, hz = hs.s * lx + hs.c * lz;
    return Math.abs(hx) < 0.8 + pad && hz > -1.1 - pad && hz < 0.7 + pad;
  };

  // The meadow is a round slab of ground a little past the hedge, standing up out of the haze like a model
  // on a table: its edge cut away to show the soil and the roots, the underside tapering off below. The
  // country round about lies lower, a long way off: hills, and the church, softened by the haze.
  const ISLE = ISLE_R;
  const height = (_x: number, _z: number) => 0;
  const gg = new THREE.PlaneGeometry(ISLE * 2 + 2, ISLE * 2 + 2, 130, 130).rotateX(-Math.PI / 2).translate(0, 0, -4);
  {
    // everything past the edge is pulled in onto it, so the edge is a clean circle
    const p = gg.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i) + 4, d = Math.hypot(x, z); if (d > ISLE) p.setX(i, (x / d) * ISLE).setZ(i, (z / d) * ISLE - 4); }
  }
  const ground = paint(gg, (x, _y, z) => {
    const sd = streamDist(x, z);
    if (sd < 1.0) return '#6f9a45'; // the lusher bank
    if (Math.hypot(x, z + 4) > FIELD + 1.5) return noise(x * 0.6, z * 0.6) > 0.1 ? '#86a94f' : '#7c9e48'; // rougher grass past the hedge
    const n = noise(x * 0.8, z * 0.8) + noise(x * 0.21 + 4, z * 0.21) * 0.6;
    return n > 0.7 ? P.grassLight : n < -0.6 ? P.grassDark : P.grass;
  });
  ground.computeVertexNormals();
  const gm = new THREE.Mesh(ground, toon());
  gm.receiveShadow = true;
  scene.add(gm);
  // the cut edge: a band of soil in layers with stones in it, then the underside, rough and narrowing
  {
    const SEG = 140, BAND = 1.7;
    const wall = new THREE.CylinderGeometry(ISLE, ISLE - 0.35, BAND, SEG, 6, true).translate(0, -BAND / 2, -4);
    const wp = wall.attributes.position;
    for (let i = 0; i < wp.count; i++) {
      const x = wp.getX(i), z = wp.getZ(i) + 4, y = wp.getY(i), a = Math.atan2(z, x), d = Math.hypot(x, z);
      if (y < -0.05) { const r = d + noise(a * 14, y * 3) * 0.12; wp.setX(i, (x / d) * r).setZ(i, (z / d) * r - 4); }
    }
    const wg = paint(wall, (x, y, z) => {
      if (y > -0.12) return '#5f8a3e'; // the turf lip
      const a = Math.atan2(z + 4, x), band = y + noise(a * 9, y) * 0.08;
      if (noise(a * 40, y * 9) > 0.93) return '#a69777'; // a stone
      return band > -0.45 ? '#5a3b24' : band > -0.9 ? '#6e4a2c' : band > -1.3 ? '#614129' : '#523620';
    });
    wg.computeVertexNormals();
    const wm = new THREE.Mesh(wg, toon()); wm.receiveShadow = true; scene.add(wm);
    const under = new THREE.ConeGeometry(ISLE - 0.35, 11, 48, 6, true).rotateX(Math.PI).translate(0, -BAND - 5.5, -4);
    const up = under.attributes.position;
    for (let i = 0; i < up.count; i++) {
      const x = up.getX(i), z = up.getZ(i) + 4, y = up.getY(i), d = Math.hypot(x, z);
      if (d < 0.01 || y > -BAND - 0.05) continue;
      const r = d * (1 + noise(Math.atan2(z, x) * 6, y * 0.7) * 0.13);
      up.setX(i, (x / d) * r).setZ(i, (z / d) * r - 4);
    }
    const ug = paint(under, (_x, y) => (y > -BAND - 2.5 ? '#4b3220' : y > -BAND - 6 ? '#3f2a1b' : '#342317'));
    ug.computeVertexNormals();
    scene.add(new THREE.Mesh(ug, toon({ side: THREE.DoubleSide })));
    // roots hanging out of the cut
    const rootG = merge(Array.from({ length: 70 }, () => {
      const a = rr(0, Math.PI * 2), l = rr(0.4, 1.4);
      return paint(new THREE.CylinderGeometry(0.012, 0.035, l, 4).translate(0, -l / 2, 0).rotateZ(rr(-0.35, 0.35)).rotateY(-a).translate(Math.cos(a) * (ISLE + 0.02), rr(-0.35, -0.8), Math.sin(a) * ISLE - 4), '#3d2817');
    }));
    scene.add(new THREE.Mesh(rootG, toon()));
  }
  // the country round about, well below the meadow and far off: a ring of low hills, softened by the haze
  const farHeight = (x: number, z: number) => -13 + (4.5 + noise(x * 0.06, z * 0.06) * 3.5 + Math.sin(x * 0.04) * 2.5) * Math.min(1, (Math.hypot(x, z + 4) - ISLE - 6) / 20);
  {
    const fg = new THREE.PlaneGeometry(260, 260, 90, 90).rotateX(-Math.PI / 2).translate(0, 0, -4);
    const p = fg.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, farHeight(p.getX(i), p.getZ(i)));
    // nothing under the meadow itself: drop the triangles there
    const idx = fg.index!.array, keep: number[] = [];
    for (let t = 0; t < idx.length; t += 3) {
      const inside = [0, 1, 2].every((k) => Math.hypot(p.getX(idx[t + k]), p.getZ(idx[t + k]) + 4) < ISLE + 8);
      if (!inside) keep.push(idx[t], idx[t + 1], idx[t + 2]);
    }
    fg.setIndex(keep);
    const farG = paint(fg, (x, y, z) => (noise(x * 0.07, z * 0.07) > 0.25 ? '#a6c06c' : y > -3.5 ? '#9fbb66' : '#93b25d'));
    farG.computeVertexNormals();
    scene.add(new THREE.Mesh(farG, toon()));
  }

  // the stream: a ribbon of water, with light running down it
  const water = (() => {
    const W = 0.75, n = streamPts.length, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i < n; i++) {
      const p = streamPts[i], t = STREAM.getTangentAt(i / (n - 1)), w = W * (0.8 + 0.35 * Math.sin(i * 0.21));
      // where it reaches the edge of the meadow it goes over, in a fall down the cut
      for (const sd of [1, -1]) {
        let x = p.x - t.z * w * sd, z = p.z + t.x * w * sd, y = 0.02;
        const d = Math.hypot(x, z + 4);
        if (d > ISLE - 0.05) { y = -(d - ISLE + 0.05) * 2.6; const k = (ISLE + 0.12) / d; x *= k; z = (z + 4) * k - 4; }
        pos.push(x, y, z);
      }
      uv.push(i / 6, 0, i / 6, 1);
      if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const c = document.createElement('canvas'); c.width = 128; c.height = 32;
    const x = c.getContext('2d')!;
    x.fillStyle = '#76b3c4'; x.fillRect(0, 0, 128, 32);
    x.fillStyle = '#5c9db3'; x.fillRect(0, 0, 128, 5); x.fillRect(0, 27, 128, 5);
    x.fillStyle = '#c9e6ea';
    for (let k = 0; k < 9; k++) x.fillRect((k * 37) % 128, 7 + ((k * 11) % 18), 10 + (k % 3) * 8, 2);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping;
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
    mesh.renderOrder = 0; scene.add(mesh);
    return tex;
  })();
  // mist lying on the stream at dawn: a few wide soft ribbons over the water, drifting slowly, burnt off by midday
  const mist = (() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64;
    const x = c.getContext('2d')!;
    for (let k = 0; k < 40; k++) {
      const cx = rr(0, 256), cy = rr(20, 44), r = rr(14, 30), g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, 'rgba(255,250,240,0.75)'); g.addColorStop(1, 'rgba(255,250,240,0)');
      x.fillStyle = g; for (const o of [-256, 0, 256]) { x.save(); x.translate(o, 0); x.fillRect(cx - r, cy - r, r * 2, r * 2); x.restore(); }
    }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping;
    const layers: { mat: THREE.MeshBasicMaterial; tex: THREE.Texture; speed: number; a: number }[] = [];
    const pts = streamPts.filter((p) => Math.hypot(p.x, p.z + 4) < ISLE - 0.6);
    [[0.12, 2.4, 0.9, 0.05], [0.32, 3.2, 0.7, -0.035], [0.6, 4.2, 0.45, 0.025]].forEach(([y, W, a, speed], li) => {
      const pos: number[] = [], uv: number[] = [], idx: number[] = [];
      pts.forEach((p, i) => {
        const t = STREAM.getTangentAt(Math.min(1, streamPts.indexOf(p) / (streamPts.length - 1))), w = W * (0.85 + 0.25 * Math.sin(i * 0.13 + li));
        pos.push(p.x - t.z * w, y, p.z + t.x * w, p.x + t.z * w, y, p.z - t.x * w);
        uv.push(i / 14 + li * 0.3, 0, i / 14 + li * 0.3, 1);
        if (i) { const b = (i - 1) * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
      });
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
      const t = tex.clone(); t.needsUpdate = true;
      const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: a, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(g, mat); mesh.renderOrder = 2; scene.add(mesh);
      layers.push({ mat, tex: t, speed, a });
    });
    return {
      update: (time: number) => { for (const l of layers) l.tex.offset.x = time * l.speed; },
      /** how thick it lies, 0 to 1 */
      set: (k: number) => { for (const l of layers) { l.mat.opacity = l.a * k; l.mat.visible = k > 0.02; } },
    };
  })();
  // stones in it, reeds along it
  {
    const stones = new THREE.InstancedMesh(paint(new THREE.IcosahedronGeometry(1, 0), '#ffffff'), toon(), 40);
    const reedG = merge([0, 1, 2, 3, 4].map((k) => paint(new THREE.ConeGeometry(0.014, rr(0.35, 0.6), 3).translate(0, 0.22, 0).rotateZ(rr(-0.25, 0.25)).rotateY(k * 1.3).translate(rr(-0.06, 0.06), 0, rr(-0.06, 0.06)), (_x, y) => (y > 0.3 ? '#a3b85a' : '#58823a'))));
    reedG.computeVertexNormals();
    const reeds = new THREE.InstancedMesh(reedG, toon(), 160);
    for (let i = 0; i < 40; i++) {
      const p = streamPts[Math.floor(rnd() * streamPts.length)], r = Math.hypot(p.x, p.z + 4) > ISLE - 1 ? 0 : rr(0.08, 0.2);
      m.compose(v.set(p.x + rr(-0.6, 0.6), r * 0.3, p.z + rr(-0.5, 0.5)), q.setFromEuler(e.set(rr(0, 3), rr(0, 3), 0)), s.set(r * 1.3, r * 0.6, r));
      stones.setMatrixAt(i, m); stones.setColorAt(i, new THREE.Color(['#b9b3a2', '#a8a191', '#cfc7b3'][i % 3]));
    }
    for (let i = 0; i < 160; i++) {
      const j = Math.floor(rnd() * streamPts.length), p = streamPts[j], t = STREAM.getTangentAt(j / (streamPts.length - 1)), side = rnd() < 0.5 ? -1 : 1, o = rr(0.85, 1.25);
      const k = Math.hypot(p.x, p.z + 4) > ISLE - 1 ? 0 : rr(0.7, 1.4);
      m.compose(v.set(p.x - t.z * o * side, 0, p.z + t.x * o * side), q.setFromEuler(e.set(0, rr(0, 6.3), 0)), s.set(k, k, k));
      reeds.setMatrixAt(i, m);
    }
    scene.add(stones, reeds);
  }

  // grass tufts, three blades each, all over, thicker by the hive and the drifts
  const blade = (a: number) => paint(new THREE.ConeGeometry(0.02, 0.15, 3, 1, true).translate(0, 0.075, 0).rotateZ(0.25).rotateY(a), (_x, y) => (y > 0.08 ? P.bladeTip : P.blade));
  const tuft = merge([blade(0), blade(2.1), blade(4.2)]);
  tuft.computeVertexNormals();
  const TUFTS = 4200;
  const tufts = new THREE.InstancedMesh(tuft, toon({ side: THREE.DoubleSide }), TUFTS);
  const scatterTufts = () => {
    let i = 0;
    while (i < TUFTS) {
      // thick round the hive, where the camera is at the door; thinner out across the meadow
      const near = i < 900;
      const x = near ? hs.x + rr(-7, 7) : rr(-FIELD, FIELD), z = near ? hs.z + rr(-8.2, 3) : rr(-FIELD - 4, FIELD - 4);
      if (Math.hypot(x, z + 4) > FIELD - 0.5 || underHive(x, z) || streamDist(x, z) < 0.8) continue;
      const k = rr(0.6, 1.25);
      m.compose(v.set(x, 0, z), q.setFromEuler(e.set(0, rr(0, 6.3), 0)), s.set(k, k * rr(0.8, 1.3), k));
      tufts.setMatrixAt(i++, m);
    }
    tufts.instanceMatrix.needsUpdate = true;
  };
  scatterTufts();
  scene.add(tufts);

  // wild flowers everywhere between the drifts, in loose sweeps: speedwell blue, buttercup, clover, campion pink
  const head = new THREE.SphereGeometry(0.03, 6, 4).scale(1, 0.6, 1).translate(0, 0.1, 0);
  const stem = new THREE.CylinderGeometry(0.005, 0.005, 0.1, 3, 1, true).translate(0, 0.05, 0);
  const fl = merge([paint(head, '#ffffff'), paint(stem, '#5d8c36')]);
  fl.computeVertexNormals();
  const FLOWERS = 1400;
  const flowers = new THREE.InstancedMesh(fl, toon(), FLOWERS);
  const cols = ['#ffffff', '#f6f1e4', '#f2b8c6', '#e889a8', '#f5d33b', '#f0c419', '#8fa6e8', '#ffffff'];
  const fx = new Float32Array(FLOWERS), fz = new Float32Array(FLOWERS), fm: THREE.Matrix4[] = [];
  let i = 0;
  while (i < FLOWERS) {
    const x = rr(-FIELD, FIELD), z = rr(-FIELD - 4, FIELD - 4);
    if (Math.hypot(x, z + 4) > FIELD - 0.8 || streamDist(x, z) < 0.9 || patchNear(x, z, 0.1)) continue;
    if (noise(x * 0.6 + 3, z * 0.6) + noise(x * 0.15, z * 0.17 + 2) < 0.4) continue; // in sweeps, not salt-and-pepper
    const k = rr(0.8, 1.5);
    m.compose(v.set(x, 0, z), q.identity(), s.set(k, k * rr(0.8, 1.6), k));
    flowers.setMatrixAt(i, m); fx[i] = x; fz[i] = z; fm.push(m.clone());
    // the colour follows the sweep, so each one's mostly one kind
    const c = Math.floor((noise(x * 0.11 + 9, z * 0.11) * 0.5 + 0.5) * cols.length + rnd() * 1.6) % cols.length;
    flowers.setColorAt(i, new THREE.Color(cols[c]));
    i++;
  }
  scene.add(flowers);

  // the hedge, right round the meadow, with trees standing out of it
  const lump = paint(new THREE.IcosahedronGeometry(1, 1), '#ffffff');
  const HEDGE = 190;
  const hedge = new THREE.InstancedMesh(lump, toon(), HEDGE);
  for (let j = 0; j < HEDGE; j++) {
    const a = (j / HEDGE) * Math.PI * 2, R = FIELD + rr(-0.3, 0.3), r = rr(0.6, 1.0);
    m.compose(v.set(Math.cos(a) * R, r * 0.8, Math.sin(a) * R - 4), q.setFromEuler(e.set(rr(0, 3), rr(0, 3), 0)), s.set(r * 1.2, r * 1.05, r));
    hedge.setMatrixAt(j, m);
    hedge.setColorAt(j, new THREE.Color(P.hedge[j % 3]));
  }
  hedge.castShadow = true;
  scene.add(hedge);

  const props = new THREE.Group();
  // each tree has its own material, so one standing in the way of the camera can fade out of it
  const trees: { x: number; z: number; h: number; k: number; mat: THREE.MeshToonMaterial; o: number }[] = [];
  const tree = (x: number, z: number, k: number) => {
    const h = 2.2 * k, mat = toon();
    trees.push({ x, z, h, k, mat, o: 1 });
    // trees throw their shadows across the meadow when the sun's low (seen from far off; up close the shadows are just the hive's)
    const trunk = new THREE.Mesh(paint(new THREE.CylinderGeometry(0.16 * k, 0.24 * k, h, 7).translate(x, h / 2, z), P.trunk), mat);
    trunk.castShadow = true; props.add(trunk);
    for (let c = 0; c < 5; c++) {
      const r = rr(0.9, 1.3) * k;
      const crown = new THREE.Mesh(paint(at(new THREE.IcosahedronGeometry(1, 1), x + rr(-0.7, 0.7) * k, h + rr(-0.1, 0.7) * k, z + rr(-0.6, 0.6) * k, r), P.tree[c % 2]), mat);
      crown.castShadow = true; props.add(crown);
    }
    // a pool of shade under it
    const sh = new THREE.Mesh(new THREE.CircleGeometry(1.6 * k, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#3d5a26', transparent: true, opacity: 0.22, depthWrite: false }));
    sh.position.set(x + 0.4, 0.007, z + 0.3); props.add(sh);
  };
  for (const [x, z, k] of TREES) tree(x, z, k);
  for (let j = 0; j < 16; j++) {
    const a = (j / 16) * Math.PI * 2 + rr(-0.1, 0.1), R = FIELD + rr(-0.2, 1.2);
    tree(Math.cos(a) * R, Math.sin(a) * R - 4, rr(1.1, 1.6));
  }
  // a parish church out past the far hedge: west tower with battlements, the nave behind
  const church = new THREE.Group();
  const tower = new THREE.Mesh(paint(new THREE.BoxGeometry(0.9, 2.4, 0.9).translate(0, 1.2, 0), P.stone), toon());
  church.add(tower, withOutline(tower, 0.025));
  for (const [bx, bz] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35], [0, -0.35], [0, 0.35], [-0.35, 0], [0.35, 0]]) {
    church.add(new THREE.Mesh(paint(new THREE.BoxGeometry(0.18, 0.18, 0.18).translate(bx, 2.49, bz), P.stone), toon()));
  }
  const nave = new THREE.Mesh(paint(new THREE.BoxGeometry(1.0, 1.2, 2.2).translate(0, 0.6, -1.5), P.stoneDark), toon());
  const roof = new THREE.Mesh(paint(new THREE.CylinderGeometry(0.78, 0.78, 2.2, 3).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).scale(0.75, 0.55, 1).translate(0, 1.42, -1.5), P.slate), toon());
  church.add(nave, roof, withOutline(nave, 0.025));
  church.position.set(9, farHeight(9, -52), -52);
  church.scale.setScalar(2.2);
  church.rotation.y = 0.5;
  props.add(church);
  scene.add(props);

  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  /** the hive's been set down (or picked up and moved): clear the grass and flowers from under it */
  const clearFor = (x: number, z: number, face: number) => {
    Object.assign(hs, { x, z, c: Math.cos(face), s: Math.sin(face) });
    scatterTufts();
    for (let j = 0; j < FLOWERS; j++) flowers.setMatrixAt(j, underHive(fx[j], fz[j], 0.25) ? zero : fm[j]);
    flowers.instanceMatrix.needsUpdate = true;
  };
  /**
   * Trees between the camera and what you're watching fade to a ghost of themselves: a tree that sits
   * over the middle of the screen and nearer the camera than the thing it's looking at.
   */
  const tv = new THREE.Vector3();
  // high over the whole meadow, a tree only fades if it's over one of these (the ghost hives); everything else stays solid
  let only: THREE.Vector3[] | null = null;
  const fadeOnly = (pts: { x: number; y: number; z: number }[] | null) => { only = pts && pts.map((p) => new THREE.Vector3(p.x, p.y, p.z)); };
  const ov = new THREE.Vector3();
  const fadeTrees = (cam: THREE.Camera, look: THREE.Vector3, dt: number) => {
    const far = cam.position.distanceTo(look), asp = (cam as THREE.PerspectiveCamera).aspect;
    for (const t of trees) {
      tv.set(t.x, t.h, t.z); scene.localToWorld(tv);
      const d = cam.position.distanceTo(tv);
      tv.project(cam);
      // how big its crown is on the screen; if any of it is on the screen and it's nearer than what
      // we're looking at, it's in the way
      const r = (1.9 * t.k) / Math.max(0.5, d) / Math.tan(((cam as THREE.PerspectiveCamera).fov * Math.PI) / 360);
      const inWay = only
        ? only.some((p) => { if (cam.position.distanceTo(p) < d) return false; ov.copy(p).project(cam); return Math.hypot((ov.x - tv.x) * asp, ov.y - tv.y) < r * 1.1; })
        : d < far + t.k && tv.z < 1 && Math.abs(tv.x) - r * 0.8 < 1 && Math.abs(tv.y) - r < 1;
      const want = inWay ? 0.22 : 1;
      t.o += (want - t.o) * Math.min(1, dt * 5);
      const see = t.o < 0.99;
      if (t.mat.transparent !== see) { t.mat.transparent = see; t.mat.depthWrite = !see; t.mat.needsUpdate = true; }
      t.mat.opacity = t.o;
    }
  };
  return { update: (t: number) => { water.offset.x = -t * 0.25; mist.update(t); }, clearFor, height, fadeTrees, fadeOnly, mist: mist.set };
}

/**
 * The stakes: while you choose where the hive goes, each spot a beekeeper might use has a wooden stake
 * knocked in, with a strip of yellow cloth tied round the top that lifts and flaps in the wind (it blows
 * from the south-west). They stand in the meadow's own frame, and stand taller the further off the
 * camera is, so they read from over the whole meadow.
 */
function buildStakes(root: THREE.Object3D) {
  const H = 1.25, CL = 0.62, SEG = 10;
  const wood = toon(), clothMat = toon({ side: THREE.DoubleSide });
  const stakeG = paint(merge([
    new THREE.BoxGeometry(0.075, H, 0.075).translate(0, H / 2, 0),
    new THREE.ConeGeometry(0.055, 0.1, 4).rotateY(Math.PI / 4).translate(0, H + 0.04, 0),
  ]), (_x, y) => (y > H - 0.12 ? '#9c7a52' : y < 0.15 ? '#5e4630' : '#86664a'));
  stakeG.computeVertexNormals();
  const knotG = paint(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 8).translate(0, H - 0.1, 0), '#c8952a');
  const one = () => {
    const g = new THREE.Group();
    const st = new THREE.Mesh(stakeG, wood); st.castShadow = true; g.add(st);
    g.add(new THREE.Mesh(knotG, wood));
    const cg = paint(new THREE.PlaneGeometry(CL, 0.13, SEG, 1).translate(CL / 2, 0, 0), (x) => (x > CL * 0.8 ? '#d9a62e' : '#e8b83f'));
    const cloth = new THREE.Mesh(cg, clothMat); cloth.position.set(0.02, H - 0.1, 0); cloth.castShadow = true;
    g.add(cloth);
    root.add(g);
    return { g, cloth, base: Float32Array.from(cg.attributes.position.array as Float32Array) };
  };
  let list: ReturnType<typeof one>[] = [], t = 0, k = 1;
  // the wind blows towards the north-east, so the cloth streams that way
  const downwind = Math.atan2(-0.707, 0.707);
  return {
    /** a stake on each spot (meadow metres); none to take them away */
    set: (spots: { x: number; z: number }[]) => {
      while (list.length < spots.length) list.push(one());
      list.forEach((o, i) => { o.g.visible = i < spots.length; if (spots[i]) o.g.position.set(spots[i].x, 0, spots[i].z); });
    },
    show: (i: number, on: boolean) => { if (list[i]) list[i].g.visible = on; },
    update: (dt: number, camDist: number) => {
      t += dt;
      const want = Math.max(1, Math.min(3.2, camDist / 12));
      k += (want - k) * Math.min(1, dt * 4);
      list.forEach((o, n) => {
        o.g.scale.setScalar(k);
        o.cloth.rotation.y = -downwind + Math.sin(t * 0.7 + n) * 0.25;
        // the strip ripples along its length, more towards the free end, and sags a little
        const p = o.cloth.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = o.base[i * 3], f = x / CL;
          p.setZ(i, Math.sin(t * 7 - f * 7 + n * 1.3) * 0.06 * f);
          p.setY(i, o.base[i * 3 + 1] - f * f * 0.08 + Math.sin(t * 4.3 - f * 5 + n) * 0.02 * f);
        }
        p.needsUpdate = true;
      });
    },
    /** how much bigger than life they're standing just now */
    get k() { return k; },
    /** how high the top of a stake is, as they stand just now */
    get top() { return H * k; },
  };
}

export type Part = 'brood' | 'reducer' | 'super' | 'trap1' | 'trap2' | 'trap3';
export type PartState = 'off' | 'ghost' | 'short' | 'on';

/** the comb on a frame, drawn on a canvas: cells of nectar going to honey, then capped with wax */
function combTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const x = c.getContext('2d')!;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const R = 13, W = R * Math.sqrt(3), cells: { x: number; y: number }[] = [];
  for (let r = 0; r * R * 1.5 < 256 - R; r++) for (let q = 0; q * W < 512 - W / 2; q++) cells.push({ x: W / 2 + q * W + (r % 2 ? W / 2 : 0), y: R + r * R * 1.5 });
  // fill from the middle out, the way bees store it
  const mid = { x: 256, y: 128 };
  cells.sort((a, b) => Math.hypot((a.x - mid.x) * 0.6, a.y - mid.y) - Math.hypot((b.x - mid.x) * 0.6, b.y - mid.y));
  const hex = (cx: number, cy: number, r: number) => { x.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.closePath(); };
  /** nectar: cells with something in; honey: how many of those have ripened; capped: how many are sealed */
  const draw = (nectar: number, honey: number, capped: number) => {
    x.fillStyle = '#e8cf8e'; x.fillRect(0, 0, 512, 256);
    cells.forEach((p, i) => {
      hex(p.x, p.y, R - 1);
      x.fillStyle = i < capped ? '#f4e6b8' : i < honey ? '#d98a1c' : i < nectar ? '#f3c25a' : '#c9a865';
      x.fill();
      x.strokeStyle = '#a7843f'; x.lineWidth = 2; x.stroke();
      if (i < nectar && i >= capped) { x.fillStyle = 'rgba(255,255,255,0.45)'; x.beginPath(); x.arc(p.x - 3, p.y - 4, 2.5, 0, 6.3); x.fill(); }
    });
    t.needsUpdate = true;
  };
  draw(0, 0, 0);
  return { tex: t, draw, cells: cells.length };
}

/** a WBC hive: the white tapered lifts and pitched roof, door facing up the meadow (−z), and what you can add to it */
function buildHive(scene: THREE.Scene) {
  const rig = new THREE.Group(); // where the hive stands; it's moved about while you place it
  const hive = new THREE.Group();
  const add = (g: THREE.BufferGeometry, c: string, line = true, into: THREE.Object3D = hive) => {
    const mesh = new THREE.Mesh(paint(g, c), toon());
    mesh.castShadow = true; mesh.receiveShadow = true;
    into.add(mesh);
    if (line) into.add(withOutline(mesh, 0.012));
    return mesh;
  };
  // the worn patch in front of the door, where the bees come and go
  const worn = new THREE.Mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2).scale(0.85, 1, 1.3).translate(0, 0.004, -0.75), new THREE.MeshToonMaterial({ color: P.worn, gradientMap: ramp, polygonOffset: true, polygonOffsetFactor: -1 }));
  worn.receiveShadow = true;
  rig.add(worn);
  // the stand: four legs and the floor
  for (const [x, z] of [[-0.42, -0.4], [0.42, -0.4], [-0.42, 0.4], [0.42, 0.4]]) add(new THREE.BoxGeometry(0.08, 0.28, 0.08).translate(x, 0.14, z), P.stand, false);
  add(new THREE.BoxGeometry(1.0, 0.06, 1.0).translate(0, 0.31, 0), P.stand);
  add(new THREE.BoxGeometry(0.5, 0.03, 0.26).rotateX(-0.25).translate(0, 0.32, -0.6), P.board);
  add(new THREE.BoxGeometry(0.34, 0.05, 0.02).translate(0, ENTRANCE_Y / HIVE_K, -0.535), P.slot, false);
  // the lifts, each a box that flares at the bottom like a skirt; the fourth is the brood box you can buy
  const lift = (h: number, c: string) => { const g = new THREE.Group(); add(new THREE.CylinderGeometry(0.47, 0.55, h, 4, 1).rotateY(Math.PI / 4).translate(0, h / 2, 0), c, true, g); hive.add(g); return g; };
  // the fourth is a second brood box, and the shallow one a super, for honey; both are bought
  const LIFT_H = [0.3, 0.24, 0.24, 0.24, 0.15];
  const lifts = LIFT_H.map((h, k) => lift(h, k % 2 ? P.hiveShade : P.hive));
  // the entrance reducer: a block across the door that leaves the bees a gap one wasp wide
  const reducer = new THREE.Group();
  for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.12, 0.055, 0.04).translate(sx * 0.11, ENTRANCE_Y / HIVE_K, -0.55), P.board, true, reducer);
  hive.add(reducer);
  // the roof, which lifts off at midday so you can see in, and the frame that comes out
  const roof = new THREE.Group();
  add(new THREE.CylinderGeometry(0.5, 0.5, 0.95, 3).rotateZ(Math.PI / 2).scale(1.0, 0.58, 1.18).translate(0, 0.13, 0), P.roof, true, roof);
  hive.add(roof);
  const comb = combTex();
  const frame = new THREE.Group();
  add(new THREE.BoxGeometry(0.66, 0.03, 0.05).translate(0, 0.34, 0), P.board, true, frame); // top bar with its lugs
  for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.025, 0.34, 0.03).translate(sx * 0.29, 0.17, 0), P.board, false, frame);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.3), new THREE.MeshBasicMaterial({ map: comb.tex, side: THREE.DoubleSide }));
  face.position.set(0, 0.17, 0); frame.add(face);
  frame.visible = false;
  hive.add(frame);
  // the notebook, on a log by the hive: tap it to read what you've found and what's happened
  const book = new THREE.Group();
  add(new THREE.CylinderGeometry(0.16, 0.18, 0.22, 9).translate(0, 0.11, 0), P.trunk, true, book);
  add(new THREE.BoxGeometry(0.2, 0.035, 0.26).rotateY(0.3).translate(0, 0.24, 0), '#7c2f1f', true, book);
  add(new THREE.BoxGeometry(0.185, 0.02, 0.245).rotateY(0.3).translate(0.004, 0.243, 0), '#f4ead0', false, book);
  book.position.set(0.95, 0, 0.35);
  hive.add(book);
  // wasp traps: jars of something sweet on stakes, out in front, that catch a few each afternoon
  const traps = [[-0.9, -1.4], [0.95, -1.6], [0.05, -2.3]].map(([x, z]) => {
    const g = new THREE.Group();
    add(new THREE.CylinderGeometry(0.02, 0.02, 0.55, 5).translate(0, 0.27, 0), P.stand, false, g);
    add(new THREE.CylinderGeometry(0.075, 0.07, 0.16, 10).translate(0, 0.63, 0), '#e9d48a', true, g);
    add(new THREE.CylinderGeometry(0.06, 0.075, 0.03, 10).translate(0, 0.725, 0), '#c9b25e', false, g);
    g.position.set(x, 0, z); hive.add(g);
    return g;
  });
  hive.scale.setScalar(HIVE_K);
  rig.add(hive);
  scene.add(rig);

  // what's on and what's offered: an offered part shows as a pale ghost of itself
  // one you can afford glows warm and breathes; one you can't is a faint grey outline of itself
  const ghost = new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.5, depthWrite: false });
  const short = new THREE.MeshBasicMaterial({ color: '#d8d4c8', transparent: true, opacity: 0.2, depthWrite: false });
  const groups: Record<Part, THREE.Group> = { brood: lifts[3], reducer, super: lifts[4], trap1: traps[0], trap2: traps[1], trap3: traps[2] };
  const own = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
  for (const g of Object.values(groups)) g.traverse((o) => { if (o instanceof THREE.Mesh) own.set(o, o.material); });
  const state: Record<Part, PartState> = { brood: 'off', reducer: 'off', super: 'off', trap1: 'off', trap2: 'off', trap3: 'off' };
  const pop: Partial<Record<Part, number>> = {};
  const setPart = (p: Part, st: PartState) => {
    if (state[p] !== 'on' && st === 'on') pop[p] = 0;
    state[p] = st;
    const g = groups[p];
    g.visible = st !== 'off';
    g.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const isLine = (o.material as THREE.Material).side === THREE.BackSide || own.get(o) && (own.get(o) as THREE.Material).side === THREE.BackSide;
      if (isLine) o.visible = st === 'on';
      else { o.material = st === 'ghost' ? ghost : st === 'short' ? short : own.get(o)!; o.castShadow = st === 'on'; }
    });
  };
  (Object.keys(groups) as Part[]).forEach((p) => setPart(p, 'off'));
  let breathe = 0, lid = 0, lidTo = 0, combUp = 0, combTo = 0;
  /** where each part sits, for the tag that offers it (hive frame metres) */
  const anchor = (p: Part | 'book' | 'hive' | 'comb') => {
    const v = new THREE.Vector3();
    if (p === 'book') v.set(0.95, 0.4, 0.35);
    else if (p === 'hive') v.set(0, roofY() + 0.45, 0);
    else if (p === 'comb') v.set(0, roofY() + 0.45, 0);
    else if (p === 'brood' || p === 'super') { const g = groups[p]; v.set(0.62, g.position.y + LIFT_H[p === 'brood' ? 3 : 4] / 2, -0.3); }
    else if (p === 'reducer') v.set(0, ENTRANCE_Y / HIVE_K, -0.62);
    else { const g = groups[p]; v.set(g.position.x, 0.8, g.position.z); }
    return v.multiplyScalar(HIVE_K).applyMatrix4(rig.matrixWorld);
  };
  const roofY = () => lifts.reduce((y, _g, k) => y + (k < 3 || state[k === 3 ? 'brood' : 'super'] !== 'off' ? LIFT_H[k] - 0.02 : 0), 0.34);
  const update = (dt: number) => {
    // stack the lifts, the bought brood box among them, and the roof on top
    let y = 0.34;
    lifts.forEach((g, k) => { if (k >= 3 && state[k === 3 ? 'brood' : 'super'] === 'off') return; g.position.y = y; y += LIFT_H[k] - 0.02; });
    for (const p of Object.keys(pop) as Part[]) {
      // a part you've just bought drops in with a bounce
      pop[p]! += dt; const k = Math.min(1, pop[p]! / 0.45), b = 1 + Math.sin(k * Math.PI) * 0.18 * (1 - k);
      groups[p].scale.setScalar(b);
      if (k >= 1) { groups[p].scale.setScalar(1); delete pop[p]; }
    }
    breathe += dt; ghost.opacity = 0.42 + Math.sin(breathe * 3.2) * 0.16;
    lid += (lidTo - lid) * Math.min(1, dt * 4);
    combUp += (combTo - combUp) * Math.min(1, dt * 3);
    roof.position.set(lid * 0.9, y + lid * 0.25, lid * 0.2); roof.rotation.z = -lid * 0.5;
    frame.visible = combUp > 0.02;
    frame.position.set(0, y - 0.36 + combUp * 0.55, 0);
  };
  return {
    rig, setPart, state, anchor, update, comb,
    openRoof: (o: boolean) => { lidTo = o ? 1 : 0; },
    liftComb: (o: boolean) => { combTo = o ? 1 : 0; },
  };
}

// ---------- soft round shadows under the flyers ----------
function blobTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(40,40,10,0.55)'); g.addColorStop(1, 'rgba(40,40,10,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export type ViewEvents = { pop: (x: number, y: number, text: string, cls?: string) => void };

export function createDoorView(canvas: HTMLCanvasElement, F: Fight) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  let dprCap = Math.min(2, devicePixelRatio || 1);
  renderer.setPixelRatio(dprCap);

  const scene = new THREE.Scene();
  // the sky: a gradient drawn again as the sun goes over, rose and gold low down at dawn and dusk, pale at noon;
  // the haze takes the colour of the bottom of it, so the far meadow melts into the sky
  const skyC = document.createElement('canvas'); skyC.width = 2; skyC.height = 256;
  const skyX = skyC.getContext('2d')!, skyT = new THREE.CanvasTexture(skyC); skyT.colorSpace = THREE.SRGBColorSpace;
  scene.background = skyT;
  scene.fog = new THREE.Fog(P.skyLow, 16, 40);
  const mixC = (a: string, b: string, k: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
  const drawSky = (warm: number) => {
    const top = mixC(P.skyTop, '#c9a3b4', warm), mid = mixC(P.skyTop, '#f1c08a', warm), low = mixC(P.skyLow, '#fde4bc', warm);
    const g = skyX.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, top); g.addColorStop(0.55, mid); g.addColorStop(1, low);
    skyX.fillStyle = g; skyX.fillRect(0, 0, 2, 256); skyT.needsUpdate = true;
    (scene.fog as THREE.Fog).color.set(low);
  };
  // the sun itself, a soft disc with a glow, a long way off along the way the light comes from
  const sunDisc = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d')!, g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, '#fffaf0'); g.addColorStop(0.16, '#fff3d6'); g.addColorStop(0.2, 'rgba(255,220,160,0.55)'); g.addColorStop(0.5, 'rgba(255,200,140,0.14)'); g.addColorStop(1, 'rgba(255,190,130,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, fog: false, depthWrite: false, transparent: true }));
    sp.scale.setScalar(30); sp.renderOrder = -1;
    scene.add(sp);
    return sp;
  })();
  const sunDir = new THREE.Vector3(1, 0.35, 0).normalize();
  drawSky(0.5);

  const hemi = new THREE.HemisphereLight('#fff4dc', '#7f9a55', 1.5);
  const sun = new THREE.DirectionalLight('#fff0d0', 2.2);
  sun.position.set(-3, 6, 2.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 1, far: 14 });
  sun.shadow.bias = -0.0015;
  scene.add(hemi, sun, sun.target);

  // the meadow is one group, so setting the hive down somewhere turns the whole meadow round it instead
  const worldG = new THREE.Group();
  scene.add(worldG);
  const world = buildWorld(worldG);
  const flowers = buildFlowers(worldG as unknown as THREE.Scene, PATCHES);
  const H = buildHive(scene);
  const stakes = buildStakes(worldG);

  // ---------- where the hive stands, and the sun going over ----------
  // Placing: the meadow sits still and the hive moves about on it. Settled: the hive is the middle of
  // everything (the rules' frame) and the meadow's turned and moved round it instead.
  const site = { x: 0, z: 0, face: 0, settled: true };
  const setSite = (x: number, z: number, face: number, settled: boolean) => {
    const was = site.settled;
    // the camera stays where it is in the meadow: take it out of the old frame and into the new one
    if (was) { worldG.worldToLocal(curPos); worldG.worldToLocal(curLook); }
    Object.assign(site, { x, z, face, settled });
    if (settled) {
      worldG.rotation.y = -face;
      worldG.position.set(-x, 0, -z).applyAxisAngle(new THREE.Vector3(0, 1, 0), -face);
      H.rig.position.set(0, 0, 0); H.rig.rotation.y = 0;
    } else {
      worldG.rotation.y = 0; worldG.position.set(0, 0, 0);
      H.rig.position.set(x, 0, z); H.rig.rotation.y = face;
    }
    worldG.updateMatrixWorld(); H.rig.updateMatrixWorld();
    if (settled) { worldG.localToWorld(curPos); worldG.localToWorld(curLook); }
    world.clearFor(x, z, face);
    setSun(sunK);
  };
  let sunK = 0.25;
  /** the sun through the day, 0 at dawn in the east to 1 at dusk in the west, low and warm at both ends */
  const setSun = (k: number) => {
    sunK = k;
    const a = k * Math.PI, el = 0.35 + Math.sin(k * Math.PI) * 0.75;
    const d = new THREE.Vector3(Math.cos(a), el, Math.sin(a) * 0.8).normalize();
    if (site.settled) d.applyAxisAngle(new THREE.Vector3(0, 1, 0), -site.face);
    sunDir.copy(d);
    sun.target.position.copy(H.rig.position);
    sun.position.copy(H.rig.position).addScaledVector(d, 8);
    const warm = 1 - Math.sin(k * Math.PI);
    sun.color.setRGB(1, 0.94 - warm * 0.16, 0.82 - warm * 0.32);
    sun.intensity = 1.7 + Math.sin(k * Math.PI) * 0.7 + warm * 0.4;
    hemi.color.set(mixC('#fff4dc', '#ffd9b8', warm)); hemi.groundColor.set(mixC('#7f9a55', '#6f7f5a', warm));
    hemi.intensity = 1.5 - warm * 0.35;
    drawSky(warm);
    // the mist on the stream is thick at sunrise and gone by mid-morning
    world.mist(Math.max(0, 1 - k * 4.5));
  };

  const bees = new Swarm(scene, 'bee', 320), wasps = new Swarm(scene, 'wasp', 80), hornets = new Swarm(scene, 'hornet', 2);
  // pollen in the baskets of foragers coming home: two orange lumps on the back legs
  const POLLEN = 120;
  const pollen = new THREE.InstancedMesh(new THREE.SphereGeometry(0.012, 6, 4), new THREE.MeshToonMaterial({ color: '#f0a020', gradientMap: ramp }), POLLEN);
  pollen.frustumCulled = false; scene.add(pollen);
  let np = 0;
  const pm = new THREE.Matrix4();
  const putPollen = (x: number, y: number, z: number, yaw: number) => {
    for (const s of [-1, 1]) {
      if (np >= POLLEN) return;
      // just behind and below the middle, one on each side: forward is (cos, −sin) in x, z
      const fx = Math.cos(yaw), fz = -Math.sin(yaw);
      pm.makeTranslation(x - fx * 0.012 + fz * s * 0.02, y - 0.016, z - fz * 0.012 - fx * s * 0.02);
      pollen.setMatrixAt(np++, pm);
    }
  };
  // nectar flying home: little amber drops
  const DOTS = 80;
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.014, 8, 6), new THREE.MeshBasicMaterial({ color: '#f5b028' }), DOTS);
  dots.frustumCulled = false; scene.add(dots);
  // the day's camera follows the swarm, close in
  const dayLook = new THREE.Vector3(0, 0, -2), dayOff = new THREE.Vector3();
  let dayInit = false, dayYaw = 0, dayT = 0, lastT = 0, mb = 1;
  const fromPos = new THREE.Vector3(), fromLook = new THREE.Vector3(), midLook = new THREE.Vector3();
  const CLOUD = 90;
  const cloud = { x: new Float32Array(CLOUD), z: new Float32Array(CLOUD), vx: new Float32Array(CLOUD), vz: new Float32Array(CLOUD), init: new Uint8Array(CLOUD), t: 0 };
  // pollen puffs
  const PUFFS = 120;
  const puffMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.008, 0), new THREE.MeshBasicMaterial({ color: '#ffd27a' }), PUFFS);
  puffMesh.frustumCulled = false; puffMesh.count = 0; scene.add(puffMesh);
  const puffs: { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; last: number }[] = [];
  /** a little burst of pollen where a bee lands */
  const burst = (px: number, py: number, h: number) => {
    const now = lastT;
    for (let k = 0; k < 4 && puffs.length < PUFFS; k++) { const a = Math.random() * 6.28, sp = 0.12 + Math.random() * 0.15; puffs.push({ x: wx(px), y: h + 0.02, z: wz(py), vx: Math.cos(a) * sp, vy: 0.25 + Math.random() * 0.2, vz: Math.sin(a) * sp, t: 0, last: now }); }
  };
  /** the screen's right and up, flattened onto the ground (for steering with a slide) */
  const groundAxes = () => {
    const e = cam.matrixWorld.elements;
    const rx = e[0], rz = e[2], rl = Math.hypot(rx, rz) || 1;
    const fx = -e[8], fz = -e[10], fl = Math.hypot(fx, fz) || 1;
    return { rx: rx / rl, rz: rz / rl, fx: fx / fl, fz: fz / fl };
  };

  // shadows under them
  const BLOBS = 420;
  const blobs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false }), BLOBS);
  blobs.frustumCulled = false; blobs.renderOrder = 1;
  scene.add(blobs);
  let nb = 0;
  const bm = new THREE.Matrix4();
  const blob = (x: number, z: number, r: number) => { if (nb < BLOBS) { bm.makeScale(r, 1, r).setPosition(x, 0.006, z); blobs.setMatrixAt(nb++, bm); } };

  // the guards' reach: an amber ring on the ground under the cloud
  const ringR = F.S.zoneR * U;
  const ring = new THREE.Group();
  ring.add(new THREE.Mesh(new THREE.RingGeometry(ringR - 0.025, ringR, 72).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: P.amber, transparent: true, opacity: 0.85, depthWrite: false })));
  ring.add(new THREE.Mesh(new THREE.CircleGeometry(ringR, 72).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: P.amber, transparent: true, opacity: 0.12, depthWrite: false })));
  ring.position.y = 0.012; ring.renderOrder = 2;
  scene.add(ring);
  // where the cloud's headed
  const mark = new THREE.Mesh(new THREE.RingGeometry(0.07, 0.1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: P.ink, transparent: true, opacity: 0.55, depthWrite: false }));
  mark.position.y = 0.014;
  scene.add(mark);
  // the throw being aimed: a rust arrow on the ground
  const arrow = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.05).rotateX(-Math.PI / 2).translate(0.5, 0, 0), new THREE.MeshBasicMaterial({ color: P.rust, transparent: true, opacity: 0.85, depthWrite: false }));
  const tip = new THREE.Mesh(new THREE.CircleGeometry(0.1, 3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: P.rust, transparent: true, opacity: 0.9, depthWrite: false }));
  arrow.add(shaft, tip); arrow.position.y = 0.016; arrow.visible = false;
  scene.add(arrow);
  // the heat ball: a hot knot of bees
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), new THREE.MeshBasicMaterial({ color: '#ff9a3c' }));
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), new THREE.MeshBasicMaterial({ color: '#ffb347', transparent: true, opacity: 0.35, depthWrite: false }));
  ball.add(glow); ball.visible = false;
  scene.add(ball);

  // ---------- the camera: v1's, fitted to the screen ----------
  const cam = new THREE.PerspectiveCamera(42, 1, 0.1, 120);
  const PITCH = 0.62;
  const look = new THREE.Vector3();
  const base = new THREE.Vector3();
  const pv = new THREE.Vector3();
  const fit = () => {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    // worked out with a plain lens at the usual width; whatever lens the shot has goes back on after
    const fov0 = cam.fov, lift0 = cam.userData.lift ?? 0;
    cam.fov = 42; cam.aspect = w / h; cam.updateProjectionMatrix();
    // must see: the meadow's width at the hive and up where the wasps hang about, and the hive's roof
    const pts = [[0, 0, 0.75], [-1.85, AIR, -6.6], [1.85, AIR, -6.6], [-1.85, AIR, -0.4], [1.85, AIR, -0.4]].map((p) => new THREE.Vector3(...p));
    const top = 0.8, bottom = -0.9, side = 0.99;
    const place = (d: number, zT: number, p: number) => {
      cam.position.set(0, Math.sin(p) * d, zT + Math.cos(p) * d);
      cam.lookAt(0, 0, zT); cam.updateMatrixWorld();
    };
    const fits = (d: number, zT: number, p: number) => {
      place(d, zT, p);
      return pts.every((q) => { pv.copy(q).project(cam); return pv.z < 1 && pv.y < top && pv.y > bottom && Math.abs(pv.x) < side; });
    };
    // the hive low on the screen, three quarters of the way down; then the closest camera that fits
    const hiveP = new THREE.Vector3(0, 0.3, 0.2);
    let best = { d: 40, zT: -2.5, p: 0.6, score: -1e9 };
    for (let p = 0.46; p <= 0.66; p += 0.02) { // flat-ish: a view across the meadow, not down on it
      for (let zT = -0.5; zT >= -7; zT -= 0.25) {
        let lo = 1, hi = 40;
        if (!fits(hi, zT, p)) continue;
        for (let k = 0; k < 20; k++) { const mid = (lo + hi) / 2; if (fits(mid, zT, p)) hi = mid; else lo = mid; }
        place(hi, zT, p); pv.copy(hiveP).project(cam);
        const score = -hi - Math.abs(pv.y + 0.62) * 40;
        if (score > best.score) best = { d: hi, zT, p, score };
      }
    }
    look.set(0, 0, best.zT);
    base.set(0, Math.sin(best.p) * best.d, best.zT + Math.cos(best.p) * best.d);
    cam.position.copy(base); cam.lookAt(look);
    cam.fov = fov0; cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[9] = lift0; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  };
  addEventListener('resize', fit);
  fit();

  // ---------- screen ↔ plan ----------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hit = new THREE.Vector3();
  const airPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -AIR);
  /** a screen point (css px) to the plan, through the plane the bees fly in (or the ground, h = 0) */
  const toPlan = (sx: number, sy: number, h = AIR) => {
    airPlane.constant = -h;
    const r = canvas.getBoundingClientRect();
    ndc.set(((sx - r.left) / r.width) * 2 - 1, -((sy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, cam);
    if (!ray.ray.intersectPlane(airPlane, hit)) return null;
    return { x: hit.x / U + HX, y: hit.z / U + HY };
  };
  /** a plan point, at a height, to the screen (css px) */
  const toScreen = (px: number, py: number, y = AIR) => {
    const r = canvas.getBoundingClientRect();
    pv.set(wx(px), y, wz(py)).project(cam);
    return { x: r.left + (pv.x + 1) / 2 * r.width, y: r.top + (1 - pv.y) / 2 * r.height };
  };

  // ---------- drawing a frame ----------
  const seeds = Array.from({ length: 120 }, () => ({ a: Math.random() * 6.3, r: Math.sqrt(Math.random()), s: 0.5 + Math.random(), h: Math.random() * 2 - 1 }));
  const last = new WeakMap<object, { x: number; y: number; yaw: number }>();
  const yawOf = (o: object, x: number, y: number) => {
    const l = last.get(o);
    let yaw = l ? l.yaw : 0;
    if (l) { const dx = x - l.x, dy = y - l.y; if (dx * dx + dy * dy > 0.04) yaw = Math.atan2(dy, dx); }
    last.set(o, { x, y, yaw });
    return -yaw; // plan y runs along world z, and three's yaw turns the other way
  };
  let shake = 0, flash = 0;
  /** world z for a wasp: over her last 60 plan px she's drawn into the slot itself */
  const doorZ = (x: number, y: number) => {
    const d = Math.hypot(x - DOOR.x, y - DOOR.y), k = Math.max(0, 1 - d / 60);
    return wz(y) + (ENTRANCE_Z - wz(DOOR.y)) * k;
  };
  const flyY = (w: Wasp) => {
    // a wasp drops to the door's height as she closes on it
    const d = Math.hypot(w.x - DOOR.x, w.y - DOOR.y);
    const k = Math.min(1, d / 160);
    return ENTRANCE_Y + (AIR + 0.12 - ENTRANCE_Y) * k + Math.sin(w.ph * 1.7) * 0.03;
  };

  // ---------- framed shots: the zoomed-out planning views, and the way back down to the door ----------
  // fov: how wide the lens is; lift: the picture slid down the screen (a shift lens), so a camera looking
  // down at the meadow can still have the sky along the top
  type Shot = { x: number; z: number; y?: number; dist: number; pitch: number; yaw: number; speed?: number; fov?: number; lift?: number };
  let shot: Shot | null = null;
  const FOV = 42;
  let curFov = FOV, curLift = 0;
  const applyLens = (fov: number, lift: number) => {
    curFov = fov; curLift = lift;
    cam.fov = fov; cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[9] = lift; cam.userData.lift = lift;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  };
  const curPos = base.clone(), curLook = look.clone(), wantPos = new THREE.Vector3(), wantLook = new THREE.Vector3();
  const setShot = (s: Shot | null, snap = false) => {
    shot = s;
    if (snap) { aimWant(); curPos.copy(wantPos); curLook.copy(wantLook); applyLens(s?.fov ?? FOV, s?.lift ?? 0); }
  };
  const aimWant = () => {
    if (shot) {
      const c = Math.cos(shot.pitch) * shot.dist;
      wantLook.set(shot.x, shot.y ?? 0, shot.z);
      wantPos.set(shot.x + Math.sin(shot.yaw) * c, (shot.y ?? 0) + Math.sin(shot.pitch) * shot.dist, shot.z + Math.cos(shot.yaw) * c);
    } else { wantPos.copy(base); wantLook.copy(look); }
  };
  const camTo = (dt: number, toward: THREE.Vector3 | null = null, k = 0) => {
    aimWant();
    const e = 1 - Math.pow(shot?.speed ?? 0.12, dt);
    curPos.lerp(wantPos, e); curLook.lerp(wantLook, e);
    const f = shot?.fov ?? FOV, l = shot?.lift ?? 0;
    if (Math.abs(f - curFov) > 0.01 || Math.abs(l - curLift) > 0.001) applyLens(curFov + (f - curFov) * e, curLift + (l - curLift) * e);
    cam.position.copy(curPos);
    if (toward) cam.position.lerp(toward, k);
    shake = Math.max(0, shake - dt * 3);
    cam.position.x += (Math.random() - 0.5) * shake * 0.08; cam.position.y += (Math.random() - 0.5) * shake * 0.08;
    cam.lookAt(curLook);
  };
  /**
   * A shot that has all of these points (scene metres) on the screen, looking down at pitch from
   * whichever of the given yaws needs the camera least far away. inX/inTop/inBot are how much of
   * the screen (in -1..1 terms) they may use, so there's room for labels.
   */
  const fitShot = (pts: { x: number; y: number; z: number }[], yaws: number[], pitch: number, inX = 0.8, inTop = 0.7, inBot = -0.8, fov = FOV, lift = 0) => {
    const c = new THREE.PerspectiveCamera(fov, cam.aspect, 0.1, 400), v = new THREE.Vector3();
    c.updateProjectionMatrix(); c.projectionMatrix.elements[9] = lift; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    const cx = pts.reduce((a, p) => a + p.x, 0) / pts.length, cz = pts.reduce((a, p) => a + p.z, 0) / pts.length;
    const fits = (yaw: number, dist: number) => {
      const h = Math.cos(pitch) * dist;
      c.position.set(cx + Math.sin(yaw) * h, Math.sin(pitch) * dist, cz + Math.cos(yaw) * h);
      c.lookAt(cx, 0, cz); c.updateMatrixWorld();
      return pts.every((p) => { v.set(p.x, p.y, p.z).project(c); return v.z < 1 && Math.abs(v.x) < inX && v.y < inTop && v.y > inBot; });
    };
    let best = { x: cx, z: cz, dist: 200, pitch, yaw: yaws[0], fov, lift };
    for (const yaw of yaws) {
      let lo = 4, hi = 200;
      if (!fits(yaw, hi)) continue;
      for (let k = 0; k < 24; k++) { const m = (lo + hi) / 2; if (fits(yaw, m)) hi = m; else lo = m; }
      if (hi < best.dist) best = { x: cx, z: cz, dist: hi, pitch, yaw, fov, lift };
    }
    return best;
  };
  /** a screen point to the meadow's own ground (metres, as it's drawn, before the hive's set down) */
  const groundAt = (sx: number, sy: number) => {
    const p = toPlan(sx, sy, 0);
    if (!p) return null;
    const v = worldG.worldToLocal(new THREE.Vector3((p.x - HX) * U, 0, (p.y - HY) * U));
    return { x: v.x, z: v.z };
  };
  /** a point in the scene to the screen (css px), and whether it's in front of the camera */
  const project = (v: THREE.Vector3) => {
    const r = canvas.getBoundingClientRect();
    pv.copy(v).project(cam);
    return { x: r.left + (pv.x + 1) / 2 * r.width, y: r.top + (1 - pv.y) / 2 * r.height, on: pv.z < 1 };
  };
  /** a point on the meadow's own ground to the scene */
  const fromWorld = (x: number, z: number, y = 0) => worldG.localToWorld(new THREE.Vector3(x, y, z));

  let aimState: { x: number; y: number; n: number; L: number } | null = null;
  const setAim = (a: typeof aimState) => { aimState = a; };

  // Up close the shadow map only covers the hive, so it's sharp. Pulled right back over the meadow it
  // spreads to cover what's in view, so the trees and the hedge throw long shadows across the grass.
  let shadowWide = -1;
  const draw = () => {
    const far = cam.position.distanceTo(curLook), wide = far > 14 ? Math.min(45, far * 0.85) : 0;
    if (wide) {
      sun.target.position.copy(curLook); sun.position.copy(curLook).addScaledVector(sunDir, 60);
    }
    if (Math.abs(wide - shadowWide) > 0.5) {
      shadowWide = wide;
      const r = wide || 1.6;
      Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: wide ? 140 : 14 });
      sun.shadow.bias = wide ? -0.004 : -0.0015;
      sun.shadow.camera.updateProjectionMatrix();
      if (!wide) setSun(sunK);
    }
    sunDisc.position.copy(cam.position).addScaledVector(sunDir, 100);
    renderer.render(scene, cam);
  };
  const frame = (time: number, meadow: Meadow | null = null, still = false) => {
    const G = F.G, t = time / 1000;
    bees.begin(); wasps.begin(); hornets.begin(); nb = 0; np = 0;
    const flap = (i: number) => 0.5 + 0.5 * Math.sin(t * 60 + i * 1.7);

    const fdt = Math.max(0, Math.min(0.05, t - lastT)); lastT = t; H.update(fdt); stakes.update(fdt, cam.position.distanceTo(curLook));
    flowers.update(t); world.update(t);
    // pollen puffs off the flowers as bees land
    let npf = 0;
    for (let k = puffs.length - 1; k >= 0; k--) {
      const f = puffs[k], dt = Math.max(0, Math.min(0.05, t - f.last)); f.last = t; f.t += dt;
      if (f.t > 0.7) { puffs.splice(k, 1); continue; }
      f.vy -= dt * 0.9; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt;
      const sc = 1 - f.t / 0.7;
      if (npf < PUFFS) { bm.makeScale(sc, sc, sc).setPosition(f.x, f.y, f.z); puffMesh.setMatrixAt(npf++, bm); }
    }
    puffMesh.count = npf; puffMesh.instanceMatrix.needsUpdate = true;
    if (meadow) {
      if (scene.fog instanceof THREE.Fog) { scene.fog.near = 12; scene.fog.far = 46; }
      // the morning: the swarm turning over the meadow, bees down on the heads drinking, nectar flying home
      const M = meadow.M;
      for (const b of M.bees) {
        const z = wz(b.y);
        let yaw: number, fl: number, bob: number;
        if (b.landed && b.head) {
          // on a head: facing in, wings folded and shivering, rocking as she works it
          yaw = b.head.turn + Math.sin(t * 1.3 + b.a) * 0.6; fl = 0.12 + 0.08 * Math.sin(t * 40 + b.a); bob = Math.sin(t * 9 + b.a) * 0.003;
        } else { const sp = Math.hypot(b.vx, b.vy); yaw = sp > 5 ? -Math.atan2(b.vy, b.vx) : yawOf(b, b.x, b.y); fl = flap(b.a * 7); bob = b.head ? 0 : Math.sin(t * 4 + b.a * 3) * 0.012; }
        bees.put(wx(b.x), b.h + bob, z, yaw, fl, b.head ? 0 : Math.max(-0.7, Math.min(0.7, -M.turn * 0.25)), 0.8);
        if (b.head || b.load > 0.1) putPollen(wx(b.x), b.h + bob, z, yaw);
        blob(wx(b.x), z, b.landed ? 0.045 : b.head ? 0.06 : 0.09);
      }
      let nd = 0;
      for (const d of M.dots) { if (nd >= DOTS) break; bm.makeTranslation(wx(d.x), d.h, wz(d.y)); dots.setMatrixAt(nd++, bm); }
      dots.count = nd; dots.instanceMatrix.needsUpdate = true;
      ring.visible = false; mark.visible = false;
      arrow.visible = false; ball.visible = false;
      bees.end(); wasps.end(); hornets.end();
      blobs.count = nb; blobs.instanceMatrix.needsUpdate = true;
      pollen.count = np; pollen.instanceMatrix.needsUpdate = true;
      // a low chase camera behind the swarm, looking out over the meadow to the hedge and the hills;
      // it swings slowly round to the way you're flying, so the field opens up ahead of you
      const gx = wx(M.gx), gz = wz(M.gy), sp = Math.hypot(M.vx, M.vy), dt = Math.max(0, Math.min(0.05, t - dayT)); dayT = t;
      if (!dayInit) { dayLook.set(gx, 0, gz); dayYaw = 0; dayInit = true; mb = 0; fromPos.copy(curPos); fromLook.copy(curLook); }
      if (sp > 120) {
        const want = Math.atan2(-M.vx, -M.vy); // yaw that puts the camera behind the way she's going (0 = looking up the meadow)
        let d = want - dayYaw; d = Math.atan2(Math.sin(d), Math.cos(d));
        dayYaw += Math.sign(d) * Math.min(Math.abs(d), dt * 0.5 * Math.min(1, sp / 300) * Math.min(1, Math.abs(d) * 2));
      }
      const fx = -Math.sin(dayYaw), fz = -Math.cos(dayYaw), ahead = 1.1;
      const k = 1 - Math.pow(0.02, dt);
      dayLook.x += (gx + fx * ahead - dayLook.x) * k; dayLook.z += (gz + fz * ahead - dayLook.z) * k;
      dayLook.y = 0.2;
      if (curFov !== FOV || curLift) applyLens(FOV, 0);
      const DP = 0.4, DD = 3.8 / Math.min(1, cam.aspect * 1.7);
      dayOff.set(-fx * Math.cos(DP) * DD, Math.sin(DP) * DD, -fz * Math.cos(DP) * DD);
      cam.position.copy(dayLook).add(dayOff);
      // never inside or right behind the hive: lift over it
      { const hd = Math.hypot(cam.position.x, cam.position.z + 0.2); if (hd < 1.8) cam.position.y = Math.max(cam.position.y, 1.2 + (1.8 - hd) * 1.2); }
      cam.lookAt(dayLook);
      if (mb < 1) {
        mb = Math.min(1, mb + dt / 1.6); const e = mb * mb * (3 - 2 * mb);
        cam.position.lerpVectors(fromPos, cam.position, e); midLook.lerpVectors(fromLook, dayLook, e); cam.lookAt(midLook);
        curLook.copy(midLook);
      } else curLook.copy(dayLook);
      curPos.copy(cam.position);
      world.fadeTrees(cam, curLook, fdt);
      draw();
      return;
    }
    if (scene.fog instanceof THREE.Fog) { scene.fog.near = 16; scene.fog.far = 40; }
    dots.count = 0; dayInit = false;
    pollen.count = 0;
    // zoomed out to plan, the haze moves back with the camera
    if (still && scene.fog instanceof THREE.Fog) { const d = shot ? shot.dist : 0; scene.fog.near = Math.max(16, d * 0.85); scene.fog.far = Math.max(40, d * 3); }
    if (still && H.rig.visible) {
      // a quiet hive: a few bees turning in front of the door, nothing to fight
      const dv = new THREE.Vector3();
      for (let i = 0; i < 12; i++) {
        const a = t * (0.7 + (i % 5) * 0.17) * (i % 2 ? 1 : -1) + i * 2.1, r = 0.12 + (i % 4) * 0.07;
        dv.set(Math.cos(a) * r, ENTRANCE_Y / HIVE_K + 0.12 + Math.sin(t * 2 + i) * 0.05, -0.85 + Math.sin(a) * r * 0.7).multiplyScalar(HIVE_K).applyMatrix4(H.rig.matrixWorld);
        bees.put(dv.x, dv.y, dv.z, -a - (i % 2 ? Math.PI / 2 : -Math.PI / 2) + H.rig.rotation.y, flap(i));
      }
      ring.visible = false; mark.visible = false; arrow.visible = false; ball.visible = false;
      bees.end(); wasps.end(); hornets.end();
      blobs.count = nb; blobs.instanceMatrix.needsUpdate = true;
      camTo(fdt);
      world.fadeTrees(cam, curLook, fdt);
      draw();
      return;
    }

    // the guard cloud: each bee chases her place in a loose ball turning round its middle, so when you fly
    // it the ball streams out behind, they all face the way they're going and bank into the turns
    const half = F.half(), cx = wx(G.gx), cz = wz(G.gy);
    const shown = Math.min(G.n, CLOUD);
    const cdt = Math.max(0, Math.min(0.05, t - cloud.t)); cloud.t = t;
    const gsp = Math.hypot(G.vx, G.vy), mv = Math.min(1, gsp / 250), hx = gsp > 1 ? G.vx / gsp : 0, hz = gsp > 1 ? G.vy / gsp : 0;
    const bank = Math.max(-0.7, Math.min(0.7, -G.turn * 0.22));
    for (let i = 0; i < shown; i++) {
      const s = seeds[i % seeds.length];
      const a = s.a + t * (0.8 + s.s * 0.6) * (i % 2 ? 1 : -1);
      const r = s.r * half * U * (1 - mv * 0.3);
      // moving, the back of the ball trails out behind
      const trail = mv * (0.06 + s.r * half * U * 1.2);
      const tx = cx + Math.cos(a) * r - hx * trail, tz = cz + Math.sin(a) * r * 0.8 - hz * trail;
      if (!cloud.init[i] || Math.hypot(cloud.x[i] - tx, cloud.z[i] - tz) > 2) { cloud.x[i] = tx; cloud.z[i] = tz; cloud.vx[i] = 0; cloud.vz[i] = 0; cloud.init[i] = 1; }
      const sp = 30 + s.s * 20;
      cloud.vx[i] += ((tx - cloud.x[i]) * sp - cloud.vx[i] * 7) * cdt; cloud.vz[i] += ((tz - cloud.z[i]) * sp - cloud.vz[i] * 7) * cdt;
      cloud.x[i] += cloud.vx[i] * cdt; cloud.z[i] += cloud.vz[i] * cdt;
      const y = AIR + s.h * Math.min(0.14, 0.04 + G.n * 0.003) + Math.sin(t * 3 + i) * 0.01;
      const own = Math.hypot(cloud.vx[i], cloud.vz[i]);
      const yaw = mv > 0.25 && own > 0.3 ? -Math.atan2(cloud.vz[i], cloud.vx[i]) : -a - (i % 2 ? Math.PI / 2 : -Math.PI / 2);
      bees.put(cloud.x[i], y, cloud.z[i], yaw, flap(i), bank * mv);
    }
    blob(cx, cz, half * U * 2.2 + 0.1);
    ring.visible = F.S.control !== 'flick';
    ring.position.x = cx; ring.position.z = cz;
    const moving = Math.hypot(G.gxTo - G.gx, G.gyTo - G.gy) > 8;
    mark.visible = moving; mark.position.x = wx(G.gxTo); mark.position.z = wz(G.gyTo);

    // guards coming out of the door, and coming home with pollen
    for (const r of G.recruits) {
      const d = Math.hypot(r.x - DOOR.x, r.y - DOOR.y), k = Math.min(1, d / 60);
      bees.put(wx(r.x), ENTRANCE_Y + (AIR - ENTRANCE_Y) * k, doorZ(r.x, r.y), yawOf(r, r.x, r.y), flap(r.x));
      blob(wx(r.x), wz(r.y), 0.07);
    }
    for (const f of G.foragers) {
      const yaw = yawOf(f, f.x, f.y);
      for (let i = 0; i < f.n; i++) bees.put(wx(f.x) + Math.cos(i * 2.1) * 0.06, AIR + 0.1 + Math.sin(t * 4 + i) * 0.02, wz(f.y) + Math.sin(i * 2.1) * 0.05, yaw, flap(i + f.x));
      blob(wx(f.x), wz(f.y), 0.16);
    }

    // guards out on the attack
    for (const l of G.launchers) {
      if (l.state === 'dead') continue;
      let y = AIR;
      if (l.state === 'latched' && l.target) y = flyY(l.target) + l.oy * 0.004;
      else if (l.state === 'out' && l.target) y = AIR + (flyY(l.target) - AIR) * 0.5;
      bees.put(wx(l.x), y, wz(l.y), yawOf(l, l.x, l.y), flap(l.x + l.y));
      blob(wx(l.x), wz(l.y), 0.07);
    }

    // the wasps and the hornet
    for (const w of G.wasps) {
      if (w.state === 'gone' || w.state === 'in') continue;
      const sw = w.kind === 'hornet' ? hornets : wasps;
      let y = flyY(w), roll = 0;
      if (w.state === 'dead') { const k = Math.min(1, w.t / 0.6); y = y * (1 - k * k); roll = k * 2.5; }
      const yaw = yawOf(w, w.x, w.y);
      sw.put(wx(w.x), Math.max(0.03, y), doorZ(w.x, w.y), yaw, w.state === 'dead' ? 0.2 : flap(w.ph * 10), roll, w.state === 'dead' ? 0.9 : 1);
      if (w.state !== 'dead') blob(wx(w.x), wz(w.y), w.kind === 'hornet' ? 0.34 : 0.17);
    }

    // the heat ball, and bees clinging round it
    const b = G.balls[0];
    ball.visible = !!b;
    if (b) {
      const y = b.target ? flyY(b.target) : AIR;
      ball.position.set(wx(b.x), y, wz(b.y));
      const p = 1 + Math.sin(t * 18) * 0.08; ball.scale.setScalar(p);
      for (let i = 0; i < 26; i++) {
        const a = i * 2.4 + t * 3, e = Math.sin(i * 1.3) * 1.2;
        bees.put(ball.position.x + Math.cos(a) * Math.cos(e) * 0.13, y + Math.sin(e) * 0.13, ball.position.z + Math.sin(a) * Math.cos(e) * 0.13, -a, flap(i));
      }
    }

    // the throw being aimed
    arrow.visible = !!aimState;
    if (aimState) {
      arrow.position.x = cx; arrow.position.z = cz;
      arrow.rotation.y = -Math.atan2(aimState.y, aimState.x);
      shaft.scale.x = aimState.L * U; tip.position.x = aimState.L * U; tip.rotation.y = 0;
    }

    bees.end(); wasps.end(); hornets.end();
    blobs.count = nb; blobs.instanceMatrix.needsUpdate = true;

    // the camera: a shake when one gets in, a lean in for the heat ball
    flash = Math.max(0, flash - 1 / 60 * 0.5);
    camTo(fdt, b ? ball.position : null, b ? 0.12 * Math.min(1, b.t * 2) : 0);
    // in the fight, what you're watching is the whole lane up from the door, not just the middle of the screen
    world.fadeTrees(cam, curLook, fdt);
    draw();
  };

  return {
    frame, fit, toPlan, toScreen, setAim, renderer, cam, scene, burst, groundAxes,
    setShot, fitShot, setSite, setSun, fadeOnly: world.fadeOnly, groundAt, project, fromWorld, hive: H, site, stakes,
    shake: () => { shake = 1; },
    setDpr: (d: number) => { dprCap = d; renderer.setPixelRatio(d); fit(); },
    get dpr() { return dprCap; },
  };
}
export type DoorView = ReturnType<typeof createDoorView>;
