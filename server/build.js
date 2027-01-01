'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const assets = [
  'assets.js',
  'auth.js',
  'docs-common.js',
  'engine.js',
  'extras.js',
  'favicon.svg',
  'hypdb.js',
  'index.html',
  'logo.svg',
  'methods.js',
  'pptx-fx.js',
  'pptx.js',
  'report.js',
  'stats.js',
  'study.js',
  'wordexport.js',
  'site-config.js',
  'vendor',
  'atelier',
];
fs.mkdirSync('dist', { recursive: true });
for (const name of assets) fs.cpSync(name, 'dist/' + name, { recursive: true });
require('./web')().then(()=>console.log('MACHROUI • site ready')).catch(e=>{console.error(e);process.exitCode=1;});
async function verifyPreview() {
  const { database, pathFor } = require('./database.js');
  const { del } = require('@vercel/blob');
  global.ResearchModel = require('../atelier/model.js');
  const sample = ResearchModel.create('takaful', 'fr');
  const key = 'test-' + randomUUID();
  let written = false;
  try {
    const saved = await database(key, [{ id: 'check-1', rev: 0, study: sample }]);
    written = true;
    assert.equal(saved[0].rev, 1);
    const update = await database(key, [{ id: 'check-1', rev: 1, study: { ...sample, sample: 178 } }]);
    assert.equal(update[0].rev, 2);
    const again = await database(key, null);
    assert.equal(again[0].study.sample, 178);
    console.log('MACHROUI • private DB round-trip OK');
  } finally {
    if (written) await del(pathFor(key));
  }
  // Exercise the AI contract with synthetic data only. Deploys must never run inference.
  require('node:child_process').execFileSync(process.execPath, ['tests/allowance.test.js'], {stdio:'inherit'});
}
if (process.env.VERCEL_ENV === 'preview' && process.env.MACHROUI_SMOKE === '1') {
  verifyPreview().catch((e) => {
    console.error(
      'MACHROUI check failed:',
      e.name,
      /^(gateway-\d+|configuration|format)$/.test(e.message) ? e.message : 'validation',
      e.stack
        ?.split('\n')
        .find((l) => l.includes('/server/'))
        ?.slice(-110),
    );
    process.exitCode = 1;
  });
}

/* Diagnostic preview only. Verify that the project can read its current
 * standard grant through the same credit check as the app. No inference,
 * billing changes, user queries or response bodies in the build logs. */
if (process.env.VERCEL_ENV === 'preview') {
  (async () => {
    const allowance = require('./allowance');
    const token = await require('./gateway').token();
    const info = await allowance.read(token);
    const match = typeof process.env.VERCEL_PROJECT_ID === 'string'
      && process.env.VERCEL_PROJECT_ID.startsWith('prj_')
      && info.key && (info.balance + info.used).toFixed(8) === '5.00000000'
      && info.balance > 0 && info.balance <= 5;
    if (!match) throw Error('Credit verification inconclusive');
    console.log('MACHROUI • read-only grant consistency check passed');
  })().catch(() => {
    console.error('MACHROUI • read-only grant consistency check inconclusive');
    process.exitCode = 1;
  });
}
