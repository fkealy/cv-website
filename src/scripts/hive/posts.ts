// What a guard post can grow into. After level 3, and once there's been a
// harvest, each one can become 1 of these. It goes on stinging as it did.
export type Form = 'heat' | 'forage' | 'queen';
export const FORMS: Record<Form, { name: string; what: string; cost: number; reach: number }> = {
  heat: { name: 'Heat ballers', what: 'Every few seconds they pile on the toughest one near and cook it', cost: 260, reach: 8.6 },
  forage: { name: 'Foragers', what: 'They fly out every morning too, and bring nectar home', cost: 200, reach: 8.6 },
  queen: { name: "Queen's outpost", what: 'A spare queen moves in. Twice the stings, further out, and 1 more bee every night', cost: 320, reach: 10.5 },
};
export const FORM_KEYS = Object.keys(FORMS) as Form[];
/** seconds between one heat ball and the next, and how long one takes to cook */
export const BALL_EVERY = 4.5, BALL_COOK = 1.3;
/** nectar a forager's post drinks in a second, from a colony of ordinary size */
export const FORAGE_RATE = 0.55;
/** in the forecast: how much more a post like this stops than a level 3 one */
export const WORTH: Record<Form, number> = { heat: 1.6, forage: 1, queen: 2.1 };
/** a post's name: hers, if a queen lives in it */
export const postName = (form: Form, q?: string) => (form === 'queen' && q ? `Queen ${q}'s outpost` : FORMS[form].name);
