'use strict';
const assert = require('node:assert/strict');
const { randomBytes, randomUUID } = require('node:crypto');
const { prepareStore } = require('../server/studies.js');
const { generate } = require('../server/generate.js');
const M = require('../atelier/model.js');
const first = randomUUID(),
  second = randomUUID(),
  auth = 'Bearer test';
const key = randomBytes(32),
  db = new Map();
const archive = [{ id: 'archive-a', study: M.create('takaful', 'fr'), rev: 3 }];
const snapshot = structuredClone(archive);
const request = async (url, init) => {
  assert.equal(url.pathname, '/rest/v1/payg_hypotheses');
  assert.equal(init.headers.Authorization, auth);
  const body = init.body && JSON.parse(init.body);
  const id = body?.project_key || url.searchParams.get('project_key').slice(3);
  assert([first, second].some((account) => id === 'machroui:studies:v1:' + account));
  if (init.method === 'POST') assert(!db.has(id));
  if (init.method === 'PATCH') {
    assert.equal(url.searchParams.get('state->>generation'), 'eq.' + db.get(id).generation);
    assert(!body.project_key);
  }
  if (body) db.set(id, body.state);
  return Response.json(db.has(id) ? [{ state: db.get(id) }] : []);
};
const store = prepareStore({
  request,
  getKey: async () => key,
  old: async (id, updates) => {
    assert.equal(updates, null);
    return id === first ? archive : [];
  },
});
async function run() {
  assert.deepEqual(await store(first, auth, null), snapshot);
  assert.deepEqual(await store(second, auth, null), []);
  const p = M.create('mobile', 'ar');
  const newRows = [{ id: 'mobile-1', study: p, rev: 0 }];
  const saved = await store(first, auth, newRows);
  assert.equal(saved.length, 2);
  assert.equal(saved[1].rev, 1);
  assert.deepEqual(await store(first, auth, null), saved);
  assert.deepEqual(await store(second, auth, null), []);
  assert(!JSON.stringify([...db.values()]).includes(p.title));
  await assert.rejects(store(first, auth, newRows), { code: 409 });
  const change = structuredClone(saved[1]);
  change.study.pilot = { ...M.pilot(p).values, failure: 100 };
  assert.equal(M.pilot(change.study).metrics[1][1], '0 MRU');
  await store(first, auth, [change]);
  const latest = await store(first, auth, null);
  assert.equal(latest[1].study.pilot.failure, 100);
  assert.equal(latest[1].rev, 2);
  assert.deepEqual(latest[0], snapshot[0]);
  assert.deepEqual(archive, snapshot);
  const taka = M.create('takaful', 'fr');
  assert(Number(M.pilot(taka).metrics[0][1]) > 0);
  assert.equal(M.pilot({ ...taka, pilot: { index: 90 } }).metrics[0][1], '0');
  const priorFetch = global.fetch,
    models = [];
  const draft = {
    objective: 'Objectif',
    method: 'Méthode',
    technical: 'Technique',
    risk: 'Risques',
    budget: 'Budget ?',
    feedback: 'Avis ?',
  };
  for (const k of ['need', 'demand', 'access', 'barrier']) draft[k] = { indicator: k, question: k + ' ?' };
  process.env.AI_GATEWAY_API_KEY = 'unit-test';
  try {
    global.fetch = async (url, opts) => {
      const check = require('./gateway-fixture').lookup(url);
      if (check) return check;
      const data = JSON.parse(opts.body);
      models.push(data.model);
      assert(!('answers' in JSON.parse(data.messages[1].content)));
      return Response.json({
        choices: [
          {
            message: {
              content: JSON.stringify(models.length === 1 ? { ...draft, feedback: draft.budget } : draft),
            },
          },
        ],
      });
    };
    assert.deepEqual(await generate(taka,false,require('./gateway-fixture').policy), draft);
    assert.equal(new Set(models).size, 2);
  } finally {
    global.fetch = priorFetch;
    delete process.env.AI_GATEWAY_API_KEY;
  }
  console.log('Supabase contract, archive, revisions, account isolation, project simulations and AI retry OK');
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
