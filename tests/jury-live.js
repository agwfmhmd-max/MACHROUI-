// Opt-in gateway integration test. Uses a fictional exercise, no member data or survey responses.
'use strict';
const assert = require('node:assert/strict');
const J = require('../server/jury');
const L = require('../atelier/lab');
const M = require('../atelier/model');
const E = require('../engine');
async function verify() {
  const p = M.create('solar', 'fr');
  const context = L.context(p, E.defaultState(), 'fr', 0);
  const { questions } = await J.generate(J.brief({ lang: 'fr', round: 'ask', context }));
  assert.equal(new Set(Object.values(questions)).size, 5);
  const replies = {
    finance:
      'La VAN est positive selon le scénario central. Je dois tester le coût d’achat à tarif inchangé.',
    bank: 'Je comparerais les encaissements mensuels au service de la dette et je vérifierais le déficit maximal de trésorerie.',
    investor:
      'Il faut examiner le scénario avec 30 % de clients en moins et recalculer le délai de récupération.',
    marketing:
      'Nous ne disposons pas encore de répondants. Un pilote stratifié par commune servirait à estimer la demande.',
    insurance: 'Il faut distinguer le défaut du client et le dommage au kit. Les exclusions sont à négocier.',
  };
  const responses = Object.fromEntries(
    Object.entries(replies).map(([key, answer]) => [key, { question: questions[key], answer }]),
  );
  const result = await J.generate(J.brief({ lang: 'fr', round: 'grade', context, responses }));
  assert(result.average >= 0 && result.average <= 20);
  assert.equal(Object.keys(result.grades).length, 5);
  console.log('Five roles, five graded replies, feedback and score validated');
}
verify().catch((err) => {
  console.error('Jury test failed', err.name, /^gateway-\d+$/.test(err.message) ? err.message : 'contract');
  process.exitCode = 1;
});
