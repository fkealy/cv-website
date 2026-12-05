// Hold the hive: the score card. Painted riso art of the queen and the beekeeper
// (the app icon's inks: yellow, orange, black, a little off register) set like a
// designer's catalogue page: words in quotation marks, thin labelled callouts,
// catalogue numbers, hazard tape. Four covers to choose from, 1080×1350.
// This builds the SVG and checks a run's details; the server uses the checks
// when it saves a run, and the browser draws the cover (hive-card-draw.ts).

// ---- what's saved under an id: checked on the way in, so it's safe to draw ----
// one queen in the family tree: her name, her mother (an index into the tree,
// or -1), where and when she was crowned, whether she reigns now, how it ended
export type Royal = { n: string; m: number; at: number; day: number; live: boolean; end: string };
export type Shared = {
  d: number; // days held
  q: string; // queen, "Cecily II"
  p: number; // place
  b: number; // bees at the biggest
  k: string; // the beekeeper's name, or ''
  kh: number; kf: number; ks: number; kl: number; // their hair, face, suit and good looks, from the creator
  br: string; // breed key
  h: string; // hive key
  tree: Royal[]; // every queen, mothers before daughters (24 at most)
  me: number; // this queen, in the tree
  at: number; // when it was shared
};

const QUEENS = ['Matilda', 'Eleanor', 'Philippa', 'Isabella', 'Margaret', 'Catherine', 'Charlotte', 'Adelaide', 'Caroline', 'Augusta', 'Beatrice', 'Constance', 'Henrietta', 'Theodora', 'Alice', 'Joan', 'Cecily', 'Blanche', 'Edith', 'Emma', 'Maud', 'Sophia', 'Louisa', 'Arabella'];
export const PLACES = [{ name: 'the meadow', short: 'Meadow', at: 'in the meadow' }, { name: 'the heath', short: 'Heath', at: 'on the heath' }, { name: 'the orchard', short: 'Orchard', at: 'in the orchard' }, { name: "the wood's edge", short: "Wood's edge", at: "at the wood's edge" }];
const BREEDS: Record<string, string> = { amm: 'British black bees', buckfast: 'Buckfast bees', carnica: 'Carniolan bees', ligustica: 'Italian bees', local: 'A local mix of bees' };
const HIVES: Record<string, string> = { national: 'National', wbc: 'WBC', topbar: 'top bar hive', skep: 'skep' };
// the character creator's options, as the game has them (hive-game.ts, KEEPER_ROWS)
const HAIR = ['Short', 'Curly', 'Long', 'Mohican', 'Bald', 'Bun', 'Mullet'];
const FACE = ['Freckles', 'Beard', 'Big grin', 'Moustache', 'Stern', 'Winking'];
const SUIT = ['White', 'Also white', 'Ivory', 'Brilliant white', 'Eggshell', 'Magnolia'];
const HORNET_DAY = 4, EURO_DAY = 7;
const TREE_MAX = 24;

