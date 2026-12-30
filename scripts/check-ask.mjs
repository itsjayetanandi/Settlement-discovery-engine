// Runs at build time. Asks the eleven fixed check questions once and saves the answers for hand marking.
// A saved result is never overwritten.
import fs from 'node:fs';
import { ask, MODEL, EFFORT } from '../lib/ask.js';
import { QUESTIONS } from '../lib/check-questions.js';

const file = new URL('../public/ask-check.json', import.meta.url);
if (fs.existsSync(file)) console.log('Ask check: using the saved result.');
else if (!process.env.ANTHROPIC_API_KEY) console.log('Ask check: no key set, skipped.');
else {
  try {
    const rows = [];
    for (const [question, answerable] of QUESTIONS) rows.push({ question, answerable, answer: await ask(question, { maxRetries: 2, timeout: 120_000 }) });
    fs.writeFileSync(file, JSON.stringify({ at: Date.now(), model: MODEL, effort: EFFORT, rows }));
    console.log('Ask check: saved.');
  } catch (e) {
    console.log('Ask check: failed.', e?.status ?? '', String(e?.message ?? '').slice(0, 300));
  }
}
