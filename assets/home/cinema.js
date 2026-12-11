/* prototype-cinema — محرّك واحد بـrequestAnimationFrame للأقسام المثبّتة + IntersectionObserver للظهور.
   بلا مكتبات وبلا تنعيم تمرير (التمرير الطبيعي على آيفون أهم). */
(() => {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MOBILE = matchMedia('(max-width: 767px)');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  // قائمة الجوال (نفس سلوك الموقع القديم)
  const menuBtn = $('.menu-btn'); const sheet = $('#menu-sheet');
  if (menuBtn && sheet) {
    const setMenu = (open) => { menuBtn.setAttribute('aria-expanded', String(open)); menuBtn.setAttribute('aria-label', open ? 'إغلاق القائمة' : 'فتح القائمة'); sheet.classList.toggle('open', open); };
    menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
    sheet.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && sheet.classList.contains('open')) { setMenu(false); menuBtn.focus(); } });
  }
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const expoOut = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
  const powerIn = (t) => t * t;
  const inOut = (t) => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  /* ---------- blur-slide: تقسيم العناوين كلمة كلمة (الكلمات العربية ما تنقسم حروفاً) ---------- */
  $$('[data-words]').forEach((el) => {
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const parts = n.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach((p) => {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
            const s = document.createElement('span'); s.className = 'w'; s.style.setProperty('--wi', i++); s.textContent = p; frag.appendChild(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) { n.classList.add('w'); n.style.setProperty('--wi', i++); }
      });
    };
    walk(el);
  });

  /* ---------- تخربط الأرقام 0-9 ثم تستقر (أرقام لاتينية فقط) ---------- */
  const scramble = (el) => {
    const final = el.textContent; const t0 = performance.now(); const dur = 900;
    const tick = (now) => {
      const p = clamp((now - t0) / dur);
      el.textContent = [...final].map((ch, k) => (/\d/.test(ch) && p < 1 && Math.random() > p - k * 0.08 ? String((Math.random() * 10) | 0) : ch)).join('');
      if (p < 1) requestAnimationFrame(tick); else el.textContent = final;
    };
    requestAnimationFrame(tick);
  };

  /* ---------- الظهور مرة وحدة: يبدأ لما أعلى العنصر عند 84% من الشاشة (مثل أبل) ---------- */
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    if (!RM) $$('[data-scramble]', e.target).forEach(scramble);
    io.unobserve(e.target);
  }), { rootMargin: '0px 0px -16% 0px' });
  $$('[data-rise], [data-words]').forEach((el) => io.observe(el));
  // عناوين الهيرو تظهر فوراً
  requestAnimationFrame(() => $$('.hero [data-rise], .hero [data-words]').forEach((el) => el.classList.add('in')));
  const heroImg = $('.hero-img'); const heroReady = () => $('[data-hero]').classList.add('ready');
  if (heroImg.complete) requestAnimationFrame(heroReady); else heroImg.addEventListener('load', heroReady, { once: true });

  /* ---------- الشريط فاتح/داكن + الزر العائم ---------- */
  const lights = $$('[data-light]');
  const floatBtn = $('[data-float]');
  const finalSec = $('[data-final]');

  /* ---------- الوضع النهاري: يتذكّر اختيار الزائر ---------- */
  const themeBtn = $('[data-theme-toggle]');
  const setTheme = (t) => {
    const light = t === 'light';
    if (light) document.documentElement.dataset.theme = 'light'; else delete document.documentElement.dataset.theme;
    $('meta[name=theme-color]').content = light ? '#F5F5F7' : '#0B0B0D';
    themeBtn.setAttribute('aria-pressed', String(light));
    themeBtn.setAttribute('aria-label', light ? 'الوضع الليلي' : 'الوضع النهاري');
    try { localStorage.setItem('ya-theme', light ? 'light' : 'dark'); } catch (e) {}
  };
  themeBtn.setAttribute('aria-pressed', String(document.documentElement.dataset.theme === 'light'));
  if (document.documentElement.dataset.theme === 'light') themeBtn.setAttribute('aria-label', 'الوضع الليلي');
  themeBtn.addEventListener('click', () => setTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'));

  /* ---------- الدرس المجاني: ماك حقيقي مقفول ثم ينفتح (90 صورة من فيديو كلينق 3.0 على كانفس، بتنعيم) ---------- */
  const LIDN = 150;
  const lidCv = $('[data-lid]'); const lidCx = lidCv.getContext('2d');
  const lidDir = MOBILE.matches ? 'm' : 'd';
  if (lidDir === 'm') { lidCv.width = 960; lidCv.height = 540; }
  const lidImgs = new Array(LIDN); let lidLoaded = false;
  let lidCur = 0, lidTarget = 0, lidDrawn = -1, lidRaf = 0;
  const lidSrc = (i) => `assets/home/media/lid-real/${lidDir}/${String(i).padStart(3, '0')}.webp?v=15`;
  const lidDraw = (i) => {
    // أقرب صورة محمّلة للمطلوبة
    for (let d = 0; d < LIDN; d++) {
      for (const k of [i - d, i + d]) {
        const im = lidImgs[k];
        if (im && im.complete && im.naturalWidth) { if (k !== lidDrawn) { lidCx.drawImage(im, 0, 0, lidCv.width, lidCv.height); lidDrawn = k; } return; }
      }
    }
  };
  const lidLoad = () => {
    if (lidLoaded) return; lidLoaded = true;
    // الأولى والأخيرة أول، ثم الباقي بالترتيب
    const order = [0, LIDN - 1, ...Array.from({ length: LIDN - 2 }, (_, k) => k + 1)];
    order.forEach((i) => { const im = new Image(); im.decoding = 'async'; im.src = lidSrc(i); im.onload = () => { if (Math.abs(i - lidCur) < 1.5 || lidDrawn < 0) lidDraw(Math.round(lidCur)); }; lidImgs[i] = im; });
  };
  const lidStep = () => {
    lidRaf = 0;
    lidCur += (lidTarget - lidCur) * .22; // تنعيم: الصورة تلحق التمرير بهدوء
    if (Math.abs(lidTarget - lidCur) < .02) lidCur = lidTarget;
    lidDraw(Math.round(lidCur));
    if (lidCur !== lidTarget) lidRaf = requestAnimationFrame(lidStep);
  };
  const miniFoot = $('[data-mini-foot]');

  /* ---------- النتائج: ست كلوزات تتبدّل مع التمرير (تلاشي + تصغير 1.08 → 1) ---------- */
  const shots = $$('.shot');
  const callouts = $$('.callouts li');

  /* ---------- الحلقة ---------- */
  const pins = {};
  $$('[data-pin]').forEach((el) => { pins[el.dataset.pin] = el; });
  const hero = $('[data-hero]'); const heroVid = null;
  const panels = $$('.panel'); const dots = $$('.curtain-dots li');
  // فيديو «تطبّق»: يتحمّل قبل الستارة، يشتغل مرة لما تنكشف لوحته ويثبت على آخر إطار
  const doVid = $('[data-do]'); let doSrc = false, doPlayed = false;
  const bar = $('.progress');
  let vh = innerHeight;
  const prog = (el) => { const r = el.getBoundingClientRect(); return clamp(-r.top / (r.height - vh)); };

  let ticking = false;
  const frame = () => {
    ticking = false;
    const y = scrollY; const docH = document.documentElement.scrollHeight - vh;
    bar.style.setProperty('--sp', (docH > 0 ? y / docH : 0).toFixed(4));

    // الشريط والزر: فاتح فوق الأقسام الفاتحة
    const probe = 30; const onLight = lights.some((s) => { const r = s.getBoundingClientRect(); return r.top <= probe && r.bottom > probe; });
    document.body.classList.toggle('on-light', onLight);
    const fr = finalSec.getBoundingClientRect();
    // الزر العائم يختفي فوق الأقسام المثبّتة اللي فيها نص أو زر تحت (الدرس والنتائج)
    const busy = ['mini', 'spin'].some((n) => { const r = pins[n].getBoundingClientRect(); return r.top <= 0 && r.bottom >= vh; });
    floatBtn.classList.toggle('show', y > vh * .9 && fr.top > vh * .7 && !busy);
    const fp = vh - 44; floatBtn.classList.toggle('on-light', lights.some((s) => { const r = s.getBoundingClientRect(); return r.top <= fp && r.bottom > fp; }));

    if (!lidLoaded && pins.mini.getBoundingClientRect().top < vh * 2.5) lidLoad();
    if (doVid && !doSrc && !RM && pins.curtain.getBoundingClientRect().top < vh * 1.5) { doSrc = true; doVid.src = `assets/home/media/do-${MOBILE.matches ? 960 : 1280}.mp4?v=2`; doVid.preload = 'auto'; doVid.load(); }
    if (RM) return;

    // 1 الهيرو: تعتيم power1.in حتى 0.75، والفيديو ينزاح
    const hp = clamp(y / vh);
    hero.style.setProperty('--hd', (powerIn(hp) * .75).toFixed(3));
    hero.style.setProperty('--hv', (hp * 10).toFixed(2) + '%');
    // الحلقة تتوقف لما الهيرو يتغطى بالكامل (توفير بطارية الجوال)
    if (heroVid) { if (y > vh * 1.05) { if (!heroVid.paused) heroVid.pause(); } else if (heroVid.paused && heroVid.readyState > 1) heroVid.play().catch(() => {}); }

    // 3 الدرس المجاني: الغطاء ينفتح في أول 80% من التثبيت، والزر بعده
    const mp = prog(pins.mini);
    lidTarget = inOut(clamp(mp / .8)) * (LIDN - 1);
    if (!lidRaf) lidRaf = requestAnimationFrame(lidStep);
    miniFoot.classList.toggle('in', mp > .78);

    // 4 الستارة: 3 طبقات، كل وحدة تنكشف من تحت لفوق (inOut)
    const cp = prog(pins.curtain); const steps = panels.length - 1; const seg = cp * 1.15 * steps; // آخر 13% وقفة
    panels.forEach((p, i) => {
      if (i === 0) { p.style.setProperty('--c', (-inOut(clamp(seg))).toFixed(4)); return; }
      const local = inOut(clamp(seg - (i - 1)));
      p.style.setProperty('--c', (1 - local).toFixed(4));
    });
    dots.forEach((d, i) => d.style.setProperty('--dp', i === 0 ? 1 : inOut(clamp(seg - (i - 1))).toFixed(3)));
    if (doVid && doSrc) {
      if (!doPlayed && seg > .55 && seg < 1.6) { doPlayed = true; doVid.currentTime = 0; doVid.play().catch(() => { doPlayed = false; }); }
      else if (doPlayed && seg < .2) { doPlayed = false; doVid.pause(); doVid.currentTime = 0; }
    }

    // 5 الضباب (قبل التثبيت، على 0.8 شاشة بـexpo.out) ثم الدوران مع التثبيت
    const sr = pins.spin.getBoundingClientRect();
    const fe = 1 - expoOut(clamp((vh - sr.top) / (vh * .8)));
    pins.spin.style.setProperty('--fe', fe.toFixed(4));
    const sp = prog(pins.spin);
    shots.forEach((im, i) => {
      const at = +callouts[i].dataset.at;
      const o = i === 0 ? 1 : inOut(clamp((sp - at) / .07));
      im.style.setProperty('--so', o.toFixed(3));
      im.style.setProperty('--ss', (1.08 - .08 * clamp((sp - at + (i === 0 ? .17 : 0)) / .2)).toFixed(4));
    });
    const reached = callouts.filter((li) => sp >= +li.dataset.at);
    callouts.forEach((li) => li.classList.toggle('in', li === reached[reached.length - 1]));

  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { vh = innerHeight; onScroll(); });
  frame();

  if (RM) { callouts.forEach((li) => li.classList.add('in')); miniFoot.classList.add('in'); lidCur = lidTarget = LIDN - 1; lidLoad(); lidImgs[LIDN - 1].addEventListener('load', () => lidDraw(LIDN - 1)); }
  /* ---- فيديو HLS (سفاري/آيفون أصلي، وغيرها hls.js light) — 2026-12-11 ---- */
  let hlsLib = null;
  const loadHls = () => hlsLib || (hlsLib = new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'assets/js/vendor/hls.light-1.7.5.min.js'; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc); }));
  const attach = (v) => {
    if (v.dataset.ready) return Promise.resolve(); v.dataset.ready = '1';
    const src = v.dataset.hls;
    if (v.canPlayType('application/vnd.apple.mpegurl')) { v.src = src; return Promise.resolve(); }
    return loadHls().then(() => { if (!window.Hls || !Hls.isSupported()) { v.src = src; return; } const h = new Hls({ capLevelToPlayerSize: true }); h.loadSource(src); h.attachMedia(v); });
  };
  const journeyVid = $('.journey-media video');
  if (journeyVid) new IntersectionObserver((es, o) => { if (es.some((e) => e.isIntersecting)) { attach(journeyVid); o.disconnect(); } }, { rootMargin: '600px 0px' }).observe(journeyVid);
  const player = $('[data-player]'); const freeBtn = $('[data-free]');
  if (player && freeBtn) {
    const pv = $('video', player);
    freeBtn.addEventListener('click', () => { if (player.showModal) player.showModal(); else player.setAttribute('open', ''); attach(pv).then(() => pv.play().catch(() => {})); });
    const close = () => { pv.pause(); if (player.close) player.close(); else player.removeAttribute('open'); };
    $('[data-player-close]', player).addEventListener('click', close);
    player.addEventListener('click', (e) => { if (e.target === player) close(); });
    player.addEventListener('close', () => pv.pause());
  }
})();
