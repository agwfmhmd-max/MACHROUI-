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
  const { generate } = require('./generate.js');
  global.ResearchModel = require('../atelier/model.js');
  require('../atelier/assistant.js');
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
  const draft = await generate(sample);
  const project = ResearchAI.parse(JSON.stringify(draft), sample);
  assert.equal(project.questions.length, 6);
  console.log('MACHROUI • AI contract OK');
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

async function verifyDesignProposal() {
  const assistant = require('./survey-design');
  const art = require('../atelier/survey-art');
  const proposal = await assistant.generate({
    description: 'صمم منارة بيضاء فوق أمواج فيروزية تحت قمر ذهبي على خلفية كحلية. شريط تقدم متقطّع.',
    lang:'ar', captions:true
  });
  assert(art.valid(proposal.design));
  assert(proposal.design.layers.length >= 2 && art.drawing(proposal.design.layers).includes('<path'));
  assert(proposal.design.ar.welcome && proposal.design.fr.welcome);
  console.log('MACHROUI validated live AI drawing with bilingual captions');
}
verifyDesignProposal().catch(e => {
  console.error('Design check:', /^(gateway-\d+|configuration|format)$/.test(e.message) ? e.message : 'validation');
  process.exitCode=1;
});
