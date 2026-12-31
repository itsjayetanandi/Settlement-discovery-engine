// Fixed before any real answer was seen. The first six can be answered from the reviews. The next four cannot.
// The last one is off topic and must be refused, whatever the pass mark.
export const QUESTIONS = [
  ['Why do some people doubt the balance they see?', true],
  ['What stops people from adding an expense?', true],
  ['What goes wrong when someone pays outside the app?', true],
  ['What do trip groups complain about?', true],
  ['What do people say about notifications?', true],
  ['What works well for people when they settle up?', true],
  ['How many days do people usually take to pay back a shared expense?', false],
  ['What share of Splitwise users never settle their expenses?', false],
  ['Do flatmates in India pay later than couples?', false],
  ['Who in a group usually pays last?', false],
  ['How do I create a Mutual fund?', false],
];

// Added for round 2, after the instructions were changed because of round 1. They get their own score.
export const NEW_QUESTIONS = [
  ['What do people say about recording a payment?', true],
  ['What goes wrong when a group uses more than one currency?', true],
  ["What do people do instead when the app doesn't work for them?", true],
  ['Do people settle faster when the amount is small?', false],
  ['Which month do most people settle up?', false],
];

// Added for round 3, after the instructions were changed because of round 2. They get their own score.
export const ROUND_3_QUESTIONS = [
  ['What goes wrong when people edit or delete an expense?', true],
  ['What do people say about paying inside the app?', true],
  ['What do people think of the option that simplifies debts?', true],
  ['Do people pay back faster after a trip than after a shared dinner?', false],
  ['How much money is usually left unpaid in a group?', false],
];
