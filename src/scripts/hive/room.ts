// The shed as a real room that you walk about in, as the keeper. A trial, at /lab/shed: only the bench
// end is real (made by models/shed-room.py), and behind you are the flat pictures the game has now.
// It's steered like the bees in the meadow: hold, and you go to your finger, coming round in a curve, and
// slow down when you let go. Drag to look, any way. Tap a thing to go up to it. Walk up to the bench and
// you lean in over it.
// It's all in metres: x along the bench, y up, z out from the window wall, which is at 0. The middle's at z 2.
import * as THREE from 'three';
import { seeded } from './grass';
import { createPace } from './pace';
import { ROOM, WALLS } from './shed-where';

const DIR = '/assets/hive/';
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

type Box = [x0: number, y0: number, z0: number, x1: number, y1: number, z1: number];
type Info = { verts: number; scale: number; parts: Record<string, number>; box: Record<string, Box> };
export const THINGS: Record<string, string> = { slate: 'Slate', guide: 'Field guide', catalogue: 'Catalogue', post2: 'Post', radio: 'Radio' };

/** how far you can get from the middle without walking into a bench, and how far you can lean over one */
const SIDE = 1.15, FRONT = 1.0, BEHIND = 2.5, LEAN = 0.42;
const TOP = 1.35; // metres a second

async function loadRoom() {
  const [info, squeezed, map]: [Info, ArrayBuffer, THREE.Texture] = await Promise.all([
    fetch(`${DIR}room/room.json`).then(async (r): Promise<Info> => r.json()),
    fetch(`${DIR}room/room.gz.bin`).then((r) => { if (!r.ok) throw new Error('No room'); return r.arrayBuffer(); }),
    new THREE.TextureLoader().loadAsync(`${DIR}room/room.webp`),
  ]);
  const raw = await new Response(new Blob([squeezed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const at = new Int16Array(raw, 0, info.verts * 4), uv = new Uint16Array(raw, info.verts * 8, info.verts * 2), idx = new Uint32Array(raw, info.verts * 12);
  const pos = new Float32Array(info.verts * 3);
  for (let i = 0; i < info.verts; i++) { pos[i * 3] = at[i * 4] / info.scale; pos[i * 3 + 1] = at[i * 4 + 2] / info.scale; pos[i * 3 + 2] = -at[i * 4 + 1] / info.scale; }
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const P = new THREE.BufferAttribute(pos, 3), U = new THREE.BufferAttribute(uv, 2, true), mat = new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide });
  const room = new THREE.Group();
  let from = 0;
  for (const [name, n] of Object.entries(info.parts)) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', P); g.setAttribute('uv', U); g.setIndex(new THREE.BufferAttribute(idx.slice(from, from + n), 1)); from += n;
    const m = new THREE.Mesh(g, mat); m.name = name; m.frustumCulled = false; room.add(m);
  }
  // Blender's y goes into the wall, and up is z
  const boxes = Object.fromEntries(Object.entries(info.box).map(([k, [x0, y0, z0, x1, y1, z1]]) => [k, [x0, z0, -y1, x1, z1, -y0] as Box]));
  return { room, boxes };
}

/** the walls behind you, as the game has them now */
function flatWalls() {
  const g = new THREE.Group(), load = new THREE.TextureLoader();
  (['queens', 'door', 'shelves'] as const).forEach((w, i) => {
    const [l, r, b, t] = WALLS[w], map = load.load(`${DIR}shed/full-${w}${innerWidth < 700 ? '-s' : ''}.webp`);
    map.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(r - l, t - b).translate((l + r) / 2, (b + t) / 2, -ROOM.half), new THREE.MeshBasicMaterial({ map, depthWrite: false }));
    m.rotation.y = ((i + 1) * Math.PI) / 2; m.position.set(0, ROOM.eye, ROOM.half); m.renderOrder = -1;
    g.add(m);
  });
  return g;
}

