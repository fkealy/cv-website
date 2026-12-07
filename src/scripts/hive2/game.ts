// Hold the hive v2: the first five minutes, as a vertical slice.
//
// One meadow, one camera. You arrive at the gate with a nuc, rise to the
// keeper's height to pick a spot, come down to turn the entrance, open the
// lid to let the queen out, lift a frame to read a scout's dance, follow it
// back up over the meadow as the mist lifts, let the day run, guard the door
// against the first wasps, and pull back up at dusk to see how it went.
// No cuts and no menus: every move is the same camera easing somewhere new.
import * as THREE from 'three';
import { createWorld, FIELD_R, WIND_FROM } from './world';
import { createHive, HIVE_TOP } from './hive';
import { createInsects } from './insects';
import { createSound } from './sound';
import { queenStill } from '../hive-queen-still';

type Opts = { root: HTMLElement; env: THREE.Texture; reduceMotion: boolean };
type Beat = 'arrive' | 'place' | 'face' | 'queen' | 'card' | 'dance' | 'reveal' | 'day' | 'ready' | 'fight' | 'dusk' | 'end';
type Act = { label: string; fn: () => void; primary?: boolean };
type Wasp = { x: number; y: number; z: number; hp: number; v: number; ph: number; dead: number; inside: boolean };

const ARC = 3.3; // the guards' arc, out from the entrance
const REACH = 1.4; // how far round the arc the guards go each way (about 80°)
const CAM_TURN = 0.5; // how much of that the view follows
const QUEENS = ['Agnes', 'Maud', 'Edith', 'Hilda', 'Ivy', 'Mabel', 'Winifred', 'Elsie', 'Ada', 'Nell'];
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
/** a facing (0 north, π/2 east) as a compass word */
const compass = (f: number) => COMPASS[((Math.round(f / (Math.PI / 4)) % 8) + 8) % 8];

