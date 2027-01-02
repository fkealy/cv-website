// The beekeeper's shed, drawn: the real room made by models/shed-room.py, with its light already painted on to it.
// It only draws it. Which way you're facing, and everything you can press, are shed.ts.
// The window's left clear, so the meadow behind shows through it.
// It's all in metres from the middle of the room at the height of your eyes: x to the right when you're facing
// the window, y up, and z towards the door.
import * as THREE from 'three';
import { ROOM } from './shed-where';
import { letGo } from './shelf-solid';

const DIR = '/assets/hive/';
type Box = [x0: number, y0: number, z0: number, x1: number, y1: number, z1: number];
type Info = { verts: number; scale: number; parts: Record<string, number>; box: Record<string, Box> };
/** there are 2: dusty, as it's found, and swept */
export type Which = 'bare' | 'room';
/** the bit of bench or wall under a thing, with its shadow on. It was painted apart from the room, so it fades into it at the edges */
function shadowOf(ids: number[], pos: Float32Array, uv: Uint16Array, map: THREE.Texture) {
  const at = ids.map((i) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]]), lo = [0, 1, 2].map((a) => Math.min(...at.map((p) => p[a]))), hi = [0, 1, 2].map((a) => Math.max(...at.map((p) => p[a])));
  const [a, b] = [0, 1, 2].filter((x) => hi[x] - lo[x] > 0.01), g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at.flat(), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(ids.flatMap((i) => [uv[i * 2] / 65535, uv[i * 2 + 1] / 65535]), 2));
  // how far in it is, in metres from each side
  g.setAttribute('side', new THREE.Float32BufferAttribute(at.flatMap((p) => [p[a] - lo[a], hi[a] - p[a], p[b] - lo[b], hi[b] - p[b]]), 4));
  const mat = new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, transparent: true, depthWrite: false });
  mat.onBeforeCompile = (s: { vertexShader: string; fragmentShader: string }) => {
    s.vertexShader = s.vertexShader.replace('void main() {', 'attribute vec4 side; varying vec4 vSide;\nvoid main() { vSide = side;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec4 vSide;\nvoid main() {').replace('#include <map_fragment>', '#include <map_fragment>\n  vec4 away = smoothstep(0.0, 0.07, vSide); diffuseColor.a *= away.x * away.y * away.z * away.w;');
  };
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false;
  return m;
}
async function loadRoom(which: Which) {
  const [info, squeezed, map]: [Info, ArrayBuffer, THREE.Texture] = await Promise.all([
    fetch(`${DIR}room/${which}.json`).then(async (r): Promise<Info> => r.json()),
    fetch(`${DIR}room/${which}.gz.bin`).then((r) => { if (!r.ok) throw new Error('No room'); return r.arrayBuffer(); }),
    new THREE.TextureLoader().loadAsync(`${DIR}room/${which}.webp`),
  ]);
  const raw = await new Response(new Blob([squeezed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const at = new Int16Array(raw, 0, info.verts * 4), uv = new Uint16Array(raw, info.verts * 8, info.verts * 2), idx = new Uint32Array(raw, info.verts * 12);
  const pos = new Float32Array(info.verts * 3);
  for (let i = 0; i < info.verts; i++) { pos[i * 3] = at[i * 4] / info.scale; pos[i * 3 + 1] = at[i * 4 + 2] / info.scale; pos[i * 3 + 2] = -at[i * 4 + 1] / info.scale; }
  // the jars' case in it is only its 2 ends, from when its front was a flat drawing. The real one's shelf-solid.ts, so they go back into the wall
  if (which === 'room') for (let i = 0; i < pos.length; i += 3) if (pos[i] > 1.75 && pos[i] < 1.97 && pos[i + 1] > 0.735 && pos[i + 1] < 2.5 && pos[i + 2] > 1.44 && pos[i + 2] < 2.56) pos[i] = 1.997;
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const P = new THREE.BufferAttribute(pos, 3), U = new THREE.BufferAttribute(uv, 2, true), mat = new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide });
  const room = new THREE.Group();
  let from = 0;
  for (const [name, n] of Object.entries(info.parts)) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', P); g.setAttribute('uv', U); const lies = which === 'bare' && name !== 'room' && name !== 'map' ? 6 : 0; // the last 2 triangles are its shadow
    g.setIndex(new THREE.BufferAttribute(idx.slice(from, from + n - lies), 1)); from += n;
    const m = new THREE.Mesh(g, mat); m.name = name; m.frustumCulled = false; room.add(m);
    if (lies) m.add(shadowOf([...idx.slice(from - lies, from)], pos, uv, map));
  }
  // Blender's y goes into the wall, and up is z
  const boxes = Object.fromEntries(Object.entries(info.box).map(([k, [x0, y0, z0, x1, y1, z1]]) => [k, [x0, z0 - ROOM.eye, -y1 - ROOM.half, x1, z1 - ROOM.eye, -y0 - ROOM.half] as Box]));
  room.position.set(0, -ROOM.eye, -ROOM.half);
  return { room, boxes };
}

