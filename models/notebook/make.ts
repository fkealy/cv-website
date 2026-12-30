// Draws the notebook's pictures (art.html) in Chrome, into public/assets/hive/notebook/,
// and writes how wide each name came out into notebook.ts.
//   bun models/notebook/make.ts
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ROOT = join(import.meta.dir, '../..'), PORT = 9377, CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const srv = Bun.serve({ port: 0, hostname: '127.0.0.1', fetch: (r) => new Response(Bun.file(ROOT + new URL(r.url).pathname)) });
const dir = mkdtempSync(join(tmpdir(), 'nb-'));
const chrome = Bun.spawn([CHROME, '--headless=new', '--no-first-run', `--remote-debugging-port=${PORT}`, `--user-data-dir=${dir}`, `http://127.0.0.1:${srv.port}/models/notebook/art.html`], { stderr: 'ignore', stdout: 'ignore' });
try {
  let tab: { webSocketDebuggerUrl: string } | undefined;
  for (let i = 0; i < 80 && !tab; i++) {
    await Bun.sleep(200);
    try { tab = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((x: { type: string; url: string }) => x.type === 'page' && x.url.includes('art.html')); } catch { /* not up yet */ }
  }
  const ws = new WebSocket(tab!.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  await Bun.sleep(800);
  const got = await new Promise<any>((r) => {
    ws.onmessage = (e) => r(JSON.parse(String(e.data)));
    ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: 'go()', awaitPromise: true, returnByValue: true } }));
  });
  const pics = got.result.result.value as Record<string, { src: string; ws?: [string, number][] }>;
  if (!pics) throw new Error(JSON.stringify(got).slice(0, 600));
  for (const k in pics) await Bun.write(`${ROOT}/public/assets/hive/notebook/${k}.webp`, Buffer.from(pics[k].src.split(',')[1], 'base64'));
  const f = `${ROOT}/src/scripts/hive/notebook.ts`, src = await Bun.file(f).text();
  await Bun.write(f, src.replace(/(const HAND: \[string, number\]\[\] = )\[.*\];/, (_, a) => `${a}[${pics.names.ws!.map(([n, w]) => `['${n}', ${w}]`).join(', ')}];`));
} finally {
  chrome.kill();
  await chrome.exited;
  srv.stop(true);
  await Bun.$`rm -rf ${dir}`.quiet().nothrow();
}
