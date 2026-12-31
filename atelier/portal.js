// Loaded only after a logo gesture. Access is checked by the server on each request.
const config = require('../site-config');
require('./plots');
require('./editor');
let sdk;
window.fieldPortal = function ({ principal, slug, lang, t, esc, panel, spec, onDuration, onDesign }) {
  const $ = (id) => document.getElementById(id);
  const body = $('portalBody');
  let client,
    dirty = false,
    closed = false;
  const candidates = config.AUTH_USERS.filter((u) => !!u.admin === principal);
  const close = () => {
    if (!dirty || confirm(t('Abandonner les modifications non enregistrées ?', 'مغادرة التعديلات دون حفظ؟')))
      panel.close();
  };
  $('portalClose').onclick = close;
  panel.oncancel = (e) => {
    e.preventDefault();
    close();
  };
  panel.onclose = () => {
    closed = true;
    body.replaceChildren();
    panel.classList.remove('wide');
    client?.auth.signOut({ scope: 'local' }).catch(() => {});
    panel.onclose = panel.oncancel = null;
    $('portalClose').onclick = null;
  };
  body.innerHTML = `<form id="portalLogin" autocomplete="off">${principal ? '' : `<label>${t('Membre', 'العضو')}<select required id="portalUser"><option value="">— ${t('Votre nom', 'اختر اسمك')} —</option>${candidates.map((u, i) => '<option value="' + i + '">' + esc(u.name === 'Encadrement' ? 'ENCADREMENT' : u.name) + '</option>').join('')}</select></label>`}
    <label>${t('Mot de passe', 'كلمة المرور')}<input id="portalPass" type="password" autocomplete="off" required maxlength="500"></label>
    <p id="portalError" role="alert"></p><button class="primary">${t('Se connecter', 'تسجيل الدخول')}</button></form>`;
  const form = $('portalLogin');
  form.onsubmit = async (e) => {
    e.preventDefault();
    const account = candidates[principal ? 0 : $('portalUser').value];
    const password = $('portalPass').value;
    $('portalPass').value = '';
    form.inert = true;
    $('portalError').textContent = t('Connexion…', 'جارٍ التحقق…');
    try {
      if (!window.supabase) {
        sdk ??= new Promise((ok, fail) => {
          const s = document.createElement('script');
          s.src = document.querySelector('meta[name="mr-sdk"]').content;
          s.onload = ok;
          s.onerror = () => {
            sdk = null;
            fail(Error('sdk'));
          };
          document.head.append(s);
        });
        await sdk;
      }
      if (closed) return;
      client = window.supabase.createClient(config.SUPABASE_URL, config.SUPABASE_ANON_KEY, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      });
      const { data, error } = await client.auth.signInWithPassword({ email: account.email, password });
      if (error || !data?.session || closed) throw Error('auth');
      const request = async (path, payload) => {
        if (closed) throw Error('closed');
        const current = await client.auth.getSession();
        const token = current.data?.session?.access_token;
        if (!token || closed) throw Error('auth');
        const res = await fetch('/api/' + path, {
          method: payload ? 'POST' : 'GET',
          cache: 'no-store',
          headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
          body: payload ? JSON.stringify(payload) : undefined,
          signal: AbortSignal.timeout(path === 'assistant' ? 59000 : 30000),
        });
        if (!res.ok || closed) throw Object.assign(Error('access'), { status: res.status });
        return res.json();
      };
      const { id, admin } = await request('field?manage=' + encodeURIComponent(slug));
      if (!id || admin !== principal || closed) throw Error('scope');
      $('portalName').textContent = spec.name[lang];
      $('portalClose').textContent = t('Déconnexion', 'تسجيل الخروج');
      panel.classList.add('wide');
      const box = document.createElement('div');
      body.replaceChildren(box);
      await window.openField({
        p: { icon: spec.icon },
        onDesign,
        box,
        id,
        admin,
        lang,
        esc,
        t,
        dirty: (value) => (dirty = value),
        request,
        mode: 'results',
        onCount: (record) => {
          if (admin && record.settings && !closed && record.version === record.edition)
            onDuration?.(record.settings.minutes ?? null, record.settings);
        },
      });
    } catch {
      if (client) await client.auth.signOut({ scope: 'local' }).catch(() => {});
      if (!closed && form.isConnected) {
        form.inert = false;
        $('portalError').textContent = t(
          'Vérifiez vos identifiants et votre affectation à ce projet.',
          'تحقّق من بيانات الدخول ومن إسناد هذا المشروع إلى حسابك.',
        );
      }
    }
  };
};
