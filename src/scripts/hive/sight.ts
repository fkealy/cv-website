// Bee sight: the meadow in the colours a bee has and you don't. Bees see
// ultraviolet and can't see red, so the grass goes dull, and flowers with
// nectar in them light up with the target a lot of real ones have: dark in the
// middle, where the nectar is, and bright round it. The more there is, the
// brighter.
//
// This is the lights. The rest of the picture is changed by the last effect in
// hive.astro (`uSee`), which lets this violet through and nothing else.
import * as THREE from 'three';

type Lit = { x: number; z: number; r: number; n: number; max: number; flow: boolean; at: { x: number; z: number; hy: number; n: number; max: number }[] };

export function createSight(most: number) {
  const pos = new Float32Array(most * 3), how = new Float32Array(most * 3); // how: size, brightness, and what it is: 0 a flower, 1 the glow over a patch, 2 a raider, 3 the raider picked out
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('how', new THREE.BufferAttribute(how, 3));
  const u = { uK: { value: 0 }, uT: { value: 0 }, uTall: { value: 800 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: `
      attribute vec3 how; uniform float uTall; uniform float uK; varying vec3 vHow;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.0);
        vHow = how;
        if (how.z > 1.5) p.xyz *= 1.0 - 1.2 / max(3.0, length(p.xyz)); // a raider's is in front of it, not lost behind
        gl_Position = projectionMatrix * p;
        gl_PointSize = uK < 0.01 ? 0.0 : how.x * uTall * projectionMatrix[1][1] * 0.5 / max(0.5, -p.z);
      }`,
    fragmentShader: `
      uniform float uK; uniform float uT; varying vec3 vHow;
      void main() {
        vec2 q = gl_PointCoord * 2.0 - 1.0;
        float r = length(q), a = atan(q.y, q.x), light;
        if (vHow.z > 1.5) { // a raider: a halo, and a target round the one they're all going for. Never so bright it goes white
          float on = pow(max(0.0, 1.0 - r), 1.3) * 0.75, ring = vHow.z > 2.5 ? smoothstep(0.1, 0.03, abs(r - 0.62)) : 0.0;
          gl_FragColor = vec4(vec3(0.8, 0.1, 1.0) * min(1.0, on + ring) * vHow.y * uK, 1.0);
          return;
        }
        if (vHow.z > 0.5) light = pow(max(0.0, 1.0 - r), 2.2) * 0.5; // over the patch
        else {
          float petals = 0.74 + 0.2 * cos(a * 6.0);
          light = smoothstep(petals, petals - 0.3, r) * smoothstep(0.12, 0.34, r) + 0.22 * pow(max(0.0, 1.0 - r), 2.0);
        }
        light *= vHow.y * uK * (0.9 + 0.1 * sin(uT * 2.4 + vHow.x * 40.0));
        gl_FragColor = vec4(vec3(0.86, 0.3, 1.0) * light, light);
      }`,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 5;
  const px = new THREE.Vector2();
  points.onBeforeRender = (r: THREE.WebGLRenderer) => { u.uTall.value = r.getDrawingBufferSize(px).y; };
  let k = 0;
  return {
    points,
    /** 0 your eyes, 1 hers */
    get k() { return k; },
    /** raiders: who's lit up in a fight. pick: the one they're all going for */
    tick(on: boolean, still: boolean, patches: Lit[], t: number, dt: number, raiders?: { x: number; z: number; r: number; pick: boolean }[]) {
      k = still ? Number(on) : THREE.MathUtils.clamp(k + (on ? dt : -dt) / 0.45, 0, 1);
      u.uK.value = k * k * (3 - 2 * k); u.uT.value = still ? 0 : t;
      if (!k) return;
      let i = 0;
      const put = (x: number, y: number, z: number, size: number, light: number, patch: number) => { if (i < most) { pos.set([x, y, z], i * 3); how.set([size, light, patch], i++ * 3); } };
      if (raiders) for (const e of raiders) {
        put(e.x, 0.85, e.z, (e.r + 0.25) * (e.pick ? 7 + 0.7 * Math.sin(t * 12) : 4.6), e.pick ? 1 : 0.85, e.pick ? 3 : 2);
      }
      else for (const p of patches) {
        if (p.n <= 0.05) continue;
        // the richest you'd find on an ordinary day is about 25
        const rich = Math.min(1, p.n / 25);
        put(p.x, 0.9, p.z, p.r * (p.flow ? 4.4 : 3), (0.18 + 0.5 * rich) * (p.flow ? 1.7 : 1), 1);
        for (const f of p.at) if (f.n > 0) put(f.x, f.hy + 0.06, f.z, 0.42 + 0.4 * rich, (0.35 + 0.85 * rich) * (0.3 + 0.7 * (f.n / f.max)) * (p.flow ? 1.35 : 1), 0);
      }
      geo.setDrawRange(0, i);
      geo.attributes.position.needsUpdate = geo.attributes.how.needsUpdate = true;
    },
  };
}
