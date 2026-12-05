// POST /hive/api/share: a finished run's details, as JSON. They're checked,
// saved under a new random id, and the id comes back. The id is the card's
// serial and its link (/hive/?s=ID); nothing is drawn here, so it stays cheap.
import { checkShared, newId } from '../../../src/scripts/hive-card';

type Env = { HIVE_CARDS: R2Bucket };

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const body = await request.text();
  if (body.length > 4000) return new Response('Too long', { status: 413 });
  let s;
  try { s = checkShared(JSON.parse(body)); } catch { s = null; }
  if (!s) return new Response('Not a run', { status: 400 });
  // an id nobody has: about a quadrillion to choose from, but check anyway
  let id = newId();
  for (let i = 0; i < 3 && (await env.HIVE_CARDS.head(`runs/${id}.json`)); i++) id = newId();
  await env.HIVE_CARDS.put(`runs/${id}.json`, JSON.stringify(s), { httpMetadata: { contentType: 'application/json' } });
  return Response.json({ id });
};
