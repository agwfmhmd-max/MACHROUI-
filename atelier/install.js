(() => {
  'use strict';
  let promptEvent;
  const app = matchMedia('(display-mode: standalone)');
  const running = () => app.matches || navigator.standalone === true;
  function refresh() {
    document.documentElement.classList.toggle('mr-standalone', running());
  }
  refresh();
  app.addEventListener?.('change', refresh);
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    promptEvent = e;
  });
  addEventListener('appinstalled', () => {
    promptEvent = null;
    document.documentElement.classList.add('mr-standalone');
  });
  async function install() {
    if (promptEvent) {
      const e = promptEvent;
      promptEvent = null;
      try {
        await e.prompt();
        await e.userChoice;
        return;
      } catch {}
    }
    const ar = document.documentElement.lang === 'ar',
      ios =
        /iPhone|iPad|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const title = ar ? 'تثبيت مَشروعي' : 'Installer MACHROUI';
    const desc = ios
      ? ar
        ? 'من قائمة المشاركة اختر «إضافة إلى الشاشة الرئيسية»، ثم «إضافة». إن غاب الخيار، افتح الصفحة في Safari.'
        : 'Dans le menu Partager, choisissez « Sur l’écran d’accueil » puis « Ajouter ». Si nécessaire, ouvrez le site dans Safari.'
      : ar
        ? 'من قائمة المتصفح اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية». على Mac استخدم «إضافة إلى Dock» في Safari. إن لم تتوفر هذه الخيارات، أنشئ اختصارًا للصفحة أو استخدم Chrome أو Edge.'
        : 'Dans le menu du navigateur, choisissez « Installer » ou « Ajouter à l’écran d’accueil ». Sur Mac, utilisez « Ajouter au Dock » dans Safari. Sinon, créez un raccourci ou ouvrez cette page dans Chrome ou Edge.';
    const panel = document.createElement('dialog');
    if (!panel.showModal) return alert(desc);
    panel.className = 'mr-setup';
    panel.innerHTML =
      '<img width="52" src="/atelier/machroui.svg" alt=""><h3>' +
      title +
      '</h3><p>' +
      desc +
      '</p><form method="dialog"><button class="mr-install">' +
      (ar ? 'إغلاق' : 'Fermer') +
      '</button></form>';
    (document.documentElement.classList.contains('auth-locked')
      ? document.querySelector('#loginGate')
      : document.body
    ).append(panel);
    panel.addEventListener('close', () => panel.remove(), { once: true });
    panel.showModal();
  }
  document.querySelectorAll('[data-install]').forEach((b) => b.addEventListener('click', install));
  if ('serviceWorker' in navigator && window.isSecureContext) {
    window.addEventListener(
      'load',
      () => navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(() => {}),
      { once: true },
    );
  }
})();