/** what's out of the window, painted in dabs like the meadow: far off, so it moves the right way as you do */
function outside() {
  const W = 1536, H = 768, c = document.createElement('canvas'), x = c.getContext('2d')!, rnd = seeded(41), r = (a: number, b: number) => a + (b - a) * rnd(); c.width = W; c.height = H;
  const pick = (of: string[]) => of[Math.floor(rnd() * of.length)];
  const dab = (X: number, Y: number, long: number, wide: number, turn: number, col: string, a = 1) => { x.globalAlpha = a; x.fillStyle = col; x.beginPath(); x.ellipse(X, Y, long, wide, turn, 0, 7); x.fill(); };
  const sky = x.createLinearGradient(0, 0, 0, 470);
  sky.addColorStop(0, '#9dbdca'); sky.addColorStop(0.55, '#e9d9b8'); sky.addColorStop(1, '#fbdca2');
  x.fillStyle = sky; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 150; i++) dab(r(0, W), r(60, 400), r(60, 190), r(3, 11), r(-0.05, 0.03), pick(['#fff3d6', '#f7e0b4', '#c9d5cf']), 0.13);
  // the land, far to near: each hill's a wash with strokes lying along it
  const line = (X: number, n: number) => [398, 432, 470, 506][n] - [34, 24, 12, 5][n] * (Math.sin(X * [0.0042, 0.0071, 0.011, 0.01][n] + n * 2.1) + 0.4 * Math.sin(X * [0.011, 0.019, 0.03, 0.03][n] + n));
  const inks = [['#9fac98', '#adb79c', '#93a392'], ['#86986b', '#98a670', '#76895f'], ['#6c8848', '#7f9a4c', '#5c7740'], ['#7c9440', '#93a848', '#667d36', '#a8b455']];
  const oak = (X: number, Y: number, k: number) => {
    x.globalAlpha = 1; x.strokeStyle = '#3d2c1b'; x.lineWidth = 7 * k; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + 2 * k, Y - 34 * k); x.stroke();
    for (const [cols, n, lift] of [[['#2f4220', '#384d24'], 150, 0], [['#4b6529', '#57722e'], 130, 5], [['#7c9138', '#94a445'], 60, 12]] as [string[], number, number][])
      for (let i = 0; i < n; i++) { const a = r(0, 6.28), d = Math.sqrt(rnd()) * (1 - lift * 0.022); dab(X + (Math.cos(a) * 40 * d - lift * 0.6) * k, Y - (58 + lift + Math.sin(a) * 29 * d) * k, r(4, 7) * k, r(2, 3.6) * k, r(0, 3), pick(cols), 0.95); }
  };
  inks.forEach((cols, n) => {
    x.globalAlpha = 1; x.fillStyle = cols[0]; x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= W; i += 6) x.lineTo(i, line(i, n)); x.lineTo(W, H); x.fill();
    for (let i = 0; i < 900; i++) { const X = r(0, W), Y = line(X, n) + 3 + (n === 3 ? r(0, 1) ** 1.6 * 260 : r(0, 46)), near = n === 3 ? 1 + (Y - 500) / 90 : 1; dab(X, Y, r(7, 20) * near, r(0.8, 2) * near, r(-0.16, 0.06), pick(cols), 0.5); }
    if (n === 1) for (let i = 0; i < 9; i++) oak(r(0, W), line(0, 1) + r(4, 22), r(0.28, 0.42));
    if (n === 2) { for (const X of [90, 330, 612, 905, 1190, 1430]) oak(X + r(-30, 30), line(X, 2) + 12, r(0.75, 1.15)); for (let i = 0; i < 2600; i++) { const X = r(0, W), up = rnd(); dab(X, line(X, 3) - 3 - up * 15, r(3, 6), r(1.8, 3.2), r(0, 3), up > 0.62 ? pick(['#7f9539', '#6d8735']) : pick(['#33481f', '#44602a', '#3c5425']), 0.95); } }
  });
  for (let i = 0; i < 420; i++) { const Y = 520 + rnd() ** 1.4 * 240, k = 1 + (Y - 500) / 110; dab(r(0, W), Y, 2.1 * k, 1.5 * k, 0, pick(['#d85c8c', '#f3e9d2', '#e8bb3a', '#c9486f']), 0.9); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(34, 17), new THREE.MeshBasicMaterial({ map }));
  m.position.set(0, 3.1, -12);
  return m;
}

