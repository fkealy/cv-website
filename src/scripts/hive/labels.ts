// Where the names go when hives stand close together. Each one wants to sit
// right over its hive. If another's already there it takes the nearest free
// space instead, and a line ties it back to its hive.
export type Label = { x: number; y: number; w: number; h: number }; // over its hive: the middle of its bottom edge
export type Box = { l: number; t: number; r: number; b: number };
export type Spot = { x: number; y: number };

const GAP = 5;
const boxOf = (s: Spot, m: { w: number; h: number }): Box => ({ l: s.x - m.w / 2, t: s.y - m.h, r: s.x + m.w / 2, b: s.y });
const hits = (a: Box, b: Box, gap = 0) => a.l < b.r + gap && b.l < a.r + gap && a.t < b.b + gap && b.t < a.b + gap;

// first come, first served, so send the ones that matter most first. hives are
// kept clear where they can be. last is where each went before: it stays there
// unless somewhere else is clearly nearer, so nothing hops about. blocked is
// what's on the screen already, such as a button
export function spread(labels: Label[], band: Box, hives: Box[] = [], last: (Spot | null)[] = [], blocked: Box[] = []): Spot[] {
  const taken: Box[] = [...blocked];
  return labels.map((m, i) => {
    const inX = (x: number) => Math.max(band.l + m.w / 2, Math.min(band.r - m.w / 2, x));
    const inY = (y: number) => Math.max(band.t + m.h, Math.min(band.b, y));
    const home = { x: inX(m.x), y: inY(m.y) };
    const xs = [home.x], ys = [home.y];
    for (const b of [...taken, ...hives]) {
      xs.push(inX(b.l - GAP - m.w / 2), inX(b.r + GAP + m.w / 2));
      ys.push(inY(b.t - GAP), inY(b.b + GAP + m.h));
    }
    let best = home, cost = Infinity;
    for (const x of xs) for (const y of ys) {
      const s = { x, y }, box = boxOf(s, m);
      let c = Math.hypot(x - m.x, (y - m.y) * (y > m.y ? 1.6 : 1)); // above its hive, sooner than below
      if (c >= cost) continue;
      if (taken.some((b) => hits(box, b, GAP - 1))) continue;
      hives.forEach((b, k) => { if (k !== i && hits(box, b)) c += 45; });
      const was = last[i];
      if (was && Math.hypot(x - m.x - was.x, y - m.y - was.y) < 14) c -= 12;
      if (c < cost) { best = s; cost = c; }
    }
    taken.push(boxOf(best, m));
    return best;
  });
}
