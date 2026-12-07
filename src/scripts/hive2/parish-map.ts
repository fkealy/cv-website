// The parish, printed: the map you rise into when you pull up out of the
// meadow, in the same inks as the cards. It draws parish-data.ts and nothing
// else, so it matches the land you fly over. The sheet prints in from the
// edges as you rise; ink dots run the flight lines, out and back.
import * as THREE from 'three';
import { HALF, RANGE, M_PER_U, blooming, mid, type ParishData, type Route } from './parish-data';

const TEX = 2048;
const PX = TEX / (HALF * 2); // canvas pixels per unit

const PAPER = '#efeae0', INK = '#141013', AMBER = '#f7c21b', ORANGE = '#f0612a', BLUE = '#3d6fa6';
const DISPLAY = '"Big Shoulders Display", "Arial Narrow", sans-serif', BODY = '"Archivo", "Helvetica Neue", sans-serif';

export function createParishMap(scene: THREE.Scene, data: ParishData) {
  const { cells, village: VILLAGE, common: COMMON, woods, brook: stream, forage } = data;
  const [WOOD, WOOD2] = woods;
  // the paper's own grain is the only thing drawn at random
  let seed = 77;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const rand = (a: number, b: number) => a + rnd() * (b - a);

  // ---------------- the print ----------------
  const base = document.createElement('canvas');
  base.width = base.height = TEX;
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = TEX;
  const tex = new THREE.CanvasTexture(sheet);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const P = (x: number, z: number) => [(x + HALF) * PX, (z + HALF) * PX] as const;
  const poly = (g: CanvasRenderingContext2D, pts: { x: number; z: number }[]) => { g.beginPath(); pts.forEach((p, i) => { const [x, y] = P(p.x, p.z); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.closePath(); };
  const dots = (g: CanvasRenderingContext2D, colour: string, step: number, r: number) => {
    const t = document.createElement('canvas'); t.width = t.height = step;
    const c = t.getContext('2d')!; c.fillStyle = colour;
    c.beginPath(); c.arc(step / 2, step / 2, r, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.arc(step, 0, r, 0, Math.PI * 2); c.arc(0, step, r, 0, Math.PI * 2); c.arc(step, step, r, 0, Math.PI * 2); c.fill();
    return g.createPattern(t, 'repeat')!;
  };
  const lines = (g: CanvasRenderingContext2D, colour: string, step: number, w: number) => {
    const t = document.createElement('canvas'); t.width = t.height = step;
    const c = t.getContext('2d')!; c.strokeStyle = colour; c.lineWidth = w;
    c.beginPath(); c.moveTo(0, step / 2); c.lineTo(step, step / 2); c.stroke();
    return g.createPattern(t, 'repeat')!;
  };
  const wobble = (g: CanvasRenderingContext2D, ax: number, az: number, bx: number, bz: number, amp: number) => {
    const n = Math.max(2, Math.ceil(Math.hypot(bx - ax, bz - az) / 6));
    const nx = -(bz - az), nz = bx - ax, l = Math.hypot(nx, nz) || 1;
    for (let k = 0; k <= n; k++) {
      const u = k / n, w = Math.sin(u * Math.PI) * Math.sin(u * 17 + ax) * amp;
      const [x, y] = P(ax + (bx - ax) * u + (nx / l) * w, az + (bz - az) * u + (nz / l) * w);
      if (k) g.lineTo(x, y); else g.moveTo(x, y);
    }
  };
  const label = (g: CanvasRenderingContext2D, text: string, x: number, z: number, size: number, font = DISPLAY, colour = INK, weight = 800, track = 0.12) => {
    const [px, py] = P(x, z);
    g.font = `${weight} ${size}px ${font}`;
    g.fillStyle = colour; g.textAlign = 'center'; g.textBaseline = 'middle';
    (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${size * track}px`;
    g.fillText(text, px, py);
    (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '0px';
  };
  const blob = (g: CanvasRenderingContext2D, x: number, z: number, r: number, lumps = 9, jag = 0.22) => {
    g.beginPath();
    for (let k = 0; k <= lumps * 4; k++) {
      const a = (k / (lumps * 4)) * Math.PI * 2, rr = r * (1 + Math.sin(a * lumps + x) * jag * 0.5 + Math.sin(a * 3 + z) * jag * 0.5);
      const [px, py] = P(x + Math.cos(a) * rr, z + Math.sin(a) * rr);
      if (k) g.lineTo(px, py); else g.moveTo(px, py);
    }
    g.closePath();
  };

  const drawBase = () => {
    seed = 77;
    const g = base.getContext('2d')!;
    g.fillStyle = PAPER; g.fillRect(0, 0, TEX, TEX);
    // the paper's tooth
    for (let i = 0; i < 26000; i++) { g.fillStyle = `rgba(20,16,19,${rand(0.015, 0.05)})`; g.fillRect(rand(0, TEX), rand(0, TEX), rand(0.6, 1.6), rand(0.6, 1.6)); }
    g.globalCompositeOperation = 'multiply';
    // fields: grazing in a light green tint, crops ploughed in lines, each its own way
    for (const c of cells) {
      if (c.kind === 'none') continue;
      poly(g, c.pts);
      g.save(); g.clip();
      if (c.kind === 'pasture') { g.fillStyle = 'rgba(79,122,60,0.16)'; g.fill(); }
      else {
        const [cx, cy] = P(c.cx, c.cz);
        g.translate(cx, cy); g.rotate(c.ang); g.translate(-cx, -cy);
        g.fillStyle = lines(g, c.kind === 'arable' ? 'rgba(79,122,60,0.34)' : c.kind === 'rape' ? 'rgba(247,194,27,0.42)' : 'rgba(79,122,60,0.5)', c.kind === 'beans' ? 7 : 9, 1.6);
        g.fillRect(cx - 400, cy - 400, 800, 800);
      }
      g.restore();
    }
    // hedges along the field edges, with a tree here and there
    g.strokeStyle = 'rgba(79,122,60,0.85)'; g.lineWidth = 3.2; g.lineCap = 'round';
    for (const h of data.hedges) { g.beginPath(); wobble(g, h.a.x, h.a.z, h.b.x, h.b.z, 1.5); g.stroke(); }
    g.fillStyle = 'rgba(79,122,60,0.7)';
    for (const t of data.hedgeTrees) { const [tx, ty] = P(t.x, t.z); g.beginPath(); g.arc(tx, ty, 7 * t.s, 0, Math.PI * 2); g.fill(); }
    // woods: crowns, crowded
    for (const w of woods) { blob(g, w.x, w.z, w.r); g.fillStyle = 'rgba(79,122,60,0.32)'; g.fill(); }
    for (const t of data.woodTrees) { const [tx, ty] = P(t.x, t.z); g.fillStyle = `rgba(79,122,60,${rand(0.35, 0.6)})`; g.beginPath(); g.arc(tx, ty, 9 * t.s, 0, Math.PI * 2); g.fill(); }
    // the common: rough ground, heather tufts as little ink ticks
    blob(g, COMMON.x, COMMON.z, COMMON.r, 7, 0.3); g.fillStyle = 'rgba(176,106,208,0.12)'; g.fill();
    g.strokeStyle = 'rgba(20,16,19,0.45)'; g.lineWidth = 1.4;
    for (const h of data.heather) {
      const [tx, ty] = P(h.x, h.z);
      g.beginPath(); g.moveTo(tx - 4, ty - 3); g.lineTo(tx, ty + 2); g.lineTo(tx + 4, ty - 3); g.stroke();
    }
    // the stream, wandering north to south east of the meadow
    g.strokeStyle = BLUE; g.lineWidth = 5; g.beginPath();
    for (let z = -HALF; z <= HALF; z += 4) { const [x, y] = P(stream(z), z); if (z === -HALF) g.moveTo(x, y); else g.lineTo(x, y); }
    g.stroke();
    // the road, through the village and away south-west
    g.globalCompositeOperation = 'source-over';
    const road = (pts: { x: number; z: number }[]) => {
      for (const [w, c] of [[9, INK], [5, PAPER]] as const) {
        g.strokeStyle = c; g.lineWidth = w; g.beginPath();
        pts.forEach((q, i) => { const [px, py] = P(q.x, q.z); if (i) g.lineTo(px, py); else g.moveTo(px, py); });
        g.stroke();
      }
    };
    road(data.road);
    road(data.lane); // the lane from your gate
    // the village: houses along the road, a church
    g.fillStyle = INK;
    for (const h of data.houses) {
      const [px, py] = P(h.x, h.z);
      g.save(); g.translate(px, py); g.rotate(h.rot); g.fillRect((-h.w / 2) * PX, (-h.d / 2) * PX, h.w * PX, h.d * PX); g.restore();
    }
    { const [cx, cy] = P(data.church.x, data.church.z); g.fillRect(cx - 3, cy - 13, 6, 26); g.fillRect(cx - 10, cy - 6, 20, 6); }
    // your field: the meadow, ringed by its hedge
    g.globalCompositeOperation = 'multiply';
    { const [cx, cy] = P(0, 0); g.fillStyle = 'rgba(79,122,60,0.22)'; g.beginPath(); g.arc(cx, cy, 37 * PX, 0, Math.PI * 2); g.fill(); g.strokeStyle = 'rgba(79,122,60,0.95)'; g.lineWidth = 6; g.stroke(); }
    // what's in flower today: amber halftone. What isn't: an ink outline, dashed, with its months
    for (const f of forage) {
      const on = blooming(f);
      if (f.shape === 'row') {
        g.strokeStyle = on ? 'rgba(247,194,27,0.95)' : 'rgba(20,16,19,0.55)';
        g.lineWidth = on ? f.r * PX * 1.6 : 2; g.setLineDash(on ? [] : [6, 6]);
        g.beginPath(); wobble(g, f.x, f.z, f.ax ?? f.x, f.az ?? f.z, 1); g.stroke(); g.setLineDash([]);
      } else {
        blob(g, f.x, f.z, f.r, 8, 0.18);
        if (on) { g.fillStyle = dots(g, 'rgba(247,194,27,1)', 9, 3.4); g.fill(); }
        else { g.setLineDash([6, 6]); g.strokeStyle = 'rgba(20,16,19,0.55)'; g.lineWidth = 2; g.stroke(); g.setLineDash([]); }
      }
    }
    g.globalCompositeOperation = 'source-over';
    // names
    label(g, 'THE COMMON', COMMON.x, COMMON.z - 8, 40);
    label(g, 'HAYLE', VILLAGE.x + 4, VILLAGE.z - VILLAGE.r - 24, 44);
    label(g, 'LONG COPSE', WOOD.x + 8, WOOD.z + 6, 34, DISPLAY, '#26381c');
    label(g, 'HANGER WOOD', WOOD2.x, WOOD2.z, 30, DISPLAY, '#26381c');
    label(g, 'Hayle Brook', stream(-150) + 22, -150, 22, BODY, BLUE, 600, 0.02);
    label(g, 'YOUR FIELD', 0, 47, 28);
    for (const f of forage) {
      if (!f.label) continue;
      const m = mid(f), on = blooming(f);
      // above the patch, clear of the line's tag at its middle
      const top = f.shape === 'row' ? m.z - 12 : m.z - f.r - 10;
      label(g, f.name.toUpperCase(), m.x, top, 22, DISPLAY, INK, 800, 0.1);
      label(g, on ? 'in flower' : f.months, m.x, top + 7, 17, BODY, on ? '#8a5a00' : 'rgba(20,16,19,0.7)', on ? 700 : 500, 0.02);
    }
    // a scale bar and north, bottom left
    {
      const x0 = -HALF + 30, z0 = HALF - 30, km = 1000 / M_PER_U;
      const [ax, ay] = P(x0, z0), [bx] = P(x0 + km, z0);
      g.fillStyle = INK; g.fillRect(ax, ay - 4, bx - ax, 8);
      g.fillStyle = PAPER; g.fillRect(ax + (bx - ax) / 2, ay - 2, (bx - ax) / 2 - 2, 4);
      label(g, '0', x0, z0 - 9, 20); label(g, '1 KM', x0 + km, z0 - 9, 20);
      const [nx, ny] = P(x0 + km + 30, z0 - 6);
      g.fillStyle = INK; g.beginPath(); g.moveTo(nx, ny - 30); g.lineTo(nx + 12, ny + 8); g.lineTo(nx, ny); g.lineTo(nx - 12, ny + 8); g.closePath(); g.fill();
      label(g, 'N', x0 + km + 30, z0 - 13 - 4, 22);
    }
  };

  /** the sheet as printed for a hive at (hx, hz) with these routes: the range ring, the flight lines, the hive's hex */
  const drawSheet = (hx: number, hz: number, rs: Route[]) => {
    const g = sheet.getContext('2d')!;
    g.drawImage(base, 0, 0);
    const [cx, cy] = P(hx, hz);
    // how far they'll go
    g.strokeStyle = INK; g.lineWidth = 2.5; g.setLineDash([3, 9]); g.lineCap = 'round';
    g.beginPath(); g.arc(cx, cy, RANGE * PX, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
    label(g, '3 KM · AS FAR AS THEY FLY', hx, hz - RANGE - 8, 20);
    // the flight lines, as thick as the traffic on them
    g.globalCompositeOperation = 'multiply';
    for (const r of rs) {
      const m = mid(r.f), [ex, ey] = P(m.x, m.z);
      g.strokeStyle = ORANGE; g.lineWidth = 2 + r.share * 26;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(ex, ey); g.stroke();
    }
    g.globalCompositeOperation = 'source-over';
    for (const r of rs) {
      const m = mid(r.f), [ex, ey] = P(m.x, m.z);
      g.fillStyle = INK; g.beginPath(); g.arc(ex, ey, 7, 0, Math.PI * 2); g.fill();
      // the tag at the end of the line: how many go, how far
      const km = (r.len * M_PER_U / 1000), dist = km < 1 ? `${Math.round(km * 100) * 10} m` : `${km.toFixed(1)} km`;
      const t = `${Math.round(r.share * 100)}%  ${dist}`;
      g.font = `800 22px ${DISPLAY}`;
      const w = g.measureText(t).width + 16, side = ex >= cx ? 1 : -1, tx = ex + side * 14 + (side < 0 ? -w : 0), ty = ey + 14;
      g.fillStyle = INK; g.fillRect(tx, ty - 14, w, 28);
      g.fillStyle = AMBER; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(t, tx + 8, ty + 1);
    }
    // the hive, stamped: an amber hex with an ink edge
    g.fillStyle = AMBER; g.strokeStyle = INK; g.lineWidth = 5;
    g.beginPath();
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + Math.PI / 6; g.lineTo(cx + Math.cos(a) * 20, cy + Math.sin(a) * 20); }
    g.closePath(); g.fill(); g.stroke();
    tex.needsUpdate = true;
  };

  // ---------------- the sheet in the world: printed in from the edges as you rise ----------------
  const U = {
    uMap: { value: tex }, uK: { value: 0 }, uC: { value: new THREE.Vector2() },
    uPaper: { value: new THREE.Color(PAPER) }, uHalf: { value: HALF },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false,
    vertexShader: /* glsl */`
      varying vec2 vXZ;
      void main() { vec4 w = modelMatrix * vec4(position, 1.0); vXZ = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uMap; uniform float uK; uniform vec2 uC; uniform vec3 uPaper; uniform float uHalf;
      varying vec2 vXZ;
      float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        vec2 uv = (vXZ + uHalf) / (2.0 * uHalf); uv.y = 1.0 - uv.y; // the canvas has north at its top
        vec3 c = uPaper;
        if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) c = texture2D(uMap, uv).rgb;
        else c *= 0.97 + 0.03 * n(vXZ * 0.4);
        // the print soaks in from far to near: the meadow round the hive goes last
        float d = length(vXZ - uC) + (n(vXZ * 0.05) - 0.5) * 60.0 + (n(vXZ * 0.4) - 0.5) * 10.0;
        float edge = mix(190.0, -70.0, uK);
        float a = smoothstep(edge - 25.0, edge + 25.0, d);
        gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }`,
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2), mat);
  plane.position.y = 0.05;
  plane.renderOrder = 30;
  plane.frustumCulled = false;
  plane.visible = false;
  scene.add(plane);

  // the bees on the map: ink dots out along each line and back
  const DOTS = 360;
  const dotPos = new Float32Array(DOTS * 3);
  const dotGeo = new THREE.BufferGeometry();
  dotGeo.setAttribute('position', new THREE.BufferAttribute(dotPos, 3));
  const dotTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.beginPath(); g.arc(16, 16, 13, 0, Math.PI * 2); g.fill(); const t = new THREE.CanvasTexture(c); return t; })();
  const dotMat = new THREE.PointsMaterial({ color: INK, size: 4.5, sizeAttenuation: false, map: dotTex, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false, opacity: 0 });
  const dotPts = new THREE.Points(dotGeo, dotMat);
  dotPts.renderOrder = 31;
  dotPts.frustumCulled = false;
  dotPts.visible = false;
  scene.add(dotPts);
  const dotBees = Array.from({ length: DOTS }, (_, i) => ({ ph: Math.random(), r: 0, side: (i % 2 ? 1 : -1) * Math.random(), q: (i + 0.5) / DOTS }));
  let cur: { hx: number; hz: number; rs: Route[] } = { hx: 0, hz: 0, rs: [] };

  let fontsDrawn = false;
  /** print the sheet for this hive and its routes. Call when either changes */
  const print = (hx: number, hz: number, rs: Route[]) => {
    cur = { hx, hz, rs };
    U.uC.value.set(hx, hz);
    // bees by share: the first share of the dots to the busiest line, and so on
    let acc = 0;
    const cut = rs.map((r) => (acc += r.share));
    for (const b of dotBees) b.r = Math.max(0, cut.findIndex((c) => b.q <= c + 1e-6));
    drawSheet(hx, hz, rs);
    if (!fontsDrawn) {
      fontsDrawn = true;
      document.fonts?.ready.then(() => { drawBase(); drawSheet(cur.hx, cur.hz, cur.rs); });
    }
  };
  drawBase();

  /** k: 0 down in the meadow, 1 up on the map */
  const update = (dt: number, k: number) => {
    U.uK.value = k;
    plane.visible = k > 0.001;
    dotPts.visible = k > 0.4 && cur.rs.length > 0;
    dotMat.opacity = THREE.MathUtils.smoothstep(k, 0.55, 0.95);
    if (!dotPts.visible) return;
    const SPEED = 22; // units a second, on the map: much faster than life, so the traffic reads
    for (let i = 0; i < DOTS; i++) {
      const b = dotBees[i], r = cur.rs[b.r];
      if (!r) { dotPos[i * 3 + 1] = -999; continue; }
      b.ph = (b.ph + (dt * SPEED) / (2 * r.len)) % 1;
      const out = b.ph < 0.5, u = out ? b.ph * 2 : (1 - b.ph) * 2;
      const m = mid(r.f), dx = m.x - cur.hx, dz = m.z - cur.hz;
      const nx = -dz / r.len, nz = dx / r.len, off = b.side * 3.5 * (out ? 1 : -1) * Math.sin(u * Math.PI);
      dotPos[i * 3] = cur.hx + dx * u + nx * off;
      dotPos[i * 3 + 1] = 0.2;
      dotPos[i * 3 + 2] = cur.hz + dz * u + nz * off;
    }
    dotGeo.attributes.position.needsUpdate = true;
  };

  return { print, update };
}
export type ParishMap = ReturnType<typeof createParishMap>;
