// The grass: thousands of soft tufts, fine painted strands in each, combed by
// the wind. They stand so thick, and start so nearly the colour of the ground, that
// it looks deep.
//
// There's only ever enough of it for what the camera can see. The tufts sit in
// a square that goes where the camera looks, and each one wraps round to the
// far side as it's left behind, so it always stands in the same place on the
// ground and there's no edge to find. Two squares: a thick one close to, and a
// thinner one of wider tufts out to where the ground takes over.
//
// Everything's worked out in the shader. It has its own random numbers, so how
// the grass looks can change without changing how a day plays out.
import * as THREE from 'three';
import { lowSun, THROUGH } from './low-sun';
import { lit } from './surface';

type Uniform<T> = { value: T };
type Opts = {
  wind: Uniform<number>;
  cloud: Uniform<number>;
  /** the cloud shadows' shader code: gives cloudShade(vec2) and needs vGround */
  clouds: string;
  /** where the rings are: the grass is kept short in them */
  rings: { x: number; z: number }[];
  /** and there's none in the pond */
  pond: { x: number; z: number; rx: number; rz: number };
  /** how hard the wind leans on it */
  gust: Uniform<number>;
  /** half as much, for phones */
  light: boolean;
};

// Dark at the foot of anything heavy that stands in it: the light can't get in under there (ambient occlusion).
const STOOD = `
  uniform vec3 uStood[16];
  float stood(vec2 p) { float k = 1.0; for (int i = 0; i < 16; i++) { vec2 d = p - uStood[i].xy; k *= 1.0 - 0.55 * exp(-dot(d, d) / max(uStood[i].z * uStood[i].z, 0.0001)); } return k; }
`;
// Where the wind has combed it, and the drifts of colour, which are used on the ground as well.
const LIE = `
  // long curving swathes where the wind has combed it over and it catches the light
  float swathe(vec2 p) {
    float n = p.x * 0.42 + 2.1 * sin(p.y * 0.17 + 0.4) + 1.1 * sin(p.y * 0.39 + p.x * 0.12);
    float s = 0.5 + 0.5 * sin(n * 1.15 + 0.8), k = 0.5 + 0.5 * sin(p.y * 0.21 - p.x * 0.09 + 1.1);
    return s * s * smoothstep(0.15, 0.6, k);
  }
  vec3 drifts(vec2 p, vec3 mid, vec3 straw, vec3 deep) {
    float n = sin(p.x * 0.13 + 1.8 * sin(p.y * 0.07 + 0.6)) + sin(p.y * 0.17 - p.x * 0.05 + 2.2) + 0.35 * sin(p.x * 0.41 + p.y * 0.33);
    return mix(mix(mid, straw, smoothstep(0.2, 1.8, n) * 0.55), deep, smoothstep(0.2, 1.8, -n) * 0.6);
  }
`;
// The colour of the turf anywhere: broad slow drifts, lush to gone to seed, with
// softer light and dark in it. The ground and the foot
// of the grass both use it, so there's no seeing where one stops.
const TURF = LIE + `
  uniform vec3 uRoot; uniform vec3 uTip; uniform vec3 uStraw; uniform vec3 uDeep; uniform vec3 uTint;
  uniform vec3 uPool[8]; uniform vec3 uPoolCol[8];
  // colour off the flowers, lying on the grass round them
  vec3 pools(vec2 p) {
    vec3 c = vec3(0.0);
    for (int i = 0; i < 8; i++) { vec2 d = p - uPool[i].xy; c += uPoolCol[i] * uPool[i].z * exp(-dot(d, d) * 0.16); }
    return c;
  }
  float dapple(vec2 p) { return 0.5 + 0.25 * (sin(p.x * 0.9 + 1.9 * sin(p.y * 0.6)) + sin(p.y * 1.1 + 1.6 * sin(p.x * 0.7 + 1.0))); }
  vec3 turfTip(vec2 p) { return drifts(p, uTip, uStraw, uDeep) * (0.93 + 0.14 * dapple(p)); }
  vec3 turf(vec2 p) { return mix(uRoot * (0.88 + 0.24 * dapple(p)), turfTip(p), 0.2); }
`;
/** the way from the hive's door to the arch, this far out: what's planted keeps to either side of it */
export const pathAt = (d: number) => (2.6 * Math.sin(d * 0.12) + 1.1 * Math.sin(d * 0.29)) * THREE.MathUtils.smoothstep(d, 1, 14);

export const seeded = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

