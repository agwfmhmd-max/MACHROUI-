'use strict';
const { getVercelOidcToken } = require('@vercel/oidc');
async function token() {
  let token = process.env.AI_GATEWAY_API_KEY;
  if (!token) {
    try {
      token = await getVercelOidcToken();
    } catch {
      throw Error('configuration');
    }
  }
  if (!token) throw Error('configuration');
  return token;
}
async function json({
  token,
  policy,
  model,
  instructions,
  brief,
  contract,
  name,
  temperature,
  max_tokens,
  timeout,
}) {
  // A device completion is untrusted input. It must pass the same feature parser and
  // access checks as a cloud completion. It never enters the provider retry path.
  if (policy?.deviceOutput != null) return parse(policy.deviceOutput);
  const onDevice = (review) =>
    Object.assign(Error('gateway-402'), {
      code: 402,
      review,
      deviceTask: { instructions, brief, contract, temperature, limit: max_tokens },
    });
  try {
    await require('./allowance').authorize(token, model, policy);
  } catch (error) {
    if (error.message === 'gateway-402') throw onDevice(error.review);
    throw error;
  }

  const response = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', {
    method: 'POST',
    redirect: 'error',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(timeout),
    body: JSON.stringify({
      model,
      temperature,
      max_tokens,
      messages: [
        { role: 'system', content: instructions },
        { role: 'user', content: JSON.stringify(brief) },
      ],
      response_format: {
        type: 'json_schema',
        json_schema: { name, strict: true, schema: contract },
      },
    }),
  });
  if (response.status === 402) throw onDevice(await require('./allowance').paymentRequired(policy, model));
  if (!response.ok) throw Error('gateway-' + response.status);
  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  return parse(content);
}
function parse(content) {
  if (typeof content !== 'string' || !content) throw Error('format');
  let draft;
  try {
    draft = JSON.parse(content.trim().replace(/^\x60{3}(?:json)?\s*|\s*\x60{3}$/gi, ''));
  } catch {
    throw Error('format');
  }
  if (!draft || typeof draft !== 'object') throw Error('format');
  return draft;
}
module.exports = { token, json };
