// Work previews, drawn on WebGL planes in the same language as the particle
// wave behind the page. A screenshot assembles out of dots on a wave that
// damps to still the first time it scrolls into view (front-page index
// thumbnails and case study shots alike), then rests as the real picture.
// Dots resolving is the only effect: no cursor swell over the pictures.
// Nothing moves when idle.
//
// The <img> tags stay in the markup as the fallback; when this module takes
// over they are hidden and only used as texture sources.
import gsap from 'gsap';
import * as THREE from 'three';
import { reduceMotion, holdWave } from './v2';

const VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D uTex;
  uniform float uTime;
  uniform float uReveal;   // 0 = nothing, 1 = the clean picture
  uniform float uStir;     // wave energy; kicked on open, damps to still
  uniform float uHover;    // pointer over the plane
  uniform vec2 uMouse;     // pointer in plane uv
  uniform float uAspect;   // plane width / height
  uniform float uSeed;
  uniform vec2 uPx;        // one css pixel in uv
  uniform float uCell;     // dot pitch in css pixels
  uniform float uAxis;     // 0 = assemble top to bottom, 1 = right to left
  uniform float uFade;     // row strips: width of the dot gradient on the left edge, in uv
  uniform vec2 uUvScale;   // cover-fit of the texture onto the plane
  uniform vec2 uUvOffset;
  uniform float uDots;     // 1 = every dot the same size: a dot version of the picture
  uniform float uInvert;   // inverted theme: the field's palette flips like the wave's
  varying vec2 vUv;

  const vec3 ACCENT = vec3(0.961, 0.725, 0.259);

  float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }

  void main() {
    float t = uTime;
    float rv = uReveal;
    float energy = clamp((1.0 - rv) + uStir, 0.0, 1.0);

    // The picture is a field of dots, the same idea as the wave behind the
    // page. Cells are square in css pixels.
    vec2 cellsN = (1.0 / uPx) / uCell;
    vec2 cid = floor(vUv * cellsN);
    vec2 cuv = fract(vUv * cellsN) - 0.5;
    vec2 ccenter = (cid + 0.5) / cellsN;
    float thr = hash2(cid + uSeed);

    // The cursor swell, the same shape as the one in the wave behind the
    // page: a bump about 110px wide with rings ~70px apart running out from
    // the pointer. Measured in css pixels so it is the same size everywhere.
    vec2 dpx = (vUv - uMouse) / uPx;
    float dist = length(dpx);
    float sw = exp(-dist * dist / (110.0 * 110.0)) * uHover;
    float ring = sin(dist * 0.09 - t * 2.4);

    // Assembly sweeps across the plane; each dot joins in its own time.
    float sweep = mix(1.0 - vUv.y, 1.0 - vUv.x, uAxis);
    float lr = smoothstep(0.0, 0.35, rv * 1.55 - sweep * 0.8 - thr * 0.45);

    // Row strips: the left side is a gradient of dot size, steady like the
    // grid, and the swell pushes it out towards the pointer. Each dot starts
    // at its own point so there is no straight line where they begin, and
    // nothing reaches the plane's boundary.
    float edgeOn = step(0.001, uFade);
    float ex = vUv.x + 0.5 * uFade * sw * (0.7 + 0.3 * ring);
    float start = 0.06 + thr * 0.35 * uFade;
    float edge = smoothstep(start, start + uFade, ex) * smoothstep(0.0, 0.05, vUv.x);
    lr *= mix(1.0, edge, edgeOn);
    lr = mix(lr, 0.5, uDots);

    // A wave runs through the dots while there is energy, then stills.
    float wave = sin(ccenter.x * 22.0 + t * 3.0) * cos(ccenter.y * 16.0 + t * 2.3);
    float wave2 = sin((ccenter.x + ccenter.y) * 30.0 - t * 2.6);
    float radius = lr * (0.78 + 0.2 * wave * energy + 0.22 * sw * ring);
    float dot = smoothstep(radius, radius - 0.14, length(cuv));
    float cover = max(dot, smoothstep(0.86, 1.0, lr));

    // While assembling, a dot carries its cell's colour; it resolves to the
    // true pixel as it settles. The wave nudges where it samples from.
    vec2 uv = mix(ccenter, vUv, smoothstep(0.3, 1.0, lr));
    uv += vec2(wave, wave2) * 0.012 * energy;

    // Hover: a gentle push-in, and the swell lifts the picture in rings,
    // settling once the pointer leaves.
    vec2 c = vec2(0.5);
    uv = c + (uv - c) * (1.0 - 0.03 * uHover);
    uv += (dpx / max(dist, 0.0001)) * ring * sw * 5.0 * uPx;

    vec2 tuv = clamp(uv, 0.0, 1.0) * uUvScale + uUvOffset;
    vec3 col = texture2D(uTex, tuv).rgb;

    // At rest the dots wear the background wave's palette (navy in the dark,
    // amber in the light, by the picture's brightness), so a thumbnail reads
    // as part of the same field; resolving gives them the picture's colours.
    // (written out: 'dot' is a local above, which hides the built-in)
    float luma = col.r * 0.299 + col.g * 0.587 + col.b * 0.114;
    vec3 deep = mix(vec3(0.16, 0.20, 0.38), vec3(0.04, 0.04, 0.055), uInvert);
    vec3 warm = mix(vec3(0.96, 0.73, 0.26), vec3(0.95, 0.94, 0.91), uInvert);
    vec3 field = mix(deep, warm, smoothstep(0.2, 1.0, luma) * 0.72) * 0.9;
    col = mix(col, field, uDots * 0.82);

    // Amber on the dots still joining, and a warm lift under the swell.
    float front = clamp(1.0 - abs(lr - 0.5) * 2.0, 0.0, 1.0) * max(1.0 - rv, edgeOn * 0.6);
    col = mix(col, ACCENT, front * 0.45);
    col += ACCENT * sw * 0.10 * (0.5 + 0.5 * ring);

    // One-pixel frame in the site's line colour.
    float bx = step(vUv.x, uPx.x) + step(1.0 - uPx.x, vUv.x);
    float by = step(vUv.y, uPx.y) + step(1.0 - uPx.y, vUv.y);
    col = mix(col, vec3(0.93, 0.92, 0.9), 0.22 * clamp(bx + by, 0.0, 1.0));

    gl_FragColor = vec4(col, cover * smoothstep(0.0, 0.05, rv));
  }
