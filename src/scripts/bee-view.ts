// One bee up close, the way a game shows you a character: the bee on its
// own, lit like a model, that you can turn any way you like by dragging, as
// if it were inside a globe (faint rings round it show which way is up).
// Labels sit on the parts they name and fade as those parts turn away, so
// there's nothing to cross-reference. A sheet beside it says who she is.
//
// She's the bee you pressed on the comb (beeModels in hive-models.ts, in her
// own coat), with more hairs and rounder edges for being seen this close. Old
// ones have lost some hair and have thin wings, and foragers carry pollen.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { bands, beeModels, type BeeSet } from './hive/hive-models';
import type { Coat } from './hive/night-comb';

export type Part = 'antennae' | 'eyes' | 'ocelli' | 'wings' | 'thorax' | 'headGlands' | 'waxGlands' | 'sting' | 'basket' | 'abdomen' | 'dot';
export type Look = 'young' | 'adult' | 'old' | 'queen';
export type Sheet = {
  name: string;
  kicker: string;
  meta: string;
  /** days lived, out of how many she's likely to get */
  life?: { lived: number; total: number; note: string };
  /** her place in the run of jobs a worker does as she ages */
  jobs?: { list: string[]; at: number };
  facts: string[];
  look: Look;
  pollen: boolean;
  pins: [Part, string][];
};

// where each part is on the bee (nose to +x, up +z, as on the comb), and which
// way that part faces, so its label can fade when it turns away
type Spot = [number, number, number, number, number, number];
const AT: Record<Part, Spot> = {
  antennae: [0.92, 0.23, 0.12, 0.8, 0.2, 0.6],
  eyes: [0.5, 0.26, 0.03, 0.35, 1, 0],
  ocelli: [0.46, 0, 0.22, 0.2, 0, 1],
  wings: [-0.72, 0.55, 0.38, 0, 0.3, 1],
  thorax: [0, 0, 0.42, 0, 0, 1],
  headGlands: [0.66, 0, 0, 1, 0, 0.3],
  waxGlands: [-0.8, 0, -0.42, 0, 0, -1],
  sting: [-1.5, 0, -0.14, -1, 0, 0],
  basket: [-0.57, 0.84, 0, 0, 1, 0.2],
  abdomen: [-0.85, 0.36, 0, 0, 1, 0.2],
  dot: [0.02, 0, 0.4, 0, 0, 1],
};
// the queen's longer behind the waist
const QUEEN_AT: Partial<Record<Part, Spot>> = { sting: [-2.27, 0, -0.13, -1, 0, 0], abdomen: [-1.35, 0.31, 0, 0, 1, 0.2] };
const ONE = new THREE.Vector3(1, 1, 1);

