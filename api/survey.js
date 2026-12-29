'use strict';
const { participate } = require('../server/surveys');
const { rest } = require('../server/projects');
const { SUPABASE_ANON_KEY } = require('../site-config');
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'private, no-store');
  if (!['GET', 'POST'].includes(req.method)) return res.status(405).end();
  const post = req.method === 'POST';
  if (post && (!/^application\/json\b/i.test(req.headers['content-type']) || !req.body))
    return res.status(400).end();
  try {
    const data = await participate(
      rest('Bearer ' + SUPABASE_ANON_KEY),
      req.query.code,
      post ? req.body : null,
    );
    res.status(200).json(data);
  } catch (e) {
    res.status([400, 404, 409].includes(e.code) ? e.code : 503).json({ error: 'survey' });
  }
};
