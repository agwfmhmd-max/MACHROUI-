// Run explicitly with --live and a configured AI gateway, using only synthetic practice material.
'use strict';
const assert = require('node:assert/strict');
const jury = require('../server/jury');
const voice = require('../server/jury-voice');
const model = require('../atelier/model');
const lab = require('../atelier/lab');
const engine = require('../engine');
async function exercise() {
  const demo = model.create('custom', 'fr', {
    title: 'Livraison à vélo',
    audience: 'Commerces',
    offer: 'Livraisons',
    problem: 'Retards de livraison',
  });
  const context = lab.context(demo, engine.defaultState(), 'fr', 28);
  const question = 'Comment maîtriserez-vous les coûts au démarrage ?';
  async function ask(input) {
    const clean = jury.brief({ ...input, round: 'follow' });
    assert.ok(clean);
    const result = await jury.generate(clean);
    assert.ok(clean.responses[clean.role].answer.includes(result.anchor));
    return result.question;
  }
  const fr = { lang: 'fr', context, role: 'finance' };
  const finance = { question, answer: 'Nous allons louer les vélos au lieu de les acheter.' };
  const first = await ask({ ...fr, responses: { finance } });
  const second = await ask({
    ...fr,
    responses: { finance: { question, answer: 'Nous limiterons les dépenses de publicité à 8000 MRU.' } },
  });
  assert.notEqual(first, second);
  assert.match(first, /lou|locati|vélo/i);
  assert.match(second, /publicit|8[\s.,]*000|marketing|communication/i);
  const ar = await ask({
    lang: 'ar',
    context: lab.context(model.create('solar', 'ar'), engine.defaultState(), 'ar', 21),
    role: 'bank',
    responses: {
      finance: {
        question: 'كيف ستغطون التكاليف؟',
        answer: 'عن طريق التمويل الذاتي.',
        follow: { question: 'ما حدود التمويل الذاتي؟', answer: 'نصف الاستثمار الأولي.' },
      },
      bank: { question: 'كيف ستغطون فجوة السيولة؟', answer: 'نحتفظ باحتياطي يغطي ثلاثة أشهر من الأقساط.' },
    },
  });
  assert.match(ar, /احتياط|أشهر|أقساط|الأقساط|ثلاث|سيول/);
  for (const [lang, role, text] of [
    ['fr', 'finance', first],
    ['ar', 'bank', ar],
  ]) {
    const result = await voice.generate(voice.brief({ action: 'speak', lang, role, text }));
    assert.ok(result.audio?.length > 100);
  }
  console.log('Adaptive questions, two different replies and both audio languages OK');
}
if (require.main === module && process.argv.includes('--live'))
  exercise().catch((err) => {
    console.error(err.name, /^gateway-\d+$/.test(err.message) ? err.message : 'follow-up contract');
    process.exitCode = 1;
  });
