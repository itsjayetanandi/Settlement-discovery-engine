// Runs at build time. Labels the 40 hand-labelled test reviews once with the model behind the
// "Try it" box and saves the raw answers. The page scores them. A saved result is never overwritten.
import fs from 'node:fs';
import { label, MODEL, EFFORT } from '../lib/claude.js';

const BATCH = 20; // the same batch as the original test
const at = (f) => new URL('../public/' + f, import.meta.url);
const read = (f) => JSON.parse(fs.readFileSync(at(f), 'utf8'));

if (fs.existsSync(at('box-tests.json'))) console.log('Box test: using the saved result.');
else if (!process.env.ANTHROPIC_API_KEY) console.log('Box test: no key set, skipped.');
else {
  try {
    const text = new Map(read('reviews.json').map((r) => [r.id, r.text]));
    const sets = {};
    for (const set of ['targeted', 'random']) {
      const ids = read('golden.json').filter((g) => g.set === set).map((g) => g.id);
      sets[set] = [];
      for (let i = 0; i < ids.length; i += BATCH) {
        const rows = await label(ids.slice(i, i + BATCH).map((id) => ({ id, text: text.get(id) })), { maxTokens: 16000, maxRetries: 2, timeout: 300_000 });
        if (!rows) throw new Error('no usable answer for ' + set);
        sets[set].push(...rows);
      }
    }
    fs.writeFileSync(at('box-tests.json'), JSON.stringify({ at: Date.now(), model: MODEL, effort: EFFORT, batch: BATCH, sets }));
    console.log('Box test: saved.');
  } catch (e) {
    // The site still goes online; the page says the box has not been scored.
    console.log('Box test: failed.', e?.status ?? '', String(e?.message ?? '').slice(0, 300));
  }
}
