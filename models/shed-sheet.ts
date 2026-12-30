// Puts the pictures models/shed.py makes where the game loads them, and writes down
// where everything in the shed is (src/scripts/hive/shed-where.ts).
// Each picture's made twice from the same renders: 1 for tablets and laptops, and a small one (-s) for
// phones, which would run out of room unpacking the big ones. hive/shed.ts picks.
//   bun models/shed-sheet.ts <dir the pictures are in> [how many pixels high the room is on a phone]
import { mkdirSync } from 'node:fs';
import sharp from 'sharp';

const from = process.argv[2], to = 'public/assets/hive/shed';
if (!from) throw new Error('Say where the pictures are.');
mkdirSync(to, { recursive: true });
type Layer = { at: number[]; size: number[]; turn: number[] };
const { room, layers, boxes }: { room: number[]; layers: Record<string, Layer>; boxes: Record<string, number[]> } = await Bun.file(`${from}/where.json`).json();
const [W, H, EYE, TOP, LAP] = room;
const size = async (b: string | Buffer) => { const m = await sharp(b).metadata(); return [m.width!, m.height!]; };
const FULL = Math.round(H * ((await size(`${from}/wall.png`))[0] / (W + 2 * LAP)));
const SMALL = Number(process.argv[3] ?? 1280) / FULL, BIG = Math.min(1, 1800 / FULL); // 1800 is a tablet's or a sharp laptop's whole height
/** a picture, in both sizes */
const save = async (name: string, b: Buffer, quality: number, alphaQuality = 85) => {
  const [w, h] = await size(b);
  await sharp(b).resize(Math.round(w * BIG), Math.round(h * BIG), { fit: 'fill' }).webp({ quality, alphaQuality, effort: 6, smartSubsample: true }).toFile(`${to}/${name}.webp`);
  await sharp(b).resize(Math.round(w * SMALL), Math.round(h * SMALL), { fit: 'fill' }).webp({ quality: quality - 14, alphaQuality: alphaQuality - 15, effort: 6, smartSubsample: true }).toFile(`${to}/${name}-s.webp`);
};
const pic = (k: string) => `${from}/${k}.png`;
/** some of `b` in `a`, and nowhere less than half of `b` */
const blend = async (a: string | Buffer, b: string | Buffer, k: number, crop?: { left: number; top: number; width: number; height: number }) => {
  const [w, h] = await size(a), over = crop ? await sharp(b).extract(crop).resize(w, h, { fit: 'fill' }).png().toBuffer() : b;
  const [x, y] = await Promise.all([a, over].map((f) => sharp(f).ensureAlpha().raw().toBuffer()));
  const out = Buffer.from(x);
  for (let i = 0; i < x.length; i += 4) if (x[i + 3] && y[i + 3]) for (let c = 0; c < 3; c++) out[i + c] = Math.round(Math.max(x[i + c] * (1 - k) + y[i + c] * k, y[i + c] * 0.5));
  return sharp(out, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
};

// the shadows of what stands there, let up a bit: you see round things here, which 1 picture of the wall behind them can't
const wall = await blend(pic('wall'), pic('wall-bare'), 0.45), top = await blend(pic('top'), pic('top-bare'), 0.35);
await save('wall', wall, 80, 90);
const made: Record<string, Buffer> = { top };
const [tw] = await size(top), [, th] = await size(top), P = layers['nucs-top1'], u = tw / (W + 2 * LAP);
for (const n of [1, 2, 3]) made[`nucs-top${n}`] = await blend(pic(`nucs-top${n}`), pic('top-bare'), 0.35, { left: Math.round((P.at[0] + W / 2 + LAP) * u), top: 0, width: Math.round(P.size[0] * u), height: th });

// the window's frame stands on the sill, but its picture's on the wall behind: the paint in front of its feet goes on under them
{
  const [w, h] = await size(pic('sill-top')), foot = Math.ceil(h * 0.40), line = await sharp(pic('sill-top')).extract({ left: 0, top: foot, width: w, height: 2 }).resize(w, foot, { fit: 'fill' }).toBuffer();
  const k = w / layers['sill-top'].size[0], x0 = layers['sill-top'].at[0], feet = [[-boxes.window[2] / 2 - 0.085, -boxes.window[2] / 2 + 0.03], [boxes.window[2] / 2 - 0.03, boxes.window[2] / 2 + 0.085]];
  made['sill-top'] = await sharp(pic('sill-top')).composite(await Promise.all(feet.map(async ([a, b]) => ({ input: await sharp(line).extract({ left: Math.round((a - x0) * k), top: 0, width: Math.round((b - a) * k), height: foot }).toBuffer(), left: Math.round((a - x0) * k), top: 0 })))).png().toBuffer();
}

// everything else is packed into 3 sheets. Each has its edge pixels round it again, so nothing next to it shows, small or not
const PAD = 8, where: Record<string, [string, number, number, number, number]> = {};
const pack = async (name: string, keys: string[], wide: number, quality: number) => {
  const put: { input: Buffer; left: number; top: number; k: string; w: number; h: number }[] = [];
  const all = await Promise.all(keys.map(async (k) => { const input = made[k] ?? Buffer.from(await Bun.file(pic(k)).arrayBuffer()), [w, h] = await size(input); return { k, input, w, h }; }));
  let x = 0, y = 0, row = 0, W2 = 0;
  for (const p of all.sort((a, b) => b.h - a.h)) {
    if (x && x + p.w + PAD * 2 > wide) { x = 0; y += row; row = 0; }
    put.push({ ...p, left: x, top: y, input: await sharp(p.input).ensureAlpha().extend({ top: PAD, bottom: PAD, left: PAD, right: PAD, extendWith: 'copy' }).png().toBuffer() });
    x += p.w + PAD * 2; row = Math.max(row, p.h + PAD * 2); W2 = Math.max(W2, x);
  }
  const H2 = y + row;
  const all1 = await sharp({ create: { width: W2, height: H2, channels: 4, background: '#0000' } }).composite(put.map(({ input, left, top: t }) => ({ input, left, top: t }))).png().toBuffer();
  await save(name, all1, quality);
  for (const p of put) where[p.k] = [name, (p.left + PAD) / W2, (p.top + PAD) / H2, p.w / W2, p.h / H2];
};
const long = ['top', 'front', 'under', 'roof'], ends = ['end-l', 'end-r'];
await pack('bench', long, tw + PAD * 2, 80);
await pack('ends', ends, 1e5, 72);
await pack('things', Object.keys(layers).filter((k) => k !== 'wall' && !long.includes(k) && !ends.includes(k)), Math.max(2600, Math.round(3.2 * u)), 84);

// the glass, which nobody's cleaned: dirt in the corners of the 4 panes, and a bit of the room in it
{
  const [, , w, h] = boxes.window, GW = 1060, GH = Math.round((GW * h) / w), px = Buffer.alloc(GW * GH * 4);
  const hash = (x: number, y: number) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const soft = (t: number) => t * t * (3 - 2 * t), mix = (a: number, b: number, t: number) => a + (b - a) * t;
  const noise = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), a = soft(x - i), b = soft(y - j); return mix(mix(hash(i, j), hash(i + 1, j), a), mix(hash(i, j + 1), hash(i + 1, j + 1), a), b); };
  const cloud = (x: number, y: number) => { let s = 0, a = 0.5; for (let o = 0; o < 6; o++) { s += a * noise(x, y); x *= 2.1; y *= 2.1; a *= 0.5; } return s; };
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const s = i / GW, t = j / GH, a = (s * 2) % 1, b = t < 0.473 ? t / 0.473 : (t - 0.473) / 0.527, m = Math.min(1, 16 * a * (1 - a) * b * (1 - b)), n = cloud(s * 9 + 3, t * 7), run = cloud(s * 60, t * 3 + 9);
    const dirt = soft(1 - Math.min(1, m / 0.55)) * Math.max(0, n * 1.9 - 0.55) * 0.5 + Math.max(0, run - 0.56) * 0.35 * b + soft(Math.max(0, (b - 0.72) / 0.28)) * n * 0.22;
    const d = s * 1.35 + t * 0.75, shine = (soft(Math.max(0, 1 - Math.abs(d - 0.62) / 0.13)) + 0.6 * soft(Math.max(0, 1 - Math.abs(d - 0.86) / 0.045)) + 0.8 * soft(Math.max(0, 1 - Math.abs(d - 1.52) / 0.15))) * (0.8 + 0.3 * n) * 0.12;
    const k = Math.min(0.6, dirt + shine + 0.035), q = shine / (dirt + shine + 0.035), at = (j * GW + i) * 4;
    px[at] = mix(196, 255, q); px[at + 1] = mix(170, 246, q); px[at + 2] = mix(122, 226, q); px[at + 3] = Math.round(k * 255);
  }
  await save('glass', await sharp(px, { raw: { width: GW, height: GH, channels: 4 } }).png().toBuffer(), 70, 80);
}
await sharp(pic('desk')).flatten({ background: '#0c0603' }).webp({ quality: 74, effort: 6, smartSubsample: true }).toFile(`${to}/desk.webp`);

