// Each queen has a flower of her own. It comes up by the door on her first
// morning and spreads a bit further every day she reigns, in a garden in front of
// the hive. It stops short of the patches, so it's never mistaken for one. When her daughter takes over some of it stays, so a meadow that's
// been kept a long time shows who kept it.
//
// Only looks: there's no nectar in them. Where they grow is worked out from the
// queen, so they come up in the same places every morning, and it has its own
// random numbers so it can't change how a day goes.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Bed } from './family';
import { bell, bloom, eye, leaf, place, type Petal } from './flower-art';
import { seeded } from './grass';

type Opts = {
  windy: <M extends THREE.Material>(mat: M, k?: number, glow?: number, soft?: boolean) => M;
  rings: { x: number; z: number }[]; /** is this in the water? */ wet: (x: number, z: number) => boolean;
  /** fewer, for phones */
  light: boolean;
};

const stem = (h: number) => {
  const g = new THREE.CylinderGeometry(0.009, 0.013, h, 4).translate(0, h / 2, 0), c = new THREE.Color('#5d7a35'), n = g.attributes.position.count;
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3));
  return g;
};
/** three stems leaning out of one root, each with a head on */
const plant = (head: (k: number) => THREE.BufferGeometry[], heads = 3) => {
  const parts = Array.from({ length: heads }, (_, k) => {
    const h = 1 - k * 0.17, a = k * 2.2;
    return [stem(h), leaf(0.3, 0.06, a + 0.6, 1.1), ...place(head(k), 0, h, 0)].map((g) => g.rotateZ(k ? -0.3 : 0.06).rotateY(a));
  }).flat().map((g) => { const f = g.index ? g.toNonIndexed() : g; f.deleteAttribute('uv'); return f; });
  return mergeGeometries(parts)!;
};
const round = (tip: string, base: string, more: Partial<Petal> = {}): Petal => ({ long: 0.17, wide: 0.17, tip, base, lift: 0.35, curl: 0.4, segs: [2, 2], ...more });

// in the same order as FLOWERS in family.ts
const MAKE: (() => THREE.BufferGeometry)[] = [
  () => plant((k) => [...bloom(8, round('#7f98f5', '#4a52b8', { wide: 0.1, point: 0.5 }), 0, k), eye(0.05, '#8a6ad8', '#3b2a78')]), // cornflowers
  () => plant((k) => [...bloom(5, round('#f6a3c0', '#d9729c'), 0, k), eye(0.035, '#fff0f4', '#e7a0bd')]), // red campion
  () => plant((k) => [...bloom(5, round('#ffdc3a', '#e8a812', { long: 0.14, lift: 0.75, curl: 0.3 }), 0, k), eye(0.05, '#ffe98a', '#b98a14')]), // buttercups
  () => plant((k) => [0, 1].flatMap((i) => place([bell(0.075, 0.15, i ? '#a894ff' : '#9580f2', '#d9d0ff')], i ? 0.1 : -0.02, i ? -0.16 : 0.02, 0, i ? 0.5 : -0.2, k))), // harebells
  () => plant((k) => [0, 1, 2, 3].flatMap((i) => place([...bloom(5, round('#a9d4ff', '#6fa4ea', { long: 0.075, wide: 0.085, segs: [1, 2] }), 0, i + k), eye(0.018, '#fff2a0', '#f0c040')], Math.cos(i * 1.7) * 0.09 * (i ? 1 : 0), i ? -0.03 : 0.02, Math.sin(i * 1.7) * 0.09 * (i ? 1 : 0)))), // forget-me-nots
  () => plant((k) => [...bloom(9, round('#ffae3d', '#e2701c', { wide: 0.095 }), 0, k), eye(0.06, '#c9641a', '#5e2a10')]), // corn marigolds
];

/** how many plants a bed has after this many nights */
const grown = (days: number, most: number) => Math.min(most, 16 + Math.max(0, days) * 34);

