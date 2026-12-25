/* Nastaran homepage: language, theme, motion. */
(function () {
  'use strict';
  var html = document.documentElement;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  var fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- URL state (so a link opens the same option) ---------- */
  function syncURL() {
    var q = new URLSearchParams(location.search);
    q.set('theme', html.getAttribute('data-theme'));
    q.set('lang', html.lang);
    history.replaceState(null, '', location.pathname + '?' + q.toString() + location.hash);
  }

  /* ---------- LANGUAGE ---------- */
  var nodes = $$('[data-i18n]');
  nodes.forEach(function (el) { el._en = el.innerHTML; });
  var titles = { en: document.title, ar: 'نسترن نصيري · مدرّبة شخصية في دبي وأونلاين', fa: 'نسترن نصیری · مربی شخصی در دبی و آنلاین' };

  function setLang(l, silent) {
    var dict = (window.NN_I18N || {})[l];
    if (l !== 'en' && !dict) l = 'en';
    html.lang = l;
    html.dir = l === 'en' ? 'ltr' : 'rtl';
    nodes.forEach(function (el) {
      var k = el.getAttribute('data-i18n');
      el.innerHTML = (l === 'en' || !dict[k]) ? el._en : dict[k];
    });
    document.title = titles[l];
    $$('.lang button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.lang === l)); });
    store.set('nn-lang', l);
    if (!silent) { syncURL(); refreshMotion(); }
  }
  $$('.lang button').forEach(function (b) {
    b.addEventListener('click', function () { if (b.dataset.lang !== html.lang) setLang(b.dataset.lang); });
  });

  /* ---------- THEME ---------- */
  function setTheme(t, silent) {
    html.setAttribute('data-theme', t);
    $$('[data-theme-btn]').forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.themeBtn === t)); });
    store.set('nn-theme', t);
    if (!silent) syncURL();
  }
  $$('[data-theme-btn]').forEach(function (b) {
    b.addEventListener('click', function () {
      var t = b.dataset.themeBtn;
      if (t === html.getAttribute('data-theme')) return;
      if (window.gsap && motionOn) {
        gsap.fromTo('.hero-card', { scale: .985 }, { scale: 1, duration: .8, ease: 'power3.out', clearProps: 'transform' });
      }
      setTheme(t);
    });
  });
  /* keyboard: arrow keys move between theme options */
  $('.swatches').addEventListener('keydown', function (e) {
    if (['ArrowLeft', 'ArrowRight'].indexOf(e.key) < 0) return;
    var bs = $$('[data-theme-btn]'), i = bs.indexOf(document.activeElement);
    if (i < 0) return;
    var step = (e.key === 'ArrowRight') === (html.dir === 'ltr') ? 1 : -1;
    var n = bs[(i + step + bs.length) % bs.length]; n.focus(); n.click(); e.preventDefault();
  });

  /* ---------- SCROLLER BUTTONS ---------- */
  var scroller = $('.scroller');
  $$('.sbtn').forEach(function (b) {
    b.addEventListener('click', function () {
      var card = $('.prog', scroller), w = card ? card.getBoundingClientRect().width + 18 : 300;
      var dir = +b.dataset.dir * (html.dir === 'rtl' ? -1 : 1);
      scroller.scrollBy({ left: dir * w, behavior: motionOn ? 'smooth' : 'auto' });
    });
  });

  /* ---------- NAV hide on scroll down ---------- */
  var nav = $('.nav'), lastY = 0;
  window.addEventListener('scroll', function () {
    var y = window.scrollY;
    nav.classList.toggle('hide', y > 500 && y > lastY + 4);
    if (y < lastY - 4 || y < 500) nav.classList.remove('hide');
    lastY = y;
  }, { passive: true });

  /* ---------- HERO MEDIA (transparent loop) ---------- */
  var heroImg = $('#heroMedia'), heroVid = null;
  var isSafari = /^((?!chrome|android|crios|fxios|edg).)*safari/i.test(navigator.userAgent);
  function heroMotion(on) {
    if (on) {
      if (isSafari) { heroImg.src = 'assets/hero_loop.webp'; return; }   // Safari: no WebM alpha -> animated WebP
      if (!heroVid) {
        heroVid = document.createElement('video');
        heroVid.className = 'hero-media'; heroVid.muted = true; heroVid.loop = true; heroVid.playsInline = true;
        heroVid.setAttribute('playsinline', ''); heroVid.setAttribute('aria-hidden', 'true');
        heroVid.poster = 'assets/hero_poster.webp';
        heroVid.src = 'assets/hero_loop.webm';
        heroVid.addEventListener('playing', function () { heroImg.style.display = 'none'; }, { once: true });
        heroImg.parentNode.appendChild(heroVid);
      }
      heroVid.style.display = '';
      var p = heroVid.play(); if (p && p.catch) p.catch(function () {});
    } else {
      if (heroVid) { heroVid.pause(); heroVid.style.display = 'none'; }
      heroImg.style.display = ''; heroImg.src = 'assets/hero_poster.webp';
    }
  }

  /* ---------- CARD VIDEOS play only when on screen ---------- */
  var vids = $$('video.inview');
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var v = e.target;
      if (e.isIntersecting && motionOn) { if (v.preload === 'none') { v.preload = 'auto'; v.load(); } var p = v.play(); if (p && p.catch) p.catch(function () {}); }
      else v.pause();
    });
  }, { rootMargin: '120px' }) : null;
  if (io) vids.forEach(function (v) { io.observe(v); });

  /* ---------- MOTION ---------- */
  var motionOn = false, ctx = null, mm = null, lenis = null, rafFn = null, cleanups = [];

  function startMotion() {
    if (!window.gsap || !window.ScrollTrigger) return false;
    gsap.registerPlugin(ScrollTrigger);
    html.classList.add('motion'); html.classList.remove('no-motion');

    if (window.Lenis) {
      lenis = new Lenis({ duration: 1.15, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      rafFn = function (t) { lenis.raf(t * 1000); };
      gsap.ticker.add(rafFn); gsap.ticker.lagSmoothing(0);
      $$('a[href^="#"]').forEach(function (a) {
        var h = function (e) { var id = a.getAttribute('href'); if (id.length < 2) return; var t = $(id); if (!t) return; e.preventDefault(); lenis.scrollTo(t, { offset: -80 }); };
        a.addEventListener('click', h); cleanups.push(function () { a.removeEventListener('click', h); });
      });
    }

    ctx = gsap.context(function () {
      mm = gsap.matchMedia();
      mm.add({ all: '(min-width: 0px)', desktop: '(min-width: 721px)' }, function (c) {
        var d = c.conditions.desktop;
        /* hero intro */
        var tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
        tl.from('.hero-word span', { yPercent: 40, opacity: 0, duration: 1.4, ease: 'expo.out' })
          .from('.hero-figure', { y: 60, opacity: 0, duration: 1.2 }, 0.2)
          .to('.hero-copy .rv', { opacity: 1, y: 0, duration: .9, stagger: .09 }, 0.35)
          .from('.co', { opacity: 0, scale: .6, duration: .7, stagger: .12, ease: 'back.out(2)' }, 0.9)
          .from('.community, .chips li', { opacity: 0, y: 16, duration: .7, stagger: .06 }, 1);

        /* hero scroll parallax */
        gsap.to('.hero-word', { yPercent: d ? 35 : 20, scale: 1.08, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
        gsap.to('.hero-figure', { y: d ? -60 : -30, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
        gsap.to('.hero-copy', { y: d ? 90 : 40, opacity: .2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

        /* generic reveals (everything outside the hero) */
        ScrollTrigger.batch($$('main .rv').filter(function (el) { return !el.closest('.hero-copy'); }), {
          start: 'top 88%', once: true,
          onEnter: function (b) { gsap.to(b, { opacity: 1, y: 0, duration: .9, ease: 'power3.out', stagger: .08, overwrite: true }); }
        });

        /* marquee reacts to scroll speed */
        var track = $('.track');
        ScrollTrigger.create({
          trigger: '.marquee', start: 'top bottom', end: 'bottom top',
          onUpdate: function (s) { gsap.to(track, { skewX: gsap.utils.clamp(-8, 8, s.getVelocity() / -300), duration: .4, overwrite: true }); }
        });

        /* how-it-works line draws itself */
        if (d) gsap.fromTo('.steps-line path', { strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: '.steps', start: 'top 80%', end: 'bottom 60%', scrub: true } });
        gsap.from('.num', { scale: 0, rotate: -90, duration: .8, stagger: .15, ease: 'back.out(2)', scrollTrigger: { trigger: '.steps', start: 'top 80%' } });

        /* ways: cards rise with slight stagger + inner image parallax */
        $$('.way img, .way video, .post-img img').forEach(function (m) {
          gsap.fromTo(m, { yPercent: -6, scale: 1.12 }, { yPercent: 6, scale: 1.12, ease: 'none', scrollTrigger: { trigger: m.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } });
        });

        /* portal chart */
        var ch = gsap.timeline({ scrollTrigger: { trigger: '.phone', start: 'top 75%' } });
        ch.fromTo('.chart .stroke', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut' })
          .from('.chart .area', { opacity: 0, duration: 1 }, .5)
          .from('.chart .pt', { scale: 0, transformOrigin: '50% 50%', duration: .5, ease: 'back.out(3)' }, 1.4)
          .from('.ph-tiles div, .ph-photos', { y: 20, opacity: 0, stagger: .1, duration: .6 }, .3);
        gsap.fromTo('.phone', { rotate: d ? -4 : 0, y: 40 }, { rotate: d ? 3 : 0, y: -40, ease: 'none', scrollTrigger: { trigger: '.portal', start: 'top bottom', end: 'bottom top', scrub: true } });

        /* products float in */
        gsap.from('.p-art span', { scale: .6, rotate: -20, opacity: 0, duration: 1, stagger: .08, ease: 'back.out(1.6)', scrollTrigger: { trigger: '.products', start: 'top 80%' } });

        /* membership band */
        gsap.fromTo('.band', { backgroundPosition: '0% 50%' }, { backgroundPosition: '100% 50%', ease: 'none', scrollTrigger: { trigger: '.band', start: 'top bottom', end: 'bottom top', scrub: true } });
      });
    });

    /* pointer effects (desktop only) */
    if (fine) {
      var hero = $('.hero-card');
      var qw = gsap.quickTo('.hero-word span', 'x', { duration: 1.2, ease: 'power3' });
      var qf = gsap.quickTo('.hero-figure', 'x', { duration: 1.2, ease: 'power3' });
      var qc = gsap.quickTo('.callouts', 'x', { duration: 1.2, ease: 'power3' });
      var mv = function (e) { var r = hero.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5; qw(x * -40); qf(x * 22); qc(x * 34); };
      hero.addEventListener('pointermove', mv); cleanups.push(function () { hero.removeEventListener('pointermove', mv); });

      $$('.magnetic').forEach(function (b) {
        var qx = gsap.quickTo(b, 'x', { duration: .5, ease: 'power3' }), qy = gsap.quickTo(b, 'y', { duration: .5, ease: 'power3' });
        var m = function (e) { var r = b.getBoundingClientRect(); qx((e.clientX - r.left - r.width / 2) * .25); qy((e.clientY - r.top - r.height / 2) * .35); };
        var l = function () { qx(0); qy(0); };
        b.addEventListener('pointermove', m); b.addEventListener('pointerleave', l);
        cleanups.push(function () { b.removeEventListener('pointermove', m); b.removeEventListener('pointerleave', l); gsap.set(b, { clearProps: 'transform' }); });
      });

      $$('.tilt').forEach(function (c) {
        var m = function (e) { var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
          gsap.to(c, { rotateY: x * 7, rotateX: y * -7, transformPerspective: 900, duration: .6, ease: 'power3.out' }); };
        var l = function () { gsap.to(c, { rotateY: 0, rotateX: 0, duration: .8, ease: 'power3.out' }); };
        c.addEventListener('pointermove', m); c.addEventListener('pointerleave', l);
        cleanups.push(function () { c.removeEventListener('pointermove', m); c.removeEventListener('pointerleave', l); gsap.set(c, { clearProps: 'transform' }); });
      });
    }
    return true;
  }

  function stopMotion() {
    cleanups.forEach(function (f) { f(); }); cleanups = [];
    if (mm) { mm.revert(); mm = null; }
    if (ctx) { ctx.revert(); ctx = null; }
    if (lenis) { gsap.ticker.remove(rafFn); lenis.destroy(); lenis = null; }
    html.classList.remove('motion'); html.classList.add('no-motion');
    if (window.gsap) gsap.set('.rv, .hero-word span, .hero-figure, .callouts, .tilt, .magnetic', { clearProps: 'all' });
  }

  function refreshMotion() { if (motionOn && window.ScrollTrigger) setTimeout(function () { ScrollTrigger.refresh(); }, 60); }

  var mBtn = $('.mtoggle');
  function setMotion(on) {
    if (on && !startMotion()) on = false;
    if (!on) stopMotion();
    motionOn = on;
    mBtn.setAttribute('aria-pressed', String(on));
    heroMotion(on);
    vids.forEach(function (v) { if (!on) v.pause(); });
    if (on && io) vids.forEach(function (v) { io.unobserve(v); io.observe(v); });
  }
  mBtn.addEventListener('click', function () {
    var on = !motionOn; store.set('nn-motion', on ? '1' : '0');
    if (!on) { setMotion(false); }
    else { setMotion(true); }
  });

  /* ---------- INIT ---------- */
  setLang(html.lang, true);
  setTheme(html.getAttribute('data-theme'), true);
  var pref = store.get('nn-motion');
  setMotion(pref === null ? !reduce : pref === '1');
  window.addEventListener('load', refreshMotion);
})();
