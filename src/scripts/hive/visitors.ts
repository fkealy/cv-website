// Who else is about of an evening. One of them comes each night, to somewhere
// in the meadow you can fly to, and goes in the field guide when you find it.
// Which one, and where, is worked out from the day, never dice, so nothing here
// can change how a day goes. Over any 5 evenings you'll have had all 5.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bell, leaf, place } from './flower-art';
import { haloTex } from './evening';
import { seeded } from './grass';

export const VISITORS = ['moth', 'hedgehog', 'owl', 'snail', 'keeper'] as const;
export type Visitor = (typeof VISITORS)[number];

/** what you hear before you see it, and what's said when you find it. way: "over to the left" */
export const HINT: Record<Visitor, (way: string) => string> = {
  moth: (w) => `Something pink is at the foxgloves, ${w}.`,
  hedgehog: (w) => `Something's snuffling about in the grass, ${w}.`,
  owl: (w) => `Something white went over, ${w}. It didn't make a sound.`,
  snail: (w) => `Something's left a silver trail in the grass, ${w}.`,
  keeper: (w) => `There's a lantern on the step, ${w}.`,
};
export const MET: Record<Visitor, string> = {
  moth: 'An elephant hawk-moth, having her supper.',
  hedgehog: "A hedgehog. He's after beetles, not bees.",
  owl: "A barn owl. She's listening for voles.",
  snail: "A garden snail. He's got all night.",
  keeper: "The beekeeper's having a mug of tea. They've said good evening.",
};

/** who comes on this evening: all 5 in some order, then all 5 again in another */
export function visitorOn(day: number, seed: number): Visitor {
  const d = Math.max(0, day - 1), rnd = seeded(1 + ((seed * 131 + Math.floor(d / VISITORS.length) * 977) % 2147483600)), bag: Visitor[] = [...VISITORS];
  rnd(); rnd();
  for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
  return bag[d % bag.length];
}

type Opts = { puff: THREE.Texture; still: boolean };
const paint = (g: THREE.BufferGeometry, f: string | ((x: number, y: number, z: number) => THREE.Color)) => {
  const flat = g.index ? g.toNonIndexed() : g, c = new THREE.Color(typeof f === 'string' ? f : '#fff'), p = flat.attributes.position, a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const q = typeof f === 'string' ? c : f(p.getX(i), p.getY(i), p.getZ(i)); a.set([q.r, q.g, q.b], i * 3); }
  flat.setAttribute('color', new THREE.BufferAttribute(a, 3));
  flat.deleteAttribute('uv');
  return flat;
};
const ball = (r: number, x: number, y: number, z: number, hex: string, sx = 1, sy = 1, sz = 1) => paint(new THREE.SphereGeometry(r, 14, 10).scale(sx, sy, sz).translate(x, y, z), hex);
const rod = (a: [number, number, number], b: [number, number, number], r0: number, r1: number, hex: string) => {
  const p = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(p), g = new THREE.CylinderGeometry(r1, r0, d.length(), 8).translate(0, d.length() / 2, 0);
  return paint(g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(p.x, p.y, p.z), hex);
};

