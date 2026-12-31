// Puts the pictures models/shed.py makes where the game loads them, and writes down where
// everything in the shed is (src/scripts/hive/shed-where.ts).
// Each wall is 1 picture, dusty and clean, and each thing that comes and goes is a picture that's
// laid over it. That's worked out from 2 renders, with it there and without: where the thing is it's
// itself, and round it it's only the shadow it throws, so it sits on either wall.
// Everything's made twice: 1 for tablets and laptops, and a small one (-s) for phones.
//   bun models/shed-sheet.ts <dir the pictures are in> [pixels to a metre on a phone]
import { mkdirSync, readdirSync } from 'node:fs';
import sharp from 'sharp';

const from = process.argv[2], to = 'public/assets/hive/shed', small = Number(process.argv[3] ?? 465);
if (!from) throw new Error('Say where the pictures are.');
mkdirSync(to, { recursive: true });
type Where = { half: number; eye: number; roof: number; lap: number; ppm: number; walls: Record<string, number[]>; rects: Record<string, number[]>; cores: Record<string, number[]> };
const [bare, full] = await Promise.all(['bare', 'full'].map(async (s) => (await Bun.file(`${from}/where-${s}.json`).json()) as Where));
const has = new Set(readdirSync(from)), k = Math.min(1, small / full.ppm);
const save = async (name: string, b: Buffer | string, quality: number, alphaQuality = 85) => {
  const m = await sharp(b).metadata();
  await Promise.all([
    sharp(b).webp({ quality, alphaQuality, effort: 6, smartSubsample: true }).toFile(`${to}/${name}.webp`),
    sharp(b).resize(Math.round(m.width! * k), Math.round(m.height! * k), { fit: 'fill' }).webp({ quality: quality - 12, alphaQuality: alphaQuality - 15, effort: 6, smartSubsample: true }).toFile(`${to}/${name}-s.webp`),
  ]);
};
/** the window's a hole: the haze in it is noise, so all that's left there is clean glass */
const clearWindow = async (f: string) => {
  const { data, info } = await sharp(f).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) { const a = data[i + 3]; data[i + 3] = a < 90 ? 0 : a > 200 ? 255 : Math.round(((a - 90) / 110) * 255); }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
};
await Promise.all(['bare', 'full'].flatMap((s) => ['bench', 'queens', 'door', 'shelves'].map(async (w) => save(`${s}-${w}`, w === 'bench' ? await clearWindow(`${from}/${s}-${w}.png`) : `${from}/${s}-${w}.png`, 80, 95))));

const raw = async (f: string) => sharp(`${from}/${f}.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const rects = { ...bare.rects, ...full.rects }, cores = { ...bare.cores, ...full.cores };
for (const key of Object.keys(rects)) {
  if (!has.has(`${key}-1.png`)) throw new Error(`No picture of ${key}`);
  const [b, m] = await Promise.all([raw(`${key}-1`), raw(`${key}-m`)]), [, face] = key.split('@'), made = bare.rects[key] ? bare : full, [l, , , t] = rects[key], [L, , , T] = made.walls[face];
  const a = await sharp(`${from}/${made === bare ? 'bare' : 'full'}-${face}.png`).ensureAlpha().extract({ left: Math.round((l - L) * made.ppm), top: Math.max(0, Math.round((T - t) * made.ppm)), width: b.info.width, height: b.info.height }).raw().toBuffer({ resolveWithObject: true });
  const w = b.info.width, h = b.info.height, out = Buffer.alloc(w * h * 4);
  // the shadow, softened a little, as the 2 renders each have grain of their own
  const dark = Buffer.alloc(w * h);
  for (let i = 0, p = 0; p < w * h; i += 4, p++) {
    const A = a.data[i] * 0.3 + a.data[i + 1] * 0.59 + a.data[i + 2] * 0.11, B = b.data[i] * 0.3 + b.data[i + 1] * 0.59 + b.data[i + 2] * 0.11, x = p % w, y = (p / w) | 0;
    const edge = Math.min(1, Math.min(x, y, w - 1 - x, h - 1 - y) / (w * 0.05 + 4)); // nothing stops dead at the edge of the picture
    dark[p] = a.data[i + 3] < 128 ? 0 : Math.max(0, Math.min(1, (1 - B / Math.max(6, A) - 0.03) * 1.03)) * edge * 255;
  }
  const soft = await sharp(dark, { raw: { width: w, height: h, channels: 1 } }).blur(Math.max(0.6, w / 500)).extractChannel(0).raw().toBuffer();
  for (let i = 0, p = 0; p < w * h; i += 4, p++) {
    const it = m.data[i + 3] / 255, sh = (soft[p] / 255) * (1 - it), al = it + sh; // the thing over its shadow
    for (let c = 0; c < 3; c++) out[i + c] = al ? Math.round((b.data[i + c] * it + 8 * sh) / al) : 0;
    out[i + 3] = Math.round(al * 255);
  }
  await save(key.replace('@', '-'), await sharp(out, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer(), 84);
}
// the bench from above, for opening the post on
if (has.has('desk.png')) await sharp(`${from}/desk.png`).flatten({ background: '#0c0603' }).webp({ quality: 74, effort: 6, smartSubsample: true }).toFile(`${to}/desk.webp`);

// something by a corner can be seen on 2 walls: the second of them's called order_shelves
const list = (o: Record<string, number[]>) => Object.entries(o).map(([key, v], i, all) => { const [one, w] = key.split('@'), n = all.findIndex(([x]) => x.startsWith(`${one}@`)) < i ? `${one}_${w}` : one; return `  ${n}: ['${w ?? n}', ${v.map((x) => +x.toFixed(4)).join(', ')}],`; }).join('\n');
await Bun.write('src/scripts/hive/shed-where.ts', `// Where things are in the shed. Written by models/shed-sheet.ts: don't edit it, run that.
// It's all measured from your eye, which stays put in the middle of the room: every number is metres
// on a wall ${full.half} m away, as [left, right, bottom, top], with 0, 0 straight ahead.

export type WallName = 'bench' | 'queens' | 'door' | 'shelves';
/** half is from the middle of the room to any wall, and eye how high up you're looking from */
export const ROOM = { half: ${full.half}, eye: ${full.eye}, roof: ${full.roof} } as const;
/** how much there is of each wall's picture. They go on past the floor and the ceiling */
export const WALLS: Record<WallName, readonly [number, number, number, number]> = {
${Object.entries(full.walls).map(([n, v]) => `  ${n}: [${v.map((x) => +x.toFixed(4)).join(', ')}],`).join('\n')}
};
/** each thing that comes and goes: which wall, and where its picture goes on it */
export const PICS = {
${list(rects)}
} as const satisfies Record<string, readonly [WallName, number, number, number, number]>;
/** and where the thing itself is on that, without its shadow */
export const THINGS = {
${list(cores)}
} as const satisfies Record<string, readonly [WallName, number, number, number, number]>;
`);
console.log(Object.keys(rects).join(' '));
