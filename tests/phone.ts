// Every screen of Hold the hive at phone sizes, in a real browser: nothing cut
// off, nothing covered, nothing too small to press. A phone's browser bars take
// about 160px, so the sizes here are what's left, not the size of the screen.
// Needs Chrome and the dev server: bun run dev, then bun tests/phone.ts [name]
// Pictures go in $SHOTS, if it's set.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const URL_ = process.env.URL_ ?? 'http://check.localhost:4321/hive/?static';
// SIZE=1280x800 looks at one other size instead, with a mouse if it's wide
const SIZES = (process.env.SIZE ? [process.env.SIZE.split('x').map(Number)] : [[393, 653], [375, 548], [320, 460]]) as [number, number][];
const only = process.argv[2] ?? '';

type Step = [name: string, js: string];
const go = (sel: string, ms = 700) => `await tap(${JSON.stringify(sel)}, ${ms});`;
// each flow starts from its own save, on a fresh page
const FLOWS: { save: 'none' | 'two' | 'trouble'; steps: Step[] }[] = JSON.parse(await Bun.file(join(import.meta.dir, 'phone-flows.json')).text());

// ---- what's wrong with the screen that's up ----
const AUDIT = `(() => {
  const W = innerWidth, H = innerHeight, root = document.querySelector('.hg'), bad = [];
  const name = (e) => (e.getAttribute('aria-label') || e.textContent.trim().replace(/\\s+/g, ' ') || String(e.className) || e.tagName).slice(0, 34);
  const seen = (e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const all = [...root.querySelectorAll('*')].filter((e) => seen(e) && e.getBoundingClientRect().width > 0);
  const scroller = (e) => { for (let p = e.parentElement; p && p !== root; p = p.parentElement) { const c = getComputedStyle(p); if ((/auto|scroll/.test(c.overflowY) && p.scrollHeight > p.clientHeight + 2) || (/auto|scroll/.test(c.overflowX) && p.scrollWidth > p.clientWidth + 2)) return p; } return null; };
  const at = (e, x, y) => { const t = document.elementFromPoint(x, y); return !!t && (e.contains(t) || t.contains(e)); };
  // most words let a finger through, so what's under them is what a press finds: the meadow, or something they're in
  const uncovered = (e) => { const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, t = x > 0 && y > 0 && x < W && y < H && document.elementFromPoint(x, y); return !!t && (t.contains(e) || e.contains(t) || t.matches('canvas')); };
  // words against whatever flat colour they're on. Straight on the painting, they have to be pale. On a picture or a gradient, it can't tell
  const rgba = (v) => { const n = (v.match(/-?[\\d.]+(e-?\\d+)?/g) || []).map(Number), k = v.startsWith('color(') ? 255 : 1; return n.length < 3 ? [0, 0, 0, 0] : [n[0] * k, n[1] * k, n[2] * k, n[3] ?? 1]; };
  const light = ([r, g, b]) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const faint = (e, c) => {
    const ink = light(rgba(c.color)), over = [];
    for (let p = e; p && p !== root.parentElement; p = p.parentElement) {
      for (const q of [getComputedStyle(p, '::before'), getComputedStyle(p)]) {
        if (q.content === 'none' && q !== undefined && p !== e && q.display === 'none') continue;
        if (q.backgroundImage !== 'none') return '';
        const b = rgba(q.backgroundColor); if (b[3] > 0) over.push(b);
        if (b[3] > 0.5 && b[3] <= 0.95 && ink < 0.3 && light(b) < 0.1) return 'dark on dark';
        if (b[3] > 0.95) { const on = light(over.reduceRight((u, t) => t.slice(0, 3).map((x, i) => x * t[3] + u[i] * (1 - t[3])), b)), k = (Math.max(ink, on) + 0.05) / (Math.min(ink, on) + 0.05); return k < 3 ? k.toFixed(1) + ' to 1' : ''; }
      }
      if (p.parentElement !== root && p.parentElement?.querySelector(':scope > img, :scope > canvas, :scope > svg')) return '';
    }
    return ink < 0.3 ? 'dark, on the painting' : '';
  };
  // an open panel covers what's under it: only the top layer counts
  const panels = all.filter((e) => e.matches('.hg-panel, .hg-nightin, .hg-line, .hg-radial-say, .hg-over'));
  const topmost = (e) => { const r = e.getBoundingClientRect(); return [[.5, .5], [.2, .5], [.8, .5], [.5, .15], [.5, .85]].some(([a, b]) => { const x = r.left + r.width * a, y = r.top + r.height * b; return x > 0 && y > 0 && x < W && y < H && at(e, x, y); }); };
  for (const b of all.filter((e) => e.matches('button, input') && !e.disabled && !e.matches('.hg-more, [tabindex="-1"]'))) {
    const r = b.getBoundingClientRect(), s = scroller(b);
    if (b.closest('.hg-shed-view') && (r.left < 0 || r.right > W)) continue; // the shed goes on round you
    if (s) { const q = s.getBoundingClientRect(); if (r.bottom < q.top + 4 || r.top > q.bottom - 4 || r.right < q.left + 4 || r.left > q.right - 4) continue; }
    if (!s && (r.left < -1 || r.top < -1 || r.right > W + 1 || r.bottom > H + 1) && (r.right < 0 || r.left > W || topmost(b))) bad.push('off the screen: ' + name(b) + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round));
    if (!topmost(b)) continue;
    if (!s && !at(b, r.left + r.width / 2, Math.min(H - 1, r.top + r.height / 2))) bad.push('covered: ' + name(b) + ' by ' + String(document.elementFromPoint(r.left + r.width / 2, Math.min(H - 1, r.top + r.height / 2))?.className));
    if (Math.min(r.width, r.height) < 39.5 && !b.matches('[type=range]')) bad.push('small: ' + name(b) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
  }
  // two things to press, too close to tell apart with a thumb
  const mids = all.filter((e) => e.matches('button:not(.hg-more)') && !e.disabled && topmost(e)).map((e) => { const r = e.getBoundingClientRect(); return { e, r, x: r.left + r.width / 2, y: r.top + r.height / 2 }; }).filter((m) => m.e.contains(document.elementFromPoint(m.x, m.y)));
  mids.forEach((a, i) => mids.slice(i + 1).forEach((b) => { if (Math.hypot(a.x - b.x, a.y - b.y) < 34 && !a.e.contains(b.e)) bad.push('crowded: ' + name(a.e) + ' and ' + name(b.e) + ' ' + Math.round(Math.hypot(a.x - b.x, a.y - b.y))); }));
  for (const e of all) {
    const c = getComputedStyle(e);
    if (/auto|scroll/.test(c.overflowY) && e.scrollHeight > e.clientHeight + 6 && e.clientHeight > 40 && topmost(e) && !e.matches('.hg-names, [data-long]')) bad.push('scrolls: ' + String(e.className).slice(0, 30) + ' shows ' + Math.round(100 * e.clientHeight / e.scrollHeight) + '%');
    if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    if (!e.closest('svg, .hg-shed-far, :disabled') && uncovered(e)) { const s = faint(e, c); if (s) bad.push('hard to read: ' + name(e) + ' ' + s); }
    if (!topmost(e)) continue;
    if (parseFloat(c.fontSize) < 11.9 && !e.closest('svg')) bad.push('tiny text: ' + name(e) + ' ' + parseFloat(c.fontSize).toFixed(1));
    for (let p = e.parentElement; p && p !== root; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowY)) break; else if (/hidden|clip/.test(getComputedStyle(p).overflowY) && e.getBoundingClientRect().bottom > p.getBoundingClientRect().bottom + 3) { bad.push('cut off: ' + name(e)); break; }
    if (e.scrollWidth > e.clientWidth + 2 && c.overflowX === 'hidden') bad.push('cut short: ' + name(e));
  }
  // the loose pieces of the screen never sit on each other, pressable or not
  const bits = all.filter((e) => e.matches('.hg-arrow.is-on span, .hg-bar > *, .hg-time, .hg-jarsay.is-on, .hg-sun, .hg-who, .hg-hint, .hg-guideb, .hg-call, .hg-heat, .hg-leaveb, .hg-over p, .hg-over-go, .hg-map:not(.is-big), .hg-pan, .hg-foes, .hg-card, .hg-coach, .hg-patchtag.is-on, .hg-mid, .hg-nudge, .hg-shop-tip, .hg-purse, .hg-purse-n > *, .hg-buy, .hg-buy em, .hg-ready, .hg-hivebar, .hg-spend') && !e.closest('.hg-panel, .hg-nightin') && +getComputedStyle(e).opacity > 0.1).map((e) => ({ e, r: e.getBoundingClientRect() }));
  if (!panels.length) bits.forEach((a, i) => bits.slice(i + 1).forEach((b) => {
    const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
    if (w > 4 && h > 4 && !a.e.contains(b.e) && !b.e.contains(a.e)) bad.push('on top of each other: ' + name(a.e) + ' and ' + name(b.e) + ' ' + Math.round(w) + 'x' + Math.round(h));
  }));
  // the labels on the bee close-up can't be pressed, so nothing above sees them
  const tags = all.filter((e) => e.matches('.hg-bv-pin span') && +getComputedStyle(e.parentElement).opacity > 0.05).map((e) => ({ e, r: e.getBoundingClientRect() }));
  const stage = root.querySelector('.hg-bv-stage')?.getBoundingClientRect();
  tags.forEach(({ e, r }, i) => {
    if (r.left < 0 || r.right > W || r.top < stage.top || r.bottom > stage.bottom) bad.push('label off the edge: ' + name(e) + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round));
    tags.slice(i + 1).forEach((o) => { if (r.left < o.r.right && o.r.left < r.right && r.top < o.r.bottom - 1 && o.r.top < r.bottom - 1) bad.push('labels overlap: ' + name(e) + ' and ' + name(o.e)); });
  });
  return [...new Set(bad)];
})()`;
const HELP = `addEventListener('error', (e) => { window.__err = e.message + ' ' + (e.error?.stack || '').split('\\n').slice(1, 4).join(' '); }); addEventListener('unhandledrejection', (e) => { window.__err = String(e.reason); });
// Astro's own toolbar can turn up late, over the bottom of the screen
document.addEventListener('DOMContentLoaded', () => document.head.insertAdjacentHTML('beforeend', '<style>astro-dev-toolbar { display: none !important }</style>'));
window.wait = (ms) => new Promise((r) => setTimeout(r, ms));
window.tap = async (sel, ms = 700) => { let e; for (let i = 0; i < 40 && !e; i++) { const all = [...document.querySelectorAll(sel)]; e = all.find((x) => x.checkVisibility({ visibilityProperty: true })); if (!e && all.some((x) => x.closest('.hg-shed-wall') && x.checkVisibility())) { document.querySelector('[data-shed-go]').click(); await wait(800); } else if (!e) await wait(100); } if (!e) throw new Error('nothing to tap: ' + sel); e.click(); await wait(ms); };`;

