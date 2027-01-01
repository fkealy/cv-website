// The shed as a real room that you fly round as a bee. A trial, at /lab/shed: only the bench end is
// real (made by models/shed-room.py), and behind you are the flat pictures the game has now.
// Drag to look, any way. Hold still and she flies to your finger, as in the meadow, and glides when you
// let go. Tap a thing and she goes to it.
// It's all in metres: x along the bench, y up, z out from the window wall, which is at 0. The middle's at z 2.
import * as THREE from 'three';
import { beeArt, drawBands, furry } from './bee-art';
import { hum } from './flight';
import { createPace } from './pace';
import { ROOM, WALLS } from './shed-where';

const DIR = '/assets/hive/';
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const ease = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

type Box = [x0: number, y0: number, z0: number, x1: number, y1: number, z1: number];
type Info = { verts: number; scale: number; parts: Record<string, number>; box: Record<string, Box> };
export const THINGS: Record<string, string> = { slate: 'Slate', guide: 'Field guide', catalogue: 'Catalogue', post2: 'Post', radio: 'Radio' };

/** how big she is, how far behind her you are, and how near either of you gets to anything */
const BEE = 0.075, BACK = 0.36, ROUND_HER = 0.07, ROUND_YOU = 0.13;
const TOP = 1.5; // metres a second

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

/** what's out of the window: far off, so it moves the right way as you do */
function outside() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const x = c.getContext('2d')!, sky = x.createLinearGradient(0, 0, 0, 330);
  sky.addColorStop(0, '#a9c4cf'); sky.addColorStop(0.6, '#f0dcb4'); sky.addColorStop(1, '#f8d9a0');
  x.fillStyle = sky; x.fillRect(0, 0, 1024, 512);
  const hills: [string, number, number, number][] = [['#a9b190', 292, 26, 0.006], ['#86986a', 318, 18, 0.011], ['#5f7d42', 346, 7, 0.05], ['#7f9a48', 366, 3, 0.02]];
  hills.forEach(([col, y, tall, k], n) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, 512); for (let i = 0; i <= 1024; i += 4) x.lineTo(i, y - tall * (Math.sin(i * k + n * 2) + 0.5 * Math.sin(i * k * 2.7 + n) + (n === 2 ? 0.8 * Math.sin(i * 0.31) : 0))); x.lineTo(1024, 512); x.fill(); });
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
  sheet(2.1, 4, -2.09, 1.5, 1, 'y'); sheet(2.1, 4, 2.09, 1.5, 1, 'y'); sheet(4.4, 2.1, 0, -0.06, 1, 'x'); sheet(4.4, 2.1, 0, 3.05, 1, 'x');
  return g;
}

function makeBee() {
  const art = beeArt(), bee = new THREE.Group(), c = document.createElement('canvas'); c.width = 256; c.height = 64;
  drawBands(c, ['#4a2e18', '#f4bf52', '#f4bf52', '#4a2e18', '#f8cb66', '#f8cb66', '#4a2e18', '#f6c558', '#f6c558']);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const wing = new THREE.MeshBasicMaterial({ color: '#fff6e0', transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false });
  bee.add(new THREE.Mesh(art.ab, new THREE.MeshStandardMaterial({ map, roughness: 0.7 })), new THREE.Mesh(art.front, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })),
    new THREE.Mesh(art.fur, furry(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, color: '#f3c667' }))));
  const wings = [0, 1].map(() => { const w = new THREE.Mesh(art.wing, wing); bee.add(w); return w; });
  bee.scale.setScalar(BEE);
  return { bee, flap: (k: number) => { const a = 0.15 + (k * 0.5 + 0.5) * 0.9; wings[0].rotation.x = -a; wings[1].rotation.x = Math.PI + a; } };
}

const soft = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); };

