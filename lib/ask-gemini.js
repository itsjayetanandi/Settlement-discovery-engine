import { RULES, EDIT_RULES, SCHEMA, cited, evidence, tidy } from './answer.js';
import { DETECT_RULES, DETECT_SCHEMA, tidyLabels } from './detect.js';

export const MODEL = 'gemini-3.5-flash-lite';
export const EFFORT = 'medium';
const BASE = process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com';

// Returns the reply's text, or null if the model did not finish.
// The free service is often busy (503), so a busy request is tried three times.
async function call(system, user, schema, timeout, waits = [1500, 4000]) {
  const res = await fetch(`${BASE}/v1beta/models/${MODEL}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    signal: AbortSignal.timeout(timeout),
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: user }] }],
      generationConfig: {
        maxOutputTokens: 8000, // includes the model's thinking
        thinkingConfig: { thinkingLevel: EFFORT },
        responseMimeType: 'application/json',
        responseJsonSchema: schema,
      },
    }),
  });
  if (res.status >= 500 && waits.length) {
    await new Promise((r) => setTimeout(r, waits[0]));
    return call(system, user, schema, timeout, waits.slice(1));
  }
  // Google's message can name the account or project, so only the status is kept.
  if (!res.ok) throw Object.assign(new Error('Gemini request failed'), { status: res.status, code: (await res.json().catch(() => null))?.error?.status });
  const c = (await res.json()).candidates?.[0];
  if (c?.finishReason !== 'STOP') return null;
  return c.content.parts.filter((p) => p.text && !p.thought).map((p) => p.text).join('');
}
const read = (reply, use) => {
  try { return reply && use(JSON.parse(reply)); } catch { return null; }
};

export async function ask(question, { filters = {}, history = [], timeout = 50_000, onDraft } = {}) {
  const reviews = evidence(filters);
  if (!reviews) return { verdict: 'cannot', found: 'No relevant review matches these filters.', doing: [], driving: [], against: [], unknown: 'Clear a filter to search more reviews.', next: [] };
  const user = (history.length ? 'Earlier questions: ' + JSON.stringify(history) + '\n' : '') + 'Question: ' + JSON.stringify(question);
  const draft = read(await call(RULES + reviews, user, SCHEMA, timeout), (x) => x);
  onDraft?.(draft); // the quality check keeps it, to show which step a mistake came from
  if (!draft || draft.verdict === 'cannot') return draft && tidy(draft);
  const check = JSON.stringify({ question, draft, reviews: cited(draft) });
  return read(await call(EDIT_RULES, check, SCHEMA, timeout), tidy);
}

export async function detect(statement, { timeout = 50_000 } = {}) {
  return read(await call(DETECT_RULES, 'Statement: ' + JSON.stringify(statement), DETECT_SCHEMA, timeout), (raw) => tidyLabels(raw, statement));
}
