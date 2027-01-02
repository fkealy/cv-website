// What a harvest gets you. Fill a jar and you pick 1 thing of 3, and more
// jars get you better things. The family keeps it for good, whatever happens
// to the hive. The jar's still yours: nothing's traded for it.
import type { Size } from './honey';

export type GiftKey = 'early' | 'dances' | 'comb' | 'stores' | 'door' | 'guards' | 'sight' | 'caucasica' | 'siciliana' | 'super';
export type Gift = { key: GiftKey; size: Exclude<Size, 0>; name: string; what: string };
export const GIFTS: readonly Gift[] = [
  { key: 'early', size: 1, name: 'Stronger wings', what: 'They can carry a tenth more, every run.' },
  { key: 'dances', size: 1, name: 'Keen scouts', what: 'A dance ready every morning, before you find a thing.' },
  { key: 'comb', size: 1, name: 'Spare comb', what: 'Every hive you start has 4 more bees. This one gets them tonight.' },
  { key: 'stores', size: 2, name: 'Thicker walls', what: 'Winter takes 12g a bee, not 16g.' },
  { key: 'door', size: 2, name: 'Narrow doors', what: 'Every hive comes with an entrance reducer fitted.' },
  { key: 'guards', size: 2, name: 'Old hands', what: 'Bees at the guard posts sting a quarter harder.' },
  { key: 'sight', size: 2, name: 'Sharper eyes', what: 'Bee sight in a fight lasts half as long again.' },
  { key: 'super', size: 3, name: 'A bigger hive', what: 'They can carry a quarter more, every run.' },
  { key: 'caucasica', size: 3, name: 'Caucasian bees', what: 'For starting a hive. Propolis at half price.' },
  { key: 'siciliana', size: 3, name: 'Sicilian black bees', what: 'For starting a hive. 1 extra bee every night.' },
];
/** up to 3 to pick from: the best this size of jar can get, and nothing the family has */
export const giftsFor = (size: Size, had: readonly string[]) => GIFTS.filter((g) => g.size <= size && !had.includes(g.key)).sort((a, b) => b.size - a.size).slice(0, 3);