const isQueen = (x: unknown): x is string => typeof x === 'string' && /^[A-Za-z]+( [IVXLC]{1,6})?$/.test(x) && QUEENS.includes(x.split(' ')[0]);
const int = (x: unknown, max: number) => (Number.isInteger(x) && (x as number) >= 0 && (x as number) <= max ? (x as number) : -1);
// the name as typed in the game: letters, numbers and plain punctuation, 18 at most
const cleanName = (x: unknown, max = 18) => (typeof x === 'string' ? x.replace(/[^\p{L}\p{N} .,'&!?-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, max) : '');

export function checkShared(x: any): Shared | null {
  if (!x || typeof x !== 'object') return null;
  const d = int(x.d, 999), p = int(x.p, PLACES.length - 1), b = int(x.b, 9999);
  if (d < 1 || p < 0 || b < 0 || !isQueen(x.q)) return null;
  // the tree: each queen's mother has to come before her, so it can't loop
  const tree: Royal[] = [];
  for (const r of Array.isArray(x.tree) ? x.tree.slice(0, TREE_MAX) : []) {
    if (!r || !isQueen(r.n)) break;
    const m = Number.isInteger(r.m) && r.m >= 0 && r.m < tree.length ? r.m : -1;
    tree.push({ n: r.n, m, at: Math.max(0, int(r.at, PLACES.length - 1)), day: Math.max(1, int(r.day, 999)), live: r.live === true, end: cleanName(r.end, 28) });
  }
  let me = int(x.me, tree.length - 1);
  if (me < 0 || tree[me].n !== x.q) { tree.push({ n: x.q, m: -1, at: p, day: 1, live: true, end: '' }); me = tree.length - 1; }
  tree[me].live = true;
  const opt = (v: unknown, n: number) => Math.max(0, int(v, n - 1));
  return { d, q: x.q, p, b, k: cleanName(x.k), kh: opt(x.kh, HAIR.length), kf: opt(x.kf, FACE.length), ks: opt(x.ks, SUIT.length), kl: int(x.kl, 100) < 0 ? 50 : x.kl, br: x.br in BREEDS ? x.br : 'local', h: x.h in HIVES ? x.h : 'skep', tree, me, at: Number.isInteger(x.at) ? x.at : Date.now() };
}

export const against = (d: number) => (d >= EURO_DAY ? 'wasps and two kinds of hornet' : d >= HORNET_DAY ? 'wasps and Asian hornets' : 'wasps');
export const titleOf = (s: Shared) => `Held the hive for ${s.d} ${s.d === 1 ? 'day' : 'days'}. Beat it.`;
export const descOf = (s: Shared) => `Queen ${s.q}'s colony${s.k ? `, kept by ${s.k}` : ''}, ${PLACES[s.p].at}. ${s.b} bees at the biggest, against ${against(s.d)}. Steer the swarm and it stings for you.`;
// the first queen of this one's line: the house is named after her
const founder = (s: Shared) => { let i = s.me; while (s.tree[i].m >= 0) i = s.tree[i].m; return s.tree[i].n.split(' ')[0]; };

// ---- drawing ----
const INK = '#141013', PAPER = '#100e10', STOCK = '#efeae0', YELLOW = '#f7c21b', ORANGE = '#f0612a', CREAM = '#f2efe8', GREY = '#8f8a84', MUTE = '#6f6a64';
const SHOW = 'Big Shoulders Display', BODY = 'Archivo', MONO = 'JetBrains Mono';
const CROWN = 'M3 15h14l1-9-4.5 3.5L10 4 6.5 9.5 2 6z';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const r1 = (n: number) => Math.round(n * 10) / 10;
const pad3 = (n: number) => String(n).padStart(3, '0');

// There's no text measuring here, so widths are estimated from each font's
// usual letter widths, erring wide, so text shrinks or gets cut before it overflows
const em = (font: string, ch: string) => {
  if (font === MONO) return 0.6;
  if (font === SHOW) return /[0-9]/.test(ch) ? 0.5 : ch === ' ' ? 0.2 : /[MW]/.test(ch) ? 0.62 : /[I1]/.test(ch) ? 0.26 : 0.48;
  if (ch === ' ') return 0.26;
  if (/[iljtf'.,!:"“”]/.test(ch)) return 0.3;
  if (/[mwMW]/.test(ch)) return 0.86;
  if (/[A-Z0-9]/.test(ch)) return 0.68;
  return 0.56;
};
const width = (s: string, size: number, font: string, spacing = 0) => [...s].reduce((w, ch) => w + em(font, ch) * size + spacing, 0);
const fit = (s: string, w: number, size: number, min: number, font: string, spacing = 0) => {
  let n = size;
  while (width(s, n, font, spacing * n) > w && n > min) n--;
  if (width(s, n, font, spacing * n) <= w) return { s, n };
  let t = s;
  while (t.length > 1 && width(`${t}…`, n, font, spacing * n) > w) t = t.slice(0, -1);
  return { s: `${t.trimEnd()}…`, n };
};

type TextOpts = { size: number; font: string; weight: number; fill: string; anchor?: 'start' | 'middle' | 'end'; spacing?: number };
const text = (s: string, x: number, y: number, o: TextOpts) =>
  `<text x="${r1(x)}" y="${r1(y)}" font-family="${o.font}" font-weight="${o.weight}" font-size="${r1(o.size)}" fill="${o.fill}"${o.anchor && o.anchor !== 'start' ? ` text-anchor="${o.anchor}"` : ''}${o.spacing ? ` letter-spacing="${r1(o.spacing)}"` : ''}>${esc(s)}</text>`;
// printed twice: one ink under, the other on top, off register
const printed = (s: string, x: number, y: number, o: TextOpts, off: number, under = ORANGE) => text(s, x - off, y - off * 0.6, { ...o, fill: under }) + text(s, x, y, o);
// the catalogue voice: capitals, a little spaced, often in quotation marks
const caps = (s: string, x: number, y: number, size: number, fill: string, anchor: TextOpts['anchor'] = 'start', weight = 600) => text(s.toUpperCase(), x, y, { size, font: BODY, weight, fill, spacing: size * 0.06, anchor });
const q = (s: string) => `“${s.toUpperCase()}”`;

const hexPts = (cx: number, cy: number, r: number, rot = 0) => Array.from({ length: 6 }, (_, i) => `${r1(cx + r * Math.cos((Math.PI / 3) * i + rot))},${r1(cy + r * Math.sin((Math.PI / 3) * i + rot))}`).join(' ');
let clips = 0;
// dots on a grid, sized by where they are: halftone
const dots = (x0: number, y0: number, x1: number, y1: number, step: number, size: (x: number, y: number) => number) => {
  let o = '';
  for (let y = y0, row = 0; y < y1; y += step, row++) {
    for (let x = x0 + (row % 2 ? step / 2 : 0); x < x1; x += step) {
      const d = step * 0.5 * size(x, y);
      if (d >= 0.7) o += `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r1(d)}"/>`;
    }
  }
  return o;
};
// a yellow hexagon over an orange one, with orange dots growing to the bottom right
const printHex = (cx: number, cy: number, r: number, off: number, fill = YELLOW, dot = ORANGE, rot = 0) => {
  const id = `c${clips++}`;
  const step = Math.max(9, r / 22);
  const halftone = dots(cx - r, cy - r, cx + r, cy + r, step, (x, y) => Math.max(0, Math.min(1, ((x - cx) / r + (y - cy) / r) / 2 * 1.7 - 0.1)) * 0.9);
  return `<polygon points="${hexPts(cx - off, cy - off * 0.7, r, rot)}" fill="${dot}"/><clipPath id="${id}"><polygon points="${hexPts(cx, cy, r, rot)}"/></clipPath><polygon points="${hexPts(cx, cy, r, rot)}" fill="${fill}"/><g clip-path="url(#${id})" fill="${dot}">${halftone}</g>`;
};
const img = (href: string, x: number, y: number, w: number, h: number, extra = '') => `<image href="${href}" x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" preserveAspectRatio="xMidYMid meet"${extra}/>`;
// hazard tape: yellow and black stripes on a slant
const tape = (x: number, y: number, w: number, h: number, a = YELLOW, b = INK) => {
  const id = `c${clips++}`, step = h * 0.9;
  let o = `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath><g clip-path="url(#${id})"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${a}"/>`;
  for (let i = -h; i < w + h; i += step * 2) o += `<polygon points="${r1(x + i)},${r1(y + h)} ${r1(x + i + h)},${r1(y)} ${r1(x + i + h + step)},${r1(y)} ${r1(x + i + step)},${r1(y + h)}" fill="${b}"/>`;
  return `${o}</g>`;
};
// a label set flush to one margin, with a thin line in to the thing it names
// and a dot on it. W is the page's width; the margins are 64 in from each side
// The label sits on a patch of the page's own paper, so it can lie over the art
const callout = (px: number, py: number, side: 'L' | 'R', ly: number, label: string, ink: string, W: number, size = 15, bg = '') => {
  const t = fit(label.toUpperCase(), W * 0.42, size, size * 0.75, BODY, 0.06);
  const w = width(t.s, t.n, BODY, t.n * 0.06);
  const x0 = side === 'L' ? 64 : W - 64 - w, ex = side === 'L' ? 64 + w + 12 : W - 64 - w - 12;
  return `<circle cx="${r1(px)}" cy="${r1(py)}" r="4" fill="${ink}"/><path d="M${r1(px)} ${r1(py)}L${r1(ex)} ${r1(ly)}" stroke="${ink}" stroke-width="1.4" fill="none"/>`
    + (bg ? `<rect x="${r1(x0 - 8)}" y="${r1(ly - t.n * 0.85)}" width="${r1(w + 16)}" height="${r1(t.n * 1.7)}" fill="${bg}"/>` : '')
    + caps(t.s, side === 'L' ? 64 : W - 64, ly + t.n * 0.35, t.n, ink, side === 'L' ? 'start' : 'end');
};
const app = (a: Assets, x: number, y: number, size: number) => {
  const id = `c${clips++}`;
  return `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${size}" height="${size}" rx="${r1(size * 0.22)}"/></clipPath>${img(a.icon, x, y, size, size, ` clip-path="url(#${id})"`)}`;
};
const serial = (id: string) => `No. ${id.slice(0, 5)}-${id.slice(5)}`;
const crown = (cx: number, cy: number, s: number, fill: string, stroke: string, bg: string) =>
  `<g transform="translate(${r1(cx - s / 2)} ${r1(cy - s * 0.55)}) scale(${r1(s / 20 * 100) / 100})"><rect x="1" y="3" width="18" height="13" fill="${bg}"/><path d="${CROWN}" fill="${fill}" stroke="${stroke}" stroke-width="1.5" stroke-linejoin="round"/></g>`;
// the header every cover shares: the app, the game, the season and the number
const header = (a: Assets, id: string, s: Shared, ink: string, dim: string, W: number) =>
  app(a, 64, 56, 52) + caps('Hold the hive', 132, 80, 20, ink, 'start', 700) + caps('c/o fkealy, Bristol', 132, 104, 15, dim)
  + caps(`Day ${pad3(s.d)}`, W - 64, 80, 20, ink, 'end', 700) + text(serial(id), W - 64, 104, { size: 15, font: MONO, weight: 400, fill: dim, anchor: 'end' });

// ---- the family tree: every queen, mothers above daughters ----
// Leaves take a column each, left to right; a mother sits over the middle of her
// daughters. Lines go down, across and down again, like a royal family's chart
function familyTree(s: Shared, x: number, y: number, w: number, h: number, ink: { on: string; dim: string; bg: string; line: string; me: string; live: string }) {
  const t = s.tree, kids = t.map((_, i) => t.flatMap((r, j) => (r.m === i ? [j] : [])));
  const depth = t.map(() => 0);
  t.forEach((r, i) => { depth[i] = r.m >= 0 ? depth[r.m] + 1 : 0; });
  const rows = Math.max(...depth) + 1;
  const col: number[] = [];
  let leaf = 0;
  const place = (i: number): number => (col[i] = kids[i].length ? kids[i].map(place).reduce((a, b) => a + b) / kids[i].length : leaf++);
  t.forEach((r, i) => { if (r.m < 0) place(i); });
  // a small family is drawn bigger, so one queen doesn't sit alone in the space,
  // and its rows spread with it so the lines don't run through the labels
  const big = rows <= 2 && leaf <= 3 ? 1.9 : rows <= 3 && leaf <= 4 ? 1.3 : 1;
  const colW = w / Math.max(1, leaf), rowH = Math.min(h / rows, 150 * big);
  const cr = Math.min(34 * big, colW * 0.36), name = Math.min(19 * big, colW * 0.17), small = Math.min(name * 0.74, 20);
  const top = y + (h - rowH * rows) / 2 + cr * 0.6;
  const X = (i: number) => x + colW * (col[i] + 0.5), Y = (i: number) => top + depth[i] * rowH;
  // this queen's line, from her up to the first: drawn stronger
  const mine = new Set<number>();
  for (let i = s.me; i >= 0; i = t[i].m) mine.add(i);
  let lines = '', nodes = '';
  t.forEach((r, i) => {
    if (r.m < 0) return;
    const px = X(r.m), py = Y(r.m) + cr * 0.55 + name * 1.2 + small * 1.7, cx = X(i), cy = Y(i) - cr * 0.7, mid = (py + cy) / 2;
    const on = mine.has(i);
    lines += `<path d="M${r1(px)} ${r1(py)}V${r1(mid)}H${r1(cx)}V${r1(cy)}" fill="none" stroke="${on ? ink.me : ink.line}" stroke-width="${on ? 2.6 : 1.3}" stroke-linejoin="round"/>`;
  });
  t.forEach((r, i) => {
    const me = i === s.me, cx = X(i), cy = Y(i);
    nodes += crown(cx, cy, cr, r.live ? (me ? ink.me : ink.live) : ink.bg, r.live ? (me ? ink.me : ink.live) : ink.dim, ink.bg);
    const n = fit(me ? q(r.n) : r.n.toUpperCase(), colW - 6, name, name * 0.66, BODY, 0.06);
    nodes += caps(n.s, cx, cy + cr * 0.55 + name * 1.1, n.n, me ? ink.me : r.live ? ink.on : ink.dim, 'middle', me ? 800 : 600);
    const what = r.live ? `Reigns · ${PLACES[r.at].short}` : r.end || `${PLACES[r.at].short} · day ${r.day}`;
    const c = fit(what, colW - 6, small, small * 0.72, BODY, 0.06);
    nodes += caps(c.s, cx, cy + cr * 0.55 + name * 1.1 + small * 1.55, c.n, ink.dim, 'middle', 500);
  });
  return lines + nodes;
}

// every picture as a data: URL, and the fonts as CSS with data: URLs: an SVG drawn
// as a picture can't fetch anything, so all of it has to be inside
export type Assets = { css: string; icon: string; grain: string; queenHero: string; queenCrest: string; keeperStand: string; keeperFrame: string };
export const COVERS = ['queen', 'keeper', 'comb', 'house'] as const;
export type Cover = (typeof COVERS)[number];

const frame = (W: number, H: number, bg: string) => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><pattern id="grain" width="160" height="160" patternUnits="userSpaceOnUse"><image href="GRAIN" width="160" height="160"/></pattern></defs><rect width="${W}" height="${H}" fill="${bg}"/>`;
const finish = (W: number, H: number, a: Assets, o: string, grain = 1) => `${o.replace('<defs>', `<defs><style>${a.css}</style>`).replace('href="GRAIN"', `href="${a.grain}"`)}<rect width="${W}" height="${H}" fill="url(#grain)" opacity="${grain}"/></svg>`;
const keptBy = (s: Shared) => (s.k ? s.k : 'the beekeeper');
const daysWord = (d: number) => (d === 1 ? 'day held' : 'days held');
// the big number, and what it is in quotation marks beside it
const score = (s: Shared, x: number, y: number, size: number, ink: string, under: string) => {
  const n = String(s.d);
  let sz = size;
  while (width(n, sz, SHOW) > 460) sz -= 10;
  return printed(n, x, y, { size: sz, font: SHOW, weight: 800, fill: ink }, sz * 0.02, under)
    + caps(q(daysWord(s.d)), x + width(n, sz, SHOW) + 22, y - sz * 0.62, 26, ink, 'start', 800)
    + caps(`Against ${against(s.d)}`, x + width(n, sz, SHOW) + 22, y - sz * 0.62 + 34, 15, ink === INK ? MUTE : GREY);
};

export function cardSvg(id: string, s: Shared, cover: Cover, a: Assets) {
  clips = 0;
  const place = PLACES[s.p];

  const W = 1080, H = 1350;

  // ---- 1. "Queen": the queen on cream stock, labelled like a specimen ----
  if (cover === 'queen') {
    let o = frame(W, H, STOCK);
    o += header(a, id, s, INK, MUTE, W);
    o += printHex(540, 600, 400, 16);
    // her picture is 1000×1250; these are points on it, as fractions
    const ix = 160, iy = 150, iw = 760, ih = 950, P = (fx: number, fy: number): [number, number] => [ix + iw * fx, iy + ih * fy];
    o += img(a.queenHero, ix, iy, iw, ih);
    o += callout(...P(0.54, 0.09), 'R', 180, q('Crown'), INK, W, 15, STOCK);
    o += callout(...P(0.3, 0.035), 'L', 170, 'Antennae: smell, taste, touch', INK, W, 15, STOCK);
    o += callout(...P(0.12, 0.3), 'L', 560, 'Wings shorter than her body', INK, W, 15, STOCK);
    o += callout(...P(0.42, 0.72), 'L', 930, 'Long body for laying eggs', INK, W, 15, STOCK);
    o += callout(...P(0.78, 0.52), 'R', 700, q(`Queen ${s.q}`), INK, W, 17, STOCK);
    o += callout(...P(0.375, 0.985), 'R', 1040, 'Smooth sting: she can use it again', INK, W, 15, STOCK);
    o += score(s, 64, 1262, 230, INK, YELLOW);
    o += tape(0, H - 40, W, 40);
    return finish(W, H, a, o, 0.6);
  }

  // ---- 2. "Beekeeper": on black, labelled with the choices they made ----
  if (cover === 'keeper') {
    let o = frame(W, H, PAPER);
    o += header(a, id, s, CREAM, GREY, W);
    const ix = 200, iy = 150, iw = 700, ih = 875, P = (fx: number, fy: number): [number, number] => [ix + iw * fx, iy + ih * fy];
    o += img(a.keeperStand, ix, iy, iw, ih);
    const nm = fit(q(s.k || 'Beekeeper'), 520, 54, 28, BODY, 0.06);
    o += caps(nm.s, 64, 250, nm.n, CREAM, 'start', 800);
    o += caps(s.k ? 'Beekeeper' : 'Name: not given', 64, 282, 16, GREY);
    o += callout(...P(0.6, 0.04), 'R', 200, `Hair: ${HAIR[s.kh]} (under the hat)`, CREAM, W, 15, PAPER);
    o += callout(...P(0.52, 0.13), 'R', 290, `Face: ${FACE[s.kf]} (behind the veil)`, CREAM, W, 15, PAPER);
    o += callout(...P(0.71, 0.13), 'R', 380, `${s.b} bees at the biggest`, CREAM, W, 15, PAPER);
    o += callout(...P(0.64, 0.5), 'R', 640, `Good looks: ${s.kl}/100`, CREAM, W, 15, PAPER);
    o += callout(...P(0.42, 0.34), 'L', 520, `Suit: ${SUIT[s.ks]}`, CREAM, W, 15, PAPER);
    o += callout(...P(0.22, 0.6), 'L', 820, q('Smoker'), CREAM, W, 15, PAPER);
    o += score(s, 64, 1262, 230, CREAM, ORANGE);
    o += caps(`Queen ${s.q} · ${place.short}`, W - 64, 1262, 15, GREY, 'end');
    o += tape(0, H - 40, W, 40);
    return finish(W, H, a, o);
  }

  // ---- 3. "Comb": yellow stock, the keeper holding up a frame of honey ----
  if (cover === 'comb') {
    let o = frame(W, H, YELLOW);
    o += `<g fill="${ORANGE}">${dots(0, 0, W, H, 16, (x, y) => Math.max(0, Math.min(0.8, (y / H) * 1.1 - 0.35)))}</g>`;
    o += header(a, id, s, INK, INK, W);
    const ix = 120, iy = 170, iw = 840, ih = 1050, P = (fx: number, fy: number): [number, number] => [ix + iw * fx, iy + ih * fy];
    o += img(a.keeperFrame, ix, iy, iw, ih);
    o += callout(...P(0.62, 0.4), 'R', 230, q('Honey'), INK, W, 17, YELLOW);
    o += callout(...P(0.27, 0.13), 'L', 230, `Kept by ${keptBy(s)}`, INK, W, 15, YELLOW);
    o += callout(...P(0.12, 0.6), 'L', 900, `${BREEDS[s.br]} in a ${HIVES[s.h]}`, INK, W, 15, YELLOW);
    // the score on a black tag, tied on
    o += `<rect x="40" y="1110" width="${W - 80}" height="200" fill="${INK}"/>`;
    o += score(s, 80, 1272, 200, YELLOW, ORANGE);
    o += caps(`Queen ${s.q} · ${place.short}`, W - 80, 1272, 15, GREY, 'end');
    return finish(W, H, a, o, 0.6);
  }

  // ---- 4. "House": the queen's crest, and her whole family as a chart ----
  let o = frame(W, H, STOCK);
  o += header(a, id, s, INK, MUTE, W);
  o += printHex(540, 330, 170, 8, INK, ORANGE);
  o += img(a.queenCrest, 380, 150, 320, 400);
  o += caps(q(`The house of ${founder(s)}`), W / 2, 610, 40, INK, 'middle', 800);
  const count = s.tree.length;
  o += caps(`${count} ${count === 1 ? 'queen' : 'queens'} · ${s.tree.filter((r) => r.live).length} reigning`, W / 2, 644, 16, MUTE, 'middle');
  o += familyTree(s, 50, 680, W - 100, 470, { on: INK, dim: MUTE, bg: STOCK, line: '#b9b2a6', me: ORANGE, live: INK });
  o += score(s, 64, 1262, 130, INK, YELLOW);
  o += tape(0, H - 40, W, 40);
  return finish(W, H, a, o, 0.6);
}

// ---- ids: 10 characters with no 0/O or 1/I/L to misread; about a quadrillion of them ----
const ALPHA = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), (n) => ALPHA[n & 31]).join('');
export const ID = /^[0-9A-HJKMNP-TV-Z]{10}$/;
