'use strict';
const assert = require('node:assert/strict');
const M = (global.ResearchModel = require('../atelier/model.js'));
require('../atelier/cloud.js');
require('../atelier/assistant.js');
const { transact, rowsOK } = require('../server/database.js');
const { sanitize } = require('../server/generate.js');
const C = global.MachrouiCloud;
const p = M.create('takaful', 'ar');
let db = C.prepare({ items: [M.create('solar', 'ar'), p], active: 1 });
assert.equal(C.changes(db).length, 0);
db.items[1].sample = 178;
db.sync = C.change(db, 1, false);
const saved = transact(null, C.changes(db));
assert.equal(saved.rows.length, 1);
assert.equal(saved.rows[0].rev, 1);
db = C.merge(db, saved.rows).next;
assert.equal(C.changes(db).length, 0);
const second = C.merge(
  C.prepare({ items: [M.create('solar', 'ar'), M.create('takaful', 'ar')], active: 0 }),
  saved.rows,
).next;
assert.equal(second.items[1].sample, 178);
second.items[1].sample = 300;
second.sync = C.change(second, 1, false);
const updated = transact(saved.bytes, C.changes(second));
assert.equal(updated.rows[0].rev, 2);
db.items[1].sample = 500;
db.sync = C.change(db, 1, false);
assert.throws(
  () => transact(updated.bytes, C.changes(db)),
  (e) => e.code === 409,
);
const merged = C.merge(db, updated.rows);
assert(merged.conflict);
assert.deepEqual(
  merged.next.items.map((x) => x.sample),
  [100, 500, 300],
);
assert.equal(transact(updated.bytes, C.changes(merged.next)).rows.length, 2);
assert(!rowsOK([{ id: 'invalid', rev: 1, study: {} }]));
assert.equal(transact(saved.bytes, null).rows[0].study.sample, 178);
assert.deepEqual(Object.keys(sanitize(p)).sort(), ['audience', 'lang', 'offer', 'problem', 'title']);
assert.equal(sanitize({ lang: 'fr' }), null);
async function verify() {
  const old = global.fetch;
  let body;
  global.PaygAuth = {
    user: () => ({ email: 'test@example.invalid' }),
    client: () => ({
      auth: {
        getSession: async () => ({
          data: { session: { access_token: 'unit-test', user: { email: 'test@example.invalid' } } },
        }),
      },
    }),
  };
  {
    let current=C.prepare({items:[M.create('solar','fr')],active:0});
    let server={id:'preset-solar-fr',rev:1,study:current.items[0]};
    const requests=[];
    global.fetch=async(url,options)=>{
      requests.push(options.method);
      if(options.method==='POST'){
        const sent=JSON.parse(options.body).changes[0];
        if(sent.rev!==server.rev)return Response.json({error:'conflict'},{status:409});
        server={...sent,rev:sent.rev+1};
      }
      return Response.json({rows:[server]});
    };
    const sync=C.connect('test@example.invalid',()=>current,next=>{current=next;return true},()=>{});
    await sync.refresh();
    current.items[0].sample=175;
    current.sync=C.change(current,0,false);
    await sync.refresh();
    assert.deepEqual(requests,['GET','POST']);
    assert.equal(server.study.sample,175);
    current.items[0].sample=185;
    current.sync=C.change(current,0,false);
    server={...server,rev:3,study:structuredClone(current.items[0])};
    await sync.refresh();
    assert.deepEqual(requests,['GET','POST','POST','GET']);
    assert.equal(current.sync[0].rev,3);
    assert.deepEqual(C.changes(current),[]);
    sync.close();
  }
  const pair = (k) => ({ indicator: 'Indicateur ' + k, question: 'Question ' + k + ' ?' });
  global.fetch = async (url, opts) => {
    assert.equal(url, '/api/assistant');
    body = JSON.parse(opts.body);
    return Response.json({
      draft: {
        objective: 'O',
        method: 'M',
        technical: 'T',
        risk: 'R',
        need: pair(1),
        demand: pair(2),
        access: pair(3),
        barrier: pair(4),
        budget: 'Budget ?',
        feedback: 'Avis ?',
      },
    });
  };
  const result = await ResearchAI.online(p);
  assert.equal(result.origin, 'ai');
  assert.equal(result.questions.length, 6);
  assert.deepEqual(body, sanitize(p));
  const raw = await (await global.fetch('/api/assistant', { body: '{}' })).json();
  const mixed = ResearchAI.parse(
    JSON.stringify({
      ...raw.draft,
      method: 'Recruter 300 participants',
      budget: 'Quel montant annuel en MRU ? Pourquoi ?',
      feedback: 'Recueillir les observations.',
    }),
    M.create('takaful', 'fr'),
  );
  assert(!mixed.method.includes('300'));
  assert.equal(mixed.questions[4].q, 'Quel montant annuel en MRU ?');
  assert(mixed.questions[5].q.endsWith('?'));
  let refreshed = 0,
    calls = 0;
  const client = global.PaygAuth.client();
  global.PaygAuth.client = () => client;
  client.auth.refreshSession = async () => {
    refreshed++;
    return client.auth.getSession();
  };
  global.fetch = async () =>
    ++calls === 1 ? Response.json({ error: 'auth' }, { status: 401 }) : Response.json({ rows: [] });
  assert.deepEqual((await C.request('studies', null, 'test@example.invalid')).rows, []);
  assert.equal(refreshed, 1);
  global.fetch = async () => Response.json({ error: 'auth' }, { status: 401 });
  await assert.rejects(C.request('studies', null, 'test@example.invalid'), { status: 401 });
  assert.equal(refreshed, 2);
  global.fetch = async () => Response.json({ error: 'revoked' }, { status: 401 });
  await assert.rejects(C.request('studies', null, 'test@example.invalid'), { status: 401, reason: 'revoked' });
  assert.equal(refreshed, 2);
  global.fetch = async () => Response.json({ error_code: 'session_not_found' }, { status: 403 });
  for (const endpoint of ['studies', 'assistant']) {
    let result;
    await require('../api/' + endpoint + '.js')(
      { method: 'POST', headers: { authorization: 'Bearer unit-test' } },
      {
        setHeader() {},
        status(code) {
          assert.equal(code, 401);
          return this;
        },
        json(value) {
          result = value;
        },
      },
    );
    assert.equal(result.error, 'revoked');
  }
  global.fetch = old;
  client.auth.getSession = async () => ({ data: { session: null } });
  let state;
  const missing = C.connect('test@example.invalid', () => db, () => true, (v) => { state = v; });
  await missing.refresh();
  assert.equal(state, 'revoked');
  missing.close();
  for (const endpoint of ['studies', 'assistant']) {
    let status;
    await require('../api/' + endpoint + '.js')(
      { method: 'POST', headers: {} },
      {
        setHeader() {},
        status(s) {
          status = s;
          return this;
        },
        json() {},
      },
    );
    assert.equal(status, 401);
  }
  console.log('MACHROUI • local DB, offline edits, conflicts, AI and account checks passed');
}
verify().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

{
  const fresh=C.prepare({items:[M.create('solar','ar'),M.create('takaful','ar'),M.create('mobile','ar')],active:0});
  const cloudRows=['solar','mobile'].map(kind=>({id:'preset-'+kind+'-fr',study:M.create(kind,'fr'),rev:2}));
  const next=C.reconcile(fresh,{rows:cloudRows,removed:['preset-takaful-fr']}).next;
  assert.equal(next.items.length,2);
  assert.equal(next.sync[next.active].id,'preset-solar-fr');
  assert.equal(C.changes(next).length,0);
}
