// The season's jars, stood in the grass by the hive. The first, with the white
// lid, is the bees' own food for the winter. After that every gram goes in a
// half-pound jar: it fills, its lid drops on, and an empty one stands beside
// it. Whatever's bought comes back out of the last one. The pale honey over the
// real stuff, and the empty jars past it, are what the harvest's heading for.
import * as THREE from 'three';
import { JAR } from './honey';

const TALL = 0.86, WIDE = 0.36, FOOT = 0.05, MOST = 9, SIZE = 0.78;
/** 2 by 2 away from the hive, the winter's first */
const spot = (i: number) => ({ x: 1.75 + (i % 2) * 0.68, z: -1.75 - Math.floor(i / 2) * 0.66 });

export function createMeadowJars() {
  const group = new THREE.Group();
  // round shoulders and a neck, the same shape as the ones on the shelf
  const side = [[0, 0], [0.31, 0], [0.36, 0.05], [0.36, 0.7], [0.33, 0.8], [0.27, 0.86], [0.27, 0.96]].map(([x, y]) => new THREE.Vector2(x, y));
  const glassGeo = new THREE.LatheGeometry(side, 36), honeyGeo = new THREE.CylinderGeometry(WIDE - 0.03, WIDE - 0.045, 1, 32), lidGeo = new THREE.CylinderGeometry(0.31, 0.31, 0.1, 32);
  const glassMat = new THREE.MeshStandardMaterial({ color: '#dcebea', transparent: true, opacity: 0.12, roughness: 0.08, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 0.9 });
  const honeyMat = new THREE.MeshStandardMaterial({ color: '#c47400', roughness: 0.35, emissive: new THREE.Color('#8a4a00'), emissiveIntensity: 0.25, envMapIntensity: 0.5 });
  const ghostMat = new THREE.MeshStandardMaterial({ color: '#ffd27a', transparent: true, opacity: 0.3, roughness: 0.5, emissive: new THREE.Color('#c98a1e'), emissiveIntensity: 0.5, depthWrite: false });
  const gold = new THREE.MeshStandardMaterial({ color: '#c9a35a', roughness: 0.35, metalness: 0.6 }), white = new THREE.MeshStandardMaterial({ color: '#b9b4a8', roughness: 0.8, envMapIntensity: 0.5 });
  const jars = Array.from({ length: MOST + 1 }, (_, i) => {
    const g = new THREE.Group(), glass = new THREE.Mesh(glassGeo, glassMat), honey = new THREE.Mesh(honeyGeo, honeyMat), ghost = new THREE.Mesh(honeyGeo, ghostMat), lid = new THREE.Mesh(lidGeo, i ? gold : white);
    glass.renderOrder = 3; ghost.renderOrder = 2;
    if (!i) { const band = new THREE.Mesh(new THREE.TorusGeometry(WIDE + 0.004, 0.018, 8, 40), white); band.rotation.x = Math.PI / 2; band.position.y = 0.68; g.add(band); }
    g.add(honey, ghost, lid, glass);
    g.position.set(spot(i).x, 0, spot(i).z);
    g.scale.setScalar(SIZE);
    group.add(g);
    return { g, honey, ghost, lid, drop: 0 };
  });
  // the forecast: grams there'll be, how many the winter will take, and how far up it's got on the way there
  let shown = 0, to = 0, need = 1, up = 2, far: { pot: number; need: number } | null = null, farPot = 0, t = 0;
  let all = 2;
  const lay = (dt: number) => {
    const fed = Math.min(shown, need), over = Math.max(0, shown - need);
    const farOver = far ? Math.max(0, farPot - far.need) : 0;
    up = Math.min(jars.length, fed < need ? 2 : 2 + Math.floor(over / JAR + 1e-6));
    all = Math.min(jars.length, Math.max(up, farOver > 0 ? 1 + Math.ceil(farOver / JAR - 1e-6) : 0));
    jars.forEach((j, i) => {
      const k = i ? THREE.MathUtils.clamp((over - (i - 1) * JAR) / JAR, 0, 1) : fed / need;
      j.g.visible = i < all;
      const g = far ? (i ? THREE.MathUtils.clamp((farOver - (i - 1) * JAR) / JAR, 0, 1) : Math.min(1, farPot / far.need)) : 0;
      j.ghost.visible = g > k + 0.01;
      if (j.ghost.visible) { j.ghost.scale.y = (g - k) * (TALL - FOOT); j.ghost.position.y = FOOT + k * (TALL - FOOT) + j.ghost.scale.y / 2; }
      j.honey.visible = k > 0.004;
      j.honey.scale.y = Math.max(0.004, k * (TALL - FOOT));
      j.honey.position.y = FOOT + j.honey.scale.y / 2;
      // the lid falls on when it's full, and lifts off again if it's dipped into
      j.drop = THREE.MathUtils.clamp(j.drop + (k > 0.9995 ? dt : -dt) * 3.2, 0, 1);
      j.lid.visible = j.drop > 0;
      j.lid.position.y = 1 + (1 - j.drop * j.drop) * 1.1;
    });
  };
  lay(0);
  const nowAt = () => Math.max(0, up - 1);
  return {
    group,
    /** grams there are, and how many of them the winter takes */
    set: (pot: number, winter: number, now = false, course: { pot: number; need: number } | null = null) => {
      to = pot; need = Math.max(1, winter);
      if (course && !far) farPot = pot; // it rises out of what's there
      far = course && { pot: course.pot, need: Math.max(1, course.need) };
      if (now) { shown = to; farPot = far?.pot ?? 0; lay(1); }
    },
    update: (dt: number) => {
      if (far) { const off = far.pot - farPot; farPot = Math.abs(off) < 0.4 ? far.pot : farPot + off * (1 - Math.exp(-dt * 3)); }
      ghostMat.opacity = 0.3 + Math.sin((t += dt) * 1.8) * 0.06;
      const gap = to - shown;
      shown = Math.abs(gap) < 0.4 ? to : shown + gap * (1 - Math.exp(-dt * 2.2));
      lay(dt);
    },
    /** over the one being filled, for what's said about it */
    get at() { const i = shown < need ? 0 : nowAt(), p = spot(i); return { x: p.x, y: SIZE * 1.05, z: p.z }; },
    /** where they stand, for the grass */
    get stands() { const rows = Math.ceil(all / 2); return [0, 1, 2].filter((k) => k * 2 < rows).map((k) => ({ x: 2.09, z: spot(k * 4).z - (rows > k * 2 + 1 ? 0.33 : 0), r: 0.7 })); },
  };
}
