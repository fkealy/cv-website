// Runs a drawing script in Chrome and hands back what its go() returns. files: what it can fetch, by path
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export async function inChrome(script: string, files: Record<string, string> = {}): Promise<string> {
  const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  const built = await Bun.build({ entrypoints: [script], target: 'browser' });
  if (!built.success) throw new AggregateError(built.logs, 'It did not build');
  const js = await built.outputs[0].text();
  const srv = Bun.serve({
    port: 0, hostname: '127.0.0.1', fetch: (r) => {
      const at = new URL(r.url).pathname;
      if (files[at]) return new Response(Bun.file(files[at]));
      return at === '/draw.js' ? new Response(js, { headers: { 'content-type': 'text/javascript' } }) : new Response('<!doctype html><script type="module" src="/draw.js"></script>', { headers: { 'content-type': 'text/html' } });
    },
  });
  const dir = mkdtempSync(join(tmpdir(), 'draw-'));
  const chrome = Bun.spawn([CHROME, '--headless=new', '--no-first-run', '--remote-debugging-port=0', `--user-data-dir=${dir}`, ...(process.env.CHROME_ARGS?.split(' ') ?? []), `http://127.0.0.1:${srv.port}/`], { stderr: 'pipe', stdout: 'ignore' });
  try {
    let port = '', s = '';
    for await (const c of chrome.stderr as unknown as AsyncIterable<Uint8Array>) { s += new TextDecoder().decode(c); port = s.match(/ws:\/\/127\.0\.0\.1:(\d+)/)?.[1] ?? ''; if (port) break; }
    await Bun.sleep(1500);
    const tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x: { type: string }) => x.type === 'page');
    const ws = new WebSocket(tab.webSocketDebuggerUrl);
    await new Promise((r) => (ws.onopen = r));
    const got = await new Promise<any>((r) => { ws.onmessage = (e) => r(JSON.parse(String(e.data))); ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: 'go()', awaitPromise: true, returnByValue: true } })); });
    const v = got.result?.result?.value;
    if (typeof v !== 'string') throw new Error(JSON.stringify(got).slice(0, 600));
    return v;
  } finally {
    chrome.kill();
    await chrome.exited;
    srv.stop(true);
    await Bun.$`rm -rf ${dir}`.quiet().nothrow();
  }
}
