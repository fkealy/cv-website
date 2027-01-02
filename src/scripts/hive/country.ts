// The country the hives are in, seen from high up: what the apiary screen looks
// out over. One stretch of land with a river down it, and the 4 places in it,
// each with the ground a hive stands on (`at`) and its own things behind. The
// ground is painted on a canvas in soft dabs, tree shadows and all, so it's 1
// picture on 1 mesh; everything standing on it is drawn many at a time. The land
// falls away with distance, so there's a horizon and nothing to draw past it.
// A place nobody's found is under cloud, which lifts when it's reached.
//
// It uses its own random numbers, never the game's.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type CountryDeps = { /** a wide screen has the places further apart */ wide: boolean; light: boolean; oak: THREE.BufferGeometry; lime: THREE.BufferGeometry; apple: THREE.BufferGeometry; leafMat: THREE.Material };
type P2 = readonly [number, number];
/** Meadow, Heath, Orchard, Wood's edge: where the hives stand. x is across, z is towards you */
const AT: Record<'tall' | 'wide', P2[]> = {
  tall: [[-4.7, -4.5], [-5.4, -23], [5.7, -7], [6, -20.5]],
  wide: [[-12.5, -4.5], [-13.5, -23], [12, -6], [13, -21.5]],
};
export const HAZE = new THREE.Color('#e6dcc6');
const FRONT = 20, DEEP = 118; // z it starts at, and how far back it goes
const SUN_FALL: P2 = [0.62, -0.42]; // which way a shadow lies, for each 1 of height

const seeded = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const smooth = (x: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const tab = (() => { const r = seeded(9); return Float32Array.from({ length: 4096 }, r); })();
const cell = (i: number, j: number) => tab[(Math.imul(i, 73856093) ^ Math.imul(j, 19349663)) & 4095];
const noise = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); return (cell(i, j) * (1 - u) + cell(i + 1, j) * u) * (1 - v) + (cell(i, j + 1) * (1 - u) + cell(i + 1, j + 1) * u) * v; };
const fbm = (x: number, y: number, o = 3) => { let s = 0, a = 0.5, n = 0; for (let k = 0; k < o; k++) { s += a * noise(x + k * 17, y + k * 31); n += a; x *= 2; y *= 2; a /= 2; } return s / n; };