const n = (v: number) => +v.toFixed(5), line = (k: string, v: (string | number)[]) => `  ${/^[a-z0-9]+$/.test(k) ? k : `'${k}'`}: [${v.map((x) => (typeof x === 'string' ? `'${x}'` : n(x))).join(', ')}],`;
await Bun.write('src/scripts/hive/shed-where.ts', `// Where things are in the shed. Written by models/shed-sheet.ts: don't edit it, run that.

/** the wall you see, in metres: how wide and how tall, and how far off you stand. The middle of the window's at 0, 3.6 in from the left */
export const ROOM = { w: ${W}, h: ${H}, eye: ${EYE}, /** how far its picture goes on past each end */ lap: ${LAP} } as const;
export const ASPECT = ${W} / ${H};

/** What can be touched, as [left, top, width, height] from 0 to 1 across and down the wall, and how many metres out from it */
export const WHERE = {
${Object.entries(boxes).map(([k, [x, z, w, h, y]]) => line(k, [(x + W / 2) / W, (TOP - z) / H, w / W, h / H, -y])).join('\n')}
} as const;

/** Every picture but the wall: which sheet it's on and where in it (0 to 1), then in metres its top left corner (across, down, out from
 *  the wall), how wide and tall it is, and how it's turned: degrees round, and tipped back */
export const PARTS = {
${Object.entries(layers).filter(([k]) => where[k]).map(([k, { at: [x, y, z], size: [w, h], turn }]) => line(k, [...where[k], x + W / 2, TOP - z, -y, w, h, ...turn])).join('\n')}
} as const;
`);
