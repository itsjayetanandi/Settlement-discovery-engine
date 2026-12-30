// Runs at build time. Asks the eleven fixed check questions once and saves the answers for hand marking.
// A saved result is never overwritten.
import fs from 'node:fs';
import { ask, MODEL, EFFORT } from '../lib/ask.js';
import { QUESTIONS } from '../lib/check-questions.js';

const file = new URL('../public/ask-check.json', import.meta.url);
if (fs.existsSync(file)) console.log('Ask check: using the saved result.');
else {
  const out = { at: Date.now(), model: MODEL, effort: EFFORT, status: 'done', usage: [], rows: [] };
  const one = async ([question, answerable], i) => {
    const answer = await ask(question, { maxRetries: 5, timeout: 120_000, onUsage: (u) => out.usage.push(u) });
    out.rows[i] = { question, answerable, answer };
  };
  if (!process.env.ANTHROPIC_API_KEY) out.status = 'no key';
  else {
    try {
      // The first question fills the prompt cache, so the other ten can run together and cost less.
      await one(QUESTIONS[0], 0);
      const rest = await Promise.allSettled(QUESTIONS.slice(1).map((q, i) => one(q, i + 1)));
      const bad = rest.find((r) => r.status === 'rejected');
      if (bad) throw bad.reason;
    } catch (e) {
      // Only the kind of error is kept, because this file is public.
      const credit = /credit balance/i.test(e?.message ?? '') ? 'credit' : '';
      out.status = ['stopped:', e?.status, e?.error?.error?.type ?? e?.name, credit].filter(Boolean).join(' ');
    }
  }
  fs.writeFileSync(file, JSON.stringify(out));
  console.log('Ask check:', out.status);
}
