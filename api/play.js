import { readStats, addPlay, cleanRef } from './_store.js';

const H = { 'content-type': 'application/json', 'cache-control': 'no-store' };

// GET /api/play -> { plays }
export async function GET() {
  try {
    const { data } = await readStats();
    return new Response(JSON.stringify({ plays: data.plays || 0, last: data.last ? data.last.ref : (Object.entries(data.refs || {}).sort((a, b) => b[1] - a[1])[0] || [null])[0] }), { headers: H });
  } catch (e) {
    return new Response(JSON.stringify({ plays: null }), { status: 500, headers: H });
  }
}

// POST /api/play {ref} -> counts one new player
export async function POST(req) {
  let ref = 'direct';
  try { const b = await req.json(); ref = cleanRef(b && b.ref); } catch {}
  try {
    const data = await addPlay(ref);
    return new Response(JSON.stringify({ plays: data.plays, last: ref }), { headers: H });
  } catch (e) {
    return new Response(JSON.stringify({ plays: null }), { status: 500, headers: H });
  }
}
