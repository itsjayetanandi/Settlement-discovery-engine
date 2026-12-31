// Runs at build time. Asks the fixed check questions once and saves the first draft and the final answer for hand marking.
// Statements passed in round 2 and their instructions haven't changed, so they aren't read again.
// A saved result is never overwritten.
import fs from 'node:fs';
import { ask, MODEL, EFFORT } from '../lib/ask-gemini.js';
import { QUESTIONS, NEW_QUESTIONS, ROUND_3_QUESTIONS } from '../lib/check-questions.js';

const file = new URL('../public/ask-check.json', import.meta.url);
const GAP = Number(process.env.CHECK_GAP_MS ?? 8_000); // keeps under 250,000 tokens a minute
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
if (fs.existsSync(file)) console.log('Ask check: using the saved result.');
else {
  const out = { at: Date.now(), model: MODEL, effort: EFFORT, round: 3, tries: [], status: 'done', rows: [] };
  if (!process.env.GEMINI_API_KEY) out.status = 'no key';
  else {
    try {
      const steady = async (run) => {
        for (let t = 0; ; t++) {
          const from = Date.now();
          try { const answer = await run(); return { answer, secs: Math.round((Date.now() - from) / 1000) }; }
          // Only "too many" and "busy" are tried again. A wrong key or request stops the check.
          catch (e) { out.tries.push(`${out.rows.length + 1}: ${e.status ?? e.name}`); if (t >= 9 || (e.status && e.status !== 429 && e.status < 500)) throw e; await wait(Math.min(GAP * 3 * 2 ** t, GAP * 10)); }
        }
      };
      for (const [question, answerable] of [...QUESTIONS, ...NEW_QUESTIONS, ...ROUND_3_QUESTIONS]) {
        if (out.rows.length) await wait(GAP);
        let draft = null;
        const result = await steady(() => ask(question, { timeout: 120_000, onDraft: (d) => { draft = d; } }));
        out.rows.push({ question, answerable, ...result, draft });
      }
    } catch (e) {
      out.status = ['stopped at question', out.rows.length + 1 + ':', e?.status, e?.code ?? e?.name].filter(Boolean).join(' ');
    }
  }
  fs.writeFileSync(file, JSON.stringify(out));
  console.log('Ask check:', out.status);
  if (out.status === 'no key') process.exit(1); // the build fails, so a missing key is easy to see
}
