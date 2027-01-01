// The trees and the hedge as pictures, for phones. Up close a tree is 2,000 leaves, which is too many to draw a hundred
// times over on a phone, and with half of them left out it looked like balloons. So each is drawn once here with every
// leaf on, from 3 sides, and stands in the meadow as a flat card that turns to face you. 2 pictures: the colour, and
// which way each bit faces (with its outline), so the game's own sun still lights it. Drawn in Chrome, into
// public/assets/hive/cards/. Run it again after changing trees.py, hedge.py or their .glbs, and copy the sizes it
// prints into src/scripts/hive/cards.ts.
//   CHROME=<path to Chrome> bun models/cards.ts
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { CELL, CARDS, SIDES } from '../src/scripts/hive/cards';
import { inChrome } from './in-chrome';

const ROOT = join(import.meta.dir, '..'), OUT = `${ROOT}/public/assets/hive/cards`, W = CELL * SIDES, H = CELL * CARDS.length;
const { size, out } = JSON.parse(await inChrome(join(import.meta.dir, 'cards-draw.ts'), { '/trees.glb': `${ROOT}/public/assets/hive/models/trees.glb`, '/hedge.glb': `${ROOT}/public/assets/hive/models/hedge.glb` }));
const px = async (s: string) => new Uint8Array(await sharp(Buffer.from(s.split(',')[1], 'base64')).resize(W, H, { kernel: 'lanczos3' }).ensureAlpha().raw().toBuffer());
const [col, way] = [await px(out[0]), await px(out[1])];
// the colour's spread out past the edge of the leaves, or they'd all have a dark line round them
const spread = (a: Uint8Array) => {
  const on = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) on[i] = a[i * 4 + 3] > 200 ? 1 : 0;
  for (let n = 0; n < 24; n++) {
    const now = on.slice();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (now[i]) continue;
      let r = 0, g = 0, b = 0, c = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const X = x + dx, Y = y + dy, j = Y * W + X;
        if (X < 0 || Y < 0 || X >= W || Y >= H || !now[j]) continue;
        r += a[j * 4]; g += a[j * 4 + 1]; b += a[j * 4 + 2]; c++;
      }
      if (c) { a[i * 4] = r / c; a[i * 4 + 1] = g / c; a[i * 4 + 2] = b / c; on[i] = 1; }
    }
  }
};
const shape = Uint8Array.from({ length: W * H }, (_, i) => col[i * 4 + 3]);
spread(col); spread(way);
for (let i = 0; i < W * H; i++) { col[i * 4 + 3] = 255; way[i * 4 + 3] = shape[i]; }
mkdirSync(OUT, { recursive: true });
const raw = { raw: { width: W, height: H, channels: 4 as const } };
await sharp(col, raw).removeAlpha().webp({ quality: 80, effort: 6 }).toFile(`${OUT}/colour.webp`);
await sharp(way, raw).webp({ quality: 70, alphaQuality: 80, effort: 6 }).toFile(`${OUT}/facing.webp`);
console.log('SIZE', JSON.stringify(size));
