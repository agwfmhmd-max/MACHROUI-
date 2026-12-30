// These charts render without loading Chart.js. Always keep labels and the actual counts.
(function () {
  const palette = ['#16ac96', '#5287ea', '#eea23f', '#ad78da', '#df6472', '#42a4bf', '#749447'];
  const color = (i) => palette[i % palette.length];
  function ring(counts, title, center, paint = color) {
    const n = counts.reduce((sum, x) => sum + x, 0);
    if (!n) return '';
    let offset = 0;
    const arcs = counts
      .map((c, i) => {
        const length = (c * 100) / n;
        const arc = c
          ? `<circle cx="60" cy="60" r="47" fill="none" pathLength="100" stroke="${paint(i)}" stroke-width="17" stroke-dasharray="${length} ${100 - length}" stroke-dashoffset="-${offset}"/>`
          : '';
        offset += length;
        return arc;
      })
      .join('');
    return `<div class="mr-ring"><svg viewBox="0 0 120 120" width="142" height="142" role="img" aria-label="${title} · ${n}"><g transform="rotate(-90 60 60)">${arcs}</g></svg><div><b>${center ?? n}</b><small>${title}</small></div></div>`;
  }
  function bar(label, count, n, index = 0) {
    const pct = n ? Math.round((count * 1000) / n) / 10 : 0;
    return `<div class="mr-graph" style="--bar:${color(index)}"><div><span><i></i>${label}</span><bdi dir="ltr">${count} · ${pct}%</bdi></div><div class="mr-track" role="img" aria-label="${label} · ${pct}%"><i style="width:${pct}%"></i></div></div>`;
  }
  function split(items, n, t, multiple = false) {
    const donut = multiple
      ? ''
      : ring(
          items.map((a) => a[1]),
          t('Réponses', 'إجابة'),
        );
    return `<div class="mr-viz">${donut}<div class="mr-legend">${items.map(([name, c], i) => bar(name, c, n, i)).join('')}</div></div>`;
  }
  function histogram(values, t, lang) {
    if (!values.length) return '';
    const sorted = [...values].sort((a, b) => a - b),
      n = sorted.length;
    const format = new Intl.NumberFormat(lang, { maximumSignificantDigits: 12 });
    const fmt = (x) => format.format(x);
    const unique = [...new Set(sorted)],
      width = (sorted[n - 1] - sorted[0]) / 5;
    const discrete = unique.length <= 5;
    const buckets = Array(discrete ? unique.length : 5).fill(0);
    for (const v of sorted)
      buckets[discrete ? unique.indexOf(v) : Math.min(4, Math.floor((v - sorted[0]) / width))]++;
    const labels = buckets.map((_, i) =>
      discrete
        ? fmt(unique[i])
        : fmt(sorted[0] + i * width) + (i === 4 ? ' – ' : ' – &lt; ') + fmt(sorted[0] + (i + 1) * width),
    );
    const average = sorted.reduce((s, x) => s + x, 0) / n;
    const median = (sorted[Math.floor(n / 2)] + sorted[Math.ceil(n / 2) - 1]) / 2;
    const max = Math.max(...buckets);
    return `<div class="mr-measures"><span>${t('Moyenne', 'المتوسط')} <bdi>${fmt(+average.toFixed(2))}</bdi></span><span>${t('Médiane', 'الوسيط')} <bdi>${fmt(median)}</bdi></span></div>
    <div class="mr-hist" dir="ltr" role="group" aria-label="${t('Distribution des réponses', 'توزيع الإجابات')}">${buckets.map((c, i) => `<div class="mr-graph"><div class="mr-col"><b>${c}</b><i style="height:${(c / max) * 73}%;--bar:${color(i)}"></i></div><bdi dir="ltr">${labels[i]}</bdi><small>${Math.round((c * 1000) / n) / 10}%</small></div>`).join('')}</div>`;
  }
  function participation(n, total, t) {
    return split(
      [
        [t('Répondu', 'أجابوا'), n],
        [t('Sans réponse', 'لم يجيبوا'), total - n],
      ],
      total,
      t,
    );
  }
  window.MrPlots = { ring, bar, split, histogram, participation };
})();
