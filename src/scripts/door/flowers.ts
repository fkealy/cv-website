// The flowers the bees work, built close-up: white clover heads made of
// florets with their three-leaf leaves, buttercups as glossy cups, bramble's
// five crinkled petals on a leafy cane, and red clover. Each species is two
// instanced meshes, the head (tinted paler as it's drunk dry) and the stem
// and leaves, and both sway in the same breeze in the vertex shader.
import * as THREE from 'three';
import { toon, paint, merge, stick, U } from './view';
import { HX, HY } from './rules';
import { HEAD_H, type Head, type Kind, type Patch } from './meadow';

const wx = (px: number) => (px - HX) * U;
const wz = (py: number) => (py - HY) * U;

/** points spread evenly over a sphere */
const fib = (n: number) => Array.from({ length: n }, (_, i) => {
  const y = 1 - (i / (n - 1)) * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996;
  return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
});
const UP = new THREE.Vector3(0, 1, 0);

/** a ball of little tube florets, pale at the top and going brown where the old ones droop */
function floretHead(H: number, R: number, top: string, mid: string, old: string) {
  const parts: THREE.BufferGeometry[] = [paint(new THREE.SphereGeometry(R * 0.7, 8, 6).translate(0, H, 0), mid)];
  for (const p of fib(30)) {
    if (p.y < -0.75) continue;
    const g = new THREE.ConeGeometry(R * 0.22, R * 0.65, 4).translate(0, R * 0.7, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, new THREE.Vector3(p.x, p.y < -0.3 ? p.y - 0.5 : p.y, p.z).normalize()));
    parts.push(paint(g.translate(0, H, 0), p.y > 0.2 ? top : p.y > -0.35 ? mid : old));
  }
  return merge(parts);
}
/** a clover leaf: three round leaflets, each with the pale chevron */
function trefoil(y: number, size: number, dark: string, pale: string) {
  const parts: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 3; k++) {
    const g = new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2).scale(size, 1, size * 0.8).translate(size * 0.95, 0, 0);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i); pos.setY(i, -Math.pow((x - size) / size, 2) * size * 0.15); }
    g.rotateZ(0.18).rotateY((k * Math.PI * 2) / 3);
    parts.push(paint(g.translate(0, y, 0), (x, _y, z) => { const r = Math.hypot(x, z) / (size * 1.9); return r > 0.38 && r < 0.55 ? pale : dark; }));
  }
  return merge(parts);
}
/** a petal: a rounded blade from the middle out, cupped up by `cup` */
function petal(len: number, wid: number, cup: number, col: string | ((x: number, y: number, z: number) => string), ang: number) {
  const g = new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2).scale(len / 2, 1, wid / 2).translate(len / 2, 0, 0);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i); pos.setY(i, (x / len) * (x / len) * cup + Math.abs(z) * cup * 0.4); }
  return paint(g.rotateY(ang), col);
}

