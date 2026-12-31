'use strict';
const css = require('./designer.css');
const art = require('./survey-art');
const { createAssistant } = require('./design-assistant');
const catalog = Object.keys(art.motifs)
  .slice(0, 8)
  .map((motif, i) => ({
    motif,
    palette: Object.keys(art.palettes)[i],
    track: ['line', 'beads', 'line', 'tiles', 'beads', 'line', 'tiles', 'line'][i],
  }));
const headerFields = {
  welcome: ['Première question', 'السؤال الأول'],
  early: ['Début', 'البداية'],
  quarter: ['Premier quart', 'الربع الأول'],
  half: ['Milieu', 'المنتصف'],
  end: ['Dernier quart', 'الربع الأخير'],
  last: ['Dernière question', 'السؤال الأخير'],
  review: ['Relecture des réponses', 'مراجعة الإجابات'],
};
const thanksFields = {
  heading: ['Titre', 'العنوان'],
  intro: ['Mot d’accueil', 'كلمة الشكر'],
  example: ['Message propre au projet', 'فقرة خاصة بالمشروع'],
  ending: ['Suite de l’étude', 'كيف سنستفيد من الإجابات'],
  gratitude: ['Mot de fin', 'العبارة الختامية'],
  signature: ['Signature de l’équipe', 'توقيع الفريق'],
  updated: [
    'Après une correction • remplace le premier paragraphe',
    'عند تعديل الرد • تحل محل الفقرة الأولى',
  ],
};
// Rotate through additional illustrations, palettes and meters, without submitting a prompt or any survey data.
function proposals(round, color) {
  const keys = Object.keys(art.motifs);
  const colors = Object.keys(art.palettes);
  return Array.from({ length: 4 }, (_, j) => ({
    motif: keys[(8 + 4 * round + j) % keys.length],
    palette: color || colors[(round + j * 3 + 2) % colors.length],
    track: Object.keys(art.tracks)[(j + Math.floor(round / 3) + 1) % 3],
  }));
}
async function openStudio({ box, lang, t, esc, slug, record, canEdit, tab, snapshot, save, generate }) {
  let rev = record.rev,
    look = art.normalize(record.appearance),
    baseline = JSON.stringify(look);
  let api,
    saving = false,
    page = '-1',
    language = lang,
    round = 0,
    suggestions = [],
    color = '',
    phone = false;
  const host = document.createElement('div');
  const root = host.attachShadow({ mode: 'open' });
  const $ = (selector) => root.querySelector(selector);
  const options = (obj, value) =>
    Object.entries(obj)
      .map(
        ([k, labels]) =>
          `<option value="${k}" ${k === value ? 'selected' : ''}>${t(...labels.slice(-2))}</option>`,
      )
      .join('');
  const action = (id, label, cls = '') =>
    `<button type="button" class="${cls}" data-act="${id}">${label}</button>`;
  const preview = t('Aperçu complet', 'معاينة كاملة'),
    design = t('En-tête des questions', 'تصميم أعلى الأسئلة'),
    thanks = t('Remerciements', 'رسالة الشكر');
  root.innerHTML = `<style>${css}</style><dialog id="mr-studio" dir="${lang === 'ar' ? 'rtl' : 'ltr'}" aria-labelledby="studio-title">
 <div class="bar">
  <div class="brand"><strong id="studio-title">${esc(snapshot.name[lang])}</strong>
   <small>${t('Aperçu privé · Aucune réponse ni durée enregistrée', 'معاينة خاصة · لا تُسجّل الإجابات أو مدّة المشاركة')}</small></div>
  ${action('close', t('Fermer', 'إغلاق') + ' ×')}
 </div>
 <div class="tabs">${action('preview', preview)}${canEdit ? action('design', design) + action('thanks', thanks) : ''}</div>
 <div class="work">
   <div class="controls" hidden></div>
   <div class="stage">
    <div class="nav">
     <select id="page" aria-label="${t('Aller à', 'الانتقال إلى')}">
       <option value="-1">${t('Introduction', 'المقدمة')}</option>
       ${snapshot.questions.map((q, i) => `<option value="${i}">${i + 1} · ${esc(q[lang].slice(0, 65))}</option>`).join('')}
       <option value="review">${t('Relecture', 'مراجعة الإجابات')}</option>
       <option value="thanks">${thanks}</option><option value="updated">${t('Après modification', 'بعد تعديل الرد')}</option>
     </select>
     ${action('restart', t('Recommencer', 'البدء من جديد'))}
     ${action('receipt', thanks)}
     ${action('phone', t('Mobile', 'الهاتف'))}
    </div>
    <div class="screen"><iframe title="${preview}" src="/atelier/enquete.html?preview=1"></iframe></div>
   </div>
 </div>
 <div class="foot" ${!canEdit ? 'hidden' : ''}>
   <span role="status"></span>
   ${action('reset', t('Réinitialiser', 'استعادة الأصل'))}
   ${action('save', t('Enregistrer le design et les textes', 'حفظ التصميم والنصوص'), 'main')}
 </div>
 </dialog>`;
  const dialog = $('dialog'),
    controls = $('.controls'),
    frame = $('iframe'),
    status = $('[role=status]');
  const changed = () => JSON.stringify(art.normalize(look)) !== baseline;
  const isTab = (k) => ['design', 'thanks', 'preview'].includes(k);
  function reflect(note) {
    const unsaved = changed();
    $('[data-act=save]').textContent =
      look.layers || look.tones || beforeAI
        ? t('Valider et enregistrer', 'اعتماد التصميم وحفظه')
        : t('Enregistrer le design et les textes', 'حفظ التصميم والنصوص');
    $('[data-act=save]').disabled = saving || !unsaved;
    $('[data-act=reset]').hidden = tab === 'preview';
    $('.foot').hidden = !canEdit || (tab === 'preview' && !unsaved && !note);
    status.textContent =
      note ||
      (unsaved
        ? t('Modifications non enregistrées', 'تعديلات لم تُحفظ')
        : t('Pour cette enquête uniquement', 'لهذا الاستبيان فقط'));
  }
  function update() {
    api?.update(look, language);
    reflect();
  }
  function goto(value) {
    api?.go(String(value));
  }
  function switchTab(key) {
    tab = key;
    dialog.dataset.tab = tab;
    for (const b of root.querySelectorAll('.tabs button'))
      b.setAttribute('aria-pressed', b.dataset.act === tab);
    controls.hidden = tab === 'preview';
    if (!controls.hidden) {
      draw();
      controls.scrollTop = 0;
      if (tab === 'thanks') goto('thanks');
      else if (page === '-1' || page === 'updated' || page === 'thanks') goto(0);
    }
    reflect();
  }
  function card(item, i) {
    const label = t(...art.motifs[item.motif]);
    const match =
      !look.tones && !look.layers && ['motif', 'palette', 'track'].every((k) => item[k] === look[k]);
    return `<button type="button" data-card="${i}" aria-pressed="${match}" aria-label="${label} · ${t(...art.palettes[item.palette].slice(-2))}">
    <span class="art" style="${art.backdrop(item.palette, lang)}">${art.icon(item.motif)}<i class="${item.track}"></i></span><span>${label}</span></button>`;
  }
  let beforeAI = null;
  function setVisual(design) {
    delete look.layers;
    delete look.tones;
    delete look.pattern;
    Object.assign(look, art.visual(design));
  }
  function aiControls() {
    if (!look.layers && !look.tones && !beforeAI) return '';
    const toneLabels = [t('Départ', 'البداية'), t('Fin', 'النهاية'), t('Progression', 'التقدّم')];
    const tones = art
      .colors(look)
      .map((v, i) => `<label>${toneLabels[i]}<input type="color" data-tone="${i}" value="${v}"></label>`)
      .join('');
    const layers = (look.layers || [])
      .map(
        (layer, i) =>
          `<input aria-label="${t('Couche ', 'الطبقة ')}${i + 1}" type="color" data-layer="${i}" value="${layer.color}">`,
      )
      .join('');
    return `<section class="retouch">
      <h3 dir="auto">${esc((look.layers && assistant.title()) || t('Retouches', 'تعديل التصميم'))}</h3>
      <div class="sample" style="${art.background(look, language)}" dir="${language === 'ar' ? 'rtl' : 'ltr'}"><strong>${esc(art.copy(slug, language, look).welcome)}</strong>${look.layers ? art.drawing(look.layers) : art.icon(look.motif)}</div>
      <div class="row tweaks">${action('see', t('Aperçu complet', 'معاينة كاملة'))}${action('refine', t('Retoucher avec l’IA', 'تعديل بالذكاء الاصطناعي'))}</div>
      <div class="tones">${tones}</div>
      ${layers ? `<div class="layer-title">${t('Couleurs du dessin', 'ألوان عناصر الرسم')}</div><div class="layers">${layers}</div>` : ''}
      <label>${t('Texture du fond', 'زخرفة الخلفية')}<select data-look="pattern">${options(art.patterns, look.pattern || 'halo')}</select></label>
      ${beforeAI ? action('undo', t('Annuler le choix de l’IA', 'التراجع عن اختيار التصميم')) : ''}
    </section>`;
  }
  const assistant = canEdit
    ? createAssistant({
        t,
        esc,
        lang,
        generate,
        current: () => look,
        select(design) {
          beforeAI = structuredClone(look);
          setVisual(art.normalize(design));
          for (const l of ['ar', 'fr']) if (design[l]) Object.assign(look[l], design[l]);
          refreshGallery();
          goto(0);
          $('.retouch')?.scrollIntoView({ block: 'start' });
        },
      })
    : null;
  function draw() {
    const top = tab === 'design';
    const defaults = art.copy(slug, language);
    const fields = top ? headerFields : thanksFields;
    const captions = Object.entries(fields)
      .map(([k, labels]) => {
        const value = look[language][k] ?? defaults[k];
        return `<label>${t(...labels)}<textarea rows="${art.limits[k] > 300 ? 4 : 2}" data-copy="${k}" lang="${language}" dir="${language === 'ar' ? 'rtl' : 'ltr'}" maxlength="${art.limits[k]}" placeholder="${esc(defaults[k])}">${esc(value)}</textarea></label>`;
      })
      .join('');
    const languages = `<div class="lang">${action('ar', 'العربية')}${action('fr', 'Français')}</div>
    <p>${t('Chaque langue se modifie séparément. Un champ vide reprend le texte d’origine.', 'يمكنك تعديل كل لغة على حدة. اترك الحقل فارغًا لاستعادة نصّه الأصلي.')}</p>`;
    controls.innerHTML = top
      ? `
   <div id="ai-slot"></div>${aiControls()}
   <h3>${t('Choisir un modèle', 'اختر نموذجًا')}</h3>
   <div class="gallery">${catalog.map(card).join('')}</div>
   <div class="request">
    <p>${t('Créez quatre propositions sur cet appareil, dans la couleur de votre choix.', 'احصل على أربعة اقتراحات تُنشأ على جهازك باللون الذي تختاره.')}</p>
    <div class="row"><select id="color" aria-label="${t('Teinte des propositions', 'لون الاقتراحات')}"><option value="">${t('Couleurs variées', 'ألوان متنوعة')}</option>${options(art.palettes, color)}</select>${action('more', t('Variantes rapides', 'اقتراحات سريعة'), 'main')}</div>
    <div class="gallery" aria-live="polite">${suggestions.map((o, i) => card(o, catalog.length + i)).join('')}</div>
   </div>
   <div class="adjustments"><h3>${t('Personnaliser', 'خصّص النموذج')}</h3>
   <div class="pair">
    <label>${t('Illustration', 'الرسمة')}<select data-look="motif">${look.layers ? `<option selected disabled value="custom">${t('Dessin IA', 'رسم المساعد')}</option>` : ''}${options(art.motifs, look.layers ? '' : look.motif)}</select></label>
    <label>${t('Progression', 'شريط التقدّم')}<select data-look="track">${options(art.tracks, look.track)}</select></label>
   </div>
   <div class="colors">${Object.entries(art.palettes)
     .map(
       ([k, v]) =>
         `<button type="button" data-palette="${k}" aria-label="${t(...v.slice(-2))}" title="${t(...v.slice(-2))}" aria-pressed="${!look.tones && look.palette === k}" style="${art.backdrop(k, lang)}"></button>`,
     )
     .join('')}</div>
   <div class="row checks"><label><input type="checkbox" data-look="motion" ${look.motion ? 'checked' : ''}>${t('Animation', 'حركة التصميم')}</label><label><input type="checkbox" data-look="percent" ${look.percent ? 'checked' : ''}>${t('Pourcentage', 'النسبة المئوية')}</label></div>
   </div><h3>${t('Messages au fil des questions', 'عبارات أعلى الأسئلة')}</h3>${languages}${captions}`
      : `<h3>${thanks}</h3>${languages}${captions}`;
    if (top) {
      $('#ai-slot').replaceWith(assistant.box);
      if (look.layers) $('.retouch').after($('.adjustments'));
    }
    $('.lang [data-act=' + language + ']').setAttribute('aria-pressed', 'true');
  }
  function refreshGallery() {
    const pos = controls.scrollTop;
    draw();
    controls.scrollTop = pos;
    update();
  }
  function askClose() {
    if (
      !saving &&
      (!changed() ||
        confirm(
          t(
            'Fermer sans enregistrer le design et les textes ?',
            'إغلاق المعاينة دون حفظ تعديلات التصميم والنصوص؟',
          ),
        ))
    )
      dialog.close();
  }
  dialog.oncancel = (e) => {
    e.preventDefault();
    askClose();
  };
  dialog.onclick = async (e) => {
    const b = e.target.closest('button');
    if (!b || saving) return;
    const { act, card: slot, palette } = b.dataset;
    if (act === 'close') return askClose();
    if (isTab(act) && (canEdit || act === 'preview')) return switchTab(act);
    if (act === 'restart') return goto('-1');
    if (act === 'receipt') return goto('thanks');
    if (act === 'phone') {
      phone = !phone;
      frame.classList.toggle('phone', phone);
      b.setAttribute('aria-pressed', phone);
      b.textContent = phone ? t('Ordinateur', 'الكمبيوتر') : t('Mobile', 'الهاتف');
      return;
    }
    if (!canEdit) return;
    if (act === 'see') {
      goto(0);
      return switchTab('preview');
    }
    if (act === 'refine') return assistant.refine();
    if (act === 'undo' && beforeAI) {
      const prior = beforeAI;
      beforeAI = null;
      setVisual(prior);
      for (const l of ['ar', 'fr'])
        for (const k of Object.keys(headerFields)) {
          if (prior[l][k]) look[l][k] = prior[l][k];
          else delete look[l][k];
        }
      refreshGallery();
      return;
    }
    if (act === 'save' && changed()) {
      saving = true;
      controls.inert = true;
      reflect(t('Enregistrement…', 'جارٍ الحفظ…'));
      try {
        const saved = await save({ appearance: art.normalize(look), rev });
        rev = saved.rev;
        look = art.normalize(saved.appearance);
        baseline = JSON.stringify(look);
        beforeAI = null;
        if (tab === 'design') draw();
        reflect(t('Design et textes enregistrés', 'حُفظ التصميم والنصوص'));
      } catch (error) {
        reflect(
          error.status === 409
            ? t(
                'Le design a changé ailleurs. Rouvrez l’aperçu.',
                'تغيّر التصميم في جلسة أخرى. أعد فتح المعاينة.',
              )
            : t('Échec de l’enregistrement. Réessayez.', 'لم يُحفظ التعديل. حاول مجددًا.'),
        );
      } finally {
        saving = false;
        controls.inert = false;
        $('[data-act=save]').disabled = !changed();
      }
      return;
    }
    if (act === 'ar' || act === 'fr') language = act;
    else if (act === 'more') suggestions = proposals(round++, color);
    else if (slot != null) setVisual([...catalog, ...suggestions][slot]);
    else if (palette) {
      look.palette = palette;
      delete look.tones;
    } else if (act === 'reset') {
      if (
        !confirm(
          (tab === 'design'
            ? t('Rétablir le modèle et ses messages', 'استعادة النموذج وعباراته')
            : t('Rétablir la lettre', 'استعادة رسالة الشكر')) +
            ' · ' +
            language.toUpperCase() +
            ' ?',
        )
      )
        return;
      if (tab === 'design') setVisual(art.normalize());
      for (const k of Object.keys(tab === 'design' ? headerFields : thanksFields)) delete look[language][k];
    } else return;
    refreshGallery();
  };
  controls.onchange = (e) => {
    const el = e.target;
    if (el.id === 'color') color = el.value;
    const key = el.dataset.look;
    if (key) {
      if (key === 'motif') delete look.layers;
      look[key] = el.type === 'checkbox' ? el.checked : el.value;
      refreshGallery();
      $('[data-look=' + key + ']').focus({ preventScroll: true });
    }
  };
  controls.oninput = (e) => {
    const { tone, layer, copy: k } = e.target.dataset;
    if (tone != null || layer != null) {
      if (tone != null) {
        look.tones = [...art.colors(look)];
        look.tones[tone] = e.target.value;
      } else look.layers[layer].color = e.target.value;
      const sample = $('.sample');
      if (sample) {
        sample.style.cssText = art.background(look, language);
        if (layer != null) sample.querySelector('svg').outerHTML = art.drawing(look.layers);
      }
      update();
      return;
    }
    if (!k) return;
    const value = e.target.value;
    if (value.trim() === art.copy(slug, language)[k] || !value.trim()) delete look[language][k];
    else look[language][k] = value;
    if (k === 'welcome' && $('.sample strong'))
      $('.sample strong').textContent = art.copy(slug, language, look).welcome;
    update();
  };
  controls.addEventListener('focusin', (e) => {
    const k = e.target.dataset.copy;
    if (!k || !api) return;
    const n = snapshot.questions.length;
    let target = k === 'updated' ? 'updated' : 'thanks';
    if (tab === 'design') {
      const ix = {
        welcome: 0,
        early: 1,
        quarter: Math.ceil(n / 4),
        half: Math.ceil(n / 2),
        end: Math.ceil(0.75 * n),
        last: n - 1,
      };
      target = k === 'review' ? 'review' : String(Math.min(ix[k], n - 1));
    }
    if (page !== target) goto(target);
  });
  $('#page').onchange = (e) => goto(e.target.value);
  frame.onload = () => {
    api = frame.contentWindow.MrPreview;
    if (!api) {
      $('.screen').textContent = t(
        'Aperçu indisponible. Rouvrez cette fenêtre.',
        'تعذر عرض المعاينة. أعد فتح النافذة.',
      );
      return;
    }
    api.init({ ...snapshot, appearance: look }, slug, language, (at, l) => {
      page = at;
      $('#page').value = at;
      if (language !== l) {
        language = l;
        if (tab !== 'preview') draw();
      }
    });
    switchTab(tab);
  };
  host.addEventListener('click', (e) => e.stopPropagation());
  box.append(host);
  dialog.showModal();
  switchTab(tab);
  return new Promise((resolve) => {
    const observer = new MutationObserver(() => {
      if (!host.isConnected) finish();
    });
    function finish() {
      assistant?.close();
      observer.disconnect();
      host.remove();
      resolve();
    }
    observer.observe(document.body, { childList: true, subtree: true });
    dialog.onclose = finish;
  });
}
module.exports = { openStudio };