// a guide card for every entry, new and at its top level: does its text stay in it?
const CARDS = `window.cards = async () => {
  const { probe } = window.__hive, out = [], was = JSON.stringify(probe.save.worked);
  for (const top of [0, 1]) for (const key of probe.guideKeys) {
    probe.save.worked[key] = top ? 99999 : 0;
    probe.showCard(key);
    await wait(30);
    const card = document.querySelector('[data-card]'), c = card.getBoundingClientRect(), buttons = [...card.querySelectorAll('button')].filter((b) => !b.contains(document.elementFromPoint(0, 0)) && getComputedStyle(b).inset !== '0px').map((b) => b.getBoundingClientRect());
    for (const e of card.querySelectorAll('p, h3')) {
      const r = document.createRange(); r.selectNodeContents(e);
      for (const q of r.getClientRects()) if (q.left < c.left || q.right > c.right || q.top < c.top || q.bottom > c.bottom || buttons.some((b) => q.right > b.left + 1 && q.left < b.right - 1 && q.bottom > b.top + 1 && q.top < b.bottom - 1)) { out.push(key + ': ' + e.textContent); break; }
    }
  }
  Object.assign(probe.save.worked, JSON.parse(was));
  if (out.length) window.__err = 'guide cards spill: ' + out.length + ', such as ' + out.slice(0, 3).join('; ');
};`;

