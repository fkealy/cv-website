// Getting the graphics ready before they're wanted. The first time a browser
// draws a material it has to build it, and Safari takes about a fifth of a
// second over each. Asked for one at a time, as they're drawn, that's a black
// screen and then a freeze on the way into the meadow. Asked for all at once,
// they're built side by side while the page carries on.
import * as THREE from 'three';
import type { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';

const LONGEST = 20000; // ms. Then draw anyway, and let it build what's left as it goes

export function createWarm(renderer: THREE.WebGLRenderer, composer: EffectComposer) {
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), shape = new THREE.PlaneGeometry(2, 2);
  /** asks for everything in a scene, for drawing into target. What comes back is what to wait for */
  const ask = (scene: THREE.Object3D, camera: THREE.Camera, target: THREE.WebGLRenderTarget | null) => {
    const was = renderer.getRenderTarget();
    renderer.setRenderTarget(target); // what it's drawn into is part of what gets built
    const mats = [...renderer.compile(scene, camera)];
    renderer.setRenderTarget(was);
    return mats;
  };
  const built = (m: THREE.Material) => {
    const p = (renderer.properties.get(m) as { currentProgram?: { isReady(): boolean } }).currentProgram;
    return !p || p.isReady();
  };
  const wait = (mats: THREE.Material[]) => new Promise<void>((done) => {
    const by = performance.now() + LONGEST;
    const look = () => { mats = mats.filter((m) => !built(m)); if (!mats.length || performance.now() > by) done(); else setTimeout(look, 30); };
    look();
  });
  const scenes = new WeakMap<THREE.Object3D, { ready: boolean }>();
  return {
    /** the effects over the top: the ones drawn into a picture first, and the last, which goes to the screen */
    effects(mats: THREE.Material[], last: THREE.Material) {
      const sheet = (m: THREE.Material[]) => { const s = new THREE.Scene(); m.forEach((x) => s.add(new THREE.Mesh(shape, x))); return s; };
      return wait([...ask(sheet(mats), flat, composer.readBuffer), ...ask(sheet([last]), flat, null)]);
    },
    /** start on a scene, if it isn't already */
    scene(scene: THREE.Scene, camera: THREE.Camera) {
      let s = scenes.get(scene);
      if (!s) {
        const mats = ask(scene, camera, composer.readBuffer);
        s = { ready: mats.every(built) };
        scenes.set(scene, s);
        if (!s.ready) { const it = s; wait(mats).then(() => { it.ready = true; }); }
      }
      return s;
    },
  };
}
