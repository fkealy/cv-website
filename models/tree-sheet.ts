// Puts the pictures models/tree.py and tree-paper.py make where the family tree loads them.
//   bun models/tree-sheet.ts <dir the pictures are in> [where to]
import sharp from 'sharp';

const from = process.argv[2], to = process.argv[3] ?? 'public/assets/hive/tree';
if (!from) throw new Error('Say where the pictures are.');
// the boards join up down the page: the last stretch fades into the first
const JOIN = 170;
const { data, info } = await sharp(`${from}/boards.png`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const row = info.width * 3, height = info.height - JOIN, out = Buffer.alloc(row * height);
for (let y = 0; y < height; y++) for (let x = 0; x < row; x++) {
  const k = Math.min(1, y / JOIN);
  out[y * row + x] = Math.round(data[y * row + x] * k + (k < 1 ? data[(y + height) * row + x] * (1 - k) : 0));
}
await sharp(out, { raw: { width: info.width, height, channels: 3 } }).webp({ quality: 62, effort: 6 }).toFile(`${to}/boards.webp`);
await sharp(`${from}/paper.png`).webp({ quality: 70, effort: 6 }).toFile(`${to}/paper.webp`);
for (const f of ['oak', 'oval', 'pine', 'green', 'red', 'blue', 'gold', 'moss']) await sharp(`${from}/${f}.png`).webp({ quality: 82, alphaQuality: 85, effort: 6 }).toFile(`${to}/${f}.webp`);
await sharp(`${from}/pin.png`).resize(72).webp({ quality: 85 }).toFile(`${to}/pin.webp`);
