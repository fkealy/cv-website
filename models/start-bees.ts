// The bees on the frame at the start of the game: the bees on the comb at night (hive-models.ts), up close, seen from
// straight above and kept as pictures, so a phone only has to move them about. Drawn in Chrome, into
// public/assets/hive/start/bees.webp. 4 across, a step of her walk each. Down: 3 workers, then the queen.
//   bun models/start-bees.ts
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';

const ROOT = join(import.meta.dir, '..'), CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const built = await Bun.build({ entrypoints: [join(import.meta.dir, 'start-bees-draw.ts')], target: 'browser' });
if (!built.success) throw new AggregateError(built.logs, 'It did not build');
const js = await built.outputs[0].text(), html = Bun.file(join(import.meta.dir, 'start-bees.html'));
const srv = Bun.serve({ port: 0, hostname: '127.0.0.1', fetch: (r) => (new URL(r.url).pathname.endsWith('.js') ? new Response(js, { headers: { 'content-type': 'text/javascript' } }) : new Response(html)) });
const dir = mkdtempSync(join(tmpdir(), 'sb-'));
const chrome = Bun.spawn([CHROME, '--headless=new', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${dir}`, `http://127.0.0.1:${srv.port}/`], { stderr: 'pipe', stdout: 'ignore' });
try {
  let port = '', s = '';
  for await (const c of chrome.stderr as unknown as AsyncIterable<Uint8Array>) { s += new TextDecoder().decode(c); port = s.match(/ws:\/\/127\.0\.0\.1:(\d+)/)?.[1] ?? ''; if (port) break; }
  await Bun.sleep(1500);
  const tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x: { type: string }) => x.type === 'page');
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  const got = await new Promise<any>((r) => { ws.onmessage = (e) => r(JSON.parse(String(e.data))); ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: 'go()', awaitPromise: true, returnByValue: true } })); });
  const v = got.result?.result?.value as string;
  if (!v?.startsWith('data:')) throw new Error(JSON.stringify(got).slice(0, 600));
  await sharp(Buffer.from(v.split(',')[1], 'base64')).webp({ quality: 80, alphaQuality: 85, effort: 6 }).toFile(`${ROOT}/public/assets/hive/start/bees.webp`);
} finally {
  chrome.kill();
  await chrome.exited;
  srv.stop(true);
  await Bun.$`rm -rf ${dir}`.quiet().nothrow();
}
