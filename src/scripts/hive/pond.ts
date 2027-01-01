// The pond in the meadow, a few steps out from the hive. It's a real mirror:
// everything that throws a shadow is drawn again from under the water, and
// ripples bend it. Looking down you see through to the bottom, where the sun
// makes a net of light (caustics); looking across, the sky.
//
// Only looks. It sits where flower patches never grow, so no day plays out any
// differently for it.
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bloom, eye, leaf } from './flower-art';
import { seeded } from './grass';
import { surfaced, surfaceTex } from './surface';

type Uniform<T> = { value: T };
type Opts = { windy: <M extends THREE.Material>(mat: M, k?: number, glow?: number) => M; wind: Uniform<number>; cloud: Uniform<number>; clouds: string; light: boolean };

/** the middle of it, and how far it goes each way */
export const POND = { x: -4.6, z: -6.95, rx: 2.15, rz: 1.12 };
/** the layer the mirror sees: turn it on for whatever should show in the water */
export const MIRROR = 1;
// not quite an oval
const edge = (a: number) => 1 + 0.07 * Math.sin(3 * a + 0.7) + 0.045 * Math.sin(5 * a + 2);
/** is this in the water, or within this much of it? */
export const inPond = (x: number, z: number, by = 0.12) => { const dx = (x - POND.x) / (POND.rx + by), dz = (z - POND.z) / (POND.rz + by); return Math.hypot(dx, dz) < edge(Math.atan2(dz, dx)); };

// a net of light, the way it falls through ripples. p in metres
const NET = `
  float net(vec2 p, float t) {
    vec2 q = mod(p * 3.4, 6.28318) - 250.0, i = q;
    float c = 1.0;
    for (int n = 0; n < 4; n++) {
      float s = t * (1.0 - 3.5 / float(n + 1));
      i = q + vec2(cos(s - i.x) + sin(s + i.y), sin(s - i.y) + cos(s + i.x));
      c += 1.0 / max(length(vec2(q.x / max(abs(sin(i.x + s)), 0.001) * 0.005, q.y / max(abs(cos(i.y + s)), 0.001) * 0.005)), 0.001);
    }
    c = 1.17 - pow(c / 4.0, 1.4);
    return clamp(pow(abs(c), 8.0), 0.0, 2.0);
  }
`;

const paint = (g: THREE.BufferGeometry, hex: string) => {
  const f = g.index ? g.toNonIndexed() : g, c = new THREE.Color(hex), n = f.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  f.setAttribute('color', new THREE.BufferAttribute(a, 3));
  f.deleteAttribute('uv');
  return f;
};
const flat = (g: THREE.BufferGeometry) => { const f = g.index ? g.toNonIndexed() : g; f.deleteAttribute('uv'); return f; };

