// A name cut into wood with a knife. Every letter's a few straight cuts, so a round one is
// 6 sides, like a cell. The same lines are drawn in pencil first and then cut, 1 at a time,
// in the order you'd do it. A letter that isn't here (`planOf` gives null) is the page's to
// write some other way. It has no dice of its own: it's given them.

type Cut = [x0: number, y0: number, x1: number, y1: number];
/** how wide it is, and its cuts: points joined up, with a | where the knife lifts. 1 is the height of a capital, and y goes down */
const LETTERS: Record<string, [number, string]> = {
  A: [0.68, '0,1 .34,0|.34,0 .68,1|.13,.66 .56,.66'], B: [0.54, '0,0 0,1|0,0 .42,.1 .42,.38 0,.48|0,.48 .54,.6 .54,.88 0,1'], C: [0.58, '.58,.15 .3,0 0,.25 0,.75 .3,1 .58,.85'],
  D: [0.6, '0,0 0,1|0,0 .38,.06 .6,.33 .6,.67 .38,.94 0,1'], E: [0.5, '0,0 0,1|0,0 .5,0|0,.49 .4,.49|0,1 .5,1'], F: [0.48, '0,0 0,1|0,0 .48,0|0,.49 .38,.49'],
  G: [0.62, '.59,.15 .3,0 0,.25 0,.75 .3,1 .62,.82 .62,.55 .36,.55'], H: [0.58, '0,0 0,1|.58,0 .58,1|0,.49 .58,.49'], I: [0.04, '.02,0 .02,1'], J: [0.42, '.42,0 .42,.78 .22,1 0,.82'],
  K: [0.56, '0,0 0,1|.54,0 0,.58|.2,.4 .56,1'], L: [0.46, '0,0 0,1|0,1 .46,1'], M: [0.8, '0,1 .08,0|.08,0 .4,.72|.4,.72 .72,0|.72,0 .8,1'], N: [0.6, '0,1 0,0|0,0 .6,1|.6,1 .6,0'],
  O: [0.66, '.33,0 0,.25 0,.75 .33,1|.33,0 .66,.25 .66,.75 .33,1'], P: [0.52, '0,0 0,1|0,0 .4,.05 .52,.27 .4,.49 0,.54'], Q: [0.7, '.33,0 0,.25 0,.75 .33,1|.33,0 .66,.25 .66,.75 .33,1|.4,.7 .7,1.06'],
  R: [0.54, '0,0 0,1|0,0 .4,.05 .5,.27 .4,.49 0,.54|.2,.53 .54,1'], S: [0.52, '.5,.13 .26,0 .02,.2 .1,.42 .44,.56 .52,.8 .28,1 0,.86'], T: [0.58, '0,0 .58,0|.29,0 .29,1'],
  U: [0.58, '0,0 0,.75 .29,1|.58,0 .58,.75 .29,1'], V: [0.64, '0,0 .32,1|.64,0 .32,1'], W: [0.92, '0,0 .23,1|.23,1 .46,.25|.46,.25 .69,1|.69,1 .92,0'], X: [0.58, '0,0 .58,1|.58,0 0,1'],
  Y: [0.6, '0,0 .3,.5|.6,0 .3,.5|.3,.5 .3,1'], Z: [0.56, '0,0 .56,0|.56,0 0,1|0,1 .56,1'],
  0: [0.56, '.28,0 0,.25 0,.75 .28,1|.28,0 .56,.25 .56,.75 .28,1'], 1: [0.22, '0,.2 .2,0|.2,0 .2,1'], 2: [0.52, '0,.2 .26,0 .5,.22 0,1|0,1 .52,1'], 3: [0.5, '0,0 .5,0|.5,0 .2,.42|.2,.42 .5,.66 .28,1 0,.86'],
  4: [0.56, '.42,1 .42,0|.42,0 0,.7|0,.7 .56,.7'], 5: [0.5, '.48,0 .05,0|.05,0 .03,.45|.03,.45 .5,.62 .3,1 0,.88'], 6: [0.52, '.42,0 0,.6|0,.6 .26,.42 .52,.7 .26,1 0,.75 0,.6'], 7: [0.5, '0,0 .5,0|.5,0 .16,1'],
  8: [0.52, '.26,0 .04,.22 .48,.75 .26,1|.26,0 .48,.22 .04,.75 .26,1'], 9: [0.52, '.52,.4 .26,.58 0,.3 .26,0 .52,.25 .52,.4|.52,.4 .12,1'],
  "'": [0.06, '.05,0 0,.24'], '-': [0.3, '0,.54 .3,.54'], '.': [0.06, '0,.93 .06,1'], ' ': [0.26, ''],
};
/** what goes over a letter, or under it, from its middle */
const MARKS: Record<string, string> = { '\u0300': '-.12,-.32 .06,-.14', '\u0301': '.12,-.32 -.06,-.14', '\u0302': '-.15,-.13 0,-.31|0,-.31 .15,-.13', '\u0303': '-.17,-.16 -.05,-.28 .05,-.16 .17,-.28', '\u0308': '-.16,-.28 -.13,-.16|.13,-.28 .16,-.16', '\u030a': '0,-.33 -.09,-.23 0,-.13 .09,-.23 0,-.33', '\u030c': '-.15,-.31 0,-.13|0,-.13 .15,-.31', '\u0327': '.02,1.02 -.06,1.24' };
const GAP = 0.26;

