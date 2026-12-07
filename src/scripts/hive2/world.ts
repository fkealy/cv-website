// The v2 meadow: one round field, seen from the keeper's height down to the
// hive entrance. North is -z, east is +x. The sun comes up in the east and
// goes round through the south. The wind blows from the south-west, as it
// mostly does in Britain, so the thick stretch of hedge on that side is the
// shelter. Everything you haven't found yet sits under mist.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { paintGeo } from './insects';

export const FIELD_R = 34; // the open meadow, inside the hedge
const HEDGE_R = 37;
const GATE = Math.PI / 2; // the gate's in the south: +z
export const WIND_FROM = (Math.PI * 3) / 4; // from the south-west, as atan2(z, x): 0 east, π/2 south, π west

export type Patch = { name: string; latin: string; x: number; z: number; r: number; col: string; found: boolean };

let seed = 11;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const rand = (a: number, b: number) => a + rnd() * (b - a);
const UP = new THREE.Vector3(0, 1, 0);
const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), col = new THREE.Color();

const MAX_OPEN = 8;

export function createWorld(scene: THREE.Scene, env: THREE.Texture) {
  void env; // the room light fills in shadows, and the sun's shade is part of the game here: the meadow is lit by sun and sky alone
  const wind = { value: 0 };
  const windDir = new THREE.Vector2(Math.cos(WIND_FROM + Math.PI), Math.sin(WIND_FROM + Math.PI)); // the way it blows, in x/z

  // ---- light: a low sun that throws real shadows, and the sky ----
  const hemi = new THREE.HemisphereLight('#8f88c8', '#6b5a26', 1.2);
  const sun = new THREE.DirectionalLight('#fff1da', 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera as THREE.OrthographicCamera;
  sc.left = sc.bottom = -44; sc.right = sc.top = 44; sc.near = 1; sc.far = 160;
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.04;
  scene.add(hemi, sun, sun.target);
  const skyU = { uTop: { value: new THREE.Color('#5d86c4') }, uHorizon: { value: new THREE.Color('#f3d9b0') }, uGround: { value: new THREE.Color('#2a2a1a') }, uSun: { value: new THREE.Vector3(1, 0.3, 0) }, uGlow: { value: new THREE.Color('#ffc46a') } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), new THREE.ShaderMaterial({
    uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uGround; uniform vec3 uSun; uniform vec3 uGlow; varying vec3 vP;
      void main(){
        float h = vP.y;
        vec3 c = h > 0.0 ? mix(uHorizon, uTop, pow(clamp(h * 2.2, 0.0, 1.0), 0.7)) : mix(uHorizon, uGround, clamp(-h * 6.0, 0.0, 1.0));
        // the sun's glow: a wide warm wash low on its side of the sky, and a tight bright halo
        float d = max(dot(normalize(vP), normalize(uSun)), 0.0);
        c += uGlow * (pow(d, 6.0) * 0.45 + pow(d, 60.0) * 0.9) * (1.0 - smoothstep(0.0, 0.6, h) * 0.5);
        c += uGlow * pow(d, 900.0) * 3.0;
        gl_FragColor = vec4(c, 1.0);
      }`,
  }));
  scene.add(sky);
  scene.fog = new THREE.Fog('#cfc3a4', 42, 170); // a warm haze, so the far woods go soft and gold

  // the breeze, in the shader: taller things sway more, from the ground up
  const windy = <M extends THREE.Material>(mat: M, k: number) => {
    mat.onBeforeCompile = (sh: { uniforms: Record<string, unknown>; vertexShader: string }) => {
      sh.uniforms.uWind = wind;
      sh.vertexShader = 'uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 wp = instanceMatrix[3].xyz;
        #else
          vec3 wp = vec3(0.0);
        #endif
        float sway = sin(uWind * 1.3 + wp.x * 0.31 + wp.z * 0.23) + 0.45 * sin(uWind * 2.7 + wp.x * 0.83 - wp.z * 0.4);
        float hh = max(position.y, 0.0);
        transformed.x += (sway * 0.6 + 0.7) * ${(0.06 * k * windDir.x).toFixed(3)} * hh * hh;
        transformed.z += (sway * 0.6 + 0.7) * ${(0.06 * k * windDir.y).toFixed(3)} * hh * hh;`);
    };
    mat.customProgramCacheKey = () => `v2-windy-${k}`;
    return mat;
  };

  // ---- the ground ----
  const groundTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 1024;
    const g = c.getContext('2d')!;
    g.fillStyle = '#5e7a2e';
    g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 9000; i++) {
      const x = rnd() * 1024, y = rnd() * 1024;
      g.strokeStyle = `hsl(${72 + rnd() * 30}, ${40 + rnd() * 20}%, ${28 + rnd() * 14}%)`;
      g.lineWidth = 1 + rnd() * 2;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 6, y - 6 - rnd() * 14); g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(40, 40);
    t.anisotropy = 8;
    return t;
  })();
  const groundGeo = new THREE.PlaneGeometry(320, 320, 160, 160);
  {
    // the meadow's broad drifts of light and dark, and the fields past the hedge a flatter, browner green
    const p = groundGeo.attributes.position as THREE.BufferAttribute;
    const c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = -p.getY(i);
      const n = 0.5 + 0.22 * Math.sin(x * 0.085 + Math.sin(z * 0.05) * 2) + 0.18 * Math.sin(z * 0.11 + x * 0.03) + 0.1 * Math.sin((x + z) * 0.23);
      const out = THREE.MathUtils.smoothstep(Math.hypot(x, z), HEDGE_R, HEDGE_R + 6);
      c.set([(0.8 + n * 0.55) * (1 - out * 0.2), (0.8 + n * 0.4) * (1 - out * 0.3), (0.66 + n * 0.18) * (1 - out * 0.4)], i * 3);
    }
    groundGeo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  }
  const ground = new THREE.Mesh(groundGeo, new THREE.MeshStandardMaterial({ map: groundTex, vertexColors: true, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // ---- grass tufts ----
  const TUFTS = 6000;
  const tuftGeo = (() => {
    const pos: number[] = [], cols: number[] = [];
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + rand(-0.4, 0.4);
      const lean = rand(0.15, 0.4), w = 0.03, cx = Math.cos(a), cz = Math.sin(a), h = rand(0.6, 1);
      pos.push(-cz * w, 0, cx * w, cz * w, 0, -cx * w, cx * lean, h, cz * lean);
      cols.push(0.14, 0.17, 0.06, 0.14, 0.17, 0.06, 0.86, 0.78, 0.36);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    g.computeVertexNormals();
    return g;
  })();
  const tufts = new THREE.InstancedMesh(tuftGeo, windy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }), 0.8), TUFTS);
  for (let i = 0; i < TUFTS; i++) {
    const a = rand(0, Math.PI * 2), r = Math.sqrt(rnd()) * (HEDGE_R - 1);
    const w = rand(0.5, 0.9);
    q.setFromAxisAngle(UP, rand(0, 6.3));
    m4.compose(v3.set(Math.cos(a) * r, 0, Math.sin(a) * r), q, s3.set(w, rand(0.14, 0.4), w));
    tufts.setMatrixAt(i, m4);
    tufts.setColorAt(i, col.setHSL(rand(0.14, 0.24), rand(0.4, 0.62), rand(0.36, 0.56)));
  }
  tufts.frustumCulled = false;
  scene.add(tufts);

  // ---- flowers: a scatter everywhere, and thick in the patches the bees work ----
  const patches: Patch[] = [
    { name: 'White clover', latin: 'Trifolium repens', x: 9, z: 17, r: 5, col: '#f4f0e6', found: true },
    { name: 'Knapweed', latin: 'Centaurea nigra', x: 21, z: -17, r: 6, col: '#b06ad0', found: false },
    { name: 'Bramble', latin: 'Rubus fruticosus', x: -17, z: -25, r: 6.5, col: '#f6dbe6', found: false },
  ];
  const petalHead = (r: number, n: number, y: number) => {
    const ps: THREE.BufferGeometry[] = [];
    for (let i = 0; i < n; i++) {
      const p = new THREE.CircleGeometry(r * 0.32, 5);
      p.scale(1, 1.9, 1); p.translate(0, r * 0.55, 0); p.rotateZ((i / n) * Math.PI * 2); p.rotateX(-Math.PI / 2 + 0.25);
      ps.push(paintGeo(p, '#ffffff'));
    }
    const c = new THREE.SphereGeometry(r * 0.3, 6, 4);
    c.scale(1, 0.6, 1);
    ps.push(paintGeo(c, '#e8a92a'));
    ps.forEach((g) => g.translate(0, y, 0));
    return ps;
  };
  const stem = paintGeo(new THREE.CylinderGeometry(0.013, 0.016, 1, 4).translate(0, 0.5, 0), '#4f6a2a');
  const flowerGeo = (() => {
    const m = mergeGeometries([stem, ...petalHead(0.16, 7, 1)].map((g) => { g.deleteAttribute('normal'); return g.index ? g.toNonIndexed() : g; }))!;
    m.computeVertexNormals();
    return m;
  })();
  const FLOWERS = 1500;
  const flowers = new THREE.InstancedMesh(flowerGeo, windy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), 1), FLOWERS);
  let fi = 0;
  const flower = (x: number, z: number, h: number, c: string) => {
    if (fi >= FLOWERS) return;
    q.setFromAxisAngle(UP, rand(0, 6.3));
    m4.compose(v3.set(x, 0, z), q, s3.set(1.2, h, 1.2));
    flowers.setMatrixAt(fi, m4);
    flowers.setColorAt(fi, col.set(c).multiplyScalar(0.72));
    fi++;
  };
  for (const p of patches) for (let i = 0; i < 300; i++) { const a = rand(0, 6.3), r = Math.sqrt(rnd()) * p.r; flower(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r, rand(0.25, 0.7), p.col); }
  while (fi < FLOWERS) { const a = rand(0, 6.3), r = Math.sqrt(rnd()) * FIELD_R; flower(Math.cos(a) * r, Math.sin(a) * r, rand(0.2, 0.6), ['#f4f0e6', '#f6d6e4', '#f7e08a', '#ffffff'][fi % 4]); }
  flowers.frustumCulled = false;
  scene.add(flowers);

  // ---- the hedge, the copse on the east side, and trees past the hedge ----
  const jitter = (g: THREE.BufferGeometry, k: number) => {
    const p = g.attributes.position as THREE.BufferAttribute, sd = rand(0, 100);
    const n = (x: number, y: number, z: number) => { const s = Math.sin((x * 12.99 + y * 78.23 + z * 37.72) * 3.1 + sd) * 43758.5; return (s - Math.floor(s)) * 2 - 1; };
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 1 + n(x, y, z) * k; p.setXYZ(i, x * f, y * f, z * f); }
    return g;
  };
  const lumps = (n: number, spread: number, rad: number, y: number, detail: number) => Array.from({ length: n }, (_, k) => {
    const b = jitter(new THREE.IcosahedronGeometry(rad * (k ? rand(0.65, 0.95) : 1), detail), 0.1);
    if (k) b.translate(rand(-spread, spread), y + rand(-0.2, 0.35) * rad, rand(-spread, spread) * 0.7); else b.translate(0, y, 0);
    return b;
  });
  const leafy = (parts: THREE.BufferGeometry[], dark: string, light: string) => {
    const g = mergeVertices(mergeGeometries(parts.map((p) => { for (const a of Object.keys(p.attributes)) if (a !== 'position') p.deleteAttribute(a); return p.index ? p.toNonIndexed() : p; }))!, 1e-4);
    g.computeVertexNormals(); g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    const pos = g.attributes.position as THREE.BufferAttribute, nor = g.attributes.normal as THREE.BufferAttribute;
    const c = new Float32Array(pos.count * 3), a = new THREE.Color(dark), b = new THREE.Color(light);
    for (let i = 0; i < pos.count; i++) {
      const h = (pos.getY(i) - min.y) / (max.y - min.y || 1);
      const k = THREE.MathUtils.clamp(h * 0.55 + (nor.getY(i) * 0.5 + 0.5) * 0.55 - 0.1, 0, 1);
      col.copy(a).lerp(b, k * k);
      c.set([col.r, col.g, col.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return g.toNonIndexed();
  };
  const bushGeo = leafy(lumps(5, 0.55, 0.55, 0.42, 1), '#1a2a10', '#b8b452');
  const treeGeo = (() => {
    const crown = leafy(lumps(7, 0.75, 0.7, 1.95, 2), '#172610', '#c9c25c');
    const trunk = paintGeo(new THREE.CylinderGeometry(0.09, 0.17, 1.6, 7).translate(0, 0.8, 0), '#3b2a1c');
    return mergeGeometries([crown, trunk.toNonIndexed()])!;
  })();
  const leafMat = windy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 0.12);
  const hedge = new THREE.InstancedMesh(bushGeo, leafMat, 320);
  const trees = new THREE.InstancedMesh(treeGeo, leafMat, 160);
  hedge.count = trees.count = 0;
  for (const m of [hedge, trees]) { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); }
  const put = (m: THREE.InstancedMesh, x: number, z: number, sx: number, sy: number, c: string) => {
    q.setFromAxisAngle(UP, rand(0, 6.3));
    m4.compose(v3.set(x, 0, z), q, s3.set(sx, sy, sx));
    m.setMatrixAt(m.count, m4);
    m.setColorAt(m.count, col.set(c));
    m.count++;
  };
  // the hedge: right round, with a gap for the gate, and thick and tall on the south-west where the wind comes from
  const swAt = (a: number) => Math.max(0, Math.cos(a - WIND_FROM)); // 1 facing the wind
  for (let i = 0; i < 260; i++) {
    const a = (i / 260) * Math.PI * 2;
    if (Math.abs(Math.atan2(Math.sin(a - GATE), Math.cos(a - GATE))) < 0.07) continue;
    const thick = 1 + swAt(a) ** 2 * 0.8, r = HEDGE_R + Math.sin(a * 5.1) * 0.6 + rand(-0.4, 0.4);
    const w = rand(1.6, 2.4) * thick;
    put(hedge, Math.cos(a) * r, Math.sin(a) * r, w, w * rand(0.75, 1.05) * thick, '#ffffff');
  }
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + rand(-0.1, 0.1);
    if (Math.abs(Math.atan2(Math.sin(a - GATE), Math.cos(a - GATE))) < 0.25) continue;
    const s = rand(2.6, 3.8);
    put(trees, Math.cos(a) * (HEDGE_R + 1.5), Math.sin(a) * (HEDGE_R + 1.5), s, s, '#ffffff');
  }
  // the copse, just inside the east hedge: its morning shade falls west across the meadow
  const COPSE = { x: 24, z: 2 };
  const copse: { x: number; z: number; s: number }[] = [];
  for (let i = 0; i < 9; i++) {
    const x = COPSE.x + rand(-3, 3), z = COPSE.z + rand(-4.5, 4.5), s = rand(1.9, 2.5);
    copse.push({ x, z, s });
    put(trees, x, z, s, s * rand(1, 1.2), '#e8f0dc');
  }
  // farmland and woods beyond, to the horizon
  for (let i = 0; i < 130; i++) {
    const a = rand(0, 6.3), r = rand(HEDGE_R + 10, 150), s = rand(2.4, 4);
    put(trees, Math.cos(a) * r, Math.sin(a) * r, s, s, '#c8d2b0');
  }
  for (let i = 0; i < 50; i++) {
    const a = rand(0, 6.3), r = rand(HEDGE_R + 20, 140), w = rand(1.6, 2.4);
    put(hedge, Math.cos(a) * r, Math.sin(a) * r, w * 2, w, '#c8d2b0');
  }

  // ---- the windsock, by the gate: which way the wind's coming from, at a glance ----
  const sock = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 3.4, 6).translate(0, 1.7, 0), new THREE.MeshStandardMaterial({ color: '#d8d4c8', roughness: 0.6 }));
  pole.castShadow = true;
  const sockTex = (() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 8;
    const x = c.getContext('2d')!;
    for (let i = 0; i < 5; i++) { x.fillStyle = i % 2 ? '#f4f1ea' : '#e05a1c'; x.fillRect(i * 12.8, 0, 13, 8); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const cloth = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.26, 1.3, 12, 6, true).rotateZ(Math.PI / 2).translate(0.65, 0, 0), new THREE.MeshStandardMaterial({ map: sockTex, side: THREE.DoubleSide, roughness: 0.8 }));
  // UVs run round a cylinder; turn them so the stripes go along it
  {
    const uv = cloth.geometry.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, 1 - uv.getY(i), uv.getX(i));
  }
  const sockArm = new THREE.Group();
  sockArm.position.y = 3.3;
  sockArm.add(cloth);
  sock.add(pole, sockArm);
  sock.position.set(5, 0, HEDGE_R - 3);
  scene.add(sock);

  // ---- seeds and fluff on the breeze: the wind, wherever you're looking ----
  const MOTES = 260;
  const moteGeo = new THREE.BufferGeometry();
  const motePos = new Float32Array(MOTES * 3), moteSeed = Array.from({ length: MOTES }, () => ({ x: rand(-16, 16), z: rand(-16, 16), y: rand(0.3, 3.2), ph: rand(0, 6.3), sp: rand(0.7, 1.3) }));
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const fluff = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const x = c.getContext('2d')!;
    const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.6)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 32, 32);
    return new THREE.CanvasTexture(c);
  })();
  const motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({ color: '#fff6e0', map: fluff, size: 0.06, transparent: true, opacity: 0.8, depthWrite: false }));
  motes.frustumCulled = false;
  scene.add(motes);
  const focus = new THREE.Vector2(0, 20);

  // ---- the mist: everything not yet found ----
  const openU = { value: Array.from({ length: MAX_OPEN }, () => new THREE.Vector4(0, 0, 0, 0)) };
  const mistT = { value: 0 };
  const mistCol = { value: new THREE.Color('#e8e4da') };
  const mistMat = (k: number) => new THREE.ShaderMaterial({
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uOpen: openU, uT: mistT, uCol: mistCol, uK: { value: k } },
    transparent: true, depthWrite: false, fog: true,
    vertexShader: `varying vec2 vXZ;
      #include <fog_pars_vertex>
      void main(){
        vec4 w = modelMatrix * vec4(position, 1.0);
        vXZ = w.xz;
        vec4 mvPosition = viewMatrix * w;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform vec4 uOpen[${MAX_OPEN}]; uniform float uT; uniform vec3 uCol; uniform float uK; varying vec2 vXZ;
      #include <fog_pars_fragment>
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){
        float open = 0.0;
        for (int i = 0; i < ${MAX_OPEN}; i++) { vec4 o = uOpen[i]; if (o.z <= 0.0) continue; float d = length(vXZ - o.xy); open = max(open, (1.0 - smoothstep(o.z * 0.7, o.z, d)) * o.w); }
        vec2 p = vXZ * 0.08 + vec2(uT * 0.02 * uK, uT * 0.011);
        float cl = n(p) * 0.55 + n(p * 2.3 + 4.0) * 0.3 + n(p * 5.1 - 2.0) * 0.15;
        float edge = smoothstep(${(HEDGE_R + 6).toFixed(1)}, ${(HEDGE_R + 1).toFixed(1)}, length(vXZ)); // the mist is over the meadow, not the whole county
        float a = (1.0 - open) * mix(0.06, 0.32, cl) * edge * (0.6 + uK * 0.4); // thin enough to make out shapes under it
        gl_FragColor = vec4(uCol * mix(0.92, 1.05, cl), a);
        #include <fog_fragment>
      }`,
  });
  const mists = [0.15, 1.1, 2.6, 4.6].map((y, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(90, 90).rotateX(-Math.PI / 2), mistMat(1 - i * 0.2));
    m.position.y = y;
    m.renderOrder = 2 + i;
    scene.add(m);
    return m;
  });
  type Opening = { x: number; z: number; r: number; k: number; to: number };
  const openings: Opening[] = [];
  const open = (x: number, z: number, r: number, now = false) => {
    if (openings.length >= MAX_OPEN) openings.shift();
    openings.push({ x, z, r, k: now ? 1 : 0, to: 1 });
    for (const p of patches) if (Math.hypot(p.x - x, p.z - z) < r * 0.8) p.found = true;
  };
  const isOpen = (x: number, z: number) => openings.some((o) => Math.hypot(o.x - x, o.z - z) < o.r * 0.8 && o.k > 0.5);

  // ---- reading a spot: the things a beekeeper looks at ----
  const sunDir = new THREE.Vector3();
  /** in a tree's shadow, with the sun where it is now (the morning, when the hive's placed) */
  const shadedAt = (x: number, z: number) => {
    const hl = Math.hypot(sunDir.x, sunDir.z) || 1, sx = -sunDir.x / hl, sz = -sunDir.z / hl, tanEl = sunDir.y / hl;
    let s = 0;
    for (const t of copse) {
      const dx = x - t.x, dz = z - t.z, along = dx * sx + dz * sz, side = Math.abs(dx * sz - dz * sx);
      const len = (t.s * 2.7) / Math.max(0.15, tanEl);
      if (along > 0 && along < len) s = Math.max(s, (1 - THREE.MathUtils.smoothstep(side, t.s * 0.45, t.s * 1.0)) * (1 - THREE.MathUtils.smoothstep(along, len * 0.75, len)));
    }
    return s;
  };
  /** out of the south-west wind: behind the thick hedge, or in the lee of the copse */
  const shelterAt = (x: number, z: number) => {
    const r = Math.hypot(x, z), a = Math.atan2(z, x);
    // the gate's a gap, so the wind comes straight through it: no shelter in front of it
    const gap = THREE.MathUtils.smoothstep(Math.abs(Math.atan2(Math.sin(a - GATE), Math.cos(a - GATE))), 0.25, 0.7);
    const byHedge = swAt(a) * THREE.MathUtils.smoothstep(r, FIELD_R - 18, FIELD_R - 5) * gap;
    let byCopse = 0;
    for (const t of copse) { const d = Math.hypot(x - t.x, z - t.z); if (x > t.x - 2 && z < t.z + 2) byCopse = Math.max(byCopse, 1 - THREE.MathUtils.smoothstep(d, 4, 10)); }
    return THREE.MathUtils.clamp(Math.max(byHedge, byCopse * 0.7), 0, 1);
  };
  /** close to forage you know about */
  const flowersAt = (x: number, z: number) => {
    let best = 0;
    for (const p of patches) if (p.found) best = Math.max(best, 1 - THREE.MathUtils.smoothstep(Math.hypot(p.x - x, p.z - z), p.r + 2, p.r + 14));
    return best;
  };
  const canStand = (x: number, z: number) => Math.hypot(x, z) < FIELD_R - 2 && !copse.some((t) => Math.hypot(x - t.x, z - t.z) < t.s * 0.9) && isOpen(x, z);

  // ---- the time of day: 0 dawn, 0.25 breakfast, 0.5 noon, 0.75 late afternoon, 0.92 dusk, 1 night ----
  const LIGHTS = [
    { t: 0, sky: '#7a8fc8', hor: '#ffc48a', hemi: 2.17, sun: '#ffb877', sunI: 2.6, fog: '#e7bf90', mist: '#f3dcc0', glow: '#ff9d4a', hs: '#8a7ec4', hg: '#6b5524' },
    { t: 0.14, sky: '#6f8fca', hor: '#ffd9a6', hemi: 2.5, sun: '#ffd29a', sunI: 3.0, fog: '#e6cfa6', mist: '#f2e4cc', glow: '#ffb860', hs: '#8f88c8', hg: '#6b5a26' },
    { t: 0.3, sky: '#5d86c4', hor: '#f6e4c4', hemi: 3.04, sun: '#fff0d4', sunI: 3.4, fog: '#d9d2b4', mist: '#efe8da', glow: '#ffd890', hs: '#9aa0d0', hg: '#5e5a2c' },
    { t: 0.5, sky: '#4c7cc0', hor: '#e8ead8', hemi: 3.38, sun: '#fff8ea', sunI: 3.4, fog: '#cdd0bd', mist: '#eef0ec', glow: '#fff0c0', hs: '#a4acd8', hg: '#56582c' },
    { t: 0.75, sky: '#5a78b0', hor: '#f8c48a', hemi: 2.71, sun: '#ffbe7e', sunI: 3.1, fog: '#dcb68c', mist: '#f0d8bc', glow: '#ffa856', hs: '#8a80c0', hg: '#6a5224' },
    { t: 0.92, sky: '#2c2f5e', hor: '#ec8a58', hemi: 1.95, sun: '#ff9258', sunI: 1.6, fog: '#6a4a52', mist: '#8a7a84', glow: '#ff7a3a', hs: '#5a4c8a', hg: '#4a3020' },
    { t: 1, sky: '#0b1024', hor: '#25284a', hemi: 1.3, sun: '#a8b8ff', sunI: 0.45, fog: '#141628', mist: '#3a3f5a', glow: '#3a4a8a', hs: '#3a4070', hg: '#1a1a20' },
  ];
  const ca = new THREE.Color(), cb = new THREE.Color();
  const mixc = (a: string, b: string, k: number, out: THREE.Color) => out.copy(ca.set(a)).lerp(cb.set(b), k);
  let tod = 0.12;
  const setTime = (t: number) => {
    tod = THREE.MathUtils.clamp(t, 0, 1);
    let i = 0;
    while (i < LIGHTS.length - 2 && LIGHTS[i + 1].t < tod) i++;
    const A = LIGHTS[i], B = LIGHTS[i + 1], k = THREE.MathUtils.clamp((tod - A.t) / (B.t - A.t), 0, 1);
    mixc(A.sky, B.sky, k, skyU.uTop.value);
    mixc(A.hor, B.hor, k, skyU.uHorizon.value);
    mixc(A.sun, B.sun, k, sun.color);
    mixc(A.fog, B.fog, k, (scene.fog as THREE.Fog).color);
    mixc(A.mist, B.mist, k, mistCol.value);
    mixc(A.glow, B.glow, k, skyU.uGlow.value);
    mixc(A.hs, B.hs, k, hemi.color);
    mixc(A.hg, B.hg, k, hemi.groundColor);
    sun.intensity = THREE.MathUtils.lerp(A.sunI, B.sunI, k);
    hemi.intensity = THREE.MathUtils.lerp(A.hemi, B.hemi, k);
    // the sun's path: up in the east, round through the south, down in the west; the moon after
    const az = Math.PI * (0.05 + Math.min(tod, 0.92) * 0.95); // 0 = east (+x), π/2 = south (+z)
    const el = Math.sin(Math.min(tod / 0.92, 1) * Math.PI) * 0.9 + 0.08;
    sunDir.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)).normalize();
    // the sun's shadow box and the sky go wherever you are, so flying away from the meadow keeps both
    const sx = Math.round(focus.x / 8) * 8, sz = Math.round(focus.y / 8) * 8; // in steps, so shadows don't shimmer
    sun.position.set(sx, 0, sz).addScaledVector(sunDir, 80);
    sun.target.position.set(sx, 0, sz);
    sky.position.set(focus.x, 0, focus.y);
    skyU.uSun.value.copy(sunDir);
  };
  setTime(tod);

  let t = 0;
  const update = (dt: number) => {
    t += dt;
    wind.value = t;
    mistT.value = t;
    for (let i = 0; i < MAX_OPEN; i++) {
      const o = openings[i];
      if (o) { o.k += (o.to - o.k) * Math.min(1, dt * 0.9); openU.value[i].set(o.x, o.z, o.r, o.k); } else openU.value[i].set(0, 0, 0, 0);
    }
    // the sock fills and swings in the gusts, pointing downwind
    const gust = 0.75 + 0.25 * Math.sin(t * 1.7) * Math.sin(t * 0.6);
    sock.rotation.y = -(WIND_FROM + Math.PI) + Math.sin(t * 2.3) * 0.12 * gust; // the cloth's +x points the way the wind blows
    sockArm.rotation.z = -0.9 + gust * 0.8;
    cloth.scale.set(1, 0.85 + gust * 0.15, 0.85 + gust * 0.15);
    // the fluff drifts downwind round wherever the camera's looking, and wraps
    const span = 32;
    moteSeed.forEach((m, i) => {
      const x = m.x + windDir.x * t * 1.6 * m.sp + Math.sin(t * 0.7 + m.ph) * 0.4, z = m.z + windDir.y * t * 1.6 * m.sp + Math.cos(t * 0.6 + m.ph) * 0.4;
      motePos[i * 3] = focus.x + ((((x - focus.x) % span) + span * 1.5) % span) - span / 2;
      motePos[i * 3 + 1] = m.y + Math.sin(t * 1.3 + m.ph) * 0.2;
      motePos[i * 3 + 2] = focus.y + ((((z - focus.y) % span) + span * 1.5) % span) - span / 2;
    });
    moteGeo.attributes.position.needsUpdate = true;
  };

  return {
    ground, patches, sunDir, open, isOpen, update, setTime, get time() { return tod; },
    shadedAt, shelterAt, flowersAt, canStand, mists,
    /** where the camera's looking: the fluff drifts round there */
    setFocus: (x: number, z: number) => focus.set(x, z), // the sun and sky catch up on the next setTime
    windsock: sock.position,
  };
}
export type World = ReturnType<typeof createWorld>;
