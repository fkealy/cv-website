// What a day usually makes, for the nectar count in the morning to fill up to.
// Nothing's forecast any more: honey isn't spent, so what there is is what there is.

/** what a day came to: which day, the honey it made, and how many bees that night */
export type Day = [day: number, honey: number, bees: number];
/** a day's honey before there's been one to go by */
export const USUAL = 60;

/** what a day usually makes, going by the last 3 */
export const usualOf = (days: readonly Day[], before = USUAL) => {
  const last = days.slice(-3);
  return last.length ? last.reduce((n, d) => n + d[1], 0) / last.length : before;
};
