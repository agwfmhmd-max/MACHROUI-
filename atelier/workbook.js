'use strict';

// JSZip is already shipped with the site. Only load it when an export is requested.
let library;
function loadZip() {
  if (window.JSZip) return window.JSZip;
  return (library ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = '/vendor/jszip.min.js';
    script.onload = () => (window.JSZip ? resolve(window.JSZip) : script.onerror());
    script.onerror = () => {
      library = null;
      script.remove();
      reject(Error('zip'));
    };
    document.head.append(script);
  }));
}

const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const sheetNS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const office = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const packageNS = 'http://schemas.openxmlformats.org/package/2006';
const mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
const escapeXML = (value) =>
  String(value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
    .replace(/_x[0-9a-f]{4}_/gi, (code) => '_x005F_' + code.slice(1))
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
function column(n) {
  let result = '';
  while (n) {
    n--;
    result = String.fromCharCode(65 + (n % 26)) + result;
    n = Math.floor(n / 26);
  }
  return result;
}
function styles() {
  const fonts = ['183447', 'FFFFFF', '095D50'].map(
    (color, i) =>
      `<font>${i ? '<b/>' : ''}<sz val="11"/><color rgb="FF${color}"/><name val="Calibri"/></font>`,
  );
  const fills = ['0D4B59', 'EFF8F6', 'D1F1E5'].map(
    (color) =>
      `<fill><patternFill patternType="solid"><fgColor rgb="FF${color}"/><bgColor indexed="64"/></patternFill></fill>`,
  );
  const formats = [
    [0, 0],
    [1, 2],
    [0, 3],
    [2, 4],
    [0, 0, 10],
    [0, 3, 10],
    [0, 0, 2],
    [0, 3, 2],
  ];
  const xfs = formats.map(
    ([font, fill, num = 0]) =>
      `<xf xfId="0" fontId="${font}" fillId="${fill}" borderId="0" numFmtId="${num}" applyFont="1" applyFill="1" applyAlignment="1" applyNumberFormat="1"><alignment wrapText="1" vertical="center" ${font ? 'horizontal="center"' : ''}/></xf>`,
  );
  return `<styleSheet xmlns="${sheetNS}">
    <fonts count="3">${fonts.join('')}</fonts>
    <fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${fills.join('')}</fills>
    <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
    <cellStyleXfs count="1"><xf fontId="0" fillId="0" borderId="0" numFmtId="0"/></cellStyleXfs>
    <cellXfs count="${xfs.length}">${xfs.join('')}</cellXfs>
    <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
}

// Literal inline strings preserve Unicode, leading zeroes and formula-like survey text.
function sheet(zip, index, ar, widths, headings, data, percent = -1, mean = -1) {
  const range = 'A1:' + column(widths.length) + (data.length + 1);
  const cols = widths.map((w, j) => `<col min="${j + 1}" max="${j + 1}" width="${w}" customWidth="1"/>`);
  function line(values, i) {
    const cells = values.map((value, j) => {
      const style =
        i === 0 ? 1 : j === 0 ? 3 : j === percent ? 4 + (i % 2) : j === mean ? 6 + (i % 2) : 2 * (i % 2);
      const tag = `<c r="${column(j + 1)}${i + 1}" s="${style}"`;
      if (value == null) return tag + '/>';
      if (Number.isFinite(value)) return tag + `><v>${value}</v></c>`;
      return tag + ` t="inlineStr"><is><t xml:space="preserve">${escapeXML(value)}</t></is></c>`;
    });
    const lines = Math.max(
      ...values.map((value, j) =>
        String(value ?? '')
          .split('\n')
          .reduce(
            (n, str) => n + Math.max(1, Math.ceil(str.length / ((widths[j] - 3) * (ar ? 0.75 : 0.9)))),
            0,
          ),
      ),
    );
    const height = Math.min(405, Math.max(i ? 28 : 46, 9 + 17 * lines));
    return `<row r="${i + 1}" ht="${height}" customHeight="1">${cells.join('')}</row>`;
  }
  const content = `<worksheet xmlns="${sheetNS}"><dimension ref="${range}"/>
    <sheetViews><sheetView workbookViewId="0" showGridLines="0" rightToLeft="${Number(ar)}">
      <pane xSplit="1" ySplit="1" topLeftCell="B2" activePane="bottomRight" state="frozen"/>
      <selection pane="bottomRight" activeCell="B2" sqref="B2"/>
    </sheetView></sheetViews><cols>${cols.join('')}</cols>
    <sheetData>${line(headings, 0)}${data.map((v, i) => line(v, i + 1)).join('')}</sheetData>
    <autoFilter ref="${range}"/></worksheet>`;
  zip.file('xl/worksheets/sheet' + index + '.xml', xml + content);
}
async function workbook(JSZip, spec, rows, lang) {
  const ar = lang === 'ar';
  const t = (fr, arabic) => (ar ? arabic : fr);
  const zip = new JSZip();
  const names = [t('Réponses', 'الإجابات'), t('Synthèse', 'الملخص'), t('Choix', 'الخيارات')];
  const sheets = names.map((name, i) => `<sheet name="${name}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`);
  zip.file(
    'xl/workbook.xml',
    xml +
      `<workbook xmlns="${sheetNS}" xmlns:r="${office}"><bookViews><workbookView activeTab="0"/></bookViews><sheets>${sheets.join('')}</sheets></workbook>`,
  );
  const rels = (path, links) =>
    zip.file(
      path,
      xml +
        `<Relationships xmlns="${packageNS}/relationships">${links
          .map(
            ([type, target], i) =>
              `<Relationship Id="rId${i + 1}" Type="${office}/${type}" Target="${target}"/>`,
          )
          .join('')}</Relationships>`,
    );
  rels('_rels/.rels', [['officeDocument', 'xl/workbook.xml']]);
  rels('xl/_rels/workbook.xml.rels', [
    ...names.map((_, i) => ['worksheet', 'worksheets/sheet' + (i + 1) + '.xml']),
    ['styles', 'styles.xml'],
  ]);
  zip.file('xl/styles.xml', xml + styles());
  const parts = [
    ['workbook', 'sheet.main'],
    ['styles', 'styles'],
    ...names.map((_, i) => ['worksheets/sheet' + (i + 1), 'worksheet']),
  ];
  zip.file(
    '[Content_Types].xml',
    xml +
      `<Types xmlns="${packageNS}/content-types">
    <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
    <Default Extension="xml" ContentType="application/xml"/>
    ${parts.map(([path, type]) => `<Override PartName="/xl/${path}.xml" ContentType="${mime}.${type}+xml"/>`).join('')}</Types>`,
  );
  const qs = spec.questions;
  const details = rows.map((row, i) => [
    i + 1,
    ...qs.map((q, j) => {
      const v = row[j];
      if (v == null || !q.options.length) return v;
      return [v]
        .flat()
        .map((k) => q.options[k][lang])
        .join(' | ');
    }),
  ]);
  sheet(zip, 1, ar, [11, ...qs.map(() => 41)], [t('Nº', 'الرقم'), ...qs.map((q) => q[lang])], details);
  const summary = [],
    choices = [];
  qs.forEach((q, j) => {
    const eligible = rows.filter((row) => row[j] !== undefined).length;
    const answers = rows.map((row) => row[j]).filter((a) => a != null);
    const count = answers.length;
    const mean = q.type === 'number' && count ? answers.reduce((s, v) => s + v, 0) / count : null;
    summary.push([
      j + 1,
      q[lang],
      eligible,
      count,
      eligible - count,
      eligible ? count / eligible : null,
      mean,
    ]);
    if (!q.options.length) return;
    const votes = q.options.map(() => 0);
    for (const a of answers) for (const option of [a].flat()) votes[option]++;
    q.options.forEach((o, k) =>
      choices.push([
        j + 1,
        q[lang],
        o[lang],
        count,
        votes[k],
        count ? votes[k] / count : null,
        q.type === 'multiple' ? t('Multiple', 'متعدد') : t('Unique', 'واحد'),
      ]),
    );
  });
  const lead = [t('Nº', 'الرقم'), t('Question', 'السؤال') + ' · ' + spec.name[lang]];
  sheet(
    zip,
    2,
    ar,
    [11, 56, 20, 18, 18, 19, 20],
    [
      ...lead,
      t('Question posée', 'طُرح عليهم السؤال'),
      t('Réponses', 'الإجابات'),
      t('Sans réponse', 'دون إجابة'),
      t('Taux de réponse', 'نسبة الإجابة'),
      t('Moyenne numérique', 'المتوسط العددي'),
    ],
    summary,
    5,
    6,
  );
  sheet(
    zip,
    3,
    ar,
    [11, 52, 36, 17, 17, 22, 17],
    [
      ...lead,
      t('Option', 'الخيار'),
      t('Répondants', 'المجيبون'),
      t('Sélections', 'مرات الاختيار'),
      t('% des répondants', 'نسبة المجيبين'),
      t('Choix', 'نوع الاختيار'),
    ],
    choices,
    5,
  );
  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
}
async function exportExcel(spec, rows, lang, name) {
  const data = await workbook(await loadZip(), spec, rows, lang);
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([data], { type: mime + '.sheet' }));
  link.download = name + '.xlsx';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}
module.exports = { workbook, exportExcel };