export function createHive2(o: Opts) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 700);
  const world = createWorld(scene, o.env);
  const hive = createHive(scene);
  const ins = createInsects(scene, { bees: 160, hornets: 1, wasps: 16 });
  const sound = createSound();
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), v3b = new THREE.Vector3(), s3 = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0);

  // ---------------- the camera: one rig, eased between shots ----------------
  // yaw is the way it looks across the ground: 0 north, π/2 east
  type Shot = { x: number; y: number; z: number; dist: number; pitch: number; yaw: number; rate: number; tilt: number };
  const cur = { x: 0, y: 0.9, z: 21, ld: Math.log(9), pitch: 0.1, yaw: 0, tilt: 0.6 };
  let goal: Shot = { x: 0, y: 0.9, z: 21, dist: 9, pitch: 0.1, yaw: 0, rate: 2, tilt: 0.6 };
  let aspect = 1, viewW = 1, viewH = 1;
  /** a portrait screen pulls back so the same ground fits across it */
  const fit = (d: number) => d / Math.min(1, aspect * 1.2);
  const shot = (s: Partial<Shot>) => { goal = { ...goal, ...s }; };
  const placeCamera = () => {
    const d = Math.exp(cur.ld), cp = Math.cos(cur.pitch);
    camera.position.set(cur.x - Math.sin(cur.yaw) * cp * d, cur.y + Math.sin(cur.pitch) * d, cur.z + Math.cos(cur.yaw) * cp * d);
    camera.lookAt(cur.x, cur.y, cur.z);
    const near = Math.max(0.02, d * 0.012);
    if (Math.abs(camera.near - near) / near > 0.2) { camera.near = near; camera.updateProjectionMatrix(); }
  };
  const moveCamera = (dt: number) => {
    const r = o.reduceMotion ? 30 : goal.rate;
    const k = 1 - Math.exp(-dt * r);
    cur.x += (goal.x - cur.x) * k; cur.y += (goal.y - cur.y) * k; cur.z += (goal.z - cur.z) * k;
    cur.ld += (Math.log(goal.dist) - cur.ld) * k;
    cur.pitch += (goal.pitch - cur.pitch) * k;
    cur.yaw += wrap(goal.yaw - cur.yaw) * k;
    cur.tilt += (goal.tilt - cur.tilt) * k;
    placeCamera();
  };
  const toScreen = (p: THREE.Vector3) => {
    v3b.copy(p).project(camera);
    return { x: (v3b.x * 0.5 + 0.5) * viewW, y: (-v3b.y * 0.5 + 0.5) * viewH, on: v3b.z < 1 && Math.abs(v3b.x) < 1.1 && Math.abs(v3b.y) < 1.1 };
  };
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), groundPlane = new THREE.Plane(UP, 0);
  const groundAt = (cx: number, cy: number) => {
    const r = o.root.getBoundingClientRect();
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.ray.intersectPlane(groundPlane, new THREE.Vector3());
  };

  // ---------------- the HUD: a caption, a button or two, and labels pinned to the world ----------------
  const hud = document.createElement('div');
  hud.className = 'h2';
  hud.innerHTML = `
    <div class="h2-top">
      <a class="h2-back" href="/hive/" data-hover>&larr; Hold the hive</a>
      <span class="h2-tag">v2 &middot; the first five minutes</span>
      <button class="h2-mute" type="button" data-mute aria-label="Sound"></button>
    </div>
    <div class="h2-pins" data-pins></div>
    <div class="h2-foes" data-foes hidden></div>
    <div class="h2-cap" data-cap>
      <p class="h2-eye" data-eye></p>
      <p class="h2-line" data-line></p>
      <div class="h2-read" data-read hidden></div>
      <div class="h2-acts" data-acts></div>
    </div>
    <div class="h2-title" data-title hidden></div>
    <div class="h2-queen" data-queen hidden></div>
    <div class="h2-end" data-end hidden></div>`;
  o.root.appendChild(hud);
  const $ = <T extends HTMLElement>(s: string) => hud.querySelector<T>(s)!;
  const elCap = $('[data-cap]'), elEye = $('[data-eye]'), elLine = $('[data-line]'), elActs = $('[data-acts]');
  const elRead = $('[data-read]'), elTitle = $('[data-title]'), elPins = $('[data-pins]'), elFoes = $('[data-foes]'), elQueen = $('[data-queen]'), elEnd = $('[data-end]'), elMute = $<HTMLButtonElement>('[data-mute]');
  const drawMute = () => { elMute.innerHTML = sound.muted ? '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l4 6M21 9l-4 6"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 8.5a5 5 0 0 1 0 7M19.5 6a8.5 8.5 0 0 1 0 12"/></svg>'; elMute.setAttribute('aria-pressed', String(sound.muted)); };
  drawMute();
  elMute.addEventListener('click', (e) => { e.stopPropagation(); sound.start(); sound.toggle(); drawMute(); });

  const say = (eye: string, line: string, acts: Act[] = []) => {
    elCap.classList.remove('is-in');
    void elCap.offsetWidth;
    elEye.textContent = eye;
    elLine.innerHTML = line;
    elActs.innerHTML = '';
    for (const a of acts) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = a.primary ? 'h2-btn is-go' : 'h2-btn';
      b.textContent = a.label;
      b.addEventListener('click', (e) => { e.stopPropagation(); sound.start(); a.fn(); });
      elActs.appendChild(b);
    }
    elCap.hidden = false;
    elCap.classList.add('is-in');
  };
  const quiet = () => { elCap.hidden = true; };
  // three pips, as hexagons: filled is good. Reads the same in greyscale
  const pips = (v: number) => { const n = Math.round(THREE.MathUtils.clamp(v, 0, 1) * 3); return `<span class="h2-pips" aria-label="${n} of 3">${[0, 1, 2].map((i) => `<i class="${i < n ? 'is-on' : ''}"></i>`).join('')}</span>`; };
  type Pin = { el: HTMLElement; at: THREE.Vector3 };
  const pins: Pin[] = [];
  const pin = (html: string, at: THREE.Vector3, cls = '') => {
    const el = document.createElement('div');
    el.className = `h2-pin ${cls}`;
    el.innerHTML = html;
    elPins.appendChild(el);
    const p = { el, at: at.clone() };
    pins.push(p);
    requestAnimationFrame(() => el.classList.add('is-in'));
    return p;
  };
  const unpin = (p: Pin | null) => { if (!p) return; p.el.remove(); pins.splice(pins.indexOf(p), 1); };

  // ---------------- the nuc: a little box of bees, by the gate ----------------
  const nuc = new THREE.Group();
  {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.72), new THREE.MeshStandardMaterial({ color: '#c99a62', roughness: 0.8 }));
    box.position.y = 0.21;
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.78), new THREE.MeshStandardMaterial({ color: '#8f6a44', roughness: 0.7 }));
    lid.position.y = 0.45;
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.02), new THREE.MeshBasicMaterial({ color: '#0c0703' }));
    door.position.set(0, 0.06, -0.37);
    nuc.add(box, lid, door);
    nuc.traverse((m: THREE.Object3D) => { m.castShadow = true; });
    nuc.position.set(1.1, 0, 25.6);
    nuc.rotation.y = 0.5;
    scene.add(nuc);
  }

  // ---------------- the spot marker, while you choose ----------------
  const marker = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.3, 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.85, depthWrite: false }));
  marker.position.y = 0.04;
  marker.visible = false;
  scene.add(marker);
  // the entrance's arrow, while you turn it
  const arrow = new THREE.Mesh(new THREE.ShapeGeometry((() => { const s = new THREE.Shape(); s.moveTo(-0.35, 0); s.lineTo(0.35, 0); s.lineTo(0.35, -0.9); s.lineTo(0.75, -0.9); s.lineTo(0, -1.7); s.lineTo(-0.75, -0.9); s.lineTo(-0.35, -0.9); s.closePath(); return s; })()).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.9, depthWrite: false }));
  arrow.visible = false;
  scene.add(arrow);
  // the dance, drawn on the comb: straight up (the sun), and the way the run points
  const danceMarks = new THREE.Group();
  const markMat = new THREE.MeshBasicMaterial({ color: '#fff4d8', transparent: true, opacity: 0, depthWrite: false });
  const upLine = new THREE.Mesh(new THREE.PlaneGeometry(0.008, 0.3).translate(0, 0.15, 0), markMat);
  const runLine = new THREE.Mesh(new THREE.PlaneGeometry(0.012, 0.3).translate(0, 0.15, 0), new THREE.MeshBasicMaterial({ color: '#ffb52e', transparent: true, opacity: 0, depthWrite: false }));
  // a faint ring round the dancer, so she stands out among the others
  const danceRing = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.058, 32), new THREE.MeshBasicMaterial({ color: '#ffb52e', transparent: true, opacity: 0, depthWrite: false }));
  hive.frame.add(danceRing);
  danceMarks.add(upLine, runLine);
  danceMarks.position.set(0, -0.12, 0.02);
  hive.frame.add(danceMarks);
  // the bearing on the meadow: from the hive toward the sun, and toward what the scout found
  const bearMat = new THREE.MeshBasicMaterial({ color: '#fff4d8', transparent: true, opacity: 0, depthWrite: false });
  const foundMat = new THREE.MeshBasicMaterial({ color: '#ffb52e', transparent: true, opacity: 0, depthWrite: false });
  const sunBear = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 1).translate(0, 0.5, 0).rotateX(-Math.PI / 2), bearMat);
  const foundBear = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 1).translate(0, 0.5, 0).rotateX(-Math.PI / 2), foundMat);
  sunBear.position.y = foundBear.position.y = 0.06;
  sunBear.renderOrder = foundBear.renderOrder = 10;
  scene.add(sunBear, foundBear);

  // ---------------- what you chose, and what came of it ----------------
  const spot = { x: 2, z: 12, sun: 0, shelter: 0, flowers: 0, ok: true };
  let face = Math.PI * 0.75; // south-east to start, which is the good answer; the player can choose worse
  let faceScore = 0, windOK = 0, sunOK = 0;
  const queenName = QUEENS[Math.floor(Math.random() * QUEENS.length)];
  let found: (typeof world.patches)[number] | null = null;
  let danceAngle = 0; // the run's angle from straight up, clockwise
  // the fight
  let guards = 10, hiveHp = 10, swarmN = 12, waspArc = 0.8;
  let s = 0, sTo = 0, camS = 0; // the guards' place round the arc, relative to the entrance
  const wasps: Wasp[] = [];
  let waves: { at: number; n: number }[] = [], fightT = 0, stung = 0, gotIn = 0, lastSting = 0;
  const keys = { l: false, r: false };

  const readSpot = (x: number, z: number) => {
    spot.x = x; spot.z = z;
    spot.ok = world.canStand(x, z);
    spot.sun = 1 - world.shadedAt(x, z);
    spot.shelter = world.shelterAt(x, z);
    spot.flowers = world.flowersAt(x, z);
  };
  const readFace = (f: number) => {
    const az = f - Math.PI / 2; // as atan2(z, x)
    windOK = THREE.MathUtils.clamp(1 - Math.cos(az - WIND_FROM), 0, 1); // 1 = at least side-on to the wind, 0 = straight into it
    sunOK = (1 + Math.cos(wrap(az - Math.atan2(world.sunDir.z, world.sunDir.x)))) / 2; // 1 = looking into the morning sun
    faceScore = windOK * 0.55 + sunOK * 0.45;
  };

  // ---------------- the beats ----------------
  let beat: Beat = 'arrive', beatT = 0;
  let tod = 0.12, todTo = 0.12, todRate = 0.4;
  let sunPin: Pin | null = null, runPin: Pin | null = null, foundPin: Pin | null = null;
  const go = (b: Beat) => { beat = b; beatT = 0; };

  // ---- arriving: a title card over the lane at dawn, then you walk in through the gate with the nuc ----
  const GATE_Z = 37, SET_Z = 27.4, START_Z = GATE_Z + 5.5, WALK_S = 5.5;
  let walk = -1; // seconds since you set off; -1 before
  let carried = true; // the nuc's in your hands
  const arrive = () => {
    go('arrive');
    world.open(2, 9, 31, true); // the south of the meadow: the gate, the clover, the copse's shade and the sheltered corner
    tod = todTo = 0.06; // first light
    // standing in the lane, looking north through the gap in the hedge
    Object.assign(cur, { x: 0, y: 1.55, z: START_Z, ld: Math.log(0.6), pitch: 0.04, yaw: 0, tilt: 0 });
    shot({ x: 0, y: 1.55, z: START_Z, dist: 0.6, pitch: 0.04, yaw: 0, rate: 8, tilt: 0 });
    quiet();
    elTitle.innerHTML = `
      <div class="h2-t-art" aria-hidden="true"><img src="/hive-app/card/keeper-carry.webp" alt="" width="800" height="1000"></div>
      <p class="h2-t-lab">&ldquo;Day one&rdquo;</p>
      <h1>Hold<br>the hive</h1>
      <ul class="h2-t-spec"><li><b>1</b> nuc</li><li><b>5</b> frames</li><li><b>1</b> queen</li></ul>
      <p class="h2-t-line">A new colony, home at first light.</p>
      <button type="button" class="h2-btn is-go is-ink" data-t-go>Carry them in</button>`;
    elTitle.hidden = false;
    requestAnimationFrame(() => elTitle.classList.add('is-in'));
    elTitle.querySelector('[data-t-go]')!.addEventListener('click', (e) => { e.stopPropagation(); sound.start(); setOff(); });
  };
  const setOff = () => {
    if (walk >= 0) return;
    elTitle.classList.remove('is-in');
    elTitle.classList.add('is-out');
    setTimeout(() => { elTitle.hidden = true; }, 700);
    walk = 0;
    todTo = 0.12; todRate = 0.25;
    if (o.reduceMotion) walk = WALK_S;
  };
  /** the nuc in your hands while you walk; set down on the grass when you stop */
  const carryNuc = (t: number) => {
    if (!carried) return;
    const fx = Math.sin(cur.yaw), fz = -Math.cos(cur.yaw);
    // a walk up the lane and through the gate, easing in and out, to just inside it
    const u = walk < 0 ? 0 : Math.min(1, walk / WALK_S), e = u * u * (3 - 2 * u);
    const stepping = walk >= 0 && u < 1;
    goal.z = START_Z + (SET_Z + 1.4 - START_Z) * e;
    goal.y = 1.55 + (stepping ? Math.abs(Math.sin(walk * 5.2)) * 0.035 : 0);
    const bob = stepping ? Math.sin(walk * 10.4) * 0.02 : 0;
    nuc.position.set(camera.position.x + fx * 1.25 + 0.1, camera.position.y - 1.02 + bob, camera.position.z + fz * 1.25);
    nuc.rotation.set(0, -cur.yaw + 0.08, Math.sin(t * 1.3) * 0.02);
    if (walk >= WALK_S && Math.abs(cur.z - (SET_Z + 1.4)) < 0.1) {
      carried = false;
      nuc.position.set(0.15, 0, SET_Z - 0.4);
      nuc.rotation.set(0, 0.35, 0);
      sound.thunk();
      buzz(20);
      // look down at them for a breath, then up and over the meadow
      shot({ y: 0.6, pitch: 0.55, dist: 1.4, z: SET_Z, rate: 2.2 });
      setTimeout(toPlace, o.reduceMotion ? 300 : 1300);
    }
  };

  // ---- choosing a spot: drag the hive; it rides above your thumb, and drops where you let go ----
  const PLACE_LIFT = 0.9, PLACE_SCALE = 2.4;
  let lifted = 0, liftTo = 0, hiveScale = 1, wasGood = false;
  const last = { x: 2, z: 12 };
  let marks: Pin[] = [];
  const buzz = (ms: number) => { try { navigator.vibrate?.(ms); } catch { /* not allowed */ } };
  const good = () => spot.ok && spot.sun > 0.6 && spot.shelter > 0.6 && spot.flowers > 0.6;
  const toPlace = () => {
    go('place');
    shot({ x: 4, y: 0, z: 9, dist: fit(46), pitch: 1.0, yaw: 0, rate: 1.0, tilt: 1 });
    readSpot(last.x, last.z);
    hive.place(last.x, last.z);
    hive.setFace(face);
    liftTo = 1;
    marker.visible = true;
    elRead.hidden = false;
    say('Pick a spot', 'Drag the hive somewhere sunny, sheltered and near flowers.');
    drawRead();
    // the three things to look for, named where they are
    marks = [
      pin('<b>Copse</b><span>shade till late morning</span>', new THREE.Vector3(24, 5, 2), 'is-mark'),
      pin('<b>Thick hedge</b><span>shelter from the wind</span>', new THREE.Vector3(-22, 3, 24), 'is-mark'),
      pin('<b>Clover</b><span>in flower now</span>', new THREE.Vector3(9, 1.2, 17), 'is-mark'),
    ];
  };
  const drawRead = () => {
    const row = (lab: string, v: number) => `<p><span>${lab}</span>${pips(v)}</p>`;
    elRead.innerHTML = spot.ok
      ? row('Morning sun', spot.sun) + row('Shelter', spot.shelter) + row('Flowers', spot.flowers)
      : '<p class="is-no">Too close to the hedge or the trees</p>';
  };
  /** let go: down it goes, if it can stand there */
  const drop = () => {
    if (beat !== 'place') return;
    if (!spot.ok) { readSpot(last.x, last.z); hive.place(last.x, last.z); drawRead(); return; }
    last.x = spot.x; last.z = spot.z;
    liftTo = 0;
    sound.thunk();
    buzz(30);
    setTimeout(() => { if (beat === 'place' && liftTo === 0) toFace(); }, o.reduceMotion ? 100 : 650);
  };
  const toFace = () => {
    if (!spot.ok) return;
    go('face');
    for (const m of marks) unpin(m);
    marks = [];
    marker.visible = false;
    elRead.hidden = false;
    readFace(face);
    wasGood = faceScore > 0.66;
    shot({ x: spot.x, y: 0.7, z: spot.z, dist: fit(8.5), pitch: 0.75, rate: 1.4, tilt: 0.75 });
    arrow.visible = true;
    say('Turn the entrance', 'Drag round the hive. The drifting seeds show the wind.', [{ label: 'Move it', fn: () => { arrow.visible = false; toPlace(); } }, { label: 'Set it down', fn: toQueen, primary: true }]);
    drawFaceRead();
  };
  const drawFaceRead = () => {
    elRead.innerHTML = `<p><span>Back to the wind</span>${pips(windOK)}</p><p><span>Morning sun on the door</span>${pips(sunOK)}</p><p class="h2-dir"><span>Facing</span><em>${compass(face)}</em></p>`;
  };
  const toQueen = () => {
    go('queen');
    sound.thunk();
    arrow.visible = false;
    elRead.hidden = true;
    nuc.visible = false;
    todTo = 0.18;
    hive.openLid();
    // the keeper stands behind the hive, out of the bees' way, and looks down in
    shot({ x: spot.x, y: HIVE_TOP, z: spot.z, dist: 2.1, pitch: 1.05, yaw: face, rate: 1.3, tilt: 0.3 });
    say('The queen', 'The frames are in. Pull the cork to let her out.', [{ label: 'Pull the cork', fn: pullCork, primary: true }]);
  };
  let queenWalk = -1;
  const pullCork = () => {
    if (queenWalk >= 0) return;
    sound.pop();
    hive.pullCork();
    queenWalk = 0;
    quiet();
  };
  const showQueen = () => {
    go('card');
    const img = queenStill('#3a2c1e', '#f4f1ea');
    elQueen.innerHTML = `
      <i class="h2-q-hole" aria-hidden="true"></i>
      <p class="h2-q-eye">Specimen n&deg; 1 &middot; generation 1</p>
      <div class="h2-q-face">${img ? `<img src="${img}" alt="" width="256" height="256">` : ''}<span class="h2-q-dot" aria-hidden="true"></span></div>
      <h2>Queen ${queenName}</h2>
      <p class="h2-q-sp">British black bee &middot; <i>Apis mellifera mellifera</i></p>
      <dl class="h2-q-facts">
        <div><dt>&ldquo;White dot&rdquo;</dt><dd>Painted on so you can find her among thousands. White marks the first of her line.</dd></div>
        <div><dt>&ldquo;Lays&rdquo;</dt><dd>Up to 1,500 eggs a day in high summer.</dd></div>
      </dl>
      <p class="h2-q-note">A real queen gets a few days to settle before anyone looks in. Here it's a few seconds.</p>
      <button type="button" class="h2-btn is-go is-ink" data-q-go>Close the hive</button>`;
    elQueen.hidden = false;
    requestAnimationFrame(() => elQueen.classList.add('is-in'));
    sound.chime();
    elQueen.querySelector('[data-q-go]')!.addEventListener('click', (e) => { e.stopPropagation(); elQueen.classList.remove('is-in'); setTimeout(() => { elQueen.hidden = true; }, 400); toDance(); });
  };
  const toDance = () => {
    go('dance');
    hive.openLid(false);
    todTo = 0.26;
    // the nearest patch nobody's found yet
    found = world.patches.filter((p) => !p.found).sort((a, b) => Math.hypot(a.x - spot.x, a.z - spot.z) - Math.hypot(b.x - spot.x, b.z - spot.z))[0] ?? world.patches[1];
    const sunAz = Math.atan2(world.sunDir.z, world.sunDir.x), patchAz = Math.atan2(found.z - spot.z, found.x - spot.x);
    danceAngle = wrap(patchAz - sunAz); // positive: to the right of the sun, as you face it
    runLine.rotation.z = -danceAngle;
    shot({ x: spot.x, y: 1.5, z: spot.z, dist: fit(4), pitch: 0.5, yaw: face, rate: 1.2, tilt: 0.5 });
    say('Later that morning', 'A scout\'s back with news.');
    setTimeout(() => {
      if (beat !== 'dance') return;
      hive.openLid();
      hive.liftFrame();
      const c = hive.combView(new THREE.Vector3());
      shot({ x: c.x, y: c.y + 0.95, z: c.z, dist: 1.75, pitch: 0.1, yaw: face, rate: 1.4, tilt: 0.2 });
      setTimeout(() => {
        if (beat !== 'dance') return;
        markMat.opacity = 0.9;
        (runLine.material as THREE.MeshBasicMaterial).opacity = 0.95;
        const deg = Math.round(Math.abs(danceAngle) * 180 / Math.PI);
        const side = danceAngle >= 0 ? 'right' : 'left';
        sunPin = pin('<b>Straight up</b> is the sun', hive.frame.localToWorld(new THREE.Vector3(0, 0.22, 0.02)), 'is-sun');
        runPin = pin(`<b>${deg}&deg; ${side}</b> of it`, hive.frame.localToWorld(new THREE.Vector3(Math.sin(danceAngle) * 0.34, -0.12 + Math.cos(danceAngle) * 0.34, 0.02)), 'is-run');
        say('The waggle dance', 'Her run\'s angle from straight up is the flowers\' angle from the sun.', [{ label: 'Follow her', fn: toReveal, primary: true }]);
      }, o.reduceMotion ? 300 : 2600);
    }, o.reduceMotion ? 200 : 1800);
  };
  const toReveal = () => {
    if (!found) return;
    go('reveal');
    unpin(sunPin); unpin(runPin); sunPin = runPin = null;
    markMat.opacity = 0;
    (runLine.material as THREE.MeshBasicMaterial).opacity = 0;
    (danceRing.material as THREE.MeshBasicMaterial).opacity = 0;
    hive.liftFrame(false);
    setTimeout(() => hive.openLid(false), 700);
    const mx = (spot.x + found.x) / 2, mz = (spot.z + found.z) / 2;
    const span = Math.hypot(found.x - spot.x, found.z - spot.z);
    shot({ x: mx, y: 0, z: mz, dist: fit(Math.max(36, span * 1.7)), pitch: 1.0, yaw: 0, rate: 0.9, tilt: 1 });
    // the two bearings, drawn out from the hive across the grass
    const sunAz = Math.atan2(world.sunDir.z, world.sunDir.x), patchAz = Math.atan2(found.z - spot.z, found.x - spot.x);
    for (const [m, az, len] of [[sunBear, sunAz, 9], [foundBear, patchAz, span]] as const) {
      m.position.set(spot.x, 0.06, spot.z);
      m.rotation.y = -az - Math.PI / 2;
      m.scale.set(1, 1, 0.001);
      m.userData.len = len;
    }
    say('', '', []);
    quiet();
    setTimeout(() => {
      if (beat !== 'reveal' || !found) return;
      world.open(found.x, found.z, found.r + 7);
      // and the way there, a few steps at a time
      for (let k = 1; k <= 2; k++) world.open(spot.x + (found.x - spot.x) * (k / 3), spot.z + (found.z - spot.z) * (k / 3), 9);
      foundPin = pin(`<b>${found.name}</b><i>${found.latin}</i>`, new THREE.Vector3(found.x, 2.5, found.z), 'is-patch');
      sunPin = pin('<b>Sun</b>', new THREE.Vector3(spot.x + Math.cos(sunAz) * 9, 0.3, spot.z + Math.sin(sunAz) * 9), 'is-sun');
      sound.chime();
      say('Found', `${found.name}, ${Math.round(span * 12)} metres off, just where she said.`, [{ label: 'Let the day run', fn: toDay, primary: true }]);
    }, o.reduceMotion ? 300 : 2400);
  };
  const toDay = () => {
    go('day');
    unpin(foundPin); unpin(sunPin); foundPin = sunPin = null;
    bearMat.opacity = foundMat.opacity = 0;
    todTo = 0.72; todRate = 0.09;
    shot({ x: spot.x * 0.6, y: 0, z: spot.z * 0.6 - 4, dist: fit(48), pitch: 0.95, yaw: 0.15, rate: 0.5, tilt: 1 });
    say('Midday', 'The foragers are out on the clover and the new patch.');
  };
  const toReady = () => {
    go('ready');
    // what the spot and the facing are worth now
    guards = 8 + Math.round(spot.sun * 2) + Math.round(faceScore * 2);
    hiveHp = guards;
    swarmN = 10 + Math.round(spot.flowers * 3) + Math.round(spot.sun);
    waspArc = 0.87 - spot.shelter * 0.3;
    s = sTo = camS = 0;
    fightShot();
    const touch = matchMedia('(pointer: coarse)').matches;
    say('Afternoon', `Wasps. Keep the guards between them and the door: ${touch ? 'drag left and right' : 'move the mouse, or use A and D'}.`, [{ label: 'Guard the door', fn: toFight, primary: true }]);
  };
  const fightShot = () => {
    const E = hive.front(0, 0.5);
    const a = face + camS;
    shot({ x: E.x + Math.sin(a) * 3, y: 0.5, z: E.z - Math.cos(a) * 3, dist: fit(8), pitch: 0.5, yaw: a, rate: 3, tilt: 0.8 });
  };
  const toFight = () => {
    go('fight');
    quiet();
    fightT = 0; stung = 0; gotIn = 0;
    waves = [{ at: 1, n: 3 }, { at: 9, n: 4 }, { at: 18, n: 5 }];
    elFoes.hidden = false;
    drawFoes();
  };
  const drawFoes = () => {
    const total = waves.reduce((a, w) => a + w.n, 0) + wasps.filter((w) => !w.inside && w.dead <= 0).length + stung + gotIn;
    const html: string[] = [];
    for (let i = 0; i < total; i++) html.push(`<i class="${i < stung ? 'is-down' : i < stung + gotIn ? 'is-in' : ''}"></i>`);
    elFoes.innerHTML = `<span>Wasps</span>${html.join('')}`;
  };
  const toDusk = () => {
    go('dusk');
    elFoes.hidden = true;
    todTo = 0.97; todRate = 0.12;
    shot({ x: spot.x, y: 0.5, z: spot.z + 2, dist: fit(30), pitch: 0.85, yaw: 0, rate: 0.6, tilt: 1 });
    setTimeout(() => { if (beat === 'dusk') toEnd(); }, o.reduceMotion ? 300 : 2600);
  };
  const toEnd = () => {
    go('end');
    sound.chime();
    const held = hiveHp > 0, close = held && gotIn >= guards / 2;
    const why = [
      [spot.sun > 0.6, spot.sun > 0.6 ? 'Morning sun got the foragers out early' : 'Shade kept the foragers in till late'],
      [spot.shelter > 0.5, spot.shelter > 0.5 ? 'Out of the wind, it kept warm' : 'In the wind, bees stayed in to keep warm'],
      [faceScore > 0.6, `The door faced ${compass(face)}${faceScore > 0.6 ? ', which suited it' : ', into wind or shade'}`],
    ] as const;
    elEnd.innerHTML = `
      <div class="h2-e-top"><span>&ldquo;Day one&rdquo;</span><span>Queen ${queenName}</span></div>
      <h2>${held ? (close ? 'Held, just' : 'Held') : 'They got in'}</h2>
      <div class="h2-e-nums"><p><b>${stung}</b><span>&ldquo;Stung&rdquo;</span></p><p><b>${gotIn}</b><span>&ldquo;Got in&rdquo;</span></p></div>
      <ul class="h2-e-why">${why.map(([ok, l]) => `<li class="${ok ? 'is-ok' : ''}">${l}</li>`).join('')}</ul>
      <p class="h2-e-next">In the full game tomorrow starts here: one visit a day, and the meadow opens up as the scouts find more.</p>
      <div class="h2-acts"><button type="button" class="h2-btn is-go is-ink" data-again>Play it again</button><a class="h2-btn is-line" href="/hive/">Back to Hold the hive</a></div>`;
    elEnd.hidden = false;
    requestAnimationFrame(() => elEnd.classList.add('is-in'));
    elEnd.querySelector('[data-again]')!.addEventListener('click', () => location.reload());
  };

  // ---------------- input ----------------
  // on a touch screen the hive rides this far above the finger, so you can see it and the readings
  const THUMB = 84;
  let drag: { id: number; x: number; y: number; moved: number; touch: boolean } | null = null;
  o.root.addEventListener('pointerdown', (e) => {
    if ((e.target as HTMLElement).closest('button, a, .h2-queen, .h2-end, .h2-title')) return;
    sound.start();
    const touch = e.pointerType !== 'mouse';
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, touch };
    if (beat === 'place') elCap.classList.add('is-slim');
    if (beat === 'arrive' && walk < 0) setOff();
    if (beat === 'place') { liftTo = 1; aimAt(e.clientX, e.clientY - (touch ? THUMB : 0)); }
    if (beat === 'face') aimAt(e.clientX, e.clientY);
    if (beat === 'queen' && queenWalk < 0) pullCork(); // the cage, or anywhere near it
  });
  o.root.addEventListener('pointermove', (e) => {
    if (drag && e.pointerId === drag.id) {
      const dx = e.clientX - drag.x;
      drag.moved += Math.abs(dx);
      drag.x = e.clientX;
      drag.y = e.clientY;
      if (beat === 'fight' && drag.touch) sTo = THREE.MathUtils.clamp(sTo + (dx / viewW) * 3.2, -REACH, REACH);
      if (beat === 'place') aimAt(e.clientX, e.clientY - (drag.touch ? THUMB : 0));
      if (beat === 'face') aimAt(e.clientX, e.clientY);
      return;
    }
    if (e.pointerType === 'mouse') {
      // a mouse can hover: the hive follows it, and a click puts it down
      if (beat === 'place' && liftTo === 1) aimAt(e.clientX, e.clientY);
      if (beat === 'fight') {
        const r = o.root.getBoundingClientRect();
        sTo = THREE.MathUtils.clamp((((e.clientX - r.left) / r.width) * 2 - 1) * 1.7, -REACH, REACH);
      }
    }
  });
  const endDrag = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    drag = null;
    elCap.classList.remove('is-slim');
    if (beat === 'place' && e.type === 'pointerup') drop();
  };
  o.root.addEventListener('pointerup', endDrag);
  o.root.addEventListener('pointercancel', endDrag);
  /** while you drag the hive near an edge of the open view (the caption's top counts as the bottom edge), the view slides that way */
  const EDGE = 70;
  const edgePan = (dt: number) => {
    if (!drag) return;
    const r = o.root.getBoundingClientRect();
    const x = drag.x - r.left, y = drag.y - r.top;
    const bottom = viewH - elCap.offsetHeight - 24;
    const push = (d: number) => THREE.MathUtils.clamp(1 - d / EDGE, 0, 1) ** 2;
    const px = push(x) * -1 + push(viewW - x), pz = push(y - 90) * -1 + (y > bottom - EDGE ? Math.min(1, (y - (bottom - EDGE)) / EDGE) : 0);
    if (!px && !pz) return;
    // the view looks north here, so across the screen is x and down it is z
    const sp = 14 * dt;
    let gx = goal.x + px * sp, gz = goal.z + pz * sp;
    const d = Math.hypot(gx, gz), max = FIELD_R - 8;
    if (d > max) { gx *= max / d; gz *= max / d; }
    goal.x = gx; goal.z = gz;
    // the ground slides under the finger, so the hive follows it
    aimAt(drag.x, drag.y - (drag.touch ? THUMB : 0));
  };
  const aimAt = (cx: number, cy: number) => {
    const p = groundAt(cx, cy);
    if (!p) return;
    if (beat === 'place') {
      readSpot(p.x, p.z);
      hive.place(p.x, p.z);
      drawRead();
      const g = good();
      if (g && !wasGood) { buzz(12); sound.tick(); }
      wasGood = g;
    } else if (beat === 'face') {
      const dx = p.x - spot.x, dz = p.z - spot.z;
      if (Math.hypot(dx, dz) < 0.4) return;
      face = Math.atan2(dx, -dz);
      hive.setFace(face);
      readFace(face);
      drawFaceRead();
      const g = faceScore > 0.66;
      if (g && !wasGood) { buzz(12); sound.tick(); }
      wasGood = g;
    }
  };
  const key = (down: boolean) => (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (k === 'a' || k === 'arrowleft') keys.l = down;
    else if (k === 'd' || k === 'arrowright') keys.r = down;
    else if (down && (k === 'enter' || k === ' ')) { const b = hud.querySelector<HTMLButtonElement>('.h2-title:not([hidden]) .is-go, .h2-queen:not([hidden]) .is-go, .h2-end:not([hidden]) .is-go') ?? elActs.querySelector<HTMLButtonElement>('.is-go'); if (b && !b.disabled) { e.preventDefault(); b.click(); } }
    if (down) sound.start();
  };
  window.addEventListener('keydown', key(true));
  window.addEventListener('keyup', key(false));

  // ---------------- the bees ----------------
  // each kind of bee has a little state of its own, and they're all drawn
  // into the same instanced set every frame
  const crawl = Array.from({ length: 34 }, () => ({ x: rand(-0.5, 0.5), y: rand(-0.3, 0.3), h: rand(0, 6.3), t: rand(0, 5) }));
  const topBees = Array.from({ length: 18 }, () => ({ x: rand(-0.42, 0.42), z: rand(-0.4, 0.4), h: rand(0, 6.3), t: rand(0, 5) }));
  const air = Array.from({ length: 40 }, (_, i) => ({ ph: Math.random(), sp: rand(0.07, 0.12), side: (i % 2 ? 1 : -1) * rand(0.5, 2.5), toFound: i % 3 === 0, y: rand(1.2, 3) }));
  const swarm = Array.from({ length: 16 }, () => ({ ox: rand(-0.8, 0.8), oz: rand(-0.6, 0.6), oy: rand(-0.25, 0.35), ph: rand(0, 6.3) }));
  const flatQ = new THREE.Quaternion(), basis = new THREE.Matrix4(), frameQ = new THREE.Quaternion(), frameP = new THREE.Vector3();
  let nb = 0;
  /** a bee lying on the lifted frame's face: (x, y) on the comb, heading h (0 = up) */
  const onComb = (x: number, y: number, h: number, scale: number, flap: number) => {
    const X = v3.set(Math.sin(h), Math.cos(h), 0), Y = v3b.set(0, 0, 1);
    const Z = new THREE.Vector3().crossVectors(X, Y);
    basis.makeBasis(X, Y, Z);
    flatQ.setFromRotationMatrix(basis).premultiply(frameQ);
    const p = hive.frame.localToWorld(s3.set(x, y, 0.03));
    m4.compose(p, flatQ, new THREE.Vector3().setScalar(scale));
    ins.putMatrix(ins.bees, nb++, m4, flap);
  };
  const putBee = (x: number, y: number, z: number, scale: number, yaw: number, flap: number, bank = 0, pitch = 0) => { ins.put(ins.bees, nb++, x, y, z, scale, yaw, bank, flap, pitch); };

  const drawBees = (t: number, dt: number) => {
    nb = 0;
    // round the nuc, at the start
    // a few out of the nuc's door, keeping up with you as you carry it
    if (carried && walk >= 0) for (let i = 0; i < 5; i++) {
      const a = t * (1.6 + i * 0.3) + i * 1.3;
      putBee(nuc.position.x + Math.cos(a) * 0.35, nuc.position.y + 0.62 + Math.sin(t * 3 + i) * 0.08, nuc.position.z + Math.sin(a) * 0.2 - 0.1, 0.05, ins.yawOf(-Math.sin(a), Math.cos(a)), Math.sin(t * 50 + i));
    }
    if (nuc.visible && !carried) for (let i = 0; i < 6; i++) {
      const a = t * (0.9 + i * 0.13) + i * 1.7, r = 0.5 + (i % 3) * 0.25;
      putBee(nuc.position.x + Math.cos(a) * r, 0.5 + Math.sin(t * 2 + i) * 0.15, nuc.position.z + Math.sin(a) * r, 0.16, ins.yawOf(-Math.sin(a), Math.cos(a)), Math.sin(t * 50 + i));
    }
    if (!hive.root.visible) return ins.commit(ins.bees, nb);
    const base = hive.root.position;
    // on the top bars, with the lid off
    if (beat === 'queen' || beat === 'card' || (beat === 'dance' && hive.frame.visible)) {
      for (const b of topBees) {
        b.t -= dt;
        if (b.t < 0) { b.h += rand(-1.2, 1.2); b.t = rand(0.3, 1.2); }
        b.x = THREE.MathUtils.clamp(b.x + Math.sin(b.h) * dt * 0.05, -0.44, 0.44);
        b.z = THREE.MathUtils.clamp(b.z - Math.cos(b.h) * dt * 0.05, -0.44, 0.44);
        const p = hive.toWorld(v3.set(b.x, HIVE_TOP + 0.012, b.z));
        putBee(p.x, p.y, p.z, 0.075, b.h - face, -0.7, 0, 0);
      }
    }
    // on the comb, with the frame up, and the dancer among them
    if (hive.frame.visible) {
      hive.frame.updateWorldMatrix(true, false);
      hive.frame.matrixWorld.decompose(frameP, frameQ, s3);
      for (const b of crawl) {
        b.t -= dt;
        if (b.t < 0) { b.h += rand(-1.4, 1.4); b.t = rand(0.3, 1.4); }
        b.x += Math.sin(b.h) * dt * 0.04; b.y += Math.cos(b.h) * dt * 0.04;
        if (Math.abs(b.x) > 0.56) { b.x = Math.sign(b.x) * 0.56; b.h = -b.h; }
        if (Math.abs(b.y) > 0.31) { b.y = Math.sign(b.y) * 0.31; b.h = Math.PI - b.h; }
        onComb(b.x, b.y, b.h, 0.06, -0.7);
      }
      if (beat === 'dance') {
        // the waggle run, then a loop back round, alternating sides; followers trail her
        const P = 2.4, k = (t % P) / P, lap = Math.floor(t / P) % 2 ? 1 : -1;
        const L = 0.24, dx = Math.sin(danceAngle), dy = Math.cos(danceAngle);
        const ox = -dx * L * 0.5, oy = -0.12 - dy * L * 0.5;
        let x: number, y: number, h: number, wig = 0;
        if (k < 0.45) {
          const u = k / 0.45;
          x = ox + dx * L * u; y = oy + dy * L * u; h = danceAngle;
          wig = Math.sin(t * 2 * Math.PI * 13) * 0.4; // about thirteen waggles a second
          x += Math.cos(danceAngle) * wig * 0.012; y -= Math.sin(danceAngle) * wig * 0.012;
        } else {
          const u = (k - 0.45) / 0.55, a = Math.PI * u;
          // a half circle from the end of the run back to its start, on one side
          const cx = ox + dx * L * 0.5, cy = oy + dy * L * 0.5, px = Math.cos(danceAngle) * lap, py = -Math.sin(danceAngle) * lap;
          x = cx + dx * L * 0.5 * Math.cos(a) + px * L * 0.5 * Math.sin(a);
          y = cy + dy * L * 0.5 * Math.cos(a) + py * L * 0.5 * Math.sin(a);
          const tx = -dx * Math.sin(a) + px * Math.cos(a), ty = -dy * Math.sin(a) + py * Math.cos(a);
          h = Math.atan2(tx, ty);
        }
        onComb(x, y, h + wig, 0.07, Math.sin(t * 90) * 0.5);
        danceRing.position.set(x, y, 0.028);
        (danceRing.material as THREE.MeshBasicMaterial).opacity = markMat.opacity * 0.8;
        for (let f = 0; f < 4; f++) {
          const a = (f / 4) * Math.PI * 2 + t * 0.3;
          onComb(x - dx * 0.05 + Math.cos(a) * 0.07, y - dy * 0.05 + Math.sin(a) * 0.07, h + Math.PI * 0.5 * (f % 2 ? 1 : -1) * 0.5, 0.058, -0.7);
        }
      }
    }
    // the guards at the door, hovering in a cloud over the landing board, one for each point
    // the hive can take: as wasps get in, the cloud thins. It reads above the roof from behind
    const shownGuards = beat === 'fight' || beat === 'dusk' || beat === 'ready' ? hiveHp : 0;
    for (let i = 0; i < shownGuards; i++) {
      const a = i * 2.39996 + t * (0.5 + (i % 3) * 0.15), r = 0.25 + (i % 4) * 0.12;
      const p = hive.toWorld(v3.set(Math.cos(a) * r * 1.3, HIVE_TOP + 0.25 + (i % 5) * 0.09 + Math.sin(t * 2 + i) * 0.05, -0.75 + Math.sin(a) * r * 0.6));
      putBee(p.x, p.y, p.z, 0.2, face + Math.PI + Math.sin(a) * 0.8, 0, Math.sin(t * 50 + i * 3));
    }
    // foragers coming and going over the meadow
    if (beat === 'day' || beat === 'reveal' || beat === 'ready' || beat === 'dusk') {
      const clover = world.patches[0];
      const n = beat === 'day' ? air.length : 12;
      for (let i = 0; i < n; i++) {
        const b = air[i];
        b.ph = (b.ph + dt * b.sp) % 1;
        const to = b.toFound && found ? found : clover;
        const out = b.ph < 0.5, u = out ? b.ph * 2 : (1 - b.ph) * 2;
        const dx = to.x - base.x, dz = to.z - base.z, len = Math.hypot(dx, dz) || 1;
        const nx = -dz / len, nz = dx / len, bow = Math.sin(u * Math.PI) * b.side;
        const x = base.x + dx * u + nx * bow, z = base.z + dz * u + nz * bow, y = 0.7 + Math.sin(u * Math.PI) * b.y;
        putBee(x, y, z, 0.4, ins.yawOf(dx * (out ? 1 : -1), dz * (out ? 1 : -1)), Math.sin(t * 50 + i));
      }
    }
    // the guards out on the arc, in the fight
    if (beat === 'fight' || beat === 'ready') {
      const E = hive.front(0, 0);
      const a = face + s, cx = E.x + Math.sin(a) * ARC, cz = E.z - Math.cos(a) * ARC;
      for (let i = 0; i < swarmN; i++) {
        const b = swarm[i % swarm.length];
        const ox = Math.cos(a) * b.ox + Math.sin(a) * b.oz * 0.5, oz = Math.sin(a) * b.ox - Math.cos(a) * b.oz * 0.5;
        const wob = Math.sin(t * 3 + b.ph);
        putBee(cx + ox + Math.sin(t * 2.1 + b.ph) * 0.15, 0.75 + b.oy + wob * 0.08, cz + oz + Math.cos(t * 1.7 + b.ph) * 0.15, 0.55, face + s, wob * 0.1, Math.sin(t * 50 + b.ph * 7));
      }
    }
    ins.commit(ins.bees, nb);
  };

  // ---------------- wasps ----------------
  const spawnWasp = () => {
    const E = hive.front(0, 0);
    const a = face + rand(-waspArc, waspArc), d = rand(20, 24);
    wasps.push({ x: E.x + Math.sin(a) * d, y: rand(0.9, 1.6), z: E.z - Math.cos(a) * d, hp: 2.2, v: rand(2.3, 2.9), ph: rand(0, 6.3), dead: 0, inside: false });
  };
  const fight = (dt: number, t: number) => {
    fightT += dt;
    while (waves.length && fightT >= waves[0].at) { const w = waves.shift()!; for (let i = 0; i < w.n; i++) spawnWasp(); drawFoes(); }
    // the guards follow the keys, or the mouse, or the drag
    if (keys.l) sTo -= 2.4 * dt;
    if (keys.r) sTo += 2.4 * dt;
    sTo = THREE.MathUtils.clamp(sTo, -REACH, REACH);
    s += (sTo - s) * (1 - Math.pow(0.0008, dt));
    camS += (s * (o.reduceMotion ? 0 : CAM_TURN) - camS) * (1 - Math.pow(0.08, dt));
    fightShot();
    const E = hive.front(0, 0.6);
    const a = face + s, cx = E.x + Math.sin(a) * ARC, cz = E.z - Math.cos(a) * ARC;
    const dps = 1.7 + swarmN * 0.08;
    let nearest = Infinity, nearPan = 0, upset = 0;
    for (const w of wasps) {
      if (w.inside) continue;
      if (w.dead > 0) { w.dead += dt; w.y = Math.max(0.05, w.y - dt * 2.5); continue; }
      const dx = E.x - w.x, dz = E.z - w.z, d = Math.hypot(dx, dz);
      const engaged = Math.hypot(cx - w.x, cz - w.z) < 1.5;
      const sp = w.v * (engaged ? 0.3 : 1) * Math.min(1, 0.4 + d / 6);
      // weave in, slowing near the door
      w.ph += dt * 3;
      const nx = -dz / (d || 1), nz = dx / (d || 1), weave = Math.sin(w.ph) * 0.8;
      w.x += (dx / (d || 1) * sp + nx * weave) * dt;
      w.z += (dz / (d || 1) * sp + nz * weave) * dt;
      w.y += (0.6 + Math.sin(w.ph * 0.7) * 0.2 - w.y) * dt;
      if (engaged) {
        w.hp -= dps * dt;
        if (t - lastSting > 0.09) { sound.sting(); lastSting = t; }
        if (w.hp <= 0) { w.dead = 0.001; stung++; sound.down(); drawFoes(); }
      }
      if (d < 0.5 && w.dead <= 0) {
        w.inside = true; gotIn++; hiveHp = Math.max(0, hiveHp - 1);
        sound.inside(); drawFoes();
      }
      upset = Math.max(upset, 1 - THREE.MathUtils.smoothstep(d, 2, 14));
      const camD = camera.position.distanceTo(v3.set(w.x, w.y, w.z));
      if (camD < nearest) { nearest = camD; const sp2 = toScreen(v3); nearPan = (sp2.x / viewW) * 2 - 1; }
    }
    sound.setDrone(nearest < Infinity ? 1 - THREE.MathUtils.smoothstep(nearest, 3, 22) : 0, nearPan);
    sound.setHum(1, Math.max(upset, gotIn / Math.max(1, guards)));
    if (!waves.length && wasps.every((w) => w.inside || w.dead > 0.8)) { sound.setDrone(0, 0); toDusk(); }
  };
  const drawWasps = (t: number) => {
    let n = 0;
    for (const w of wasps) {
      if (w.inside || w.dead > 2) continue;
      const E = hive.front(0, 0);
      const yaw = w.dead > 0 ? w.ph : ins.yawOf(E.x - w.x, E.z - w.z);
      ins.put(ins.wasps, n++, w.x, w.y, w.z, 0.85, yaw, w.dead > 0 ? 1.2 : Math.sin(w.ph) * 0.25, w.dead > 0 ? -0.6 : Math.sin(t * 60 + w.ph), -0.15);
    }
    ins.commit(ins.wasps, n);
  };

  // ---------------- the loop ----------------
  const update = (dt: number, t: number) => {
    beatT += dt;
    tod += (todTo - tod) * Math.min(1, dt * (o.reduceMotion ? 5 : todRate * 4));
    if (Math.abs(todTo - tod) < 0.002) tod = todTo;
    world.setTime(tod);
    world.update(dt);
    hive.update(dt, t);
    // the queen walks out of the cage and down between the frames
    if (queenWalk >= 0) {
      queenWalk += dt;
      const qb = hive.queen.bee;
      const u = Math.min(1, queenWalk / 1.6);
      qb.position.set(-0.02 + u * 0.34, 0.012 - Math.max(0, queenWalk - 1.6) * 0.08, 0);
      qb.rotation.z = Math.sin(queenWalk * 9) * 0.06;
      if (queenWalk > 2.6) qb.visible = false;
      if (queenWalk > 2.4 && beat === 'queen') showQueen();
    }
    if (beat === 'arrive') { if (walk >= 0) walk += dt; carryNuc(t); }
    // the hive while you place it: bigger than life so it reads from up here, lifted while it's in your hand
    const k = 1 - Math.exp(-dt * 10);
    lifted += (liftTo - lifted) * k;
    hiveScale += ((beat === 'place' ? PLACE_SCALE : 1) - hiveScale) * (1 - Math.exp(-dt * 3));
    hive.root.scale.setScalar(hiveScale);
    hive.root.position.y = lifted * PLACE_LIFT * hiveScale + (lifted > 0.5 ? Math.sin(t * 3) * 0.08 : 0);
    if (beat === 'place') {
      marker.position.set(spot.x, 0.05, spot.z);
      marker.scale.setScalar(hiveScale * (spot.ok && good() ? 1.15 : 1));
      (marker.material as THREE.MeshBasicMaterial).color.set(spot.ok ? (good() ? '#ffd27a' : '#f2efe8') : '#e2463a');
      (marker.material as THREE.MeshBasicMaterial).opacity = 0.55 + lifted * 0.35;
      marker.rotation.y = t * 0.3;
    }
    if (beat === 'face') {
      arrow.position.copy(hive.front(0.25, 0.45));
      arrow.rotation.y = Math.PI - face; // the shape's tip is its +z
      (arrow.material as THREE.MeshBasicMaterial).opacity = 0.65 + Math.sin(t * 4) * 0.25;
    }
    if (beat === 'reveal') {
      // the two bearings grow out from the hive
      const g = Math.min(1, beatT / 1.6);
      bearMat.opacity = foundMat.opacity = Math.min(0.9, beatT * 1.5);
      sunBear.scale.z = Math.max(0.001, g * (sunBear.userData.len as number));
      foundBear.scale.z = Math.max(0.001, Math.min(1, Math.max(0, beatT - 0.5) / 1.6) * (foundBear.userData.len as number));
    }
    if (beat === 'day' && tod > 0.7) toReady();
    if (beat === 'fight') fight(dt, t);
    else {
      const d = camera.position.distanceTo(hive.root.visible ? hive.root.position : nuc.position);
      sound.setHum(1 - THREE.MathUtils.smoothstep(d, 2, 40), 0);
    }
    if (beat === 'place' && drag) edgePan(dt);
    moveCamera(dt);
    world.setFocus(cur.x, cur.z);
    drawBees(t, dt);
    drawWasps(t);
    for (const p of pins) {
      const sp = toScreen(p.at);
      // the landmark names stay on screen, at the edge nearest the thing, clear of the caption
      const mark = p.el.classList.contains('is-mark');
      if (mark) { const hw = p.el.offsetWidth / 2 + 8; sp.x = THREE.MathUtils.clamp(sp.x, hw, viewW - hw); sp.y = THREE.MathUtils.clamp(sp.y, 110, viewH - elCap.offsetHeight - 40); }
      p.el.style.transform = `translate(${sp.x.toFixed(0)}px, ${sp.y.toFixed(0)}px)`;
      p.el.style.visibility = sp.on || mark ? 'visible' : 'hidden';
    }
  };

  const resize = (w: number, h: number) => {
    viewW = w; viewH = h; aspect = w / h;
    camera.aspect = aspect;
    camera.fov = aspect < 0.8 ? 58 : 45;
    camera.updateProjectionMatrix();
  };
  /** the tilt-shift's sharp band (0 bottom, 1 top) and how strong the blur is */
  const tilt = () => {
    const p = v3.set(cur.x, cur.y, cur.z).project(camera);
    return { focus: THREE.MathUtils.clamp(p.y * 0.5 + 0.5, 0.15, 0.85), amount: cur.tilt };
  };

  placeCamera();
  arrive();
  // for testing: ?at=queen, dance, day or fight jumps there with the default choices
  const at = new URLSearchParams(location.search).get('at');
  if (at) {
    (window as unknown as { __h2: unknown }).__h2 = { wasps, get s() { return s; }, get hp() { return hiveHp; }, get beat() { return beat; }, get E() { return hive.front(0, 0.6); }, get face() { return face; } };
    elTitle.hidden = true; carried = false; nuc.position.set(0.15, 0, SET_Z - 0.4); tod = todTo = 0.12;
    toPlace();
    if (at !== 'place') toFace();
    if (at !== 'face' && at !== 'place') {
      toQueen();
      if (at !== 'queen') {
        hive.queen.bee.visible = false;
        toDance();
        if (at === 'day' || at === 'fight') {
          const f = found as (typeof world.patches)[number] | null; // toDance set it
          if (f) world.open(f.x, f.z, f.r + 7);
          if (at === 'day') toDay(); else { tod = todTo = 0.72; toReady(); }
        }
      }
    }
  }
  return { scene, camera, update, resize, tilt };
}
