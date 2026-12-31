// The pictures the game starts with, and where things are on them. Written by models/start-sheet.ts: don't edit it, run that.

/** Each picture's width and height in metres (w, h), then the places on it from 0 to 1 across and down: [left, top, width, height],
 *  or [across, down] for a point. `horizon` is how far down eye level is, and `turn` is how many degrees clockwise the writing goes.
 *  front, door, step and door-in (and the wide ones) are all to the same scale, so a door fits its `doorway`. */
export const START = {
  /** the wall outside, with a hole where the door goes */
  front: { w: 2, h: 2.8, doorway: [0.2875, 0.1679, 0.425, 0.6964], lantern: [0.8425, 0.3179] },
  /** the same with more wall at the sides, only for a wide screen */
  'front-wide': { w: 5.2, h: 2.8, doorway: [0.4183, 0.1679, 0.1635, 0.6964], lantern: [0.6317, 0.3179] },
  /** the door from outside. Its hinges are on its left */
  door: { w: 0.85, h: 1.95, latch: [0.9106, 0.5385] },
  /** looking out from inside, with the box on the step. The meadow shows through the doorway */
  step: { w: 2, h: 2.8, doorway: [0.2875, 0.1679, 0.425, 0.6964], horizon: 0.2929, nuc: [0.4031, 0.6707, 0.2136, 0.1711], tag: [0.4293, 0.7782, 0.0374, 0.0268], turn: 24.9035 },
  /** the same with more wall at the sides, only for a wide screen */
  'step-wide': { w: 5.2, h: 2.8, doorway: [0.4183, 0.1679, 0.1635, 0.6964], horizon: 0.2929, nuc: [0.4627, 0.6708, 0.0822, 0.1712], tag: [0.4728, 0.7784, 0.0144, 0.0268], turn: 24.9126 },
  /** the door from inside. Its hinges are on its right */
  'door-in': { w: 0.85, h: 1.95, latch: [0.085, 0.5256] },
  /** the floor of step with no sun on it, for while the door's shut. Lay it on step at 'over', and fade it out as the door opens */
  'floor-shut': { w: 2, h: 0.4, over: [0, 0.8571, 1, 0.1429] },
  /** the box on the step, by itself */
  nuc: { w: 0.4432, h: 0.4951, tag: [0.1365, 0.6242, 0.1687, 0.1517], turn: 24.9041 },
  /** the mirror. Its glass is clear, but for the marks on it */
  mirror: { w: 0.62, h: 0.825, glass: [0.1694, 0.1879, 0.6452, 0.6545], wood: [0.0629, 0.1079, 0.8581, 0.8145] },
  /** you. The same shape as the glass */
  keeper: { w: 0.74, h: 0.999, face: [0.5, 0.2497] },
  /** the shed behind you. The same shape as the glass */
  'keeper-back': { w: 0.74, h: 0.999 },
  /** the card you write on */
  card: { w: 0.18, h: 0.14, paper: [0.0556, 0.0571, 0.8444, 0.8], write: [0.1222, 0.2, 0.7111, 0.5857] },
  /** the box open, from above */
  box: { w: 0.5888, h: 0.4239, lift: [0.1049, 0.2976, 0.7902, 0.0402], frame1: [0.0923, 0.4426, 0.8154, 0.0428], frame2: [0.0987, 0.3689, 0.8026, 0.0415], frame3: [0.1049, 0.2976, 0.7902, 0.0402], frame4: [0.1109, 0.2283, 0.7782, 0.039], frame5: [0.1167, 0.1612, 0.7666, 0.0378], inside: [0.0729, 0.1202, 0.8542, 0.3773] },
  /** its lid, from the same place. Lay it on box at 'over', and it's shut */
  lid: { w: 0.5864, h: 0.2332, over: [0.002, 0.0153, 0.996, 0.55] },
  /** 1 frame, face on */
  frame: { w: 0.4375, h: 0.232, comb: [0.1097, 0.0593, 0.7806, 0.8685], brood: [0.231, 0.2933, 0.5152, 0.5385], queen: [0.48, 0.5453] },
  /** the luggage tag */
  tag: { w: 0.137, h: 0.054, card: [0.2664, 0.037, 0.7153, 0.9259], write: [0.4343, 0.1482, 0.511, 0.7037], hole: [0.3577, 0.5] },
} as const;
