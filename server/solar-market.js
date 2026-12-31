'use strict';

// Échantillon stores option indexes. Convert the current bilingual labels to the
// model's codes after mapping older answers to the current question/option IDs.
const aliases = new Map([
  ['oui_si_la_prime_reste_faible', 'oui_si_prix'],
  ['oui_avec_un_delai_de_grace', 'oui_delai'],
  ['selon_mes_revenus_saisonniers', 'saisonniere'],
]);
function code(option) {
  const key = option.fr
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return aliases.get(key) || key || option.uid;
}

async function marketSummary(spec, participants, readPage) {
  const questions = spec.questions.map((q) => ({
    id: q.uid,
    question_fr: q.fr,
    question_ar: q.ar,
    question_type: q.options.length ? q.type + '_choice' : q.type,
    options: q.options.map((o) => ({ id: o.uid, label_fr: o.fr, label_ar: o.ar, value: code(o) })),
    answered: 0,
  }));
  const counts = questions.map((q) => q.options.map(() => 0));
  const sums = questions.map(() => 0);
  // Bound memory to one page. Never return individual responses, contacts or dates.
  let offset = 0;
  while (offset < participants) {
    const { answers } = await readPage(offset);
    if (!answers.length) throw Object.assign(Error('Incomplete survey'), { code: 409 });
    for (const values of answers) {
      if (offset === participants) break;
      questions.forEach((q, i) => {
        const v = values[i];
        if (v == null) return;
        q.answered++;
        if (q.question_type === 'number') sums[i] += v;
        else if (q.options.length) {
          for (const choice of Array.isArray(v) ? v : [v]) counts[i][choice]++;
        }
      });
      offset++;
    }
  }
  const rows = questions.flatMap((q, i) => {
    if (q.question_type === 'number' && q.answered) q.average = sums[i] / q.answered;
    return q.options.map((o, j) => ({
      question_id: q.id,
      option_id: o.id,
      response_count: counts[i][j],
      percentage: q.answered ? (100 * counts[i][j]) / q.answered : 0,
    }));
  });
  return { participants, questions, rows };
}

module.exports = { marketSummary };
