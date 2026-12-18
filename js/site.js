(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var header = doc.getElementById('mainNav');
  var toggle = header.querySelector('.menu-toggle');
  var navLinks = Array.prototype.slice.call(header.querySelectorAll('.site-nav ul a'));
  var progress = doc.querySelector('.scroll-progress span');

  /* ---------- Header state + scroll progress ---------- */
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var y = window.scrollY;
      header.classList.toggle('is-scrolled', y > 12);
      var max = root.scrollHeight - window.innerHeight;
      if (progress) progress.style.setProperty('--p', max > 0 ? (y / max).toFixed(4) : 0);
      ticking = false;
    });
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Mobile menu ---------- */
  function setMenu(open) {
    header.classList.toggle('is-open', open);
    doc.body.classList.toggle('nav-locked', open);
    toggle.setAttribute('aria-expanded', String(open));
  }
  toggle.addEventListener('click', function () { setMenu(!header.classList.contains('is-open')); });
  header.querySelectorAll('.site-nav a').forEach(function (a) {
    a.addEventListener('click', function () { setMenu(false); });
  });
  window.matchMedia('(min-width: 1001px)').addEventListener('change', function (mq) {
    if (mq.matches) setMenu(false);
  });

  /* ---------- Command palette (⌘K / Ctrl+K) ---------- */
  var palette = doc.getElementById('palette');
  var pInput = palette.querySelector('input');
  var pItems = Array.prototype.slice.call(palette.querySelectorAll('.palette-list a'));
  var pActive = 0;
  var lastFocus = null;
  var isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  if (!isMac) doc.querySelectorAll('.kbd-mod').forEach(function (el) { el.textContent = 'Ctrl '; });

  function visibleItems() { return pItems.filter(function (a) { return !a.parentNode.hidden; }); }
  function paint() {
    var vis = visibleItems();
    pItems.forEach(function (a) { a.classList.remove('is-active'); });
    if (vis[pActive]) { vis[pActive].classList.add('is-active'); vis[pActive].scrollIntoView({ block: 'nearest' }); }
  }
  function openPalette() {
    lastFocus = doc.activeElement;
    setMenu(false);
    palette.hidden = false;
    pInput.value = '';
    filter();
    pInput.focus();
  }
  function closePalette() {
    palette.hidden = true;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function filter() {
    var q = pInput.value.trim().toLowerCase();
    pItems.forEach(function (a) { a.parentNode.hidden = q && a.textContent.toLowerCase().indexOf(q) === -1; });
    pActive = 0;
    paint();
  }
  pInput.addEventListener('input', filter);
  doc.querySelectorAll('[data-palette-open]').forEach(function (b) { b.addEventListener('click', openPalette); });
  palette.querySelectorAll('[data-palette-close]').forEach(function (b) { b.addEventListener('click', closePalette); });
  pItems.forEach(function (a) { a.addEventListener('click', function () { palette.hidden = true; }); });

  doc.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      palette.hidden ? openPalette() : closePalette();
      return;
    }
    if (!palette.hidden) {
      var vis = visibleItems();
      if (e.key === 'Escape') { closePalette(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); pActive = (pActive + 1) % Math.max(vis.length, 1); paint(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); pActive = (pActive - 1 + vis.length) % Math.max(vis.length, 1); paint(); }
      else if (e.key === 'Enter' && vis[pActive]) { e.preventDefault(); vis[pActive].click(); }
      return;
    }
    if (e.key === 'Escape' && header.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
  });

  /* ---------- Cursor spotlight on panels ---------- */
  if (window.matchMedia('(hover: hover)').matches) {
    doc.addEventListener('pointermove', function (e) {
      var el = e.target.closest && e.target.closest('.spot');
      if (!el) return;
      var r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true });
  }

  /* ---------- ID card: 3D tilt + holographic sheen ---------- */
  var card = doc.getElementById('idCard');
  if (card && !reduceMotion && window.matchMedia('(hover: hover)').matches) {
    var zone = card.closest('.hero-visual');
    zone.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect();
      var px = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      var py = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
      card.classList.add('is-tilting');
      card.style.setProperty('--ry', ((px - .5) * 14).toFixed(2) + 'deg');
      card.style.setProperty('--rx', ((.5 - py) * 10).toFixed(2) + 'deg');
      card.style.setProperty('--sx', ((px - .5) * 60).toFixed(1) + '%');
    });
    zone.addEventListener('pointerleave', function () {
      card.classList.remove('is-tilting');
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
      card.style.setProperty('--sx', '-30%');
    });
  }

  /* ---------- Ticker: duplicate track for a seamless loop ---------- */
  var track = doc.querySelector('.ticker-track');
  if (track) track.innerHTML += track.innerHTML;

  /* ---------- Terminal typing ---------- */
  var term = doc.querySelector('.terminal');
  if (term && !reduceMotion) {
    var steps = Array.prototype.slice.call(term.querySelectorAll('.t-line, .t-out'));
    term.classList.add('is-typing');
    var i = 0;
    var next = function () {
      if (i >= steps.length) { term.classList.remove('is-typing'); return; }
      var el = steps[i++];
      el.classList.add('is-shown');
      var cmd = el.querySelector('.t-cmd');
      if (!cmd) { setTimeout(next, el.classList.contains('t-out') ? 260 : 0); return; }
      var text = cmd.textContent;
      cmd.textContent = '';
      var c = 0;
      (function type() {
        cmd.textContent = text.slice(0, ++c);
        if (c < text.length) setTimeout(type, 45 + Math.random() * 55);
        else setTimeout(next, 320);
      })();
    };
    setTimeout(next, 700);
  }

  if (!('IntersectionObserver' in window)) {
    doc.querySelectorAll('[data-reveal]').forEach(function (el) { el.classList.add('is-in'); });
    return;
  }

  /* ---------- Active section in nav ---------- */
  var byId = {};
  navLinks.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
  var spy = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      navLinks.forEach(function (a) { a.removeAttribute('aria-current'); });
      var link = byId[entry.target.id];
      if (link) link.setAttribute('aria-current', 'true');
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  Object.keys(byId).forEach(function (id) {
    var s = doc.getElementById(id);
    if (s) spy.observe(s);
  });

  /* ---------- Reveal on scroll ---------- */
  var reveal = new IntersectionObserver(function (entries) {
    entries.filter(function (e) { return e.isIntersecting; }).forEach(function (entry, n) {
      entry.target.style.setProperty('--d', Math.min(n, 6) * 0.07 + 's');
      entry.target.classList.add('is-in');
      reveal.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
  doc.querySelectorAll('[data-reveal]').forEach(function (el) { reveal.observe(el); });
})();
