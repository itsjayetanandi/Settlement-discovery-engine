// Groq's free plan allows 8,000 tokens a minute, and the 356 reviews need about three times that.
// So this picks the reviews closest to the question by shared words, until the space is full.
import { EVIDENCE } from './evidence.js';

const [counts, list] = EVIDENCE.split('\n\nREVIEWS');
export const COUNTS = counts;
const STAGE = {
  1: 'add expense entry enter split log limit',
  2: 'notice notification remind see owe forget',
  3: 'trust doubt balance correct calculate number',
  4: 'decide pay now when wait',
  5: 'pay payment settle transfer money',
  6: 'record paid mark settle outside cash',
  7: 'balance zero settle total clear',
};
const RESULT = { Works: 'work well good help easy like', Blocked: 'wrong problem complain stop fail' };
// Words that mean nearly the same thing count as one word.
const SAME = [
  'notification notify notified alert reminder remind reminded push email', 'trip travel holiday vacation tour',
  'doubt trust believe confusing confused unclear transparent transparency reconcile', 'balance total sum',
  'calculate calculation math maths accurate accuracy incorrect wrong error correct', 'flatmate flatmates roommate roommates housemate housemates rent',
  'couple partner wife husband spouse girlfriend boyfriend', 'family parents kids', 'colleague colleagues office coworkers lunch',
  'currency currencies euro euros dollar dollars sterling exchange', 'add adding entry entries enter input log', 'limit limited cap restrict restricted restriction maximum',
  'pay paid paying payment payments payback repay', 'settle settled settling settlement square', 'record recorded recording mark marked',
  'outside cash venmo paypal upi bank transfer', 'price cost expensive subscription premium paywall pro fee', 'ad ads advert adverts advertise advertisement',
  'late delay slow wait waiting days weeks months long', 'group groups', 'expense expenses bill bills transaction transactions', 'stop prevent block blocked', 'work works working',
].map((s) => s.split(' '));
const STOP = new Set('a an the and or but if of to in on at for from with by as is are was were be been it its this that these those i you he she they we my your their our me them us do does did what why how who which when where some people person someone say says said go goes get gets have has had can cannot could would should will not no so than then there here about into out up app splitwise use using user users review reviews usually much many most more'.split(' '));
const stem = (w) => w.replace(/(ing|ed|es|s)$/, (m, _g, at) => (at >= 3 ? '' : m));
const GROUP = new Map(SAME.flatMap((g, i) => g.map((w) => [stem(w), '#' + i])));
const words = (s) => (s.toLowerCase().replace(/[’']/g, '').match(/[a-z]+/g) ?? []).filter((w) => !STOP.has(w)).map(stem).map((w) => GROUP.get(w) ?? w);

const DOCS = list.split('\n').slice(1).map((line) => {
  const [id, , stage, result, group, , ...text] = line.split(' | ');
  const body = text.join(' | ');
  const n = new Map();
  for (const w of words(body)) n.set(w, (n.get(w) ?? 0) + 1);
  const about = new Set(words(`${STAGE[stage]} ${RESULT[result]} ${group === 'not stated' ? '' : group}`));
  return { line: `${id} | stage ${stage} ${result}${group === 'not stated' ? '' : ' | ' + group} | ${body}`, n, about, len: [...n.values()].reduce((a, b) => a + b, 0) };
});
const AVG = DOCS.reduce((a, d) => a + d.len, 0) / DOCS.length;
const rare = (w) => Math.log(1 + DOCS.length / (1 + DOCS.filter((d) => d.n.has(w)).length));

export function pick(question, maxChars) {
  const q = [...new Set(words(question))].map((w) => [w, rare(w)]);
  const ranked = DOCS.map((d, i) => ({
    d, i,
    s: q.reduce((a, [w, r]) => {
      const f = d.n.get(w) ?? 0;
      return a + r * ((f * 2.2) / (f + 1.2 * (0.25 + (0.75 * d.len) / AVG)) + (d.about.has(w) ? 0.8 : 0));
    }, 0),
  })).sort((a, b) => b.s - a.s || a.i - b.i);
  const out = [];
  let used = 0;
  for (const { d } of ranked) {
    if (used + d.line.length + 1 > maxChars) { if (maxChars - used < 150) break; continue; }
    out.push(d.line); used += d.line.length + 1;
  }
  return out;
}
