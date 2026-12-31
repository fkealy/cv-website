// What models/start-bees.ts draws, in the browser. A cell of comb is EM pixels, as in hive-models.ts it's 1
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { BREEDS } from '../src/scripts/hive/catalogue';
import { bands, beeModels } from '../src/scripts/hive/hive-models';

const EM = 48, W = 208, H = 128, STEPS = 4;
(globalThis as unknown as { go: () => string }).go = () => {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1); r.setSize(W * 4, H * 4, false);
  r.toneMapping = THREE.NeutralToneMapping; r.setClearColor(0, 0);
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.5;
  scene.add(new THREE.HemisphereLight('#ffe6c4', '#3a1a06', 0.9));
  // nearly overhead: they turn every way, and the light mustn't turn with them
  const sun = new THREE.DirectionalLight('#ffeccd', 2.1); sun.position.set(0.5, 0, 6); scene.add(sun);
  const cam = new THREE.OrthographicCamera(-W / 2 / EM, W / 2 / EM, H / 2 / EM, -H / 2 / EM, 0.1, 20);
  cam.position.set(-0.35, 0, 8); cam.lookAt(-0.35, 0, 0);
  const B = BREEDS.buckfast, royal = `#${new THREE.Color(B.col).lerp(new THREE.Color('#d9771c'), 0.55).getHexString()}`;
  const M = new THREE.Matrix4(), HIDE = new THREE.Matrix4().makeScale(0, 0, 0), E = new THREE.Euler();
  const at = (x: number, y: number, z: number, ry = 0, rz = 0) => M.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(E.set(0, ry, rz)), new THREE.Vector3(1, 1, 1));
  const out = document.createElement('canvas'), g = out.getContext('2d')!;
  out.width = W * STEPS; out.height = H * 4;
  const kinds = [['worker', B.col, '#c79a52'], ['worker', '#b87a34', '#a9793f'], ['worker', '#d49a4a', '#d8b26c'], ['queen', royal, '#b5742c']] as const;
  kinds.forEach(([kind, col, fur], row) => {
    const s = beeModels(kind, 1, 14, true), put = (m: THREE.InstancedMesh, l: THREE.Matrix4) => { m.count = 1; m.setMatrixAt(0, l); m.instanceMatrix.needsUpdate = true; };
    bands(s.skin, col, B.band, kind === 'queen');
    for (const m of [...s.thFur, ...s.face]) m.setColorAt(0, new THREE.Color(fur));
    s.dot.setColorAt(0, new THREE.Color('#f4f1ea'));
    scene.add(...s.all);
    for (let i = 0; i < STEPS; i++) {
      const a = Math.sin((i / STEPS) * Math.PI * 2 + 0.6);
      for (const m of [s.ab, ...s.abFur]) put(m, at(-0.24, 0, 0, -0.1, a * 0.03));
      for (const m of [s.th, ...s.thFur]) put(m, at(0, 0, 0.02));
      for (const m of [s.head, ...s.face, ...s.eyes]) put(m, at(0.46, 0, -0.02, 0.12, a * 0.08));
      for (const [m, k] of [[s.legsA, a], [s.legsB, -a]] as const) { const l = new THREE.Matrix4(); l.elements[8] = -k * 0.5; put(m, l); }
      put(s.wings, at(0, 0, 0)); put(s.pollen, HIDE); put(s.mite, HIDE); put(s.dot, kind === 'queen' ? at(0, 0, 0.03) : HIDE);
      r.setSize(W, H, false); r.render(scene, cam);
      g.drawImage(r.domElement, i * W, row * H);
    }
    scene.remove(...s.all);
  });
  return out.toDataURL('image/png');
};
