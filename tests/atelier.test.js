// Run with node tests/atelier.test.js
const assert = require('node:assert/strict');
const M = (global.ResearchModel = require('../atelier/model.js'));
require('../atelier/output.js');
require('../atelier/assistant.js');
const O = global.ResearchOutput;
for (const lang of ['fr', 'ar']) {
  for (const kind of Object.keys(M.presets)) {
    const p = M.create(kind, lang);
    assert(M.valid(p));
    assert.equal(M.stats(p)[0].n, 0);
    assert.equal(O.sections(p, []).at(-1).lines.length, p.questions.length);
  }
}
const t = M.create('takaful', 'fr');
assert.equal(M.scenarios(t)[1].margin, 450);
assert.equal(M.scenarios(t)[1].years[0], 135000);
assert.equal(M.scenarios(t)[1].breakEven, 200);
t.answers = [
  [1, 0, null, 0, 0, null],
  [0, 0, 1, 1, 200, 'texte privé'],
];
const s = M.stats(t);
assert.equal(s[0].rate, 50);
assert(s[0].met);
assert.equal(s[2].n, 1);
assert.equal(s[4].median, 100);
assert(Math.abs(s[0].lo - 9.453) < 0.01);
assert(!JSON.stringify(O.sections(t)).includes('texte privé'));
assert(!JSON.stringify(O.sections(t)).includes('PAYG'));
assert.equal(M.create('mobile', 'fr').answers.length, 0);
assert(!M.valid({ ...t, answers: [[1]] }));
assert(!M.valid({ ...t, params: { ...t.params, frequency: 130 } }));
assert(!M.valid({ ...t, kind: 'custom', questions: [] }));
const custom = M.create('custom', 'fr', {
  title: 'Recyclage',
  audience: 'Étudiants',
  offer: 'collecte du papier',
  problem: 'déchets',
});
assert(M.valid(custom));
assert(custom.questions[1].q.includes('papier'));
const draft = {
  objective: 'Mesurer',
  method: 'Tirage',
  technical: 'Essai',
  risk: 'Coût',
  budget: 'Quel prix ?',
  feedback: 'Quel obstacle ?',
};
['need', 'demand', 'access', 'barrier'].forEach((k) => (draft[k] = { indicator: k, question: k + ' ?' }));
assert.throws(() => ResearchAI.parse('{}', custom));
const generated = ResearchAI.parse(JSON.stringify(draft), custom);
assert.equal(generated.origin, 'ai');
assert.equal(generated.questions[0].q, 'need ?');
assert.notEqual(custom.origin, 'ai');
assert.deepEqual(O.chunks(['a', 'b', 'c', 'd', 'e']), [['a', 'b', 'c', 'd'], ['e']]);
console.log('Atelier — OK');
