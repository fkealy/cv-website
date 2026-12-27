// The evening, once the last wasp's gone: the sun on the hedge, the last
// foragers coming home, and fireflies. There's no clock on it and nothing to
// win. The day's already been counted, so nothing here can change it. As the
// meadow goes blue the lamps come on: the hive's own door first, then the
// cottage a window at a time, then the one over the way home.
//
// Only looks, with its own random numbers.
import * as THREE from 'three';
import { dots } from './low-sun';
import { seeded } from './grass';

type Uniform<T> = { value: T };

/** how long the light takes to go, in seconds. Then it stays as it is, for as long as they're out */
const DUSK = 80;

/** light in the air round a lamp: bright in the middle and a long way out to nothing, with no edge to it */
export const haloTex = () => {
  const N = 64, a = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) {
    const d = Math.min(1, Math.hypot((i % N) + 0.5 - N / 2, Math.floor(i / N) + 0.5 - N / 2) / (N / 2)), k = (1 - d) ** 2 * (0.25 + 0.75 * Math.exp(-d * 5));
    a.set([255, 255, 255, Math.round(255 * k)], i * 4);
  }
  const t = new THREE.DataTexture(a, N, N);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
};

export function createEvening(o: { puff: THREE.Texture; light: boolean }) {
  const rnd = seeded(1207), group = new THREE.Group();

  // ---- fireflies: a boxful that goes where the view does, like the pollen ----
  const N = o.light ? 60 : 90, at = new Float32Array(N * 3), who = new Float32Array(N * 2);
  for (let i = 0; i < at.length; i++) at[i] = rnd();
  for (let i = 0; i < who.length; i++) who[i] = rnd();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(at, 3));
  geo.setAttribute('who', new THREE.BufferAttribute(who, 2));
  const u = { uAt: { value: new THREE.Vector2() }, uBees: { value: new THREE.Vector2() }, uCalm: { value: 0 }, uOut: { value: 0 }, uTime: { value: 0 }, uSize: { value: 1 }, uPuff: { value: o.puff } as Uniform<THREE.Texture> };
  const flies = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform vec2 uAt; uniform vec2 uBees; uniform float uCalm; uniform float uOut; uniform float uTime; uniform float uSize; attribute vec2 who; varying float vGlow;
      void main() {
        const vec2 BOX = vec2(24.0, 26.0);
        float t = uTime * (0.16 + who.x * 0.16) + who.y * 40.0;
        vec2 p = position.xz * BOX + vec2(sin(t) + sin(t * 2.3) * 0.4, cos(t * 0.8) + sin(t * 1.7) * 0.4) * 1.1;
        vec2 rel = mod(p - uAt + BOX * 0.5, BOX) - BOX * 0.5;
        p = uAt + rel;
        // when the bees are still, the near ones come and have a look
        vec2 to = uBees - p; float d = length(to) + 0.001;
        p += to / d * max(0.0, d - 1.3 - who.x) * exp(-d * 0.22) * uCalm * 0.75;
        float y = 0.35 + position.y * position.y * 2.1 + sin(t * 1.9) * 0.18;
        vec4 mv = modelViewMatrix * vec4(p.x, y, p.y, 1.0);
        gl_Position = projectionMatrix * mv;
        float far = max(-mv.z, 0.1);
        gl_PointSize = clamp((0.16 + 0.12 * who.x) * uSize / far, 3.0, 30.0);
        // on for a breath, off for longer, each in its own time, and more of them the later it is
        float beat = fract(uTime * (0.13 + who.x * 0.1) + who.y);
        float edge = 1.0 - smoothstep(0.38, 0.5, max(abs(rel.x) / BOX.x, abs(rel.y) / BOX.y));
        vGlow = smoothstep(0.0, 0.12, beat) * (1.0 - smoothstep(0.2, 0.55, beat)) * edge * step(who.y, uOut) * uOut * smoothstep(0.6, 1.8, far);
      }`,
    fragmentShader: `uniform sampler2D uPuff; varying float vGlow;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0, core = 1.0 - smoothstep(0.08, 0.3, d);
        gl_FragColor = vec4((vec3(0.78, 1.0, 0.32) * texture2D(uPuff, gl_PointCoord).a * 0.8 + vec3(1.0, 1.0, 0.75) * core) * vGlow, 1.0);
      }`,
  }));
  flies.frustumCulled = false;
  flies.visible = false;
  group.add(flies);

  // ---- the lamps: the hive's door, and one hung over the way in to the meadow ----
  const soft = haloTex(), halo = (size: number) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: '#ff9f3e', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); s.scale.setScalar(size); group.add(s); return s; };
  const doorGlow = halo(3.4), doorHeart = halo(0.9), lampGlow = halo(6);
  doorHeart.material.color.set('#ffd694');
  const iron = new THREE.MeshStandardMaterial({ color: '#34302f', roughness: 0.6 }), lampShape = new THREE.Group(), crook = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[1, -3.5, 0], [1, -0.4, 0], [0.9, 0.42, 0], [0.45, 0.62, 0], [0, 0.3, 0]].map((p) => new THREE.Vector3(...(p as [number, number, number])))), 24, 0.045, 7), iron);
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8).scale(0.8, 1.35, 0.8), new THREE.MeshBasicMaterial());
  lampShape.add(crook, new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.18, 8).translate(0, 0.25, 0), iron), new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.06, 8).translate(0, -0.22, 0), iron), new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.35, 5).translate(0, 0.45, 0), iron), flame);
  for (let i = 0; i < 4; i++) lampShape.add(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.42, 4).translate(Math.cos(i * 1.571 + 0.785) * 0.17, 0, Math.sin(i * 1.571 + 0.785) * 0.17), iron));
  lampShape.visible = false;
  group.add(lampShape);
  const COLD = new THREE.Color('#4a4440'), HOT = new THREE.Color('#ffc870').multiplyScalar(1.8);

  // ---- the last foragers, each on its own way in ----
  const LATE = 9, late = Array.from({ length: LATE }, (_, i) => ({ a: (rnd() - 0.5) * 2.1, d: 15 + rnd() * 8, y: 1.3 + rnd() * 1.4, wob: rnd() * 6.3, from: 1 + i * 5.2 + rnd() * 3, takes: 8 + rnd() * 3 }));
  const dir = new THREE.Vector3();
  let t = -1, warm = 0;
  return {
    group,
    LATE,
    get on() { return t >= 0; },
    get t() { return t; },
    begin() { t = 0; },
    end() { t = -1; flies.visible = false; },
    tick(dt: number) { if (t >= 0) t += dt; },
    /** how far the evening's light has come over the meadow, 0 to 1: up slowly, and gone soon after they go in */
    get warm() { return warm; },
    ease(dt: number) { warm = t >= 0 ? Math.max(warm, THREE.MathUtils.smoothstep(t, 0, 7)) : Math.max(0, warm - dt / 1.2); },
    /** gold to begin with, 0, and dusk by the end, 1 */
    get late1() { return THREE.MathUtils.smoothstep(t < 0 ? DUSK : t, 12, DUSK); },
    /** the hour: the sun on the hedge, then the last of the light */
    get hour() { return 0.86 + 0.16 * Math.min(1, Math.max(0, t) / DUSK); },
    /** how many of the fireflies are out, 0 to 1 */
    get out() { return t < 0 ? 0 : THREE.MathUtils.smoothstep(t, 10, 50); },
    /** how lit each lamp is, 0 to 1 */
    lit(what: 'door' | 'lamp' | number) { const from = what === 'door' ? 2 : what === 'lamp' ? 30 : [9, 16, 23][what]; return t < 0 ? 0 : THREE.MathUtils.smoothstep(t, from, from + (what === 'door' ? 8 : 1.6)); },
    /** where they are tonight. crook: it needs something to hang from */
    hang(door: { y: number; z: number }, lamp: { x: number; y: number; z: number }, stick: boolean) {
      doorGlow.position.set(0, door.y + 0.12, door.z - 0.3); doorHeart.position.set(0, door.y + 0.04, door.z - 0.1);
      lampShape.position.set(lamp.x, lamp.y - 0.62, lamp.z); lampGlow.position.copy(lampShape.position);
      crook.visible = stick;
    },
    lamps(on: boolean, time: number, still: boolean) {
      const d = on ? this.lit('door') : 0, l = on ? this.lit('lamp') : 0, flick = still ? 1 : 1 + Math.sin(time * 6.3) * 0.03 + Math.sin(time * 10.7) * 0.025;
      doorGlow.visible = doorHeart.visible = d > 0.01; lampGlow.visible = l > 0.01; lampShape.visible = on;
      doorGlow.material.opacity = 0.62 * d * flick; doorHeart.material.opacity = 0.85 * d * flick; lampGlow.material.opacity = 0.75 * l * flick;
      (flame.material as THREE.MeshBasicMaterial).color.copy(COLD).lerp(HOT, l);
    },
    fit(h: number, fov: number) { u.uSize.value = (h * dots.ratio) / (2 * Math.tan(THREE.MathUtils.degToRad(fov / 2))); },
    /** where the nth late bee is and the way it's facing, or nothing if it's not in the air */
    late(i: number) {
      const b = late[i], k = (t - b.from) / b.takes;
      if (t < 0 || k <= 0 || k >= 1) return null;
      const at = (q: number) => { const r = b.d * (1 - q) * (1 - q * 0.25) + 0.75, w = Math.sin(q * 11 + b.wob) * 0.9 * (1 - q); return { x: Math.sin(b.a * (1 - q * 0.6)) * r + w, z: -Math.cos(b.a * (1 - q * 0.6)) * r, y: b.y * (1 - q * q) + 0.3 }; };
      const p = at(k), n = at(Math.min(1, k + 0.02));
      return { ...p, dx: n.x - p.x, dz: n.z - p.z };
    },
    update(camera: THREE.Camera, s: { t: number; x: number; z: number; calm: number; still: boolean }) {
      const out = this.out;
      flies.visible = out > 0.01;
      if (!flies.visible) return;
      camera.getWorldDirection(dir); dir.y = 0; dir.normalize();
      u.uAt.value.set(camera.position.x + dir.x * 11, camera.position.z + dir.z * 11);
      u.uBees.value.set(s.x, s.z);
      u.uCalm.value += (s.calm - u.uCalm.value) * 0.02;
      u.uOut.value = out;
      u.uTime.value = s.still ? 1.3 : s.t;
    },
  };
}
