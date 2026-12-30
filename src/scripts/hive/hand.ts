// The beekeeper's handwriting, for names nobody could have drawn in advance. Each
// letter's a picture (public/assets/hive/tree/hand.webp, made by models/tree-hand.ts)
// in 3 versions, so 2 of the same in a name don't match.
const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'-.", WAYS = 3, CELL = 72, EM = 64, ACROSS = 22;
// how wide each is, in ems. Written by models/tree-hand.ts
const WIDE: number[] = [0.508, 0.522, 0.475, 0.584, 0.532, 0.462, 0.492, 0.57, 0.406, 0.312, 0.505, 0.426, 0.726, 0.612, 0.502, 0.467, 0.495, 0.542, 0.492, 0.458, 0.482, 0.49, 0.72, 0.524, 0.504, 0.522, 0.443, 0.441, 0.361, 0.399, 0.331, 0.297, 0.361, 0.47, 0.193, 0.21, 0.371, 0.175, 0.566, 0.456, 0.359, 0.378, 0.377, 0.36, 0.347, 0.331, 0.37, 0.331, 0.517, 0.343, 0.341, 0.315, 0.45, 0.45, 0.45, 0.45, 0.45, 0.439, 0.464, 0.447, 0.45, 0.442, 0.117, 0.326, 0.198];
let pic: HTMLImageElement | null = null, coming: Promise<void> | null = null;

export const loadHand = () => (coming ??= new Promise<void>((done) => {
  const im = new Image();
  im.onload = () => { pic = im; done(); };
  im.onerror = () => { coming = null; done(); };
  im.src = '/assets/hive/tree/hand.webp';
}));
const wide = (c: string) => (c === ' ' ? 0.24 : WIDE[ABC.indexOf(c)] ?? 0);
/** how long it comes out. 0 if it can't be written: a letter there's no picture of, or they haven't come */
export const handLong = (text: string, size: number) => (pic && [...text].every((c) => c === ' ' || ABC.includes(c)) ? [...text].reduce((n, c) => n + wide(c), 0) * size : 0);
/** writes it from x, on the line y. R is the dice, for which version of a letter and how level it is */
export const write = (g: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, R: () => number) => {
  if (!pic || !handLong(text, size)) return;
  const k = size / EM, slope = (R() - 0.5) * 0.05;
  let at = x;
  for (const c of text) {
    const i = ABC.indexOf(c);
    if (i >= 0) { const n = i * WAYS + Math.floor(R() * WAYS); g.drawImage(pic, (n % ACROSS) * CELL, Math.floor(n / ACROSS) * CELL, CELL, CELL, at - 14 * k, y - 50 * k + (at - x) * slope, CELL * k, CELL * k); }
    at += wide(c) * size;
  }
};
