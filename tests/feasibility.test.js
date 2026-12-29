'use strict';
const assert = require('node:assert/strict');
const M = (global.ResearchModel = require('../atelier/model.js'));
require('../atelier/output.js');
const O = global.ResearchOutput;
function near(a, b) {
  assert(Math.abs(a - b) < 1e-5, `${a} differs from ${b}`);
}
const base = M.create('takaful', 'fr');
assert.equal(M.scenarios(base)[1].years[0], 135000);
assert.deepEqual(M.scenarios(M.create('solar', 'fr')), []);
near(M.yieldRate(100, [110]), 0.1);
near(M.yieldRate(100, [90]), -0.1);
assert.equal(M.yieldRate(100, [30, -90, 200]), null);
for (const lang of ['fr', 'ar']) {
  for (const kind of ['takaful', 'mobile', 'custom']) {
    const p = M.create(kind, lang, { title: 'Soutien', offer: 'Aide', audience: 'Artisans', problem: 'Accès' });
    p.plan = {
      ...M.plan(p),
      tax: 20,
      inflation: 3,
      working: 30000,
      borrowing: 35,
      term: 3,
      interest: 4,
      shock: 10,
      staff: 5000,
    };
    p.strategy = { pest0: 'Zone pilote', score0: '2' };
    p.checks = [true, false, false, false, false];
    assert(M.valid(p));
    const before = JSON.stringify(p);
    const s = M.scenarios(p);
    for (const r of s) {
      assert.equal(r.monthly.length, 60);
      near(
        r.annual.reduce((v, y) => v + y.principal, 0),
        r.loan,
      );
      near(
        r.annual.reduce((v, y) => v + y.discounted, -r.initial),
        r.npv,
      );
      near(
        r.monthly.at(-1).cumulative,
        r.years.reduce((v, y) => v + y, -r.initial),
      );
      near(
        r.monthly.at(-1).equity,
        r.annual.reduce((v, y) => v + y.owners, r.loan - r.initial),
      );
      if (r.irr != null)
        near(
          r.years.reduce((v, x, i) => v + x / (1 + r.irr) ** (i + 1), -r.initial),
          0,
        );
    }
    const sensitivity = M.sensitivity(p);
    near(sensitivity.grid[1][2], s[1].npv);
    assert(sensitivity.rows.every((x, i, a) => !i || a[i - 1].impact >= x.impact));
    assert(sensitivity.rows.find((x) => x.key === 'price').up > s[1].npv);
    assert(sensitivity.rows.find((x) => x.key === 'cost').up < s[1].npv);
    const report = O.sections(p);
    const all = JSON.stringify(report);
    for (const v of ['PESTEL', 'SWOT', 'VAN', 'TRI', 'Zone pilote']) assert(all.includes(v));
    assert(!/NaN|Infinity|undefined|PAYG/.test(all));
    assert.equal(report.find((x) => x.group === 'monthly').table.length, 61);
    assert.equal(JSON.stringify(p), before);
    assert(!M.valid({ ...p, plan: { term: 0 } }));
    assert(!M.valid({ ...p, strategy: { score0: '4' } }));
  }
}
console.log('Feasibility: annual/monthly reconciliation, VAN, TRI, sensitivity, strategy and reports OK');
