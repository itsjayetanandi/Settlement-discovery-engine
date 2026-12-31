# Discovery engine

Sorts public Splitwise reviews by where a shared expense gets stuck on the way to being settled.

- `public/` is the page and its saved results: 900 public Play Store reviews, their labels (made by Claude), the hand-made test labels and the nine answers.
- `api/ask.js` and `lib/ask-gemini.js` run the AI answers on the Ask & Explore tab. Google's Gemini answers only from the 356 kept Splitwise reviews in `lib/evidence.js`. Each point must quote a kept review word for word. A quote that isn't in the review is removed, and a point left without a quote is dropped. Questions are not saved.
- `scripts/check-ask.mjs` runs when the `ask-gemini` branch is built. It asks the eleven fixed questions in `lib/check-questions.js` once and saves the answers for hand marking.

## Settings (Vercel)

On the live site, AI reads typed statements, and questions use a word search. AI answers to questions failed three checks, the last on 31 December 2026, so `api/ask.js` refuses them in production. On a preview deployment, add `?ask=preview` to try them. Both need the environment variable `GEMINI_API_KEY`. Never put the key in this repository.