export function createVisitors(o: Opts) {
  const group = new THREE.Group(), rnd = seeded(5309);
  group.visible = false;
  const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide });
  const byLamp = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, emissive: new THREE.Color('#5c3414'), emissiveIntensity: 0.55 }); // no real light: one more would mean remaking every material in the meadow
  const mesh = (parts: THREE.BufferGeometry[], mat: THREE.Material = skin) => { const m = new THREE.Mesh(mergeGeometries(parts.map((g) => { const f = g.index ? g.toNonIndexed() : g; f.deleteAttribute('uv'); return f; }))!, mat); m.frustumCulled = false; return m; };
  const glow = (hex: string, size: number) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: hex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); s.scale.setScalar(size); return s; };
  type Made = { g: THREE.Group; tick: (t: number, met: number, dt: number) => void };

  // each faces +x at the origin, and is made the first time it comes
  const MAKE: Record<Visitor, () => Made> = {
    moth: () => {
      const g = new THREE.Group(), stems: THREE.BufferGeometry[] = [], mouths: THREE.Vector3[] = [];
      for (let k = 0; k < 6; k++) {
        const x = [0, 0.42, -0.4, 0.2, -0.2, 0.62][k], z = [0, -0.2, -0.12, 0.34, -0.5, 0.3][k], h = 1.25 - (k % 3) * 0.18;
        stems.push(rod([x, 0, z], [x, h, z], 0.022, 0.01, '#5d7a35'), ...[0, 1.6, 3.1, 4.7].map((a) => leaf(0.42, 0.13, a + k, 0.8).translate(x, 0, z)));
        for (let i = 0; i < 9; i++) {
          const u = i / 9, a = i * 2.2 + k, s = 1 - u * 0.55, y = h * (0.42 + u * 0.56);
          stems.push(...place([bell(0.075 * s, 0.17 * s, i % 2 ? '#c4589c' : '#d873b0', '#f7cfe6')], 0.03, 0, 0, 1.05, -a).map((b) => b.translate(x, y, z)));
          if (i < 6 && Math.sin(a) > 0.1) mouths.push(new THREE.Vector3(x + Math.cos(a) * 0.17 * s, y - 0.07, z + Math.sin(a) * 0.17 * s));
        }
      }
      g.add(mesh(stems));
      const olive = new THREE.Color('#9c9440'), pink = new THREE.Color('#e0688f'), c = new THREE.Color();
      const body = mesh([
        paint(new THREE.SphereGeometry(0.1, 14, 12).scale(1.15, 0.85, 0.9), (x, y, z) => c.copy(olive).lerp(pink, Math.abs(z) > 0.045 && y > -0.02 ? 0.85 : 0)),
        paint(new THREE.ConeGeometry(0.085, 0.36, 12, 5).rotateZ(Math.PI / 2).translate(-0.22, -0.01, 0), (x, y, z) => c.copy(olive).lerp(pink, Math.abs(z) < 0.018 || Math.abs(z) > 0.055 ? 0.8 : 0)),
        ball(0.055, 0.13, 0.01, 0, '#a89c48'), ball(0.018, 0.155, 0.02, 0.04, '#1b1210'), ball(0.018, 0.155, 0.02, -0.04, '#1b1210'),
        rod([0.15, 0.04, 0.02], [0.27, 0.13, 0.09], 0.007, 0.004, '#f3dfe2'), rod([0.15, 0.04, -0.02], [0.27, 0.13, -0.09], 0.007, 0.004, '#f3dfe2'),
        rod([0.17, 0, 0], [0.33, -0.05, 0], 0.005, 0.004, '#4a3a2a'),
      ]);
      const wing = (long: number, wide: number, back: number, hind: boolean) => {
        const s = new THREE.Shape(); s.moveTo(0.06, 0); s.quadraticCurveTo(0.05, long * 0.6, -back, long); s.quadraticCurveTo(-wide * 0.9 - back * 0.3, long * 0.55, -wide, 0.02); s.closePath();
        return paint(new THREE.ShapeGeometry(s, 10).rotateX(Math.PI / 2), (x, y, z) => { const e = z / long; return c.copy(hind ? pink : olive).lerp(hind ? new THREE.Color('#3a1f28') : pink, hind ? (e < 0.4 ? 0.8 : 0) : Math.abs(((x + e * back) / wide + 0.35) * 3.2) % 1 < 0.42 || e > 0.9 ? 0.85 : 0.05); });
      };
      const wings = [1, -1].map((side) => { const w = mesh([wing(0.36, 0.15, 0.16, false), wing(0.22, 0.17, 0.16, true).translate(-0.05, -0.012, 0)]); w.scale.z = side; w.position.set(0.02, 0.04, side * 0.05); return w; });
      const fly = new THREE.Group(); fly.add(body, ...wings); g.add(fly);
      fly.scale.setScalar(1.15);
      let on = 0;
      return { g, tick(t, met) {
        const every = 3.6, n = Math.floor(t / every), k = (t % every) / every, a = mouths[(n * 5) % mouths.length], b = mouths[((n + 1) * 5) % mouths.length];
        const go = o.still ? 0 : THREE.MathUtils.smoothstep(k, 0.72, 1), x = THREE.MathUtils.lerp(a.x, b.x, go), y = THREE.MathUtils.lerp(a.y, b.y, go), z = THREE.MathUtils.lerp(a.z, b.z, go);
        // side on to the view and nose to the bell, hanging in the air a tongue's length off
        const out = 0.34 + Math.sin(go * Math.PI) * 0.35;
        fly.position.set(x + out, y + 0.02 + (o.still ? 0 : Math.sin(t * 5) * 0.012), z + 0.1 + 0.2 * out);
        fly.rotation.set(0, Math.PI - 0.3, 0.12);
        on = o.still ? 0.35 : Math.sin(t * 64) * 0.75 + 0.15;
        wings[0].rotation.x = -on; wings[1].rotation.x = on;
        void met;
      } };
    },
    hedgehog: () => {
      const g = new THREE.Group(), c = new THREE.Color(), spines: THREE.BufferGeometry[] = [], n = new THREE.Vector3(), foot = new THREE.Quaternion(), to = new THREE.Vector3();
      for (let i = 0; i < 520; i++) {
        const y = 1 - (i / 520) * 1.12, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996;
        n.set(Math.cos(a) * r, y, Math.sin(a) * r);
        if (n.x > 0.72 && y < 0.55) continue; // his face
        const s = new THREE.ConeGeometry(0.011, 0.13 + rnd() * 0.04, 4).translate(0, 0.055, 0);
        to.copy(n).add(new THREE.Vector3(-0.75, 0.05, (rnd() - 0.5) * 0.4)).normalize(); // lying back
        s.applyQuaternion(foot.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to)).translate(n.x * 0.36, n.y * 0.25 + 0.25, n.z * 0.27);
        const pale = 0.4 + rnd() * 0.6;
        spines.push(paint(s, (x, yy) => c.set('#3a2a1e').lerp(new THREE.Color('#d9c4a0'), pale * THREE.MathUtils.clamp(yy * 2.2, 0.15, 1))));
      }
      const back = mesh([ball(0.35, 0, 0.25, 0, '#3f2f22', 1, 0.68, 0.75), ...spines]);
      const face = mesh([
        paint(new THREE.ConeGeometry(0.15, 0.34, 14, 4).rotateZ(-Math.PI / 2 - 0.12).translate(0.42, 0.19, 0), (x) => c.set('#8d6d50').lerp(new THREE.Color('#c9a880'), THREE.MathUtils.smoothstep(x, 0.3, 0.52))),
        ball(0.034, 0.6, 0.175, 0, '#17100d'), ball(0.022, 0.46, 0.25, 0.075, '#120c0a'), ball(0.022, 0.46, 0.25, -0.075, '#120c0a'),
        ball(0.007, 0.475, 0.26, 0.085, '#ffffff'), ball(0.007, 0.475, 0.26, -0.085, '#ffffff'),
        ball(0.05, 0.3, 0.34, 0.13, '#7d5f46', 0.5, 1, 1), ball(0.05, 0.3, 0.34, -0.13, '#7d5f46', 0.5, 1, 1),
      ]);
      const feet = [[0.2, 0.13], [0.2, -0.13], [-0.18, 0.13], [-0.18, -0.13]].map(([x, z]) => { const f = mesh([ball(0.045, 0, 0, 0, '#6b4f3a', 1.4, 0.7, 1)]); f.position.set(x, 0.035, z); return f; });
      const all = new THREE.Group(); all.add(back, face, ...feet); g.add(all);
      let way = 0;
      return { g, tick(t, met, dt) {
        const look = met >= 0 && met < 6; // he stops, and has a sniff
        if (!o.still && !look) way += dt * (0.5 + 0.5 * Math.sin(t * 0.7)) * 0.42;
        const a = way * 0.9;
        all.position.set(Math.cos(a) * 1.1, 0.03, Math.sin(a) * 0.6);
        all.rotation.y = -Math.atan2(Math.cos(a) * 0.6, -Math.sin(a) * 1.1);
        const step = o.still ? 0 : way * 26;
        all.position.y += Math.abs(Math.sin(step)) * 0.012;
        feet.forEach((f, i) => { f.position.x = (i < 2 ? 0.2 : -0.18) + Math.sin(step + (i % 3 ? Math.PI : 0)) * 0.05; });
        face.rotation.z = look ? 0.12 + Math.sin(t * 13) * 0.025 : -0.1 + Math.sin(t * 5) * 0.05;
      } };
    },
    owl: () => {
      const g = new THREE.Group(), c = new THREE.Color();
      const buff = '#d9a860';
      const body = mesh([
        paint(new THREE.SphereGeometry(0.2, 16, 12).scale(1.7, 0.85, 0.95), (x, y) => c.set('#fff8ea').lerp(new THREE.Color(buff), THREE.MathUtils.smoothstep(y, 0, 0.08))),
        ball(0.17, 0.33, 0.06, 0, buff, 0.95, 1, 1.1),
        // the heart of a face
        ball(0.095, 0.455, 0.075, 0.062, '#fffaf0', 0.45, 1.2, 0.95), ball(0.095, 0.455, 0.075, -0.062, '#fffaf0', 0.45, 1.2, 0.95),
        ball(0.02, 0.5, 0.085, 0.058, '#120c0a'), ball(0.02, 0.5, 0.085, -0.058, '#120c0a'),
        paint(new THREE.ConeGeometry(0.018, 0.07, 6).rotateZ(Math.PI).translate(0.505, 0.03, 0), '#e6cfae'),
        paint(new THREE.CircleGeometry(0.26, 9, Math.PI - 0.55, 1.1).rotateX(-Math.PI / 2).translate(-0.24, 0.01, 0), (x) => c.set(buff).lerp(new THREE.Color('#fff3da'), Math.sin(x * 60) > 0.2 ? 0.6 : 0)),
      ]);
      const inner = (side: number) => paint(new THREE.PlaneGeometry(0.36, 0.5, 4, 5).rotateX(-Math.PI / 2).translate(0, 0, side * 0.25), (x, y, z) => c.set(buff).lerp(new THREE.Color('#fff3da'), Math.sin(x * 34 + Math.abs(z) * 8) > 0.5 ? 0.45 : 0.08));
      const fan = (side: number) => mesh(Array.from({ length: 7 }, (_, i) => { const a = (i / 6) * 1.25 - 0.18, f = new THREE.CircleGeometry(0.5, 6).scale(0.11, 1, 1).rotateX(-Math.PI / 2).translate(0, 0, side * 0.36).rotateY(-side * a).translate(0.13 - i * 0.045, 0.001 * i, 0); return paint(f, (x, y, z) => c.set(buff).lerp(new THREE.Color('#fff3da'), Math.sin(Math.abs(z) * 24) > 0.45 ? 0.6 : 0.1)); }));
      const arms = [1, -1].map((side) => { const arm = new THREE.Group(), tip = fan(side); arm.add(mesh([inner(side)]), tip); tip.position.z = side * 0.46; arm.position.set(0.05, 0.07, side * 0.12); return { arm, tip, side }; });
      const bird = new THREE.Group(); bird.add(body, ...arms.map((a) => a.arm)); bird.scale.setScalar(1.25); g.add(bird);
      return { g, tick(t) {
        // back and forth over the grass, low, turning at each end
        const a = o.still ? 0.6 : t * 0.42, x = Math.sin(a) * 6.2, z = Math.sin(a * 2) * 1.9, dx = Math.cos(a) * 6.2, dz = Math.cos(a * 2) * 3.8;
        const glide = THREE.MathUtils.smoothstep(Math.sin(t * 0.8), -0.1, 0.5), beat = o.still ? 0.2 : Math.sin(t * 7.5) * (1 - glide * 0.85) * 0.5 + 0.14;
        bird.position.set(x, 1.75 + Math.sin(a * 2 + 1) * 0.3 - beat * 0.08, z);
        bird.rotation.set(0, -Math.atan2(dz, dx), 0);
        bird.rotateX(-THREE.MathUtils.clamp((dx * -Math.sin(a * 2) * 7.6 - dz * -Math.sin(a) * 6.2) / 260, -0.4, 0.4));
        arms.forEach((w) => { w.arm.rotation.x = -w.side * beat; w.tip.rotation.x = -w.side * (o.still ? 0.05 : Math.sin(t * 7.5 - 0.9) * (1 - glide * 0.85) * 0.45 + 0.05); });
      } };
    },
    snail: () => {
      const g = new THREE.Group(), c = new THREE.Color(), shell: THREE.BufferGeometry[] = [];
      // a tube wound in on itself, getting fatter as it comes out
      const TURNS = 3.1, N = 46, cx = 0, cy = 0.36;
      for (let i = 0; i < N; i++) {
        const u = i / (N - 1), a = -u * TURNS * 6.283 - 0.6, R = 0.012 + 0.235 * u ** 1.35, w = 0.02 + 0.125 * u ** 1.1;
        shell.push(paint(new THREE.SphereGeometry(w, 9, 7).scale(1, 1, 1.05).translate(cx + Math.cos(a) * R, cy + Math.sin(a) * R, (1 - u) * 0.1), (x, y, z) => c.set('#c98f4e').lerp(new THREE.Color('#5a3420'), Math.sin(z * 46 + u * 3) > 0.25 ? 0.75 : i % 5 === 0 ? 0.35 : 0)));
      }
      const foot = mesh([paint(new THREE.SphereGeometry(0.1, 16, 10).scale(4, 0.75, 1.15).translate(0.06, 0.07, 0), (x, y) => c.set('#8b7a5a').lerp(new THREE.Color('#c7b48c'), THREE.MathUtils.clamp(y * 8, 0, 1))), rod([0.3, 0.08, 0], [0.47, 0.22, 0], 0.075, 0.055, '#b3a07a'), ball(0.06, 0.48, 0.23, 0, '#b8a57e')]);
      const horns = [1, -1].map((s) => { const h = mesh([rod([0, 0, 0], [0.07, 0.19, s * 0.06], 0.012, 0.009, '#b8a57e'), ball(0.018, 0.07, 0.195, s * 0.06, '#2a1d16'), rod([0.03, -0.03, 0], [0.11, 0, s * 0.03], 0.008, 0.007, '#b8a57e')]); h.position.set(0.5, 0.26, s * 0.03); return h; });
      const all = new THREE.Group(); all.add(mesh(shell), foot, ...horns); all.scale.setScalar(0.95);
      // a big dock leaf to be on, and where he's been
      const dock = paint(leaf(1.5, 0.52, 0, 0.12).scale(1, 0.4, 1).translate(-0.7, 0.12, 0), (x, y, z) => c.set('#6f8f3c').lerp(new THREE.Color('#a9bf62'), Math.abs(z) < 0.025 ? 1 : 0.15 + 0.25 * Math.sin(x * 22 + Math.abs(z) * 20)));
      const trail = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.16).rotateX(-Math.PI / 2).translate(-1.15, 0.2, 0), new THREE.MeshBasicMaterial({ map: o.puff, color: '#dfe9ff', transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
      g.add(mesh([dock, paint(leaf(1.2, 0.42, 2.3, 0.2).scale(1, 0.5, 1).translate(0.3, 0.05, 0.2), '#6b8a3a'), paint(leaf(1.1, 0.4, 4.1, 0.25).scale(1, 0.5, 1).translate(0.1, 0.05, -0.2), '#7a9a45')]), trail, all);
      let x = -0.25;
      return { g, tick(t, met, dt) {
        const shy = met >= 0 ? THREE.MathUtils.smoothstep(met, 0, 0.35) * (1 - THREE.MathUtils.smoothstep(met, 2.4, 4.6)) : 0; // in go his eyes, and out again slowly
        if (!o.still && !shy) x = Math.min(0.3, x + dt * 0.008);
        all.position.set(x, 0.17, 0);
        foot.scale.x = 1 + (o.still ? 0 : Math.sin(t * 1.4) * 0.025);
        horns.forEach((h, i) => { h.scale.setScalar(1 - shy * 0.75); h.rotation.set(0, 0, o.still ? 0 : Math.sin(t * 0.9 + i * 2) * 0.16); });
      } };
    },
    keeper: () => {
      const g = new THREE.Group(), white = '#efe8d8', shade = '#d8cdb6', wood = '#8a6a48';
      const step = mesh([paint(new THREE.BoxGeometry(1.7, 0.2, 0.8).translate(0, 0.5, 0), '#a5835c'), paint(new THREE.BoxGeometry(1.9, 0.26, 0.6).translate(0, 0.13, 0.52), '#94744f'), paint(new THREE.BoxGeometry(0.14, 0.5, 0.7).translate(-0.7, 0.25, 0), wood), paint(new THREE.BoxGeometry(0.14, 0.5, 0.7).translate(0.7, 0.25, 0), wood)]);
      // sat facing +z, elbows on knees
      const sat = mesh([
        ball(0.27, 0, 0.78, -0.05, white, 1.05, 0.75, 0.95), ball(0.25, 0, 1.12, -0.02, white, 1.05, 1.25, 0.85),
        rod([0.13, 0.72, 0.05], [0.16, 0.76, 0.5], 0.125, 0.1, white), rod([-0.13, 0.72, 0.05], [-0.16, 0.76, 0.5], 0.125, 0.1, shade),
        rod([0.16, 0.76, 0.5], [0.17, 0.32, 0.56], 0.1, 0.085, white), rod([-0.16, 0.76, 0.5], [-0.17, 0.32, 0.56], 0.1, 0.085, shade),
        ball(0.11, 0.17, 0.31, 0.63, '#4c5b3a', 0.85, 0.75, 1.5), ball(0.11, -0.17, 0.31, 0.63, '#4c5b3a', 0.85, 0.75, 1.5),
        rod([-0.25, 1.28, 0], [-0.3, 0.98, 0.26], 0.085, 0.075, white), rod([-0.3, 0.98, 0.26], [-0.1, 0.92, 0.46], 0.07, 0.055, white), ball(0.06, -0.08, 0.92, 0.48, '#c98f6b'),
        // the veil, off for the night, on the step beside them
        paint(new THREE.CylinderGeometry(0.34, 0.34, 0.025, 20).translate(-0.62, 0.62, 0.05), '#e3cd97'), paint(new THREE.SphereGeometry(0.17, 14, 8, 0, 6.3, 0, 1.6).translate(-0.62, 0.62, 0.05), '#ead7a6'),
      ]);
      const head = mesh([
        rod([0, -0.12, 0], [0, 0.04, 0], 0.07, 0.07, '#c98f6b'), ball(0.165, 0, 0.14, 0.01, '#d6a07c', 0.95, 1.08, 1),
        ball(0.018, 0.06, 0.16, 0.165, '#2b1c14'), ball(0.018, -0.06, 0.16, 0.165, '#2b1c14'), ball(0.03, 0, 0.12, 0.175, '#cc8f6a', 0.8, 1, 1),
        paint(new THREE.TorusGeometry(0.045, 0.008, 5, 10, 2.2).rotateZ(Math.PI + 0.47).translate(0, 0.09, 0.155), '#8c4a3a'),
        paint(new THREE.SphereGeometry(0.182, 16, 10, 0, 6.3, 0, 1.45).rotateX(-0.25).translate(0, 0.17, -0.012), '#4f6a72'), paint(new THREE.TorusGeometry(0.172, 0.03, 7, 20).rotateX(Math.PI / 2 - 0.25).translate(0, 0.19, -0.01), '#5f7f88'), ball(0.045, 0, 0.36, -0.05, '#e9dfc9'),
      ]);
      head.position.set(0, 1.5, 0.02);
      const arm = new THREE.Group();
      arm.add(mesh([rod([0, 0, 0], [0.09, -0.3, 0.16], 0.085, 0.075, white), rod([0.09, -0.3, 0.16], [-0.08, -0.24, 0.42], 0.07, 0.055, white), ball(0.06, -0.1, -0.23, 0.45, '#c98f6b'), paint(new THREE.CylinderGeometry(0.07, 0.062, 0.15, 14).translate(-0.12, -0.18, 0.5), '#d8573c'), paint(new THREE.CylinderGeometry(0.058, 0.058, 0.01, 14).translate(-0.12, -0.106, 0.5), '#6b3d1d')]));
      arm.position.set(0.25, 1.28, 0);
      const steam = Array.from({ length: 4 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: o.puff, color: '#fff4e4', transparent: true, depthWrite: false, opacity: 0 })); g.add(s); return s; });
      const lantern = mesh([paint(new THREE.CylinderGeometry(0.13, 0.15, 0.05, 10).translate(0.6, 0.625, 0.1), '#3b3a3d'), paint(new THREE.ConeGeometry(0.15, 0.12, 10).translate(0.6, 0.96, 0.1), '#3b3a3d'), ...[0, 1, 2, 3].map((i) => rod([0.6 + Math.cos(i * 1.57 + 0.78) * 0.12, 0.64, 0.1 + Math.sin(i * 1.57 + 0.78) * 0.12], [0.6 + Math.cos(i * 1.57 + 0.78) * 0.12, 0.92, 0.1 + Math.sin(i * 1.57 + 0.78) * 0.12], 0.008, 0.008, '#3b3a3d'))]);
      const flame = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8).scale(0.8, 1.4, 0.8).translate(0.6, 0.76, 0.1), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc46a').multiplyScalar(1.8) }));
      const halo = glow('#ff9a3c', 3); halo.position.set(0.6, 0.78, 0.15);
      g.add(step, sat, head, arm, lantern, flame, halo);
      [step, sat, head, lantern, ...arm.children].forEach((m) => { (m as THREE.Mesh).material = byLamp; });
      return { g, tick(t, met) {
        const every = 7.5, k = (t % every) / every;
        // a sip now and then, and the mug goes up to say hello
        const sip = o.still ? 0 : THREE.MathUtils.smoothstep(k, 0.45, 0.55) * (1 - THREE.MathUtils.smoothstep(k, 0.72, 0.82)), hi = met >= 0 ? THREE.MathUtils.smoothstep(met, 0.1, 0.6) * (1 - THREE.MathUtils.smoothstep(met, 1.8, 2.5)) : 0, up = Math.max(sip * 0.85 * (1 - hi), hi * 0.8);
        arm.rotation.set(-up, 0, 0);
        head.rotation.set(-0.12 * sip + 0.05, met >= 0 && met < 7 ? 0 : Math.sin(t * 0.4) * 0.3, 0);
        const y = 1.28 + Math.sin(up) * 0.5 - 0.1 * Math.cos(up);
        steam.forEach((s, i) => { const q = (t * 0.28 + i / 4) % 1; s.position.set(0.13 + Math.sin(q * 6 + i) * 0.03, y + q * 0.45, 0.45 * Math.cos(up)); s.scale.setScalar(0.06 + q * 0.2); s.material.opacity = Math.sin(q * Math.PI) * 0.35 * (1 - sip); });
        (halo.material as THREE.SpriteMaterial).opacity = 0.5 + (o.still ? 0 : Math.sin(t * 7) * 0.03 + Math.sin(t * 11.3) * 0.03);
      } };
    },
  };
  const made: Partial<Record<Visitor, Made>> = {};
  let who: Visitor | null = null, met = -1, clock = 0;
  const at = { x: 0, z: 0 }, v = new THREE.Vector3();
  return {
    group,
    get who() { return who; },
    /** where it is, for finding it */
    where() { if (who === 'owl' && made.owl) { made.owl.g.children[0].getWorldPosition(v); return { x: v.x, z: v.z }; } return at; },
    /** near enough to have found it */
    near(x: number, z: number) { const p = this.where(); return !!who && met < 0 && Math.hypot(p.x - x, p.z - z) < (who === 'owl' ? 4.2 : 3.4); },
    get met() { return met >= 0; },
    meet() { met = 0; },
    come(w: Visitor, x: number, z: number, turn = 0) {
      this.leave();
      const m = (made[w] ??= MAKE[w]());
      who = w; met = -1; clock = 0; at.x = x; at.z = z;
      m.g.position.set(x, 0, z); m.g.rotation.y = turn; m.g.scale.setScalar(w === 'hedgehog' ? 1.5 : w === 'snail' ? 1.35 : 1.1); group.add(m.g); group.visible = true;
      m.tick(0, -1, 0);
    },
    leave() { group.clear(); group.visible = false; who = null; met = -1; },
    update(dt: number) { if (!who) return; clock += dt; if (met >= 0) met += dt; made[who]!.tick(clock, met, dt); },
  };
}
