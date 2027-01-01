'use strict';
const { speech } = require('./experiments');
const office = require('./office-check');
module.exports = async function (h) {
  const {
    key,
    t,
    lang,
    ctx,
    box,
    q,
    field,
    val,
    num,
    p,
    context,
    registry,
    esc,
    fmt,
    button,
    select,
    input,
    metric,
    table,
    bind,
    call,
    ai,
    note,
    err,
    alive,
    clean,
    open,
    date,
  } = h;
  const { title, problem, offer } = context;
  const subjects = {
    finance: t('Finance', 'المالية'),
    bank: t('Banque', 'التمويل المصرفي'),
    investor: t('Rentabilité', 'المردودية'),
    marketing: t('Demande', 'الطلب'),
    insurance: t('Assurance', 'التأمين'),
  };
  const focusOf = (k) => subjects[k] || h.label(k);
  const save = async (topic, mark, seconds) => {
    if (!ctx.allowed('progress')) return;
    try {
      await call(
        'save',
        { scores: [{ topic, mark, seconds: Math.min(14400, Math.round(seconds)) }] },
        'progress',
      );
    } catch {
      note(t('Note non synchronisée.', 'تعذّرت مزامنة الدرجة.'), true);
    }
  };
  if (key === 'progress') {
    const { records } = await call('records');
    if (!records.length) {
      box.innerHTML =
        '<p>' + t('Votre première évaluation apparaîtra ici.', 'سيظهر أول تقييم لك هنا.') + '</p>';
      return;
    }
    const topics = [...new Set(records.map((r) => r.topic))]
      .map((k) => {
        const scores = records.filter((r) => r.topic === k);
        return {
          k,
          n: scores.length,
          now: scores[0].mark,
          prev: scores[1]?.mark,
          avg: scores.reduce((n, r) => n + r.mark, 0) / scores.length,
        };
      })
      .sort((a, b) => a.avg - b.avg);
    box.innerHTML =
      `<p>${t('Historique personnel de ce projet. Seuls les notes, les thèmes et les durées sont conservés.', 'سجلّك الخاص لهذا المشروع. يُحفظ التقييم والموضوع والمدة دون الصوت ونصوص الإجابات.')}</p><h4>${t('À retravailler', 'أولوية التدريب')} · ${esc(focusOf(topics[0].k))}</h4>` +
      (ctx.allowed('oral') ? button('repeat', t('Entraînement ciblé', 'تدريب موجّه'), true) : '') +
      table(
        [
          t('Thème', 'المحور'),
          t('Notes', 'التقييمات'),
          t('Moyenne', 'المتوسط'),
          t('Dernière', 'الأخيرة'),
          'Δ',
        ],
        topics.map((r) => [focusOf(r.k), r.n, fmt(r.avg), r.now, fmt(r.now - r.prev)]),
      ) +
      topics
        .map(
          (r) =>
            `<div class="cp-row">${esc(focusOf(r.k))}<b>${fmt(r.avg)} / 20</b></div><progress max="20" value="${r.avg}"></progress>`,
        )
        .join('') +
      '<details><summary>' +
      t('Détail', 'التفاصيل') +
      '</summary>' +
      table(
        [t('Date', 'الوقت'), t('Thème', 'المحور'), '/20', 's'],
        records.map((r) => [date(r.created), focusOf(r.topic), r.mark, r.seconds]),
      ) +
      '</details>';
    bind('repeat', () => {
      ctx.target = focusOf(topics[0].k);
      return open('oral');
    });
    return;
  }
  let player,
    clip,
    version = 0,
    voice,
    deviceLine,
    interval;
  function stop() {
    version++;
    if (deviceLine) {
      window.speechSynthesis?.cancel();
      deviceLine = null;
    }
    player?.pause();
    if (clip) URL.revokeObjectURL(clip);
    clip = null;
  }
  function finish() {
    clearInterval(interval);
    voice?.dispose();
    voice = null;
    stop();
  }
  clean(finish);
  const request = (url, data, signal) =>
    h.request(url, { ...data, mode: 'practice-voice', feature: key, projectId: p.logoId }, signal);
  async function speak(text, role = 'finance') {
    stop();
    voice?.stop();
    const id = version;
    note(t('Préparation audio…', 'تحضير الصوت…'));
    let data;
    try {
      data = await request('assistant', { action: 'speak', text: text.slice(0, 1200), lang, role });
    } catch (e) {
      if (!alive() || id !== version) return;
      if (e.status !== 402 || !window.speechSynthesis || !window.SpeechSynthesisUtterance) throw e;
      const line = (deviceLine = new SpeechSynthesisUtterance(text));
      line.lang = lang === 'ar' ? 'ar' : 'fr-FR';
      line.onend = () => {
        if (alive() && id === version) {
          deviceLine = null;
          note();
        }
      };
      line.onerror = () => {
        if (alive() && id === version) {
          deviceLine = null;
          err(e);
        }
      };
      note(t('Lecture par votre appareil', 'القراءة بصوت الجهاز'));
      window.speechSynthesis.speak(line);
      return;
    }
    if (!alive() || id !== version) return;
    const bytes = Uint8Array.from(atob(data.audio), (v) => v.charCodeAt(0));
    clip = URL.createObjectURL(new Blob([bytes], { type: 'audio/mpeg' }));
    player = new Audio(clip);
    note();
    await player.play();
  }
  const listen = (n = 'play') =>
    button(n, t('Écouter', 'استماع')) + button(n + 'Stop', t('Arrêter', 'إيقاف'));
  function sound(text, n = 'play') {
    bind(n, () => speak(text));
    bind(n + 'Stop', stop);
  }
  const proof = registry
    .filter((r) => r.changed || !['documented', 'field'].includes(r.status))
    .map((r) => r.label + ' ' + r.value + ' ' + r.unit + ' ' + r.status)
    .join('\n')
    .slice(0, 1400);
  if (key === 'gaps' || key === 'bank') {
    const gaps = key === 'gaps';
    box.innerHTML =
      (gaps
        ? `<div class="cp-grid">${metric(t('Hypothèses à justifier', 'فرضيات تحتاج توثيقًا'), registry.filter((r) => r.status === 'estimate').length)}${metric(t('Sources à revoir', 'مراجع تحتاج مراجعة'), registry.filter((r) => r.changed).length)}${metric('VAN −30 %', fmt(context.stressNPV) + ' MRU')}${metric(t('Réponses / cible', 'الردود / المستهدف'), (ctx.count ?? '—') + ' / ' + context.target)}</div>
    <details><summary>${t('Contrôles du modèle', 'نتائج فحص النموذج')}</summary>${table(
      [t('Indicateur', 'المؤشر'), t('Valeur', 'القيمة'), t('Statut', 'الحالة')],
      registry
        .filter((r) => r.changed || r.status === 'estimate')
        .map((r) => [
          r.label,
          fmt(r.value) + ' ' + r.unit,
          r.changed ? t('Modifié', 'تغيّر') : t('Estimation', 'تقدير'),
        ]),
    )}</details>`
        : `<p>${t('Dix questions sur ce projet. Réfléchissez avant de révéler chaque réponse.', 'عشرة أسئلة مخصّصة للمشروع. جرّب الإجابة قبل كشف النموذج.')}</p>`) +
      button(
        'generate',
        gaps
          ? t('Analyser les fragilités', 'تحليل نقاط الضعف')
          : t('Préparer la banque', 'إنشاء بنك الأسئلة'),
        true,
      ) +
      '<div id="prompts"></div>';
    bind('generate', async () => {
      note(t('Analyse du projet…', 'تحليل المشروع…'));
      const { items } = await ai({ proof });
      if (!alive()) return;
      note();
      stop();
      q('#prompts').innerHTML = items
        .map(
          (
            v,
            i,
          ) => `<article><small>${i + 1} / ${items.length} · ${esc(v.topic)}</small><h4>${esc(v.question)}</h4>${gaps ? '' : listen('q' + i)}
    <details ${gaps ? 'open' : ''}><summary>${gaps ? t('Correction proposée', 'المعالجة المقترحة') : t('Réponse modèle', 'إجابة نموذجية')}</summary><p>${esc(v.answer)}</p><p class="cp-ref">${esc(v.reference)}</p>${gaps ? '' : listen('a' + i)}</details></article>`,
        )
        .join('');
      if (!gaps)
        items.forEach((v, i) => {
          sound(v.question, 'q' + i);
          sound(v.answer, 'a' + i);
        });
    });
    return;
  }
  let duration = 0,
    silences = 0,
    quiet = 0,
    measured = false;
  function measure(stream) {
    stop();
    const start = performance.now();
    let audio,
      timer,
      from = null;
    duration = 0;
    silences = 0;
    quiet = 0;
    measured = false;
    try {
      audio = new AudioContext();
      audio.resume().catch(() => {});
      const analyser = audio.createAnalyser();
      audio.createMediaStreamSource(stream).connect(analyser);
      analyser.fftSize = 2048;
      const data = new Float32Array(analyser.fftSize);
      timer = setInterval(() => {
        if (audio.state !== 'running') return;
        measured = true;
        analyser.getFloatTimeDomainData(data);
        const rms = Math.sqrt(data.reduce((n, x) => n + x * x, 0) / data.length);
        if (rms < 0.014) from ??= performance.now();
        else if (from) {
          const delta = (performance.now() - from) / 1000;
          if (delta > 0.7) {
            quiet += delta;
            silences++;
          }
          from = null;
        }
      }, 100);
    } catch {}
    return () => {
      duration = (performance.now() - start) / 1000;
      clearInterval(timer);
      audio?.close().catch(() => {});
    };
  }
  function recorder(node, question, automatic = false, role = 'finance') {
    voice?.dispose();
    duration = 0;
    measured = false;
    silences = quiet = 0;
    const responses = { [role]: { question, answer: '' } };
    voice = window.MachrouiJuryVoice.create(
      node,
      { ...ctx, request, measure, revoked: () => ctx.revoked(key) },
      subjects,
      responses,
      t,
      () => lang,
      () => null,
    );
    node.innerHTML = `<div class="dc-question">${voice.question()}<textarea rows="5" data-answer dir="auto" maxlength="4000" placeholder="${t('Transcrivez puis relisez votre intervention ou saisissez-la ici…', 'حوّل تسجيلك إلى نص وراجعه أو اكتب مداخلتك هنا…')}"></textarea></div>`;
    node.querySelector('[data-answer]').oninput = (e) => {
      responses[role].answer = e.target.value;
      ctx.lock(true);
    };
    voice.before(automatic ? 'askVoice' : 'ask');
    voice.show(role);
  }
  function reply() {
    if (!voice.before('grade')) return null;
    const text = q('[data-answer]').value.trim();
    if (!text) throw Error('invalid');
    return text;
  }
  const feedback = (r) =>
    `<article><strong>${r.score} / 20</strong><p>${esc(r.feedback)}</p><p class="cp-ref">${esc(r.improvement)}</p></article>`;
  if (key === 'speech' || key === 'coach') {
    const coach = key === 'coach';
    let slides = [],
      current = 0;
    box.innerHTML = coach
      ? `<p>${t('Chargez le support du projet ou votre fichier. Le texte de la diapositive choisie sert à préparer le discours.', 'اختر شرائح المشروع أو ارفع عرضك. سيُستخدم نص الشريحة المختارة لإعداد الإلقاء.')}</p>
  ${button('load', t('Support du projet', 'عرض المشروع'), true)}${input('deck', 'PowerPoint', '', 'file', 'accept=".pptx"')}<div id="slideSelect"></div><div id="slide"></div>`
      : '';
    box.insertAdjacentHTML(
      'beforeend',
      `<div id="rehearse" ${coach ? 'hidden' : ''}>
    <label>${t('Texte de référence facultatif', 'نص مرجعي اختياري')}<textarea data-v="reference" dir="auto" maxlength="2400" rows="3"></textarea></label>
    <p>${t('Les pauses sont estimées au micro. Comparez une lecture française à son texte avant correction pour repérer les mots mal reconnus. Ce contrôle ne mesure pas l’accent.', 'تُقدّر الوقفات بالميكروفون. قارن قراءتك الفرنسية بالنص المرجعي قبل تصحيح التفريغ لتحديد الكلمات غير المتعرّف عليها. المقارنة لا تقيس اللكنة.')}</p>
    <div id="voiceBox"></div>${input('duration', t('Durée si saisie ou fichier (secondes)', 'مدة النص أو الملف بالثواني'))}
    ${button('analyse', t('Mesurer et évaluer', 'قياس الأداء وتقييمه'), true)}<div id="performance"></div></div>`,
    );
    function ready(text) {
      q('#rehearse').hidden = false;
      q('#performance').innerHTML = '';
      field('reference').value = text;
      field('duration').value = '';
      recorder(
        q('#voiceBox'),
        text || t('Présentez votre projet en une minute.', 'عرّف بمشروعك خلال دقيقة.'),
      );
    }
    if (!coach) ready('');
    else {
      const choose = () => {
        if (!slides.length) throw Error('file');
        q('#slideSelect').innerHTML = select(
          'index',
          t('Diapositive', 'الشريحة'),
          slides.map((s, i) => [i, i + 1 + ' · ' + s.slice(0, 60)]),
        );
        const show = () => {
          current = +val('index');
          stop();
          voice?.dispose();
          voice = null;
          q('#rehearse').hidden = true;
          const panel = q('#slide');
          panel.innerHTML = `<article dir="auto">${esc(slides[current])}</article>${button('script', t('Préparer mon discours', 'إعداد نص الإلقاء'), true)}<div id="script"></div>`;
          bind('script', async () => {
            const i = current;
            note(t('Préparation…', 'جارٍ الإعداد…'));
            const { text } = await ai({ slide: slides[i], focus: String(i + 1) });
            if (!alive() || current !== i) return;
            note();
            q('#script').innerHTML = '<article>' + esc(text) + '</article>' + listen();
            sound(text);
            ready(text);
          });
        };
        field('index').onchange = show;
        show();
      };
      bind('load', async () => {
        if (ctx.principal)
          slides = (await office.read(await ctx.file('slides'), true)).map((r) => r.join(' · '));
        else {
          const parts = ctx.report();
          const source = p.kind === 'solar' ? parts : window.ResearchOutput.dossier(p, parts).slides;
          slides = source.map((s) =>
            [s.heading || s.chart?.title || title, ...(s.lines || []), s.notes || ''].join(' · '),
          );
        }
        choose();
      });
      field('deck').onchange = async () => {
        try {
          slides = (await office.read(field('deck').files[0], true)).map((r) => r.join(' · '));
          choose();
        } catch (e) {
          err(e);
        }
      };
    }
    bind('analyse', async () => {
      const text = reply();
      if (!text) return;
      const secs = val('duration') ? num('duration', 1, 14400) : duration;
      const stats = speech(text, secs, silences, quiet),
        target = val('reference');
      const words = (x) => x.toLowerCase().match(/[\p{L}]+/gu) || [];
      const seen = new Set(words(text)),
        missed = [...new Set(words(target).filter((x) => !seen.has(x)))];
      const out = q('#performance');
      out.innerHTML = `<div class="cp-grid">${metric(t('Mots / minute', 'كلمة في الدقيقة'), fmt(stats.wpm, 0))}${metric(t('Pauses > 0,7 s', 'وقفات تتجاوز 0.7 ثانية'), measured ? stats.pauses + ' · ' + stats.quiet + ' s' : '—')}${metric(t('Hésitations repérées', 'ألفاظ التردد'), stats.filler)}${metric(t('Répétitions consécutives', 'التكرار المتتالي'), stats.repeated)}</div>${target ? '<p>' + t('Mots absents de la transcription', 'كلمات غابت عن التفريغ') + ' · ' + esc(missed.join(' · ') || '—') + '</p>' : ''}`;
      note(t('Évaluation…', 'جارٍ التقييم…'));
      const value = await ai({
        action: 'review',
        question: target || title,
        answer: text,
        measures: JSON.stringify({
          ...stats,
          pauses: measured ? silences : null,
          quiet: measured ? quiet : null,
        }),
      });
      if (!alive()) return;
      note();
      out.insertAdjacentHTML('beforeend', feedback(value));
      await save(key, value.score, secs);
    });
    return;
  }
  const group = key === 'group';
  const users = ctx.roster.filter((r) => r.id === p.logoId).map((r) => r.name);
  const defaultSections = [
    problem,
    t('Étude de marché', 'دراسة السوق'),
    t('Financement', 'التمويل'),
    t('Risques', 'المخاطر'),
    t('Conclusion', 'الخلاصة'),
  ];
  box.innerHTML = `<div class="cp-grid">
 ${select('level', t('Exigence', 'الصعوبة'), [
   ['standard', t('Normale', 'عادية')],
   ['hard', t('Exigeante', 'صعبة')],
   ['strict', t('Très stricte', 'شديدة الصرامة')],
 ])}
 ${input('minutes', t('Exposé par personne (min)', 'مدة العرض لكل متحدث بالدقائق'), 2)}
 ${input('seconds', t('Réponse (secondes)', 'مهلة الإجابة بالثواني'), 60)}
 ${input('focus', t('Priorité', 'محور التدريب'), ctx.target || '', 'text', 'maxlength="150"')}</div>
 <label class="cp-choice"><input type="checkbox" data-v="interrupt" checked>${t('Interruption surprise pendant l’exposé', 'مقاطعة مفاجئة أثناء العرض')}</label>
 <label class="cp-choice"><input type="checkbox" data-v="auto" checked>${t('Questions et notes à voix haute', 'نطق الأسئلة والدرجات')}</label>${group ? `<p>${t('Même appareil. Une ligne par personne, nom et partie séparés par |. Les noms restent dans cette séance.', 'بالتناوب على نفس الجهاز. اكتب اسم كل متحدث وجزءه في سطر يفصل بينهما |. تبقى الأسماء ضمن الجلسة.')}</p><textarea data-v="team" rows="5" maxlength="1200" placeholder="MDA | Finance">${esc(users.map((n, i) => n + ' | ' + defaultSections[i % 5]).join('\n'))}</textarea>` : ''}
 ${button('start', t('Commencer', 'ابدأ المناقشة'), true)}`;
  let members = [],
    cfg,
    results = [],
    index = 0,
    start,
    question,
    questionStart,
    section;
  function clock(seconds, onEnd) {
    clearInterval(interval);
    const stopAt = Date.now() + seconds * 1000;
    const tick = () => {
      const rest = Math.max(0, Math.ceil((stopAt - Date.now()) / 1000));
      if (q('#clock'))
        q('#clock').textContent = Math.floor(rest / 60) + ':' + String(rest % 60).padStart(2, '0');
      if (!rest) {
        clearInterval(interval);
        onEnd();
      }
    };
    interval = setInterval(tick, 250);
    tick();
  }
  const sayName = (m, text) => (group ? m.name + '، ' + text : text);
  function begin() {
    finish();
    ctx.lock(true);
    const speaker = members[index];
    section = speaker.section;
    const planned = Math.round(cfg.minutes * 60),
      time = cfg.interrupt ? Math.max(4, Math.floor(planned * (0.36 + Math.random() * 0.45))) : planned;
    box.innerHTML = `<div data-practice-live><div class="cp-row"><strong>${esc(speaker.name)} · ${index + 1} / ${members.length}</strong><b id="clock" dir="ltr"></b></div>
   <h4>${esc(section)}</h4><p>${t('Présentez votre partie à voix haute. Le jury prendra la parole à la fin du temps imparti ou lors de son interruption.', 'اعرض جزأك شفهيًا. ستتدخل اللجنة عند انتهاء الوقت أو عند المقاطعة.')}</p>
   ${button('challenge', t('Passer aux questions', 'الانتقال إلى الأسئلة'), true)}<div id="trial"></div></div>`;
    let pending;
    const prepare = () =>
      ai({ focus: section + ' ' + cfg.focus, difficulty: cfg.level, answer: results.at(-1)?.answer || '' });
    pending = prepare().catch(() => null);
    bind('challenge', async () => {
      clearInterval(interval);
      note(t('Le jury intervient…', 'تتدخّل اللجنة…'));
      const result = (await pending) || (await prepare());
      if (!alive()) return;
      question = result.text;
      note();
      questionStart = Date.now();
      q('[data-cp=challenge]').hidden = true;
      q('#trial').innerHTML = `<h3>${esc(sayName(speaker, question))}</h3><div id="voiceBox"></div>
    ${button('answer', t('Soumettre ma réponse', 'إرسال إجابتي'), true)}<div id="review"></div>`;
      recorder(q('#voiceBox'), question, cfg.auto, Object.keys(subjects)[index % 5]);
      clock(cfg.seconds, () => {
        voice?.finish();
        note(
          t('Temps écoulé. Relisez votre réponse puis envoyez-la.', 'انتهت المهلة. راجع إجابتك ثم أرسلها.'),
        );
      });
      bind('answer', async (b) => {
        const answer = reply();
        if (!answer) return;
        clearInterval(interval);
        const seconds = Math.round((Date.now() - questionStart) / 1000);
        note(t('Délibération…', 'تداول اللجنة…'));
        const review = await ai({
          action: 'review',
          focus: section,
          question,
          answer,
          difficulty: cfg.level,
          measures: seconds + ' s / ' + cfg.seconds + ' s',
        });
        if (!alive()) return;
        note();
        results.push({ ...review, name: speaker.name, answer, seconds });
        b.hidden = true;
        voice?.dispose();
        voice = null;
        q('#voiceBox').textContent = answer;
        q('#review').innerHTML =
          feedback(review) +
          button(
            'next',
            index + 1 < members.length
              ? t('Personne suivante', 'المتحدث التالي')
              : t('Décision du jury', 'قرار اللجنة'),
            true,
          );
        bind('next', async () => {
          index++;
          if (index < members.length) return begin();
          finish();
          ctx.lock(false);
          const avg = results.reduce((a, r) => a + r.score, 0) / results.length;
          const weakest = results.slice().sort((a, b) => a.score - b.score)[0];
          const verdict =
            t('Note finale', 'الدرجة النهائية') +
            ' ' +
            fmt(avg) +
            t(' sur vingt. ', ' من عشرين. ') +
            weakest.improvement;
          box.innerHTML = `<h3>${esc(verdict)}</h3>${table(
            [t('Candidat', 'المتحدث'), '/20', 's', t('Conseil', 'نصيحة')],
            results.map((v) => [v.name, v.score, v.seconds, v.improvement]),
          )}
     ${group ? '<p>' + t('Priorité de travail', 'أولوية التدريب') + ' · ' + esc(weakest.name) + '</p>' : ''}${listen()}${button('again', t('Recommencer', 'جلسة جديدة'), true)}`;
          sound(verdict);
          bind('again', () => open(key));
          await save(key, avg, (Date.now() - start) / 1000);
          if (cfg.auto && alive()) await speak(verdict);
        });
        if (cfg.auto) await speak(review.feedback + ' ' + review.improvement);
      });
    });
    clock(planned, () => {});
    const timer = setTimeout(() => {
      if (alive()) q('[data-cp=challenge]')?.click();
    }, time * 1000);
    clean(() => clearTimeout(timer));
    q('[data-cp=challenge]').addEventListener('click', () => clearTimeout(timer), { once: true });
  }
  bind('start', () => {
    cfg = {
      level: val('level'),
      minutes: num('minutes', 0.2, 60),
      seconds: num('seconds', 10, 600),
      focus: val('focus'),
      auto: field('auto').checked,
      interrupt: field('interrupt').checked,
    };
    members = group
      ? val('team')
          .split('\n')
          .filter(Boolean)
          .map((line) => {
            const [name, section] = line.split('|').map((s) => s.trim());
            return { name, section };
          })
      : [{ name: t('Candidat', 'المتحدث'), section: cfg.focus || title }];
    if (members.length < (group ? 2 : 1) || members.length > 12 || members.some((m) => !m.name || !m.section))
      throw Error('invalid');
    start = Date.now();
    begin();
  });
};
