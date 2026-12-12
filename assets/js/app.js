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

  /* ---- حساب الطالب والدفع الحقيقي (2026-12-12): خادم قياس /v1/mac/* + ميسّر ----
     الرمز في localStorage «mac.auth» = {token, email, expires}. الرمز uid.exp.sig، ينتهي خلال 30 يوماً كحد أقصى. */
  var LOCALAPI = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).get('api');
  var MAC_API = LOCALAPI ? 'http://localhost:' + LOCALAPI : 'https://api.yousefalshamrani.com';
  var WA = 'https://wa.me/966557774992?text=';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var lsGet = function (k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  var lsSet = function (k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  var macPost = function (path, body) {
    return fetch(MAC_API + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { d._s = r.status; return d; }); });
  };
  var auth = function () {
    var a = lsGet('mac.auth'); if (!a || !a.token) return null;
    var exp = +String(a.token).split('.')[1] || 0;
    if (exp * 1000 < Date.now()) { lsSet('mac.auth', null); return null; }
    return a;
  };
  var saveAuth = function (d) { lsSet('mac.auth', { token: d.token, email: d.email }); };   // قرار 2026-12-12: لا مدة اشتراك تُعرض
  var dateAr = function (iso) { try { return new Date(iso).toLocaleDateString('ar-SA-u-nu-latn-ca-gregory', { year: 'numeric', month: 'long', day: 'numeric' }); } catch (e) { return String(iso).slice(0, 10); } };
  var uuid = function () { try { if (crypto.randomUUID) return crypto.randomUUID(); } catch (e) {} var b = crypto.getRandomValues(new Uint8Array(16)); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128; var h = [].map.call(b, function (x) { return (x + 256).toString(16).slice(1); }).join(''); return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20); };
  // تصحيح أخطاء النطاق الشائعة في البريد (gmail.con ← gmail.com)
  var FIX = { 'gmail.con': 'gmail.com', 'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gmail.co': 'gmail.com', 'gamil.com': 'gmail.com', 'hotmail.con': 'hotmail.com', 'hotmal.com': 'hotmail.com', 'outlook.con': 'outlook.com', 'icloud.con': 'icloud.com', 'yahoo.con': 'yahoo.com', 'iclod.com': 'icloud.com' };
  var EMAIL_RE = /^[^\s@,;<>"]{1,64}@[^\s@,;<>"]{1,190}\.[a-z]{2,24}$/i;

  /* ---- lesson page: pick the lesson from ?n= (site order 1–14) and wire it to Cloudflare ----
     id = Teachable lesson number = folder name on macos-videos; r = encode revision
     (bump r when a lesson is re-encoded, so cached segments are never mixed). */
  var VIDEO_BASE = 'https://macos-videos.yousefalshamrani.workers.dev/';
  var SECTIONS = ['تشغيل جهاز جديد', 'مدخل لنظام الماك', 'أهم 14 إعداد', 'الاختصارات', 'خفايا لا غنى عنها', 'سرعة جهازك', 'آلة الزمن', 'الفورمات'];
  var LESSONS = [
    { id: '01', r: 3, s: 1, d: 321, t: 'فتح الصندوق وإعداده بشكل سريع' },
    { id: '02', r: 3, s: 2, d: 678, t: 'أساسيات التعامل مع النظام 1' },
    { id: '03', r: 2, s: 2, d: 566, t: 'أساسيات التعامل مع النظام 2' },
    { id: '04', r: 2, s: 3, d: 330, t: 'أهم 14 إعداد، الجزء 1' },
    { id: '05', r: 2, s: 3, d: 384, t: 'أهم 14 إعداد، الجزء 2' },
    { id: '06', r: 3, s: 4, d: 410, t: 'السحب والإفلات بثلاث أصابع، وتصوير الشاشة', task: 'فعّل السحب بثلاث أصابع، وجرّب تسحب ملف من سطح المكتب إلى مجلد. بعدها صوّر جزء من شاشتك.' },
    { id: '07', r: 2, s: 4, d: 330, t: 'البحث السريع، واختصارات الكتابة، وإخفاء الصفحات' },
    { id: '08', r: 2, s: 5, d: 411, t: 'ملفات PDF، وأحجام الصور وصيغها' },
    { id: '09', r: 3, s: 5, d: 289, t: 'الإيموجي ومصادر الإدخال' },
    { id: '10', r: 3, s: 5, d: 282, t: 'تسجيل الشاشة مع صوت الجهاز' },
    { id: '11', r: 2, s: 6, d: 481, t: 'كلين ماي ماك: الكاش والرام والأمان' },
    { id: '12', r: 2, s: 7, d: 404, t: 'النسخ الاحتياطي والنقل لماك جديد' },
    { id: '14', r: 3, s: 8, d: 217, t: 'مسح نظام مونتيري' },
    { id: '15', r: 3, s: 8, d: 125, t: 'مسح نظام فنتورا' }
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
    // القفل (2026-12-12): الدرس 1 مفتوح للكل، والباقي برمز الدخول (خادم الفيديو يرفض بدونه)
    var A = auth(), FREE = L.id === '01';
    lessonPlayer.dataset.src = VIDEO_BASE + (FREE || !A ? '' : 't/' + A.token + '/') + L.id + '/r' + L.r + '/master.m3u8';
    if (!FREE && !A) {
      lessonPlayer.dataset.locked = '1'; lessonPlayer.classList.add('locked');
      var lo = document.createElement('div'); lo.className = 'lock-over';
      lo.innerHTML = '<svg aria-hidden="true"><use href="#i-lock"/></svg><h2 class="h3">هذا الدرس للمشتركين</h2><p>14 درس بجودة 4K. الدرس الأول مجاني.</p>' +
        '<a class="btn btn-primary" href="checkout.html">اشترك · 99 ر.س</a><a class="link" href="dashboard.html?next=' + encodeURIComponent('lesson.html?n=' + N) + '">عندي حساب، أدخل</a>';
      lessonPlayer.appendChild(lo);
    }
    if (!A) {
      set('.lesson-nav', function (nav) {
        var b = document.createElement('div'); b.className = 'buy-strip';
        b.innerHTML = '<p><b>' + (FREE ? 'عجبك الدرس؟' : 'الدورة كاملة') + '</b> 14 درس تخليك تتعامل مع الماك بثقة.</p><a class="btn btn-primary" href="checkout.html">اشترك · 99 ر.س</a>';
        nav.parentNode.insertBefore(b, nav);
      });
      document.querySelectorAll('.outline a[data-n]').forEach(function (a) { if (+a.dataset.n > 1) a.classList.add('is-locked'); });
    }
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
      if (!player.querySelector('.err')) { var e = document.createElement('p'); e.className = 'err'; if (/\/t\//.test(player.dataset.src || '')) { e.innerHTML = 'ما قدرنا نشغّل الدرس. لو انتهت جلستك <a href="dashboard.html?next=' + encodeURIComponent(location.pathname.split('/').pop() + location.search) + '">ادخل من جديد</a>.'; } else e.textContent = 'تعذّر تشغيل الفيديو. حدّث الصفحة وجرّب مرة ثانية.'; player.appendChild(e); }
    };
    var load = function () {
      if (player.dataset.locked) return Promise.resolve();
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
      if (player.dataset.locked) { var lb = player.querySelector('.lock-over .btn'); if (lb) lb.focus(); return; }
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

  var form = document.getElementById('checkout');
  if (form) {
    var Q = new URLSearchParams(location.search), T = Q.get('t') || '';
    var promoEl = form.querySelector('#promo'), promoMsg = document.getElementById('promo-msg');
    var mount = form.querySelector('[data-pay-mount]'), wait = form.querySelector('[data-pay-wait]'), off = form.querySelector('[data-pay-off]');
    var result = document.getElementById('co-result'), title = document.querySelector('[data-co-title]');
    var money = function (n) { return (n % 1 ? n.toFixed(2) : String(n)) + ' ر.س'; };
    var quote = null, gid = null;
    // قرار يوسف 2026-12-12: ما يكتب شي قبل الدفع. البريد وكلمة المرور في شاشة «مبروك» بعد الدفع
    var checkEmail = function (el, hint, strict) {
      var v = el.value.trim().toLowerCase(), dom = v.split('@')[1] || '';
      hint.className = 'hint'; el.removeAttribute('aria-invalid');
      if (FIX[dom]) { hint.innerHTML = 'تقصد <button type="button" class="link" data-fix>' + esc(v.split('@')[0] + '@' + FIX[dom]) + '</button>؟'; hint.className = 'hint bad'; return false; }
      if (!EMAIL_RE.test(v)) { if (strict) { hint.textContent = v ? 'البريد هذا شكله ناقص. تأكد منه.' : 'اكتب بريدك، فيه تدخل لدروسك.'; hint.className = 'hint bad'; el.setAttribute('aria-invalid', 'true'); } else hint.textContent = ''; return false; }
      hint.textContent = ''; return true;
    };
    var tog = form.querySelector('[data-promo-toggle]'), wrap = document.getElementById('promo-wrap');
    tog.addEventListener('click', function () { wrap.hidden = !wrap.hidden; tog.setAttribute('aria-expanded', String(!wrap.hidden)); if (!wrap.hidden) promoEl.focus(); });
    var paintTotal = function () {
      document.querySelectorAll('[data-total]').forEach(function (el) { el.textContent = money(quote.total); });
      var line = document.querySelector('[data-disc-line]');
      if (line) { line.hidden = !quote.promo; if (quote.promo) { line.querySelector('[data-disc-code]').textContent = quote.promo; line.querySelector('[data-disc-amt]').textContent = '− ' + money(Math.round((quote.price - quote.total) * 100) / 100); } }
    };
    var moyQ = null, loadMoy = function () {
      if (moyQ) return moyQ;
      moyQ = new Promise(function (ok) {
        if (window.Moyasar) return ok(true);
        var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://cdn.jsdelivr.net/npm/moyasar-payment-form@2.2.14/dist/moyasar.css'; l.integrity = 'sha384-9wvXpWk56NFGUDhmwy6KbXUiQ9boVo4TsGXZ39ogiSEoLiofX1JUhDHexNWLIbck'; l.crossOrigin = 'anonymous'; document.head.appendChild(l);
        var sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/moyasar-payment-form@2.2.14/dist/moyasar.umd.js'; sc.integrity = 'sha384-/nQqo9e5biTZ64B2iJIm8vup/sFHkAyDlcgLV1xCi+VXRDTVno6Hc5dCGjpdWE6H'; sc.crossOrigin = 'anonymous';
        sc.onload = function () { ok(!!window.Moyasar); }; sc.onerror = function () { moyQ = null; ok(false); }; document.head.appendChild(sc);
      });
      return moyQ;
    };
    var tuneAP = function () {   // زر آبل باي الرسمي: أسود على الفاتح، أبيض على الداكن (دليل أبل)
      var b = mount.querySelector('apple-pay-button'); if (!b) return false;
      b.setAttribute('buttonstyle', root.dataset.theme === 'dark' ? 'white' : 'black'); return true;
    };
    new MutationObserver(tuneAP).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    var showOff = function () { wait.hidden = true; off.hidden = false; mount.hidden = true; };
    var render = function () {
      // ميسّر ما يقبل يترسم مرتين في نفس العنصر (بعد الخصم كانت طرق الدفع تختفي): عنصر جديد كل مرة
      gid = uuid(); var fresh = document.createElement('div'); fresh.setAttribute('data-pay-mount', ''); fresh.className = mount.className;
      mount.removeAttribute('id'); mount.replaceWith(fresh); mount = fresh; mount.id = 'mysr'; mount.hidden = false; off.hidden = true;
      loadMoy().then(function (ok) {
        if (!ok || !window.Moyasar) return showOff();
        wait.hidden = true;
        try {
          Moyasar.init({
            element: '#mysr', language: 'ar', amount: quote.amount, currency: 'SAR', description: 'دورة احترف نظام الماك', given_id: gid,
            publishable_api_key: quote.pk, callback_url: location.origin + location.pathname, metadata: { product: 'MAC' },
            methods: ['applepay', 'creditcard'], supported_networks: ['mada', 'visa', 'mastercard'],
            apple_pay: { country: 'SA', label: 'Yousef Alshamrani', validate_merchant_url: 'https://api.moyasar.com/v1/applepay/initiate' },
            // قبل إنشاء الدفع عند ميسّر (بعد Face ID أو زر البطاقة): نسجّل العملية عندنا بنفس الرقم والمبلغ، بلا أي بيانات من العميل
            on_initiating: async function () {
              try {
                var r = await macPost('/v1/mac/start', { id: gid, promo: quote.promo || '', t: T });
                if (r && r.id === gid && r.amount === quote.amount) { lsSet('mac.pay', { id: gid, at: Date.now() }); return {}; }
                promoMsg.textContent = (r && r.error) || 'تعذّر بدء الدفع الآن، ما خُصم شيء.'; promoMsg.className = 'hint bad';
              } catch (e) { promoMsg.textContent = 'تعذّر الاتصال، ما خُصم شيء. جرّب مرة ثانية.'; promoMsg.className = 'hint bad'; }
              wrap.hidden = false; return false;
            },
            on_completed: async function (p) { if (p && p.status === 'paid') confirmPay(gid, 0); }
          });
        } catch (e) { return showOff(); }
        var t = 0, iv = setInterval(function () { if (tuneAP() || ++t > 40) clearInterval(iv); }, 100);
      });
    };
    var getQuote = function (promo) {
      return macPost('/v1/mac/quote', { promo: promo || '', t: T }).then(function (d) {
        if (d._s !== 200) { showOff(); return null; }
        quote = d; paintTotal(); return d;
      }).catch(function () { showOff(); return null; });
    };
    var applyPromo = function () {
      var c = promoEl.value.trim().toUpperCase();
      getQuote(c).then(function (d) {
        if (!d) return;
        if (c && d.promoBad) { promoMsg.textContent = 'الرمز هذا غير صحيح. تأكد من كتابته.'; promoMsg.className = 'hint bad'; promoEl.setAttribute('aria-invalid', 'true'); }
        else if (d.promo) { promoEl.value = d.promo; promoMsg.textContent = 'تم: خصم ' + d.off + '%، صار السعر ' + money(d.total) + '.'; promoMsg.className = 'hint ok'; promoEl.removeAttribute('aria-invalid'); }
        else { promoMsg.textContent = ''; }
        render();
      });
    };
    form.querySelector('[data-promo-apply]').addEventListener('click', applyPromo);
    promoEl.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); applyPromo(); } });
    form.addEventListener('submit', function (e) { e.preventDefault(); });

    // بعد الدفع
    var show = function (html) { form.hidden = true; document.querySelector('.co-mini').hidden = true; result.innerHTML = html; result.hidden = false; result.focus(); };
    var tick = function () { var t = document.getElementById('t-tick'); return '<span class="tick" aria-hidden="true">' + (t ? t.innerHTML : '') + '</span>'; };
    var confirmPay = function (id, tries) {
      if (!tries) { title.textContent = 'نتأكد من الدفع'; show('<p class="muted">لحظات، نتأكد من وصول المبلغ…</p>'); }
      macPost('/v1/mac/confirm', { id: id }).then(function (d) {
        if (d.status === 'paid') return paid(d);
        if (d.status === 'failed') return failed(d);
        if (d._s >= 400 && d._s !== 404) return problem(d.error);
        if (tries < 8) return setTimeout(function () { confirmPay(id, tries + 1); }, 2500);
        problem('الدفع قيد التأكيد. إذا خُصم المبلغ فدورتك محفوظة، حدّث الصفحة بعد دقيقة.');
      }).catch(function () { if (tries < 8) setTimeout(function () { confirmPay(id, tries + 1); }, 2500); else problem('تعذّر الاتصال. حدّث الصفحة بعد شوي.'); });
    };
    var paid = function (d) {
      title.textContent = 'تم الدفع، مبروك.';
      // الملخص يعرض المبلغ اللي دفعه فعلاً (من الخادم، حتى لو رجعت الصفحة بعد آبل باي أو 3D Secure)، وبلا سطر الاسترجاع
      if (typeof d.total === 'number') { quote = { price: 99, total: d.total, promo: d.promo || null }; paintTotal(); }
      var rf = document.querySelector('[data-refund]'); if (rf) rf.hidden = true;
      if (d.needAccount || d.needPass) {
        var a0 = auth(), em0 = d.email || (a0 && a0.email) || '';
        show(tick() + '<h2 class="h2">الدورة صارت لك.</h2><p class="muted">باقي خطوة: ' + (d.needAccount ? 'اكتب بريدك واختر كلمة مرور، فيهم تدخل لدروسك من أي جهاز.' : 'اختر كلمة المرور اللي تدخل فيها.') + '</p>' +
          '<form id="setpass" class="form" novalidate style="margin-top: var(--s-4)">' +
          '<div class="field"><label for="s-email">بريدك الإلكتروني</label><input class="input" id="s-email" type="email" dir="ltr" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" required aria-describedby="s-ehint" value="' + esc(em0) + '"' + (d.needAccount ? '' : ' readonly') + '><p class="hint" id="s-ehint" aria-live="polite"></p></div>' +
          '<div class="field"><label for="s-pass">كلمة المرور</label><input class="input" id="s-pass" type="password" dir="ltr" autocomplete="new-password" minlength="8" required aria-describedby="s-hint"><p class="hint" id="s-hint">8 أحرف أو أكثر.</p></div>' +
          '<div class="field"><label for="s-pass2">أكّد كلمة المرور</label><input class="input" id="s-pass2" type="password" dir="ltr" autocomplete="new-password" required></div>' +
          '<button class="btn btn-primary btn-block" type="submit">احفظ وابدأ الدرس الأول</button><p class="hint" data-s-msg aria-live="polite"></p></form>');
        var f = document.getElementById('setpass'), msg = f.querySelector('[data-s-msg]'), se = f.querySelector('#s-email'), sh = f.querySelector('#s-ehint');
        if (d.needAccount) {
          se.addEventListener('blur', function () { if (se.value) checkEmail(se, sh, true); });
          se.addEventListener('input', function () { if (se.getAttribute('aria-invalid')) checkEmail(se, sh, false); });
          sh.addEventListener('click', function (e) { if (e.target.matches('[data-fix]')) { se.value = e.target.textContent; checkEmail(se, sh, true); f.querySelector('#s-pass').focus(); } });
          if (!em0) setTimeout(function () { se.focus(); }, 50);
        }
        f.addEventListener('submit', function (e) {
          e.preventDefault();
          if (d.needAccount && !checkEmail(se, sh, true)) { se.focus(); return; }
          var p1 = f.querySelector('#s-pass').value, p2 = f.querySelector('#s-pass2').value;
          if (p1.length < 8) { msg.textContent = 'كلمة المرور لازم تكون 8 أحرف أو أكثر.'; msg.className = 'hint bad'; return; }
          if (p1 !== p2) { msg.textContent = 'كلمتا المرور مو متطابقتين.'; msg.className = 'hint bad'; return; }
          msg.textContent = 'لحظات…'; msg.className = 'hint';
          macPost('/v1/mac/setup', { id: d.id, email: se.value.trim().toLowerCase(), password: p1 }).then(function (r) {
            if (r.ok) { saveAuth(r); lsSet('mac.pay', null); location.href = 'lesson.html?n=1'; return; }
            if (r.login) { lsSet('mac.pay', null); location.href = 'dashboard.html'; return; }
            if (r.field === 'email') { sh.textContent = r.error; sh.className = 'hint bad'; se.setAttribute('aria-invalid', 'true'); msg.textContent = ''; se.focus(); return; }
            msg.textContent = r.error || 'تعذّر الحفظ، جرّب مرة ثانية.'; msg.className = 'hint bad';
          }).catch(function () { msg.textContent = 'تعذّر الاتصال، جرّب مرة ثانية.'; msg.className = 'hint bad'; });
        });
      } else {
        lsSet('mac.pay', null);
        show(tick() + '<h2 class="h2">تم الدفع.</h2><p class="muted">الدورة على حسابك' + (d.email ? ' <bdi dir="ltr">' + esc(d.email) + '</bdi>' : '') + '. ادخل ببريدك وكلمة المرور.</p><a class="btn btn-primary" href="dashboard.html" style="margin-top: var(--s-4)">ادخل لدروسك</a>');
      }
    };
    var failed = function (d) {
      title.textContent = 'ما تمت العملية';
      show('<h2 class="h2">ما اكتمل الدفع</h2><p class="muted">رفض البنك العملية أو أُلغيت، وما خُصم منك شيء.' + (d.message ? '<br>رد البنك: ' + esc(d.message) : '') + '</p><a class="btn btn-primary" href="checkout.html' + (T ? '?t=' + encodeURIComponent(T) : '') + '" style="margin-top: var(--s-4)">حاول مرة ثانية</a>');
    };
    var problem = function (m) {
      title.textContent = 'نتأكد من الدفع';
      show('<p>' + esc(m || 'صار خطأ.') + '</p><div class="row" style="display:flex;gap:var(--s-2);flex-wrap:wrap;margin-top:var(--s-4)"><button class="btn btn-primary" type="button" onclick="location.reload()">حدّث الصفحة</button><a class="btn btn-ghost" href="' + WA + encodeURIComponent('دفعت لدورة الماك وما اكتمل التأكيد') + '" target="_blank" rel="noopener">كلّم يوسف</a></div>');
    };

    var rid = Q.get('id'), last = lsGet('mac.pay');
    if (rid) { try { history.replaceState(null, '', location.pathname + (T ? '?t=' + encodeURIComponent(T) : '')); } catch (e) {} confirmPay(rid, 0); }
    else if (last && last.id && Date.now() - last.at < 3 * 864e5) {
      // دفع سابق ما تأكد (سكّر الصفحة قبل الرجوع): نسأل عنه مرة، ولو ما اكتمل نعرض النموذج عادي
      macPost('/v1/mac/confirm', { id: last.id }).then(function (d) { if (d.status === 'paid') paid(d); else { lsSet('mac.pay', null); getQuote('').then(function (q) { if (q) render(); }); } })
        .catch(function () { getQuote('').then(function (q) { if (q) render(); }); });
    } else getQuote('').then(function (q) { if (q) render(); });
  }

  /* ---- دخول الطلاب ---- */
  var loginForm = document.getElementById('login');
  var authIn = document.querySelector('[data-auth-in]'), authOut = document.querySelector('[data-auth-out]');
  if (authIn && authOut) {
    var paintAuth = function () {
      var a = auth();
      authIn.hidden = !a; authOut.hidden = !!a;
      var se = document.querySelector('[data-acct-email]'); if (se && a && a.email) se.textContent = a.email;
      if (a) { var nx = new URLSearchParams(location.search).get('next'); if (nx && /^lesson\.html\?n=\d{1,2}$/.test(nx)) location.replace(nx); }
    };
    paintAuth();
    loginForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = loginForm.querySelector('[data-login-msg]'), em = loginForm.querySelector('#l-email').value.trim(), pw = loginForm.querySelector('#l-pass').value;
      if (!em || !pw) { msg.textContent = 'اكتب بريدك وكلمة المرور.'; msg.className = 'hint bad'; return; }
      msg.textContent = 'لحظات…'; msg.className = 'hint';
      macPost('/v1/mac/login', { email: em, password: pw }).then(function (r) {
        if (r.ok) { saveAuth(r); paintAuth(); window.scrollTo(0, 0); return; }
        msg.innerHTML = esc(r.error || 'تعذّر الدخول.') + (r.expired ? ' <a class="link" href="checkout.html">جدّد الاشتراك</a>' : ''); msg.className = 'hint bad';
      }).catch(function () { msg.textContent = 'تعذّر الاتصال، جرّب مرة ثانية.'; msg.className = 'hint bad'; });
    });
    var lo = document.querySelector('[data-logout]');
    if (lo) lo.addEventListener('click', function () { lsSet('mac.auth', null); paintAuth(); window.scrollTo(0, 0); });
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
    } else {   // طالب جديد ما خلّص شي: نبدأ من الدرس الأول بدل أرقام النموذج
      var h1 = document.querySelector('.dash-head h1'); if (h1) h1.innerHTML = 'نبدأ من <span class="mark">الدرس الأول</span>.';
      var k0 = document.querySelector('.dash-head .kicker'); if (k0) k0.textContent = 'أهلاً بك';
      var L1 = LESSONS[0]; resume.src = 'assets/img/real/lesson-01-960.jpg';
      document.querySelectorAll('a[href="lesson.html?n=6"]').forEach(function (a) { a.href = 'lesson.html?n=1'; });
      var c1 = resume.closest('a'); if (c1) c1.setAttribute('aria-label', 'ابدأ الدرس: ' + L1.t);
      var t1 = document.getElementById('cont-title'); if (t1) t1.textContent = L1.t;
      var kq = document.querySelector('.continue .body .kicker'); if (kq) kq.textContent = 'القسم 1 · ' + SECTIONS[0];
      var s0 = document.querySelectorAll('.stats .stat b'); if (s0.length === 3) { s0[0].textContent = 0; s0[1].textContent = LESSONS.length; s0[2].textContent = Math.round(LESSONS.reduce(function (a, x) { return a + x.d; }, 0) / 60); }
      var m0 = document.querySelector('.my-course p'); if (m0) m0.textContent = '0 من ' + LESSONS.length + ' · الدرس الجاي: ' + L1.t;
      var p0 = document.querySelector('.continue .progress'); if (p0) { p0.setAttribute('aria-valuenow', 0); p0.setAttribute('aria-valuetext', '0 من ' + LESSONS.length + ' درس'); p0.querySelector('i').style.width = '0%'; var q0 = p0.nextElementSibling; if (q0) q0.textContent = 'ما بدأت للحين. أول درس 5 دقايق.'; }
      var cb = document.querySelector('.continue .btn-primary'); if (cb) cb.firstChild.textContent = 'ابدأ الدرس الأول ';
      document.querySelectorAll('.sec-status li').forEach(function (li, i) { li.className = i === 0 ? 'now' : ''; var sm = li.querySelector('small'); if (i === 0 && sm) sm.textContent = 'ابدأ هنا'; if (li.querySelector('.ic') && !li.querySelector('.ic').classList.contains('num')) { var ic = li.querySelector('.ic'); ic.className = 'ic num'; ic.textContent = i + 1; if (sm && i) { var secL = LESSONS.filter(function (x) { return x.s === i + 1; }); sm.className = 'num'; sm.textContent = Math.floor(secL.reduce(function (a, x) { return a + x.d; }, 0) / 60) + ':' + String(secL.reduce(function (a, x) { return a + x.d; }, 0) % 60).padStart(2, '0'); } } });
    }
  }
})();
