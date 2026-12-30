// Runs at build time. Asks the eleven fixed check questions once and saves the answers for hand marking.
// A saved result is never overwritten.
import fs from 'node:fs';
import { ask, MODEL, EFFORT } from '../lib/ask-gemini.js';
import { QUESTIONS } from '../lib/check-questions.js';

const file = new URL('../public/ask-check.json', import.meta.url);
const GAP = Number(process.env.CHECK_GAP_MS ?? 13_000); // keeps under about 5 questions a minute
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
if (fs.existsSync(file)) console.log('Ask check: using the saved result.');
else {
  const out = { at: Date.now(), model: MODEL, effort: EFFORT, status: 'done', rows: [] };
  if (!process.env.GEMINI_API_KEY) out.status = 'no key';
  else {
    try {
      for (const [i, [question, answerable]] of QUESTIONS.entries()) {
        if (i) await wait(GAP);
        for (let t = 0; ; t++) {
          try { out.rows.push({ question, answerable, answer: await ask(question, { timeout: 120_000 }) }); break; }
          // Only "too many" and "busy" are tried again. A wrong key or request stops the check.
          catch (e) { if (t >= 3 || (e.status && e.status !== 429 && e.status < 500)) throw e; await wait(GAP * 3); }
        }
      }
    } catch (e) {
      out.status = ['stopped at question', out.rows.length + 1 + ':', e?.status, e?.code ?? e?.name].filter(Boolean).join(' ');
    }
  }
  fs.writeFileSync(file, JSON.stringify(out));
  console.log('Ask check:', out.status);
}
