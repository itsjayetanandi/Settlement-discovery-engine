import { RULES, SCHEMA, evidence, tidy } from './answer.js';

export const MODEL = 'gemini-3.8-flash';
export const EFFORT = 'medium';
const BASE = process.env.GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com';

export async function ask(question, { filters = {}, history = [], timeout = 50_000 } = {}) {
  const reviews = evidence(filters);
  if (!reviews) return { verdict: 'cannot', found: 'No relevant review matches these filters.', doing: [], driving: [], against: [], unknown: 'Clear a filter to search more reviews.', next: [] };
  const res = await fetch(`${BASE}/v1beta/models/${MODEL}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    signal: AbortSignal.timeout(timeout),
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: RULES + reviews }] },
      contents: [{ role: 'user', parts: [{ text: (history.length ? 'Earlier questions: ' + JSON.stringify(history) + '\n' : '') + 'Question: ' + JSON.stringify(question) }] }],
      generationConfig: {
        maxOutputTokens: 8000, // includes the model's thinking
        thinkingConfig: { thinkingLevel: EFFORT },
        responseFormat: { text: { mimeType: 'application/json', schema: SCHEMA } },
      },
    }),
  });
  // Google's message can name the account or project, so only the status is kept.
  if (!res.ok) throw Object.assign(new Error('Gemini request failed'), { status: res.status, code: (await res.json().catch(() => null))?.error?.status });
  const c = (await res.json()).candidates?.[0];
  if (c?.finishReason !== 'STOP') return null;
  try {
    return tidy(JSON.parse(c.content.parts.filter((p) => p.text && !p.thought).map((p) => p.text).join('')));
  } catch {
    return null;
  }
}
