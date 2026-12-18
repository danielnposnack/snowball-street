import { addPlay, readStats } from './_store.js';
import { put } from '@vercel/blob';
// TEMPORARY: verifies the counter, then gets deleted.
export async function GET(req) {
  const u = new URL(req.url);
  if (u.searchParams.get('k') !== '1ec4ce1e2ffebf8c') return new Response('no', { status: 404 });
  if (u.searchParams.get('reset')) {
    await put('stats/plays.json', JSON.stringify({ plays: 0, refs: {}, days: {} }), { access: 'private', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true });
    return Response.json((await readStats()).data, { headers: { 'cache-control': 'no-store' } });
  }
  const a = await Promise.all([addPlay('selftest.a'), addPlay('selftest.b'), addPlay('selftest.a')]);
  return Response.json({ after: (await readStats()).data, results: a.map(x => x.plays) }, { headers: { 'cache-control': 'no-store' } });
}
