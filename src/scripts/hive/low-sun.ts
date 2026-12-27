// The big moments of light. When the sun's low, first thing and at the end of
// the afternoon, it stands on the horizon and the petals and grass between you
// and it light up. Shafts of it lie across the meadow, and the pollen in the air
// catches it and moves out of the bees' way.
//
// Only looks, worked out in shaders, with its own random numbers.
import * as THREE from 'three';
import { seeded } from './grass';

type Uniform<T> = { value: T };
type Opts = {
  /** the furthest sky photo: the sun hangs on it, and moves with it */
  sky: THREE.Mesh;
  puff: THREE.Texture;
  wind: Uniform<number>;
  light: boolean;
};

/** how low the sun is, 0 to 1, and which way it is as the camera sees it */
export const lowSun = { low: { value: 0 } as Uniform<number>, to: { value: new THREE.Vector3(0, 0, -1) } as Uniform<THREE.Vector3> };
/** how many dots the picture has to each of the page's, set by the page, for things sized in dots */
export const dots = { ratio: 1 };
/** shader code: how much of the low sun comes through something, as an amount of warm light */
export const THROUGH = `
  uniform float uLow; uniform vec3 uSunTo;
  vec3 through(vec3 from) { float k = max(0.0, dot(normalize(from), uSunTo)); return vec3(1.0, 0.74, 0.4) * uLow * k * k * k; }
`;

