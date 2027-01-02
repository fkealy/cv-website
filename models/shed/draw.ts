// Saves the drawings models/shed.py puts on the wall and the bench (draw.html) as pictures beside it.
//   bun models/shed/draw.ts
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ROOT = join(import.meta.dir, '../..'), PORT = 9378, CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const srv = Bun.serve({ port: 0, hostname: '127.0.0.1', fetch: async (r) => { const f = Bun.file(ROOT + new URL(r.url).pathname); return (await f.exists()) ? new Response(f) : new Response('', { status: 404 }); } });
const dir = mkdtempSync(join(tmpdir(), 'sd-'));
const chrome = Bun.spawn([CHROME, '--headless=new', '--no-first-run', `--remote-debugging-port=${PORT}`, `--user-data-dir=${dir}`, 'about:blank'], { stderr: 'ignore', stdout: 'ignore' });
try {
  let tab: { webSocketDebuggerUrl: string } | undefined;
  for (let i = 0; i < 80 && !tab; i++) {
    await Bun.sleep(200);
    try { tab = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((x: { type: string }) => x.type === 'page'); } catch { /* not up yet */ }
  }
  const ws = new WebSocket(tab!.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let n = 0;
  const send = (method: string, params: object) => new Promise<any>((r) => { const id = ++n; ws.addEventListener('message', (e) => { const m = JSON.parse(String(e.data)); if (m.id === id) r(m); }); ws.send(JSON.stringify({ id, method, params })); });
  // the field guide's pages are the real ones now: models/shed-pages.py makes guide.png, so it isn't drawn here
  for (const k of ['map']) {
    await send('Page.navigate', { url: `http://127.0.0.1:${srv.port}/models/shed/draw.html?k=${k}` });
    let src: string | undefined;
    for (let i = 0; i < 60 && !src; i++) { await Bun.sleep(250); src = (await send('Runtime.evaluate', { expression: 'window.done', returnByValue: true })).result?.result?.value; }
    if (!src) throw new Error(`${k} didn't draw`);
    await Bun.write(`${ROOT}/models/shed/${k}.png`, Buffer.from(src.split(',')[1], 'base64'));
  }
} finally {
  chrome.kill();
  await chrome.exited;
  srv.stop(true);
  await Bun.$`rm -rf ${dir}`.quiet().nothrow();
}
