// The honey jars, painted from pictures made in Blender (models/jar.py): a
// glass jar at 13 fills in 3 honeys, a cloth lid and a paper label. A jar is a
// mix of the 2 nearest fills and the 2 nearest honeys, so it can be any colour
// and filled to anywhere, and its label is written on the paper here.
import { levelOf } from './harvest';
import { jarsIn } from './honey';

/** what a jar needs to be drawn. No `name` leaves the label blank */
export type JarLook = { n: number; col: string; name?: string; by?: string; lid?: boolean };

const CUT = { w: 280, h: 294 }, FILLS = 13, TONES = ['pale', 'amber', 'dark'] as const;
const DIR = '/assets/hive/jars/';
type Pics = { tones: HTMLImageElement[]; lid: HTMLImageElement; font: string };
let pics: Pics | null = null, coming: Promise<void> | null = null;

const picture = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
/** the pictures are only fetched when there's a jar to look at */
export const loadJars = () => (coming ??= (async () => {
  const font = getComputedStyle(document.documentElement).getPropertyValue('--font-display').trim() || 'sans-serif';
  const [lid, ...tones] = await Promise.all([picture(`${DIR}lid.webp`), ...TONES.map((t) => picture(`${DIR}${t}.webp`))]);
  await document.fonts.load(`800 30px ${font}`).catch(() => {});
  pics = { tones, lid, font };
})().catch(() => { coming = null; }));

/** how dark a honey is: 0 the palest, 1 amber, 2 the darkest */
export const toneOf = (col: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16) / 255), light = r * 0.3 + g * 0.59 + b * 0.11;
  const t = light > 0.7 ? (0.88 - light) / 0.18 : 1 + (0.7 - light) / 0.28;
  return Math.max(0, Math.min(2, t));
};

const SPAN = (43 * Math.PI) / 180, EDGE = Math.cos(SPAN);
/** the words, on flat paper first, then a strip at a time round the front of the jar */
const label = (g: CanvasRenderingContext2D, look: JarLook, font: string) => {
  if (!look.name) return;
  const W = 400, H = 220, flat = document.createElement('canvas');
  flat.width = W; flat.height = H;
  const f = flat.getContext('2d')!;
  f.fillStyle = f.strokeStyle = '#3b2210';
  f.textAlign = 'center';
  f.lineWidth = 2.5;
  f.strokeRect(13, 13, W - 26, H - 26);
  const words = look.name.toUpperCase().split(' '), last = words.pop()!, lines = words.length ? [words.join(' '), last] : [last];
  const room = look.by ? 128 : 170, size0 = Math.min(76, room / lines.length);
  let y = 26 + (room - size0 * lines.length) / 2;
  lines.forEach((t) => {
    let size = size0 * 1.08;
    f.font = `800 ${size}px ${font}`;
    size *= Math.min(1, (W - 60) / f.measureText(t).width);
    f.font = `800 ${size}px ${font}`;
    y += size0;
    f.fillText(t, W / 2, y - size0 * 0.12);
  });
  if (look.by) {
    f.fillRect(W / 2 - 24, 162, 48, 2.5);
    f.font = `600 30px ${font}`;
    f.fillText(look.by, W / 2, 194, W - 60);
  }
  g.save();
  g.globalCompositeOperation = 'multiply';
  g.globalAlpha = 0.88;
  for (let x = 57; x < 223; x++) {
    const a = Math.asin(((x + 0.5 - 140) / 84) * Math.sin(SPAN)), sag = ((Math.cos(a) - EDGE) / (1 - EDGE)) * 5;
    g.drawImage(flat, ((a / SPAN + 1) / 2) * W, 0, 2.4, H, x, 135 + sag, 1, 98);
  }
  g.restore();
};

