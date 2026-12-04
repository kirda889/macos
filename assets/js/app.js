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

  /* ---- lesson player (demo: no real video yet) ---- */
  var player = document.querySelector('.player');
  if (player) {
    var dur = Number(player.dataset.duration) || 411;
    var t = Number(player.dataset.start) || 123;
    var fill = player.querySelector('.fill'), knob = player.querySelector('.knob');
    var cur = player.querySelector('[data-cur]'), scrub = player.querySelector('.scrub');
    var playBtns = player.querySelectorAll('[data-play]');
    var timer = null;
    var fmt = function (s) { s = Math.round(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
    var render = function () {
      var p = (t / dur) * 100;
      fill.style.width = p + '%'; knob.style.left = p + '%'; cur.textContent = fmt(t);
      scrub.setAttribute('aria-valuenow', Math.round(t)); scrub.setAttribute('aria-valuetext', fmt(t) + ' من ' + fmt(dur));
    };
    var setPlaying = function (on) {
      player.classList.toggle('playing', on);
      playBtns.forEach(function (b) { b.setAttribute('aria-label', on ? 'إيقاف مؤقت' : 'تشغيل'); });
      clearInterval(timer);
      if (on) timer = setInterval(function () { t = Math.min(dur, t + 1); render(); if (t >= dur) setPlaying(false); }, 1000);
    };
    playBtns.forEach(function (b) { b.addEventListener('click', function () { setPlaying(!player.classList.contains('playing')); }); });
    var seek = function (clientX) { var r = scrub.getBoundingClientRect(); t = Math.max(0, Math.min(1, (clientX - r.left) / r.width)) * dur; render(); };
    scrub.addEventListener('pointerdown', function (e) { scrub.setPointerCapture(e.pointerId); seek(e.clientX); });
    scrub.addEventListener('pointermove', function (e) { if (scrub.hasPointerCapture(e.pointerId)) seek(e.clientX); });
    scrub.addEventListener('keydown', function (e) {
      var k = { ArrowLeft: -5, ArrowRight: 5, Home: -dur, End: dur }[e.key]; // tape direction stays LTR
      if (k !== undefined) { e.preventDefault(); t = Math.max(0, Math.min(dur, t + k)); render(); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === ' ' && !/INPUT|TEXTAREA|BUTTON|A|SUMMARY/.test(document.activeElement.tagName)) { e.preventDefault(); setPlaying(!player.classList.contains('playing')); }
    });
    render();
  }

  /* ---- checkout (design only: never sends anything) ---- */
  var form = document.getElementById('checkout');
  if (form) {
    var cardFields = document.getElementById('card-fields');
    var payLabel = form.querySelector('[data-pay-label]');
    var sync = function () {
      var m = form.querySelector('input[name="method"]:checked').value;
      cardFields.hidden = m === 'applepay';
      payLabel.textContent = m === 'applepay' ? 'ادفع بـ Apple Pay' : 'ادفع 190 ر.س';
    };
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
})();
