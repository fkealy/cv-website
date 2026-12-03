// A shared score's link preview. /hive/?days=12&q=Cecily&p=1&b=40 is the same
// static page, but WhatsApp, iMessage and Slack read its title and description,
// so they get rewritten to say what's being shared. Anything odd: the page as it is.
const QUEENS = ['Matilda', 'Eleanor', 'Philippa', 'Isabella', 'Margaret', 'Catherine', 'Charlotte', 'Adelaide', 'Caroline', 'Augusta', 'Beatrice', 'Constance', 'Henrietta', 'Theodora', 'Alice', 'Joan', 'Cecily', 'Blanche', 'Edith', 'Emma', 'Maud', 'Sophia', 'Louisa', 'Arabella'];
const PLACES = ['in the meadow', 'on the heath', 'in the orchard', "at the wood's edge"];

export async function onRequestGet(ctx) {
  const res = await ctx.next();
  try {
    const u = new URL(ctx.request.url);
    const num = (k, max) => { const n = parseInt(u.searchParams.get(k) || '', 10); return n > 0 && n <= max ? n : 0; };
    const days = num('days', 999), beat = num('beat', 99999), bees = num('b', 9999), wave = num('w', 999);
    if (!days && !beat) return res;
    const q = QUEENS.includes(u.searchParams.get('q')) ? u.searchParams.get('q') : '';
    const p = PLACES[parseInt(u.searchParams.get('p') ?? '', 10)] || '';
    const title = days ? `Held the hive for ${days} ${days === 1 ? 'day' : 'days'}. Beat it.` : `${beat.toLocaleString('en-GB')} honey before the hornets got in. Beat it.`;
    const who = [q ? `Queen ${q}'s colony` : '', p, bees ? `${bees} bees at the biggest` : '', wave ? `wave ${wave}` : ''].filter(Boolean).join(', ');
    const desc = `${who ? `${who.charAt(0).toUpperCase()}${who.slice(1)}. ` : ''}Hornets are coming for the honey. Steer the swarm and it stings for you.`;
    const set = (v) => ({ element(e) { e.setAttribute('content', v); } });
    return new HTMLRewriter()
      .on('title', { element(e) { e.setInnerContent(`${title} · Hold the hive`); } })
      .on('meta[property="og:title"]', set(title))
      .on('meta[property="og:description"]', set(desc))
      .on('meta[name="description"]', set(desc))
      .on('meta[property="og:url"]', set(u.href))
      .transform(res);
  } catch {
    return res;
  }
}
