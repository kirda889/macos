/* أكاديمية يوسف الشمراني — prototype behaviour (no dependencies). */
(function () {
  'use strict';
  var root = document.documentElement;

  /* ---- theme: saved choice → system preference ---- */
  var THEME_KEY = 'ya-theme';
  function savedTheme() { try { return localStorage.getItem(THEME_KEY); } catch (e) { return null; } }
  function applyTheme(t) {
    root.dataset.theme = t;
    document.querySelectorAll('.theme-btn').forEach(function (b) {
      b.setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false');
      b.setAttribute('aria-label', t === 'dark' ? 'التبديل للوضع النهاري' : 'التبديل للوضع الليلي');
    });
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = t === 'dark' ? '#0E1422' : '#FBFAF5';
  }
  var mq = window.matchMedia('(prefers-color-scheme: dark)');
  applyTheme(savedTheme() || (mq.matches ? 'dark' : 'light'));
  mq.addEventListener && mq.addEventListener('change', function (e) { if (!savedTheme()) applyTheme(e.matches ? 'dark' : 'light'); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.theme-btn'); if (!b) return;
    var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try { localStorage.setItem(THEME_KEY, next); } catch (err) { /* private mode: keep for this page only */ }
  });

  /* ---- header: border on scroll + mobile menu ---- */
  var head = document.querySelector('.site-head');
  if (head) {
    var onScroll = function () { head.classList.toggle('scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }
  var menuBtn = document.querySelector('.menu-btn');
  var sheet = document.getElementById('menu-sheet');
  if (menuBtn && sheet) {
    menuBtn.addEventListener('click', function () {
      var open = menuBtn.getAttribute('aria-expanded') !== 'true';
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? 'إغلاق القائمة' : 'فتح القائمة');
      sheet.classList.toggle('open', open);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && sheet.classList.contains('open')) { menuBtn.click(); menuBtn.focus(); }
    });
  }

  /* ---- split [data-words] headlines into word spans (RTL order = DOM order) ---- */
  document.querySelectorAll('[data-words]').forEach(function (el) {
    var i = 0;
    Array.prototype.slice.call(el.childNodes).forEach(function (node) {
      if (node.nodeType === 3) {
        var frag = document.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          var s = document.createElement('span'); s.className = 'w'; s.style.setProperty('--i', i++); s.textContent = part; frag.appendChild(s);
        });
        node.parentNode.replaceChild(frag, node);
      } else if (node.nodeType === 1) {
        node.classList.add('w'); node.style.setProperty('--i', i++);
      }
    });
  });

  /* ---- scroll reveal (only hides once IO exists and motion is allowed) ---- */
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce && 'IntersectionObserver' in window) {
    root.classList.add('rv-on');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    document.querySelectorAll('.rv, [data-words]').forEach(function (el) { io.observe(el); });
  }

  /* ---- mini lesson: tick the steps, then "سوّيتها" ---- */
  document.querySelectorAll('.mini').forEach(function (mini) {
    var steps = mini.querySelectorAll('.step');
    var status = mini.querySelector('[data-status]');
    function update() {
      var done = mini.querySelectorAll('.step[aria-pressed="true"]').length;
      if (status) status.textContent = done + ' من ' + steps.length;
      mini.classList.toggle('complete', done === steps.length);
    }
    steps.forEach(function (s) {
      s.addEventListener('click', function () { s.setAttribute('aria-pressed', s.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); update(); });
    });
    update();
  });

  /* ---- generic press toggles (task done, notify me) ---- */
  document.querySelectorAll('[data-toggle]').forEach(function (b) {
    b.addEventListener('click', function () {
      var on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', String(on));
      var lbl = b.querySelector('[data-label]') || b;
      if (b.dataset.on && b.dataset.off) lbl.textContent = on ? b.dataset.on : b.dataset.off;
    });
  });

  /* ---- course page: mobile buy bar appears after the hero CTA scrolls away ---- */
  var bar = document.querySelector('.buy-bar');
  var anchor = document.querySelector('[data-buybar-anchor]');
  if (bar && anchor && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { bar.classList.toggle('show', !en[0].isIntersecting && en[0].boundingClientRect.top < 0); }).observe(anchor);
  } else if (bar) { bar.classList.add('show'); }

  /* ---- lesson page: pick the lesson from ?n= (site order 1–14) and wire it to Cloudflare ----
     id = Teachable lesson number = folder name on macos-videos; r = encode revision
     (bump r when a lesson is re-encoded, so cached segments are never mixed). */
  var VIDEO_BASE = 'https://macos-videos.yousefalshamrani.workers.dev/';
  var SECTIONS = ['تشغيل جهاز جديد', 'مدخل لنظام الماك', 'أهم 14 إعداد', 'الاختصارات', 'خفايا لا غنى عنها', 'سرعة جهازك', 'آلة الزمن', 'الفورمات'];
  var LESSONS = [
    { id: '01', r: 2, s: 1, d: 321, t: 'فتح الصندوق وإعداده بشكل سريع' },
    { id: '02', r: 2, s: 2, d: 678, t: 'أساسيات التعامل مع النظام 1' },
    { id: '03', r: 2, s: 2, d: 566, t: 'أساسيات التعامل مع النظام 2' },
    { id: '04', r: 2, s: 3, d: 330, t: 'أهم 14 إعداد، الجزء 1' },
    { id: '05', r: 2, s: 3, d: 384, t: 'أهم 14 إعداد، الجزء 2' },
    { id: '06', r: 2, s: 4, d: 410, t: 'السحب والإفلات بثلاث أصابع، وتصوير الشاشة', task: 'فعّل السحب بثلاث أصابع، وجرّب تسحب ملف من سطح المكتب إلى مجلد. بعدها صوّر جزء من شاشتك.' },
    { id: '07', r: 2, s: 4, d: 330, t: 'البحث السريع، واختصارات الكتابة، وإخفاء الصفحات' },
    { id: '08', r: 2, s: 5, d: 411, t: 'ملفات PDF، وأحجام الصور وصيغها' },
    { id: '09', r: 2, s: 5, d: 289, t: 'الإيموجي ومصادر الإدخال' },
    { id: '10', r: 2, s: 5, d: 282, t: 'تسجيل الشاشة مع صوت الجهاز' },
    { id: '11', r: 2, s: 6, d: 481, t: 'كلين ماي ماك: الكاش والرام والأمان' },
    { id: '12', r: 2, s: 7, d: 404, t: 'النسخ الاحتياطي والنقل لماك جديد' },
    { id: '14', r: 2, s: 8, d: 217, t: 'مسح نظام مونتيري' },
    { id: '15', r: 2, s: 8, d: 125, t: 'مسح نظام فنتورا' }
  ];
  var lessonPlayer = document.querySelector('.lesson-layout .player');
  if (lessonPlayer) {
    var mm = function (s) { return Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0'); };
    var q = parseInt(new URLSearchParams(location.search).get('n'), 10);
    var N = q >= 1 && q <= LESSONS.length ? q : 1, L = LESSONS[N - 1];
    var inSec = LESSONS.filter(function (x) { return x.s === L.s; });
    var set = function (sel, fn) { var el = document.querySelector(sel); if (el) fn(el); };
    var DONE_KEY = 'mac-course-done';
    var done = {}; try { done = JSON.parse(localStorage.getItem(DONE_KEY) || '{}'); } catch (e) {}
    lessonPlayer.dataset.src = VIDEO_BASE + L.id + '/r' + L.r + '/master.m3u8';
    lessonPlayer.dataset.duration = L.d;
    set('.lesson-layout video', function (v) { v.poster = 'assets/img/real/lesson-' + L.id + '-960.jpg'; v.setAttribute('aria-label', 'فيديو الدرس: ' + L.t); });
    set('[data-total]', function (el) { el.textContent = mm(L.d); });
    set('[data-l-count]', function (el) { el.textContent = N + ' من ' + LESSONS.length; });
    set('[data-l-kicker]', function (el) { el.textContent = 'القسم ' + L.s + ' · الدرس ' + (inSec.indexOf(L) + 1) + ' من ' + inSec.length; });
    set('[data-l-title]', function (el) { el.textContent = L.t; });
    document.title = L.t + ' · احترف نظام الماك';
    set('[data-l-task]', function (el) { if (L.task) el.querySelector('[data-l-task-text]').textContent = L.task; else el.hidden = true; });
    set('[data-l-next]', function (el) { if (N < LESSONS.length) el.href = 'lesson.html?n=' + (N + 1); else { el.href = 'dashboard.html'; el.firstChild.textContent = 'رجوع للوحتك '; } });
    set('[data-l-prev]', function (el) { if (N > 1) el.href = 'lesson.html?n=' + (N - 1); else el.hidden = true; });
    var CHECK = '<svg><use href="#i-check"/></svg>';
    var paintOutline = function () {
      document.querySelectorAll('.outline a[data-n]').forEach(function (a) {
        var n = +a.dataset.n, x = LESSONS[n - 1], ic = a.querySelector('.ic');
        var isDone = !!done[x.id];
        a.classList.toggle('done', isDone);
        if (n === N) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        ic.className = isDone ? 'ic' : 'ic num'; ic.innerHTML = isDone ? CHECK : String(n);
      });
      document.querySelectorAll('.outline details').forEach(function (det, i) {
        var list = LESSONS.filter(function (x) { return x.s === i + 1; });
        var small = det.querySelector('summary small');
        var allDone = list.every(function (x) { return done[x.id]; });
        if (i + 1 === L.s) det.open = true;
        if (!small) return;
        if (allDone) { small.className = ''; small.textContent = 'تم'; }
        else if (i + 1 === L.s && list.length > 1) { small.className = 'num'; small.textContent = (list.indexOf(L) + 1) + ' من ' + list.length; }
        else { small.className = 'num'; small.textContent = mm(list.reduce(function (a, x) { return a + x.d; }, 0)); }
      });
    };
    paintOutline();
    var lv = lessonPlayer.querySelector('video');
    var markDone = function () { if (done[L.id]) return; done[L.id] = 1; try { localStorage.setItem(DONE_KEY, JSON.stringify(done)); } catch (e) {} paintOutline(); };
    lv.addEventListener('timeupdate', function () { if (lv.duration && lv.currentTime / lv.duration > 0.9) markDone(); });
    lv.addEventListener('ended', markDone);
  }

  /* ---- lesson player: real HLS video (native on Safari/iPhone, hls.js elsewhere) ---- */
  var player = document.querySelector('.player');
  if (player) {
    var video = player.querySelector('video');
    var dur = Number(player.dataset.duration) || 0;
    var fill = player.querySelector('.fill'), knob = player.querySelector('.knob');
    var cur = player.querySelector('[data-cur]'), scrub = player.querySelector('.scrub');
    var total = player.querySelector('.controls time:not([data-cur])');
    var playBtns = player.querySelectorAll('[data-play]');
    var ready = null;
    var fmt = function (s) { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
    var render = function () {
      var t = video.currentTime || 0, d = video.duration || dur || 1;
      var p = Math.min(100, (t / d) * 100);
      fill.style.width = p + '%'; knob.style.left = p + '%'; cur.textContent = fmt(t);
      scrub.setAttribute('aria-valuemax', Math.round(d)); scrub.setAttribute('aria-valuenow', Math.round(t));
      scrub.setAttribute('aria-valuetext', fmt(t) + ' من ' + fmt(d));
    };
    var fail = function () {
      player.classList.remove('loading');
      if (!player.querySelector('.err')) { var e = document.createElement('p'); e.className = 'err'; e.textContent = 'تعذّر تشغيل الفيديو. حدّث الصفحة وجرّب مرة ثانية.'; player.appendChild(e); }
    };
    var load = function () {
      if (ready) return ready;
      var src = player.dataset.src;
      player.classList.add('loading');
      ready = new Promise(function (res) {
        if (video.canPlayType('application/vnd.apple.mpegurl')) { video.src = src; res(); return; }
        var s = document.createElement('script');
        s.src = 'assets/js/vendor/hls.light-1.7.5.min.js';
        s.onload = function () {
          if (!window.Hls || !Hls.isSupported()) { fail(); return; }
          var hls = new Hls({ capLevelToPlayerSize: true, startLevel: -1 });
          var lastRecover = 0;
          hls.on(Hls.Events.ERROR, function (ev, data) {
            if (!data.fatal) return;
            if (data.type === Hls.ErrorTypes.MEDIA_ERROR && Date.now() - lastRecover > 5000) { lastRecover = Date.now(); hls.recoverMediaError(); }
            else if (data.type === Hls.ErrorTypes.NETWORK_ERROR) { hls.startLoad(); }
            else { hls.destroy(); fail(); }
          });
          hls.loadSource(src); hls.attachMedia(video); res();
        };
        s.onerror = fail;
        document.head.appendChild(s);
      });
      return ready;
    };
    var toggle = function () {
      load().then(function () { if (video.paused) { var p = video.play(); if (p && p.catch) p.catch(function () {}); } else video.pause(); });
    };
    var sync = function () {
      var on = !video.paused && !video.ended;
      player.classList.toggle('playing', on);
      playBtns.forEach(function (b) { b.setAttribute('aria-label', on ? 'إيقاف مؤقت' : 'تشغيل'); });
    };
    video.addEventListener('play', sync); video.addEventListener('pause', sync); video.addEventListener('ended', sync);
    video.addEventListener('playing', function () { player.classList.remove('loading'); });
    video.addEventListener('timeupdate', render);
    video.addEventListener('loadedmetadata', function () { if (total) total.textContent = fmt(video.duration); render(); });
    video.addEventListener('error', fail);
    video.addEventListener('click', toggle);
    playBtns.forEach(function (b) { b.addEventListener('click', toggle); });
    var seekTo = function (sec) {
      load().then(function () { var d = video.duration || dur; video.currentTime = Math.max(0, Math.min(d - 0.1, sec)); render(); });
    };
    var seek = function (clientX) { var r = scrub.getBoundingClientRect(); seekTo(Math.max(0, Math.min(1, (clientX - r.left) / r.width)) * (video.duration || dur)); };
    scrub.addEventListener('pointerdown', function (e) { scrub.setPointerCapture(e.pointerId); seek(e.clientX); });
    scrub.addEventListener('pointermove', function (e) { if (scrub.hasPointerCapture(e.pointerId)) seek(e.clientX); });
    scrub.addEventListener('keydown', function (e) {
      var k = { ArrowLeft: -5, ArrowRight: 5, Home: -1e6, End: 1e6 }[e.key]; // tape direction stays LTR
      if (k !== undefined) { e.preventDefault(); seekTo((video.currentTime || 0) + k); }
    });
    var fullBtn = player.querySelector('[data-full]');
    if (fullBtn) fullBtn.addEventListener('click', function () {
      if (document.fullscreenElement) { document.exitFullscreen(); return; }
      if (player.requestFullscreen) player.requestFullscreen();
      else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen(); // iPhone
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === ' ' && !/INPUT|TEXTAREA|BUTTON|A|SUMMARY/.test(document.activeElement.tagName)) { e.preventDefault(); toggle(); }
    });
    render();
  }

  /* ---- checkout (design only: never sends anything) ---- */
  var form = document.getElementById('checkout');
  if (form) {
    var cardFields = document.getElementById('card-fields');
    var payLabel = form.querySelector('[data-pay-label]');
    // design only: in the real site the server checks the code and sets the amount at Moyasar
    var PRICE = 99, CODES = { Y50: 50 }, applied = null;
    var money = function (n) { return (n % 1 ? n.toFixed(2) : String(n)) + ' ر.س'; };
    var total = function () { return applied ? Math.round(PRICE * (100 - CODES[applied])) / 100 : PRICE; };
    var sync = function () {
      var m = form.querySelector('input[name="method"]:checked').value;
      cardFields.hidden = m === 'applepay';
      payLabel.textContent = m === 'applepay' ? 'ادفع بـ Apple Pay' : 'ادفع ' + money(total());
      var line = document.querySelector('[data-disc-line]');
      if (line) {
        line.hidden = !applied;
        if (applied) {
          line.querySelector('[data-disc-code]').textContent = applied;
          line.querySelector('[data-disc-amt]').textContent = money(Math.round((PRICE - total()) * 100) / 100);
        }
        document.querySelector('[data-total]').textContent = money(total());
      }
    };
    var promo = form.querySelector('#promo'), promoMsg = document.getElementById('promo-msg');
    var applyPromo = function () {
      if (!promo) return;
      var c = promo.value.trim().toUpperCase();
      if (!c) { applied = null; promoMsg.textContent = ''; promo.removeAttribute('aria-invalid'); sync(); return; }
      if (CODES[c]) {
        applied = c; promo.value = c; promo.removeAttribute('aria-invalid');
        promoMsg.textContent = 'تم: خصم ' + CODES[c] + '%، صار السعر ' + money(total()) + '.';
        promoMsg.className = 'hint ok';
      } else {
        applied = null; promo.setAttribute('aria-invalid', 'true');
        promoMsg.textContent = 'الرمز هذا غير صحيح. تأكد من كتابته.';
        promoMsg.className = 'hint bad';
      }
      sync();
    };
    var applyBtn = form.querySelector('[data-promo-apply]');
    if (applyBtn) applyBtn.addEventListener('click', applyPromo);
    if (promo) promo.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); applyPromo(); } });
    form.addEventListener('change', function (e) { if (e.target.name === 'method') sync(); });
    sync();
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = form.querySelector('#email');
      if (!email.checkValidity()) { email.reportValidity(); return; }
      form.hidden = true;
      var ok = document.getElementById('co-success');
      ok.hidden = false; ok.querySelector('[data-email]').textContent = email.value;
      ok.focus();
    });
  }
  /* ---- فيديو HLS عام (مقدمة صفحة الدورة) — 2026-12-11 ---- */
  document.querySelectorAll('video[data-hls]').forEach(function (v) {
    var ready = false;
    var go = function () {
      if (ready) return; ready = true;
      if (v.canPlayType('application/vnd.apple.mpegurl')) { v.src = v.dataset.hls; return; }
      var start = function () { if (window.Hls && Hls.isSupported()) { var h = new Hls({ capLevelToPlayerSize: true, startLevel: -1 }); h.loadSource(v.dataset.hls); h.attachMedia(v); } else { v.src = v.dataset.hls; } };
      if (window.Hls) return start();
      var sc = document.createElement('script'); sc.src = 'assets/js/vendor/hls.light-1.7.5.min.js'; sc.onload = start; document.head.appendChild(sc);
    };
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es, o) { if (es.some(function (e) { return e.isIntersecting; })) { go(); o.disconnect(); } }, { rootMargin: '400px 0px' }).observe(v);
    else go();
    v.addEventListener('play', go);
  });

  /* ---- لوحتك: بطاقة «كمّل» تتبع تقدّم الطالب الفعلي وصورة الدرس المصغرة ---- */
  var resume = document.querySelector('[data-resume-img]');
  if (resume) {
    var dn = {}; try { dn = JSON.parse(localStorage.getItem('mac-course-done') || '{}'); } catch (e) {}
    var cnt = LESSONS.filter(function (x) { return dn[x.id]; }).length;
    if (cnt > 0) {
      var ORD = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر', 'الحادي عشر', 'الثاني عشر', 'الثالث عشر', 'الرابع عشر'];
      var ni = LESSONS.findIndex(function (x) { return !dn[x.id]; }); if (ni < 0) ni = LESSONS.length - 1;
      var NL = LESSONS[ni], href = 'lesson.html?n=' + (ni + 1);
      resume.src = 'assets/img/real/lesson-' + NL.id + '-960.jpg';
      document.querySelectorAll('a[href="lesson.html?n=6"]').forEach(function (a) { a.href = href; });
      var cardLink = resume.closest('a'); if (cardLink) cardLink.setAttribute('aria-label', 'كمّل الدرس: ' + NL.t);
      var mk = document.querySelector('.dash-head .mark'); if (mk) mk.textContent = ORD[ni];
      var ct = document.getElementById('cont-title'); if (ct) ct.textContent = NL.t;
      var kk = document.querySelector('.continue .body .kicker'); if (kk) kk.textContent = 'القسم ' + NL.s + ' · ' + SECTIONS[NL.s - 1];
      var st = document.querySelectorAll('.stats .stat b'); var left = LESSONS.filter(function (x) { return !dn[x.id]; });
      if (st.length === 3) { st[0].textContent = cnt; st[1].textContent = left.length; st[2].textContent = Math.round(left.reduce(function (a, x) { return a + x.d; }, 0) / 60); }
      var mc = document.querySelector('.my-course p'); if (mc) mc.textContent = cnt + ' من ' + LESSONS.length + ' · الدرس الجاي: ' + NL.t;
      var pb = document.querySelector('.continue .progress'); if (pb) { pb.setAttribute('aria-valuenow', cnt); pb.setAttribute('aria-valuetext', cnt + ' من ' + LESSONS.length + ' درس'); pb.querySelector('i').style.width = (cnt / LESSONS.length * 100).toFixed(1) + '%'; var pm = pb.nextElementSibling; if (pm) pm.textContent = 'خلّصت ' + cnt + ' من ' + LESSONS.length + ' درس في «احترف نظام الماك»'; }
    }
  }
})();
