// The 2 rollers the queens' paper is wound on, and the frame they turn in: how
// big it all is on this screen, and the rollers themselves, which are drawn
// again every time the paper moves. The paper goes round them as it would: what's
// on it bends away, and each is as fat as the paper it's holding.
// The rails and the blocks are renders (models/tree.py).
import { clamp } from './roll-plan';

/** the stretch of the shed's wall it hangs on, in millimetres: the box it's given there. A tall screen has a tall one (ROLL in shed.ts) */
export const wallFor = (vw: number, vh: number) => (vh > vw ? { w: 1300, h: 1500 } : { w: 2000, h: 1420 });
export type Board = {
  /** the box it's given in the shed, in millimetres */
  wall: { w: number; h: number };
  /** where it is on the screen, and how big */
  l: number; t: number; w: number; h: number;
  /** the paper, between the middles of the 2 rollers */
  x: number; y: number; pw: number; ph: number;
  /** the fattest a roller gets, and the bare wood */
  fat: number; core: number;
  knob: number; rail: number; lip: number; ribbon: number;
};
export function boardFor(vw: number, vh: number): Board {
  // whole pixels, so nothing's edge falls between 2
  const WALL = wallFor(vw, vh), n = Math.round, k = clamp(Math.min(vw / 393, vh / 640), 0.76, 1.3), size = (t: number) => { const h = vh - t - 8; return { t, h, w: 2 * Math.floor(Math.min(vw - 8, (h * WALL.w) / WALL.h) / 2) }; };
  // level with the Back button if there's room beside it, and under it if there isn't
  const high = size(14), { t, h, w } = (vw - high.w) / 2 >= 112 ? high : size(64), knob = n(17 * k), rail = n(20 * k), lip = n(9 * k), ribbon = 47, fat = n(28 * k), x = fat + 5, y = knob + rail + lip;
  return { wall: WALL, l: n((vw - w) / 2), t, w, h, x, y, pw: w - x * 2, ph: h - y - lip - rail - ribbon, fat, core: 10 * k, knob, rail, lip, ribbon };
}

/** How the paper's wound with this much of it (px) on 1 roller. long: how much there is altogether */
export const wound = (b: Board, on: number, long: number) => {
  const thin = b.fat * 0.44, full = thin + (b.fat - 1 - thin) * (0.6 + 0.4 * Math.min(1, long / (b.pw * 9))), k = (full * full - thin * thin) / Math.max(1, long), r = Math.sqrt(thin * thin + k * Math.max(0, on));
  return { r, /** how far round it's turned */ turn: (2 * (r - thin)) / k };
};

