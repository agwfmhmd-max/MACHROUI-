'use strict';
// Merge results by question and option keys. Missing questions are not skipped answers.
function remap(from, to) {
  const keys = new Map(from.questions.map((q, i) => [q.uid, i]));
  const map = to.questions.map((q) => {
    const i = keys.get(q.uid);
    const original = from.questions[i];
    if (!original || original.type !== q.type) return () => undefined;
    if (!q.options.length) return (row) => row[i];
    const opts = original.options.map((a) => q.options.findIndex((o) => o.uid === a.uid));
    return (row) => {
      const v = row[i];
      if (v == null) return v;
      const match = [v]
        .flat()
        .map((j) => opts[j])
        .filter((j) => j >= 0);
      return match.length ? (Array.isArray(v) ? match : match[0]) : undefined;
    };
  });
  return (row) => map.map((read) => read(row));
}
module.exports = remap;
