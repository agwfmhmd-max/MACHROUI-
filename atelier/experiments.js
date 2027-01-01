'use strict';
// Keep all hypothetical calculations in detached copies, using the existing project engines.
function build(M, E, L, p, solar) {
  const sun = p.kind === 'solar';
  const a = p.params,
    s = solar.sc.central;
  const monthly = (g, v) => {
    const w = Math.max(0, Math.min(1, g.insurance_takeup / 100));
    return (
      w * E.buildPrice(E.priceParams(g, v, true)).monthlyEquivalent +
      (1 - w) * E.buildPrice(E.priceParams(g, v, false)).monthlyEquivalent
    );
  };
  const base = sun
    ? [
        monthly(solar.g, s),
        s.clients1,
        s.costRatio,
        E.CAPEX_ITEMS.reduce((v, [k]) => v + (solar.g[k] || 0), 0),
      ]
    : [a.price, a.units, a.cost, a.investment];
  const capacity = p.idea && p.kind === 'custom' && p.workflow ? p.pilot?.capacity : null;
  function run(price = base[0], volume = base[1], cost = base[2], investment = base[3]) {
    const n = Math.round(volume);
    if (
      ![price, n, cost, investment].every((v) => Number.isFinite(v) && v >= 0) ||
      n > 1e7 ||
      price > 1e9 ||
      cost > 1e9 ||
      investment > 1e12
    )
      return null;
    if (!sun) {
      if (capacity != null && n > capacity && n !== a.units) return null;
      const params = { ...a, price, units: n, cost, investment };
      const r = L.project({ ...p, params }, solar);
      return { ...r, price, cost, investment, params };
    }
    const g = { ...solar.g },
      central = { ...s, clients1: n, costRatio: cost };
    for (const [k] of E.CAPEX_ITEMS) g[k] = base[3] ? (g[k] * investment) / base[3] : g[k];
    if (price !== base[0] || cost !== base[2]) {
      const low = monthly(g, { ...central, marginPct: 0 }),
        high = monthly(g, { ...central, marginPct: 100 });
      if (price < low || price > high || high <= low) return null;
      let l = 0,
        h = 100;
      for (let i = 0; i < 24; i++) {
        const mid = (l + h) / 2;
        if (monthly(g, { ...central, marginPct: mid }) < price) l = mid;
        else h = mid;
      }
      central.marginPct = (l + h) / 2;
    }
    const state = { ...solar, g, sc: { ...solar.sc, central } };
    return { ...L.project(p, state), price: monthly(g, central), cost, investment, state };
  }
  function optimize([maxPrice, maxUnits, minCost, minInvest]) {
    const list = [],
      range = (x, y, n) =>
        Array.from(new Set(Array.from({ length: n }, (_, i) => x + ((y - x) * i) / (n - 1))));
    for (const price of range(Math.min(base[0], maxPrice) * 0.9, maxPrice, 6))
      for (const volume of range(Math.min(base[1], maxUnits), maxUnits, 6))
        for (const cost of range(base[2], minCost, 4))
          for (const inv of range(base[3], minInvest, 4)) {
            const x = run(price, volume, cost, inv);
            if (!x || x.volume < 1 || !Number.isFinite(x.npv)) continue;
            x.effort = [x.price, x.volume, x.cost, x.investment].reduce(
              (v, y, i) => v + Math.abs(y - base[i]) / Math.max(base[i], 1),
              0,
            );
            list.push(x);
          }
    const best = list.sort((a, b) => b.npv - a.npv)[0];
    const closest = list.filter((x) => x.npv > 0).sort((a, b) => a.effort - b.effort || b.npv - a.npv)[0];
    return { best, closest, count: list.length };
  }
  // Independent symmetric triangular shocks. A fixed seed makes comparisons reproducible.
  async function monte(spreads, count, progress) {
    const results = [];
    let seed = 1789;
    function draw() {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    for (let i = 0; i < count; i++) {
      if (i % 75 === 0) {
        if (progress(i) === false) return;
        await new Promise((ok) => setTimeout(ok, 0));
      }
      const x = base.map((v, k) => v * (1 + (spreads[k] * (draw() - draw())) / 100));
      let npv;
      if (sun) {
        const st = {
          ...solar,
          sc: {
            ...solar.sc,
            central: {
              ...s,
              clients1: Math.round(x[1]),
              marginPct: Math.max(0, s.marginPct * (1 + (spreads[0] * (draw() - draw())) / 100)),
            },
          },
        };
        const g = { ...st.g };
        for (const [k] of E.CAPEX_ITEMS) g[k] *= base[3] ? x[3] / base[3] : 1;
        npv = E.runScenario(g, st.sc.central, { costFactor: base[2] ? x[2] / base[2] : 1 }).npv;
      } else
        npv = M.projection({
          ...p,
          params: { ...a, price: x[0], units: Math.round(x[1]), cost: x[2], investment: x[3] },
        }).npv;
      if (Number.isFinite(npv)) results.push(npv);
    }
    if (!results.length) throw Error('simulation');
    results.sort((a, b) => a - b);
    const q = (x) => results[Math.floor(x * (results.length - 1))],
      bins = Array(16).fill(0);
    const min = q(0),
      max = q(1);
    for (const v of results) bins[Math.min(15, Math.floor(((v - min) / (max - min || 1)) * 16))]++;
    return {
      min,
      max,
      bins,
      p5: q(0.05),
      median: q(0.5),
      p95: q(0.95),
      positive: results.filter((v) => v > 0).length,
      negative: results.filter((v) => v < 0).length,
      n: results.length,
    };
  }
  return { sun, base, run, monte, optimize, capacity };
}
function speech(text, seconds, pauses = 0, quiet = 0) {
  const words = text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
  const filler = words.filter((w) =>
    ['euh', 'heu', 'bah', 'ben', 'يعني', 'آه', 'اممم', 'أمم'].includes(w),
  ).length;
  const repeated = words.filter((w, i) => w === words[i - 1]).length;
  return {
    words: words.length,
    wpm: seconds > 0 ? Math.round((words.length * 60) / seconds) : null,
    filler,
    repeated,
    pauses,
    quiet: Math.round(quiet),
  };
}
function compare(a, b, prefix = '', rows = []) {
  if (a === b || rows.length >= 500) return rows;
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (['answers', 'logoId', 'evidence', 'published', 'onlineCount'].includes(k)) continue;
      compare(a[k], b[k], prefix ? prefix + '.' + k : k, rows);
    }
  } else
    rows.push([prefix, JSON.stringify(a)?.slice(0, 180) ?? '—', JSON.stringify(b)?.slice(0, 180) ?? '—']);
  return rows;
}
module.exports = { build, speech, compare };
