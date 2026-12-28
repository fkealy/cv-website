// Puts the pictures models/jar.py makes into the files the game loads: a strip
// of 13 fills for each of the 3 honeys, the cloth lid, and the shelf.
//   bun models/jar-sheet.ts <dir the pictures are in>
import { mkdirSync } from 'node:fs';
import sharp from 'sharp';

const from = process.argv[2], to = 'public/assets/hive/jars';
if (!from) throw new Error('Say where the pictures are.');
mkdirSync(to, { recursive: true });
// the jar and its lid, less the empty edges: the same numbers as CUT in src/scripts/hive/jars.ts
const cut = { left: 40, top: 88, width: 280, height: 294 };
const part = (f: string) => sharp(`${from}/${f}.png`).extract(cut).png().toBuffer();
for (const tone of ['pale', 'amber', 'dark']) {
  const all = await Promise.all(Array.from({ length: 13 }, (_, k) => part(k ? `${tone}-${String(k).padStart(2, '0')}` : 'pale-00')));
  await sharp({ create: { width: cut.width * 13, height: cut.height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite(all.map((input, k) => ({ input, left: k * cut.width, top: 0 }))).webp({ quality: 82, alphaQuality: 90, effort: 6 }).toFile(`${to}/${tone}.webp`);
}
await sharp(await part('lid')).webp({ quality: 84 }).toFile(`${to}/lid.webp`);
// the plank: its last fifth is faded over its start, so one follows another with no join
const W = 720, over = 180, box = { top: 38, height: 84 };
const main = sharp(`${from}/board.png`).extract({ left: 0, width: W, ...box });
const fade = Buffer.from(`<svg width="${over}" height="${box.height}"><defs><linearGradient id="g"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`);
const tail = await sharp(`${from}/board.png`).extract({ left: W, width: over, ...box }).composite([{ input: fade, blend: 'dest-in' }]).png().toBuffer();
await sharp(await main.png().toBuffer()).composite([{ input: tail, left: 0, top: 0 }]).flatten({ background: '#1a0e08' }).webp({ quality: 80 }).toFile(`${to}/shelf.webp`);
