'use strict';
// A private SQLite file for each verified account. Compare the store ETag and
// each study revision before writing. Never replace a newer database snapshot.
const { DatabaseSync } = require('node:sqlite');
const { mkdtempSync, writeFileSync, readFileSync, unlinkSync, rmdirSync, existsSync } = require('node:fs');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const { get, put, BlobPreconditionFailedError } = require('@vercel/blob');
const { valid } = require('../atelier/model.js');
const invalid = (code) => Object.assign(new Error('study database'), { code });
const pathFor = (id) => 'machroui/v1/' + id + '.sqlite';
function rowsOK(rows) {
  return (
    Array.isArray(rows) &&
    rows.length > 0 &&
    rows.length <= 500 &&
    new Set(rows.map((x) => x?.id)).size === rows.length &&
    rows.every(
      (x) =>
        x &&
        typeof x.id === 'string' &&
        /^[a-z0-9-]{5,80}$/i.test(x.id) &&
        Number.isSafeInteger(x.rev) &&
        x.rev >= 0 &&
        valid(x.study),
    )
  );
}
function transact(bytes, updates) {
  const dir = mkdtempSync(join(tmpdir(), 'machroui-')),
    file = join(dir, 'studies.db');
  let db;
  try {
    if (bytes) writeFileSync(file, bytes);
    db = new DatabaseSync(file);
    if (!bytes)
      db.exec(
        'CREATE TABLE studies (id TEXT PRIMARY KEY, revision INTEGER NOT NULL, content TEXT NOT NULL CHECK(json_valid(content)), saved_at TEXT NOT NULL) STRICT',
      );
    if (updates) {
      if (!rowsOK(updates)) throw invalid(400);
      const current = db.prepare('SELECT revision FROM studies WHERE id=?');
      const write = db.prepare(
        "INSERT INTO studies VALUES(?,?,?,datetime('now')) ON CONFLICT(id) DO UPDATE SET revision=excluded.revision,content=excluded.content,saved_at=excluded.saved_at",
      );
      db.exec('BEGIN');
      for (const row of updates) {
        if ((current.get(row.id)?.revision ?? 0) !== row.rev) throw invalid(409);
        write.run(row.id, row.rev + 1, JSON.stringify(row.study));
      }
      db.exec('COMMIT');
    }
    const rows = db
      .prepare('SELECT id,revision AS rev, content FROM studies ORDER BY rowid')
      .all()
      .map((r) => ({ id: r.id, rev: r.rev, study: JSON.parse(r.content) }));
    if (rows.length > 500 || Buffer.byteLength(JSON.stringify(rows)) > 3800000) throw invalid(413);
    db.close();
    db = null;
    return { rows, bytes: updates ? readFileSync(file) : null };
  } finally {
    db?.close();
    for (const suffix of ['', '-journal', '-wal', '-shm'])
      if (existsSync(file + suffix)) unlinkSync(file + suffix);
    rmdirSync(dir);
  }
}
async function database(id, updates) {
  const path = pathFor(id);
  const previous = await get(path, { access: 'private', useCache: false });
  if (previous && previous.statusCode !== 200) throw invalid(503);
  if (!previous && !updates) return [];
  const data = previous ? Buffer.from(await new Response(previous.stream).arrayBuffer()) : null;
  const result = transact(data, updates);
  if (updates) {
    if (previous && !previous.blob.etag) throw invalid(503);
    try {
      await put(path, result.bytes, {
        access: 'private',
        addRandomSuffix: false,
        contentType: 'application/vnd.sqlite3',
        ...(previous ? { ifMatch: previous.blob.etag, allowOverwrite: true } : { allowOverwrite: false }),
      });
    } catch (e) {
      if (e instanceof BlobPreconditionFailedError || /already exists/i.test(e.message)) throw invalid(409);
      throw e;
    }
  }
  return result.rows;
}
module.exports = { database, transact, rowsOK, pathFor };
