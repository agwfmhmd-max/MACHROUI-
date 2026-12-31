(() => {
  'use strict';
  // Shared by the authenticated editor, the public survey and the API.
  // No user-supplied markup, styles, URLs or executable templates.
  const palettes = {
    jade: ['#092e42', '#0b555e', '#178883', 'Jade', 'اليشم'],
    indigo: ['#181a45', '#383879', '#6863a5', 'Indigo', 'النيلي'],
    amber: ['#482238', '#8e422c', '#bc6b34', 'Ambre', 'العنبر'],
    azure: ['#09284b', '#125788', '#168bac', 'Atlantique', 'الأطلسي'],
    rose: ['#412443', '#813962', '#b95669', 'Hibiscus', 'الكركديه'],
    forest: ['#0a302b', '#1f5740', '#438450', 'Forêt', 'الغابة'],
    plum: ['#251b45', '#583c81', '#8656a0', 'Améthyste', 'الجمشت'],
    ink: ['#0e1c2d', '#284056', '#476079', 'Encre', 'الحبر'],
  };
  const motifs = {
    plane: ['Envol', 'انطلاقة'],
    moon: ['Clair de lune', 'ضوء القمر'],
    sun: ['Aurore', 'شروق'],
    weave: ['Tissage', 'نسيج'],
    sail: ['Au large', 'إبحار'],
    seed: ['Éclosion', 'براعم'],
    book: ['Pages', 'صفحات'],
    star: ['Boussole', 'بوصلة'],
    idea: ['Étincelle', 'إلهام'],
    kite: ['Brise', 'نسيم'],
    peaks: ['Sommets', 'قمم'],
    orbit: ['Orbite', 'مدار'],
  };
  const tracks = { line: ['Ligne', 'خط'], beads: ['Perles', 'لآلئ'], tiles: ['Segments', 'مقاطع'] };
  const limits = {
    welcome: 100,
    early: 100,
    quarter: 100,
    half: 100,
    end: 100,
    last: 100,
    review: 100,
    heading: 150,
    intro: 650,
    example: 650,
    ending: 650,
    updated: 650,
    gratitude: 240,
    signature: 160,
  };
  const sets = { motif: motifs, palette: palettes, track: tracks };
  const defaults = { motif: 'plane', palette: 'jade', track: 'line', motion: true, percent: true };
  const object = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
  // The model may describe shapes, never HTML or SVG elements. Limit geometry
  // both here and at the write boundary. One layer is a fill or a stroked path.
  const patterns = {
    halo: ['Cercles', 'دوائر'],
    grid: ['Points', 'نقاط'],
    clean: ['Épuré', 'بسيط'],
    rays: ['Rayons', 'أشعة'],
  };
  const hex = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
  function pathOK(d) {
    if (
      typeof d !== 'string' ||
      d.length > 650 ||
      !/^M/i.test(d) ||
      !/^[MmLlHhVvCcSsQqTtAaZz0-9+.,\s-]+$/.test(d)
    )
      return false;
    const arity = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };
    const chunks = d.match(/[a-z][^a-z]*/gi);
    if (!chunks || chunks.length > 64) return false;
    let drawn = false;
    for (const chunk of chunks) {
      const command = chunk[0].toUpperCase(),
        size = arity[command];
      const rest = chunk.slice(1).trim();
      if (!size) {
        if (rest) return false;
        continue;
      }
      const tokens = rest.match(/[+-]?(?:\d+(?:\.\d*)?|\.\d+)|[^\s,]/g);
      if (!tokens || tokens.length % size || tokens.some((v) => !(Math.abs(Number(v)) <= 512))) return false;
      if (command === 'A' && tokens.some((v, i) => [3, 4].includes(i % 7) && !['1', '0'].includes(v)))
        return false;
      if (command !== 'M' || tokens.length > 2) drawn = true;
    }
    return drawn;
  }
  function layersOK(v) {
    return (
      Array.isArray(v) &&
      v.length > 0 &&
      v.length <= 16 &&
      v.every(
        (el) =>
          object(el) &&
          Object.keys(el).length === 3 &&
          hex(el.color) &&
          Number.isInteger(el.width) &&
          el.width >= 0 &&
          el.width <= 6 &&
          pathOK(el.d),
      ) &&
      v.reduce((n, el) => n + el.d.length, 0) <= 5200
    );
  }
  function drawing(layers) {
    if (!layersOK(layers)) return '';
    return `<svg class="mr-plane mr-drawing" viewBox="0 0 228 80" aria-hidden="true" fill="none" stroke-linejoin="round" stroke-linecap="round"><g class="paper-wing">${layers.map(({ d, color, width }) => `<path d="${d}" ${width ? `stroke="${color}" stroke-width="${width}"` : `fill="${color}"`}/>`).join('')}</g></svg>`;
  }
  const visualKeys = ['motif', 'palette', 'motion', 'percent', 'track', 'pattern', 'tones', 'layers'];
  function visual(x) {
    const result = {};
    for (const k of visualKeys) if (Object.hasOwn(x, k)) result[k] = x[k];
    return result;
  }
  function colors(x) {
    const [a, b] = palettes[x.palette];
    return x.tones || [a, b, '#ffdb89'];
  }
  function background(x, lang) {
    if (!x.tones) return backdrop(x.palette, lang);
    const [a, b, accent] = x.tones;
    const luminance = (color) =>
      color
        .slice(1)
        .match(/../g)
        .reduce((sum, c, i) => {
          const v = parseInt(c, 16) / 255;
          return (
            sum + [0.2126, 0.7152, 0.0722][i] * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
          );
        }, 0);
    // Keep the label legible over mixed light/dark gradients, including long text.
    const light = luminance(a) > 0.23,
      ink = light ? '#081926' : '#ffffff';
    const veil = light
      ? luminance(b) < 0.23
        ? '#ffffff90'
        : '#ffffff14'
      : Math.max(luminance(a), luminance(b)) > 0.16
        ? '#00132285'
        : '#00132216';

    return `background:linear-gradient(${veil},${veil}),linear-gradient(${lang === 'ar' ? '-' : ''}112deg,${a},${b});color:${ink};--mr-accent:${accent};--mr-rate:${ink};--mr-rail:${light ? '#00223938' : '#ffffff38'}`;
  }
  function valid(x) {
    return (
      object(x) &&
      Object.entries(x).every(([k, v]) => {
        if (k === 'pattern') return typeof v === 'string' && Object.hasOwn(patterns, v);
        if (k === 'tones') return Array.isArray(v) && v.length === 3 && v.every(hex);
        if (k === 'layers') return layersOK(v);
        if (k === 'fr' || k === 'ar')
          return (
            object(v) &&
            Object.entries(v).every(
              ([key, text]) =>
                Object.hasOwn(limits, key) &&
                typeof text === 'string' &&
                text.length <= limits[key] &&
                !text.includes('\0'),
            )
          );
        if (k === 'motion' || k === 'percent') return typeof v === 'boolean';
        return Object.hasOwn(sets, k) && typeof v === 'string' && Object.hasOwn(sets[k], v);
      })
    );
  }
  function normalize(value) {
    const result = { ...defaults, ar: {}, fr: {} };
    if (!valid(value)) return result;
    for (const k of Object.keys(defaults)) result[k] = value[k] ?? defaults[k];
    if (value.tones) result.tones = [...value.tones];
    if (value.layers) result.layers = value.layers.map(({ d, color, width }) => ({ d, color, width }));
    if (value.pattern) result.pattern = value.pattern;
    for (const l of ['fr', 'ar'])
      for (const k of Object.keys(limits)) {
        const text = value[l]?.[k]?.trim();
        if (text) result[l][k] = text;
      }
    return result;
  }
  function backdrop(key, lang) {
    const [a, b, c] = palettes[key];
    const rtl = lang === 'ar';
    return `background:radial-gradient(ellipse at ${rtl ? '0' : '100%'} 0%,${c} 0%,transparent 68%),linear-gradient(${rtl ? '-' : ''}120deg,${a},${b})`;
  }
  const plane = `<svg class="mr-plane" viewBox="0 0 228 80" aria-hidden="true" fill="none">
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
        </svg>`;
  // Keep the examples independent of the respondent's answers.
  function researchNote(slug, t) {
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

  function copy(slug, lang, look) {
    const t = (fr, ar) => (lang === 'ar' ? ar : fr);
    return {
      review: t('Relisez vos réponses à votre rythme', 'راجع إجاباتك على مهلك'),
      welcome: t('Votre avis compte', 'مرحبًا بيك، رأيك يهمّنا'),
      last: t('Merci pour votre confiance', 'شكرًا لثقتك بنا'),
      end: t('Merci pour votre temps', 'يعطيك الصحّة على وقتك'),
      half: t('Chaque détail compte', 'كلّ تفصيل يهمّنا'),
      quarter: t('Votre expérience nous éclaire', 'نتعلّم من تجربتك'),
      early: t('Prenez votre temps', 'خذ وقتك في الإجابة'),
      heading: t('Un grand merci de toute notre équipe', 'لك منّا خالص الامتنان'),
      updated: t(
        'Merci d’avoir pris le temps de relire et de préciser vos réponses. Nous avons bien pris en compte vos corrections et votre participation ne sera comptée qu’une fois.',
        'نقدّر عودتك لمراجعة إجاباتك وحرصك على دقّتها. حفظنا تعديلاتك على ردّك الأصلي، وستُحتسب مشاركتك مرة واحدة فقط.',
      ),
      intro: t(
        'En préparant notre projet de fin d’études, nous voulions comprendre ce qui compte vraiment pour vous. Merci de nous avoir consacré un peu de votre journée et de nous avoir fait confiance.',
        'حين بدأنا إعداد مشروع تخرّجنا، أردنا أن نفهم ما يهمّك في حياتك اليومية. شكرًا لأنك خصّصت لنا من وقتك وشاركتنا رأيك بكلّ ثقة.',
      ),
      ending: t(
        'Nous lirons vos réponses avec celles des autres participants pour revoir nos idées et rapprocher notre projet des besoins réels en Mauritanie.',
        'سنقرأ إجاباتك إلى جانب آراء بقية المشاركين، ونراجع على ضوئها أفكارنا ليكون مشروعنا أقرب إلى احتياجات الناس في موريتانيا.',
      ),
      gratitude: t(
        'Merci d’avoir fait partie de cette expérience ❤️',
        'شكراً لأنك كنت جزءاً من هذه التجربة ❤️',
      ),
      signature: t('L’équipe de recherche de l’ISCAE', 'فريق البحث بالمعهد العالي للمحاسبة وإدارة المؤسسات'),
      example: researchNote(slug, t),
      ...look?.[lang],
    };
  }
  // A common, mirrored 228 × 80 canvas keeps illustrations aligned in both languages.
  const scenes = {
    moon: `<path d="M8 56 42 21 84 45 123 17 154 45 210 63" stroke="#b6efe4" stroke-dasharray="3 5"/><g fill="#abdcd9"><circle cx="42" cy="21" r="3"/><circle cx="84" cy="45" r="4"/><circle cx="123" cy="17" r="3"/></g><path fill="#ffdf92" d="M166 8a31 31 0 1 0 35 43A32 32 0 0 1 166 8"/><path fill="#fff9e7" d="m185 7 3 13 13 4-13 3-3 13-4-13-13-3 13-4Z"/>`,
    sun: `<circle cx="155" cy="45" r="29" fill="#ffdf92"/><path d="M135 46h40m-45-8h50m-43-8h36" stroke="#fff8d6" stroke-width="2"/><path d="M10 53Q40 22 107 46T227 37Q206 61 146 68T10 53" fill="#65cec0"/><path d="M5 52Q60 80 136 55T226 61Q176 94 5 52" fill="#fff0c5"/><path d="M35 14q12 0 16 8 6-10 16-9m-1 19q9-2 12 3 4-8 12-7" stroke="#fffcdf" stroke-width="2"/>`,
    weave: `<g stroke="#fdd88d" stroke-width="3"><path d="m1 40 32-29 62 58 61-58 61 58M1 40l32 29 62-58 61 58 61-58"/><path d="m5 40 28-22 62 58 61-58 57 51" opacity=".48"/></g><g fill="#9ee6d2"><path d="m14 40 19-17 18 17-18 17Zm62 0 19-17 18 17-18 17Zm61 0 19-17 18 17-18 17Z"/></g><path d="m144 40 12-10 11 10-11 10Z" fill="#fff"/>`,
    sail: `<circle cx="172" cy="35" r="30" fill="#ffdc8b" opacity=".33"/><path d="M150 5v46h-49q35-16 49-46" fill="#fff9e5"/><path d="M156 10q29 16 37 41h-37Z" fill="#ffcf79"/><path d="m92 55 114-1-17 11h-85Z" fill="#9ef0dc"/><path d="M18 63q24-10 48 0t48 0m-61 8q20-8 40 0t40 0 40 0 43 0M36 24q9-1 13 5 2-9 13-9" stroke="#c4ffef" stroke-width="2"/>`,
    seed: `<g fill="#9de9c9"><path d="M150 70q-10-54 51-65-2 44-47 42M148 61q-5-42-61-34 14 36 61 34"/><path d="M84 64Q63 40 33 48q18 24 51 16" opacity=".6"/></g><circle cx="115" cy="13" r="10" fill="#ffdb85"/><path d="M150 73q-4-34 36-55m-80 18q41 12 44 37M65 70q78 6 149-6" stroke="#fff4c3" stroke-width="2"/>`,
    book: `<path d="m79 20 66 12 66-12v46q-37-3-66 8-29-11-66-8" fill="#65c9ba"/><path d="M85 10q34-3 60 14v43q-30-13-60-12" fill="#fff8dc"/><path d="M145 24q26-17 60-14v45q-30-1-60 12" fill="#ffdb89"/><path d="M96 24q21 0 37 8m-37 2q21 1 37 8m24-10q13-7 37-8m-37 18q13-7 37-8" stroke="#bf9046" stroke-width="2"/><path d="M3 45q41 15 69-21" stroke="#8edde2" stroke-dasharray="3 5"/>`,
    star: `<path d="M0 56Q44 10 67 34T150 44" stroke="#d3ffee" stroke-dasharray="3 5"/><circle cx="155" cy="40" r="33" stroke="#86dacf" stroke-width="2"/><circle cx="155" cy="40" r="27" stroke="#fff5ce" stroke-dasharray="2 5"/><path d="M155 2l7 31 31 7-31 7-7 31-7-31-31-7 31-7Z" fill="#ffdb86"/><path d="m155 40 26-25-20 31-32 19Z" fill="#fffbe8"/><circle cx="155" cy="40" r="5" fill="#147774"/>`,
    idea: `<path d="M148 56c0-12-13-13-13-28a24 24 0 0 1 48 0c0 15-12 17-12 28Z" fill="#ffe49a"/><path d="m159 56-8-27 8 5 9-5-9 27" stroke="#dc8c3b" stroke-width="3"/><path d="M147 61h25m-21 7h16m-12 6h8M118 9l8 6m-15 18h11m-5 23 10-7m65-34 8-6m-5 24h11m-16 16 10 7" stroke="#a6efde" stroke-width="3"/>`,
    kite: `<path d="M2 29c20 36 76 33 64 8s-49 45 43 26q31-6 42-22" stroke="#b6edd3" stroke-width="2"/><path d="m139 19 36-16 30 27-47 34Z" fill="#fff1d3"/><path d="m139 19 33 6-14 39Zm36-16 30 27-33-5Z" fill="#ffbd66"/><path d="m80 55 18 18-2-17-16 18m41-28 18 12-5-15-8 18" fill="#81e9ca"/>`,
    peaks: `<circle cx="140" cy="34" r="28" fill="#ffdc87"/><path d="m9 66 81-50 52 50" fill="#8ce0d1"/><path d="m67 30 23-14 20 20-23-9-5 8" fill="#fff5d5"/><path d="m80 66 84-57 62 57" fill="#4a9fa1"/><path d="m129 33 35-24 32 30-31-11-5 10-10-10" fill="#fff9db"/><path d="M15 66h211" stroke="#ffdc87" stroke-width="2"/>`,
    orbit: `<circle cx="148" cy="40" r="29" fill="#ffdd92"/><path d="M124 25q14 13 41-8M119 39q14 12 57-9M131 60q22 4 45-13" stroke="#e6994d" stroke-width="3"/><ellipse cx="148" cy="40" rx="75" ry="13" transform="rotate(-16 148 40)" stroke="#c6fff0" stroke-width="3"/><circle cx="54" cy="24" r="7" fill="#87e4df"/>`,
  };
  function icon(key) {
    if (key === 'plane' || !Object.hasOwn(scenes, key)) return plane;
    return `<svg class="mr-plane" viewBox="0 0 228 80" aria-hidden="true" fill="none" stroke-linejoin="round" stroke-linecap="round"><g fill="#fff1b2"><path d="M21 9q1 7 8 8-7 1-8 8-1-7-8-8 7-1 8-8M214 39l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"/><circle cx="69" cy="7" r="2"/></g><g class="paper-wing">${scenes[key]}</g></svg>`;
  }
  const api = {
    motifs,
    palettes,
    tracks,
    limits,
    normalize,
    valid,
    copy,
    backdrop,
    icon,
    background,
    visual,
    colors,
    patterns,
    drawing,
  };
  if (typeof module !== 'undefined') module.exports = api;
  else window.MrSurveyArt = api;
})();
