/* ==========================================================================
   NASTARAN NASIRI — V2 (monochrome) · site interactions
   Vanilla JS + GSAP/ScrollTrigger + Lenis (all optional: the page stays fully
   readable and usable if the CDN scripts fail to load).
   ========================================================================== */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const fine = matchMedia("(pointer: fine)").matches;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGSAP = typeof window.gsap !== "undefined" && typeof window.ScrollTrigger !== "undefined";
  const root = document.documentElement;
  if (hasGSAP) gsap.registerPlugin(ScrollTrigger);
  else root.classList.add("no-gsap");
  const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

  /* ---------------- smooth scroll (Lenis) ---------------- */
  let lenis = null;
  if (window.Lenis && !reduce) {
    try {
      lenis = new Lenis({ lerp: 0.085, smoothWheel: true });
      if (hasGSAP) {
        lenis.on("scroll", ScrollTrigger.update);
        gsap.ticker.add(t => lenis.raf(t * 1000));
        gsap.ticker.lagSmoothing(0);
      } else {
        const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
        requestAnimationFrame(raf);
      }
    } catch (e) { lenis = null; }
  }

  /* ---------------- menu ---------------- */
  const burger = $(".burger");
  const setMenu = open => {
    document.body.classList.toggle("menu-open", open);
    burger?.setAttribute("aria-expanded", String(open));
    burger?.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    if (lenis) open ? lenis.stop() : lenis.start();
  };
  burger?.addEventListener("click", () => setMenu(!document.body.classList.contains("menu-open")));
  addEventListener("keydown", e => { if (e.key === "Escape" && document.body.classList.contains("menu-open")) setMenu(false); });
  $$(".mobile-menu a").forEach(a => a.addEventListener("click", () => setMenu(false)));

  /* ---------------- in-page anchors ---------------- */
  $$('a[href^="#"]').forEach(a => a.addEventListener("click", e => {
    const id = a.getAttribute("href");
    if (id.length < 2) { e.preventDefault(); return; }
    const t = $(id);
    if (!t) return;
    e.preventDefault();
    if (document.body.classList.contains("menu-open")) setMenu(false);
    if (lenis) lenis.scrollTo(t, { offset: id === "#top" ? 0 : -10, duration: 1.5 });
    else t.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  }));

  /* ---------------- header hide/show ---------------- */
  const header = $(".header");
  let lastY = 0;
  const onScroll = y => {
    if (!header) return;
    const menuOpen = document.body.classList.contains("menu-open");
    header.classList.toggle("is-hidden", !menuOpen && y > lastY + 2 && y > 320);
    if (y < lastY - 2 || y < 320) header.classList.remove("is-hidden");
    lastY = y;
  };
  if (lenis) lenis.on("scroll", ({ scroll }) => onScroll(scroll));
  else addEventListener("scroll", () => onScroll(scrollY), { passive: true });

  /* ---------------- custom cursor ---------------- */
  const cursor = $(".cursor");
  if (cursor && fine && hasGSAP && !reduce) {
    document.body.classList.add("has-cursor");
    const dot = $(".cursor-dot", cursor), label = $(".cursor-dot span", cursor);
    const xTo = gsap.quickTo(cursor, "x", { duration: .4, ease: "power3" });
    const yTo = gsap.quickTo(cursor, "y", { duration: .4, ease: "power3" });
    addEventListener("mousemove", e => { xTo(e.clientX); yTo(e.clientY); }, { passive: true });
    const SEL = "[data-cursor], a, button, .chip span, select, input, textarea";
    document.addEventListener("mouseover", e => {
      const el = e.target.closest(SEL);
      if (!el) return;
      if (el.dataset.cursor) {
        label.textContent = el.dataset.cursor;
        cursor.classList.add("is-label");
        gsap.to(dot, { scale: 1, duration: .5, ease: "power4.out", overwrite: true });
      } else gsap.to(dot, { scale: .4, duration: .4, ease: "power4.out", overwrite: true });
    });
    document.addEventListener("mouseout", e => {
      const el = e.target.closest(SEL);
      if (!el || (e.relatedTarget && el.contains(e.relatedTarget))) return;
      cursor.classList.remove("is-label");
      gsap.to(dot, { scale: .12, duration: .5, ease: "power4.out", overwrite: true });
    });
    document.addEventListener("mouseleave", () => gsap.to(dot, { scale: 0, duration: .3 }));
    document.addEventListener("mouseenter", () => gsap.to(dot, { scale: .12, duration: .3 }));
  }

  /* ---------------- magnetic buttons ---------------- */
  if (fine && hasGSAP && !reduce) {
    $$(".magnetic").forEach(el => {
      const strength = el.classList.contains("cta-orb") ? .45 : .28;
      el.addEventListener("mousemove", e => {
        const r = el.getBoundingClientRect();
        gsap.to(el, { x: (e.clientX - (r.left + r.width / 2)) * strength, y: (e.clientY - (r.top + r.height / 2)) * strength, duration: .6, ease: "power3.out" });
      });
      el.addEventListener("mouseleave", () => gsap.to(el, { x: 0, y: 0, duration: 1, ease: "elastic.out(1, .4)" }));
    });
  }

  /* ---------------- split words (for line reveals) ---------------- */
  function splitWords(el) {
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const parts = n.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach(p => {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(" ")); return; }
            const o = document.createElement("span"); o.className = "sw";
            const i = document.createElement("span"); i.className = "swi"; i.textContent = p;
            o.appendChild(i); frag.appendChild(o);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && !n.classList.contains("sw")) walk(n);
      });
    };
    walk(el);
    return $$(".swi", el);
  }

  /* ---------------- loader + hero intro ---------------- */
  function intro(delay = 0) {
    if (!hasGSAP || reduce || !$(".hero")) return;
    // the header has a CSS transform transition (hide on scroll) — switch it off while GSAP moves it,
    // and clear GSAP's inline transform afterwards so the .is-hidden class keeps working
    const hd = $(".header");
    if (hd) hd.style.transition = "none";
    const tl = gsap.timeline({ delay, defaults: { ease: "power4.out" } });
    tl.from(".hero-title .row-in", { yPercent: 110, duration: 1.3, stagger: .1 })
      .from(".hero-title .pill", { width: 0, duration: 1.2, ease: "power3.inOut", stagger: .1, clearProps: "width" }, "-=1")
      .from(".hero-meta > *", { y: 16, opacity: 0, duration: .8, stagger: .05 }, "-=1.2")
      .from(".hero-foot > *", { y: 30, opacity: 0, duration: 1, stagger: .08 }, "-=.9")
      .from(".header", { yPercent: -100, duration: 1, clearProps: "transform", onComplete: () => { if (hd) hd.style.transition = ""; } }, .1);
  }
  if (hasGSAP && !reduce && !sessionStorage.getItem("nn2-loaded") && $(".hero")) {
    sessionStorage.setItem("nn2-loaded", "1");
    const L = document.createElement("div");
    L.className = "loader"; L.setAttribute("aria-hidden", "true");
    L.innerHTML = `<div class="loader-top mono"><span>Nastaran Nasiri</span><span>Version 02</span><span class="lc">000</span></div>
      <div><div class="loader-word">${"Nastaran".split("").map(c => `<span>${c}</span>`).join("")}</div><div class="loader-bar"><i></i></div></div>`;
    document.body.appendChild(L);
    lenis?.stop();
    const lc = $(".lc", L), o = { v: 0 };
    const ltl = gsap.timeline({ defaults: { ease: "power4.inOut" } })
      .to(".loader-word span", { y: 0, duration: .9, stagger: .04, ease: "power4.out" })
      .to(o, { v: 100, duration: 1.4, ease: "power2.inOut", onUpdate: () => lc.textContent = String(Math.round(o.v)).padStart(3, "0") }, 0)
      .to(".loader-bar i", { width: "100%", duration: 1.4, ease: "power2.inOut" }, 0)
      .to(".loader-word span", { yPercent: -110, duration: .6, stagger: .025, ease: "power3.in" }, "+=.05")
      .to(L, { clipPath: "inset(0 0 100% 0)", duration: .9 }, "-=.2")
      .add(() => lenis?.start(), "-=.55")
      .add(() => L.remove());
    // set the hero's start state now (hidden under the loader) and play it as the loader lifts,
    // so the headline never flashes in its final position first
    intro(Math.max(0, ltl.duration() - .55));
  } else intro();

  /* ---------------- reveals ---------------- */
  if (hasGSAP && !reduce) {
    $$("[data-split]").forEach(el => {
      const words = splitWords(el);
      gsap.from(words, { yPercent: 115, duration: 1.2, ease: "power4.out", stagger: .045,
        scrollTrigger: { trigger: el, start: "top 88%" } });
    });
    $$("[data-reveal]").forEach(el => {
      gsap.from(el, { y: 40, opacity: 0, duration: 1.1, ease: "power3.out",
        scrollTrigger: { trigger: el, start: "top 90%" } });
    });
    // scrubbed paragraph: words light up as you read
    $$("[data-scrub]").forEach(el => {
      const words = el.textContent.split(/\s+/).filter(Boolean);
      el.innerHTML = words.map(w => `<span class="scw">${w.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</span>`).join(" ");
      root.classList.add("js-scrub");
      gsap.to($$(".scw", el), { opacity: 1, stagger: .1, ease: "none",
        scrollTrigger: { trigger: el, start: "top 82%", end: "bottom 42%", scrub: true } });
    });
    $$("[data-parallax]").forEach(el => {
      gsap.fromTo(el, { yPercent: -6 }, { yPercent: 6, ease: "none",
        scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true } });
    });
    // hero type drifts while leaving
    if ($(".hero")) gsap.to(".hero-title", { yPercent: -18, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    // reel image opens up from a framed crop
    const reel = $(".reel-frame");
    if (reel) {
      gsap.fromTo(reel, { clipPath: "inset(10% 22% 10% 22%)" }, { clipPath: "inset(0% 0% 0% 0%)", ease: "none",
        scrollTrigger: { trigger: ".reel", start: "top 85%", end: "top 10%", scrub: true } });
      gsap.fromTo("[data-reel-img]", { scale: 1.25 }, { scale: 1, ease: "none",
        scrollTrigger: { trigger: ".reel", start: "top bottom", end: "bottom top", scrub: true } });
      gsap.from(".reel-word", { yPercent: 40, opacity: 0, ease: "none",
        scrollTrigger: { trigger: ".reel", start: "top 40%", end: "top 0%", scrub: true } });
    }
    // gallery: each picture moves at its own speed
    $$(".gallery [data-speed]").forEach(g => {
      const s = +g.dataset.speed;
      gsap.fromTo(g, { yPercent: s }, { yPercent: -s, ease: "none",
        scrollTrigger: { trigger: ".gallery", start: "top bottom", end: "bottom top", scrub: true } });
    });
    // final CTA headline scales in
    if ($(".cta-final")) gsap.from(".cta-title", { scale: .86, ease: "none", scrollTrigger: { trigger: ".cta-final", start: "top bottom", end: "center center", scrub: true } });
  }

  /* ---------------- marquee (speeds up with scroll velocity) ---------------- */
  $$(".marquee").forEach(m => {
    const track = $(".track", m);
    track.innerHTML += track.innerHTML;
    if (!hasGSAP || reduce) return;
    const tween = gsap.fromTo(track, { xPercent: 0 }, { xPercent: -50, repeat: -1, duration: +(m.dataset.speed || 36), ease: "none" });
    if (lenis) lenis.on("scroll", ({ velocity }) => {
      const v = velocity || 0;
      gsap.to(tween, { timeScale: (v < 0 ? -1 : 1) * (1 + Math.min(Math.abs(v) / 5, 5)), duration: .25, overwrite: true });
      gsap.to(tween, { timeScale: v < 0 ? -1 : 1, duration: 1.2, delay: .3 });
    });
  });

  /* ---------------- count-ups ---------------- */
  $$(".big-num[data-count]").forEach(el => {   // (canvas.seq also uses data-count = frame count)
    const end = +el.dataset.count, o = { v: 0 }, suf = el.dataset.suffix || "";
    const fmt = v => Math.round(v).toLocaleString("en-US") + suf;
    if (!hasGSAP || reduce) { el.innerHTML = fmt(end); return; }
    el.innerHTML = fmt(0);
    gsap.to(o, { v: end, duration: 2.2, ease: "power3.out", onUpdate: () => el.innerHTML = fmt(o.v),
      scrollTrigger: { trigger: el, start: "top 90%" } });
  });

  /* ---------------- programs: horizontal scroll (desktop) ---------------- */
  const programs = $(".programs");
  if (hasGSAP && programs && gsap.matchMedia) {
    const mm = gsap.matchMedia();
    mm.add("(min-width: 1001px) and (prefers-reduced-motion: no-preference)", () => {
      programs.classList.add("is-h");
      const wrap = $(".h-wrap", programs), track = $(".h-track", programs), cur = $(".h-cur", programs);
      const cards = $$(".prog", track);
      const dist = () => Math.max(0, track.scrollWidth - innerWidth);
      const tween = gsap.to(track, { x: () => -dist(), ease: "none",
        scrollTrigger: { trigger: wrap, start: "top top", end: () => "+=" + dist(), pin: true, scrub: 1, invalidateOnRefresh: true, refreshPriority: 10,
          onUpdate: self => { if (cur) cur.textContent = String(Math.min(cards.length, Math.floor(self.progress * cards.length * .999) + 1)).padStart(2, "0"); } } });
      cards.forEach(c => {
        const img = $(".prog-media img", c);
        if (img) gsap.fromTo(img, { scale: 1.18 }, { scale: 1, ease: "none",
          scrollTrigger: { trigger: c, containerAnimation: tween, start: "left right", end: "right left", scrub: true } });
      });
      return () => programs.classList.remove("is-h");
    });
  }

  /* ---------------- pricing toggle ---------------- */
  const toggle = $(".toggle");
  if (toggle) {
    const pill = $(".pill-bg", toggle), btns = $$("button", toggle);
    const place = b => { pill.style.left = b.offsetLeft + "px"; pill.style.width = b.offsetWidth + "px"; };
    const choose = b => {
      btns.forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", String(x === b)); });
      place(b);
      const plan = b.dataset.plan;
      $$("[data-price]").forEach(el => {
        const p = JSON.parse(el.dataset.price)[plan];
        if (hasGSAP && !reduce) {
          const o = { v: +el.textContent.replace(/\D/g, "") || 0 };
          gsap.to(o, { v: p, duration: .9, ease: "power3.out", onUpdate: () => el.textContent = Math.round(o.v).toLocaleString("en-US") });
        } else el.textContent = p.toLocaleString("en-US");
      });
      $$("[data-per]").forEach(el => el.textContent = JSON.parse(el.dataset.per)[plan]);
    };
    btns.forEach(b => b.addEventListener("click", () => choose(b)));
    const placeOn = () => place($("button.on", toggle) || btns[0]);
    requestAnimationFrame(placeOn);
    addEventListener("resize", placeOn);
    document.fonts?.ready.then(placeOn);
  }

  /* ---------------- before / after slider ---------------- */
  $$(".ba").forEach(ba => {
    const after = $(".after", ba), handle = $(".handle", ba);
    let drag = false, pos = 50;
    const apply = p => { pos = Math.min(Math.max(p, 0), 100); after.style.clipPath = `inset(0 0 0 ${pos}%)`; handle.style.left = pos + "%"; ba.setAttribute("aria-valuenow", Math.round(pos)); };
    const fromX = x => { const r = ba.getBoundingClientRect(); apply((x - r.left) / r.width * 100); };
    ba.addEventListener("pointerdown", e => { drag = true; ba.setPointerCapture(e.pointerId); fromX(e.clientX); });
    ba.addEventListener("pointermove", e => { if (drag || (e.pointerType === "mouse" && fine)) fromX(e.clientX); });
    ba.addEventListener("pointerup", () => drag = false);
    ba.addEventListener("pointercancel", () => drag = false);
    ba.addEventListener("keydown", e => {
      if (e.key === "ArrowLeft" || e.key === "ArrowDown") { apply(pos - 5); e.preventDefault(); }
      if (e.key === "ArrowRight" || e.key === "ArrowUp") { apply(pos + 5); e.preventDefault(); }
      if (e.key === "Home") { apply(0); e.preventDefault(); }
      if (e.key === "End") { apply(100); e.preventDefault(); }
    });
    if (hasGSAP && !reduce && !ba.classList.contains("cmp")) {
      const o = { p: 50 }, upd = () => apply(o.p);
      ScrollTrigger.create({ trigger: ba, start: "top 70%", once: true, onEnter: () =>
        gsap.timeline().to(o, { p: 22, duration: .9, ease: "power3.inOut", onUpdate: upd })
          .to(o, { p: 78, duration: 1.1, ease: "power3.inOut", onUpdate: upd })
          .to(o, { p: 50, duration: .8, ease: "power3.inOut", onUpdate: upd }) });
    }
  });

  /* ---------------- video player ---------------- */
  $$(".player").forEach(p => {
    const v = $("video", p), b = $(".play", p);
    b?.addEventListener("click", () => {
      v.preload = "auto"; v.muted = false; v.controls = true;
      const pr = v.play(); if (pr && pr.catch) pr.catch(() => {});
      p.classList.add("is-playing");
    });
    v?.addEventListener("ended", () => { p.classList.remove("is-playing"); v.controls = false; });
  });

  /* ---------------- testimonials ---------------- */
  const slides = $$(".t-slide");
  if (slides.length) {
    let i = 0, hold = false;
    const count = $(".t-count b");
    const show = n => {
      slides[i].classList.remove("on");
      i = (n + slides.length) % slides.length;
      slides[i].classList.add("on");
      if (count) count.textContent = String(i + 1).padStart(2, "0");
      if (hasGSAP && !reduce) {
        const q = $("blockquote", slides[i]);
        gsap.fromTo(q, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: "power4.out" });
      }
    };
    $(".t-prev")?.addEventListener("click", () => show(i - 1));
    $(".t-next")?.addEventListener("click", () => show(i + 1));
    const stage = $(".testi");
    stage?.addEventListener("mouseenter", () => hold = true);
    stage?.addEventListener("mouseleave", () => hold = false);
    stage?.addEventListener("focusin", () => hold = true);
    stage?.addEventListener("focusout", () => hold = false);
    if (!reduce) setInterval(() => { if (!document.hidden && !hold) show(i + 1); }, 7000);
  }

  /* ---------------- cart pill ---------------- */
  let cart = 0;
  $$(".add").forEach(b => b.addEventListener("click", () => {
    cart++;
    const pill = $(".cart-pill");
    pill.classList.add("show");
    $("b", pill).textContent = cart;
    if (hasGSAP && !reduce) gsap.fromTo(b, { scale: .75 }, { scale: 1, duration: .7, ease: "elastic.out(1,.4)" });
  }));

  /* ---------------- consultation multi-step form ---------------- */
  const form = $("#consult-form");
  if (form) {
    const steps = $$(".fstep", form), bar = $(".steps-bar i", form), lab = $(".step-n", form);
    const day = $('[name="day"]', form);
    if (day) day.min = localDay();
    let s = 0;
    const go = n => {
      steps[s].classList.remove("on"); s = n; steps[s].classList.add("on");
      bar.style.width = (Math.min(s + 1, 4) / 4 * 100) + "%";
      if (lab) lab.textContent = Math.min(s + 1, 4);
      if (hasGSAP && !reduce) gsap.from(steps[s].children, { y: 20, opacity: 0, duration: .7, stagger: .05, ease: "power3.out" });
      const first = steps[s].matches(".success") ? steps[s] : $("input, select, textarea", steps[s]);
      if (first) { if (!first.hasAttribute("tabindex") && first === steps[s]) first.setAttribute("tabindex", "-1"); first.focus({ preventScroll: true }); }
      const top = form.getBoundingClientRect().top;
      if (top < 0) lenis ? lenis.scrollTo(form, { offset: -90 }) : form.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
    };
    const valid = () => {
      let ok = true, firstBad = null;
      $$("[required]", steps[s]).forEach(inp => {
        const f = inp.closest(".field") || inp.closest(".consent");
        const v = inp.value.trim();
        const bad = inp.type === "checkbox" ? !inp.checked : inp.type === "email" ? !/^\S+@\S+\.\S+$/.test(v) : inp.type === "tel" ? v.replace(/\D/g, "").length < 7 : !v;
        f?.classList.toggle("err", bad);
        inp.setAttribute("aria-invalid", String(bad));
        if (bad) { ok = false; firstBad = firstBad || inp; }
      });
      const group = steps[s].dataset.needs, gErr = $(".group-err", steps[s]);
      if (group) {
        const picked = $(`input[name="${group}"]:checked`, steps[s]);
        if (gErr) gErr.textContent = picked ? "" : (group === "goal" ? "✕ Pick at least one goal" : "✕ Pick one option");
        if (!picked) {
          ok = false; firstBad = firstBad || $(`input[name="${group}"]`, steps[s]);
          if (hasGSAP && !reduce) gsap.fromTo($(".chips", steps[s]), { x: -8 }, { x: 0, duration: .6, ease: "elastic.out(1,.3)" });
        }
      }
      if (firstBad) firstBad.focus({ preventScroll: false });
      return ok;
    };
    // clear an error as soon as it is fixed
    form.addEventListener("input", e => {
      const f = e.target.closest(".field, .consent");
      if (f && f.classList.contains("err")) { f.classList.remove("err"); e.target.setAttribute("aria-invalid", "false"); }
    });
    form.addEventListener("change", e => {
      if (e.target.type === "checkbox" || e.target.type === "radio") {
        const st = e.target.closest(".fstep"), g = st && $(".group-err", st);
        if (g) g.textContent = "";
        e.target.closest(".consent")?.classList.remove("err");
      }
    });
    $$("[data-next]", form).forEach(b => b.addEventListener("click", () => valid() && go(s + 1)));
    $$("[data-prev]", form).forEach(b => b.addEventListener("click", () => go(s - 1)));
    form.addEventListener("submit", e => {
      e.preventDefault();
      if (!steps[s] || steps[s].matches(".success")) return;
      if (s < steps.length - 2) { if (valid()) go(s + 1); return; }   // Enter pressed on an earlier step
      if (!valid()) return;
      const fd = new FormData(form);
      const data = Object.fromEntries(fd.entries());
      data.goals = fd.getAll("goal").join(", ");
      delete data.goal;
      data.created = new Date().toISOString();
      data.version = "v2";
      // DEMO: stored in this browser only. In production, POST to the booking backend / CRM.
      try {
        const all = JSON.parse(localStorage.getItem("nn-consults") || "[]");
        all.push(data); localStorage.setItem("nn-consults", JSON.stringify(all));
      } catch (err) { /* storage unavailable — still show success */ }
      const msg = encodeURIComponent(`Hi Nastaran! I just booked a free consultation. Name: ${data.name}. Goal: ${data.goals}.`);
      $(".wa-done", form).href = `https://wa.me/?text=${msg}`;
      go(steps.length - 1);
      bar.style.width = "100%";
      if (lab) lab.textContent = "4";
      if (hasGSAP && !reduce) gsap.from(".success .ok", { yPercent: 60, opacity: 0, duration: 1.1, ease: "power4.out" });
    });
  }

  /* ---------------- members teaser mini chart (monochrome) ---------------- */
  $$("canvas.mini-chart").forEach(c => {
    const ctx = c.getContext("2d");
    const data = JSON.parse(c.dataset.values);
    let prog = hasGSAP && !reduce ? 0 : 1;
    const draw = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2), W = c.clientWidth, H = c.clientHeight;
      if (!W || !H) return;
      c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const min = Math.min(...data) - 1, max = Math.max(...data) + 1;
      const pts = data.map((v, i) => [i / (data.length - 1) * (W - 20) + 10, H - 12 - (v - min) / (max - min) * (H - 26)]);
      ctx.strokeStyle = "rgba(255,255,255,.08)"; ctx.lineWidth = 1;
      for (let k = 0; k <= 3; k++) { const y = 6 + k * (H - 18) / 3; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      const n = Math.max(2, Math.ceil(prog * pts.length));
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "rgba(255,255,255,.22)"); g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.beginPath(); pts.slice(0, n).forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.lineTo(pts[n - 1][0], H); ctx.lineTo(pts[0][0], H); ctx.fillStyle = g; ctx.fill();
      ctx.beginPath(); pts.slice(0, n).forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.lineJoin = "round"; ctx.stroke();
      const [lx, ly] = pts[n - 1];
      ctx.fillStyle = "#0a0a0a"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(lx, ly, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    };
    if (hasGSAP && !reduce) {
      const o = { p: 0 };
      gsap.to(o, { p: 1, duration: 2, ease: "power2.out", onUpdate: () => { prog = o.p; draw(); }, scrollTrigger: { trigger: c, start: "top 88%" } });
    }
    draw();
    addEventListener("resize", draw);
  });

  /* ---------------- footer wordmark: fit exactly to the width ---------------- */
  const wm = $(".wordmark");
  if (wm) {
    const inner = document.createElement("span");
    inner.style.display = "inline-block";
    inner.textContent = wm.textContent; wm.textContent = ""; wm.appendChild(inner);
    // scale from the current size (one read, one write) so it converges even if fonts swap late
    const fit = () => {
      const cur = parseFloat(getComputedStyle(wm).fontSize), w = inner.getBoundingClientRect().width, avail = wm.clientWidth * .985;
      if (cur > 0 && w > 0 && avail > 0 && Math.abs(w - avail) > 1) wm.style.fontSize = (cur * avail / w) + "px";
    };
    fit(); addEventListener("resize", fit); addEventListener("load", fit);
    if (document.fonts && document.fonts.load) document.fonts.load('900 100px "Inter Tight"').then(fit, () => {});
  }

  $$("[data-year]").forEach(el => el.textContent = new Date().getFullYear());
  if (hasGSAP) {
    addEventListener("load", () => ScrollTrigger.refresh());
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
  }
})();
