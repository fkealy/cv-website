import { expect, test } from 'bun:test';
import { createUnstick } from '../src/scripts/hive/music/stuck';
import { createSong, foeOf, type Scene, seats } from '../src/scripts/hive/music/song';

test("today's flowers: each on what it likes if that's going, and nobody doubled till all 5 are taken", () => {
  expect(seats(['clover', 'foxgloves', 'lavender', 'clover'])).toEqual({ clover: 'viola', foxgloves: 'clarinet', lavender: 'box' });
  const s = seats(['clover', 'knapweed', 'dandelions', 'bramble', 'ivy']);
  expect(s.clover).toBe('viola'); expect(s.bramble).toBe('bass');
  expect(new Set(Object.values(s)).size).toBe(5);
  expect(Object.keys(seats(['clover', 'knapweed', 'dandelions', 'bramble', 'ivy', 'gorse', 'new one'])).length).toBe(7);
});
test('every raider has a sound, and a prize has none', () => {
  expect(['wasp', 'scout', 'hornet', 'euro', 'giant', 'prize'].map(foeOf)).toEqual(['wasp', 'hornet', 'hornet', 'hornet', 'giant', null]);
});
test('it has the day and leaves the rest to the score, and with no sound it does nothing', () => {
  const song = createSong(() => true), at = (k: Scene['at']): Scene => ({ at: k, paused: false, dt: 0.016, day: 'a/1', flowers: ['clover'], on: null, vx: 0, vz: 0, turn: 0, angle: 0, slide: 0, stinging: false, raiders: [], rest: 5, ready: false, settled: false, asleep: 0, built: [] });
  expect([at('morning'), at('midday'), at('afternoon'), at('evening'), at(null)].map((s) => song.frame(s))).toEqual([true, true, true, true, false]);
  song.heat(); song.wave([]); song.down('wasp', 1); song.inside();
  expect(song.toLand()).toBe(null);
});
test("a sound that says it's running with its clock stopped is stopped and started, once, from a touch", async () => {
  const did: string[] = [], c = { state: 'running', currentTime: 1, suspend: async () => { did.push('stop'); }, resume: async () => { did.push('start'); } }, ctx = c as unknown as AudioContext;
  const u = createUnstick(), yes = () => true, rest = () => new Promise((r) => setTimeout(r, 0));
  u.look(ctx, 0); c.currentTime = 2; u.look(ctx, 2000); u.free(ctx, yes, 2010); await rest();
  expect(did).toEqual([]); // it's going
  u.look(ctx, 2500); u.free(ctx, yes, 2500); await rest();
  expect(did).toEqual([]); // not for long enough to say
  u.look(ctx, 3500); u.free(ctx, yes, 3500); u.free(ctx, yes, 3510); await rest();
  expect(did).toEqual(['stop', 'start']);
  u.look(ctx, 9000); u.free(ctx, () => false, 9000); await rest();
  expect(did).toEqual(['stop', 'start', 'stop']); // turned off or hidden since
  c.state = 'suspended'; u.look(ctx, 20000); u.free(ctx, yes, 30000); await rest();
  expect(did.length).toBe(3); // resting's not stuck
});
