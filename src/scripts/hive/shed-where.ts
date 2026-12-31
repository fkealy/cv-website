// Where things are in the shed. Written by models/shed-sheet.ts: don't edit it, run that.
// It's all measured from your eye, which stays put in the middle of the room: every number is metres
// on a wall 2 m away, as [left, right, bottom, top], with 0, 0 straight ahead.

export type WallName = 'bench' | 'queens' | 'door' | 'shelves';
/** half is from the middle of the room to any wall, and eye how high up you're looking from */
export const ROOM = { half: 2, eye: 1.44, roof: 2.78 } as const;
/** how much there is of each wall's picture. They go on past the floor and the ceiling */
export const WALLS: Record<WallName, readonly [number, number, number, number]> = {
  bench: [-2.02, 2.02, -1.88, 1.88],
  queens: [-2.02, 2.02, -1.88, 1.88],
  door: [-2.02, 2.02, -3.2, 1.88],
  shelves: [-2.02, 2.02, -1.88, 1.88],
};
/** each thing that comes and goes: which wall, and where its picture goes on it */
export const PICS = {
  order: ['door', -2.02, -0.8065, -1.1442, -0.1385],
  catalogue: ['bench', -0.2642, 0.4665, -0.9358, -0.3589],
  sheet: ['bench', 0.8185, 2.0204, -0.9185, -0.0011],
  nuc: ['bench', -0.9835, -0.1008, -0.9588, -0.0569],
  nuc1: ['queens', -0.9162, -0.0681, -1.1877, -0.2492],
  nuc2: ['queens', -0.4046, 0.3742, -1.1877, -0.2473],
  nuc3: ['queens', 0.0512, 0.9338, -1.1858, -0.2492],
  tank: ['shelves', 0.755, 1.7838, -1.1531, -0.0608],
  smoker: ['shelves', -1.5046, -0.7719, -1.0761, -0.2685],
  suit: ['door', -0.0431, 1.1608, -0.7942, 0.8731],
  map: ['door', -0.8162, 0.1742, -0.7154, 0.5904],
  guide: ['bench', -1.1873, 0.1031, -0.9992, -0.1454],
  slate: ['bench', -1.7181, -0.6085, -0.8088, 0.0411],
  radio: ['bench', 0.8781, 1.8012, -0.8319, 0.1719],
  post1: ['bench', 0.0935, 0.9704, -0.8781, -0.1819],
  post2: ['bench', 0.0704, 0.9704, -0.8781, -0.1396],
} as const satisfies Record<string, readonly [WallName, number, number, number, number]>;
/** and where the thing itself is on that, without its shadow */
export const THINGS = {
  order: ['door', -1.8522, -1.0274, -0.9249, -0.3592],
  catalogue: ['bench', -0.0446, 0.2471, -0.7166, -0.578],
  sheet: ['bench', 1.0376, 1.9649, -0.6988, -0.2214],
  nuc: ['bench', -0.7634, -0.3205, -0.738, -0.2771],
  nuc1: ['queens', -0.6954, -0.2873, -0.9669, -0.4684],
  nuc2: ['queens', -0.1843, 0.1535, -0.9677, -0.4681],
  nuc3: ['queens', 0.2714, 0.7138, -0.9662, -0.4687],
  tank: ['shelves', 0.9748, 1.5633, -0.9324, -0.28],
  smoker: ['shelves', -1.2837, -0.9913, -0.8569, -0.4885],
  suit: ['door', 0.1773, 0.9412, -0.5751, 0.653],
  map: ['door', -0.5962, -0.0463, -0.4957, 0.3713],
  guide: ['bench', -0.9677, -0.1169, -0.7798, -0.3655],
  slate: ['bench', -1.498, -0.8285, -0.5883, -0.1782],
  radio: ['bench', 1.0989, 1.5809, -0.6116, -0.0479],
  post1: ['bench', 0.3144, 0.7499, -0.6575, -0.4017],
  post2: ['bench', 0.2908, 0.7499, -0.6575, -0.3587],
} as const satisfies Record<string, readonly [WallName, number, number, number, number]>;
