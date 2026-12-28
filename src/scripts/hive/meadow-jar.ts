// The season's jar, stood in the grass by the hive. Each day's honey pours into
// it, everything bought comes out of it, and the lines on the glass are the
// winter's food and the next size up. At the harvest it's this one you fill.
import * as THREE from 'three';

const TALL = 0.86, WIDE = 0.36, FOOT = 0.05;

export function createMeadowJar() {
  const group = new THREE.Group();
  // round shoulders and a neck, the same shape as the ones on the shelf
  const side = [[0, 0], [0.31, 0], [0.36, 0.05], [0.36, 0.7], [0.33, 0.8], [0.27, 0.86], [0.27, 0.96]].map(([x, y]) => new THREE.Vector2(x, y));
  const glass = new THREE.Mesh(new THREE.LatheGeometry(side, 40), new THREE.MeshStandardMaterial({ color: '#dcebea', transparent: true, opacity: 0.2, roughness: 0.04, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 2.4 }));
  glass.renderOrder = 3;
  const honeyMat = new THREE.MeshStandardMaterial({ color: '#c98200', roughness: 0.16, emissive: new THREE.Color('#7a4a00'), emissiveIntensity: 0.4 });
  const honey = new THREE.Mesh(new THREE.CylinderGeometry(WIDE - 0.03, WIDE - 0.045, 1, 36), honeyMat);
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.1, 36), new THREE.MeshStandardMaterial({ color: '#c9a35a', roughness: 0.35, metalness: 0.6 }));
  lid.position.y = 1;
  // a mark: a painted ring round the glass
  const ring = (col: string) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(WIDE + 0.004, 0.009, 8, 48), new THREE.MeshBasicMaterial({ color: col }));
    m.rotation.x = Math.PI / 2;
    group.add(m);
    return m;
  };
  const winter = ring('#f2efe8'), goal = ring('#f5b942');
  group.add(honey, lid, glass);
  let shown = 0, to = 0;
  const lay = () => {
    const h = Math.max(0.004, shown * (TALL - FOOT));
    honey.scale.y = h;
    honey.position.y = FOOT + h / 2;
    honey.visible = shown > 0.004;
  };
  lay();
  return {
    group,
    /** level and line: 0 to 1, up the glass */
    set: (level: number, line: number, now = false) => {
      to = level;
      winter.position.y = FOOT + line * (TALL - FOOT);
      goal.position.y = FOOT + (TALL - FOOT);
      if (now) { shown = to; lay(); }
    },
    update: (dt: number) => {
      if (Math.abs(to - shown) < 0.0005) return;
      shown += (to - shown) * (1 - Math.exp(-dt * 2.6));
      lay();
    },
    /** the top of the honey, for what's said beside it */
    get top() { return group.position.y + TALL * group.scale.y; },
  };
}