export function openBeeView(host: HTMLElement, o: { count: number; index: number; sheet: (i: number) => Sheet; coat: (i: number) => Coat; reduceMotion: boolean; onClose: () => void }) {
  const el = document.createElement('div');
  el.className = 'hg-beeview';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', 'A bee up close');
  el.innerHTML = `
    <div class="hg-bv-stage">
      <canvas aria-hidden="true"></canvas>
      <div class="hg-bv-pins" aria-hidden="true"></div>
      <p class="hg-bv-help">Drag to turn her any way<span>. Double-click to set her straight</span>.</p>
    </div>
    <div class="hg-bv-sheet" data-long aria-live="polite"></div>
    <div class="hg-bv-nav">
      <button type="button" data-bv-prev aria-label="Previous bee">‹</button>
      <button type="button" class="hg-bv-back" data-bv-close>Back to the comb</button>
      <button type="button" data-bv-next aria-label="Next bee">›</button>
    </div>`;
  host.appendChild(el);
  const stage = el.querySelector<HTMLElement>('.hg-bv-stage')!;
  const canvas = el.querySelector('canvas')!;
  const pinsEl = el.querySelector<HTMLElement>('.hg-bv-pins')!;
  const sheetEl = el.querySelector<HTMLElement>('.hg-bv-sheet')!;

  // ---- the scene: the bee, lit like a model on a dark stage ----
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping; // as on the comb
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.32;
  pmrem.dispose();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 0, 6);
  scene.add(new THREE.HemisphereLight('#fff4dc', '#2a1a10', 0.5));
  const key = new THREE.DirectionalLight('#ffe0b8', 2.5);
  key.position.set(2, 3, 4);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(1024);
  key.shadow.normalBias = 0.02;
  key.shadow.bias = -0.0006;
  Object.assign(key.shadow.camera, { left: -1.8, right: 1.8, top: 1.8, bottom: -1.8, near: 1, far: 10 });
  scene.add(key);
  const rim = new THREE.DirectionalLight('#ffb060', 1.7);
  rim.position.set(-3, 1, -4);
  scene.add(rim);
  const fill = new THREE.DirectionalLight('#9ab4ff', 0.5);
  fill.position.set(-3, -2, 2);
  scene.add(fill);

  // the globe: the bee and its rings turn together
  const globe = new THREE.Group();
  scene.add(globe);
  const ringMat = new THREE.MeshBasicMaterial({ color: '#f5b942', transparent: true, opacity: 0.16, depthWrite: false });
  const ring = (rx: number, ry: number) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.006, 6, 120), ringMat);
    m.rotation.set(rx, ry, 0);
    globe.add(m);
    return m;
  };
  ring(Math.PI / 2, 0); // the equator
  ring(0, 0);
  ring(0, Math.PI / 2);

  // one worker and one queen, each made the first time she's needed, and dressed for who she is
  type Model = { set: BeeSet; g: THREE.Group; sting: THREE.Mesh };
  const models: { worker?: Model; queen?: Model } = {};
  const SHELLS = matchMedia('(max-width: 759px)').matches ? 20 : 30;
  const model = (royal: boolean): Model => {
    const set = beeModels(royal ? 'queen' : 'worker', 1, SHELLS, true), g = new THREE.Group();
    // stood up out of the comb: her nose towards you, her back to the top
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)));
    // both to the same scale, so the queen's as much longer than a worker here as she is on the comb
    g.position.set(0, 0, royal ? 0.76 : 0.34); // her middle at the globe's middle
    set.all.forEach((m) => (m.count = 1));
    const sting = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.16, 16), new THREE.MeshStandardMaterial({ color: '#2a1a0c', roughness: 0.4 }));
    sting.rotation.z = Math.PI / 2;
    sting.position.set(-0.24 - set.long, 0, -0.13);
    g.add(...set.all, sting);
    globe.add(g);
    return { set, g, sting };
  };
  let made: Model | null = null;
  const M4 = new THREE.Matrix4(), QT = new THREE.Quaternion(), EU = new THREE.Euler(), VP = new THREE.Vector3(), HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
  const put = (ms: THREE.InstancedMesh[], x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => ms.forEach((m) => { m.setMatrixAt(0, M4.compose(VP.set(x, y, z), QT.setFromEuler(EU.set(rx, ry, rz)), ONE)); m.instanceMatrix.needsUpdate = true; });
  // how she holds herself, as on the comb: she breathes, and looks about
  const pose = (t: number) => {
    const { set: s } = made!;
    put([s.ab, ...s.abFur], -0.24, 0, 0, 0, (s.long > 1.5 ? -0.06 : -0.11) + Math.sin(t * 1.6) * 0.02);
    put([s.head, ...s.face, ...s.eyes], 0.46, 0, -0.02, 0, 0.12 + Math.sin(t * 0.9) * 0.04, Math.sin(t * 1.3) * 0.1 * Math.sin(t * 0.5));
  };
  const dress = (s: Sheet, c: Coat) => {
    if (made) made.g.visible = false;
    const royal = s.look === 'queen', old = s.look === 'old';
    made = royal ? (models.queen ??= model(true)) : (models.worker ??= model(false));
    made.g.visible = true;
    const b = made.set, tint = (ms: THREE.InstancedMesh[], hex: string) => ms.forEach((m) => { m.setColorAt(0, new THREE.Color(hex)); m.instanceColor!.needsUpdate = true; });
    bands(b.skin, c.col, c.band, royal);
    tint(b.thFur, c.fur);
    tint(b.face, c.fur);
    tint([b.pollen], c.pollen);
    tint([b.dot], c.dot);
    // an old bee's hair has worn short, so more of her shine shows, and her wings have thinned
    b.thFur.forEach((m, i) => (m.visible = !old || i < b.thFur.length * 0.55));
    b.abFur.forEach((m, i) => (m.visible = !old || i < b.abFur.length * 0.4));
    (b.wings.material as THREE.MeshStandardMaterial).opacity = old ? 0.32 : 0.55;
    put([b.th, ...b.thFur, b.dot], 0, 0, 0.02);
    put([b.legsA, b.legsB, b.wings, b.pollen], 0, 0, 0);
    if (!s.pollen) b.pollen.setMatrixAt(0, HIDE);
    if (!royal) b.dot.setMatrixAt(0, HIDE);
    if (c.mite) put([b.mite], 0.02, 0.02, 0.46, 0, 0, 0.6); else b.mite.setMatrixAt(0, HIDE);
    pose(0);
  };

  // ---- turning her: drag rotates about the axis across the drag, like spinning a globe ----
  const home = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.35, -0.9, 0, 'YXZ'));
  globe.quaternion.copy(home);
  const spin = new THREE.Vector2(); // radians per second, about screen y and x
  let drag: { id: number; x: number; y: number; t: number } | null = null;
  let idle = 0, resetT = -1;
  const qd = new THREE.Quaternion(), axis = new THREE.Vector3();
  const turn = (dx: number, dy: number) => {
    const len = Math.hypot(dx, dy);
    if (len < 1e-6) return;
    axis.set(dy, dx, 0).normalize(); // in view space, which is world space here: the camera looks straight down -z
    qd.setFromAxisAngle(axis, len);
    globe.quaternion.premultiply(qd);
  };
  stage.addEventListener('pointerdown', (e) => {
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
    stage.setPointerCapture(e.pointerId);
    spin.set(0, 0);
    resetT = -1;
    stage.classList.add('is-turning');
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = (e.clientX - drag.x) * 0.012, dy = (e.clientY - drag.y) * 0.012, now = performance.now(), dt = Math.max(1, now - drag.t) / 1000;
    turn(dx, dy);
    spin.set(dx / dt, dy / dt).clampLength(0, 9);
    Object.assign(drag, { x: e.clientX, y: e.clientY, t: now });
    idle = 0;
  });
  const up = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (performance.now() - drag.t > 80) spin.set(0, 0); // held still before letting go: stays put
    drag = null;
    stage.classList.remove('is-turning');
  };
  stage.addEventListener('pointerup', up);
  stage.addEventListener('pointercancel', up);
  stage.addEventListener('dblclick', () => { resetT = 0; spin.set(0, 0); });
  // closer or further with the wheel or a pinch-ish ctrl+wheel
  let zoom = 1, fitDist = 6;
  const setZoom = (z: number) => { zoom = THREE.MathUtils.clamp(z, 0.55, 1.4); camera.position.z = fitDist * zoom; };
  stage.addEventListener('wheel', (e) => { e.preventDefault(); setZoom(zoom * (1 + e.deltaY * 0.0012)); }, { passive: false });
  // and with the keys: arrows turn her, + and - zoom
  el.tabIndex = -1;
  const onKey = (e: KeyboardEvent) => {
    const k = e.key;
    if (k === 'Escape') { e.preventDefault(); close(); return; }
    if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown') {
      e.preventDefault();
      turn(k === 'ArrowLeft' ? -0.2 : k === 'ArrowRight' ? 0.2 : 0, k === 'ArrowUp' ? -0.2 : k === 'ArrowDown' ? 0.2 : 0);
      idle = 0;
    } else if (k === '+' || k === '=') setZoom(zoom * 0.88);
    else if (k === '-') setZoom(zoom / 0.88);
    else if (k === '[') go(-1);
    else if (k === ']') go(1);
  };
  el.addEventListener('keydown', onKey);

  // ---- the sheet and the labels ----
  type Pin = { part: Part; el: HTMLElement; at: THREE.Vector3; n: THREE.Vector3; w: number; left: boolean; dy: number };
  const EDGE = 8; // px kept clear at each side of the screen
  const FOOT = 42; // and along the bottom, for the hint
  const STEPS = [0, 24, -24, 48, -48, 72, -72, 96, -96, 120, -120];
  let pins: Pin[] = [];
  let index = o.index;
  const show = (i: number) => {
    index = (i + o.count) % o.count;
    const s = o.sheet(index);
    dress(s, o.coat(index));
    sheetEl.innerHTML = `<p class="hg-bv-kicker">${s.kicker}</p><h3>${s.name}</h3><p class="hg-bv-meta">${s.meta}</p>
      ${s.life ? `<div class="hg-bv-life"><p><span>Life</span><b>${s.life.note}</b></p><i><s style="width:${Math.max(3, Math.min(100, (s.life.lived / s.life.total) * 100)).toFixed(0)}%"></s></i></div>` : ''}
      ${s.jobs ? `<ol class="hg-bv-jobs">${s.jobs.list.map((j, k) => `<li class="${k < s.jobs!.at ? 'is-done' : k === s.jobs!.at ? 'is-now' : ''}">${j}</li>`).join('')}</ol>` : ''}
      ${s.facts.map((f) => `<p>${f}</p>`).join('')}
      <p class="hg-bv-count">${index + 1} of ${o.count}</p>`;
    pinsEl.innerHTML = '';
    pins = s.pins.map(([part, text]) => {
      const p = document.createElement('span');
      p.className = 'hg-bv-pin';
      p.innerHTML = `<i></i><span>${text}</span>`;
      pinsEl.appendChild(p);
      const a = (s.look === 'queen' && QUEEN_AT[part]) || AT[part];
      return { part, el: p, w: p.offsetWidth, left: false, dy: 0, at: new THREE.Vector3(a[0], a[1], a[2]), n: new THREE.Vector3(a[3], a[4], a[5]).normalize() };
    });
  };
  const go = (d: number) => show(index + d);
  el.querySelector('[data-bv-prev]')!.addEventListener('click', (e) => { e.stopPropagation(); go(-1); });
  el.querySelector('[data-bv-next]')!.addEventListener('click', (e) => { e.stopPropagation(); go(1); });
  el.querySelector('[data-bv-close]')!.addEventListener('click', (e) => { e.stopPropagation(); close(); });
  el.querySelectorAll('[data-bv-prev], [data-bv-next]').forEach((b) => b.toggleAttribute('hidden', o.count < 2));

  // ---- size and loop ----
  let W = 1, H = 1;
  const fit = () => {
    const r = stage.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    // stand back far enough that the whole globe fits the narrower side, with a margin
    const half = THREE.MathUtils.degToRad(camera.fov / 2), halfW = Math.atan(Math.tan(half) * camera.aspect);
    fitDist = 1.75 / Math.sin(Math.min(half, halfW));
    setZoom(zoom);
  };
  const ro = new ResizeObserver(fit);
  ro.observe(stage);
  fit();

  const wp = new THREE.Vector3(), wn = new THREE.Vector3(), toCam = new THREE.Vector3();
  let raf = 0, last = performance.now(), alive = true;
  const frame = (now: number) => {
    if (!alive) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    idle += dt;
    if (!drag) {
      if (resetT >= 0) {
        // back to where she started, smoothly
        resetT = Math.min(1, resetT + dt * 2.2);
        globe.quaternion.slerp(home, resetT * resetT);
        if (resetT >= 1) resetT = -1;
      } else if (spin.lengthSq() > 1e-4) {
        turn(spin.x * dt, spin.y * dt);
        spin.multiplyScalar(Math.pow(0.08, dt)); // eases to a stop
      } else if (idle > 3 && !o.reduceMotion) {
        // left alone, she turns slowly on the spot
        turn(0.18 * dt, 0);
      }
    }
    if (made && !o.reduceMotion) pose(now / 1000);
    renderer.render(scene, camera);
    // labels: on the part, faded as it turns away
    globe.updateMatrixWorld();
    const placed: { l: number; r: number; y: number }[] = [];
    for (const p of pins) {
      wp.copy(p.at).applyMatrix4(made!.g.matrixWorld);
      wn.copy(p.n).transformDirection(made!.g.matrixWorld);
      toCam.copy(camera.position).sub(wp).normalize();
      const face = p.part === 'wings' ? Math.abs(wn.dot(toCam)) : wn.dot(toCam);
      const vis = THREE.MathUtils.clamp((face - 0.05) / 0.35, 0, 1);
      wp.project(camera);
      const x = (wp.x * 0.5 + 0.5) * W, y = (1 - (wp.y * 0.5 + 0.5)) * H;
      // it reads rightwards from its dot, or leftwards if that's the side it fits,
      // and stays on the side it's on while it can. One too long for either slides
      // back onto the screen, a line below its dot so it doesn't cover it
      const fitsR = x + p.w <= W - EDGE, fitsL = x - p.w >= EDGE;
      if (p.left ? !fitsL : !fitsR) p.left = fitsL || (!fitsR && x > W / 2);
      const from = p.left ? x - p.w : x;
      const dx = Math.max(EDGE, Math.min(W - EDGE - p.w, from)) - from, l = from + dx;
      // one that would sit on top of another already placed moves out of its way, on
      // a short line, up or down but inside the picture. With no room, it isn't shown
      const free = (dy: number) => y + dy > 16 && y + dy < H - FOOT && !placed.some((q) => l < q.r + 6 && l + p.w > q.l - 6 && Math.abs(q.y - (y + dy)) < 24);
      const dy = vis > 0.05 ? STEPS.find((d) => (d || !dx) && free(d)) : p.dy; // on its way out, it stays where it was
      if (vis > 0.05 && dy !== undefined) placed.push({ l, r: l + p.w, y: y + dy });
      p.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      p.dy = dy ?? p.dy;
      p.el.style.setProperty('--dy', `${p.dy}px`);
      p.el.style.setProperty('--dx', `${dx.toFixed(1)}px`);
      p.el.style.opacity = dy === undefined ? '0' : vis.toFixed(2);
      p.el.classList.toggle('is-left', p.left);
    }
    raf = requestAnimationFrame(frame);
  };
  show(index);
  raf = requestAnimationFrame(frame);
  requestAnimationFrame(() => el.classList.add('is-on'));
  (el.querySelector('[data-bv-close]') as HTMLElement).focus({ preventScroll: true });

  function close() {
    if (!alive) return;
    alive = false;
    cancelAnimationFrame(raf);
    ro.disconnect();
    el.removeEventListener('keydown', onKey);
    scene.traverse((x: THREE.Object3D) => {
      const m = x as THREE.Mesh;
      m.geometry?.dispose();
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      mats.forEach((mm: THREE.Material) => mm.dispose());
    });
    scene.environment?.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    el.remove();
    o.onClose();
  }
  return { close };
}
