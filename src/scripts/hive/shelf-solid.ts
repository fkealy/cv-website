// The jar shelves as a real thing, standing on the bench in the real shed (room.ts): boards with a depth to them, a back
// you look in at, and the jars stood inside. Where everything goes is read off the far drawing of them (`far` in shelf.ts),
// so there's only 1 layout, and what's paper (notes, names) is still that drawing, hung on the front of this.
// The wood's cut out of the close-up's own picture, and the jars and bottles are the same pictures as up close.
import * as THREE from 'three';
import { paintJars } from './jars';

const DIR = '/assets/hive/shelf/';
/** 1em in case.webp, and how tall it is */
const PX = 60, TALL = 59.65, WIDE = 20.4;
/** in em, as in models/shelf.py: a jar's shelf, the edge of a board, the first shelf of the rack, the other 2, and their edges */
const OPEN = 6.8, LIP = 1.1, CARD = 5.9, TIER = 3.85, RAIL = 1.45, HEAD = 0.9;
/** where the sides are, in em from the left: outside and inside */
const L = 0.62, L2 = 1.16, R2 = 19.24, R = 19.78;

const pics = new Map<string, Promise<HTMLImageElement>>();
const pic = (n: string) => { if (!pics.has(n)) pics.set(n, (async () => { const i = new Image(); i.src = `${DIR}${n}.webp`; await i.decode(); return i; })()); return pics.get(n)!; };
const texture = (from: HTMLImageElement | HTMLCanvasElement) => { const t = new THREE.Texture(from); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; };
const paper = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };

/** a soft round patch, for shadows and for the light that comes through honey */
const blob = () => { const [c, x] = paper(64, 64), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, `rgba(255,255,255,${(Math.cos((i / 8) * Math.PI) + 1) / 2})`); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return texture(c); };
/** the shadow the whole case throws on the wall */
const shade = () => { const [c, x] = paper(128, 128); x.filter = 'blur(9px)'; x.fillRect(24, 24, 80, 80); return texture(c); };

type Pt = [x: number, y: number, z: number];
/** flat pieces of wood: 4 corners each (top left, top right, bottom right, bottom left), where they're cut from in the picture, and how lit the 4 are */
function wood(map: THREE.Texture) {
  const at: number[] = [], uv: number[] = [], lit: number[] = [], idx: number[] = [];
  return {
    cut: (c: [Pt, Pt, Pt, Pt], [x0, y0, x1, y1]: readonly [number, number, number, number], light: number | [number, number, number, number] = 1, turned = false) => {
      const n = at.length / 3, k = typeof light === 'number' ? [light, light, light, light] : light;
      c.forEach((p, i) => { at.push(...p); lit.push(k[i], k[i], k[i]); });
      const [u0, u1, v0, v1] = [x0 / WIDE, x1 / WIDE, 1 - y0 / TALL, 1 - y1 / TALL];
      uv.push(...(turned ? [u0, v1, u0, v0, u1, v0, u1, v1] : [u0, v0, u1, v0, u1, v1, u0, v1])); // turned, if the grain would run the wrong way
      idx.push(n, n + 2, n + 1, n, n + 3, n + 2);
    },
    mesh: () => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(lit, 3)); g.setIndex(idx);
      return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, vertexColors: true, side: THREE.DoubleSide }));
    },
  };
}

