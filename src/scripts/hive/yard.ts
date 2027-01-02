// Stood beside a hive, in the place it lives: what you see when you pick one on the
// map. You're at your own height and it's the size it really is, in the meadow (with
// your shed), on the heath, in the orchard or at the wood's edge. Past that it's 1
// painted picture with all 4 places on it, turned round for each. It's the same
// shape as country.ts (the map), so hive-apiary3d.ts can stand the same hives,
// names and camera in either.
//
// 1 metre is 2.35 here, which is what makes a hive come up to your waist.
// It uses its own random numbers, never the game's.
import * as THREE from 'three';
import { seeded } from './grass';

type P2 = readonly [number, number];
export type YardDeps = {
  wide: boolean;
  /** which of the 4 places, 0 to 3 */
  place: number;
  light: boolean;
  /** the meadow's own grass and ground, with these places kept short */
  turf: (short: { x: number; z: number }[], grass: [number, number, number, number, number, number]) => { grass: THREE.Object3D; ground: THREE.Material; follow: (c: THREE.Camera) => void; done: () => void };
  /** a lot of 1 thing that grows, in the meadow's own materials */
  grown: (name: string, n: number) => THREE.InstancedMesh | undefined;
  wood: THREE.Material;
};
/** nearly always 1 hive to a place, but an old game can have more */
const ROW: P2[] = [[0, 0], [2.3, -3.2], [-2.6, -3.6], [4.4, -6.6]];
const FALLEN: P2[] = [[2.5, -3.9], [-3, -5.4]];
const SHED: Record<'tall' | 'wide', { at: P2; turn: number }> = { tall: { at: [-4.6, -14.5], turn: 0.34 }, wide: { at: [-9.6, -10], turn: 0.42 } };
/** each place: its grass (hue, saturation and lightness, from and to), how far round the picture is, and how far off its edge is */
const PLACE: { grass: [number, number, number, number, number, number]; round: number; edge: number }[] = [
  { grass: [0.22, 0.26, 0.42, 0.6, 0.36, 0.46], round: 0, edge: 25 },
  { grass: [0.1, 0.17, 0.28, 0.42, 0.3, 0.42], round: 0.42, edge: 30 },
  { grass: [0.21, 0.26, 0.48, 0.68, 0.37, 0.48], round: -0.5, edge: 31 },
  { grass: [0.23, 0.3, 0.34, 0.5, 0.26, 0.38], round: 0.2, edge: 24 },
];
const EYE = 3.5; // where your eyes are
const SHED_W = 10.2, SHED_H = 5.5, DEEP = 7;

