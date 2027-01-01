// What a guard post can grow into. After level 3, and once there's been a
// harvest, each one can become 1 of these. It goes on stinging as it did.
export type Form = 'heat' | 'forage' | 'queen';
export const FORMS: Record<Form, { name: string; what: string; cost: number; reach: number }> = {
  heat: { name: 'Heat ballers', what: 'They pile on a whole clump at once and cook the lot', cost: 260, reach: 9.6 },
  forage: { name: 'Foragers', what: 'They fly out every morning too. The more they bring home, the faster they sting that afternoon', cost: 200, reach: 9.6 },
  queen: { name: "Queen's outpost", what: 'A spare queen moves in, and sends her own swarm out to meet them. 1 more bee every night', cost: 320, reach: 11.5 },
};
/** what 1 sting from a post does, by level. At level 1 a pair of them drops one of the first days' wasps in one go */
export const STING = [1.4, 1.8, 2.3];
/** how far a post reaches, by level */
export const reachOfPost = (lvl: number) => 6 + lvl * 1.2;
/** how much a post takes before it's torn down. A night puts back whatever it's lost, unless it came down */
export const holdsOf = (lvl: number, form?: Form) => (form ? 44 : [16, 24, 34][lvl - 1]);
/** who tears them down, and how much of one they get through in a second. Nobody else touches them */
export const BITE: Record<string, number> = { euro: 2.5, giant: 5 };
/** how much of a post's sting gets through to them. So the posts see to the crowd, and these are for the swarm, a heat ball or a queen's own */
export const SHRUG: Record<string, number> = { euro: 0.5, giant: 0.5 };
/** mending one that came down: half what its last level cost, and never more than this */
export const mendOf = (cost: number) => Math.min(60, Math.round(cost / 2));
export const FORM_KEYS = Object.keys(FORMS) as Form[];
/** seconds between one heat ball and the next, and how long one takes to cook */
export const BALL_EVERY = 4, BALL_COOK = 1.3;
/** how wide a heat ball is: everything in it goes. A giant only loses this much of itself */
export const BALL_R = 2.1, BALL_GIANT = 0.25;
/** a queen's own swarm: how far it goes, how fast, how long it's out and then home for, and what it does twice a second to whatever it's on */
export const SORTIE = { far: 15, v: 8.5, out: 6, home: 4, r: 2, dmg: 7 };
/** nectar a forager's post brings home for it to sting twice as fast */
export const FED = 24;
/** bee sight in a fight: seconds it lasts, how slow the raiders go, seconds to come back, and how much harder and further the posts go for whoever's picked out */
export const FOCUS = { t: 4.5, slow: 0.3, every: 24, hit: 2, reach: 1.7 };
/** nectar a forager's post drinks in a second, from a colony of ordinary size */
export const FORAGE_RATE = 0.55;
/** in the forecast: how much more a post like this stops than a level 3 one */
export const WORTH: Record<Form, number> = { heat: 1.6, forage: 1, queen: 2.1 };
/** a post's name: hers, if a queen lives in it */
export const postName = (form: Form, q?: string) => (form === 'queen' && q ? `Queen ${q}'s outpost` : FORMS[form].name);
