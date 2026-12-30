# Discovery engine

Sorts public Splitwise reviews by where a shared expense gets stuck on the way to being settled.

- `public/` is the page and its saved results: 900 public Play Store reviews, their labels (made by Claude), the hand-made test labels and the nine answers.
- `api/label.js` runs the "Try it on your own text" box. It sends the visitor's text to Claude with the same instructions, in `lib/prompt.js`, and saves nothing.
- `scripts/test-box-model.mjs` runs when the site is built. It has that model label the 40 hand-labelled test reviews once, so the page can show its own scores. Hand labels are never sent.

## Settings (Vercel)

Without a key the page shows saved examples only. To turn the box on, add the environment variable `ANTHROPIC_API_KEY` and redeploy. Never put the key in this repository.

The box also stays hidden unless both 40-review test sets score at least 16 of 20.

Keep auto-reload off in the Claude Console. Requests past the prepaid credit are then refused, not charged.
