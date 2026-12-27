// A queen's first morning in a place starts at the door, down in the grass with
// the sun coming up, and the bees go out past you into it. Then the view lifts
// up over the hive to where the day's played from. The clock waits for it, and
// any press cuts it short.
import * as THREE from 'three';

const T = 5.6, CUT = 0.9;
const ease = (k: number, a: number, b: number) => THREE.MathUtils.smootherstep(k, a, b);

export function createFirstFlight() {
  let t = -1, from = 0; // from: how much of the way up it had got when it was cut short
  let cut = -1;
  const a = new THREE.Vector3(), eye = new THREE.Vector3(), at = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), m = new THREE.Matrix4();
  return {
    T,
    get on() { return t >= 0; },
    begin() { t = 0; cut = -1; },
    end() { t = -1; },
    /** a press: the rest of the way up at once */
    skip() { if (t >= 0 && cut < 0) { from = ease(t / T, 0.5, 1); cut = 0; } },
    tick(dt: number) {
      if (t < 0) return;
      t += dt;
      if (cut >= 0) cut += dt;
      if (t >= T || cut >= CUT) t = -1;
    },
    /** the light and the pollen are at their best down there: 1, then 0 as it lifts */
    get glow() { return t < 0 ? 0 : 1 - this.lift; },
    get lift() { return t < 0 ? 1 : cut >= 0 ? from + (1 - from) * ease(cut / CUT, 0, 1) : ease(t / T, 0.5, 1); },
    /** how far out of the door the nth of so many bees has got, 0 to 1 */
    out(i: number, n: number) { return t < 0 ? 1 : cut >= 0 ? 1 : ease((t - 0.7 - i * Math.min(0.2, 2 / Math.max(1, n))) / 1.5, 0, 1); },
    /** moves the camera, which is already where the day's played from */
    view(camera: THREE.PerspectiveCamera) {
      if (t < 0) return;
      const k = Math.min(1, t / T), l = this.lift;
      // beside the door, creeping out along the grass, then up and back over the hive
      a.set(1.15 - k * 0.2, 0.62 + k * 0.2, -0.15 - ease(k, 0, 0.7) * 1.1);
      eye.copy(camera.position);
      const over = Math.sin(Math.PI * Math.min(1, l * 1.15)) * 0.9; // clear of the lid
      camera.position.lerpVectors(a, eye, l);
      camera.position.y += over;
      at.set(-1.6, 0.9, -11);
      q.setFromRotationMatrix(m.lookAt(a, at, up));
      camera.quaternion.copy(q.slerp(camera.quaternion, ease(l, 0, 0.95)));
      camera.updateMatrixWorld();
    },
  };
}
