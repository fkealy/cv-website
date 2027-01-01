// The farm past the hedge: a low hill of fields with a windmill on it, off to
// one side of the meadow. The crops say how far through the season it is, from
// ploughed on the first day to cut and baled on the last, then round again. It
// does nothing in the game, and it has its own random numbers.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { seeded } from './grass';

type Opts = {
  /** makes a material take the cloud shadows */
  windy: <M extends THREE.Material>(mat: M, k?: number, glow?: number, soft?: boolean) => M;
  /** lumpy leaves, for the hedges between the fields */
  bush: THREE.BufferGeometry;
  /** what it's made of, if it's one of a phone's cards */
  bushMat?: THREE.Material;
};

/** how many days a season is */
export const SEASON = 7;
/** which day of the season a colony's day is: 0 ploughing, 6 harvest */
export const seasonDay = (day: number) => (Math.max(1, Math.floor(day)) - 1) % SEASON;

// Each crop through the season, a day at a time: the colour between the rows, and of the rows
type Crop = [string, string][];
const WHEAT: Crop = [['#4e3728', '#775640'], ['#5d4631', '#74903f'], ['#567530', '#7fa447'], ['#66883a', '#93b357'], ['#98983f', '#c2b85c'], ['#c08f30', '#ebbd52'], ['#a98247', '#e0c582']];
const RAPE: Crop = [['#4b6e2f', '#648a3c'], ['#6f8c2f', '#a9ac34'], ['#c9b41f', '#f3dc3a'], ['#cdb922', '#f6e04a'], ['#83953f', '#a7ad55'], ['#8f7a45', '#b39a5c'], ['#4e3728', '#775640']];
const HAY: Crop = [['#6c8f42', '#7d9f4b'], ['#6f9443', '#84a850'], ['#789b45', '#94b056'], ['#8f9f50', '#b9b468'], ['#a8ab62', '#d3c987'], ['#7d9c4a', '#98b05c'], ['#6f9344', '#84a54f']];

// How the land lies: flat at the hedge, up to a rounded top, and down to nothing at the sides
const RISE = 7.5, A0 = -0.06, A1 = 1.25, R0 = 50, R1 = 128;
const step = THREE.MathUtils.smoothstep;
const high = (a: number, r: number) => RISE * step(r, R0, 108) * (1 - 0.35 * step(r, 108, R1)) * step(a, A0, 0.2) * (1 - step(a, 0.75, A1)) * (0.93 + 0.07 * Math.sin(a * 9 + r * 0.05));
const spot = (a: number, r: number, up = 0) => new THREE.Vector3(Math.sin(a) * r, high(a, r) + up, -Math.cos(a) * r);
/** is this under the hill, or in the way of it? For the trees far off */
export const onFarm = (x: number, z: number) => { const a = Math.atan2(x, -z), r = Math.hypot(x, z); return a > A0 && a < 1 && r > R0 && r < R1 + 12; };

// a sheet laid over the hill, between two bearings and two distances
const sheet = (a0: number, a1: number, r0: number, r1: number, na: number, nr: number, up: number) => {
  const g = new THREE.PlaneGeometry(1, 1, na, nr), p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const v = spot(a0 + (p.getX(i) + 0.5) * (a1 - a0), r0 + (p.getY(i) + 0.5) * (r1 - r0), up);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
};
const paint = (g: THREE.BufferGeometry, hex: string) => {
  const flat = g.index ? g.toNonIndexed() : g, c = new THREE.Color(hex), n = flat.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  flat.setAttribute('color', new THREE.BufferAttribute(a, 3));
  flat.deleteAttribute('uv');
  return flat;
};

