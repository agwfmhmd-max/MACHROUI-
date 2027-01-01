'use strict';
// Synthetic provider metadata only. Never forward test requests to a real account.
const credit = () => ({ balance: '4.12', total_used: '0.88', token_pass: null });
function lookup(url) {
  if (url === 'https://ai-gateway.vercel.sh/v1/credits') return Response.json(credit());
  if (url.endsWith('/rpc/machroui_review_ai')) return Response.json('free');
}
module.exports = { credit, lookup, policy: { check: async () => 'free' } };