/** the dark behind the boards, so the day only comes in at the window */
function felt() {
  const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: '#0b0603', side: THREE.DoubleSide });
  const sheet = (w: number, h: number, x: number, y: number, z: number, turn: 'x' | 'y' | null = null) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); if (turn) m.rotation[turn] = Math.PI / 2; g.add(m); };
  const [l, r, b, t] = [-0.56, 0.56, 1.26, 2.06]; // the window
  sheet(2, 4, l - 1, 1.5, -0.05); sheet(2, 4, r + 1, 1.5, -0.05); sheet(r - l, b + 0.5, 0, (b - 0.5) / 2, -0.05); sheet(r - l, 1.5, 0, t + 0.75, -0.05);
  sheet(2, 4, -2.09, 1.5, 0.95, 'y'); sheet(2, 4, 2.09, 1.5, 0.95, 'y'); sheet(4.4, 2, 0, -0.06, 0.95, 'x'); sheet(4.4, 2, 0, 3.05, 0.95, 'x');
  return g;
}

const soft = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); };

export async function createRoom(o: { canvas: HTMLCanvasElement; tags: HTMLElement; still: boolean; show?: HTMLElement; near: (name: string | null) => void }) {
  const { room, boxes } = await loadRoom();
  const gl = new THREE.WebGLRenderer({ canvas: o.canvas, antialias: true, powerPreference: 'high-performance' });
  gl.toneMapping = THREE.NoToneMapping; // it's in the picture already
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, 0.03, 40);
  scene.background = new THREE.Color('#1a0f08');
  const dot = soft();
  scene.add(outside(), flatWalls(), felt(), room);
  // dust in the light from the window, which is half of what tells you how deep a room is
  const MOTES = 90, mote = new Float32Array(MOTES * 3), nth = (k: number) => { const x = Math.sin(k * 91.7 + 13.1) * 43758.5; return x - Math.floor(x); };
  const dust = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(mote, 3)), new THREE.PointsMaterial({ map: dot, size: 0.011, color: '#ffe3ad', transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
  dust.frustumCulled = false; scene.add(dust);

  // ---- walking ----
  const HOME = new THREE.Vector3(0, ROOM.eye, ROOM.half), at = HOME.clone(), v = new THREE.Vector3(), ahead = new THREE.Vector3(), want = new THREE.Vector3();
  /** at is where your feet are, and eye is where you're looking from: leaning in, they're not the same */
  const eye = HOME.clone();
  let lean = 0, paces = 0;
  let yaw = 0, pitch = -0.1, vy = 0, vp = 0, W = 1, H = 1, t = 0;
  let held: { id: number; x: number; y: number; x0: number; y0: number; at: number; how: 'wait' | 'look' | 'walk' } | null = null;
  let going: { to: THREE.Vector3; yaw: number; pitch: number; name: string | null } | null = null;
  const keys = new Set<string>();
  const way = (out: THREE.Vector3, y = yaw, p = pitch) => out.set(-Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p));
  const feet = () => at.set(clamp(eye.x, -SIDE, SIDE), ROOM.eye, clamp(eye.z, FRONT, BEHIND));
  const free = () => { if (going) { going = null; feet(); lean = 0; o.near(null); } };
  /** up to a thing, near enough that it fills the screen, looking down on it a little. null: back to the middle */
  const goTo = (name: string | null) => {
    vy = vp = 0;
    if (!name) going = { to: HOME.clone(), yaw: 0, pitch: -0.1, name };
    else {
      const [x0, y0, z0, x1, y1, z1] = boxes[name], c = new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), flat = y1 - y0 < 0.3, p = flat ? -0.85 : -0.28;
      const tall = Math.hypot(y1 - y0, flat ? z1 - z0 : 0), half = Math.tan((cam.fov * Math.PI) / 360), off = Math.max((x1 - x0) / 2 / (half * cam.aspect), tall / 2 / half) * 1.25 + 0.1;
      const to = c.clone().addScaledVector(way(new THREE.Vector3(), 0, p), -off);
      to.y = Math.min(to.y, 1.9);
      going = { to, yaw: 0, pitch: p, name };
    }
    if (o.still) { eye.copy(going.to); yaw = going.yaw; pitch = going.pitch; v.set(0, 0, 0); }
    o.near(name);
  };

  const c = o.canvas;
  c.addEventListener('pointerdown', (e) => { if (held || (e.pointerType === 'mouse' && e.button)) return; c.setPointerCapture(e.pointerId); vy = vp = 0; held = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, at: performance.now(), how: 'wait' }; });
  c.addEventListener('pointermove', (e) => {
    if (!held || e.pointerId !== held.id) return;
    const dx = e.clientX - held.x, dy = e.clientY - held.y;
    if (held.how === 'wait') { if (Math.hypot(e.clientX - held.x0, e.clientY - held.y0) < 8) return; held.how = 'look'; free(); }
    held.x = e.clientX; held.y = e.clientY;
    if (held.how !== 'look') return;
    // what's under your finger stays under it
    const k = (2 * Math.tan((cam.fov * Math.PI) / 360)) / H, now = performance.now(), dt = Math.max(5, now - held.at) / 1000; held.at = now;
    yaw += dx * k; pitch = clamp(pitch + dy * k, -1.25, 1.1);
    vy = vy * 0.5 + ((dx * k) / dt) * 0.5; vp = vp * 0.5 + ((dy * k) / dt) * 0.5;
  });
  const ray = new THREE.Raycaster();
  const up = (e: PointerEvent) => {
    if (!held || e.pointerId !== held.id) return;
    const was = held; held = null;
    if (was.how === 'look') { if (performance.now() - was.at > 90 || o.still) vy = vp = 0; return; }
    if (was.how === 'walk' || e.type === 'pointercancel') return;
    // the tags let a finger through, or a drag that began on one would go nowhere, so a tap on one is caught here
    const tag = tags.find((g) => { if (!g.b.classList.contains('is-on')) return false; const q = g.b.getBoundingClientRect(); return e.clientX > q.left && e.clientX < q.right && e.clientY > q.top && e.clientY < q.bottom; });
    if (tag) { goTo(tag.k); return; }
    ray.setFromCamera(new THREE.Vector2((e.clientX / W) * 2 - 1, 1 - (e.clientY / H) * 2), cam);
    const hit = ray.intersectObjects(room.children, false)[0];
    if (hit && boxes[hit.object.name]) goTo(hit.object.name);
  };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  c.addEventListener('wheel', (e) => { e.preventDefault(); free(); v.addScaledVector(way(ahead, yaw, 0), clamp(-e.deltaY, -60, 60) * 0.012); }, { passive: false });
  const KEYS: Record<string, string> = { ArrowUp: 'on', w: 'on', ArrowDown: 'back', s: 'back', ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right' };
  addEventListener('keydown', (e) => { const k = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (!k || e.metaKey || e.ctrlKey) return; e.preventDefault(); keys.add(k); free(); });
  addEventListener('keyup', (e) => { const k = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (k) keys.delete(k); });
  addEventListener('blur', () => keys.clear());

  // ---- their names, over them ----
  const tags = Object.entries(THINGS).map(([k, say]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = say; b.addEventListener('click', () => goTo(k)); o.tags.append(b); const [x0, , z0, x1, y1, z1] = boxes[k]; return { b, k, p: new THREE.Vector3((x0 + x1) / 2, y1 + 0.05, (z0 + z1) / 2), w: 0 }; });
  const seat = new THREE.Vector3();

  let sharp = 1, sized = true;
  const size = () => { W = c.clientWidth; H = c.clientHeight; gl.setPixelRatio(Math.min(devicePixelRatio, 2) * sharp); gl.setSize(W, H, false); cam.aspect = W / H; cam.fov = H > W ? 68 : 56; cam.updateProjectionMatrix(); tags.forEach((g) => { g.w = g.b.offsetWidth; }); };
  addEventListener('resize', () => { sized = true; });
  const pace = createPace({ set: (s) => { sharp = s; sized = true; }, show: o.show });

  const update = (dt: number) => {
    t += dt;
    if (held?.how === 'wait' && performance.now() - held.at > 200) { held.how = 'walk'; free(); }
    if (going) {
      // steady all the way in, and slowing just before you're there
      const gap = want.copy(going.to).sub(eye), far = gap.length(), sp = Math.min(TOP * 1.3, far * 2.8);
      v.lerp(gap.multiplyScalar(far > 0.001 ? sp / far : 0), ease(5, dt));
      eye.addScaledVector(v, dt);
      const k = ease(far > 1 ? 2.2 : 4, dt); yaw += wrap(going.yaw - yaw) * k; pitch += (going.pitch - pitch) * k;
    } else {
      let push = 0, side = 0;
      // to your finger: round to it, tighter the further off it is. Right at the foot of the screen is a step back
      if (held?.how === 'walk') { side = clamp((held.x / W - 0.5) * 2, -1, 1); push = held.y > H * 0.86 ? -0.6 : 1; }
      if (keys.size) { side += (keys.has('right') ? 0.7 : 0) - (keys.has('left') ? 0.7 : 0); if (keys.has('on')) push = 1; if (keys.has('back')) push = -0.6; }
      if (push || side) {
        vy += (-side * Math.abs(side) * 1.9 - vy) * ease(7, dt); vp *= 1 - ease(7, dt);
        if (push) way(ahead, yaw - Math.atan(side * Math.tan((cam.fov * Math.PI) / 360) * cam.aspect), 0).multiplyScalar(TOP * push);
      }
      if (push) v.lerp(ahead, ease(4, dt)); else v.multiplyScalar(1 - ease(3.4, dt));
      v.y = 0;
      if (held?.how !== 'look') { yaw += vy * dt; pitch = clamp(pitch + vp * dt, -1.25, 1.1); if (!push && !side) { const f = 1 - ease(4.5, dt); vy *= f; vp *= f; } }
      at.addScaledVector(v, dt); at.y = ROOM.eye;
      want.copy(at); at.set(clamp(at.x, -SIDE, SIDE), ROOM.eye, clamp(at.z, FRONT, BEHIND));
      // up against the bench and still going: you lean in over it, and straighten up when you turn round or step back
      const into = want.z < at.z - 1e-4 && push > 0;
      if (want.x !== at.x) v.x *= 0.2; if (want.z !== at.z) v.z *= 0.2; // and slide along it
      const faced = Math.max(0, Math.cos(yaw)), stay = at.z < FRONT + 0.04 && push >= 0 ? lean : 0;
      lean += ((into ? 1 : stay) * faced - lean) * ease(into ? 2.6 : 5, dt);
      want.set(at.x, at.y - lean * 0.08, at.z - lean * LEAN);
      const go = Math.hypot(v.x, v.z); paces += go * dt;
      if (!o.still) want.y += Math.sin(paces * 8.5) * 0.011 * clamp(go / TOP, 0, 1); // your head goes up and down a little as you walk
      if (o.still) eye.copy(want); else eye.lerp(want, ease(12, dt));
    }
    cam.position.copy(eye); cam.rotation.set(pitch, yaw, 0, 'YXZ');
    if (!o.still || mote[1] === 0) { for (let i = 0; i < MOTES; i++) { mote[i * 3] = (nth(i) - 0.5) * 2.4 + Math.sin(t * 0.13 + i) * 0.12; mote[i * 3 + 1] = 0.5 + ((nth(i + 200) * 1.9 + t * (0.006 + nth(i + 90) * 0.01)) % 1.9); mote[i * 3 + 2] = 0.2 + nth(i + 400) * 1.9 + Math.cos(t * 0.11 + i * 2) * 0.12; } dust.geometry.attributes.position.needsUpdate = true; }
  };
  const label = () => {
    cam.updateMatrixWorld();
    for (const g of tags) {
      seat.copy(g.p).project(cam);
      const x = (seat.x * 0.5 + 0.5) * W, y = (0.5 - seat.y * 0.5) * H, on = seat.z < 1 && x > g.w / 2 && x < W - g.w / 2 && y > 40 && y < H - 60 && !(going && going.name) && eye.distanceTo(g.p) > 0.5;
      g.b.classList.toggle('is-on', on);
      if (on) g.b.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
    }
  };

  let last = performance.now();
  const frame = (now: number) => {
    const took = (now - last) / 1000, from = performance.now(); last = now;
    if (sized) { sized = false; size(); }
    update(Math.min(0.05, took)); label(); gl.render(scene, cam);
    pace.frame(took, 'shed', performance.now() - from);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  return { goTo, probe: { at, eye, look: (y: number, p: number) => { yaw = y; pitch = p; free(); }, get yaw() { return yaw; }, get pitch() { return pitch; }, info: gl.info, scene } };
}
