import { get, put, BlobPreconditionFailedError } from '@vercel/blob';

const PATH = 'stats/plays.json';
const EMPTY = { plays: 0, refs: {}, days: {} };

export async function readStats() {
  const r = await get(PATH, { access: 'private', useCache: false });
  if (!r || !r.stream) return { data: { ...EMPTY, refs: {}, days: {} }, etag: null };
  const text = await new Response(r.stream).text();
  let data;
  try { data = JSON.parse(text); } catch { data = { ...EMPTY, refs: {}, days: {} }; }
  return { data, etag: r.blob.etag };
}

export function cleanRef(v) {
  let s = String(v || '').toLowerCase().trim().replace(/^www\./, '');
  s = s.replace(/[^a-z0-9.\-]/g, '').slice(0, 60);
  return s || 'direct';
}

function trim(obj, max) {
  const keys = Object.keys(obj);
  if (keys.length <= max) return obj;
  return Object.fromEntries(Object.entries(obj).sort((a, b) => b[1] - a[1]).slice(0, max));
}

export async function addPlay(ref) {
  const day = new Date().toISOString().slice(0, 10);
  for (let attempt = 0; attempt < 6; attempt++) {
    const { data, etag } = await readStats();
    data.plays = (data.plays || 0) + 1;
    data.refs = data.refs || {};
    data.refs[ref] = (data.refs[ref] || 0) + 1;
    data.refs = trim(data.refs, 300);
    data.days = data.days || {};
    data.days[day] = (data.days[day] || 0) + 1;
    data.last = { ref, at: new Date().toISOString() };
    const dk = Object.keys(data.days).sort();
    if (dk.length > 400) for (const k of dk.slice(0, dk.length - 400)) delete data.days[k];
    try {
      await put(PATH, JSON.stringify(data), {
        access: 'private',
        contentType: 'application/json',
        addRandomSuffix: false,
        ...(etag ? { ifMatch: etag } : { allowOverwrite: false }),
      });
      return data;
    } catch (e) {
      // someone else wrote at the same moment: read again and retry
      if (e instanceof BlobPreconditionFailedError || /exists|precondition/i.test(String(e && e.message))) {
        await new Promise((r) => setTimeout(r, 40 + Math.random() * 120));
        continue;
      }
      throw e;
    }
  }
  throw new Error('busy');
}
