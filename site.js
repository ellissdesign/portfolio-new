(function () {
  var root = document.documentElement;
  var body = document.body;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var wide = window.matchMedia('(min-width: 901px)');
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  /* ── Theme ── */
  var themeBtn = document.querySelector('.theme-toggle');
  function applyTheme(theme) {
    if (theme === 'dark') root.setAttribute('data-theme', 'dark');
    else root.removeAttribute('data-theme');
    if (themeBtn) themeBtn.setAttribute('aria-pressed', String(theme === 'dark'));
  }
  var saved = null;
  try { saved = localStorage.getItem('theme'); } catch (e) {}
  applyTheme(saved || 'light');
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try { localStorage.setItem('theme', next); } catch (e) {}
    });
  }

  /* ── Menu overlay ── */
  var menuBtn = document.querySelector('.menu-btn');
  var menu = document.getElementById('menu');
  var menuLabel = document.querySelector('.menu-btn-label');
  function setMenu(open) {
    if (!menu || !menuBtn) return;
    menu.classList.toggle('open', open);
    body.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    if (menuLabel) menuLabel.textContent = open ? 'Close' : 'Menu';
    menu.setAttribute('aria-hidden', String(!open));
    if (open) { var first = menu.querySelector('a'); if (first) setTimeout(function () { first.focus(); }, 350); }
    else menuBtn.focus({ preventScroll: true });
  }
  if (menuBtn && menu) {
    menuBtn.addEventListener('click', function () { setMenu(!menu.classList.contains('open')); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.classList.contains('open')) setMenu(false); });
    menu.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        if (menu.classList.contains('open')) {
          menu.classList.remove('open'); body.classList.remove('menu-open');
          menuBtn.setAttribute('aria-expanded', 'false'); if (menuLabel) menuLabel.textContent = 'Menu';
        }
      });
    });
  }

  /* ── Reveal on scroll (content and handwritten notes) ── */
  var items = document.querySelectorAll('.reveal, .anno');
  if ('IntersectionObserver' in window && items.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -10% 0px' });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }

  /* ── Hero letters: spring away from the cursor ── */
  var letters = Array.prototype.slice.call(document.querySelectorAll('.hero-name .l'));
  var mouse = { x: -9999, y: -9999, nx: 0, ny: 0 };
  var lstate = letters.map(function () { return { dx: 0, dy: 0, rot: 0 }; });
  var heroEl = document.querySelector('.hero');
  var photo = document.querySelector('.hero-photo');
  var photoImg = photo && photo.querySelector('img');

  function animateLetters() {
    var moving = false;
    for (var i = 0; i < letters.length; i++) {
      var r = letters[i].getBoundingClientRect();
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var vx = cx - mouse.x, vy = cy - mouse.y;
      var d = Math.sqrt(vx * vx + vy * vy);
      var radius = 260;
      var tx = 0, ty = 0, tr = 0;
      if (d < radius && d > 0) {
        var f = Math.pow(1 - d / radius, 1.5);
        tx = (vx / d) * f * 46; ty = (vy / d) * f * 46 - f * 10; tr = (vx / d) * f * 12;
      }
      var s = lstate[i];
      s.dx += (tx - s.dx) * 0.14; s.dy += (ty - s.dy) * 0.14; s.rot += (tr - s.rot) * 0.14;
      if (Math.abs(s.dx) > 0.05 || Math.abs(s.dy) > 0.05 || Math.abs(tx - s.dx) > 0.05) moving = true;
      letters[i].style.setProperty('--dx', s.dx.toFixed(2) + 'px');
      letters[i].style.setProperty('--dy', s.dy.toFixed(2) + 'px');
      letters[i].style.setProperty('--rot', s.rot.toFixed(2) + 'deg');
    }
    return moving;
  }
  var letterLoop = false;
  function startLetters() {
    if (letterLoop) return;
    letterLoop = true;
    (function step() { var m = animateLetters(); if (m || mouse.x > -9000) requestAnimationFrame(step); else letterLoop = false; })();
  }

  if (finePointer && !reduce) {
    window.addEventListener('mousemove', function (e) {
      mouse.x = e.clientX; mouse.y = e.clientY;
      mouse.nx = (e.clientX / window.innerWidth - 0.5) * 2;
      mouse.ny = (e.clientY / window.innerHeight - 0.5) * 2;
      if (letters.length && wide.matches) startLetters();
      if (photo && wide.matches) {
        photo.style.setProperty('--px', (mouse.nx * -10).toFixed(1) + 'px');
        photo.style.setProperty('--py', (mouse.ny * -8).toFixed(1) + 'px');
        photo.style.setProperty('--pr', (mouse.nx * 1.2).toFixed(2) + 'deg');
        if (photoImg) { photoImg.style.setProperty('--ix', (mouse.nx * 12).toFixed(1) + 'px'); photoImg.style.setProperty('--iy', (mouse.ny * 10).toFixed(1) + 'px'); }
      }
    }, { passive: true });
    document.addEventListener('mouseleave', function () { mouse.x = mouse.y = -9999; });
  }

  /* ── Scroll-driven motion ── */
  var tonedSections = Array.prototype.slice.call(document.querySelectorAll('main [data-tone]'));
  var heroLines = Array.prototype.slice.call(document.querySelectorAll('.hero-name .line'));
  var workSpans = Array.prototype.slice.call(document.querySelectorAll('.work-title span'));
  var shapes = Array.prototype.slice.call(document.querySelectorAll('.shape'));
  var stackItems = Array.prototype.slice.call(document.querySelectorAll('.stack-item'));
  var currentTone = '';
  var ticking = false;

  function setTone() {
    if (!tonedSections.length) return;
    var y = window.innerHeight * 0.45, found = tonedSections[0];
    for (var i = 0; i < tonedSections.length; i++) {
      var r = tonedSections[i].getBoundingClientRect();
      if (r.top <= y && r.bottom > y) { found = tonedSections[i]; break; }
    }
    var tone = found.getAttribute('data-tone');
    if (tone && tone !== currentTone) { currentTone = tone; body.setAttribute('data-tone', tone); }
  }

  function update() {
    ticking = false;
    var sy = window.scrollY, vh = window.innerHeight;
    setTone();
    if (reduce) return;

    if (heroLines.length && wide.matches) {
      var hp = clamp(sy / vh, 0, 1.2);
      heroLines[0].style.setProperty('--sx', (-hp * 9).toFixed(2) + 'vw');
      if (heroLines[1]) heroLines[1].style.setProperty('--sx', (hp * 7).toFixed(2) + 'vw');
    }
    if (workSpans.length) {
      var wr = workSpans[0].getBoundingClientRect();
      var wp = clamp((vh - wr.top) / (vh + wr.height), 0, 1) - 0.5;
      workSpans[0].style.setProperty('--sx', (wp * 14).toFixed(2) + 'vw');
      if (workSpans[1]) workSpans[1].style.setProperty('--sx', (wp * -14).toFixed(2) + 'vw');
    }
    shapes.forEach(function (s) {
      var sp = parseFloat(s.getAttribute('data-speed') || '0.1'), rs = parseFloat(s.getAttribute('data-rot') || '0.05');
      s.style.translate = '0 ' + (-sy * sp).toFixed(1) + 'px';
      s.style.rotate = (sy * rs).toFixed(1) + 'deg';
    });

    if (stackItems.length > 1 && wide.matches) {
      stackItems.forEach(function (item, i) {
        var card = item.querySelector('.stack-card');
        if (!card) return;
        var rect = item.getBoundingClientRect();
        var enter = clamp((vh - rect.top) / (vh * 0.7), 0, 1);
        card.style.setProperty('--er', ((1 - enter) * (i % 2 ? 3.5 : -3.5)).toFixed(2) + 'deg');
        var infoEls = item.querySelectorAll('.stack-info, .anno');
        if (i === stackItems.length - 1) { card.style.transform = ''; card.style.filter = ''; infoEls.forEach(function (el) { el.style.opacity = ''; }); return; }
        var next = stackItems[i + 1].getBoundingClientRect().top;
        var stickTop = parseFloat(getComputedStyle(item).top) || 0;
        var p = clamp(1 - (next - stickTop) / rect.height, 0, 1);
        card.style.transform = 'scale(' + (1 - p * 0.05).toFixed(4) + ')';
        card.style.filter = 'brightness(' + (1 - p * 0.28).toFixed(3) + ')';
        var fade = Math.max(0, 1 - p * 3).toFixed(3);
        infoEls.forEach(function (el) { el.style.opacity = fade; });
      });
    }
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();

  /* ── Project card hover: image slides against the cursor ── */
  if (finePointer && !reduce) {
    document.querySelectorAll('.stack-media').forEach(function (m) {
      m.addEventListener('mousemove', function (e) {
        var r = m.getBoundingClientRect();
        m.style.setProperty('--mx', (((e.clientX - r.left) / r.width - 0.5) * 2).toFixed(3));
        m.style.setProperty('--my', (((e.clientY - r.top) / r.height - 0.5) * 2).toFixed(3));
      });
    });

    /* Magnetic buttons */
    document.querySelectorAll('.btn-touch, .btn-send, .menu-btn-dot, .cta-link, .badge').forEach(function (el) {
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - (r.left + r.width / 2)) * 0.25, y = (e.clientY - (r.top + r.height / 2)) * 0.3;
        el.style.translate = x.toFixed(1) + 'px ' + y.toFixed(1) + 'px';
      });
      el.addEventListener('mouseleave', function () { el.style.translate = ''; });
    });

    /* Marker-pen cursor trail */
    var canvas = document.createElement('canvas');
    canvas.id = 'trail'; canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas);
    var ctx = canvas.getContext('2d');
    var pts = [];
    function sizeCanvas() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr; canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    sizeCanvas(); window.addEventListener('resize', sizeCanvas);
    window.addEventListener('mousemove', function (e) { pts.push({ x: e.clientX, y: e.clientY, t: performance.now() }); if (pts.length > 60) pts.shift(); }, { passive: true });
    (function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      var now = performance.now();
      pts = pts.filter(function (p) { return now - p.t < 520; });
      if (pts.length > 2) {
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (var i = 1; i < pts.length; i++) {
          var age = (now - pts[i].t) / 520;
          ctx.strokeStyle = 'rgba(255,61,139,' + (0.75 * (1 - age)).toFixed(3) + ')';
          ctx.lineWidth = 7 * (1 - age) + 1;
          ctx.beginPath(); ctx.moveTo(pts[i - 1].x, pts[i - 1].y); ctx.lineTo(pts[i].x, pts[i].y); ctx.stroke();
        }
      }
      requestAnimationFrame(draw);
    })();
  }

  /* ── Contact form (Formspree) ── */
  var form = document.getElementById('contact-form');
  if (form) {
    var status = document.getElementById('form-status');
    var sendBtn = form.querySelector('.btn-send');
    var email = 'elliss.vitoria@gmail.com';
    var say = function (html) { status.innerHTML = html; status.hidden = false; };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (form.action.indexOf('YOUR_FORM_ID') !== -1) {
        say('The form isn\u2019t connected yet. Please email me directly at <a href="mailto:' + email + '">' + email + '</a>.');
        return;
      }
      sendBtn.disabled = true; sendBtn.textContent = 'Sending\u2026';
      fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
        .then(function (r) { if (!r.ok) throw new Error('bad status'); form.reset(); say('Thanks! Your message is on its way. I\u2019ll get back to you soon.'); })
        .catch(function () { say('Something went wrong. Please email me at <a href="mailto:' + email + '">' + email + '</a>.'); })
        .finally(function () { sendBtn.disabled = false; sendBtn.textContent = 'Send message'; });
    });
  }
})();
