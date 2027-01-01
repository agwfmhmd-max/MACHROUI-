'use strict';
const assert = require('node:assert/strict');
const E = require('../engine'),
  M = require('../atelier/model'),
  L = require('../atelier/lab');
const X = require('../atelier/experiments'),
  office = require('../atelier/office-check');
const { endpoint, guard, rights } = require('../server/campus');
const api = require('../api/assistant'),
  config = require('../site-config');
const solar = E.defaultState();
const projects = ['solar', 'takaful', 'mobile', 'custom'].map((k) =>
  M.create(k, 'fr', { title: 'Atelier', offer: 'Transport', problem: 'Délais', audience: 'Clients' }),
);
projects.push(
  ...require('../server/ideas')
    .missing([], [])
    .map((x) => x.study),
);
for (const title of ['Transport', 'مبادرة طبية', 'Projet futur', 'Plateforme', 'إعادة التدوير'])
  projects.push(M.create('custom', 'ar', { title, offer: title, problem: 'تكلفة', audience: 'العملاء' }));
async function run() {
  assert.equal(projects.length, 23);
  const initial = JSON.stringify([solar, projects]);
  for (const p of projects) {
    const model = X.build(M, E, L, p, solar);
    const a = model.run();
    assert.equal(a.npv, L.project(p, solar).npv);
    const result = await model.monte([0, 0, 0, 0], 15, () => true);
    assert.equal(result.median, a.npv);
    const bounds = model.base.map((v, i) => v * (i < 2 ? 1.15 : 0.92));
    const { best, count } = model.optimize(bounds);
    assert.ok(count > 0 && best && best.price <= bounds[0] + 0.01 && best.volume <= bounds[1] + 0.51);
    if (!model.sun) assert(M.valid({ ...p, params: best.params, simulation: { stage: 0 } }));
    const c = L.context(p, solar, 'fr', 5);
    for (const feature of ['oral', 'group', 'speech', 'coach', 'bank', 'gaps']) {
      const prepared = require('../server/practice').prepare({
        context: c,
        feature,
        action: feature === 'speech' ? 'review' : 'generate',
        answer: 'Mon exposé',
        slide: 'Lancement',
        lang: 'fr',
      });
      assert.ok(prepared, feature);
    }
  }
  assert.equal(initial, JSON.stringify([solar, projects]));
  const m = X.build(M, E, L, projects[0], solar);
  const sims = await m.monte([10, 20, 15, 10], 2000, () => true);
  assert.equal(sims.n, 2000);
  assert.equal(
    sims.bins.reduce((a, b) => a + b),
    2000,
  );
  assert.ok(sims.p5 < sims.median && sims.median < sims.p95);
  assert.equal(X.speech('euh oui oui', 3).wpm, 60);
  assert.equal(X.speech('أنا أنا يعني', 4).repeated, 1);
  const audit = office.audit([['VAN (MRU) 1 250', 'TRI 14,5 %', '15 répondants', 'VAN -2 300']], {
    npv: 1250,
    irr: 0.145,
    count: 15,
  });
  assert.ok(audit[0].hits[0].match && audit[1].hits[0].match && audit[3].hits[0].match);
  assert.equal(audit[0].hits[1].value, -2300);
  const [owner, member] = [
    config.AUTH_USERS.find((u) => u.admin),
    config.AUTH_USERS.find((u) => !u.admin),
  ].map((x, i) => ({ ...x, id: i ? 'student' : 'admin' }));
  const pid = 'template-123';
  let granted = ['oral', 'bank', 'archive'],
    rules = [],
    charge = true,
    calls = 0,
    meter = 0,
    withdraw = false;
  const call = async (path, method, data) => {
    if (path === 'rpc/machroui_available') return granted;
    if (path === 'rpc/machroui_charge') {
      meter++;
      return charge;
    }
    if (path.startsWith('machroui_projects?'))
      return path.endsWith('eq.' + pid) ? [{ id: pid, owner_id: owner.id, kind: 'custom', rev: 2 }] : [];
    if (path.startsWith('machroui_budget?')) return [];
    if (path.startsWith('machroui_access?')) {
      if (method === 'POST') rules.push(data);
      return rules;
    }
    if (path.startsWith('machroui_archive?')) return [];
    throw Error(path);
  };
  const rule = {
    action: 'publish',
    feature: 'oral',
    audience: 'members',
    targets: [member.name],
    starts: null,
    ends: null,
  };
  await assert.rejects(endpoint(call, member, rule), { code: 403 });
  await assert.rejects(endpoint(call, owner, { ...rule, ends: '2026-01-01', starts: '2027-01-01' }), {
    code: 400,
  });
  assert.equal((await endpoint(call, owner, rule)).rules[0].targets[0], member.name);
  assert.equal(rules[0].targets[0], member.email);
  assert.equal((await rights(call, pid)).oral, true);
  await assert.rejects(guard(call, member, 'usage', pid), { code: 403 });
  await assert.rejects(guard(call, member, 'oral', 'other-project'), { code: 403 });
  await assert.rejects(endpoint(call, member, { action: 'budget' }), { code: 403 });
  assert.deepEqual(
    (await endpoint(call, member, { action: 'versions', feature: 'archive', id: pid })).rows,
    [],
  );
  const old = global.fetch;
  process.env.AI_GATEWAY_API_KEY = 'test';
  process.env.MACHROUI_TRACK = '1';
  global.fetch = async (url, opts) => {
    const check = require('./gateway-fixture').lookup(url);
    if (check) return check;
    if (url.endsWith('/auth/v1/user'))
      return Response.json({ email: member.email, id: member.id, email_confirmed_at: '2026-01-01' });
    if (url.includes('/rest/v1/'))
      return Response.json(
        await call(url.split('/rest/v1/')[1], opts.method, opts.body && JSON.parse(opts.body)),
      );
    const obj = JSON.parse(opts.body);
    assert(!opts.body.includes('not-shared'));
    calls++;
    if (withdraw) granted = [];
    const result = obj.response_format.json_schema.schema.properties.score
      ? { score: 18, feedback: 'Correct', improvement: 'Clarifier' }
      : { text: 'Quelle hypothèse ?' };
    return Response.json({ choices: [{ message: { content: JSON.stringify(result) } }] });
  };
  const invoke = async (patch = {}) => {
    const body = {
      projectId: pid,
      context: L.context(projects[0], solar, 'ar', 7),
      feature: 'oral',
      mode: 'practice',
      lang: 'ar',
      action: 'generate',
      recording: 'not-shared',
      ...patch,
    };
    const res = {
      setHeader() {},
      status(n) {
        this.code = n;
        return this;
      },
      json(d) {
        this.result = d;
      },
    };
    await api({ method: 'POST', headers: { authorization: 'Bearer mock' }, body }, res);
    return res;
  };
  try {
    assert.equal((await invoke({ feature: 'coach' })).code, 400);
    assert.equal((await invoke({ feature: 'group' })).code, 403);
    assert.equal((await invoke({ projectId: 'wrong-project' })).code, 403);
    assert.equal(
      (
        await invoke({
          mode: 'practice-voice',
          action: 'speak',
          text: 'hello',
          role: 'finance',
          feature: 'market',
        })
      ).code,
      403,
    );
    assert.equal(calls, 0);
    assert.equal(meter, 0);
    assert.equal((await invoke()).code, 200);
    charge = false;
    assert.equal((await invoke()).code, 429);
    assert.equal(calls, 1);
    charge = true;
    granted.push('coach');
    assert.equal(
      (await invoke({ feature: 'coach', action: 'review', answer: 'Présentation' })).result.score,
      18,
    );
    withdraw = true;
    assert.equal((await invoke()).code, 403);
    assert.equal(meter, 4);
  } finally {
    global.fetch = old;
    delete process.env.MACHROUI_TRACK;
  }
  console.log(
    'Campus: 23 model variants, 2,000 draws, slide feedback, authorization, revocation, usage and document checks OK',
  );
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
