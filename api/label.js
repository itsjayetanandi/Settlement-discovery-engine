import { label } from '../lib/claude.js';

const MAX_CHARS = 3000;
const TRIES = 5;
const WINDOW_MS = 10 * 60 * 1000;

// Counts tries on this server instance only. The prepaid Claude credit is the hard ceiling:
// with auto-reload off, requests past it are refused, not charged.
const seen = new Map();
function overLimit(ip, now) {
  if (seen.size > 5000) seen.clear();
  const recent = (seen.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= TRIES) return true;
  recent.push(now);
  seen.set(ip, recent);
  return false;
}

const reply = (status, body) =>
  Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

// Tells the page whether to show the box. It stays hidden until a key is set.
export function GET() {
  return reply(200, { on: Boolean(process.env.ANTHROPIC_API_KEY) });
}

export async function POST(request) {
  const origin = request.headers.get('origin');
  if (origin && URL.parse(origin)?.host !== request.headers.get('host')) return reply(403, { error: 'origin' });

  let text;
  try {
    ({ text } = await request.json());
  } catch {
    return reply(400, { error: 'body' });
  }
  if (typeof text !== 'string' || !text.trim() || text.length > MAX_CHARS) return reply(400, { error: 'text' });
  if (!process.env.ANTHROPIC_API_KEY) return reply(503, { error: 'unavailable' });

  const ip = (request.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim();
  if (overLimit(ip, Date.now())) return reply(429, { error: 'limit' });

  try {
    const labels = await label([{ id: 'TRY', text: text.trim() }]);
    return labels ? reply(200, { labels }) : reply(422, { error: 'no label' });
  } catch (e) {
    // Never log the visitor's text.
    console.error('label failed', e?.status ?? '', e?.name ?? '');
    return reply(503, { error: 'unavailable' });
  }
}
