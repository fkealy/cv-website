// The field guide's paintings (models/notebook/paint.js draws them, paint.ts saves them):
// 1 for everything in it, in ink and wash on nothing, so it's the paper that shows through.
// Anywhere the game shows something from the guide it's 1 of these, so what flies into the
// book, what you found today and the page itself are all the same picture.
const DIR = '/assets/hive/notebook/paint/', CELL = 104, ACROSS = 6;
/** the order they're in on all.webp, which paint.ts prints */
export const PAINTED = 'lavender knapweed daisies poppies clover foxgloves heather gorse willowherb apple dandelions borage rape bramble ivy hornet euro wasp varroa dance heat venom swarm basket queen nuc moth hedgehog owl snail keeper'.split(' ');

/** the whole thing, for a page or a card */
export const painting = (key: string, name = '') => `<img class="hg-paint" src="${DIR}${key}.webp" alt="${name}" width="480" height="480" decoding="async" draggable="false">`;
/** a small one on a scrap of paper. They're all in 1 picture, so a list of them costs nothing */
export const scrap = (key: string, name = '') => {
  const i = PAINTED.indexOf(key);
  return `<svg class="hg-photo" viewBox="0 0 ${CELL} ${CELL}" ${name ? `role="img" aria-label="${name}"` : 'aria-hidden="true"'}><image href="${DIR}all.webp" x="${-(i % ACROSS) * CELL}" y="${-Math.floor(i / ACROSS) * CELL}" width="${CELL * ACROSS}" height="${CELL * Math.ceil(PAINTED.length / ACROSS)}"/></svg>`;
};
/** the whole thing, coloured in as far as k: pencil at 0, and the lot at 1 */
export const coloured = (key: string, k: number, name = '') => k >= 1 ? `<span class="hg-pic">${painting(key, name)}</span>` : `<span class="hg-pic is-part" style="--k:${Math.round(k * 112)}%">${painting(key, name)}${painting(key)}</span>`;
