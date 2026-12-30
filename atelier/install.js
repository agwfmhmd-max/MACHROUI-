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
    // Chrome may signal availability after the visitor has already opened help.
    const retry = document.querySelector('.mr-setup [data-native-install]');
    if (retry) retry.hidden = false;
  });
  addEventListener('appinstalled', () => {
    promptEvent = null;
    document.documentElement.classList.add('mr-standalone');
    document.querySelector('.mr-setup[open]')?.close();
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
    const android = /Android/.test(navigator.userAgent);
    const desc = ios
      ? ar
        ? 'في Safari اضغط على المشاركة ثم «إضافة إلى الشاشة الرئيسية». فعّل «فتح كتطبيق ويب» إذا ظهر، ثم اختر «إضافة».'
        : 'Dans Safari, touchez Partager puis « Sur l’écran d’accueil ». Activez « Ouvrir comme app web » si proposé, puis touchez « Ajouter ».'
      : android
        ? ar
          ? 'في Chrome اضغط على ⋮ ثم «إضافة إلى الشاشة الرئيسية» ثم «تثبيت». إذا ظهر إنشاء اختصار فقط، فسيفتح الموقع في المتصفح.'
          : 'Dans Chrome, ouvrez ⋮ puis « Ajouter à l’écran d’accueil » et « Installer ». Un simple raccourci ouvre le site dans le navigateur.'
        : ar
          ? 'في Chrome افتح ⋮ ثم «البث والحفظ والمشاركة» ثم «تثبيت الصفحة كتطبيق». في Edge افتح «التطبيقات»، وفي Safari على Mac اختر «إضافة إلى Dock». إن غاب التثبيت يمكنك إنشاء اختصار.'
          : 'Dans Chrome, ouvrez ⋮ puis « Caster, enregistrer et partager » et « Installer la page en tant qu’application ». Dans Edge, ouvrez « Applications ». Sur Mac, utilisez « Ajouter au Dock » dans Safari. À défaut, créez un raccourci.';
    const panel = document.createElement('dialog');
    if (!panel.showModal) return alert(desc);
    panel.className = 'mr-setup';
    panel.innerHTML =
      '<img width="52" src="/atelier/machroui.svg" alt=""><h3>' +
      title +
      '</h3><p>' +
      desc +
      '</p><p>' +
      (ar
        ? 'افتح مَشروعي من الأيقونة للتحقق من تشغيله في نافذة مستقلة. يحتاج المساعد والمزامنة إلى الإنترنت.'
        : 'Ouvrez MACHROUI depuis son icône pour vérifier le lancement autonome. L’assistant et la synchronisation nécessitent Internet.') +
      '</p><button type="button" hidden class="mr-install" data-native-install>' +
      (ar ? 'تثبيت الآن' : 'Installer maintenant') +
      '</button><form method="dialog"><button class="mr-install">' +
      (ar ? 'إغلاق' : 'Fermer') +
      '</button></form>';
    (document.documentElement.classList.contains('auth-locked')
      ? document.querySelector('#loginGate')
      : document.body
    ).append(panel);
    panel.addEventListener('close', () => panel.remove(), { once: true });
    panel.querySelector('[data-native-install]').addEventListener('click', () => {
      panel.close();
      install();
    });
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
