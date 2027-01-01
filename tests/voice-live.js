// Optional integration exercise with synthetic sentences only. Never record or log a member's voice.
'use strict';
const assert = require('node:assert/strict');
const { brief, generate } = require('../server/jury-voice');
async function check() {
  for (const [lang, role, text, word] of [
    [
      'fr',
      'finance',
      'Comment financez-vous les équipements du projet solaire ?',
      /solaire|projet|[ée]quipement/i,
    ],
    ['ar', 'marketing', 'كيف تختبرون الطلب على الطاقة الشمسية في موريتانيا؟', /الطاقة|الشمسي|موريتاني/],
  ]) {
    const clip = await generate(brief({ action: 'speak', lang, role, text }));
    const data = brief({ action: 'transcribe', lang, ...clip });
    assert(data);
    const answer = await generate(data);
    assert(word.test(answer.text));
    console.log('Speech round trip passed', lang);
  }
}
check().catch((e) => {
  console.error(e.name, /^gateway-\d+$/.test(e.message) ? e.message : 'speech contract');
  process.exitCode = 1;
});