export function createWildflowers(o: Opts) {
  const group = new THREE.Group();
  const MOST = o.light ? 430 : 620, OLD = o.light ? 110 : 190; // one queen's, and what's left of one before her
  const WILD = 90; // round an empty hive
  const mat = o.windy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), 0.9, 0.12, true);
  const sets: (THREE.InstancedMesh | undefined)[] = [];
  const setOf = (kind: number) => (sets[kind] ??= (() => {
    const cap = MOST + OLD * 3 + WILD * 2, m = new THREE.InstancedMesh(MAKE[kind](), mat, cap);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
    m.count = 0; m.frustumCulled = false;
    m.castShadow = m.receiveShadow = true;
    group.add(m);
    return m;
  })());

  type Plant = { set: THREE.InstancedMesh; i: number; x: number; z: number; turn: number; w: number; h: number; /** seconds until it opens, for the ones new today */ wait: number };
  let opening: Plant[] = [], clock = 0;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  const put = (p: Plant, k: number) => { p.set.setMatrixAt(p.i, m4.compose(v.set(p.x, 0, p.z), q.setFromAxisAngle(UP, p.turn), s.set(p.w * k, p.h * k, p.w * k))); p.set.instanceMatrix.needsUpdate = true; };
  const clear = (x: number, z: number) => Math.hypot(x, z) > 3.9 && !o.rings.some((r) => Math.hypot(r.x - x, r.z - z) < 1.2);

  let heads: { x: number; y: number; z: number }[] = [];
  return {
    group,
    /** where the top of every flower is, for sitting on */
    get heads() { return heads; },
    /** the beds as they stand this morning. slowly: today's new ones open while you watch */
    grow(beds: Bed[], slowly: boolean, ruins: { x: number; z: number; id: string; flower: number; days: number }[] = []) {
      for (const m of sets) if (m) m.count = 0;
      opening = []; clock = 0; heads = [];
      // hers first, then the three before her
      for (const bed of beds.slice(0, 4)) {
        const set = setOf(bed.flower), most = bed.now ? MOST : OLD;
        const n = Math.round(grown(bed.days, MOST) * (bed.now ? 1 : 0.5)), was = bed.now ? (bed.days > 0 ? grown(bed.days - 1, MOST) : 0) : n;
        let seed = 7;
        for (const c of bed.id) seed = (seed * 31 + c.charCodeAt(0)) % 2147483646;
        const rnd = seeded(seed + 1);
        for (let k = 0, made = 0; made < Math.min(n, most); k++) {
          // one drift after another, reaching further out and filling in behind, to one side and then the other
          const d = 4.4 + 5.6 * (1 - Math.exp(-k / 15)) * Math.sqrt(0.12 + 0.88 * rnd()) + rnd(), a = (k % 2 ? -1 : 1) * (0.1 + Math.pow(rnd(), 1.3) * 0.75), lie = rnd() * 0.9 - 0.2, size = 11 + Math.floor(rnd() * 6);
          const cx = Math.sin(a) * d, cz = -Math.cos(a) * d, long = 1.5 + d * 0.05;
          for (let i = 0; i < size; i++) {
            // the same draws whether it's planted or not, so the next one always lands where it did
            const t = rnd() * 6.283, e = Math.sqrt(rnd()), turn = rnd() * 6.3, big = 0.75 + rnd() * 0.45, tall = 0.42 + rnd() * 0.26, pale = 0.86 + rnd() * 0.2;
            const u = Math.cos(t) * e * long, w = Math.sin(t) * e * 0.8, x = cx + u * Math.cos(lie) - w * Math.sin(lie), z = cz + u * Math.sin(lie) + w * Math.cos(lie);
            if (made >= Math.min(n, most) || !clear(x, z)) continue;
            const p: Plant = { set, i: set.count++, x, z, turn, w: big, h: big * tall * 1.5, wait: 0 };
            if (o.wet(x, z)) p.w = p.h = 0; else heads.push({ x, y: p.h * 0.98, z });
            set.setColorAt(p.i, col.setScalar(bed.now ? pale : pale * 0.88));
            if (slowly && made >= was) { p.wait = 0.8 + (made - was) * 0.09 + (d - 4) * 0.03; opening.push(p); put(p, 0.0001); } else put(p, 1);
            made++;
          }
        }
        set.instanceColor!.needsUpdate = true;
        set.instanceMatrix.needsUpdate = true;
      }
      // and round a hive that fell, hers come up through whatever's left of it
      for (const r of ruins.slice(0, 2)) {
        const set = setOf(r.flower), n = Math.min(WILD, 34 + r.days * 6);
        let seed = 5;
        for (const c of r.id) seed = (seed * 31 + c.charCodeAt(0)) % 2147483646;
        const rnd = seeded(seed + 1);
        for (let i = 0; i < n; i++) {
          const a = rnd() * 6.283, d = 0.85 + rnd() ** 1.6 * 2.3, big = 0.8 + rnd() * 0.45;
          const p: Plant = { set, i: set.count++, x: r.x + Math.cos(a) * d, z: r.z + Math.sin(a) * d, turn: rnd() * 6.3, w: big, h: big * (0.5 + rnd() * 0.32) * 1.5, wait: 0 };
          heads.push({ x: p.x, y: p.h * 0.98, z: p.z });
          set.setColorAt(p.i, col.setScalar(0.88 + rnd() * 0.18));
          put(p, 1);
        }
        set.instanceColor!.needsUpdate = true;
      }
    },
    update(dt: number) {
      if (!opening.length) return;
      clock += dt;
      opening = opening.filter((p) => {
        const k = Math.min(1, Math.max(0, (clock - p.wait) / 1.3));
        if (!k) return true;
        put(p, Math.max(0.0001, 1 + 2.1 * (k - 1) ** 3 + 1.1 * (k - 1) ** 2)); // up, a touch too far, and back
        return k < 1;
      });
    },
    get count() { return sets.reduce((n, m) => n + (m?.count ?? 0), 0); },
  };
}