export function createLowSun(o: Opts) {
  const group = new THREE.Group(), rnd = seeded(909), low = lowSun.low;

  // ---- the sun itself, on the sky ----
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    uniforms: { uLow: low, uRed: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uLow; uniform float uRed; varying vec2 vUv;
      void main() {
        float d = length(clamp(vUv, 0.0, 1.0) - 0.5) * 2.0, edge = 1.0 - smoothstep(0.55, 1.0, d);
        float core = 1.0 - smoothstep(0.05, 0.075, d), halo = exp(-d * 9.0) * 0.7 + exp(-d * 3.2) * 0.34;
        vec3 c = mix(vec3(1.0, 0.86, 0.6), vec3(1.0, 0.5, 0.2), uRed);
        gl_FragColor = vec4((c * halo * edge + mix(vec3(1.0, 0.95, 0.8), vec3(1.0, 0.75, 0.45), uRed) * core * 1.1) * uLow, 1.0);
      }`,
  }));
  disc.renderOrder = -6;
  disc.position.z = 0.002;
  o.sky.add(disc);

  // ---- shafts, standing across the meadow and leaning away from it ----
  const RAYS = o.light ? 4 : 6, pos: number[] = [], uv: number[] = [], ray: number[] = [], idx: number[] = [];
  for (let i = 0; i < RAYS; i++) {
    const z = -9 - i * 4.4, x = ((i * 0.618) % 1 - 0.5) * 22, wide = 2.6 + rnd() * 3, n = pos.length / 3, ph = rnd();
    for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { pos.push(x + (u - 0.5) * wide * (1 + (1 - v) * 0.7) + (1 - v) * 6.5, v * 11, z); uv.push(u, v); ray.push(ph); }
    idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
  }
  const rayGeo = new THREE.BufferGeometry();
  rayGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  rayGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  rayGeo.setAttribute('ray', new THREE.Float32BufferAttribute(ray, 1));
  rayGeo.setIndex(idx);
  const rays = new THREE.Mesh(rayGeo, new THREE.ShaderMaterial({
    uniforms: { uLow: low, uWind: o.wind }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'attribute float ray; varying vec2 vUv; varying float vRay; void main() { vUv = uv; vRay = ray; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uLow; uniform float uWind; varying vec2 vUv; varying float vRay;
      void main() {
        vec2 p = clamp(vUv, 0.0, 1.0);
        float a = sin(p.x * 3.14159); a *= a;
        a *= 0.75 + 0.25 * sin(p.x * 17.0 + vRay * 30.0 + uWind * 0.15);
        a *= smoothstep(0.0, 0.18, p.y) * (1.0 - smoothstep(0.45, 1.0, p.y)) * (0.55 + 0.45 * sin(uWind * 0.21 + vRay * 6.3));
        gl_FragColor = vec4(vec3(1.0, 0.76, 0.42) * max(a, 0.0) * uLow * 0.075, 1.0);
      }`,
  }));
  rays.frustumCulled = false;
  group.add(rays);

  // ---- pollen: a boxful of it goes where the view does, each grain wrapping round ----
  const GRAINS = o.light ? 260 : 440, at = new Float32Array(GRAINS * 3), who = new Float32Array(GRAINS * 2);
  for (let i = 0; i < at.length; i++) at[i] = rnd();
  for (let i = 0; i < who.length; i++) who[i] = rnd();
  const grainGeo = new THREE.BufferGeometry();
  grainGeo.setAttribute('position', new THREE.BufferAttribute(at, 3));
  grainGeo.setAttribute('who', new THREE.BufferAttribute(who, 2));
  const air = { uAt: { value: new THREE.Vector2() }, uBees: { value: new THREE.Vector4(0, 999, 0, 0) }, uDay: { value: 1 }, uSize: { value: 1 }, uTime: { value: 0 } };
  const dot = `uniform sampler2D uPuff; varying vec4 vCol;
    void main() { gl_FragColor = vec4(clamp(vCol.rgb, 0.0, 2.0) * clamp(vCol.a, 0.0, 1.0) * texture2D(uPuff, gl_PointCoord).a, 1.0); }`;
  const grains = new THREE.Points(grainGeo, new THREE.ShaderMaterial({
    uniforms: { ...air, uLow: low, uSunTo: lowSun.to, uWind: o.wind, uPuff: { value: o.puff } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `${THROUGH}
      uniform vec2 uAt; uniform vec4 uBees; uniform float uDay; uniform float uSize; uniform float uWind; uniform float uTime; attribute vec2 who; varying vec4 vCol;
      void main() {
        const vec3 BOX = vec3(20.0, 3.4, 24.0);
        vec3 p = position * BOX;
        p.x += uWind * (0.3 + who.x * 0.35) + sin(uTime * 0.4 + who.y * 6.3) * 0.6;
        p.z += sin(uTime * 0.31 + who.x * 6.3) * 0.7;
        p.y += sin(uTime * 0.5 + who.x * 9.0) * 0.3;
        vec2 rel = mod(p.xz - uAt + BOX.xz * 0.5, BOX.xz) - BOX.xz * 0.5;
        p.xz = uAt + rel;
        p.y = 0.25 + max(p.y, 0.0);
        // out of the bees' way, and along behind them
        vec2 off = p.xz - uBees.xy;
        float near = exp(-dot(off, off) * 0.35);
        p.xz += normalize(off + 0.001) * near * 0.9 + uBees.zw * near * 0.12;
        p.y += near * (0.3 + who.y * 0.7);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float far = max(-mv.z, 0.1);
        gl_PointSize = clamp((0.045 + 0.085 * who.y * who.y) * uSize / far, 1.5, 16.0);
        float edge = 1.0 - smoothstep(0.38, 0.5, max(abs(rel.x) / BOX.x, abs(rel.y) / BOX.z));
        float glint = 0.55 + 0.45 * sin(uTime * (0.8 + who.x * 1.6) + who.y * 40.0);
        vCol = vec4(vec3(1.0, 0.86, 0.5) * 0.42 * uDay + through(mv.xyz) * 3.2, edge * glint * smoothstep(0.5, 1.6, far));
      }`,
    fragmentShader: dot,
  }));
  grains.frustumCulled = false;
  group.add(grains);

  // ---- a breath of it off the flowers, as the bees come down on them ----
  const PUFFS = 3, EACH = 34, dirs = new Float32Array(PUFFS * EACH * 3), ph = new Float32Array(PUFFS * EACH * 2);
  for (let i = 0; i < PUFFS * EACH; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()); dirs.set([Math.cos(a) * r, rnd(), Math.sin(a) * r], i * 3); ph.set([Math.floor(i / EACH), rnd()], i * 2); }
  const puffGeo = new THREE.BufferGeometry();
  puffGeo.setAttribute('position', new THREE.BufferAttribute(dirs, 3));
  puffGeo.setAttribute('who', new THREE.BufferAttribute(ph, 2));
  const spots = Array.from({ length: PUFFS }, () => new THREE.Vector4(0, 999, 0, 9)), hues = Array.from({ length: PUFFS }, () => new THREE.Color());
  let next = 0;
  const puffs = new THREE.Points(puffGeo, new THREE.ShaderMaterial({
    uniforms: { uSpot: { value: spots }, uHue: { value: hues }, uSize: air.uSize, uLow: low, uWind: o.wind, uPuff: { value: o.puff } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform vec4 uSpot[${PUFFS}]; uniform vec3 uHue[${PUFFS}]; uniform float uSize; uniform float uLow; attribute vec2 who; varying vec4 vCol;
      void main() {
        vec4 s = uSpot[int(who.x + 0.5)]; vec3 hue = uHue[int(who.x + 0.5)];
        float t = clamp(s.w / (2.2 + who.y * 1.6), 0.0, 1.0), out1 = 1.0 - (1.0 - t) * (1.0 - t);
        vec3 p = vec3(s.x, 0.55, s.y) + vec3(position.x, 0.0, position.z) * s.z * (0.55 + 0.75 * out1);
        p.y += out1 * (0.5 + position.y * 1.9);
        p.x += t * t * (0.6 + who.y) + sin(t * 5.0 + who.y * 20.0) * 0.15;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp((0.07 + 0.09 * who.y) * uSize / max(-mv.z, 0.1), 1.5, 20.0);
        vCol = vec4(mix(hue, vec3(1.0, 0.82, 0.42), 0.55) * (0.75 + 0.6 * uLow), smoothstep(0.0, 0.08, t) * (1.0 - t) * step(t, 0.999));
      }`,
    fragmentShader: dot,
  }));
  puffs.frustumCulled = false;
  group.add(puffs);

  const to = new THREE.Vector3(), centre = new THREE.Vector3();
  return {
    group,
    /** the screen's size, so the sun's where you can see it and the grains are the right size */
    fit(aspect: number, fov: number, h: number, skyW: number, skyH: number) {
      const seen = (skyW / 1.6) * Math.min(1, aspect / (16 / 9)); // how much of the photo's width is on the screen
      disc.position.x = -Math.min(0.25, (seen / skyW) * 0.36);
      disc.position.y = -0.045;
      const s = 0.62; // of the photo's height, glow and all
      disc.scale.set((s * skyH) / skyW, s, 1);
      air.uSize.value = (h * dots.ratio) / (2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)));
    },
    /** something's been landed on. hue: its pollen */
    puff(x: number, z: number, r: number, hue: string) { spots[next].set(x, z, r, 0); hues[next].set(hue); next = (next + 1) % PUFFS; },
    update(camera: THREE.Camera, dt: number, t: number, s: { low: number; /** 0 dawn, 1 sundown */ red: number; day: number; x: number; z: number; vx: number; vz: number; still: boolean }) {
      low.value = s.low;
      disc.material.uniforms.uRed.value = s.red;
      disc.visible = rays.visible = s.low > 0.01;
      grains.visible = s.day > 0.02 || s.low > 0.01;
      air.uDay.value = s.day; air.uTime.value = s.still ? 0 : t;
      air.uBees.value.set(s.x, s.z, s.vx, s.vz);
      camera.getWorldDirection(to); to.y = 0; to.normalize();
      centre.copy(camera.position).addScaledVector(to, 11);
      air.uAt.value.set(centre.x, centre.z);
      rays.position.set(camera.position.x, 0, camera.position.z);
      rays.rotation.y = Math.atan2(-to.x, -to.z);
      disc.getWorldPosition(lowSun.to.value).sub(camera.position).normalize().transformDirection(camera.matrixWorldInverse);
      let on = false;
      for (const p of spots) { p.w += dt; on ||= p.w < 4; }
      puffs.visible = on;
    },
  };
}
