'use strict';
const assert = require('node:assert/strict');
const { randomUUID, randomBytes } = require('node:crypto');
const { publish, participate, ballots } = require('../server/surveys');
const M = (global.ResearchModel = require('../atelier/model'));
require('../atelier/output');
const O = global.ResearchOutput;
async function test() {
  const key = randomBytes(32),
    keys = async (name) => {
      assert(name.startsWith('survey-'));
      return key;
    };
  let form;
  const saved = new Map();
  const call = async (path, m, x) => {
    if (path === 'rpc/machroui_publish') {
      form = { ...form, ...x };
      return;
    }
    if (path === 'rpc/machroui_survey') return form.active && x.link === form.link ? form.snapshot : null;
    if (path === 'rpc/machroui_submit') {
      assert.equal(form.signature, x.signature);
      if (!saved.has(x.token)) saved.set(x.token, { nonce: x.token, box: x.sealed });
      return true;
    }
    if (path.startsWith('machroui_forms?')) return [{ project_id: form.pid }];
    if (path.startsWith('machroui_ballots?')) return [...saved.values()];
    assert.fail(path);
  };
  const study = M.create('takaful', 'fr');
  const row = { id: 'study-example', rev: 1, study };
  await publish(call, keys, 'publish', row);
  const link = form.link,
    token = randomUUID();
  const spec = await participate(call, link, null, keys);
  assert.deepEqual(Object.keys(spec), ['title', 'lang', 'brand', 'questions']);
  assert.deepEqual(Object.keys(spec.questions[0]), ['q', 'type']);
  const answers = spec.questions.map((q) =>
    q.type === 'binary' ? 0 : q.type === 'number' ? 27.5 : 'confidential',
  );
  const body = { answers, token, consent: true };
  for (const detail of [
    { consent: false },
    { token: 'no' },
    { answers: [] },
    { answers: answers.map(() => null) },
    { answers: answers.map(() => -1) },
    { answers: answers.map(() => 'a'.repeat(401)) },
  ]) {
    await assert.rejects(participate(call, link, { ...body, ...detail }, keys), { code: 400 });
  }
  for (let i = 0; i < 2; i++) await participate(call, link, body, keys);
  assert.equal(saved.size, 1);
  assert(!JSON.stringify([...saved.values()]).includes('confidential'));
  assert.deepEqual((await ballots(call, link, 0, keys)).answers, [answers]);
  await assert.rejects(
    ballots(async () => [], link, 0, keys),
    { code: 403 },
  );
  await publish(call, keys, 'pause', row);
  await assert.rejects(participate(call, link, body, keys), { code: 404 });
  await publish(call, keys, 'resume', row);
  assert.deepEqual(await participate(call, link, null, keys), spec);
  saved.get(token).nonce = randomUUID();
  await assert.rejects(ballots(call, link, 0, keys));
  assert.notEqual(M.emblem(spec.brand), M.emblem(M.identity({ ...study, logoId: 'study-second' })));
  for (const lang of ['fr', 'ar'])
    for (const kind of ['takaful', 'mobile', 'custom']) {
      const p = M.create(kind, lang, {
        title: 'École de langues',
        audience: 'Étudiants',
        offer: 'Cours',
        problem: 'Emploi',
      });
      p.questions = Array.from({ length: 60 }, (_, i) => ({
        ...study.questions[0],
        q: 'Question ' + i + ' ' + 'A'.repeat(560),
      }));
      p.answers = [p.questions.map(() => 1)];
      const parts = O.sections(p);
      for (const short of [true, false]) {
        const d = O.dossier(p, parts, short);
        assert(d.slides.length + 3 <= 25);
        assert(d.chapters.flatMap((c) => c.items).some((x) => x.lines.join(' ').includes('Question 59')));
        assert(JSON.stringify(d.chapters).includes('nist.gov'));
      }
    }
  console.log(
    'Survey snapshots, validation, encryption, deduplication, isolation, logos and slide limits OK',
  );
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
