// Runs at build time. Asks Groq's model the eleven fixed check questions once and saves the answers for hand marking.
// Each question gets its own minute, because the free plan allows 8,000 tokens a minute.
// Only a refusal that returned no answer is sent again. An answer is never asked for twice.
import fs from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';
import { ask, MODEL, EFFORT } from '../lib/ask-groq.js';
import { QUESTIONS } from '../lib/check-questions.js';

const PAUSE = Number(process.env.PAUSE_MS ?? 65_000);
const file = new URL('../public/ask-check-groq.json', import.meta.url);
const out = { at: Date.now(), model: MODEL, effort: EFFORT, status: 'no key', rows: [] };
if (fs.existsSync(file)) console.log('Groq check: using the saved result.');
else {
  if (process.env.GROQ_API_KEY) {
    out.status = 'done';
    try {
      for (const [i, [question, answerable]] of QUESTIONS.entries()) {
        if (i) await wait(PAUSE);
        for (let t = 0; ; t++) {
          try { out.rows.push({ question, answerable, ...(await ask(question)) }); break; }
          catch (e) {
            // The model wrote something that doesn't fit the answer's shape. A visitor would see a failure, so it counts as one.
            if (e.status === 400 && /json/i.test(e.message)) { out.rows.push({ question, answerable, answer: null, why: e.message }); break; }
            if (t >= 2 || (e.status && e.status !== 429 && e.status < 500)) throw e; await wait(PAUSE);
          }
        }
        if (i === 2 && out.rows.every((r) => !r.answer)) throw Object.assign(new Error(out.rows[2].why ?? 'no answer'), { status: 'first three gave nothing' });
      }
    } catch (e) {
      // The provider's message can name the account, so only the code is kept.
      out.status = `stopped at question ${out.rows.length + 1}: ${e.status ?? e.name ?? ''} ${e.status ? e.message : ''}`.trim();
    }
  }
  fs.writeFileSync(file, JSON.stringify(out));
  console.log('Groq check:', out.status);
}
