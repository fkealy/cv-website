// What things are made of. Wood has a grain, leaves are leaves and straw is
// strands, all from noise made here in code: each is one small picture with the
// surface's slope in red and green (a normal map), how rough it is in blue and
// how deep in a hollow in alpha (ambient occlusion). It's laid on from three
// sides, so nothing needs unwrapping.
//
// Also what the sun does at an edge: a rim of light where a thing turns away
// from you, and light coming through anything thin with the sun behind it.
//
// Only looks. Its random numbers are its own, never the game's.
import * as THREE from 'three';

export type Stuff = 'wood' | 'straw' | 'leaf' | 'plain' | 'soil';
const N = 256;

/** a random number for a corner of a grid, always the same one */
const hash = (x: number, y: number, s: number) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** smooth noise that joins up with itself after px and py */
const noise = (x: number, y: number, px: number, py: number, s: number) => {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const at = (a: number, b: number) => hash((a % px + px) % px, (b % py + py) % py, s);
  return (at(ix, iy) * (1 - u) + at(ix + 1, iy) * u) * (1 - v) + (at(ix, iy + 1) * (1 - u) + at(ix + 1, iy + 1) * u) * v;
};
/** the same at several sizes, added up: 0 to 1 */
export const fbm = (u: number, v: number, px: number, py: number, octaves: number, s: number) => {
  let sum = 0, amp = 0.5, all = 0;
  for (let i = 0; i < octaves; i++) { const k = 2 ** i; sum += amp * noise(u * px * k, v * py * k, px * k, py * k, s + i); all += amp; amp *= 0.5; }
  return sum / all;
};
/** round cells: how far to the nearest middle, and which cell it is */
const cells = (u: number, v: number, n: number, s: number) => {
  const x = u * n, y = v * n, ix = Math.floor(x), iy = Math.floor(y);
  let best = 9, id = 0;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const cx = ((ix + a) % n + n) % n, cy = ((iy + b) % n + n) % n, d = Math.hypot(ix + a + hash(cx, cy, s) - x, iy + b + hash(cx, cy, s + 1) - y);
    if (d < best) { best = d; id = hash(cx, cy, s + 2); }
  }
  return [best, id];
};

// how high each surface stands (0 to 1) and how rough it is there
const HEIGHT: Record<Stuff, (u: number, v: number) => [number, number]> = {
  wood: (u, v) => { const warp = fbm(u, v, 2, 5, 3, 11) * 1.6, line = 0.5 + 0.5 * Math.sin((v * 13 + warp) * Math.PI * 2), fine = fbm(u, v, 3, 60, 2, 23); return [0.45 * line ** 0.6 + 0.55 * fine, 0.75 - 0.35 * line + 0.3 * fine]; },
  straw: (u, v) => { const strand = Math.abs(Math.sin((v * 9 + u * 3 + fbm(u, v, 4, 4, 2, 31) * 0.7) * Math.PI)), fine = fbm(u, v, 6, 50, 2, 37); return [0.7 * strand ** 0.5 + 0.3 * fine, 0.6 + 0.4 * fine]; },
  leaf: (u, v) => { const [d, id] = cells(u, v, 13, 41), [e] = cells(u, v, 29, 47); return [Math.max(0, 1 - d) * (0.55 + 0.45 * id) * 0.8 + Math.max(0, 1 - e) * 0.2, 0.5 + 0.5 * id]; },
  plain: (u, v) => { const n = fbm(u, v, 5, 5, 5, 53); return [n, 0.4 + 0.6 * n]; },
  soil: (u, v) => { const n = fbm(u, v, 7, 7, 5, 61), [d] = cells(u, v, 17, 67); return [n * 0.7 + Math.max(0, 0.55 - d) * 0.6, 0.6 + 0.4 * n]; },
};
const made = new Map<Stuff, THREE.DataTexture>();
/** the picture of a surface: slope, roughness and hollows. Made the first time it's asked for */
export const surfaceTex = (kind: Stuff) => {
  const had = made.get(kind);
  if (had) return had;
  const h = new Float32Array(N * N), r = new Float32Array(N * N), out = new Uint8Array(N * N * 4), f = HEIGHT[kind];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) [h[y * N + x], r[y * N + x]] = f(x / N, y / N);
  const at = (x: number, y: number) => h[((y + N) % N) * N + ((x + N) % N)], byte = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (y * N + x) * 4, here = at(x, y);
    // a hollow is somewhere lower than what's round it, near and a bit further off
    let round = 0;
    for (const d of [3, 8]) round += (at(x + d, y) + at(x - d, y) + at(x, y + d) + at(x, y - d)) / 8;
    out[i] = byte(0.5 - (at(x + 1, y) - at(x - 1, y)) * 2.2);
    out[i + 1] = byte(0.5 - (at(x, y + 1) - at(x, y - 1)) * 2.2);
    out[i + 2] = byte(r[y * N + x]);
    out[i + 3] = byte(1 - Math.max(0, round - here) * 2.4);
  }
  const t = new THREE.DataTexture(out, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  made.set(kind, t);
  return t;
};