type G = CanvasRenderingContext2D;
/** ridges going round something `r` wide */
const ridges = (g: G, x: number, y: number, h: number, r: number, turn: number, n: number, dark: string, light: string) => {
  for (let i = 0; i < n; i++) { const a = (((turn + (i / n) * Math.PI * 2) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2), c = Math.cos(a); if (c <= 0.05) continue; const at = x + Math.sin(a) * r, w = Math.max(0.5, ((r * 2.4) / n) * c); g.fillStyle = dark; g.globalAlpha = 0.65; g.fillRect(at, y, w, h); g.fillStyle = light; g.globalAlpha = 0.4 * c; g.fillRect(at + w, y, w * 0.8, h); }
  g.globalAlpha = 1;
};
const round = (g: G, x: number, r: number, stops: [number, string][]) => { const f = g.createLinearGradient(x - r, 0, x + r, 0); stops.forEach(([a, c]) => f.addColorStop(a, c)); return f; };

/** 1 roller, on a canvas `fat * 2 + 6` wide with its middle in the middle. right: which. at: how far along the paper its middle is.
 *  k: pixels to 1, so each slice of the paper starts on one and there are no lines between them. bit: puts the paper from `from`, `wide` of it, here */
export function drawRoller(g: G, b: Board, right: boolean, at: number, w: { r: number; turn: number }, k: number, bit: (from: number, wide: number, x: number, y: number, w: number, h: number) => void) {
  const x = b.fat + 3, way = right ? 1 : -1, turn = way * w.turn, top = b.y, h = b.ph;
  g.clearRect(0, 0, b.fat * 2 + 6, b.h);
  // the turned end that sticks up out of the frame
  const kr = b.core * 1.05, kh = b.knob + 4;
  g.fillStyle = round(g, x, kr, [[0, '#2c1608'], [0.22, '#7a4a24'], [0.4, '#b98050'], [0.62, '#8a5630'], [1, '#241106']]);
  g.beginPath(); g.moveTo(x - kr, kh); g.lineTo(x - kr, 4); g.quadraticCurveTo(x - kr, 0.5, x - kr * 0.5, 0.5); g.lineTo(x + kr * 0.5, 0.5); g.quadraticCurveTo(x + kr, 0.5, x + kr, 4); g.lineTo(x + kr, kh); g.fill();
  g.save(); g.clip(); ridges(g, x, 2.5, kh, kr, turn, 11, '#2a1206', '#e0aa74'); g.restore();
  // only shadow between the paper and the edge of the lips
  g.fillStyle = '#1b0c04'; g.fillRect(right ? x : x - b.fat, top - 1, b.fat, h + 2);
  // the paper on it: from the middle out, more and more of it in less and less room, further off and into the dark
  const n = Math.max(8, Math.ceil(w.r)), far = (d: number) => (1 - Math.sqrt(Math.max(0, 1 - (d / w.r) ** 2))) * w.r * 0.3, e = (m: number) => Math.round((x + way * (m / n) * w.r) * k) / k;
  for (let i = 0; i < n; i++) {
    const X0 = e(i), X1 = e(i + 1), W = Math.abs(X1 - X0), d0 = Math.min(w.r, Math.abs(X0 - x)), d1 = Math.min(w.r, Math.abs(X1 - x)), a0 = Math.asin(d0 / w.r), a1 = Math.asin(d1 / w.r), y = far((d0 + d1) / 2);
    if (W) bit(right ? at + a0 * w.r : at - a1 * w.r, (a1 - a0) * w.r, Math.min(X0, X1), top + y, W, h - y * 2);
  }
  // the sun's on the left, so the left roller has it on its shoulder
  const tone = g.createLinearGradient(x, 0, x + way * w.r, 0);
  (right ? [[0, '60,30,8,.06'], [0.35, '56,28,8,.26'], [0.7, '46,20,5,.6'], [1, '26,10,2,.92']] : [[0, '255,249,230,.08'], [0.28, '255,249,230,.32'], [0.46, '200,160,100,.08'], [0.75, '56,28,8,.4'], [1, '26,10,2,.9']] as [number, string][]).forEach(([a, c]) => tone.addColorStop(a as number, `rgba(${c})`));
  const rim = Array.from({ length: 17 }, (_, i) => Math.sin((i / 16) * Math.PI * 0.5) * w.r); g.fillStyle = tone; g.beginPath(); rim.forEach((m) => g.lineTo(x + way * (m + 0.3), top + far(m) - 0.6)); [...rim].reverse().forEach((m) => g.lineTo(x + way * (m + 0.3), top + h - far(m) + 0.6)); g.fill();
  // where the flat of it starts to turn
  const inn = g.createLinearGradient(x, 0, x - way * b.fat, 0); (right ? [[0, 'rgba(60,30,8,.06)'], [0.25, 'rgba(255,250,232,.34)'], [0.6, 'rgba(255,250,232,.1)'], [1, 'rgba(255,250,232,0)']] : [[0, 'rgba(255,248,226,.1)'], [0.35, 'rgba(90,52,16,.16)'], [1, 'rgba(90,52,16,0)']] as [number, string][]).forEach(([a, c]) => inn.addColorStop(a as number, c as string));
  g.fillStyle = inn; g.fillRect(right ? x - b.fat : x, top, b.fat, h);
  // the lips that keep it straight, as wide as it'll ever get
  const R = b.fat + 1;
  for (const y of [top - b.lip, top + h]) {
    g.fillStyle = 'rgba(30,12,2,.35)'; if (y < top) g.fillRect(x - R, top, R * 2, 3.5);
    g.fillStyle = round(g, x, R, [[0, '#24110a'], [0.16, '#6d4120'], [0.38, '#c08a55'], [0.6, '#976135'], [0.86, '#4c2810'], [1, '#1f0d05']]); g.fillRect(x - R, y, R * 2, b.lip);
    g.save(); g.globalAlpha = 1; ridges(g, x, y + 1, b.lip - 2, R, turn, 9, 'rgba(48,22,8,.55)', 'rgba(230,182,130,.4)'); g.restore();
    g.fillStyle = 'rgba(255,226,170,.35)'; g.fillRect(x - R + 2, y, R * 2 - 4, 0.8); g.fillStyle = 'rgba(20,8,0,.5)'; g.fillRect(x - R, y + b.lip - 0.8, R * 2, 0.8);
  }
}
