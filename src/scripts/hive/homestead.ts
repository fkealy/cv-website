// What makes the meadow somewhere people live: a cottage past the hedge with
// lamps in the windows, a rose arch and a bit of fence, the neighbour's
// hives, and flowers planted in drifts along the way. None of it does anything
// in the game. It has its own random numbers, so it can't change how a day goes.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { haloTex } from './evening';
import { bloom, eye, leaf } from './flower-art';
import { pathAt, seeded } from './grass';
import { surfaced, type Stuff } from './surface';

type Opts = {
  /** makes a material sway and take the cloud shadows */
  windy: <M extends THREE.Material>(mat: M, k?: number, glow?: number, soft?: boolean) => M;
  /** a soft round spot, for shadows */
  puff: THREE.Texture;
  /** lumpy leaves, for the roses and the cushions of green */
  bush: THREE.BufferGeometry;
  /** keep clear of these */
  rings: { x: number; z: number }[];
  /** and don't plant in the pond */
  wet: (x: number, z: number, by?: number) => boolean;
  light: boolean;
};

const paint = (g: THREE.BufferGeometry, hex: string) => {
  const flat = g.index ? g.toNonIndexed() : g, c = new THREE.Color(hex), n = flat.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  flat.setAttribute('color', new THREE.BufferAttribute(a, 3));
  flat.deleteAttribute('uv');
  return flat;
};
const box = (w: number, h: number, d: number, x: number, y: number, z: number, hex: string, ry = 0) => paint(new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y, z), hex);

