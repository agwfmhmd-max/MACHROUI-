/* Keep the existing local cache. Missing or divergent server rows never delete drafts. */
(function (root) {
  'use strict';
  const id = () => root.crypto.randomUUID();
  let renewing;
  async function request(endpoint, data, expectedEmail, retry = true, signal) {
    const client = root.PaygAuth?.client();
    const {
      data: { session },
    } = await client.auth.getSession();
    if (
      !session?.access_token ||
      !session.user?.email ||
      session.user.email.toLowerCase() !== (expectedEmail || root.PaygAuth.user()?.email)?.toLowerCase()
    )
      throw Error('auth');
    const timeout = AbortSignal.timeout(endpoint === 'assistant' ? 59000 : 50000);
    if (signal?.aborted) throw signal.reason || Error('aborted');
    const offerDevice =
      endpoint === 'assistant' &&
      !!root.navigator?.gpu &&
      !!root.ResearchAI?.device &&
      !data?.deviceOutput &&
      !['jury-voice', 'practice-voice', 'sources'].includes(data?.mode);
    const response = await fetch('/api/' + endpoint, {
      method: data ? 'POST' : 'GET',
      cache: 'no-store',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
      body: data ? JSON.stringify(offerDevice ? { ...data, offerDevice: true } : data) : undefined,
      signal: signal && AbortSignal.any ? AbortSignal.any([signal, timeout]) : timeout,
    });
    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      let allowDevice =
        offerDevice && response.status === 402 && result.error === 'free_only' && !!result.deviceTask;
      if (
        endpoint === 'assistant' &&
        response.status === 402 &&
        result.review === 'pending' &&
        root.PaygAuth?.isAdmin?.() &&
        root.MachrouiReview &&
        root.PaygAuth.user()?.email === session.user.email
      ) {
        allowDevice = await root.MachrouiReview.open(allowDevice);
      }
      if (allowDevice && root.PaygAuth.user()?.email === session.user.email) {
        const owner = session.user.email;
        const answer = await root.ResearchAI.device(result.deviceTask, owner, signal).catch(() => null);
        if (
          typeof answer === 'string' &&
          answer.trim() &&
          !signal?.aborted &&
          root.PaygAuth.user()?.email === owner
        ) {
          return request(endpoint, { ...data, deviceOutput: answer }, owner, true, signal);
        }
      }
      if (response.status === 401 && result.error === 'revoked') {
        // Another tab may have signed in while the original request was in flight.
        const latest = (await client.auth.getSession()).data.session;
        if (
          retry &&
          latest?.access_token &&
          latest.access_token !== session.access_token &&
          latest.user?.email?.toLowerCase() === session.user.email.toLowerCase()
        ) {
          return request(endpoint, data, session.user.email, false, signal);
        }
        throw Object.assign(Error('revoked'), { status: 401, reason: 'revoked' });
      }
      // Retry only a rejected identity check. The server has not processed the body at this point.
      if (retry && response.status === 401 && result.error === 'auth' && client.auth.refreshSession) {
        const email = session.user.email;
        if (!renewing)
          renewing = client.auth.refreshSession().finally(() => {
            renewing = null;
          });
        const refreshed = await renewing;
        if (!refreshed.error && refreshed.data?.session?.user?.email?.toLowerCase() === email.toLowerCase()) {
          return request(endpoint, data, email, false, signal);
        }
      }
      throw Object.assign(Error('sync'), { status: response.status, reason: result.error });
    }
    return response.json();
  }
  function prepare(db) {
    if (db.sync === undefined) {
      db.sync = db.items.map((p, i) => {
        const original = Object.keys(root.ResearchModel.presets)[i] === p.kind;
        const untouched =
          original && JSON.stringify(root.ResearchModel.create(p.kind, p.lang)) === JSON.stringify(p);
        return { id: original ? 'preset-' + p.kind + '-' + p.lang : id(), rev: 0, pending: !untouched };
      });
    }
    if (
      !Array.isArray(db.sync) ||
      db.sync.length !== db.items.length ||
      db.sync.some((x) => !x || typeof x.id !== 'string' || !Number.isSafeInteger(x.rev) || x.rev < 0)
    )
      throw Error('cache');
    return db;
  }
  function change(db, i, copy) {
    const sync = db.sync.slice();
    sync[i] = copy ? { id: id(), rev: 0, pending: true } : { ...sync[i], pending: true };
    return sync;
  }
  function merge(db, rows) {
    if (
      !Array.isArray(rows) ||
      rows.some(
        (r) =>
          !r ||
          typeof r.id !== 'string' ||
          !Number.isSafeInteger(r.rev) ||
          r.rev < 1 ||
          !root.ResearchModel.valid(r.study),
      )
    )
      throw Error('cloud');
    const next = structuredClone(db);
    let conflict = false;
    for (const row of rows) {
      let i = next.sync.findIndex((m) => m.id === row.id);
      if (i >= 0) {
        const m = next.sync[i];
        if (m.rev > row.rev) throw Error('stale');
        if (m.pending && JSON.stringify(next.items[i]) !== JSON.stringify(row.study)) {
          if (m.rev === row.rev) continue;
          // Preserve divergent edits as a separate, named copy.
          m.id = id();
          m.rev = 0;
          const p = next.items[i];
          p.name = p.name.slice(0, 210) + (p.lang === 'ar' ? ' · نسخة متعارضة' : ' · copie en conflit');
          i = -1;
          conflict = true;
        }
      }
      if (i < 0) i = next.items.length;
      next.items[i] = row.study;
      next.sync[i] = { id: row.id, rev: row.rev, pending: false };
    }
    if (next.sync.some((m) => m.rev > 0 && !rows.some((r) => r.id === m.id))) throw Error('stale');
    return { next, conflict };
  }
  function changes(db) {
    return db.sync.flatMap((m, i) => (m.pending ? [{ id: m.id, rev: m.rev, study: db.items[i] }] : []));
  }
  function reconcile(db, result) {
    const removed = new Set(result.removed || []);
    const next = structuredClone(db);
    let activeId = next.sync[next.active]?.id;
    // A fresh browser may start in the opposite language. Reuse the saved
    // template and its assignment instead of uploading another language row.
    for (let i = next.sync.length - 1; i >= 0; i--) {
      const m = next.sync[i],
        p = next.items[i];
      if (m.rev || m.pending || !/^preset-(solar|mobile|takaful)-(fr|ar)$/.test(m.id)) continue;
      const other = 'preset-' + p.kind + '-' + (p.lang === 'ar' ? 'fr' : 'ar');
      if (!result.rows.some((r) => r.id === other) && !removed.has(other)) continue;
      if (result.rows.some((r) => r.id === m.id)) continue;
      if (activeId === m.id) activeId = other;
      if (next.sync.some((x) => x.id === other) || removed.has(other)) {
        next.sync.splice(i, 1);
        next.items.splice(i, 1);
      } else m.id = other;
    }
    for (let i = next.sync.length - 1; i >= 0; i--) {
      const meta = next.sync[i];
      if (!removed.has(meta.id)) continue;
      // Do not let an offline device silently resurrect a deleted template.
      if (meta.pending) {
        localStorage.setItem('machroui.unsynced.' + id(), JSON.stringify(next.items[i]));
      }
      next.sync.splice(i, 1);
      next.items.splice(i, 1);
    }
    next.active = Math.max(
      0,
      next.sync.findIndex((m) => m.id === activeId),
    );
    return merge(next, result.rows);
  }
  function connect(email, read, accept, notify, catalog = () => {}) {
    let confirmed = false,
      running = false,
      again = false,
      closed = false;
    async function refresh() {
      if (closed) return;
      if (running) {
        again = true;
        return;
      }
      running = true;
      notify('pending');
      try {
        let conflict = false;
        for (let attempt = 0; attempt < 4; attempt++) {
          // Once synchronized, send the pending revisions directly. The server checks
          // membership, prior revision and trash state atomically. A 409 falls back to
          // the complete read/merge cycle, preserving divergent drafts.
          let batch = confirmed && attempt === 0 ? changes(read()) : [];
          if (!batch.length) {
            const result = await request('studies', null, email);
            if (closed) return;
            catalog(result);
            const merged = reconcile(read(), result);
            conflict ||= merged.conflict;
            // Only seed a missing template after loading the account's existing revisions.
            for (const meta of merged.next.sync) {
              if (meta.rev === 0 && meta.id.startsWith('preset-')) meta.pending = true;
            }
            if (!accept(merged.next)) throw Error('tab');
            batch = changes(merged.next);
          }
          if (batch.length) {
            try {
              const saved = await request('studies', { changes: batch }, email);
              if (closed) return;
              const current = structuredClone(read());
              // A second edit during upload must keep its pending flag and inherit the confirmed revision.
              for (const sent of batch) {
                const i = current.sync.findIndex((x) => x.id === sent.id);
                const ack = saved.rows.find((x) => x.id === sent.id);
                if (i < 0 || ack?.rev !== sent.rev + 1) throw Error('ack');
                current.sync[i].rev = ack.rev;
                current.sync[i].pending = JSON.stringify(current.items[i]) !== JSON.stringify(sent.study);
              }
              catalog(saved);
              const result = reconcile(current, saved);
              if (!accept(result.next)) throw Error('tab');
              if (changes(result.next).length) again = true;
            } catch (e) {
              if (e.status === 409) continue;
              throw e;
            }
          }
          confirmed = true;
          notify(conflict ? 'conflict' : 'ok');
          return;
        }
        throw Error('collision');
      } catch (e) {
        confirmed = false;
        if (!closed)
          notify(
            e.reason === 'revoked' || e.message === 'auth'
              ? 'revoked'
              : e.status === 413
                ? 'large'
                : e.message === 'tab'
                  ? 'tab'
                  : [401, 403].includes(e.status)
                    ? 'auth'
                    : 'error',
          );
      } finally {
        running = false;
        if (again && !closed) {
          again = false;
          refresh();
        }
      }
    }
    return {
      refresh,
      close() {
        closed = true;
      },
    };
  }
  root.MachrouiCloud = { request, prepare, merge, reconcile, change, changes, connect };
})(globalThis);
