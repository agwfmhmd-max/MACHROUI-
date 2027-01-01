'use strict';
const art = require('./survey-art');

// Keep descriptions and proposals inside one dialog. Only an explicitly selected
// visual enters the editable draft. Its publication uses the regular revision check.
function createAssistant({ t, esc, lang, generate, current, select }) {
  const box = document.createElement('section');
  box.className = 'design-ai';
  const $ = (key) => box.querySelector(key);
  const drafts = [];
  let pending = false,
    closed = false,
    selected = null;
  const sparkle =
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M10 2Q11 11 20 12Q11 13 10 22Q9 13 0 12Q9 11 10 2M19 0Q20 5 24 5Q20 6 19 10Q18 6 14 5Q18 5 19 0"/></svg>';
  box.innerHTML = `<h3>${sparkle}${t('Demander un design à l’IA', 'طلب تصميم بالذكاء الاصطناعي')}</h3>
  <label>${t('Décrivez votre en-tête', 'صِف التصميم الذي تريده')}
    <textarea id="description" dir="auto" rows="3" maxlength="900" placeholder="${t('Un phare blanc sur fond bleu nuit, des vagues turquoise et une progression dorée…', 'منارة بيضاء على خلفية كحلية، وموج فيروزي وشريط تقدّم ذهبي…')}"></textarea>
  </label>
  <div class="ideas">
   <button type="button" data-example="0">${t('Littoral', 'الساحل')}</button>
   <button type="button" data-example="1">${t('Soleil', 'الطاقة الشمسية')}</button>
   <button type="button" data-example="2">${t('Artisanat', 'الزخرفة الموريتانية')}</button>
  </div>
  <label class="flag"><input type="checkbox" id="refine">${t('Modifier le visuel en cours', 'تعديل التصميم المعروض حاليًا')}</label>
  <label class="flag"><input type="checkbox" id="captions">${t('Proposer aussi les messages en arabe et en français', 'اقتراح عبارات أعلى الأسئلة بالعربية والفرنسية أيضًا')}</label>
  <button id="generate" type="button" class="main"></button>
  <p class="explain">${t('Seuls la description et, pour une retouche, les éléments visuels sont transmis au modèle. Ne saisissez pas de données personnelles.', 'يصل إلى المساعد وصفك فقط وعناصر الرسم عند طلب تعديله. تجنّب إدخال بيانات شخصية.')}</p>
  <div class="ai-note" aria-live="polite"></div>
  <div class="offers"></div>`;
  const prompt = $('#description'),
    send = $('#generate'),
    note = $('.ai-note'),
    offers = $('.offers');
  const examples = [
    t(
      'Un phare blanc éclairant une pirogue, de petites vagues turquoise sur fond bleu nuit, une ligne de progression dorée.',
      'منارة بيضاء تضيء زورقًا صغيرًا، مع موج فيروزي على خلفية كحلية وشريط تقدّم ذهبي.',
    ),
    t(
      'Un panneau solaire au lever du jour avec une lumière dorée sur un dégradé vert profond. Progression en perles, sans pourcentage.',
      'لوح شمسي تشرق خلفه شمس ذهبية، خلفية خضراء داكنة متدرّجة، والتقدّم على شكل لآلئ دون نسبة مئوية.',
    ),
    t(
      'Des losanges entrelacés inspirés des tapis mauritaniens, sable et cuivre sur fond indigo, sans animation.',
      'زخارف هندسية متشابكة مستوحاة من السجاد الموريتاني بالرملي والنحاسي على خلفية نيلية دون حركة.',
    ),
  ];
  function button() {
    send.disabled = pending || !prompt.value.trim();
    send.setAttribute('aria-busy', pending);
    send.textContent = pending
      ? t('Création en cours…', 'جارٍ إنشاء التصميم…')
      : t('Générer un design', 'إنشاء التصميم');
  }
  function display() {
    offers.innerHTML = drafts
      .map((draft, i) => {
        const x = draft.design;
        return `<article class="proposal">
        <div class="art" style="${art.background(x, lang)}">${art.drawing(x.layers)}<i class="${x.track}" style="--fill:${x.tones[2]}"></i></div>
        <strong dir="auto">${esc(draft.name)}</strong>
        ${x.ar ? `<p>${t('Avec les messages AR et FR', 'يشمل عبارات عربية وفرنسية')}<br><span dir="auto">${esc(x[lang].welcome)}</span></p>` : ''}
        <button type="button" data-offer="${i}">${t('Prévisualiser et modifier', 'معاينة وتعديل')}</button>
       </article>`;
      })
      .join('');
    if (drafts.length) {
      offers.insertAdjacentHTML(
        'afterbegin',
        `<p>${t('Essais privés. Seul le bouton de validation applique le design à cette enquête.', 'هذه اقتراحات خاصة. لن يظهر التصميم في الاستبيان إلا بعد اعتماده.')}</p>`,
      );
    }
  }
  prompt.oninput = button;
  button();
  async function ask() {
    if (pending || !prompt.value.trim()) return;
    const request = { description: prompt.value.trim(), lang, captions: $('#captions').checked };
    if ($('#refine').checked) request.current = art.visual(current());
    pending = true;
    button();
    note.textContent = '';
    try {
      const { proposal } = await generate(request);
      if (closed) return;
      if (
        !proposal?.design?.layers ||
        !proposal.design.tones ||
        !art.valid(proposal.design) ||
        typeof proposal.name !== 'string'
      )
        throw Error('format');
      drafts.unshift(proposal);
      drafts.length = Math.min(drafts.length, 5);
      display();
      note.textContent = t('Le design est prêt.', 'التصميم جاهز للمعاينة.');
      if (box.isConnected && box.closest('.controls')?.hidden === false)
        offers.querySelector('article').scrollIntoView({ block: 'nearest' });
    } catch (error) {
      if (closed) return;
      note.textContent =
        error.status === 402
          ? t('Crédit gratuit indisponible ou non vérifié. Vous pouvez modifier le design ici.', 'تعذّر تأكيد توفر الرصيد المجاني. يمكنك تعديل التصميم هنا.')
          : error.status === 429
          ? t('Patientez une minute avant de réessayer.', 'انتظر دقيقة ثم أعد المحاولة.')
          : [401, 403].includes(error.status)
            ? t('Reconnectez-vous au compte autorisé.', 'أعد الدخول بالحساب المخوّل.')
            : t(
                'Création indisponible. Réessayez ou précisez la description. Votre design est conservé.',
                'تعذّر إنشاء التصميم. أعد المحاولة أو وضّح الوصف. لم يتغيّر تصميمك.',
              );
    } finally {
      pending = false;
      button();
    }
  }
  box.onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    e.stopPropagation();
    if (b === send) return ask();
    if (b.dataset.example != null) {
      prompt.value = examples[b.dataset.example];
      prompt.focus();
      button();
      return;
    }
    if (b.dataset.offer != null) {
      selected = drafts[b.dataset.offer];
      select(selected.design);
      $('#refine').checked = true;
    }
  };
  return {
    box,
    title: () => selected?.name,
    close() {
      closed = true;
    },
    refine() {
      $('#refine').checked = true;
      prompt.focus({ preventScroll: true });
      prompt.select();
      box.scrollIntoView({ block: 'start' });
    },
  };
}
module.exports = { createAssistant };
