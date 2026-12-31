'use strict';
const assert = require('node:assert/strict');
const M = require('../atelier/model');
const { quote, confirmQuote, solar, projectPlan } = require('../atelier/payment');

// Values are integer hundredths of MRU. Selecting any preset is only a quote.
const contract = solar('monthly', 884.46065, 12, false);
const state = { paid: 0 };
const select = (field, value) => ({
  ...quote(contract.rate, contract.total - state.paid, field, value),
  paid: state.paid,
  rate: contract.rate,
});
assert.equal(contract.rate, 88400);
assert.equal(contract.shortcut, undefined);
assert.deepEqual(select('count', '3'), select('amount', '٢٦٥٢'));
assert.equal(select('amount', '1768,00').count, 2);
assert.equal(select('amount', '1900').extra, 13200);
for (const raw of ['', '-1', '0', '10.5', '13', '1e5', 'NaN', 'Infinity']) assert(select('count', raw).error);
for (const raw of ['', '-1', '0', '0.02', '884.001', '884.1', '10608.1', '11492']) {
  assert.equal(confirmQuote(state, contract, select('amount', raw)), false);
}
const one = select('count', '1');
assert.equal(state.paid, 0);
assert(!confirmQuote(state, { ...contract, rate: 99900 }, one));
assert(!confirmQuote(state, contract, { ...one, amount: 2 }));
assert(confirmQuote(state, contract, one));
assert(!confirmQuote(state, contract, one));
assert.equal((contract.total - state.paid) * contract.rate, 972400);
assert(!confirmQuote(state, contract, select('count', '12')));
assert(confirmQuote(state, contract, select('amount', '9724')));
assert.equal(state.paid, 12);
assert(!confirmQuote(state, contract, select('count', '1')));
for (const [freq, n] of [
  ['daily', 30],
  ['weekly', 4],
]) {
  const plan = solar(freq, 38.76, 360, true);
  assert.equal(plan.shortcut, n);
  assert.equal(quote(plan.rate, plan.total, 'count', n).amount, 3900 * n);
}
for (const lang of ['fr', 'ar']) {
  const qr = M.create('mobile', lang);
  const sim = M.simulator({ ...qr, simulation: { ticket: 14.25, connected: 0 } }, lang);
  const terms = projectPlan(qr, sim, lang === 'ar');
  assert(terms.blocked);
  assert.equal(terms.rate, 1425);
  assert(!confirmQuote({ paid: 0 }, terms, { paid: 0, count: 1, rate: 1425, amount: 1425 }));
  const takaful = M.create('takaful', lang);
  const cover = projectPlan(takaful, M.simulator(takaful), lang === 'ar');
  assert.equal(cover.total, takaful.params.units);
  assert.equal(cover.rate, takaful.params.price * 100);
  for (const model of ['delivery', 'production', 'service', 'subscription']) {
    const p = M.create('custom', lang, {
      title: 'Projet',
      offer: 'Offre',
      audience: 'Public',
      problem: 'Besoin',
    });
    p.workflow = { model, unit: 'unité du projet' };
    p.params.price = 3.25;
    p.simulation = { quantity: 16, capacity: 10, loss: 20 };
    const plan = projectPlan(p, M.simulator(p, lang), lang === 'ar');
    assert.equal(plan.label, p.workflow.unit);
    assert.equal(plan.total, 8);
    assert.equal(quote(plan.rate, plan.total, 'amount', '٦٫٥٠').count, 2);
    assert.equal(quote(plan.rate, plan.total, 'count', '8').amount, 2600);
    assert(quote(plan.rate, plan.total, 'count', '9').error);
  }
}
console.log('Wallet quotes, confirmation, limits, Arabic numerals and project units OK');
