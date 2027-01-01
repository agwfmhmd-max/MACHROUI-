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
  reserve,
  model,
  instructions,
  brief,
  contract,
  name,
  temperature,
  max_tokens,
  timeout,
}) {
  await require('./allowance').requireFree(token, model);
  await reserve?.();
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
  if (!response.ok) throw Error('gateway-' + response.status);
  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw Error('format');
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
