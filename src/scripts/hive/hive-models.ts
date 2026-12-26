// What the inside of the hive is made of: wax cells with real depth, honey,
// brood, pollen, and bees built to walk rather than fly. Everything's drawn
// many times over from one shape, so a full hive is a couple of dozen draws.
//
// The comb is the x-y plane, its rims at z = 0 and its cells going back from
// there. A cell is 1 across. A bee is about 2 cells long, nose to +x, feet at
// z = 0: the size they really are beside each other.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { rnd } from './comb';

const R = 1 / Math.sqrt(3);
export const DEEP = 1.15;
export const BEES = 128;

const paint = (g: THREE.BufferGeometry, hex: string) => {
  const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g.index ? g.toNonIndexed() : g;
};
const tube = (pts: number[][], r: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z))), 9, r, 5);
const ball = (r: number, at: number[], s: number[] = [1, 1, 1], seg = 14) => { const g = new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)); g.scale(s[0], s[1], s[2]); g.translate(at[0], at[1], at[2]); return g; };
const drawn = (w: number, h: number, draw: (x: CanvasRenderingContext2D) => void, colour = true) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  if (colour) t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

// ---- the comb ----
let SEG = 24; // sides to a cell: in 12s, so there's one at every corner
const hexR = (a: number) => (R * Math.cos(Math.PI / 6)) / Math.cos((((a % (Math.PI / 3)) + Math.PI / 3) % (Math.PI / 3)) - Math.PI / 6);
// rings from the outside in, each one: how round, how far out, how deep, how light
const ringed = (rings: [round: number, k: number, z: number, light: number][], bump = 0) => {
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  rings.forEach(([round, k, z, l], r) => {
    for (let s = 0; s < SEG; s++) {
      // corners of the hexagon point up and down
      const a = (s / SEG) * Math.PI * 2, hexed = hexR(a + Math.PI / 6), rad = (hexed + (0.5 - hexed) * round) * k;
      pos.push(Math.cos(a) * rad, Math.sin(a) * rad, z + (rnd(r * 31 + s) - 0.5) * bump);
      col.push(l, l * (0.72 + l * 0.28), l * (0.45 + l * 0.55)); // the deeper, the redder
      if (r) { const p = (r - 1) * SEG, q = r * SEG, n = (s + 1) % SEG; idx.push(p + s, p + n, q + s, p + n, q + n, q + s); }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

// wax and honey let light through: lit a little from inside, by their own colour
const glowing = <M extends THREE.MeshStandardMaterial>(m: M, k: number) => {
  m.onBeforeCompile = (sh: { fragmentShader: string }) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * ${k.toFixed(2)};`);
  };
  m.customProgramCacheKey = () => `glow-${k}`;
  return m;
};

const many = (g: THREE.BufferGeometry, m: THREE.Material, cap: number, tinted = true) => {
  const x = new THREE.InstancedMesh(g, m, cap);
  if (tinted) x.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3);
  x.count = 0;
  x.frustumCulled = false;
  return x;
};

export const CELLS = 2600;
export function combModels(small: boolean) {
  SEG = small ? 12 : 24;
  const wax = many(ringed([[0, 1, 0, 0.92], [0.12, 0.96, 0.012, 1], [0.45, 0.88, 0, 0.95], [0.62, 0.83, -0.08, 0.62], [0.55, 0.82, -0.5, 0.3], [0.4, 0.8, -DEEP, 0.12], [1, 0.01, -DEEP - 0.22, 0.07]]),
    glowing(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }), 0.09), CELLS);
  wax.receiveShadow = true;
  // honey climbs the walls a little, so its edge catches the light
  const honey = many(ringed([[0.6, 0.87, 0.05, 0.85], [0.7, 0.78, 0, 1], [0.9, 0.5, -0.03, 1], [1, 0.01, -0.035, 1]]),
    glowing(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 2 }), 0.2), CELLS);
  const cap = (domed: number) => ringed([[0.2, 0.93, -0.03, 0.75], [0.5, 0.8, 0.02 + domed * 0.4, 0.95], [0.9, 0.5, 0.03 + domed * 0.85, 1], [1, 0.22, 0.03 + domed, 0.97], [1, 0.01, 0.02 + domed, 0.93]], 0.025);
  const sealed = many(cap(0.02), glowing(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }), 0.05), CELLS);
  const brood = many(cap(0.13), glowing(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), 0.03), CELLS);
  // a grub, curled up at the bottom of its cell in a pool of jelly
  const grub = new THREE.TorusGeometry(0.2, 0.12, 10, 18, 5.2);
  grub.translate(0, 0, 0.1);
  const pool = new THREE.CircleGeometry(0.42, 16);
  const larva = many(mergeGeometries([paint(grub, '#fff6e2'), paint(pool, '#b7a88a')])!, glowing(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22 }), 0.05), CELLS);
  const grains = Array.from({ length: 26 }, (_, i) => { const r = 0.4 * Math.sqrt((i + 0.5) / 26), a = i * 2.4; return paint(ball(0.1, [Math.cos(a) * r, Math.sin(a) * r, (rnd(i) - 0.5) * 0.08], [1, 1, 0.7], 6), rnd(i + 9) < 0.5 ? '#ffffff' : '#dcc9b0'); });
  const pollen = many(mergeGeometries(grains)!, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), CELLS);
  for (const m of [honey, sealed, brood, larva, pollen]) m.receiveShadow = true;
  // where somebody's missing: a little light left on
  const lamp = drawn(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,190,90,1)'); g.addColorStop(0.35, 'rgba(255,150,50,0.4)'); g.addColorStop(1, 'rgba(255,120,30,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
  const gone = many(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({ map: lamp, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), 64);
  return { wax, honey, sealed, brood, larva, pollen, gone };
}

// ---- the bees ----
const noise = () => drawn(64, 64, (x) => { for (let i = 0; i < 4096; i++) { const v = Math.floor(rnd(i * 1.7) * 255); x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(i % 64, i >> 6, 1, 1); } }, false);
const veins = () => drawn(256, 96, (x) => {
  const g = x.createLinearGradient(0, 0, 256, 0);
  g.addColorStop(0, 'rgba(255,240,215,0.5)'); g.addColorStop(1, 'rgba(255,240,215,0.2)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 96);
  x.strokeStyle = 'rgba(60,36,14,0.85)'; x.lineWidth = 2.5;
  for (const [x0, y0, cx, cy, x1, y1] of [[256, 40, 120, 2, 6, 40], [256, 46, 150, 30, 20, 62], [256, 52, 170, 60, 60, 88], [180, 24, 160, 44, 150, 66], [120, 16, 110, 40, 100, 70], [70, 20, 62, 36, 50, 50]]) { x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo(cx, cy, x1, y1); x.stroke(); }
});

/** the abdomen's bands, waist at the top of the picture: a fringe of pale hair, then her colour, then dark */
export function bands(t: THREE.Texture, col: string, band: string, plain = false) {
  const c = t.image as HTMLCanvasElement, x = c.getContext('2d')!, n = 6, h = 256 / n;
  const hair = `#${new THREE.Color(col).lerp(new THREE.Color('#f4e2b4'), 0.6).getHexString()}`, mid = `#${new THREE.Color(col).lerp(new THREE.Color('#e39a26'), 0.45).getHexString()}`;
  for (let i = 0; i < n; i++) {
    const g = x.createLinearGradient(0, i * h, 0, (i + 1) * h);
    g.addColorStop(0, hair); g.addColorStop(0.16, mid); g.addColorStop(i > 3 && !plain ? 0.2 : 0.46, mid); g.addColorStop(plain ? 0.8 : i > 3 ? 0.4 : 0.66, plain ? '#7a3c12' : band); g.addColorStop(1, plain ? '#3a1a08' : '#0d0805');
    x.fillStyle = g;
    x.fillRect(0, i * h, 128, h + 1);
  }
  for (let i = 0; i < 700; i++) { x.fillStyle = rnd(i) < 0.5 ? 'rgba(255,225,160,0.16)' : 'rgba(10,6,2,0.2)'; x.fillRect(rnd(i + 0.3) * 128, rnd(i + 0.6) * 256, 1, 4 + rnd(i + 0.9) * 7); }
  t.needsUpdate = true;
}

const puffed = (g: THREE.BufferGeometry, by: number) => {
  const c = g.clone(), p = c.attributes.position as THREE.BufferAttribute, n = c.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * by, p.getY(i) + n.getY(i) * by, p.getZ(i) + n.getZ(i) * by);
  return c;
};

export type BeeSet = ReturnType<typeof beeModels>;
export function beeModels(kind: 'worker' | 'queen', cap: number, shells: number) {
  const royal = kind === 'queen', long = royal ? 1.95 : 1.16;
  const skin = drawn(128, 256, () => {});
  const profile = (royal ? [0, 0.07, 0.15, 0.24, 0.3, 0.33, 0.33, 0.3, 0.24, 0.14, 0.05] : [0, 0.09, 0.2, 0.3, 0.36, 0.385, 0.38, 0.34, 0.27, 0.15, 0.05]).map((r, i) => new THREE.Vector2(r, -long + (i / 10) * long));
  const abGeo = new THREE.LatheGeometry(profile, 20);
  abGeo.rotateZ(-Math.PI / 2);
  abGeo.scale(1, 1, 0.92);
  const thGeo = ball(0.33, [0, 0, 0], [1.05, 1, 0.95], 20);
  // the two sets of legs she stands on by turns: front and back on one side, middle on the other
  const foot = (k: number, l: number) => [
    [[0.18, 0.14, -0.12], [0.42, 0.42, 0.1], [0.62, 0.62, -0.3], [0.74, 0.68, -0.4]],
    [[0, 0.18, -0.14], [0.02, 0.62, 0.12], [-0.06, 0.94, -0.32], [-0.12, 1.04, -0.4]],
    [[-0.16, 0.16, -0.14], [-0.42, 0.56, 0.14], [-0.72, 0.8, -0.28], [-0.88, 0.84, -0.4]],
  ][l].map(([x, y, z]) => [x, y * k, z]);
  const legs = (g: number) => mergeGeometries([[1, g], [-1, 1 - g]].flatMap(([k, odd]) => (odd ? [1] : [0, 2]).flatMap((l) => {
    const f = foot(k, l), out = [paint(tube(f, 0.034), royal ? '#7a4214' : '#2a180b')];
    if (l === 2) { const s = ball(0.075, [0, 0, 0], [2.2, 0.55, 1.1], 8); s.rotateY(0.9); s.rotateZ(-0.7 * k); s.translate(-0.57, 0.69 * k, -0.06); out.push(paint(s, '#24140a')); }
    return out;
  })))!;
  const head = mergeGeometries([
    paint(ball(0.25, [0, 0, 0], [0.72, 1.02, 0.95]), '#20130a'), paint(ball(0.12, [0.13, 0, -0.1], [0.7, 0.8, 0.9], 10), '#3a2210'),
    ...[-1, 1].flatMap((k) => [paint(ball(0.13, [0.03, 0.18 * k, 0.03], [0.75, 0.62, 1.25]), '#0a0708'), paint(tube([[0.13, 0.06 * k, 0.1], [0.24, 0.15 * k, 0.26], [0.3, 0.18 * k, 0.28]], 0.022), '#1c1009'), paint(tube([[0.3, 0.18 * k, 0.28], [0.44, 0.22 * k, 0.16], [0.56, 0.3 * k, -0.02]], 0.026), '#1c1009')]),
    ...[[0, 0], [-0.04, 0.05], [-0.04, -0.05]].map(([x, y]) => paint(ball(0.02, [x, y, 0.235], [1, 1, 1], 6), '#000000')),
  ])!;
  // wings folded flat along her back, one over the other
  const wing = (len: number, wide: number, out: number, z: number, k: number) => {
    const s = new THREE.Shape();
    s.moveTo(0, 0); s.bezierCurveTo(-len * 0.3, wide * 0.25, -len * 0.8, wide * 0.35, -len, -wide * 0.1); s.bezierCurveTo(-len * 1.04, -wide * 0.5, -len * 0.55, -wide * 0.85, 0, -wide * 0.12);
    const g = new THREE.ShapeGeometry(s, 10), p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { uv.setXY(i, 1 + p.getX(i) / len, (p.getY(i) + wide * 0.85) / (wide * 1.2)); p.setZ(i, -((p.getX(i) / len) ** 2) * 0.1 + Math.abs(p.getY(i)) * -0.12); }
    g.rotateZ(-out);
    g.scale(1, k, 1);
    g.translate(0.04, 0.15 * k, z);
    g.computeVertexNormals();
    return g.toNonIndexed();
  };
  const wk = royal ? 0.92 : 1;
  const wings = mergeGeometries([1, -1].flatMap((k) => [wing(1.42 * wk, 0.5, 0.2, 0.42 + (k > 0 ? 0.02 : 0), k), wing(1.02 * wk, 0.42, 0.44, 0.395 + (k > 0 ? 0.02 : 0), k)]))!;
  const balls = mergeGeometries([1, -1].map((k) => paint(ball(0.13, [-0.57, 0.73 * k, -0.02], [1.35, 0.8, 1.1], 10), '#ffffff')))!;
  const mite = paint(ball(0.1, [0, 0, 0], [0.8, 1.15, 0.45], 12), '#ffffff');

  const std = (o: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshStandardMaterial({ roughness: 0.5, ...o } as THREE.MeshStandardMaterialParameters);
  const fur = noise();
  fur.wrapS = fur.wrapT = THREE.RepeatWrapping;
  fur.repeat.set(3, 1.5);
  fur.generateMipmaps = false;
  fur.minFilter = THREE.LinearFilter;
  const hair = (g: THREE.BufferGeometry, n: number, length: number, o: THREE.MeshStandardMaterialParameters) => Array.from({ length: n }, (_, i) => {
    const k = (i + 1) / n, m = many(puffed(g, length * k), std({ ...o, alphaMap: fur, alphaTest: 0.18 + k * 0.68, roughness: 1, color: new THREE.Color().setScalar(0.35 + k * 0.85) }), cap);
    return m;
  });
  const m = {
    ab: many(abGeo, std({ map: skin, roughness: 0.38 }), cap),
    abFur: hair(abGeo, royal ? 1 : Math.min(3, shells), 0.045, { map: skin }),
    th: many(thGeo, std({ color: '#1f130a', roughness: 0.8 }), cap),
    thFur: hair(thGeo, royal ? Math.ceil(shells / 2) : shells, royal ? 0.06 : 0.13, {}),
    head: many(head, std({ vertexColors: true, roughness: 0.32 }), cap),
    legsA: many(legs(0), std({ vertexColors: true, roughness: 0.42 }), cap),
    legsB: many(legs(1), std({ vertexColors: true, roughness: 0.42 }), cap),
    wings: many(wings, std({ map: veins(), color: '#e2cfae', transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false, roughness: 0.18, envMapIntensity: 1.6 }), cap),
    pollen: many(balls, std({ vertexColors: true, roughness: 0.9 }), cap),
    mite: many(mite, std({ vertexColors: true, color: '#a5361a', roughness: 0.3 }), cap),
    // the beekeeper's paint
    dot: many(ball(0.11, [0.02, 0, 0.34], [1, 1, 0.4]), std({ roughness: 0.35 }), cap),
  };
  const all = [m.ab, ...m.abFur, m.th, ...m.thFur, m.head, m.legsA, m.legsB, m.wings, m.pollen, m.mite, m.dot];
  for (const x of [m.ab, m.th, m.head, m.legsA, m.legsB, m.wings]) x.castShadow = true;
  for (const x of [m.ab, m.th, m.head]) x.receiveShadow = true;
  return { ...m, all, skin, long };
}
