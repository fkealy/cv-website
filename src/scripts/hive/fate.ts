// What a day does to a hive the keeper isn't at. The apiary says it before the
// day is spent (`tagOf`, `sayOf`), and the day itself goes by the same sums
// (`awayDay` in the game), so what's on the label is what happens.

/** harm that overruns a hive, and the harm it shrugs off */
export const FULL = 20, SHRUG = 7;

export type Fate = {
  /** spare: overrun while it's weak, but there's a spare queen to take over */
  k: 'fine' | 'bees' | 'overrun' | 'spare' | 'falls';
  /** workers lost */
  lost: number;
  /** weakened by the end of it */
  weak: boolean;
  lvl: 0 | 1 | 2;
};
export function fateOf(harm: number, bees: number, weak: boolean, spares: number): Fate {
  const h = Math.round(harm);
  if (h >= FULL) {
    if (!weak) return { k: 'overrun', lost: Math.ceil(bees * 0.4), weak: true, lvl: 2 };
    return spares > 0 ? { k: 'spare', lost: Math.ceil(bees * 0.5), weak: false, lvl: 2 } : { k: 'falls', lost: bees, weak: false, lvl: 2 };
  }
  const lost = Math.min(bees, Math.round(h / 4));
  return { k: lost ? 'bees' : 'fine', lost, weak: weak && h >= SHRUG, lvl: h < SHRUG ? 0 : 1 };
}

const beesOf = (n: number) => `${n} ${n === 1 ? 'bee' : 'bees'}`;
/** on a hive's label */
export const tagOf = (f: Fate) => ({ fine: 'Fine', bees: `Loses ${beesOf(f.lost)}`, overrun: 'Overrun', spare: 'Loses its queen', falls: 'Falls' })[f.k] + ' without you';
/** after "Queen Maud's hive", for the ones you don't go to */
export const thenOf = (f: Fate) => ({ fine: 'is fine', bees: `loses ${beesOf(f.lost)}`, overrun: 'gets overrun', spare: 'loses its queen', falls: 'falls' })[f.k];
/** the whole of it, on her hive's sheet. was: weakened already */
export const sayOf = (f: Fate, was: boolean) => {
  if (f.k === 'falls') return 'Overrun again, and it falls.';
  if (f.k === 'spare') return 'Overrun again. The queen and half the bees are lost, and a spare takes over.';
  if (f.k === 'overrun') return `Overrun, and ${beesOf(f.lost)} lost. Once more and it falls.`;
  return `${f.k === 'fine' ? 'They hold.' : `They hold, and lose ${beesOf(f.lost)}.`}${was ? (f.weak ? ' Still weakened, though.' : ' Back to full strength, too.') : ''}`;
};
