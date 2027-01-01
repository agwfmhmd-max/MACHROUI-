'use strict';
const assert = require('node:assert/strict');
const E = require('../engine');
const M = require('../atelier/model');
const L = require('../atelier/lab');
const tools = require('../server/tools');
const J = require('../server/jury');
const config = require('../site-config');
const api = require('../api/assistant');
const field = require('../api/field');
const solar = E.defaultState();
const catalogue = ['solar', 'takaful', 'mobile', 'custom'].map((kind) =>
  M.create(kind, 'fr', { title: 'Recyclage', audience: 'Public', offer: 'Collecte', problem: 'Déchets' }),
);
catalogue.push(
  ...require('../server/ideas')
    .missing([], [])
    .map((x) => x.study),
);
assert.equal(catalogue.length, 18);
catalogue.push(
  M.create('custom', 'ar', {
    title: 'خدمة جديدة',
    audience: 'المزارعون',
    offer: 'زيارة إرشادية',
    problem: 'نقص التدريب',
  }),
);
const roles = ['finance', 'bank', 'investor', 'marketing', 'insurance'];
const before = JSON.stringify({ solar, catalogue });
for (const p of catalogue) {
  const base = L.project(p, solar);
  const original = p.kind === 'solar' ? E.runScenario(solar.g, solar.sc.central) : M.projection(p);
  assert.equal(base.npv, original.npv);
  assert.equal(base.irr, original.irr);
  assert.equal(base.paybackMonths, p.kind === 'solar' ? original.paybackMonths : original.payback);
  assert.equal(base.pi, 1 + base.npv / base.initial);
  for (const shock of [
    { equipment: 20 },
    { demand: 30 },
    { loss: 10 },
    { exchange: 20 },
    { outage: 30 },
    { demand: 100, outage: 365, loss: 100 },
  ]) {
    const s = L.project(p, solar, shock);
    assert(Number.isFinite(s.npv));
    assert.equal(s.annual.length, 5);
    assert.notEqual(s.npv, base.npv, p.name + JSON.stringify(shock));
    assert.equal(s.unitPrice, base.unitPrice);
  }
  assert.deepEqual(L.project(p, solar, { exchange: 80, imported: 0 }), base);
  for (const lang of ['ar', 'fr']) {
    const rows = L.register(p, solar, lang);
    assert(rows.length > 20 && rows.every((r) => r.label && Number.isFinite(r.value)));
    const { key, value } = rows[0];
    const annotated = { ...p, proofs: { [key]: { status: 'documented', value, source: 'Reference 245' } } };
    assert(M.valid(annotated));
    assert.equal(L.register(annotated, solar, lang)[0].status, 'documented');
    annotated.proofs[key].value++;
    assert.equal(L.register(annotated, solar, lang)[0].status, 'check');
    annotated.proofs[key].source = '';
    assert(!M.valid(annotated));
    const c = L.context(p, solar, lang, 4);
    assert(J.brief({ round: 'ask', context: c, lang }));
    assert(!('answers' in c));
    const responses = {};
    for (const role of roles) {
      const answer = lang === 'ar' ? 'نموّل الشراء من احتياطي المشروع' : 'Nous utiliserons une réserve';
      const anchor = lang === 'ar' ? 'احتياطي المشروع' : 'une réserve';
      const question =
        lang === 'ar' ? 'كيف ستموّل هذا الاحتياطي؟' : 'Comment financerez-vous cette réserve ?';
      responses[role] = { question: 'Question ' + role, answer, audio: 'private' };
      const request = { round: 'follow', lang, role, responses, context: c };
      const clean = J.brief(request);
      assert.equal(clean.role, role);
      assert.equal(clean.context.npv, c.npv);
      assert.equal(clean.context.surveyCount, 4);
      assert.equal(Object.keys(clean.responses).length, roles.indexOf(role) + 1);
      assert(!JSON.stringify(clean).includes('private'));
      assert.deepEqual(J.parseFollow({ anchor, question }, clean), { anchor, question });
      assert.throws(() => J.parseFollow({ anchor: 'fabricated', question }, clean));
      assert.throws(() => J.parseFollow({ anchor, question: 'Question ' + role + '?' }, clean));
      assert.throws(() => J.parseFollow({ anchor, question: question + question }, clean));
      responses[role].follow = {
        question: question + ' ' + role,
        answer: 'Précision ' + role,
        audio: 'private',
      };
    }
    const grade = J.brief({ round: 'grade', context: c, lang, responses });
    assert.equal(grade.responses.insurance.follow.answer, 'Précision insurance');
    assert(!JSON.stringify(grade).includes('private'));
  }
}
assert.equal(before, JSON.stringify({ solar, catalogue }));
assert.equal(
  L.project({ ...catalogue[2], params: { ...catalogue[2].params, investment: 0 } }, solar).pi,
  null,
);
async function main() {
  const admin = config.AUTH_USERS.find((m) => m.admin);
  const [assigned, other] = config.AUTH_USERS.filter((m) => !m.admin);
  const projectId = 'simulate-1';
  let grants = [],
    actor = assigned,
    calls = 0;
  async function call(path, method, body) {
    if (path.startsWith('rpc/')) {
      grants = grants
        .filter((g) => g.feature !== body.tool)
        .concat(body.audience.map((member) => ({ member, feature: body.tool })));
      return null;
    }
    if (path.startsWith('machroui_tools?')) return grants;
    if (path.startsWith('machroui_projects?'))
      return path.includes('id=eq.' + projectId) ? [{ id: projectId }] : [];
    if (path.startsWith('machroui_fields?')) return [];
    throw Error(path);
  }
  const req = { feature: 'jury', scope: 'selected', names: [assigned.name] };
  await assert.rejects(tools.permissions(call, assigned, req), { code: 403 });
  await assert.rejects(tools.permissions(call, admin, { ...req, names: [] }), { code: 400 });
  await tools.permissions(call, admin, req);
  await tools.permissions(call, admin, { scope: 'all', feature: 'defense' });
  assert.deepEqual(await tools.permissions(call, assigned), { jury: true, defense: true });
  assert.deepEqual(await tools.permissions(call, other), { jury: false, defense: true });
  await assert.rejects(tools.activity(call, assigned), { code: 403 });
  const questions = Object.fromEntries(roles.map((k) => [k, 'Question ' + k]));
  const answers = Object.fromEntries(roles.map((k) => [k, { question: questions[k], answer: 'My answer' }]));
  const grades = Object.fromEntries(
    roles.map((k, i) => [k, { score: i + 12, feedback: 'Review', improvement: 'Concrete improvement' }]),
  );
  assert.throws(() => J.parse({ ...grades, finance: { ...grades.finance, score: 29 } }, 'grade'));
  const context = L.context(catalogue[0], solar, 'fr', 7);
  const body = {
    mode: 'jury',
    lang: 'fr',
    context: { ...context, answers: 'private' },
    projectId,
    round: 'ask',
  };
  const followAnswers = Object.fromEntries(
    roles.map((k) => [
      k,
      {
        ...answers[k],
        follow: { question: 'Relance ' + k, answer: 'Détail ' + k, audio: 'private' },
        audio: 'private',
      },
    ]),
  );
  const follow = { ...body, round: 'follow', role: 'bank', responses: followAnswers };
  const restricted = J.brief(follow);
  assert.deepEqual(Object.keys(restricted.responses), ['finance', 'bank']);
  assert.equal(restricted.responses.finance.follow.answer, 'Détail finance');
  assert(!('follow' in restricted.responses.bank));
  assert.throws(() => J.parseFollow({ anchor: 'My answer', question: 'Relance finance ?' }, restricted));
  assert.equal(J.brief({ ...follow, role: 'student' }), null);
  assert.equal(J.brief({ ...follow, responses: { bank: answers.bank } }), null);
  assert.equal(
    J.brief({ ...follow, responses: { ...answers, bank: { ...answers.bank, answer: ' ' } } }),
    null,
  );
  assert.equal(
    J.brief({
      ...follow,
      responses: {
        ...answers,
        finance: { ...answers.finance, follow: { question: 'x', answer: 'a'.repeat(2001) } },
      },
    }),
    null,
  );
  let failOnce = true,
    revokeWhileGenerating = false;
  const traces = [];
  const oldFetch = global.fetch;
  process.env.AI_GATEWAY_API_KEY = 'test';
  global.fetch = async (url, options) => {
    const check = require('./gateway-fixture').lookup(url);
    if (check) return check;
    if (url.endsWith('/auth/v1/user'))
      return Response.json({ email: actor.email, id: 'user', email_confirmed_at: '2026-05-01' });
    if (url.includes('/rest/v1/'))
      return Response.json(
        await call(url.split('/rest/v1/')[1], options.method, options.body ? JSON.parse(options.body) : null),
      );
    const { messages } = JSON.parse(options.body);
    assert(!JSON.stringify(messages).includes('private'));
    const input = JSON.parse(messages[1].content);
    calls++;
    traces.push(input);
    let content = JSON.stringify(input.round === 'ask' ? questions : grades);
    if (input.round === 'follow') {
      const item = input.responses[input.role];
      const anchor = failOnce ? 'made up' : item.answer;
      failOnce = false;
      content = JSON.stringify({
        anchor,
        question: 'Comment justifiez-vous ce choix pour ' + input.role + ' ?',
      });
      if (revokeWhileGenerating) grants = [];
    }
    return Response.json({ choices: [{ message: { content } }] });
  };
  const invoke = async (handler, query, payload) => {
    const result = { code: 200 };
    await handler(
      {
        method: payload ? 'POST' : 'GET',
        query,
        body: payload,
        headers: { authorization: 'Bearer unit', 'content-type': 'application/json' },
      },
      {
        setHeader() {},
        status(code) {
          result.code = code;
          return this;
        },
        json(data) {
          result.data = data;
        },
        end() {},
      },
    );
    return result;
  };
  try {
    assert.equal((await invoke(field, { tools: '1' }, req)).code, 403);
    assert.equal((await invoke(field, { activity: '1' })).code, 403);
    assert.equal((await invoke(field, { defense: '1', id: projectId })).code, 200);
    assert.equal((await invoke(field, { defense: '1', id: 'different' })).code, 403);
    assert.equal((await invoke(api, {}, { ...body, projectId: 'different' })).code, 403);
    actor = other;
    assert.equal((await invoke(api, {}, body)).code, 403);
    actor = assigned;
    assert.deepEqual((await invoke(api, {}, body)).data.questions, questions);
    assert.equal((await invoke(api, {}, { ...body, round: 'grade', responses: answers })).data.average, 14);
    await tools.permissions(call, admin, { scope: 'none', feature: 'jury' });
    assert.equal((await invoke(api, {}, body)).code, 403);
    await tools.permissions(call, admin, { scope: 'none', feature: 'defense' });
    assert.equal((await invoke(field, { defense: '1', id: projectId })).code, 403);
    actor = admin;
    assert.equal((await invoke(api, {}, body)).code, 200);
    assert.equal(calls, 3);
    actor = assigned;
    assert.equal((await invoke(api, {}, follow)).code, 403);
    await tools.permissions(call, admin, req);
    assert.equal((await invoke(api, {}, { ...follow, projectId: 'wrong-project' })).code, 403);
    assert.equal((await invoke(api, {}, { ...follow, role: 'other' })).code, 400);
    assert.equal(calls, 3);
    for (const role of roles) {
      const result = await invoke(api, {}, { ...follow, role });
      assert.equal(result.code, 200);
      assert.equal(result.data.anchor, 'My answer');
      assert.equal(traces.at(-1).role, role);
      assert(!traces.at(-1).responses[role].follow);
    }
    assert.equal(calls, 9); // the invalid first excerpt was retried on the fallback model
    const grade = { ...body, round: 'grade', responses: followAnswers };
    assert.equal((await invoke(api, {}, grade)).data.average, 14);
    assert.equal(traces.at(-1).responses.bank.follow.answer, 'Détail bank');
    revokeWhileGenerating = true;
    assert.equal((await invoke(api, {}, follow)).code, 403);
    revokeWhileGenerating = false;
    await tools.permissions(call, admin, req);
    for (let i = 6; i < 10; i++) assert.equal((await invoke(api, {}, follow)).code, 200);
    assert.equal((await invoke(api, {}, follow)).code, 429);
    assert.equal((await invoke(api, {}, grade)).code, 200);
  } finally {
    global.fetch = oldFetch;
  }
  console.log(
    '18 studies + future project, five shocks, traceability, independent grants, adaptive bilingual jury, grading and stage checks passed',
  );
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
