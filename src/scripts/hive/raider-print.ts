// The raiders as the press draws them, for the raid's poster (`raidPoster` in hive-game.ts): front on, the same both
// sides, staring, with the whole sheet drawn in rings that spread out from their eyes. It owes its stare and its fine
// lines to Kazumasa Nagai's posters, but no picture of his is copied. 3 flat inks, made in code and always the same.
// What tells them apart is true of the real ones: an Asian hornet's black with an orange face and 1 orange band near the
// tail, a European's yellow in the face and russet behind, and a common wasp has a black anchor on a yellow face.
type Foe = 'wasp' | 'hornet' | 'euro';

const INK = '#141013', PAPER = '#efeae0', SUN = '#f7c21b', ORANGE = '#f0612a';
const W = 400, H = 560, CX = W / 2, EYE = { x: 62, y: 226, r: 47 };
const r1 = (n: number) => Math.round(n * 10) / 10;
export type Look = { ground: string; line: string; crown: string; face: string; iris: string; anchor: boolean; jaw: string; chest: string; /** each band of the tail, top to bottom */ tail: string[]; wing: string };
const LOOKS: Record<Foe, Look> = {
  wasp: { ground: SUN, line: INK, crown: INK, face: SUN, iris: PAPER, anchor: true, jaw: SUN, chest: INK, tail: [SUN, INK, SUN, INK, SUN, INK, SUN], wing: PAPER },
  hornet: { ground: ORANGE, line: INK, crown: INK, face: ORANGE, iris: SUN, anchor: false, jaw: SUN, chest: INK, tail: [INK, INK, INK, INK, ORANGE, ORANGE, INK], wing: PAPER },
  euro: { ground: INK, line: ORANGE, crown: ORANGE, face: SUN, iris: PAPER, anchor: false, jaw: ORANGE, chest: ORANGE, tail: [ORANGE, INK, SUN, INK, SUN, INK, SUN], wing: PAPER },
};
/** the sheet's own colour, for whatever's round the picture */
export const groundOf = (k: Foe) => LOOKS[k].ground;

// a shape and smaller copies of itself inside it, as lines
const nest = (d: string, cx: number, cy: number, n: number, to: number, ink: string, w: number) =>
  Array.from({ length: n }, (_, i) => { const k = 1 - ((1 - to) * (i + 1)) / n; return `<path d="${d}" transform="translate(${r1(cx * (1 - k))} ${r1(cy * (1 - k))}) scale(${k.toFixed(3)})" fill="none" stroke="${ink}" stroke-width="${r1(w / k)}"/>`; }).join('');