export function createFarm(o: Opts) {
  const group = new THREE.Group(), rnd = seeded(1807);
  const r = (a: number, b: number) => a + rnd() * (b - a);

  // ---- the hill, and the fields on it ----
  group.add(new THREE.Mesh(sheet(A0, A1, R0, R1, 40, 26, 0), o.windy(new THREE.MeshStandardMaterial({ color: '#7f9a4c', roughness: 1 }), 0)));
  const field = (crop: Crop, a0: number, a1: number, r0: number, r1: number, rows: number) => {
    const between = { value: new THREE.Color() }, row = { value: new THREE.Color() };
    const mat = o.windy(new THREE.MeshStandardMaterial({ roughness: 1 }), 0), before = mat.onBeforeCompile;
    mat.onBeforeCompile = (sh: any, gl: any) => {
      before(sh, gl);
      Object.assign(sh.uniforms, { uBetween: between, uRow: row });
      sh.vertexShader = 'varying vec2 vRow;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vRow = uv;');
      // the rows run up the hill, and blur into one colour before they're too fine to draw
      sh.fragmentShader = 'uniform vec3 uBetween; uniform vec3 uRow; varying vec2 vRow;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float rowX = vRow.x * ${rows.toFixed(1)} + 0.25 * sin(vRow.y * 5.0);
        float rowK = 0.5 + 0.5 * sin(rowX * 6.2832) * (1.0 - smoothstep(0.25, 0.7, fwidth(rowX)));
        diffuseColor.rgb = mix(uBetween, uRow, rowK) * (0.95 + 0.08 * sin(vRow.x * 7.0 + 3.0 * vRow.y));`);
    };
    mat.customProgramCacheKey = () => `field-${rows}`;
    group.add(new THREE.Mesh(sheet(a0, a1, r0, r1, 16, 10, 0.22), mat));
    return { crop, between: between.value, row: row.value };
  };
  const fields = [
    field(WHEAT, 0.07, 0.37, 57, 80, 20),
    field(RAPE, 0.4, 0.78, 56, 79, 24),
    field(HAY, 0.05, 0.31, 83, 106, 14),
    field(WHEAT, 0.35, 0.72, 82, 107, 26),
  ];

  // ---- hedges between them ----
  const HEDGE = 150, hedge = new THREE.InstancedMesh(o.bush, o.bushMat ?? o.windy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }), 0, 0, true), HEDGE);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const lines: [number, number, number, number][] = [[0.03, 56, 0.03, 107], [0.385, 56, 0.33, 107], [0.04, 81.5, 0.8, 80.5], [0.8, 56, 0.74, 107], [0.03, 108, 0.74, 108.5]];
  for (let i = 0; i < HEDGE; i++) {
    const [a0, r0, a1, r1] = lines[i % lines.length], k = (Math.floor(i / lines.length) + 0.5) / (HEDGE / lines.length), w = r(1.3, 2) * (rnd() < 0.12 ? 1.7 : 1);
    hedge.setMatrixAt(i, m.compose(spot(a0 + (a1 - a0) * k, r0 + (r1 - r0) * k + r(-0.4, 0.4), -0.1), q.setFromAxisAngle(UP, r(0, 6.3)), s.set(w, w * r(0.6, 0.9), w)));
  }
  hedge.frustumCulled = false;
  group.add(hedge);

  // ---- bales, once the wheat's cut ----
  const BALES = 22, bales = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.85, 0.85, 1.3, 12).rotateZ(Math.PI / 2), o.windy(new THREE.MeshStandardMaterial({ color: '#e2bd68', roughness: 1 }), 0), BALES);
  for (let i = 0; i < BALES; i++) {
    const far = i % 2, a = far ? r(0.38, 0.69) : r(0.1, 0.34), d = far ? r(85, 104) : r(60, 78);
    bales.setMatrixAt(i, m.compose(spot(a, d, 0.95), q.setFromAxisAngle(UP, r(-0.7, 0.7)), s.setScalar(1)));
  }
  bales.frustumCulled = false;
  group.add(bales);

  // ---- the windmill: a white tower, a dark cap and four sails ----
  const mill = new THREE.Group(), white = '#f2e8d5', dark = '#4c3b31';
  const window = (y: number, ry: number, d: number) => paint(new THREE.BoxGeometry(0.6, 0.85, 0.12).translate(0, y, d).rotateY(ry), '#5f8a86');
  const solid = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(mergeGeometries(parts.map((g) => { g.deleteAttribute('uv'); return g; }))!, o.windy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true }), 0));
  mill.add(solid([
    paint(new THREE.CylinderGeometry(1.6, 2.6, 9, 8).translate(0, 4.5, 0), white), paint(new THREE.CylinderGeometry(2.62, 2.8, 0.9, 8).translate(0, 0.45, 0), '#a9714a'),
    paint(new THREE.CylinderGeometry(1.95, 1.95, 0.25, 8).translate(0, 9, 0), dark), paint(new THREE.SphereGeometry(1.8, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.05, 1.15).translate(0, 9.1, 0), '#7c4f3a'),
    paint(new THREE.CylinderGeometry(0.2, 0.2, 1.6, 6).rotateX(Math.PI / 2).translate(0, 9.7, 2.3), dark),
    window(6.7, 0, 1.86), window(3.8, 0, 2.2), paint(new THREE.BoxGeometry(1.1, 1.9, 0.2).translate(0, 0.95, 2.5), '#5f8a86'),
  ]));
  const LONG = 6.6, blade: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 4; k++) {
    const part = (g: THREE.BufferGeometry, hex: string) => blade.push(paint(g.rotateZ((k * Math.PI) / 2), hex));
    part(new THREE.BoxGeometry(0.2, LONG, 0.16).translate(0, LONG / 2, 0), dark);
    part(new THREE.BoxGeometry(1.25, LONG - 1.6, 0.05).translate(0.72, LONG / 2 + 0.75, 0), '#fbf4e4');
    for (let i = 0; i < 5; i++) part(new THREE.BoxGeometry(1.4, 0.1, 0.1).translate(0.7, 1.75 + i * 1.18, 0.05), '#8a6a50');
  }
  const sails = solid(blade);
  (sails.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  sails.position.set(0, 9.7, 3.05);
  mill.add(sails);
  mill.position.copy(spot(0.2, 62, -0.2));
  mill.rotation.y = -0.42;
  mill.scale.setScalar(0.52);
  group.add(mill);

  return {
    group,
    /** the crops for this day of the colony's */
    grow(day: number) {
      const k = seasonDay(day);
      for (const f of fields) { f.between.set(f.crop[k][0]); f.row.set(f.crop[k][1]); }
      bales.visible = k === SEASON - 1;
    },
    /** t runs faster when it's windier, and so do the sails */
    update(t: number) { sails.rotation.z = -t * 0.55; },
  };
}
