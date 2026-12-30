# Discovery engine

Sorts public Splitwise reviews by where a shared expense gets stuck on the way to being settled.

- `public/` is the page and its saved results: 900 public Play Store reviews, their labels (made by Claude), the hand-made test labels and the nine answers.
- `api/ask.js` and `lib/ask.js` run the "Ask the reviews" box. Claude answers only from the 356 kept Splitwise reviews in `lib/evidence.js`. Each point must quote a kept review word for word. A quote that isn't in the review is removed, and a point left without a quote is dropped. Questions are not saved.
- `scripts/check-ask.mjs` runs when the site is built. It asks the eleven fixed questions in `lib/check-questions.js` once and saves the answers for hand marking.

## Settings (Vercel)

The Ask and opportunity sections stay hidden until `LIVE` in `public/index.html` is `true`. The Ask section also needs the environment variable `ANTHROPIC_API_KEY`. Never put the key in this repository.

Keep auto-reload off in the Claude Console. Requests past the prepaid credit are then refused, not charged.