/** lidUp: how far the lid is above the jar. pour: honey falling in */
const paint = (el: HTMLCanvasElement, look: JarLook, level: number, lidUp = 0, pour = 0) => {
  if (!pics) return;
  const g = el.getContext('2d')!, at = level * (FILLS - 1), k = Math.min(FILLS - 2, Math.floor(at)), t = toneOf(look.col), a = Math.min(1, Math.floor(t));
  g.setTransform(el.width / CUT.w, 0, 0, el.width / CUT.w, 0, 0);
  g.clearRect(0, 0, CUT.w, CUT.h);
  // added together, so 4 part-shares of a jar come to exactly one
  g.globalCompositeOperation = 'lighter';
  for (const [tone, ts] of [[a, 1 - (t - a)], [a + 1, t - a]]) for (const [fill, fs] of [[k, 1 - (at - k)], [k + 1, at - k]]) {
    if (ts * fs < 0.004) continue;
    g.globalAlpha = ts * fs;
    g.drawImage(pics.tones[tone], fill * CUT.w, 0, CUT.w, CUT.h, 0, 0, CUT.w, CUT.h);
  }
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
  if (pour > 0.02) {
    const to = Math.min(138, 274 - 119 * (0.14 + 1.66 * (0.08 + 0.92 * level))), wide = 1.2 + pour * 2.6;
    const c = g.createLinearGradient(140 - wide, 0, 140 + wide, 0);
    c.addColorStop(0, look.col); c.addColorStop(0.35, '#fff3cf'); c.addColorStop(0.6, look.col); c.addColorStop(1, look.col);
    g.fillStyle = c;
    g.globalAlpha = Math.min(1, pour * 1.6);
    g.beginPath();
    g.moveTo(140 - wide * 1.5, 0); g.quadraticCurveTo(140 - wide * 0.7, to * 0.5, 140 - wide * 0.8, to - 3);
    g.quadraticCurveTo(140 - wide * 2.4, to, 140 - wide * 3, to + 1); g.lineTo(140 + wide * 3, to + 1); g.quadraticCurveTo(140 + wide * 2.4, to, 140 + wide * 0.8, to - 3);
    g.quadraticCurveTo(140 + wide * 0.7, to * 0.5, 140 + wide * 1.5, 0);
    g.fill();
    g.globalAlpha = 1;
  }
  label(g, look, pics.font);
  if (look.lid) { g.globalAlpha = 1 - Math.min(1, lidUp / 90); g.drawImage(pics.lid, 0, -lidUp); g.globalAlpha = 1; }
};

const esc = (s: string) => s.replace(/[&"<>]/g, (c) => `&#${c.charCodeAt(0)};`);
/** a jar for the page. Call `paintJars` on what it's in once it's there */
export const jarHTML = (look: JarLook, big = false) => `<canvas class="hg-jarpic" width="${big ? 560 : 280}" height="${big ? 588 : 294}" data-jar="${esc(JSON.stringify(look))}" aria-hidden="true"></canvas>`;
/** a harvest: its label on the front jar, and up to 2 more behind it */
export const packHTML = (look: JarLook, big = false) => `<span class="hg-pack" data-n="${Math.min(3, Math.max(1, jarsIn(look.n)))}">${jarHTML({ ...look, name: undefined, by: undefined }).repeat(Math.max(0, Math.min(2, jarsIn(look.n) - 1)))}${jarHTML(look, big)}</span>`;
/** `drop` is a jar whose lid goes on while you watch */
export const paintJars = async (root: ParentNode, still: boolean, drop?: Element | null) => {
  await loadJars();
  root.querySelectorAll<HTMLCanvasElement>('[data-jar]').forEach((el) => {
    const look = JSON.parse(el.dataset.jar!) as JarLook, full = levelOf(look.n);
    if (still || !drop?.contains(el)) { paint(el, look, full); return; }
    const t0 = performance.now() + 450;
    const go = (now: number) => {
      const p = Math.max(0, Math.min(1, (now - t0) / 420));
      paint(el, look, full, 90 * (1 - p * p)); // it falls
      if (p < 1 && el.isConnected) requestAnimationFrame(go);
    };
    paint(el, look, full, 90);
    requestAnimationFrame(go);
    setTimeout(() => el.isConnected && paint(el, look, full), 1400); // if the frames stall
  });
};

/** the jar being filled: honey pours in as it rises, and it settles where it's told */
export const fillingJar = (el: HTMLElement, still: boolean) => {
  let look: JarLook = { n: 0, col: '#e8a92c' }, level = 0, pour = 0, going = false, was = 0;
  const pic = () => el.querySelector<HTMLCanvasElement>('canvas');
  const step = (now: number) => {
    const c = pic(), to = levelOf(look.n), dt = Math.min(0.05, (now - was) / 1000), gap = to - level;
    was = now;
    if (!c?.isConnected) { going = false; return; }
    level = Math.abs(gap) < 0.002 ? to : level + gap * (1 - Math.exp(-dt * 7));
    pour += ((gap > 0.01 ? 1 : 0) - pour) * (1 - Math.exp(-dt * 9));
    paint(c, look, level, 0, pour);
    going = level !== to || pour > 0.02;
    if (going) requestAnimationFrame(step);
  };
  const to = (n: number, more: Partial<JarLook> = {}) => {
    Object.assign(look, more, { n });
    if (still) { level = levelOf(n); const c = pic(); if (c) paint(c, look, level); return; }
    if (!going && pics) { going = true; was = performance.now(); requestAnimationFrame(step); }
  };
  return {
    to,
    /** a new, empty jar */
    open: (l: JarLook) => {
      look = { ...l }; level = 0; pour = 0; going = false;
      el.innerHTML = jarHTML(l, true);
      void loadJars().then(() => { const c = pic(); if (c) paint(c, look, level); to(look.n); });
    },
  };
};
