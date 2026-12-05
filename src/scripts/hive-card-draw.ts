// Draws a Hold the hive cover in the browser, from hive-card.ts's SVG, so the
// server never has to. An SVG drawn as a picture can't fetch anything, so the
// fonts and pictures go inside it as data: URLs; it's then painted onto a
// canvas and saved as a JPEG. Everything fetched is kept for the next cover.
import { cardSvg, checkShared, type Assets, type Cover } from './hive-card';

const FONTS = 'https://fonts.googleapis.com/css2?family=Archivo:wght@500;600;700;800&family=Big+Shoulders+Display:wght@800&family=JetBrains+Mono:wght@400&display=block';
type Pic = Exclude<keyof Assets, 'css'>;
const FILES: Record<Pic, string> = {
  icon: '/hive-app/icon-512.png',
  grain: '/hive-app/grain.png',
  queenHero: '/hive-app/card/queen-hero.webp',
  queenCrest: '/hive-app/card/queen-crest.webp',
  keeperStand: '/hive-app/card/keeper-stand.webp',
  keeperFrame: '/hive-app/card/keeper-frame.webp',
};
// the painting each cover needs; the others aren't fetched until they're picked
const ART: Record<Cover, Pic> = { queen: 'queenHero', keeper: 'keeperStand', comb: 'keeperFrame', house: 'queenCrest' };

const kept = new Map<string, Promise<string>>();
const dataUrl = (url: string) => {
  if (!kept.has(url)) {
    const p = fetch(url)
      .then((r) => { if (!r.ok) throw new Error(url); return r.blob(); })
      .then((b) => new Promise<string>((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result as string); fr.onerror = rej; fr.readAsDataURL(b); }));
    p.catch(() => kept.delete(url)); // try again next time
    kept.set(url, p);
  }
  return kept.get(url)!;
};

// the three fonts, Latin only, with each file inside the CSS
let fontCss: Promise<string> | null = null;
const fonts = () => {
  fontCss ??= (async () => {
    const css = await (await fetch(FONTS)).text();
    const faces = [...css.matchAll(/\/\* latin \*\/\s*(@font-face\s*\{[^}]*\})/g)].map((m) => m[1]);
    if (!faces.length) throw new Error('fonts');
    return (await Promise.all(faces.map(async (f) => {
      const url = /url\(([^)]+)\)/.exec(f)?.[1];
      return url ? f.replace(url, await dataUrl(url)) : f;
    }))).join('\n');
  })().catch((e) => { fontCss = null; throw e; });
  return fontCss;
};

/** The cover as a JPEG, or null if the run doesn't check out or something can't be fetched */
export async function drawCover(id: string, details: unknown, cover: Cover): Promise<Blob | null> {
  const s = checkShared(details);
  if (!s) return null;
  try {
    const [css, icon, grain, art] = await Promise.all([fonts(), dataUrl(FILES.icon), dataUrl(FILES.grain), dataUrl(FILES[ART[cover]])]);
    const a: Assets = { css, icon, grain, queenHero: '', queenCrest: '', keeperStand: '', keeperFrame: '', [ART[cover]]: art };
    const url = URL.createObjectURL(new Blob([cardSvg(id, s, cover, a)], { type: 'image/svg+xml' }));
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = 1080;
      c.height = 1350;
      c.getContext('2d')!.drawImage(img, 0, 0, 1080, 1350);
      return await new Promise<Blob | null>((res) => c.toBlob(res, 'image/jpeg', 0.9));
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch {
    return null;
  }
}
