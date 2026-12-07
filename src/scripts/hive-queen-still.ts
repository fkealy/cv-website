// A still of a queen, for the family tree: the site's own 3D bee, dressed as
// a queen (the long body, the short wings) in her breed's colours, with the
// paint dot a beekeeper puts on her back. Drawn once per breed and dot
// colour, in a small renderer of its own, and kept as a picture.
import * as THREE from 'three';
import { createBee } from './bee';

let gl: { r: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera } | null = null;
const cache = new Map<string, string>();
const SIZE = 256;

const setUp = () => {
  const canvas = document.createElement('canvas');
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1);
  r.setSize(SIZE, SIZE, false);
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#fff4dc', '#2a1a10', 1.4));
  const key = new THREE.DirectionalLight('#fff1d6', 2.8);
  key.position.set(2, 4, 3);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#ffb84a', 2.4);
  rim.position.set(-3, 1.5, -3);
  scene.add(rim);
  // three quarters from the front and above, the way she'd be photographed on the comb
  // aimed at her middle (she's turned, so it's off to one side), with room
  // round her for the hexagon she's shown in
  const camera = new THREE.PerspectiveCamera(33, 1, 0.1, 30);
  camera.position.set(0.95, 3.3, 3.3);
  camera.lookAt(0.4, -0.1, -0.25);
  return { r, scene, camera };
};

/** tint: her breed's colour, laid over the stripes. dot: the paint dot's colour */
export function queenStill(tint: string, dot: string): string {
  const k = `${tint}|${dot}`;
  const had = cache.get(k);
  if (had) return had;
  try {
    gl ??= setUp();
  } catch {
    return ''; // no WebGL to spare: the tree falls back to a drawn crest
  }
  const b = createBee();
  b.abdo.scale.set(1, 1, 1.4);
  b.abdo.position.z -= 0.22;
  b.wings.forEach((w) => { w.pivot.scale.set(w.side * 0.8, 1, 0.8); w.pivot.rotation.z = 0.32 * w.side; });
  const ab = b.abdo.material as THREE.MeshPhysicalMaterial;
  // over the stripes: a dark breed stays dark, a golden one golden
  ab.color.set(tint).multiplyScalar(1.6);
  const fz = (b.body.children[0] as THREE.Mesh).material as THREE.MeshPhysicalMaterial;
  fz.sheenColor.set(tint).lerp(new THREE.Color('#ffe2a0'), 0.5);
  const spot = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 10), new THREE.MeshStandardMaterial({ color: dot, roughness: 0.3 }));
  spot.scale.set(1, 0.35, 1);
  spot.position.set(0, 0.29, 0.02);
  b.body.add(spot);
  b.bee.rotation.y = -1.0; // head to the left, three quarters on
  gl.scene.add(b.bee);
  gl.r.render(gl.scene, gl.camera);
  const url = gl.r.domElement.toDataURL('image/png');
  gl.scene.remove(b.bee);
  b.bee.traverse((x: THREE.Object3D) => { const m = x as THREE.Mesh; m.geometry?.dispose(); });
  cache.set(k, url);
  return url;
}

// The colour a beekeeper paints a queen says the year she was born, by its
// last digit: 1 or 6 white, 2 or 7 yellow, 3 or 8 red, 4 or 9 green, 5 or 0
// blue. Here each generation takes the next colour round.
export const DOTS = [
  { col: '#f4f1ea', name: 'white' },
  { col: '#f2c21d', name: 'yellow' },
  { col: '#e2463a', name: 'red' },
  { col: '#3aa35a', name: 'green' },
  { col: '#3b7be0', name: 'blue' },
];