export function createGrass(o: Opts) {
  const group = new THREE.Group();
  const root = { value: new THREE.Color('#26331a') }, tip = { value: new THREE.Color('#9fb45a') }, straw = { value: new THREE.Color('#c2b06a') }, deep = { value: new THREE.Color('#5f8a4a') }, tint = { value: new THREE.Color('#ffffff') };
  const rings = { value: o.rings.map((r) => new THREE.Vector2(r.x, r.z)) };

  // One tuft, painted: a lot of long fine strands, pale at the tips. Red is how
  // light it is, green how far up, so the colours can be the meadow's own.
  const tuftTex = (() => {
    const W = 512, H = 256, c = document.createElement('canvas'), rnd = seeded(515);
    c.width = W; c.height = H;
    const x = c.getContext('2d')!;
    x.lineCap = 'round';
    for (let i = 0; i < 150; i++) {
      const back = i < 80, bx = W * (0.08 + 0.84 * rnd()), mid = 1 - Math.abs(bx / W - 0.5) * 1.3;
      const h = H * (back ? 0.55 + 0.42 * rnd() : 0.3 + 0.5 * rnd()) * (0.5 + 0.5 * mid), w = 3 + rnd() * 3.4, over = (rnd() - 0.35) * 70;
      const l = Math.round((back ? 80 : 120) + rnd() * 90), g = x.createLinearGradient(0, H, 0, H - h);
      g.addColorStop(0, `rgb(${Math.round(l * 0.6)},0,0)`); g.addColorStop(1, `rgb(${l + 45},${Math.round((h / H) * 255)},0)`);
      x.fillStyle = g;
      x.beginPath(); x.moveTo(bx - w / 2, H);
      x.quadraticCurveTo(bx - w * 0.5 + over * 0.1, H - h * 0.6, bx + over, H - h);
      x.quadraticCurveTo(bx + w * 0.7 + over * 0.12, H - h * 0.55, bx + w / 2, H);
      x.fill();
    }
    // paint runs out past the blades' edges, so nothing dark shows round them from far off
    const d = x.getImageData(0, 0, W, H), p = d.data;
    for (let i = 0; i < p.length; i += 4) if (p[i + 3] < 8) { p[i] = 120; p[i + 1] = Math.round((1 - Math.floor(i / 4 / W) / H) * 200); p[i + 2] = 0; }
    const t = new THREE.DataTexture(new Uint8Array(p.buffer.slice(0)), W, H);
    t.flipY = false; t.generateMipmaps = true;
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.needsUpdate = true;
    return t;
  })();
  const pool = { value: Array.from({ length: 8 }, () => new THREE.Vector3(0, 999, 0)) }, poolCol = { value: Array.from({ length: 8 }, () => new THREE.Color(0, 0, 0)) };
  const stood = { value: Array.from({ length: 16 }, () => new THREE.Vector3(0, 999, 0)) }, pond = { value: new THREE.Vector4(o.pond.x, o.pond.z, o.pond.rx, o.pond.rz) };
  const uniforms = { uStood: stood, uPond: pond, uPool: pool, uPoolCol: poolCol, uWind: o.wind, uCloud: o.cloud, uRoot: root, uTip: tip, uStraw: straw, uDeep: deep, uTint: tint, uGust: o.gust, uRings: rings, uTuft: { value: tuftTex }, uLow: lowSun.low, uSunTo: lowSun.to };

  const layer = (size: number, tufts: number, width: number, tall: number, seed: number) => {
    const rnd = seeded(seed), g = new THREE.InstancedBufferGeometry();
    const pos: number[] = [], nor: number[] = [], idx: number[] = [];
    for (let k = 0; k <= 3; k++) {
      for (const side of [-1, 1]) { pos.push(side, k / 3, 0); nor.push(0, 1, 0); }
      if (k < 3) idx.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2);
    }
    g.setIndex(idx);
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    const at = new Float32Array(tufts * 4);
    for (let i = 0; i < at.length; i++) at[i] = rnd();
    g.setAttribute('tuft', new THREE.InstancedBufferAttribute(at, 4));
    g.instanceCount = tufts;

    // the edges of the blades are smoothed by the screen's own smoothing, so they need no sorting
    const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, alphaTest: 0.35, alphaToCoverage: true });
    const uAt = { value: new THREE.Vector2() };
    mat.onBeforeCompile = (sh: any) => {
      Object.assign(sh.uniforms, uniforms, { uAt });
      sh.vertexShader = `
        uniform float uWind; uniform float uGust; uniform vec2 uAt; uniform vec2 uRings[${o.rings.length}];
        attribute vec4 tuft;
        varying vec2 vGround; varying vec4 vBlade; varying vec2 vTuft; varying float vSilk; varying float vFoot; uniform vec4 uPond;
        ${LIE}
        ${STOOD}
        ` + sh.vertexShader
        .replace('#include <begin_vertex>', `
          const float SIZE = ${size.toFixed(1)};
          vec2 rel = mod(tuft.xy * SIZE - uAt + SIZE * 0.5, SIZE) - SIZE * 0.5;
          vec2 at = uAt + rel;
          float up = position.y;
          float swirl = sin(at.x * 0.16 + sin(at.y * 0.11) * 1.9) + sin(at.y * 0.19 - at.x * 0.07 + 1.7);
          float way = 0.35 + swirl * 0.5, silk = swathe(at);
          vec2 comb = vec2(cos(way), sin(way) * 0.7);
          // gusts: broad bands of wind that roll over it, and a flutter in each tuft
          float gust = 0.5 + 0.5 * sin(dot(at, vec2(0.33, 0.15)) - uWind * 1.25 + sin(at.y * 0.21 + uWind * 0.3) * 1.6);
          gust *= gust;
          float flutter = sin(uWind * (2.0 + tuft.z * 1.6) + tuft.w * 6.3) * 0.08;
          float lean = 0.45 + 1.0 * silk + (gust * 0.45 + flutter) * uGust;
          // deep in drifts and soft cushions, short round the hive, in the rings and on the paths
          float drift = 0.5 + 0.5 * sin(at.x * 0.37 + 2.0 * sin(at.y * 0.23)) * sin(at.y * 0.31 + 0.6);
          float cushion = 0.5 + 0.25 * (sin(at.x * 1.7 + 1.7 * sin(at.y * 0.9)) + sin(at.y * 1.9 + 1.3 * sin(at.x * 1.1)));
          float low = mix(0.42, 1.0, smoothstep(2.6, 6.5, length(at)));
          for (int i = 0; i < ${o.rings.length}; i++) low *= mix(0.45, 1.0, smoothstep(0.75, 1.5, distance(at, uRings[i])));
          low *= smoothstep(1.02, 1.3, length((at - uPond.xy) / uPond.zw));
          float away = max(abs(rel.x), abs(rel.y)) / SIZE;
          float here = (1.0 - smoothstep(0.4, 0.5, away)) * smoothstep(0.7, 1.1, length(at));
          float tall = ${tall.toFixed(2)} * (0.5 + 0.35 * tuft.z + 0.35 * drift + 0.3 * cushion + 0.75 * silk) * low * here;
          // it faces the camera, near enough, so it's never edge on
          vec2 look = normalize(cameraPosition.xz - at + 0.0001);
          float turn = (tuft.w - 0.5) * 0.9;
          vec2 across = vec2(look.y * cos(turn) + look.x * sin(turn), -look.x * cos(turn) + look.y * sin(turn));
          float wide = ${width.toFixed(3)} * (0.8 + 0.4 * tuft.w) * mix(0.75, 1.0, low) * step(0.004, tall);
          vec3 transformed;
          transformed.xz = at + comb * lean * tall * up * up + across * position.x * wide * 0.5;
          transformed.y = tall * up * (1.0 - 0.27 * min(lean, 1.9) * up) - 0.01;
          vSilk = silk; vFoot = stood(at);
          vGround = at + across * position.x * wide * 0.5;
          vTuft = vec2(tuft.z > 0.5 ? position.x * 0.5 + 0.5 : 0.5 - position.x * 0.5, 1.0 - up);
          vBlade = vec4(up * smoothstep(0.02, 0.22, tall), gust * min(uGust, 1.3), tuft.z, cushion);`);
      sh.fragmentShader = `uniform sampler2D uTuft; varying vec4 vBlade; varying vec2 vTuft; varying float vSilk; varying float vFoot;\n${TURF}\n${THROUGH}\n` + o.clouds + sh.fragmentShader
        .replace('#include <color_fragment>', `
          float shade = cloudShade(vGround);
          // read from off the edge of a triangle these can be in the thousands, and a
          // phone can't hold that: it blacks the screen for a frame
          vec4 bl = clamp(vBlade, 0.0, 1.0);
          vec4 tx = texture2D(uTuft, clamp(vTuft, 0.004, 0.996));
          // it starts as the ground's own colour, and comes up into the light
          vec3 low = turf(vGround), high = turfTip(vGround);
          float strand = smoothstep(0.22, 0.95, tx.r);
          float k = clamp(bl.x * (0.25 + strand * 1.15), 0.0, 1.0);
          vec3 grass = mix(low * mix(1.0, 0.86, bl.x * (1.0 - tx.r)), high, k * (0.72 + 0.22 * bl.w));
          float silk = clamp(vSilk, 0.0, 1.0) * bl.x;
          grass = mix(grass, mix(high, vec3(dot(high, vec3(0.34))) + 0.2, 0.5) * 1.3, min(1.0, silk * (0.2 + 1.1 * strand))); // silk where it's combed
          grass += pools(vGround) * (0.45 + 0.8 * k);
          grass *= 1.0 + bl.y * bl.x * 0.12; // paler where the wind lays it over
          shade *= mix(clamp(vFoot, 0.0, 1.0), 1.0, bl.x * 0.35);
          diffuseColor = vec4(grass * uTint * shade, tx.a);`)
        // the sun's low and ahead, so the tips are lit through
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += grass * uTint * shade * k * (0.16 + through(-vViewPosition) * strand * strand * 1.3);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = min(max(outgoingLight, 0.0), 3.0);\n#include <opaque_fragment>');
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;');
    };
    mat.customProgramCacheKey = () => `turf-${size}-${width}-${tall}`;
    lit(mat, { through: 0.35, flesh: '#f2ffb0', shade: 0.75 });
    const mesh = new THREE.Mesh(g, mat);
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    group.add(mesh);
    return { size, full: tufts, g, at: uAt.value };
  };

  const k = o.light ? 0.6 : 1;
  const layers = [
    layer(22, Math.round(9500 * k), 0.8, 0.62, 11),
    layer(58, Math.round(12000 * k), 1.35, 0.66, 29),
  ];

  // thinner if the frames are slow, a step at a time. A phone saving its battery
  // holds everything to 30 a second whatever's drawn: if thinning didn't help,
  // the grass goes back, and only frames slower than that count from then on
  let slow = 0, seen = 0, amount = 1, limit = 0.025, was = 0;
  const thin = (k: number) => { amount = k; for (const l of layers) l.g.instanceCount = Math.round(l.full * amount); };
  const dir = new THREE.Vector3();
  return {
    group,
    /** makes the ground the same colour as the foot of the grass. detail: what its own texture adds */
    ground(mat: THREE.Material) {
      const was = mat.onBeforeCompile;
      mat.onBeforeCompile = (sh: any, r: any) => {
        was.call(mat, sh, r);
        Object.assign(sh.uniforms, uniforms);
        sh.fragmentShader = sh.fragmentShader.replace('void main() {', `${TURF}\n${STOOD}\nvoid main() {`)
          .replace('diffuseColor.rgb *= cloudShade(vGround);', 'diffuseColor.rgb = turf(vGround) * uTint * (0.9 + 0.5 * texture2D(map, vMapUv).g) * cloudShade(vGround) * stood(vGround) + pools(vGround) * 0.45;');
      };
      mat.customProgramCacheKey = () => 'meadow-ground';
    },
    /** what's standing in it: x, z and how wide */
    stand(at: { x: number; z: number; r: number }[]) { stood.value.forEach((v: any, i: number) => { const p = at[i]; v.set(p?.x ?? 0, p?.z ?? 999, p?.r ?? 0); }); },
    /** is the pond in this place? */
    pond(on: boolean) { pond.value.y = on ? o.pond.z : 9999; },
    /** the flower patches: where, what colour, and how bright they are now */
    pools(at: { x: number; z: number; mote: string; k: number }[]) {
      pool.value.forEach((v: any, i: number) => { const p = at[i]; v.set(p?.x ?? 0, p?.z ?? 999, p?.k ?? 0); if (p) { const c = poolCol.value[i].set(p.mote); c.multiplyScalar(0.085 / (0.3 + c.r * 0.3 + c.g * 0.6 + c.b * 0.1)); } }); // pale flowers no brighter than dark ones
    },
    /** the colours for a place: hue, saturation and lightness, each from and to */
    tint: tint.value,
    dress(c: [number, number, number, number, number, number]) {
      const h = (c[0] + c[1]) / 2, s = (c[2] + c[3]) / 2, l = (c[4] + c[5]) / 2;
      tip.value.setHSL(h, s * 0.86, l - 0.06);
      straw.value.setHSL(h - 0.045, s * 0.8, l + 0.02);
      deep.value.setHSL(h + 0.06, s * 0.7, l - 0.13);
      root.value.setHSL(h + 0.04, s * 0.85, l * 0.25);
    },
    update(camera: THREE.Camera, dt: number) {
      camera.getWorldDirection(dir);
      const f = 1 / (Math.hypot(dir.x, dir.z) || 1);
      for (const l of layers) {
        const ahead = l.size * 0.5 - (l.size < 30 ? 4 : 9);
        l.at.set(camera.position.x + dir.x * f * ahead, camera.position.z + dir.z * f * ahead);
      }
      if (++seen < 90 || dt > 0.09) return; // still loading, or back from another tab
      slow += (dt - slow) * 0.03;
      if (seen <= 240) return;
      if (was && slow > was * 0.92 && slow < 0.036) { limit = 0.036; was = 0; thin(1); }
      else if (slow > limit && amount > 0.35) { was = slow; thin(amount * 0.75); seen = 90; }
    },
    get amount() { return amount; },
  };
}
