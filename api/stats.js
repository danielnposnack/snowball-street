import { readStats } from './_store.js';

// GET /api/stats -> totals, where players came from, plays per day
export async function GET() {
  const { data } = await readStats();
  const refs = Object.entries(data.refs || {}).sort((a, b) => b[1] - a[1]);
  return new Response(JSON.stringify({ plays: data.plays || 0, last: data.last || null, refs, days: data.days || {} }), {
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' },
  });
}
