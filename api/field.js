'use strict';
const { identity } = require('../server/access');
const { rest } = require('../server/projects');
const { field, respond } = require('../server/field');
const { SUPABASE_ANON_KEY } = require('../site-config');
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'private, no-store');
  if (!['GET', 'POST'].includes(req.method)) return res.status(405).end();
  const post = req.method === 'POST';
  if (post && (!/^application\/json\b/i.test(req.headers['content-type']) || !req.body))
    return res.status(400).end();
  const body = post ? req.body : null;
  try {
    if (req.query.slug !== undefined)
      return res.json(await respond(rest('Bearer ' + SUPABASE_ANON_KEY), req.query.slug, body));
    const user = await identity(req);
    if (!user) return res.status(401).json({ error: 'auth' });
    const call = rest(req.headers.authorization);
    if (req.query.features === '1') {
      if (post && (!user.admin || typeof body.assistant !== 'boolean')) return res.status(403).end();
      const [flags] = await call(
        'machroui_features?select=assistant&singleton=eq.true',
        post ? 'PATCH' : 'GET',
        post ? { assistant: body.assistant } : undefined,
      );
      return res.json({ assistant: flags?.assistant === true });
    }
    return res.json(await field(call, user.admin, req.query.id, req.query, body));
  } catch (e) {
    return res
      .status([400, 401, 403, 404, 409, 413].includes(e.code) ? e.code : 503)
      .json({ error: e.code === 401 ? 'revoked' : 'field' });
  }
};