/** an empty jar with its luggage label on, and the words, which up close are real ones */
async function labelled(jar: HTMLElement) {
  const tag = jar.querySelector('.sh-luggage'), [c, x] = paper(280, 294);
  if (!tag) { x.drawImage(await pic('glass'), 0, 0, 280, 294); return c; }
  x.drawImage(await pic(jar.closest('.is-ripe') ? 'ripe' : 'tag'), 0, 0, 280, 294);
  const em = 280 / 5.66, b = tag.querySelector('b')!, name = b.textContent ?? '', say = (tag.querySelector('.sh-t')?.textContent ?? '').trim().split(/\s+/);
  const fam = (e: Element) => getComputedStyle(e).fontFamily, fit = 4.76 * em;
  x.fillStyle = '#2a211a'; x.textAlign = 'center';
  let size = 1.25 * em; x.font = `800 ${size}px ${fam(b)}`; size *= Math.min(1, fit / x.measureText(name).width); x.font = `800 ${size}px ${fam(b)}`;
  x.fillText(name, 140, 3.92 * em);
  x.font = `400 ${0.78 * em}px ${fam(tag)}`;
  const lines = ['']; for (const w of say) { const l = lines[lines.length - 1], next = l ? `${l} ${w}` : w; if (l && x.measureText(next).width > fit) lines.push(w); else lines[lines.length - 1] = next; }
  lines.forEach((l, i) => x.fillText(l, 140, (3.92 + 0.86 * (i + 1)) * em));
  return c;
}
/** a jar with honey in. The empty part of it is a dark room in its picture, so the wood behind goes in there instead */
async function filled(jar: HTMLElement, wall: HTMLImageElement) {
  const from = jar.querySelector<HTMLCanvasElement>('.hg-jarpic')!, [c, x] = paper(from.width, from.height);
  x.drawImage(from, 0, 0);
  if (jar.closest('.is-clear')) {
    x.globalCompositeOperation = 'source-atop'; x.drawImage(wall, 4 * PX, 3 * PX, 6 * PX, 5 * PX, 0, 0, c.width, c.height);
    x.globalCompositeOperation = 'lighten'; x.drawImage(from, 0, 0);
    x.globalCompositeOperation = 'destination-in'; x.drawImage(from, 0, 0);
  }
  if (jar.querySelector('.sh-seal')) { const s = (1.75 / 5.66) * c.width; x.globalCompositeOperation = 'source-over'; x.drawImage(await pic('seal'), c.width - s - (0.38 / 5.66) * c.width, c.height - s - (0.35 / 5.66) * c.width, s, s); }
  return c;
}

/** `box` is the far drawing. `em` is 1em in metres on the front of the shelves, `x` and `y` their top left corner there
 *  (x across the wall, y up), `deep` how far that is out from the wall, and `floor` the top of the bench.
 *  It comes back hung on a wall that's at z = 0 and faces +z */
