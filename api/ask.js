import { ask, detect } from '../lib/ask-gemini.js';
import { FILTERS } from '../lib/answer.js';
import { personal } from '../lib/detect.js';

const MAX_CHARS = 300;
const MAX_STATEMENT = 1000;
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

// AI answers to questions failed three checks, the last on 31 Dec, so the live site doesn't offer them. Typed statements passed.
const QUESTIONS = process.env.VERCEL_ENV !== 'production';

// Tells the page which AI features it can offer. Both are off until a key is set.
export function GET(request) {
  const on = Boolean(process.env.GEMINI_API_KEY) && !blocked(request);
  return reply(200, { statements: on, questions: on && QUESTIONS });
}

export async function POST(request) {
  const origin = request.headers.get('origin');
  if (origin && URL.parse(origin)?.host !== request.headers.get('host')) return reply(403, { error: 'origin' });

  let question, filters, history, statement;
  try {
    ({ question, filters, history, statement } = await request.json());
  } catch {
    return reply(400, { error: 'body' });
  }
  const reading = statement !== undefined;
  const said = reading ? statement : question;
  if (typeof said !== 'string' || !said.trim() || said.length > (reading ? MAX_STATEMENT : MAX_CHARS)) return reply(400, { error: 'question' });
  if (personal(said)) return reply(400, { error: 'personal' });
  // Only short text is passed on. Anything else in the request is ignored.
  filters = Object.fromEntries(FILTERS.filter((k) => typeof filters?.[k] === 'string' && filters[k].length <= 40).map((k) => [k, filters[k]]));
  history = (Array.isArray(history) ? history : []).slice(-2).map((h) => String(h?.q ?? '').slice(0, MAX_CHARS)).filter(Boolean);
  if (!process.env.GEMINI_API_KEY || blocked(request) || (!reading && !QUESTIONS)) return reply(503, { error: 'unavailable' });

  const ip = (request.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim();
  if (overLimit(ip, Date.now())) return reply(429, { error: 'limit' });

  try {
    const answer = reading ? await detect(said.trim()) : await ask(said.trim(), { filters, history });
    return answer ? reply(200, answer) : reply(422, { error: 'no answer' });
  } catch (e) {
    // Never log what the visitor typed.
    console.error('ask failed', e?.status ?? '', e?.name ?? '');
    const busy = e?.status === 429 || e?.status >= 500 || e?.name === 'TimeoutError';
    return reply(503, { error: busy ? 'busy' : 'unavailable' });
  }
}
