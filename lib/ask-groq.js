import { RULES, SCHEMA, tidy } from './answer.js';
import { COUNTS, pick } from './pick.js';

export const MODEL = 'openai/gpt-oss-120b';
export const EFFORT = 'medium';
const URL_ = process.env.GROQ_URL ?? 'https://api.groq.com/openai/v1/chat/completions';
const NOTE = `9. You are shown only the reviews closest to the question, not all 356. COUNTS cover all 356. If the reviews shown don't answer the question, say that the reviews found don't answer it.

`;
// Input and the space kept for the answer must stay under 8,000 tokens together.
const REVIEW_CHARS = 17_000;
const MAX_OUT = 2_600;

export const prompt = (question) => RULES.trimEnd() + '\n' + NOTE + COUNTS + '\n\nREVIEWS (id | stage and result | group if stated | text)\n' + pick(question, REVIEW_CHARS).join('\n');

// Returns { answer, limits }. answer is null when the model gave nothing usable. Throws an error with a status when Groq refuses.
export async function ask(question, { timeout = 50_000 } = {}) {
  const r = await fetch(URL_, {
    method: 'POST',
    signal: AbortSignal.timeout(timeout),
    headers: { 'content-type': 'application/json', authorization: 'Bearer ' + process.env.GROQ_API_KEY },
    body: JSON.stringify({
      model: MODEL,
      reasoning_effort: EFFORT,
      include_reasoning: false,
      temperature: 0,
      max_completion_tokens: MAX_OUT,
      response_format: { type: 'json_schema', json_schema: { name: 'answer', strict: true, schema: SCHEMA } },
      messages: [{ role: 'system', content: prompt(question) }, { role: 'user', content: 'Question: ' + JSON.stringify(question) }],
    }),
  });
  const body = await r.json().catch(() => null);
  const limits = { tokensPerMinute: r.headers.get('x-ratelimit-limit-tokens'), requestsPerDay: r.headers.get('x-ratelimit-limit-requests'), used: body?.usage?.total_tokens ?? null };
  if (!r.ok) throw Object.assign(new Error(String(body?.error?.code ?? body?.error?.type ?? 'error')), { status: r.status });
  const c = body?.choices?.[0];
  if (c?.finish_reason !== 'stop') return { answer: null, limits, why: c?.finish_reason ?? 'empty' };
  try { return { answer: tidy(JSON.parse(c.message.content)), limits }; } catch { return { answer: null, limits, why: 'not valid JSON' }; }
}