type Spec = { head: THREE.BufferGeometry; stalk: THREE.BufferGeometry; dry: string; base: string };
function specs(): Record<Kind, Spec> {
  // white clover: a floret ball on a bare stalk; the trefoils come up separately from the runner
  const cH = HEAD_H.clover;
  const clover: Spec = {
    head: floretHead(cH, 0.03, '#fdfbf4', '#f3e4d6', '#c9a676'),
    stalk: merge([stick([0, 0, 0], [0.004, cH - 0.02, 0], 0.0045, '#6a9a3e'), trefoil(0.035, 0.016, '#4f8a33', '#a9cf7a'), trefoil(0.05, 0.013, '#467d2d', '#9fc36f').rotateY(1.1)]),
    dry: '#b8a07a', base: '#ffffff',
  };
  // buttercup: five glossy petals cupped round a green knot of stamens
  const bH = HEAD_H.buttercup;
  const bHead: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 5; k++) bHead.push(petal(0.034, 0.03, 0.022, (x, _y, z) => (Math.hypot(x, z) < 0.012 ? '#f2b705' : '#ffd61f'), (k * Math.PI * 2) / 5).translate(0, bH, 0));
  bHead.push(paint(new THREE.SphereGeometry(0.009, 8, 6).translate(0, bH + 0.006, 0), '#c6cf3e'));
  for (const p of fib(10)) if (p.y > 0) bHead.push(paint(new THREE.SphereGeometry(0.0028, 4, 3).translate(p.x * 0.011, bH + 0.008 + p.y * 0.006, p.z * 0.011), '#e8a800'));
  const lobe = (a: number) => paint(new THREE.IcosahedronGeometry(1, 0).scale(0.02, 0.004, 0.012).translate(0.022, 0, 0).rotateY(a), '#4b8530');
  const buttercup: Spec = {
    head: merge(bHead),
    stalk: merge([stick([0, 0, 0], [0.01, bH * 0.5, 0], 0.005, '#5f9339'), stick([0.01, bH * 0.5, 0], [0, bH, 0], 0.0045, '#5f9339'), merge([lobe(0), lobe(2.1), lobe(4.2)]).translate(0.008, bH * 0.35, 0)]),
    dry: '#c9b25a', base: '#ffffff',
  };
  // bramble: five round, slightly crinkled petals, white flushed pink, with a ring of stamens; on a dark cane with leaves in threes
  const rH = HEAD_H.bramble;
  const rHead: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 5; k++) rHead.push(petal(0.04, 0.036, 0.006, (x, _y, z) => (Math.hypot(x, z) < 0.012 ? '#f2d3dc' : '#fdf3f5'), (k * Math.PI * 2) / 5 + 0.3));
  rHead.push(paint(new THREE.SphereGeometry(0.009, 8, 6).scale(1, 0.6, 1), '#b8c25a'));
  rHead.push(paint(new THREE.TorusGeometry(0.012, 0.0035, 4, 14).rotateX(Math.PI / 2).translate(0, 0.004, 0), '#ead27d'));
  const rh = merge(rHead).rotateZ(0.35).translate(0, rH, 0);
  const leaflet = (a: number, y: number, s: number) => paint(new THREE.IcosahedronGeometry(1, 0).scale(0.026 * s, 0.004, 0.015 * s).translate(0.028 * s, 0, 0).rotateY(a).translate(0, y, 0), '#3f6b2c');
  const bramble: Spec = {
    head: rh,
    stalk: merge([
      stick([0, 0, 0], [0.03, rH * 0.55, 0], 0.007, '#6d4a3a'), stick([0.03, rH * 0.55, 0], [0.006, rH, 0], 0.006, '#6d4a3a'),
      leaflet(0.3, rH * 0.4, 1.2), leaflet(1.4, rH * 0.4, 1), leaflet(-0.8, rH * 0.4, 1), leaflet(2.6, rH * 0.7, 1), leaflet(3.7, rH * 0.7, 0.9),
    ]),
    dry: '#b9a38e', base: '#ffffff',
  };
  // red clover: a bigger, pinker floret head with a pair of leaves tucked under it
  const kH = HEAD_H.redclover;
  const redclover: Spec = {
    head: floretHead(kH, 0.036, '#e58db1', '#c9558c', '#8a4a5e'),
    stalk: merge([stick([0, 0, 0], [0, kH - 0.02, 0], 0.005, '#5f8f3a'), trefoil(kH - 0.03, 0.02, '#4d8232', '#a2c877').rotateY(0.4)]),
    dry: '#a8807a', base: '#ffffff',
  };
  // ox-eye daisy: a ring of long white rays round a domed yellow middle, on a tall stem with toothed leaves low down
  const dH = HEAD_H.daisy;
  const dHead: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 16; k++) dHead.push(petal(0.042, 0.011, 0.004 - (k % 2) * 0.003, '#fdfcf6', (k * Math.PI * 2) / 16 + (k % 2) * 0.1).translate(0, (k % 2) * 0.002, 0));
  dHead.push(paint(new THREE.SphereGeometry(0.014, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 1), (_x, y) => (y > 0.005 ? '#f7c21a' : '#e6a50c')));
  const daisyLeaf = (a: number, y: number) => paint(new THREE.IcosahedronGeometry(1, 0).scale(0.03, 0.004, 0.008).translate(0.03, 0, 0).rotateZ(0.3).rotateY(a).translate(0, y, 0), '#4a7f2f');
  const daisy: Spec = {
    head: merge(dHead).rotateZ(0.15).translate(0, dH, 0),
    stalk: merge([stick([0, 0, 0], [0.012, dH * 0.6, 0], 0.004, '#5e8f37'), stick([0.012, dH * 0.6, 0], [0, dH, 0], 0.0035, '#5e8f37'), daisyLeaf(0, 0.02), daisyLeaf(2.2, 0.03), daisyLeaf(4.1, 0.015), daisyLeaf(1.1, dH * 0.45)]),
    dry: '#c9bf9a', base: '#ffffff',
  };
  for (const s of [clover, buttercup, bramble, redclover, daisy]) { s.head.computeVertexNormals(); s.stalk.computeVertexNormals(); }
  return { clover, buttercup, bramble, redclover, daisy };
}

