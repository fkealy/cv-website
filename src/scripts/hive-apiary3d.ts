// The apiary: every colony is its real hive, standing where it lives. There are 2
// ways to see it. The map (hive/country.ts) is the whole country from high up, with
// a hive a good deal smaller than the shed and the cottages, so its name does the
// finding. Pick one and you're stood beside it at your own height, in its own place
// (hive/yard.ts). `view` says which. Hornets circle the ones in danger; bees come
// and go from every door, fewer from a weak one. On the map the places the bees
// haven't reached are under cloud. The names float over the hives as buttons, so a
// hive can be picked by tapping it, its name, or the keyboard.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { lean, wreck } from './hive/ending';
import { type Country, HAZE, createCountry } from './hive/country';
import { type Box, spread, type Spot } from './hive/labels';
import { createYard, type Yard, type YardDeps } from './hive/yard';

export type ApHive = {
  id: string;
  place: number;
  kind: string;
  lvl: 0 | 1 | 2;
  name: string;
  say: string; // a word or two under the name: "holds", "falls today"
  active: boolean; // the one the keeper's playing
  bees: number;
  spares: number; // queens waiting
  flags: { k: string; say: string }[]; // weakened, harvest ready
};
/** something else with a name on the board: a hive that fell, a place nobody's reached, a place with nobody in it */
export type ApMark = { id: string; place: number; kind: string; what: 'ruin' | 'dark' | 'empty' | 'shed'; name: string; say: string };
type Model = () => { g: THREE.Group };
export type ApDeps = {
  models: Record<string, Model>;
  tree: THREE.BufferGeometry;
  lime: THREE.BufferGeometry;
  pale: THREE.BufferGeometry;
  light: boolean; // a phone: fewer of everything
  leafMat: THREE.Material;
  env: THREE.Texture;
  yard: Omit<YardDeps, 'wide' | 'light' | 'place'>;
  layer: HTMLElement; // the names go in here
  reduceMotion: boolean;
  onPick: (id: string) => void;
  /** swiped while close on somewhere: on to the next, 1 to the right */
  onSwipe: (dir: number) => void;
  onSocket: (i: number) => void; // a ring tapped, while sending defences
};
export type ApSocket = { i: number; dx: number; dz: number; html: string; cls: string; label: string };

const CROWN = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 15h14l1-9-4.5 3.5L10 4 6.5 9.5 2 6z"/></svg>';
// where the hives in one place stand, round its middle
export const SPOTS = [[0, 0], [2.5, 0.9], [-2.5, 0.9], [0, 2.7], [2.5, -1.7], [-2.5, -1.7], [0, -2.8]];
const FELL = [[4.4, 1.7], [4.4, -2.4]]; // and the ones that fell