type Look = {
  /** how many times the picture repeats in a metre */
  scale?: number;
  /** how deep the surface goes */
  bump?: number;
  /** how dark the hollows are */
  ao?: number;
  /** darker towards the ground it stands on, up to this high */
  foot?: number;
  /** light round the edges, from the sun */
  rim?: number;
  /** how much sun comes through it from behind */
  through?: number;
  /** what colour it is by the time it has */
  flesh?: string;
  /** how much of the sky's light a shadow takes as well, for ground that has to show them */
  shade?: number;
  /** wrapped round the shape's own way instead of from three sides: how many times each way */
  wrap?: [number, number];
};

// after the lights, the last one lit is the sun, with its shadow already in it
const edges = (o: Look) => {
  const f = new THREE.Color(o.flesh ?? '#ffffff'), n = (v: number) => v.toFixed(3);
  return `
  #if NUM_DIR_LIGHTS > 0
  {
    vec3 sunIn = max(directLight.color, 0.0) * RECIPROCAL_PI;
    float facing = clamp(dot(geometryNormal, geometryViewDir), 0.0, 1.0), behind = clamp(dot(geometryViewDir, -directLight.direction), 0.0, 1.0);
    ${o.shade ? `#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
      float sunlit = clamp(directLight.color.g / max(directionalLights[0].color.g, 0.001), 0.0, 1.0);
      vec3 cool = mix(vec3(1.0), mix(vec3(0.4, 0.5, 0.66), vec3(1.0), sunlit), ${n(o.shade)});
      reflectedLight.indirectDiffuse *= cool; totalEmissiveRadiance *= cool;
    #endif` : ''}
    ${o.rim ? `float edge = 1.0 - facing; reflectedLight.directSpecular += sunIn * edge * edge * edge * (0.25 + 0.75 * behind) * ${n(o.rim)};` : ''}
    ${o.through ? `// bent by the surface on the way in, so it glows round the thin parts, and wraps a little past the edge of the light
    float bent = clamp(dot(geometryViewDir, -normalize(directLight.direction + geometryNormal * 0.4)), 0.0, 1.0);
    float wrapped = clamp((dot(geometryNormal, directLight.direction) + 0.5) / 2.25, 0.0, 1.0);
    reflectedLight.directDiffuse += diffuseColor.rgb * vec3(${n(f.r)}, ${n(f.g)}, ${n(f.b)}) * sunIn * (bent * bent * bent * 1.6 + wrapped * 0.35) * ${n(o.through)};` : ''}
  }
  #endif`;
};

