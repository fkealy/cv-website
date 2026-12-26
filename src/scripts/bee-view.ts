// One bee up close, the way a game shows you a character: the bee on its
// own, lit like a model, that you can turn any way you like by dragging, as
// if it were inside a globe (faint rings round it show which way is up).
// Labels sit on the parts they name and fade as those parts turn away, so
// there's nothing to cross-reference. A sheet beside it says who she is.
//
// The 3D is the same bee as everywhere else on the site (bee.ts), dressed
// for her age and job: young ones pale and fuzzy, old ones dark and shiny
// with worn wings, foragers with full pollen baskets, the queen long-bodied
// with the beekeeper's paint dot.
import * as THREE from 'three';
import { createBee } from './bee';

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

// where each part is on the bee (bee.ts models it facing +z, about 2 long),
// and which way that part faces, so its label can fade when it turns away
const AT: Record<Part, [number, number, number, number, number, number]> = {
  antennae: [0.22, 0.42, 0.86, 0.2, 0.6, 0.8],
  eyes: [0.17, 0.08, 0.5, 1, 0, 0.35],
  ocelli: [0, 0.23, 0.46, 0, 1, 0.2],
  wings: [0.6, 0.26, -0.22, 0.3, 1, 0],
  thorax: [0, 0.3, 0, 0, 1, 0],
  headGlands: [0, 0.12, 0.6, 0, 0.3, 1],
  waxGlands: [0, -0.34, -0.62, 0, -1, 0],
  sting: [0, -0.1, -1.24, 0, 0, -1],
  basket: [0.32, -0.42, -0.42, 1, -0.3, 0],
  abdomen: [0.32, 0, -0.75, 1, 0.2, 0],
  dot: [0, 0.31, 0.02, 0, 1, 0],
};

export function openBeeView(host: HTMLElement, o: { count: number; index: number; sheet: (i: number) => Sheet; reduceMotion: boolean; onClose: () => void }) {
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
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 0, 6);
  scene.add(new THREE.HemisphereLight('#fff4dc', '#2a1a10', 1.4));
  const key = new THREE.DirectionalLight('#fff1d6', 2.6);
  key.position.set(2, 3, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#ffb84a', 2.2);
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

  let made: ReturnType<typeof createBee> | null = null;
  const extras: THREE.Object3D[] = [];
  const dress = (s: Sheet) => {
    if (made) { globe.remove(made.bee); made.bee.traverse((x: THREE.Object3D) => { const m = x as THREE.Mesh; m.geometry?.dispose(); }); }
    extras.length = 0;
    const b = createBee();
    made = b;
    b.bee.position.set(0, 0.05, 0.12); // her middle at the globe's middle
    b.wings.forEach((w) => (w.pivot.rotation.z = 0.32 * w.side));
    const thorax = b.body.children[0] as THREE.Mesh;
    const fuzz = thorax.material as THREE.MeshPhysicalMaterial;
    if (s.look === 'young') {
      // just out of her cell: pale and very fuzzy
      fuzz.color.set('#8a7450'); fuzz.sheenColor.set('#fff0c8'); fuzz.sheen = 1;
      b.bee.scale.setScalar(0.95);
    } else if (s.look === 'old') {
      // the hair's worn off, so she's dark and shiny, and her wings are ragged
      fuzz.color.set('#22160a'); fuzz.roughness = 0.35; fuzz.sheen = 0.25;
      b.wingMat.opacity = 0.16;
      b.wings.forEach((w) => w.pivot.scale.set(w.side * 0.85, 1, 0.9));
    } else if (s.look === 'queen') {
      // a longer body for laying, wings that stop short of its end, and the paint dot
      b.abdo.scale.set(1, 1, 1.4);
      b.abdo.position.z -= 0.22;
      b.wings.forEach((w) => w.pivot.scale.set(w.side * 0.8, 1, 0.8));
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), new THREE.MeshStandardMaterial({ color: '#ff6fb1', roughness: 0.3 }));
      dot.scale.set(1, 0.35, 1);
      dot.position.set(0, 0.29, 0.02);
      b.body.add(dot);
    }
    b.setPollen(s.pollen ? 1 : 0);
    // the sting: barbed on a worker, smooth on a queen (both shown as a fine point)
    const sting = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.16, 8), new THREE.MeshStandardMaterial({ color: '#2a1a0c', roughness: 0.4 }));
    sting.rotation.x = -Math.PI / 2;
    sting.position.set(0, -0.08, s.look === 'queen' ? -1.45 : -1.18);
    b.body.add(sting);
    globe.add(b.bee);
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
  type Pin = { part: Part; el: HTMLElement; at: THREE.Vector3; n: THREE.Vector3; w: number; left: boolean };
  const EDGE = 8; // px kept clear at each side of the screen
  const FOOT = 42; // and along the bottom, for the hint
  const STEPS = [0, 24, -24, 48, -48, 72, -72, 96, -96, 120, -120];
  let pins: Pin[] = [];
  let index = o.index;
  const show = (i: number) => {
    index = (i + o.count) % o.count;
    const s = o.sheet(index);
    dress(s);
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
      const a = AT[part];
      const queenShift = s.look === 'queen' && (part === 'sting' || part === 'abdomen' || part === 'waxGlands') ? -0.25 : 0;
      return { part, el: p, w: p.offsetWidth, left: false, at: new THREE.Vector3(a[0], a[1], a[2] + queenShift), n: new THREE.Vector3(a[3], a[4], a[5]).normalize() };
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
    // a slow breath and the odd twitch of the wings, so she's alive
    if (made && !o.reduceMotion) {
      made.abdo.scale.y = 1 + Math.sin(now / 700) * 0.015;
      made.wings.forEach((w) => (w.pivot.rotation.z = (0.32 + Math.max(0, Math.sin(now / 900)) ** 30 * 0.4) * w.side));
    }
    renderer.render(scene, camera);
    // labels: on the part, faded as it turns away
    globe.updateMatrixWorld();
    const placed: { l: number; r: number; y: number }[] = [];
    for (const p of pins) {
      wp.copy(p.at).applyMatrix4(made!.bee.matrixWorld);
      wn.copy(p.n).transformDirection(made!.bee.matrixWorld);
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
      const dy = vis > 0.05 ? STEPS.find((d) => (d || !dx) && free(d)) : 0;
      if (vis > 0.05 && dy !== undefined) placed.push({ l, r: l + p.w, y: y + dy });
      p.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      p.el.style.setProperty('--dy', `${dy ?? 0}px`);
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
    renderer.dispose();
    renderer.forceContextLoss();
    el.remove();
    o.onClose();
  }
  return { close };
}
