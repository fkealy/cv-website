// See cards.ts. Every tree and the hedge, from 3 sides, with no lights: what colour it is, then which way it faces.
// The models give the trunk and the shape of the crown, and the leaves are painted on it in dabs: dark ones first, then
// the middle, then the light ones only where the sky gets to. It costs nothing, since it's only ever drawn here.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { CARDS, type Card, SIDES } from '../src/scripts/hive/cards';

const BIG = 1024; // a cell, before it's made small
/** from: how far up the crown starts. Then the dabs: how many, how big, and their colours from dark to light */
const LEAVES: Record<Card, { from: number; n: number; size: number; inks: string[][]; bloom?: string[] }> = {
  oak: { from: 1.05, n: 5200, size: 0.15, inks: [['#2c3f1c', '#33481f', '#263a20'], ['#4d6a28', '#5a762c', '#466330'], ['#86a03c', '#9ab04a', '#7b9a42']] },
  lime: { from: 0.95, n: 5200, size: 0.14, inks: [['#30481d', '#3a5222', '#2a4223'], ['#5d7d2b', '#6b8a30', '#547634'], ['#9db544', '#b0c256', '#8fae4a']] },
  apple: { from: 1.12, n: 4600, size: 0.13, inks: [['#4c5a3a', '#57653f', '#5f6048'], ['#8f9a68', '#c9b3b4', '#d8c4c6'], ['#f6ecec', '#fbf3f1', '#f0dadf', '#ffffff']] },
  hedge: { from: -1, n: 5600, size: 0.12, inks: [['#26381a', '#2f431d', '#22341d'], ['#45612a', '#54702c', '#3f5c30'], ['#7c9840', '#8fa84a', '#6f9040']] },
};
const seeded = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

