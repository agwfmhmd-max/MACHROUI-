'use strict';
const analytics = require('./campus-analysis');
const practice = require('./campus-practice');
const X = require('./experiments');
const style = require('./campus.css');
const ids = [
  'oral',
  'speech',
  'gaps',
  'group',
  'audit',
  'market',
  'monte',
  'optim',
  'coach',
  'progress',
  'bank',
  'readiness',
  'access',
  'archive',
  'usage',
  'storm',
];
const icons = [
  'stopwatch',
  'microphone',
  'magnifying-glass',
  'users',
  'file-circle-check',
  'chart-column',
  'chart-line',
  'sliders',
  'chalkboard-user',
  'clock-rotate-left',
  'comments',
  'circle-check',
  'lock',
  'box-archive',
  'gauge-high',
  'book-open',
];
const ar = [
  'المناقشة الواقعية',
  'تحليل الإلقاء',
  'نقاط الضعف',
  'مناقشة الفريق',
  'تدقيق الأرقام',
  'قرارات الاستبيان',
  'محاكاة مونت كارلو',
  'تحسين الجدوى',
  'مدرّب العرض',
  'سجل التدريب',
  'بنك الأسئلة',
  'شهادة الجاهزية',
  'مركز التحكم',
  'أرشيف النسخ',
  'استهلاك الذكاء الاصطناعي',
  'البحث المعمّق · STORM',
];
const fr = [
  'Soutenance réelle',
  'Analyse orale',
  'Points faibles',
  'Soutenance en groupe',
  'Audit des chiffres',
  'Enquête et décisions',
  'Monte-Carlo',
  'Optimisation',
  'Coach de présentation',
  'Progression',
  'Banque de questions',
  'Attestation de préparation',
  'Centre de contrôle',
  'Archives',
  'Consommation IA',
  'Recherche approfondie · STORM',
];
function mount(root, ctx) {
  const lang = document.documentElement.lang === 'ar' ? 'ar' : 'fr',
    t = (f, a) => (lang === 'ar' ? a : f);
  const label = (id) => (lang === 'ar' ? ar : fr)[ids.indexOf(id)];
  const esc = (v) =>
    String(v ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
  const fmt = (n, k = 1) =>
    Number.isFinite(n) ? n.toLocaleString('fr-FR', { maximumFractionDigits: k }) : '—';
  const date = (v) =>
    new Date(v).toLocaleString(lang === 'ar' ? 'ar-MR' : 'fr-FR', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  const { p, allowed, admin } = ctx;
  const L = window.MachrouiLab,
    M = window.ResearchModel,
    E = window.PaygEngine;
  const model = X.build(M, E, L, p, ctx.solar),
    context = L.context(p, ctx.solar, lang, ctx.count),
    registry = L.register(p, ctx.solar, lang);
  const button = (k, name, main = false) =>
    `<button type="button" data-cp="${k}" class="${main ? 'primary' : ''}">${esc(name)}</button>`;
  const input = (k, name, value = '', type = 'number', extra = '') =>
    `<label>${esc(name)}<input data-v="${k}" type="${type}" value="${esc(value)}" ${type === 'number' ? 'step="any"' : ''} ${extra}></label>`;
  const select = (k, name, options, selected) =>
    `<label>${esc(name)}<select data-v="${k}">${options.map(([key, title]) => `<option value="${esc(key)}" ${String(key) === String(selected) ? 'selected' : ''}>${esc(title)}</option>`).join('')}</select></label>`;
  const metric = (name, value) =>
    `<div class="cp-metric"><small>${esc(name)}</small><strong dir="auto">${esc(value)}</strong></div>`;
  const table = (headers, rows) =>
    `<div class="cp-table"><table><thead><tr>${headers.map((x) => '<th>' + esc(x) + '</th>').join('')}</tr></thead><tbody>${rows.map((row) => '<tr>' + row.map((x) => '<td dir="auto">' + esc(x) + '</td>').join('') + '</tr>').join('')}</tbody></table></div>`;
  const permitted = () => ids.filter((k) => admin || (k !== 'access' && allowed(k)));
  let enabled = permitted();
  if (!enabled.length) return ctx.close();
  const groups = [
    [0, 3, 1, 8, 10, 9],
    [2, 4, 5, 6, 7, 11, 15],
    [12, 13, 14],
  ];
  const name = (id) =>
    `<i aria-hidden="true" class="fa-solid fa-${icons[ids.indexOf(id)]}"></i> ${label(id)}`;
  root.innerHTML = `<style>${style}</style><section class="cp"><header><div><div class="eyebrow">ISCAE &nbsp; / &nbsp; MACHROUI</div><h3 dir="auto">${esc(context.title)}</h3></div>${ctx.emblem(p, 54)}</header><div class="cp-layout"><div class="cp-menu"></div><div class="cp-main"></div></div></section>`;
  const host = root.querySelector('.cp-main');
  let dispose = () => {};
  const observer = new MutationObserver(() => {
    if (!root.isConnected) {
      dispose();
      observer.disconnect();
    }
  });
  observer.observe(document.querySelector('#atelier'), { subtree: true, childList: true });
  async function open(key, scroll = true) {
    if (!enabled.includes(key)) return;
    if (
      host.querySelector('[data-practice-live]') &&
      !confirm(t('Quitter cet entraînement ?', 'مغادرة هذا التدريب؟'))
    )
      return;
    dispose();
    ctx.lock(false);
    const exits = [],
      controller = new AbortController();
    dispose = () => {
      controller.abort();
      exits.splice(0).forEach((fn) => fn());
    };
    const clean = (fn) => exits.push(fn);
    root
      .querySelectorAll('[data-tool]')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tool === key)));
    host.innerHTML = `<div class="cp-tool" data-panel="${key}"><h3>${name(key)}</h3><div class="cp-live" role="status"></div><div class="cp-body"></div></div>`;
    const box = host.querySelector('.cp-body'),
      status = host.querySelector('.cp-live');
    const alive = () => box.isConnected && !controller.signal.aborted;
    const q = (s) => box.querySelector(s),
      all = (s) => Array.from(box.querySelectorAll(s));
    const field = (k) => q('[data-v="' + k + '"]'),
      val = (k) => field(k).value.trim();
    const note = (s = '', error = false) => {
      if (alive()) {
        status.textContent = s;
        status.classList.toggle('cp-error', error);
      }
    };
    const err = (e) => {
      if (!alive()) return;
      if (e.status === 402)
        return note(
          t(
            'Crédit IA gratuit indisponible ou non vérifié. Vos données sont conservées.',
            'تعذّر تأكيد توفر رصيد ذكاء اصطناعي مجاني. بياناتك محفوظة.',
          ),
          true,
        );
      if ([401, 403].includes(e.status)) {
        if (!admin) return ctx.revoked(key);
        note(t('Accès indisponible.', 'الوصول غير متاح.'), true);
        return;
      }
      note(
        e.message === 'invalid'
          ? t('Vérifiez les valeurs et les limites.', 'تحقق من القيم والحدود.')
          : e.message === 'conflict'
            ? t(
                'La version a changé. Synchronisez puis réessayez.',
                'تغيّرت النسخة. زامن المشروع ثم أعد المحاولة.',
              )
            : e.message === 'file'
              ? t('Vérifiez le format et la taille du fichier.', 'تحقق من صيغة الملف وحجمه.')
              : e.reason === 'budget'
                ? t('Plafond IA atteint ou tarif manquant.', 'بلغت حد الاستخدام أو لم تضبط التعرفة.')
                : e.status === 429
                  ? t('Patientez une minute.', 'انتظر دقيقة ثم أعد المحاولة.')
                  : t('Opération indisponible. Réessayez.', 'تعذّر إتمام العملية. أعد المحاولة.'),
        true,
      );
    };
    const request = (url, data, signal) => ctx.request(url, data, signal || controller.signal);
    const call = (action, data = {}, feature = key) =>
      request('campus', { feature, action, id: p.logoId, ...data });
    const ai = (data) =>
      request('assistant', {
        mode: 'practice',
        action: 'generate',
        feature: key,
        projectId: p.logoId,
        lang,
        context,
        ...data,
      });
    const bind = (key, fn, scope = box) => {
      const b = scope.querySelector('[data-cp="' + key + '"]');
      if (!b) return;
      b.onclick = async () => {
        if (b.disabled) return;
        b.disabled = true;
        note();
        try {
          await fn(b);
        } catch (e) {
          err(e);
        } finally {
          b.disabled = false;
        }
      };
    };
    const num = (key, min = 0, max = 1e12) => {
      const n = +val(key);
      if (!val(key) || !Number.isFinite(n) || n < min || n > max) throw Error('invalid');
      return n;
    };
    const helpers = {
      t,
      lang,
      label,
      esc,
      fmt,
      date,
      p,
      ctx,
      key,
      model,
      context,
      registry,
      M,
      L,
      E,
      request,
      ai,
      box,
      q,
      field,
      val,
      num,
      all,
      call,
      bind,
      note,
      err,
      clean,
      alive,
      open,
      enabled,
      button,
      input,
      select,
      metric,
      table,
    };
    if (scroll && innerWidth < 900) host.scrollIntoView({ block: 'start' });
    try {
      note(t('Ouverture…', 'جارٍ الفتح…'));
      if (key !== 'access') await call('open');
      if (!alive()) return;
      note();
      if (key === 'access') await access(helpers);
      else if (key === 'storm') await require('./research')(helpers);
      else if (['oral', 'speech', 'group', 'coach', 'bank', 'gaps', 'progress'].includes(key))
        await practice(helpers);
      else await analytics(helpers);
    } catch (e) {
      err(e);
    }
  }

  function renderMenu(active) {
    root.querySelector('.cp-menu').innerHTML = `${groups
      .map((indices, i) => {
        const list = indices.map((j) => ids[j]).filter((k) => enabled.includes(k));
        return list.length
          ? `<div><small>${t(['Pratique orale', 'Étude et validation', 'Suivi'][i], ['التدريب الشفهي', 'الدراسة والتحقق', 'المتابعة'][i])}</small>${list.map((k) => `<button type="button" data-tool="${k}">${name(k)}</button>`).join('')}</div>`
          : '';
      })
      .join('')}`;
    root.querySelectorAll('[data-tool]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.tool === active));
      b.onclick = () => open(b.dataset.tool);
    });
  }
  // Do not interrupt a recording or clear an answer when a different tool is toggled.
  root.refreshCampusMenu = () => {
    const active = host.querySelector('[data-panel]')?.dataset.panel;
    enabled = permitted();
    if (!enabled.includes(active) || ['progress', 'readiness'].includes(active)) return false;
    renderMenu(active);
    return true;
  };
  renderMenu();
  open(ctx.startResearch && enabled.includes('storm') ? 'storm' : admin ? 'access' : enabled[0], false);
}
async function access({
  box,
  ctx,
  t,
  enabled,
  select,
  input,
  button,
  esc,
  call,
  val,
  field,
  bind,
  note,
  table,
  date,
  all,
  q,
  label,
  num,
}) {
  const features = enabled.filter((k) => k !== 'access');
  const scopes = [
    ['none', t('Masqué', 'مخفي')],
    ['all', t('Tous les membres', 'جميع الأعضاء')],
    ['projects', t('Par projet', 'حسب المشروع')],
    ['members', t('Par membre', 'حسب العضو')],
  ];
  const names = ctx.roster.map((r) => [r.name, r.name]),
    projects = ctx.projects.map((r) => [r.id, r.title]);
  const rates = [
    ['text', t('Texte IA', 'توليد النص')],
    ['speak', t('Voix', 'قراءة صوتية')],
    ['transcribe', t('Transcription', 'تفريغ صوتي')],
    ['design', t('Design', 'تصميم')],
    ['sources', t('Recherche', 'بحث')],
  ];
  const scopes2 = [
    ['global', t('Ensemble', 'المنصة')],
    ['member', t('Membre', 'عضو')],
    ['project', t('Projet', 'مشروع')],
    ['rate', t('Tarif estimé par requête', 'تعرفة تقديرية لكل طلب')],
  ];
  let data = await call('access');
  const local = (x) =>
    x ? new Date(Date.parse(x) - new Date(x).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '';
  const nameOf = (k, x) => [...(k === 'rate' ? rates : projects)].find((a) => a[0] === x)?.[1] || x;
  box.innerHTML = `<p>${t('Une règle par outil, pour les projets actuels et futurs. Dates en heure locale. Les autres outils restent inchangés.', 'لكل أداة صلاحية مستقلة تشمل المشاريع الحالية والمستقبلية. التواريخ بتوقيت جهازك، واتركها فارغة للإتاحة دون موعد.')}</p>
 <div class="cp-grid">${select(
   'feature',
   t('Outil', 'الأداة'),
   features.map((k) => [k, label(k)]),
 )}${select('audience', t('Accès', 'الإتاحة'), scopes)}</div>
 <div class="cp-targets"></div><div class="cp-grid">${input('start', t('Ouverture', 'بدء الإتاحة'), '', 'datetime-local')}${input('end', t('Fermeture', 'نهاية الإتاحة'), '', 'datetime-local')}</div>
 ${button('publish', t('Enregistrer la règle', 'حفظ الصلاحية'), true)}
 <details><summary>${t('Toutes les règles', 'جميع الصلاحيات')}</summary><div class="cp-list"></div></details>
 <hr><h4>${t('Plafonds quotidiens et tarifs', 'حدود الاستخدام اليومية والتعرفة')}</h4>
 <p>${t('Journée UTC. Laissez vide pour retirer une limite, zéro bloque les appels. Un plafond en USD bloque aussi les requêtes sans tarif. Prix en USD par appel en fonction de votre facture.', 'الحدود يومية بتوقيت نواكشوط. الحقل الفارغ يُلغي الحد، والصفر يوقف الطلبات. حد الدولار يوقف أيضًا الطلبات غير المسعّرة. أدخل متوسط كلفة كل طلب بالدولار وفق فاتورتك.')}</p>
 <div class="cp-grid">${select('scope', t('Niveau', 'المستوى'), scopes2)}<div id="cpWho"></div></div>
 <div class="cp-grid">${input('ceiling', t('Requêtes / jour', 'طلبات في اليوم'))}${input('usd', 'USD')}</div>
 ${button('budget', t('Enregistrer', 'حفظ الحد أو التعرفة'), true)}<div id="cpCosts"></div>`;
  function list() {
    q('.cp-list').innerHTML = table(
      [t('Outil', 'الأداة'), t('Accès', 'الإتاحة'), t('Début', 'البداية'), t('Fin', 'النهاية')],
      features.map((k) => {
        const r = data.rules.find((z) => z.feature === k);
        return [
          label(k),
          r?.targets.length
            ? r.targets.map((x) => nameOf(r.audience, x)).join(' • ')
            : scopes.find((s) => s[0] === (r?.audience || 'none'))[1],
          r?.starts ? date(r.starts) : '—',
          r?.ends ? date(r.ends) : '—',
        ];
      }),
    );
    q('#cpCosts').innerHTML = table(
      [t('Niveau', 'المستوى'), t('Cible', 'الجهة'), t('Appels', 'الطلبات'), 'USD'],
      data.budgets.map((r) => [
        scopes2.find((x) => x[0] === r.scope)[1],
        nameOf(r.scope, r.target),
        r.ceiling ?? '—',
        r.usd ?? '—',
      ]),
    );
  }
  const current = () => data.rules.find((r) => r.feature === val('feature'));
  function targets() {
    const scope = val('audience'),
      list = scope === 'projects' ? projects : scope === 'members' ? names : [];
    q('.cp-targets').innerHTML = list
      .map(
        ([v, n]) =>
          `<label><input type="checkbox" value="${esc(v)}" ${current()?.targets.includes(v) ? 'checked' : ''}>${esc(n)}</label>`,
      )
      .join('');
  }
  function sync() {
    const r = current();
    field('audience').value = r?.audience || 'none';
    field('start').value = local(r?.starts);
    field('end').value = local(r?.ends);
    targets();
  }
  field('feature').onchange = sync;
  field('audience').onchange = targets;
  sync();
  list();
  bind('publish', async () => {
    const start = val('start'),
      end = val('end'),
      audience = val('audience'),
      targets = all('.cp-targets input:checked').map((x) => x.value);
    if ((start && end && start >= end) || (['members', 'projects'].includes(audience) && !targets.length))
      throw Error('invalid');
    data = await call('publish', {
      feature: val('feature'),
      audience,
      targets,
      starts: start ? new Date(start).toISOString() : null,
      ends: end ? new Date(end).toISOString() : null,
    });
    list();
    sync();
    note(t('Règle enregistrée.', 'تم حفظ الصلاحية.'));
  });
  const who = () => (field('target') ? val('target') : '*');
  function fill() {
    const r = data.budgets.find((r) => r.scope === val('scope') && r.target === who());
    field('ceiling').value = r?.ceiling ?? '';
    field('usd').value = r?.usd ?? '';
  }
  function scope() {
    const s = val('scope');
    q('#cpWho').innerHTML =
      s === 'global'
        ? ''
        : select('target', t('Cible', 'الجهة'), s === 'rate' ? rates : s === 'member' ? names : projects);
    field('ceiling').closest('label').hidden = s === 'rate';
    if (field('target')) field('target').onchange = fill;
    fill();
  }
  field('scope').onchange = scope;
  scope();
  bind('budget', async () => {
    const ceiling = val('scope') === 'rate' || !val('ceiling') ? null : num('ceiling', 0, 1000000),
      usd = val('usd') ? num('usd', 0, 999999) : null;
    if (ceiling !== null && !Number.isInteger(ceiling)) throw Error('invalid');
    data = await call('budget', { scope: val('scope'), target: who(), ceiling, usd });
    list();
    fill();
    note(t('Enregistré.', 'تم الحفظ.'));
  });
}
window.MachrouiCampus = { mount };