/** the dark behind the boards, so the day only comes in at the window */
function felt() {
  const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: '#0b0603', side: THREE.DoubleSide });
  const sheet = (w: number, h: number, x: number, y: number, z: number, turn: 'x' | 'y' | null = null) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); if (turn) m.rotation[turn] = Math.PI / 2; g.add(m); };
  const [l, r, b, t] = [-0.56, 0.56, 1.26, 2.06]; // the window
  sheet(2, 4, l - 1, 1.5, -0.05); sheet(2, 4, r + 1, 1.5, -0.05); sheet(r - l, b + 0.5, 0, (b - 0.5) / 2, -0.05); sheet(r - l, 1.5, 0, t + 0.75, -0.05);
  sheet(4.4, 4, 0, 1.5, 4.1); sheet(4.4, 4, -2.09, 1.5, 2, 'y'); sheet(4.4, 4, 2.09, 1.5, 2, 'y'); sheet(4.4, 4.4, 0, -0.06, 2, 'x'); sheet(4.4, 4.4, 0, 3.05, 2, 'x');
  g.position.set(0, -ROOM.eye, -ROOM.half);
  return g;
}

/** the cobwebs in the dusty one, which are only lines: which wall (turning left from the window), the corner they're in (across, out and up), which way they hang, and how big */
const WEBS: [wall: number, x: number, out: number, up: number, sx: number, sy: number, r: number][] = [
  [0, -0.52, 0.02, 2.02, 1, -1, 0.3], [0, 1.95, 0.05, 2.65, -1, -1, 0.55], [0, -1.95, 0.05, 2.65, 1, -1, 0.42], [2, -0.8, 0.03, 2.14, 1, 1, 0.16], [2, 0.7, 0.05, 2.65, -1, -1, 0.5], [3, 1.96, 0.06, 2.65, -1, -1, 0.5]];
function webs() {
  const at: number[] = [], K = 9;
  for (const [i, x, out, up, sx, sy, r] of WEBS) {
    const t = (i * Math.PI) / 2, c = Math.cos(t), s = Math.sin(t), ang = (j: number) => (Math.PI / 2) * (j / (K - 1));
    const P = (j: number, q: number, sagX = 0, sagY = 0) => { const n = r * q * (1 + 0.13 * Math.sin(j * 2.7)), X = x + sx * (Math.cos(ang(j)) * n - sagX), o = ROOM.half - out - 0.1 * q * (1 - Math.abs(j / (K - 1) - 0.5)); return [X * c - o * s, up + sy * (Math.sin(ang(j)) * n - sagY) - ROOM.eye, -X * s - o * c]; };
    for (let j = 0; j < K; j++) at.push(...P(j, 0.02), ...P(j, 1));
    for (let n = 2; n < 12; n++) { const q = n / 12; for (let j = 0; j < K - 1; j++) { const a = P(j, q), b = P(j + 1, q), m = P(j + 0.5, q, 0.012 * q, 0.012 * q + 0.004); at.push(...a, ...m, ...m, ...b); } }
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#cfc8b8', transparent: true, opacity: 0.3, depthWrite: false }));
}

const soft = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); };

