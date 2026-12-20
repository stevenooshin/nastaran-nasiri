/* ==========================================================================
   V2 · Scroll-scrubbed frame sequences (monochrome via CSS filter).
   <canvas class="seq" data-seq="path/f_" data-count="N"> plays f_001.webp … f_N.webp
   according to how far its tall section has been scrolled. No library needed.
   ========================================================================== */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const pad = n => String(n).padStart(2, "0");
  const pad3 = n => String(n).padStart(3, "0");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  class Sequence {
    constructor(canvas) {
      this.c = canvas; this.ctx = canvas.getContext("2d");
      this.base = canvas.dataset.seq; this.n = +canvas.dataset.count;
      this.imgs = new Array(this.n); this.cur = -1; this.want = 0; this.started = false; this.lastImg = null;
      this.fit();
      addEventListener("resize", () => { this.fit(); this.draw(true); });
      this.load(0, () => this.draw(true));                           // first frame right away
      if ("IntersectionObserver" in window) {
        new IntersectionObserver((es, o) => {                         // the rest when it gets near
          if (es[0].isIntersecting) { this.preload(); o.disconnect(); }
        }, { rootMargin: "120% 0px" }).observe(canvas);
      } else this.preload();
    }
    fit() {
      const r = this.c.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
      const w = Math.max(2, Math.round(r.width * dpr)), h = Math.max(2, Math.round(r.height * dpr));
      if (w !== this.c.width || h !== this.c.height) { this.c.width = w; this.c.height = h; }
    }
    load(i, cb) {
      if (this.imgs[i]) { cb && cb(); return; }
      const im = new Image(); im.decoding = "async";
      im.onload = () => { im.ok = true; cb && cb(); if (Math.abs(i - this.want) < 6) this.draw(); };
      im.onerror = () => { im.ok = false; };
      im.src = `${this.base}${pad3(i + 1)}.webp`; this.imgs[i] = im;
    }
    preload() {
      if (this.started) return; this.started = true;
      // coarse pass first (every 8th frame) so scrubbing works instantly, then fill the gaps
      const seen = new Set(), order = [];
      for (const step of [8, 4, 2, 1]) for (let i = 0; i < this.n; i += step) if (!seen.has(i)) { seen.add(i); order.push(i); }
      let k = 0;
      const next = () => { order.slice(k, k + 6).forEach(i => this.load(i)); k += 6; if (k < order.length) setTimeout(next, 40); };
      next();
    }
    nearest(i) {
      for (let d = 0; d < this.n; d++) {
        const a = this.imgs[i - d], b = this.imgs[i + d];
        if (a && a.ok) return a;
        if (b && b.ok) return b;
      }
      return null;
    }
    set(p) { this.want = Math.min(this.n - 1, Math.max(0, Math.round(p * (this.n - 1)))); this.draw(); }
    draw(force) {
      const im = this.nearest(this.want); if (!im) return;
      if (!force && im === this.lastImg) return; this.lastImg = im;
      const { width: W, height: H } = this.c, s = Math.max(W / im.naturalWidth, H / im.naturalHeight);
      const w = im.naturalWidth * s, h = im.naturalHeight * s;
      this.ctx.clearRect(0, 0, W, H);
      this.ctx.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
    }
  }

  // progress of a tall section whose child is sticky: 0 when it reaches the top, 1 when it leaves
  const progress = el => { const r = el.getBoundingClientRect(), span = r.height - innerHeight; return span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0; };

  /* ---------------- scene 1: warm up with me ---------------- */
  const train = $(".train");
  let tSeq, moves, num, name, pct, tbar, lastMove = -1;
  if (train) {
    tSeq = new Sequence($("canvas.seq", train));
    moves = $$(".move-list li", train); num = $(".move-num", train); name = $("[data-move-name]", train);
    pct = $("[data-train-pct]", train); tbar = $(".train-bar i", train);
  }
  function updTrain() {
    const p = progress(train);
    tSeq.set(p);
    const m = Math.min(moves.length - 1, Math.floor(p * moves.length));   // 7 moves, ~38.4 frames each
    if (m !== lastMove) {
      lastMove = m;
      num.textContent = pad(m + 1);
      name.textContent = moves[m].textContent;
      moves.forEach((s, i) => { s.classList.toggle("on", i === m); s.classList.toggle("done", i < m); });
      if (window.gsap && !reduce) gsap.fromTo([num, name], { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .6, ease: "power4.out", stagger: .06, overwrite: true });
    }
    pct.textContent = Math.round(p * 100) + "%";
    tbar.style.width = (p * 100) + "%";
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
    frame.style.clipPath = `inset(${14 * (1 - e)}% ${16 * (1 - e)}%)`;
    words.forEach((w, i) => {
      const o = win(p, WIN[i]);
      w.style.opacity = o;
      w.style.transform = reduce ? "none" : `scale(${1.08 - 0.08 * o}) translateY(${(1 - o) * 24}px)`;
      w.style.letterSpacing = reduce ? "" : `${-0.065 + (1 - o) * 0.04}em`;
    });
    bar.style.width = (p * 100) + "%";
  }

  /* ---------------- one rAF loop for everything ---------------- */
  let ticking = false;
  const loop = () => { ticking = false; if (train) updTrain(); if (chase) updChase(); };
  const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(loop); } };
  addEventListener("scroll", req, { passive: true });
  addEventListener("resize", req);
  // Lenis drives native scroll, so the scroll event fires; also tick a few times on load
  loop(); setTimeout(loop, 300); setTimeout(loop, 1200);
})();
