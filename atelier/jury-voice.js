/* Voice belongs only to the open practice session. Only reviewed text goes to grading. */
(function () {
  'use strict';
  const limit = 3000000;
  const duration = 120;
  const formats = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/webm'];
  const types = ['audio/webm', 'audio/mp4', 'audio/ogg', 'audio/mpeg', 'audio/wav'];
  const time = (n) => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
  const button = (action, label, icon, cls = '') =>
    `<button type="button" class="${cls}" data-voice="${action}"><i aria-hidden="true" class="fa-solid fa-${icon}"></i><span>${label}</span></button>`;
  function chunks(text) {
    const list = [];
    let left = text.trim();
    while (left.length > 1000) {
      const ends = [...left.slice(0, 980).matchAll(/[.!?؟؛]\s|\n/gu)];
      const split = ends.at(-1)?.index + 1;
      const end = split > 350 ? split : Math.max(800, left.lastIndexOf(' ', 980));
      list.push(left.slice(0, end));
      left = left.slice(end).trim();
    }
    if (left) list.push(left);
    return list;
  }
  function readAudio(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(',')[1]);
      reader.onerror = () => reject(Error('read'));
      reader.readAsDataURL(blob);
    });
  }
  function create(root, ctx, roles, responses, t, lang, followFor) {
    const find = (sel) => root.querySelector(sel);
    const control = (key) => find('[data-voice="' + key + '"]');
    const clips = new Map(),
      cache = new Map(),
      player = new Audio();
    const keys = Object.keys(roles);
    let active = null,
      automatic = false,
      review = null,
      voiceJob = null,
      capture = null,
      transfer = null,
      disposed = false;
    let answerLang = lang();
    const alive = () => !disposed && root.isConnected;
    const busy = () => !!(capture || transfer);
    function message(text = '') {
      const area = find('[data-voice-status]');
      if (area) area.textContent = text;
    }
    function request(payload, signal) {
      return ctx.request(
        'assistant',
        { mode: 'jury-voice', projectId: ctx.p.logoId, lang: lang(), ...payload },
        signal,
      );
    }
    function denied(err) {
      if (err.status !== 403 && err.status !== 401) return false;
      if (alive()) ctx.revoked('jury');
      return true;
    }
    function clearClip(role) {
      if (clips.has(role)) URL.revokeObjectURL(clips.get(role).url);
      clips.delete(role);
    }
    function stop() {
      const previous = voiceJob;
      voiceJob = null;
      if (previous) {
        previous.abort.abort();
        if (previous.device) window.speechSynthesis?.cancel();
        previous.finish?.();
        previous.button?.removeAttribute('aria-pressed');
      }
      player.pause();
      player.onended = player.onerror = null;
      player.removeAttribute('src');
      if (control('stop')) control('stop').hidden = true;
      message();
    }
    function playURL(job, url) {
      return new Promise((resolve, reject) => {
        job.finish = resolve;
        player.onended = resolve;
        player.onerror = () => reject(Error('audio'));
        player.src = url;
        player.play().catch(reject);
      });
    }
    function deviceSpeech(job, item) {
      if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) throw Error('unavailable');
      job.device = true;
      return new Promise((resolve, reject) => {
        job.finish = resolve;
        const line = new SpeechSynthesisUtterance(item.text);
        line.lang = /[\u0600-\u06ff]/.test(item.text) ? 'ar-SA' : 'fr-FR';
        const matches = speechSynthesis.getVoices().filter((v) => v.lang.startsWith(line.lang.slice(0, 2)));
        if (matches.length) line.voice = matches[Math.max(0, keys.indexOf(item.role)) % matches.length];
        line.onend = resolve;
        line.onerror = () => reject(Error('speech'));
        speechSynthesis.speak(line);
      });
    }
    function rememberAudio(key, audio) {
      const bytes = Uint8Array.from(atob(audio), (c) => c.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], { type: 'audio/mpeg' }));
      cache.set(key, url);
      if (cache.size > 14) {
        const first = cache.keys().next().value;
        URL.revokeObjectURL(cache.get(first));
        cache.delete(first);
      }
      return url;
    }
    async function play(items, source) {
      if (!alive() || busy()) return;
      const same = voiceJob && source && source === voiceJob.button;
      stop();
      if (same) return;
      const queue = items.flatMap((v) => (v.url ? [v] : chunks(v.text).map((text) => ({ ...v, text }))));
      if (!queue.length) {
        message(t('Saisissez une réponse à écouter.', 'اكتب إجابة لسماعها.'));
        return;
      }
      const job = { abort: new AbortController(), button: source };
      voiceJob = job;
      source?.setAttribute('aria-pressed', 'true');
      control('stop').hidden = false;
      const valid = () => alive() && voiceJob === job;
      try {
        for (const item of queue) {
          if (!valid()) return;
          const who = roles[item.role] || t('Ma réponse', 'إجابتي');
          const key = JSON.stringify([item.role, item.text]);
          let url = item.url || cache.get(key);
          if (!url) {
            message(t('Préparation de la voix…', 'جارٍ تحضير الصوت…'));
            try {
              const result = await request(
                { action: 'speak', role: item.role, text: item.text },
                job.abort.signal,
              );
              if (!valid()) return;
              url = rememberAudio(key, result.audio);
            } catch (err) {
              if (!valid() || denied(err)) return;
            }
          }
          if (!valid()) return;
          message(t('Lecture', 'تشغيل') + ' · ' + who);
          if (url) await playURL(job, url);
          else await deviceSpeech(job, item);
        }
        if (valid()) stop();
      } catch (error) {
        if (!valid()) return;
        stop();
        message(
          error.name === 'NotAllowedError'
            ? t('Touchez Écouter pour lancer la lecture.', 'اضغط على زر الاستماع لتشغيل الصوت.')
            : t('Lecture indisponible. Réessayez.', 'تعذّر تشغيل الصوت. أعد المحاولة.'),
        );
      }
    }
    function tools() {
      return `<div class="jv-toolbar">
        ${button('auto', t('Lecture automatique', 'القراءة التلقائية'), 'volume-high')}
        ${button('stop', t('Arrêter le son', 'إيقاف الصوت'), 'stop')}
        <span data-voice-status role="status" aria-live="polite"></span></div>`;
    }
    function question() {
      return `${tools()}<div class="jv-actions">
        ${button('question', t('Écouter la question', 'سماع السؤال'), 'volume-high')}
        ${button('answer', t('Écouter ma réponse', 'سماع نص إجابتي'), 'headphones')}
      </div><div class="jv-recorder"></div>`;
    }
    function resultTools(key) {
      const extra = responses[key].role;
      return `<div class="jv-actions" data-voice-role="${key}">
        ${button('question', t('Question', 'السؤال'), 'volume-high')}
        ${button('answer', t('Ma réponse', 'نص إجابتي'), 'headphones')}
        ${clips.has(key) ? button('original', t('Mon enregistrement', 'تسجيلي'), 'microphone') : ''}
        ${extra ? '' : button('feedback', t('Avis du jury', 'ملاحظات اللجنة'), 'comment-dots')}
        ${extra ? '' : button('dialogue', t('Écouter cet échange', 'سماع الحوار كاملًا'), 'play', 'primary')}</div>`;
    }
    function setControls() {
      control('auto').setAttribute('aria-pressed', String(automatic));
      control('auto').querySelector('i').className =
        'fa-solid fa-' + (automatic ? 'volume-high' : 'volume-xmark');
      control('auto').querySelector('span').textContent = automatic
        ? t('Lecture automatique activée', 'القراءة التلقائية مفعّلة')
        : t('Activer la lecture automatique', 'تفعيل القراءة التلقائية');
      control('stop').hidden = !voiceJob;
    }
    function reading(key) {
      const turn = responses[key];
      const role = turn.role || key;
      return { role, text: (turn.role ? '' : roles[role] + '. ') + turn.question };
    }
    function comments(key) {
      const grade = review.grades[key];
      return {
        role: key,
        text:
          roles[key] +
          '. ' +
          grade.score +
          t(' sur vingt. ', ' من عشرين. ') +
          grade.feedback +
          ' ' +
          t('Conseil. ', 'نصيحة. ') +
          grade.improvement,
      };
    }
    function verdict() {
      return [
        {
          role: 'finance',
          text:
            t('Note globale. ', 'العلامة الإجمالية. ') +
            review.average.toLocaleString(lang() === 'ar' ? 'ar' : 'fr') +
            t(' sur vingt.', ' من عشرين.'),
        },
        ...keys.map(comments),
      ];
    }
    function show(role, grades, reread = true) {
      active = role;
      review = grades;
      setControls();
      if (role) {
        answerLang = clips.get(role)?.lang || answerLang;
        drawRecorder();
      }
      if (reread && automatic)
        play(role ? [reading(role)] : verdict(), role ? control('question') : control('all'));
    }
    function lockControls() {
      root
        .querySelectorAll('[data-act],.jv-actions button,[data-voice=auto],.dc-question textarea')
        .forEach((el) => (el.disabled = busy()));
    }
    function drawRecorder() {
      const box = find('.jv-recorder');
      if (!box || !active) return;
      const clip = clips.get(active);
      lockControls();
      if (capture || transfer) {
        box.innerHTML = `<div class="jv-actions">
          <span class="jv-state" role="status">${capture?.started ? `<i class="jv-dot"></i> ${t('Enregistrement', 'جارٍ التسجيل')} <bdi dir="ltr">0:00 / 2:00</bdi>` : transfer ? t('Transcription…', 'جارٍ تحويل التسجيل إلى نص…') : t('Accès au micro…', 'جارٍ طلب الميكروفون…')}</span>
          ${capture?.started ? button('finish', t('Terminer', 'إنهاء التسجيل'), 'stop', 'primary') : ''}
          ${button('cancel', t('Annuler', 'إلغاء'), 'xmark')}</div>`;
        return;
      }
      const supported = !!navigator.mediaDevices?.getUserMedia && !!window.MediaRecorder;
      box.innerHTML = `<div class="jv-actions">
        ${supported ? button('record', clip ? t('Réenregistrer', 'إعادة التسجيل') : t('Répondre au micro', 'إجابة صوتية'), 'microphone', 'primary') : ''}
        ${button('file', t('Importer un audio', 'اختيار ملف صوتي'), 'paperclip')}
        <input type="file" hidden accept="audio/webm,audio/mp4,audio/ogg,audio/mpeg,audio/wav,.m4a">
      </div>
      ${
        clip
          ? `<div class="jv-actions jv-clip">
        <label>${t('Langue parlée', 'لغة الإجابة')}<select data-language><option value="fr" ${answerLang === 'fr' ? 'selected' : ''}>Français</option><option value="ar" ${answerLang === 'ar' ? 'selected' : ''}>العربية</option></select></label>
        ${button('original', t('Écouter', 'سماع التسجيل'), 'play')}
        ${button('transcribe', clip.done ? t('Retranscrire', 'إعادة التحويل') : t('Transcrire', 'تحويل إلى نص'), 'file-lines', clip.done ? '' : 'primary')}
        ${button('remove', t('Supprimer', 'حذف التسجيل'), 'trash')}
      </div>`
          : ''
      }
      <p class="jv-help">${supported ? t('Micro limité à 2 min. ', 'التسجيل حتى دقيقتين. ') : t('Micro indisponible. Importez un enregistrement ou écrivez votre réponse. ', 'الميكروفون غير متاح. اختر ملفًا صوتيًا أو اكتب إجابتك. ')}
      ${t('Fichier de 3 Mo maximum. L’audio est envoyé au service vocal uniquement avec « Transcrire ». Relisez le texte avant l’évaluation.', 'حجم الملف حتى 3 ميغابايت. لا يُرسل تسجيلك لخدمة الصوت إلا عند اختيار «تحويل إلى نص». راجع النص قبل التقييم.')}</p>
      <div data-transcript hidden></div><div class="jv-notice" role="status"></div>`;
    }
    function notice(text) {
      const area = find('.jv-notice');
      if (area) area.textContent = text;
    }
    function lockDraft() {
      ctx.lock(busy() || clips.size > 0 || keys.some((k) => responses[k]?.answer.trim()));
    }
    function attach(blob, mediaType) {
      if (!blob?.size || blob.size < 32) {
        notice(t('Enregistrement vide. Réessayez.', 'التسجيل فارغ. أعد المحاولة.'));
        return;
      }
      if (blob.size > limit) {
        notice(t('Limite de 3 Mo. Utilisez un extrait plus court.', 'الحد 3 ميغابايت. اختر مقطعًا أقصر.'));
        return;
      }
      if (!types.includes(mediaType)) {
        notice(
          t('Choisissez un fichier MP3, M4A, WebM, WAV ou Ogg.', 'الصيغ المتاحة MP3 وM4A وWebM وWAV وOgg.'),
        );
        return;
      }
      clearClip(active);
      clips.set(active, { blob, mediaType, lang: answerLang, url: URL.createObjectURL(blob) });
      lockDraft();
      drawRecorder();
      notice(t('Prêt à écouter ou à transcrire.', 'تسجيلك جاهز للاستماع أو التحويل إلى نص.'));
    }
    function release(session) {
      clearInterval(session.timer);
      session.stopMeter?.();
      session.stopMeter=null;
      session.stream?.getTracks().forEach((track) => {
        track.onended = null;
        track.stop();
      });
    }
    function cancel() {
      const current = capture;
      capture = null;
      if (current) {
        // Ending every track also stops the recorder. Ignore any final chunk after cancellation.
        release(current);
      }
      transfer?.abort();
      transfer = null;
    }
    function finish() {
      const current = capture;
      if (!current?.recorder || current.stopping) return;
      current.stopping = true;
      try {
        if (current.recorder.state !== 'inactive') current.recorder.stop();
      } catch {
        // A device can disappear while stopping. Finalise via the stream's end event.
        current.interrupted = true;
      } finally {
        release(current);
      }
    }
    async function record() {
      if (busy() || !active) return;
      stop();
      const session = { parts: [], bytes: 0 };
      capture = session;
      lockDraft();
      drawRecorder();
      const valid = () => alive() && capture === session;
      try {
        session.stream = await navigator.mediaDevices.getUserMedia({
          audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
          video: false,
        });
        if (!valid()) {
          release(session);
          return;
        }
        const mimeType = formats.find((f) => MediaRecorder.isTypeSupported?.(f));
        const recorder = (session.recorder = new MediaRecorder(session.stream, {
          ...(mimeType ? { mimeType } : {}),
          audioBitsPerSecond: 48000,
        }));
        recorder.ondataavailable = (e) => {
          if (!valid() || !e.data.size) return;
          session.parts.push(e.data);
          session.bytes += e.data.size;
          if (session.bytes >= limit - 64000) finish();
        };
        recorder.onerror = () => {
          if (!valid()) return;
          cancel();
          drawRecorder();
          lockDraft();
          notice(t('Micro interrompu. Vous pouvez recommencer.', 'انقطع الميكروفون، يمكنك إعادة المحاولة.'));
        };
        recorder.onstop = () => {
          release(session);
          if (!valid()) return;
          capture = null;
          drawRecorder();
          const type = (session.parts[0]?.type || recorder.mimeType || mimeType || '').split(';')[0];
          attach(new Blob(session.parts, { type }), type);
          lockDraft();
          if (session.interrupted && session.bytes >= 32 && session.bytes <= limit)
            notice(
              t(
                'Enregistrement interrompu. Vérifiez le passage capturé.',
                'توقف التسجيل. راجع المقطع المسجّل.',
              ),
            );
        };
        session.stream.getTracks().forEach(
          (track) =>
            (track.onended = () => {
              if (valid()) {
                session.interrupted = true;
                finish();
              }
            }),
        );
        recorder.start(1000);
        session.stopMeter=ctx.measure?.(session.stream);
        session.started = Date.now();
        drawRecorder();
        session.timer = setInterval(() => {
          if (!valid()) return release(session);
          const elapsed = Math.floor((Date.now() - session.started) / 1000);
          if (elapsed >= duration) return finish();
          const clock = find('.jv-state bdi');
          if (clock) clock.textContent = time(elapsed) + ' / 2:00';
        }, 250);
      } catch (err) {
        release(session);
        if (!valid()) return;
        capture = null;
        drawRecorder();
        lockDraft();
        notice(
          err.name === 'NotAllowedError'
            ? t(
                'Accès au micro refusé. Autorisez-le ou importez un enregistrement.',
                'رُفض إذن الميكروفون. يمكنك السماح به أو اختيار تسجيل صوتي.',
              )
            : t(
                'Micro indisponible. Importez un enregistrement ou répondez par écrit.',
                'تعذّر تشغيل الميكروفون. يمكنك اختيار ملف صوتي أو الكتابة.',
              ),
        );
      }
    }
    function applyTranscript(text) {
      const box = find('[data-answer]');
      if (!text.trim() || text.length > box.maxLength) {
        notice(t('Ajustez le texte à 2 000 caractères maximum.', 'راجع النص ليكون في حدود 2000 حرف.'));
        return;
      }
      box.value = text.trim();
      box.dispatchEvent(new Event('input', { bubbles: true }));
      clips.get(active).done = true;
      drawRecorder();
      notice(
        t(
          'Texte inséré. Corrigez-le si nécessaire avant de continuer.',
          'أُضيف النص. صحّحه عند الحاجة قبل المتابعة.',
        ),
      );
    }
    async function transcribe() {
      const clip = clips.get(active);
      if (!clip || busy()) return;
      stop();
      const job = (transfer = new AbortController());
      const valid = () => alive() && transfer === job;
      drawRecorder();
      try {
        const audio = await readAudio(clip.blob);
        if (!valid()) return;
        const { text } = await request(
          {
            action: 'transcribe',
            lang: answerLang,
            mediaType: clip.mediaType,
            audio,
            ...(responses[active].role ? { turn: 'follow' } : {}),
          },
          job.signal,
        );
        if (!valid()) return;
        transfer = null;
        drawRecorder();
        if (!text?.trim()) {
          notice(t('Aucune parole reconnue. Réessayez.', 'لم يُلتقط كلام واضح. أعد المحاولة.'));
          return;
        }
        if (!responses[active].answer.trim() && text.length <= 2000) return applyTranscript(text);
        // Never overwrite an existing answer or silently truncate a long transcription.
        const panel = find('[data-transcript]');
        panel.hidden = false;
        panel.innerHTML = `<label>${t('Transcription proposée', 'النص المقترح')}<textarea rows="4" dir="auto"></textarea></label><div class="jv-actions">
          ${button('replace', t('Utiliser ce texte', 'استخدام هذا النص'), 'check')}
          ${button('append', t('Ajouter à ma réponse', 'إضافة إلى إجابتي'), 'plus')}
          ${button('dismiss', t('Ignorer', 'تجاهل'), 'xmark')}</div>`;
        panel.querySelector('textarea').value = text;
        if (text.length > 2000)
          notice(
            t(
              'Relisez et raccourcissez la transcription à 2 000 caractères.',
              'راجع النص واختصره إلى 2000 حرف.',
            ),
          );
      } catch (err) {
        if (!valid() || denied(err)) return;
        transfer = null;
        drawRecorder();
        notice(
          err.status === 402
            ? t('Transcription gratuite indisponible. Votre enregistrement est conservé ici. Vous pouvez saisir votre réponse.', 'التفريغ المجاني غير متاح. يمكنك كتابة إجابتك، وتسجيلك باقٍ هنا.')
            : err.status === 429
            ? t('Réessayez dans une minute.', 'أعد المحاولة بعد دقيقة.')
            : t(
                'Transcription impossible. Votre enregistrement reste disponible pour réessayer.',
                'تعذّر التحويل. لا يزال تسجيلك متاحًا لإعادة المحاولة.',
              ),
        );
      }
    }
    function exchange(key) {
      const reply = clips.has(key)
        ? { role: 'student', url: clips.get(key).url }
        : { role: 'student', text: responses[key].answer };
      return [reading(key), reply];
    }
    function listen(key, action, b) {
      if (action === 'question') return play([reading(key)], b);
      if (action === 'answer') return play([{ role: 'student', text: responses[key].answer }], b);
      if (action === 'original' && clips.has(key))
        return play([{ role: 'student', url: clips.get(key).url }], b);
      if (action === 'dialogue') {
        const next = followFor(key);
        return play([...exchange(key), ...(next ? exchange(next) : []), comments(key)], b);
      }
      if (action === 'feedback') return play([comments(key)], b);
      if (action === 'all') return play(verdict(), b);
    }
    root.addEventListener('click', (e) => {
      const b = e.target.closest('[data-voice]');
      if (!b || !alive() || root.getAttribute('aria-busy') === 'true') return;
      const action = b.dataset.voice;
      const key = b.closest('[data-voice-role]')?.dataset.voiceRole || active;
      if (action === 'stop') return stop();
      if (action === 'cancel') {
        cancel();
        drawRecorder();
        lockDraft();
        return;
      }
      if (action === 'finish') return finish();
      if (busy()) return;
      if (action === 'auto') {
        automatic = !automatic;
        setControls();
        if (!automatic) return stop();
        return play(active ? [reading(active)] : verdict(), active ? control('question') : control('all'));
      }
      if (['record', 'file', 'transcribe'].includes(action) && find('[data-transcript]')?.hidden === false) {
        notice(t('Validez ou ignorez la proposition en premier.', 'اعتمد النص المقترح أو تجاهله أولًا.'));
        return;
      }
      if (action === 'record') return record();
      if (action === 'transcribe') return transcribe();
      if (action === 'file') {
        stop();
        return find('.jv-recorder [type=file]').click();
      }
      if (action === 'remove') {
        stop();
        clearClip(key);
        drawRecorder();
        lockDraft();
        return;
      }
      if (action === 'dismiss') return drawRecorder();
      if (action === 'replace' || action === 'append') {
        const text = find('[data-transcript] textarea').value;
        return applyTranscript(action === 'append' ? responses[key].answer.trim() + '\n' + text : text);
      }
      listen(key, action, b);
    });
    root.addEventListener('change', (e) => {
      if (e.target.matches('[data-language]')) {
        answerLang = e.target.value;
        if (clips.has(active)) clips.get(active).lang = answerLang;
      }
      if (!e.target.matches('.jv-recorder input[type=file]') || busy()) return;
      const file = e.target.files?.[0];
      if (!file) return;
      const type =
        {
          'audio/x-m4a': 'audio/mp4',
          'audio/x-wav': 'audio/wav',
          'audio/mp3': 'audio/mpeg',
          'video/webm': 'audio/webm',
        }[file.type] ||
        file.type ||
        {
          m4a: 'audio/mp4',
          mp3: 'audio/mpeg',
          webm: 'audio/webm',
          wav: 'audio/wav',
          ogg: 'audio/ogg',
        }[file.name.split('.').pop().toLowerCase()];
      attach(file, type);
    });
    function before(action) {
      if (busy()) return false;
      if (action === 'ask' || action === 'askVoice') automatic = action === 'askVoice';
      stop();
      if (
        ['next', 'grade', 'follow'].includes(action) &&
        active &&
        !responses[active].answer.trim() &&
        clips.has(active)
      ) {
        notice(t('Touchez Transcrire avant de continuer.', 'اضغط على «تحويل إلى نص» قبل المتابعة.'));
        return false;
      }
      if (active && find('[data-transcript]')?.hidden === false) {
        notice(
          t(
            'Choisissez le texte à conserver ou ignorez la proposition.',
            'اختر النص الذي تريد الاحتفاظ به أو تجاهل المقترح.',
          ),
        );
        return false;
      }
      if (action === 'restart') reset();
      return true;
    }
    function reset() {
      cancel();
      stop();
      clips.forEach((clip, k) => clearClip(k));
      cache.forEach((url) => URL.revokeObjectURL(url));
      cache.clear();
      review = null;
      active = null;
      automatic = false;
      answerLang = lang();
    }
    function background() {
      if (!document.hidden) return;
      stop();
      if (capture?.started) {
        capture.interrupted = true;
        finish();
      } else if (capture) {
        cancel();
        drawRecorder();
        lockDraft();
      }
    }
    function dispose() {
      if (disposed) return;
      disposed = true;
      reset();
      observer.disconnect();
      document.removeEventListener('visibilitychange', background);
      window.removeEventListener('pagehide', dispose);
    }
    const observer = new MutationObserver(() => {
      if (!root.isConnected) dispose();
    });
    observer.observe(document.getElementById('atelier'), { childList: true, subtree: true });
    document.addEventListener('visibilitychange', background);
    window.addEventListener('pagehide', dispose);
    return {
      before,
      finish,
      stop,
      dispose,
      clearClip,
      hasClip: (key) => clips.has(key),
      languageChanged() {
        stop();
        if (busy() || find('[data-transcript]')?.hidden === false) return false;
        answerLang = clips.get(active)?.lang || lang();
        return true;
      },
      show,
      question,
      resultTools,
      tools,
      all: () => button('all', t('Écouter le bilan complet', 'سماع التقييم كاملًا'), 'volume-high'),
    };
  }
  window.MachrouiJuryVoice = { create };
})();
