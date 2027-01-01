'use strict';
const { identity } = require('../server/access.js');
const { ballots } = require('../server/surveys');
const { projects, rest } = require('../server/projects.js');
const { rowsOK } = require('../server/database.js');
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'private, no-store');
  if (!['GET', 'POST'].includes(req.method)) return res.status(405).json({ error: 'method' });
  try {
    const id = await identity(req);
    if (!id) return res.status(401).json({ error: 'auth' });
    if (req.method === 'GET' && req.query?.ballots)
      return res
        .status(200)
        .json(await ballots(rest(req.headers.authorization), req.query.ballots, Number(req.query.offset)));
    const rows = req.method === 'POST' ? req.body?.changes : null;
    if (req.method === 'POST' && !req.body?.action && !rowsOK(rows))
      return res.status(400).json({ error: 'invalid' });
    const query = rest(req.headers.authorization);
    const [saved, flags, fields, rights, campus, pending] = await Promise.all([
      projects(id, req.headers.authorization, req.method === 'POST' ? req.body : null),
      query('machroui_features?select=assistant').catch(() => []),
      query('machroui_fields?select=pid,total,edition,enabled').catch(() => []),
      id.admin
        ? null
        : require('../server/tools')
            .permissions(query, id)
            .catch(() => ({})),
      id.admin
        ? null
        : require('../server/campus')
            .rights(query)
            .catch(() => ({})),
      id.admin ? query('rpc/machroui_review_ai', 'POST', { command: 'count' }).catch(() => null) : null,
    ]);
    if (id.admin && Number.isSafeInteger(pending)) saved.pendingAI = pending;
    if (!id.admin) saved.tools = { ...rights, ...campus };
    saved.assistant = flags[0]?.assistant === true;
    saved.fieldCounts = fields.filter((f) => saved.rows.some((r) => r.id === f.pid));
    return res.status(200).json(saved);
  } catch (e) {
    if (e.code === 401 && e.message === 'revoked') return res.status(401).json({ error: 'revoked' });
    const code = [400, 401, 403, 409, 413].includes(e.code) ? e.code : 503;
    console.warn('MACHROUI database', code, e.name);
    return res.status(code).json({ error: code === 409 ? 'conflict' : 'storage' });
  }
};
