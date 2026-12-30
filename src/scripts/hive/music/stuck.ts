// An iPhone can leave a sound saying it's running with its clock stood still, and
// nothing's heard until it's been stopped and started. It only counts from a touch.
const LONG = 1000; // ms without moving before it's called stuck

export function createUnstick() {
  let was = -1, since = 0;
  return {
    /** every frame */
    look(ctx: AudioContext | null, now = performance.now()) {
      const t = ctx?.state === 'running' ? ctx.currentTime : -1;
      if (t < 0 || t !== was) { was = t; since = now; }
    },
    /** from a touch: stop it and start it, if it's stuck. `ok` is whether it's still wanted by then */
    free(ctx: AudioContext, ok: () => boolean, now = performance.now()) {
      if (ctx.state !== 'running' || was < 0 || ctx.currentTime !== was || now - since < LONG) return;
      since = now;
      void ctx.suspend().then(() => { if (ok()) return ctx.resume(); }).catch(() => {}); // if it won't, the next touch tries again
    },
  };
}
