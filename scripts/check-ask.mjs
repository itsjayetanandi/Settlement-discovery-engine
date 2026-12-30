// Runs at build time. Asks the eleven fixed check questions once, reads the eight made-up statements once, and saves the answers for hand marking.
// A saved result is never overwritten.
import fs from 'node:fs';
import { ask, detect, MODEL, EFFORT } from '../lib/ask-gemini.js';
import { QUESTIONS } from '../lib/check-questions.js';
import { STATEMENTS } from '../lib/check-statements.js';

const file = new URL('../public/ask-check.json', import.meta.url);
const GAP = Number(process.env.CHECK_GAP_MS ?? 8_000); // keeps under 250,000 tokens a minute
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
if (fs.existsSync(file)) console.log('Ask check: using the saved result.');
else {
  const out = { at: Date.now(), model: MODEL, effort: EFFORT, status: 'done', rows: [], said: [] };
  if (!process.env.GEMINI_API_KEY) out.status = 'no key';
  else {
    try {
      const steady = async (run) => {
        for (let t = 0; ; t++) {
          try { return await run(); }
          // Only "too many" and "busy" are tried again. A wrong key or request stops the check.
          catch (e) { if (t >= 3 || (e.status && e.status !== 429 && e.status < 500)) throw e; await wait(GAP * 3); }
        }
      };
      for (const [question, answerable] of QUESTIONS) {
        if (out.rows.length) await wait(GAP);
        out.rows.push({ question, answerable, answer: await steady(() => ask(question, { timeout: 120_000 })) });
      }
      for (const [statement, stages, behaviour] of STATEMENTS) {
        await wait(GAP);
        out.said.push({ statement, stages, behaviour, answer: await steady(() => detect(statement, { timeout: 120_000 })) });
      }
    } catch (e) {
      out.status = ['stopped at question', out.rows.length + out.said.length + 1 + ':', e?.status, e?.code ?? e?.name].filter(Boolean).join(' ');
    }
  }
  fs.writeFileSync(file, JSON.stringify(out));
  console.log('Ask check:', out.status);
  if (out.status === 'no key') process.exit(1); // the build fails, so a missing key is easy to see
}
