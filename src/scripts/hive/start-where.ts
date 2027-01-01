// The pictures the game starts with, and where things are on them. Written by models/start-sheet.ts: don't edit it, run that.

/** Each picture's width and height in metres (w, h), then the places on it from 0 to 1 across and down: [left, top, width, height],
 *  or [across, down] for a point. `horizon` is how far down eye level is, and `turn` is how many degrees clockwise the writing goes.
 *  front, door, step and door-in (and the wide ones) are all to the same scale, so a door fits its `doorway`. */
export const START = {
  /** the wall outside, with a hole where the door goes */
  front: { w: 2, h: 2.8, doorway: [0.2875, 0.1679, 0.425, 0.6964], lantern: [0.8425, 0.3179] },
  /** the same with more wall at the sides, only for a wide screen */
  'front-wide': { w: 5.2, h: 2.8, doorway: [0.4183, 0.1679, 0.1635, 0.6964], lantern: [0.6317, 0.3179] },
  /** the top middle of front, closer to, for when your name goes on it. Lay it over the middle of front, or of front-wide */
  plank: { w: 1.48, h: 0.52 },
  /** the door from outside. Its hinges are on its left */
  door: { w: 0.85, h: 1.95, latch: [0.9106, 0.5385] },
  /** looking out from inside, with the parcels on the step. The meadow shows through the doorway */
  step: { w: 2, h: 2.8, doorway: [0.2875, 0.1679, 0.425, 0.6964], horizon: 0.2929, parcel: [0.3855, 0.6286, 0.2315, 0.1954], tag: [0.4272, 0.7348, 0.0897, 0.0415], turn: 3.8872 },
  /** the same with more wall at the sides, only for a wide screen */
  'step-wide': { w: 5.2, h: 2.8, doorway: [0.4183, 0.1679, 0.1635, 0.6964], horizon: 0.2929, parcel: [0.456, 0.6286, 0.089, 0.1955], tag: [0.472, 0.7349, 0.0345, 0.0415], turn: 3.8887 },
  /** the door from inside. Its hinges are on its right */
  'door-in': { w: 0.85, h: 1.95, latch: [0.085, 0.5256] },
  /** the floor of step with no sun on it, for while the door's shut. Lay it on step at 'over', and fade it out as the door opens */
  'floor-shut': { w: 2, h: 0.4, over: [0, 0.8571, 1, 0.1429] },
  /** the parcels on the step, by themselves */
  parcel: { w: 0.479, h: 0.5631, tag: [0.191, 0.5427, 0.3746, 0.2062], turn: 3.8885 },
  /** the note the last keeper left on the door, with nothing on it */
  card: { w: 0.18, h: 0.18, paper: [0.0556, 0.0444, 0.8444, 0.8444], write: [0.1278, 0.1611, 0.7, 0.6722] },
  /** the box open, from above */
  box: { w: 0.5888, h: 0.4239, lift: [0.1049, 0.2976, 0.7902, 0.0402], frame1: [0.0923, 0.4426, 0.8154, 0.0428], frame2: [0.0987, 0.3689, 0.8026, 0.0415], frame3: [0.1049, 0.2976, 0.7902, 0.0402], frame4: [0.1109, 0.2283, 0.7782, 0.039], frame5: [0.1167, 0.1612, 0.7666, 0.0378], inside: [0.0729, 0.1202, 0.8542, 0.3773] },
  /** its lid, from the same place. Lay it on box at 'over', and it's shut */
  lid: { w: 0.5864, h: 0.2332, over: [0.002, 0.0153, 0.996, 0.55] },
  /** 1 frame, face on */
  frame: { w: 0.4375, h: 0.232, comb: [0.1097, 0.0593, 0.7806, 0.8685], brood: [0.231, 0.2933, 0.5152, 0.5385], queen: [0.48, 0.5453] },
  /** the luggage tag */
  tag: { w: 0.137, h: 0.054, card: [0.2664, 0.037, 0.7153, 0.9259], write: [0.4343, 0.1482, 0.511, 0.7037], hole: [0.3577, 0.5] },
  /** the big parcel on the bench, with no string on it. This and the rest are all from 1 place: lay them over each other */
  carton: { w: 0.86, h: 0.86, tag: [0.2142, 0.6252, 0.2482, 0.1501], turn: 7.8941, knot: [0.5438, 0.6114] },
  /** the string round it, done up */
  twine: { w: 0.86, h: 0.86 },
  /** the same, with the bow coming out */
  'twine-undone': { w: 0.86, h: 0.86 },
  /** the same, with the knot gone */
  'twine-loose': { w: 0.86, h: 0.86 },
  /** a National, stood on the paper it came in */
  'hive-national': { w: 0.86, h: 0.86 },
  /** a WBC, the same */
  'hive-wbc': { w: 0.86, h: 0.86 },
  /** a skep, the same */
  'hive-skep': { w: 0.86, h: 0.86 },
} as const;