export type Room = Awaited<ReturnType<typeof createRoom>>;
export async function createRoom(canvas: HTMLCanvasElement, still: boolean, which: Which) {
  const { room, boxes } = await loadRoom(which), bare = which === 'bare';
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  gl.toneMapping = THREE.NoToneMapping; // it's in the picture already
  gl.setClearColor(0, 0);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, 0.03, 20);
  scene.add(felt(), room);
  if (bare) scene.add(webs());
  // dust in the light from the window, which is half of what tells you how deep a room is
  const MOTES = bare ? 190 : 90, mote = new Float32Array(MOTES * 3), nth = (k: number) => { const x = Math.sin(k * 91.7 + 13.1) * 43758.5; return x - Math.floor(x); };
  const dust = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(mote, 3)), new THREE.PointsMaterial({ map: soft(), size: 0.011, color: '#ffe3ad', transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
  dust.frustumCulled = false; scene.add(dust);
  let W = 0, H = 0, shelves: THREE.Object3D | null = null;
  return {
    /** where each thing in it is */
    boxes,
    /** it's there, or it isn't */
    show: (name: string, on: boolean) => { const m = room.getObjectByName(name); if (m) m.visible = on; },
    /** the jar shelves, as they are now, on the wall that's this far round to the left */
    shelve: (g: THREE.Object3D, turn: number) => { if (shelves) { scene.remove(shelves); letGo(shelves); } shelves = new THREE.Group().add(g); g.position.z = -ROOM.half; shelves.rotation.y = turn; scene.add(shelves); },
    /** from here, turned this far to the left and up (radians), seeing this much up and down (degrees). t is seconds, for the dust. lens: the picture of it, that much bigger and shifted that many pixels */
    draw: (at: { x: number; y: number; z: number }, yaw: number, pitch: number, fov: number, w: number, h: number, t: number, lens = { k: 1, x: 0, y: 0 }) => {
      if (w !== W || h !== H) { W = w; H = h; gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.setSize(w, h, false); }
      cam.fov = fov; cam.aspect = w / h; cam.updateProjectionMatrix();
      if (lens.k !== 1 || lens.x || lens.y) { cam.projectionMatrix.premultiply(new THREE.Matrix4().set(lens.k, 0, 0, (2 * lens.x) / w, 0, lens.k, 0, (-2 * lens.y) / h, 0, 0, 1, 0, 0, 0, 0, 1)); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); }
      cam.position.set(at.x, at.y, at.z); cam.rotation.set(pitch, yaw, 0, 'YXZ');
      if (!still || !mote[1]) {
        for (let i = 0; i < MOTES; i++) { mote[i * 3] = (nth(i) - 0.5) * 2.4 + Math.sin(t * 0.13 + i) * 0.12; mote[i * 3 + 1] = -0.94 + ((nth(i + 200) * 1.9 + t * (0.006 + nth(i + 90) * 0.01)) % 1.9); mote[i * 3 + 2] = -1.8 + nth(i + 400) * 2 + Math.cos(t * 0.11 + i * 2) * 0.1; }
        dust.geometry.attributes.position.needsUpdate = true;
      }
      gl.render(scene, cam);
    },
    /** a picture of it as it is this moment */
    still: () => { gl.render(scene, cam); const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height; c.getContext('2d')?.drawImage(canvas, 0, 0); return c; },
    gone: () => { gl.dispose(); gl.forceContextLoss(); },
  };
}
