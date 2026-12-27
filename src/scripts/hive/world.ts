// The world as a honeycomb, for the maps in the field guide. Each cell is the
// botanical region at its middle, so a flower's map is a list of regions and a
// new flower, from anywhere, only needs its line in RANGE.
// Ranges: World Checklist of Vascular Plants, Royal Botanic Gardens, Kew
// (CC BY 4.0), through GBIF. Regions: WGSRPD level 3. Three are by hand:
// dandelions are the whole genus, as Kew has it; oilseed rape has no wild home,
// so France is with the rest; doubtful records are left out.
export const COLS = 84, ROWS = 44;
// the regions, 3 letters each, and which one is in each cell (2 digits, base 36; .. is sea)
const CODES = 'ABTAFGAGEAGSAGWALAALGALTAMUANGARIARKASKASSAUTAZOBANBENBGMBKNBLRBLTBOLBORBOTBRCBRYBZCBZEBZLBZNBZSCABCAFCALCBDCHACHCCHICHMCHNCHQCHSCHTCHXCLCCLMCLNCLSCMNCOLCONCOSCPPCTACUBCZEDENECUEGYEHMETHFIJFINFRAFRGGABGEOGERGHAGNLGRBGRCGSTGUIGUYHAIHUNICEIDAILLINDIOWIREIRKIRNIRQITAIVOJAPJAWKAMKANKAZKENKGZKHAKORKRAKTYKURLABLAOLBRLBSLBYLSIMAGMANMDGMICMINMLIMLWMLYMNTMOLMONMORMOZMSIMSOMTNMXEMXNMXSMXTMYANAMNATNBRNCANCSNDANEBNEPNETNEVNFLNGANGRNICNORNSWNTANUNNWGNWJNWMNWTNZNNZSOFSOHIOKLOMAONTOREPAKPARPENPERPHIPOLPORPRMQLDQUEROMRUCRUERUNRUSRUWSASSAUSDASENSICSOASOMSPASRLSUDSULSUMSURSVASWETANTASTCSTEXTHATKMTUETUNTURTVATVLTZKUGAUKRURUUTAUZBVENVERVICVIEVRGWASWAUWHMWISWSAWSBWVAWYOYAKYEMYUGYUKZAIZAMZIM';
const CELLS = [
  '..................................41........4141..1y1y1y1y1y1y1y1y1y1y1y1y................57..57....................................2q..................................',
  '........................................................1y1y1y1y1y1y1y1y1y..................................60............2q2q2q2q2q2q..................................',
  '2z........................4545454141......41414141..........1y1y1y1y1y1y1y..................................60......60602q2q2q2q2q2q2q2q63636363..63636363..............',
  '......0c0c0c0c0c0c664545454141..41..41..4141....4141......1y1y1y1y1y1y....................3y581r4r4r4r....4r4r4r4r606060602q2q2q2q2q636363636363636363636363632z2z2z2z2z',
  '..2z..0c0c0c0c0c0c66664545454545414141414141....4141........1y1y1y........2626............5858..1r4r..4r4r4r4r4r6060606060602q2q2q2q2q63636363636363636363632z2z2z2z2z2z',
  '......0c0c0c0c0c0c6666454545454545454141......4n..41........1y1y......................3y58581r1r1r4r4r4r4r4r4r6060606060602q2q2q2q2q2c636363636363632o2z2z2z2z2j2j2j2z..',
  '........0c0c........0c0p0p0p00004u4u3030........4n4n..................................3y3y58..0l0l4t4r4r4r4q4q4q606060606060602q2q2q2q2c2c2c636363632o....2z..2j........',
  '........0c............0p0p0000004u4u30304c......4n4n4n..........................1z....1l58..0l0l4t4p4p4p4p4q4q606060606060602q2q2c2c2c0q0q1i63632o2o........2j2j........',
  '........................0p0p00004u4u30304c4c4c..4n4n2t2t2t......................2b1z..3s1w4j4j4j0k0k4p4p4p4q4q4q2l2l2l2l0707602q5i2c2c0q0q1i1308082o2o......2j..........',
  '........................0p0p0p004u4u304c4c4c4c4n4n4n................................0i1w1k1k4j5m5m5m4p4s4s2l2l2l2l2l2l2l2l075i3939390q1i1i1212082o2o....................',
  '..........................5v5v3737373p3333324c4n4n..3m....3u........................1s1s0e0e254o4o5m5m4s4s2l2l2l2l2l2l2l2l1818393939393939391213134l......2s............',
  '..........................4d2727624w4w335y324c4c5r................................1s1s..2f65654o......3o3o2l2l5p2l2l2l2l1818181839393939121213134l....2s................',
  '..........................0y3t5o5o1e3q3q2a28494g43..............................5151......2f..205f5h5h5h5b5b..5e5p5p5p2n18181818141212121214132p........................',
  '..........................0y3t5o1e1e2k3d3d2r615u......................0f......4k51......4y..20..5h5h5h5h2d..2d5e5e5k5k18181818151514121414....2p........................',
  '............................0y0a0a445c4a0b051v3n..................................3a06065g..........2w2w2e2d2d2d0101015x18171715151514141614..2p..2h....................',
  '............................3g0a445c5c5c3c051v................................3a3a0606062x..2x......4v2e2e2d2d2d01014e5x17171717111111111616............................',
  '..............................3g3g3f3f5c......................................3a060606062x2x2x2x1n1n4v4v4v..2d2d4e4e4e29293r17171o1111161616............................',
  '..............................3g3g3f3f......................................5z3e060606062x2x2x1n1n1n4v4v4v21..2d4e4e292929290d0d1111111616..............................',
  '..................................3h3f......1j..............................5z3e3e3406063w3w2x2x1n1n..4v4v4v4v4b....29292929290g3j115t1616..............................',
  '..................................3h3f..3i......24..........................3e3e3434063w3w1010535353..4v4v4v4b......292929....3j5d2u....................................',
  '......................................3h3i..................................4x3e3e34343w3w3w1010535353..6464..........2929......3j5d2u......4i..........................',
  '..........................................3x................................4x34340j3w3w3w10105353531p..64............29........3j0z0z......4i..........................',
  '............................................1g..1a5q5q........................222g1x0h3v3v1d105353531p1p..50............29..........5t..................................',
  '..............................................1a1a5q5q23......................2v2g1x3v3v1d0x0x53531p1p1p1p..............52..................4i..........................',
  '................................................1a1a5q5q561t..........................3v1d0x676767532m1p50......................5536......0n............................',
  '..............................................1a1a0u0u0u0u0u............................1u1f6767675l2m50..............................0n0n....38........................',
  '..............................................1m4h1a0u0u0u0u0u0s........................1u1f676767592m2m..........................55....0n..54..........................',
  '..............................................4h4h0u0u0u0u0u0s0s0s......................0w676767595959....................................54......4242..................',
  '..............................................4h4h0u0u0u0u0u0u0s0s0s......................096767675959................................2i2i....2y....4242................',
  '..............................................4h4h0u0u0r0r0r0u0s0s........................090967683559..................................................................',
  '................................................4h4h0m0m0r0r0r0s0s........................09096868683b....31....................................4040..4m................',
  '..................................................0m0m0m0r0r0t0t........................09090968693b3b..31..................................5w5w40404m4m..............1q',
  '....................................................0m0m0r0r0t0t0t........................3k3k0o6969....31..................................5w5w40404m4m4m..............',
  '..................................................1b044f4f0v0t0t..........................3k0o0o5j3b....31..............................5w5w5w5w40404m4m4m..............',
  '....................................................0404020v0v............................3k3k5j5j3b....................................5w5w5w5w40404m4m4m4m............',
  '..................................................0404020v0v..............................1h1h483l......................................5w5w5w5w4z4z3z3z3z..............',
  '..................................................1904025n0v................................1h1h1h........................................5w5w5w..4z4z3z3z3z............',
  '..................................................040202..........................................................................................4z5s3z3z..............',
  '..................................................03020202............................................................................................5s..............46',
  '................................................1c03..................................................................................................5a............46..',
  '..................................................0303............................................................................................................47....',
  '................................................1c03....................................................................................................................',
  '..................................................03....................................................................................................................',
  '................................................1c03....................................................................................................................',
];
// where it's native, then where people have taken it
const RANGE: Record<string, [string, string]> = {
  lavender: ['FRAITASPA', 'AUTBLTGERGRBIRELBSRUETUNVENVERWHM'],
  knapweed: ['AUTBGMDENFRAGERGRBIREITAMORNETNORPOLPORSPASWEYUG', 'ALGBRCCALCZEIDAILLIOWKTYMICMNTMSONBRNFLNWJOHIONTOREPENQUESOAVERVICVRGWASWISWVA'],
  daisies: ['ALTAMUAUTBGMBLRBLTBRYCTACZEDENFINFRAGERGRBGRCHUNIREIRKIRNITAKAZKGZKRANCSNETNORPOLPORROMRUCRUERUSRUWSICSPASWETCSTUETURTVATZKUKRUZBWSBYAKYUG', 'ABTARIARKASKAZOBOLBRCCALCLMCMNCOLCOSCPPCUBETHHAIICEIDAILLINDIOWKAMKANKORKURLABMICMINMNTMSOMXTNATNDANEPNEVNFLNSWNWMNZNNZSOHIOKLONTOREPAKPENPERPRMQUERUNSASSDASOASRLTASTVLURUUTAVENVICVRGWASWHMWISWVAWYO'],
  poppies: ['AFGALGAUTAZOBGMBLRBLTCZEEGYFRAGERGRCHUNIRNIRQITAKAZLBSLBYMORNCSNETPAKPOLPORROMRUCRUERUSRUWSAUSICSPATCSTKMTUETUNTURUKRWHMYUG', 'AGEAGSAGWALAALTASKASSBANBOLCALCLCCLSCOLCPPCUBDENECUEHMETHFINGRBHAIIDAILLINDIOWIREKORKTYMANMICMINMNTMSONBRNCANEPNORNSWNWJNWMOHIONTOREPENQUESASSOASWETASTEXURUUTAVERVICVIEVRGWASWAUWISWVA'],
  clover: ['AFGALGALTAUTAZOBGMBLRBLTBRYCZEDENEGYEHMETHFINFRAGERGRBGRCHUNICEINDIREIRKIRNIRQITAKAZKENKGZKRALBSMONMORNCSNEPNETNORPAKPOLPORROMRUCRUERUNRUSRUWSICSPASWETANTCSTKMTUETUNTURTVATZKUKRUZBWHMWSBYUGZIM', 'ABTAGEAGSAGWALAAMUARIARKASKBANBOLBRCBZSCALCHICLCCLMCLNCOLCOSCPPCTACUBECUFIJGEOGNLGSTHAIIDAILLIOWJAPJAWKAMKANKHAKORKTYKURLABMAGMANMICMINMNTMSIMSOMXSNATNBRNCANDANEBNEVNFLNICNSWNWGNWJNWMNWTNZNNZSOFSOHIOKLONTOREPENPERPRMQLDQUESASSDASRLTASTEXTVLURUUTAVENVERVICVRGWASWAUWISWVAWYOYAKYUK'],
  foxgloves: ['BGMCZEFRAGERGRBIREMORPORSPASWE', 'AGEAGSAGWARKAUTAZOBLRBLTBOLBRCBZLBZSCALCHCCHSCLCCLMCOLCOSCUBDENECUEHMHUNIDAKORKURMICMLWMNTMXEMXSMXTNBRNCANETNFLNWJNZNNZSOHIONTOREPENPERPOLQUERUCRUERUSRUWTASUKRURUUTAVENVERVIEWASWISWVAWYOZIM'],
  heather: ['AUTAZOBGMBLRBLTCZEDENFINFRAGERGRBHUNICEIREITAKAZKRAMORNETNORPOLPORROMRUCRUERUNRUSRUWSPASWETUETURUKRWSBYUG', 'BRCMICNBRNCANFLNWJNZNNZSORETASVERWISWVA'],
  gorse: ['ALGBGMFRAGERGRBIREITANETPORSPA', 'AGEAGSASSAUTAZOBANBZLBZSCALCLMCOSCPPCZEDENECUEHMHAIINDJAPJAWMDGNATNORNSWNZNNZSOREPOLQLDSOASRLSWETANTASTCSUKRURUVICWAUWHM'],
  willowherb: ['ABTAFGALTAMUARIARKASKASSAUTBANBGMBLRBLTBRCBRYCALCHCCHICHMCHNCHQCHSCHTCHXCOLCTACZEDENEHMFINFRAGERGNLGRBGRCHUNICEIDAILLIOWIREIRKIRNIRQITAJAPKAMKGZKHAKORKRAKURLABLBSMAGMANMICMINMNTMONMORMXEMYANBRNCANCSNDANEBNEPNETNEVNFLNORNUNNWJNWMNWTOHIONTOREPAKPENPOLPRMQUEROMRUCRUERUNRUSRUWSASSDASPASWETCSTUETURTVATZKUKRUTAUZBVERVRGWASWHMWISWSBWVAWYOYAKYUGYUK', ''],
  apple: ['AFGCHQCHXKAZKGZPAKTZKUZB', 'AGEAGSALAARKASKAZOBGMBLRBLTBRCCALCHICOLCZEDENECUEHMFINFRAGEOGERGRBGRCHUNILLIOWIREIRQITAKANKORKTYMANMICMINMNTMSIMSONBRNCANCSNDANEBNEPNETNEVNFLNORNSWNWJNWMOHIONTOREPENPOLQUEROMRUCRUERUSSPASWETASTKMUKRUTAVERVICVRGWHMWISWSBWVAWYOYUG'],
  dandelions: ['ABTAFGAGEAGSAGWALGALTAMUASKASSAUTAZOBGMBLRBLTBRCBRYBZSCALCHCCHICHMCHNCHQCHSCHTCHXCLCCLMCLSCOLCOSCTACZEDENEGYEHMFINFRAGERGNLGRBGRCHAIHUNICEIDAINDIREIRKIRNIRQITAJAPJAWKAMKAZKGZKHAKORKRAKURLABLBSLBYMAGMANMNTMONMORMXEMXSMXTMYANCSNEPNETNEVNFLNORNSWNUNNWMNWTNZNNZSONTOREPAKPERPOLPORPRMQUEROMRUCRUERUNRUSRUWSASSICSOASPASRLSVASWETASTCSTKMTUETUNTURTVATZKUKRUTAUZBVENVICWASWAUWHMWSBWYOYAKYUGYUK', 'ALAARIARKBOLBZEBZLCMNCPPCUBECUGEOILLIOWKANKTYMDGMICMINMLYMSIMSOMXNNAMNATNBRNCANDANEBNTANWJOFSOHIOKLPARPENPHIQLDSDATEXTVLURUVERVRGWISWVAZAIZIM'],
  borage: ['ALGFRAGRCITALBYMORPORSICSPATUNYUG', 'ABTAGEAGSAGWALTASKAUTAZOBGMBLRBLTBOLBRCBRYCALCHICLCCLMCUBCZEECUGERGRBHAIHUNILLIREIRKJAWKAMKAZKGZKURLBSMANMICMINMNTMXSNBRNCSNDANETNFLNWJNZNNZSOHIONTOREPENPERPOLPRMQUEROMRUCRUERUNRUSRUWSASTASTKMTUETURUKRURUUTAUZBVERVRGWASWISWSBWVA'],
  rape: ['', 'ABTAFGAGEAGWALAALGALTARIARKASKAZOBANBGMBLRBLTBOLBRCBRYCALCHCCHICHNCHSCLCCLMCLSCOLCOSCUBCZEECUETHFRAGEOGERGRBGRCHAIIDAILLIOWIREIRNIRQITAJAPKENKORKRAKTYLABLBYMANMICMLIMORMSIMSOMXNNBRNCANCSNFLNORNSWNWJNWMNWTNZNNZSOHIOKLONTOREPAKPENPORPRMQLDQUERUCRUERUNRUWSASSAUSICSOASPATASTCSTUNUKRUTAUZBVERVICVRGWASWHMWISWSBWVAYEM'],
  bramble: ['AUTBGMBLRBLTCZEDENFRAGERGRBHUNIREITANETNORPOLSWEUKRYUG', 'CPPJAWKORNATNZNNZSOFSQLDRUCTVL'],
  ivy: ['AUTBGMBLRBLTCZEDENFRAGERGRBGRCHUNIREITANCSNETNORPOLPORROMRUCRUSRUWSICSPASWETUETURUKRYUG', 'AGEAGWALAARIARKASKBRCCALGEOIDAILLKTYMICMORMSIMSOMXSMXTNCANSWNWJNWMNZNNZSOHIONTOREPENQLDSOATASUTAVICVRGWASWAUWISWVA'],
};
const split = (s: string) => new Set(s.match(/.{3}/g) ?? []);
const codes = CODES.match(/.{3}/g)!;
export type Reach = 'land' | 'native' | 'taken';
// every cell of land, and what the flower is to it
export const cellsOf = (key: string) => {
  const [native, taken] = (RANGE[key] ?? ['', '']).map(split);
  const out: { r: number; c: number; is: Reach }[] = [];
  CELLS.forEach((row, r) => {
    for (let c = 0; c < COLS; c++) {
      const at = row.slice(c * 2, c * 2 + 2);
      if (at === '..') continue;
      const z = codes[parseInt(at, 36)];
      out.push({ r, c, is: native.has(z) ? 'native' : taken.has(z) ? 'taken' : 'land' });
    }
  });
  return out;
};
export const mapSVG = (key: string, label: string) => {
  const w = 10, h = w * 0.866, s = w / Math.sqrt(3) - 0.5;
  const hex = Array.from({ length: 6 }, (_, i) => [Math.sin((i * Math.PI) / 3) * s, -Math.cos((i * Math.PI) / 3) * s]);
  const d: Record<Reach, string> = { land: '', native: '', taken: '' };
  for (const { r, c, is } of cellsOf(key)) {
    const x = w * (c + (r % 2 ? 1 : 0.5)), y = h * r + 6;
    d[is] += `M${hex.map(([a, b]) => `${(x + a).toFixed(1)} ${(y + b).toFixed(1)}`).join('L')}Z`;
  }
  return `<svg class="hg-atlas" viewBox="0 0 ${(COLS + 0.5) * w} ${Math.round((ROWS - 1) * h + 12)}" role="img" aria-label="${label}">${(['land', 'taken', 'native'] as const).map((k) => `<path class="is-${k}" d="${d[k]}"/>`).join('')}</svg>`;
};
