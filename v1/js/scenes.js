/* ==========================================================================
   Scroll-scrubbed frame sequences ("she trains as you scroll").
   Each <canvas class="seq" data-seq="path/f_" data-count="N"> plays frames
   f_001.webp … f_N.webp according to how far its section has been scrolled.
   ========================================================================== */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const pad = n => String(n).padStart(3, "0");

  class Sequence {
    constructor(canvas) {
      this.c = canvas; this.ctx = canvas.getContext("2d");
      this.base = canvas.dataset.seq; this.n = +canvas.dataset.count;
      this.imgs = new Array(this.n); this.cur = -1; this.want = 0; this.started = false;
      this.fit(); addEventListener("resize", () => { this.fit(); this.draw(true); });
      this.load(0, () => this.draw(true));                    // first frame right away
      new IntersectionObserver((es, o) => {                    // the rest when it gets near
        if (es[0].isIntersecting) { this.preload(); o.disconnect(); }
      }, { rootMargin: "120% 0px" }).observe(canvas);
    }
    fit() {
      const r = this.c.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
      this.c.width = Math.max(2, Math.round(r.width * dpr)); this.c.height = Math.max(2, Math.round(r.height * dpr));
    }
    load(i, cb) {
      if (this.imgs[i]) { cb && cb(); return; }
      const im = new Image(); im.decoding = "async";
      im.onload = () => { im.ok = true; cb && cb(); if (Math.abs(i - this.want) < 6) this.draw(); };
      im.src = `${this.base}${pad(i + 1)}.webp`; this.imgs[i] = im;
    }
    preload() {
      if (this.started) return; this.started = true;
      // coarse pass first (every 8th frame) so scrubbing works instantly, then fill the gaps
      const order = [];
      for (const step of [8, 4, 2, 1]) for (let i = 0; i < this.n; i += step) if (!order.includes(i)) order.push(i);
      let k = 0; const next = () => { const batch = order.slice(k, k + 6); k += 6; batch.forEach(i => this.load(i)); if (k < order.length) setTimeout(next, 40); };
      next();
    }
    nearest(i) {
      for (let d = 0; d < this.n; d++) {
        if (this.imgs[i - d] && this.imgs[i - d].ok) return this.imgs[i - d];
        if (this.imgs[i + d] && this.imgs[i + d].ok) return this.imgs[i + d];
      }
      return null;
    }
    set(p) { this.want = Math.min(this.n - 1, Math.max(0, Math.round(p * (this.n - 1)))); this.draw(); }
    draw(force) {
      const im = this.nearest(this.want); if (!im) return;
      if (!force && im === this.lastImg) return; this.lastImg = im;
      const { width: W, height: H } = this.c, s = Math.max(W / im.naturalWidth, H / im.naturalHeight);
      const w = im.naturalWidth * s, h = im.naturalHeight * s;
      this.ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
    }
  }

  // progress of a tall section whose child is sticky: 0 when it reaches the top, 1 when it leaves
  const progress = el => { const r = el.getBoundingClientRect(), span = r.height - innerHeight; return span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0; };

  /* ---------------- scene 1: train with me ---------------- */
  const train = $(".train");
  let tSeq, moves, num, name, ring, pct, lastMove = -1;
  if (train) {
    tSeq = new Sequence($("canvas.seq", train));
    moves = $$(".move-list span", train); num = $(".move-now .num", train); name = $("[data-move-name]", train);
    ring = $(".train-ring .fg", train); pct = $("[data-train-pct]", train);
  }
  function updTrain() {
    const p = progress(train);
    tSeq.set(p);
    const m = Math.min(moves.length - 1, Math.floor(p * moves.length));
    if (m !== lastMove || name.textContent !== moves[m].textContent) {
      lastMove = m;
      num.textContent = pad(m + 1).slice(1);
      name.textContent = moves[m].textContent;
      moves.forEach((s, i) => { s.classList.toggle("on", i === m); s.classList.toggle("done", i < m); });
      if (window.gsap) gsap.fromTo([num, name], { y: 26, opacity: 0, rotate: -3 }, { y: 0, opacity: 1, rotate: 0, duration: .5, ease: "back.out(2)", stagger: .05, overwrite: true });
    }
    ring.style.strokeDashoffset = 1 - p;
    pct.textContent = Math.round(p * 100) + "%";
  }

  /* ---------------- scene 2: start line ---------------- */
  const chase = $(".chase");
  let cSeq, frame, words, bar;
  if (chase) {
    cSeq = new Sequence($("canvas.seq", chase));
    frame = $(".chase-frame", chase); words = $$(".chase-words .w", chase); bar = $(".chase-bar i", chase);
  }
  // [fade-in start, full, fade-out start, gone] for each word, in scene progress
  const WIN = [[0.00, 0.04, 0.22, 0.28], [0.28, 0.33, 0.52, 0.58], [0.60, 0.63, 0.72, 0.77], [0.79, 0.85, 1.1, 1.2]];
  const win = (p, [a, b, c, d]) => p < a || p > d ? 0 : p < b ? (p - a) / (b - a) : p < c ? 1 : 1 - (p - c) / (d - c);
  function updChase() {
    const p = progress(chase);
    cSeq.set(p);
    const open = Math.min(1, p / 0.22), e = 1 - Math.pow(1 - open, 3);
    frame.style.clipPath = `inset(${12 * (1 - e)}% ${14 * (1 - e)}% round ${40 * (1 - e)}px)`;
    words.forEach((w, i) => { const o = win(p, WIN[i]); w.style.opacity = o; w.style.transform = `scale(${0.9 + 0.1 * o}) translateY(${(1 - o) * 30}px)`; });
    bar.style.width = (p * 100) + "%";
  }

  /* ---------------- hero photo stack: mouse parallax ---------------- */
  const stack = $(".stack");
  if (stack && matchMedia("(pointer: fine)").matches) {
    const cards = $$(".card-photo", stack);
    addEventListener("mousemove", e => {
      const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
      cards.forEach(c => { const d = +c.dataset.depth || .5; c.style.translate = `${x * 40 * d}px ${y * 30 * d}px`; });
    });
  }

  /* ---------------- one rAF loop for everything ---------------- */
  let ticking = false;
  const loop = () => { ticking = false; if (train) updTrain(); if (chase) updChase(); };
  const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(loop); } };
  addEventListener("scroll", req, { passive: true }); addEventListener("resize", req);
  // Lenis drives native scroll, so the scroll event fires; also tick a few times on load
  loop(); setTimeout(loop, 300); setTimeout(loop, 1200);
  document.querySelectorAll(".lang button").forEach(b => b.addEventListener("click", () => setTimeout(() => { lastMove = -1; loop(); }, 50)));
})();