export async function createRoom(o: { canvas: HTMLCanvasElement; tags: HTMLElement; still: boolean; show?: HTMLElement; near: (name: string | null) => void }) {
  const { room, boxes } = await loadRoom();
  const gl = new THREE.WebGLRenderer({ canvas: o.canvas, antialias: true, powerPreference: 'high-performance' });
  gl.toneMapping = THREE.NoToneMapping; // it's in the picture already
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, 0.03, 40);
  scene.background = new THREE.Color('#1a0f08');
  const { bee, flap } = makeBee(), dot = soft();
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: dot, color: '#000', transparent: true, depthWrite: false }));
  scene.add(outside(), flatWalls(), felt(), room, bee, shade);
  const sun = new THREE.DirectionalLight('#ffe2b0', 2.6); sun.position.set(0.3, 2.6, -2.2); scene.add(sun, new THREE.HemisphereLight('#ffe9cc', '#5a3a20', 1.9));
  // dust in the light from the window, which is half of what tells you how deep a room is
  const MOTES = 90, mote = new Float32Array(MOTES * 3), nth = (k: number) => { const x = Math.sin(k * 91.7 + 13.1) * 43758.5; return x - Math.floor(x); };
  const dust = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(mote, 3)), new THREE.PointsMaterial({ map: dot, size: 0.011, color: '#ffe3ad', transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
  dust.frustumCulled = false; scene.add(dust);

  // ---- what she can't go through ----
  const solid: Box[] = [[-2, 0.84, 0, 2, 0.93, 0.65], ...Object.entries(boxes).filter(([k]) => k !== 'catalogue').map(([, b]) => b)];
  const keepOut = (p: THREE.Vector3, r: number, far: number) => {
    p.set(clamp(p.x, -2 + r, 2 - r), clamp(p.y, r, 2.62 - r), clamp(p.z, 0.04 + r, far));
    for (const [x0, y0, z0, x1, y1, z1] of solid) {
      const d = [p.x - (x0 - r), x1 + r - p.x, p.y - (y0 - r), y1 + r - p.y, p.z - (z0 - r), z1 + r - p.z];
      if (Math.min(...d) <= 0) continue;
      const ways = d.map((v, i) => (i === 4 ? 9 : v)), i = ways.indexOf(Math.min(...ways)); // never into the wall behind
      if (i === 0) p.x -= d[0]; else if (i === 1) p.x += d[1]; else if (i === 2) p.y -= d[2]; else if (i === 3) p.y += d[3]; else p.z += d[5];
    }
    return p;
  };
  const under = (p: THREE.Vector3) => { let y = 0.002; for (const [x0, , z0, x1, y1, z1] of solid) if (p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1 && y1 < p.y) y = Math.max(y, y1 + 0.004); return y; };

  // ---- flying ----
  const HOME = new THREE.Vector3(0, 1.38, 1.75), at = HOME.clone(), v = new THREE.Vector3(), ahead = new THREE.Vector3(), eye = new THREE.Vector3(), want = new THREE.Vector3();
  const aside = new THREE.Vector3(), right = new THREE.Vector3();
  let beside = 0;
  let yaw = 0, pitch = -0.1, vy = 0, vp = 0, W = 1, H = 1, t = 0, head = 0, bank = 0, turning = 0;
  let held: { id: number; x: number; y: number; x0: number; y0: number; at: number; how: 'wait' | 'look' | 'fly' } | null = null;
  let going: { to: THREE.Vector3; yaw: number; pitch: number; name: string | null } | null = null;
  const keys = new Set<string>();
  const way = (out: THREE.Vector3, y = yaw, p = pitch) => out.set(-Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p));
  const free = () => { if (going) { going = null; o.near(null); } };
  /** to a thing, near enough that it fills the screen, looking down on it a little. null: back to the middle */
  const goTo = (name: string | null) => {
    vy = vp = 0;
    if (!name) going = { to: HOME.clone(), yaw: 0, pitch: -0.1, name };
    else {
      const [x0, y0, z0, x1, y1, z1] = boxes[name], c = new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), flat = y1 - y0 < 0.3, p = flat ? -0.85 : -0.28;
      const tall = Math.hypot(y1 - y0, flat ? z1 - z0 : 0), half = Math.tan((cam.fov * Math.PI) / 360), off = Math.max((x1 - x0) / 2 / (half * cam.aspect), tall / 2 / half) * 1.25 + 0.1;
      // she hovers below and to the side, out of the way of what you've come to see
      const to = c.clone().addScaledVector(way(new THREE.Vector3(), 0, p), -(off - BACK));
      going = { to, yaw: 0, pitch: p, name };
    }
    if (o.still) { at.copy(going.to); yaw = going.yaw; pitch = going.pitch; v.set(0, 0, 0); }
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
    if (was.how === 'fly' || e.type === 'pointercancel') return;
    ray.setFromCamera(new THREE.Vector2((e.clientX / W) * 2 - 1, 1 - (e.clientY / H) * 2), cam);
    const hit = ray.intersectObjects(room.children, false)[0];
    if (hit && boxes[hit.object.name]) goTo(hit.object.name);
  };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  c.addEventListener('wheel', (e) => { e.preventDefault(); free(); v.addScaledVector(way(ahead), clamp(-e.deltaY, -60, 60) * 0.012); }, { passive: false });
  const KEYS: Record<string, string> = { ArrowUp: 'on', w: 'on', ArrowDown: 'back', s: 'back', ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ' ': 'up', e: 'up', Shift: 'down', q: 'down' };
  addEventListener('keydown', (e) => { const k = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (!k || e.metaKey || e.ctrlKey || (e.key === ' ' && (e.target as HTMLElement).closest?.('button, a'))) return; e.preventDefault(); keys.add(k); free(); });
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
    const was = yaw;
    if (held?.how === 'wait' && performance.now() - held.at > 200) { held.how = 'fly'; free(); }
    ahead.set(0, 0, 0);
    if (going) {
      // steady all the way in, and slowing to a hover just before she's there
      const gap = want.copy(going.to).sub(at), far = gap.length(), sp = Math.min(TOP * 1.15, far * 2.6);
      v.lerp(gap.multiplyScalar(far > 0.001 ? sp / far : 0), ease(5, dt));
      const k = ease(far > 1 ? 2.2 : 4, dt); yaw += wrap(going.yaw - yaw) * k; pitch += (going.pitch - pitch) * k;
    } else {
      let push = 0, side = 0, rise = 0, dir = 1;
      if (held?.how === 'fly') { side = clamp((held.x / W - 0.5) * 2, -1, 1); rise = clamp((0.5 - held.y / H) * 2, -1, 1); push = 1; }
      if (keys.size) { side += (keys.has('right') ? 0.7 : 0) - (keys.has('left') ? 0.7 : 0); push = Math.max(push, keys.has('on') || keys.has('back') ? 1 : 0); dir = keys.has('back') ? -1 : 1; v.y += ((keys.has('up') ? 1 : 0) - (keys.has('down') ? 1 : 0)) * 3.5 * dt; }
      if (push || side) { // round to where you're pointing, tighter the further off it is
        vy += (-side * Math.abs(side) * 1.9 - vy) * ease(7, dt); vp += ((push && held ? rise * Math.abs(rise) * 1.3 : 0) - vp) * ease(7, dt);
        if (push) { // she makes for the spot under your finger and the view comes round after her
          const k = Math.tan((cam.fov * Math.PI) / 360); way(ahead, yaw - Math.atan(side * k * cam.aspect), clamp(pitch + Math.atan(rise * k), -1.3, 1.3));
          v.lerp(ahead.multiplyScalar(TOP * dir * (dir < 0 ? 0.6 : 1)), ease(3.2, dt));
        }
      }
      if (!push) v.multiplyScalar(1 - ease(2.4, dt));
      if (held?.how !== 'look') { yaw += vy * dt; pitch = clamp(pitch + vp * dt, -1.25, 1.1); if (!push && !side) { const f = 1 - ease(4.5, dt); vy *= f; vp *= f; } }
    }
    at.addScaledVector(v, dt);
    want.copy(at); keepOut(at, ROUND_HER, 2.35);
    if (!going) { if (want.x !== at.x) v.x *= 0.2; if (want.y !== at.y) v.y *= 0.2; if (want.z !== at.z) v.z *= 0.2; } // she slides along it

    // you're behind her and a little over her shoulder
    way(ahead); want.copy(at).addScaledVector(ahead, -BACK); want.y += 0.085 * Math.cos(pitch);
    keepOut(want, ROUND_YOU, 3.4);
    if (o.still || eye.lengthSq() === 0) eye.copy(want); else eye.lerp(want, ease(11, dt));
    cam.position.copy(eye); cam.rotation.set(pitch, yaw, 0, 'YXZ');

    const go = Math.hypot(v.x, v.z), h = o.still ? null : hum(0, t, clamp(go / TOP, 0, 1)), face = go > 0.15 && v.dot(ahead) > 0 ? Math.atan2(-v.x, -v.z) : yaw, k = BEE * 1.1;
    turning += ((wrap(yaw - was) / Math.max(dt, 0.001)) - turning) * ease(8, dt);
    head += wrap(face - head) * ease(7, dt); bank += (clamp(turning * 0.35, -0.9, 0.9) - bank) * ease(8, dt);
    bee.position.set(at.x + (h?.x ?? 0) * k, at.y + (h?.y ?? 0) * k, at.z + (h?.z ?? 0) * k);
    // come to look at something, she hangs down in the corner, out of the way of it
    beside = o.still ? (going?.name ? 1 : 0) : beside + ((going?.name ? 1 : 0) - beside) * ease(4, dt);
    right.set(Math.cos(yaw), 0, -Math.sin(yaw)); aside.crossVectors(right, ahead); // up the screen
    const half = Math.tan((cam.fov * Math.PI) / 360) * BACK;
    bee.position.addScaledVector(right, -beside * Math.min(half * cam.aspect * 0.62, 0.16)).addScaledVector(aside, -beside * half * 0.28);
    bee.rotation.set((h?.roll ?? 0) - bank, head + Math.PI / 2 + (h?.nose ?? 0) * 0.6, clamp(v.y * 0.35, -0.5, 0.5) + 0.12 - go * 0.1, 'YXZ');
    flap(o.still ? 0.2 : Math.sin(t * 150));
    bee.visible = eye.distanceTo(bee.position) > 0.16;
    const floor = under(bee.position), hi = bee.position.y - floor; // her shadow: small and dark when she's close to it
    shade.position.set(bee.position.x + hi * 0.1, floor, bee.position.z + hi * 0.16); shade.scale.setScalar(0.1 + hi * 0.16); (shade.material as THREE.MeshBasicMaterial).opacity = 0.62 * clamp(1 - hi * 0.9, 0.08, 1);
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
  return { goTo, probe: { at, look: (y: number, p: number) => { yaw = y; pitch = p; free(); }, get yaw() { return yaw; }, get pitch() { return pitch; }, info: gl.info, scene } };
}
