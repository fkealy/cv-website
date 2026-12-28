// The apiary, in 3D: the keeper's land as a little model on the table. The
// four places are cells of comb, each with its own ground and its own things
// growing; the places the bees haven't reached are bare dark comb. Every
// colony is its real hive, standing where it lives, with a ring of light round
// it for how its day will go without the keeper: green holds, amber loses a
// few bees, red is overrun or falls. Hornets circle the ones in danger; bees come and go from
// every door, fewer from a weak one. The names float over the hives as
// buttons, so a hive can be picked by tapping it, its name, or the keyboard.
import * as THREE from 'three';
import { lean, wreck } from './hive/ending';
import { type Box, spread, type Spot } from './hive/labels';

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
export type ApMark = { id: string; place: number; kind: string; what: 'ruin' | 'dark' | 'empty'; name: string; say: string };
type Model = () => { g: THREE.Group };
export type ApDeps = {
  models: Record<string, Model>;
  tree: THREE.BufferGeometry;
  pale: THREE.BufferGeometry;
  scrub: THREE.BufferGeometry;
  leafMat: THREE.Material;
  env: THREE.Texture;
  places: { col: string; at: readonly [number, number] }[]; // the 2D map's colour and spot for each place
  layer: HTMLElement; // the names go in here
  reduceMotion: boolean;
  onPick: (id: string) => void;
  onSocket: (i: number) => void; // a ring tapped, while sending defences
};
export type ApSocket = { i: number; dx: number; dz: number; html: string; cls: string; label: string };

const R = 1; // a cell of comb, centre to corner
const SQ3 = Math.sqrt(3);
const CROWN = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 15h14l1-9-4.5 3.5L10 4 6.5 9.5 2 6z"/></svg>';
const ISLAND = 13.5;
// the 2D map's spots, centred and brought down to the model's size
const toWorld = (at: readonly [number, number]) => [(at[0] - 204) / 11, (at[1] - 137) / 11] as const;
// where the hives in one place stand, round its middle
export const SPOTS = [[0, 0], [2.5, 0.9], [-2.5, 0.9], [0, 2.7], [2.5, -1.7], [-2.5, -1.7], [0, -2.8]];
const FELL = [[4.4, 1.7], [4.4, -2.4]]; // and the ones that fell
const RING_COL = [new THREE.Color(0.45, 0.9, 0.35), new THREE.Color(1.6, 1.05, 0.25), new THREE.Color(3.2, 0.55, 0.3)];

