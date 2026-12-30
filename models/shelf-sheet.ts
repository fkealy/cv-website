// Cuts the pictures models/shelf.py makes into the ones the jar shelves load.
//   bun models/shelf-sheet.ts <dir the pictures are in> [where to]
import { mkdirSync } from 'node:fs';
import sharp from 'sharp';

const from = process.argv[2], to = process.argv[3] ?? 'public/assets/hive/shelf';
if (!from) throw new Error('Say where the pictures are.');
mkdirSync(to, { recursive: true });
const save = (p: sharp.Sharp, name: string, quality = 80) => p.webp({ quality, alphaQuality: 85, effort: 6 }).toFile(`${to}/${name}.webp`);
const pic = (name: string) => sharp(`${from}/${name}.png`);
await save(pic('case'), 'case', 84);
// a phone only sees a strip of the wall, so it gets one of its own: the middle 22 of 52
await save(pic('wall').flatten(), 'wall', 70);
await save(pic('wall').flatten().extract({ left: 675, top: 0, width: 990, height: 1350 }), 'wall-s', 70);
await save(pic('bench'), 'bench');
for (const f of ['note', 'card', 'strip', 'big', 'small', 'pin', 'seal']) await save(pic(f), f, 84);
// the 4 stuck-on labels, one under another
const stuck = { w: 288, h: 139 };
await save(sharp({ create: { width: stuck.w, height: stuck.h * 4, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([0, 1, 2, 3].map((i) => ({ input: `${from}/stuck${i}.png`, left: 0, top: i * stuck.h }))), 'stuck', 84);
// 15 full bottles and 6 empty, 7 to a row
await save(sharp({ create: { width: 1050, height: 720, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite(Array.from({ length: 21 }, (_, i) => ({ input: `${from}/vial-${String(i).padStart(2, '0')}.png`, left: (i % 7) * 150, top: Math.floor(i / 7) * 240 }))), 'vials', 84);
// the empty jar, and the tags tied on it: cut just as jar-sheet.ts cuts a jar, at twice the size, so they lie over one
for (const f of ['glass', 'tag', 'ripe']) await save(pic(f).extract({ left: 80, top: 176, width: 560, height: 588 }), f, 82);
