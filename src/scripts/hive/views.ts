// Where the player is. The game is one place seen from three heights: the
// apiary from up high, the meadow in the middle, and inside a hive, close up.
// On top of any of them there may be a sheet (the menu, the saves, a pause).
//
// This is the only thing that knows, and the only way to move. Everything
// else asks `views.at`, and the one `arrive` callback puts what's shown right.
export type Height = 'apiary' | 'meadow' | 'inside';
export type Sheet = 'menu' | 'setup' | 'saves' | 'pause' | 'book' | 'night' | 'over';
export type Spot = {
  height: Height;
  sheet?: Sheet;
  /** inside: whose hive, by colony id. Empty is the one you're playing */
  hive?: string;
};

export function createViews(arrive: (now: Spot, was: Spot) => void) {
  let at: Spot = { height: 'meadow' };
  let trail: Spot[] = []; // the way back, nearest last
  const move = (to: Spot) => { const was = at; at = to; arrive(to, was); return to; };
  return {
    get at() { return at; },
    /** where Back goes, if anywhere */
    get from(): Spot | undefined { return trail[trail.length - 1]; },
    /** the scene behind it all: a hive opened from the apiary still has the apiary round it */
    get behind(): 'apiary' | 'meadow' {
      const h = at.height === 'inside' ? trail[trail.length - 1]?.height : at.height;
      return h === 'apiary' ? 'apiary' : 'meadow';
    },
    /** somewhere new, with no way back */
    go(to: Spot) { trail = []; return move(to); },
    /** somewhere you'll come back from */
    open(to: Spot) { trail.push(at); return move(to); },
    /** the same step, somewhere else: Back still goes where it did */
    swap(to: Spot) { return move(to); },
    /** back a step, or stay put if there isn't one */
    back() { const to = trail.pop(); return to ? move(to) : at; },
  };
}
