// What the swarm can carry, as 10 cells of comb along the bottom of the
// morning. They fill as the drops fly in, nectar amber and pollen yellow, and
// once they're all full each gets its wax lid. A patch says what it's worth in
// the same cells, over its own flowers, and the ones it would fill light up
// down here as you come near. So it's told by looking, and never in words.
export const CELLS = 10;
/** how many cells this much is, out of all they've room for. Anything at all is at least 1 */
export const cellsOf = (n: number, room: number) => (n <= 0.05 ? 0 : Math.max(1, Math.min(CELLS, Math.round((n / Math.max(1, room)) * CELLS))));
/** a patch's own: how many are left and how many of those are pollen */
export const patchCells = (n: number, pollen: number) => Array.from({ length: n }, (_, i) => `<i class="hg-cell is-in${i >= n - Math.round(n * pollen) ? ' is-pol' : ''}"></i>`).join('');

export function createLoadComb(el: HTMLElement) {
  el.innerHTML = Array.from({ length: CELLS }, (_, i) => `<i class="hg-cell" style="--i:${i}"><s></s></i>`).join('');
  const cells = [...el.children] as HTMLElement[];
  const pol = new Array<number>(CELLS).fill(0); // how much of each is pollen
  const were = new Array<string>(CELLS).fill('');
  let shown = 0;
  return {
    /** k: how full, 0 to 1. mix: how much of what's just come in is pollen. more: how many cells the patch they're by is worth */
    draw(k: number, mix: number, more: number) {
      const a = shown * CELLS, b = k * CELLS;
      for (let i = 0; i < CELLS; i++) {
        const add = Math.min(b, i + 1) - Math.max(a, i);
        if (b <= i) pol[i] = 0; else if (add > 0) pol[i] += add * mix;
      }
      shown = k;
      cells.forEach((c, i) => {
        const f = Math.max(0, Math.min(1, b - i)), p = Math.min(1, pol[i]), next = f < 1 && i + 0.5 < b + more;
        const key = `${f.toFixed(2)} ${p.toFixed(1)} ${next}`;
        if (key === were[i]) return;
        if (f >= 1 && !were[i].startsWith('1.00')) { c.classList.remove('is-pop'); void c.offsetWidth; c.classList.add('is-pop'); }
        were[i] = key;
        c.style.setProperty('--f', `${Math.round(f * 100)}%`);
        c.style.setProperty('--p', `${Math.round(p * f * 100)}%`);
        c.classList.toggle('is-next', next);
      });
      el.classList.toggle('is-capped', k >= 1);
    },
  };
}