// one dab: a few leaves from the side of a brush, fanned out
const brush = () => {
  const c = document.createElement('canvas'), N = 128, rnd = seeded(77), x = (c.width = c.height = N * 2, c.getContext('2d')!);
  for (let k = 0; k < 4; k++) {
    x.save(); x.beginPath(); x.rect((k % 2) * N, Math.floor(k / 2) * N, N, N); x.clip(); x.translate((k % 2 + 0.5) * N, (Math.floor(k / 2) + 0.5) * N);
    for (let i = 0; i < 9; i++) {
      const a = rnd() * Math.PI * 2, d = rnd() * 30, l = 19 + rnd() * 13, w = l * (0.38 + rnd() * 0.16), v = Math.round(185 + rnd() * 70);
      x.save(); x.translate(Math.cos(a) * d, Math.sin(a) * d); x.rotate(a + (rnd() - 0.5) * 1.6);
      x.fillStyle = `rgb(${v},${v},${v})`;
      x.beginPath(); x.moveTo(-l, 0); x.quadraticCurveTo(-l * 0.1, -w * 1.5, l, 0); x.quadraticCurveTo(-l * 0.1, w * 1.5, -l, 0); x.fill();
      x.restore();
    }
    x.restore();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  return t;
};

async function go() {
  const loader = new GLTFLoader(), geo: Record<string, THREE.BufferGeometry> = {};
  for (const f of ['trees', 'hedge']) (await loader.loadAsync(`/${f}.glb`)).scene.traverse((m) => { if (m instanceof THREE.Mesh) geo[m.name] = m.geometry; });
  const gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  gl.setPixelRatio(1); gl.setSize(BIG * SIDES, BIG * CARDS.length); gl.autoClear = false; gl.setScissorTest(true);
  const size: Record<string, number[]> = {}, out: string[] = [], tex = brush();
  const at = { uMid: { value: new THREE.Vector3() }, uBy: { value: new THREE.Vector3() }, uDab: { value: tex }, uWay: { value: 0 } };
  const WAY = 'uniform vec3 uMid; uniform vec3 uBy; vec3 way(vec3 n, vec3 p) { if (n.z < 0.0) n = -n; return normalize(n * 0.6 + normalize((p - uMid) / uBy) * 0.8 + vec3(0.0, 0.0, 0.25)) * 0.5 + 0.5; }';
  const wood = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, vertexColors: true, uniforms: at,
    vertexShader: 'varying vec3 vN; varying vec3 vP; varying vec3 vC; void main() { vC = color; vN = mat3(modelMatrix) * normal; vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `${WAY} uniform float uWay; varying vec3 vN; varying vec3 vP; varying vec3 vC; void main() { gl_FragColor = vec4(uWay > 0.5 ? way(normalize(vN), vP) : pow(vC, vec3(1.0 / 2.2)), 1.0); }`,
  });
  const dabs = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: at,
    vertexShader: `attribute vec3 aAt; attribute vec3 aN; attribute vec3 aC; attribute vec4 aK; varying vec2 vUv; varying vec3 vN; varying vec3 vP; varying vec3 vC;
      void main() {
        vec4 w = modelMatrix * vec4(aAt, 1.0); vec2 q = mat2(cos(aK.y), sin(aK.y), -sin(aK.y), cos(aK.y)) * position.xy * aK.x;
        vC = aC; vN = mat3(modelMatrix) * aN; vP = w.xyz; vUv = (uv + vec2(mod(aK.z, 2.0), floor(aK.z / 2.0))) * 0.5;
        // none of it goes off the edge of the card
        gl_Position = projectionMatrix * viewMatrix * (w + vec4(q, 0.0, 0.0));
      }`,
    fragmentShader: `${WAY} uniform sampler2D uDab; uniform float uWay; varying vec2 vUv; varying vec3 vN; varying vec3 vP; varying vec3 vC;
      void main() { vec4 d = texture2D(uDab, vUv); if (d.a < 0.5) discard; gl_FragColor = vec4(uWay > 0.5 ? way(normalize(vN), vP) : vC * d.r, 1.0); }`,
  });
  const v = new THREE.Vector3(), all: Record<string, THREE.Object3D[]> = {};
  CARDS.forEach((name, row) => {
    const g = geo[name].toNonIndexed(), L = LEAVES[name], rnd = seeded(4001 + row * 97), p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color;
    const tri = (i: number) => [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(p as THREE.BufferAttribute, i * 3 + k));
    // the smooth lumps of the crown: the single leaves on the model are left off, and so's the wood
    const faces: { t: THREE.Vector3[]; n: THREE.Vector3; a: number }[] = [], keep: number[] = [];
    for (let i = 0; i < p.count / 3; i++) {
      const t = tri(i), low = Math.max(...t.map((x) => x.y)), mid = t[0].clone().add(t[1]).add(t[2]).divideScalar(3);
      const a = t[1].clone().sub(t[0]).cross(t[2].clone().sub(t[0])).length() / 2, nn = v.set(0, 0, 0).clone();
      for (let k = 0; k < 3; k++) nn.add(new THREE.Vector3().fromBufferAttribute(n as THREE.BufferAttribute, i * 3 + k));
      const r = c.getX(i * 3), gr = c.getY(i * 3), b = c.getZ(i * 3), brown = name === 'apple' ? low < L.from : r > gr * 1.05 && r > b;
      if (brown || low < L.from) { if (name !== 'hedge') keep.push(i); continue; }
      faces.push({ t, n: nn.normalize(), a });
    }
    const trunk = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'color'] as const) { const from = g.attributes[k]; trunk.setAttribute(k, new THREE.Float32BufferAttribute(keep.flatMap((i) => [0, 1, 2].flatMap((j) => [from.getX(i * 3 + j), from.getY(i * 3 + j), from.getZ(i * 3 + j)])), 3)); }
    const sum = faces.reduce((s, f) => s + f.a, 0), ends: number[] = [];
    faces.reduce((s, f) => (ends.push(s + f.a), s + f.a), 0);
    const aAt: number[] = [], aN: number[] = [], aC: number[] = [], aK: number[] = [], col = new THREE.Color();
    const lo = Math.min(...faces.flatMap((f) => f.t.map((x) => x.y))), hi = Math.max(...faces.flatMap((f) => f.t.map((x) => x.y)));
    for (let i = 0; i < L.n; i++) {
      const pickAt = rnd() * sum, f = faces[ends.findIndex((e) => e >= pickAt)] ?? faces[0];
      let u = rnd(), w = rnd();
      if (u + w > 1) { u = 1 - u; w = 1 - w; }
      const q = f.t[0].clone().addScaledVector(f.t[1].clone().sub(f.t[0]), u).addScaledVector(f.t[2].clone().sub(f.t[0]), w);
      // how much sky it sees: which way it faces, and how high up it is
      const sky = f.n.y * 0.62 + ((q.y - lo) / (hi - lo)) * 0.55 - 0.12 + (rnd() - 0.5) * 0.5;
      const ink = i < L.n * 0.34 ? 0 : sky > 0.42 ? 2 : sky > -0.05 ? 1 : 0;
      q.addScaledVector(f.n, [0.0, 0.045, 0.085][ink] * (0.6 + rnd() * 0.9));
      const s = L.size * (0.75 + rnd() * 0.6) * (ink === 2 ? 0.82 : ink ? 1 : 1.3);
      const inks = L.inks[ink];
      col.setStyle(inks[Math.floor(rnd() * inks.length)], THREE.LinearSRGBColorSpace).offsetHSL((rnd() - 0.5) * 0.025, 0, (rnd() - 0.5) * 0.05);
      aAt.push(q.x, q.y, q.z); aN.push(f.n.x, f.n.y, f.n.z); aC.push(col.r, col.g, col.b); aK.push(s, rnd() * 6.283, Math.floor(rnd() * 4), ink);
    }
    const d = new THREE.InstancedBufferGeometry(), one = new THREE.PlaneGeometry(2, 2);
    d.index = one.index; d.setAttribute('position', one.attributes.position); d.setAttribute('uv', one.attributes.uv); d.instanceCount = L.n;
    for (const [k, a, z] of [['aAt', aAt, 3], ['aN', aN, 3], ['aC', aC, 3], ['aK', aK, 4]] as const) d.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(a), z));
    let r = 0, top = 0, foot = 0;
    for (let i = 0; i < L.n; i++) { const s = aK[i * 4] * 0.8; r = Math.max(r, Math.hypot(aAt[i * 3], aAt[i * 3 + 2]) + s); top = Math.max(top, aAt[i * 3 + 1] + s); foot = Math.min(foot, aAt[i * 3 + 1] - s); }
    for (const y of trunk.attributes.position.count ? Array.from({ length: trunk.attributes.position.count }, (_, i) => trunk.attributes.position.getY(i)) : []) foot = Math.min(foot, y);
    size[name] = [r, Math.max(foot, -0.12), top].map((x) => Math.round(x * 1000) / 1000);
    const a = new THREE.Mesh(trunk, wood), b = new THREE.Mesh(d, dabs);
    b.frustumCulled = false;
    all[name] = [a, b];
  });
  for (const pass of [0, 1]) {
    at.uWay.value = pass;
    gl.setClearColor(0, 0); gl.setScissor(0, 0, BIG * SIDES, BIG * CARDS.length); gl.clear();
    CARDS.forEach((name, row) => {
      const [r, foot, top] = size[name], h = top - foot;
      at.uMid.value.set(0, foot + h * (name === 'hedge' ? 0.3 : 0.62), 0);
      at.uBy.value.set(r, h * (name === 'hedge' ? 0.7 : 0.4), r);
      const cam = new THREE.OrthographicCamera(-r, r, top, foot, 0.1, r * 4 + 1);
      cam.position.z = r * 2 + 0.5;
      const scene = new THREE.Scene(), m = new THREE.Group();
      m.add(...all[name]); scene.add(m);
      for (let k = 0; k < SIDES; k++) {
        m.rotation.y = (k / SIDES) * Math.PI * 2;
        gl.setViewport(k * BIG, row * BIG, BIG, BIG); gl.setScissor(k * BIG, row * BIG, BIG, BIG); // from the bottom, like a picture's own up and down
        gl.render(scene, cam);
      }
    });
    out.push(gl.domElement.toDataURL('image/png'));
  }
  return JSON.stringify({ size, out });
}
Object.assign(window, { go });
