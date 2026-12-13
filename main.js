/* Lili-Dent — site behaviour. Vanilla JS + GSAP 3 (optional: everything works without it). */
(function () {
  'use strict';

  var html = document.documentElement;
  var DICT = window.LD_I18N || { sr: {}, en: {} };
  var PHONE = '381642005021';
  var gsap = window.gsap;
  var hasGsap = !!gsap;
  var ST = window.ScrollTrigger;
  var Flip = window.Flip;
  if (hasGsap && ST && Flip) gsap.registerPlugin(ST, Flip);
  else if (hasGsap && ST) gsap.registerPlugin(ST);

  var lang = 'sr';
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function tr(k) {
    var v = DICT[lang] && DICT[lang][k];
    if (v == null) v = DICT.sr[k];
    return v == null ? '' : v;
  }
  function fill(s, o) { return String(s).replace(/\{(\w+)\}/g, function (_, k) { return o[k] != null ? o[k] : ''; }); }
  function waURL(msg) { return 'https://wa.me/' + PHONE + '?text=' + encodeURIComponent(msg); }
  function reduced() { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  var listeners = [];
  function onLang(fn) { listeners.push(fn); }

  /* ---------------- language ---------------- */
  function storeLang(l) { try { localStorage.setItem('ld-lang', l); } catch (e) { /* private mode */ } }
  function initialLang() {
    var p = null;
    try { p = new URLSearchParams(location.search).get('lang'); } catch (e) { /* old browser */ }
    if (p === 'en' || p === 'sr') { storeLang(p); return p; }
    try { var s = localStorage.getItem('ld-lang'); if (s === 'en' || s === 'sr') return s; } catch (e) { /* blocked */ }
    return 'sr';
  }
  function waMessage(kind) {
    if (kind === 'book') return tr('js.msg.book');
    var i = kind.indexOf(':');
    return fill(tr('js.msg.' + kind.slice(0, i)), { x: tr(kind.slice(i + 1)) });
  }
  function applyLang(l, first) {
    lang = l;
    html.lang = l === 'en' ? 'en' : 'sr-Latn';
    if (!(first && l === 'sr')) {
      $$('[data-i18n]').forEach(function (el) {
        var v = DICT[l][el.getAttribute('data-i18n')];
        if (v != null && el.innerHTML !== v) el.innerHTML = v;
      });
      [['data-i18n-alt', 'alt'], ['data-i18n-aria', 'aria-label'], ['data-i18n-title', 'title']].forEach(function (pair) {
        $$('[' + pair[0] + ']').forEach(function (el) {
          var v = DICT[l][el.getAttribute(pair[0])];
          if (v != null) el.setAttribute(pair[1], v);
        });
      });
    }
    $$('[data-wa]').forEach(function (a) { a.href = waURL(waMessage(a.getAttribute('data-wa'))); });
    $$('[data-lang]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === l)); });
    listeners.forEach(function (fn) { fn(l); });
  }
  lang = initialLang();
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-lang]');
    if (!b) return;
    var l = b.getAttribute('data-lang');
    if (l === lang) return;
    storeLang(l);
    applyLang(l);
    try {
      var u = new URL(location.href);
      if (u.searchParams.has('lang')) { u.searchParams.set('lang', l); history.replaceState(null, '', u); }
    } catch (err) { /* ignore */ }
  });

  /* ---------------- Belgrade time & live status ---------------- */
  var HOURS = { 0: null, 1: [600, 1080], 2: [600, 1080], 3: [600, 1080], 4: [600, 1080], 5: [600, 1080], 6: [540, 780] };
  function belgrade() {
    var parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Belgrade', weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hour12: false
    }).formatToParts(new Date());
    var g = function (t) { for (var i = 0; i < parts.length; i++) if (parts[i].type === t) return parts[i].value; return ''; };
    var h = +g('hour'); if (h === 24) h = 0;
    return {
      day: { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[g('weekday')],
      min: h * 60 + (+g('minute')), y: +g('year'), m: +g('month'), d: +g('day')
    };
  }
  function hm(min) { var h = Math.floor(min / 60), m = min % 60; return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m; }
  function updateStatus() {
    var n = belgrade(), t = HOURS[n.day], open = false, key, v = {};
    if (t && n.min >= t[0] && n.min < t[1]) { open = true; key = 'open'; v.t = hm(t[1]); }
    else if (t && n.min < t[0]) { key = 'later'; v.t = hm(t[0]); }
    else if (n.day >= 1 && n.day <= 4) { key = 'tomorrow'; v.t = '10:00'; }
    else if (n.day === 5) key = 'sat';
    else key = 'mon';
    var text = fill(tr('js.status.' + key), v), short = fill(tr('js.short.' + key), v);
    $$('[data-status]').forEach(function (p) {
      p.classList.toggle('is-open', open);
      var s = $('[data-status-text]', p); if (s) s.textContent = text;
      var sh = $('[data-status-short]', p); if (sh) { sh.textContent = short; p.classList.add('has-short'); }
    });
    var todayTxt = fill(tr('js.today'), { h: t ? hm(t[0]) + '–' + hm(t[1]) : tr('js.closed') });
    $$('[data-today-hours]').forEach(function (el) { el.textContent = todayTxt; });
    $$('tr[data-days]').forEach(function (row) {
      row.classList.toggle('is-today', row.getAttribute('data-days').split(',').indexOf(String(n.day)) > -1);
    });
  }
  onLang(updateStatus);
  setInterval(updateStatus, 60000);

  /* ---------------- header ---------------- */
  var header = $('[data-header]');
  var ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () { ticking = false; if (header) header.classList.toggle('is-scrolled', window.scrollY > 8); });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------------- mobile menu ---------------- */
  var burger = $('[data-burger]'), mnav = $('[data-mnav]'), lastFocus = null;
  function focusables(root) { return $$('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])', root).filter(function (el) { return el.offsetParent !== null; }); }
  function openMenu() {
    if (!mnav) return;
    lastFocus = document.activeElement;
    mnav.hidden = false;
    html.classList.add('menu-open');
    burger.setAttribute('aria-expanded', 'true');
    requestAnimationFrame(function () { requestAnimationFrame(function () { mnav.classList.add('is-open'); }); });
    var c = $('[data-mnav-close]', mnav); if (c) c.focus();
  }
  function closeMenu() {
    if (!mnav || mnav.hidden) return;
    mnav.classList.remove('is-open');
    html.classList.remove('menu-open');
    burger.setAttribute('aria-expanded', 'false');
    setTimeout(function () { mnav.hidden = true; }, reduced() ? 0 : 260);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  if (burger && mnav) {
    burger.addEventListener('click', openMenu);
    $('[data-mnav-close]', mnav).addEventListener('click', closeMenu);
    mnav.addEventListener('click', function (e) { if (e.target.closest('.mnav-links a')) closeMenu(); });
    document.addEventListener('keydown', function (e) {
      if (mnav.hidden) return;
      if (e.key === 'Escape') { closeMenu(); return; }
      if (e.key === 'Tab') {
        var f = focusables(mnav); if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    window.addEventListener('resize', function () { if (window.innerWidth >= 1180) closeMenu(); });
    onLang(function () {
      burger.setAttribute('aria-label', tr('js.menu.open'));
      var c = $('[data-mnav-close]', mnav); if (c) c.setAttribute('aria-label', tr('js.menu.close'));
    });
  }

  /* ---------------- mobile bottom bar ---------------- */
  var mbar = $('[data-mbar]');
  if (mbar && 'IntersectionObserver' in window) {
    var heroEl = $('[data-hero]') || $('main > section');
    if (heroEl) {
      new IntersectionObserver(function (en) {
        mbar.classList.toggle('is-visible', !en[0].isIntersecting && en[0].boundingClientRect.top < 0);
      }, { threshold: 0 }).observe(heroEl);
    }
  }

  /* ---------------- before / after sliders ---------------- */
  function initBA(fig) {
    var frame = $('.ba-frame', fig), knob = $('.ba-knob', fig);
    if (!frame || !knob) return;
    var pos = 50, sweep = null, drag = null;
    function set(p) {
      pos = Math.max(0, Math.min(100, p));
      frame.style.setProperty('--pos', pos + '%');
      knob.setAttribute('aria-valuenow', String(Math.round(pos)));
    }
    function stopSweep() { if (sweep) { sweep.kill(); sweep = null; } }
    function fromEvent(e) { var r = frame.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * 100; }
    frame.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      stopSweep();
      var onKnob = !!e.target.closest('.ba-knob');
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, active: e.pointerType === 'mouse' || onKnob };
      if (drag.active) {
        frame.setPointerCapture(e.pointerId);
        frame.classList.add('is-dragging');
        if (!onKnob) set(fromEvent(e));
        if (e.pointerType === 'mouse') e.preventDefault();
      }
    });
    frame.addEventListener('pointermove', function (e) {
      if (!drag || drag.id !== e.pointerId) return;
      if (!drag.active) {
        var dx = Math.abs(e.clientX - drag.x), dy = Math.abs(e.clientY - drag.y);
        if (dx > 6 && dx > dy) { drag.active = true; try { frame.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } frame.classList.add('is-dragging'); }
        else if (dy > 8) { drag = null; return; }
        else return;
      }
      set(fromEvent(e));
    });
    function end() { drag = null; frame.classList.remove('is-dragging'); }
    frame.addEventListener('pointerup', end);
    frame.addEventListener('pointercancel', end);
    frame.addEventListener('lostpointercapture', end);
    knob.addEventListener('keydown', function (e) {
      var k = e.key, p = pos;
      if (k === 'ArrowLeft' || k === 'ArrowDown') p -= 5;
      else if (k === 'ArrowRight' || k === 'ArrowUp') p += 5;
      else if (k === 'PageDown') p -= 10;
      else if (k === 'PageUp') p += 10;
      else if (k === 'Home') p = 0;
      else if (k === 'End') p = 100;
      else return;
      e.preventDefault(); stopSweep(); set(p);
    });
    set(50);
    // first-view hint: 50 → 70 → 30 → 50, once
    if (hasGsap && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (en) {
        if (!en[0].isIntersecting) return;
        io.disconnect();
        if (reduced() || drag) return;
        var o = { p: pos };
        sweep = gsap.timeline({ delay: .2, onUpdate: function () { set(o.p); }, onComplete: function () { sweep = null; } })
          .to(o, { p: 70, duration: .45, ease: 'power2.inOut' })
          .to(o, { p: 30, duration: .7, ease: 'power2.inOut' })
          .to(o, { p: 50, duration: .45, ease: 'power2.inOut' });
      }, { threshold: .6 });
      io.observe(frame);
    }
  }
  $$('[data-ba]').forEach(initBA);

  /* ---------------- smile guide (radio group) ---------------- */
  var guide = $('[data-guide]');
  if (guide) {
    var tiles = $$('.guide-tile', guide);
    var wrap = $('[data-guide-wrap]');
    var current = null;
    function select(tile, focus) {
      tiles.forEach(function (t) {
        var on = t === tile;
        t.setAttribute('aria-checked', String(on));
        t.tabIndex = on ? 0 : -1;
      });
      if (focus) tile.focus();
      var need = tile.getAttribute('data-need');
      if (need === current) return;
      current = need;
      var h0 = wrap.offsetHeight;
      var panel = null;
      $$('[data-need-panel]', wrap).forEach(function (p) {
        var on = p.getAttribute('data-need-panel') === need;
        p.hidden = !on; if (on) panel = p;
      });
      /* on phones the result opens below all tiles, out of sight: bring it into view */
      if (panel && !focus) {
        var pr = panel.getBoundingClientRect();
        if (pr.top > window.innerHeight * 0.62) {
          var hd = $('[data-header]'), off = (hd ? hd.offsetHeight : 64) + 16;
          window.scrollTo({ top: pr.top + window.pageYOffset - off, behavior: reduced() ? 'auto' : 'smooth' });
        }
      }
      if (!hasGsap || reduced()) return;
      wrap.style.height = 'auto';
      var h1 = wrap.offsetHeight;
      gsap.fromTo(wrap, { height: h0 }, { height: h1, duration: .35, ease: 'power2.out', overwrite: true, onComplete: function () { wrap.style.height = 'auto'; } });
      var cards = $$('.g-card, .g-thumb, .g-title, .guide-result .btn', panel).slice(0, 6);
      gsap.fromTo(cards, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: .35, ease: 'power2.out', stagger: .05, overwrite: true });
    }
    tiles.forEach(function (tile, i) {
      tile.addEventListener('click', function () { select(tile, false); });
      tile.addEventListener('keydown', function (e) {
        var n = tiles.length, j = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % n;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i - 1 + n) % n;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = n - 1;
        else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); select(tile, false); return; }
        if (j === null) return;
        e.preventDefault(); select(tiles[j], true);
      });
    });
  }

  /* ---------------- reviews row ---------------- */
  $$('[data-reviews]').forEach(function (box) {
    var track = $('[data-rev-track]', box), cards = $$('[data-rev]', box);
    var prev = $('[data-rev-prev]', box), next = $('[data-rev-next]', box), out = $('[data-rev-pos]', box);
    function step() { return cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : track.clientWidth; }
    function update() {
      var s = step(), i = Math.round(track.scrollLeft / s), max = track.scrollWidth - track.clientWidth;
      i = Math.max(0, Math.min(cards.length - 1, i));
      out.textContent = fill(tr('js.rev.pos'), { i: i + 1, n: cards.length });
      prev.disabled = track.scrollLeft <= 4;
      next.disabled = track.scrollLeft >= max - 4;
    }
    var sm = function () { return reduced() ? 'auto' : 'smooth'; };
    prev.addEventListener('click', function () { track.scrollBy({ left: -step(), behavior: sm() }); });
    next.addEventListener('click', function () { track.scrollBy({ left: step(), behavior: sm() }); });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); track.scrollBy({ left: step(), behavior: sm() }); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); track.scrollBy({ left: -step(), behavior: sm() }); }
    });
    var raf = 0;
    track.addEventListener('scroll', function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); }, { passive: true });
    window.addEventListener('resize', update);
    onLang(update);
  });

  /* ---------------- Usluge: category chips ---------------- */
  var catList = $('[data-catnav-list]');
  if (catList && 'IntersectionObserver' in window) {
    var links = $$('[data-catlink]', catList);
    var setActive = function (id) {
      links.forEach(function (a) {
        var on = a.getAttribute('data-catlink') === id;
        a.classList.toggle('is-active', on);
        if (on) {
          a.setAttribute('aria-current', 'true');
          var target = a.parentElement.offsetLeft - 16;
          catList.scrollTo({ left: target, behavior: reduced() ? 'auto' : 'smooth' });
        } else a.removeAttribute('aria-current');
      });
    };
    var io2 = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) setActive(en.target.id); });
    }, { rootMargin: '-40% 0px -55% 0px' });
    $$('[data-cat-section]').forEach(function (s) { io2.observe(s); });
  }

  /* ---------------- Osmesi: filter ---------------- */
  var filters = $('[data-filters]');
  if (filters) {
    var smiles = $$('[data-smile]');
    filters.addEventListener('click', function (e) {
      var b = e.target.closest('[data-filter]'); if (!b) return;
      var f = b.getAttribute('data-filter');
      $$('[data-filter]', filters).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      var state = (hasGsap && Flip && !reduced()) ? Flip.getState(smiles) : null;
      smiles.forEach(function (s) { s.hidden = !(f === 'sve' || s.getAttribute('data-cat') === f); });
      if (state) {
        Flip.from(state, {
          duration: .45, ease: 'power2.inOut', absolute: true, scale: false,
          onEnter: function (els) { return gsap.fromTo(els, { opacity: 0, scale: .97 }, { opacity: 1, scale: 1, duration: .45, ease: 'power2.inOut' }); },
          onLeave: function (els) { return gsap.to(els, { opacity: 0, scale: .97, duration: .3, ease: 'power2.inOut' }); },
          onComplete: function () { if (ST) ST.refresh(); }
        });
      } else if (ST) ST.refresh();
    });
  }

  /* ---------------- lightbox ---------------- */
  var dlg = $('[data-lightbox-dialog]');
  if (dlg && typeof dlg.showModal === 'function') {
    var lbImg = $('.lb-img', dlg), lbCap = $('.lb-cap', dlg);
    var group = [], idx = 0, opener = null;
    var show = function (i) {
      idx = (i + group.length) % group.length;
      var a = group[idx], im = $('img', a);
      lbImg.src = a.getAttribute('href');
      lbImg.alt = im ? im.alt : '';
      lbImg.style.maxWidth = a.getAttribute('data-maxw') ? 'min(92vw, ' + a.getAttribute('data-maxw') + 'px)' : '';
      lbCap.textContent = im ? im.alt : '';
      var multi = group.length > 1;
      $('[data-lb-prev]', dlg).hidden = !multi; $('[data-lb-next]', dlg).hidden = !multi;
    };
    document.addEventListener('click', function (e) {
      var a = e.target.closest('[data-lightbox]'); if (!a) return;
      e.preventDefault();
      opener = a;
      group = $$('[data-lightbox="' + a.getAttribute('data-lightbox') + '"]');
      show(group.indexOf(a));
      dlg.showModal();
      $('[data-lb-close]', dlg).focus();
    });
    $('[data-lb-close]', dlg).addEventListener('click', function () { dlg.close(); });
    $('[data-lb-prev]', dlg).addEventListener('click', function () { show(idx - 1); });
    $('[data-lb-next]', dlg).addEventListener('click', function () { show(idx + 1); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('keydown', function (e) {
      if (group.length < 2) return;
      if (e.key === 'ArrowLeft') show(idx - 1);
      if (e.key === 'ArrowRight') show(idx + 1);
    });
    dlg.addEventListener('close', function () { lbImg.removeAttribute('src'); if (opener) opener.focus(); });
    onLang(function () {
      $('[data-lb-close]', dlg).setAttribute('aria-label', tr('js.lb.close'));
      $('[data-lb-prev]', dlg).setAttribute('aria-label', tr('js.lb.prev'));
      $('[data-lb-next]', dlg).setAttribute('aria-label', tr('js.lb.next'));
    });
  }

  /* ---------------- booking form ---------------- */
  $$('[data-book-form]').forEach(function (form) {
    var svc = form.elements.svc, date = form.elements.date, name = form.elements.name, note = form.elements.note;
    var pills = $('.pills', form), pmPill = $('[data-pm]', form), partNote = $('#bf-part-note', form);
    var radios = $$('input[name="part"]', form);
    var errors = {}; // field -> dict key
    function todayISO() { var n = belgrade(); return n.y + '-' + (n.m < 10 ? '0' : '') + n.m + '-' + (n.d < 10 ? '0' : '') + n.d; }
    date.min = todayISO();
    function parts(v) { var p = v.split('-'); return { y: +p[0], m: +p[1], d: +p[2] }; }
    function weekday(v) { var p = parts(v); return new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay(); }
    function partValue() { for (var i = 0; i < radios.length; i++) if (radios[i].checked) return radios[i].value; return ''; }
    var check = {
      svc: function () { return svc.value ? '' : 'js.err.svc'; },
      date: function () {
        var v = date.value;
        if (!v) return 'js.err.date';
        if (v < todayISO()) return 'js.err.past';
        if (weekday(v) === 0) return 'js.err.sunday';
        return '';
      },
      part: function () { return partValue() ? '' : 'js.err.part'; },
      name: function () { return name.value.trim() ? '' : 'js.err.name'; }
    };
    var els = { svc: svc, date: date, name: name };
    function render(f) {
      var key = errors[f] || '';
      var out = $('#bf-' + f + '-err', form);
      if (out) out.textContent = key ? tr(key) : '';
      if (f === 'part') {
        pills.classList.toggle('is-invalid', !!key);
        if (key) pills.setAttribute('aria-invalid', 'true'); else pills.removeAttribute('aria-invalid');
      } else if (key) els[f].setAttribute('aria-invalid', 'true');
      else els[f].removeAttribute('aria-invalid');
    }
    function validate(f, show) {
      var key = check[f]();
      if (show || errors[f]) { errors[f] = key; render(f); }
      return key;
    }
    function saturdayRule() {
      var sat = date.value && weekday(date.value) === 6;
      pmPill.hidden = sat;
      $('input', pmPill).disabled = sat;
      if (sat) {
        if (!partValue() || partValue() === 'pm') radios[0].checked = true;
        partNote.textContent = tr('js.sat.note'); partNote.hidden = false;
        if (errors.part) validate('part');
      } else { partNote.hidden = true; }
    }
    svc.addEventListener('change', function () { validate('svc'); });
    date.addEventListener('change', function () {
      saturdayRule();
      var key = check.date();
      validate('date', key === 'js.err.sunday' || key === 'js.err.past' || !!errors.date);
    });
    date.addEventListener('input', function () { if (errors.date) validate('date'); });
    radios.forEach(function (r) { r.addEventListener('change', function () { validate('part'); }); });
    name.addEventListener('input', function () { validate('name'); });
    onLang(function () {
      ['svc', 'date', 'part', 'name'].forEach(function (f) { if (errors[f]) render(f); });
      if (!partNote.hidden) partNote.textContent = tr('js.sat.note');
    });
    function niceDate(v) {
      var p = parts(v), wd = tr('js.days').split(',')[weekday(v)];
      if (lang === 'en') return wd + ', ' + p.d + ' ' + tr('js.months').split(',')[p.m - 1];
      return wd + ', ' + p.d + '. ' + p.m + '.';
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var first = null;
      ['svc', 'date', 'part', 'name'].forEach(function (f) {
        if (validate(f, true) && !first) first = f === 'part' ? radios[0] : els[f];
      });
      if (first) { first.focus(); return; }
      var opt = svc.options[svc.selectedIndex];
      var msg = fill(tr('js.msg.form'), {
        svc: tr('cat.' + svc.value) || opt.text,
        date: niceDate(date.value),
        part: tr('js.part.' + partValue()),
        name: name.value.trim()
      });
      if (note.value.trim()) msg += fill(tr('js.msg.note'), { x: note.value.trim() });
      var url = waURL(msg);
      var w = window.open(url, '_blank');
      if (w) { try { w.opener = null; } catch (err) { /* ignore */ } } else { location.href = url; }
    });
  });

  /* ---------------- apply language now (before motion reads the DOM) ---------------- */
  applyLang(lang, true);

  /* ---------------- motion ---------------- */
  function ready() { html.classList.add('anim-ready'); }
  if (!hasGsap) { ready(); return; }

  var isMobile = window.matchMedia('(max-width: 899px)').matches;
  var mm = gsap.matchMedia();
  mm.add({ reduce: '(prefers-reduced-motion: reduce)', ok: '(prefers-reduced-motion: no-preference)' }, function (ctx) {
    if (ctx.conditions.reduce) {
      ready();
      $$('[data-steps]').forEach(function (list) { $$('[data-step]', list).forEach(function (s) { s.classList.add('is-on'); }); });
      return;
    }

    /* home hero: the one big moment */
    var hero = $('[data-hero]');
    if (hero) {
      var toothLine = $('.hm-line--tooth', hero), heartLine = $('.hm-line--heart', hero);
      var frame = $('.hero-frame', hero), photo = $('.hero-frame img', hero);
      var lines = $$('.hero-title .ln > span', hero);
      var rest = [$('.hero-sub', hero), $('.hero-btns', hero), $('.hero-chips', hero)];
      var Lt = toothLine.getTotalLength(), Lh = heartLine.getTotalLength();
      ready();
      gsap.set(toothLine, { strokeDasharray: Lt + 1 });
      gsap.set(heartLine, { strokeDasharray: Lh + 1 });
      var tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } });
      tl.addLabel('tooth', 0)
        .fromTo(toothLine, { strokeDashoffset: Lt + 1 }, { strokeDashoffset: 0, duration: 1.1 }, 'tooth')
        .addLabel('heart', 1.0)
        .fromTo(heartLine, { strokeDashoffset: Lh + 1 }, { strokeDashoffset: 0, duration: .8 }, 'heart')
        .addLabel('text', isMobile ? .75 : 1.3)
        .from(lines, { yPercent: 110, duration: .75, ease: 'power3.out', stagger: .12 }, 'text')
        .from(rest, { opacity: 0, y: 12, duration: .5, ease: 'power2.out', stagger: .08 }, isMobile ? 'text+=.35' : 'text+=.45')
        .addLabel('photo', isMobile ? 1.1 : .55)
        .fromTo(frame, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: .9, ease: 'power3.out' }, 'photo')
        .from(photo, { scale: 1.06, duration: 1.1, ease: 'power3.out' }, 'photo');
    } else {
      ready();
    }

    /* page hero photo reveals */
    $$('[data-reveal-frame]').forEach(function (f) {
      gsap.fromTo(f, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: .9, ease: 'power3.out', delay: .1 });
      var im = $('img', f); if (im) gsap.from(im, { scale: 1.06, duration: 1.1, ease: 'power3.out', delay: .1 });
    });

    if (!ST) return;

    /* small rise for quotes, bento cards and guest blocks (once) */
    var rise = $$('[data-rise]');
    if (rise.length) {
      gsap.set(rise, { opacity: 0, y: 16 });
      ST.batch(rise, {
        start: 'top 90%', once: true,
        onEnter: function (b) { gsap.to(b, { opacity: 1, y: 0, duration: .6, ease: 'power3.out', stagger: .08, overwrite: true }); }
      });
    }

    /* O doktorki: steps line fills with scroll */
    $$('[data-steps]').forEach(function (list) {
      var fillEl = $('[data-steps-fill]', list), steps = $$('[data-step]', list);
      gsap.set(fillEl, { scaleY: 0 });
      ST.create({
        trigger: list, start: 'top 70%', end: 'bottom 55%', scrub: .4,
        animation: gsap.to(fillEl, { scaleY: 1, ease: 'none' }),
        onUpdate: function (self) {
          var lh = list.offsetHeight - 48;
          steps.forEach(function (s) {
            var at = (s.offsetTop) / Math.max(lh, 1);
            s.classList.toggle('is-on', self.progress >= at - .001);
          });
        }
      });
    });
  });

  if (ST) {
    var refresh = function () { ST.refresh(); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
    window.addEventListener('load', refresh);
  }
})();
