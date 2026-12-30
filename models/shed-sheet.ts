// Puts the pictures models/shed.py makes where the game loads them, and writes down
// where everything in the shed is (src/scripts/hive/shed-where.ts).
//   bun models/shed-sheet.ts <dir the pictures are in>
import { mkdirSync } from 'node:fs';
import sharp from 'sharp';

const from = process.argv[2], to = 'public/assets/hive/shed';
if (!from) throw new Error('Say where the pictures are.');
mkdirSync(to, { recursive: true });
const where: Record<string, number[]> = await Bun.file(`${from}/where.json`).json();
await sharp(`${from}/room.png`).webp({ quality: 74, alphaQuality: 80, effort: 6 }).toFile(`${to}/room.webp`);
/** pictures the same size, one under another */
const stack = async (rows: string[], out: string) => {
  const { width, height } = await sharp(`${from}/${rows[0]}.png`).metadata();
  await sharp({ create: { width: width!, height: height! * rows.length, channels: 4, background: '#0000' } })
    .composite(rows.map((f, i) => ({ input: `${from}/${f}.png`, left: 0, top: i * height! }))).webp({ quality: 80, alphaQuality: 80, effort: 6 }).toFile(`${to}/${out}.webp`);
};
await stack(['nucs-1', 'nucs-2', 'nucs-3'], 'nucs'); // 1, 2 and 3 spare queens' boxes
await sharp(`${from}/desk.png`).webp({ quality: 62, effort: 6 }).toFile(`${to}/desk.webp`);
await stack(['post-1', 'post-2'], 'post'); // 1 letter on the sill, and a few
await stack(['pale', 'amber', 'dark'].flatMap((t) => [`${t}-6`, `${t}-12`]), 'jars'); // the whole shelf in each honey, half full and full
await Bun.write('src/scripts/hive/shed-where.ts', `// Where things are in the shed's picture, as [left, top, width, height] from 0 to 1.
// Written by models/shed-sheet.ts: don't edit it, run that
export const WHERE = {
${Object.entries(where).map(([k, v]) => `  ${k}: [${v.join(', ')}],`).join('\n')}
} as const;
`);
