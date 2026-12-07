// The hive: a National, the standard British hive. A stand, a floor with a
// landing board, one brood box and a roof that lifts off. Under the roof are
// the top bars of the frames and, on the first day, the queen's cage. One
// frame lifts out to show the comb and the dance.
//
// Facing: `a` is the way the entrance looks, as an angle from north (-z)
// towards east (+x). The front of the box is its local -z.
import * as THREE from 'three';
import { createBee } from '../bee';

const W = 1.0, BOX_H = 0.62, STAND_H = 0.5, FLOOR_H = 0.08;
export const HIVE_TOP = STAND_H + FLOOR_H + BOX_H;
export const ENTRANCE_Y = STAND_H + FLOOR_H + 0.03;

const wood = (hex: string, rough = 0.75) => new THREE.MeshStandardMaterial({ color: hex, roughness: rough });

// comb, drawn: capped honey along the top, capped brood in an arc under it,
// open cells round the edge glinting with nectar
const combTex = (() => {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 600;
  const x = c.getContext('2d')!;
  x.fillStyle = '#6b4210';
  x.fillRect(0, 0, c.width, c.height);
  const R = 9, dx = R * Math.sqrt(3), dy = R * 1.5;
  for (let row = 0, y = R; y < c.height + R; row++, y += dy) {
    for (let cx = (row % 2) * dx * 0.5; cx < c.width + dx; cx += dx) {
      const u = cx / c.width, v = y / c.height;
      const brood = ((u - 0.5) / 0.42) ** 2 + ((v - 0.66) / 0.36) ** 2 < 1;
      const honey = v < 0.3 - Math.sin(u * Math.PI) * 0.06;
      x.beginPath();
      for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + (k * Math.PI) / 3; x.lineTo(cx + Math.cos(a) * (R - 1.2), y + Math.sin(a) * (R - 1.2)); }
      x.closePath();
      const j = Math.random();
      x.fillStyle = honey ? (j < 0.85 ? '#f3dc9a' : '#d79a2a') : brood ? (j < 0.88 ? '#c8935a' : '#2a1606') : j < 0.5 ? '#b8741c' : '#2a1606';
      x.fill();
      x.strokeStyle = '#e7c278';
      x.lineWidth = 1.4;
      x.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
})();

const meshTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d')!;
  x.fillStyle = 'rgba(40,40,40,0.25)'; x.fillRect(0, 0, 64, 64);
  x.strokeStyle = '#c8ccd0'; x.lineWidth = 2;
  for (let i = 0; i <= 64; i += 8) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 64); x.moveTo(0, i); x.lineTo(64, i); x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1); return t;
})();

