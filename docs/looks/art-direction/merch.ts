// The mock-up of 1 piece of merch: a queen in the same staring style as the raid's poster, as a print and on a T-shirt.
// bun docs/looks/art-direction/merch.ts <out.html>, then take a picture of it
import { stare } from '../../../src/scripts/hive/raider-print';
const INK = '#141013', PAPER = '#efeae0', SUN = '#f7c21b', ORANGE = '#f0612a';
const look = { ground: INK, line: SUN, crown: SUN, face: PAPER, iris: PAPER, anchor: false, jaw: ORANGE, chest: SUN, tail: [SUN, INK, SUN, INK, SUN, INK, SUN], wing: PAPER };
// her crown, between the feelers, in place of the 3 small eyes on top
const crown = `<path d="M158 134L146 74L176 100L200 56L224 100L254 74L242 134Q200 120 158 134z" fill="${ORANGE}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M158 120Q200 106 242 120" fill="none" stroke="${INK}" stroke-width="3"/>`;
const queen = (id: string) => stare(look, id).replace('</svg>', `${crown}</svg>`);
const fonts = new URL('../../../public/fonts/', import.meta.url).href;
await Bun.write(process.argv[2], `<!doctype html><meta charset="utf8"><style>
@font-face{font-family:B;src:url(${fonts}big-shoulders-display-latin.woff2);font-weight:100 900}@font-face{font-family:A;src:url(${fonts}archivo-latin.woff2);font-weight:100 900}
*{box-sizing:border-box;margin:0}body{width:1080px;height:1350px;background:#dcd5c7;font-family:A;color:${INK};position:relative;overflow:hidden}
.print{position:absolute;left:60px;top:70px;width:560px;height:800px;background:${INK};box-shadow:0 14px 34px rgba(30,20,10,.35);transform:rotate(-1.2deg)}.print svg{width:100%;height:650px;display:block}
.foot{position:absolute;inset:auto 0 0;height:160px;padding:20px 26px;background:${PAPER}}.foot b{font:800 92px/.85 B;text-transform:uppercase;display:block}.foot p{display:flex;justify-content:space-between;font-size:21px;font-weight:600;margin-top:12px}
.tee{position:absolute;right:-20px;bottom:-30px;width:720px}
.tag{position:absolute;left:60px;bottom:70px;width:300px;padding:22px 24px;background:${PAPER};box-shadow:0 6px 16px rgba(30,20,10,.3);transform:rotate(1.5deg)}.tag b{font:800 54px/.9 B;text-transform:uppercase}.tag p{font-size:20px;line-height:1.35;margin-top:10px;font-weight:500}.ink{display:flex;margin-top:16px;width:120px;border:1.5px solid ${INK}}.ink i{flex:1;height:16px}
</style><div class="print">${queen('p')}<div class="foot"><b>“The queen”</b><p><span>Hold the hive</span><span>Print 1 of 4</span></p></div></div>
<svg class="tee" viewBox="0 0 720 720"><path d="M240 60C280 92 440 92 480 60L560 92L690 230L600 306L556 262V700H164V262L120 306L30 230L160 92z" fill="${INK}"/><path d="M240 60C280 92 440 92 480 60L470 54C430 78 290 78 250 54z" fill="#2b2529"/><path d="M164 262L176 200M556 262L544 200" stroke="#3a3338" stroke-width="3"/><svg x="215" y="130" width="290" height="406" viewBox="0 0 400 560">${queen('t')}</svg><text x="360" y="592" font-family="B" font-weight="800" font-size="50" fill="${PAPER}" text-anchor="middle">“THE QUEEN”</text><text x="360" y="618" font-family="A" font-weight="600" font-size="15" fill="${PAPER}" text-anchor="middle">Lays up to 2,000 eggs a day</text></svg>
<div class="tag"><b>T-shirt</b><p>Black cotton.<br>3 inks, on the back.<br>Made by fkealy, Bristol.</p><div class="ink"><i style="background:${SUN}"></i><i style="background:${ORANGE}"></i><i style="background:${INK}"></i><i style="background:${PAPER}"></i></div></div>`);