/** the breeze: everything leans with its height squared, so stems bend and heads nod */
const swayMat = (time: { value: number }, extra: THREE.MeshToonMaterialParameters = {}) => {
  const m = toon({ side: THREE.DoubleSide, ...extra });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = time;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec2 ip = vec2(0.);
      #ifdef USE_INSTANCING
        ip = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
      #endif
      float sw = sin(uTime * 1.7 + ip.x * 4. + ip.y * 3.) * 0.6 + sin(uTime * 0.8 + ip.y * 2.) * 0.4;
      float bend = transformed.y * transformed.y * 3.0;
      transformed.x += sw * bend;
      transformed.z += sw * 0.35 * bend;`);
  };
  return m;
};

export function buildFlowers(scene: THREE.Scene, patches: Patch[]) {
  const time = { value: 0 };
  const S = specs();
  const kinds = Object.keys(S) as Kind[];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), e = new THREE.Euler();
  const col = new THREE.Color(), dryC = new THREE.Color();
  const sets: { kind: Kind; heads: Head[]; mesh: THREE.InstancedMesh; last: Float32Array }[] = [];
  for (const kind of kinds) {
    const heads = patches.filter((p) => p.kind === kind).flatMap((p) => p.heads);
    if (!heads.length) continue;
    const mat = swayMat(time);
    const headMesh = new THREE.InstancedMesh(S[kind].head, mat, heads.length);
    const stalkMesh = new THREE.InstancedMesh(S[kind].stalk, swayMat(time), heads.length);
    heads.forEach((h, i) => {
      const k = h.h / HEAD_H[kind];
      m.compose(v.set(wx(h.x), 0, wz(h.y)), q.setFromEuler(e.set(0, h.turn, 0)), s.set(k, k, k));
      headMesh.setMatrixAt(i, m); stalkMesh.setMatrixAt(i, m);
      headMesh.setColorAt(i, col.set(S[kind].base));
    });
    headMesh.castShadow = stalkMesh.castShadow = false;
    scene.add(headMesh, stalkMesh);
    sets.push({ kind, heads, mesh: headMesh, last: new Float32Array(heads.length).fill(1) });
  }
  // a lusher green under each patch
  for (const p of patches) {
    const under = new THREE.Mesh(new THREE.CircleGeometry(p.r * U * 1.2, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#5f9438', transparent: true, opacity: 0.25, depthWrite: false }));
    under.position.set(wx(p.x), 0.004, wz(p.y)); under.scale.z = 0.85;
    scene.add(under);
  }

  /** each frame: the breeze, and heads fading as they're drunk dry */
  const update = (t: number) => {
    time.value = t;
    for (const st of sets) {
      let dirty = false;
      st.heads.forEach((h, i) => {
        const n = Math.round(h.nectar * 20) / 20;
        if (n === st.last[i]) return;
        st.last[i] = n; dirty = true;
        col.set(S[st.kind].base).lerp(dryC.set(S[st.kind].dry), (1 - n) * 0.7);
        st.mesh.setColorAt(i, col);
      });
      if (dirty && st.mesh.instanceColor) st.mesh.instanceColor.needsUpdate = true;
    }
  };
  return { update };
}
