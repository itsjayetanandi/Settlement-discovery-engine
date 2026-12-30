# Discovery engine

Sorts public Splitwise reviews by where a shared expense gets stuck on the way to being settled.

- `public/` is the page and its saved results: 900 public Play Store reviews, their labels (made by Claude), the hand-made test labels and the nine answers.
- `api/label.js` runs the "Try it on your own text" box. It sends the visitor's text to GPT-OSS 120B, an open model run by Groq, with the same instructions, in `lib/prompt.js`, and saves nothing.
- `scripts/test-box-model.mjs` runs when the site is built. It has that model label the 40 hand-labelled test reviews once, so the page can show its own scores. Hand labels are never sent.

## Settings (Vercel)

Without a key the page shows saved examples only. To turn the box on, add the environment variable `GROQ_API_KEY` and redeploy. Never put the key in this repository.

Stay on Groq's free plan. Requests past the free daily limit are then refused, not charged.
