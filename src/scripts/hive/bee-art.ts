// The honeybee you fly: a tapered, banded abdomen, a furry thorax, big dark
// eyes and two pairs of wings. Nose to +x, about 1 unit long.
//
// The fur is shells: the same shape drawn a few times over, each a little
// bigger and with more of it cut away, so what's left stands up like hairs.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { seeded } from './grass';

const paint = (g: THREE.BufferGeometry, hex: string) => {
  const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  g.deleteAttribute('uv');
  return g.index ? g.toNonIndexed() : g;
};
const tube = (pts: number[][], r: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z))), 7, r, 5);
const ball = (r: number, at: number[], s: number[] = [1, 1, 1], seg = 14) => { const g = new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)); g.scale(s[0], s[1], s[2]); g.translate(at[0], at[1], at[2]); return g; };

export const beeArt = () => {
  // plump at the waist end, drawn in to a blunt tip, and hanging a little
  const ab = new THREE.LatheGeometry([[0, -0.45], [0.06, -0.44], [0.13, -0.39], [0.19, -0.3], [0.228, -0.17], [0.236, -0.04], [0.216, 0.08], [0.165, 0.18], [0.08, 0.23], [0, 0.24]].map(([r, y]) => new THREE.Vector2(r, y)), 16);
  const uv = ab.attributes.uv as THREE.BufferAttribute, p = ab.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getY(i) + 0.45) / 0.69, uv.getX(i)); // along the body, then round it
  ab.rotateZ(-Math.PI / 2);
  ab.scale(1, 0.94, 1);
  ab.rotateZ(0.1);
  ab.translate(-0.28, -0.03, 0);

  const DARK = '#1d140c', parts = [paint(ball(0.145, [0.06, 0.02, 0]), '#3a2914'), paint(ball(0.122, [0.295, -0.005, 0], [0.82, 1.02, 1.12]), '#21170e'), paint(ball(0.05, [0.385, -0.045, 0], [0.7, 1, 1.1], 8), '#6d4f28')];
  for (const k of [-1, 1]) {
    parts.push(paint(ball(0.076, [0.315, 0.02, 0.092 * k], [0.72, 1.28, 0.6], 12), '#090709'));
    parts.push(paint(ball(0.016, [0.352, 0.066, 0.122 * k], [1, 1, 1], 6), '#e8eefc')); // the light in them
    // feelers with an elbow in
    parts.push(paint(tube([[0.375, 0.055, 0.035 * k], [0.43, 0.165, 0.07 * k], [0.5, 0.185, 0.1 * k], [0.585, 0.15, 0.135 * k]], 0.011), DARK));
    for (let l = 0; l < 3; l++) {
      const x = 0.13 - l * 0.095;
      parts.push(paint(tube([[x, -0.09, 0.06 * k], [x + 0.02 - l * 0.03, -0.17, 0.17 * k], [x - 0.07 - l * 0.05, -0.27, 0.15 * k], [x - 0.13 - l * 0.06, -0.31, 0.13 * k]], 0.014), '#2a1c10'));
    }
    parts.push(paint(ball(0.045, [-0.125, -0.25, 0.155 * k], [1.35, 0.95, 0.8], 8), '#f2b330')); // pollen
  }

  // the front wing is long, the back one short and tucked in behind it
  const shape = (long: number, wide: number) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(wide * 0.5, long * 0.2, wide * 0.85, long * 0.62, wide * 0.42, long * 0.96); s.bezierCurveTo(wide * 0.2, long * 1.05, -wide * 0.15, long * 0.95, -wide * 0.2, long * 0.7); s.bezierCurveTo(-wide * 0.22, long * 0.4, -wide * 0.08, long * 0.15, 0, 0); return s; };
  const wingOf = (long: number, wide: number, back: number, y: number) => {
    const g = new THREE.ShapeGeometry(shape(long, wide), 10);
    g.computeBoundingBox();
    const { min, max } = g.boundingBox!, q = g.attributes.position as THREE.BufferAttribute, t = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < q.count; i++) t.setXY(i, (q.getX(i) - min.x) / (max.x - min.x), (q.getY(i) - min.y) / (max.y - min.y));
    g.scale(-1, 1, 1); // the stiff edge leads
    g.rotateZ(back);
    g.rotateX(Math.PI / 2);
    g.translate(0.05, y, 0);
    return g;
  };
  const wing = mergeGeometries([wingOf(0.86, 0.34, 0.2, 0.135), wingOf(0.56, 0.26, 0.68, 0.125)])!;
  return { ab, front: mergeGeometries(parts)!, wing, fur: furGeo() };
};

const SHELLS = 8;
const furGeo = () => {
  const out: THREE.BufferGeometry[] = [];
  for (let s = 0; s < SHELLS; s++) {
    const k = s / (SHELLS - 1);
    for (const [r, at, grow] of [[0.17, [0.06, 0.035, 0], 0.095], [0.105, [0.262, 0.045, 0], 0.035], [0.17, [-0.13, 0.0, 0], 0.07]] as [number, number[], number][]) {
      const g = ball(r + grow * k, at, [1, 1, 1], 14);
      const n = g.attributes.position.count, a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const c = 0.74 + 0.26 * k; a.set([c, c, c], i * 3); }
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
      g.setAttribute('shell', new THREE.BufferAttribute(new Float32Array(n).fill(k), 1));
      out.push(g);
    }
  }
  return mergeGeometries(out)!;
};

/** cuts the shells into hairs. Give it the fur's own material */
export const furry = (mat: THREE.MeshStandardMaterial) => {
  const before = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh: any, r: any) => {
    before.call(mat, sh, r);
    sh.vertexShader = 'attribute float shell; varying float vShell; varying vec2 vHair;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vShell = shell; vHair = uv;');
    sh.fragmentShader = 'varying float vShell; varying vec2 vHair;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec2 hp = vHair * vec2(58.0, 30.0);
      hp.x += 0.5 * mod(floor(hp.y), 2.0);
      vec2 hc = floor(hp), off = fract(sin(vec2(dot(hc, vec2(127.1, 311.7)), dot(hc, vec2(269.5, 183.3)))) * 43758.5453);
      if (vShell > 0.01 && (off.x < vShell * 0.6 || length(fract(hp) - 0.3 - off * 0.4) > mix(0.75, 0.3, vShell))) discard;
      diffuseColor.rgb = clamp(diffuseColor.rgb, 0.0, 1.5);`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * 0.34;');
  };
  mat.customProgramCacheKey = () => 'bee-fur';
  return mat;
};

/** the bands round the abdomen, tail first, with hairs across every edge */
export const drawBands = (c: HTMLCanvasElement, bands: string[]) => {
  const x = c.getContext('2d')!, w = c.width / bands.length, rnd = seeded(77);
  bands.forEach((b, i) => { x.fillStyle = b; x.fillRect(i * w, 0, w + 1, c.height); });
  x.lineWidth = 1;
  for (let i = 0; i < bands.length; i++) for (let n = 0; n < 60; n++) {
    const y = rnd() * c.height, at = i * w + rnd() * w * 0.12, long = w * (0.1 + rnd() * 0.28);
    x.strokeStyle = bands[i];
    x.globalAlpha = 0.35 + rnd() * 0.5;
    x.beginPath(); x.moveTo(at, y); x.lineTo(at - long, y + (rnd() - 0.5) * 3); x.stroke();
  }
  x.globalAlpha = 1;
};