export function createPond(o: Opts) {
  const group = new THREE.Group(), rnd = seeded(733), r = (a: number, b: number) => a + rnd() * (b - a);
  group.position.set(POND.x, 0, POND.z);

  // a disc in the pond's shape, facing up once it's laid down. how far out each corner is goes in rim
  const disc = (by: number) => {
    const SEG = 64, RINGS = 5, pos: number[] = [0, 0, 0], rim: number[] = [0], idx: number[] = [];
    for (let k = 1; k <= RINGS; k++) for (let i = 0; i < SEG; i++) {
      const a = (i / SEG) * Math.PI * 2, d = (k / RINGS) * edge(a);
      pos.push(Math.cos(a) * d * (POND.rx + by), -Math.sin(a) * d * (POND.rz + by), 0); rim.push(k / RINGS);
    }
    for (let i = 0; i < SEG; i++) {
      const j = (i + 1) % SEG;
      idx.push(0, 1 + j, 1 + i);
      for (let k = 0; k < RINGS - 1; k++) { const a = 1 + k * SEG + i, b = 1 + k * SEG + j; idx.push(a, b, a + SEG, b, b + SEG, a + SEG); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
    g.setAttribute('rim', new THREE.Float32BufferAttribute(rim, 1));
    g.setIndex(idx);
    return g;
  };

  // ---- the water ----
  const shader = {
    name: 'Pond',
    uniforms: {
      color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: new THREE.Matrix4() }, // the mirror fills these in, and a phone's pond has no mirror
      uWaves: { value: null }, uBed: { value: null }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() }, uSky: { value: new THREE.Color() },
      uFog: { value: new THREE.Color() }, uNear: { value: 30 }, uFar: { value: 330 }, uWind: { value: 0 }, uCloud: { value: 1 },
    },
    vertexShader: `
      uniform mat4 textureMatrix; attribute float rim; varying vec4 vMirror; varying vec3 vAt; varying float vRim; varying vec2 vGround;
      void main() { vMirror = textureMatrix * vec4(position, 1.0); vec4 w = modelMatrix * vec4(position, 1.0); vAt = w.xyz; vGround = w.xz; vRim = rim; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform sampler2D uWaves; uniform sampler2D uBed;
      uniform vec3 uSun; uniform vec3 uSunCol; uniform vec3 uSky; uniform vec3 uFog; uniform float uNear; uniform float uFar;
      varying vec4 vMirror; varying vec3 vAt; varying float vRim;
      ${o.clouds}
      ${NET}
      void main() {
        float t = uWind, rim = clamp(vRim, 0.0, 1.0);
        vec3 toEye = cameraPosition - vAt; float far = length(toEye); vec3 eye = toEye / far;
        // two sets of ripples going different ways, and a ring now and then where something's touched it
        vec2 a = texture2D(uWaves, vAt.xz * 0.45 + vec2(t * 0.021, t * 0.013)).xy - 0.5, b = texture2D(uWaves, vAt.zx * 0.8 - vec2(t * 0.017, -t * 0.026)).xy - 0.5;
        vec2 slope = (a + b) * 0.36;
        for (int i = 0; i < 2; i++) {
          float k = t * 0.16 + float(i) * 0.5, n = floor(k), age = fract(k);
          vec2 c = vec2(${POND.x.toFixed(2)}, ${POND.z.toFixed(2)}) + vec2(sin(n * 12.9 + float(i) * 4.0) * 1.2, sin(n * 7.3 + float(i)) * 0.55), d = vAt.xz - c;
          float l = max(length(d), 0.001), w = l - age * 1.5;
          slope += d / l * sin(w * 26.0) * exp(-w * w * 40.0) * (1.0 - age) * (1.0 - age) * 0.16 * step(0.001, t);
        }
        vec3 up = normalize(vec3(-slope.x, 1.0, -slope.y));
        float shade = cloudShade(vGround);

        // down through it: the bottom, where the bend in the water puts it
        float deep = 0.34 * smoothstep(0.0, 0.55, 1.0 - rim);
        vec3 down = refract(-eye, up, 0.752);
        vec2 bed = vAt.xz + down.xz / max(-down.y, 0.25) * deep;
        vec4 mud = texture2D(uBed, bed * 0.55);
        vec3 sunIn = uSunCol * shade * clamp(uSun.y, 0.0, 1.0);
        vec3 floorCol = mix(vec3(0.115, 0.085, 0.045), vec3(0.24, 0.21, 0.13), mud.b) * mix(0.55, 1.0, mud.a);
        // two nets a hair apart in red and blue, as glass does it
        float n1 = net(bed + uSun.xz * 0.1, t * 0.55 + 4.0), n2 = net(bed + uSun.xz * 0.1 + 0.012, t * 0.55 + 4.0);
        vec3 light = vec3(n1, (n1 + n2) * 0.5, n2) * smoothstep(0.02, 0.2, deep);
        vec3 under = floorCol * (uSky * 0.7 + sunIn * (0.4 + 3.2 * light));
        under *= exp(-vec3(3.0, 1.25, 1.7) * deep * 1.6);
        under += vec3(0.012, 0.045, 0.034) * uSky * deep * 2.0;

        // and off the top of it: more the lower you look across it (fresnel)
        ${o.light ? 'vec3 mirror = uSky * mix(vec3(0.5, 0.56, 0.5), vec3(1.0, 1.02, 1.05), smoothstep(0.1, 0.5, clamp(dot(up, eye), 0.0, 1.0) + slope.x));' : `vec2 uv = vMirror.xy / vMirror.w + slope * 0.22;
        vec3 mirror = clamp(texture2D(tDiffuse, clamp(uv, 0.002, 0.998)).rgb, 0.0, 3.0);`}
        // cooler than what's over it, and some of it always sky, or at sundown it looks like clay
        mirror = mix(mirror, dot(mirror, vec3(0.3, 0.6, 0.1)) * vec3(0.72, 0.98, 1.2), 0.55);
        mirror = mix(mirror, uSky * vec3(0.5, 0.68, 0.84), 0.25);
        float off = 0.14 + 0.86 * pow(1.0 - clamp(dot(up, eye), 0.0, 1.0), 3.0);
        vec3 col = mix(under, mirror, clamp(off, 0.0, 1.0));
        float glint = pow(clamp(dot(reflect(-eye, up), uSun), 0.0, 1.0), 180.0);
        col += uSunCol * shade * glint * 0.5;
        // wet earth at the edge, where there's hardly any water
        col = mix(col, floorCol * (uSky * 0.6 + sunIn * 0.4) * 0.7, smoothstep(0.93, 1.0, rim));
        col = mix(col, uFog, smoothstep(uNear, uFar, far));
        gl_FragColor = vec4(clamp(col, 0.0, 3.0), 1.0);
      }`,
  };
  // on a phone it's only the sky in it: a mirror means drawing the meadow twice, for a puddle the size of a stamp
  const water = o.light ? new THREE.Mesh(disc(0), new THREE.ShaderMaterial(shader)) : new Reflector(disc(0), { textureWidth: 640, textureHeight: 640, clipBias: 0.002, multisample: 4, shader });
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.03;
  group.add(water);
  const u = (water.material as THREE.ShaderMaterial).uniforms;
  u.uWaves.value = surfaceTex('plain'); u.uBed.value = surfaceTex('soil'); u.uWind = o.wind; u.uCloud = o.cloud;
  // the mirror only draws what it's been told to, and can miss a frame if they're slow
  const draw = water.onBeforeRender;
  let skip = 1, seen = 0, told: THREE.Camera | null = null;
  if (!o.light) water.onBeforeRender = function (gl: any, scene: any, camera: any, ...rest: any[]) {
    if (camera !== told) { (water as any)._getReflectionCamera(camera).layers.set(MIRROR); told = camera; }
    if (seen++ % skip === 0) (draw as any).call(water, gl, scene, camera, ...rest);
  } as any;

  // ---- its bank: wet earth, stones, rushes and lily pads ----
  const bank = new THREE.Mesh(disc(0.17), surfaced(o.windy(new THREE.MeshStandardMaterial({ color: '#4c4027', roughness: 0.7 }), 0), 'soil', { scale: 0.9, bump: 0.8 }));
  bank.rotation.x = -Math.PI / 2; bank.position.y = 0.012; bank.receiveShadow = true;
  group.add(bank);
  const out = (a: number, by: number, y = 0): [number, number, number] => [Math.cos(a) * edge(a) * (POND.rx + by), y, Math.sin(a) * edge(a) * (POND.rz + by)];
  const solid = (parts: THREE.BufferGeometry[], mat: THREE.Material) => { const m = new THREE.Mesh(mergeGeometries(parts)!, mat); m.castShadow = m.receiveShadow = true; group.add(m); return m; };

  const stones = Array.from({ length: 17 }, (_, i) => {
    const a = (i / 17) * 6.283 + r(-0.16, 0.16), s = r(0.07, 0.2), g = new THREE.IcosahedronGeometry(s, 2), p = g.attributes.position;
    const f = r(0, 9);
    for (let k = 0; k < p.count; k++) { const w = 1 + 0.16 * Math.sin(p.getX(k) / s * 2.1 + f) * Math.sin(p.getZ(k) / s * 1.7 + f * 2) ; p.setXYZ(k, p.getX(k) * w * 1.25, p.getY(k) * w * 0.7, p.getZ(k) * w); }
    g.computeVertexNormals();
    return paint(g.rotateY(r(0, 6.3)).translate(...out(a, r(0.0, 0.14), s * 0.2)), ['#a39a86', '#8d8779', '#b3a78d', '#7f7c72'][i % 4]);
  });
  const stoneMat = surfaced(o.windy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), 0), 'plain', { scale: 1.6, bump: 0.8, foot: 0.14, rim: 0.5 });
  // the same net of light, thrown back up off the water on to them
  const before = stoneMat.onBeforeCompile, key = stoneMat.customProgramCacheKey.call(stoneMat);
  stoneMat.onBeforeCompile = (sh: any, gl: any) => {
    before.call(stoneMat, sh, gl);
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', `${NET}\nvoid main() {`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
        reflectedLight.directDiffuse += diffuseColor.rgb * directLight.color * net(vGround + vStuffY * 0.6, uWind * 0.55) * 0.22 * (1.0 - smoothstep(0.02, 0.2, vStuffY));
      #endif`);
  };
  stoneMat.customProgramCacheKey = () => `${key}|net`;
  solid(stones, stoneMat);

  // rushes, on the far side so they stand up in the reflection and never in the way
  const rush: THREE.BufferGeometry[] = [];
  for (const [from, n] of [[-2.35, 13], [-1.1, 8], [3.0, 7]] as const) for (let i = 0; i < n; i++) {
    const [x, , z] = out(from + r(-0.3, 0.3), r(-0.14, 0.1)), h = r(0.45, 0.95), turn = r(0, 6.3), lean = r(0.04, 0.2);
    const parts = [flat(leaf(h, 0.05, 0, 1.42))];
    if (i % 3 === 0) parts.push(paint(new THREE.CylinderGeometry(0.008, 0.01, h * 1.08, 4).translate(0, h * 0.54, 0), '#6f8144'), paint(new THREE.CapsuleGeometry(0.026, 0.12, 3, 7).translate(0, h * 1.02, 0), '#6b4426'));
    rush.push(...parts.map((g) => g.rotateZ(lean).rotateY(turn).translate(x, 0, z)));
  }
  solid(rush, o.windy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }), 0.6, 0.12));

  const pads: THREE.BufferGeometry[] = [], flowers: THREE.BufferGeometry[] = [];
  ([[0.95, 0.3, 0.27], [1.35, 0.05, 0.2], [0.75, -0.12, 0.17], [-1.25, 0.32, 0.22], [-0.95, 0.05, 0.15]] as const).forEach(([x, z, s], i) => {
    pads.push(paint(new THREE.CylinderGeometry(s, s * 0.95, 0.012, 22, 1, false, 0.22 + i, 5.85).translate(x, 0.042, z), i % 2 ? '#6d9348' : '#5c8442'));
    if (i % 3 === 0) flowers.push(...[...bloom(9, { long: 0.13, wide: 0.07, tip: '#fff6f3', base: '#f3b9c6', lift: 0.55, curl: 0.3, segs: [3, 2] }), ...bloom(7, { long: 0.09, wide: 0.055, tip: '#ffffff', base: '#f8d3da', lift: 0.95, curl: 0.25, segs: [3, 2] }, 0.3, 2), eye(0.03, '#ffd75e', '#e39a24')].map((g) => flat(g).translate(x + 0.02, 0.06, z)));
  });
  solid(pads, surfaced(o.windy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 }), 0), 'plain', { scale: 1.8, bump: 0.35, rim: 0.4 }));
  solid(flowers, o.windy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }), 0, 0.16));

  return {
    group,
    /** true draws the reflection every other frame */
    set slow(on: boolean) { skip = on ? 2 : 1; },
    update(sun: THREE.DirectionalLight, toSun: THREE.Vector3, hemi: THREE.HemisphereLight, fog: THREE.Fog) {
      u.uSun.value.copy(toSun).normalize();
      u.uSunCol.value.copy(sun.color).multiplyScalar(sun.intensity * 0.55);
      u.uSky.value.copy(hemi.color).multiplyScalar(hemi.intensity * 0.55);
      u.uFog.value.copy(fog.color); u.uNear.value = fog.near; u.uFar.value = fog.far;
    },
  };
}