export type Plan = { cuts: Cut[]; /** how long they are, all told */ long: number; wide: number };
const cutsOf = (s: string, x: number, R: () => number): Cut[] => s.split('|').flatMap((run) => {
  const at = run.split(' ').filter(Boolean).map((p) => p.split(',').map(Number)).map(([a, b]) => [x + a + (R() - 0.5) * 0.035, b + (R() - 0.5) * 0.035]);
  return at.slice(1).map((p, i): Cut => [at[i][0], at[i][1], p[0], p[1]]);
});
/** all the cuts in a name. null if there's a letter here nobody knows how to cut */
export const planOf = (name: string, R: () => number): Plan | null => {
  const cuts: Cut[] = []; let x = 0, mid = 0;
  for (const c of name.toUpperCase().replace(/[‘’]/g, "'").normalize('NFD')) {
    if (MARKS[c]) { cuts.push(...cutsOf(MARKS[c], mid, R)); continue; }
    const l = LETTERS[c];
    if (!l) return null;
    cuts.push(...cutsOf(l[1], x, R)); mid = x + l[0] / 2; x += l[0] + GAP;
  }
  return { cuts, long: cuts.reduce((n, [a, b, p, q]) => n + Math.hypot(p - a, q - b), 0), wide: Math.max(0, x - GAP) };
};

/** in pencil, with its top left at x, y and capitals this high */
export const pencil = (g: CanvasRenderingContext2D, p: Plan, x: number, y: number, size: number, ink: string) => {
  g.strokeStyle = ink; g.lineWidth = Math.max(1.3, size * 0.06); g.lineCap = 'round'; g.beginPath();
  for (const [a, b, c, d] of p.cuts) { g.moveTo(x + a * size, y + b * size); g.lineTo(x + c * size, y + d * size); }
  g.stroke();
};
/** cut in, as far as `k` (0 to 1) of all of it. The sun's up on the left, so it's the other lip that catches it. Gives back where the knife is */
export const carve = (g: CanvasRenderingContext2D, p: Plan, x: number, y: number, size: number, k: number) => {
  let left = p.long * k, tip: { x: number; y: number } | null = null;
  const done: Cut[] = [];
  for (const [a, b, c, d] of p.cuts) {
    if (left <= 0) break;
    const l = Math.hypot(c - a, d - b) || 1e-6, m = Math.min(1, left / l); left -= l;
    done.push([x + a * size, y + b * size, x + (a + (c - a) * m) * size, y + (b + (d - b) * m) * size]);
    tip = { x: done[done.length - 1][2], y: done[done.length - 1][3] };
  }
  // a cut's widest in its middle and runs out to a point just past each end
  const blade = (w: number, ox: number, oy: number, ink: string) => {
    g.fillStyle = ink; g.beginPath();
    for (const [a, b, c, d] of done) {
      const l = Math.hypot(c - a, d - b) || 1e-6, ux = (c - a) / l, uy = (d - b) / l, past = size * 0.075, t = Math.min(l * 0.25, size * 0.07), h = Math.min(w / 2, l * 0.5), P = (s: number, o: number): [number, number] => [a + ux * s - uy * o + ox, b + uy * s + ux * o + oy];
      g.moveTo(...P(-past, 0)); g.lineTo(...P(t, h)); g.lineTo(...P(l - t, h)); g.lineTo(...P(l + past, 0)); g.lineTo(...P(l - t, -h)); g.lineTo(...P(t, -h)); g.closePath();
    }
    g.fill('nonzero');
  };
  // dark all the way across, so it reads from the path. The light's only on its lip
  const w = size * 0.2, o = size * 0.028;
  blade(w * 1.08, o, o * 1.2, 'rgba(255, 240, 208, 0.75)');
  blade(w, 0, 0, '#2a1408');
  return tip;
};
