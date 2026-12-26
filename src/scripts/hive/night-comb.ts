// The night, seen from inside: one frame of comb that fills the screen, with
// the queen in the middle. What the day came to happens in it. Honey pours
// into cells, the lost leave theirs empty with their names in, and new bees
// chew their way out. The words beside it are the game's own panel.
//
// It's all drawn at once and then moved by CSS, each part waiting its turn
// (--t), so there's no clock here to stall or to get out of step.
import { beeCell, cellAt, combDefs, placeAt, queenCell, rnd, S, SQ, wall } from './comb';
import type { Gone } from './night';
import type { Queen, Worker } from './saves';

export type NightFrame = {
  /** youngest first */
  ws: Worker[]; q: Queen; d: number;
  gone: Gone[]; raised: number;
  /** what's in the bank, and how much of it went in tonight */
  bank: number; banked: number;
  /** 0 to 100, or null in a skep, where nobody can tell */
  mites: number | null;
  /** no movement: show how it all ended up */
  still?: boolean;
};

/** when each part of the story starts, in seconds: the words use the same times */
export const BEATS = [0.9, 1.7, 2.6, 3.5, 4.3];

// how full the comb looks for what's banked: quick at first, never quite full
const fullness = (bank: number) => bank / (bank + 160);
const esc = (t: string) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

