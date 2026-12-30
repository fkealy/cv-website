// Puts the pictures models/shelf.py makes where the jar shelf loads them.
//   bun models/shelf-sheet.ts <dir the pictures are in> [where to]
import sharp from 'sharp';

const from = process.argv[2], to = process.argv[3] ?? 'public/assets/hive/shelf';
if (!from) throw new Error('Say where the pictures are.');
const web = { quality: 80, alphaQuality: 80, effort: 6 };
await sharp(`${from}/wall.png`).webp(web).toFile(`${to}/wall.webp`);
// the planks lose the soft edge along the top and bottom
for (const [f, h] of [['board', 92], ['rail', 110]] as const) await sharp(`${from}/${f}.png`).extract({ left: 0, top: 2, width: 3900, height: h }).webp(web).toFile(`${to}/${f}.webp`);
await sharp(`${from}/vempty.png`).webp(web).toFile(`${to}/empty.webp`);
await sharp(`${from}/vfull.png`).webp(web).toFile(`${to}/full.webp`);
// just the honey, to be coloured in: the full bottle, cut to where the honey is
const cut = await sharp(`${from}/vmask.png`).extractChannel('alpha').toBuffer();
await sharp(`${from}/vfull.png`).removeAlpha().joinChannel(cut).webp(web).toFile(`${to}/honey.webp`);
