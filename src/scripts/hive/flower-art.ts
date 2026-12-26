// The parts the meadow's flowers are made from: petals with a curve and a
// gradient to them, whole blooms, and eyes made of dots. Every flower in
// hive-game.ts is put together from these.
//
// Petals are darker towards the middle, with a line down each: the marks that
// show a bee where the nectar is.
import * as THREE from 'three';

type RGB = [number, number, number];
const rgb = (hex: string): RGB => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const mix = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** the same number between 0 and 1 for the same k, every time */
const nth = (k: number) => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export type Petal = {
  long: number; wide: number;
  tip: string; base: string;
  /** the line down the middle, and how strong */
  line?: string; lines?: number;
  /** how far it lifts off flat, in radians, and how much the end curls down */
  lift?: number; curl?: number;
  /** 0 round, 1 pointed */
  point?: number;
  /** how far the base's colour reaches, 0 to 1 */
  reach?: number;
  /** steps along and across */
  segs?: [number, number];
  /** how crumpled */
  crumple?: number;
};

const petal = (p: Petal, k: number) => {
  const [along, across] = p.segs ?? [4, 2];
  const lift = p.lift ?? 0.2, curl = p.curl ?? 0.5, point = p.point ?? 0, crumple = p.crumple ?? 0;
  const tip = rgb(p.tip), base = rgb(p.base), line = rgb(p.line ?? p.base), reach = p.reach ?? 0.45;
  const pos: number[] = [], cols: number[] = [], idx: number[] = [];
  for (let i = 0; i <= along; i++) {
    const s = i / along;
    // narrow at the middle of the flower, widest past half way
    const round = Math.sin(Math.PI * Math.min(1, 0.1 + s * 0.84)) ** 0.7, sharp = Math.sin(Math.PI * Math.min(1, 0.12 + s * 0.88)) * (1 - s * 0.35);
    const w = p.wide * 0.5 * (round * (1 - point) + sharp * point);
    const a = lift - curl * s; // bends over as it goes
    for (let j = 0; j <= across; j++) {
      const u = (j / across) * 2 - 1;
      const r = p.long * s * (1 - 0.1 * u * u * s);
      const y = Math.sin(a) * r + w * u * u * 0.35 + (crumple ? (nth(k * 17 + i * 5 + j) - 0.5) * crumple * s : 0);
      pos.push(Math.cos(a) * r, y, u * w);
      let c = mix(base, tip, THREE.MathUtils.smoothstep(s, reach * 0.35, reach + 0.3));
      if (Math.abs(u) < 0.2) c = mix(c, line, (p.lines ?? 0.3) * (1 - s * 0.8));
      cols.push(...c);
      if (i < along && j < across) { const v = i * (across + 1) + j; idx.push(v, v + 1, v + across + 1, v + 1, v + across + 2, v + across + 1); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

/** n petals round the middle, facing up, no two quite the same */
export const bloom = (n: number, p: Petal, turn = 0, seed = 1) => Array.from({ length: n }, (_, i) => {
  const r = nth(seed * 31 + i), g = petal({ ...p, long: p.long * (0.92 + r * 0.16), lift: (p.lift ?? 0.2) + (nth(seed * 7 + i) - 0.5) * 0.16 }, seed + i);
  g.rotateY(((i + turn) / n) * Math.PI * 2 + (r - 0.5) * 0.12);
  return g;
});

/** a domed eye, lighter on top, with darker dots round its edge */
export const eye = (r: number, light: string, dark: string, tall = 0.6) => {
  const g = new THREE.SphereGeometry(r, 9, 5, 0, Math.PI * 2, 0, Math.PI * 0.6);
  g.scale(1, tall, 1);
  g.deleteAttribute('uv');
  const p = g.attributes.position, a = rgb(light), b = rgb(dark), c: number[] = [];
  for (let i = 0; i < p.count; i++) c.push(...mix(b, a, THREE.MathUtils.clamp((p.getY(i) / (r * tall)) * 1.2 - 0.1 + (nth(i) - 0.5) * 0.5, 0, 1)));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  return g;
};

/** a bell hanging off a stem, mouth down and flared, paler inside the lip */
export const bell = (r: number, long: number, out: string, lip: string) => {
  const g = new THREE.LatheGeometry([[0.12, 0], [0.55, 0.12], [0.72, 0.4], [0.74, 0.75], [1, 0.95], [1.12, 1]].map(([x, y]) => new THREE.Vector2(x * r, -y * long)), 9);
  g.deleteAttribute('uv');
  const p = g.attributes.position, a = rgb(out), b = rgb(lip), c: number[] = [];
  for (let i = 0; i < p.count; i++) c.push(...mix(a, b, THREE.MathUtils.smoothstep(-p.getY(i) / long, 0.55, 1)));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  return g;
};

/** a long thin leaf from the foot of a stem, arching over */
export const leaf = (long: number, wide: number, turn: number, up = 1, at = 0) => {
  const g = petal({ long, wide, tip: '#7f9d45', base: '#3f5a26', line: '#9ab65e', lines: 0.4, lift: up, curl: up * 0.9, point: 1, segs: [4, 2] }, 3);
  g.rotateY(turn);
  g.translate(0, at, 0);
  return g;
};

/** tilt and move a whole bloom */
export const place = (parts: THREE.BufferGeometry[], x: number, y: number, z: number, tilt = 0, turn = 0) => {
  for (const g of parts) { if (tilt) g.rotateZ(tilt); if (turn) g.rotateY(turn); g.translate(x, y, z); }
  return parts;
};
