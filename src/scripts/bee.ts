// The bee: one three.js model, shared by every page that flies it, so it is
// always the same bee. Modelled facing +z. Every part has a wireframe twin
// for when it is inside the simulation; `setReal(0..1)` crossfades them.
//
// `steer()` flies it: it eases towards a goal, faces the way it is actually
// moving (so scrolling back turns it round rather than playing it backwards),
// banks into turns and keeps its wings going whatever the scroll is doing.
import * as THREE from 'three';

export type Bee = ReturnType<typeof createBee>;

export function createBee() {
  const bee = new THREE.Group();
  const body = new THREE.Group();
  bee.add(body);
  const solids: THREE.Material[] = [];
  const wires: THREE.MeshBasicMaterial[] = [];

  const part = (geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D = body) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    const w = new THREE.MeshBasicMaterial({ color: '#7cc8ff', wireframe: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    wires.push(w);
    m.add(new THREE.Mesh(geo, w));
    if (!solids.includes(mat)) solids.push(mat);
    parent.add(m);
    return m;
  };

  const stripes = (() => {
    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 256;
    const x = c.getContext('2d')!;
    const bands = ['#1a1208', '#e9a21a', '#1a1208', '#f0b02a', '#1a1208', '#e09a18', '#1a1208', '#1a1208'];
    bands.forEach((b, i) => { x.fillStyle = b; x.fillRect(0, (i * 256) / bands.length, 32, 256 / bands.length + 1); });
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const fuzz = new THREE.MeshPhysicalMaterial({ color: '#3b2812', roughness: 0.85, sheen: 1, sheenRoughness: 0.35, sheenColor: new THREE.Color('#e0a64a') });
  const abdoMat = new THREE.MeshPhysicalMaterial({ map: stripes, roughness: 0.55, sheen: 0.8, sheenRoughness: 0.4, sheenColor: new THREE.Color('#ffd27a'), clearcoat: 0.3 });
  const eyeMat = new THREE.MeshPhysicalMaterial({ color: '#0c0b10', roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#16110b', roughness: 0.6 });

  part(new THREE.SphereGeometry(0.3, 24, 18), fuzz); // thorax
  const abdoGeo = new THREE.SphereGeometry(0.36, 28, 20);
  abdoGeo.rotateX(Math.PI / 2);
  abdoGeo.scale(0.9, 0.85, 1.45);
  const abdo = part(abdoGeo, abdoMat);
  abdo.position.set(0, -0.04, -0.62);
  abdo.rotation.x = 0.18;
  const head = part(new THREE.SphereGeometry(0.22, 20, 16), darkMat);
  head.position.set(0, 0.02, 0.42);
  [-1, 1].forEach((s) => {
    const eye = part(new THREE.SphereGeometry(0.11, 16, 12), eyeMat, head);
    eye.position.set(0.13 * s, 0.05, 0.08);
    eye.scale.set(0.7, 1, 0.8);
    const ant = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0.06 * s, 0.14, 0.12), new THREE.Vector3(0.18 * s, 0.42, 0.24), new THREE.Vector3(0.24 * s, 0.38, 0.46));
    part(new THREE.TubeGeometry(ant, 10, 0.012, 5), darkMat, head);
    for (let l = 0; l < 3; l++) {
      const leg = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0.1 * s, -0.18, 0.12 - l * 0.14), new THREE.Vector3(0.38 * s, -0.22, 0.1 - l * 0.2), new THREE.Vector3(0.34 * s, -0.55, 0.02 - l * 0.26));
      part(new THREE.TubeGeometry(leg, 10, 0.018, 5), darkMat);
    }
  });
  // pollen baskets on the back legs, for when it has been foraging
  const pollenMat = new THREE.MeshStandardMaterial({ color: '#ffc23d', roughness: 0.7, emissive: new THREE.Color('#5a3500'), emissiveIntensity: 0.4 });
  const baskets = [-1, 1].map((s) => {
    const m = part(new THREE.SphereGeometry(0.09, 12, 10), pollenMat);
    m.position.set(0.3 * s, -0.42, -0.42);
    m.scale.setScalar(0.0001);
    return m;
  });

  const wingMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff', roughness: 0.08, transparent: true, opacity: 0.28, side: THREE.DoubleSide,
    iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessRange: [200, 600], depthWrite: false,
  });
  const wingGeo = (len: number, wid: number) => {
    const s = new THREE.Shape();
    s.absellipse(len / 2, 0, len / 2, wid / 2, 0, Math.PI * 2, false, 0);
    const g = new THREE.ShapeGeometry(s, 24);
    g.rotateX(-Math.PI / 2); // lie flat in XZ, extending along +x
    g.rotateY(0.35); // swept back
    return g;
  };
  const wings: { pivot: THREE.Object3D; side: number; phase: number }[] = [];
  [-1, 1].forEach((s) => {
    [[0.95, 0.36, 0], [0.62, 0.24, 0.25]].forEach(([len, wid, ph], k) => {
      const pivot = new THREE.Object3D();
      pivot.position.set(0.1 * s, 0.24, 0.04 - k * 0.14);
      pivot.scale.x = s;
      const w = part(wingGeo(len, wid), wingMat, pivot);
      w.castShadow = false;
      body.add(pivot);
      wings.push({ pivot, side: s, phase: ph });
    });
  });

  // ---------- flying ----------
  const pos = new THREE.Vector3();
  const prev = new THREE.Vector3();
  const look = new THREE.Vector3(2, 0, 0.5);
  const v = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const IDLE = new THREE.Vector3(2, 0, 0.5); // side on, head to the right
  let lastReal = -1;

  const setReal = (real: number) => {
    if (real === lastReal) return;
    lastReal = real;
    solids.forEach((m) => {
      const isWing = m === wingMat;
      m.transparent = real < 1 || isWing;
      m.opacity = isWing ? 0.28 * real : real;
      m.depthWrite = real >= 1 && !isWing;
    });
    wires.forEach((w) => (w.opacity = (1 - real) * 0.28));
  };
  setReal(1);

  type SteerOpts = {
    t: number;
    /** how quickly it catches its goal, 0..1 per frame */
    ease?: number;
    /** a point to face instead of the direction of travel, and how much */
    face?: THREE.Vector3;
    faceAmount?: number;
    /** where to face when it is hovering still */
    idle?: THREE.Vector3;
    /** 0 = flying, 1 = landed: wings fold back */
    settled?: number;
    /** extra side-to-side body shake (the waggle dance) */
    shake?: number;
    /** abdomen pumping while it drinks */
    pump?: number;
    still?: boolean;
    /** seconds since the last frame: eases then run at the same speed at any frame rate (rates are per 60 fps frame) */
    dt?: number;
  };

  const steer = (goal: THREE.Vector3, o: SteerOpts) => {
    const { t } = o;
    const f = o.dt === undefined ? 1 : Math.min(6, o.dt * 60);
    const k = (r: number) => (f === 1 ? r : 1 - Math.pow(1 - r, f));
    prev.copy(pos);
    pos.lerp(goal, o.still ? 1 : k(o.ease ?? 0.08));
    bee.position.copy(pos);
    // velocity per 60 fps frame, so the bank and facing don't change with the frame rate
    v.copy(pos).sub(prev).divideScalar(f || 1);
    const moving = v.lengthSq() > 1e-6;
    // bank into sideways moves
    body.rotation.z += (THREE.MathUtils.clamp(-v.x * 3, -0.45, 0.45) - body.rotation.z) * k(0.08);
    // face where it is going, turning smoothly
    if (moving) tmp.copy(pos).add(v.normalize().multiplyScalar(2));
    else tmp.copy(pos).add(o.idle ?? IDLE);
    if (o.face && (o.faceAmount ?? 0) > 0) tmp.lerp(o.face, o.faceAmount!);
    look.lerp(tmp, o.still ? 1 : k(0.07));
    bee.lookAt(look);
    const settled = o.settled ?? 0;
    body.rotation.y = (o.shake ?? 0) * Math.sin(t * 38) * 0.35;
    abdo.scale.setScalar(1 + (o.pump ?? 0) * Math.sin(t * 14) * 0.05);
    wings.forEach((w) => {
      w.pivot.rotation.z = o.still ? 0.25 * w.side : (Math.sin(t * 58 + w.phase) * 0.55 * (1 - settled * 0.85) + 0.25 - settled * 0.4) * w.side;
    });
  };

  /** place it without easing, facing a point */
  const place = (p: THREE.Vector3, facing?: THREE.Vector3) => {
    pos.copy(p);
    prev.copy(p);
    bee.position.copy(p);
    look.copy(facing ?? tmp.copy(p).add(new THREE.Vector3(2, 0, 0.5)));
    bee.lookAt(look);
  };

  const setPollen = (k: number) => baskets.forEach((b) => b.scale.setScalar(Math.max(0.0001, k)));

  return { bee, body, abdo, wings, wingMat, pos, steer, place, setReal, setPollen };
}

