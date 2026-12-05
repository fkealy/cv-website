// A shared score's link preview. /hive/?s=ID is the same static page, but
// WhatsApp, iMessage and Slack read its title and description, so they get
// rewritten from the run saved under that id (the picture stays the usual one),
// and the run goes into the page for the game to read. Older links (/hive/?days=12&q=Cecily) still open the game
// with their score, but anyone could type one, so their preview stays the
// usual one. Anything odd: the page as it is.
import { ID, checkShared, descOf, titleOf } from '../../src/scripts/hive-card';

type Env = { HIVE_CARDS: R2Bucket };
export const onRequestGet: PagesFunction<Env> = async (ctx) => {
  const res = await ctx.next();
  try {
    const u = new URL(ctx.request.url);
    const id = u.searchParams.get('s') || '';
    return ID.test(id) ? await sharedCard(res, u, id, ctx.env) : res;
  } catch {
    return res;
  }
};

// a run saved under an id: its words, and the run itself for the game
async function sharedCard(res: Response, u: URL, id: string, env: Env) {
  const run = await env.HIVE_CARDS.get(`runs/${id}.json`);
  const s = run ? checkShared(await run.json()) : null;
  if (!s) return res;
  const title = titleOf(s), desc = descOf(s);
  const set = (v: string) => ({ element(e: Element) { e.setAttribute('content', v); } });
  // the run as JSON in a script tag; "<" escaped so nothing in it can close the tag
  const json = JSON.stringify({ d: s.d, q: s.q, p: s.p, b: s.b, k: s.k }).replace(/</g, '\\u003c');
  return new HTMLRewriter()
    .on('title', { element(e: Element) { e.setInnerContent(`${title} · Hold the hive`); } })
    .on('meta[property="og:title"]', set(title))
    .on('meta[property="og:description"]', set(desc))
    .on('meta[name="description"]', set(desc))
    .on('meta[property="og:url"]', set(u.href))
    .on('head', { element(e: Element) { e.append(`<script type="application/json" id="hv-shared">${json}</script>`, { html: true }); } })
    .transform(res);
}