export async function solidShelf(box: HTMLElement, { em, x: X, y: Y, deep, floor, dusty }: { em: number; x: number; y: number; deep: number; floor: number; dusty: boolean }) {
  const stage = box.querySelector<HTMLElement>('.sh-stage'), g = new THREE.Group();
  if (!stage) return g;
  await paintJars(box, true);
  const [wall, vials] = await Promise.all([pic('case'), pic('vials')]);
  const px = stage.offsetWidth / WIDE, T = texture(wall), W = wood(T), soft = blob();
  /** where a thing on the drawing is, in em from the top left */
  const where = (e: HTMLElement) => { let x = 0, y = 0; for (let n: HTMLElement | null = e; n && n !== stage; n = n.offsetParent as HTMLElement | null) { x += n.offsetLeft; y += n.offsetTop; } return { x: x / px, y: y / px, w: e.offsetWidth / px, h: e.offsetHeight / px }; };
  const at = (x: number, y: number, z: number): Pt => [X + x * em, Y - y * em, z];
  const back = 0.034, /* clear of the shed's own boards */ front = deep, lip = deep + 0.006;

  // ---- the joinery ----
  const face = (x0: number, y0: number, x1: number, y1: number, z: number, cut: readonly [number, number, number, number], light = 1) => W.cut([at(x0, y0, z), at(x1, y0, z), at(x1, y1, z), at(x0, y1, z)], cut, light);
  const flat = (y: number, x0: number, x1: number, z0: number, z1: number, cut: readonly [number, number, number, number], light: [number, number, number, number]) => W.cut([at(x0, y, z0), at(x1, y, z0), at(x1, y, z1), at(x0, y, z1)], cut, light);
  const upright = (x: number, y0: number, y1: number, z0: number, z1: number, cut: readonly [number, number, number, number], light: [number, number, number, number]) => W.cut([at(x, y0, z0), at(x, y0, z1), at(x, y1, z1), at(x, y1, z0)], cut, light);
  /** each shelf: where it starts and its floor is, the height of the board under it, and where that is in the picture */
  const shelves: { top: number; foot: number; edge: number; pic: number; tall: number }[] = [];
  const crown = where(stage.querySelector<HTMLElement>('.sh-crown')!);
  stage.querySelectorAll<HTMLElement>('.sh-row, .sh-rack').forEach((e) => {
    const { y } = where(e);
    if (e.classList.contains('sh-row')) { const p = Number(e.style.getPropertyValue('--pic')) || 0; shelves.push({ top: y, foot: y + OPEN, edge: LIP, pic: (p < 3 ? HEAD : 18.85) + p * 7.9, tall: OPEN }); return; }
    let t = 0;
    for (const tall of [CARD, TIER, TIER]) { shelves.push({ top: y + t, foot: y + t + tall, edge: RAIL, pic: 24.6 + t, tall }); t += tall + RAIL; }
  });
  const end = (Y - floor) / em; // where the bench is
  // it stands on the bench, so a shelf there's no room for is only there up close, and what's left over is the board along the bottom
  while (shelves.length > 1 && shelves[shelves.length - 1].foot + RAIL > end) shelves.pop();
  const low = shelves[shelves.length - 1].foot + 0.4;
  stage.querySelectorAll<HTMLElement>('.sh-jar, .sh-vial, .sh-edge, .sh-stuck').forEach((e) => { const r = where(e); e.classList.toggle('is-low', r.y + (e.matches('.sh-jar, .sh-vial') ? r.h : 0) > low + (e.matches('.sh-jar, .sh-vial') ? 0.6 : 0.9)); });
  for (const s of shelves) {
    const { top, foot, edge, tall } = s, p = s.pic, seen = tall - 0.55;
    face(L2, top, R2, foot, back, [1.8, p + 0.05, 18.6, p + seen]);
    flat(foot, L2, R2, back, front, [3, p + tall - 0.42, 17.5, p + tall - 0.06], [0.42, 0.62, 1.15, 0.85]);
    flat(top, L2, R2, back, front, [3, p + tall - 0.42, 17.5, p + tall - 0.06], [0.1, 0.1, 0.34, 0.34]); // the board over it, from under
    upright(L2, top, foot, back, front, [7.1, p + 0.3, 9.7, p + seen], [0.35, 0.5, 0.8, 0.5]);
    upright(R2, top, foot, back, front, [12.5, p + 0.3, 15, p + seen], [0.8, 1.2, 2.1, 1.2]);
    for (const [a, b] of [[L, L2], [R2, R]] as const) face(a, top, b, foot, front, [a + 0.02, p + 0.15, b - 0.04, p + tall - 0.1]);
    face(L, foot, R, foot + edge, lip, [0.66, p + tall + 0.04, 19.74, p + tall + edge - 0.06]);
    flat(foot, L, R, front, lip, [3, p + tall + 0.05, 17, p + tall + 0.2], [1.25, 1.25, 1.25, 1.25]); flat(foot + edge, L, R, front, lip, [3, p + tall + 0.8, 17, p + tall + 1], [0.3, 0.3, 0.3, 0.3]);
  }
  const last = shelves[shelves.length - 1], bottom = last.foot + last.edge;
  // the planks along the bottom, down to the bench: each is the edge of another board in the picture
  const gap = end - bottom, planks = Math.max(1, Math.round(gap / 1.3)), deepest = gap / planks, EDGES = [7.7, 15.6, 23.5, 30.5, 35.8, 41.1];
  for (let i = 0; i < planks && gap > 0; i++) { const y = bottom + i * deepest, e = EDGES[(i * 2 + 1) % 6]; face(L, y, R, y + 0.07, front, [3, 2, 17, 2.1], 0.15); face(L, y + 0.07, R, y + deepest + (i === planks - 1 ? 0.5 : 0), front, [2, e + 0.1, 18.4, e + 1], 0.78 - (i % 2) * 0.07); }
  const head = lip + 0.012;
  face(0.24, crown.y, 20.14, crown.y + HEAD, head, [0.3, 0.05, 20.05, 0.84]);
  flat(crown.y, 0.24, 20.14, 0, head, [3, 0.1, 17, 0.6], [0.8, 0.9, 1.2, 1.1]); flat(crown.y + HEAD, 0.24, 20.14, 0, head, [3, 0.1, 17, 0.6], [0.15, 0.15, 0.3, 0.3]);
  for (const [x, l] of [[0.24, 0.75], [20.14, 0.5]]) upright(x, crown.y, crown.y + HEAD, 0, head, [3, 0.1, 8, 0.84], [l, l, l, l]);
  for (const [x, l] of [[L, 0.8], [R, 0.45]]) upright(x, crown.y + HEAD, end + 0.5, 0, front, [7.1, 1.2 + 0.9, 11, 6.5], [l, l * 1.25, l * 1.1, l * 0.7]);
  const joinery = W.mesh();
  if (dusty) joinery.material.color.set('#c3c6c8'); // under years of it, which takes the warmth out
  g.add(joinery);

  // ---- what stands in it ----
  const sheet = new THREE.PlaneGeometry(1, 1);
  const put = (o: { map?: THREE.Texture; color?: string; opacity?: number; glow?: boolean }, [x, y, z]: Pt, w: number, h: number, order: number, lying = false, geo: THREE.BufferGeometry = sheet) => {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: o.map, color: o.color ?? '#fff', opacity: o.opacity ?? 1, transparent: true, depthWrite: false, blending: o.glow ? THREE.AdditiveBlending : THREE.NormalBlending }));
    m.position.set(x, y, z); m.scale.set(w, h, 1); if (lying) m.rotation.x = -Math.PI / 2; m.renderOrder = order; g.add(m);
  };
  const tall = (end - crown.y) * em, across = (R - L) * em;
  put({ map: shade(), opacity: 0.75 }, [X + ((L + R) / 2) * em + 0.05, floor + tall / 2 - 0.03, 0.006], across * 1.6 * 1.08, tall * 1.6, 1);
  /** 1 thing stood on a shelf: its shadow on the board and up the back, the light through the honey, and then itself. `w` is how wide it really is */
  const stand = (map: THREE.Texture, r: { x: number; w: number; h: number }, foot: number, z: number, wide: number, col: string | null, under: number, geo?: THREE.BufferGeometry) => {
    const [x, y] = at(r.x + r.w / 2, foot, 0), w = wide * em;
    put({ map: soft, color: '#050200', opacity: 0.85 }, [x + w * 0.1, y + 0.0015, z - w * 0.06], w * 1.45, w * 0.95, 2, true);
    put({ map: soft, color: '#050200', opacity: 0.6 }, [x + w * 0.22, y + r.h * em * 0.42, back + 0.002], w * 1.5, r.h * em * 1.15, 2);
    if (col) { put({ map: soft, color: col, opacity: 0.55, glow: true }, [x + w * 0.25, y + 0.002, z + w * 0.12], w * 1.1, w * 0.55, 3, true); put({ map: soft, color: col, opacity: 0.16, glow: true }, [x + w * 0.1, y + r.h * em * 0.45, back + 0.003], w * 1.9, r.h * em * 1.2, 3); }
    put({ map }, [x, y + (r.h / 2 - r.h * under) * em - 0.001, z], r.w * em, r.h * em, 4, false, geo);
  };
  const floorOf = (y: number) => shelves.reduce((a, s) => (Math.abs(s.foot - y) < Math.abs(a - y) ? s.foot : a), shelves[0].foot);
  await Promise.all(Array.from(stage.querySelectorAll<HTMLElement>('.sh-jar:not(.is-low)')).map(async (jar) => {
    const made = !!jar.querySelector('.hg-jarpic'), r = where(jar), w = r.w - 0.24, foot = floorOf(r.y + r.h), full = made && !jar.closest('.is-bare');
    const nudge = parseFloat(jar.style.getPropertyValue('--dx')) || 0, nearer = parseFloat(jar.style.getPropertyValue('--dy')) || 0;
    const map = texture(made ? await filled(jar, wall) : await labelled(jar));
    stand(map, { x: r.x + 0.12 + nudge, w, h: (w * 294) / 280 }, foot, made ? deep * 0.84 - nearer * em * 2 : lip + 0.002 /* its label hangs over the edge, or the board would hide the last line */, w * 0.72, full ? jar.style.getPropertyValue('--c') : null, 0.012);
  }));
  const V = texture(vials);
  stage.querySelectorAll<HTMLElement>('.sh-vial:not(.is-low)').forEach((v, i) => {
    const r = where(v), [cx, cy] = ['--x', '--y'].map((k) => Number(v.style.getPropertyValue(k)) || 0), geo = new THREE.PlaneGeometry(1, 1), q = geo.attributes.uv;
    for (let n = 0; n < 4; n++) q.setXY(n, (cx + q.getX(n)) / 7, 1 - (cy + 1 - q.getY(n)) / 3);
    stand(V, r, floorOf(r.y + r.h), deep * 0.78 + (((i * 7) % 5) / 4 - 0.5) * 0.035, r.w * 0.74, v.classList.contains('is-got') ? v.style.getPropertyValue('--c') : null, 0.085, geo);
  });
  return g;
}

/** and all of it off the graphics card again */
export const letGo = (g: THREE.Object3D) => g.traverse((o: THREE.Object3D) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.geometry.dispose(); const k = m.material as THREE.MeshBasicMaterial; k.map?.dispose(); k.dispose(); });
