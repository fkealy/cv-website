// A queen's card: what she looked like, what she's known for, her mother and
// daughters, and her reign as a story. It comes up from the family tree (tree.ts)
// and from the pictures on the wall (queens-wall.ts), the same from either.
import type { TreeDeps, TreeQueen } from './pages';
import { daysOf, medalOn, portraitOn } from './roll-paint';

/** whoever reigns or holds a record is up anyway, so for her it's whether it stays once she doesn't */
const hangSay = (q: TreeQueen, won: boolean) => (q.now || won ? (q.hung ? "It's up for good" : 'Keep it up for good') : q.hung ? 'Take picture down' : 'Hang her picture');
type Ways = {
  /** on to somebody else's */
  go: (id: string) => void;
  /** her picture's gone up or come down */
  hung: (id: string, up: boolean) => void;
  /** who was on it before, by where they are in the list, or -1 if it wasn't up */
  was: number;
  big: boolean;
};
/** fills the card in and brings it up. among: who Next and Back go through */
export function cardOn(el: HTMLElement, id: string, all: TreeQueen[], d: TreeDeps, o: Ways, among = all) {
  const of = (x: string) => all.find((q) => q.id === x), q = of(id)!, was = o.was < 0, big = o.big, $ = <T extends HTMLElement = HTMLElement>(s: string) => el.querySelector<T>(s)!;
  const { moments, bees } = d.story(id), mum = of(q.mum ?? ''), i = among.indexOf(q), won = d.records().filter((w) => w.id === id), girls = all.filter((x) => x.mum === id), n = daysOf(q), kin = (x: TreeQueen, say: string) => `<button type="button" class="tr-kin" data-kin="${x.id}"><canvas aria-hidden="true"></canvas><span><small>${say}</small>${x.n}</span></button>`;
  const bud = (gold = false) => `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M3 15c5-1 7-1 11-1" /><g style="fill:${gold ? '#eab43c' : q.flower.col}">${[0, 1, 2, 3, 4].map((k) => `<ellipse cx="17" cy="9.6" rx="3.4" ry="4.2" transform="rotate(${k * 72 + 8} 17 14)"/>`).join('')}</g><circle cx="17" cy="14" r="1.7"/></svg>`;
  const flower = `${q.flower.name[0].toUpperCase()}${q.flower.name.slice(1)}`, on1 = (x: TreeQueen | undefined, way: string) => (x ? `<button type="button" class="tr-on is-${way}" data-on="${x.id}" aria-label="${way === 'next' ? 'Next' : 'Back'}: Queen ${x.n}">${way === 'next' ? `<span>${x.n}</span>` : ''}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${way === 'next' ? 'M9 5l7 7-7 7' : 'M15 5l-7 7 7 7'}"/></svg>${way === 'next' ? '' : `<span>${x.n}</span>`}</button>` : '<span></span>');
  el.innerHTML = `<i class="tr-pin"></i><div class="tr-scroll" data-long data-scroll tabindex="0" aria-label="Queen ${q.n}">
    <div class="tr-who"><canvas data-study aria-hidden="true"></canvas><div><h3>Queen ${q.n}</h3><p class="tr-breed">${q.breed}${q.now ? ' <b>Reigns now</b>' : ''}</p></div></div>
    ${won.length ? won.map((w) => `<p class="tr-known">${w.name}: ${w.say}</p>`).join('') : `<p class="tr-known">${q.known}</p>`}${q.facts && !(q.now && q.facts === 'Reigning now.') ? `<p>${q.facts}</p>` : ''}
    <p class="tr-flower">${bud()}<span>${flower}${n > 1 && (q.days ?? 0) <= 40 ? `, 1 for each of her ${n} days` : ''}.</span></p>
    ${mum || girls.length ? `<div class="tr-kins">${mum ? kin(mum, 'Her mother') : ''}${girls.map((x) => kin(x, 'Her daughter')).join('')}</div>` : ''}
    ${moments.length || q.now ? `<ol class="tr-story">${moments.map((m) => `<li>${bud()}<b>Day ${m.day}</b> ${m.text}</li>`).join('')}${q.now ? `<li>${bud(true)}<b>Now</b> She reigns.</li>` : ''}</ol>` : ''}
    ${bees.length ? `<h4>Her bees, remembered</h4><ul class="tr-bees">${bees.map((x) => `<li><b>${x.n}</b> ${x.say}</li>`).join('')}</ul>` : ''}</div>
    <div class="tr-foot">${on1(among[i - 1], 'back')}<button type="button" class="tr-hang" data-hang>${hangSay(q, !!won.length)}</button>${on1(among[i + 1], 'next')}</div>`;
  el.hidden = false;
  const study = $<HTMLCanvasElement>('[data-study]');
  if (big) portraitOn(study, q, 400, 176, 236); else portraitOn(study, q, 132, 92, 100);
  el.querySelectorAll<HTMLElement>('[data-kin]').forEach((k) => { medalOn(k.querySelector('canvas')!, of(k.dataset.kin!)!, 2); k.addEventListener('click', () => o.go(k.dataset.kin!)); });
  el.querySelectorAll<HTMLElement>('[data-on]').forEach((k) => k.addEventListener('click', () => { const next = k.classList.contains('is-next'); o.go(k.dataset.on!); $(`.tr-on.is-${next ? 'next' : 'back'}`)?.focus({ preventScroll: true }); }));
  $('[data-hang]').addEventListener('click', () => { const up = !q.hung; q.hung = up; d.hang(id, up); $('[data-hang]').textContent = hangSay(q, !!won.length); o.hung(id, up); });
  if (!d.still && el.getBoundingClientRect().width) { const way = was ? 0 : Math.sign(i - o.was) || 1; el.animate(was ? [{ transform: big ? 'translateX(110%)' : 'translateY(105%)' }, { transform: 'none' }] : [{ transform: `translateX(${way * 26}px) rotate(${way * 0.8}deg)`, opacity: 0.3 }, { transform: 'none', opacity: 1 }], { duration: was ? 320 : 200, easing: 'cubic-bezier(.2,.7,.2,1)' }); }
  $('[data-scroll]').focus({ preventScroll: true });
}
