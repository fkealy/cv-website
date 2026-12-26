// The grass: thousands of thin, curved blades, combed by the wind.
//
// There's only ever enough of it for what the camera can see. The blades sit in
// a square that goes where the camera looks, and each one wraps round to the
// far side as it's left behind, so it always stands in the same place on the
// ground and there's no edge to find. Two squares: a thick one close to, and a
// thinner one of wider blades out to where the ground takes over.
//
// Everything's worked out in the shader. It has its own random numbers, so how
// the grass looks can change without changing how a day plays out.
import * as THREE from 'three';

type Uniform<T> = { value: T };
type Opts = {
  wind: Uniform<number>;
  cloud: Uniform<number>;
  /** the cloud shadows' shader code: gives cloudShade(vec2) and needs vGround */
  clouds: string;
  /** where the rings are: the grass is kept short in them */
  rings: { x: number; z: number }[];
  /** half as much, for phones */
  light: boolean;
};

export const seeded = (s: number) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

export function createGrass(o: Opts) {
  const group = new THREE.Group();
  const root = { value: new THREE.Color('#26331a') }, tip = { value: new THREE.Color('#9fb45a') };
  const rings = { value: o.rings.map((r) => new THREE.Vector2(r.x, r.z)) };

  const layer = (size: number, clumps: number, blades: number, width: number, tall: number, SEGS: number, seed: number) => {
    const rnd = seeded(seed);
    const g = new THREE.InstancedBufferGeometry();
    // one clump: position is (side, how far up, 0), and blade says which one it is
    const pos: number[] = [], nor: number[] = [], blade: number[] = [], idx: number[] = [];
    for (let b = 0; b < blades; b++) {
      const a = rnd() * 6.283, d = Math.sqrt(rnd()) * (size / Math.sqrt(clumps)) * 0.9;
      const at = [Math.cos(a) * d, Math.sin(a) * d, rnd(), rnd()], v = pos.length / 3;
      for (let k = 0; k <= SEGS; k++) {
        for (const side of k === SEGS ? [0] : [-1, 1]) { pos.push(side, k / SEGS, 0); nor.push(0, 1, 0); blade.push(...at); }
        if (k < SEGS - 1) idx.push(v + k * 2, v + k * 2 + 1, v + k * 2 + 2, v + k * 2 + 1, v + k * 2 + 3, v + k * 2 + 2);
        else if (k === SEGS - 1) idx.push(v + k * 2, v + k * 2 + 1, v + k * 2 + 2);
      }
    }
    g.setIndex(idx);
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('blade', new THREE.Float32BufferAttribute(blade, 4));
    const at = new Float32Array(clumps * 3);
    for (let i = 0; i < at.length; i++) at[i] = rnd();
    g.setAttribute('clump', new THREE.InstancedBufferAttribute(at, 3));
    g.instanceCount = clumps;

    const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
    const uAt = { value: new THREE.Vector2() };
    mat.onBeforeCompile = (sh: any) => {
      Object.assign(sh.uniforms, { uWind: o.wind, uCloud: o.cloud, uAt, uRoot: root, uTip: tip, uRings: rings });
      sh.vertexShader = `
        uniform float uWind; uniform vec2 uAt; uniform vec2 uRings[${o.rings.length}];
        attribute vec4 blade; attribute vec3 clump;
        varying vec2 vGround; varying vec3 vBlade;
        ` + sh.vertexShader
        .replace('#include <begin_vertex>', `
          const float SIZE = ${size.toFixed(1)};
          vec2 rel = mod(clump.xy * SIZE - uAt + SIZE * 0.5, SIZE) - SIZE * 0.5;
          vec2 at = uAt + rel + blade.xy;
          float r1 = fract(blade.z + clump.z * 7.31), r2 = fract(blade.w + clump.z * 3.77);
          float up = position.y;
          // which way it's combed: long slow swirls across the meadow
          float swirl = sin(at.x * 0.16 + sin(at.y * 0.11) * 1.9) + sin(at.y * 0.19 - at.x * 0.07 + 1.7);
          float way = 0.5 + swirl * 0.75 + (r1 - 0.5) * 1.5;
          vec2 comb = vec2(cos(way), sin(way) * 0.7);
          // gusts: broad bands of wind that roll over it, and a flutter in each blade
          float gust = 0.5 + 0.5 * sin(dot(at, vec2(0.33, 0.15)) - uWind * 1.25 + sin(at.y * 0.21 + uWind * 0.3) * 1.6);
          gust *= gust;
          float flutter = sin(uWind * (2.6 + r1 * 2.0) + r2 * 6.3) * 0.1;
          float lean = 0.42 + r2 * 0.5 + gust * 0.6 + flutter;
          // taller in drifts, short round the hive and in the rings, gone at the square's edge
          float drift = 0.5 + 0.5 * sin(at.x * 0.37 + 2.0 * sin(at.y * 0.23)) * sin(at.y * 0.31 + 0.6);
          float tall = ${tall.toFixed(2)} * (0.5 + 0.55 * r1 + 0.55 * drift);
          float home = length(at);
          tall *= mix(0.42, 1.0, smoothstep(3.6, 7.5, home)) * smoothstep(1.0, 1.5, home);
          for (int i = 0; i < ${o.rings.length}; i++) tall *= mix(0.3, 1.0, smoothstep(0.75, 1.35, distance(at, uRings[i])));
          float away = max(abs(rel.x), abs(rel.y)) / SIZE;
          tall *= 1.0 - smoothstep(0.36, 0.5, away);
                    // turned to face the camera, near enough, so it's never edge on
          vec2 look = normalize(cameraPosition.xz - at + 0.0001);
          float turn = (r2 - 0.5) * 1.5;
          vec2 across = vec2(look.y * cos(turn) + look.x * sin(turn), -look.x * cos(turn) + look.y * sin(turn));
          float wide = ${width.toFixed(4)} * (0.7 + 0.6 * r2) * mix(0.45, 1.0, smoothstep(0.08, 0.3, tall)) * (1.0 - up * up) * (tall > 0.004 ? 1.0 : 0.0);
          vec3 transformed;
          transformed.xz = at + comb * lean * tall * up * up + across * position.x * wide;
          transformed.y = tall * up * (1.0 - 0.32 * lean * up);
          vGround = at;
          vBlade = vec3(up, gust * (0.35 + 0.65 * drift), r1);`);
      sh.fragmentShader = `uniform vec3 uRoot; uniform vec3 uTip; varying vec3 vBlade;\n` + o.clouds + sh.fragmentShader
        .replace('#include <color_fragment>', `
          float shade = cloudShade(vGround);
          // a blade can be thinner than a pixel, and then these are read from off the end of
          // it, in the thousands. A phone can't hold that: it blacks the screen for a frame
          vec3 bl = clamp(vBlade, 0.0, 1.0);
          vec3 grass = mix(uRoot, uTip * (0.72 + 0.5 * bl.z), pow(bl.x, 1.15));
          grass = mix(grass, uTip * 1.35 + 0.05, bl.y * bl.x * 0.4); // silver where the wind lays it over
          diffuseColor.rgb = grass * shade;`)
        // the sun's low and ahead, so the tips are lit through
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += grass * shade * bl.x * bl.x * 0.22;');
      // both sides of a blade take the light the way the ground does
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;');
    };
    mat.customProgramCacheKey = () => `grass-${size}-${width}-${tall}`;
    const mesh = new THREE.Mesh(g, mat);
    mesh.frustumCulled = false;
    group.add(mesh);
    return { size, full: clumps, g, at: uAt.value };
  };

  const k = o.light ? 0.5 : 1;
  const layers = [
    layer(20, Math.round(6200 * k), 7, 0.017, 0.4, 3, 11),
    layer(54, Math.round(8600 * k), 5, 0.042, 0.46, 2, 29),
  ];

  // thinner if the frames are slow, a step at a time. A phone saving its battery
  // holds everything to 30 a second whatever's drawn: if thinning didn't help,
  // the grass goes back, and only frames slower than that count from then on
  let slow = 0, seen = 0, amount = 1, limit = 0.025, was = 0;
  const thin = (k: number) => { amount = k; for (const l of layers) l.g.instanceCount = Math.round(l.full * amount); };
  const dir = new THREE.Vector3();
  return {
    group,
    /** the colours for a place: hue, saturation and lightness, each from and to */
    dress(c: [number, number, number, number, number, number], ground: string) {
      tip.value.setHSL((c[0] + c[1]) / 2, (c[2] + c[3]) / 2, (c[4] + c[5]) / 2 + 0.06);
      root.value.copy(tip.value).multiplyScalar(0.26).lerp(new THREE.Color('#42521f').multiply(new THREE.Color(ground)), 0.6);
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
