(() => {
  'use strict';
  const $ = (id) => document.getElementById(id),
    view = $('view'),
    slug = location.pathname.split('/')[1],
    url = '/api/field?slug=' + encodeURIComponent(slug);
  const esc = (v) =>
    String(v ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  let email = '',
    portalReady;
  let lang = navigator.language.startsWith('ar') ? 'ar' : 'fr',
    spec,
    idx = -1,
    busy = false,
    done = false,
    previous = null,
    savedEmail = false,
    originalQuestions,
    previousIndex = -1,
    failed = false,
    token = crypto.randomUUID();
  const demo =
    location.pathname === '/atelier/enquete.html' &&
    new URLSearchParams(location.search).get('demo') === 'solar';
  const a = [],
    t = (fr, ar) => (lang === 'ar' ? ar : fr);
  const text = (x) => esc(x[lang]);
  function warn(m) {
    $('warn').textContent = m;
  }
  const needsEmail = () => spec.email && !savedEmail;
  let startRequest,
    expiryTimer,
    clockOffset = 0,
    receiptActive = false;
  const receipt = crypto.randomUUID();
  const allowed = () =>
    (!done || spec.once || receiptActive) &&
    !!(spec.editable ?? spec.once) &&
    (!spec.until || Date.parse(spec.until) > Date.now() + clockOffset);
  const editText = () =>
    t(
      'Vous pouvez modifier vos réponses sans ajouter de nouvelle participation.',
      'يمكنك تعديل إجاباتك دون إضافة رد جديد.',
    );
  const closedText = () =>
    t('Votre réponse est enregistrée. La modification est fermée.', 'حُفظت إجاباتك وانتهت إمكانية تعديلها.');
  function lockEditing() {
    spec.editable = false;
    if (previous && !done) {
      a.length = 0;
      email = '';
      spec.questions = originalQuestions;
      previous = null;
      savedEmail = false;
      idx = -1;
      spec.previous = true;
      done = false;
    }
    if (done || idx < 0) render();
  }
  function setPolicy(data) {
    if (data.now) clockOffset = data.now - Date.now();
    if (typeof data.editable === 'boolean') spec.editable = data.editable;
    if ('until' in data) spec.until = data.until;
    clearTimeout(expiryTimer);
    if (spec.until && spec.editable) {
      const check = () => {
        const left = Date.parse(spec.until) - Date.now() - clockOffset;
        if (left <= 0) {
          if (busy) expiryTimer = setTimeout(check, 500);
          else lockEditing();
        } else expiryTimer = setTimeout(check, Math.min(left + 10, 2147483646));
      };
      check();
    }
  }
  const data = () => ({ edition: spec.edition, once: !!spec.once, emailRequired: !!spec.email });
  const post = (body) =>
    fetch(url, {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...data(), ...body }),
      signal: AbortSignal.timeout(25000),
    });
  async function resume() {
    if (busy) return;
    busy = true;
    $('revise').disabled = true;
    warn(t('Chargement…', 'جارٍ استرجاع إجاباتك…'));
    try {
      const r = await post({ action: 'resume', receipt });
      if (r.status === 423) return lockEditing();
      if (!r.ok) throw Error();
      const entry = await r.json();
      if (!entry.previous || !entry.questions?.length || entry.questions.length !== entry.answers?.length)
        throw Error();
      setPolicy(entry);
      previous = entry.previous;
      savedEmail = entry.hasEmail;
      a.splice(0, a.length, ...entry.answers);
      email = '';
      token = crypto.randomUUID();
      spec.questions = entry.questions;
      done = false;
      busy = false;
      move(0);
    } catch {
      warn(
        t(
          'Impossible de rouvrir la réponse. Actualisez la page.',
          'تعذر استرجاع الرد. حدّث الصفحة وأعد المحاولة.',
        ),
      );
    } finally {
      busy = false;
      if ($('revise')) $('revise').disabled = false;
    }
  }
  function durationLabel() {
    const minutes = spec.minutes ?? Math.ceil(spec.questions.length / 5.5);
    if (lang !== 'ar') return 'Environ ' + minutes + ' min';
    if (minutes === 1) return 'حوالي دقيقة واحدة';
    if (minutes === 2) return 'حوالي دقيقتين';
    return 'حوالي ' + minutes + (minutes % 100 >= 3 && minutes % 100 <= 10 ? ' دقائق' : ' دقيقة');
  }
  function progressNote(n) {
    if (previous) return t('Relisez vos réponses à votre rythme', 'راجع إجاباتك على مهلك');
    if (idx === 0) return t('Votre avis compte', 'مرحبًا بيك، رأيك يهمّنا');
    if (idx === n - 1) return t('Merci pour votre confiance', 'شكرًا لثقتك بنا');
    if (idx / n >= 0.75) return t('Merci pour votre temps', 'يعطيك الصحّة على وقتك');
    if (idx / n >= 0.5) return t('Chaque détail compte', 'كلّ تفصيل يهمّنا');
    if (idx / n >= 0.25) return t('Votre expérience nous éclaire', 'نتعلّم من تجربتك');
    return t('Prenez votre temps', 'خذ وقتك في الإجابة');
  }

  function progressPanel(n, pct) {
    return `<div class="survey-progress">
      <div class="mr-flight">
        <strong>${progressNote(n)}</strong>
        <svg class="mr-plane" viewBox="0 0 228 80" aria-hidden="true" fill="none">
          <path d="M2 52C45 92 102 48 84 32S56 59 112 57Q138 56 161 37" stroke="#abe8dc" stroke-width="1.7" stroke-dasharray="4 6" stroke-linecap="round"/>
          <g fill="#ffdb89"><path d="M123 9q1 9 8 9-7 1-8 9-1-8-8-9 7 0 8-9M203 48q1 6 6 7-5 0-6 6-1-6-6-6 5-1 6-7"/>
            <circle cx="56" cy="32" r="2"/><circle cx="215" cy="29" r="1.7"/><circle cx="132" cy="68" r="1.5"/></g>
          <g class="paper-wing" stroke-linejoin="round">
            <path d="M144 28 207 8 183 65 169 44 152 54 158 36Z" fill="#43b9aa" opacity=".35" transform="translate(1 4)"/>
            <path d="m144 28 63-20-50 30Z" fill="#fff9e8"/>
            <path d="m157 38 50-30-54 46Z" fill="#77ccbf"/>
            <path d="m153 54 12-14 9 6Z" fill="#14877e"/>
            <path d="m165 40 42-32-24 55Z" fill="#ffd17f"/>
            <path d="m165 40 42-32-28 40Z" fill="#ffe6a9"/>
          </g>
        </svg>
      </div>
      <div class="mr-meter">
        <div class="progress-track" role="progressbar" aria-label="${t('Progression', 'التقدم')}" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${idx + 1}" aria-valuetext="${t('Question ', 'السؤال ') + (idx + 1) + t(' sur ', ' من ') + n}">
          <span style="width:${pct}%"></span>
        </div>
        <bdi class="step-rate" dir="ltr" aria-hidden="true">${pct}%</bdi>
      </div>
    </div>`;
  }

  // Keep the examples independent of the respondent's answers.
  function researchNote() {
    const examples = {
      'solar-payg': [
        'Pour une famille qui envisage de s’équiper en énergie solaire, la date à laquelle tombe une mensualité peut compter autant que son montant.',
        'حين تفكّر أسرة في اقتناء نظام شمسي، قد يكون موعد دفع القسط مهمًا لها بقدر قيمة القسط نفسه.',
      ],
      takaful: [
        'Pour un éleveur touché par la sécheresse, recevoir une aide à temps peut faire toute la différence lorsqu’il faut nourrir le troupeau.',
        'حين يشتدّ الجفاف، قد يصنع وصول التعويض في الوقت المناسب فرقًا كبيرًا لمربّي ماشية يحتاج إلى شراء العلف.',
      ],
      'paiement-qr': [
        'Au comptoir, comment le client et le commerçant peuvent-ils tous deux avoir la certitude qu’un paiement par QR code a bien abouti ?',
        'من التفاصيل التي تهمّنا أن يطمئنّ التاجر والزبون معًا إلى نجاح الدفع بالرمز قبل أن يغادر الزبون المحل.',
      ],
      'recyclage-plastique': [
        'Pour une famille prête à trier ses plastiques, un point de collecte sur le chemin du marché peut changer une habitude quotidienne.',
        'قد يكون وجود نقطة لجمع البلاستيك في الطريق إلى السوق هو ما يجعل فرزه عادة يومية لدى أسرة كاملة.',
      ],
      impression: [
        'Un étudiant qui doit rendre un dossier tôt le matin peut avoir besoin d’une borne accessible avant l’ouverture des boutiques.',
        'قد يحتاج طالب إلى طباعة بحثه قبل موعد تسليمه صباحًا، فيصبح وقت إتاحة الطباعة مهمًا له بقدر تكلفتها.',
      ],
      'achats-groupes': [
        'Une commande groupée peut réduire le prix d’un produit. Encore faut-il que le lieu de retrait et les quantités conviennent aux familles.',
        'قد يخفّض الشراء الجماعي سعر السلعة، لكن استفادة الأسرة منه تتوقّف أيضًا على الكمية المطلوبة وقرب مكان الاستلام.',
      ],
      'consignes-colis': [
        'Pour une personne qui travaille toute la journée, pouvoir retirer un colis près de chez elle en rentrant le soir peut être décisif.',
        'قد تبدأ فائدة خزانة الطرود لشخص يعمل طوال النهار من قدرته على استلام طرده قرب بيته في طريق عودته مساءً.',
      ],
      'cuisines-partagees': [
        'Pour une personne qui prépare ses premières commandes, pouvoir réserver une cuisine au bon moment peut l’aider à tenir ses engagements.',
        'من يبدأ مشروعًا لإعداد الوجبات قد يحتاج إلى مطبخ مجهّز لبضع ساعات فقط، في توقيت يناسب تسليم طلباته.',
      ],
      'parking-vertical': [
        'À Nouakchott, le temps nécessaire pour récupérer sa voiture peut peser autant que le prix d’une place de stationnement.',
        'في نواكشوط، قد يهمّ السائق أن يستعيد سيارته بسرعة بقدر ما يهمّه أن يجد موقفًا بسعر مناسب.',
      ],
      'centrales-mobiles': [
        'Sur un chantier éloigné, l’utilité d’une centrale solaire mobile dépend aussi du moment où elle arrive et du temps nécessaire à son installation.',
        'في موقع عمل بعيد، قد تتوقّف فائدة المحطة الشمسية المتنقلة على سرعة إيصالها وتجهيزها في الوقت الذي يحتاجها فيه الفريق.',
      ],
      'chariots-solaires': [
        'Pour un vendeur ambulant, une bonne journée de travail peut dépendre de la facilité à déplacer le chariot et de son autonomie jusqu’au soir.',
        'قد تهمّ البائع المتجوّل سهولة تحريك العربة بين الأسواق، وقدرتها على تشغيل معدّاته حتى نهاية يوم العمل.',
      ],
      'toitures-reflechissantes': [
        'Pour les habitants d’une maison, l’intérêt d’un toit réfléchissant se mesure aussi au confort ressenti pendant les heures les plus chaudes.',
        'عندما تشتدّ حرارة الظهيرة، تظهر قيمة السقف العاكس في الراحة التي يشعر بها أهل البيت داخل غرفهم.',
      ],
      'equipements-usage': [
        'Pour un artisan qui reçoit des commandes irrégulières, pouvoir payer une machine uniquement les jours où il en a besoin peut changer ses choix.',
        'قد يختلف قرار الحرفي الذي تتفاوت طلباته من أسبوع لآخر عندما تتاح له إمكانية الدفع مقابل أيام استخدام الآلة فقط.',
      ],
      'assurance-peche': [
        'Pour une famille de pêcheurs, plusieurs jours sans sortie en mer peuvent bouleverser le budget de la semaine.',
        'قد تغيّر بضعة أيام يتعذّر فيها الخروج إلى البحر ميزانية أسرة كاملة تعيش من الصيد التقليدي.',
      ],
      'assurance-climat': [
        'Une même saison de pluies irrégulières peut avoir des conséquences très différentes pour une famille qui cultive la terre et une autre qui élève du bétail.',
        'قد يختلف أثر تأخّر الأمطار على أسرة تنتظر موسم الزراعة عن أثره على أسرة تنتقل بماشيتها بحثًا عن المرعى.',
      ],
      'charbon-actif': [
        'Entre la récupération des noyaux de dattes et la fabrication de charbon actif, il faut comprendre les besoins de ceux qui utiliseront ce matériau.',
        'في دراستنا لتحويل نوى التمر إلى كربون منشّط، نحتاج إلى فهم ما ينتظره من سيستخدم هذا المنتج من حيث الجودة والسعر.',
      ],
      'isolation-laine': [
        'Pour choisir un isolant en laine de mouton, les familles peuvent s’intéresser aussi bien au confort dans la maison qu’à la durée de vie des panneaux.',
        'عند اختيار ألواح العزل من صوف الأغنام، قد تهتمّ الأسرة بمدى الراحة داخل المنزل وبعدد السنوات التي تدوم فيها الألواح.',
      ],
      'materiaux-coquilles': [
        'Pour les personnes qui aménagent une cour ou un trottoir, la résistance d’un pavé à base de coquilles au fil des années est une question concrète.',
        'حين يختار شخص بلاطًا مصنوعًا من الأصداف لفناء منزله، يهمّه أن يعرف كيف سيصمد أمام الاستخدام اليومي لسنوات.',
      ],
    };
    const entry = Object.hasOwn(examples, slug) ? examples[slug] : null;
    return entry
      ? t(...entry)
      : t(
          'Un détail de votre quotidien peut nous faire découvrir un besoin auquel nous n’avions pas pensé en préparant cette étude.',
          'قد يلفت تفصيل من تجربتك اليومية انتباهنا إلى حاجة لم تخطر ببالنا حين بدأنا إعداد هذه الدراسة.',
        );
  }

  function finish() {
    const heading = demo
      ? t('Merci d’avoir essayé le questionnaire', 'شكرًا لتجربة الاستبيان')
      : t('Un grand merci de toute notre équipe', 'لك منّا خالص الامتنان');
    const state = demo
      ? t('Aperçu · Aucune réponse enregistrée', 'معاينة تجريبية · لم تُحفظ أي إجابة')
      : previous
        ? t('Modifications enregistrées', 'حُفظت تعديلاتك')
        : t('Réponse enregistrée', 'تم استلام إجاباتك');
    const paragraphs = demo
      ? [
          t(
            'Cette démonstration est terminée. Aucune donnée n’a été envoyée à l’équipe.',
            'انتهت المعاينة دون إرسال أي بيانات إلى فريق البحث.',
          ),
        ]
      : [
          previous
            ? t(
                'Merci d’avoir pris le temps de relire et de préciser vos réponses. Nous avons bien pris en compte vos corrections et votre participation ne sera comptée qu’une fois.',
                'نقدّر عودتك لمراجعة إجاباتك وحرصك على دقّتها. حفظنا تعديلاتك على ردّك الأصلي، وستُحتسب مشاركتك مرة واحدة فقط.',
              )
            : t(
                'En préparant notre projet de fin d’études, nous voulions comprendre ce qui compte vraiment pour vous. Merci de nous avoir consacré un peu de votre journée et de nous avoir fait confiance.',
                'حين بدأنا إعداد مشروع تخرّجنا، أردنا أن نفهم ما يهمّك في حياتك اليومية. شكرًا لأنك خصّصت لنا من وقتك وشاركتنا رأيك بكلّ ثقة.',
              ),
          researchNote(),
          t(
            'Nous lirons vos réponses avec celles des autres participants pour revoir nos idées et rapprocher notre projet des besoins réels en Mauritanie.',
            'سنقرأ إجاباتك إلى جانب آراء بقية المشاركين، ونراجع على ضوئها أفكارنا ليكون مشروعنا أقرب إلى احتياجات الناس في موريتانيا.',
          ),
        ];
    view.innerHTML = `<section class="surface-card mr-done mr-thanks" aria-labelledby="thanks-heading">
      <div class="thanks-sky" aria-hidden="true">
        <svg viewBox="0 0 460 126" class="thanks-letter" fill="none">
          <g stroke="#91d8cd" stroke-dasharray="3 6" stroke-linecap="round" opacity=".8">
            <path d="M0 60C86 150 156 6 110 26S133 91 189 61"/>
            <path d="M270 64C345 18 394 125 361 96S408 31 460 57"/>
          </g>
          <g fill="#ffda8d">
            <path d="M146 26q1 10 10 11-9 1-10 11-2-10-10-11 8-1 10-11M308 57q1 12 11 13-10 1-11 13-2-12-12-13 10-1 12-13M337 23q1 6 6 7-5 0-6 7-1-7-7-7 6-1 7-7M110 80q1 7 7 8-6 1-7 8-1-7-7-8 6-1 7-8"/>
            <circle cx="164" cy="72" r="2"/><circle cx="291" cy="34" r="2.4"/><circle cx="83" cy="44" r="2"/><circle cx="323" cy="96" r="1.5"/>
          </g>
          <path d="M177 56 225 19Q230 15 235 19L283 56V109H177Z" fill="#d69943"/>
          <path d="m177 56 51 43 55-43" fill="#b77935"/>
          <g class="mr-letter-paper">
            <rect x="190" y="23" width="80" height="79" rx="6" fill="#fffcf2"/>
            <path d="M230 61C226 58 215 51 215 43a8 8 0 0 1 15-4 8 8 0 0 1 15 4C245 51 234 58 230 61Z" fill="#ec6563"/>
            <path d="M211 70h38m-31 7h24" stroke="#9accc2" stroke-width="3" stroke-linecap="round"/>
          </g>
          <path d="M177 56 230 91 283 56V107q0 6-6 6h-94q-6 0-6-6Z" fill="#efb95d"/>
          <path d="M177 56v51q0 6 6 6h94q6 0 6-6V56l-53 34Z" fill="#ffd989"/>
          <path d="m179 111 46-34q5-4 10 0l46 34q-1 2-5 2h-93q-3 0-4-2" fill="#fff0bf"/>
          <path d="M177 56 220 84m63-28-43 28" stroke="#fff2ca" stroke-width="2"/>
        </svg>
      </div>
      <div class="thanks-copy">
        <span class="thanks-state" role="status"><svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="8"/><path d="m6 10 3 3 5-6"/></svg>${state}</span>
        <h1 tabindex="-1" id="thanks-heading">${heading}</h1>
        <div class="mr-letter-text">${paragraphs.map((line) => `<p>${line}</p>`).join('')}</div>
        ${!demo ? `<p class="mr-gratitude">${t('Merci d’avoir fait partie de cette expérience ❤️', 'شكراً لأنك كنت جزءاً من هذه التجربة ❤️')}</p>` : ''}
        <div class="thanks-team"><small>${t('L’équipe de recherche de l’ISCAE', 'فريق البحث بالمعهد العالي للمحاسبة وإدارة المؤسسات')}</small><strong dir="auto">${text(spec.name)}</strong></div>
        ${allowed() && !demo ? `<p class="mr-edit-note">${editText()}</p><button class="button button-primary" id="revise">${t('Modifier mes réponses', 'تعديل إجاباتي')}</button><p id="warn" role="status"></p>` : ''}
      </div></section>`;
    if ($('revise')) $('revise').onclick = resume;
  }
  function showReceipt() {
    done = true;
    render();
    window.scrollTo(0, 0);
    $('thanks-heading').focus({ preventScroll: true });
  }
  function render() {
    const ar = lang === 'ar',
      dir = ar ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    $('brand').textContent =
      innerWidth < 700
        ? 'ISCAE'
        : t(
            'Institut Supérieur de Comptabilité et d’Administration des Entreprises',
            'المعهد العالي للمحاسبة وإدارة المؤسسات',
          );
    $('sub').textContent = t('Projet de fin d’études · Banque & Assurance', 'مشروع تخرج · البنوك والتأمين');
    const dark = document.documentElement.dataset.theme === 'dark';
    const hint = dark ? t('Mode clair', 'الوضع الفاتح') : t('Mode sombre', 'الوضع الداكن');
    $('theme').setAttribute('aria-label', hint);
    $('theme').title = hint;
    $('theme').innerHTML =
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (dark
        ? '<circle cx="12" cy="12" r="4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5M18.5 18.5L20 20M4 20l1.5-1.5M18.5 5.5L20 4"/>'
        : '<path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z"/>') +
      '</svg><span>' +
      hint +
      '</span>';
    $('lang').textContent = t('العربية', 'Français');
    if (failed) {
      view.innerHTML =
        '<div class="surface-card mr-done"><h2>' +
        t('Questionnaire indisponible', 'الاستبيان غير متاح') +
        '</h2><p>' +
        t(
          'Vérifiez le lien, la connexion ou la période de collecte.',
          'تحقق من الرابط والاتصال وفترة استقبال الردود.',
        ) +
        '</p><button class="button button-primary" id="retry">' +
        t('Réessayer', 'إعادة المحاولة') +
        '</button></div>';
      $('retry').onclick = () => location.reload();
      return;
    }
    if (!spec) return;
    if (demo)
      $('sub').textContent = t(
        'Démonstration · Aucune réponse enregistrée',
        'معاينة تجريبية · لا تُحفظ الردود',
      );
    document.title = spec.name[lang] + ' · ' + t('Enquête', 'استبيان');
    const n = spec.questions.length,
      next = t('→', '←'),
      prev = t('←', '→');
    if (done) return finish();
    if (idx < 0) {
      const returning = spec.previous;
      const heroIcon = spec.logo === 'solar' ? '/atelier/iscae-solar-payg-logo.svg' : esc(spec.icon);
      const crest = `<svg class="mr-landscape" viewBox="0 0 480 340" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
        <circle cx="390" cy="93" r="34" fill="#ffd285"/>
        <g fill="none" stroke="#a7ede3" stroke-width="1.1" opacity=".34">
          <path d="M-28 165 Q210 12 540 155"/><path d="M-22 174 Q222 18 545 170"/>
          <path d="M-50 73 Q166 180 535 28"/><path d="M-40 88 Q177 187 560 31"/>
        </g>
        <path fill="#4d9fa3" d="M0 209Q91 165 197 228T480 190V340H0Z"/>
        <path fill="#e9b568" d="M0 255Q150 306 328 228T500 250V340H0Z"/>
        <path fill="#227a80" d="M0 210Q105 217 234 270T480 259V340H0Z"/>
        <path fill="#0d505e" d="M0 300Q130 324 298 274T480 237V340H0Z"/>
        <path d="M0 303Q130 327 298 277T480 240" fill="none" stroke="#ffda8c" stroke-width="2"/>
      </svg>`;
      view.innerHTML = `<section class="hero-section">
        <div class="hero-copy"><span class="academic-badge"><i></i>${t('Enquête de terrain · ISCAE', 'دراسة ميدانية · ISCAE')}</span>
        <h1>${text(spec.title)}</h1>
        ${
          returning
            ? `<div class="mr-return"><b>✓ ${t('Réponse déjà enregistrée', 'سبق أن أرسلت إجاباتك')}</b>
        <p>${allowed() ? editText() : closedText()}</p></div>
        ${allowed() ? `<button id="revise" class="button button-primary hero-cta">${t('Modifier mes réponses', 'تعديل إجاباتي')} ${next}</button><p id="warn" role="status"></p>` : ''}`
            : `<p class="hero-subtitle">${text(spec.intro)}</p>
        <div class="hero-meta"><span><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M8 5h14M8 12h14M8 19h14M2 5h2M2 12h2M2 19h2"/></svg>${n} ${t('questions', 'سؤالًا')}</span>
        <span><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></svg><bdi id="estimatedTime">${durationLabel()}</bdi></span></div>
        ${!demo && (spec.once || allowed()) ? `<p class="mr-policy">${spec.once ? t('Une seule participation. ', 'مشاركة واحدة فقط. ') : ''}${allowed() ? editText() : t('Envoi définitif.', 'الإرسال نهائي.')}</p>` : ''}
        ${spec.email ? `<p class="mr-policy">${t('Votre adresse e-mail sera demandée à la fin et restera confidentielle.', 'سنطلب بريدك الإلكتروني في النهاية ونحافظ على خصوصيته.')}</p>` : ''}
        <button type="button" class="button button-primary hero-cta" id="start">${t('Commencer le questionnaire', 'ابدأ الاستبيان')} <span>${next}</span></button>
        <p class="hero-intro">${t('Cette étude évalue la demande en Mauritanie. Vos réponses servent à la recherche universitaire. Évitez les coordonnées dans les textes libres.', 'تساعدنا إجاباتك في دراسة الطلب في موريتانيا لأغراض البحث الأكاديمي. تجنّب كتابة بيانات الاتصال في الإجابات النصية.')} ${demo ? '' : t('La durée de participation est mesurée.', 'نقيس مدة المشاركة في الاستبيان.')}</p>`
        }
        </div>
        <div class="hero-visual">${crest}<div class="visual-card"><button id="projectEntry" type="button" class="visual-icon project-logo-wrap" aria-label="${text(spec.name)}"><img src="${heroIcon}" alt=""></button><div><span>${text(spec.name)}</span><small>${t('Étude de faisabilité · Mauritanie', 'دراسة جدوى · موريتانيا')}</small></div></div></div></section>`;
      let count = 0,
        lastTap = 0;
      $('projectEntry').onclick = () => {
        const now = Date.now();
        count = now - lastTap < 1400 ? count + 1 : 1;
        lastTap = now;
        if (count === 5) {
          count = 0;
          access(true);
        }
      };
      if ($('revise')) $('revise').onclick = resume;
      if ($('start'))
        $('start').onclick = () => {
          if (!demo && spec.now && !startRequest)
            startRequest = post({ action: 'start', token })
              .then((r) => (r.ok ? r.json() : null))
              .catch(() => null);
          move(0);
        };
      return;
    }
    const q = spec.questions[idx],
      last = idx === n - 1,
      pct = Math.round(((idx + 1) * 100) / n),
      multi = q.type === 'multiple';
    const input =
      q.type === 'number'
        ? `<input id="answer" aria-labelledby="question" type="number" step="any" min="0" max="1000000000000" inputmode="decimal" value="${esc(a[idx])}" placeholder="${t('Saisir un nombre', 'أدخل رقمًا')}">`
        : q.type === 'text'
          ? `<textarea id="answer" aria-labelledby="question" rows="5" maxlength="600" placeholder="${t('Votre réponse', 'إجابتك')}">${esc(a[idx])}</textarea>`
          : '<div class="choices-grid">' +
            q.options
              .map(
                (o, i) =>
                  `<button class="choice-card ${multi ? 'is-multi' : ''}" data-choice="${i}" style="--order:${Math.min(5, i)}"><span class="choice-indicator"></span><span class="choice-label">${text(o)}</span></button>`,
              )
              .join('') +
            '</div>';
    const direction = (idx < previousIndex ? -1 : 1) * (ar ? -1 : 1);
    const startPct = Math.round(((previousIndex + 1) * 100) / n);
    view.innerHTML = `<section class="survey-flow" style="--from:${direction * 22}px;--before:${startPct}%">
    ${
      previous
        ? `<label class="mr-revise">${t('Modifier ma réponse', 'تعديل إجاباتي')}
    <select id="jump" aria-label="${t('Aller à une question', 'انتقل إلى سؤال')}">${spec.questions.map((item, j) => `<option value="${j}" ${j === idx ? 'selected' : ''}>${j + 1} · ${text(item)}</option>`).join('')}</select></label>`
        : ''
    }${progressPanel(n, pct)}
    <div class="surface-card question-card"><div class="question-card-head"><span class="question-number">${String(idx + 1).padStart(2, '0')}</span><div><span class="question-kicker">${text(spec.name)}</span><span class="question-badge ${q.required ? 'required' : 'optional'}">${q.required ? t('Obligatoire', 'إلزامي') : t('Facultatif', 'اختياري')}</span></div></div><h2 id="question" tabindex="-1">${text(q)}</h2>${multi ? '<p>' + t('Plusieurs choix possibles', 'يمكن اختيار أكثر من إجابة') + '</p>' : ''}${input}</div>
 ${last && !demo && needsEmail() ? `<label class="mr-email">${t('Adresse e-mail obligatoire', 'البريد الإلكتروني مطلوب')}<input id="participantEmail" type="email" dir="ltr" autocomplete="off" maxlength="254" required value="${esc(email)}" placeholder="nom@exemple.mr"></label>` : ''}
 <p class="mr-warn" role="alert" id="warn"></p>
 <div class="survey-navigation"><button class="button button-secondary" id="back">${prev} ${t('Précédent', 'السابق')}</button><button class="button button-primary" id="next">${last ? (demo ? t('Terminer', 'إنهاء') : previous ? t('Enregistrer', 'حفظ التعديلات') : t('Envoyer ✓', 'إرسال ✓')) : t('Suivant', 'التالي') + ' ' + next}</button></div>${previous && !last ? `<button id="saveRevision" class="button button-primary">${needsEmail() ? t('Compléter et enregistrer', 'إكمال البيانات والحفظ') : t('Enregistrer les modifications', 'حفظ التعديلات')}</button>` : ''}<p class="privacy-note">${t('Participation volontaire · Aucune connexion requise', 'المشاركة طوعية ولا تتطلب تسجيل الدخول')}</p></section>`;
    // A language or theme change should not replay movement from the previous question.
    previousIndex = idx;
    const buttons = view.querySelectorAll('[data-choice]');
    function paint() {
      buttons.forEach((b, i) => {
        const on = multi ? !!a[idx]?.includes(i) : a[idx] === i;
        b.setAttribute('aria-pressed', String(on));
        b.classList.toggle('is-selected', on);
        b.firstChild.classList.toggle('is-selected', on);
        b.firstChild.textContent = on ? '✓' : '';
      });
    }
    paint();
    buttons.forEach(
      (b, i) =>
        (b.onclick = () => {
          if (busy) return;
          const v = a[idx] || [];
          a[idx] = multi ? (v.includes(i) ? v.filter((j) => j !== i) : v.concat(i)) : i;
          paint();
          warn('');
          if (!multi && !last && !previous && !matchMedia('(prefers-reduced-motion: reduce)').matches)
            $('next').animate?.(
              [{ transform: 'scale(1)' }, { transform: 'scale(1.035)' }, { transform: 'scale(1)' }],
              { duration: 270, easing: 'ease-out' },
            );
        }),
    );
    if ($('answer'))
      $('answer').oninput = (e) => {
        a[idx] = e.target.value;
        warn('');
      };
    if ($('participantEmail')) $('participantEmail').oninput = (e) => (email = e.target.value);
    if ($('jump')) $('jump').onchange = (e) => move(Number(e.target.value));
    if ($('saveRevision'))
      $('saveRevision').onclick = () => {
        if (needsEmail()) return move(n - 1);
        submit(true);
      };
    $('back').onclick = () => move(idx - 1);
    $('next').onclick = () => submit(false);
    async function submit(save) {
      if (busy) return;
      if ($('answer') && !$('answer').reportValidity()) return;
      let v = a[idx];
      if (v == null || (typeof v === 'string' && !v.trim()) || (multi && !v.length)) v = null;
      if (v === null && q.required)
        return warn(t('Veuillez répondre à cette question.', 'يرجى الإجابة عن السؤال.'));
      a[idx] = v !== null && q.type === 'number' ? Number(v) : v;
      if (!last && !save) return move(idx + 1);
      if (demo) return showReceipt();
      if (needsEmail() && !$('participantEmail').reportValidity()) return;
      // A jump during revision can leave a field without pressing Next.
      for (const [j, item] of spec.questions.entries()) {
        let x = a[j];
        if (x == null || (typeof x === 'string' && !x.trim()) || (Array.isArray(x) && !x.length)) x = null;
        if (x !== null && item.type === 'number') x = Number(x);
        if (
          (item.required && x === null) ||
          (item.type === 'number' && x !== null && (!Number.isFinite(x) || x < 0 || x > 1e12))
        ) {
          move(j);
          return warn(t('Vérifiez votre réponse.', 'تحقق من إجابتك عن هذا السؤال.'));
        }
        a[j] = x;
      }
      if (a.every((x) => x === null))
        return warn(t('Donnez au moins une réponse.', 'أجب عن سؤال واحد على الأقل.'));
      busy = true;
      document.querySelectorAll('button,input,textarea,select').forEach((b) => (b.disabled = true));
      warn(t('Envoi…', 'جارٍ الإرسال…'));
      try {
        const start = previous
          ? null
          : await Promise.race([
              startRequest,
              new Promise((resolve) => setTimeout(() => resolve(null), 1800)),
            ]);
        const r = await post({
          answers: a,
          token,
          previous,
          start,
          receipt,
          ...(needsEmail() ? { email } : {}),
        });
        if (r.status === 423) return lockEditing();
        if (r.status === 429) {
          // A second tab may have submitted first. Only a valid cookie offers revision.
          const current = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(10000) });
          const active = current.ok ? await current.json() : null;
          if (active?.previous) {
            setPolicy(active);
            spec.previous = true;
            busy = false;
            move(-1);
            return;
          }
          return warn(
            t(
              'Une réponse a déjà été enregistrée pour cette adresse.',
              'سبق تسجيل رد بهذا البريد. شكرًا لمشاركتك.',
            ),
          );
        }
        if (r.status === 428)
          return warn(
            t(
              'Impossible de confirmer votre participation. Rechargez la page.',
              'تعذّر تأكيد المشاركة. أعد تحميل الصفحة وحاول مجددًا.',
            ),
          );
        if (r.status === 422)
          return warn(t('Vérifiez votre adresse e-mail.', 'تحقّق من صحة البريد الإلكتروني.'));
        if ([404, 409].includes(r.status))
          return warn(
            t(
              'Le formulaire a changé ou la collecte est suspendue. Rechargez la page avant de recommencer.',
              'تغيّر الاستبيان أو توقف الاستقبال. أعد تحميل الصفحة قبل المحاولة من جديد.',
            ),
          );
        const saved = r.ok ? await r.json() : null;
        if (!saved?.ok) throw Error();
        if (!previous) receiptActive = !!saved.editable;
        setPolicy(saved);
        spec.previous = spec.once;
        email = '';
        a.length = 0;
        showReceipt();
      } catch {
        warn(
          t(
            'Envoi non confirmé. Vérifiez la connexion et réessayez.',
            'لم يتأكد الإرسال. تحقق من الاتصال وأعد المحاولة.',
          ),
        );
      } finally {
        busy = false;
        document.querySelectorAll('button,input,textarea,select').forEach((b) => (b.disabled = false));
      }
    }
  }
  function move(i) {
    if (!busy) {
      previousIndex = idx;
      idx = i;
      if (idx < 0 && previous) {
        if (!spec.once) spec.previous = true;
        spec.questions = originalQuestions;
        a.length = 0;
        previous = null;
        savedEmail = false;
        email = '';
      }
      render();
      window.scrollTo(0, 0);
      ($('question') || view).focus({ preventScroll: true });
    }
  }
  let members = [];
  const people =
    '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="9" cy="8" r="4"/><path d="M2 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M16 4a4 4 0 0 1 0 8m2 3a5 5 0 0 1 4 5v1"/></svg>';
  function renderTeam() {
    const section = $('publicTeam');
    if (!section || !members.length) return;
    const title = t('Une recherche portée par une équipe engagée', 'بحث علمي يقوده فريق ملتزم');
    const cards = members
      .map((m, i) => {
        const name = t(m.name_fr, m.name_ar) || m.name_fr || m.name_ar;
        const role =
          t(m.role_fr, m.role_ar) ||
          m.role_fr ||
          m.role_ar ||
          t('Membre de l’équipe de recherche', 'عضو في فريق البحث');
        const photo = m.image_url
          ? '<img class="member-avatar" src="' +
            esc(m.image_url) +
            '" loading="lazy" decoding="async" referrerpolicy="no-referrer" alt="' +
            esc(name) +
            '">'
          : '';
        return `<article class="team-member-card" style="transition-delay:${Math.min(i, 8) * 70}ms">
      <span class="team-member-number" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
      <div class="member-avatar-wrap"><div class="member-avatar member-avatar-placeholder" aria-hidden="true">${people}</div>${photo}<span class="member-status-dot"></span></div>
      <div class="member-copy"><h3 dir="auto">${esc(name)}</h3><p dir="auto">${esc(role)}</p></div></article>`;
      })
      .join('');
    section.innerHTML = `<div class="team-heading"><div class="team-heading-icon" aria-hidden="true">${people}</div>
      <div><span class="eyebrow">${t('Équipe du projet', 'فريق المشروع')}</span><h2 id="team-title">${title}</h2>
      <p>${t('Découvrez les membres qui contribuent à cette étude académique.', 'تعرّفوا على أعضاء الفريق المساهمين في هذه الدراسة الأكاديمية.')}</p></div></div>
      <div class="team-grid ${members.length >= 4 ? 'has-many' : ''}" data-size="${members.length}">${cards}</div>`;
    section.hidden = false;
    section.querySelectorAll('img').forEach((img) => {
      img.onerror = () => img.remove();
    });
    const grid = section.querySelector('.team-grid');
    requestAnimationFrame(() => grid.classList.add('is-visible'));
  }
  async function loadTeam() {
    if (spec.teamIds?.length === 0) return;
    try {
      const res = await fetch('/api/field?team=active', {
        cache: 'no-store',
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) return;
      const { members: list } = await res.json();
      members = list.filter((m) => !spec.teamIds || spec.teamIds.includes(m.id));
      renderTeam();
    } catch {
      /* The questionnaire remains usable if the public directory is offline. */
    }
  }
  $('theme').onclick = () => {
    if (busy) return;
    const h = document.documentElement;
    h.dataset.theme = h.dataset.theme === 'dark' ? 'light' : 'dark';
    render();
  };
  $('lang').onclick = () => {
    if (busy) return;
    lang = t('ar', 'fr');
    render();
    renderTeam();
  };
  async function access(principal) {
    if (demo || busy || !spec || failed || $('portal').open) return;
    const panel = $('portal');
    $('portalName').textContent = principal
      ? t('Connexion sécurisée', 'دخول آمن')
      : t('Accès des membres', 'دخول الأعضاء');
    $('portalBody').textContent = t('Chargement…', 'جارٍ التحميل…');
    $('portalClose').textContent = t('Fermer', 'إغلاق');
    $('portalClose').onclick = () => panel.close();
    panel.showModal();
    try {
      portalReady ??= new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = document.querySelector('meta[name="mr-portal"]').content;
        script.onload = resolve;
        script.onerror = reject;
        document.head.append(script);
      });
      await portalReady;
      if (panel.open)
        window.fieldPortal({
          principal,
          slug,
          lang,
          t,
          esc,
          panel,
          spec,
          onDuration(minutes, settings) {
            spec.minutes = minutes;
            spec.once = settings.once;
            spec.email = settings.email;
            setPolicy({ editable: settings.editAllowed ?? settings.once, until: settings.editUntil || null });
            if (idx < 0 || done) render();
          },
        });
    } catch {
      portalReady = null;
      $('portalBody').textContent = t('Connexion indisponible', 'تعذر فتح تسجيل الدخول');
    }
  }
  async function refreshPolicy() {
    if (document.hidden || busy || !spec || demo || !(done || previous || idx < 0)) return;
    try {
      const r = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
      if (!r.ok || busy) return;
      const next = await r.json();
      if (next.edition !== spec.edition || busy || next.once !== spec.once) return;
      const before = allowed();
      setPolicy(next);
      if (!allowed() && previous && !done) lockEditing();
      else if (before !== allowed() && (done || idx < 0)) render();
    } catch {}
  }
  document.addEventListener('visibilitychange', refreshPolicy);
  // Manual closure reaches a receipt left open. The database always enforces the current rule.
  setInterval(() => {
    if (!demo && spec && (done || previous || (idx < 0 && spec.previous)) && !$('portal').open)
      refreshPolicy();
  }, 45000);
  $('memberEntry').onclick = () => access(false);
  addEventListener('pagehide', () => {
    if ($('portal').open) $('portal').close();
  });
  addEventListener('pageshow', (e) => {
    if (e.persisted) location.reload();
  });
  render();
  (
    window.mrSurveyRequest ||
    fetch(demo ? '/atelier/demo.json' : url, { cache: 'no-store', signal: AbortSignal.timeout(20000) })
  )
    .then((r) => (r?.ok ? r.json() : Promise.reject()))
    .then((s) => {
      if (!s.questions?.length) throw Error();
      spec = s;
      originalQuestions = s.questions;
      setPolicy(s);
      render();
      loadTeam();
    })
    .catch(() => {
      failed = true;
      render();
    });
})();
