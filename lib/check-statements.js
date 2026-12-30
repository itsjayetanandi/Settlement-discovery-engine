// Made up for testing, and fixed before the AI read any of them. They are not evidence.
// Each has the stages that count as right and the behaviour expected (null means not clear). The AI never sees these answers.
export const STATEMENTS = [
  ['I paid my friend in cash that same evening, but it still shows that I owe the money.', [5, 6], 'Paid outside, not recorded'],
  ['I had the money, but I wanted to wait until the trip was over and pay everything in one go.', [4], 'Choose to settle later'],
  ['I tried to pay three times and the payment kept failing, so it is still pending.', [5], 'Unable to settle'],
  ['I gave him half last week and I still have to give him the rest.', [5], 'Paid part of it'],
  ['We all paid each other back on the last day and the group shows zero now.', [5, 7], 'Settled successfully'],
  ['The total looked too high to me, so I went back and added up every bill myself.', [3], null],
  ['We went to the beach and split the hotel four ways.', [1], null],
  ['The food at that restaurant was really good.', [], null],
];

// Added for round 2. They get their own score.
export const NEW_STATEMENTS = [
  ['My flatmate sent me the money by bank transfer, but neither of us has marked it yet.', [5, 6], 'Paid outside, not recorded'],
  ["I'll clear it when my salary comes. I could do it today, but I like doing it once a month.", [4], 'Choose to settle later'],
  ['I wanted to pay her back, but the app would not accept my bank account.', [5], 'Unable to settle'],
  ["I didn't know she had added the dinner until she asked me about it.", [2], null],
  ['Rent is due on the first of every month.', [], null],
];
