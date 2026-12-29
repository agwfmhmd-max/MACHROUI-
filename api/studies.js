'use strict';
const { supervisor } = require('../server/access.js');
const { store } = require('../server/studies.js');
const { rowsOK } = require('../server/database.js');
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'private, no-store');
  if (!['GET', 'POST'].includes(req.method)) return res.status(405).json({ error: 'method' });
  try {
    const id = await supervisor(req);
    if (!id) return res.status(401).json({ error: 'auth' });
    const rows = req.method === 'POST' ? req.body?.changes : null;
    if (req.method === 'POST' && !rowsOK(rows)) return res.status(400).json({ error: 'invalid' });
    const saved = await store(id, req.headers.authorization, rows);
    return res.status(200).json({ rows: saved, storage: 'supabase' });
  } catch (e) {
    if (e.code === 401 && e.message === 'revoked') return res.status(401).json({ error: 'revoked' });
    const code = [400, 401, 403, 409, 413].includes(e.code) ? e.code : 503;
    console.warn('MACHROUI database', code, e.name);
    return res.status(code).json({ error: code === 409 ? 'conflict' : 'storage' });
  }
};
