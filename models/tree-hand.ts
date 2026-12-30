// Draws the beekeeper's letters (tree-hand.html) in Chrome, into public/assets/hive/tree/hand.webp,
// and writes how wide each one is into src/scripts/hive/hand.ts.
//   bun models/tree-hand.ts
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ROOT = join(import.meta.dir, '..'), PORT = 9378, CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const srv = Bun.serve({ port: 0, hostname: '127.0.0.1', fetch: async (r) => { const f = Bun.file(ROOT + new URL(r.url).pathname); return (await f.exists()) ? new Response(f) : new Response('', { status: 404 }); } });
const dir = mkdtempSync(join(tmpdir(), 'th-'));
const chrome = Bun.spawn([CHROME, '--headless=new', '--no-first-run', `--remote-debugging-port=${PORT}`, `--user-data-dir=${dir}`, `http://127.0.0.1:${srv.port}/models/tree-hand.html`], { stderr: 'ignore', stdout: 'ignore' });
try {
  let tab: { webSocketDebuggerUrl: string } | undefined;
  for (let i = 0; i < 80 && !tab; i++) {
    await Bun.sleep(200);
    try { tab = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((x: { type: string; url: string }) => x.type === 'page' && x.url.includes('tree-hand')); } catch { /* not up yet */ }
  }
  const ws = new WebSocket(tab!.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  await Bun.sleep(1200);
  const got = await new Promise<any>((r) => {
    ws.onmessage = (e) => r(JSON.parse(String(e.data)));
    ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: 'go()', awaitPromise: true, returnByValue: true } }));
  });
  const v = got.result.result.value as { src: string; abc: string; w: number[] };
  if (!v) throw new Error(JSON.stringify(got).slice(0, 600));
  await Bun.write(`${ROOT}/public/assets/hive/tree/hand.webp`, Buffer.from(v.src.split(',')[1], 'base64'));
  const f = `${ROOT}/src/scripts/hive/hand.ts`, src = await Bun.file(f).text();
  await Bun.write(f, src.replace(/(const WIDE: number\[\] = )\[.*\];/, (_, a) => `${a}[${v.w.join(', ')}];`));
} finally {
  chrome.kill();
  await chrome.exited;
  srv.stop(true);
  await Bun.$`rm -rf ${dir}`.quiet().nothrow();
}