export function createHomestead(o: Opts) {
  const group = new THREE.Group(), rnd = seeded(4242);
  const r = (a: number, b: number) => a + rnd() * (b - a);
  const solid = (parts: THREE.BufferGeometry[], stuff: Stuff = 'plain') => new THREE.Mesh(mergeGeometries(parts)!, surfaced(o.windy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 0), stuff, stuff === 'wood' ? { scale: 1.3, bump: 0.13, ao: 0.35, foot: 0.4, rim: 0.4 } : { scale: 0.4, bump: 0.5, foot: 0.8, rim: 0.3 }));

  // ---- the cottage ----
  const roof = (w: number, h: number, d: number, y: number, hex: string) => {
    const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(w * 0.08, h), new THREE.Vector2(-w * 0.08, h)]);
    return paint(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.16, bevelSegments: 3 }).translate(0, y, -d / 2), hex).rotateY(Math.PI / 2);
  };
  const cottage = new THREE.Group();
  const walls = solid([
    box(9, 3.6, 5, 0, 1.8, 0, '#efe0c4'), roof(6.6, 3.4, 9.6, 3.5, '#a9714a'),
    box(3, 3, 2, 2.2, 1.5, 2.9, '#f3e6cc'), roof(3.8, 1.8, 2.6, 2.9, '#a9714a').rotateY(Math.PI / 2).translate(2.2, 0, 2.9),
    box(0.9, 2.6, 0.9, -3, 6.6, 0, '#b98468'), box(1.1, 0.3, 1.1, -3, 7.9, 0, '#8f6350'),
    box(1.1, 2.1, 0.2, 2.2, 1.05, 3.95, '#5f8a86'),
    ...[-3.2, -1].flatMap((x) => [box(1.5, 1.5, 0.1, x, 1.9, 2.52, '#fbf3e2'), box(0.28, 1.5, 0.14, x - 0.95, 1.9, 2.52, '#5f8a86'), box(0.28, 1.5, 0.14, x + 0.95, 1.9, 2.52, '#5f8a86')]),
  ]);
  cottage.add(walls);
  // the panes, a window at a time and then the door's
  const soft = haloTex(), panes = [[-3.2], [-1], []].map((xs) => {
    const lamp = new THREE.MeshBasicMaterial({ toneMapped: true });
    cottage.add(new THREE.Mesh(mergeGeometries(xs.length ? xs.flatMap((x) => [-0.33, 0.33].flatMap((dx) => [-0.33, 0.33].map((dy) => new THREE.PlaneGeometry(0.56, 0.56).translate(x + dx, 1.9 + dy, 2.6)))) : [new THREE.PlaneGeometry(0.4, 0.4).translate(2.2, 1.6, 4.08)])!, lamp));
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: '#ff9a38', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false }));
    glow.position.set(xs[0] ?? 2.2, xs.length ? 1.9 : 1.6, xs.length ? 3 : 4.4); glow.scale.setScalar(xs.length ? 5.5 : 3);
    cottage.add(glow);
    return { lamp, glow };
  });
  const OFF = new THREE.Color('#5f6f7c'), ON = new THREE.Color('#ffc46a'), AMBER = new THREE.Color('#ff9f35').multiplyScalar(1.45), DUSK = new THREE.Color('#6d6a90'), lit = new THREE.Color();
  cottage.position.set(-9.5, 0, -57);
  cottage.rotation.y = 0.28;
  cottage.scale.setScalar(1.25);
  group.add(cottage);
  const smoke = Array.from({ length: 6 }, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: o.puff, color: '#f4ebe0', transparent: true, depthWrite: false, opacity: 0 }));
    group.add(s);
    return s;
  });

  // ---- a rose arch, and a low fence away from it on each side ----
  const D = 25, cx = pathAt(D), wood: THREE.BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    wood.push(box(0.13, 2.1, 0.13, cx + side * 1.6, 1.05, -D, '#f0e4cf'), box(0.13, 2.1, 0.13, cx + side * 1.6, 1.05, -D - 0.8, '#f0e4cf'));
    for (let i = 0; i < 15; i++) {
      const x = cx + side * (2.1 + i * 0.42), h = 0.86 + r(-0.04, 0.04), z = -D - 0.4 + Math.sin(i * 0.25) * 0.5;
      wood.push(box(0.2, h, 0.06, x, h / 2, z, i % 3 ? '#f3e9d6' : '#e9dcc4', r(-0.05, 0.05)), paint(new THREE.ConeGeometry(0.14, 0.16, 4).rotateY(Math.PI / 4).scale(1, 1, 0.4).translate(x, h + 0.07, z), '#f3e9d6'));
      if (i % 2) wood.push(box(0.95, 0.08, 0.05, x, 0.3, z - 0.05, '#e4d6bc'), box(0.95, 0.08, 0.05, x, 0.64, z - 0.05, '#e4d6bc'));
    }
  }
  for (const z of [-D, -D - 0.8]) wood.push(paint(new THREE.TorusGeometry(1.6, 0.07, 6, 18, Math.PI).translate(cx, 2.1, z), '#f0e4cf'));

  // ---- the neighbour's hives, in old paint, and a bench ----
  const hive = (x: number, z: number, hex: string, ry: number) => {
    const g = [box(0.95, 0.42, 0.95, 0, 0.5, 0, hex), box(0.88, 0.42, 0.88, 0, 0.92, 0, hex), box(0.8, 0.36, 0.8, 0, 1.31, 0, hex), box(1.05, 0.1, 1.05, 0, 1.54, 0, '#8d8a86'), box(0.5, 0.07, 0.06, 0, 0.36, 0.5, '#4a3726'), ...[-0.36, 0.36].flatMap((a) => [-0.36, 0.36].map((b) => box(0.1, 0.3, 0.1, a, 0.15, b, '#9a7a58')))];
    wood.push(...g.map((q) => q.rotateY(ry).translate(x, 0, z)));
  };
  hive(6.4, -15.6, '#a9c4bd', -0.25); hive(8, -16.8, '#f0d79a', -0.4); hive(-6.4, -18.4, '#e0b0a4', 0.3);
  group.add(solid(wood, 'wood'));

  // ---- cushions of green, and roses on the arch ----
  const LUMPS = 26, lump = new THREE.InstancedMesh(o.bush, o.windy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }), 0.1, 0, true), LUMPS);
  lump.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(LUMPS * 3), 3);
  const spots: [number, number, number][] = [[6.4, -15.6, 1.1], [8, -16.8, 1.1], [-6.4, -18.4, 1.1]];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0);
  const clear = (x: number, z: number) => Math.hypot(x, z) > 4.6 && !o.rings.some((g) => Math.hypot(g.x - x, g.z - z) < 1.25);
  for (let i = 0; i < LUMPS; i++) {
    const rose = i < 26;
    let x = 0, y = 0, z = 0, w = 0, h = 0;
    if (rose) { const a = (i / 25) * Math.PI; const foot = i % 13 === 0; x = foot ? cx + (i ? 1.65 : -1.65) : cx - Math.cos(a) * 1.65; y = foot ? 0.2 : 1.85 + Math.sin(a) * 1.55; z = -D - 0.4 + r(-0.3, 0.3); w = r(0.38, 0.6); h = w * 0.9; } else {
      for (let k = 0; k < 20; k++) { const d = r(7, 44), side = rnd() < 0.5 ? -1 : 1; z = -d; x = pathAt(d) + side * (1.3 + Math.pow(rnd(), 1.6) * 15); if (clear(x, z)) break; }
      w = r(0.5, 1.15); h = w * r(0.35, 0.6); y = -0.05;
      spots.push([x, z, w * 1.25]);
    }
    lump.setMatrixAt(i, m.compose(v.set(x, y, z), q.setFromAxisAngle(UP, r(0, 6.3)), s.set(w, h, w)));
    lump.setColorAt(i, c.set(rose ? '#d3e0a4' : ['#d9e6b0', '#c6dcae', '#eadfa6', '#b9d2b4'][i % 4]).multiplyScalar(1.55));
  }
  lump.frustumCulled = false;
  group.add(lump);

  // ---- flowers in drifts, each drift nearly all one kind ----
  const daisy = () => mergeGeometries([paint(new THREE.CylinderGeometry(0.014, 0.018, 0.9, 4).translate(0, 0.45, 0), '#6d8443'), leaf(0.34, 0.08, 0.6, 1.1), leaf(0.28, 0.07, 3.4, 1), ...bloom(8, { long: 0.2, wide: 0.15, tip: '#ffffff', base: '#f3dfd0', lift: 0.3, curl: 0.35, segs: [3, 2] }), eye(0.075, '#ffd46a', '#c98a2a')].map((g) => (g.index ? g.toNonIndexed() : g)).map((g, i) => { if (i > 2) g.translate(0, 0.9, 0); g.deleteAttribute('uv'); return g; }))!;
  const pom = () => {
    const parts = [paint(new THREE.CylinderGeometry(0.016, 0.02, 0.85, 4).translate(0, 0.42, 0), '#6d8443'), leaf(0.36, 0.09, 2, 1), leaf(0.3, 0.08, 5, 1.1)];
    for (let i = 0; i < 9; i++) { const a = i * 2.4, d = Math.sqrt(i / 9) * 0.15; parts.push(paint(new THREE.IcosahedronGeometry(0.085, 1).scale(1, 0.85, 1).translate(Math.cos(a) * d, 0.92 - d * d * 3, Math.sin(a) * d), i % 3 ? '#ffffff' : '#ecdfe0')); }
    return mergeGeometries(parts.map((g) => { const f = g.index ? g.toNonIndexed() : g; f.deleteAttribute('uv'); return f; }))!;
  };
  const N = o.light ? 520 : 760, PAL = [['#fff4e2', '#ffe9d2'], ['#f4b8bd', '#f7ccc4'], ['#f6d489', '#fbe3ad'], ['#c9b4e0', '#dccbea'], ['#f0a58f', '#f6c0a8']];
  const petalMat = o.windy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), 0.9, 0.1);
  const beds = [daisy(), pom()].map((g) => { const b = new THREE.InstancedMesh(g, petalMat, N); b.count = 0; b.frustumCulled = false; b.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); group.add(b); return b; });
  const heads: { x: number; y: number; z: number }[] = [];
  for (let made = 0, bed = 0; made < N && bed < 200; bed++) {
    const d = bed < 10 ? 4.6 + bed * 0.75 : r(7, 43), side = bed % 2 ? -1 : 1, bx = pathAt(d) + side * (bed < 10 ? 2.3 + r(0, 1.4) : 1.5 + Math.pow(rnd(), 1.8) * 13), pal = PAL[bed % PAL.length], b = beds[bed % 2], size = 14 + Math.floor(rnd() * 12);
    for (let i = 0; i < size && made < N; i++) {
      const a = r(0, 6.3), e = Math.sqrt(rnd()) * 1.25, x = bx + Math.cos(a) * e * 1.5, z = -d + Math.sin(a) * e;
      if (!clear(x, z)) continue;
      const wet = o.wet(x, z), k = r(0.62, 1.05) * (1.1 - e * 0.28) * (wet ? 0 : 1);
      b.setMatrixAt(b.count, m.compose(v.set(x, 0, z), q.setFromAxisAngle(UP, r(0, 6.3)), s.set(k, k * r(0.55, 0.85), k)));
      if (!wet) heads.push({ x, y: s.y * (bed % 2 ? 0.96 : 0.9), z });
      b.setColorAt(b.count++, c.set(pal[rnd() < 0.7 ? 0 : 1]));
      made++;
    }
  }
  for (let i = 0; i < 26; i++) { // the roses
    const a = r(0.05, 3.09), b = beds[1];
    if (b.count >= N) break;
    b.setMatrixAt(b.count, m.compose(v.set(cx - Math.cos(a) * 1.75, 1.55 + Math.sin(a) * 1.75 - 0.35, -D + 0.12 + r(-0.1, 0.15)), q.setFromAxisAngle(UP, r(0, 6.3)), s.set(1.1, 0.85, 1.1)));
    b.setColorAt(b.count++, c.set(rnd() < 0.6 ? '#ef9aa2' : '#fbd3cd'));
  }

  // ---- a soft shadow under everything that stands ----
  const shade = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: o.puff, color: '#2c3418', transparent: true, opacity: 0.26, depthWrite: false }), spots.length);
  spots.forEach(([x, z, w], i) => shade.setMatrixAt(i, m.compose(v.set(x + w * 0.25, 0.03, z + w * 0.2), q.identity(), s.set(w * 1.5, 1, w * 1.15))));
  shade.frustumCulled = false;
  group.add(shade);

  const from = new THREE.Vector3(-3 * 1.25, 8.2 * 1.25, 0).applyAxisAngle(UP, 0.28).add(cottage.position);
  return {
    group,
    /** where the top of every flower is, for sitting on */
    heads,
    /** where the arch is, to hang a lamp from */
    arch: { x: cx, y: 3.66, z: -D - 0.4 },
    /** windows are brighter as it gets darker. on: how lit the nth one is, 0 to 1. dusk: how blue it's gone out there */
    update(t: number, dark: number, on: (i: number) => number, dusk = 0) {
      // the walls go blue with the rest of it, so the windows show
      walls.material.color.set('#ffffff').lerp(DUSK, dusk);
      panes.forEach(({ lamp, glow }, i) => { const k = on(i); lamp.color.copy(OFF).lerp(lit.copy(ON).multiplyScalar(1.1 + dark * 1.6).lerp(AMBER, Math.min(1, dusk * 2)), k); glow.material.opacity = 0.7 * k * dusk; glow.visible = k * dusk > 0.01; });
      smoke.forEach((sp, i) => {
        const k = (t * 0.07 + i / smoke.length) % 1;
        sp.position.set(from.x + k * k * 5 + Math.sin(k * 7 + i) * 0.3, from.y + k * 7, from.z);
        sp.scale.setScalar(1.2 + k * 3.6);
        sp.material.opacity = Math.sin(Math.PI * Math.min(1, k * 1.05)) * 0.38;
      });
    },
  };
}
