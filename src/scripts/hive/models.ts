// The things made in Blender: the National hive and the bramble. The scripts
// that make them are in models/ at the top of the project, and what they write
// is in public/assets/hive/models/. They come with their shape and their colours,
// shaded in the hollows; the wood grain, the sun and the wind are the game's own.
//
// If they don't arrive, the game has a plainer one of each made in code.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { surfaced } from './surface';

export type Models = { hive: Record<string, THREE.BufferGeometry>; bramble: THREE.BufferGeometry };

const WAIT = 6000; // ms. Nobody should sit looking at the dark for a nicer hive

export async function loadModels(): Promise<Models | undefined> {
  const loader = new GLTFLoader();
  const parts = async (name: string) => {
    const out: Record<string, THREE.BufferGeometry> = {};
    (await loader.loadAsync(`/assets/hive/models/${name}.glb`)).scene.traverse((m: THREE.Object3D) => { if (m instanceof THREE.Mesh) out[m.name] = m.geometry; });
    return out;
  };
  const all = Promise.all([parts('hive'), parts('bramble')]).then(([hive, b]) => (hive.wood && hive.metal && hive.door && b.bramble ? { hive, bramble: b.bramble } : undefined));
  return Promise.race([all, new Promise<undefined>((r) => setTimeout(r, WAIT))]).catch(() => undefined);
}

let mats: Record<string, THREE.Material> | undefined;
/** a National to stand somewhere. Its shapes are copies, since the game clears away what it's finished with */
export function nationalFrom(parts: Models['hive'], door: THREE.Material) {
  mats ??= {
    wood: surfaced(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }), 'wood', { scale: 0.8, bump: 0.16, ao: 0.5, foot: 0.3, rim: 0.4 }),
    metal: surfaced(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.25 }), 'plain', { scale: 1.6, bump: 0.12, ao: 0.4, rim: 0.4 }),
  };
  const g = new THREE.Group();
  for (const [name, geo] of Object.entries(parts)) g.add(new THREE.Mesh(geo.clone(), mats[name] ?? door));
  return g;
}