const load = (name: string) => { const t = new THREE.TextureLoader().load(`/assets/hive/yard/${name}.webp`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

/** old tin: dull, in ridges, with rust running down from the nails */
const tin = () => {
  const c = document.createElement('canvas'), x = c.getContext('2d')!, rnd = seeded(77);
  c.width = 512; c.height = 256;
  x.fillStyle = '#6d7674'; x.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 60; i++) { x.globalAlpha = 0.1; x.fillStyle = rnd() < 0.5 ? '#8d9590' : '#4f5a55'; x.fillRect(rnd() * 512, 0, 6 + rnd() * 40, 256); }
  for (let i = 0; i < 64; i++) { x.globalAlpha = 0.5; x.fillStyle = '#39413f'; x.fillRect(i * 8, 0, 2, 256); x.globalAlpha = 0.35; x.fillStyle = '#b4bab2'; x.fillRect(i * 8 + 4, 0, 1.6, 256); }
  for (let i = 0; i < 46; i++) { const a = Math.floor(rnd() * 64) * 8, b = rnd() * 200, l = 20 + rnd() * 70, g = x.createLinearGradient(0, b, 0, b + l); g.addColorStop(0, '#8a4a26'); g.addColorStop(1, 'rgba(138,74,38,0)'); x.globalAlpha = 0.25 + rnd() * 0.4; x.fillStyle = g; x.fillRect(a, b, 5 + rnd() * 9, l); }
  x.globalAlpha = 0.5; x.fillStyle = '#3f4644'; x.fillRect(0, 126, 512, 2); // where 2 sheets lap
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

export type Yard = ReturnType<typeof createYard>;
export function createYard(d: YardDeps) {
  const k = d.wide ? 'wide' : 'tall', group = new THREE.Group(), rnd = seeded(d.wide ? 41 : 17), row = ROW, here = PLACE[d.place], own: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T) => { own.push(x); return x; };
  const shed = SHED[k], turned = new THREE.Vector3(Math.sin(shed.turn), 0, Math.cos(shed.turn));
  const step: P2 = [shed.at[0] + turned.x * 1.4, shed.at[1] + turned.z * 1.4];

  // ---- the sky and everything past the hedge: 1 picture, bent round you, with its horizon at your eyes ----
  const R = 150, SPAN = 1.5, TALL = (R * SPAN * 1158) / 2048, far = load('country');
  far.wrapS = THREE.MirroredRepeatWrapping;
  far.repeat.set(3, 1);
  far.offset.set(-1, 0);
  const round = keep(new THREE.CylinderGeometry(R, R, TALL, 48, 1, true, Math.PI - SPAN * 1.5, SPAN * 3)), sky = new THREE.Mesh(round, keep(new THREE.MeshBasicMaterial({ map: keep(far), side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false })));
  sky.rotation.y = here.round;
  sky.scale.x = -1; // seen from inside, so it isn't back to front
  sky.position.y = EYE + TALL * (0.722 - 0.5);
  sky.renderOrder = -5;
  sky.frustumCulled = false;
  group.add(sky);

  // ---- the grass ----
  const short = [...row, ...FALLEN, ...(d.place ? [] : [step])].map(([x, z]) => ({ x, z }));
  const turf = d.turf(short, here.grass), flat = keep(new THREE.PlaneGeometry(200, 80, 1, 1).rotateX(-Math.PI / 2).translate(0, 0, 38 - here.edge) as THREE.BufferGeometry), ground = new THREE.Mesh(flat, turf.ground);
  flat.setAttribute('color', new THREE.BufferAttribute(new Float32Array(flat.attributes.position.count * 3).fill(1), 3));
  ground.receiveShadow = true;
  group.add(ground, turf.grass);

  // ---- the shed ----
  const front = keep(load('shed')), plank = keep(front.clone());
  // its sides are a plain bit of the front, over and over
  plank.repeat.set(0.16, 0.56); plank.offset.set(0.66, 0.34);
  const boards = keep(new THREE.MeshStandardMaterial({ map: plank, roughness: 0.9 })), face = keep(new THREE.MeshStandardMaterial({ map: front, roughness: 0.9 })), roofMat = keep(new THREE.MeshStandardMaterial({ map: keep(tin()), roughness: 0.6, metalness: 0.15, side: THREE.DoubleSide })), hut = new THREE.Group();
  const add = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(keep(g), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; hut.add(o); return o; };
  add(new THREE.BoxGeometry(SHED_W, SHED_H, DEEP), [boards, boards, boards, boards, face, boards] as unknown as THREE.Material, 0, SHED_H / 2, -DEEP / 2);
  const RISE = 2.5, half = DEEP / 2 + 0.55, slope = Math.hypot(RISE, half), pitch = Math.atan2(RISE, half);
  for (const s of [1, -1]) { const r = add(new THREE.BoxGeometry(SHED_W + 1, 0.09, slope), roofMat, 0, SHED_H + RISE / 2 - 0.12, -DEEP / 2 + (s * half) / 2); r.rotation.x = s * pitch; }
  for (const s of [1, -1]) {
    const tri = new THREE.BufferGeometry(), y = SHED_H + RISE * (DEEP / 2 / half) - 0.1, p = s > 0 ? [0, SHED_H, 0, 0, SHED_H, -DEEP, 0, y, -DEEP / 2] : [0, SHED_H, -DEEP, 0, SHED_H, 0, 0, y, -DEEP / 2];
    tri.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0.5, 0.4], 2));
    tri.computeVertexNormals();
    add(tri, boards, (s * SHED_W) / 2);
  }
  add(new THREE.BoxGeometry(SHED_W + 1, 0.2, 0.08), d.wood, 0, SHED_H - 0.14, 0.52); // the board along the eaves
  hut.position.set(shed.at[0], -0.05, shed.at[1]);
  hut.rotation.y = shed.turn;
  if (!d.place) group.add(hut); // the shed's in the meadow, by the first hive

  // ---- what grows round the edge ----
  const q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), m4 = new THREE.Matrix4(), v = new THREE.Vector3(), s3 = new THREE.Vector3(), col = new THREE.Color();
  const plant = (name: string, at: [number, number, number, number, string?][]) => {
    const m = d.grown(name, at.length);
    if (!m) return;
    m.instanceColor ??= new THREE.InstancedBufferAttribute(new Float32Array(at.length * 3).fill(1), 3);
    at.forEach(([x, z, w, h, c], i) => { m.setMatrixAt(i, m4.compose(v.set(x, 0, z), q.setFromAxisAngle(UP, rnd() * 6.283), s3.set(w, h, w))); m.setColorAt(i, col.set(c ?? '#ffffff')); });
    m.count = at.length;
    m.frustumCulled = false;
    m.receiveShadow = true;
    m.castShadow = !d.light;
    own.push(m);
    group.add(m);
  };
  const r = (a: number, b: number) => a + rnd() * (b - a), GREEN = ['#ffffff', '#eef4d8', '#f7efd2', '#dfe9c8'];
  const edge = -here.edge, inShed = (x: number, z: number) => { if (d.place) return false; const a = x - shed.at[0], b = z - shed.at[1], s = Math.sin(shed.turn), c = Math.cos(shed.turn), u = a * c - b * s, w = a * s + b * c; return Math.abs(u) < SHED_W / 2 + 0.9 && w < 0.8 && w > -DEEP - 0.9; };
  type Row = [number, number, number, number, string?][];
  /** not where you're looking at the hive through */
  const clear = (x: number, z: number, k2 = 1) => !inShed(x, z) && Math.hypot(x, z) > 2.6 * k2 && !(z > -1 && Math.abs(x) < (z + 12) * 0.2);
  const beds: Record<string, Row> = {};
  const bed = (name: string, x: number, z: number, n: number, sx: number, sz: number, tall = 1) => { for (let i = 0; i < n; i++) { const a = x + r(-sx, sx), b = z + r(-sz, sz), s = r(0.62, 0.84) * tall; if (!inShed(a, b) && row.slice(0, 1).every((p) => Math.hypot(p[0] - a, p[1] - b) > 1.5)) (beds[name] ??= []).push([a, b, s, s]); } };
  const along = (names: string[], z: number, gap: number, tall = 1.2) => { for (let x = -16; x < 17; x += gap) bed(names[Math.floor(rnd() * names.length)], x + r(-1, 1), z + r(-0.3, 0.3), d.light ? 4 : 6, 1.2, 0.5, tall); };
  const tone = (l: string[]) => l[Math.floor(rnd() * l.length)];
  const hedgeAt = (z0: number) => { const l: Row = []; for (let x = -34; x < 35; x += 0.95) { const z = z0 + Math.sin(x * 0.23) * 0.7 + Math.max(0, Math.abs(x) - 16) * 0.35; if (!inShed(x, z)) l.push([x + r(-0.3, 0.3), z + r(-0.4, 0.4), r(1.5, 2), r(1.5, 1.9), tone(GREEN)]); } plant('hedge', l); };
  if (d.place === 0) {
    hedgeAt(edge);
    const back = Math.cos(shed.turn) * -DEEP + shed.at[1];
    plant('oak', d.wide ? [[-17, back - 3, 4.6, 4.4], [17, edge - 5, 3.4, 3.2], [30, edge - 9, 4, 3.8]] : [[-9.5, back - 2, 4.6, 4.6], [13.5, edge - 7, 3.2, 3]]);
    plant('lime', d.wide ? [[-10, back - 5, 3.9, 4.2], [-28, edge - 2, 4, 4]] : [[-3, back - 5, 3.6, 3.9]]);
    along(['foxgloves', 'knapweed', 'daisies'], edge + 2.1, 3.2, 1.25);
    const by = (u: number, w: number): P2 => [shed.at[0] + u * Math.cos(shed.turn) + w * turned.x, shed.at[1] - u * Math.sin(shed.turn) + w * turned.z], a = by(4.6, 1), b = by(-3.4, 1);
    bed('foxgloves', a[0], a[1], 4, 0.6, 0.3, 1.3); bed('daisies', b[0], b[1], 6, 1.2, 0.4);
    bed('daisies', 3.6, 1.2, 9, 1, 1.3); bed('lavender', 4.8, -2.4, 7, 0.9, 1); bed('poppies', -3.6, -1.6, 7, 0.9, 1); bed('knapweed', -4.4, 1.2, 6, 0.8, 1);
  } else if (d.place === 1) {
    // heather as far as you can see, with gorse standing in it and a bare tree or 2
    const low: Row = [], tall: Row = [];
    for (let i = 0; i < (d.light ? 240 : 420); i++) { const z = 5 - rnd() ** 0.8 * (here.edge + 4), x = r(-1, 1) * (9 - z * 0.75), s = r(0.9, 1.9); if (clear(x, z, 1.15)) low.push([x, z, s, s * r(0.55, 0.8), tone(['#a8689c', '#b57bab', '#8f5a88', '#c08ab4', '#8f8a5a'])]); }
    for (let i = 0; i < 26; i++) { const z = r(edge, -7), x = r(-1, 1) * (8 - z * 0.75); if (clear(x, z, 2)) tall.push([x, z, r(1.5, 2.4), r(1.9, 2.9), tone(['#7f8a45', '#94984c', '#6f7d3f'])]); }
    plant('scrub', [...low, ...tall]);
    bed('gorse', 4.4, -3.4, 5, 1, 0.9, 1.3); bed('gorse', -5.2, -7, 6, 1.4, 1, 1.5); bed('heather', -3.3, -1, 8, 0.9, 1.3, 1.2); bed('heather', 3.2, 1.5, 7, 0.8, 1.2, 1.2); along(['gorse', 'heather'], -14, 4, 1.5);
    plant('oak', [[d.wide ? -15 : -7.5, -25, 2.6, 2.3], [d.wide ? 19 : 9.5, -29, 2.2, 1.9]]);
  } else if (d.place === 2) {
    // apple trees in rows, with the grass mown between
    const l: Row = [];
    for (let j = 0; j < 4; j++) for (let i = -4; i <= 4; i++) { const x = i * 6.4 + 3.2 + r(-0.4, 0.4), z = -7.5 - j * 6.6 + r(-0.4, 0.4); if (Math.abs(x) > 2) l.push([x, z, r(1.9, 2.25), r(1.9, 2.2)]); }
    plant('apple', l);
    hedgeAt(edge);
    bed('dandelions', -3, -1.5, 9, 1.1, 1.5); bed('clover', 3.4, 0.6, 9, 1, 1.5); bed('borage', 4.4, -3.6, 6, 0.9, 0.9, 1.1); along(['dandelions', 'clover'], -9, 3, 1);
  } else {
    // the wood, close behind, with bramble along the front of it
    const o: Row = [], m: Row = [], b: Row = [];
    for (let i = 0; i < (d.light ? 34 : 46); i++) { const x = r(-26, 26), z = -12 - rnd() * 11 - (Math.abs(x) < 4 ? 3 : 0), s = r(2.5, 3.7); (rnd() < 0.6 ? o : m).push([x, z, s, s * r(0.95, 1.2), tone(['#ffffff', '#dfe8cf', '#cfdcc0'])]); }
    plant('oak', o); plant('lime', m);
    for (let x = -22; x < 22; x += 1.3) b.push([x + r(-0.4, 0.4), -10.6 + r(-0.8, 0.8), r(1.1, 1.7), r(0.9, 1.5), tone(['#dfe8cf', '#c8d6b4', '#ffffff'])]);
    plant('hedge', b);
    along(['foxgloves', 'bramble', 'willowherb'], -8.6, 3.4, 1.3); bed('foxgloves', 3.9, -2, 7, 0.8, 1.3, 1.25); bed('willowherb', -3.9, -2.4, 6, 0.8, 1, 1.15); bed('knapweed', 3.4, 1.8, 6, 0.8, 1);
  }
  for (const [n, at] of Object.entries(beds)) plant(n, at);

  // ---- a stand: rails on legs, for a hive with no legs of its own, or one waiting for bees ----
  const H = 0.66, rail = keep(new THREE.BoxGeometry(1.5, 0.11, 0.17)), tie = keep(new THREE.BoxGeometry(0.15, 0.09, 1.1)), leg = keep(new THREE.BoxGeometry(0.13, H, 0.13));
  const stand = () => {
    const g = new THREE.Group(), put = (geo: THREE.BufferGeometry, x: number, y: number, z: number, lean = 0) => { const o = new THREE.Mesh(geo, d.wood); o.position.set(x, y, z); o.rotation.z = lean; o.castShadow = o.receiveShadow = true; g.add(o); };
    for (const s of [-1, 1]) { put(rail, 0, H, s * 0.46); put(tie, s * 0.56, H - 0.02, 0); for (const t of [-1, 1]) put(leg, s * 0.62, H / 2, t * 0.42, s * 0.09); }
    return g;
  };

  return {
    group, land: ground, eye: EYE, stand, standTop: H + 0.05,
    /** where the hives stand */
    spot: (i: number): P2 => { const p = row[i % row.length], n = Math.floor(i / row.length); return [p[0] + n * 1.6, p[1] - n * 3]; },
    fallen: FALLEN, at: row, shed: step, door: SHED_H * 0.86, shedBox: { at: shed.at, turn: shed.turn, w: SHED_W, h: SHED_H + 1, d: DEEP },
    height: (_x: number, _z: number) => 0,
    haze: { value: new THREE.Vector2(50, 120) },
    known(_k: Set<number>, _still: boolean) {},
    update(_dt: number, _t: number, camera: THREE.Camera) { turf.follow(camera); },
    dispose() { turf.done(); own.forEach((x) => x.dispose()); group.removeFromParent(); },
  };
}