`;

function webglOK() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

// ---------- textures ----------
const loader = new THREE.TextureLoader();
const texCache = new Map<string, Promise<THREE.Texture>>();
function loadTexture(src: string) {
  let p = texCache.get(src);
  if (!p) {
    p = new Promise<THREE.Texture>((resolve, reject) => {
      loader.load(
        src,
        (tex) => {
          tex.minFilter = THREE.LinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.generateMipmaps = false;
          resolve(tex);
        },
        undefined,
        reject,
      );
    });
    texCache.set(src, p);
  }
  return p;
}

// ---------- a screenshot plane ----------
class Shot {
  mesh: THREE.Mesh;
  u: Record<string, THREE.IUniform>;
  w = 1;
  h = 1;
  rect = new DOMRect();
  // pointer state, smoothed in update()
  hoverTarget = 0;
  mouseTarget = new THREE.Vector2(0.5, 0.5);
  rotTarget = new THREE.Vector2();

  constructor() {
    this.u = {
      uTex: { value: null },
      uTime: { value: 0 },
      uReveal: { value: 0 },
      uStir: { value: 0 },
      uHover: { value: 0 },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uAspect: { value: 1.6 },
      uSeed: { value: Math.random() * 100 },
      uPx: { value: new THREE.Vector2(0.002, 0.003) },
      uCell: { value: 7 },
      uAxis: { value: 0 },
      uFade: { value: 0 },
      uUvScale: { value: new THREE.Vector2(1, 1) },
      uUvOffset: { value: new THREE.Vector2(0, 0) },
      uDots: { value: 0 },
      uInvert: { value: document.documentElement.dataset.theme === 'inverted' ? 1 : 0 },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.u,
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    this.mesh.visible = false;
    allShots.push(this);
  }

  setTexture(tex: THREE.Texture) {
    this.u.uTex.value = tex;
    this.mesh.visible = true;
  }

  // Size in css pixels; position is the plane's centre in scene units
  // (scene origin = canvas centre, y up).
  layout(x: number, y: number, w: number, h: number) {
    this.w = w;
    this.h = h;
    this.mesh.scale.set(w, h, 1);
    this.mesh.position.set(x, y, 0);
    this.u.uAspect.value = w / h;
    (this.u.uPx.value as THREE.Vector2).set(1 / w, 1 / h);
  }

  // Cover-fit the texture on the plane, anchored to the top of the picture
  // so a short strip shows the top of the site rather than its middle.
  cover(texAspect: number) {
    const planeAspect = this.w / this.h;
    const sc = this.u.uUvScale.value as THREE.Vector2;
    const off = this.u.uUvOffset.value as THREE.Vector2;
    if (planeAspect > texAspect) {
      sc.set(1, texAspect / planeAspect);
      off.set(0, 1 - sc.y);
    } else {
      sc.set(planeAspect / texAspect, 1);
      off.set((1 - sc.x) / 2, 0);
    }
  }

  pointer(clientX: number, clientY: number) {
    const r = this.rect;
    this.mouseTarget.set((clientX - r.left) / r.width, 1 - (clientY - r.top) / r.height);
  }

  // Put energy into the wave; it damps back to still.
  stir(amount = 0.8, duration = 1.2) {
    gsap.killTweensOf(this.u.uStir);
    this.u.uStir.value = amount;
    gsap.to(this.u.uStir, { value: 0, duration, ease: 'power2.out' });
  }

  update(t: number) {
    const u = this.u;
    u.uTime.value = t;
    u.uHover.value += (this.hoverTarget - u.uHover.value) * 0.08;
    (u.uMouse.value as THREE.Vector2).lerp(this.mouseTarget, 0.18);
  }
}

// Every plane follows the theme switch.
const allShots: Shot[] = [];
document.addEventListener('fk:theme', () => {
  const v = document.documentElement.dataset.theme === 'inverted' ? 1 : 0;
  for (const s of allShots) s.u.uInvert.value = v;
});

// ---------- a canvas with a pixel-true perspective camera ----------
class Stage {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera: THREE.PerspectiveCamera;
  canvas: HTMLCanvasElement;
  w = 1;
  h = 1;
  fov = 26;
  active = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x000000, 0);
    this.camera = new THREE.PerspectiveCamera(this.fov, 1, 1, 6000);
  }

  resize(w: number, h: number) {
    if (w < 1 || h < 1) return;
    this.w = w;
    this.h = h;
    this.renderer.setSize(w, h, false);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.camera.aspect = w / h;
    // Distance at which one scene unit is one css pixel on the z=0 plane.
    this.camera.position.z = h / 2 / Math.tan(THREE.MathUtils.degToRad(this.fov / 2));
    this.camera.updateProjectionMatrix();
  }

  // DOM rect -> scene centre, relative to the canvas rect
  toScene(r: DOMRect) {
    const cr = this.canvas.getBoundingClientRect();
    return {
      x: r.left - cr.left + r.width / 2 - cr.width / 2,
      y: cr.height / 2 - (r.top - cr.top + r.height / 2),
    };
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}

// ---------- front-page index: thumbnails ----------
// The real screenshot is the resting state, so the list can be scanned at a
// glance. Each one assembles out of dots and settles the first time it
// scrolls into view (the same as a case study shot); hovering a row stills
// the background wave behind it while the picture holds still.
export function initWorkThumbs() {
  const thumbs = Array.from(document.querySelectorAll<HTMLElement>('.work-thumb'));
  if (!thumbs.length) return;
  const gl = !reduceMotion && webglOK();
  document.documentElement.classList.toggle('has-thumb-gl', gl);
  document.documentElement.classList.toggle('no-motion', reduceMotion);
  const canHover = window.matchMedia('(hover: hover)').matches;

  // The wave stills while you look at a piece of work, with or without GL
  // on the thumbnails.
  if (canHover && !reduceMotion) {
    for (const el of thumbs) {
      const link = el.closest<HTMLElement>('a');
      link?.addEventListener('pointerenter', () => holdWave(0.12));
      link?.addEventListener('pointerleave', () => holdWave(1));
    }
  }
  if (!gl) return;

  const items = thumbs.map((el) => {
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    el.appendChild(canvas);
    const stage = new Stage(canvas);
    const shot = new Shot();
    shot.u.uCell.value = 4;
    shot.mesh.visible = false;
    stage.scene.add(shot.mesh);
    const item = { el, stage, shot, onScreen: false, seen: false };

    const layout = () => {
      const r = el.getBoundingClientRect();
      stage.resize(Math.round(r.width), Math.round(r.height));
      shot.rect = r;
      shot.layout(0, 0, r.width, r.height);
      shot.cover(1440 / 900);
    };
    new ResizeObserver(layout).observe(el);
    layout();

    new IntersectionObserver(([en]) => {
      item.onScreen = en.isIntersecting;
      if (en.isIntersecting && !item.seen) {
        item.seen = true;
        loadTexture(el.dataset.src!).then((tex) => {
          shot.setTexture(tex);
          layout();
          shot.stir(0.9, 1.6);
          gsap.to(shot.u.uReveal, { value: 1, duration: 1.3, ease: 'power2.out', delay: 0.05 });
        });
      }
    }, { threshold: 0.35 }).observe(el);

    return item;
  });

  const t0 = performance.now();
  gsap.ticker.add(() => {
    const t = (performance.now() - t0) / 1000;
    for (const it of items) {
      if (!it.onScreen || !it.shot.mesh.visible) continue;
      it.shot.update(t);
      it.stage.render();
    }
  });
}

// ---------- case study pages: shots assemble as they scroll into view ----------
export function initCaseShots({ firstInPlace = false } = {}) {
  const figs = Array.from(document.querySelectorAll<HTMLElement>('.cs-shot'));
  if (!figs.length) return;
  const gl = !reduceMotion && webglOK();
  document.documentElement.classList.toggle('has-case-gl', gl);
  if (!gl) return;

  const items = figs.map((el, index) => {
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    el.appendChild(canvas);
    const stage = new Stage(canvas);
    const shot = new Shot();
    const img = el.querySelector('img')!;
    // The first shot may already be on screen, grown out of the thumbnail
    // by the page transition: it takes over as the finished picture.
    const inPlace = firstInPlace && index === 0;
    if (!inPlace) el.classList.add('gl-on'); // drawn from dots from the start
    const texAspect = (img.width || 16) / (img.height || 10);
    shot.u.uCell.value = 7;
    shot.mesh.visible = false;
    stage.scene.add(shot.mesh);
    const item = { el, stage, shot, onScreen: false, seen: false };

    const layout = () => {
      const r = el.getBoundingClientRect();
      stage.resize(Math.round(r.width), Math.round(r.height));
      shot.rect = r;
      shot.layout(0, 0, r.width, r.height);
      shot.cover(texAspect);
    };
    new ResizeObserver(layout).observe(el);
    layout();

    new IntersectionObserver(([en]) => {
      item.onScreen = en.isIntersecting;
      if (en.isIntersecting && !item.seen) {
        item.seen = true;
        loadTexture(el.dataset.src!).then((tex) => {
          shot.setTexture(tex);
          layout();
          if (inPlace) {
            shot.u.uReveal.value = 1;
          } else {
            shot.stir(1, 1.8);
            gsap.to(shot.u.uReveal, { value: 1, duration: 1.4, ease: 'power2.out', delay: 0.05 });
          }
          // The in-place shot hands over from its <img> once the plane has drawn.
          if (inPlace) requestAnimationFrame(() => el.classList.add('gl-on'));
        });
      }
    }, { threshold: 0.2 }).observe(el);

    return item;
  });

  const t0 = performance.now();
  gsap.ticker.add(() => {
    const t = (performance.now() - t0) / 1000;
    for (const it of items) {
      if (!it.onScreen || !it.shot.mesh.visible) continue;
      it.shot.update(t);
      it.stage.render();
    }
  });
}
