// What an outpost's big moment looks like: a ball of bees heating up from red
// to white, and the ring and flash when it goes off. Looks only.
import * as THREE from 'three';

const MOST = 9;
export function createPostEffects() {
  const group = new THREE.Group();
  const soft = (color: string, opacity: number) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const ballGeo = new THREE.SphereGeometry(1, 20, 14), ringGeo = new THREE.RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2);
  const balls = Array.from({ length: MOST }, () => { const m = new THREE.Mesh(ballGeo, soft('#ff5a1a', 0)); m.visible = false; m.renderOrder = 4; group.add(m); return m; });
  const rings = Array.from({ length: MOST }, () => { const m = new THREE.Mesh(ringGeo, soft('#ffb04a', 0)); m.visible = false; m.renderOrder = 4; group.add(m); return { m, t: 9, r: 1 }; });
  const red = new THREE.Color('#ff4a12'), hot = new THREE.Color('#ffe2a0');
  let next = 0;
  return {
    group,
    /** k: 0 just caught, 1 about to go. Under 0 puts it out */
    ball: (i: number, x: number, y: number, z: number, r: number, k: number) => {
      const b = balls[i % MOST], mat = b.material as THREE.MeshBasicMaterial;
      b.visible = k >= 0;
      if (k < 0) return;
      b.position.set(x, y, z);
      b.scale.setScalar(r * (0.75 + 0.25 * k));
      mat.color.copy(red).lerp(hot, k * k);
      mat.opacity = 0.16 + 0.4 * k;
    },
    thump: (x: number, z: number, r: number, colour = '#ffb04a') => {
      const g = rings[next++ % MOST];
      g.t = 0; g.r = r;
      g.m.position.set(x, 0.3, z);
      (g.m.material as THREE.MeshBasicMaterial).color.set(colour);
    },
    update: (dt: number) => rings.forEach((g) => {
      g.t += dt;
      const k = g.t / 0.55;
      g.m.visible = k < 1;
      if (k >= 1) return;
      g.m.scale.setScalar(g.r * (0.3 + 1.2 * (1 - (1 - k) ** 3)));
      (g.m.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - k);
    }),
  };
}