export function createHive(scene: THREE.Scene) {
  const root = new THREE.Group();
  const cedar = wood('#b9824c'), dark = wood('#6e4a2a'), leg = wood('#4a3524', 0.9);
  const shadows = (o: THREE.Object3D) => o.traverse((m: THREE.Object3D) => { if ((m as THREE.Mesh).isMesh) { m.castShadow = true; m.receiveShadow = true; } });

  // the stand: four legs
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, STAND_H, 0.08), leg);
    l.position.set(sx * 0.42, STAND_H / 2, sz * 0.42);
    root.add(l);
  }
  // the floor, and the landing board out the front
  const floor = new THREE.Mesh(new THREE.BoxGeometry(W + 0.04, FLOOR_H, W + 0.04), dark);
  floor.position.y = STAND_H + FLOOR_H / 2;
  const board = new THREE.Mesh(new THREE.BoxGeometry(W * 0.8, 0.04, 0.32), dark);
  board.position.set(0, STAND_H + 0.02, -W / 2 - 0.15);
  board.rotation.x = -0.12;
  root.add(floor, board);
  // the brood box, with an entrance slot at the bottom of the front
  const box = new THREE.Mesh(new THREE.BoxGeometry(W, BOX_H, W), cedar);
  box.position.y = STAND_H + FLOOR_H + BOX_H / 2;
  root.add(box);
  const slot = new THREE.Mesh(new THREE.BoxGeometry(W * 0.55, 0.05, 0.02), new THREE.MeshBasicMaterial({ color: '#0c0703' }));
  slot.position.set(0, ENTRANCE_Y, -W / 2 - 0.005);
  root.add(slot);
  // hand holds on the sides
  for (const s of [-1, 1]) {
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.06, 0.3), dark);
    h.position.set((s * W) / 2 + s * 0.005, STAND_H + FLOOR_H + BOX_H * 0.7, 0);
    root.add(h);
  }

  // inside the top: dark, with the top bars of eleven frames, cold way (front to back)
  const inside = new THREE.Group();
  inside.position.y = HIVE_TOP;
  const well = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.92, W * 0.92).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#140c05' }));
  well.position.y = -0.04;
  inside.add(well);
  const bars: THREE.Mesh[] = [];
  for (let i = 0; i < 11; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.025, W * 0.98), wood('#d8b480', 0.8));
    b.position.set(-0.4 + i * 0.08, -0.01, 0);
    inside.add(b);
    bars.push(b);
  }
  root.add(inside);

  // the queen's cage, on the top bars: wood at the ends, mesh on top, a cork in one end
  const cage = new THREE.Group();
  const cageBody = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.1), wood('#e2c9a0'));
  const cageMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.08).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: meshTex, transparent: true }));
  cageMesh.position.y = 0.031;
  const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.05, 10).rotateZ(Math.PI / 2), wood('#a86a3a', 0.95));
  cork.position.set(0.15, 0, 0);
  cage.add(cageBody, cageMesh, cork);
  cage.position.set(0.04, HIVE_TOP + 0.03, 0.05);
  cage.rotation.y = 0.35;
  root.add(cage);
  // the queen herself: the site's bee, long-bodied, short-winged, with a white dot
  const queen = createBee();
  queen.abdo.scale.set(1, 1, 1.4);
  queen.abdo.position.z -= 0.22;
  queen.wings.forEach((w) => { w.pivot.scale.set(w.side * 0.8, 1, 0.8); w.pivot.rotation.z = 0.32 * w.side; });
  (queen.abdo.material as THREE.MeshPhysicalMaterial).color.set('#4a3a2a').multiplyScalar(1.6); // a black bee: dark
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 10), new THREE.MeshStandardMaterial({ color: '#f4f1ea', roughness: 0.3 }));
  dot.scale.set(1, 0.35, 1);
  dot.position.set(0, 0.29, 0.02);
  queen.body.add(dot);
  queen.bee.scale.setScalar(0.068); // about half as long again as a worker
  queen.bee.rotation.y = -Math.PI / 2; // head toward the cork end (+x in the cage)
  queen.bee.position.set(-0.02, 0.012, 0);
  cage.add(queen.bee);

  // the roof: lifts off and is laid against the side
  const roof = new THREE.Group();
  const roofBody = new THREE.Mesh(new THREE.BoxGeometry(W + 0.12, 0.2, W + 0.12), cedar);
  roofBody.position.y = 0.1;
  const roofTop = new THREE.Mesh(new THREE.BoxGeometry(W + 0.14, 0.02, W + 0.14), new THREE.MeshStandardMaterial({ color: '#9aa0a4', roughness: 0.35, metalness: 0.6 }));
  roofTop.position.y = 0.21;
  roof.add(roofBody, roofTop);
  roof.position.y = HIVE_TOP;
  root.add(roof);

  // one frame, lifted out for a look at the comb: wood round a sheet of comb
  const frame = new THREE.Group();
  const comb = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.7), new THREE.MeshStandardMaterial({ map: combTex, roughness: 0.55, side: THREE.DoubleSide }));
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.05, 0.05), wood('#d8b480'));
  top.position.y = 0.37;
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.74, 0.05), wood('#d8b480'));
  sideL.position.x = -0.62;
  const sideR = sideL.clone(); sideR.position.x = 0.62;
  const bottom = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.03, 0.05), wood('#d8b480'));
  bottom.position.y = -0.365;
  frame.add(comb, top, sideL, sideR, bottom);
  frame.visible = false;
  root.add(frame);

  shadows(root);
  root.visible = false;
  scene.add(root);

  // ---- placement and facing ----
  let face = 0;
  const setFace = (a: number) => { face = a; root.rotation.y = -a; };
  const place = (x: number, z: number) => { root.position.set(x, 0, z); root.visible = true; };
  /** world point in front of the entrance, `d` out and `y` up */
  const front = (d: number, y = ENTRANCE_Y, out = new THREE.Vector3()) => out.set(root.position.x + Math.sin(face) * (W / 2 + d), y, root.position.z - Math.cos(face) * (W / 2 + d));
  const toWorld = (p: THREE.Vector3) => root.localToWorld(p);

  // ---- the lid, the cork and the frame, each eased towards where it's going ----
  let lid = 0, lidTo = 0, lift = 0, liftTo = 0, corkOut = 0, corkTo = 0;
  const update = (dt: number, t: number) => {
    lid += (lidTo - lid) * Math.min(1, dt * 3);
    const k = lid;
    // up, over to the side, and down leaning against the box
    roof.position.set(k * (W * 0.95), HIVE_TOP + Math.sin(k * Math.PI) * 0.6 - k * (HIVE_TOP - 0.62), k * 0.2);
    roof.rotation.z = -k * 1.35;
    lift += (liftTo - lift) * Math.min(1, dt * 2.5);
    frame.visible = lift > 0.02;
    // up out of the box and turned square to the keeper, who stands behind the hive, out of the bees' flight path
    frame.position.set(-0.4 + 5 * 0.08, HIVE_TOP - 0.3 + lift * 0.95, lift * 0.25);
    frame.rotation.y = (1 - lift) * (Math.PI / 2);
    bars[5].visible = lift < 0.1;
    corkOut += (corkTo - corkOut) * Math.min(1, dt * 6);
    cork.position.set(0.15 + corkOut * 0.25, corkOut * 0.12 * Math.sin(Math.min(1, corkOut) * Math.PI) , corkOut * 0.05);
    cork.rotation.y = corkOut * 2;
    void t;
  };

  return {
    root, cage, queen, frame, comb, roof,
    setFace, place, front, toWorld, update,
    get face() { return face; },
    openLid: (o = true) => { lidTo = o ? 1 : 0; },
    liftFrame: (o = true) => { liftTo = o ? 1 : 0; },
    pullCork: () => { corkTo = 1; },
    /** the comb's face, in world space: centre and normal, for the camera */
    combView: (out = new THREE.Vector3()) => frame.localToWorld(out.set(0, 0, 0)),
  };
}
export type Hive = ReturnType<typeof createHive>;
