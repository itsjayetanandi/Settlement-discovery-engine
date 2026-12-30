import Groq from 'groq-sdk';
import { PROMPT } from './prompt.js';

export const MODEL = 'openai/gpt-oss-120b';
export const EFFORT = 'medium';

// Sends only each review's id and text. Hand-made labels are never passed in.
export async function label(reviews, { maxTokens = 2500, maxRetries = 0 } = {}) {
  const items = reviews.map(({ id, text }) => ({ id, text }));
  const groq = new Groq({ apiKey: process.env.GROQ_API_KEY, timeout: 50_000, maxRetries });
  const answer = await groq.chat.completions.create({
    model: MODEL,
    reasoning_effort: EFFORT,
    include_reasoning: false,
    temperature: 0,
    max_completion_tokens: maxTokens,
    messages: [{ role: 'user', content: PROMPT + JSON.stringify(items) }],
  });
  const choice = answer.choices[0];
  const out = choice?.message?.content || '';
  if (choice?.finish_reason !== 'stop') return null;
  try {
    const labels = JSON.parse(out.slice(out.indexOf('['), out.lastIndexOf(']') + 1));
    return Array.isArray(labels) && labels.length ? labels : null;
  } catch {
    return null;
  }
}
