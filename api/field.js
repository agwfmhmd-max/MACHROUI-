'use strict';
const { identity } = require('../server/access');
const { rest } = require('../server/projects');
const { field, respond, publicTeam } = require('../server/field');
const { SUPABASE_ANON_KEY } = require('../site-config');
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'private, no-store');
  if (!['GET', 'POST'].includes(req.method)) return res.status(405).end();
  const post = req.method === 'POST';
  if (post && (!/^application\/json\b/i.test(req.headers['content-type']) || !req.body))
    return res.status(400).end();
  const body = post ? req.body : null;
  try {
    if (!post && req.query.team === 'active' && req.query.slug === undefined) {
      const members = await publicTeam(rest('Bearer ' + SUPABASE_ANON_KEY));
      return res.json({ members });
    }
    if (req.query.slug !== undefined) {
      const device = (req.headers.cookie || '').match(/(?:^|;\s*)mr_field=([a-f0-9-]{36})(?:;|$)/)?.[1];
      const value = await respond(
        rest('Bearer ' + SUPABASE_ANON_KEY),
        req.query.slug,
        body,
        undefined,
        device,
      );
      if (!post && value.once && !device)
        res.setHeader(
          'Set-Cookie',
          'mr_field=' +
            require('node:crypto').randomUUID() +
            '; Max-Age=31536000; Path=/api/field; SameSite=Lax; HttpOnly; Secure',
        );
      return res.json(value);
    }
    const user = await identity(req);
    if (!user) return res.status(401).json({ error: 'auth' });
    const call = rest(req.headers.authorization);
    if (req.query.tools === '1') {
      const { permissions } = require('../server/tools');
      return res.json({ tools: await permissions(call, user, body) });
    }
    if (!post && req.query.activity === '1')
      return res.json({ activity: await require('../server/tools').activity(call, user) });
    if (!post && req.query.defense === '1') {
      const id = req.query.id;
      await require('../server/tools').allow(call, user, 'defense', id);
      const summary = await field(call, user.admin, id, { id, market: '1' }, null, undefined, true);
      return res.json({
        id,
        participants: summary.participants ?? 0,
        questions: summary.questions || [],
        rows: summary.rows || [],
      });
    }
    if (!post && req.query.manage !== undefined) {
      const handle = req.query.manage;
      if (typeof handle !== 'string' || !/^[a-z0-9][a-z0-9-]{1,79}$/.test(handle))
        return res.status(400).end();
      const [f] = await call('machroui_fields?select=pid&slug=eq.' + handle);
      if (!f) return res.status(403).end();
      return res.json({ id: f.pid, admin: user.admin });
    }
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
      .status([400, 401, 403, 404, 409, 413, 422, 423, 428, 429].includes(e.code) ? e.code : 503)
      .json({ error: e.code === 401 ? 'revoked' : 'field' });
  }
};
