// What each bee's carrying home: pollen in the baskets on her back legs, which
// grow in the flower's own colour, and nectar inside her, which swells her and
// turns her bands to amber. Only looks: how much there is of either is counted
// in the game, and nothing here is saved.
import * as THREE from 'three';

/** what colour each flower's pollen is once it's packed */
export const POLLEN: Record<string, string> = {
  poppies: '#38344a', dandelions: '#f99a33', gorse: '#c0663c', willowherb: '#4a63b0', daisies: '#f0b81e', borage: '#8593a5', bramble: '#cfcdc4', clover: '#8a4a26',
  heather: '#bdb4a2', rape: '#f5e23a', apple: '#d6db74', ivy: '#e6b830', lavender: '#e3bd4e', foxgloves: '#e8deb0', knapweed: '#d9e8a0',
};
const LEG = [-0.125, -0.25, 0.155]; // where the baskets are on her (bee-art.ts)
const WAIST = new THREE.Matrix4().makeTranslation(-0.06, 0, 0), BACK = new THREE.Matrix4().makeTranslation(0.06, 0, 0);

type Load = { n: number; p: number; col: THREE.Color };
/** how full she looks, 0 to 1: quick to show, and never quite done, so a long morning still shows */
export const fullOf = (amount: number, half: number) => 1 - Math.pow(0.5, amount / half);
const NECTAR = 1.8, GRAINS = 0.45; // how much of each makes her look half full

export function createLoads(cap: number) {
  // a lump of grains, not a ball bearing
  const geo = new THREE.IcosahedronGeometry(1, 2), p = geo.attributes.position as THREE.BufferAttribute, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    v.multiplyScalar(1 + 0.07 * Math.sin(v.x * 9 + 1) * Math.sin(v.y * 11) * Math.sin(v.z * 10 + 2) + 0.05 * Math.sin(v.x * 4 + v.z * 3));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.9 }), cap * 2);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 6).fill(1), 3);
  mesh.count = 0;
  mesh.frustumCulled = false;
  const has = new WeakMap<object, Load>(), m = new THREE.Matrix4(), c = new THREE.Color(), white = new THREE.Color(1, 1, 1);
  const of = (who: object) => { let l = has.get(who); if (!l) has.set(who, (l = { n: 0, p: 0, col: new THREE.Color('#f2b330') })); return l; };
  return {
    mesh,
    /** she's had this much nectar and pollen off a flower */
    take(who: object, nectar: number, pollen: number, flower: string) {
      const l = of(who);
      l.n += nectar;
      if (pollen > 0) { l.p += pollen; l.col.lerp(c.set(POLLEN[flower] ?? '#f2b330'), Math.min(1, (pollen / l.p) * 1.5)); }
    },
    /** back home, it's all taken off her. all: at once */
    empty(who: object, dt: number, all = false) { const l = has.get(who); if (l) { const k = all ? 0 : Math.exp(-dt * 1.7); l.n *= k; l.p *= k; if (l.n + l.p < 0.01) has.delete(who); } },
    /** how weighed down she is, 0 to 1 */
    heavy(who: object) { const l = has.get(who); return l ? Math.max(fullOf(l.n, NECTAR), fullOf(l.p, GRAINS) * 0.7) : 0; },
    /** dress bee i, who's been put at `at`. who: null for one with nothing on her */
    dress(i: number, at: THREE.Matrix4, who: object | null, ab: THREE.InstancedMesh) {
      const l = who ? has.get(who) : undefined, n = l ? fullOf(l.n, NECTAR) : 0, k = l ? fullOf(l.p, GRAINS) : 0;
      if (n > 0.01) ab.setMatrixAt(i, m.copy(at).multiply(WAIST).scale(v.set(1 + 0.2 * n, 1 + 0.3 * n, 1 + 0.3 * n)).multiply(BACK));
      ab.setColorAt(i, n > 0.01 ? c.setRGB(1 + 0.9 * n, 1 + 0.35 * n, 1 - 0.35 * n) : white);
      // held out to the sides, so they show from behind her too
      for (const s of [0, 1]) {
        const r = k > 0.02 ? 0.035 + 0.085 * k : 0;
        m.makeTranslation(LEG[0], LEG[1] + r * 0.5, (s ? -1 : 1) * (LEG[2] + r * 1.1)).premultiply(at).scale(v.set(r * 1.35, r, r * 0.85));
        mesh.setMatrixAt(i * 2 + s, m);
        if (l) mesh.setColorAt(i * 2 + s, l.col);
      }
    },
    /** they're all dressed: this many */
    done(n: number) { mesh.count = n * 2; mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor!.needsUpdate = true; },
    look: (who: object) => has.get(who),
  };
}
