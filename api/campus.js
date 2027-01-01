'use strict';
const { identity } = require('../server/access');
const { rest } = require('../server/projects');
const { endpoint } = require('../server/campus');
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'private, no-store');
  if (req.method !== 'POST' || !req.body || !/^application\/json\b/i.test(req.headers['content-type']))
    return res.status(400).end();
  try {
    const user = await identity(req);
    if (!user) return res.status(401).json({ error: 'auth' });
    return res.json(await endpoint(rest(req.headers.authorization), user, req.body));
  } catch (e) {
    return res
      .status([400, 401, 403, 404, 409, 429].includes(e.code) ? e.code : 503)
      .json({ error: e.code === 401 ? 'revoked' : 'campus' });
  }
};