export function createApiary3D(d: ApDeps) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(HAZE, 50, 120);
  scene.environment = d.env;
  scene.environmentIntensity = 0.5;
  // the sky, paler towards the ground
  const skyC = document.createElement('canvas');
  skyC.width = 4;
  skyC.height = 256;
  { const x = skyC.getContext('2d')!, f = x.createLinearGradient(0, 0, 0, 256); f.addColorStop(0, '#86b4cf'); f.addColorStop(0.16, '#b9d0d3'); f.addColorStop(0.34, `#${HAZE.getHexString()}`); f.addColorStop(1, `#${HAZE.getHexString()}`); x.fillStyle = f; x.fillRect(0, 0, 4, 256); }
  const sky = new THREE.CanvasTexture(skyC);
  sky.colorSpace = THREE.SRGBColorSpace;
  scene.background = sky;
  scene.add(new THREE.HemisphereLight('#e2eefc', '#7d7d5c', 1.15));
  const sun = new THREE.DirectionalLight('#ffe6c4', 1.75);
  sun.position.set(-7, 9, 6);
  scene.add(sun, sun.target);
  // in the yard things throw real shadows. Nothing in it moves, so they're drawn once
  sun.shadow.mapSize.setScalar(d.light ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 90 });
  sun.shadow.radius = 2.5; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;
  sun.shadow.autoUpdate = false;
  const camera = new THREE.PerspectiveCamera(44, 1, 0.3, 260);

  // ---- the land. A wide screen has the places further apart, so turning a phone makes it again ----
  let land!: Country | Yard, yard: Yard | null = null, where = -1, laid = '', last: Parameters<typeof show> | null = null;
  const lands = new Map<string, Country | Yard>();
  const lay = (w: boolean) => {
    const key = `${where} ${w}`;
    if (key === laid) return false;
    // the map's kept, hidden, for the way back. The rest are quick to make
    for (const [k2, l] of lands) { l.group.visible = false; if (k2 !== key && k2 !== `-1 ${w}`) { l.dispose(); lands.delete(k2); } }
    const had = lands.get(key), map = where < 0;
    yard = map ? null : (had as Yard) ?? createYard({ ...d.yard, place: where, wide: w, light: d.light });
    land = yard ?? (had as Country) ?? createCountry({ wide: w, light: d.light, oak: d.tree, lime: d.lime, apple: d.pale, leafMat: d.leafMat });
    lands.set(key, land);
    land.group.visible = true;
    scene.add(land.group);
    sun.castShadow = !map;
    sun.position.set(...(map ? [-7, 9, 6] : [-26, 27, 15]) as [number, number, number]);
    if (!map) { sun.target.position.set(0, 0, -7); sun.position.z -= 7; }
    sun.intensity = map ? 1.75 : 2.3;
    poolMat.polygonOffsetUnits = map ? 0 : -9000; // in the yard it's on the grass, not under it
    laid = key;
    return true;
  };
  /** stood in 1 of the 4 places, or -1 for the map. Says if that's a change, and then it's `show` that makes it */
  const view = (place: number) => { const moved = place !== where; where = place; return moved; };
  const v3 = new THREE.Vector3();
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // ---- the hives ----
  const hives = new THREE.Group();
  scene.add(hives);
  const shadeGeo = new THREE.CircleGeometry(1, 20);
  shadeGeo.rotateX(-Math.PI / 2);
  const shadeMat = new THREE.MeshBasicMaterial({ color: '#243318', transparent: true, opacity: 0.34, depthWrite: false });
  const hornetGeo = (() => {
    const tint = (g: THREE.BufferGeometry, c: (z: number) => string) => { const p = g.attributes.position, a = new Float32Array(p.count * 3), k = new THREE.Color(); for (let i = 0; i < p.count; i++) { k.set(c(p.getZ(i))); a.set([k.r, k.g, k.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
    const tail = new THREE.SphereGeometry(0.1, 10, 14); // striped across, dark at the tip
    tail.rotateX(Math.PI / 2);
    tail.scale(1, 0.95, 1.9);
    tail.translate(0, 0, -0.16);
    const head = new THREE.SphereGeometry(0.075, 8, 6);
    head.translate(0, 0.01, 0.2);
    const chest = new THREE.SphereGeometry(0.095, 8, 6);
    chest.translate(0, 0.02, 0.08);
    const wing = (k: number) => { const w = new THREE.SphereGeometry(0.12, 8, 4); w.scale(0.55, 0.06, 1.5); w.rotateY(k * 0.7); w.translate(k * 0.14, 0.1, -0.06); return tint(w, () => '#d8cdb8'); };
    return mergeGeometries([tint(tail, (z) => (z < -0.29 || Math.sin(z * 48) > 0.25 ? '#2a1408' : '#e08a1e')), tint(head, () => '#d9861f'), tint(chest, () => '#3a1a0a'), wing(1), wing(-1)])!;
  })();
  const hornetMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 });
  type Placed = { h: ApHive; x: number; y: number; z: number; grow: { o: THREE.Object3D; s: number }[]; hornets: THREE.Mesh[]; tag: HTMLButtonElement; line: HTMLElement; w: number; h2: number; off: Spot | null; to: Spot | null; pick: THREE.Object3D; lift: number; hop: number };
  let placed: Placed[] = [];
  // bees: points that loop out from each door and back
  const BEES = 160;
  const beeGeo = new THREE.BufferGeometry();
  beeGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(BEES * 3), 3));
  const beePts = new THREE.Points(beeGeo, new THREE.PointsMaterial({ color: '#3a2408', size: 0.08 }));
  beePts.frustumCulled = false;
  scene.add(beePts);
  let beeOf: { p: Placed; ph: number; r: number; sp: number; tilt: number }[] = [];

  // how far over it a name goes
  const TALL = (kind: string) => (yard ? { skep: 0.95, topbar: 1.45, wbc: 1.75, ruin: 1.1, empty: 0.9, shed: yard.door } : { topbar: 1, ruin: 0.8, dark: 2.6, empty: 0.4, shed: 2.7 } as Record<string, number>)[kind as 'skep'] ?? (yard ? 1.35 : 1.2);

  let sel = '';
  // ---- the light: a pool of sun on the ground, by 1 hive at a time. It's the one
  // the button's offering, or the one being pointed at, or the one picked ----
  let offered = '', pointed = '';
  const lit = () => {
    const at = (id: string) => (id ? placed.find((p) => p.h.id === id) : undefined);
    return sel ? at(sel) : at(pointed) ?? at(offered) ?? placed.find((p) => p.h.active);
  };
  const POOL = 14, poolGeo = new THREE.PlaneGeometry(2, 2, POOL, POOL).rotateX(-Math.PI / 2) as THREE.PlaneGeometry;
  const poolFlat = Float32Array.from(poolGeo.attributes.position.array as Float32Array);
  const poolC = document.createElement('canvas');
  poolC.width = poolC.height = 128;
  { const x = poolC.getContext('2d')!, f = x.createRadialGradient(64, 64, 6, 64, 64, 63); f.addColorStop(0, 'rgba(255,255,255,1)'); f.addColorStop(0.55, 'rgba(255,255,255,0.72)'); f.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = f; x.fillRect(0, 0, 128, 128); }
  const poolMat = new THREE.MeshBasicMaterial({ color: '#ffcb80', map: new THREE.CanvasTexture(poolC), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true });
  const pool = new THREE.Mesh(poolGeo, poolMat);
  pool.frustumCulled = false;
  scene.add(pool);
  const poolAt = { x: 0, z: 0, r: 2.6, on: false };
  /** move it a step nearer, laid over the ground wherever it's got to */
  const shine = (dt: number) => {
    const one = lit(), p = one?.tag.classList.contains('is-mark') ? undefined : one, e = d.reduceMotion || !poolAt.on ? 1 : 1 - Math.exp(-dt * 6);
    poolMat.opacity += ((p ? THREE.MathUtils.lerp(0.26, 0.6, THREE.MathUtils.smoothstep(cur.dist, 13, 32)) : 0) - poolMat.opacity) * (d.reduceMotion ? 1 : 1 - Math.exp(-dt * 6));
    placed.forEach((q) => q.tag.classList.toggle('is-lit', q === one));
    if (!p) return;
    const wide = crowd < 1.15 && p.h.kind !== 'shed' ? 1.9 : 2.9;
    if (poolAt.on && Math.abs(p.x - poolAt.x) + Math.abs(p.z - poolAt.z) + Math.abs(wide - poolAt.r) < 0.005) return;
    poolAt.x += (p.x - poolAt.x) * e;
    poolAt.z += (p.z - poolAt.z) * e;
    poolAt.r += (wide - poolAt.r) * e;
    poolAt.on = true;
    const pos = poolGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) { const x = poolAt.x + poolFlat[i * 3] * poolAt.r, z = poolAt.z + poolFlat[i * 3 + 2] * poolAt.r; pos.setXYZ(i, x, land.height(x, z) + 0.05, z); }
    pos.needsUpdate = true;
  };
  // ---- a hive's rings, for sending defences: sockets on the ground before its door ----
  type Sock = ApSocket & { el: HTMLButtonElement; mark: THREE.Mesh };
  let socks: Sock[] = [], sockFor: Placed | null = null;
  const sockGeo = new THREE.RingGeometry(0.27, 0.34, 6);
  sockGeo.rotateX(-Math.PI / 2);
  const sockMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.15, 0.4), toneMapped: false, transparent: true, opacity: 0.85 });
  const clearSocks = () => {
    socks.forEach((k) => { k.el.remove(); hives.remove(k.mark); });
    socks = [];
    sockFor = null;
    alone(null);
    d.layer.classList.remove('is-def');
  };
  /** in the yard the next hive along would be stood in her rings */
  const alone = (p: Placed | null) => { if (yard) placed.forEach((q) => { q.pick.visible = (!p || q === p) && q.h.kind !== 'shed'; }); };
  const DEF_VIEW = { dist: 12.5, pitch: 1.1, dz: 1.1 };
  // far enough back that the hive and all its rings (about 8 wide) fit across the screen
  const defDist = () => Math.max(camera.aspect < 0.8 ? 5 : 10, (camera.aspect < 0.8 ? 2.5 : 4.3) / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect));
  const sockets = (id: string, list: ApSocket[] | null) => {
    const keep = sockFor?.h.id === id;
    clearSocks();
    const p = placed.find((pp) => pp.h.id === id);
    if (!list || !p) { select(sel); return; }
    sockFor = p;
    alone(p);
    d.layer.classList.add('is-def');
    list.forEach((k) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = `hg-ap3-sock ${k.cls}`;
      el.innerHTML = k.html;
      el.setAttribute('aria-label', k.label);
      el.addEventListener('click', (e) => { e.stopPropagation(); d.onSocket(k.i); });
      d.layer.appendChild(el);
      const mark = new THREE.Mesh(sockGeo, sockMat);
      mark.position.set(p.x + k.dx, p.y + 0.03, p.z + k.dz);
      hives.add(mark);
      socks.push({ ...k, el, mark });
    });
    // down close, the rings in front of the door in the middle
    Object.assign(goal, { x: p.x, z: p.z + DEF_VIEW.dz, dist: defDist(), pitch: DEF_VIEW.pitch });
    if (!keep && d.reduceMotion) Object.assign(cur, goal);
  };
  // how big each name is, kept so the frame loop never has to ask the page
  const sizes = new ResizeObserver((list) => list.forEach((e) => {
    const p = placed.find((pp) => pp.tag === e.target);
    if (p) { p.w = p.tag.offsetWidth; p.h2 = p.tag.offsetHeight; }
  }));
  const clearHives = () => {
    clearSocks();
    sizes.disconnect();
    placed.forEach((p) => { p.tag.remove(); p.line.remove(); });
    hives.children.slice().forEach((c: THREE.Object3D) => { hives.remove(c); c.traverse((m: THREE.Object3D) => { if (m instanceof THREE.Mesh && m.geometry !== shadeGeo && m.geometry !== hornetGeo && m.geometry !== sockGeo) m.geometry.dispose(); }); });
    placed = [];
    pointed = '';
  };
  // a hive's forecast changed (defences sent): its ring and its label follow
  const restyle = (list: ApHive[]) => list.forEach((h) => {
    const p = placed.find((pp) => pp.h.id === h.id);
    if (!p) return;
    p.h = { ...p.h, lvl: h.lvl, say: h.say };
    p.tag.classList.remove('is-0', 'is-1', 'is-2');
    p.tag.classList.add(`is-${h.lvl}`);
    const sm = p.tag.querySelector('small');
    if (sm) sm.textContent = h.say;
  });

  // its name, the line to it, and where it all goes
  const stand = (h: ApHive, x: number, y: number, z: number, grow: Placed['grow'], hornets: THREE.Mesh[], tag: HTMLButtonElement, pick: THREE.Object3D) => {
    const line = document.createElement('span'); // from a name to its hive, when it can't sit right over it
    line.className = `hg-ap3-lead${tag.classList.contains('is-mark') ? ' is-mark' : ''}`;
    d.layer.prepend(line);
    d.layer.appendChild(tag);
    placed.push({ h, x, y, z, grow, hornets, tag, line, w: tag.offsetWidth, h2: tag.offsetHeight, off: null, to: null, pick, lift: 0, hop: 1 });
    tag.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') pointed = h.id; });
    tag.addEventListener('pointerleave', () => { if (pointed === h.id) pointed = ''; });
    tag.addEventListener('focus', () => { if (tag.matches(':focus-visible')) pointed = h.id; });
    tag.addEventListener('blur', () => { if (pointed === h.id) pointed = ''; });
    sizes.observe(tag);
  };
  const solid = (o: THREE.Object3D) => o.traverse((m: THREE.Object3D) => { if (m instanceof THREE.Mesh) m.castShadow = m.receiveShadow = true; });
  const show = (everyone: ApHive[], known: number[], pick: string, board: ApMark[] = []) => {
    last = [everyone, known, pick, board];
    // stood in a place, it's only what's there
    const list = where < 0 ? everyone : everyone.filter((h) => h.place === where), marks = where < 0 ? board : board.filter((r) => r.place === where);
    if (lay(aspect >= 1) && full.w) aim();
    const k = new Set(known), centres = land.at as readonly (readonly [number, number])[];
    list.forEach((h) => k.add(h.place)); // a colony's place is always known
    land.known(k, d.reduceMotion);
    seed = 11;
    const hiveSpots: [number, number][] = [];
    const byPlace = new Map<number, ApHive[]>();
    list.forEach((h) => byPlace.set(h.place, [...(byPlace.get(h.place) ?? []), h]));
    if (yard) list.forEach((_, i) => hiveSpots.push([...yard!.spot(i)]));
    else byPlace.forEach((hs, pl) => hs.forEach((_, i) => { const [cx, cz] = centres[pl] ?? [0, 0], s = SPOTS[i % SPOTS.length]; hiveSpots.push([cx + s[0], cz + s[1]]); }));
    // the empty hives, off to the side nearest the river, out from behind the ones being kept
    const fell = marks.filter((r) => r.what === 'ruin');
    const left = new Map<number, number>(), ruinAt = yard ? fell.slice(0, yard.fallen.length).map((mark, i) => ({ mark, first: true, kind: mark.kind, x: yard!.fallen[i][0], z: yard!.fallen[i][1], turn: 5.6 + i })) : marks.filter((r) => r.what === 'ruin').flatMap((r) => {
      const k2 = left.get(r.place) ?? 0;
      left.set(r.place, k2 + 1);
      if (k2 >= FELL.length) return [];
      const [cx, cz] = centres[r.place] ?? [0, 0];
      return [{ mark: r, first: !k2, kind: r.kind, x: cx - Math.sign(cx) * (FELL[k2][0] - 1), z: cz + FELL[k2][1], turn: 5 + k2 }];
    });
    // the hives
    clearHives();
    crowd = yard ? 1 : 0.68; // from up high a cottage is far bigger than a hive, and so's your shed
    let n = 0;
    const inOrder = yard ? list : [...byPlace.values()].flat();
    inOrder.forEach((h) => {
      const [x, z] = hiveSpots[n++];
      const y = h.kind === 'skep' && yard ? yard.standTop : land.height(x, z);
      const g = (d.models[h.kind] ?? d.models.skep)().g;
      g.scale.multiplyScalar(h.kind === 'skep' ? 0.76 : 0.88);
      g.rotation.y = Math.PI + (yard ? 0.3 + Math.sin(n * 2.4) * 0.09 : 0); // the door to the front
      g.position.set(x, y, z);
      hives.add(g);
      if (yard) solid(g);
      if (yard && y) { const s = yard.stand(); s.position.set(x, 0, z); s.rotation.y = g.rotation.y; hives.add(s); }
      const shade = new THREE.Mesh(shadeGeo, shadeMat);
      shade.position.set(x + 0.55, y + 0.03, z - 0.35);
      shade.scale.set(1.25, 1, 0.85);
      shade.renderOrder = 1; // over the sunlight
      shade.visible = !yard;
      hives.add(shade);
      const hornets = h.lvl === 2 ? [0, 1, 2, 3, 4].map(() => { const m = new THREE.Mesh(hornetGeo, hornetMat); hives.add(m); return m; }) : [];
      const tag = document.createElement('button');
      tag.type = 'button';
      tag.className = `hg-ap3-tag is-${h.lvl}${h.active ? ' is-active' : ''}`;
      tag.innerHTML = `<b>${h.name}${h.spares ? `<u>${CROWN}${h.spares}</u>` : ''}</b><small>${h.say}</small>${h.flags.map((f) => `<i class="is-${f.k}" style="--k:${n}">${f.say}</i>`).join('')}`;
      tag.setAttribute('aria-label', `${h.name}: ${h.say}${h.flags.map((f) => `. ${f.say}`).join('')}. ${h.spares || 'No'} spare ${h.spares === 1 ? 'queen' : 'queens'}`);
      tag.addEventListener('click', (e) => { e.stopPropagation(); d.onPick(h.id); });
      stand(h, x, y, z, [{ o: g, s: g.scale.x }, { o: shade, s: 1.25 }], hornets, tag, g);
    });
    // the rest of the board: hives that fell, and places with nobody in them.
    // Their names are quieter, and get out of the way of the living
    const mark = (r: ApMark, x: number, z: number, g: THREE.Object3D, named = true) => {
      const y = land.height(x, z);
      const tag = document.createElement('button');
      tag.type = 'button';
      tag.className = `hg-ap3-tag ${r.what === 'shed' ? '' : 'is-mark '}is-${r.what}`;
      tag.innerHTML = `<b>${r.name}</b>${r.say ? `<small>${r.say}</small>` : ''}`;
      tag.addEventListener('click', (e) => { e.stopPropagation(); d.onPick(r.id); });
      tag.hidden = !named;
      stand({ id: r.id, place: r.place, kind: r.what, lvl: 0, name: r.name, say: r.say, active: false, bees: 0, spares: 0, flags: [] }, x, y, z, [], [], tag, g);
    };
    ruinAt.forEach((r) => {
      const g = wreck((d.models[r.kind] ?? d.models.skep)().g, 1.6), out = new THREE.Group();
      g.scale.multiplyScalar(yard ? 0.68 : 0.46);
      lean(g, 1);
      out.add(g);
      out.rotation.y = Math.PI + r.turn;
      out.position.set(r.x, land.height(r.x, r.z), r.z);
      hives.add(out);
      if (yard) solid(out);
      mark(r.mark, r.x, r.z, out, r.first);
    });
    // the shed: its name, and a box round it to tap
    const shed = marks.find((r) => r.what === 'shed');
    if (shed && yard) {
      const b = yard.shedBox, box = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d)), [x, z] = yard.shed;
      box.rotation.y = b.turn;
      box.position.set(b.at[0] - Math.sin(b.turn) * (b.d / 2), b.h / 2, b.at[1] - Math.cos(b.turn) * (b.d / 2));
      box.visible = false;
      hives.add(box);
      mark(shed, x, z, box);
    } else if (shed && !yard) {
      const [x, z] = land.shed, box = new THREE.Mesh(new THREE.BoxGeometry(3.7, 2.6, 2.8));
      box.position.set(x, land.height(x, z) + 1.3, z);
      box.visible = false;
      hives.add(box);
      mark(shed, x, z, box);
    }
    const empty = yard && !list.length && marks.find((r) => r.what === 'empty');
    if (empty && yard) {
      const [x, z] = yard.spot(0), s = yard.stand();
      s.rotation.y = 0.3;
      s.position.set(x, 0, z);
      hives.add(s);
      mark(empty, x, z, s);
    }
    if (!yard) marks.filter((r) => r.what !== 'ruin' && r.what !== 'shed' && !ruinAt.some((h) => h.mark.place === r.place)).forEach((r) => { const [x, z] = centres[r.place]; mark(r, x, z, new THREE.Object3D()); });
    // bees, shared out: more from a strong hive, a trickle from a weak one
    beeOf = [];
    const total = placed.reduce((a, p) => a + Math.min(14, Math.ceil(p.h.bees / (p.h.lvl === 2 ? 3 : 1.5))), 0);
    const per = total > BEES ? BEES / total : 1;
    placed.forEach((p) => {
      const c = Math.floor(Math.min(14, Math.ceil(p.h.bees / (p.h.lvl === 2 ? 3 : 1.5))) * per);
      for (let i = 0; i < c; i++) beeOf.push({ p, ph: rnd() * 6.3, r: 1.3 + rnd() * 2.6, sp: 0.35 + rnd() * 0.35, tilt: rnd() * 6.3 });
    });
    beeGeo.setDrawRange(0, beeOf.length);
    if (yard) sun.shadow.needsUpdate = true;
    select(pick, true);
    if (yard && !d.reduceMotion) cur.dist = goal.dist * 1.28; // you walk up to it
  };

  // ---- the camera: the whole country, or close on one hive ----
  let band = 400, blocked: Box[] = []; // buttons the names keep off
  let layW = 1, layH = 1, spreadIn = 0;
  let aspect = 1, padTop = 0.1, padBottom = 0.1;
  const cur = { x: 0, z: -13, dist: 40, pitch: 0.66, yaw: 0 };
  const goal = { x: 0, z: -13, dist: 40, pitch: 0.66 };
  let overDist = 40, high = 0.66, yawDrag = 0;
  const NEAR = () => (aspect < 0.8 ? 9.5 : 10);
  const LOOK = 1.5; // how high up you're looking, in the yard
  const place = (c: typeof cur) => {
    const yaw = c.yaw + yawDrag;
    // stood in the yard you look at the hives and not at their feet
    const y = land.height(c.x, c.z) + (yard ? LOOK * (1 - THREE.MathUtils.smoothstep(c.pitch, 0.4, 1)) : 0); // and looking down on its rings, at the ground
    camera.position.set(c.x + Math.sin(yaw) * Math.cos(c.pitch) * c.dist, y + Math.sin(c.pitch) * c.dist, c.z + Math.cos(yaw) * Math.cos(c.pitch) * c.dist);
    camera.lookAt(c.x, y, c.z);
    camera.updateMatrixWorld();
  };
  // the band of the screen the 4 places have to fit in, between the top bar and
  // the sheet (in the offset camera's own terms, the band is the middle)
  const fits = () => {
    const half = 1 - padTop - padBottom, yLo = -half, yHi = half;
    if (yard) {
      const n = last?.[0].filter((h) => h.place === where).length ?? 1, all = Array.from({ length: Math.max(1, n) }, (_, i) => yard!.spot(i));
      return all.every(([x, z]) => [[-1, 0], [1, 0], [0, 1.8]].every(([a, h]) => { const p = v3.set(x + a, h, z).project(camera); return Math.abs(p.x) < 0.94 && p.y > yLo && p.y < yHi; }));
    }
    for (const [x, z] of land.at) for (const [a, h, b] of [[-3, 0, 1.6], [3, 0, 1.6], [0, 3.4, 0]]) {
      const p = v3.set(x + a, land.height(x, z) + h, z + b).project(camera);
      if (Math.abs(p.x) > 0.97 || p.y < yLo || p.y > yHi) return false;
    }
    return true;
  };
  // the picture's middle sits in the middle of the band, so it slides up as a
  // sheet opens, along with the view and not ahead of it
  let shift = 0, shiftTo = 0, full = { w: 0, h: 0 };
  const slide = (to: number) => { shift = to; camera.setViewOffset(full.w, full.h, 0, shift, full.w, full.h); };
  const resize = (w: number, h: number, top: number, bottom: number, keepOff: Box[] = []) => {
    blocked = keepOff;
    // on a very short screen there's only room for the names of the living, and none for the one whose sheet's up
    band = h - top - bottom;
    aspect = w / h;
    layW = d.layer.clientWidth || w;
    layH = d.layer.clientHeight || h;
    if (lay(aspect >= 1) && last) show(...last);
    camera.aspect = aspect;
    camera.fov = aspect < 0.8 ? 44 : 34;
    padTop = top / h;
    padBottom = bottom / h;
    // the middle of the picture in the middle of the band, not the screen
    const was = full.w === w && full.h === h && !d.reduceMotion ? shift : null;
    full = { w, h };
    slide(shiftTo = (bottom - top) / 2); // where it'll end up, to fit the 4 places by
    aim();
    if (was !== null) slide(was);
    if (!sel) Object.assign(goal, { x: over.x, z: over.z, dist: overDist, pitch: high });
  };
  /** where to look from with nothing picked */
  const aim = () => {
    if (yard) { // at your own height, as near as has them all in
      let c = { x: 0, z: 0, dist: 44, pitch: 0, yaw: 0 };
      const tip = (dist: number) => Math.asin((yard!.eye - LOOK) / dist);
      for (let dist = 11; dist < c.dist; dist += 0.5) for (const x of [0, 0.5, 1, -0.5, -1, 2, -2]) {
        const at = { x, z: 0, dist, pitch: tip(dist), yaw: 0 };
        place(at);
        if (fits()) { c = at; break; }
      }
      if (!c.pitch) c.pitch = tip(c.dist);
      overDist = c.dist; over.x = c.x; over.z = c.z; high = c.pitch;
      return;
    }
    // the 4 of them, as big as they'll go in the band
    high = aspect < 1 ? 0.66 : 0.52;
    const FAR = 47; // past this it's all fields: a phone on its side lets a cloud run off instead
    let c = { x: 0, z: -13, dist: FAR, pitch: high, yaw: 0 };
    for (let z = -5; z >= -22; z -= 1) for (let dist = 16; dist < c.dist; dist += 0.5) {
      const at = { ...c, z, dist };
      place(at);
      if (fits()) { c = at; break; }
    }
    overDist = c.dist;
    over.x = c.x; over.z = c.z;
  };
  const over = { x: 0, z: -13 };
  let ride: { from: { x: number; z: number; dist: number; pitch: number }; t: number; dur: number } | null = null;

  let wait = 0; // the tap's answered first, then the view goes
  const select = (id: string, now = false) => {
    const fresh = id && id !== sel;
    sel = id;
    d.layer.classList.toggle('is-close', !!id); // close on one: the others are just names
    ride = null; // picked something on the way: go there instead
    const p = placed.find((pp) => pp.h.id === id);
    if (p && sockFor === p) Object.assign(goal, { x: p.x, z: p.z + DEF_VIEW.dz, dist: defDist(), pitch: DEF_VIEW.pitch });
    else if (p) {
      // close on it, with it in the middle of the band above the sheet
      const dist = p.h.kind === 'dark' ? 24 : aspect < 0.8 ? 17 : 14; // cloud's better from further off
      Object.assign(goal, { x: p.x, z: p.z, dist: yard ? NEAR() : dist, pitch: yard ? Math.asin((yard.eye - LOOK) / NEAR()) : 0.6 });
    } else Object.assign(goal, { x: over.x, z: over.z, dist: overDist, pitch: high });
    placed.forEach((pp) => { pp.tag.classList.toggle('is-sel', pp.h.id === id); pp.tag.setAttribute('aria-pressed', String(pp.h.id === id)); });
    if (now || d.reduceMotion) { Object.assign(cur, goal); slide(shiftTo); }
    else if (p && fresh) { p.hop = 0; wait = 0.14; }
  };
  // into a hive: down to its door. Out of one: start at its door, rise to it
  const dive = (id: string) => {
    const p = placed.find((pp) => pp.h.id === id);
    if (!p) return;
    clearSocks();
    if (yard && p.h.kind === 'shed') { Object.assign(goal, { x: p.x, z: p.z, dist: 4, pitch: 0.2 }); return; } // up to its door
    Object.assign(goal, { x: p.x, z: p.z + 0.4, dist: 2.2, pitch: 0.35 });
  };
  const leave = (id: string) => {
    const p = placed.find((pp) => pp.h.id === id);
    if (!p || d.reduceMotion) return;
    slide(shiftTo);
    Object.assign(cur, { x: p.x, z: p.z + 0.4, dist: 2.2, pitch: 0.35 });
  };
  // The two moves with the dark at one end of them: up from the hive you've
  // spent the night in, and down into the one you've picked. They take a set
  // time, slow at both ends, so nothing much is missed behind the dark
  const rise = (secs: number) => {
    const p = placed.find((pp) => pp.h.active) ?? placed[0];
    if (!p || d.reduceMotion) return;
    leave(p.h.id);
    ride = { from: { ...cur }, t: 0, dur: secs };
  };
  const drop = (id: string, secs: number) => {
    dive(id);
    if (!d.reduceMotion) ride = { from: { ...cur }, t: 0, dur: secs };
  };
  // in from the meadow: start low by the hive you're on, then rise
  const enter = () => {
    const p = placed.find((pp) => pp.h.active) ?? placed[0];
    slide(shiftTo);
    if (!p || d.reduceMotion) { Object.assign(cur, goal); return; }
    Object.assign(cur, { x: p.x, z: p.z, dist: 4, pitch: 0.28 });
  };

  // ---- dragging turns the view a little; a tap picks a hive ----
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let down: { x: number; y: number; yaw: number; moved: boolean } | null = null;
  d.layer.addEventListener('pointerdown', (e) => { if (e.target !== d.layer) return; down = { x: e.clientX, y: e.clientY, yaw: yawDrag, moved: false }; d.layer.setPointerCapture(e.pointerId); });
  d.layer.addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - down.x;
    if (Math.abs(dx) > 6) down.moved = true;
    if (down.moved) yawDrag = THREE.MathUtils.clamp(down.yaw - dx * 0.0025, -0.35, 0.35);
  });
  /** the hive under the pointer, or somewhere with nobody in it */
  const under = (e: PointerEvent) => {
    const r = d.layer.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(placed.map((p) => p.pick), true)[0];
    const p = hit && placed.find((pp) => { let o: THREE.Object3D | null = hit.object; while (o) { if (o === pp.pick) return true; o = o.parent; } return false; });
    if (p) return p;
    // somewhere with nobody in it: under its cloud, or empty
    const on = ray.intersectObject(land.land)[0]?.point;
    return on && !sel ? placed.find((pp) => (pp.h.kind === 'dark' || pp.h.kind === 'empty') && Math.hypot(pp.x - on.x, pp.z - on.z) < 5) : undefined;
  };
  d.layer.addEventListener('pointerup', (e) => {
    const was = down;
    down = null;
    // close on somewhere, a swipe goes on to the next
    if (was?.moved && sel && !sockFor && e.pointerType !== 'mouse') {
      const dx = e.clientX - was.x;
      if (Math.abs(dx) > 44) d.onSwipe(dx < 0 ? 1 : -1);
    }
    if (!was || was.moved) return;
    d.onPick(under(e)?.h.id ?? '');
  });
  // the mouse over a hive is the same as over its name. Looked up once a frame, however fast it moves
  let over1: PointerEvent | null = null;
  d.layer.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && e.target === d.layer) over1 = e; });
  d.layer.addEventListener('pointerleave', () => { over1 = null; pointed = ''; d.layer.classList.remove('is-over'); });
  const look = () => {
    if (!over1) return;
    const p = down ? undefined : under(over1);
    over1 = null;
    pointed = p?.h.id ?? '';
    d.layer.classList.toggle('is-over', !!p);
  };
  /** the next place along from the one that's picked, left or right across the map and round again */
  const beside = (dir: number) => {
    const order = [1, 0, 2, 3], [hs, , , ms] = last ?? [[], [], '', []], fell = new Set<number>();
    const all = [...hs, ...(ms ?? []).filter((r) => r.what !== 'shed' && (r.what !== 'ruin' || (!fell.has(r.place) && fell.add(r.place))))].filter((h) => order.includes(h.place)).sort((a, b) => order.indexOf(a.place) - order.indexOf(b.place));
    const i = all.findIndex((h) => h.id === sel);
    return i < 0 || all.length < 2 ? null : all[(i + dir + all.length) % all.length];
  };
  /** the arrow keys: on to the nearest name that way */
  const step = (key: string) => {
    const way = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, [number, number]>)[key];
    if (!way) return;
    const spot = (p: Placed) => { const q = v3.set(p.x, p.y, p.z).project(camera); return [q.x * layW, -q.y * layH]; };
    const from = placed.find((p) => p.h.id === pointed) ?? lit();
    if (!from) return;
    const [x, y] = spot(from);
    let best: Placed | null = null, least = Infinity;
    placed.forEach((p) => {
      if (p === from || p.tag.hidden || p.tag.style.visibility === 'hidden') return;
      const [a, b] = spot(p), on = (a - x) * way[0] + (b - y) * way[1], off = Math.abs((a - x) * way[1]) + Math.abs((b - y) * way[0]);
      if (on > 4 && on + off * 2 < least) { best = p; least = on + off * 2; }
    });
    const to = (best ?? from) as Placed;
    to.tag.focus({ preventScroll: true });
    pointed = to.h.id;
  };

  // how much bigger a hive is drawn from up high, less where they stand close together
  let big = 1, crowd = 1.2;

  // the names, over their hives, or beside them where hives stand close
  const names = (dt: number) => {
    const seen = placed.map((p) => {
      const s = v3.set(p.x, p.y + TALL(p.h.kind) * (p.h.kind === 'dark' || p.h.kind === 'empty' ? 1 : big), p.z).project(camera);
      const x = ((s.x + 1) / 2) * layW, y = ((1 - s.y) / 2) * layH, vis = !p.tag.hidden && !(p.h.id === sel ? band < 110 : band < 200 && p.tag.classList.contains('is-mark')) && s.z < 1 && Math.abs(s.x) < 1 && Math.abs(s.y) < 1;
      const foot = ((1 - v3.set(p.x, p.y, p.z).project(camera).y) / 2) * layH;
      return { p, x, y, foot, vis };
    });
    spreadIn -= dt;
    if (spreadIn <= 0 || d.reduceMotion || seen.some((k) => k.vis && !k.p.off)) {
      spreadIn = 0.15;
      // the picked one gets its place first, then the one you're playing, then front to back
      const rank = (p: Placed) => (p.h.id === sel ? 3 : p.tag.classList.contains('is-mark') ? 0 : p.h.active ? 2 : 1);
      const list = seen.filter((k) => k.vis).sort((a, b) => rank(b.p) - rank(a.p) || b.p.z - a.p.z || a.p.x - b.p.x);
      const at = spread(
        list.map((k) => ({ x: k.x, y: k.y, w: k.p.w, h: k.p.h2 })),
        { l: 6, t: padTop * layH, r: layW - 6, b: (1 - padBottom) * layH - 6 },
        list.map((k) => { const r = (k.foot - k.y) * 0.4; return { l: k.x - r, r: k.x + r, t: k.y + 2, b: k.foot }; }),
        list.map((k) => k.p.to),
        blocked,
      );
      list.forEach((k, i) => { k.p.to = { x: at[i].x - k.x, y: at[i].y - k.y }; });
    }
    const e = d.reduceMotion ? 1 : 1 - Math.exp(-dt * 9);
    seen.forEach(({ p, x, y, vis }) => {
      if (vis && p.to) p.off = p.off ? { x: p.off.x + (p.to.x - p.off.x) * e, y: p.off.y + (p.to.y - p.off.y) * e } : { ...p.to };
      const o = p.off ?? { x: 0, y: 0 }, tx = x + o.x, ty = y + o.y;
      p.tag.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) translate(-50%, -100%)`;
      p.tag.style.visibility = vis ? '' : 'hidden';
      // the line runs from the name's nearest edge
      const moved = vis && Math.hypot(o.x, o.y) > 5;
      p.tag.classList.toggle('is-moved', moved);
      p.line.style.visibility = moved ? '' : 'hidden';
      if (!moved) return;
      const half = Math.max(0, p.w / 2 - 10);
      const fx = THREE.MathUtils.clamp(x, tx - half, tx + half), fy = THREE.MathUtils.clamp(y, ty - p.h2, ty);
      p.line.style.width = `${Math.hypot(x - fx, y - fy).toFixed(1)}px`;
      p.line.style.transform = `translate(${fx.toFixed(1)}px, ${fy.toFixed(1)}px) rotate(${Math.atan2(y - fy, x - fx).toFixed(3)}rad)`;
    });
  };

  const update = (dt: number, t: number) => {
    const k = d.reduceMotion ? 1 : 1 - Math.exp(-dt * 2.6);
    look();
    if (wait <= 0 && shift !== shiftTo) slide(Math.abs(shiftTo - shift) < 0.3 ? shiftTo : shift + (shiftTo - shift) * k);
    if (wait > 0) wait -= dt;
    else if (ride) {
      ride.t = Math.min(1, ride.t + dt / ride.dur);
      const f = ride.from, e = ride.t * ride.t * (3 - 2 * ride.t);
      cur.x = f.x + (goal.x - f.x) * e;
      cur.z = f.z + (goal.z - f.z) * e;
      cur.dist = f.dist * (goal.dist / f.dist) ** e; // by ratio, so near and far feel the same speed
      cur.pitch = f.pitch + (goal.pitch - f.pitch) * e;
      if (ride.t >= 1) ride = null;
    } else {
      cur.x += (goal.x - cur.x) * k;
      cur.z += (goal.z - cur.z) * k;
      cur.dist += (goal.dist - cur.dist) * k;
      cur.pitch += (goal.pitch - cur.pitch) * k;
    }
    cur.yaw = d.reduceMotion ? 0 : Math.sin(t * 0.07) * 0.06;
    if (!down && !d.reduceMotion) yawDrag *= 1 - Math.min(1, dt * (sel ? 5 : 0.4));
    place(cur);
    // the haze starts past what the camera's on, however far back it is
    const fog = scene.fog as THREE.Fog;
    fog.near = yard ? 40 : cur.dist + 14;
    fog.far = yard ? 190 : cur.dist + 82;
    land.haze.value.set(fog.near, fog.far);
    land.update(d.reduceMotion ? 0 : dt, d.reduceMotion ? 0 : t, camera);
    big = 1 + (crowd - 1) * THREE.MathUtils.smoothstep(cur.dist, 14, 34);
    (beePts.material as THREE.PointsMaterial).size = yard ? 0.05 : 0.05 * big;
    const pos = beeGeo.attributes.position as THREE.BufferAttribute;
    shine(dt);
    placed.forEach((p) => {
      // up a little when it's pointed at, and a small hop when it's picked
      p.lift += ((p.h.id === pointed && !d.reduceMotion ? 0.2 : 0) - p.lift) * (1 - Math.exp(-dt * 14));
      p.hop = Math.min(1, p.hop + dt / 0.32);
      if (p.grow[0]) p.grow[0].o.position.y = p.y + p.lift + Math.sin(p.hop * Math.PI) * 0.38;
      p.grow.forEach((k2) => { k2.o.scale.set(k2.s * big, k2.o.scale.y > 0 && k2.o instanceof THREE.Mesh ? 1 : k2.s * big, k2.o instanceof THREE.Mesh ? k2.s * 0.7 * big : k2.s * big); });
      p.hornets.forEach((h, i) => {
        const a = t * (d.reduceMotion ? 0 : 1.7) + i * 1.257 + Math.sin(i * 7) * 0.3;
        h.position.set(p.x + Math.cos(a) * 1.5 * big, p.y + 1.3 * big + Math.sin(t * 3 + i * 2) * 0.22 + (i % 3) * 0.16, p.z + Math.sin(a) * 1.5 * big);
        h.rotation.y = -a;
        h.scale.setScalar(yard ? 0.3 : 0.85 * big);
      });
    });
    names(dt);
    // the sockets, on their rings
    if (sockFor) {
      const p = sockFor;
      socks.forEach((k) => {
        const s = v3.set(p.x + k.dx, p.y + 0.05, p.z + k.dz).project(camera);
        k.el.style.transform = `translate(${((s.x + 1) / 2) * 100}cqw, ${((1 - s.y) / 2) * 100}cqh) translate(-50%, -50%)`;
      });
    }
    beeOf.forEach((b, i) => {
      const a = d.reduceMotion ? b.ph : b.ph + t * b.sp * 2;
      // a loop out from the door and back, leaning a little
      const r = b.r * (0.5 + 0.5 * Math.sin(a * 0.5) ** 2);
      pos.setXYZ(i, b.p.x + Math.sin(a + b.tilt) * r, b.p.y + (yard ? 0.35 : 0.5) + Math.abs(Math.sin(a)) * 1.2, b.p.z + 0.8 + Math.cos(a + b.tilt) * r * 0.8);
    });
    pos.needsUpdate = true;
  };
  // where the tilt-shift's sharp band goes: on what the camera's looking at
  const focus = () => (v3.set(cur.x, land.height(cur.x, cur.z) + 0.4, cur.z).project(camera).y + 1) / 2;

  return { scene, camera, view, show, select, enter, dive, leave, rise, drop, update, resize, focus, sockets, restyle, step, beside, offer: (id: string) => { offered = id; }, clear: clearHives };
}
