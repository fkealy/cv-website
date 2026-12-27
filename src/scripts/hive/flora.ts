// What a flower's page in the field guide says besides its facts: its Latin
// name, when it's out, what it's like to work and where in the world it's from.
// Every flower belongs to a chapter, so another part of the world can bring its own.
// Sources: names and ranges from Kew's checklist (see world.ts). Months from the
// Wildlife Trusts (knapweed, daisies, poppies, clover, foxgloves, gorse,
// willowherb, bramble, dandelion), Woodland Trust (ivy), First Nature (heather),
// RHS (lavender), Wikipedia (borage, apple) and BSBI (when dandelions peak).
export type Chapter = 'europe';
export type Flora = {
  chapter: Chapter;
  latin: string;
  months: string; // January to December: 0 not out, 1 out, 2 at its best
  when: string;
  tip: string; // how to work it in the game
  from: string; // the line under its map
};
export const FLORA: Record<string, Flora> = {
  lavender: { chapter: 'europe', latin: 'Lavandula angustifolia', months: '000001110000', when: 'June to August', tip: 'An even drink with no catches. A good one to start on.', from: "Native to France, Spain and Italy. English lavender isn't English at all." },
  knapweed: { chapter: 'europe', latin: 'Centaurea nigra', months: '000001111000', when: 'June to September', tip: 'Holds more than most and drinks at a normal pace. Worth flying a bit further for.', from: "At home in British meadows. In North America it's an invasive weed." },
  daisies: { chapter: 'europe', latin: 'Leucanthemum vulgare', months: '000001111000', when: 'June to September', tip: "The quickest drink there is, but there's less of it. Good when the morning's nearly over.", from: 'Native from Ireland to Siberia. In North America it got out of the gardens and proved hard to get back in.' },
  poppies: { chapter: 'europe', latin: 'Papaver rhoeas', months: '000001110000', when: 'June to August', tip: 'No honey in it. Come here when you want more bees tonight.', from: "Nobody's sure where it started, but it wasn't Britain. Somebody brought it." },
  clover: { chapter: 'europe', latin: 'Trifolium repens', months: '000011111100', when: 'May to October', tip: 'Nothing in the meadow holds more. Stay until it\'s dry.', from: 'Farmers took it round the world to feed their animals. It grows nearly everywhere now.' },
  foxgloves: { chapter: 'europe', latin: 'Digitalis purpurea', months: '000001111000', when: 'June to September', tip: 'Takes twice as long to drink as most. Go early, or leave it.', from: "From western Europe. It's gone wild from California to Chile and New Zealand." },
  heather: { chapter: 'europe', latin: 'Calluna vulgaris', months: '000000111000', when: 'July to September', tip: 'Holds the most of any flower and is slow to give it up. Go early and stay.', from: 'Planted in a New Zealand park from 1912 as cover for grouse. The grouse never took. The heather did.' },
  gorse: { chapter: 'europe', latin: 'Ulex europaeus', months: '222222111111', when: 'All year, mostly January to June', tip: 'More pollen than nectar. Good for bees, not much use for honey.', from: 'Taken to New Zealand to make hedges. It got out, and farmers there have been cursing it since.' },
  willowherb: { chapter: 'europe', latin: 'Chamaenerion angustifolium', months: '000001111000', when: 'June to September', tip: 'A little more nectar than most, with some pollen on top.', from: "Wild right round the top of the world. In Canada it's the flower of the Yukon." },
  apple: { chapter: 'europe', latin: 'Malus domestica', months: '000010000000', when: 'May', tip: "Gone before the morning's out, whether you drink it or not. Make it your first stop.", from: 'Eating apples come mostly from a wild apple in the mountains of Kazakhstan.' },
  dandelions: { chapter: 'europe', latin: 'Taraxacum officinale', months: '111221111111', when: 'All year, mostly April and May', tip: 'Nectar and pollen together, so one stop does both jobs.', from: "There isn't just one. Britain and Ireland have more than 120 kinds, so this map is all of them." },
  borage: { chapter: 'europe', latin: 'Borago officinalis', months: '000001111000', when: 'June to September', tip: "The only one that fills back up. Leave before it's empty, work something else, then come back.", from: 'From round the Mediterranean. People have taken it to a lot of other places for their gardens.' },
  rape: { chapter: 'europe', latin: 'Brassica napus', months: '000110000000', when: 'April and May', tip: "Nothing in the orchard holds more. Stay until it's dry.", from: 'A cross between a cabbage and a turnip. Nobody has found it truly wild, so it has no home to show.' },
  bramble: { chapter: 'europe', latin: 'Rubus fruticosus', months: '000011111000', when: 'May to September', tip: 'A good full drink, with a little pollen in it.', from: 'At home across Europe. People took it to New Zealand and South Africa, and it stayed.' },
  ivy: { chapter: 'europe', latin: 'Hedera helix', months: '000000001110', when: 'September to November', tip: "The fullest flower at the wood's edge. Go there first.", from: "European. In Oregon and Washington it's officially a weed, and shops can't sell it." },
};
// the game's own numbers for a flower, as bars you can compare: how much nectar
// and pollen a patch of it holds, and how fast it's drunk
export type Work = { nectar: number; sip: number; pollen: number; pb?: number };
export const barsOf = (s: Work) => {
  const nectar = s.nectar * (1 - s.pollen), pollen = s.nectar * (s.pollen + (s.pb ?? 0));
  const much = (v: number, most: number) => (v <= 0 ? 'None' : v < most * 0.4 ? 'A little' : v < most * 0.7 ? 'Some' : 'Lots');
  return [
    { name: 'Nectar', k: Math.min(1, nectar / 1.7), say: much(nectar, 1.7) },
    { name: 'Pollen', k: Math.min(1, pollen / 0.6), say: much(pollen, 0.6) },
    { name: 'Drinking', k: Math.min(1, s.sip / 1.6), say: s.sip < 0.8 ? 'Slow' : s.sip > 1.2 ? 'Quick' : 'Steady' },
  ];
};
