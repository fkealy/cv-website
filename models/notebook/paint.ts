// Paints the field guide (paint.js) in Chrome, into public/assets/hive/notebook/paint/: 1 for
// each thing, and all.webp, every one of them small, 6 across, for the contents.
//   CHROME=<path to chrome> bun models/notebook/paint.ts [key ...]
import { join } from 'node:path';

const ROOT = join(import.meta.dir, '../..'), OUT = `${ROOT}/public/assets/hive/notebook/paint`, PORT = 9378, BIG = 480, SMALL = 104, ACROSS = 6;
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', only = process.argv.slice(2);
const srv = Bun.serve({ port: 0, hostname: '127.0.0.1', fetch: (r) => new Response(Bun.file(ROOT + new URL(r.url).pathname)) });
const chrome = Bun.spawn([CHROME, '--headless=new', '--no-first-run', `--remote-debugging-port=${PORT}`, `http://127.0.0.1:${srv.port}/models/notebook/paint.html?quiet`], { stderr: 'ignore', stdout: 'ignore' });
try {
  let tab: { webSocketDebuggerUrl: string } | undefined;
  for (let i = 0; i < 80 && !tab; i++) {
    await Bun.sleep(200);
    try { tab = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((x: { type: string; url: string }) => x.type === 'page' && x.url.includes('paint.html')); } catch { /* not up yet */ }
  }
  const ws = new WebSocket(tab!.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  await Bun.sleep(500);
  const run = (id: number, expression: string) => new Promise<any>((done) => { ws.onmessage = (e) => { const r = JSON.parse(String(e.data)); if (r.exceptionDetails ?? r.result?.exceptionDetails) throw new Error(JSON.stringify(r).slice(0, 600)); done(r.result.result.value); }; ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, returnByValue: true } })); });
  const save = async (name: string, url: string) => { const b = Buffer.from(url.split(',')[1], 'base64'); await Bun.write(`${OUT}/${name}.webp`, b); console.log(name, `${Math.round(b.length / 1024)} KB`); };
  const keys: string[] = await run(1, 'KEYS');
  let id = 2;
  for (const k of keys) if (!only.length || only.includes(k)) await save(k, await run(id++, `paint('${k}', ${BIG}).toDataURL('image/webp', 0.8)`));
  await save('all', await run(id, `(() => { const c = document.createElement('canvas'); c.width = ${SMALL * ACROSS}; c.height = ${SMALL} * Math.ceil(KEYS.length / ${ACROSS}); const k = c.getContext('2d'); KEYS.forEach((key, i) => k.drawImage(paint(key, ${SMALL}), (i % ${ACROSS}) * ${SMALL}, Math.floor(i / ${ACROSS}) * ${SMALL})); return c.toDataURL('image/webp', 0.86); })()`));
  console.log('the order in all.webp, for PAINTED in notebook.ts:', keys.join(' '));
} finally {
  chrome.kill();
  await chrome.exited;
  srv.stop(true);
}
