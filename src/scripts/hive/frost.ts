// Winter, coming in from the edges of the glass. It's only ever there when something would
// cost the bees their lives: look at a price they can't afford and ice grows in round the
// screen, think better of it and it melts. The colder (0 to 1), the further in it reaches.
// The ice is feathers grown inwards from the edge. They're drawn once, the first time they're
// needed, a few a frame (`BUDGET`), since all of them at once would hold the game up.
type P = [number, number];
const BUDGET = 8; // ms a frame
let fine = 1; // how far apart the barbs are: further on a big screen, or it's 3 times the work
const dice = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** a feather of ice, the way it grows on a window: a stem that curls, close barbs off both sides that lean along it, and finer ones on those */
const feather = (g: CanvasRenderingContext2D, R: () => number, [x, y]: P, a: number, long: number, w: number, deep: number, curl = (R() - 0.5) * 0.09) => {
  const step = (deep > 1 ? 3.2 : 2.6) * fine, n = Math.max(2, Math.round(long / step));
  for (let i = 0; i < n; i++) {
    const k = i / n, u = x + Math.cos(a) * step, v = y + Math.sin(a) * step;
    g.lineWidth = Math.max(0.3, w * (1 - k * 0.8)); g.globalAlpha = deep > 1 ? 0.9 : deep ? 0.5 : 0.34;
    g.beginPath(); g.moveTo(x, y); g.lineTo(u, v); g.stroke();
    x = u; y = v; a += curl * (0.4 + k);
    // longest a third of the way up, like a plume
    if (deep) for (const s of [-1, 1]) feather(g, R, [x, y], a + s * (0.72 + R() * 0.12), long * 0.3 * Math.sin(Math.PI * Math.pow(Math.min(1, k + 0.04), 0.6)) * (0.75 + R() * 0.4), w * 0.5, deep > 1 ? 1 : 0, -s * 0.05);
  }
};
function* draw(c: HTMLCanvasElement, w: number, h: number) {
  const g = c.getContext('2d'), k = Math.min(2, 1100 / Math.max(w, h));
  if (!g) return;
  c.width = Math.round(w * k); c.height = Math.round(h * k);
  g.scale(k, k);
  const R = dice(23), round = 2 * (w + h), size = Math.min(w, h);
  fine = Math.max(1, size / 430);
  const edge = (d: number): [P, number] => (d < w ? [[d, -2], 1.571] : d < w + h ? [[w + 2, d - w], 3.142] : d < 2 * w + h ? [[2 * w + h - d, h + 2], -1.571] : [[-2, round - d], 0]);
  g.strokeStyle = '#f4fcff'; g.lineCap = 'round';
  // rime first: short needles packed along the edge, then the plumes, in clumps, biggest at the corners
  for (let d = 0, n = 0; d < round; d += 1.6) { if (!(++n % 30)) yield; const [p, a] = edge(d); feather(g, R, p, a + (R() - 0.5) * 1.5, 5 + R() * R() * 34, 0.9, 0); }
  const plumes: [P, number, number][] = [];
  for (let d = R() * 20; d < round; d += size * (0.07 + R() * 0.09)) {
    const [p, a] = edge(d), near = Math.min(...[0, w, w + h, 2 * w + h, round].map((q) => Math.abs(q - d))) / size, big = 0.16 + 0.2 * R() + 0.24 * Math.max(0, 1 - near * 3);
    for (let i = 0; i < 3; i++) plumes.push([p, a + (i - 1) * 0.55 + (R() - 0.5) * 0.5, size * big * (i === 1 ? 1 : 0.62)]);
  }
  // here and there all round, never along 1 side first
  while (plumes.length) { yield; feather(g, R, ...plumes.splice(Math.floor(R() * plumes.length), 1)[0], 1.7, 2); }
}

export const createFrost = (el: HTMLElement) => {
  const c = el.querySelector('canvas')!;
  let at = -1, size = '', going: Generator | null = null;
  const grow = (it: Generator) => { const t = performance.now(); while (it === going) { if (it.next().done) { going = null; return; } if (performance.now() - t > BUDGET) { requestAnimationFrame(() => grow(it)); return; } } };
  /** how cold it is, 0 to 1 */
  return (cold: number) => {
    const k = Math.round(Math.max(0, Math.min(1, cold)) * 100) / 100;
    if (k) { const s = `${el.clientWidth}x${el.clientHeight}`; if (s !== size && el.clientWidth) { size = s; grow((going = draw(c, el.clientWidth, el.clientHeight))); } }
    if (k === at) return;
    at = k;
    el.style.setProperty('--frost', String(k));
    el.classList.toggle('is-on', k > 0);
  };
};
