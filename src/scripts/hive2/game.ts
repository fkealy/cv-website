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
import { createHive, HIVE_TOP, ENTRANCE_Y } from './hive';
import { createInsects } from './insects';
import { createSound } from './sound';
import { createParishData, M_PER_U, DATE, type Forage, type Route } from './parish-data';
import { createParishMap } from './parish-map';
import { createFight, LANE, CLOUD_V, KB, widthAt, type Fight, type FightEvent } from './fight';
import { queenStill } from '../hive-queen-still';

type Opts = { root: HTMLElement; env: THREE.Texture; reduceMotion: boolean };
type Beat = 'arrive' | 'place' | 'face' | 'queen' | 'card' | 'dance' | 'reveal' | 'day' | 'ready' | 'fight' | 'dusk' | 'end';
type Act = { label: string; fn: () => void; primary?: boolean };

const QUEENS = ['Agnes', 'Maud', 'Edith', 'Hilda', 'Ivy', 'Mabel', 'Winifred', 'Elsie', 'Ada', 'Nell'];
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
/** a facing (0 north, π/2 east) as a compass word */
const compass = (f: number) => COMPASS[((Math.round(f / (Math.PI / 4)) % 8) + 8) % 8];

export function createHive2(o: Opts) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.05, 3000);
  const world = createWorld(scene, o.env);
  // the parish past the hedge: the land as data, drawn as the printed map you rise into
  const parishData = createParishData();
  const parish = createParishMap(scene, parishData);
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
  // the compass, printed on a card on the grass round the hive while you place and turn it:
  // north, the morning sun's side and the way the wind comes from, so the reasons are in front of you
  const compassTex = new THREE.CanvasTexture(document.createElement('canvas'));
  compassTex.colorSpace = THREE.SRGBColorSpace;
  const drawCompass = () => {
    const c = compassTex.image as HTMLCanvasElement, S = 512, C = S / 2, R = 196;
    c.width = c.height = S;
    const g = c.getContext('2d')!;
    const INK = '#141013', CREAM = 'rgba(239, 234, 224, 0.92)', AMBER = '#f7c21b', ORANGE = '#f0612a';
    g.clearRect(0, 0, S, S);
    // the card: a cream ring, ink ticks every 15°, a heavier one at each quarter
    g.beginPath(); g.arc(C, C, R + 34, 0, Math.PI * 2); g.arc(C, C, R - 30, 0, Math.PI * 2, true); g.fillStyle = CREAM; g.fill();
    g.lineWidth = 3; g.strokeStyle = INK;
    g.beginPath(); g.arc(C, C, R + 34, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(C, C, R - 30, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2, big = i % 6 === 0, r0 = R - 30, r1 = r0 + (big ? 22 : 11);
      g.lineWidth = big ? 4 : 2;
      g.beginPath(); g.moveTo(C + Math.cos(a) * r0, C + Math.sin(a) * r0); g.lineTo(C + Math.cos(a) * r1, C + Math.sin(a) * r1); g.stroke();
    }
    g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '800 46px "Big Shoulders Display", "Arial Narrow", sans-serif';
    // the canvas lies on the ground with its top to the north
    for (const [t, a] of [['N', -Math.PI / 2], ['E', 0], ['S', Math.PI / 2], ['W', Math.PI]] as const) g.fillText(t, C + Math.cos(a) * (R + 10), C + Math.sin(a) * (R + 12));
    // the morning sun: an amber disc with rays, on its side of the ring
    const sa = Math.atan2(world.sunDir.z, world.sunDir.x), sx = C + Math.cos(sa) * (R + 4), sy = C + Math.sin(sa) * (R + 4);
    g.fillStyle = AMBER; g.strokeStyle = INK; g.lineWidth = 3;
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.beginPath(); g.moveTo(sx + Math.cos(a) * 26, sy + Math.sin(a) * 26); g.lineTo(sx + Math.cos(a) * 38, sy + Math.sin(a) * 38); g.stroke(); }
    g.beginPath(); g.arc(sx, sy, 22, 0, Math.PI * 2); g.fill(); g.stroke();
    // the wind: an orange arrow in from the side it blows from, through the middle
    const wx = Math.cos(WIND_FROM), wz = Math.sin(WIND_FROM);
    g.strokeStyle = ORANGE; g.fillStyle = ORANGE; g.lineWidth = 9; g.setLineDash([22, 14]);
    g.beginPath(); g.moveTo(C + wx * (R - 44), C + wz * (R - 44)); g.lineTo(C - wx * (R - 84), C - wz * (R - 84)); g.stroke();
    g.setLineDash([]);
    const hx = C - wx * (R - 50), hz = C - wz * (R - 50), px = -wz, pz = wx;
    g.beginPath(); g.moveTo(hx, hz); g.lineTo(hx + wx * 40 + px * 24, hz + wz * 40 + pz * 24); g.lineTo(hx + wx * 40 - px * 24, hz + wz * 40 - pz * 24); g.closePath(); g.fill();
    g.save(); g.translate(C + wx * (R - 4), C + wz * (R - 4)); g.fillStyle = INK; g.font = '800 26px "Big Shoulders Display", "Arial Narrow", sans-serif'; g.fillText('WIND', 0, 0); g.restore();
    compassTex.needsUpdate = true;
  };
  const compassCard = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: compassTex, transparent: true, depthWrite: false, toneMapped: false }));
  compassCard.renderOrder = 9;
  compassCard.visible = false;
  scene.add(compassCard);
  const COMPASS_R = 2.8;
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
  // the rules live in fight.ts; these are what the rest of the game reads off it
  let guards = 10, hiveHp = 10;
  let F: Fight | null = null, stung = 0, gotIn = 0, lastSting = 0, shake = 0;
  /** where you're steering the guard cloud, across the lane, and a heat ball waiting to go */
  let steer: number | undefined, heatNow = false;
  const keys = { l: false, r: false };

  /** what the spot and the facing are worth, beat by beat. No spot wins on everything:
   *  flowers bring nectar and wasps, sun makes a bigger colony, shelter keeps the fight calm */
  const outcome = () => {
    const nectar = Math.round(40 + spot.flowers * 240 + spot.sun * 50); // grams in by evening
    const swarm = 7 + Math.round(spot.sun * 7); // the guard cloud on the arc
    const bees = 7000 + Math.round(spot.sun * 50) * 100; // the colony, for the ledger
    const waspN = 7 + Math.round(spot.flowers * 7); // wasps hunt the same flowers
    const gust = 1 - spot.shelter; // how hard the wind pushes the guards about
    const doorWind = 1 - windOK; // wasps fly down the wind line at a door that faces into it
    return { nectar, swarm, bees, waspN, gust, doorWind };
  };
  /** the trade, in words: what this spot gives and what it costs */
  const trade = () => {
    const f = spot.flowers, u = spot.sun, h = spot.shelter;
    return [
      f > 0.6 ? 'Lots of nectar, more wasps' : f < 0.34 ? 'Little nectar, few wasps' : 'Some nectar, some wasps',
      u > 0.6 ? 'big colony' : u < 0.34 ? 'small colony' : 'fair colony',
      h > 0.6 ? 'calm fight' : h < 0.34 ? 'windy fight' : 'some wind',
    ];
  };
  const pipsOf = (v: number) => Math.round(THREE.MathUtils.clamp(v, 0, 1) * 3);
  let lastPips = [0, 0, 0];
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
    world.open(0, 10, 36, true); // the south of the meadow: the gate, the clover, the copse's shade and lee, and the sheltered corner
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
  const toPlace = () => {
    go('place');
    shot({ x: 4, y: 0, z: 9, dist: fit(46), pitch: 1.0, yaw: 0, rate: 1.0, tilt: 1 });
    readSpot(last.x, last.z);
    hive.place(last.x, last.z);
    hive.setFace(face);
    liftTo = 1;
    marker.visible = true;
    compassCard.visible = true;
    drawCompass();
    void document.fonts?.load('800 46px "Big Shoulders Display"').then(drawCompass);
    elRead.hidden = false;
    say('Pick a spot', 'Nowhere has everything. Drag the hive and see what each spot trades.');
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
      ? row('Flowers near', spot.flowers) + row('Morning sun', spot.sun) + row('Shelter', spot.shelter) + `<p class="h2-trade">${trade().join(' &middot; ')}</p>`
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
    compassCard.visible = false;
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
    todTo = 0.72; todRate = 0.05;
    dayShot();
    planRoutes();
    sayDay();
  };
  const sayDay = () => {
    const top = routes[0];
    const km = top ? top.len * M_PER_U / 1000 : 0;
    say('Midday', 'The foragers are out. Watch which way they go.', [{ label: 'Follow them up', fn: goUp, primary: true }]);
    elRead.hidden = false;
    elRead.innerHTML = `<p><span>Nectar in</span><em data-nectar>0 g</em></p>${top ? `<p><span>Most go to</span><em>${top.f.name}, ${km < 1 ? `${Math.round(km * 100) * 10} m` : `${km.toFixed(1)} km`}</em></p>` : ''}<p><span>Foragers out</span><em>${outcome().bees > 10000 ? 'lots' : outcome().bees > 8500 ? 'a fair few' : 'a few'}</em></p>`;
  };
  // ---------------- up to the parish, and back down ----------------
  // the flowers in the meadow that the hive knows about count too, as tiny patches on the map
  let routes: Route[] = [];
  let up = false, liftK = 0;
  const planRoutes = () => {
    const home: Forage[] = world.patches.filter((p) => p.found).map((p) => ({ name: p.name, latin: p.latin, x: p.x, z: p.z, r: p.r, from: 1, to: 52, months: '', rich: 1.4, shape: 'blob', bloom: p.col }));
    routes = parishData.routes(spot.x, spot.z, home);
    // each forager in the meadow takes a line, in proportion to the traffic on it
    let acc = 0;
    const cut = routes.map((r) => (acc += r.share));
    air.forEach((b, i) => { b.ri = Math.max(0, cut.findIndex((c) => (i + 0.5) / air.length <= c + 1e-6)); });
    parish.print(spot.x, spot.z, routes);
  };
  const dayShot = () => shot({ x: spot.x * 0.7, y: 0, z: spot.z * 0.7 - 3, dist: fit(36), pitch: 0.9, yaw: 0.15, rate: 0.5, tilt: 1 });
  const goUp = () => {
    if (up || beat !== 'day') return;
    up = true;
    todTo = tod; // the day waits while you look
    if (!routes.length) planRoutes();
    pins.forEach((p) => { p.el.style.opacity = '0'; });
    shot({ x: spot.x, y: 0, z: spot.z + 10, dist: fit(aspect < 1 ? 470 : 560), pitch: 1.32, yaw: 0, rate: 0.7, tilt: 0 });
    const top = routes[0];
    say(`The parish \u00b7 ${DATE}`, `Each orange line is a flight path from your hive. The thicker the line, the more bees on it.${top ? ` Today it's ${top.f.name.toLowerCase()}.` : ''} Dashed outlines are flowers that are over or not out yet.`, [{ label: 'Back down', fn: goDown, primary: true }]);
    elRead.hidden = true;
  };
  const goDown = () => {
    if (!up) return;
    up = false;
    todTo = 0.72;
    pins.forEach((p) => { p.el.style.opacity = ''; });
    dayShot();
    sayDay();
  };
  const toReady = () => {
    go('ready');
    liftTo = 0; lifted = 0; // on its stand, whichever way we got here
    // what the spot and the facing are worth now
    elRead.hidden = true;
    const oc = outcome();
    guards = 7 + Math.round(spot.sun * 2) + Math.round(faceScore * 2);
    hiveHp = guards;
    F = null; steer = undefined;
    fightShot();
    const touch = matchMedia('(pointer: coarse)').matches;
    const oc2 = outcome();
    const warn = [`${oc2.waspN} wasps`, oc2.gust > 0.6 ? 'gusty' : oc2.gust > 0.3 ? 'a breeze' : 'still air', `${oc2.swarm} guards`].join(' &middot; ');
    say('Afternoon', `Wasps, heading for your door. ${touch ? 'Drag' : 'Move the mouse'} to slide the guards across in front of it. They sting whatever comes at them on their own. Foragers are coming home too: catch them and they join the guard. Every wasp you drop fills the heat ball, and when it's full you can roll it out at them. Nothing else really stops a hornet.`, [{ label: 'Guard the door', fn: toFight, primary: true }]);
    elRead.hidden = false;
    elRead.innerHTML = `<p class="h2-trade">${warn}</p>`;
  };
  // over the hive's shoulder: just above the front of the roof, looking out over the meadow the wasps come in
  // from. The guards hang at the bottom of the screen, fed by a stream from the door under the roof's edge
  const fightShot = () => {
    const fx = Math.sin(face), fz = -Math.cos(face), E = hive.front(0, 0);
    // the camera sits just over the front edge of the roof, so the roof drops out of shot; the guards hang past it
    const d = 2, p = 0.72, back = 0.3, h = 2.15;
    shot({ x: E.x + fx * (Math.cos(p) * d - back), y: h - Math.sin(p) * d, z: E.z + fz * (Math.cos(p) * d - back), dist: d, pitch: p, yaw: face, rate: 1.6, tilt: 0.35 });
  };
  const toFight = () => {
    go('fight');
    quiet();
    stung = 0; gotIn = 0;
    elRead.hidden = true;
    const oc = outcome(), E = hive.front(0, 0);
    F = createFight({ ex: E.x, ez: E.z, ey: ENTRANCE_Y, face, windFace: WIND_FROM + Math.PI / 2, guards, pool: oc.swarm, waspN: oc.waspN, gust: oc.gust, doorWind: oc.doorWind, hornet: true });
    fightShot();
    elFoes.hidden = false;
    drawFoes();
  };
  const drawFoes = () => {
    if (!F) return;
    const html: string[] = [], total = F.setup.waspN * F.tune.horde;
    if (total > 16) html.push(`<b class="h2-count">${stung}<small>/${total}</small></b>${gotIn ? `<b class="h2-count is-in">${gotIn}/${guards} in</b>` : ''}`);
    else for (let i = 0; i < total; i++) html.push(`<i class="${i < stung ? 'is-down' : i < stung + gotIn ? 'is-in' : ''}"></i>`);
    const h = F.wasps.find((w) => w.kind === 'hornet');
    if (F.setup.hornet) html.push(`<i class="is-hornet${F.st.hornetDown ? ' is-down' : h?.left ? ' is-in' : ''}"></i>`);
    elFoes.innerHTML = `<span>Wasps</span>${html.join('')}<b class="h2-pool">Guards ${F.st.swarm}</b>`;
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
    const oc = outcome();
    const spent = F ? Math.round(F.st.nectar) : 0, lost = F ? F.st.lost : 0, snatched = F ? F.st.snatched : 0;
    const net = Math.max(0, oc.nectar - spent - snatched * 6);
    // each choice, and what it did: cause, then effect
    const why = [
      [spot.flowers > 0.5, spot.flowers > 0.5 ? `Close to the clover: ${oc.nectar} g of nectar, and ${oc.waspN} wasps found you` : `Far from the clover: ${oc.nectar} g of nectar, but only ${oc.waspN} wasps came`],
      [spot.sun > 0.5, spot.sun > 0.5 ? `Morning sun got them out early: ${oc.swarm} on guard` : `Shade kept them in till late: only ${oc.swarm} on guard`],
      [spot.shelter > 0.5, spot.shelter > 0.5 ? 'Sheltered, so the guards held their line' : 'Exposed, so the gusts pushed the guards about'],
      [faceScore > 0.6, `The door faced ${compass(face)}${windOK > 0.5 ? ', back to the wind' : ', into the wind, so they came in fast'}`],
      [F?.st.hornetDown ?? false, F?.st.hornetDown ? `You cooked the hornet. ${lost} guards didn't come home` : snatched ? `The hornet took ${snatched} foragers before it gave up` : 'No hornet today'],
      [spent < oc.nectar * 0.3, `Stinging burns nectar: ${spent} g of it today`],
      [(F?.st.joined ?? 0) > 4, (F?.st.joined ?? 0) ? `${F!.st.joined} foragers you caught on the way in joined the guard` : 'You let the foragers go by'],
    ] as const;
    elEnd.innerHTML = `
      <div class="h2-e-top"><span>&ldquo;Day one&rdquo;</span><span>Queen ${queenName}</span></div>
      <h2>${held ? (close ? 'Held, just' : 'Held') : 'They got in'}</h2>
      <div class="h2-e-nums"><p><b>${net}<small>g</small></b><span>&ldquo;Nectar&rdquo;</span></p><p><b>${(oc.bees / 1000).toFixed(1)}<small>k</small></b><span>&ldquo;Bees&rdquo;</span></p><p><b>${stung}/${stung + gotIn}</b><span>&ldquo;Wasps held&rdquo;</span></p></div>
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
      if (beat === 'fight' && drag.touch && F) steer = THREE.MathUtils.clamp((steer ?? F.st.uTo) + (dx / viewW) * LANE * 2.4, -LANE, LANE);
      if (beat === 'place') aimAt(e.clientX, e.clientY - (drag.touch ? THUMB : 0));
      if (beat === 'face') aimAt(e.clientX, e.clientY);
      return;
    }
    if (e.pointerType === 'mouse') {
      // a mouse can hover: the hive follows it, and a click puts it down
      if (beat === 'place' && liftTo === 1) aimAt(e.clientX, e.clientY);
      if (beat === 'fight' && F) { const p = groundAt(e.clientX, e.clientY); if (p) steer = THREE.MathUtils.clamp(F.uOf(p.x, p.z), -LANE, LANE); }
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
      const now = spot.ok ? [pipsOf(spot.flowers), pipsOf(spot.sun), pipsOf(spot.shelter)] : [0, 0, 0];
      if (now.some((n, i) => n > lastPips[i])) { buzz(10); sound.tick(); }
      lastPips = now;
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
    else if (down && k === ' ' && beat === 'fight') { e.preventDefault(); heatNow = true; }
    else if (down && (k === 'enter' || k === ' ')) { const b = hud.querySelector<HTMLButtonElement>('.h2-title:not([hidden]) .is-go, .h2-queen:not([hidden]) .is-go, .h2-end:not([hidden]) .is-go') ?? elActs.querySelector<HTMLButtonElement>('.is-go'); if (b && !b.disabled) { e.preventDefault(); b.click(); } }
    if (down) sound.start();
  };
  window.addEventListener('keydown', key(true));
  // the wheel (or a trackpad pinch) takes you up to the parish and back, in the day
  let wheelAcc = 0;
  o.root.addEventListener('wheel', (e) => {
    if (beat !== 'day') return;
    e.preventDefault();
    wheelAcc = THREE.MathUtils.clamp(wheelAcc + e.deltaY, -240, 240);
    if (wheelAcc > 160 && !up) { wheelAcc = 0; goUp(); }
    if (wheelAcc < -160 && up) { wheelAcc = 0; goDown(); }
  }, { passive: false });
  window.addEventListener('keyup', key(false));

  // ---------------- the bees ----------------
  // each kind of bee has a little state of its own, and they're all drawn
  // into the same instanced set every frame
  const crawl = Array.from({ length: 34 }, () => ({ x: rand(-0.5, 0.5), y: rand(-0.3, 0.3), h: rand(0, 6.3), t: rand(0, 5) }));
  const topBees = Array.from({ length: 18 }, () => ({ x: rand(-0.42, 0.42), z: rand(-0.4, 0.4), h: rand(0, 6.3), t: rand(0, 5) }));
  const air = Array.from({ length: 80 }, (_, i) => ({ ph: Math.random(), sp: rand(0.07, 0.12), side: (i % 2 ? 1 : -1) * rand(0.5, 2.5), toFound: i % 3 === 0, y: rand(1.2, 3), ri: 0, v: rand(2.6, 3.6) }));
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
  const putBee = (x: number, y: number, z: number, scale: number, yaw: number, flap: number, bank = 0, pitch = 0) => { if (nb >= 160) return; ins.put(ins.bees, nb++, x, y, z, scale, yaw, bank, flap, pitch); };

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
    const shownGuards = 0; // the hive's lives live in the bar at the top now: over the roof they're in the camera's face
    for (let i = 0; i < shownGuards; i++) {
      const a = i * 2.39996 + t * (0.5 + (i % 3) * 0.15), r = 0.25 + (i % 4) * 0.12;
      const p = hive.toWorld(v3.set(Math.cos(a) * r * 1.3, HIVE_TOP + 0.25 + (i % 5) * 0.09 + Math.sin(t * 2 + i) * 0.05, -0.75 + Math.sin(a) * r * 0.6));
      putBee(p.x, p.y, p.z, 0.2, face + Math.PI + Math.sin(a) * 0.8, 0, Math.sin(t * 50 + i * 3));
    }
    // foragers coming and going over the meadow
    if (beat === 'day' || beat === 'reveal' || beat === 'ready' || beat === 'dusk') {
      const clover = world.patches[0];
      const n = (beat as Beat) === 'fight' || beat === 'ready' || beat === 'dusk' ? 0 : Math.round((beat === 'day' ? air.length : 12) * (0.35 + spot.sun * 0.65)); // the foragers stay out of the way of the fight
      // with the day's routes: out along each one's true bearing. The far ones climb over the
      // hedge and are gone; you only see the meadow end of a trip of a kilometre or two
      if (routes.length) for (let i = 0; i < n; i++) {
        const b = air[(i * 7) % air.length], r = routes[b.ri];
        if (!r) continue;
        b.ph = (b.ph + (dt * b.v) / (2 * r.len)) % 1;
        const out = b.ph < 0.5, s = (out ? b.ph * 2 : (1 - b.ph) * 2) * r.len;
        // you only see the meadow end of each trip
        const CUT = FIELD_R + 26;
        if (s > CUT) continue;
        const dx = Math.cos(r.az), dz = Math.sin(r.az), far = r.len > FIELD_R;
        const bow = (far ? Math.min(1, s / 6) * 0.6 : Math.sin((s / r.len) * Math.PI)) * b.side * (out ? 1 : -1);
        const x = base.x + dx * s - dz * bow, z = base.z + dz * s + dx * bow;
        const y = far ? 0.7 + THREE.MathUtils.smoothstep(s, 2, FIELD_R + 26) * (5 + b.y * 2) - THREE.MathUtils.smoothstep(s, r.len - 20, r.len) * (4 + b.y * 2) : 0.7 + Math.sin((s / r.len) * Math.PI) * b.y;
        putBee(x, y, z, 0.8, ins.yawOf(dx * (out ? 1 : -1), dz * (out ? 1 : -1)), Math.sin(t * 50 + i));
      }
      else for (let i = 0; i < n; i++) {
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
    // the guards: the cloud across the lane, its stings flying up it, a heat ball, and foragers coming home
    if (F && (beat === 'fight' || beat === 'dusk')) {
      const up = ins.yawOf(Math.sin(face), -Math.cos(face)), P = (u: number, v: number) => F!.toWorld(u, v); // heading out from the door
      const c = P(F.st.u, CLOUD_V);
      for (let i = 0; i < Math.min(F.st.swarm, 40); i++) {
        const b = swarm[i % swarm.length], ring = 1 + Math.floor(i / swarm.length) * 0.35;
        const a = b.ph + t * (0.8 + (i % 3) * 0.3);
        // most of them on the board, a few hovering over it
        // out past the board now, so they're all on the wing, in a loose cloud
        const fly = true, lift = 0.05 + b.oy * 0.12 + Math.sin(t * 3 + b.ph) * 0.02;
        putBee(c.x + (b.ox * 0.5 + (fly ? Math.cos(a) * 0.12 : 0)) * ring * KB * 1.2, (ENTRANCE_Y - 0.07) + 0.02 + lift, c.z + (b.oz * 0.25 + (fly ? Math.sin(a) * 0.06 : 0)) * ring * KB, 0.075, up + (fly ? Math.sin(a) * 0.4 : b.ox * 2 + Math.sin(t * 0.7 + b.ph) * 0.4), fly ? Math.sin(t * 50 + b.ph * 7) : -0.6);
      }
      // guards pouring out of the door to the cloud: each one the rules count is drawn as a little clump
      for (const r of F.recruits) for (let i = 0; i < 3; i++) {
        const b = swarm[(i * 7 + r.id) % swarm.length], p = P(r.u + b.ox * 0.25, Math.max(0.05, r.v - i * 0.18)), q = P(F.st.u, CLOUD_V);
        putBee(p.x, (ENTRANCE_Y - 0.07) + 0.025 + r.y * 0.5 + b.oy * 0.03, p.z, 0.075, ins.yawOf(q.x - p.x, q.z - p.z), Math.sin(t * 50 + b.ph * 7));
      }
      for (const d of F.darts) { const p = P(d.u, d.v), q = P(d.u + d.du * 0.05, d.v + 0.3); putBee(p.x, (ENTRANCE_Y - 0.07) + 0.06 + Math.min(0.35, (d.v - CLOUD_V) * 0.06), p.z, 0.075, ins.yawOf(q.x - p.x, q.z - p.z), Math.sin(t * 60 + d.v), 0, -0.1); }
      for (const g of F.gates) for (let i = 0; i < g.n; i++) {
        const b = swarm[(i * 5 + g.id) % swarm.length], p = P(g.u + b.ox * 0.35, g.v + b.oz * 0.35);
        putBee(p.x, (ENTRANCE_Y - 0.07) + 0.1 + Math.min(0.4, (g.v - CLOUD_V) * 0.07) + b.oy * 0.1, p.z, 0.085, up + Math.PI, Math.sin(t * 50 + b.ph * 7));
      }
      for (const bl of F.balls) for (let i = 0; i < 12; i++) {
        const b = swarm[i], p = P(bl.u, bl.v), a1 = b.ph + t * 2.5, a2 = b.oy * 4 + i;
        putBee(p.x + Math.cos(a1) * Math.cos(a2) * 0.13, (ENTRANCE_Y - 0.07) + 0.25 + Math.sin(a2) * 0.11, p.z + Math.sin(a1) * Math.cos(a2) * 0.13, 0.07, a1 + Math.PI, Math.sin(t * 50 + i));
      }
    }
    ins.commit(ins.bees, nb);
  };

  // ---------------- the fight: fight.ts plays it, this draws it and makes it sound ----------------
  let lastPuff = 0;
  const onFight = (e: FightEvent, t: number) => {
    switch (e.e) {
      case 'wave': drawFoes(); break;
      case 'hornet': sound.hornet(); buzz(40); drawFoes(); break;
      case 'volley': if (t - lastPuff > 0.2) { sound.puff(); lastPuff = t; } break;
      case 'hit': if (t - lastSting > 0.07) { sound.sting(); lastSting = t; } break;
      case 'down': sound.down(); drawFoes(); if (e.kind === 'hornet') buzz(80); break;
      case 'clash': buzz(20); drawFoes(); break;
      case 'gate': sound.tick(); buzz(10); drawFoes(); break;
      case 'charged': sound.chime(); break;
      case 'heat': sound.heat(); buzz(30); drawFoes(); break;
      case 'snatch': sound.snatch(); break;
      case 'inside': sound.inside(); buzz(60); shake = 1; drawFoes(); break;
      case 'gone': drawFoes(); break;
      case 'done': sound.setDrone(0, 0); toDusk(); break;
    }
  };
  const fightEvents: FightEvent[] = [];
  const fight = (dt: number, t: number) => {
    if (!F) return;
    fightEvents.length = 0;
    F.step(dt, { to: steer, push: (keys.r ? 1 : 0) - (keys.l ? 1 : 0), heat: heatNow }, fightEvents);
    steer = undefined; heatNow = false;
    stung = F.st.stung; gotIn = F.st.gotIn; hiveHp = F.st.hp;
    fightShot();
    // a wasp at the door knocks the view
    if (shake > 0 && !o.reduceMotion) { shake = Math.max(0, shake - dt * 3); goal.x += (Math.random() - 0.5) * shake * 0.12; goal.z += (Math.random() - 0.5) * shake * 0.12; }
    let nearest = Infinity, upset = 0;
    for (const w of F.wasps) {
      if (!F.alive(w)) continue;
      nearest = Math.min(nearest, w.v);
      upset = Math.max(upset, 1 - THREE.MathUtils.smoothstep(w.v, 2, 14));
    }
    sound.setDrone(nearest < Infinity ? 1 - THREE.MathUtils.smoothstep(nearest, 2, 20) : 0, F.st.u / LANE * 0.5);
    sound.setHum(1, Math.max(upset, gotIn / Math.max(1, guards)));
    for (const e of fightEvents) onFight(e, t);
  };
  // the heat ball's button: it fills as wasps drop, and lights up when it's ready
  const elHeat = document.createElement('button');
  elHeat.type = 'button'; elHeat.className = 'h2-heatbtn'; elHeat.hidden = true;
  elHeat.innerHTML = '<i></i><span>Heat ball</span>';
  elHeat.addEventListener('click', () => { heatNow = true; });
  hud.appendChild(elHeat);
  // foragers coming home: a +n over each bunch
  const gateEls = Array.from({ length: 4 }, () => { const el = document.createElement('i'); el.className = 'h2-gate'; el.hidden = true; hud.appendChild(el); return el; });
  const drawFightHud = () => {
    const on = !!F && beat === 'fight';
    elHeat.hidden = !on;
    let n = 0;
    if (F && on) {
      const k = F.st.heat, ready = k >= 1 && F.st.swarm > F.tune.heatCost;
      elHeat.style.setProperty('--k', k.toFixed(3));
      elHeat.classList.toggle('is-ready', ready);
      elHeat.disabled = !ready;
      for (const g of F.gates) {
        if (n >= gateEls.length) break;
        const p = F.toWorld(g.u, g.v), sp = toScreen(v3.set(p.x, (ENTRANCE_Y - 0.07) + 0.45 + Math.min(0.4, (g.v - CLOUD_V) * 0.07), p.z));
        const el = gateEls[n++];
        el.hidden = !sp.on || sp.y < 120; // not under the bar at the top
        el.textContent = `+${g.n}`;
        el.style.transform = `translate(${sp.x.toFixed(0)}px, ${sp.y.toFixed(0)}px)`;
      }
    }
    for (let i = n; i < gateEls.length; i++) gateEls[i].hidden = true;
  };
  const heatMat = new THREE.MeshBasicMaterial({ color: '#ff7a2a', transparent: true, opacity: 0, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
  const heatGlow = Array.from({ length: 3 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 12), heatMat.clone()); m.visible = false; m.renderOrder = 4; scene.add(m); return m; });
  const cloudMark = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.95, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#f7c21b', transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }));
  cloudMark.renderOrder = 3; cloudMark.visible = false; scene.add(cloudMark);
  const drawWasps = (t: number) => {
    cloudMark.visible = !!F && beat === 'fight';
    if (F && cloudMark.visible) { const c = F.toWorld(F.st.u, CLOUD_V); cloudMark.position.set(c.x, (ENTRANCE_Y - 0.07) + 0.005, c.z); cloudMark.scale.setScalar(0.12 + Math.min(1, F.st.swarm / 20) * 0.04); }
    let n = 0, h = 0, g = 0;
    const down = ins.yawOf(-Math.sin(face), Math.cos(face)); // heading down the lane, at the door
    for (const w of F?.wasps ?? []) {
      if (w.inside || w.left || w.dead > 2) continue;
      const p = F!.toWorld(w.u, w.v);
      // a hit makes her flinch: a jolt sideways and a swell
      const j = w.hit > 0 ? Math.sin(t * 90) * w.hit * 0.8 : 0;
      const yaw = w.dead > 0 ? w.ph : down + Math.cos(w.ph) * 0.3;
      if (w.kind === 'hornet') ins.put(ins.hornets, h++, p.x + j * 0.1, w.y, p.z, 0.32, yaw, w.dead > 0 ? 1.2 : Math.sin(w.ph) * 0.15, w.dead > 0 ? -0.6 : Math.sin(t * 40 + w.ph), -0.1);
      // a little bigger out in the meadow so they read from up here, life size at the board
      else ins.put(ins.wasps, n++, p.x + j * 0.1, w.y, p.z - j * 0.1, (0.13 + 0.07 * (widthAt(w.v) - KB) / 0.45) * (1 + w.hit * 1.5), yaw, w.dead > 0 ? 1.2 : Math.sin(w.ph) * 0.25, w.dead > 0 ? -0.6 : Math.sin(t * 60 + w.ph), -0.15);
    }
    // a heat ball glows
    for (const b of F?.balls ?? []) {
      if (g >= heatGlow.length) break;
      const m = heatGlow[g++], p = F!.toWorld(b.u, b.v);
      m.visible = true; m.position.set(p.x, (ENTRANCE_Y - 0.07) + 0.25, p.z);
      m.scale.setScalar(0.38 + Math.sin(t * 9) * 0.03);
      (m.material as THREE.MeshBasicMaterial).opacity = 0.4 + Math.sin(t * 13) * 0.1;
    }
    for (let i = g; i < heatGlow.length; i++) heatGlow[i].visible = false;
    ins.commit(ins.wasps, n);
    ins.commit(ins.hornets, h);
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
    if (compassCard.visible) {
      compassCard.position.set(hive.root.position.x, 0.035, hive.root.position.z);
      compassCard.scale.setScalar(COMPASS_R * 2 * hiveScale);
    }
    if (beat === 'place') {
      marker.position.set(spot.x, 0.05, spot.z);
      marker.scale.setScalar(hiveScale);
      (marker.material as THREE.MeshBasicMaterial).color.set(spot.ok ? '#ffd27a' : '#e2463a');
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
    if (beat === 'day') {
      const el = elRead.querySelector('[data-nectar]');
      if (el) el.textContent = `${Math.round(outcome().nectar * THREE.MathUtils.clamp((tod - 0.27) / (0.7 - 0.27), 0, 1))} g`;
    }
    if (beat === 'day' && tod > 0.7 && !up && liftK < 0.02) toReady();
    if (beat === 'fight') fight(dt, t);
    else {
      const d = camera.position.distanceTo(hive.root.visible ? hive.root.position : nuc.position);
      sound.setHum(1 - THREE.MathUtils.smoothstep(d, 2, 40), 0);
    }
    if (beat === 'place' && drag) edgePan(dt);
    { const fv = fovFor(); if (Math.abs(camera.fov - fv) > 0.05) { camera.fov += (fv - camera.fov) * (1 - Math.exp(-dt * 3)); camera.updateProjectionMatrix(); } }
    moveCamera(dt);
    world.setFocus(cur.x, cur.z);
    // how far up you are: past the meadow's own height the land turns into the printed parish
    const camD = Math.exp(cur.ld);
    liftK = THREE.MathUtils.smoothstep(camD, 55, 330);
    parish.update(dt, liftK);
    { const f = scene.fog as THREE.Fog, extra = Math.max(0, camD - 50); f.near = 42 + extra; f.far = 170 + extra * 1.4; }
    drawBees(t, dt);
    drawWasps(t);
    drawFightHud();
    for (const p of pins) {
      const sp = toScreen(p.at);
      // the landmark names stay on screen, at the edge nearest the thing, clear of the caption
      const mark = p.el.classList.contains('is-mark');
      if (mark) { const hw = p.el.offsetWidth / 2 + 8; sp.x = THREE.MathUtils.clamp(sp.x, hw, viewW - hw); sp.y = THREE.MathUtils.clamp(sp.y, 110, viewH - elCap.offsetHeight - 40); }
      p.el.style.transform = `translate(${sp.x.toFixed(0)}px, ${sp.y.toFixed(0)}px)`;
      p.el.style.visibility = sp.on || mark ? 'visible' : 'hidden';
    }
  };

  const fovFor = () => (aspect < 0.8 ? 58 : 45);
  const resize = (w: number, h: number) => {
    viewW = w; viewH = h; aspect = w / h;
    camera.aspect = aspect;
    camera.fov = fovFor();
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
    (window as unknown as { __h2: unknown }).__h2 = { get F() { return F; }, get hp() { return hiveHp; }, get beat() { return beat; }, get E() { return hive.front(0, 0.6); }, get face() { return face; }, get cam() { return camera; } };
    elTitle.hidden = true; carried = false; nuc.position.set(0.15, 0, SET_Z - 0.4); tod = todTo = 0.12;
    toPlace();
    if (at !== 'place') toFace();
    if (at !== 'face' && at !== 'place') {
      toQueen();
      if (at !== 'queen') {
        hive.queen.bee.visible = false;
        toDance();
        if (at === 'day' || at === 'fight' || at === 'parish') {
          const f = found as (typeof world.patches)[number] | null; // toDance set it
          if (f) world.open(f.x, f.z, f.r + 7);
          if (at === 'day' || at === 'parish') { toDay(); if (at === 'parish') goUp(); } else { tod = todTo = 0.72; toReady(); }
        }
      }
    }
  }
  return { scene, camera, update, resize, tilt };
}
