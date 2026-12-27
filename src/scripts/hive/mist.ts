// Mist lying in the meadow. It has real depth: for every bit of the screen it
// goes along the line of sight a step at a time, adding up how thick the mist
// is there and how much sun gets to it, and stops at whatever's in the way. It
// drifts, it's thickest at the ground, and it opens round the swarm.
//
// It's worked out small and put back over the picture, taking care at edges.
import * as THREE from 'three';
import { FullScreenQuad, Pass } from 'three/examples/jsm/postprocessing/Pass.js';
import { fbm } from './surface';

type Opts = { wind: { value: number }; cloud: { value: number }; clouds: string; light: boolean };

const vert = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const FAR = 75; // metres. Past here it's the ordinary haze
const DEPTH = `
  uniform sampler2D tDepth; uniform mat4 uBack; uniform vec3 uEye;
  // how far off whatever's at this point of the screen is, and which way
  vec4 look(vec2 uv) { vec4 p = uBack * vec4(uv * 2.0 - 1.0, texture2D(tDepth, uv).r * 2.0 - 1.0, 1.0); vec3 d = p.xyz / p.w - uEye; float l = max(length(d), 0.001); return vec4(d / l, min(l, ${FAR.toFixed(1)})); }
`;

export function createMist(o: Opts) {
  const N = 128, px = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = Math.round(fbm(x / N, y / N, 4, 4, 5, 97) * 255); px.set([v, v, v, 255], (y * N + x) * 4); }
  const puffs = new THREE.DataTexture(px, N, N);
  puffs.wrapS = puffs.wrapT = THREE.RepeatWrapping; puffs.magFilter = puffs.minFilter = THREE.LinearFilter; puffs.needsUpdate = true;

  const back = { value: new THREE.Matrix4() }, eye = { value: new THREE.Vector3() }, depth = { value: null as THREE.Texture | null };
  const u = { tDepth: depth, uBack: back, uEye: eye, uPuffs: { value: puffs }, uThick: { value: 0 }, uTop: { value: 2.6 }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uBees: { value: new THREE.Vector2() }, uWind: o.wind, uCloud: o.cloud };
  const march = new THREE.ShaderMaterial({
    uniforms: u, vertexShader: vert, depthTest: false, depthWrite: false,
    fragmentShader: `
      uniform sampler2D uPuffs; uniform float uThick; uniform float uTop; uniform vec3 uSun; uniform vec2 uBees; varying vec2 vUv;
      ${DEPTH}
      ${o.clouds}
      float thick(vec3 p) {
        vec2 go = vec2(uWind * 0.013, uWind * 0.005);
        float n = texture2D(uPuffs, p.xz * 0.028 + go).r * 0.62 + texture2D(uPuffs, p.xz * 0.075 - go * 1.7 + p.y * 0.05).r * 0.38;
        float open = smoothstep(0.8, 5.0, distance(p.xz, uBees));
        return smoothstep(0.34, 0.66, n) * exp(-max(p.y, 0.0) * 1.5) * (1.0 - smoothstep(uTop * 0.6, uTop, p.y)) * (0.25 + 0.75 * open);
      }
      void main() {
        vec4 l = look(vUv);
        // only the part of the line that's in it
        float from = 2.5, to = l.w;
        if (uEye.y > uTop) { if (l.y > -0.001) to = 0.0; else from = max(from, (uTop - uEye.y) / l.y); } else if (l.y > 0.001) to = min(to, (uTop - uEye.y) / l.y);
        float clear = 1.0, sun = 0.0;
        if (to > from) {
          const int STEPS = ${o.light ? 8 : 14};
          float stride = (to - from) / float(STEPS), at = from + stride * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
          // brightest looking towards the sun, as mist is
          float c = dot(l.xyz, uSun), glow = 0.18 + 0.75 / pow(max(1.36 - 1.2 * c, 0.05), 1.5) * 0.36;
          for (int i = 0; i < STEPS; i++) {
            vec3 p = uEye + l.xyz * at;
            float here = 1.0 - exp(-thick(p) * uThick * stride * smoothstep(2.0, 11.0, at));
            sun += clear * here * cloudShade(p.xz) * glow;
            clear *= 1.0 - here;
            at += stride;
          }
        }
        gl_FragColor = vec4(clamp(sun, 0.0, 2.0), clamp(clear, 0.0, 1.0), l.w, 1.0);
      }`.replace('varying vec2 vGround;', ''), // the cloud shadows' code names it, and there's no use for it here
  });
  const put = new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: null }, tMist: { value: null }, uSize: { value: new THREE.Vector2(1, 1) }, uAir: { value: new THREE.Color() }, uSunCol: { value: new THREE.Color() }, tDepth: depth, uBack: back, uEye: eye },
    vertexShader: vert, depthTest: false, depthWrite: false,
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform sampler2D tMist; uniform vec2 uSize; uniform vec3 uAir; uniform vec3 uSunCol; varying vec2 vUv;
      ${DEPTH}
      void main() {
        float d = look(vUv).w;
        // the small picture's nearest points, leaving out any on the wrong side of an edge
        vec2 g = vUv * uSize - 0.5, b = floor(g); vec3 sum = vec3(0.0);
        for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) {
          vec2 q = b + vec2(float(x), float(y)); vec4 m = texture2D(tMist, (q + 0.5) / uSize);
          vec2 e = 1.0 - abs(q - g);
          float w = (e.x * e.y + 0.001) / (0.02 + abs(m.z - d) / max(d, 0.5)) + 0.00001;
          sum += vec3(m.xy, 1.0) * w;
        }
        vec2 m = sum.xy / sum.z;
        vec4 c = texture2D(tDiffuse, vUv);
        gl_FragColor = vec4(min(max(c.rgb, 0.0) * m.y + uAir * (1.0 - m.y) + uSunCol * m.x, 64.0), c.a);
      }`,
  });

  class MistPass extends Pass {
    declare renderToScreen: boolean;
    small = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    quad = new FullScreenQuad();
    setSize(w: number, h: number) { const k = o.light ? 4 : 3, a = Math.max(1, Math.ceil(w / k)), b = Math.max(1, Math.ceil(h / k)); this.small.setSize(a, b); put.uniforms.uSize.value.set(a, b); }
    render(gl: THREE.WebGLRenderer, write: THREE.WebGLRenderTarget, read: THREE.WebGLRenderTarget) {
      depth.value = read.depthTexture;
      this.quad.material = march; gl.setRenderTarget(this.small); this.quad.render(gl);
      put.uniforms.tDiffuse.value = read.texture; put.uniforms.tMist.value = this.small.texture;
      this.quad.material = put; gl.setRenderTarget(this.renderToScreen ? null : write); this.quad.render(gl);
    }
  }
  let pass: MistPass | null = null;
  return {
    /** the page puts this straight after the scene, whose target has to keep its depth */
    get pass() { return (pass ??= new MistPass()); },
    /** what it's drawn with, for getting ready early */
    mats: [march, put],
    /** is there any to draw? */
    get on() { return u.uThick.value > 0.002; },
    /** thick: 0 none, 0.05 a breath of it, 0.3 a misty morning */
    update(camera: THREE.PerspectiveCamera, s: { thick: number; toSun: THREE.Vector3; sun: THREE.DirectionalLight; hemi: THREE.HemisphereLight; haze: THREE.Color; x: number; z: number }) {
      u.uThick.value = s.thick;
      if (s.thick <= 0.002) return;
      back.value.copy(camera.projectionMatrixInverse).premultiply(camera.matrixWorld);
      eye.value.setFromMatrixPosition(camera.matrixWorld);
      u.uSun.value.copy(s.toSun).normalize(); u.uBees.value.set(s.x, s.z);
      put.uniforms.uAir.value.copy(s.hemi.color).multiplyScalar(s.hemi.intensity * 0.2).lerp(s.haze, 0.35);
      put.uniforms.uSunCol.value.copy(s.sun.color).multiplyScalar(s.sun.intensity * 0.2);
    },
  };
}