export function createNightComb(el: HTMLElement, onBee: (key: string) => void) {
  let now: NightFrame | null = null, honeyCells = 0;
  // where the queen is, in pixels from the corner
  const middle = { x: 0, y: 0 };

  const draw = (settled = false) => {
    if (!now) return;
    const { ws, q, d, gone, raised, bank, banked, mites } = now;
    const w = el.clientWidth || 1200, h = el.clientHeight || 800, tall = w < 760;
    // the part of the screen the words leave clear
    const clear = tall ? { x0: 0, x1: w, y0: 0, y1: h * 0.46 } : { x0: Math.max(430, w * 0.36), x1: w, y0: 0, y1: h };
    middle.x = (clear.x0 + clear.x1) / 2;
    middle.y = tall ? clear.y1 * 0.54 : h / 2;
    const newborn = Math.min(raised, 12), family = 1 + newborn + ws.length + gone.length;
    // cells as big as they can be with room round the family for the stores
    let px = tall ? 1.4 : 2.1, cells: { x: number; y: number; in: boolean; far: number; k: number }[] = [];
    for (;; px *= 0.93) {
      cells = [];
      const cols = Math.ceil(w / px / (S * SQ)) + 2, rows = Math.ceil(h / px / (S * 1.5)) + 2;
      for (let r = -rows; r <= rows; r++) for (let c = -cols; c <= cols; c++) {
        const [x, y] = cellAt(c - Math.floor(r / 2), r), sx = middle.x + x * px, sy = middle.y + y * px, m = S * px;
        if (sx < -m || sx > w + m || sy < -m || sy > h + m) continue;
        const inside = sx > clear.x0 + m * 0.6 && sx < clear.x1 - m * 0.6 && sy > clear.y0 + m * 0.7 && sy < clear.y1 - m * 0.4;
        cells.push({ x, y, in: inside, far: Math.hypot(x, y), k: (r + 50) * 101 + c + 50 });
      }
      if (px < 0.7 || cells.filter((c) => c.in).length * 0.55 >= family) break;
    }
    const near = cells.filter((c) => c.in).sort((a, b) => a.far - b.far || a.k - b.k);
    const stores = near.slice(family);
    const brood = Math.round(stores.length * 0.22), pollen = Math.round(stores.length * 0.14);
    honeyCells = Math.max(0, stores.length - brood - pollen);
    const full = Math.round(honeyCells * fullness(bank));
    const fresh = banked > 0 ? Math.min(full, Math.max(1, full - Math.round(honeyCells * fullness(Math.max(0, bank - banked))))) : 0;
    const cell = (cls: string, c: { x: number; y: number }, inner: string, t = 0) => `<g class="hg-cell ${cls}" transform="${placeAt(c.x, c.y)}"${t ? ` style="--t:${t.toFixed(2)}s"` : ''}>${wall}${inner}</g>`;
    const small = Math.max(5.2, Math.min(8, 9.5 / px)); // a name you can read, whatever size the cell
    // the young nearest the queen, then everyone else; the ones who died had places too
    type One = { w: Worker; i: number } | { g: Gone };
    const rest: One[] = ws.map((x, i) => ({ w: x, i }));
    gone.forEach((g, n) => rest.splice(Math.min(rest.length, Math.floor(((n + 0.6) / gone.length) * (rest.length + 1))), 0, { g }));
    let lostN = 0;
    const out = near.map((c, i) => {
      if (i === 0) return ''; // she's drawn last, so nobody's cell covers her name
      if (i <= newborn) {
        const t = BEATS[3] + (i - 1) * 0.16;
        return cell('is-hatching', c, `<use class="hg-hatch-bee" href="#hg-w-young" transform="rotate(${(rnd(c.k) * 360).toFixed(0)}) scale(.92)"/><g class="hg-hatch-cap"><use href="#hg-cap"/></g>`, t);
      }
      const one = rest[i - 1 - newborn];
      if (one && 'g' in one) {
        const t = BEATS[one.g.how === 'fight' ? 2 : 3] + lostN++ * 0.18;
        return cell('is-gone', c, `<use class="hg-gone-bee" href="#hg-w-old" transform="rotate(${(rnd(c.k) * 360).toFixed(0)}) scale(.95)"/><text class="hg-gone-name" y="${(small * 0.35).toFixed(1)}" style="font-size:${small.toFixed(1)}px">${esc(one.g.n)}</text>`, t);
      }
      if (one) {
        const face = i <= 6 ? (Math.atan2(-c.y, -c.x) * 180) / Math.PI + 90 : rnd(c.k) * 360;
        // about as many of them carry a mite as the hive's level says
        const mite = mites !== null && rnd(c.k + 17) * 100 < mites ? '<g class="hg-mite"><ellipse cx="1.4" cy="-3.2" rx="1.9" ry="1.4" fill="#b3401f" stroke="#4a1408" stroke-width=".5"/></g>' : '';
        return beeCell(one.w, d, c.k, one.i, c.x, c.y, face, mite);
      }
      const n = i - family, v = rnd(c.k);
      if (n < brood) return v < 0.7 ? cell('is-brood', c, '<use href="#hg-cap"/>') : cell('is-larva', c, `<use href="#hg-larva" transform="rotate(${(v * 360).toFixed(0)})"/>`);
      if (n < brood + pollen) return cell('is-pollen', c, `<use href="#hg-pollen-${Math.floor(v * 3)}"/>`);
      const at = n - brood - pollen;
      if (at >= full) return cell('is-empty', c, '');
      const pour = at >= full - fresh;
      return cell(`is-store${pour ? ' is-pouring' : ''}`, c, `<g class="hg-store" data-store="${at}"><use href="#hg-honey${pour || v < 0.35 ? '' : 'cap'}"/></g>`, pour ? BEATS[1] + (at - full + fresh) * Math.min(0.09, 0.8 / fresh) : 0);
    }).join('');
    // the rest of the frame, off behind the words
    const back = cells.filter((c) => !c.in).map((c) => cell('is-back', c, rnd(c.k) < 0.3 ? '<use href="#hg-honeycap"/>' : '')).join('');
    el.classList.toggle('is-settled', settled);
    el.classList.toggle('is-still', !!now.still);
    el.innerHTML = `<svg class="hg-ncomb" viewBox="${(-middle.x / px).toFixed(1)} ${(-middle.y / px).toFixed(1)} ${(w / px).toFixed(1)} ${(h / px).toFixed(1)}" role="group" aria-label="Inside the hive">${combDefs}<g aria-hidden="true">${back}</g>${out}${queenCell(q, near[0].x, near[0].y)}</svg>`;
    // on the whole scene, so the lamplight and the keeper's jobs stay with her
    el.parentElement!.style.setProperty('--mx', `${middle.x.toFixed(0)}px`);
    el.parentElement!.style.setProperty('--my', `${middle.y.toFixed(0)}px`);
  };

  el.addEventListener('click', (e) => {
    const c = (e.target as Element).closest<SVGElement>('[data-cell]');
    if (c) { e.stopPropagation(); onBee(c.dataset.cell!); }
  });
  el.addEventListener('keydown', (e) => {
    const c = (e.target as Element).closest<SVGElement>('[data-cell]');
    if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); onBee(c.dataset.cell!); }
  });
  let w0 = 0, h0 = 0;
  new ResizeObserver(() => {
    if (!now || !el.clientWidth || (el.clientWidth === w0 && el.clientHeight === h0)) return;
    const first = !w0;
    w0 = el.clientWidth; h0 = el.clientHeight;
    if (!first) draw(true); // turned the phone round: the same night, already told
  }).observe(el);

  return {
    show(f: NightFrame) { now = f; w0 = el.clientWidth; h0 = el.clientHeight; draw(!!f.still); },
    /** honey spent: that much of it drains out of the comb */
    spend(bank: number) {
      if (!now) return;
      now = { ...now, bank, banked: 0 };
      const full = Math.round(honeyCells * fullness(bank));
      el.querySelectorAll<SVGElement>('[data-store]').forEach((s) => s.classList.toggle('is-drained', Number(s.dataset.store) >= full));
    },
    /** treated: the mites let go and drop */
    treat(mites: number | null) { if (now) now = { ...now, mites }; el.classList.add('is-treated'); },
    /** the family's changed (some went to the spare hive): draw it as it is, already settled */
    redraw(f: Partial<NightFrame>) { if (!now) return; now = { ...now, ...f }; draw(true); },
    focus(key: string) { el.querySelector<SVGElement>(`[data-cell="${key}"]`)?.focus({ preventScroll: true }); },
    clear() { now = null; w0 = h0 = 0; el.innerHTML = ''; el.classList.remove('is-treated', 'is-settled'); },
  };
}
