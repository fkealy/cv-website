// The field guide's paintings: ink and wash, a page each, 400 across, drawn with the same
// dice every time. Run with paint.ts, which photographs them. Nothing's traced from a photo:
// each is a plant or a creature built up out of petals, leaves, washes and a wavering pen.
const INK = '#2c2420', TAU = Math.PI * 2;
let g, R;
const dice = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const J = (n) => (R() - 0.5) * 2 * n, lerp = (a, b, k) => a + (b - a) * k;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), hex = (c) => `#${c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;
const mix = (a, b, k) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => lerp(v, y[i], k))); };
const dark = (c, k = 0.35) => mix(c, '#3a2a3c', k), light = (c, k = 0.4) => mix(c, '#fffaf0', k);

const trace = (q, shut = true) => { g.beginPath(); q.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (shut) g.closePath(); };
/** a smooth line through a few points */
const curve = (q, n = 14) => { const o = []; for (let i = 0; i < q.length - 1; i++) { const a = q[i - 1] ?? q[i], b = q[i], c = q[i + 1], d = q[i + 2] ?? c; for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, f = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3); o.push([f(0), f(1)]); } } o.push(q[q.length - 1]); return o; };
const along = (q, t) => { const i = Math.max(0, Math.min(q.length - 2, Math.floor(t * (q.length - 1)))), k = t * (q.length - 1) - i, a = q[i], b = q[i + 1]; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), Math.atan2(b[1] - a[1], b[0] - a[0])]; };
const ring = (x, y, a, b, rot = 0, wob = 0.06, n = 44) => { const f = R() * 9, h = R() * 9, c = Math.cos(rot), s = Math.sin(rot); return Array.from({ length: n }, (_, i) => { const t = (i / n) * TAU, k = 1 + wob * (Math.sin(t * 2 + f) * 0.5 + Math.sin(t * 5 + h) * 0.35 + Math.sin(t * 9 + f) * 0.2), u = Math.cos(t) * a * k, v = Math.sin(t) * b * k; return [x + u * c - v * s, y + u * s + v * c]; }); };
/** paint laid on wet: an even ground, a pool of more of it somewhere, 2 thin coats that don't quite line up, and a dark edge where it dried */
const wash = (q, col, al = 0.85, o = {}) => {
  const xs = q.map((p) => p[0]), ys = q.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = x1 - x0, h = y1 - y0, r = Math.max(w, h);
  g.save();
  if (o.body !== 0) { g.globalAlpha = o.body ?? 0.9; g.fillStyle = light(col, 0.62); trace(q); g.fill(); } // so what's behind doesn't show through
  trace(q); g.clip();
  const [px, py] = o.pool ?? [lerp(x0, x1, 0.25 + R() * 0.5), lerp(y0, y1, 0.3 + R() * 0.6)];
  const gr = g.createRadialGradient(px, py, 0, px, py, r * 0.85);
  gr.addColorStop(0, dark(col, o.deep ?? 0.16)); gr.addColorStop(0.45, col); gr.addColorStop(1, light(col, 0.34));
  g.globalAlpha = al; g.fillStyle = gr; g.fillRect(x0 - 9, y0 - 9, w + 18, h + 18);
  g.globalCompositeOperation = 'multiply'; g.globalAlpha = al * 0.22; g.fillStyle = col;
  for (let i = 0; i < 2; i++) { const dx = J(w * 0.16), dy = J(h * 0.16); trace(q.map(([x, y]) => [x + dx, y + dy])); g.fill(); }
  g.globalAlpha = al * 0.5; g.strokeStyle = dark(col, 0.3); g.lineWidth = o.edge ?? 2.4; trace(q); g.stroke();
  g.restore();
};
/** a pen line that swells, thins and now and then lifts */
const pen = (q, w = 1.5, al = 0.85, col = INK) => {
  const f = R() * 9; g.save(); g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round'; g.globalAlpha = al;
  for (let i = 0; i < q.length - 1; i++) { g.lineWidth = w * (0.78 + 0.42 * Math.sin(i * 0.33 + f)); g.beginPath(); g.moveTo(...q[i]); g.lineTo(...q[i + 1]); g.stroke(); }
  g.restore();
};
/** round the outside, a hair off the paint, with a gap where the pen came off */
const outline = (q, w = 1.4, al = 0.8) => { const n = q.length, s = Math.floor(R() * n), d = J(0.9), e = J(0.9); pen(Array.from({ length: Math.round(n * 0.95) + 1 }, (_, i) => { const p = q[(i + s) % n]; return [p[0] + d, p[1] + e]; }), w, al); };
const shape = (q, col, al, o) => { wash(q, col, al, o); outline(q, o?.pen ?? 1.4); return q; };
const blob = (x, y, a, b, rot, col, al = 0.85, o = {}) => shape(ring(x, y, a, b, rot, o.wob ?? 0.05), col, al, o);
const dot = (x, y, r, col = INK, al = 0.9) => { g.save(); g.globalAlpha = al; g.fillStyle = col; g.beginPath(); g.ellipse(x, y, r, r * (0.8 + R() * 0.3), R() * 3, 0, TAU); g.fill(); g.restore(); };
/** a petal from its foot, outwards. fat: where it's widest, notch: a dent in its tip */
const petalQ = (x, y, a, l, w, { fat = 0.62, notch = 0, tip = 0.5 } = {}) => {
  const c = Math.cos(a), s = Math.sin(a), side = (k) => Math.pow(Math.sin(Math.PI * Math.pow(k, Math.log(0.5) / Math.log(fat))), tip === 0 ? 1.3 : 0.75), n = 14, o = [], b = J(0.08);
  const at = (k, v) => { const u = k * l, z = v * w * 0.5 + b * l * k * k; return [x + u * c - z * s, y + u * s + z * c]; };
  for (let i = 0; i <= n; i++) o.push(at(i / n, side(i / n) * (1 + J(0.05))));
  if (notch) { o.pop(); o.push(at(1 - notch, 0)); }
  for (let i = n - 1; i >= 0; i--) o.push(at(i / n, -side(i / n) * (1 + J(0.05))));
  return o;
};
const petal = (x, y, a, l, w, col, o = {}) => { const q = petalQ(x, y, a, l, w, o); wash(q, col, o.al ?? 0.85, { pool: o.pool ?? [x + Math.cos(a) * l * 0.12, y + Math.sin(a) * l * 0.12], deep: o.deep ?? 0.2, ...o }); outline(q, o.pen ?? 1.2, o.ink ?? 0.75); if (o.vein) for (let i = -1; i <= 1; i++) pen(curve([[x + Math.cos(a) * l * 0.2, y + Math.sin(a) * l * 0.2], [x + Math.cos(a + i * w / l * 0.28) * l * 0.72, y + Math.sin(a + i * w / l * 0.28) * l * 0.72]], 8), 0.8, 0.32); };
const GREENS = ['#7f9a3f', '#8da548', '#66883c', '#74903a', '#5d7f45'];
const green = () => GREENS[Math.floor(R() * GREENS.length)];
const leaf = (x, y, a, l, w = l * 0.36, col = green(), o = {}) => {
  petal(x, y, a, l, w, col, { fat: 0.42, tip: 0, al: 0.9, ...o });
  const b = J(0.06), rib = Array.from({ length: 9 }, (_, i) => { const u = (i / 8) * l * 0.93; return [x + Math.cos(a + b * i / 8) * u, y + Math.sin(a + b * i / 8) * u]; });
  pen(rib, 1, 0.55);
  if (l > 46) for (let i = 2; i < 7; i++) for (const s of [-1, 1]) { const [px, py] = rib[i], v = w * 0.36 * Math.sin(Math.PI * i / 8); pen([[px, py], [px + Math.cos(a + s * 0.85) * v, py + Math.sin(a + s * 0.85) * v]], 0.7, 0.35); }
};
/** a stem: a painted strip and a pen line down 1 side */
const stem = (pts, w = 5, col = '#7d9443') => { const q = curve(pts), l = [], r = []; q.forEach(([x, y], i) => { const a = along(q, Math.min(0.999, i / (q.length - 1)))[2], k = w * lerp(1, 0.62, i / q.length) / 2; l.push([x - Math.sin(a) * k, y + Math.cos(a) * k]); r.unshift([x + Math.sin(a) * k, y - Math.cos(a) * k]); }); wash([...l, ...r], col, 0.9, { edge: 1.4 }); pen(l, 1.2, 0.75); pen(r, 0.9, 0.5); return q; };
/** the loose wash behind, with a splash or 2 */
const ground = (x, y, a, b, col, al = 0.3) => {
  g.save(); g.fillStyle = g.strokeStyle = col;
  for (let i = 0; i < 5; i++) { const q = ring(x + J(a * 0.16), y + J(b * 0.16), a * (1 - i * 0.13), b * (1 - i * 0.13), J(0.3), 0.3, 70); g.globalAlpha = al / 2.6; trace(q); g.fill(); if (i < 2) { g.globalAlpha = al * 0.5; g.lineWidth = 1.4; g.stroke(); } }
  for (let i = 0; i < 7; i++) { const t = R() * TAU, k = 1.02 + R() * 0.22; g.globalAlpha = al * 0.8; trace(ring(x + Math.cos(t) * a * k, y + Math.sin(t) * b * k, 1.5 + R() * 4, 1.5 + R() * 3)); g.fill(); }
  g.restore();
};
const hairs = (q, l = 5, n = 20, al = 0.45) => { for (let i = 0; i < n; i++) { const [x, y, a] = along(q, R()), s = R() < 0.5 ? 1 : -1; pen([[x, y], [x + Math.cos(a + s * 1.3) * l, y + Math.sin(a + s * 1.3) * l]], 0.7, al); } };
const eye = (x, y, r, col = '#eab02a', seeds = 34) => { blob(x, y, r, r * 0.92, 0, col, 0.95, { deep: 0.3 }); for (let i = 0; i < seeds; i++) { const k = Math.sqrt(i / seeds) * r * 0.86, t = i * 2.4; dot(x + Math.cos(t) * k, y + Math.sin(t) * k * 0.92, r * 0.05 + 0.3, i % 3 ? '#9c5f12' : INK, 0.7); } };
const daisy = (x, y, r, n, flat = 1) => { const t0 = R(); for (const layer of [0, 1]) for (let i = layer; i < n; i += 2) { const t = t0 + (i / n) * TAU + J(0.04), q = petalQ(x, y, t, r * (0.94 + R() * 0.12), r * 0.27, { fat: 0.68, notch: 0.05 }).map(([a, b]) => [a, y + (b - y) * flat]); g.save(); g.fillStyle = '#fffdf7'; trace(q); g.fill(); g.restore(); wash(q, '#b9bfd0', 0.3, { body: 0, pool: [x, y], edge: 1.6 }); outline(q, 1.1, 0.7); } eye(x, y - (1 - flat) * 5, r * 0.28); };

/** an insect from above, head up. everything's in its own units, then turned and sized */
const insect = (x, y, size, rot, o) => {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(size, size);
  const { abd = [], legs = '#3a2a20', head = '#2f2622', thorax = '#4a3526', long = 62, wide = 21, waist = 0, wing = '#c9cdd2', wingL = 78, fur = 0, face } = o, ya = 24 + waist;
  for (const s of [-1, 1]) { // legs: front, middle, back
    for (const [a, b, c, d, e, f] of [[10, -6, 30, -22, 38, -42], [12, 6, 38, 8, 50, 26], [10, 16, 36, 30, 44, 62]]) { const q = curve([[s * a, b], [s * c, d], [s * e, f]], 7); pen(q, 4.4, 0.95, legs); pen(q.map(([u, v]) => [u + s * 1.5, v]), 0.9, 0.7); }
    const t = curve([[s * 4, -38], [s * 12, -54], [s * 24, -62]], 6); pen(t, 2.2, 0.9); // feelers
  }
  const A = ring(0, ya + long * 0.5, wide, long * 0.52, 0, 0.02, 60).map(([u, v]) => { const k = (v - ya) / long; return [u * (waist ? Math.min(1, 0.3 + k * 2.2) : 1) * (k > 0.72 ? 1 - (k - 0.72) * 1.1 : 1), v]; });
  if (waist) pen([[0, 14], [0, ya + 6]], 5, 0.95, dark(thorax));
  wash(A, abd[0] ?? '#e0a02c', 0.92);
  g.save(); trace(A); g.clip();
  const bands = o.bands ?? [];
  for (const [k, h, col] of bands) { const yy = ya + long * k, hh = long * h; wash([[-wide - 4, yy], [-wide * 0.4, yy + 3], [0, yy + 4 + (o.point ?? 0) * 4], [wide * 0.4, yy + 3], [wide + 4, yy], [wide + 4, yy + hh], [0, yy + hh + 4], [-wide - 4, yy + hh]], col, 0.95, { edge: 1 }); }
  for (const [u, k] of o.spots ?? []) for (const s of [-1, 1]) dot(s * u, ya + long * k, 2, INK, 0.9);
  g.restore(); outline(A, 1.8);
  blob(0, 2, 17, 21, 0, thorax, 0.95);
  if (fur) for (let i = 0; i < 90; i++) { const t = R() * TAU, k = 0.45 + R() * 0.62, u = Math.cos(t) * 17 * k, v = 2 + Math.sin(t) * 21 * k; pen([[u, v], [u + Math.cos(t) * 6, v + Math.sin(t) * 6]], 1.1, 0.6, R() < 0.55 ? '#c9943f' : '#6b4a24'); }
  blob(0, -27, face ? 15 : 13.5, 11, 0, head, 0.95);
  if (face) { blob(0, -32, 8, 5.5, 0, face, 0.95, { pen: 1 }); }
  for (const s of [-1, 1]) { blob(s * 11, -28, 4.6, 8, s * 0.35, '#2a2024', 0.95, { pen: 1 }); dot(s * 11 - 1, -31, 1.3, '#fff', 0.8); }
  for (const s of [-1, 1]) for (const [a, l, w, v] of [[o.spread ?? 0.75, wingL, 27, -4], [(o.spread ?? 0.75) - 0.34, wingL * 0.68, 20, 4]]) {
    const q = petalQ(s * 11, v, Math.PI / 2 - s * a, l, w, { fat: 0.66 }); wash(q, wing, 0.34, { body: 0.28, edge: 1.6 }); outline(q, 1.1, 0.7);
    for (const d of [-0.1, 0.06]) pen(curve([[s * 11, v], [s * 11 + Math.cos(Math.PI / 2 - s * (a + d)) * l * 0.8, v + Math.sin(Math.PI / 2 - s * (a + d)) * l * 0.8]], 8), 0.7, 0.45);
  }
  g.restore();
};
const BEE = { abd: ['#dd9a2e'], bands: [[0.2, 0.1, '#3a2a20'], [0.43, 0.12, '#3a2a20'], [0.68, 0.34, '#3a2a20']], thorax: '#a8793a', fur: 1, long: 50, wide: 19, wingL: 66 };
const QUEEN = { ...BEE, abd: ['#c97f28'], long: 88, wide: 18, wingL: 60, bands: [[0.18, 0.05, '#4a2f1c'], [0.36, 0.05, '#4a2f1c'], [0.54, 0.06, '#4a2f1c'], [0.74, 0.3, '#4a2f1c']], spread: 0.55, legs: '#8a5526' };
/** a bee too small for all that */
const speck = (x, y, s, a) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); const c = ['#c98a2c', '#b87a2a', '#d99d3a', '#9a6a2c'][Math.floor(R() * 4)]; blob(0, 6, 5, 9, 0, c, 0.95, { pen: 1 }); pen([[-4.5, 5], [4.5, 5]], 2, 0.85); pen([[-4.2, 10], [4.2, 10]], 2, 0.85); blob(0, -5, 4.6, 5, 0, '#5a4026', 0.95, { pen: 0.9 }); for (const d of [-1, 1]) { const q = petalQ(d * 2, -3, Math.PI / 2 - d * 0.6, 15, 6); wash(q, '#d5d8da', 0.45, { body: 0.35, edge: 0.8 }); outline(q, 0.7, 0.5); } g.restore(); };
const comb = (x, y, r, rows, cols, col = '#e2ae4e', keep = () => true) => { for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const cx = x + (i + (j % 2) / 2) * r * 1.74, cy = y + j * r * 1.5; if (!keep(cx, cy)) continue; const q = Array.from({ length: 6 }, (_, k) => [cx + Math.sin(k * TAU / 6) * r * 0.93 + J(0.7), cy + Math.cos(k * TAU / 6) * r * 0.93 + J(0.7)]); wash(q, col, 0.3 + R() * 0.45, { edge: 2 }); pen([...q, q[0]], 1.2, 0.6); } };

const star = (x, y, r, n, w, col, o = {}) => { const t0 = o.turn ?? R(); for (let i = 0; i < n; i++) petal(x, y, t0 + (i / n) * TAU + J(0.05), r * (0.95 + R() * 0.1), r * w, col, o); };
const blossom = (x, y, r, col, blush, mid = '#d9a21e') => { const t0 = R(); for (let i = 0; i < 5; i++) { const t = t0 + (i / 5) * TAU, q = petalQ(x, y, t, r, r * 0.86, { fat: 0.66 }); g.save(); g.fillStyle = '#fffaf6'; trace(q); g.fill(); g.restore(); wash(q, blush, 0.5, { body: 0, pool: [x + Math.cos(t) * r, y + Math.sin(t) * r], deep: 0.05, edge: 2 }); outline(q, 1.2, 0.7); pen([[x + Math.cos(t) * r * 0.3, y + Math.sin(t) * r * 0.3], [x + Math.cos(t) * r * 0.66, y + Math.sin(t) * r * 0.66]], 0.7, 0.3); } for (let i = 0; i < 16; i++) { const t = R() * TAU, k = r * (0.18 + R() * 0.26); pen([[x, y], [x + Math.cos(t) * k, y + Math.sin(t) * k]], 0.8, 0.5); dot(x + Math.cos(t) * k, y + Math.sin(t) * k, r * 0.05 + 0.8, mid); } dot(x, y, r * 0.08, '#8ba046'); };

const ART = {
  lavender() {
    ground(200, 210, 150, 140, '#b9b2dd', 0.32);
    for (const [x0, x1, y1] of [[190, 95, 70], [214, 318, 82], [196, 168, 34], [206, 248, 48]]) { const q = stem([[x0, 388], [lerp(x0, x1, 0.45), 250], [x1, y1]], 4, '#8a9b62'); for (let k = 0; k < 9; k++) { const t = 0.99 - k * 0.052 - (k > 7 ? 0.05 : 0), [x, y, a] = along(q, t), s = 7 + k * 1.2; for (const d of [-1.15, 1.15, -0.5, 0.5, 0]) petal(x, y, a + d + J(0.14), s * 1.75, s * 1.1, mix('#7a68c4', '#a98fd8', R()), { pen: 1 }); } }
    for (let i = 0; i < 9; i++) leaf(200 + J(12), 385 - R() * 70, -Math.PI / 2 + J(1.15), 75 + R() * 50, 11, '#93a777');
  },
  knapweed() {
    ground(200, 190, 145, 140, '#d9b3d4', 0.3);
    const q = stem([[190, 390], [204, 280], [196, 190]], 6), b = stem([[201, 300], [262, 250], [292, 196]], 4);
    leaf(196, 340, -2.7, 130, 30); leaf(203, 290, -0.25, 96, 24); leaf(199, 240, -2.5, 82, 19); void q; void b;
    const head = (x, y, r, a0) => { for (let i = 0; i < 62; i++) { const t = a0 + J(1.45), l = r * (1.25 + R() * 0.65); petal(x, y, t, l, r * 0.16, mix('#b04fae', '#8c3f9c', R()), { pen: 0.9, fat: 0.8, notch: 0.12 }); } blob(x - Math.cos(a0) * r * 0.42, y - Math.sin(a0) * r * 0.42, r * 0.62, r * 0.68, 0, '#7a5a34', 0.95); for (let j = 0; j < 5; j++) for (let i = -3; i <= 3; i++) { const u = x - Math.cos(a0) * r * 0.42 + i * r * 0.17 + (j % 2) * r * 0.08, v = y - Math.sin(a0) * r * 0.42 + (j - 2) * r * 0.24; if (Math.abs(i) < 4 - Math.abs(j - 2) * 0.7) pen([[u - r * 0.08, v], [u, v + r * 0.1], [u + r * 0.08, v]], 1.3, 0.8); } };
    head(195, 158, 62, -Math.PI / 2); head(296, 184, 30, -1.2);
  },
  daisies() {
    ground(200, 190, 155, 145, '#a9bd7c', 0.38);
    stem([[205, 392], [196, 280], [168, 150]], 5); stem([[212, 392], [252, 320], [292, 262]], 4); stem([[200, 380], [128, 330], [92, 288]], 3.5);
    for (const [x, y, a, l] of [[204, 372, -2.6, 92], [208, 365, -0.5, 88], [200, 320, -2.9, 52]]) leaf(x, y, a, l, l * 0.3);
    daisy(168, 142, 98, 22); daisy(296, 258, 60, 18, 0.82);
    for (let i = 0; i < 7; i++) petal(92, 288, -2.1 + i * 0.32, 32, 10, '#f2efe6', { al: 0.5 }); blob(91, 294, 12, 9, 0, '#8ba046');
  },
  poppies() {
    ground(200, 180, 155, 140, '#f0b79a', 0.3);
    const q = stem([[212, 392], [204, 300], [192, 196]], 4), b = stem([[214, 360], [292, 286], [318, 208], [300, 190], [290, 214]], 3.4), p = stem([[206, 370], [128, 320], [96, 262]], 3.4); hairs(q, 7, 30); hairs(b, 6, 34); hairs(p, 6, 20);
    for (const [x, y, a] of [[210, 380, -2.5], [214, 376, -0.45]]) for (let i = 0; i < 5; i++) { const k = i * 17; for (const s of [-1, 1]) leaf(x + Math.cos(a) * k, y + Math.sin(a) * k, a + s * (0.75 - i * 0.1), 40 - i * 4, 10); }
    for (const [t, l, w] of [[-2.35, 112, 138], [-0.75, 112, 138], [0.75, 90, 130], [2.4, 92, 132]]) petal(192, 158, t, l, w, '#dd3f24', { fat: 0.66, al: 0.9, vein: 1, deep: 0.28 });
    for (let i = 0; i < 4; i++) { const t = -2.35 + i * 1.57; wash(ring(192 + Math.cos(t) * 30, 158 + Math.sin(t) * 26, 15, 11, t), '#33202c', 0.85, { body: 0 }); }
    for (let i = 0; i < 46; i++) { const t = R() * TAU, k = 20 + R() * 18; pen([[192, 156], [192 + Math.cos(t) * k, 156 + Math.sin(t) * k]], 0.8, 0.6); dot(192 + Math.cos(t) * k, 156 + Math.sin(t) * k, 2.5); }
    blob(192, 156, 14, 13, 0, '#a9b56a', 0.95); for (let i = 0; i < 8; i++) pen([[192, 156], [192 + Math.cos(i * 0.785) * 12, 156 + Math.sin(i * 0.785) * 11]], 1.2, 0.8);
    blob(289, 234, 13, 21, 0.15, '#8ba05a', 0.95); pen(curve([[287, 216], [292, 236], [290, 254]]), 2.4, 0.8, '#c8402a');
    blob(95, 244, 13, 18, 0, '#a3ab6a', 0.95); blob(95, 226, 14, 5, 0, '#7d8a4c', 0.95); for (const d of [-6, 0, 6]) pen([[95 + d, 231], [95 + d * 0.8, 258]], 0.8, 0.5);
  },
  clover() {
    ground(200, 190, 150, 145, '#b4c489', 0.4);
    stem([[204, 392], [196, 300], [200, 210]], 5); const tri = (x, y, r, a) => { for (let i = 0; i < 3; i++) { const t = a + i * 2.09; petal(x, y, t, r, r * 0.9, green(), { fat: 0.64, notch: 0.06, al: 0.92 }); const c = (k, s) => [x + Math.cos(t + s) * r * k, y + Math.sin(t + s) * r * k]; pen([c(0.5, -0.36), c(0.68, 0), c(0.5, 0.36)], 3.4, 0.8, '#dfe6b8'); pen([[x, y], c(0.9, 0)], 0.8, 0.5); } };
    stem([[206, 384], [286, 340], [312, 300]], 3.4); stem([[202, 384], [118, 342], [92, 312]], 3.4); tri(314, 288, 54, -1.5); tri(88, 300, 52, -1.7); tri(222, 356, 34, -0.6);
    for (let j = 0; j < 6; j++) { const n = 9 + j * 3, k = 1 - j / 6; for (let i = 0; i < n; i++) { const t = (i / n) * TAU + j * 0.4, r0 = 26 * k; const a = t, x = 200 + Math.cos(t) * r0, y = 150 + Math.sin(t) * r0; const q = petalQ(x, y, a, 62 * (0.45 + k * 0.72), 17, { fat: 0.6 }); g.save(); g.fillStyle = '#fffcf2'; trace(q); g.fill(); g.restore(); wash(q, j < 2 ? '#cdb79c' : '#cfd3a6', 0.55, { body: 0, pool: [x, y], edge: 1.6 }); outline(q, 1, 0.68); } }
  },
  foxgloves() {
    ground(200, 200, 130, 165, '#e3b3cc', 0.3);
    const q = stem([[206, 392], [204, 250], [196, 90], [202, 22]], 7);
    for (const [a, l] of [[-2.75, 130], [-0.35, 128], [-2.25, 96], [-0.95, 92]]) leaf(205, 378, a, l, l * 0.38);
    for (let k = 15; k >= 0; k--) { const t = 0.3 + k * 0.044, [x, y] = along(q, t), s = k % 2 ? 1 : -1, z = lerp(1, 0.3, k / 15), l = 66 * z, w = 42 * z, a = Math.PI / 2 - s * 0.72, dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx, at = (u, v) => [x + dx * u + nx * v, y + dy * u + ny * v];
      if (k > 11) { blob(...at(l * 0.5, 0), l * 0.42, w * 0.34, a, k > 13 ? '#a3ab6a' : '#d58bb0'); continue; }
      const B = curve([at(2, -w * 0.14), at(l * 0.25, -w * 0.36), at(l * 0.72, -w * 0.38), at(l * 0.98, -w * 0.56), at(l * 1.1, 0), at(l * 0.98, w * 0.56), at(l * 0.72, w * 0.38), at(l * 0.25, w * 0.36), at(2, w * 0.14)], 6);
      shape(B, mix('#c4508c', '#d983b0', R() * 0.6), 0.9); const m = ring(...at(l * 0.98, 0), w * 0.5, w * 0.24, a + Math.PI / 2); wash(m, '#f0cfdc', 0.9); outline(m, 1); for (let i = 0; i < 6; i++) dot(...at(l * (0.92 + R() * 0.14), J(w * 0.3)), 1.5 * z + 0.5, '#6e1f4c'); leaf(x, y, a - s * 0.5, 15 * z + 5, 8 * z + 2); }
  },
  heather() {
    ground(200, 200, 145, 150, '#dcb9d3', 0.32);
    const spike = (pts, n) => { const q = stem(pts, 3.6, '#8d7048'); for (let k = 0; k < n; k++) { const [x, y, a] = along(q, 0.995 - k * (0.68 / n)), z = Math.min(1, 0.45 + k * 0.07), s = k % 2 ? 1 : -1; for (const d of [0.95, 0.35]) { const b = a + s * d + J(0.2); leaf(x, y, b + s * 0.9, 9, 3.4); const u = x + Math.cos(b) * 12 * z, v = y + Math.sin(b) * 12 * z; blob(u, v, 7.6 * z, 6.2 * z, b, mix('#b2529c', '#d892c4', R()), 0.92, { pen: 1 }); for (const e of [-0.5, 0.5]) pen([[u, v], [u + Math.cos(b + e) * 8 * z, v + Math.sin(b + e) * 8 * z]], 0.8, 0.5); } } };
    spike([[200, 392], [190, 250], [206, 32]], 32); spike([[196, 330], [132, 230], [104, 96]], 24); spike([[198, 320], [266, 226], [300, 84]], 25); spike([[197, 372], [292, 316], [342, 222]], 16); spike([[198, 376], [112, 334], [58, 254]], 15);
  },
  gorse() {
    ground(200, 190, 150, 140, '#eedc8e', 0.4);
    const q = stem([[170, 392], [190, 280], [222, 150], [214, 40]], 7, '#7c7a3c'), b = stem([[184, 310], [110, 236], [84, 150]], 5, '#7c7a3c'), c = stem([[202, 230], [286, 196], [326, 130]], 5, '#7c7a3c');
    for (const [z, n] of [[q, 46], [b, 24], [c, 24]]) for (let i = 0; i < n; i++) { const [x, y, a] = along(z, 0.1 + 0.9 * (i / n)), t = a + (i % 2 ? 1 : -1) * (0.6 + R() * 0.5), l = 20 + R() * 20; pen([[x, y], [x + Math.cos(t) * l, y + Math.sin(t) * l]], 3.4, 0.9, green()); pen([[x, y], [x + Math.cos(t) * (l + 3), y + Math.sin(t) * (l + 3)]], 1, 0.7); }
    const pea = (x, y, a, s) => { const at = (u, v) => [x + (Math.cos(a) * u - Math.sin(a) * v) * s, y + (Math.sin(a) * u + Math.cos(a) * v) * s]; petal(...at(0, 0), a - 0.75, 46 * s, 42 * s, '#f0bd1c', { vein: 1 }); petal(...at(0, 4), a + 0.35, 40 * s, 22 * s, '#f6d23a'); petal(...at(0, 6), a + 0.75, 32 * s, 17 * s, '#e7a817'); blob(...at(-3, 2), 9 * s, 7 * s, a, '#a98a3a'); };
    for (const [z, t, s, k] of [[q, 0.98, -1.6, 0.9], [q, 0.86, -0.2, 1.1], [q, 0.8, -2.9, 1.05], [q, 0.64, 0.1, 1.2], [q, 0.56, 3.1, 1.15], [b, 0.98, -1.9, 0.85], [b, 0.72, -2.9, 1], [b, 0.6, -0.5, 0.9], [c, 0.98, -1.2, 0.85], [c, 0.72, 0.2, 0.95], [c, 0.6, -1.9, 0.9]]) { const [x, y] = along(z, t); pea(x, y, s, k); }
  },
  willowherb() {
    ground(200, 190, 135, 165, '#ebb9d2', 0.32);
    const q = stem([[204, 392], [200, 250], [196, 110], [204, 18]], 6, '#a06a52');
    for (let i = 0; i < 10; i++) { const [x, y] = along(q, 0.02 + i * 0.042); leaf(x, y, i % 2 ? -0.35 - i * 0.03 : -2.8 + i * 0.03, 112 - i * 6, 15); }
    for (let k = 0; k < 15; k++) { const [x, y] = along(q, 0.995 - k * 0.018), s = k % 2 ? 1 : -1, l = 7 + k * 1.9; pen([[x, y], [x + s * l, y + k * 0.7]], 1.8, 0.8, '#a8506e'); blob(x + s * (l + 3), y + k * 1.3, 3.5 + k * 0.28, 6 + k * 0.55, s * 0.5, '#b8487f'); }
    for (let k = 9; k >= 0; k--) { const [x, y] = along(q, 0.42 + k * 0.034), s = k % 2 ? 1 : -1, r = 34 - k * 1.3, u = x + s * ([40, 12, 34][k % 3] - k * 0.8), v = y - 8; pen(curve([[x, y], [x + s * 20, y + 2], [u, v]], 6), 2.6, 0.9, '#a8506e'); for (const t of [0.3, 1.87, 3.44, 5.01]) petal(u, v, t + J(0.1), r * 0.8, 3.6, '#9a3a66', { pen: 0.8 }); for (const t of [-0.55, 1.0, 2.15, 3.7]) petal(u, v, t, r, r * 0.86, mix('#d6589a', '#e88cbc', R()), { notch: 0.09, vein: 1 }); for (let i = 0; i < 6; i++) { const t = 0.9 + J(0.8), m = r * 0.62; pen([[u, v], [u + Math.cos(t) * m, v + Math.sin(t) * m]], 0.9, 0.6, '#fff4ec'); dot(u + Math.cos(t) * m, v + Math.sin(t) * m, 2, '#6b3b58'); } }
  },
  apple() {
    ground(200, 200, 155, 135, '#c5d3a6', 0.38);
    stem([[22, 318], [130, 268], [230, 236], [382, 108]], 13, '#8d7156'); stem([[212, 242], [232, 300], [290, 340]], 6, '#8d7156');
    for (const [x, y, a, l] of [[110, 276, -2.1, 84], [150, 262, 1.3, 88], [300, 178, 0.6, 92], [352, 134, -1.9, 66], [286, 338, 0.2, 78], [240, 300, 2.3, 70], [60, 302, 1.0, 60]]) leaf(x, y, a, l, l * 0.52);
    for (const [x, y] of [[62, 222], [328, 62], [356, 244], [262, 58]]) { pen(curve([[x, y], [lerp(x, 200, 0.22), lerp(y, 230, 0.35)]], 8), 2.6, 0.9, '#8ba046'); blob(x, y, 14, 16, 0.3, '#dd7f9d', 0.92); pen(curve([[x - 8, y - 6], [x, y + 2], [x + 3, y + 13]], 5), 0.9, 0.5); }
    blossom(286, 132, 56, '', '#eda9be'); blossom(122, 178, 60, '', '#efb3c5'); blossom(206, 212, 66, '', '#eda9be');
  },
  dandelions() {
    ground(200, 180, 150, 140, '#eee2a0', 0.42);
    stem([[196, 388], [176, 290], [160, 160]], 7, '#a9b06a'); stem([[208, 388], [268, 300], [300, 196]], 6, '#b08d68');
    for (const [a, l] of [[-2.85, 150], [-0.3, 150], [-2.3, 118], [-0.85, 112]]) { const u = Math.cos(a), v = Math.sin(a), L = [], r = []; for (let i = 0; i <= 12; i++) { const k = i / 12, w = (i % 2 ? 23 : 6) * Math.sin(Math.PI * (0.16 + k * 0.84)) + 2, d = i % 2 ? -7 : 5; L.push([202 + u * (l * k + d) - v * w, 384 + v * (l * k + d) + u * w]); r.unshift([202 + u * (l * k + d) + v * w, 384 + v * (l * k + d) - u * w]); } shape([...L, ...r], green(), 0.92); pen([[202, 384], [202 + u * l * 0.95, 384 + v * l * 0.95]], 2, 0.5, '#c98f7a'); }
    for (let j = 0; j < 5; j++) { const n = 30 - j * 4, r = 82 - j * 15; for (let i = 0; i < n; i++) petal(160, 136, (i / n) * TAU + j * 0.2 + J(0.05), r * (0.92 + R() * 0.14), 10, mix('#f4c11c', '#eda712', R() * 0.8), { fat: 0.8, notch: 0.05, pen: 0.9, ink: 0.55 }); } for (let i = 0; i < 16; i++) { const t = R() * TAU, k = R() * 15; pen([[160 + Math.cos(t) * k, 136 + Math.sin(t) * k], [160 + Math.cos(t) * (k + 9), 136 + Math.sin(t) * (k + 9)]], 1.6, 0.7, '#a8660e'); }
    for (let i = 0; i < 44; i++) { const t = (i / 44) * TAU * 3 + J(0.1), k = 24 + (i % 3) * 13, x = 302 + Math.cos(t) * k, y = 170 + Math.sin(t) * k; pen([[302, 170], [x, y]], 0.7, 0.4); for (let m = -3; m <= 3; m++) pen([[x, y], [x + Math.cos(t + m * 0.4) * 12, y + Math.sin(t + m * 0.4) * 12]], 0.6, 0.42); dot(302 + Math.cos(t) * 11, 170 + Math.sin(t) * 11, 1.6, '#6e5130'); } blob(302, 171, 8, 7, 0, '#c9b27c');
  },
  borage() {
    ground(200, 190, 150, 145, '#b4c8ea', 0.36);
    const q = stem([[206, 392], [200, 300], [196, 200]], 9, '#8f8a5c'), b = stem([[203, 320], [280, 270], [318, 236], [322, 262]], 5, '#a0705c'), c = stem([[200, 300], [110, 282], [74, 300], [68, 326]], 5, '#a0705c');
    for (const z of [q, b, c]) hairs(z, 8, 44, 0.5); leaf(204, 366, -2.6, 130, 56); leaf(206, 360, -0.3, 118, 50);
    for (const [x, y] of [[322, 276], [68, 342], [286, 262], [106, 288]]) { for (let i = 0; i < 4; i++) petal(x, y - 14, Math.PI / 2 + (i - 1.5) * 0.32, 34, 9, '#8d6a72', { pen: 1 }); petal(x, y - 6, Math.PI / 2, 26, 15, '#6c7fdc'); hairs([[x, y - 12], [x, y + 14]], 9, 14, 0.5); }
    const bloom = (x, y, r) => { for (let i = 0; i < 5; i++) petal(x, y, -1.57 + 0.63 + (i / 5) * TAU, r * 0.95, 11, '#7d5d68', { pen: 1, tip: 0 }); for (let i = 0; i < 5; i++) petal(x, y, -1.57 + (i / 5) * TAU + J(0.04), r, r * 0.56, '#3f63d8', { fat: 0.4, tip: 0, al: 0.94, vein: 1 }); for (let i = 0; i < 5; i++) petal(x, y, -1.57 + (i / 5) * TAU, r * 0.24, r * 0.17, '#f4f1ff', { pen: 1 }); for (let i = 0; i < 5; i++) petal(x, y, -0.95 + (i / 5) * TAU, r * 0.3, r * 0.09, '#2e2340', { pen: 0.9, tip: 0 }); };
    bloom(196, 156, 108); bloom(304, 130, 54);
  },
  rape() {
    ground(200, 190, 150, 145, '#f0e48f', 0.42);
    const q = stem([[204, 392], [200, 260], [198, 110]], 7, '#8ba35a'); leaf(204, 372, -2.7, 120, 40, '#7f9a66'); leaf(206, 360, -0.35, 112, 38, '#7f9a66');
    for (let k = 0; k < 8; k++) { const [x, y] = along(q, 0.2 + k * 0.052), s = k % 2 ? 1 : -1; const e = [x + s * 34, y - 12]; pen([[x, y], e], 1.8, 0.85, '#8ba35a'); petal(...e, -Math.PI / 2 + s * 0.62, 50 - k, 8, '#93a94c', { pen: 1, tip: 0 }); }
    for (let i = 0; i < 12; i++) { const t = R() * TAU, k = R() * 22, x = 198 + Math.cos(t) * k, y = 62 + Math.sin(t) * k * 0.7; pen([[x, y], [198, 112]], 1.4, 0.6, '#8ba35a'); blob(x, y, 6, 9, J(0.4), '#b9c04a'); }
    for (const [x, y, r] of [[118, 92, 33], [280, 90, 33], [98, 158, 35], [300, 158, 35], [158, 128, 38], [242, 130, 38], [200, 176, 41]]) { pen(curve([[x, y], [lerp(x, 199, 0.5), y + 22], [199, y + 62]], 6), 2, 0.8, '#8ba35a'); const t0 = 0.785 + J(0.3); for (let i = 0; i < 4; i++) petal(x, y, t0 + i * 1.571, r, r * 0.84, mix('#f6d51f', '#f0bf12', R() * 0.7), { vein: 1, notch: 0.03 }); for (let i = 0; i < 6; i++) { const t = i * 1.05 + t0; pen([[x, y], [x + Math.cos(t) * 11, y + Math.sin(t) * 11]], 1, 0.7, '#8a9a34'); dot(x + Math.cos(t) * 11, y + Math.sin(t) * 11, 2.3, '#c98a12'); } dot(x, y, 2.6, '#7f9a3f'); }
  },
  bramble() {
    ground(200, 200, 155, 140, '#c3cfa4', 0.38);
    const q = stem([[20, 372], [120, 250], [240, 204], [386, 230]], 9, '#96604f'), b = stem([[196, 214], [206, 150], [196, 110]], 5, '#96604f'), c = stem([[290, 206], [322, 150], [330, 110]], 4, '#96604f'), d = stem([[120, 250], [90, 190], [88, 150]], 4, '#96604f'); void b; void c; void d;
    for (let i = 1; i < 12; i++) { const [x, y, a] = along(q, i / 12), s = i % 2 ? 1 : -1; shape([[x - 5, y + s * 4], [x + Math.cos(a + s * 1.9) * 15, y + Math.sin(a + s * 1.9) * 15], [x + 5, y + s * 4]], '#a05a4a', 0.9); }
    const tri = (x, y, a, l) => { for (const e of [-0.95, 0.95, 0]) { leaf(x, y, a + e, l * (e ? 0.82 : 1), l * 0.58, green()); } }; tri(150, 242, 1.5, 84); tri(262, 210, 1.35, 88); tri(350, 222, 0.9, 62);
    blossom(194, 104, 58, '', '#e7bccd', '#a98a5a'); blossom(330, 104, 46, '', '#e7bccd', '#a98a5a'); blossom(86, 144, 50, '', '#eac6d4', '#a98a5a');
    pen(curve([[300, 212], [318, 280], [314, 308]], 8), 3, 0.9, '#96604f'); for (let j = 0; j < 5; j++) for (let i = 0; i < [3, 4, 4, 3, 2][j]; i++) blob(314 + (i - ([3, 4, 4, 3, 2][j] - 1) / 2) * 12, 314 + j * 11, 7.5, 7.5, 0, j > 2 ? '#8d2f4c' : '#43264e', 0.95, { pen: 1.1 }), dot(312 + (i - ([3, 4, 4, 3, 2][j] - 1) / 2) * 12, 311 + j * 11, 1.4, '#fff', 0.75);
  },
  ivy() {
    ground(200, 190, 150, 145, '#cfd59a', 0.42);
    const q = stem([[120, 392], [150, 300], [206, 230], [220, 150]], 7, '#8c7a50'); void q; stem([[190, 250], [270, 220], [312, 196]], 4, '#8ba046');
    const lobe = (x, y, r, a) => { const pts = [[0, 0.3], [-0.3, 0.5], [-0.74, 0.46], [-0.62, 0.12], [-1.05, -0.2], [-0.46, -0.34], [0, -1.12], [0.46, -0.34], [1.05, -0.2], [0.62, 0.12], [0.74, 0.46], [0.3, 0.5], [0, 0.3]].map(([u, v]) => [x + (Math.cos(a) * u - Math.sin(a) * v) * r, y + (Math.sin(a) * u + Math.cos(a) * v) * r]), z = curve(pts, 5); shape(z, '#55793e', 0.95); for (const k of [2, 4, 6, 8, 10]) pen([pts[0], [lerp(pts[0][0], pts[k][0], 0.88), lerp(pts[0][1], pts[k][1], 0.88)]], 1.9, 0.75, '#c9d6a0'); };
    for (const q of [[[132, 348], [112, 326], [96, 310]], [[134, 340], [200, 346], [250, 326]], [[150, 300], [104, 250], [74, 222]], [[180, 262], [270, 280], [318, 276]]]) pen(curve(q, 8), 3, 0.9, '#8c9a50'); lobe(84, 300, 62, -0.7); lobe(262, 322, 62, 1.7); lobe(66, 204, 50, -0.35); lobe(332, 270, 44, 1.2);
    const umb = (x, y, r, n) => { for (let i = 0; i < n; i++) { const t = i * 2.4, k = Math.sqrt((i + 0.5) / n) * r, u = x + Math.cos(t) * k, v = y + Math.sin(t) * k * 0.94; pen([[x, y], [u, v]], 1.9, 0.75, '#a3ae58'); } for (let i = 0; i < n; i++) { const t = i * 2.4, k = Math.sqrt((i + 0.5) / n) * r, u = x + Math.cos(t) * k, v = y + Math.sin(t) * k * 0.94; for (let m = 0; m < 5; m++) { const e = m * 1.257 + i; pen([[u, v], [u + Math.cos(e) * 11, v + Math.sin(e) * 11]], 1, 0.7, '#8a8a34'); dot(u + Math.cos(e) * 11, v + Math.sin(e) * 11, 2.3, '#e0ad22'); } blob(u, v, 6.6, 6.2, 0, '#b4bd55', 0.95, { pen: 1.1 }); } };
    umb(216, 122, 84, 34); umb(326, 178, 42, 15);
  },
  hornet() { ground(200, 200, 140, 150, '#d8cbb2', 0.42); insect(200, 168, 2.05, 0.1, { abd: ['#3a2a24'], bands: [[0.05, 0.05, '#e6b53a'], [0.52, 0.24, '#e08a24'], [0.8, 0.3, '#5a3a22']], legs: '#e3b02c', thorax: '#2f2523', head: '#2f2523', face: '#e08a24', waist: 4, long: 66, wide: 23, wing: '#a98c68', wingL: 84, spread: 0.95 }); },
  euro() { ground(200, 200, 145, 150, '#e0cfa2', 0.42); insect(200, 160, 2.15, -0.08, { abd: ['#e8bd34'], bands: [[0, 0.2, '#7a3c22'], [0.32, 0.07, '#4a2c1e'], [0.5, 0.06, '#4a2c1e'], [0.68, 0.05, '#4a2c1e']], spots: [[9, 0.45], [9, 0.63], [7, 0.8]], legs: '#8a4a28', thorax: '#6a3522', head: '#a8622c', face: '#eabf3a', waist: 4, long: 76, wide: 26, wing: '#b08a5a', wingL: 86, spread: 0.95 }); },
  wasp() { ground(200, 200, 135, 145, '#ece0a4', 0.42); insect(200, 166, 2.1, 0.14, { abd: ['#f0c71f'], bands: [[0, 0.08, '#2a2320'], [0.22, 0.07, '#2a2320'], [0.4, 0.07, '#2a2320'], [0.58, 0.07, '#2a2320'], [0.76, 0.07, '#2a2320']], point: 2, spots: [[9, 0.34], [9, 0.52], [7, 0.7]], legs: '#e3b82c', thorax: '#2a2422', head: '#2a2422', face: '#f0c71f', waist: 6, long: 62, wide: 19, wing: '#c2b28c', wingL: 76, spread: 0.85 }); },
  varroa() {
    ground(205, 200, 140, 130, '#dcb09a', 0.4);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const t = -1.05 + i * 0.5, q = curve([[205 + s * Math.cos(t) * 92, 190 + Math.sin(t) * 62], [205 + s * (Math.cos(t) * 132), 186 + Math.sin(t) * 92 - 8], [205 + s * (Math.cos(t) * 148), 204 + Math.sin(t) * 112]], 7); pen(q, 11, 0.95, '#b0603c'); pen(q.map(([x, y]) => [x + 5 * s, y]), 1.3, 0.8); pen(q.map(([x, y]) => [x - 4 * s, y + 2]), 1, 0.6); }
    const B = ring(205, 190, 122, 82, 0, 0.02, 70); wash(B, '#a8452c', 0.95, { pool: [180, 222], deep: 0.34 }); outline(B, 2); wash(ring(176, 158, 46, 18, -0.25), '#f0c4a4', 0.55, { body: 0, edge: 0.4 });
    for (let i = 0; i < 130; i++) { const t = R() * TAU, k = 0.3 + R() * 0.7, x = 205 + Math.cos(t) * 120 * k, y = 190 + Math.sin(t) * 80 * k; pen([[x, y], [x + Math.cos(t) * 8, y + Math.sin(t) * 8]], 1, 0.5, '#5a2418'); }
    pen(curve([[112, 226], [205, 246], [298, 226]], 12), 1.2, 0.5); insect(88, 322, 0.62, 1.1, BEE); dot(96, 316, 4.4, '#a8452c'); pen(curve([[112, 306], [142, 292], [154, 274]], 6), 1.3, 0.7);
  },
  dance() {
    ground(200, 200, 158, 150, '#f0d48c', 0.4); comb(66, 76, 20, 9, 8, '#e2ae4e', (x, y) => Math.hypot((x - 200) / 1.1, y - 200) < 142 + J(8));
    const L = curve([[200, 92], [122, 66], [76, 140], [90, 258], [142, 326], [200, 306]], 10), Q = L.map(([x, y]) => [400 - x, y]), wig = Array.from({ length: 90 }, (_, i) => [200 + Math.sin(i * 0.5) * 13, 306 - i * 2.4]);
    for (const q of [L, Q, wig]) pen(q, 13, 0.9, '#fbf0d2'); // kept clear of the comb, so it can be read
    for (const q of [L, Q]) for (let i = 0; i < q.length - 3; i += 4) pen(q.slice(i, i + 3), 5.5, 0.95, '#a92e1b');
    pen(wig, 4.5, 0.95, '#a92e1b'); for (const s of [-1, 1]) pen([[200 + s * 106, 196], [200 + s * 122, 218], [200 + s * 136, 194]], 5.5, 0.95, '#a92e1b');
    insect(200, 126, 0.92, 0.1, BEE);
  },
  heat() {
    ground(200, 200, 165, 150, '#f3a36a', 0.5); wash(ring(200, 200, 92, 86, 0, 0.1), '#f0703a', 0.8, { body: 0 });
    for (const s of [-1, 1]) petal(200, 180, -Math.PI / 2 + s * 0.85, 158, 46, '#b59a78', { al: 0.5 });
    const all = Array.from({ length: 74 }, (_, i) => { const k = Math.sqrt((i + 0.5) / 74) * 118, t = i * 2.4; return [200 + Math.cos(t) * k, 206 + Math.sin(t) * k * 0.9, t]; }).reverse(); for (const [x, y, t] of all) speck(x, y, 2 + R() * 0.3, t - Math.PI / 2 + J(0.9));
    for (const [x, y] of [[84, 70], [318, 74], [60, 306], [346, 300]]) pen(curve([[x, y + 16], [x + 9, y + 6], [x - 4, y - 5], [x + 6, y - 16]], 6), 2.6, 0.8, '#c8502a');
  },
  venom() {
    ground(210, 196, 130, 150, '#f0dca0', 0.42); const sting = curve([[150, 92], [192, 190], [246, 320]], 12), L = [], r = [];
    sting.forEach(([x, y], i) => { const a = along(sting, Math.min(0.999, i / (sting.length - 1)))[2], w = lerp(21, 1.5, Math.pow(i / (sting.length - 1), 0.8)); L.push([x - Math.sin(a) * w, y + Math.cos(a) * w]); r.unshift([x + Math.sin(a) * w, y - Math.cos(a) * w]); });
    const sac = ring(132, 76, 62, 50, 0.5, 0.05); wash(sac, '#d9c27c', 0.85); outline(sac, 1.7); wash(ring(116, 58, 20, 11, 0.5), '#fff8e0', 0.7, { body: 0, edge: 0.3 });
    shape([...L, ...r], '#a8622c', 0.95, { pen: 1.8 }); pen(sting, 1.2, 0.6);
    for (let i = 10; i < 21; i++) { const [x, y, a] = along(sting, i / 24 + 0.08), w = lerp(21, 1.5, Math.pow(i / 24 + 0.08, 0.8)); for (const s of [-1, 1]) { const u = x - Math.sin(a) * w * s, v = y + Math.cos(a) * w * s; shape([[u + Math.cos(a) * 7, v + Math.sin(a) * 7], [u - Math.cos(a) * 9 - Math.sin(a) * 9 * s, v - Math.sin(a) * 9 + Math.cos(a) * 9 * s], [u - Math.cos(a) * 3, v - Math.sin(a) * 3]], '#8a4a22', 0.95, { pen: 1.2 }); } }
    shape(curve([[250, 322], [240, 346], [252, 360], [264, 346], [250, 322]], 8), '#e0b23a', 0.9); dot(247, 347, 2.6, '#fff');
  },
  swarm() {
    ground(200, 200, 150, 150, '#bfcf9c', 0.42); const q = stem([[10, 92], [130, 78], [250, 84], [392, 42]], 17, '#8d7156');
    for (const [t, a, l] of [[0.12, 1.1, 70], [0.22, -1.2, 72], [0.86, 1.0, 80], [0.78, -1.3, 74], [0.95, 0.2, 54], [0.05, -0.9, 54]]) { const [x, y] = along(q, t); leaf(x, y, a, l, l * 0.56); }
    for (let i = 0; i < 150; i++) { const k = i / 150, y = 340 - k * 262, half = 84 * Math.sin(Math.PI * Math.pow((350 - y) / 290, 0.62)) * (0.7 + 0.3 * k) + 8, x = 196 + J(half); speck(x, y, 1.5 + R() * 0.25, Math.PI + J(1.1)); }
    for (const [x, y, a] of [[76, 220, 1], [330, 196, -0.8], [312, 304, 0.5], [92, 320, -0.6]]) speck(x, y, 1.5, a);
  },
  basket() {
    ground(200, 200, 145, 140, '#ecd9a0', 0.42);
    const seg = (a, b, w0, w1, col) => { const t = Math.atan2(b[1] - a[1], b[0] - a[0]), n = [-Math.sin(t), Math.cos(t)], m = [lerp(a[0], b[0], 0.5), lerp(a[1], b[1], 0.5)], k = Math.max(w0, w1) * 0.56; shape(curve([[a[0] + n[0] * w0 / 2, a[1] + n[1] * w0 / 2], [m[0] + n[0] * k, m[1] + n[1] * k], [b[0] + n[0] * w1 / 2, b[1] + n[1] * w1 / 2], [b[0] - n[0] * w1 / 2, b[1] - n[1] * w1 / 2], [m[0] - n[0] * k, m[1] - n[1] * k], [a[0] - n[0] * w0 / 2, a[1] - n[1] * w0 / 2], [a[0] + n[0] * w0 / 2, a[1] + n[1] * w0 / 2]], 7), col, 0.95, { pen: 1.8 }); return [a, b]; };
    seg([78, 40], [130, 122], 42, 32, '#6a4526'); seg([130, 118], [238, 262], 30, 66, '#7d522c'); seg([242, 266], [290, 330], 46, 36, '#8a5c30'); seg([290, 332], [316, 358], 15, 12, '#6a4526'); seg([317, 360], [344, 374], 12, 8, '#6a4526');
    const P = ring(194, 200, 84, 46, 0.94, 0.09); wash(P, '#eeb222', 0.96, { deep: 0.22 }); outline(P, 1.8); for (let i = 0; i < 120; i++) { const t = R() * TAU, k = Math.sqrt(R()), u = Math.cos(t) * 78 * k, v = Math.sin(t) * 41 * k, c = Math.cos(0.94), s = Math.sin(0.94); blob(194 + u * c - v * s, 200 + u * s + v * c, 4, 3.6, 0, mix('#f6cf4a', '#d98f16', R()), 0.8, { pen: 0.7 }); }
    for (let i = 0; i < 22; i++) for (const s of [-1, 1]) { const k = -0.95 + i * 0.09, c = Math.cos(0.94), z = Math.sin(0.94), u = k * 88, v = s * 48 * Math.sqrt(Math.max(0.05, 1 - k * k)), x = 194 + u * c - v * z, y = 200 + u * z + v * c; pen(curve([[x + s * z * 9, y - s * c * 9], [x - s * z * 8, y + s * c * 8], [x - s * z * 13 + c * 11, y + s * c * 13 + z * 11]], 5), 1.5, 0.8, '#6a4020'); }
  },
  queen() { ground(200, 206, 150, 150, '#f0d48c', 0.42); comb(66, 84, 21, 8, 8, '#e2ae4e', (x, y) => Math.hypot(x - 200, y - 206) < 138 + J(10)); for (const [x, y, a] of [[92, 150, 1.9], [312, 158, -1.9], [88, 276, 1.3], [316, 282, -1.3]]) insect(x, y, 0.72, a, BEE); insect(200, 142, 1.66, 0.04, QUEEN); blob(200, 146, 9, 9, 0, '#fdfaf0', 0.5, { pen: 1.3 }); },
  nuc() {
    ground(200, 230, 160, 125, '#c9d2a0', 0.42); const P = (...q) => shape(q.map(([x, y]) => [x + J(1.5), y + J(1.5)]), q.col ?? '#e3cfa2', 0.9, { pen: 1.9 });
    const face = (q, col) => shape(q, col, 0.92, { pen: 1.9 }); void P;
    face([[74, 200], [262, 222], [262, 342], [74, 314]], '#e0c48c'); face([[262, 222], [338, 184], [338, 296], [262, 342]], '#b9945c'); face([[74, 200], [150, 168], [338, 184], [262, 222]], '#6a4a2c');
    for (let i = 0; i < 5; i++) { const k = i / 5 + 0.08, a = [lerp(74, 262, k), lerp(200, 222, k)], b = [a[0] + 76, a[1] - 34]; face([a, [a[0] + 20, a[1] + 2.4], [b[0] + 20, b[1] + 2.4], b], '#d9a94c'); }
    face([[74, 200], [262, 222], [212, 92], [36, 76]], '#efe0b8'); pen([[56, 132], [236, 150]], 1, 0.4); pen([[90, 258], [250, 280]], 0.9, 0.3); blob(168, 306, 15, 10, 0.1, '#3a2a20', 0.95); for (const [x, y, a] of [[150, 196, 0.6], [212, 200, -0.8], [262, 196, 0.4], [182, 320, 2.8], [142, 330, 1], [214, 300, -1.6], [300, 120, 0.8], [338, 82, 0.3], [120, 366, 1.4], [286, 168, 2]]) speck(x, y, 1.6, a);
  },
  moth() {
    ground(200, 200, 155, 135, '#c9bfd9', 0.42); const O = '#9a9a44', K = '#dc6f92';
    for (const s of [-1, 1]) { const m = (q) => curve(q.map(([x, y]) => [200 + s * x, y]), 9);
      const h = m([[14, 190], [70, 214], [104, 246], [62, 282], [16, 246], [14, 190]]); shape(h, K, 0.92); wash(m([[14, 190], [50, 206], [40, 250], [16, 240], [14, 190]]), '#4a2c34', 0.7, { body: 0 });
      const f = m([[12, 158], [92, 122], [184, 104], [166, 150], [108, 206], [40, 214], [12, 196], [12, 158]]); shape(f, O, 0.94); wash(m([[30, 198], [108, 176], [182, 108], [166, 150], [110, 204], [44, 212], [30, 198]]), K, 0.85, { body: 0 }); pen(m([[26, 176], [100, 160], [178, 106]]), 2, 0.7, '#b34a6e'); outline(f, 1.6); for (let i = 1; i < 5; i++) pen(m([[14, 176], [lerp(100, 170, i / 5), lerp(200, 128, i / 5)]]), 0.7, 0.35); dot(200 + s * 78, 152, 3, '#f4ecd8');
      pen(m([[6, 122], [20, 94], [46, 84]]), 3, 0.9, '#efe0d8'); pen(m([[6, 122], [20, 94], [46, 84]]), 1, 0.7); }
    shape(curve([[184, 172], [186, 250], [200, 312], [214, 250], [216, 172], [200, 160], [184, 172]], 8), O, 0.95); pen(curve([[200, 176], [201, 250], [200, 306]], 10), 5, 0.75, K); for (let i = 0; i < 6; i++) pen(curve([[186 + i, 200 + i * 17], [200, 206 + i * 17], [214 - i, 200 + i * 17]], 5), 1.1, 0.6); blob(200, 158, 21, 26, 0, O, 0.95); for (const s of [-1, 1]) pen(curve([[200 + s * 9, 140], [200 + s * 13, 160], [200 + s * 7, 180]], 6), 4, 0.8, K); blob(200, 126, 13, 11, 0, K, 0.95); for (const s of [-1, 1]) { blob(200 + s * 10, 124, 4, 5, 0, '#2a2024'); }
  },
  hedgehog() {
    ground(200, 250, 165, 100, '#a9b87e', 0.45); for (const [x, y] of [[142, 306], [250, 308], [176, 312], [284, 302]]) blob(x, y, 17, 8, 0, '#8a6248', 0.95);
    shape(curve([[262, 200], [306, 226], [352, 268], [350, 282], [322, 292], [262, 304], [230, 260], [262, 200]], 8), '#d3aa7c', 0.95); blob(355, 272, 10, 9, 0, '#2a2024', 0.98); dot(352, 268, 2, '#fff'); blob(304, 238, 7, 8, 0, '#2a2024', 0.98); dot(302, 235, 2, '#fff'); blob(262, 222, 14, 17, 0.3, '#b98a66'); pen(curve([[340, 288], [322, 286], [308, 276]], 6), 1.5, 0.75); for (let i = 0; i < 26; i++) { const x = 270 + R() * 50, y = 262 + R() * 30; pen([[x, y], [x - 8, y + 5]], 0.9, 0.4); }
    const S = ring(178, 222, 126, 92, 0, 0.03, 70).map(([x, y]) => [Math.min(x, 276 + (y > 222 ? -(y - 222) * 0.4 : 0)), Math.min(y, 302)]); wash(S, '#8d6a48', 0.95);
    for (let i = 0; i < 560; i++) { const t = R() * TAU, k = Math.sqrt(R()), x = 176 + Math.cos(t) * 122 * k, y = 222 + Math.sin(t) * 88 * k; if (y > 300 || (x > 262 && y > 214)) continue; const a = Math.atan2(y - 300, x - 292), l = 20 + R() * 15; pen([[x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l]], 2.3, 0.85, ['#e9d5ae', '#5a3d28', '#c9a676', '#3a2820'][i % 4]); }
    for (let i = 0; i < 40; i++) { const x = 40 + R() * 320, l = 16 + R() * 24; pen(curve([[x, 326], [x + J(5), 318 - l * 0.4], [x + J(14), 322 - l]], 5), 2, 0.8, green()); }
  },
  owl() {
    ground(200, 190, 170, 135, '#aab6cf', 0.45); const G = '#d9a860', W = '#fbf4e4';
    for (const s of [-1, 1]) { const m = (x, y) => [200 + s * x, y]; for (let j = 0; j < 2; j++) for (let i = 0; i < 11; i++) { const k = i / 10, x = lerp(j ? 24 : 42, j ? 120 : 138, k), y = lerp(176, 112, Math.sin(k * 1.5)), a = lerp(1.5, 0.12, k), q = petalQ(...m(x, y), s > 0 ? a : Math.PI - a, j ? 54 : lerp(92, 78, k), j ? 24 : 21, { fat: 0.7 }); wash(q, j ? G : mix('#ecd3a0', W, 0.3), 0.9); outline(q, 1.1, 0.7); if (!j) for (const u of [0.55, 0.78]) { const e = s > 0 ? a : Math.PI - a, c = [m(x, y)[0] + Math.cos(e) * 84 * u, y + Math.sin(e) * 84 * u]; pen([[c[0] - Math.sin(e) * 8, c[1] + Math.cos(e) * 8], [c[0] + Math.sin(e) * 8, c[1] - Math.cos(e) * 8]], 3.4, 0.5, '#8a6236'); } } const c = curve([m(18, 158), m(60, 124), m(130, 96), m(150, 112), m(80, 158), m(24, 196), m(18, 158)], 8); shape(c, G, 0.95); for (let i = 0; i < 22; i++) { const p = along(c, R()); dot(200 + (p[0] - 200) * 0.9, p[1] + 8 + R() * 9, 1.7, i % 2 ? '#6b6068' : '#fff'); } }
    for (let i = -2; i <= 2; i++) petal(200, 262, Math.PI / 2 + i * 0.2, 74, 24, '#ecd3a0'); for (const s of [-1, 1]) { pen([[200 + s * 15, 270], [200 + s * 20, 316]], 6, 0.9, '#e6d6b4'); for (const d of [-7, 0, 7]) pen([[200 + s * 20, 314], [200 + s * 20 + d, 328]], 2.4, 0.9); }
    const B = ring(200, 214, 42, 74, 0, 0.03); g.save(); g.fillStyle = W; trace(B); g.fill(); g.restore(); wash(B, '#d9c9b0', 0.5, { body: 0 }); outline(B, 1.6); for (let i = 0; i < 26; i++) dot(200 + J(32), 206 + R() * 62, 1.8, '#8a6a48', 0.8);
    blob(200, 128, 46, 42, 0, G, 0.95); const F = curve([[200, 104], [226, 92], [242, 122], [226, 154], [200, 168], [174, 154], [158, 122], [174, 92], [200, 104]], 8); g.save(); g.fillStyle = '#fffaf0'; trace(F); g.fill(); g.restore(); wash(F, '#d9c3ac', 0.4, { body: 0, edge: 4 }); outline(F, 1.7); for (const s of [-1, 1]) { blob(200 + s * 17, 126, 8.5, 9.5, 0, '#221a1e', 0.98); dot(200 + s * 17 - 2, 122, 2.4, '#fff'); } pen(curve([[200, 112], [200, 138]], 6), 1.2, 0.4); blob(200, 145, 4.5, 9, 0, '#e8c9a4', 0.95);
  },
  snail() {
    ground(200, 250, 165, 100, '#b4c489', 0.45); leaf(30, 318, 0.0, 350, 84, '#7f9a3f');
    shape(curve([[66, 300], [140, 282], [240, 284], [282, 250], [304, 202], [330, 200], [338, 226], [320, 274], [290, 306], [180, 314], [66, 300]], 8), '#d2b088', 0.95); for (let i = 0; i < 60; i++) { const k = R(); pen([[100 + k * 200, 292 + J(7)], [105 + k * 200, 295 + J(7)]], 1.1, 0.4); }
    for (const [x, y, l] of [[316, 204, 1], [330, 206, 0.9]]) { const q = curve([[x, y], [x + 8 * l, y - 32], [x + 20 * l, y - 62 * l]], 7); pen(q, 6, 0.95, '#c9a27c'); pen(q.map(([u, v]) => [u + 3, v]), 1, 0.7); blob(x + 20 * l, y - 64 * l, 6, 6, 0, '#3a2a24'); } for (const d of [0, 10]) pen([[336, 228 + d * 0.4], [354, 236 + d]], 4, 0.9, '#c9a27c');
    blob(186, 196, 104, 96, -0.1, '#c98f4e', 0.96, { deep: 0.28 }); const sp = Array.from({ length: 150 }, (_, i) => { const t = i * 0.117, r = 98 * Math.exp(-t * 0.135); return [180 + Math.cos(t + 0.9) * r, 200 + Math.sin(t + 0.9) * r * 0.93]; }); pen(sp, 2.6, 0.9); for (const d of [0.84, 0.91]) pen(sp.map(([x, y]) => [180 + (x - 180) * d, 200 + (y - 200) * d]), d < 0.9 ? 7 : 2.2, 0.55, '#6e4322'); for (let i = 0; i < 130; i += 3) { const [x, y] = sp[i]; pen([[x, y], [180 + (x - 180) * 0.8, 200 + (y - 200) * 0.8]], 1, 0.38); }
  },
  keeper() {
    ground(200, 200, 160, 150, '#b3b6cb', 0.45); const C = '#efe6cf';
    shape([[52, 306], [350, 300], [352, 322], [54, 328]], '#a07a50', 0.95, { pen: 1.8 }); for (const x of [78, 320]) shape([[x, 322], [x + 15, 322], [x + 14, 380], [x + 1, 380]], '#8a6540', 0.95);
    for (const s of [-1, 1]) { shape(curve([[190 + s * 8, 282], [190 + s * 46, 284], [190 + s * 44, 332], [190 + s * 40, 372], [190 + s * 14, 372], [190 + s * 12, 320], [190 + s * 8, 282]], 7), C, 0.9); shape(curve([[190 + s * 12, 364], [190 + s * 46, 362], [190 + s * 58, 384], [190 + s * 12, 385], [190 + s * 12, 364]], 6), '#55463c', 0.95); }
    shape(curve([[142, 182], [190, 164], [238, 182], [246, 292], [190, 302], [134, 292], [142, 182]], 8), C, 0.92, { pen: 1.8 }); pen(curve([[190, 176], [191, 240], [190, 296]], 8), 1.2, 0.6);
    shape(curve([[146, 184], [116, 224], [124, 262], [172, 258], [174, 240], [146, 234], [160, 204], [146, 184]], 7), C, 0.94); shape(curve([[234, 184], [262, 224], [254, 264], [208, 258], [206, 240], [236, 234], [222, 204], [234, 184]], 7), C, 0.94);
    blob(190, 246, 21, 11, 0, '#d9a47c'); shape([[172, 210], [208, 210], [205, 246], [175, 246]], '#b5432c', 0.96, { pen: 1.7 }); blob(190, 210, 18, 5, 0, '#5a3420'); for (const d of [-7, 6]) pen(curve([[190 + d, 200], [196 + d, 190], [188 + d, 180], [194 + d, 168]], 6), 1.6, 0.4, '#6b6068');
    blob(190, 124, 28, 32, 0, '#dba980', 0.95); for (const s of [-1, 1]) dot(190 + s * 10, 120, 2.6); pen(curve([[182, 138], [190, 142], [198, 138]], 5), 1.5, 0.8); wash(ring(190, 128, 52, 46, 0, 0.03), '#6b6068', 0.16, { body: 0, edge: 2 }); for (let i = -5; i <= 5; i++) { pen([[190 + i * 9, 92], [190 + i * 9.4, 164]], 0.6, 0.28); pen([[142, 128 + i * 7], [238, 128 + i * 7]], 0.6, 0.28); }
    blob(190, 88, 76, 15, 0, '#e3cb8c', 0.96, { pen: 1.8 }); shape(curve([[152, 86], [158, 52], [190, 42], [222, 52], [228, 86], [190, 94], [152, 86]], 7), '#e9d59c', 0.96); pen(curve([[153, 80], [190, 88], [227, 80]], 7), 6, 0.9, '#7a4a34');
    shape([[290, 256], [326, 256], [330, 300], [286, 300]], '#f2c34a', 0.9); shape([[284, 256], [308, 232], [332, 256]], '#5a4a44', 0.95); pen(curve([[296, 236], [308, 218], [320, 236]], 6), 2.2, 0.85); blob(308, 281, 5, 9, 0, '#fff3cf'); speck(330, 130, 1.5, 0.8); speck(62, 200, 1.5, -0.7);
  },
};
const seedOf = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7);
/** 1 painting, size across, on nothing, with the paper's tooth showing through it */
window.paint = (key, size) => {
  const c = document.createElement('canvas'); c.width = c.height = 800; g = c.getContext('2d'); g.translate(24, 24); g.scale(1.88, 1.88); R = dice(seedOf(key)); ART[key]();
  const im = g.getImageData(0, 0, 800, 800), d = im.data, N = dice(5), grain = Float32Array.from({ length: 401 * 401 }, () => N());
  for (let y = 0; y < 800; y++) for (let x = 0; x < 800; x++) { const i = (y * 800 + x) * 4; if (!d[i + 3]) continue; const n = grain[(y >> 1) * 401 + (x >> 1)] * 0.6 + grain[(y >> 2) * 401 + (x >> 2)] * 0.4; d[i + 3] *= 0.9 + n * 0.12; for (let j = 0; j < 3; j++) d[i + j] += (n - 0.5) * 20; }
  g.putImageData(im, 0, 0);
  const o = document.createElement('canvas'); o.width = o.height = size; const k = o.getContext('2d'); k.imageSmoothingQuality = 'high'; k.drawImage(c, 0, 0, size, size); return o;
};
window.KEYS = Object.keys(ART);
