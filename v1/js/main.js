/* ==========================================================================
   NASTARAN NASIRI — site interactions (vanilla JS + GSAP + Lenis)
   ========================================================================== */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const fine = matchMedia("(pointer: fine)").matches;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGSAP = typeof window.gsap !== "undefined";
  if (hasGSAP) gsap.registerPlugin(ScrollTrigger);
  else document.documentElement.classList.add("no-gsap");

  /* ---------------- language (EN / FA, RTL) ---------------- */
  const I18N = window.NN_I18N || { fa: {} };
  const defaults = new Map();
  $$("[data-i18n]").forEach(el => defaults.set(el, el.innerHTML));
  $$("[data-i18n-ph]").forEach(el => defaults.set(el, el.getAttribute("placeholder")));
  function setLang(lang) {
    const fa = lang === "fa";
    document.documentElement.lang = fa ? "fa" : "en";
    document.documentElement.dir = fa ? "rtl" : "ltr";
    $$("[data-i18n]").forEach(el => {
      const k = el.dataset.i18n;
      el.innerHTML = fa && I18N.fa[k] ? I18N.fa[k] : defaults.get(el);
    });
    $$("[data-i18n-ph]").forEach(el => {
      const k = el.dataset.i18nPh;
      el.setAttribute("placeholder", fa && I18N.fa[k] ? I18N.fa[k] : defaults.get(el));
    });
    $$(".lang button").forEach(b => b.classList.toggle("on", b.dataset.lang === lang));
    localStorage.setItem("nn-lang", lang);
    if (hasGSAP) ScrollTrigger.refresh();
  }
  $$(".lang button").forEach(b => b.addEventListener("click", () => setLang(b.dataset.lang)));
  const savedLang = localStorage.getItem("nn-lang");
  if (savedLang === "fa") setLang("fa");

  /* ---------------- smooth scroll ---------------- */
  let lenis = null;
  if (window.Lenis && !reduce) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    if (hasGSAP) {
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }
  $$('a[href^="#"]').forEach(a => a.addEventListener("click", e => {
    const id = a.getAttribute("href");
    if (id.length < 2) return;
    const t = $(id);
    if (!t) return;
    e.preventDefault();
    document.body.classList.remove("menu-open");
    lenis ? lenis.scrollTo(t, { offset: -60, duration: 1.4 }) : t.scrollIntoView({ behavior: "smooth" });
  }));

  /* ---------------- custom cursor ---------------- */
  const cursor = $(".cursor");
  if (cursor && fine && hasGSAP) {
    document.body.classList.add("has-cursor");
    const dot = $(".dot", cursor), label = $(".dot span", cursor);
    const xTo = gsap.quickTo(cursor, "x", { duration: .45, ease: "power3" });
    const yTo = gsap.quickTo(cursor, "y", { duration: .45, ease: "power3" });
    addEventListener("mousemove", e => { xTo(e.clientX); yTo(e.clientY); });
    document.addEventListener("mouseover", e => {
      const el = e.target.closest("[data-cursor], a, button, .chip span");
      if (!el) return;
      if (el.dataset.cursor) {
        label.textContent = el.dataset.cursor;
        cursor.classList.add("is-label");
        gsap.to(dot, { scale: 1, duration: .5, ease: "power4.out" });
      } else gsap.to(dot, { scale: .42, duration: .4, ease: "power4.out" });
    });
    document.addEventListener("mouseout", e => {
      const el = e.target.closest("[data-cursor], a, button, .chip span");
      if (!el || (e.relatedTarget && el.contains(e.relatedTarget))) return;
      cursor.classList.remove("is-label");
      gsap.to(dot, { scale: .14, duration: .5, ease: "power4.out" });
    });
  }

  /* ---------------- header ---------------- */
  const header = $(".header");
  let lastY = 0;
  const onScroll = y => {
    if (!header) return;
    header.classList.toggle("is-solid", y > innerHeight * .6);
    header.classList.toggle("is-hidden", y > lastY && y > 300 && !document.body.classList.contains("menu-open"));
    lastY = y;
  };
  if (lenis) lenis.on("scroll", ({ scroll }) => onScroll(scroll));
  else addEventListener("scroll", () => onScroll(scrollY), { passive: true });
  $(".burger")?.addEventListener("click", () => document.body.classList.toggle("menu-open"));

  /* ---------------- loader + intro ---------------- */
  function intro() {
    if (!hasGSAP || !$(".hero")) return;
    const tl = gsap.timeline({ defaults: { ease: "power4.out" } });
    tl.to(".hero-title .l > span", { y: 0, duration: 1.2, stagger: .1 })
      .from(".hero-copy > .label, .hero-copy > p, .hero-ctas > *, .hero-proof", { y: 30, opacity: 0, duration: .9, stagger: .08 }, "-=.9")
      .from(".card-photo", { y: 140, opacity: 0, scale: .7, rotate: (i) => [-14, 12, 8][i % 3], duration: 1.3, stagger: .12, ease: "back.out(1.4)" }, "-=1.1")
      .from(".sticker", { scale: 0, opacity: 0, duration: .8, stagger: .08, ease: "back.out(2.5)" }, "-=.6")
      .to(".hero-title .scribble path", { strokeDashoffset: 0, duration: 1.1, ease: "power2.inOut" }, "-=.8")
      .from(".header", { y: -40, opacity: 0, duration: .9 }, 0.2);
  }
  const loader = $(".loader");
  if (loader && hasGSAP && !sessionStorage.getItem("nn-loaded") && !reduce) {
    sessionStorage.setItem("nn-loaded", "1");
    lenis?.stop();
    const count = $(".loader .count"), o = { v: 0 };
    const tl = gsap.timeline({ defaults: { ease: "power4.inOut" } });
    tl.to(".loader .ln.h", { scaleX: 1, duration: .9, stagger: .08 })
      .to(".loader .ln.v", { scaleY: 1, duration: .9, stagger: .08 }, "<.1")
      .to(".loader .word span", { y: 0, duration: .9, stagger: .045, ease: "power4.out" }, "<.2")
      .to(o, { v: 100, duration: 1.5, ease: "power2.inOut", onUpdate: () => count.textContent = Math.round(o.v) }, 0)
      .to(".loader .word span", { y: "-110%", duration: .6, stagger: .03, ease: "power3.in" }, "+=.1")
      .to(".loader .burst", { clipPath: "circle(150% at 50% 50%)", duration: .9, ease: "power3.inOut" }, "-=.3")
      .to(loader, { clipPath: "inset(0 0 100% 0)", duration: .9, ease: "power4.inOut" })
      .add(() => { loader.remove(); lenis?.start(); intro(); }, "-=.5");
  } else {
    loader?.remove();
    intro();
  }

  /* ---------------- hero: gentle scroll drift ---------------- */
  if (hasGSAP && $(".hero .stack")) {
    gsap.to(".hero .stack", { yPercent: -12, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    gsap.to(".hero-copy", { yPercent: 10, opacity: .3, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
  }

  /* ---------------- reveals ---------------- */
  if (hasGSAP) {
    $$(".mask-line > span").forEach(span => {
      if (span.closest(".hero")) return;
      gsap.from(span, { yPercent: 110, duration: 1.2, ease: "power4.out",
        scrollTrigger: { trigger: span.parentElement, start: "top 88%" } });
    });
    $$("[data-reveal]").forEach(el => {
      gsap.from(el, { y: 50, opacity: 0, clipPath: "inset(0 0 100% 0)", duration: 1.2, ease: "power4.out",
        delay: +(el.dataset.delay || 0), scrollTrigger: { trigger: el, start: "top 88%" } });
    });
    $$("[data-parallax]").forEach(el => {
      gsap.fromTo(el, { yPercent: -8 }, { yPercent: 8, ease: "none",
        scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
    });
  }

  /* ---------------- marquees (speed up with scroll velocity) ---------------- */
  $$(".marquee").forEach(m => {
    const track = $(".track", m);
    track.innerHTML += track.innerHTML;
    if (!hasGSAP) return;
    const dir = m.dataset.dir === "right" ? 1 : -1;
    const tween = gsap.fromTo(track, { xPercent: dir < 0 ? 0 : -50 }, { xPercent: dir < 0 ? -50 : 0, repeat: -1, duration: +(m.dataset.speed || 28), ease: "none" });
    if (lenis) lenis.on("scroll", ({ velocity }) => {
      gsap.to(tween, { timeScale: 1 + Math.min(Math.abs(velocity) / 6, 4), duration: .3, overwrite: true });
      gsap.to(tween, { timeScale: 1, duration: 1, delay: .3 });
    });
  });

  /* ---------------- count-ups ---------------- */
  $$("[data-count]").forEach(el => {
    const end = +el.dataset.count, o = { v: 0 };
    const fmt = v => (el.dataset.prefix || "") + Math.round(v).toLocaleString("en-US") + (el.dataset.suffix || "");
    if (!hasGSAP) { el.innerHTML = fmt(end); return; }
    el.innerHTML = fmt(0);
    gsap.to(o, { v: end, duration: 2.2, ease: "power3.out", onUpdate: () => el.innerHTML = fmt(o.v),
      scrollTrigger: { trigger: el, start: "top 88%" } });
  });

  /* ---------------- sticky stacking program cards ---------------- */
  if (hasGSAP && matchMedia("(min-width: 901px)").matches) {
    const cards = $$(".p-card");
    cards.forEach((card, i) => {
      const next = cards[i + 1];
      if (!next) return;
      gsap.to(card, { scale: .93, opacity: .45, ease: "none",
        scrollTrigger: { trigger: next, start: "top bottom", end: "top 20%", scrub: true } });
    });
  }

  /* ---------------- gallery assembles on scroll ---------------- */
  if (hasGSAP) {
    $$(".g-item").forEach((g, i) => {
      gsap.from(g, { scale: .6, x: (i % 2 ? 1 : -1) * (60 + i * 20), y: 120 + (i % 3) * 60, rotate: (i % 2 ? 4 : -4), ease: "none",
        scrollTrigger: { trigger: ".gallery", start: "top 95%", end: "top 25%", scrub: 1 } });
    });
  }

  /* ---------------- pricing toggle + tilt ---------------- */
  const toggle = $(".toggle");
  if (toggle) {
    const pill = $(".pill", toggle), btns = $$("button", toggle);
    const place = b => { pill.style.left = b.offsetLeft + "px"; pill.style.width = b.offsetWidth + "px"; };
    const choose = b => {
      btns.forEach(x => x.classList.toggle("on", x === b)); place(b);
      const plan = b.dataset.plan;
      $$("[data-price]").forEach(el => {
        const p = JSON.parse(el.dataset.price)[plan];
        if (hasGSAP) {
          const o = { v: +el.textContent.replace(/\D/g, "") || 0 };
          gsap.to(o, { v: p, duration: .8, ease: "power3.out", onUpdate: () => el.textContent = Math.round(o.v).toLocaleString("en-US") });
        } else el.textContent = p.toLocaleString("en-US");
      });
      $$("[data-per]").forEach(el => el.textContent = JSON.parse(el.dataset.per)[plan]);
    };
    btns.forEach(b => b.addEventListener("click", () => choose(b)));
    requestAnimationFrame(() => place(btns[0]));
    addEventListener("resize", () => place($("button.on", toggle)));
  }
  if (fine && hasGSAP) $$(".tier").forEach(t => {
    t.addEventListener("mousemove", e => {
      const r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      gsap.to(t, { rotateY: x * 10, rotateX: -y * 10, transformPerspective: 900, duration: .6, ease: "power3.out" });
    });
    t.addEventListener("mouseleave", () => gsap.to(t, { rotateX: 0, rotateY: 0, duration: .8, ease: "power3.out" }));
  });

  /* ---------------- before / after slider ---------------- */
  $$(".ba").forEach(ba => {
    const after = $(".after", ba), handle = $(".handle", ba);
    let drag = false;
    const set = x => {
      const r = ba.getBoundingClientRect();
      const p = Math.min(Math.max((x - r.left) / r.width, 0), 1) * 100;
      after.style.clipPath = `inset(0 0 0 ${p}%)`; handle.style.left = p + "%";
    };
    ba.addEventListener("pointerdown", e => { drag = true; ba.setPointerCapture(e.pointerId); set(e.clientX); });
    ba.addEventListener("pointermove", e => { if (drag || e.pointerType === "mouse" && fine) set(e.clientX); });
    ba.addEventListener("pointerup", () => drag = false);
    if (hasGSAP) {   // teaser sweep when it enters
      const o = { p: 50 };
      ScrollTrigger.create({ trigger: ba, start: "top 70%", once: true, onEnter: () =>
        gsap.timeline().to(o, { p: 20, duration: .9, ease: "power3.inOut", onUpdate: upd })
          .to(o, { p: 80, duration: 1.1, ease: "power3.inOut", onUpdate: upd }).to(o, { p: 50, duration: .8, ease: "power3.inOut", onUpdate: upd }) });
      function upd() { after.style.clipPath = `inset(0 0 0 ${o.p}%)`; handle.style.left = o.p + "%"; }
    }
  });

  /* ---------------- video player ---------------- */
  $$(".player").forEach(p => {
    const v = $("video", p), b = $(".play", p);
    b?.addEventListener("click", () => { v.muted = false; v.controls = true; v.play(); p.classList.add("is-playing"); });
    v?.addEventListener("ended", () => p.classList.remove("is-playing"));
  });

  /* ---------------- testimonials ---------------- */
  const slides = $$(".t-slide");
  if (slides.length) {
    let i = 0;
    const show = n => {
      slides[i].classList.remove("on");
      i = (n + slides.length) % slides.length;
      slides[i].classList.add("on");
      if (hasGSAP) gsap.from(slides[i].children, { y: 30, opacity: 0, duration: .8, stagger: .08, ease: "power4.out" });
    };
    $(".t-prev")?.addEventListener("click", () => show(i - 1));
    $(".t-next")?.addEventListener("click", () => show(i + 1));
    setInterval(() => { if (!document.hidden) show(i + 1); }, 7000);
  }

  /* ---------------- cart pill ---------------- */
  let cart = 0;
  $$(".add").forEach(b => b.addEventListener("click", () => {
    cart++;
    const pill = $(".cart-pill");
    pill.classList.add("show");
    $("b", pill).textContent = cart;
    if (hasGSAP) gsap.fromTo(b, { scale: .7 }, { scale: 1, duration: .6, ease: "elastic.out(1,.4)" });
  }));

  /* ---------------- consultation multi-step form ---------------- */
  const form = $("#consult-form");
  if (form) {
    const steps = $$(".fstep", form), bar = $(".steps-bar i", form), lab = $(".step-label b", form);
    let s = 0;
    const go = n => {
      steps[s].classList.remove("on"); s = n; steps[s].classList.add("on");
      bar.style.width = ((s + 1) / steps.length * 100) + "%";
      if (lab) lab.textContent = s + 1;
    };
    const valid = () => {
      let ok = true;
      $$("[required]", steps[s]).forEach(inp => {
        const f = inp.closest(".field") || inp.closest(".consent") || inp.parentElement;
        const bad = inp.type === "checkbox" ? !inp.checked : inp.type === "email" ? !/^\S+@\S+\.\S+$/.test(inp.value) : !inp.value.trim();
        f.classList.toggle("err", bad); if (bad) ok = false;
      });
      const group = steps[s].dataset.needs;
      if (group && !$(`input[name="${group}"]:checked`, steps[s])) {
        ok = false;
        if (hasGSAP) gsap.fromTo($(".chips", steps[s]), { x: -8 }, { x: 0, duration: .5, ease: "elastic.out(1,.3)" });
      }
      return ok;
    };
    $$("[data-next]", form).forEach(b => b.addEventListener("click", () => valid() && go(s + 1)));
    $$("[data-prev]", form).forEach(b => b.addEventListener("click", () => go(s - 1)));
    form.addEventListener("submit", e => {
      e.preventDefault();
      if (!valid()) return;
      const data = Object.fromEntries(new FormData(form).entries());
      data.goals = new FormData(form).getAll("goal").join(", ");
      data.created = new Date().toISOString();
      // DEMO: stored in this browser. In production, POST to the booking backend / CRM.
      const all = JSON.parse(localStorage.getItem("nn-consults") || "[]");
      all.push(data); localStorage.setItem("nn-consults", JSON.stringify(all));
      const msg = encodeURIComponent(`Hi Nastaran! I just booked a free consultation. Name: ${data.name}. Goal: ${data.goals}.`);
      $(".wa-done", form).href = `https://wa.me/?text=${msg}`;
      go(steps.length - 1);
      bar.style.width = "100%";
      if (hasGSAP) gsap.from(".success .big", { scale: .4, opacity: 0, duration: 1, ease: "elastic.out(1,.5)" });
    });
  }

  /* ---------------- members teaser mini chart ---------------- */
  $$("canvas.mini-chart").forEach(c => {
    const ctx = c.getContext("2d"), dpr = Math.min(devicePixelRatio, 2);
    const W = c.clientWidth, H = c.clientHeight;
    c.width = W * dpr; c.height = H * dpr; ctx.scale(dpr, dpr);
    const data = JSON.parse(c.dataset.values);
    const min = Math.min(...data) - 1, max = Math.max(...data) + 1;
    const pts = data.map((v, i) => [i / (data.length - 1) * (W - 20) + 10, H - 10 - (v - min) / (max - min) * (H - 20)]);
    const draw = p => {
      ctx.clearRect(0, 0, W, H);
      const n = Math.max(2, Math.ceil(p * pts.length));
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "rgba(255,46,136,.35)"); g.addColorStop(1, "rgba(255,46,136,0)");
      ctx.beginPath(); pts.slice(0, n).forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.lineTo(pts[n - 1][0], H); ctx.lineTo(pts[0][0], H); ctx.fillStyle = g; ctx.fill();
      ctx.beginPath(); pts.slice(0, n).forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.strokeStyle = "#ff2e88"; ctx.lineWidth = 3; ctx.lineJoin = "round"; ctx.stroke();
      const [lx, ly] = pts[n - 1]; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(lx, ly, 5, 0, 7); ctx.fill();
    };
    if (hasGSAP) { const o = { p: 0 }; gsap.to(o, { p: 1, duration: 2, ease: "power2.out", onUpdate: () => draw(o.p), scrollTrigger: { trigger: c, start: "top 85%" } }); }
    else draw(1);
  });

  /* ---------------- final CTA curtain lift over footer ---------------- */
  if (hasGSAP && $(".cta-final")) {
    gsap.to(".cta-final", { clipPath: "inset(0 2% 0 2% round 0 0 40px 40px)", ease: "none",
      scrollTrigger: { trigger: ".footer", start: "top bottom", end: "top 30%", scrub: true } });
  }

  $$("[data-year]").forEach(el => el.textContent = new Date().getFullYear());
  addEventListener("load", () => hasGSAP && ScrollTrigger.refresh());
})();