/** light at the edges and through the thin parts, and nothing else */
export const lit = <M extends THREE.Material>(mat: M, o: Pick<Look, 'rim' | 'through' | 'flesh' | 'shade'>) => {
  const was = mat.onBeforeCompile, key = mat.customProgramCacheKey.call(mat);
  mat.onBeforeCompile = (sh: any, r: any) => {
    was.call(mat, sh, r);
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>${edges(o)}`);
  };
  mat.customProgramCacheKey = () => `${key}|lit-${JSON.stringify(o)}`;
  return mat;
};

/** makes a material out of something: its slope, roughness and hollows, and what the sun does at its edges */
export const surfaced = <M extends THREE.MeshStandardMaterial>(mat: M, kind: Stuff, o: Look = {}) => {
  const { scale = 1, bump = 0.6, ao = 0.7, foot = 0, wrap } = o, n = (v: number) => v.toFixed(3), tex = { value: surfaceTex(kind) };
  const was = mat.onBeforeCompile, key = mat.customProgramCacheKey.call(mat);
  mat.onBeforeCompile = (sh: any, r: any) => {
    was.call(mat, sh, r);
    sh.uniforms.uStuff = tex;
    const pass = 'varying vec3 vStuffP; varying vec3 vStuffN; varying mat3 vStuffM; varying float vStuffY;\n';
    sh.vertexShader = pass + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      {
        mat3 turn = mat3(1.0); vec3 size = vec3(1.0); vec4 stood = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          turn = mat3(instanceMatrix);
          size = max(vec3(length(turn[0]), length(turn[1]), length(turn[2])), vec3(0.0001));
          turn = mat3(turn[0] / size.x, turn[1] / size.y, turn[2] / size.z);
          stood = instanceMatrix * stood;
        #endif
        vStuffP = ${wrap ? `vec3(uv * vec2(${n(wrap[0])}, ${n(wrap[1])}), 0.0)` : `position * size * ${n(scale)}`};
        vStuffN = normal; vStuffM = normalMatrix * turn; vStuffY = (modelMatrix * stood).y;
      }`);
    sh.fragmentShader = `uniform sampler2D uStuff;\n${pass}` + sh.fragmentShader
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        ${wrap ? `vec4 stuff = texture2D(uStuff, vStuffP.xy);
        vec2 tilt = stuff.xy * 2.0 - 1.0;` : `vec3 side = pow(abs(normalize(vStuffN + 0.0001)), vec3(4.0)); side /= side.x + side.y + side.z;
        vec4 onX = texture2D(uStuff, vStuffP.zy), onY = texture2D(uStuff, vStuffP.xz), onZ = texture2D(uStuff, vStuffP.xy);
        vec4 stuff = onX * side.x + onY * side.y + onZ * side.z;
        vec2 tx = onX.xy * 2.0 - 1.0, ty = onY.xy * 2.0 - 1.0, tz = onZ.xy * 2.0 - 1.0;
        vec3 tilt = vec3(0.0, tx.y, tx.x) * side.x + vec3(ty.x, 0.0, ty.y) * side.y + vec3(tz.x, tz.y, 0.0) * side.z;`}
        float hollow = mix(1.0, stuff.a, ${n(ao)})${foot ? ` * mix(0.5, 1.0, smoothstep(-0.05, ${n(foot)}, vStuffY))` : ''};
        roughnessFactor = clamp(roughnessFactor * (0.55 + 0.65 * stuff.b), 0.08, 1.0);
        diffuseColor.rgb *= (0.84 + 0.24 * stuff.b) * mix(1.0, hollow, 0.35);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        ${wrap ? `{
          vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition); vec2 sx = dFdx(vStuffP.xy), sy = dFdy(vStuffP.xy);
          vec3 a = cross(py, normal), b = cross(normal, px), T = a * sx.x + b * sy.x, B = a * sx.y + b * sy.y;
          float big = max(dot(T, T), dot(B, B)), fit = big > 0.0 ? inversesqrt(big) : 0.0;
          normal = normalize(normal + (T * tilt.x + B * tilt.y) * fit * ${n(bump)});
        }` : `normal = normalize(normal + vStuffM * tilt * ${n(bump)});`}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>${edges(o)}`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
        reflectedLight.indirectDiffuse *= hollow; reflectedLight.indirectSpecular *= hollow; reflectedLight.directDiffuse *= mix(1.0, hollow, 0.3);`);
  };
  mat.customProgramCacheKey = () => `${key}|${kind}-${JSON.stringify(o)}`;
  return mat;
};
