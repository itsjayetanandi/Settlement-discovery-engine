import Anthropic from '@anthropic-ai/sdk';
import { PROMPT } from './prompt.js';

export const MODEL = 'claude-opus-5-6';
export const EFFORT = 'medium';

// Sends only each review's id and text. Hand-made labels are never passed in.
export async function label(reviews, { maxTokens = 4000, maxRetries = 0, timeout = 50_000 } = {}) {
  const items = reviews.map(({ id, text }) => ({ id, text }));
  const client = new Anthropic({ maxRetries, timeout });
  const answer = await client.messages.create({
    model: MODEL,
    max_tokens: maxTokens,
    output_config: { effort: EFFORT },
    messages: [{ role: 'user', content: PROMPT + JSON.stringify(items) }],
  });
  if (answer.stop_reason !== 'end_turn') return null;
  const out = answer.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  try {
    const labels = JSON.parse(out.slice(out.indexOf('['), out.lastIndexOf(']') + 1));
    return Array.isArray(labels) && labels.length ? labels : null;
  } catch {
    return null;
  }
}
