import { ask } from '../lib/ask-gemini.js';
import { FIELDS } from '../lib/answer.js';

const MAX_CHARS = 300;
const TRIES = 8;
const WINDOW_MS = 10 * 60 * 1000;

// Counts tries on this server instance only. The free Gemini limits are the hard ceiling: requests past them are refused.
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

// Google's terms allow only its paid service for visitors in the European Economic Area, Switzerland and the UK.
const PAID_ONLY = new Set('AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO CH GB'.split(' '));
const blocked = (request) => PAID_ONLY.has(request.headers.get('x-vercel-ip-country'));

// Tells the page whether to show the box. It stays hidden until a key is set.
export function GET(request) {
  return reply(200, { on: Boolean(process.env.GEMINI_API_KEY) && !blocked(request) });
}

export async function POST(request) {
  const origin = request.headers.get('origin');
  if (origin && URL.parse(origin)?.host !== request.headers.get('host')) return reply(403, { error: 'origin' });

  let question, filters, history;
  try {
    ({ question, filters, history } = await request.json());
  } catch {
    return reply(400, { error: 'body' });
  }
  if (typeof question !== 'string' || !question.trim() || question.length > MAX_CHARS) return reply(400, { error: 'question' });
  // Only short text is passed on. Anything else in the request is ignored.
  filters = Object.fromEntries(Object.keys(FIELDS).filter((k) => typeof filters?.[k] === 'string' && filters[k].length <= 40).map((k) => [k, filters[k]]));
  history = (Array.isArray(history) ? history : []).slice(-2).map((h) => String(h?.q ?? '').slice(0, MAX_CHARS)).filter(Boolean);
  if (!process.env.GEMINI_API_KEY || blocked(request)) return reply(503, { error: 'unavailable' });

  const ip = (request.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim();
  if (overLimit(ip, Date.now())) return reply(429, { error: 'limit' });

  try {
    const answer = await ask(question.trim(), { filters, history });
    return answer ? reply(200, answer) : reply(422, { error: 'no answer' });
  } catch (e) {
    // Never log the visitor's question.
    console.error('ask failed', e?.status ?? '', e?.name ?? '');
    return reply(503, { error: 'unavailable' });
  }
}
