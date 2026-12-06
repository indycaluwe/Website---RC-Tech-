// RC-Tech — small vanilla JS (no jQuery)
(function () {
  // Mobile navigation
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // ---- Analytics events (GA4 via gtag + dataLayer for GTM) ----
  // Only sent once the visitor accepted cookies: gtag/GTM load after consent.
  window.dataLayer = window.dataLayer || [];
  function track(name, params) {
    params = params || {};
    params.page_path = location.pathname;
    try { if (typeof window.gtag === 'function') window.gtag('event', name, params); } catch (e) {}
    var o = { event: 'rc_' + name }; for (var k in params) o[k] = params[k];
    window.dataLayer.push(o);
  }
  function placeOf(el) {
    if (el.closest('.site-header')) return 'header';
    if (el.closest('.mobile-cta')) return 'mobile_bar';
    if (el.closest('.hero')) return 'hero';
    if (el.closest('.cta-band')) return 'cta_band';
    if (el.closest('.site-footer')) return 'footer';
    if (el.closest('.email-box, .contact-list')) return 'contact_page';
    if (el.closest('.featured')) return 'best_example';
    return 'content';
  }
  // Leads: phone and e-mail clicks
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="tel:"], a[href^="mailto:"]');
    if (!a) return;
    var method = a.getAttribute('href').indexOf('tel:') === 0 ? 'phone' : 'email';
    track('generate_lead', { method: method, location: placeOf(a), link_text: (a.textContent || '').trim().slice(0, 60) });
  });
  // Internal CTA and machine/service link clicks
  document.addEventListener('click', function (e) {
    var a = e.target.closest('.btn, .card-link, .machine-pills a, .machine-list a, .related a, .example-link, .nav-drop-menu a');
    if (!a || /^(tel|mailto):/.test(a.getAttribute('href') || '')) return;
    track('cta_click', { link_url: a.getAttribute('href'), link_text: (a.textContent || '').trim().slice(0, 60), location: placeOf(a) });
  });
  // Fold-outs: FAQ, steps, benefits
  document.querySelectorAll('details').forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (!d.open) return;
      var s = d.querySelector('summary');
      var kind = d.closest('.faq') ? 'faq' : d.closest('.roadmap') ? 'step' : d.classList.contains('benefit') ? 'benefit' : 'details';
      track('expand_content', { content_type: kind, label: s ? s.textContent.trim().slice(0, 80) : '' });
    });
  });
  // Scroll depth 25/50/75/100
  var marks = [25, 50, 75, 100], sent = {};
  window.addEventListener('scroll', function () {
    var h = document.documentElement.scrollHeight - innerHeight; if (h <= 0) return;
    var pct = Math.round(scrollY / h * 100);
    marks.forEach(function (m) { if (pct >= m && !sent[m]) { sent[m] = 1; track('scroll_depth', { percent: m }); } });
  }, { passive: true });

  // Diensten dropdown (click/tap + Escape)
  document.querySelectorAll('.nav-drop').forEach(function (d) {
    var b = d.querySelector('.nav-drop-btn');
    b.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = d.classList.toggle('open');
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) track('menu_open', { menu: 'diensten' });
    });
    document.addEventListener('click', function (e) { if (!d.contains(e.target)) { d.classList.remove('open'); b.setAttribute('aria-expanded', 'false'); } });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { d.classList.remove('open'); b.setAttribute('aria-expanded', 'false'); } });
  });

  // Lightbox for project galleries
  var links = Array.prototype.slice.call(document.querySelectorAll('[data-lightbox]'));
  if (links.length && window.HTMLDialogElement) {
    var dlg = document.createElement('dialog');
    dlg.className = 'lightbox';
    dlg.setAttribute('aria-label', 'Foto vergroot');
    dlg.innerHTML = '<figure><img alt=""><p></p></figure>' +
      '<button class="lb-btn lb-prev" type="button" aria-label="Vorige foto">‹</button>' +
      '<button class="lb-btn lb-next" type="button" aria-label="Volgende foto">›</button>' +
      '<button class="lb-close" type="button" aria-label="Sluiten">×</button>';
    document.body.appendChild(dlg);
    var img = dlg.querySelector('img'), cap = dlg.querySelector('p'), idx = 0, set = links;
    function show(i) {
      idx = (i + set.length) % set.length;
      var a = set[idx], t = a.querySelector('img');
      img.src = a.getAttribute('href');
      var c = a.hasAttribute('data-caption') ? a.getAttribute('data-caption') : (t ? t.alt : '');
      img.alt = c;
      cap.textContent = c;
      cap.hidden = !c;
    }
    links.forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var g = a.getAttribute('data-lightbox');
        set = links.filter(function (l) { return l.getAttribute('data-lightbox') === g; });
        show(set.indexOf(a));
        dlg.showModal();
        track('view_project_photos', { gallery: g, label: (a.getAttribute('data-caption') || '').slice(0, 80) });
      });
    });
    dlg.querySelector('.lb-prev').addEventListener('click', function () { show(idx - 1); });
    dlg.querySelector('.lb-next').addEventListener('click', function () { show(idx + 1); });
    dlg.querySelector('.lb-close').addEventListener('click', function () { dlg.close(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    document.addEventListener('keydown', function (e) {
      if (!dlg.open) return;
      if (e.key === 'ArrowLeft') show(idx - 1);
      if (e.key === 'ArrowRight') show(idx + 1);
    });
  }

  // YouTube: load the player only after a click (privacy + speed)
  document.querySelectorAll('.yt[data-id]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + btn.getAttribute('data-id') + '?autoplay=1&rel=0';
      f.title = btn.getAttribute('aria-label') || 'Video';
      f.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture';
      f.allowFullscreen = true;
      btn.innerHTML = '';
      btn.appendChild(f);
    });
  });

  // Google Maps: load only after a click
  document.querySelectorAll('[data-map]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var f = document.createElement('iframe');
      f.className = 'map';
      f.title = 'Locatie RC-Tech op de kaart';
      f.loading = 'lazy';
      f.src = btn.getAttribute('data-map');
      btn.parentNode.replaceChild(f, btn.closest('.map-placeholder') ? btn.closest('.map-placeholder') : btn);
    });
  });

  // Quote form: opens the visitor's e-mail program with everything filled in
  var form = document.getElementById('offerte-form');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      var d = new FormData(form);
      var lines = [
        'Offerteaanvraag via rc-techkotterwerk.be',
        '',
        'Naam: ' + d.get('naam'),
        'Bedrijf: ' + (d.get('bedrijf') || '-'),
        'Telefoon: ' + d.get('telefoon'),
        'E-mail: ' + d.get('email'),
        'Locatie van de machine: ' + d.get('locatie'),
        'Type machine: ' + d.get('machine'),
        'Merk / model: ' + (d.get('merk') || '-'),
        'Aantal draaipunten: ' + (d.get('aantal') || '-'),
        'Diameter (indien gekend): ' + (d.get('diameter') || '-'),
        'Gewenste timing: ' + d.get('timing'),
        '',
        'Omschrijving:',
        d.get('omschrijving'),
        '',
        '(Foto\'s van de versleten draaipunten als bijlage toevoegen helpt voor een snelle inschatting.)'
      ];
      var subject = 'Offerteaanvraag mobiel kotteren - ' + d.get('machine') + ' - ' + d.get('locatie');
      window.location.href = 'mailto:RC-tech@skynet.be?subject=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent(lines.join('\n'));
      var ok = document.getElementById('form-ok');
      if (ok) ok.hidden = false;
    });
  }

  // Project filters
  var chips = document.querySelectorAll('.chip[data-filter]');
  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      var f = chip.getAttribute('data-filter');
      track('project_filter', { filter: f });
      chips.forEach(function (c) { var on = c === chip; c.classList.toggle('is-active', on); c.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      document.querySelectorAll('.pcard').forEach(function (card) {
        var cats = (card.getAttribute('data-cat') || '').split(' ');
        card.hidden = !(f === 'all' || cats.indexOf(f) !== -1);
      });
    });
  });

  // Project videos open in a player dialog
  var vbtns = document.querySelectorAll('[data-video]');
  if (vbtns.length && window.HTMLDialogElement) {
    var vd = document.createElement('dialog');
    vd.className = 'video-dialog';
    vd.setAttribute('aria-label', 'Video');
    vd.innerHTML = '<video controls playsinline></video><button class="lb-close" type="button" aria-label="Sluiten">×</button>';
    document.body.appendChild(vd);
    var vel = vd.querySelector('video');
    function closeV() { vel.pause(); vd.close(); }
    vd.querySelector('.lb-close').addEventListener('click', closeV);
    vd.addEventListener('click', function (e) { if (e.target === vd) closeV(); });
    vd.addEventListener('close', function () { vel.pause(); });
    vbtns.forEach(function (b) {
      b.addEventListener('click', function () {
        vel.src = b.getAttribute('data-video');
        vd.showModal();
        track('video_start', { video_title: b.getAttribute('aria-label') || '', video_url: b.getAttribute('data-video') });
        var p = vel.play(); if (p && p.catch) p.catch(function () {});
      });
    });
  }

  // Hero video: make autoplay work on as many phones as possible
  var hv = document.querySelector('.hero--video video');
  if (hv) {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    hv.muted = true; hv.defaultMuted = true; hv.setAttribute('muted', ''); hv.playsInline = true;
    var tryPlay = function () { if (reduce) return; var p = hv.play(); if (p && p.catch) p.catch(function () {}); };
    if (reduce) { hv.removeAttribute('autoplay'); hv.pause(); } else { tryPlay(); }
    // some phones (power saving) only allow playback after the first touch or scroll
    ['touchstart', 'scroll', 'click'].forEach(function (ev) {
      window.addEventListener(ev, function once() { if (hv.paused) tryPlay(); window.removeEventListener(ev, once); }, { passive: true });
    });
    document.addEventListener('visibilitychange', function () { if (!document.hidden && hv.paused) tryPlay(); });
  }

  // Homepage: hide the mobile call bar while the hero is visible
  var heroHome = document.querySelector('.hero--home');
  if (heroHome) {
    var updateCta = function () {
      // show the bar once most of the hero has scrolled out of view
      document.body.classList.toggle('cta-hidden', heroHome.getBoundingClientRect().bottom > 120);
    };
    updateCta();
    window.addEventListener('scroll', updateCta, { passive: true });
    window.addEventListener('resize', updateCta);
  }

  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();

// Unieke stuks: change piece every 7 seconds (pauses on hover or when hidden)
(function () {
  document.querySelectorAll('.uslider').forEach(function (box) {
    var slides = box.querySelectorAll('.uslide'), dots = box.querySelectorAll('.udots button');
    if (slides.length < 2) return;
    var i = 0, paused = false, ms = +box.dataset.interval || 7000;
    function show(n) {
      slides[i].classList.remove('is-active'); slides[i].setAttribute('aria-hidden', 'true'); if (dots[i]) dots[i].classList.remove('is-active');
      i = (n + slides.length) % slides.length;
      slides[i].classList.add('is-active'); slides[i].setAttribute('aria-hidden', 'false'); if (dots[i]) dots[i].classList.add('is-active');
    }
    dots.forEach(function (d, n) { d.addEventListener('click', function () { show(n); }); });
    box.addEventListener('mouseenter', function () { paused = true; });
    box.addEventListener('mouseleave', function () { paused = false; });
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setInterval(function () { if (!paused && !document.hidden) show(i + 1); }, ms);
  });
})();
