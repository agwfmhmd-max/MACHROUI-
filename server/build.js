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
console.log('MACHROUI • site ready');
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

// Temporary integration check for this feature preview only, never expose a diagnostic endpoint.
if(process.env.VERCEL_ENV==='preview' && process.env.VERCEL_GIT_COMMIT_REF==='feature/machroui-projects'){
 (async()=>{
   global.ResearchModel=require('../atelier/model');
   require('../atelier/assistant');
   const {generate}=require('./generate');
   global.MachrouiCloud={request:async(_,body)=>({draft:await generate(body,true)})};
   const p=await ResearchAI.dossier({title:'Collecte et recyclage du plastique à Nouakchott',kind:'custom',lang:'fr'});
   assert(ResearchModel.valid(p) && p.questions.length===6 && p.workflow);
   assert(p.sources.includes('https://'));
   console.log('Live research contract verified');
 })().catch(e=>{console.error('Live research failed',e.name);process.exitCode=1;});
}
