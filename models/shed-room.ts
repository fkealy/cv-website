// Puts the room models/shed-room.py makes where the page loads it: the picture as a webp, and the
// shape squeezed, as Cloudflare doesn't squeeze files like it.
//   bun models/shed-room.ts <dir it's in> [room or bare]
import { mkdirSync } from 'node:fs';
import sharp from 'sharp';

const from = process.argv[2], name = process.argv[3] ?? 'room', to = 'public/assets/hive/room';
if (!from) throw new Error('Say where the room is.');
mkdirSync(to, { recursive: true });
const shape = Bun.gzipSync(new Uint8Array(await Bun.file(`${from}/room.bin`).arrayBuffer()), { level: 9 });
await Bun.write(`${to}/${name}.gz.bin`, shape);
await Bun.write(`${to}/${name}.json`, Bun.file(`${from}/room.json`));
const pic = await sharp(`${from}/room.png`).webp({ quality: 80, effort: 6, smartSubsample: true }).toFile(`${to}/${name}.webp`);
console.log(`shape ${Math.round(shape.length / 1024)} KB, picture ${Math.round(pic.size / 1024)} KB`);
