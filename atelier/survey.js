(async () => {
  const form = document.querySelector('form'),
    status = document.getElementById('status'),
    link = location.hash.slice(1);
  const api = '/api/survey?code=' + encodeURIComponent(link);
  const append = (parent, tag, text) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    parent.appendChild(node);
    return node;
  };
  const unavailable = 'Lien incorrect ou enquête suspendue. الرابط غير صحيح أو الاستبيان متوقف.';
  try {
    const response = await fetch(api, { cache: 'no-store', credentials: 'omit' });
    if (!response.ok) throw Error();
    const { lang, title, brand, questions } = await response.json();
    const ar = lang === 'ar',
      t = (fr, arabic) => (ar ? arabic : fr);
    document.documentElement.lang = ar ? 'ar' : 'fr';
    document.documentElement.dir = ar ? 'rtl' : 'ltr';
    document.querySelector('h1').textContent = title;
    const img = document.querySelector('img');
    img.src =
      brand.sector === 'solar'
        ? '/logo.svg'
        : 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(ResearchModel.emblem(brand));
    img.hidden = false;
    status.textContent = '';
    append(
      form,
      'p',
      t(
        'Étude de fin d’études. Répondez une seule fois. Les questions sont facultatives. Ne saisissez ni nom, ni coordonnées, ni donnée sensible.',
        'استبيان لمشروع تخرج. شارك مرة واحدة فقط. الإجابة عن الأسئلة اختيارية. لا تكتب اسمك أو بيانات الاتصال أو أي معلومات حساسة.',
      ),
    );
    const fields = questions.map(({ q, type }, i) => {
      const label = append(form, 'label', i + 1 + ' · ' + q);
      const el = append(label, type === 'binary' ? 'select' : type === 'text' ? 'textarea' : 'input');
      if (type === 'binary')
        for (const [v, s] of [
          ['', '—'],
          ['1', t('Oui', 'نعم')],
          ['0', t('Non', 'لا')],
        ])
          el.add(new Option(s, v));
      else if (type === 'text') {
        el.maxLength = 400;
        el.rows = 3;
        el.dir = 'auto';
      } else {
        el.type = 'number';
        el.min = 0;
        el.max = 1e12;
        el.step = 'any';
      }
      return el;
    });
    const agree = append(form, 'label'),
      box = append(agree, 'input');
    box.type = 'checkbox';
    box.required = true;
    agree.append(
      t(
        ' J’accepte que l’équipe du projet consulte mes réponses et en publie les résultats agrégés dans son étude.',
        ' أوافق على أن يطّلع فريق المشروع على إجاباتي وينشر النتائج المجمعة ضمن الدراسة.',
      ),
    );
    const send = append(form, 'button', t('Envoyer mes réponses', 'إرسال إجاباتي'));
    const storage = 'survey.' + link;
    let token = crypto.randomUUID();
    try {
      token = localStorage.getItem(storage) || token;
      localStorage.setItem(storage, token);
    } catch {}
    const done = () => {
      form.hidden = true;
      form.replaceChildren();
      status.textContent = t(
        'Merci. Votre participation a bien été enregistrée.',
        'شكرًا لك. سُجّلت مشاركتك بنجاح.',
      );
    };
    try {
      if (localStorage.getItem(storage + '.done')) return done();
    } catch {}
    form.hidden = false;
    form.onsubmit = async (e) => {
      e.preventDefault();
      if (send.disabled) return;
      const answers = fields.map((el, i) =>
        el.value.trim() ? (questions[i].type === 'text' ? el.value.trim() : Number(el.value)) : null,
      );
      if (answers.every((x) => x === null)) {
        status.textContent = t('Répondez à au moins une question.', 'أجب عن سؤال واحد على الأقل.');
        return;
      }
      send.disabled = true;
      status.textContent = '…';
      try {
        const r = await fetch(api, {
          method: 'POST',
          credentials: 'omit',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token, answers, consent: box.checked }),
          signal: AbortSignal.timeout(30000),
        });
        if ([404, 409].includes(r.status)) {
          status.textContent = unavailable;
          return;
        }
        if (!r.ok || !(await r.json()).ok) throw Error();
        try {
          localStorage.setItem(storage + '.done', '1');
        } catch {}
        done();
      } catch {
        send.disabled = false;
        status.textContent = t('Envoi non confirmé. Réessayez.', 'لم يتأكد الإرسال. حاول مجددًا.');
      }
    };
  } catch {
    status.textContent = unavailable;
  }
})();
