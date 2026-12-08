(function () {
  var root = document.documentElement;
  var body = document.body;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Theme */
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

  /* Menu overlay */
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
      a.addEventListener('click', function () { if (menu.classList.contains('open')) { menu.classList.remove('open'); body.classList.remove('menu-open'); menuBtn.setAttribute('aria-expanded', 'false'); if (menuLabel) menuLabel.textContent = 'Menu'; } });
    });
  }

  /* Reveal on scroll */
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && items.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }

  /* Stacked project cards: the card underneath shrinks and dims as the next one covers it */
  var stackItems = Array.prototype.slice.call(document.querySelectorAll('.stack-item'));
  if (stackItems.length > 1 && !reduce) {
    var wide = window.matchMedia('(min-width: 901px)');
    var ticking = false;
    function update() {
      ticking = false;
      stackItems.forEach(function (item, i) {
        var media = item.querySelector('.stack-media');
        if (!media) return;
        if (!wide.matches || i === stackItems.length - 1) {
          media.style.transform = ''; media.style.filter = '';
          item.querySelectorAll('.stack-info, .note, .hatch').forEach(function (el) { el.style.opacity = ''; });
          return;
        }
        var next = stackItems[i + 1].getBoundingClientRect().top;
        var stickTop = parseFloat(getComputedStyle(item).top) || 0;
        var h = item.getBoundingClientRect().height;
        var p = Math.min(1, Math.max(0, 1 - (next - stickTop) / h));
        media.style.transform = 'scale(' + (1 - p * 0.05).toFixed(4) + ')';
        media.style.filter = 'brightness(' + (1 - p * 0.28).toFixed(3) + ')';
        var fade = Math.max(0, 1 - p * 3).toFixed(3);
        item.querySelectorAll('.stack-info, .note, .hatch').forEach(function (el) { el.style.opacity = fade; });
      });
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  /* Contact form (Formspree) */
  var form = document.getElementById('contact-form');
  if (form) {
    var status = document.getElementById('form-status');
    var sendBtn = form.querySelector('.btn-send');
    var email = 'elliss.vitoria@gmail.com';
    function say(html) { status.innerHTML = html; status.hidden = false; }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (form.action.indexOf('YOUR_FORM_ID') !== -1) {
        say('The form isn\u2019t connected yet. Please email me directly at <a href="mailto:' + email + '">' + email + '</a>.');
        return;
      }
      sendBtn.disabled = true; sendBtn.textContent = 'Sending\u2026';
      fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
        .then(function (r) {
          if (!r.ok) throw new Error('bad status');
          form.reset();
          say('Thanks! Your message is on its way. I\u2019ll get back to you soon.');
        })
        .catch(function () {
          say('Something went wrong. Please email me at <a href="mailto:' + email + '">' + email + '</a>.');
        })
        .finally(function () { sendBtn.disabled = false; sendBtn.textContent = 'Send message'; });
    });
  }
})();
