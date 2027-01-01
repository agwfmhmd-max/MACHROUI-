'use strict';
let library;
async function read(blob, slides) {
  if (!blob || blob.size > 30000000) throw Error('file');
  if (!window.JSZip) {
    library ??= new Promise((ok, no) => {
      const tag = document.createElement('script');
      tag.src = '/vendor/jszip.min.js';
      tag.onload = ok;
      tag.onerror = no;
      document.head.appendChild(tag);
    });
    await library;
  }
  const zip = await window.JSZip.loadAsync(await blob.arrayBuffer());
  const entries = Object.values(zip.files)
    .filter((f) => (slides ? /^ppt\/slides\/slide\d+\.xml$/.test(f.name) : f.name === 'word/document.xml'))
    .sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
  if (
    !entries.length ||
    entries.length > 150 ||
    entries.reduce((n, f) => n + f._data.uncompressedSize, 0) > 18000000
  )
    throw Error('file');
  const out = [];
  for (const f of entries) {
    const xml = await f.async('string');
    if (xml.includes('<!DOCTYPE') || xml.length > 12500000) throw Error('file');
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    if (doc.querySelector('parsererror')) throw Error('file');
    out.push(
      Array.from(doc.getElementsByTagNameNS('*', 'p'), (p) =>
        Array.from(p.getElementsByTagNameNS('*', 't'), (x) => x.textContent)
          .join('')
          .trim(),
      ).filter(Boolean),
    );
  }
  return out;
}
function normalize(s) {
  return s
    .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 1632))
    .replace(/٫/g, '.')
    .replace(/٬/g, ' ')
    .replace(/[\u00a0\u202f]/g, ' ')
    .replace(/[−–]/g, '-');
}
const metrics = [
  ['VAN', /\b(?:VAN|NPV)\b|صافي القيمة الحالية|القيمة الحالية الصافية/i, 'npv'],
  ['TRI', /\b(?:TRI|IRR)\b|معدل العائد الداخلي/i, 'irr'],
  ['I₀', /investissement initial|investissement de départ|الاستثمار (?:الأولي|الابتدائي)/i, 'initial'],
  [
    'n',
    /répondant|participants|réponses (?:valides|recueillies)|مشاركا|المشاركين|المستجيبين|عدد الردود/i,
    'count',
  ],
];
function audit(data, reference) {
  return metrics.map(([title, re, k]) => {
    const expected = reference[k] == null ? null : reference[k] * (k === 'irr' ? 100 : 1);
    const hits = [];
    data.forEach((rows, page) =>
      rows.forEach((raw, i) => {
        const line = normalize(raw);
        const match = re.exec(line);
        if (!match) return;
        let after = line.slice(match.index + match[0].length).trim();
        if (k === 'count' && !/\d/.test(after))
          after = line.slice(0, match.index).match(/\d+\s*$/)?.[0] || after;
        if (
          !/\d/.test(after) &&
          after.length < 18 &&
          rows[i + 1] &&
          /^[\s+-]*\d/.test(normalize(rows[i + 1]))
        )
          after = normalize(rows[i + 1]);
        const m = /^[^\d]{0,20}?([+-]?\s*\d+(?: \d{3})*(?:[.,]\d+)?)\s*(%?)/.exec(after);
        if (!m || (k === 'irr' && !m[2]) || (k !== 'irr' && m[2])) return;
        const val = Number(m[1].replace(/\s/g, '').replace(',', '.'));
        if (!Number.isFinite(val)) return;
        hits.push({
          page: page + 1,
          line: raw.slice(0, 175),
          value: val,
          match: expected !== null && Math.abs(expected - val) < (k === 'count' ? 0.01 : 0.51),
        });
      }),
    );
    return { title, expected, hits: hits.slice(0, 40) };
  });
}
module.exports = { read, audit };
