/* Supabase Auth is memory-only, including the principal account. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const AR = () => typeof currentLang !== 'undefined' && currentLang === 'ar';
  const T = {
    fr: {
      title: 'Accès des membres', sub: 'Choisissez votre nom puis saisissez votre mot de passe.',
      user: 'Membre', pick: '— Choisir votre nom —', pwd: 'Mot de passe', show: 'Afficher le mot de passe', hide: 'Masquer le mot de passe',
      login: 'Se connecter', loading: 'Connexion…', logout: 'Déconnexion', lang: 'العربية',
      needUser: 'Veuillez choisir votre nom.', needPwd: 'Veuillez saisir votre mot de passe.',
      bad: 'Mot de passe incorrect. Vérifiez-le et réessayez.', net: 'Connexion impossible : vérifiez votre accès Internet et réessayez.',
      unconf: 'Ce compte n’est pas encore configuré.',
      nolib: 'Service d’authentification indisponible (Supabase non chargé). Vérifiez votre connexion Internet puis rechargez la page.',
      unconfirmed: 'Ce compte n’est pas encore confirmé dans Supabase.', other: 'Connexion refusée. Réessayez.', welcome: 'Connecté :'
    },
    ar: {
      title: 'دخول الأعضاء', sub: 'اختر اسمك ثم أدخل كلمة المرور.',
      user: 'العضو', pick: '— اختر اسمك —', pwd: 'كلمة المرور', show: 'إظهار كلمة المرور', hide: 'إخفاء كلمة المرور',
      login: 'تسجيل الدخول', loading: 'جارٍ الدخول…', logout: 'تسجيل الخروج', lang: 'Français',
      needUser: 'الرجاء اختيار اسمك.', needPwd: 'الرجاء إدخال كلمة المرور.',
      bad: 'كلمة المرور غير صحيحة. تحقق منها وأعد المحاولة.', net: 'تعذر الاتصال: تحقق من الإنترنت وأعد المحاولة.',
      unconf: 'هذا الحساب غير مهيأ بعد.',
      nolib: 'خدمة المصادقة غير متاحة (لم يتم تحميل Supabase). تحقق من الإنترنت ثم أعد تحميل الصفحة.',
      unconfirmed: 'هذا الحساب غير مؤكد بعد في Supabase.', other: 'تم رفض الدخول. أعد المحاولة.', welcome: 'متصل:'
    }
  };
  const t = (k) => T[AR() ? 'ar' : 'fr'][k];

  let client = null, current = null, busy = false;
  const cfg = () => (typeof APP_CONFIG !== 'undefined' && APP_CONFIG) || {};
  const users = () => (Array.isArray(cfg().AUTH_USERS) ? cfg().AUTH_USERS : []);
  const byName = (n) => users().find((u) => u.name === n) || null;
  // Un compte « User » Supabase par superviseur (APP_CONFIG.AUTH_USERS : name + email). Le superviseur principal (admin: true) est MDA-Dv.
  const emailOf = (u) => String((u && u.email) || '').trim().toLowerCase();
  const byEmail = (e) => users().find((u) => emailOf(u) && emailOf(u) === String(e || '').trim().toLowerCase()) || null;
  const unconfigured = (u) => !u || !emailOf(u);

  function getClient() {
    if (client) return client;
    if (!cfg().SUPABASE_URL || !cfg().SUPABASE_ANON_KEY) return null;
    if (!window.supabase || typeof window.supabase.createClient !== 'function') return null;

    client = window.supabase.createClient(cfg().SUPABASE_URL, cfg().SUPABASE_ANON_KEY, {
      auth: { storageKey: 'payg-supervisor-auth', persistSession: false, autoRefreshToken: true, detectSessionInUrl: false }
    });
    client.auth.onAuthStateChange(evt=>{if(evt==='SIGNED_OUT'&&current) lock()});
    return client;
  }

  /* ---------- Affichage ---------- */
  function setError(msg) {
    const el = $('lgError'); if (!el) return;
    if (!msg) { el.classList.add('hidden'); el.textContent = ''; return; }
    el.textContent = msg; el.classList.remove('hidden');
  }
  let principal=false, taps=0, lastTap=0;
  function screen(admin) {
    if(busy)return;
    principal=admin;
    taps=0;
    const pw=$('lgPwd');
    pw.value=''; pw.type='password'; $('lgEyeIcon').className='fa-solid fa-eye';
    $('lgUser').value='';
    setError(''); paint();
    (admin?pw:$('lgUser')).focus();
  }
  function paint() {
    const set = (id, v) => { const el = $(id); if (el) el.textContent = v; };
    set('lgTitle', t('title')); set('lgSub', t('sub')); set('lgUserLbl', t('user')); set('lgPwdLbl', t('pwd'));
    set('lgSubmitTxt', busy ? t('loading') : t('login')); set('lgLangTxt', t('lang')); set('authLogoutTxt', t('logout'));
    $('lgChoice').hidden=principal;
    $('lgUser').disabled=principal;
    $('lgBack').hidden=!principal;
    set('lgBack',AR()?'العودة إلى الأعضاء':'Retour aux membres');
    if(principal){
      set('lgTitle',AR()?'دخول آمن':'Connexion sécurisée');
      set('lgSub','MACHROUI');
    }
    const sel = $('lgUser');
    if (sel) {
      const keep = sel.value;
      sel.innerHTML = '';
      const o0 = document.createElement('option'); o0.value = ''; o0.textContent = t('pick'); sel.appendChild(o0);
      users().filter(u=>!u.admin).forEach((u) => { const o = document.createElement('option'); o.value = u.name; o.textContent = u.name==='Encadrement'?'ENCADREMENT':u.name; sel.appendChild(o); });
      sel.value = keep && byName(keep) ? keep : '';
    }
    const eye = $('lgEye'), pw = $('lgPwd');
    if (eye && pw) eye.setAttribute('aria-label', pw.type === 'password' ? t('show') : t('hide'));
    const nm = $('authName'); if (nm) nm.textContent = current ? current.name : '';
    const bd = $('authBadge'); if (bd) { bd.classList.toggle('hidden', !(current && current.admin)); bd.textContent = AR() ? 'المشرف الرئيسي' : 'Principal'; }
  }
  let studio;
  function prepareStudio() {
    if(!window.mrStudio || window.ResearchStudio) return Promise.resolve(true);
    if(!studio) studio=new Promise(resolve=>{
      const tag=document.createElement('script');
      tag.src=window.mrStudio;
      tag.onload=()=>resolve(!!window.ResearchStudio);
      tag.onerror=()=>{studio=null;resolve(false)};
      document.head.append(tag);
    });
    return studio;
  }
  async function unlock(u) {
    if (!await prepareStudio()) {setError(t('net'));return false;}
    current = u;
    document.documentElement.classList.remove('auth-locked');
    const chip = $('authChip'); if (chip) { chip.classList.remove('hidden'); chip.classList.add('flex'); }
    const pw = $('lgPwd'); if (pw) pw.value = '';
    setError(''); paint();
    try { window.dispatchEvent(new Event('resize')); } catch (e) { /* ignore */ } // redessine les graphiques
    try { window.dispatchEvent(new CustomEvent('payg-auth', { detail: { user: current } })); } catch (e) { /* ignore */ } // droits MDA, statistiques, base de données des hypothèses
    return true;
  }
  function lock() {
    clearOldLogin();
    current = null; principal=false; taps=0;
    document.documentElement.classList.add('auth-locked');
    const chip = $('authChip'); if (chip) { chip.classList.add('hidden'); chip.classList.remove('flex'); }
    try { window.dispatchEvent(new CustomEvent('payg-auth', { detail: { user: null } })); } catch (e) { /* ignore */ }
    const pw = $('lgPwd'); if (pw) pw.value = '';
    busy = false; const b = $('lgSubmit'); if (b) b.disabled = false;
    paint();
  }

  /* ---------- Connexion / déconnexion ---------- */
  async function submit(ev) {
    if (ev) ev.preventDefault();
    if (busy) return;
    const name = principal ? users().find(u=>u.admin)?.name : $('lgUser').value, pwd = $('lgPwd').value;
    if (!name) { setError(t('needUser')); return; }
    if (!pwd) { setError(t('needPwd')); return; }
    const u = byName(name);
    if (Boolean(u?.admin)!==principal) {setError(t('bad'));return;}
    if (unconfigured(u)) { setError(t('unconf')); return; }

    busy = true; $('lgSubmit').disabled = true; setError(''); paint();
    try {
      prepareStudio();
      const c = await authReady() && getClient();
      if (!c) { setError(t('nolib')); return; }
      const { data, error } = await c.auth.signInWithPassword({ email: emailOf(u), password: pwd });
      if (error) {
        const m = String(error.message || '');
        if (/confirm/i.test(m)) setError(t('unconfirmed'));
        else if (/invalid|credential|password/i.test(m) || error.status === 400) setError(t('bad'));
        else if (/fetch|network|failed/i.test(m) || error.status === 0) setError(t('net'));
        else setError(t('other'));
        return;
      }
      if(!data?.user?.id || !data.user.email_confirmed_at || byEmail(data.user.email)!==u) {
        await c.auth.signOut({scope:'local'});setError(t('bad'));return;
      }
      if(!await unlock(u))return;
      try { const r = await c.rpc('payg_log_login'); if (r && r.error) console.warn('[auth-log]', r.error.message); } catch (e2) { /* le journal est facultatif côté navigateur */ } // journal des connexions (voir supabase_security.sql)
    } catch (e) {
      console.error('[auth-login]', e);
      setError(t('net'));
    } finally {
      busy = false; const b = $('lgSubmit'); if (b) b.disabled = false; paint();
    }
  }
  async function logout() {
    lock();
    try { const c = getClient(); if (c) await c.auth.signOut({scope:'local'}); } catch (e) { console.error('[auth-logout]', e); }
    // The screen was locked synchronously before the network request.
  }

  function expired() {
    lock();
    setError(AR() ? 'انتهت جلسة هذا الجهاز. سجّل الدخول مجددًا لمتابعة المزامنة. المسودات المحلية محفوظة.' : 'Session terminée sur cet appareil. Reconnectez-vous pour synchroniser les brouillons conservés sur cet appareil.');
  }

  function clearOldLogin() {
    for (const area of ['localStorage', 'sessionStorage']) {
      try {
        for (const suffix of ['', '-user', '-code-verifier']) window[area].removeItem('payg-supervisor-auth'+suffix);
      } catch {}
    }
    $('lgUser').value = $('lgPwd').value = '';
  }
  let library;
  function authReady(){
    if(window.supabase) return Promise.resolve(true);
    if(!window.mrAuth) return Promise.resolve(false);
    return library ||= new Promise(resolve=>{
      const tag=document.createElement('script');
      tag.src=window.mrAuth;
      tag.onload=()=>resolve(!!window.supabase);
      tag.onerror=()=>{library=null;resolve(false)};
      document.head.append(tag);
    });
  }
  window.addEventListener('pagehide',()=>{
    document.documentElement.classList.add('auth-locked');
    clearOldLogin();
  });
  window.addEventListener('pageshow',e=>{
    if(e.persisted) location.reload();
    else if(!current && !busy) clearOldLogin();
  });
  function init() {
    const form = $('lgForm'); if (!form) return;
    form.addEventListener('submit', submit);
    $('gateBrand').addEventListener('click',()=>{
      if(principal||busy)return;
      const now=performance.now();
      taps=now-lastTap>1150 ? 1 : taps+1; lastTap=now;
      if(taps>=5)screen(true);
    });
    $('lgBack').addEventListener('click',()=>screen(false));
    $('loginGate').addEventListener('keydown',e=>{if(e.key==='Escape'&&principal)screen(false)});
    $('lgEye').addEventListener('click', () => { const p = $('lgPwd'); p.type = p.type === 'password' ? 'text' : 'password'; $('lgEyeIcon').className = 'fa-solid ' + (p.type === 'password' ? 'fa-eye' : 'fa-eye-slash'); paint(); });
    $('lgLang').addEventListener('click', () => { if (typeof toggleLanguage === 'function') toggleLanguage(); });
    $('authLogout').addEventListener('click', logout);
    $('lgUser').addEventListener('change', () => setError(''));
    $('lgPwd').addEventListener('input', () => {setError('');prepareStudio()});
    // le changement de langue du site repeint aussi l'écran de connexion
    const orig = window.applyLanguage;
    if (typeof orig === 'function') window.applyLanguage = function () { const r = orig.apply(this, arguments); try { paint(); } catch (e) { /* ignore */ } return r; };
    paint();
    clearOldLogin();
    $('loginGate').addEventListener('pointerdown',authReady,{once:true});
    $('lgPwd').addEventListener('focus',authReady,{once:true});
    if (!current) setTimeout(() => { const s = $('lgUser'); if (s && !principal && document.documentElement.classList.contains('auth-locked')) s.focus(); }, 50);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  // Only the verified session grants export access. MDA retains ordinary project permissions.
  const canPresent = () => !!current && (current.admin === true || current === byName('MDA'));
  window.PaygAuth = { expired, reconnect: lock, logout, user: () => current, isAdmin: () => !!(current && current.admin), canPresent, client: getClient };
})();
