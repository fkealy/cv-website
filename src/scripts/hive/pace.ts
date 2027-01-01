// Keeping up. It watches how long frames take, and when they're slow it makes the
// picture cheaper, a step at a time: a bit less sharp first, which costs the most
// and shows the least, then thinner grass. A phone saving its battery holds
// everything to 30 a second whatever's drawn: if a step didn't help, they're all
// undone, and only frames slower than that count from then on.
//
// With ?fps on the address it also keeps a tally of how each part of the day ran,
// in the corner. Tap it for the whole list, to take a picture of.

/** how sharp (times what it starts at) and how much grass, from best to cheapest */
export const STEPS: [sharp: number, grass: number][] = [[1, 1], [0.82, 1], [0.82, 0.7], [0.66, 0.7], [0.66, 0.45], [0.55, 0.35]];
const SLOW = 0.022, SAVING = 0.036, SETTLE = 90, LOOK = 150; // seconds a frame, and frames

type Seen = { n: number; sum: number; long: number; work: number; times: number[] };

export function createPace(o: { set: (sharp: number, grass: number) => void; show?: HTMLElement }) {
  let at = 0, slow = 0, seen = 0, limit = SLOW, was = 0, saving = false;
  const go = (k: number) => { at = k; seen = 0; slow = 0; o.set(...STEPS[at]); };
  const days = new Map<string, Seen>();
  let open = false, told = 0;

  const row = (name: string, s: Seen) => {
    const t = [...s.times].sort((a, b) => a - b), mid = t[t.length >> 1] ?? 0, bad = t[Math.floor(t.length * 0.95)] ?? 0;
    return `${name.padEnd(8)}${String(Math.round(1 / (mid || 1))).padStart(3)} fps, low ${String(Math.round(1 / (bad || 1))).padStart(2)}, ${s.long} stutters, code ${(s.work / s.n).toFixed(0)}ms`;
  };
  if (o.show) {
    o.show.hidden = false;
    o.show.addEventListener('click', () => { open = !open; told = 0; });
  }

  return {
    get step() { return at; },
    /** dt: since the last frame. part: what's on the screen. work: how long our own code took over this one, in ms */
    frame(dt: number, part: string, work: number) {
      if (dt > 0.5) return; // back from another tab
      if (o.show) {
        const s = days.get(part) ?? { n: 0, sum: 0, long: 0, work: 0, times: [] };
        days.set(part, s);
        s.n++; s.sum += dt; s.work += work; if (dt > 0.05) s.long++;
        if (s.times.length < 6000) s.times.push(dt); else s.times[s.n % 6000] = dt;
        if ((told -= dt) <= 0) {
          told = 0.5;
          const how = `sharpness ${Math.round(STEPS[at][0] * 100)}%, grass ${Math.round(STEPS[at][1] * 100)}%${saving ? ', battery saver' : ''}`;
          o.show.textContent = open ? [...[...days].filter(([, x]) => x.n > 30).map(([k, x]) => row(k, x)), how].join('\n') : `${Math.round(1 / (slow || dt))} fps · ${Math.round(STEPS[at][0] * 100)}%`;
        }
      }
      if (dt > 0.09) return; // one hitch says nothing about what's being drawn
      if (++seen < SETTLE) return;
      slow = slow ? slow + (dt - slow) * 0.03 : dt;
      if (seen < SETTLE + LOOK || slow <= limit) return;
      // the last step made no difference: it isn't the drawing that's holding it up
      if (was && slow > was * 0.94 && slow < SAVING) { limit = SAVING; was = 0; saving = true; go(0); return; }
      if (at < STEPS.length - 1) { was = slow; go(at + 1); }
    },
  };
}
