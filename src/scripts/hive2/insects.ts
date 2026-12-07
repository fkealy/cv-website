// The insects, from v1's game: the honeybee, the Asian hornet and the common
// wasp, each one instanced set of meshes (abdomen, front, wings, eyes) so a
// whole swarm is a handful of draw calls. Lifted out whole so v1 and v2 look
// the same; v1 keeps its own copy until it's retired.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const m4 = new THREE.Matrix4(), m4b = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler();
const v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
export const paintGeo = (g: THREE.BufferGeometry, hex: string) => {
  const c = new THREE.Color(hex);
  const n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g;
};
const tube = (pts: number[][], r: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2]))), 10, r, 5);

export type InsectSet = { ab: THREE.InstancedMesh; front: THREE.InstancedMesh; wings: THREE.InstancedMesh; eyes: THREE.InstancedMesh | null };

export function createInsects(scene: THREE.Scene, caps: { bees: number; hornets: number; wasps: number }) {
  const stripes = (bands: string[]) => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 16;
    const x = c.getContext('2d')!;
    bands.forEach((b, i) => { x.fillStyle = b; x.fillRect((i * 256) / bands.length, 0, 256 / bands.length + 1, 16); });
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  // stripes run along the abdomen from the tail (u = 0) to the waist (u = 1)
  const stripeUV = (g: THREE.BufferGeometry) => {
    g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    const pos = g.attributes.position as THREE.BufferAttribute;
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - min.x) / (max.x - min.x), 0.5);
    return g;
  };
  // wings: clear, veined, with a faint rainbow sheen, fading out at the edges
  const wingUV = (g: THREE.BufferGeometry) => {
    g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    const pos = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - min.x) / (max.x - min.x), (pos.getY(i) - min.y) / (max.y - min.y));
    return g;
  };
  const wingTex = (() => {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 128;
    const x = c.getContext('2d')!;
    const gr = x.createLinearGradient(0, 128, 0, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0.55)');
    gr.addColorStop(0.5, 'rgba(225,235,255,0.32)');
    gr.addColorStop(0.8, 'rgba(255,220,240,0.24)');
    gr.addColorStop(1, 'rgba(255,255,255,0.12)');
    x.fillStyle = gr;
    x.fillRect(0, 0, 64, 128);
    x.strokeStyle = 'rgba(40,30,20,0.75)';
    x.lineWidth = 2;
    x.beginPath();
    x.moveTo(32, 128); x.bezierCurveTo(26, 80, 22, 40, 26, 6); // the leading vein
    x.moveTo(32, 128); x.bezierCurveTo(40, 90, 44, 60, 40, 30);
    x.moveTo(26, 70); x.lineTo(40, 58);
    x.moveTo(24, 40); x.lineTo(40, 34);
    x.stroke();
    x.lineWidth = 3;
    x.strokeStyle = 'rgba(40,30,20,0.5)';
    x.beginPath(); x.ellipse(32, 64, 30, 62, 0, 0, Math.PI * 2); x.stroke();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  // a warm rim of light round the edges, as if the sun's behind them: lifts
  // them off the grass at any size
  const rimmed = <M extends THREE.MeshStandardMaterial>(m: M, rim: string, k: number) => {
    const rc = new THREE.Color(rim);
    m.onBeforeCompile = (sh: { fragmentShader: string }) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float rimF = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 2.5);
        totalEmissiveRadiance += vec3(${rc.r.toFixed(3)}, ${rc.g.toFixed(3)}, ${rc.b.toFixed(3)}) * rimF * ${k.toFixed(2)};`);
    };
    m.customProgramCacheKey = () => `rim-${rim}-${k}`;
    return m;
  };
  type Geo = { ab: THREE.BufferGeometry; front: THREE.BufferGeometry; wing: THREE.BufferGeometry; eyes?: THREE.BufferGeometry };
  // a honeybee, nose to +x, about 1 unit long
  const beeGeo = (): Geo => {
    const ab = new THREE.SphereGeometry(0.22, 16, 12);
    ab.scale(0.5 / 0.22, 0.82, 0.82);
    ab.translate(-0.28, -0.02, 0);
    stripeUV(ab);
    const th = new THREE.SphereGeometry(0.17, 14, 10);
    th.translate(0.06, 0.02, 0);
    const hd = new THREE.SphereGeometry(0.13, 14, 10);
    hd.translate(0.3, 0, 0);
    const parts = [paintGeo(th, '#5a3a16'), paintGeo(hd, '#16110b')];
    [-1, 1].forEach((k) => {
      // big dark eyes, feelers, and legs folded under with pollen on the back pair
      const eye = new THREE.SphereGeometry(0.07, 10, 8);
      eye.scale(0.7, 1.2, 0.6);
      eye.translate(0.33, 0.03, 0.09 * k);
      parts.push(paintGeo(eye, '#050407'));
      parts.push(paintGeo(tube([[0.4, 0.06, 0.04 * k], [0.47, 0.2, 0.08 * k], [0.6, 0.22, 0.14 * k]], 0.012), '#16110b'));
      for (let l = 0; l < 3; l++) {
        const x0 = 0.12 - l * 0.1;
        parts.push(paintGeo(tube([[x0, -0.1, 0.05 * k], [x0 - 0.02, -0.2, 0.16 * k], [x0 - 0.1 - l * 0.06, -0.3, 0.13 * k]], 0.016), '#1e150c'));
      }
      const pollen = new THREE.SphereGeometry(0.05, 8, 6);
      pollen.translate(-0.12, -0.28, 0.12 * k);
      parts.push(paintGeo(pollen, '#f2b330'));
    });
    const front = mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)))!;
    const s = new THREE.Shape();
    s.absellipse(0, 0.4, 0.16, 0.42, 0, Math.PI * 2, false, 0);
    const wing = wingUV(new THREE.ShapeGeometry(s, 12));
    wing.rotateZ(0.5); // swept back
    wing.rotateX(Math.PI / 2); // flat, out to +z
    wing.translate(0.04, 0.12, 0);
    return { ab, front, wing };
  };
  // the Asian hornet, the one after British bees, and nothing cuddly about
  // it: a long tapered body that ends in a sting, a hunched black thorax, a
  // wide orange face with big eyes, splayed jaws, elbowed feelers and long
  // yellow legs trailing under it. Nose to +x, about 1.1 units long.
  type HornetLook = { head: string; thorax: string; jaw: string; legs: string; bulk: number };
  const ASIAN: HornetLook = { head: '#c0681f', thorax: '#1b110b', jaw: '#e0902e', legs: '#d9a838', bulk: 1 };
  // Britain's own hornet: bigger and heavier, chestnut-red up front, mostly yellow behind
  const hornetGeo = (look: HornetLook = ASIAN): Geo => {
    const prof = [[0, -0.66], [0.04, -0.62], [0.1, -0.54], [0.16, -0.42], [0.2, -0.28], [0.2, -0.14], [0.16, -0.04], [0.08, 0.03], [0.03, 0.05], [0, 0.06]].map(([r, y]) => new THREE.Vector2(r, y));
    const ab = new THREE.LatheGeometry(prof, 16);
    ab.scale(look.bulk, 1, 0.88 * look.bulk);
    ab.rotateZ(-Math.PI / 2); // along +x
    ab.translate(-0.12, -0.04, 0);
    stripeUV(ab);
    const parts: THREE.BufferGeometry[] = [];
    const th = new THREE.SphereGeometry(0.17, 14, 10);
    th.scale(1.15 * look.bulk, 1.1 * look.bulk, 0.95 * look.bulk);
    th.translate(0.06, 0.03, 0);
    parts.push(paintGeo(th, look.thorax));
    const hd = new THREE.SphereGeometry(0.14, 14, 10);
    hd.scale(0.75, 0.95, 1.2);
    hd.translate(0.3, 0.0, 0);
    parts.push(paintGeo(hd, look.head));
    const sting = new THREE.ConeGeometry(0.022, 0.16, 6);
    sting.rotateZ(Math.PI / 2); // point -x
    sting.translate(-0.84, -0.05, 0);
    parts.push(paintGeo(sting, '#120a06'));
    const eyes: THREE.BufferGeometry[] = [];
    [-1, 1].forEach((k) => {
      const eye = new THREE.SphereGeometry(0.07, 12, 8);
      eye.scale(0.75, 1.4, 0.7);
      eye.translate(0.33, 0.04, 0.115 * k);
      eyes.push(eye);
      // jaws: curved, open, pointing in
      parts.push(paintGeo(tube([[0.38, -0.07, 0.07 * k], [0.47, -0.1, 0.08 * k], [0.5, -0.1, 0.01 * k]], 0.022), look.jaw));
      parts.push(paintGeo(tube([[0.37, 0.09, 0.04 * k], [0.43, 0.25, 0.08 * k], [0.62, 0.3, 0.2 * k]], 0.013), '#140c08'));
      for (let l = 0; l < 3; l++) {
        const x0 = 0.13 - l * 0.08;
        parts.push(paintGeo(tube([[x0, -0.1, 0.06 * k], [x0 - 0.04, -0.2, 0.17 * k], [x0 - 0.2 - l * 0.1, -0.36, 0.17 * k], [x0 - 0.34 - l * 0.14, -0.44, 0.12 * k]], 0.017), look.legs)); // trailing back under the body
      }
    });
    const front = mergeGeometries(parts)!;
    const s = new THREE.Shape();
    s.absellipse(0, 0.42, 0.12, 0.46, 0, Math.PI * 2, false, 0);
    const wing = wingUV(new THREE.ShapeGeometry(s, 12));
    wing.rotateZ(1.0); // laid well back
    wing.rotateX(Math.PI / 2);
    wing.translate(0.06, 0.15, 0);
    return { ab, front, wing, eyes: mergeGeometries(eyes)! };
  };
  // the common wasp: smaller and slimmer than either hornet, hard and shiny
  // rather than furry, lemon yellow and black in sharp bands, with the pinched
  // waist, a yellow face with a black anchor mark on it, yellow legs and
  // smoky wings folded lengthwise. Nose to +x, about 0.9 units long
  const waspGeo = (): Geo => {
    const prof = [[0, -0.5], [0.05, -0.46], [0.11, -0.38], [0.155, -0.26], [0.165, -0.14], [0.14, -0.05], [0.08, 0.01], [0.03, 0.035], [0, 0.04]].map(([r, y]) => new THREE.Vector2(r, y));
    const ab = new THREE.LatheGeometry(prof, 16);
    ab.scale(1, 1, 0.9);
    ab.rotateZ(-Math.PI / 2);
    ab.translate(-0.17, -0.03, 0);
    stripeUV(ab);
    const Y = '#f2cc10', K = '#120c04';
    const parts: THREE.BufferGeometry[] = [];
    const waist = new THREE.CylinderGeometry(0.025, 0.03, 0.09, 8);
    waist.rotateZ(Math.PI / 2);
    waist.translate(-0.12, -0.02, 0);
    parts.push(paintGeo(waist, K));
    const th = new THREE.SphereGeometry(0.13, 14, 10);
    th.scale(1.15, 1, 0.95);
    th.translate(0.02, 0.02, 0);
    parts.push(paintGeo(th, K));
    // the yellow marks on its back
    [-1, 1].forEach((k) => { const m = new THREE.SphereGeometry(0.035, 8, 6); m.scale(1.6, 0.5, 0.8); m.translate(0.04, 0.13, 0.06 * k); parts.push(paintGeo(m, Y)); });
    const hd = new THREE.SphereGeometry(0.11, 14, 10);
    hd.scale(0.7, 0.95, 1.15);
    hd.translate(0.22, 0, 0);
    parts.push(paintGeo(hd, Y));
    const anchor = new THREE.SphereGeometry(0.035, 8, 6);
    anchor.scale(0.4, 1.3, 0.8);
    anchor.translate(0.295, 0.01, 0);
    parts.push(paintGeo(anchor, K));
    [-1, 1].forEach((k) => {
      const eye = new THREE.SphereGeometry(0.055, 10, 8);
      eye.scale(0.7, 1.35, 0.6);
      eye.translate(0.24, 0.03, 0.085 * k);
      parts.push(paintGeo(eye, '#0a0705'));
      parts.push(paintGeo(tube([[0.28, 0.07, 0.03 * k], [0.34, 0.2, 0.07 * k], [0.5, 0.22, 0.16 * k]], 0.011), K));
      parts.push(paintGeo(tube([[0.3, -0.06, 0.05 * k], [0.35, -0.08, 0.02 * k]], 0.016), K));
      for (let l = 0; l < 3; l++) {
        const x0 = 0.08 - l * 0.07;
        parts.push(paintGeo(tube([[x0, -0.08, 0.05 * k], [x0 - 0.03, -0.17, 0.14 * k], [x0 - 0.14 - l * 0.06, -0.3, 0.14 * k]], 0.013), '#e8c020'));
      }
    });
    const front = mergeGeometries(parts)!;
    const sh = new THREE.Shape();
    sh.absellipse(0, 0.36, 0.08, 0.38, 0, Math.PI * 2, false, 0);
    const wing = wingUV(new THREE.ShapeGeometry(sh, 12));
    wing.rotateZ(1.15); // folded right back along the body
    wing.rotateX(Math.PI / 2);
    wing.translate(0.04, 0.12, 0);
    return { ab, front, wing };
  };
  const insectSet = (geo: Geo, abdoTex: THREE.Texture, cap: number, wingTint: string, wingOpacity: number, rim: string, rimK: number, glossy = false) => {
    // bees are furry; a wasp is hard and shiny
    const skin = glossy ? { roughness: 0.28, sheen: 0, clearcoat: 0.8, clearcoatRoughness: 0.2 } : { roughness: 0.6, sheen: 1, sheenRoughness: 0.45 };
    const fuzz = (opts: THREE.MeshPhysicalMaterialParameters) => rimmed(new THREE.MeshPhysicalMaterial({ ...skin, sheenColor: new THREE.Color(rim), ...opts }), rim, rimK);
    const ab = new THREE.InstancedMesh(geo.ab, fuzz({ map: abdoTex }), cap);
    const front = new THREE.InstancedMesh(geo.front, fuzz({ vertexColors: true }), cap);
    const wings = new THREE.InstancedMesh(geo.wing, new THREE.MeshBasicMaterial({ map: wingTex, color: wingTint, transparent: true, opacity: wingOpacity, side: THREE.DoubleSide, depthWrite: false }), cap * 2);
    // a glint of red in the eyes: they read as eyes, and as unfriendly, even small
    const eyes = geo.eyes ? new THREE.InstancedMesh(geo.eyes, new THREE.MeshStandardMaterial({ color: '#1a0402', emissive: new THREE.Color('#ff2a0c'), emissiveIntensity: 0.2, roughness: 0.15 }), cap) : null;
    for (const m of [ab, front, wings, eyes]) { if (!m) continue; m.count = 0; m.frustumCulled = false; scene.add(m); }
    return { ab, front, wings, eyes };
  };
  const swarmTex = stripes(['#1a1208', '#2a1d0e', '#1a1208', '#3a2810', '#1a1208', '#2a1d0e', '#1a1208', '#2a1d0e']); // British black bees: dark, with only a hint of amber
  const bees = insectSet(beeGeo(), swarmTex, caps.bees, '#ffffff', 1, '#ffc865', 0.9);
  const hornets = insectSet(hornetGeo(), stripes(['#160c06', '#d97f24', '#e8902c', '#e8902c', '#160c06', '#160c06', '#b88a2c', '#160c06', '#160c06', '#b88a2c', '#160c06', '#160c06']), caps.hornets, '#d9a66a', 1, '#ff6a2a', 0.45);
  const wasps = insectSet(waspGeo(), stripes(['#120c04', '#f5d000', '#120c04', '#f5d000', '#120c04', '#f5d000', '#120c04', '#f5d000', '#f5d000', '#120c04']), caps.wasps, '#a8946a', 0.95, '#ffe25a', 0.35, true);
  // the yaw that points a model (nose down -z at 0) along (dx, dz)
  const yawOf = (dx: number, dz: number) => Math.atan2(-dx, -dz);
  // one insect, heading `yaw`, banked by `bank`, nose lifted by `pitch`, wings beating
  const putInsect = (set: InsectSet, i: number, x: number, y: number, z: number, scale: number, yaw: number, bank: number, flap: number, pitch = 0) => {
    e3.set(bank, yaw + Math.PI / 2, pitch, 'YXZ'); // the model's nose is +x; +π/2 turns it to -z
    q.setFromEuler(e3);
    m4.compose(v3.set(x, y, z), q, s3.setScalar(scale));
    set.ab.setMatrixAt(i, m4);
    set.front.setMatrixAt(i, m4);
    set.eyes?.setMatrixAt(i, m4);
    const a = 0.15 + (flap * 0.5 + 0.5) * 0.9;
    m4b.makeRotationX(-a);
    set.wings.setMatrixAt(i * 2, m4b.premultiply(m4));
    m4b.makeRotationX(Math.PI + a);
    set.wings.setMatrixAt(i * 2 + 1, m4b.premultiply(m4));
  };

  /** place one from a whole matrix: for bees on the comb, lying in its plane */
  const putMatrix = (set: InsectSet, i: number, m: THREE.Matrix4, flap: number) => {
    set.ab.setMatrixAt(i, m);
    set.front.setMatrixAt(i, m);
    set.eyes?.setMatrixAt(i, m);
    const a = 0.15 + (flap * 0.5 + 0.5) * 0.9;
    m4b.makeRotationX(-a);
    set.wings.setMatrixAt(i * 2, m4b.premultiply(m));
    m4b.makeRotationX(Math.PI + a);
    set.wings.setMatrixAt(i * 2 + 1, m4b.premultiply(m));
  };
  /** how many to draw this frame, and send them to the GPU */
  const commit = (set: InsectSet, n: number) => {
    set.ab.count = set.front.count = n;
    set.wings.count = n * 2;
    if (set.eyes) set.eyes.count = n;
    for (const m of [set.ab, set.front, set.wings, set.eyes]) if (m) m.instanceMatrix.needsUpdate = true;
  };
  return { bees, hornets, wasps, put: putInsect, putMatrix, commit, yawOf };
}