const dir = mkdtempSync(join(tmpdir(), 'hive-phone-'));
const chrome = Bun.spawn([CHROME, '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--hide-scrollbars', '--mute-audio', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--no-first-run', 'about:blank'], { stderr: 'pipe', stdout: 'ignore' });
const wsUrl = await (async () => { let s = ''; for await (const c of chrome.stderr as unknown as AsyncIterable<Uint8Array>) { s += new TextDecoder().decode(c); const m = s.match(/ws:\/\/\S+/); if (m) return m[0]; } throw new Error('Chrome did not start'); })();
const ws = new WebSocket(wsUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const waiting = new Map<number, (v: any) => void>();
ws.onmessage = (e) => { const m = JSON.parse(String(e.data)); if (m.id) { waiting.get(m.id)?.(m); waiting.delete(m.id); } };
const send = (method: string, params: object = {}, sessionId?: string) => new Promise<any>((r) => { waiting.set(++id, (m) => r(m.result ?? m)); ws.send(JSON.stringify({ id, method, params, sessionId })); });

const SAVE = JSON.parse(await Bun.file(join(import.meta.dir, 'phone-save.json')).text());
// the same 2 hives on a bad morning: one weakened with a harvest waiting, one with nothing built, and 2 that fell
const TROUBLE = (() => {
  const w = JSON.parse(SAVE['fk-hive-world']), g = JSON.parse(SAVE['fk-hive-game']), [a, b] = w.cols;
  Object.assign(a, { weak: true, queens: 0, day: 9, due: true });
  Object.assign(b, { day: 5, towers: [], reducer: false, queens: 1 });
  w.away = [{ id: a.id, q: `Queen ${a.queen.n}`, lvl: 2, say: '' }];
  g.ruins = [{ id: 'a1', n: 'Agnes', at: 0, kind: 'skep', days: 4, day: 4 }, { id: 'm1', n: 'Mabel', at: 3, kind: 'national', days: 6, day: 14 }];
  return { ...SAVE, 'fk-hive-world': JSON.stringify(w), 'fk-hive-game': JSON.stringify(g) };
})();
let wrong = 0;
const run = async ([w, h]: [number, number], flow: (typeof FLOWS)[number], n: number) => {
  const { browserContextId } = await send('Target.createBrowserContext');
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
  const { sessionId: s } = await send('Target.attachToTarget', { targetId, flatten: true });
  const js = async (expression: string) => { const r = await send('Runtime.evaluate', { expression: `(async () => { ${expression} })()`, awaitPromise: true, returnByValue: true }, s); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? 'failed'); return r.result?.value; };
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 800 }, s);
  await send('Emulation.setTouchEmulationEnabled', { enabled: w < 800 }, s);
  await send('Page.enable', {}, s);
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `${HELP} ${CARDS} if (!localStorage.getItem('fk-hive-world') && ${flow.save !== 'none'}) { const o = ${JSON.stringify(flow.save === 'trouble' ? TROUBLE : SAVE)}; for (const k in o) localStorage.setItem(k, o[k]); }` }, s);
  await send('Page.navigate', { url: URL_ }, s);
  const out: string[] = [];
  try {
    await js(`for (let i = 0; i < 200 && !(document.querySelector('.hv.is-in') && window.__hive); i++) await wait(100); if (!window.__hive) throw new Error('the game never started: ' + (window.__err || 'no error')); await wait(900); document.head.insertAdjacentHTML('beforeend', '<style>astro-dev-toolbar { display: none !important }</style>');`);
    for (const [name, step] of flow.steps) {
      await js(step);
      const bad: string[] = await js(`const bad = ${AUDIT}; if (window.__err) bad.push('error: ' + window.__err); window.__err = ''; return bad;`);
      if (process.env.SHOTS) { const { data } = await send('Page.captureScreenshot', { format: 'png' }, s); await Bun.write(join(process.env.SHOTS, `${w}-${name.replace(/\W+/g, '-')}.png`), Buffer.from(data, 'base64')); }
      wrong += bad.length;
      out.push(`${bad.length ? 'x' : 'ok'} ${w}x${h} ${name}${bad.map((b) => `\n     ${b}`).join('')}`);
    }
  } catch (e) { wrong++; if (process.env.SHOTS) { const { data } = await send('Page.captureScreenshot', { format: 'png' }, s); await Bun.write(join(process.env.SHOTS, `fail-${w}-${n}.png`), Buffer.from(data, 'base64')); } out.push(`x ${w}x${h} flow ${n}: ${(e as Error).message.split('\n')[0]}`); }
  console.log(out.join('\n'));
  await send('Target.disposeBrowserContext', { browserContextId });
};
// a few pages at a time: each one is drawing a meadow
const jobs = FLOWS.flatMap((f, n) => SIZES.map((z) => () => run(z, f, n))).filter((_, i) => !only || FLOWS[Math.floor(i / SIZES.length)].steps.some(([n]) => n.includes(only)));
await Promise.all(Array.from({ length: 5 }, async () => { for (let j = jobs.shift(); j; j = jobs.shift()) await j(); }));
chrome.kill();
await chrome.exited;
rmSync(dir, { recursive: true, force: true });
console.log(wrong ? `${wrong} to fix` : 'every screen fits');
process.exit(wrong ? 1 : 0);
