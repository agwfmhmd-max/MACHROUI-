'use strict';
// Synthetic provider metadata only. Never forward test requests to a real account.
const { textModels, voiceModels } = require('../server/allowance');
const freeAccount = () => ({
  request_context_availability: { http: { status: 'available' } },
  data: [
    ...[...textModels, ...Object.values(voiceModels)].map((id) => ({
      id,
      model_eligibility: { status: 'eligible', evaluated_runtime: 'http' },
    })),
    {
      id: 'fixture/premium',
      model_eligibility: {
        status: 'ineligible',
        evaluated_runtime: 'http',
        reason: 'model_not_available_on_free_tier',
      },
    },
  ],
});
const credit = () => ({ balance: '4.12', total_used: '0.88', token_pass: null });
function lookup(url) {
  if (url === 'https://ai-gateway.vercel.sh/v1/credits') return Response.json(credit());
  if (url === 'https://ai-gateway.vercel.sh/v1/models?include_availability')
    return Response.json(freeAccount());
}
module.exports = { freeAccount, credit, lookup };
