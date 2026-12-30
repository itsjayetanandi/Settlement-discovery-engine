import Anthropic from '@anthropic-ai/sdk';
import { EVIDENCE } from './evidence.js';
import { RULES, SCHEMA, tidy } from './answer.js';

export const MODEL = 'claude-haiku-5-5';
export const EFFORT = 'medium';

export async function ask(question, { maxRetries = 0, timeout = 50_000, onUsage } = {}) {
  const client = new Anthropic({ maxRetries, timeout });
  const answer = await client.messages.create({
    model: MODEL,
    max_tokens: 4000,
    system: [{ type: 'text', text: RULES + EVIDENCE, cache_control: { type: 'ephemeral' } }],
    output_config: { effort: EFFORT, format: { type: 'json_schema', schema: SCHEMA } },
    messages: [{ role: 'user', content: 'Question: ' + JSON.stringify(question) }],
  });
  onUsage?.(answer.usage);
  if (answer.stop_reason !== 'end_turn') return null;
  try {
    return tidy(JSON.parse(answer.content.filter((b) => b.type === 'text').map((b) => b.text).join('')));
  } catch {
    return null;
  }
}
