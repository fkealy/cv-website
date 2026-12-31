// Puts the pictures models/start.py makes where the game loads them, and writes down how big
// each one is and where things are on it (src/scripts/hive/start-where.ts).
//   bun models/start-sheet.ts <dir the pictures are in>
import { mkdirSync } from 'node:fs';
import sharp from 'sharp';

const from = process.argv[2], to = 'public/assets/hive/start';
if (!from) throw new Error('Say where the pictures are.');
mkdirSync(to, { recursive: true });
type Pic = { size: [number, number]; wide: number; spots?: Record<string, number[]> };
const made: Record<string, Pic> = await Bun.file(`${from}/where.json`).json();

/** how hard each is squeezed, in the order the player meets them. `fade`: its shadow runs off the picture, so it goes to nothing by the edge */
const PICS: Record<string, { q: number; fade?: number; solid?: string; says: string }> = {
  front: { q: 58, says: 'the wall outside, with a hole where the door goes' },
  'front-wide': { q: 66, says: 'the same with more wall at the sides, only for a wide screen' },
  door: { q: 72, says: 'the door from outside. Its hinges are on its left' },
  step: { q: 66, says: 'looking out from inside, with the box on the step. The meadow shows through the doorway' },
  'step-wide': { q: 66, says: 'the same with more wall at the sides, only for a wide screen' },
  'door-in': { q: 70, says: 'the door from inside. Its hinges are on its right' },
  'floor-shut': { q: 66, says: "the floor of step with no sun on it, for while the door's shut. Lay it on step at 'over', and fade it out as the door opens" },
  nuc: { q: 74, says: 'the box on the step, by itself' },
  mirror: { q: 72, fade: 0.05, says: 'the mirror. Its glass is clear, but for the marks on it' },
  keeper: { q: 82, says: 'you. The same shape as the glass' },
  'keeper-back': { q: 60, solid: '#1a0f08', says: "the shed behind you. The same shape as the glass" },
  card: { q: 78, fade: 0.05, says: 'the card you write on' },
  box: { q: 80, fade: 0.07, says: 'the box open, from above' },
  lid: { q: 80, says: "its lid, from the same place. Lay it on box at 'over', and it's shut" },
  frame: { q: 50, says: '1 frame, face on' },
  tag: { q: 80, says: 'the luggage tag' },
};

let all = 0, open = 0;
for (const [k, { q, fade, solid }] of Object.entries(PICS)) {
  let pic = sharp(`${from}/${k}.png`).ensureAlpha();
  if (fade) {
    const { data, info } = await pic.raw().toBuffer({ resolveWithObject: true }), { width: w, height: h } = info, d = fade * Math.min(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const t = Math.min(1, Math.min(x, y, w - 1 - x, h - 1 - y) / d);
      if (t < 1) data[(y * w + x) * 4 + 3] *= t * t * (3 - 2 * t);
    }
    // its shadow has grain in it, which you can't see but takes more room than the picture: smooth it
    const was = Buffer.from(data), faint = (i: number) => was[i + 3] < 200 && was[i] + was[i + 1] + was[i + 2] < 60;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (!faint(i)) continue;
      let sum = 0, n = 0;
      for (let b = Math.max(0, y - 3); b <= Math.min(h - 1, y + 3); b++) for (let a = Math.max(0, x - 3); a <= Math.min(w - 1, x + 3); a++) { const j = (b * w + a) * 4; if (faint(j)) { sum += was[j + 3]; n++; } }
      data[i] = data[i + 1] = data[i + 2] = 0; data[i + 3] = sum / n < 3 ? 0 : Math.round(sum / n);
    }
    pic = sharp(data, { raw: { width: w, height: h, channels: 4 } });
  }
  if (k === 'lid') {   // cut down to the lid, and where that goes on the box
    const { data, info } = await pic.raw().toBuffer({ resolveWithObject: true }), { width: w, height: h } = info;
    let [l, t, r, b] = [w, h, 0, 0];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 2) { l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); b = Math.max(b, y + 1); }
    const [W, H] = made.lid.size;
    made.lid = { ...made.lid, size: [(W * (r - l)) / w, (H * (b - t)) / h], spots: { over: [l / w, t / h, (r - l) / w, (b - t) / h] } };
    pic = sharp(data, { raw: { width: w, height: h, channels: 4 } }).extract({ left: l, top: t, width: r - l, height: b - t });
  }
  if (k === 'mirror') {   // the same for the dust on its glass, which is all 1 colour
    const { data, info } = await pic.raw().toBuffer({ resolveWithObject: true }), { width: w, height: h } = info, was = Buffer.from(data), dust = (i: number) => was[i + 3] < 70 && was[i] > 90;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (!dust(i)) continue;
      let sum = 0, n = 0;
      for (let b = Math.max(0, y - 2); b <= Math.min(h - 1, y + 2); b++) for (let a = Math.max(0, x - 2); a <= Math.min(w - 1, x + 2); a++) { const j = (b * w + a) * 4; if (dust(j)) { sum += was[j + 3]; n++; } }
      data[i] = 184; data[i + 1] = 166; data[i + 2] = 140; data[i + 3] = 2 * Math.round(sum / n / 2);
    }
    pic = sharp(data, { raw: { width: w, height: h, channels: 4 } });
  }
  if (/^(step|floor)/.test(k)) {   // nothing shows between the floorboards
    const { data, info } = await pic.raw().toBuffer({ resolveWithObject: true }), { width: w, height: h } = info, d = made[k].spots?.doorway, foot = d ? Math.ceil((d[1] + d[3]) * h) : 0;
    for (let i = foot * w * 4; i < data.length; i += 4) { const a = data[i + 3] / 255; for (let c = 0; c < 3; c++) data[i + c] *= a; data[i + 3] = 255; }
    pic = sharp(data, { raw: { width: w, height: h, channels: 4 } });
  }
  if (solid) pic = pic.flatten({ background: solid });
  const { size, width, height } = await pic.webp({ quality: q, alphaQuality: k === 'mirror' ? 60 : 85, effort: 6, smartSubsample: true }).toFile(`${to}/${k}.webp`);
  if (!k.endsWith('-wide')) { all += size; open += width * height * 4; }
  console.log(k.padEnd(12), `${width}x${height}`.padEnd(10), `${(size / 1024).toFixed(0)} KB`);
}
console.log(`a phone loads ${(all / 1024).toFixed(0)} KB, ${(open / 1048576).toFixed(1)} MB unpacked`);

const n = (v: number) => +v.toFixed(4), key = (k: string) => (/^[a-z0-9]+$/i.test(k) ? k : `'${k}'`);
const place = (v: number[]) => (v.length === 1 ? n(v[0]) : `[${v.map(n).join(', ')}]`);
await Bun.write('src/scripts/hive/start-where.ts', `// The pictures the game starts with, and where things are on them. Written by models/start-sheet.ts: don't edit it, run that.

/** Each picture's width and height in metres (w, h), then the places on it from 0 to 1 across and down: [left, top, width, height],
 *  or [across, down] for a point. \`horizon\` is how far down eye level is, and \`turn\` is how many degrees clockwise the writing goes.
 *  front, door, step and door-in (and the wide ones) are all to the same scale, so a door fits its \`doorway\`. */
export const START = {
${Object.entries(PICS).map(([k, { says }]) => `  /** ${says} */\n  ${key(k)}: { w: ${n(made[k].size[0])}, h: ${n(made[k].size[1])}${Object.entries(made[k].spots ?? {}).map(([s, v]) => `, ${key(s)}: ${place(v)}`).join('')} },`).join('\n')}
} as const;
`);