export function createApiary3D(d: ApDeps) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#07070b', 34, 80);
  scene.environment = d.env;
  scene.environmentIntensity = 0.45;
  scene.add(new THREE.HemisphereLight('#ffe1b8', '#21160c', 1.4));
  const sun = new THREE.DirectionalLight('#ffc48a', 2.2);
  sun.position.set(-6, 12, 5);
  scene.add(sun);
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 200);

  // ---- the land: an island of comb ----
  const cells: { x: number; z: number; own: number; wild: boolean }[] = [];
  const centres = d.places.map((p) => toWorld(p.at));
  const wob = (x: number, z: number) => Math.sin(x * 0.7) * 0.9 + Math.sin(z * 0.9 + 1.3) * 0.8;
  for (let r = -12; r <= 12; r++) for (let q = -14; q <= 14; q++) {
    const x = SQ3 * R * (q + r / 2), z = 1.5 * R * r;
    if (Math.hypot(x * 0.82, z) > ISLAND + wob(x, z)) continue;
    let own = 0, best = Infinity;
    centres.forEach(([cx, cz], i) => { const dd = Math.hypot(x - cx, z - cz); if (dd < best) { best = dd; own = i; } });
    cells.push({ x, z, own, wild: best > 6.4 });
  }
  const cellGeo = new THREE.CylinderGeometry(R * 0.95, R * 0.95, 1, 6);
  cellGeo.translate(0, -0.5, 0); // its top at y = 0, so the scale sets the height
  const cellMesh = new THREE.InstancedMesh(cellGeo, new THREE.MeshStandardMaterial({ roughness: 0.92 }), cells.length);
  cellMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cells.length * 3), 3);
  scene.add(cellMesh);
  // a dark rim underneath, so the island sits on something
  const base = new THREE.Mesh(new THREE.CylinderGeometry(ISLAND + 1.2, ISLAND + 0.4, 0.8, 48), new THREE.MeshStandardMaterial({ color: '#16100a', roughness: 1 }));
  base.scale.z = 0.86;
  base.position.y = -0.95;
  scene.add(base);
  const TOPS = { known: 0.42, wild: 0.3, fog: 0.16 };
  const topOf = (c: { own: number; wild: boolean }, known: Set<number>) => (!known.has(c.own) ? TOPS.fog : c.wild ? TOPS.wild : TOPS.known);

  // what grows: the game's own trees, blossom and scrub, smaller
  const grow = (geo: THREE.BufferGeometry, n: number) => {
    const m = new THREE.InstancedMesh(geo, d.leafMat, n);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
    m.frustumCulled = false;
    m.count = 0;
    scene.add(m);
    return m;
  };
  const trees = grow(d.tree, 120), pale = grow(d.pale, 80), scrub = grow(d.scrub, 520);
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(), col = new THREE.Color();
  const UP = new THREE.Vector3(0, 1, 0);
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const put = (m: THREE.InstancedMesh, x: number, y: number, z: number, sx: number, sy: number, c: string) => {
    if (m.count >= m.instanceMatrix.count) return;
    q4.setFromAxisAngle(UP, rnd() * 6.3);
    m4.compose(v3.set(x, y, z), q4, s3.set(sx, sy, sx));
    m.setMatrixAt(m.count, m4);
    m.setColorAt(m.count, col.set(c));
    m.count++;
  };
  const FLOWERS = ['#f4f0e6', '#f6d6e4', '#d9c4f0', '#f7e08a', '#f2a7b6'];
  const HEATHER = ['#c879b8', '#b45ea8', '#d35a9c', '#f2c21d'];
  const BLOSSOM = ['#ffffff', '#f3e2e7', '#fff4f6'];
  const FOG = new THREE.Color('#231a10'), WILD = new THREE.Color('#2c3a1a');

  // ---- the hives ----
  const hives = new THREE.Group();
  scene.add(hives);
  const ringGeo = new THREE.RingGeometry(1.3, 1.6, 6);
  ringGeo.rotateX(-Math.PI / 2);
  const selGeo = new THREE.RingGeometry(1.8, 1.9, 6);
  selGeo.rotateX(-Math.PI / 2);
  const selMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.45, 1.1), toneMapped: false, transparent: true, opacity: 0.85 });
  const hornetGeo = new THREE.SphereGeometry(0.14, 8, 6);
  hornetGeo.scale(1, 0.9, 1.7);
  const hornetMat = new THREE.MeshStandardMaterial({ color: '#c8741e', roughness: 0.5, emissive: new THREE.Color('#5a1e04'), emissiveIntensity: 0.6 });
  type Placed = { h: ApHive; x: number; y: number; z: number; ring: THREE.Mesh; sel: THREE.Mesh; hornets: THREE.Mesh[]; tag: HTMLButtonElement; line: HTMLElement; w: number; h2: number; off: Spot | null; to: Spot | null; pick: THREE.Object3D };
  let placed: Placed[] = [];
  // bees: points that loop out from each door and back
  const BEES = 160;
  const beeGeo = new THREE.BufferGeometry();
  beeGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(BEES * 3), 3));
  const beePts = new THREE.Points(beeGeo, new THREE.PointsMaterial({ color: new THREE.Color(1.5, 1.1, 0.35), size: 0.14, toneMapped: false }));
  beePts.frustumCulled = false;
  scene.add(beePts);
  let beeOf: { p: Placed; ph: number; r: number; sp: number; tilt: number }[] = [];

  // how far over it a name goes
  const TALL = (kind: string) => ({ topbar: 1.6, ruin: 1.3, dark: 0.2, empty: 0.2 })[kind] ?? 2;

  let sel = '';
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
    d.layer.classList.remove('is-def');
  };
  const DEF_VIEW = { dist: 12.5, pitch: 1.1, dz: 1.1 };
  // far enough back that the hive and all its rings (about 8 wide) fit across the screen
  const defDist = () => Math.max(camera.aspect < 0.8 ? 5 : 10, (camera.aspect < 0.8 ? 2.5 : 4.3) / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect));
  const sockets = (id: string, list: ApSocket[] | null) => {
    const keep = sockFor?.h.id === id;
    clearSocks();
    const p = placed.find((pp) => pp.h.id === id);
    if (!list || !p) { select(sel); return; }
    sockFor = p;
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
    hives.children.slice().forEach((c: THREE.Object3D) => { hives.remove(c); c.traverse((m: THREE.Object3D) => { if (m instanceof THREE.Mesh && m.geometry !== ringGeo && m.geometry !== selGeo && m.geometry !== hornetGeo && m.geometry !== sockGeo) m.geometry.dispose(); }); });
    placed = [];
  };
  // a hive's forecast changed (defences sent): its ring and its label follow
  const restyle = (list: ApHive[]) => list.forEach((h) => {
    const p = placed.find((pp) => pp.h.id === h.id);
    if (!p) return;
    p.h = { ...p.h, lvl: h.lvl, say: h.say };
    (p.ring.material as THREE.MeshBasicMaterial).color.copy(RING_COL[h.lvl]);
    p.tag.classList.remove('is-0', 'is-1', 'is-2');
    p.tag.classList.add(`is-${h.lvl}`);
    const sm = p.tag.querySelector('small');
    if (sm) sm.textContent = h.say;
  });

  // its name, the line to it, and where it all goes
  const stand = (h: ApHive, x: number, y: number, z: number, ring: THREE.Mesh, selRing: THREE.Mesh, hornets: THREE.Mesh[], tag: HTMLButtonElement, pick: THREE.Object3D) => {
    const line = document.createElement('span'); // from a name to its hive, when it can't sit right over it
    line.className = `hg-ap3-lead${tag.classList.contains('is-mark') ? ' is-mark' : ''}`;
    d.layer.prepend(line);
    d.layer.appendChild(tag);
    placed.push({ h, x, y, z, ring, sel: selRing, hornets, tag, line, w: tag.offsetWidth, h2: tag.offsetHeight, off: null, to: null, pick });
    sizes.observe(tag);
  };
  const show = (list: ApHive[], known: number[], pick: string, marks: ApMark[] = []) => {
    const k = new Set(known);
    list.forEach((h) => k.add(h.place)); // a colony's place is always known
    // the land
    seed = 11;
    trees.count = pale.count = scrub.count = 0;
    const hiveSpots: [number, number][] = [];
    const byPlace = new Map<number, ApHive[]>();
    list.forEach((h) => byPlace.set(h.place, [...(byPlace.get(h.place) ?? []), h]));
    byPlace.forEach((hs, pl) => hs.forEach((_, i) => { const [cx, cz] = centres[pl] ?? [0, 0], s = SPOTS[i % SPOTS.length]; hiveSpots.push([cx + s[0], cz + s[1]]); }));
    // the empty hives, off to the side nearest the middle of the island, out from behind the ones being kept
    const left = new Map<number, number>(), ruinAt = marks.filter((r) => r.what === 'ruin').flatMap((r) => {
      const k2 = left.get(r.place) ?? 0;
      left.set(r.place, k2 + 1);
      if (k2 >= FELL.length) return [];
      const [cx, cz] = centres[r.place] ?? [0, 0];
      return [{ mark: r, first: !k2, kind: r.kind, x: cx - Math.sign(cx) * FELL[k2][0], z: cz + FELL[k2][1], turn: 5 + k2 }];
    });
    const clear = (x: number, z: number, r = 1.8) => ruinAt.every((h) => Math.hypot(x - h.x, z - h.z) > r * 0.8) && hiveSpots.every(([hx, hz]) => Math.hypot(x - hx, z - hz) > r);
    cells.forEach((c, i) => {
      const top = topOf(c, k) + (k.has(c.own) ? Math.sin(c.x * 1.3 + c.z) * 0.035 : 0);
      m4.compose(v3.set(c.x, top, c.z), q4.identity(), s3.set(1, top + 0.4, 1));
      cellMesh.setMatrixAt(i, m4);
      if (!k.has(c.own)) col.copy(FOG).offsetHSL(0, 0, (rnd() - 0.5) * 0.03);
      else if (c.wild) col.copy(WILD).offsetHSL(0, 0, (rnd() - 0.5) * 0.04);
      else if (ruinAt.some((h) => Math.hypot(c.x - h.x, c.z - h.z) < 1.25)) col.set('#4d4232').offsetHSL(0, 0, (rnd() - 0.5) * 0.04); // bare ground where one fell
      else col.set(d.places[c.own].col).offsetHSL(0, 0, (rnd() - 0.5) * 0.05);
      cellMesh.setColorAt(i, col);
      if (!k.has(c.own)) return;
      // a few things on each cell, kept off the hives
      const jx = () => c.x + (rnd() - 0.5) * 1.1, jz = () => c.z + (rnd() - 0.5) * 1.1;
      if (c.wild) {
        if (rnd() < 0.35) { const x = jx(), z = jz(); if (clear(x, z)) put(rnd() < 0.4 ? trees : scrub, x, top, z, 0.32, 0.32, '#3d5a26'); }
        return;
      }
      if (c.own === 0) for (let n = 0; n < 3; n++) { const x = jx(), z = jz(); if (clear(x, z, 1.6)) put(scrub, x, top, z, 0.2, 0.22, FLOWERS[Math.floor(rnd() * FLOWERS.length)]); }
      if (c.own === 1) for (let n = 0; n < 2; n++) { const x = jx(), z = jz(); if (clear(x, z)) put(scrub, x, top, z, 0.42, 0.42, HEATHER[Math.floor(rnd() * HEATHER.length)]); }
      if (c.own === 2 && Math.round(c.z / 1.5) % 2 === 0 && clear(c.x, c.z, 1.9)) put(pale, c.x, top, c.z, 0.42, 0.42, BLOSSOM[Math.floor(rnd() * BLOSSOM.length)]);
      if (c.own === 3 && rnd() < 0.7) { const x = jx(), z = jz(); if (clear(x, z, 2)) put(trees, x, top, z, 0.48, 0.5 + rnd() * 0.2, '#ffffff'); }
    });
    cellMesh.instanceMatrix.needsUpdate = true;
    cellMesh.instanceColor!.needsUpdate = true;
    for (const m of [trees, pale, scrub]) { m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true; }

    // the hives
    clearHives();
    let n = 0;
    byPlace.forEach((hs, pl) => hs.forEach((h, i) => {
      const [x, z] = hiveSpots[n++];
      const y = TOPS.known;
      void pl; void i;
      const g = (d.models[h.kind] ?? d.models.skep)().g;
      g.scale.multiplyScalar(h.kind === 'skep' ? 1 : 0.8);
      g.rotation.y = Math.PI; // the door to the front
      g.position.set(x, y, z);
      hives.add(g);
      const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: RING_COL[h.lvl], toneMapped: false, transparent: true }));
      ring.position.set(x, y + 0.02, z);
      const selRing = new THREE.Mesh(selGeo, selMat);
      selRing.position.copy(ring.position);
      hives.add(ring, selRing);
      const hornets = h.lvl === 2 ? [0, 1, 2].map(() => { const m = new THREE.Mesh(hornetGeo, hornetMat); hives.add(m); return m; }) : [];
      const tag = document.createElement('button');
      tag.type = 'button';
      tag.className = `hg-ap3-tag is-${h.lvl}${h.active ? ' is-active' : ''}`;
      tag.innerHTML = `<b>${h.name}${h.spares ? `<u>${CROWN}${h.spares}</u>` : ''}</b><small>${h.say}</small>${h.flags.map((f) => `<i class="is-${f.k}" style="--k:${n}">${f.say}</i>`).join('')}`;
      tag.setAttribute('aria-label', `${h.name}: ${h.say}${h.flags.map((f) => `. ${f.say}`).join('')}. ${h.spares || 'No'} spare ${h.spares === 1 ? 'queen' : 'queens'}`);
      tag.addEventListener('click', (e) => { e.stopPropagation(); d.onPick(h.id); });
      stand(h, x, y, z, ring, selRing, hornets, tag, g);
    }));
    // the rest of the board: hives that fell, and places with nobody in them.
    // Their names are quieter, and get out of the way of the living
    const mark = (r: ApMark, x: number, z: number, g: THREE.Object3D, named = true) => {
      const y = r.what === 'dark' ? TOPS.fog : TOPS.known, ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ visible: false })), selRing = new THREE.Mesh(selGeo, selMat);
      selRing.position.set(x, y + 0.02, z);
      hives.add(selRing);
      const tag = document.createElement('button');
      tag.type = 'button';
      tag.className = `hg-ap3-tag is-mark is-${r.what}`;
      tag.innerHTML = `<b>${r.name}</b>${r.say ? `<small>${r.say}</small>` : ''}`;
      tag.addEventListener('click', (e) => { e.stopPropagation(); d.onPick(r.id); });
      tag.hidden = !named;
      stand({ id: r.id, place: r.place, kind: r.what, lvl: 0, name: r.name, say: r.say, active: false, bees: 0, spares: 0, flags: [] }, x, y, z, ring, selRing, [], tag, g);
    };
    ruinAt.forEach((r) => {
      const g = wreck((d.models[r.kind] ?? d.models.skep)().g, 1.6), out = new THREE.Group();
      g.scale.multiplyScalar(0.68);
      lean(g, 1);
      out.add(g);
      out.rotation.y = Math.PI + r.turn;
      out.position.set(r.x, TOPS.known, r.z);
      hives.add(out);
      mark(r.mark, r.x, r.z, out, r.first);
    });
    marks.filter((r) => r.what !== 'ruin' && !ruinAt.some((h) => h.mark.place === r.place)).forEach((r) => { const [x, z] = centres[r.place]; mark(r, x, z, new THREE.Object3D()); });
    // bees, shared out: more from a strong hive, a trickle from a weak one
    beeOf = [];
    const total = placed.reduce((a, p) => a + Math.min(14, Math.ceil(p.h.bees / (p.h.lvl === 2 ? 3 : 1.5))), 0);
    const per = total > BEES ? BEES / total : 1;
    placed.forEach((p) => {
      const c = Math.floor(Math.min(14, Math.ceil(p.h.bees / (p.h.lvl === 2 ? 3 : 1.5))) * per);
      for (let i = 0; i < c; i++) beeOf.push({ p, ph: rnd() * 6.3, r: 1.3 + rnd() * 2.6, sp: 0.35 + rnd() * 0.35, tilt: rnd() * 6.3 });
    });
    beeGeo.setDrawRange(0, beeOf.length);
    select(pick, true);
  };

  // ---- the camera: the whole island, or close on one hive ----
  let band = 400, blocked: Box[] = []; // buttons the names keep off
  let layW = 1, layH = 1, spreadIn = 0;
  let aspect = 1, padTop = 0.1, padBottom = 0.1;
  const cur = { x: 0, z: 0.6, dist: 30, pitch: 0.95, yaw: 0 };
  const goal = { x: 0, z: 0.6, dist: 30, pitch: 0.95 };
  let overDist = 30, yawDrag = 0;
  const place = (c: typeof cur) => {
    const yaw = c.yaw + yawDrag;
    camera.position.set(c.x + Math.sin(yaw) * Math.cos(c.pitch) * c.dist, Math.sin(c.pitch) * c.dist, c.z + Math.cos(yaw) * Math.cos(c.pitch) * c.dist);
    camera.lookAt(c.x, 0, c.z);
    camera.updateMatrixWorld();
  };
  // the band of the screen the island has to fit in, between the top bar and
  // the sheet (in the offset camera's own terms, the band is the middle)
  const fits = () => {
    const half = 1 - padTop - padBottom, yLo = -half, yHi = half;
    for (const [x, z] of [[-ISLAND - 1, 0], [ISLAND + 1, 0], [0, -ISLAND * 0.9], [0, ISLAND * 0.9], [-9, 9], [9, 9], [-9, -9], [9, -9]]) {
      const p = v3.set(x, 0.4, z).project(camera);
      if (Math.abs(p.x) > 0.96 || p.y < yLo || p.y > yHi) return false;
    }
    return true;
  };
  const resize = (w: number, h: number, top: number, bottom: number, keepOff: Box[] = []) => {
    blocked = keepOff;
    // on a very short screen there's only room for the names of the living, and none for the one whose sheet's up
    band = h - top - bottom;
    aspect = w / h;
    layW = d.layer.clientWidth || w;
    layH = d.layer.clientHeight || h;
    camera.aspect = aspect;
    camera.fov = aspect < 0.8 ? 44 : 34;
    padTop = top / h;
    padBottom = bottom / h;
    // the middle of the picture in the middle of the band, not the screen
    camera.setViewOffset(w, h, 0, (bottom - top) / 2, w, h);
    camera.updateProjectionMatrix();
    // the island, as big as it'll go in the band
    const c = { x: 0, z: 0.6, dist: 12, pitch: 0.95, yaw: 0 };
    for (; c.dist < 120; c.dist += 0.5) {
      place(c);
      if (fits()) break;
    }
    overDist = c.dist;
    over.x = c.x; over.z = c.z;
    if (!sel) Object.assign(goal, { x: over.x, z: over.z, dist: overDist, pitch: 0.95 });
  };
  const over = { x: 0, z: 0.6 };
  let ride: { from: { x: number; z: number; dist: number; pitch: number }; t: number; dur: number } | null = null;

  const select = (id: string, now = false) => {
    sel = id;
    d.layer.classList.toggle('is-close', !!id); // close on one: the others are just names
    ride = null; // picked something on the way: go there instead
    const p = placed.find((pp) => pp.h.id === id);
    if (p && sockFor === p) Object.assign(goal, { x: p.x, z: p.z + DEF_VIEW.dz, dist: defDist(), pitch: DEF_VIEW.pitch });
    else if (p) {
      // close on it, with it in the middle of the band above the sheet
      const dist = Math.max(11, overDist * 0.45);
      Object.assign(goal, { x: p.x, z: p.z, dist, pitch: 0.82 });
    } else Object.assign(goal, { x: over.x, z: over.z, dist: overDist, pitch: 0.95 });
    placed.forEach((pp) => { pp.sel.visible = pp.h.id === id; pp.tag.classList.toggle('is-sel', pp.h.id === id); pp.tag.setAttribute('aria-pressed', String(pp.h.id === id)); });
    if (now || d.reduceMotion) Object.assign(cur, goal);
  };
  // into a hive: down to its door. Out of one: start at its door, rise to it
  const dive = (id: string) => {
    const p = placed.find((pp) => pp.h.id === id);
    if (!p) return;
    clearSocks();
    Object.assign(goal, { x: p.x, z: p.z + 0.4, dist: 2.2, pitch: 0.35 });
  };
  const leave = (id: string) => {
    const p = placed.find((pp) => pp.h.id === id);
    if (!p || d.reduceMotion) return;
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
    if (!p || d.reduceMotion) { Object.assign(cur, goal); return; }
    Object.assign(cur, { x: p.x, z: p.z, dist: 4, pitch: 0.28 });
  };

  // ---- dragging turns the island a little; a tap picks a hive ----
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let down: { x: number; y: number; yaw: number; moved: boolean } | null = null;
  d.layer.addEventListener('pointerdown', (e) => { if (e.target !== d.layer) return; down = { x: e.clientX, y: e.clientY, yaw: yawDrag, moved: false }; d.layer.setPointerCapture(e.pointerId); });
  d.layer.addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - down.x;
    if (Math.abs(dx) > 6) down.moved = true;
    if (down.moved) yawDrag = THREE.MathUtils.clamp(down.yaw - dx * 0.004, -0.7, 0.7);
  });
  d.layer.addEventListener('pointerup', (e) => {
    const was = down;
    down = null;
    if (!was || was.moved) return;
    const r = d.layer.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(placed.map((p) => p.pick), true)[0];
    const p = hit && placed.find((pp) => { let o: THREE.Object3D | null = hit.object; while (o) { if (o === pp.pick) return true; o = o.parent; } return false; });
    if (p) { d.onPick(p.h.id); return; }
    // the dark comb: somewhere nobody's been
    const on = ray.intersectObject(cellMesh)[0]?.instanceId, there = on != null && placed.find((pp) => pp.h.kind === 'dark' && pp.h.place === cells[on].own);
    d.onPick(there && !sel ? there.h.id : '');
  });

  // the names, over their hives, or beside them where hives stand close
  const names = (dt: number) => {
    const seen = placed.map((p) => {
      const s = v3.set(p.x, p.y + TALL(p.h.kind), p.z).project(camera);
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
    if (ride) {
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
    if (!down && !d.reduceMotion) yawDrag *= 1 - Math.min(1, dt * 0.4);
    place(cur);
    // the fog sits just past the island, however far back the camera is
    const fog = scene.fog as THREE.Fog;
    fog.near = cur.dist * 1.05;
    fog.far = cur.dist * 2.1;
    // the rings breathe; the red ones pulse
    const pos = beeGeo.attributes.position as THREE.BufferAttribute;
    placed.forEach((p) => {
      const m = p.ring.material as THREE.MeshBasicMaterial;
      m.opacity = d.reduceMotion ? 0.9 : p.h.lvl === 2 ? 0.55 + 0.45 * Math.abs(Math.sin(t * 2.4)) : 0.75 + 0.15 * Math.sin(t * 1.2 + p.x);
      p.hornets.forEach((h, i) => {
        const a = t * (d.reduceMotion ? 0 : 1.7) + (i * Math.PI * 2) / 3;
        h.position.set(p.x + Math.cos(a) * 1.7, p.y + 1.7 + Math.sin(t * 3 + i) * 0.18, p.z + Math.sin(a) * 1.7);
        h.rotation.y = -a;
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
      pos.setXYZ(i, b.p.x + Math.sin(a + b.tilt) * r, b.p.y + 0.5 + Math.abs(Math.sin(a)) * 1.2, b.p.z + 0.8 + Math.cos(a + b.tilt) * r * 0.8);
    });
    pos.needsUpdate = true;
  };
  // where the tilt-shift's sharp band goes: on what the camera's looking at
  const focus = () => (v3.set(cur.x, 0.4, cur.z).project(camera).y + 1) / 2;

  return { scene, camera, show, select, enter, dive, leave, rise, drop, update, resize, focus, sockets, restyle, clear: clearHives };
}
