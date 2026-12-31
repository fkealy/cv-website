// Puts the pictures models/tree.py and tree-paper.py make where the family tree loads them.
//   bun models/tree-sheet.ts <dir the pictures are in> [where to]
import sharp from 'sharp';

const from = process.argv[2], to = process.argv[3] ?? 'public/assets/hive/tree';
if (!from) throw new Error('Say where the pictures are.');
const has = (f: string) => Bun.file(`${from}/${f}.png`).exists();
// the boards join up down the page: the last stretch fades into the first. 2 m by 1.4 once they have
const JOIN = 176;
if (await has('boards')) {
  const { data, info } = await sharp(`${from}/boards.png`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const row = info.width * 3, height = info.height - JOIN, out = Buffer.alloc(row * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < row; x++) {
    const k = Math.min(1, y / JOIN);
    out[y * row + x] = Math.round(data[y * row + x] * k + (k < 1 ? data[(y + height) * row + x] * (1 - k) : 0));
  }
  await sharp(out, { raw: { width: info.width, height, channels: 3 } }).webp({ quality: 80, effort: 6 }).toFile(`${to}/boards.webp`);
}
// what her card's cut from. The sheet on the wall is this one, bent and lit
if (await has('paper')) await sharp(`${from}/paper.png`).resize(1000).webp({ quality: 70, effort: 6 }).toFile(`${to}/paper.webp`);
// the render takes the sun off white paper, so it's lifted back up to cream
for (const f of ['sheet', 'card1', 'card2', 'slip', 'plate']) if (await has(f)) await sharp(`${from}/${f}.png`).linear([1.13, 1.14, 1.13, 1], [0, 0, 0, 0]).webp({ quality: 80, alphaQuality: 85, effort: 6 }).toFile(`${to}/${f}.webp`);
for (const f of ['oak', 'oval', 'pine', 'green', 'red', 'blue', 'gold', 'moss']) if (await has(f)) await sharp(`${from}/${f}.png`).resize({ width: 480, withoutEnlargement: true }).webp({ quality: 82, alphaQuality: 85, effort: 6 }).toFile(`${to}/${f}.webp`);
if (await has('pin')) await sharp(`${from}/pin.png`).resize(72).webp({ quality: 85 }).toFile(`${to}/pin.webp`);
// the frame. A phone has a small set of its own (-s)
for (const [f, big] of [['rail', 60], ['block', 118], ['ribbon', 150]] as const) if (await has(f)) for (const [end, k] of [['', 1], ['-s', 0.62]] as const) await sharp(`${from}/${f}.png`).resize({ height: Math.round(big * k) }).linear(f === 'ribbon' ? 1.2 : 1, 0).webp({ quality: 78, alphaQuality: 85, effort: 6 }).toFile(`${to}/${f}${end}.webp`);
