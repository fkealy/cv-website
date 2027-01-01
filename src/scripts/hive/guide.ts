// The field guide: what you've come across so far. Each card is one real
// fact and what it means in the game, and you only get it by running into
// the thing itself. Kept between visits.
export type Entry = { key: string; kind: 'flower' | 'foe' | 'bee' | 'dusk'; name: string; fact: string; does?: string; col: string; more?: [string, string] };
export const GUIDE: Entry[] = [
  { key: 'lavender', kind: 'flower', name: 'Lavender', col: '#8a70d6', fact: 'Flowers for weeks through the summer, and bees work it from morning to evening.', more: ['', 'Lavender honey is a speciality of Provence, in the south of France.'] },
  { key: 'knapweed', kind: 'flower', name: 'Knapweed', col: '#b0479c', fact: 'One of the best nectar plants in a British meadow.', more: ['Also called hardheads, after its tough, knobbly flower heads.', 'It keeps going long after many meadow flowers are over.'] },
  { key: 'daisies', kind: 'flower', name: 'Ox-eye daisies', col: '#efeadb', fact: "Flat and open, so anything can land and drink. There isn't much in each one.", more: ['The yellow middle is hundreds of tiny flowers packed together.', 'Often one of the first wild flowers on a new road verge.'] },
  { key: 'poppies', kind: 'flower', name: 'Poppies', col: '#d63b26', fact: 'No nectar at all. Bees come for the pollen, which is what the young are fed on.', more: ['Their seeds can lie in the soil for decades and come up when it\'s dug.', 'Their pollen is dark, nearly black, so the bees come home with sooty legs.'] },
  { key: 'clover', kind: 'flower', name: 'White clover', col: '#eedde2', fact: 'Once the biggest source of honey in Britain. It grows low, in lawns and pasture.', more: ['It feeds the soil as well. Its roots take nitrogen from the air.', 'Honeybees go for white clover. Red clover\'s flowers are mostly too deep for them.'] },
  { key: 'foxgloves', kind: 'flower', name: 'Foxgloves', col: '#d8679c', fact: 'Built for bumblebees. A honeybee has to climb right in to reach the nectar.', more: ['Every part of it is poisonous. It\'s also where the heart drug digitalis comes from.', 'The spots inside each bell lead a bee in to the nectar.'] },
  { key: 'heather', kind: 'flower', name: 'Heather', col: '#b45ea8', fact: 'Heather honey is so thick it has to be pressed out of the comb rather than spun.', more: ['Beekeepers carry their hives up onto the moors in August just for it.', 'Ling, the commonest heather, turns whole hillsides purple in late summer.'] },
  { key: 'gorse', kind: 'flower', name: 'Gorse', col: '#f4c41c', fact: 'In flower almost all year. Most of what bees get from it is pollen.', more: ['Hence the old saying: when gorse is out of bloom, kissing\'s out of fashion.', 'On a warm day its flowers smell of coconut.'] },
  { key: 'willowherb', kind: 'flower', name: 'Rosebay willowherb', col: '#d35a9c', fact: "First to grow back after a fire, which is why it's also called fireweed.", more: ['It spread across London\'s bomb sites during the Second World War.', 'Each seed has a tuft of silky hairs and can drift a long way.'] },
  { key: 'apple', kind: 'flower', name: 'Apple blossom', col: '#eec9d4', fact: 'Out for a week or two, then gone. Bees have to be quick.', more: ['Most apple trees can\'t pollinate themselves. They need pollen from a different variety.', 'Some orchards bring hives in each spring just for the blossom.'] },
  { key: 'dandelions', kind: 'flower', name: 'Dandelions', col: '#f5c418', fact: 'Each head is 100 or more tiny flowers, and one of the first big feeds of spring.', more: ['A dandelion closes up at night and in dull weather.', 'Each seed rides its own tiny parachute, and can travel a long way.'] },
  { key: 'borage', kind: 'flower', name: 'Borage', col: '#5b7fe2', fact: 'Refills its nectar within a couple of minutes of being drunk.', more: ['Its flowers are edible and taste faintly of cucumber.', 'It\'s also called starflower, for the shape of its flowers.'] },
  { key: 'rape', kind: 'flower', name: 'Oilseed rape', col: '#f4d71f', fact: 'Its honey sets hard in the comb within days, so beekeepers take it off quickly.', more: ['The bright yellow fields of spring are nearly all oilseed rape, grown for cooking oil.', 'One field can keep a hive busy for weeks.'] },
  { key: 'bramble', kind: 'flower', name: 'Bramble', col: '#f3dde6', fact: 'Flowers for months and is the big summer feed in a hedgerow.', more: ['There are more than 300 kinds of bramble in Britain, and experts argue over plenty of them.', 'A well-visited flower makes a full, plump blackberry. A missed one makes a lumpy one.'] },
  { key: 'ivy', kind: 'flower', name: 'Ivy', col: '#c3cc62', fact: 'The last big feed of the year, in autumn. Ivy honey sets rock hard.', more: ['Ivy doesn\'t feed off the tree it climbs. It just uses it to reach the light.', 'Its berries ripen in winter, when birds have little else to eat.'] },
  { key: 'hornet', kind: 'foe', name: 'Asian hornet', col: '#d97f24', fact: 'Hangs about outside a hive and picks off bees as they fly in and out. It reached Britain in 2016.', does: 'Hunts the swarm, then the hive.' },
  { key: 'euro', kind: 'foe', name: 'European hornet', col: '#c99a3a', fact: "Britain's own hornet. Bigger than the Asian one and slower, and it only takes the odd bee.", does: 'Tough and slow. Tears down guard posts, then starts on the hive.' },
  { key: 'wasp', kind: 'foe', name: 'Common wasp', col: '#f2c21d', fact: 'Late in summer, wasps raid hives for honey. A narrow entrance is easier for the guards to hold.', does: 'Goes for the honey: each one that reaches the hive takes some. The entrance reducer keeps most out.' },
  { key: 'dance', kind: 'bee', name: 'Waggle dance', col: '#f5b942', fact: 'A forager dances to show the others where the flowers are. The straight run points the way, and the longer it lasts, the further it is.', does: "Find some flowers, then stop in the air. She'll dance the way to the best ones." },
  { key: 'heat', kind: 'bee', name: 'Heat ball', col: '#ff8a3c', fact: "Honeybees can cook a hornet. They ball up round it and shiver until it's about 46°C, which they can survive and it can't.", does: 'Clears everything near the swarm.' },
  { key: 'venom', kind: 'bee', name: 'Venom', col: '#f5b942', fact: "A worker's sting is barbed. In a mammal's skin the barbs catch, the sting tears out when she pulls away, and she dies. In another insect it slides back out, so she can sting again.", does: 'Runs low while the swarm stings, and fills again when it stops.' },
  { key: 'swarm', kind: 'bee', name: 'Swarming', col: '#f5b942', fact: 'When a hive gets crowded, the workers raise a new queen. Then the old queen leaves with about half the bees to find a new home.', does: "Look for a queen cell at night. The night after, keep the new queen, split the hive or go with the swarm." },
  { key: 'basket', kind: 'bee', name: 'Pollen basket', col: '#fff07a', fact: "The proper name is a corbicula. It's a smooth hollow on each back leg with stiff hairs round it. She combs the pollen off her fur, wets it with a little nectar and packs it in.", does: 'Every 3 pollen fills a basket, and raises another bee overnight.' },
  { key: 'queen', kind: 'bee', name: 'The queen', col: '#f5b942', fact: "A queen never forages. She stays in the hive and can lay up to 2,000 eggs a day in summer.", does: 'She waits at the hive while the swarm goes out.' },
  { key: 'nuc', kind: 'bee', name: 'Nuc', col: '#e0a24a', fact: 'A small box of bees with a spare queen, kept in case a hive loses its own.', does: 'If the hive falls, she takes over. Or split the hive, and she starts another.' },
  { key: 'varroa', kind: 'foe', name: 'Varroa mite', col: '#b5523a', fact: "A mite about the size of a pinhead. It rides on adult bees, breeds in the cells with the young, and spreads a virus that leaves bees with crumpled wings.", does: 'Shortens every bee\'s life. Treat for them at night, or swarm: a swarm leaves most of them behind.' },
  // who else is about of an evening (visitors.ts)
  { key: 'moth', kind: 'dusk', name: 'Elephant hawk-moth', col: '#e0688f', fact: "It feeds in the dark, hovering at each flower instead of landing. It can still see colour by starlight, when you'd see nothing but grey.", does: 'At the foxgloves, some evenings.' },
  { key: 'hedgehog', kind: 'dusk', name: 'Hedgehog', col: '#a98762', fact: 'A grown one has 5,000 to 7,000 spines, and can walk a mile or more in a night looking for food.', does: 'Out in the grass, some evenings.' },
  { key: 'owl', kind: 'dusk', name: 'Barn owl', col: '#e2bd80', fact: 'Its soft feathers make no noise, so it can hear a vole moving in the grass below. One ear is higher than the other, which tells it exactly where.', does: 'Over the meadow, some evenings.' },
  { key: 'snail', kind: 'dusk', name: 'Garden snail', col: '#c98f4e', fact: 'Its tongue is a ribbon with thousands of tiny teeth on it. Move one down the garden and it may well make its way back.', does: 'On a leaf, some evenings.' },
  { key: 'keeper', kind: 'dusk', name: 'The beekeeper', col: '#e9dfc9', fact: "There's an old custom called telling the bees. When there was a death in the family, somebody went out to the hives, knocked, and let them know.", does: 'On the step with a mug of tea, some evenings.' },
];
// a real photo of it, from Wikimedia Commons (credits in the guide)
// CREDITS:START
export const CREDITS: Record<string, { by: string; licence: string; url: string }> = {
  lavender: { by: "Andrey Butko", licence: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Lavandula_angustifolia_in_Sedovo_1.jpg" },
  knapweed: { by: "Robert Flogaus-Faust", licence: "CC BY 4.0", url: "https://commons.wikimedia.org/wiki/File:Centaurea_nigra_RF.jpg" },
  daisies: { by: "The Cosmonaut", licence: "CC BY-SA 2.5", url: "https://commons.wikimedia.org/wiki/File:Leucanthemum_vulgare.jpeg" },
  poppies: { by: "Robert Flogaus-Faust", licence: "CC BY 4.0", url: "https://commons.wikimedia.org/wiki/File:Papaver_rhoeas_RF.jpg" },
  clover: { by: "Hans Hillewaert", licence: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Trifolium_repens_(inflorescense)_Edit.jpg" },
  foxgloves: { by: "H. Zell", licence: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Digitalis_purpurea_-_Panoramic_trail_-_Northern_Black_Forest_01.jpg" },
  heather: { by: "Dietmar Rabich", licence: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Haltern_am_See,_Westruper_Heide,_Besenheide_--_2025_--_8735.jpg" },
  gorse: { by: "Fernando Losada Rodríguez", licence: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Ulex_europaeus.003_-_Zapateira.JPG" },
  willowherb: { by: "kallerna", licence: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Maitohorsma_(Epilobium_angustifolium).JPG" },
  apple: { by: "George Chernilevsky", licence: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Apple-tree_blossoms_2017_G3.jpg" },
  dandelions: { by: "Ivar Leidus", licence: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Bombus_ruderarius_-_Taraxacum_officinale_-_Keila.jpg" },
  borage: { by: "PROPOLI87", licence: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Borago_officinalis_-_Fior_di_Borraggine.jpg" },
  rape: { by: "Didier Descouens", licence: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:(MHNT)_Brassica_napus_-_Flower.jpg" },
  bramble: { by: "Evelyn Simak", licence: "CC BY-SA 2.0", url: "https://commons.wikimedia.org/wiki/File:Blackberry_(Rubus_fruticosus)_-_flowers_-_geograph.org.uk_-_5798992.jpg" },
  ivy: { by: "Krzysztof Ziarnek (Kenraiz)", licence: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Hedera_helix_kz16.jpg" },
  hornet: { by: "Vespa-Watch", licence: "CC0", url: "https://commons.wikimedia.org/wiki/File:Vespa_velutina_165382529.jpg" },
  euro: { by: "Aconcagua", licence: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:European_hornet_090621.jpg" },
  wasp: { by: "Magne Flåten", licence: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Vespula_vulgaris-m.jpg" },
  dance: { by: "J. Tautz and M. Kleinhenz, Beegroup Würzburg", licence: "CC BY 2.5", url: "https://commons.wikimedia.org/wiki/File:Waggle_dance_photo.png" },
  heat: { by: "Takahashi", licence: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Honeybee_thermal_defence01_cropped.jpg" },
  swarm: { by: "Bob Embleton", licence: "CC BY-SA 2.0", url: "https://commons.wikimedia.org/wiki/File:Swarm_of_Bees,_Watery_Lane_-_geograph.org.uk_-_442465.jpg" },
  nuc: { by: "CityBeeSavers", licence: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Nucleus_hives_CityBeeSavers.jpg" },
  varroa: { by: "Eric Erbe, Christopher Pooley: USDA, ARS, EMU", licence: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Varroa_destructor_on_honeybee_host.jpg" },
  queen: { by: "Scott Bauer, USDA Agricultural Research Service", licence: "Public domain", url: "https://commons.wikimedia.org/wiki/File:Apis_mellifera_scutellata_1355021.jpg" },
};
// CREDITS:END
export const STING_PIC = '<svg class="hg-photo" viewBox="0 0 40 40" aria-hidden="true"><path d="M8 20h18l8-0.6v1.2L26 20" fill="none" stroke="#f5b942" stroke-width="2.2" stroke-linecap="round"/><path d="M14 20l-2.4-2.2M18 20l-2.4-2.2M22 20l-2.4-2.2M14 20l-2.4 2.2M18 20l-2.4 2.2M22 20l-2.4 2.2" stroke="#f5b942" stroke-width="1.3" stroke-linecap="round"/></svg>';
// A honeybee's back leg for the top bar, with a basket that fills from the bottom (basketFill).
// The guide's picture of one is a render (models/basket.py)
const LOAD = 'cx="13.4" cy="8.6" rx="3.9" ry="5.6" transform="rotate(-35 13.4 8.6)"';
export const LEG_PIC = `<svg class="hg-leg" data-pol-leg viewBox="0 0 24 24" fill="none" aria-hidden="true"><clipPath id="hg-load"><rect data-pol-fill x="6" width="15" y="14.2" height="0"/></clipPath><g stroke="#c4935f" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12.5L8.2 3.6" stroke-width="2.7"/><path d="M8.6 3.4L10.2 3.2L17 12.2L13.6 14.8z" fill="#c4935f" stroke-width="1.6"/><path d="M15.8 14.6l1.3 3.7" stroke-width="2.9"/><path d="M17.6 19.6l1.6 1.7l2.6 0.5" stroke-width="1.3"/></g><ellipse ${LOAD} fill="#2a1b10" stroke="#e8c21d" stroke-width="1.1"/><ellipse ${LOAD} fill="#ffe94a" clip-path="url(#hg-load)"/></svg>`;
/** how full the basket is, 0 to 1 */
export const basketFill = (el: Element, k: number) => {
  const h = 11.2 * Math.min(1, k);
  el.setAttribute('height', h.toFixed(1));
  el.setAttribute('y', (14.2 - h).toFixed(1));
};
// the evening's visitors are pictures out of the game
export const photo = (g: Entry) => g.key === 'venom' ? STING_PIC : `<img class="hg-photo" src="/assets/hive/guide/${g.key}.webp" alt="${g.name}" width="240" height="240" loading="lazy" decoding="async">`;
export const glyph = (g: Entry | null) => {
  if (!g) return '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="14" fill="none" stroke="#6b6672" stroke-dasharray="2 3"/><text x="20" y="25" text-anchor="middle" fill="#8b8692" font-size="14">?</text></svg>';
  if (g.kind === 'flower') return `<svg viewBox="0 0 40 40" aria-hidden="true">${[0, 1, 2, 3, 4].map((i) => `<circle cx="${20 + Math.sin(i * 1.2566) * 8}" cy="${20 - Math.cos(i * 1.2566) * 8}" r="7" fill="${g.col}"/>`).join('')}<circle cx="20" cy="20" r="4.5" fill="#f5b942"/></svg>`;
  if (g.kind === 'foe') return `<svg viewBox="0 0 40 40" aria-hidden="true"><g transform="rotate(-30 20 20)"><ellipse cx="18" cy="20" rx="12" ry="6.5" fill="${g.col}"/><path d="M13 13.8v12.4M19 13.6v12.8" stroke="#160c06" stroke-width="2.6"/><circle cx="31" cy="20" r="4.5" fill="#160c06"/><circle cx="32.5" cy="18.8" r="1.4" fill="#ff3a1c"/></g></svg>`;
  return `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 6l12 7v14l-12 7-12-7V13z" fill="none" stroke="${g.col}" stroke-width="2.4"/><circle cx="20" cy="20" r="4.5" fill="${g.col}"/></svg>`;
};