export const raiderPrint = (k: Foe) => stare(LOOKS[k], k);
/** anything with a face, a pair of eyes and a tail, in whatever inks it's given. `k` has to be its own on the page */
export function stare(L: Look, k: string) {
  const on = L.line;
  // the rings: each half of the sheet from its own eye, so they meet down the middle
  const rings = Array.from({ length: 56 }, (_, i) => `<circle cx="${CX - EYE.x}" cy="${EYE.y}" r="${EYE.r + 12 + i * 9}"/>`).join('');
  const wing = (d: string, cx: number, cy: number) => `<path d="${d}" fill="${L.wing}" stroke="${INK}" stroke-width="4"/>${nest(d, cx, cy, 9, 0.12, INK, 1.5)}`;
  // the tail: bands cut from 1 long drop, with fine lines along each
  const top = 352, foot = 548, bands = L.tail.map((c, i) => {
    const h = (foot - top) / L.tail.length, y = top + i * h;
    const fine = c === INK ? ORANGE : INK;
    return `<path d="M100 ${r1(y)}Q${CX} ${r1(y + 26)} 300 ${r1(y)}V${r1(y + h + 1)}Q${CX} ${r1(y + h + 27)} 100 ${r1(y + h + 1)}z" fill="${c}"/>${[0.3, 0.55, 0.8].map((q) => `<path d="M100 ${r1(y + h * q)}Q${CX} ${r1(y + h * q + 26)} 300 ${r1(y + h * q)}" fill="none" stroke="${fine}" stroke-width="1.5"/>`).join('')}`;
  }).join('');
  // 1 side of everything there's 2 of; the other's its mirror image
  const side = `
    ${wing('M168 318C110 262 34 262 8 318C-6 356 52 388 104 376C140 368 162 346 168 318z', 166, 322)}
    ${wing('M166 342C120 356 62 398 54 446C52 482 96 476 122 440C142 410 158 376 166 342z', 164, 346)}
    <path d="M172 136C160 84 124 44 74 40C50 38 36 50 30 66" fill="none" stroke="${L.ground}" stroke-width="20" stroke-linecap="round"/>
    <path d="M172 136C160 84 124 44 74 40C50 38 36 50 30 66" fill="none" stroke="${L.ground === INK ? SUN : INK}" stroke-width="11" stroke-linecap="round" stroke-dasharray="52 3 13 3 13 3 13 3 13 3 13 3 13 3 13 3 13 3 13 3 40"/>`;
  const eye = `<g transform="translate(${CX - EYE.x} ${EYE.y})"><circle r="${EYE.r + 7}" fill="${INK}"/><circle r="${EYE.r}" fill="${L.iris}"/>${[41, 35, 29].map((r) => `<circle r="${r}" fill="none" stroke="${INK}" stroke-width="2.4"/>`).join('')}<circle r="23" fill="${INK}"/><circle r="16" fill="none" stroke="${L.iris}" stroke-width="1.6"/><circle r="7" fill="${L.iris}"/></g>`;
  const jaw = `<path d="M${CX - 20} 330C${CX - 52} 326 ${CX - 74} 348 ${CX - 64} 378C${CX - 54} 402 ${CX - 26} 412 ${CX - 2} 408L${CX - 14} 396L${CX - 4} 386L${CX - 20} 378L${CX - 10} 366L${CX - 28} 358z" fill="${L.jaw}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
  const both = (s: string) => `${s}<g transform="translate(${W} 0) scale(-1 1)">${s}</g>`;
  const head = `M${CX} 128C${CX + 70} 126 ${CX + 124} 158 ${CX + 126} 220C${CX + 126} 276 ${CX + 76} 336 ${CX} 342C${CX - 76} 336 ${CX - 126} 276 ${CX - 126} 220C${CX - 124} 158 ${CX - 70} 126 ${CX} 128z`;
  const face = `M${CX} 204C${CX + 12} 204 ${CX + 14} 220 ${CX + 14} 240L${CX + 22} 268L${CX + 78} 282C${CX + 76} 306 ${CX + 54} 326 ${CX + 38} 346Q${CX} 356 ${CX - 38} 346C${CX - 54} 326 ${CX - 76} 306 ${CX - 78} 282L${CX - 22} 268L${CX - 14} 240C${CX - 14} 220 ${CX - 12} 204 ${CX} 204z`;
  const id = `rp-${k}`;
  return `<svg class="hg-raider" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs><clipPath id="${id}-h"><path d="M-400 -400H${CX}V1000H-400z"/></clipPath><clipPath id="${id}-t"><path d="M${CX} 330C${CX + 66} 334 ${CX + 76} 392 ${CX + 66} 440C${CX + 56} 492 ${CX + 22} 530 ${CX} 556C${CX - 22} 530 ${CX - 56} 492 ${CX - 66} 440C${CX - 76} 392 ${CX - 66} 334 ${CX} 330z"/></clipPath></defs>
  ${both(`<g clip-path="url(#${id}-h)" fill="none" stroke="${on}" stroke-width="2.2">${rings}</g>`)}
  ${both(side)}
  <g clip-path="url(#${id}-t)"><path d="M100 320H300V570H100z" fill="${L.chest}"/>${bands}</g>
  <path d="M${CX} 330C${CX + 66} 334 ${CX + 76} 392 ${CX + 66} 440C${CX + 56} 492 ${CX + 22} 530 ${CX} 556C${CX - 22} 530 ${CX - 56} 492 ${CX - 66} 440C${CX - 76} 392 ${CX - 66} 334 ${CX} 330z" fill="none" stroke="${L.ground === INK ? SUN : INK}" stroke-width="4"/>
  <path d="${head}" fill="${L.crown}" stroke="${L.ground === INK ? INK : PAPER}" stroke-width="5"/>${nest(head, CX, 236, 7, 0.5, L.crown === INK ? ORANGE : INK, 1.5)}
  ${both(jaw)}
  <path d="${face}" fill="${L.face}" stroke="${INK}" stroke-width="4"/>${nest(face, CX, 296, 5, 0.25, INK, 1.4)}
  ${L.anchor ? `<path d="M${CX - 5} 262H${CX + 5}L${CX + 9} 300L${CX + 26} 314L${CX} 334L${CX - 26} 314L${CX - 9} 300z" fill="${INK}"/>` : ''}
  <g fill="${L.iris}" stroke="${INK}" stroke-width="2"><circle cx="${CX}" cy="150" r="6"/><circle cx="${CX - 14}" cy="166" r="6"/><circle cx="${CX + 14}" cy="166" r="6"/></g>
  ${both(eye)}</svg>`;
}