/** a round-headed tree or bush of a few lumps, dark underneath: what they come down to at this distance */
function clump(rnd: () => number, n: number, detail: number, trunk: boolean) {
  const parts: THREE.BufferGeometry[] = [], v = new THREE.Vector3();
  for (let k = 0; k < n; k++) {
    const up = 0.45 + rnd() * 0.3, r = k ? 0.42 + rnd() * 0.16 : 0.62, a = (k / Math.max(1, n - 1)) * 6.283 + rnd(), ball = new THREE.IcosahedronGeometry(r, detail);
    ball.deleteAttribute('uv');
    ball.deleteAttribute('normal');
    const g = mergeVertices(ball, 1e-3), p = g.attributes.position as THREE.BufferAttribute; // its corners shared, so it's round and not cut like a gem
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(1 + (noise(v.x * 7 + k * 9, v.y * 7 + v.z * 9) - 0.5) * 0.35); p.setXYZ(i, v.x + (k ? Math.cos(a) * 0.45 : 0), v.y * 0.9 + (k ? up : 0.8), v.z + (k ? Math.sin(a) * 0.45 : 0)); }
    g.computeVertexNormals();
    const col = new Float32Array(p.count * 3), nor = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { const l = 0.3 + 0.42 * Math.max(0, p.getY(i) / 1.3) + 0.3 * Math.max(0, nor.getY(i)); col.set([l, l, l], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    parts.push(g.toNonIndexed());
  }
  const g = mergeGeometries(parts)!;
  g.translate(0, trunk ? 0.55 : -0.25, 0);
  if (!trunk) return g;
  const t = new THREE.CylinderGeometry(0.07, 0.12, 0.9, 5).toNonIndexed();
  t.translate(0, 0.45, 0);
  t.deleteAttribute('uv');
  t.setAttribute('color', new THREE.BufferAttribute(new Float32Array(t.attributes.position.count * 3).map((_, i) => [0.5, 0.27, 0.16][i % 3]), 3));
  return mergeGeometries([g, t])!;
}

export type Country = ReturnType<typeof createCountry>;
export function createCountry(d: CountryDeps) {
  const group = new THREE.Group(), rnd = seeded(d.wide ? 21 : 12), at = AT[d.wide ? 'wide' : 'tall'];
  const [M, H, O, W] = at, WIDE = d.wide ? 66 : 38;
  const hill: P2 = [H[0] - 1.2, H[1] - 8.6], wood: P2 = [W[0] + 0.8, W[1] - 7.4];
  const river = (z: number) => { const y = -z; return 0.8 + 2.1 * Math.sin(y * 0.19 + 0.6) + 1.1 * Math.sin(y * 0.42 + 2) + 0.02 * y; };
  const broad = (z: number) => 0.42 + 0.02 * Math.min(12, Math.max(-6, z + 12));
  const off = (p: P2, x: number, z: number) => Math.hypot(x - p[0], z - p[1]);
  const onHill = (x: number, z: number) => Math.exp(-(((x - hill[0]) / 7.4) ** 2 + ((z - hill[1]) / 5.2) ** 2));
  /** how high the land is */
  const height = (x: number, z: number) => {
    const y = -z, far = smooth(y, 34, 66);
    let h = 3.2 * (fbm(x * 0.06, y * 0.06) - 0.5) + 6.5 * (fbm(x * 0.04 + 9, y * 0.04) - 0.32) * far;
    const hl = onHill(x, z);
    h = h * (1 - 0.7 * hl) + 3.5 * hl * (0.7 + 0.6 * fbm(x * 0.33, y * 0.33));
    let near = 99;
    for (const p of at) near = Math.min(near, off(p, x, z));
    h *= smooth(near, 3.4, 7.5);
    const b = Math.abs(x - river(z)), w = broad(z);
    return h * smooth(b, w, w * 6) - 0.00236 * Math.max(0, y) ** 2;
  };
  /** land that's farmed: not the river, and not one of the 4 places */
  const farmed = (x: number, z: number) => smooth(Math.abs(x - river(z)), 1.1, 2) * smooth(off(M, x, z + 1.5), 5.6, 7) * smooth(off(O, x, z + 2.5), 6, 7.2) * smooth(off(wood, x, z), 5.6, 6.8) * smooth(off(W, x, z), 4.2, 5.4) * smooth(off(H, x, z), 4.2, 5.4) * (1 - smooth(onHill(x, z), 0.12, 0.3));

  // ---- the ground, painted. More of the picture goes to what's in the middle and near ----
  const S = 2048, canvas = document.createElement('canvas');
  canvas.width = canvas.height = S;
  const g = canvas.getContext('2d')!;
  const uOf = (x: number) => { const a = Math.min(1, Math.abs(x) / WIDE); return 0.5 + 0.5 * Math.sign(x) * a * (1.7 - 0.7 * a); };
  const vOf = (z: number) => { const t = Math.min(1, Math.max(0, (FRONT - z) / DEEP)); return t * (1.8 - 0.8 * t); };
  const px = (x: number, z: number): [number, number] => [uOf(x) * S, vOf(z) * S];
  const dab = (x: number, z: number, r: number, c: string, a: number, soft = 0) => {
    const [u, v] = px(x, z), ru = Math.abs(px(x + r, z)[0] - u), rv = Math.abs(px(x, z - r)[1] - v);
    if (ru < 0.5 || rv < 0.5) return;
    g.save();
    g.translate(u, v);
    g.scale(ru, rv);
    const f = g.createRadialGradient(0, 0, soft, 0, 0, 1), n = parseInt(c.slice(1), 16), rgb = `${n >> 16},${(n >> 8) & 255},${n & 255}`;
    f.addColorStop(0, `rgba(${rgb},${a})`);
    f.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = f;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  };
  const trace = (P: P2[], shut = false) => { g.beginPath(); P.forEach(([x, z], i) => { const [u, v] = px(x, z); if (i) g.lineTo(u, v); else g.moveTo(u, v); }); if (shut) g.closePath(); };
  const any = <T,>(l: readonly T[]) => l[Math.floor(rnd() * l.length)];
  g.fillStyle = '#8a9f58';
  g.fillRect(0, 0, S, S);
  for (let k = 0; k < 900; k++) dab((rnd() * 2 - 1) * WIDE, FRONT - rnd() ** 1.5 * DEEP, 2 + rnd() * 5, any(['#7c9646', '#a3b35c', '#b2b763', '#86a04b']), 0.3);
  // the fields: uneven shapes, each cut from the lines halfway to its neighbours
  const SIZE = 7, seeds: P2[] = [];
  for (let j = 0; j < Math.ceil(DEEP / SIZE / 0.8) + 1; j++) for (let i = -Math.ceil(WIDE / SIZE); i <= Math.ceil(WIDE / SIZE); i++) seeds.push([(i + (j % 2) * 0.5) * SIZE + (rnd() - 0.5) * 4.6, FRONT - j * SIZE * 0.8 + (rnd() - 0.5) * 3.6]);
  const wob = ([x, z]: P2): P2 => [x + 1.6 * (fbm(x * 0.22, z * 0.22, 2) - 0.5), z + 1.6 * (fbm(x * 0.22 + 50, z * 0.22, 2) - 0.5)];
  const edges: [P2, P2][] = [];
  seeds.forEach((s, i) => {
    let poly: { p: P2; by: number }[] = [[-9, -9], [9, -9], [9, 9], [-9, 9]].map(([a, b]) => ({ p: [s[0] + a, s[1] + b] as P2, by: -1 }));
    seeds.forEach((t, k) => {
      if (k === i || Math.abs(t[0] - s[0]) > 16 || Math.abs(t[1] - s[1]) > 16) return;
      const nx = t[0] - s[0], nz = t[1] - s[1], c = (t[0] ** 2 + t[1] ** 2 - s[0] ** 2 - s[1] ** 2) / 2, side = (p: P2) => p[0] * nx + p[1] * nz - c, out: typeof poly = [];
      poly.forEach((a, n) => {
        const b = poly[(n + 1) % poly.length], da = side(a.p), db = side(b.p), cut = (): P2 => { const q = da / (da - db); return [a.p[0] + (b.p[0] - a.p[0]) * q, a.p[1] + (b.p[1] - a.p[1]) * q]; };
        if (da <= 0) { out.push(a); if (db > 0) out.push({ p: cut(), by: k }); } else if (db <= 0) out.push({ p: cut(), by: a.by });
      });
      poly = out;
    });
    if (poly.length < 3) return;
    const ring: P2[] = [];
    poly.forEach((a, n) => {
      const b = poly[(n + 1) % poly.length].p;
      for (let k = 0; k < 5; k++) ring.push(wob([a.p[0] + ((b[0] - a.p[0]) * k) / 5, a.p[1] + ((b[1] - a.p[1]) * k) / 5]));
      if (a.by > i) edges.push([a.p, b]);
    });
    if (farmed(s[0], s[1]) < 0.3) return;
    const crop = rnd(), kind = any(crop < 0.6 ? ['#8a9f58', '#99ab64', '#7b9250', '#a3ad69', '#8fa25c'] : crop < 0.88 ? ['#c4b272', '#cdbb7e', '#b9aa6a'] : ['#a98d60', '#b0946a']);
    trace(ring, true);
    g.save();
    g.globalAlpha = 0.8;
    g.fillStyle = kind;
    g.fill();
    g.clip();
    // rows, all the one way
    g.globalAlpha = crop < 0.6 ? 0.07 : 0.16;
    g.strokeStyle = '#5a4a20';
    g.lineWidth = 2;
    const a = rnd() * 3.14, c = Math.cos(a), e = Math.sin(a);
    for (let k = -9; k < 9; k += 0.42) { trace([[s[0] + c * k - e * 9, s[1] + e * k + c * 9], [s[0] + c * k + e * 9, s[1] + e * k - c * 9]]); g.stroke(); }
    g.restore();
    for (let k = 0; k < 5; k++) dab(s[0] + (rnd() - 0.5) * 6, s[1] + (rnd() - 0.5) * 6, 1 + rnd() * 2, any(['#fff3c0', '#5f7a35']), 0.1);
  });
  // each place's own ground
  for (let k = 0; k < 90; k++) { const a = rnd() * 6.283, r = 6 * Math.sqrt(rnd()); dab(M[0] + Math.cos(a) * r, M[1] - 1.5 + Math.sin(a) * r, 1.4 + rnd() * 1.6, any(['#89a259', '#98ad66', '#7d974f', '#a8b472']), 0.42); }
  for (let k = 0; k < 80; k++) { const a = rnd() * 6.283, r = 6.4 * Math.sqrt(rnd()); dab(O[0] + Math.cos(a) * r, O[1] - 2.5 + Math.sin(a) * r, 1.4 + rnd() * 1.6, any(['#8fa85d', '#9fb36b', '#839c54']), 0.42); }
  for (let k = 0; k < 110; k++) { const a = rnd() * 6.283, r = 6.6 * Math.sqrt(rnd()); dab(wood[0] + Math.cos(a) * r, wood[1] + Math.sin(a) * r * 0.85, 1.5 + rnd() * 1.4, any(['#4f6635', '#5b713a', '#465c30']), 0.42); }
  for (let k = 0; k < 40; k++) { const a = rnd() * 6.283, r = 4 * Math.sqrt(rnd()); dab(W[0] + Math.cos(a) * r, W[1] + Math.sin(a) * r, 1.2 + rnd() * 1.4, any(['#86a04c', '#9aae58']), 0.4); }
  for (let k = 0; k < 900; k++) {
    const x = hill[0] + (rnd() - 0.5) * 22, z = hill[1] + (rnd() - 0.5) * 17 + 1, q = onHill(x, z) + (fbm(x * 0.5, z * 0.5) - 0.5) * 0.3;
    if (q < 0.13) continue;
    dab(x, z, 0.35 + rnd() * 0.95, any(['#8b7f4b', '#8f5f8c', '#9c6b99', '#a87aa6', '#7d5680', '#93864f', '#b58ab0']), 0.5);
    if (rnd() < 0.06) dab(x, z, 0.4, '#d9b43c', 0.6);
  }
  for (let k = 0; k < 50; k++) { const a = rnd() * 6.283, r = 4 * Math.sqrt(rnd()); dab(H[0] + Math.cos(a) * r, H[1] + Math.sin(a) * r, 0.9 + rnd() * 1.4, any(['#9a9c54', '#a8a45c', '#8f8d50', '#9c7a92']), 0.36); }
  // patches of flowers, only what each place is known for
  const blooms: { x: number; z: number; r: number; c: string }[] = [];
  const patch = (p: P2, x: number, z: number, r: number, c: string) => { for (let k = 0; k < 12; k++) dab(p[0] + x + (rnd() - 0.5) * r * 1.4, p[1] + z + (rnd() - 0.5) * r, r * (0.4 + rnd() * 0.3), c, 0.35); blooms.push({ x: p[0] + x, z: p[1] + z, r, c }); };
  patch(M, 3.6, -1.6, 0.9, '#d6452f'); patch(M, -3.9, 0.6, 1, '#8460b8'); patch(M, 1.2, -3.5, 0.9, '#e08bac'); patch(M, -2.4, 3.3, 0.8, '#ddd5bf');
  patch(W, -3.8, -1.6, 0.9, '#c8569a'); patch(W, 3.9, -1.4, 0.9, '#dd9cba'); patch(W, -2.6, 3, 0.8, '#7868c2');
  patch(H, 3.7, -1.2, 0.8, '#d9b43c'); patch(O, -3.9, 0.8, 0.8, '#ddd5bf');
  // lanes, and the river's banks
  const curve = (P: P2[]) => new THREE.CatmullRomCurve3(P.map(([x, z]) => new THREE.Vector3(x, 0, z))).getPoints(60).map((v): P2 => [v.x, v.z]);
  const BR = -14.6, bx = river(BR);
  const lanes = [
    curve([[M[0] + 0.6, M[1] - 3.4], [M[0] + 0.4, M[1] - 7.5], [H[0] + 2.2, H[1] + 8], [H[0] + 1.4, H[1] + 2.6]]),
    curve([[M[0] + 0.6, M[1] - 3.4], [Math.min(bx - 3, M[0] + 4.5), BR + 1.8], [bx, BR], [bx + 2.4, BR - 0.6], [W[0] - 2, W[1] + 2.6]]),
    curve([[bx + 2.4, BR - 0.6], [O[0] - 3.4, O[1] - 6], [O[0] - 2.6, O[1] - 1.5]]),
  ];
  for (const [w, c, a] of [[0.34, '#8f8f55', 0.35], [0.2, '#dccba0', 0.95]] as const) for (const l of lanes) { g.save(); g.globalAlpha = a; g.strokeStyle = c; g.lineCap = g.lineJoin = 'round'; for (let k = 1; k < l.length; k++) { const [u] = px(l[k][0], l[k][1]); g.lineWidth = Math.max(1, Math.abs(px(l[k][0] + w, l[k][1])[0] - u) * 1.5); trace([l[k - 1], l[k]]); g.stroke(); } g.restore(); }
  const onLane = (x: number, z: number, r = 0.55) => lanes.some((l) => l.some((p) => Math.abs(p[0] - x) < r && Math.abs(p[1] - z) < r));
  for (let z = FRONT; z > FRONT - DEEP; z -= 0.25) { const w = broad(z), x = river(z); for (const s of [-1, 1]) dab(x + s * w * 1.15, z, w * 0.75, '#bcae78', 0.28); }

  // ---- what stands on it ----
  const home: P2 = [M[0] - (d.wide ? 3.3 : 2.2), M[1] - 5.8], shed: P2 = [M[0] + (d.wide ? 5 : 4.1), M[1] - 4], mill: P2 = [M[0] + (d.wide ? 5 : 2.6), M[1] - 9], my = height(mill[0], mill[1]);
  type Stand = { x: number; z: number; s: number; c: string };
  const oaks: Stand[] = [], limes: Stand[] = [], apples: Stand[] = [], far: Stand[] = [], hedge: Stand[] = [], heads: Stand[] = [];
  const taken = new Map<string, P2[]>();
  const room = (x: number, z: number, r: number) => {
    const i = Math.floor(x / 2), j = Math.floor(z / 2);
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const p of taken.get(`${i + a} ${j + b}`) ?? []) if (Math.hypot(p[0] - x, p[1] - z) < r) return false;
    const k = `${i} ${j}`;
    taken.set(k, [...(taken.get(k) ?? []), [x, z]]);
    return true;
  };
  const GREENS = ['#8faa58', '#7f9a50', '#9caf60', '#76924c', '#a5a85c'];
  const shade = (x: number, z: number, s: number) => dab(x + SUN_FALL[0] * s * 1.1, z + SUN_FALL[1] * s * 1.1, s * 1.15, '#2c4022', 0.42, 0.35);
  const tree = (x: number, z: number, s: number) => {
    s *= 1.4;
    shade(x, z, s);
    // the good ones only where the view goes down to
    const close = at.some((p) => off(p, x, z) < 8.6) && oaks.length + limes.length < (d.light ? 46 : 90);
    if (close) (rnd() < 0.6 ? oaks : limes).push({ x, z, s: s * 0.62, c: '#ffffff' }); else far.push({ x, z, s, c: any(GREENS) });
  };
  const kept = (x: number, z: number) => at.some((p) => ((x - p[0]) / 4.1) ** 2 + ((z - p[1] - 1.2) / 4.6) ** 2 < 1) || onLane(x, z) || off(mill, x, z) < 2.4 || off(home, x, z) < 2.6 || off(shed, x, z) < 2.7;
  for (let k = 0; k < 900; k++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()), x = wood[0] + Math.cos(a) * r * 6.2, z = wood[1] + Math.sin(a) * r * 5; if (!kept(x, z) && Math.abs(x - river(z)) > 1 && room(x, z, 1.2)) tree(x, z, 0.72 + rnd() * 0.3); }
  for (const [x, z, s] of [[-5.4, -2.6, 0.95], [-5.2, 3.6, 0.8], [5.2, -3.6, 0.9], [0.4, -6.4, 0.85], [-1.2, -6, 0.7], [4.9, 2.6, 0.75]]) if (Math.min(off(mill, M[0] + x, M[1] + z), off(home, M[0] + x, M[1] + z), off(shed, M[0] + x, M[1] + z)) > 2.2 && Math.abs(M[0] + x - river(M[1] + z)) > 1.2 && room(M[0] + x, M[1] + z, 0.8)) tree(M[0] + x, M[1] + z, s);
  // the orchard, in rows
  for (let r = 0; r < (d.wide ? 4 : 2); r++) for (let c = 0; c < 6; c++) { const x = O[0] - 4 + c * 1.7 + (rnd() - 0.5) * 0.2, z = O[1] - 3.9 - r * 1.55; if (Math.abs(x - river(z)) < 1.1 || onLane(x, z)) continue; room(x, z, 0.1); shade(x, z, 0.75); apples.push({ x, z, s: 0.62, c: any(['#ffffff', '#f6e4ea', '#fff3f5']) }); }
  // hedges round the fields, and a tree in them here and there
  for (const [a, b] of edges) {
    const n = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 0.5);
    for (let k = 0; k < n; k++) {
      const [x, z] = wob([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
      if (z < -56 || Math.abs(x) > WIDE * 0.9 || farmed(x, z) < 0.5 || kept(x, z) || rnd() < 0.12) continue;
      if (z < -30 && k % 2) continue;
      if (rnd() < 0.07) { if (room(x, z, 0.8)) tree(x, z, 0.55 + rnd() * 0.3); continue; }
      const s = 0.3 + rnd() * 0.12;
      dab(x + 0.2, z - 0.14, 0.42, '#3a4c26', 0.34, 0.2);
      hedge.push({ x, z, s, c: any(GREENS) });
    }
  }
  // copses, more of them further off
  for (let k = 0; k < (d.light ? 6500 : 9000); k++) {
    const z = FRONT - 4 - rnd() ** 1.25 * 88, x = (rnd() * 2 - 1) * WIDE * 0.95, deep = smooth(-z, 34, 60);
    if (fbm(x * 0.13 + 40, z * 0.13, 2) < 0.66 - deep * 0.12 || farmed(x, z) < 0.9 || kept(x, z) || off(M, x, z) < 8.5 || !room(x, z, 1.25 + deep * 0.9)) continue;
    tree(x, z, (0.65 + rnd() * 0.35) * (1 + deep * 0.6));
  }
  for (const b of blooms) for (let k = 0; k < 130; k++) { const a = rnd() * 6.283, r = b.r * 1.1 * Math.sqrt(rnd()); heads.push({ x: b.x + Math.cos(a) * r, z: b.z + Math.sin(a) * r * 0.8, s: 0.045 + rnd() * 0.04, c: b.c }); }

  // grass to stand in, where the view comes down close
  const blades: Stand[] = [];
  at.forEach((p, i) => { for (let k = 0; k < (d.light ? 260 : 420); k++) { const a = rnd() * 6.283, r = 6.4 * Math.sqrt(rnd()), x = p[0] + Math.cos(a) * r, z = p[1] + Math.sin(a) * r; if (Math.hypot(x - p[0], z - p[1]) < 0.95 || Math.abs(x - river(z)) < 1 || onLane(x, z, 0.3)) continue; blades.push({ x, z, s: 0.12 + rnd() * 0.14, c: any(i === 1 ? ['#a59a58', '#8f8a50', '#a77d9c'] : ['#8fae52', '#a3b95e', '#7d9c48', '#b0bb66']) }); } });

  // ---- buildings: boxes and wedges, each with its colour ----
  const parts: THREE.BufferGeometry[] = [], col = new THREE.Color();
  const paint = (p: THREE.BufferGeometry, c: string) => { const q = p.index ? p.toNonIndexed() : p; q.deleteAttribute('uv'); q.computeVertexNormals(); col.set(c); q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 3).map((_, i) => [col.r, col.g, col.b][i % 3]), 3)); return q; };
  const roofGeo = (w: number, h: number, l: number) => { const s = new THREE.Shape([new THREE.Vector2(-l / 2, 0), new THREE.Vector2(l / 2, 0), new THREE.Vector2(0, h)]), e = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); e.translate(0, 0, -w / 2); e.rotateY(Math.PI / 2); return e; };
  const house = (x: number, z: number, s: number, turn: number, roof: string) => {
    const y = height(x, z) - 0.05, put = (p: THREE.BufferGeometry, c: string, a: number, b: number, e: number) => { p.translate(a, b, e); p.scale(s, s, s); p.rotateY(turn); p.translate(x, y, z); parts.push(paint(p, c)); };
    put(new THREE.BoxGeometry(1.4, 0.7, 0.8), '#efe5cd', 0, 0.35, 0);
    put(roofGeo(1.56, 0.56, 1.02), roof, 0, 0.66, 0);
    put(new THREE.BoxGeometry(0.16, 0.5, 0.16), roof, 0.45, 1.12, 0);
    for (const a of [-0.42, 0.42]) put(new THREE.BoxGeometry(0.2, 0.2, 0.03), '#4d5a5c', a, 0.42, 0.405);
    put(new THREE.BoxGeometry(0.2, 0.4, 0.03), '#5d7f86', 0, 0.2, 0.405);
    dab(x + 0.6 * s, z - 0.5 * s, 1.1 * s, '#2c4022', 0.4, 0.4);
  };
  house(home[0], home[1], 2.3, d.wide ? 0.15 : 0.3, '#a9573e');
  // the keeper's shed, by the first hive: planks and a tin roof, a light on, spare boxes outside
  {
    const [x, z] = shed, y = height(x, z) - 0.05, turn = -0.28, put = (p: THREE.BufferGeometry, c: string, a: number, b: number, e: number) => { p.translate(a, b, e); p.scale(1.3, 1.3, 1.3); p.rotateY(turn); p.translate(x, y, z); parts.push(paint(p, c)); };
    for (let k = 0; k < 9; k++) put(new THREE.BoxGeometry(0.235, 1.3, 1.5), k % 2 ? '#6d5138' : '#7a5c40', -0.96 + k * 0.24, 0.65, 0);
    put(roofGeo(2.4, 0.62, 1.86), '#7f8b8b', 0, 1.27, 0);
    put(new THREE.BoxGeometry(0.5, 0.98, 0.05), '#4c6f63', -0.5, 0.5, 0.76);
    put(new THREE.BoxGeometry(0.76, 0.56, 0.04), '#e9dfc6', 0.42, 0.78, 0.76);
    put(new THREE.BoxGeometry(0.62, 0.42, 0.05), '#ffd27a', 0.42, 0.78, 0.77);
    put(new THREE.BoxGeometry(0.04, 0.42, 0.07), '#e9dfc6', 0.42, 0.78, 0.78);
    put(new THREE.BoxGeometry(0.42, 0.3, 0.5), '#8fb0a8', 1.5, 0.15, 0.3);
    put(new THREE.BoxGeometry(0.42, 0.3, 0.5), '#d2ab5c', 1.47, 0.46, 0.3);
    put(new THREE.BoxGeometry(0.42, 0.3, 0.5), '#a8584a', 1.52, 0.15, -0.28);
    dab(x + 1.5, z - 1, 2.5, '#2c4022', 0.42, 0.4);
  }
  const vil: P2 = d.wide ? [bx + 5.4, BR + 0.6] : [bx + 2.9, BR - 0.4];
  (d.wide ? [[-2.4, 0.9], [0, -1.8], [2.5, 0], [0.3, 1.7], [4.4, -2]] : [[-0.4, 1.9], [0.4, -2], [2.4, 0.4]]).forEach(([a, b], i) => { if (!onLane(vil[0] + a, vil[1] + b, 0.8)) house(vil[0] + a, vil[1] + b, d.wide ? 1.5 : 1.25, (rnd() - 0.5) * 1.4, i % 2 ? '#7d8285' : '#a9614a'); });
  { const t = new THREE.CylinderGeometry(0.5, 0.85, 3.2, 12); t.translate(mill[0], my + 1.5, mill[1]); parts.push(paint(t, '#efe6d2')); const c = new THREE.ConeGeometry(0.62, 0.7, 12); c.translate(mill[0], my + 3.44, mill[1]); parts.push(paint(c, '#6b4a34')); dab(mill[0] + 1.7, mill[1] - 1.1, 1.8, '#2c4022', 0.4, 0.3); }
  // the bridge
  { const y = height(bx, BR); for (const s of [-0.24, 0.24]) { const b = new THREE.BoxGeometry(broad(BR) * 3.2, 0.16, 0.07); b.translate(bx, y + 0.2, BR + s); parts.push(paint(b, '#b9ab8d')); } const b = new THREE.BoxGeometry(broad(BR) * 3.2, 0.06, 0.46); b.translate(bx, y + 0.1, BR); parts.push(paint(b, '#cdbd98')); }
  const plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  group.add(new THREE.Mesh(mergeGeometries(parts)!, plain));
  const sails = new THREE.Mesh(mergeGeometries([0, 1, 2, 3].map((i) => { const b = new THREE.BoxGeometry(0.34, 1.9, 0.05); b.translate(0.14, 1.15, 0); b.rotateZ((i * Math.PI) / 2); return paint(b, '#f3ecdc'); }))!, plain);
  sails.position.set(mill[0], my + 3, mill[1] + 0.72);
  group.add(sails);

  const ground = new THREE.CanvasTexture(canvas);
  ground.colorSpace = THREE.SRGBColorSpace;
  ground.anisotropy = 8;
  ground.flipY = false;
  const nx = d.light ? 90 : 130, nz = d.light ? 130 : 170, pos = new Float32Array((nx + 1) * (nz + 1) * 3), uv = new Float32Array((nx + 1) * (nz + 1) * 2), idx: number[] = [];
  // the same stretch the picture has, undone: closer together where there's more to see
  const back = (k: number, a: number, b: number) => (a - Math.sqrt(a * a - 4 * b * k)) / (2 * b);
  for (let j = 0, n = 0; j <= nz; j++) for (let i = 0; i <= nx; i++, n++) {
    const u = i / nx, s = u * 2 - 1, x = Math.sign(s) * back(Math.abs(s), 1.7, 0.7) * WIDE, z = FRONT - back(j / nz, 1.8, 0.8) * DEEP;
    // the edges are pulled out a long way, so there's always ground under the view
    pos.set([i === 0 || i === nx ? x * 2.2 : x, height(x, z), j ? z : z + 45], n * 3);
    uv.set([u, j / nz], n * 2);
    if (i < nx && j < nz) { const a = n, b = n + 1, c = n + nx + 1, e = c + 1; idx.push(a, b, c, b, e, c); }
  }
  const landGeo = new THREE.BufferGeometry();
  landGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  landGeo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  landGeo.setIndex(idx);
  landGeo.computeVertexNormals();
  const land = new THREE.Mesh(landGeo, new THREE.MeshStandardMaterial({ map: ground, roughness: 1, envMapIntensity: 0.6 }));
  group.add(land);
  // the river, and the pond
  const wat = new THREE.MeshStandardMaterial({ color: '#4d8fa3', roughness: 0.22, metalness: 0.1 }), rp: number[] = [], ri: number[] = [];
  for (let z = FRONT, k = 0; z > -70; z -= 0.6, k++) { const x = river(z), w = broad(z), y = height(x, z) + 0.05; rp.push(x - w, y, z, x + w, y, z); if (k) { const a = k * 2 - 2; ri.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3));
  rg.setIndex(ri);
  rg.computeVertexNormals();
  group.add(new THREE.Mesh(rg, wat));
  const pond = new THREE.CircleGeometry(1, 28);
  pond.rotateX(-Math.PI / 2);
  pond.scale(1.15, 1, 0.7);
  pond.translate(M[0] - 3.9, height(M[0] - 3.9, M[1] - 1.7) + 0.05, M[1] - 1.7);
  group.add(new THREE.Mesh(pond, wat));

  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const many = (geo: THREE.BufferGeometry, mat: THREE.Material, l: Stand[]) => {
    if (!l.length) return;
    const m = new THREE.InstancedMesh(geo, mat, l.length);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(l.length * 3), 3);
    l.forEach((t, i) => { m.setMatrixAt(i, m4.compose(v3.set(t.x, height(t.x, t.z) - 0.03, t.z), q4.setFromAxisAngle(UP, rnd() * 6.283), s3.set(t.s, t.s * (0.92 + rnd() * 0.2), t.s))); m.setColorAt(i, col.set(t.c)); });
    m.frustumCulled = false;
    group.add(m);
  };
  const leaf = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, envMapIntensity: 0.5 });
  const treeGeo = clump(rnd, 5, 1, true), bushGeo = clump(rnd, 3, d.light ? 0 : 1, false), headGeo = new THREE.IcosahedronGeometry(1, 0);
  headGeo.translate(0, 2.6, 0);
  many(treeGeo, d.leafMat, far);
  many(bushGeo, leaf, hedge);
  many(d.oak, d.leafMat, oaks);
  many(d.lime, d.leafMat, limes);
  many(d.apple, d.leafMat, apples);
  const headMat = new THREE.MeshStandardMaterial({ roughness: 0.8 });
  many(headGeo, headMat, heads);
  // a tuft: 7 thin blades leaning out, paler at the tip
  const tuft = new THREE.BufferGeometry(), bp: number[] = [], bc: number[] = [], bn: number[] = [];
  for (let k = 0; k < 7; k++) { const a = k * 0.9 + rnd() * 0.5, r = 0.12 + rnd() * 0.25, h = 0.7 + rnd() * 0.5, cx = Math.cos(a), cz = Math.sin(a); bp.push(cx * r - cz * 0.07, 0, cz * r + cx * 0.07, cx * r + cz * 0.07, 0, cz * r - cx * 0.07, cx * (r + 0.4), h, cz * (r + 0.4)); bc.push(0.55, 0.55, 0.55, 0.55, 0.55, 0.55, 1.1, 1.1, 1.1); for (let i = 0; i < 3; i++) bn.push(0, 1, 0); }
  { const n = bp.length; for (let i = 0; i < n; i += 9) { bp.push(...bp.slice(i + 3, i + 6), ...bp.slice(i, i + 3), ...bp.slice(i + 6, i + 9)); bc.push(...bc.slice(i, i + 9)); bn.push(0, 1, 0, 0, 1, 0, 0, 1, 0); } }
  tuft.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3));
  tuft.setAttribute('color', new THREE.Float32BufferAttribute(bc, 3));
  tuft.setAttribute('normal', new THREE.Float32BufferAttribute(bn, 3));
  many(tuft, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: 0.4 }), blades);

  // ---- cloud: soft puffs that always face you, lit on top. The first 4 lots are over the 4 places ----
  const puffs: { x: number; y: number; z: number; r: number; who: number; k: number }[] = [];
  const cloud = (x: number, y: number, z: number, r: number, n: number, who: number) => { for (let i = 0; i < n; i++) { const a = rnd() * 6.283, q = Math.sqrt(rnd()); puffs.push({ x: x + Math.cos(a) * q * r, y: y + (1 - q) * r * 0.32 * rnd(), z: z + Math.sin(a) * q * r * 0.6, r: r * (0.62 - q * 0.26) * (0.8 + rnd() * 0.4), who, k: rnd() }); } };
  at.forEach((p, i) => cloud(p[0], 1.7, p[1] - 1.4, 4.3, 30, i));
  for (const [x, y, z, r] of d.wide ? [[-34, 9, -44, 5], [-8, 11, -58, 5.5], [20, 10, -50, 6], [40, 8, -38, 4.5]] : [[-13, 9, -44, 4], [2, 11, -58, 4.5], [14, 9, -48, 4.4]]) cloud(x, y, z, r, 16, 4);
  puffs.sort((a, b) => a.z - b.z); // back to front, which is how it's always seen
  const cg = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(2, 2);
  cg.index = quad.index;
  cg.setAttribute('position', quad.attributes.position);
  cg.setAttribute('puff', new THREE.InstancedBufferAttribute(Float32Array.from(puffs.flatMap((p) => [p.x, p.y + (p.who < 4 ? height(p.x, p.z) : 0), p.z, p.r])), 4));
  cg.setAttribute('whose', new THREE.InstancedBufferAttribute(Float32Array.from(puffs.flatMap((p) => [p.who, p.k])), 2));
  cg.instanceCount = puffs.length;
  const gone = [1, 1, 1, 1, 0], sky = { uGone: { value: gone }, uT: { value: 0 }, uHaze: { value: HAZE }, uFar: { value: new THREE.Vector2(50, 120) }, uSky: { value: 1 } };
  const clouds = new THREE.Mesh(cg, new THREE.ShaderMaterial({
    uniforms: sky, transparent: true, depthWrite: false,
    vertexShader: `attribute vec4 puff; attribute vec2 whose; uniform float uGone[5]; uniform float uT; uniform float uSky; varying vec2 vAt; varying float vA; varying float vD; varying float vK;
      void main() {
        float g = uGone[int(whose.x + 0.5)];
        vec3 c = puff.xyz + vec3(sin(uT * 0.13 + whose.y * 6.3) * 0.18, g * (3.0 + whose.y * 3.0) + sin(uT * 0.21 + whose.y * 9.0) * 0.08, 0.0);
        c.x += g * (whose.y - 0.5) * 7.0;
        if (whose.x > 3.5) c.x += sin(uT * 0.02) * 4.0;
        vec4 m = modelViewMatrix * vec4(c, 1.0);
        m.xy += position.xy * puff.w * (1.0 + g * 0.5);
        vAt = position.xy; vD = -m.z; vK = whose.y;
        vA = (1.0 - g) * (whose.x > 3.5 ? uSky : 1.0);
        gl_Position = vA < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * m;
      }`,
    fragmentShader: `uniform vec3 uHaze; uniform vec2 uFar; varying vec2 vAt; varying float vA; varying float vD; varying float vK;
      void main() {
        float r = length(vAt), a = atan(vAt.y, vAt.x);
        float edge = 0.86 + 0.07 * sin(a * 5.0 + vK * 40.0) + 0.05 * sin(a * 9.0 + vK * 70.0);
        float s = 1.0 - smoothstep(edge * 0.35, edge, r);
        vec3 c = mix(vec3(0.60, 0.64, 0.72), vec3(1.0, 0.97, 0.91), smoothstep(-0.75, 0.45, vAt.y - vAt.x * 0.25));
        c = mix(c, uHaze, 0.8 * smoothstep(uFar.x, uFar.y, vD));
        gl_FragColor = vec4(c, s * 0.62 * vA);
      }`,
  }));
  clouds.frustumCulled = false;
  clouds.renderOrder = 2;
  group.add(clouds);

  const goal = [1, 1, 1, 1];
  let first = true;
  return {
    group, at, shed, height, land, haze: sky.uFar,
    /** which places are out in the open. One that's new since last time comes out from under its cloud as you watch */
    known(k: Set<number>, still: boolean) { for (let i = 0; i < 4; i++) { goal[i] = k.has(i) ? 1 : 0; if (first || still || !goal[i]) gone[i] = goal[i]; } first = false; },
    update(dt: number, t: number, _camera?: THREE.Camera) { for (let i = 0; i < 4; i++) if (gone[i] !== goal[i]) gone[i] = Math.min(1, gone[i] + dt / 3.5); sky.uT.value = t; sails.rotation.z = -t * 0.5; },
    dispose() {
      for (const x of [landGeo, rg, pond, cg, quad, treeGeo, bushGeo, headGeo, tuft, sails.geometry, (group.children[0] as THREE.Mesh).geometry]) x.dispose();
      for (const x of [ground, land.material, wat, leaf, headMat, plain, clouds.material]) (x as THREE.Material).dispose();
      group.traverse((m: THREE.Object3D) => { if (m instanceof THREE.InstancedMesh) m.dispose(); });
      group.removeFromParent();
    },
  };
}
