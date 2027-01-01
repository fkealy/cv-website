// The post: letters, and each season's poster from Finders Keepers (poster.ts), that turn up on the shed's window sill, opened on the bench.
// Which have come is worked out from what's happened (`postFor`), so only what's
// been opened is saved. Letters are only ever about things that are true: of the
// game, of bees, or of what this player's done.
import type { Page, PostDeps } from './pages';
import { posterFit, posterHTML, posterSay, SHEET } from './poster';

export type Letter = {
  key: string;
  /** on the envelope's label */
  from: string;
  /** how it's signed */
  sign: string;
  text: string[];
  /** somewhere to write back to */
  reply?: string;
  /** it's come, going by what's happened */
  when: (h: Happened) => boolean;
};
export type Happened = { jars: number; ruins: number };

export const LETTERS: Letter[] = [
  {
    key: 'maker', from: 'Whoever made this', sign: 'Freddie', reply: 'fkealy.dev@gmail.com', when: () => true,
    text: [
      'Hello,',
      "Thanks for minding the bees. I'm Freddie. I make websites and apps in Bristol, and I made this.",
      "It was meant to be a small thing tucked away on my own website. It didn't stay small.",
      "Most of what the bees do in here, real ones do. They dance to say where the flowers are. Some kinds cook a hornet by sitting on it. A summer worker gets about 6 weeks, so it's worth learning a name or two.",
      "Look out of the window for a bit if you like. It's a nice window.",
      "If something's broken, or you've had a good idea, write and tell me.",
    ],
  },
  {
    key: 'farmer', from: 'The farm, past the hedge', sign: 'The farmer', when: (h) => h.jars > 0,
    text: [
      'To the beekeeper,',
      'I hear you got your first harvest in. Good.',
      "The fields past the hedge are mine. Your bees are in them most mornings and I don't mind. Rape sets better with bees on it, so I'd say we're about square.",
      "I'll try to remember them when I'm spraying. I don't always.",
    ],
  },
  {
    key: 'neighbour', from: 'The cottage', sign: 'Next door', when: (h) => h.ruins > 0,
    text: [
      'I heard about the hive. I am sorry.',
      "They say the box is still standing, and that her flowers have come up round it. I'd leave it where it is. Somebody will want to live there, even if it's only a mouse.",
      "Some of them got out, didn't they. That's what they're good at.",
    ],
  },
];
/** what's come so far, the newest last */
export const postFor = (h: Happened) => LETTERS.filter((l) => l.when(h));

const flap = (open: boolean) => `<svg viewBox="0 0 300 200" aria-hidden="true"><rect class="is-paper" x="2" y="2" width="296" height="196" rx="4"/>${open ? '<path class="is-in" d="M4 4h292L150 112z"/>' : ''}<path class="is-fold" d="M4 196L128 96M296 196L172 96"/>${open ? '<path class="is-flap" d="M4 4L142-84q8-5 16 0L296 4z"/>' : '<path class="is-flap" d="M4 4q146 200 292 0z"/><g class="is-wax"><path d="M150 76c14-3 27 8 27 22s-9 27-26 26-28-10-27-26 11-20 26-22z"/><path class="is-bee" d="M150 86v26M143 92h14M142 99h16M144 106h12"/></g>'}</svg>`;

export function createPost(root: HTMLElement, d: PostDeps): Page {
  let on = '', from = '';
  /** a poster's as big as there's room for over its button */
  const fit = () => {
    const e = root.querySelector<HTMLElement>('.hg-letter .ps-sheet'), w = root.clientWidth, h = root.clientHeight, top = w > h ? 16 : 68, foot = 80;
    if (!e || !w) return;
    const z = posterFit(w - 24, h - top - foot); e.style.transform = `translate(${(w - SHEET.w * z) / 2}px, ${top + (h - top - foot - SHEET.h * z) / 2}px) scale(${z})`;
  };
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(fit).observe(root);
  const draw = () => {
    const all = d.letters(), l = all.find((x) => x.key === on);
    root.innerHTML = `<ul class="hg-post${l ? ' is-under' : ''}"${l ? ' inert' : ''}>${[...all].reverse().map((x, i) => `<li style="--turn:${[-2.5, 3, -1.5, 2][i % 4]}deg"><button type="button" data-letter="${x.key}" class="${x.fresh ? 'is-fresh' : 'is-read'}">${flap(!x.fresh)}<span>${x.fresh ? '' : 'Opened. '}From: <b>${x.from}</b></span></button></li>`).join('')}</ul>${l ? (l.poster ? `<div class="hg-letter is-poster"><article aria-label="${posterSay(l.poster)}">${posterHTML(l.poster)}</article><button type="button" class="ps-pin" data-pin>Pin it up</button></div>` : `<div class="hg-letter" data-long><article><div>${l.text.map((t) => `<p>${t}</p>`).join('')}<p class="is-sign">${l.sign}</p>${l.reply ? `<p class="is-reply"><a href="mailto:${l.reply}">Write back</a></p>` : ''}</div></article></div>`) : ''}`;
    root.querySelectorAll<HTMLElement>('[data-letter]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); read(b.dataset.letter!); }));
    if (l?.poster) { fit(); root.querySelector('[data-pin]')!.addEventListener('click', (e) => { e.stopPropagation(); on = ''; d.pin(l.poster!); }); }
    // a touch on the bench puts it down
    root.querySelector('.hg-letter')?.addEventListener('click', (e) => { e.stopPropagation(); if (!(e.target as Element).closest('article')) down(); });
    if (l) { const a = root.querySelector<HTMLElement>('article')!; a.tabIndex = -1; a.focus({ preventScroll: true }); }
    else root.querySelector<HTMLElement>(from ? `[data-letter="${from}"]` : '[data-letter]')?.focus({ preventScroll: true });
  };
  const read = (key: string) => { on = from = key; d.read(key); draw(); };
  const down = () => { if (!on) return false; on = ''; draw(); return true; };
  return { open: (at = '') => { on = from = ''; if (at) read(at); else draw(); }, back: down, key: () => false };
}
