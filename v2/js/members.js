/* ==========================================================================
   V2 · Progress journal — DEMO implementation (English only, monochrome).
   Accounts and check-ins are stored in this browser (IndexedDB "nn-journal",
   stores "users" + "checkins" — the same as version 1, so a demo account works
   in either version). Production: swap the `store` object for a real backend
   (e.g. Supabase Auth + Postgres + Storage) — the UI code stays the same.
   ========================================================================== */
(() => {
  const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const parseDay = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };   // local midnight
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const TRIAL_DAYS = 180;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  /* ---------------- tiny IndexedDB key/value store ---------------- */
  const dbp = new Promise((res, rej) => {
    if (!("indexedDB" in window)) { rej(new Error("IndexedDB unavailable")); return; }
    const r = indexedDB.open("nn-journal", 1);
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains("users")) db.createObjectStore("users");
      if (!db.objectStoreNames.contains("checkins")) db.createObjectStore("checkins");
    };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  dbp.catch(() => toast("This browser blocks local storage — the demo can't save data here."));
  const tx = async (store, mode, fn) => { const db = await dbp; return new Promise((res, rej) => {
    const t = db.transaction(store, mode), s = t.objectStore(store), out = fn(s);
    t.oncomplete = () => res(out && "result" in out ? out.result : out); t.onerror = () => rej(t.error); }); };
  const store = {
    getUser: email => tx("users", "readonly", s => s.get(email)),
    putUser: u => tx("users", "readwrite", s => s.put(u, u.email)),
    getChecks: email => tx("checkins", "readonly", s => s.get(email)).then(v => v || []),
    putChecks: (email, list) => tx("checkins", "readwrite", s => s.put(list, email)),
  };

  async function hash(text) {
    if (window.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("nn::" + text));
      return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
    }
    let h = 0; for (const c of text) h = (h * 31 + c.charCodeAt(0)) | 0; return "x" + h;
  }

  function toast(msg) { const t = $(".toast"); if (!t) return; t.textContent = msg; t.classList.add("show"); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove("show"), 2800); }

  /* ---------------- image downscale (keeps storage small) ---------------- */
  const shrink = (file, max = 1100) => new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      res(c.toDataURL("image/jpeg", .84)); URL.revokeObjectURL(img.src);
    };
    img.onerror = rej; img.src = URL.createObjectURL(file);
  });

  /* ---------------- auth ---------------- */
  let user = null, checks = [], metric = "weight";
  $$(".tabs button").forEach(b => b.addEventListener("click", () => {
    $$(".tabs button").forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-selected", String(x === b)); });
    $$(".auth-form").forEach(f => f.classList.toggle("on", f.id === "f-" + b.dataset.tab));
    const first = $(`#f-${b.dataset.tab} input`); first && first.focus();
  }));
  const err = (form, msg) => { $(".err-msg", form).textContent = msg; };

  $("#f-signup").addEventListener("submit", async e => {
    e.preventDefault(); const f = e.target, d = Object.fromEntries(new FormData(f));
    err(f, "");
    if (!d.name.trim() || !/^\S+@\S+\.\S+$/.test(d.email.trim()) || d.password.length < 6) return err(f, "Please enter your name, a valid email and a password of 6+ characters.");
    const email = d.email.trim().toLowerCase();
    try {
      if (await store.getUser(email)) return err(f, "This email already has a journal — please log in.");
      const u = { name: d.name.trim(), email, pass: await hash(d.password), code: (d.code || "").trim(), created: Date.now() };
      await store.putUser(u); login(u); toast("Journal created — 6 months free");
    } catch (x) { err(f, "Could not save here — this browser blocks local storage."); }
  });
  $("#f-login").addEventListener("submit", async e => {
    e.preventDefault(); const f = e.target, d = Object.fromEntries(new FormData(f));
    err(f, "");
    try {
      const u = await store.getUser((d.email || "").trim().toLowerCase());
      if (!u || u.pass !== await hash(d.password || "")) return err(f, "Wrong email or password.");
      login(u);
    } catch (x) { err(f, "Could not read here — this browser blocks local storage."); }
  });
  $("#demo-btn").addEventListener("click", async () => {
    const email = "demo@nastaran.fit";
    try {
      let u = await store.getUser(email);
      if (!u) {
        u = { name: "Sara", email, pass: await hash("demo123"), code: "NN-DEMO", created: Date.now() - 86 * 864e5 };
        await store.putUser(u);
        const base = [[72.0, 84, 104], [71.2, 83, 103.5], [70.6, 81.5, 103], [69.9, 80, 102], [69.0, 79, 101.5], [68.4, 78, 101], [67.6, 76.5, 100], [66.9, 75.5, 99.5], [66.0, 75, 99], [65.6, 74.5, 98.5], [65.1, 74, 98], [64.8, 73.5, 97.5]];
        const list = base.map(([w, wa, h], i) => ({ id: "d" + i, date: localDay(new Date(u.created + i * 7 * 864e5)), weight: w, waist: wa, hips: h, notes: i === 0 ? "Start! Week 1" : "", photo: i === 0 || i === 11 ? demoPhoto(i === 0 ? "WEEK 1" : "WEEK 12", i === 0) : null }));
        await store.putChecks(email, list);
      }
      login(u);
    } catch (x) { toast("Could not open the demo — this browser blocks local storage."); }
  });
  // generated placeholder "photo" for the demo (no real body photos are bundled)
  function demoPhoto(label, light) {
    const c = document.createElement("canvas"); c.width = 600; c.height = 800; const x = c.getContext("2d");
    x.fillStyle = light ? "#d9d9d9" : "#0a0a0a"; x.fillRect(0, 0, 600, 800);
    x.fillStyle = light ? "#f4f4f4" : "#333333";
    x.beginPath(); x.arc(300, 210, 70, 0, Math.PI * 2); x.fill();
    x.beginPath(); x.ellipse(300, 470, light ? 135 : 108, 190, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = light ? "#0a0a0a" : "#ffffff"; x.font = "800 84px 'Inter Tight', Arial, sans-serif"; x.textAlign = "center"; x.fillText(label, 300, 740);
    return c.toDataURL("image/jpeg", .85);
  }

  async function login(u) {
    user = u; sessionStorage.setItem("nn-user", u.email);
    checks = (await store.getChecks(u.email)).sort((a, b) => a.date.localeCompare(b.date));
    $("#auth").hidden = true; $("#dash").hidden = false;
    $(".u-name").textContent = u.name;
    $('#f-check [name="date"]').value = localDay();
    $('#f-check [name="date"]').max = localDay();
    render();
    if (window.gsap && !reduce) gsap.from(".dash-head, .kpi, .panel", { y: 36, opacity: 0, duration: 1, stagger: .06, ease: "power4.out", clearProps: "transform,opacity" });
    scrollTo(0, 0);
  }
  $("#logout").addEventListener("click", () => { sessionStorage.removeItem("nn-user"); location.reload(); });
  (async () => {
    const e = sessionStorage.getItem("nn-user");
    if (!e) return;
    try { const u = await store.getUser(e); if (u) login(u); } catch (x) { /* ignore */ }
  })();

  /* ---------------- check-in form ---------------- */
  const fInput = $('#f-check [name="photo"]'), prev = $(".drop-prev"), empty = $(".drop-empty");
  let pending = null, reading = null;
  fInput.addEventListener("change", async () => {
    const file = fInput.files[0]; if (!file) return;
    reading = shrink(file);
    try { pending = await reading; prev.src = pending; prev.hidden = false; empty.hidden = true; }
    catch (x) { pending = null; toast("That file couldn't be read as an image."); }
    finally { reading = null; }
  });
  $("#f-check").addEventListener("submit", async e => {
    e.preventDefault(); const f = e.target, d = Object.fromEntries(new FormData(f));
    if (!d.date || !d.weight || !(+d.weight > 0)) { toast("Add a date and your weight"); (d.date ? $("#ck-weight") : $("#ck-date")).focus(); return; }
    if (reading) { try { await reading; } catch (x) { /* handled in the change listener */ } }   // photo still being resized
    const entry = { id: Date.now().toString(36), date: d.date, weight: +d.weight, waist: d.waist ? +d.waist : null, hips: d.hips ? +d.hips : null, notes: (d.notes || "").trim(), photo: pending };
    checks.push(entry);
    checks.sort((a, b) => a.date.localeCompare(b.date));
    try { await store.putChecks(user.email, checks); }
    catch (x) { checks = checks.filter(c => c !== entry); toast("Could not save — this browser's storage is full or blocked."); return; }
    f.reset(); pending = null; prev.hidden = true; prev.removeAttribute("src"); empty.hidden = false;
    $('#f-check [name="date"]').value = localDay();
    render(); toast("Check-in saved");
  });

  /* ---------------- render ---------------- */
  function render() {
    // trial
    const used = Math.floor((Date.now() - user.created) / 864e5), left = Math.max(0, TRIAL_DAYS - used);
    $(".trial-days").textContent = left;
    requestAnimationFrame(() => $(".ring .fg").style.strokeDashoffset = 327 * (1 - left / TRIAL_DAYS));
    $(".trial-banner").hidden = left > 0;
    // KPIs
    const first = checks[0], last = checks[checks.length - 1];
    const diff = (k, unit) => { if (!first || checks.length < 2 || first[k] == null || last[k] == null) return "—"; const v = +(last[k] - first[k]).toFixed(1); return (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v) + " " + unit; };
    const kw = $(".k-weight"), kwa = $(".k-waist");
    kw.textContent = diff("weight", "kg"); kwa.textContent = diff("waist", "cm");
    kw.classList.toggle("good", kw.textContent.startsWith("−")); kwa.classList.toggle("good", kwa.textContent.startsWith("−"));
    $(".k-count").textContent = checks.length;
    $(".k-week").textContent = first ? Math.floor((parseDay(last.date) - parseDay(first.date)) / (7 * 864e5)) + 1 : 1;
    drawChart(); renderCompare(); renderTimeline();
  }

  $$(".seg button").forEach(b => b.addEventListener("click", () => {
    metric = b.dataset.metric;
    $$(".seg button").forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", String(x === b)); });
    drawChart();
  }));

  let chartTween = null;
  function drawChart() {
    const c = $("#chart"), ctx = c.getContext("2d"), dpr = Math.min(devicePixelRatio || 1, 2);
    const W = c.clientWidth, H = c.clientHeight; if (!W || !H) return;
    c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (chartTween) { chartTween.kill(); chartTween = null; }
    const pts = checks.filter(x => x[metric] != null);
    const unit = metric === "weight" ? "kg" : "cm";
    c.setAttribute("aria-label", pts.length ? `${metric} chart: ${pts.map(p => `${p.date} ${p[metric]} ${unit}`).join(", ")}` : "Progress chart — no data yet");
    ctx.font = "400 11px 'JetBrains Mono', ui-monospace, monospace"; ctx.fillStyle = "rgba(10,10,10,.5)";
    if (pts.length < 2) { ctx.textAlign = "center"; ctx.fillText("ADD 2+ CHECK-INS TO SEE YOUR CHART", W / 2, H / 2); return; }
    const vals = pts.map(p => p[metric]), min = Math.min(...vals) - 1, max = Math.max(...vals) + 1;
    const pad = { l: 44, r: 16, t: 16, b: 30 };
    const X = i => pad.l + i / (pts.length - 1) * (W - pad.l - pad.r), Y = v => pad.t + (1 - (v - min) / (max - min)) * (H - pad.t - pad.b);
    ctx.strokeStyle = "rgba(10,10,10,.08)"; ctx.lineWidth = 1; ctx.textAlign = "right";
    for (let i = 0; i <= 4; i++) { const v = min + (max - min) * i / 4, y = Y(v); ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke(); ctx.fillText(v.toFixed(0), pad.l - 8, y + 4); }
    ctx.textAlign = "center"; pts.forEach((p, i) => { if (pts.length < 9 || i % Math.ceil(pts.length / 8) === 0) ctx.fillText(p.date.slice(5), X(i), H - 8); });
    const draw = prog => {
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, pad.l + (W - pad.l) * prog, H); ctx.clip();
      const g = ctx.createLinearGradient(0, pad.t, 0, H - pad.b); g.addColorStop(0, "rgba(10,10,10,.12)"); g.addColorStop(1, "rgba(10,10,10,0)");
      ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(X(i), Y(p[metric])) : ctx.moveTo(X(i), Y(p[metric])));
      ctx.lineTo(X(pts.length - 1), H - pad.b); ctx.lineTo(X(0), H - pad.b); ctx.fillStyle = g; ctx.fill();
      ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(X(i), Y(p[metric])) : ctx.moveTo(X(i), Y(p[metric])));
      ctx.strokeStyle = "#0a0a0a"; ctx.lineWidth = 2; ctx.lineJoin = "round"; ctx.stroke();
      pts.forEach((p, i) => {
        const lastPt = i === pts.length - 1;
        ctx.beginPath(); ctx.arc(X(i), Y(p[metric]), lastPt ? 6 : 3.5, 0, Math.PI * 2);
        ctx.fillStyle = lastPt ? "#fff" : "#0a0a0a"; ctx.fill();
        if (lastPt) { ctx.strokeStyle = "#0a0a0a"; ctx.lineWidth = 2; ctx.stroke(); }
      });
      ctx.restore();
    };
    if (window.gsap && !reduce) { const o = { p: 0 }; chartTween = gsap.to(o, { p: 1, duration: 1.2, ease: "power3.out", onUpdate: () => { ctx.clearRect(pad.l, 0, W, H - pad.b + 2); draw(o.p); } }); }
    else draw(1);
  }

  function renderCompare() {
    const withPhoto = checks.filter(c => c.photo);
    const a = $("#cmp-a"), b = $("#cmp-b"), ba = $(".ba.cmp");
    const opts = withPhoto.map(c => `<option value="${esc(c.id)}">${esc(c.date)} · ${esc(c.weight)} kg</option>`).join("");
    a.innerHTML = opts; b.innerHTML = opts;
    $(".cmp-empty").hidden = withPhoto.length > 0;
    ba.hidden = withPhoto.length === 0;
    if (withPhoto.length) { a.value = withPhoto[0].id; b.value = withPhoto[withPhoto.length - 1].id; }
    const upd = () => {
      const ca = withPhoto.find(c => c.id === a.value), cb = withPhoto.find(c => c.id === b.value);
      const bi = $(".cmp .before"), ai = $(".cmp .after");
      if (ca) bi.src = ca.photo; else bi.removeAttribute("src");
      if (cb) ai.src = cb.photo; else ai.removeAttribute("src");
      $(".cmp-la").textContent = ca ? ca.date : "—"; $(".cmp-lb").textContent = cb ? cb.date : "—";
    };
    a.onchange = upd; b.onchange = upd;
    upd();
  }

  function renderTimeline() {
    const tl = $(".timeline"); $(".empty").hidden = checks.length > 0;
    tl.innerHTML = checks.slice().reverse().map(c => `
      <div class="tl" data-id="${esc(c.id)}">
        <div class="ph">${c.photo ? `<img src="${c.photo}" alt="Progress photo ${esc(c.date)}" loading="lazy">` : "NN"}</div>
        <div class="meta"><b>${esc(c.weight)} kg</b><span class="mono">${esc(c.date)}${c.waist ? " · " + esc(c.waist) + " cm" : ""}${c.hips ? " · hips " + esc(c.hips) : ""}</span>${c.notes ? `<span>${esc(c.notes)}</span>` : ""}</div>
        <button class="del" type="button" aria-label="Delete check-in from ${esc(c.date)}">✕</button>
      </div>`).join("");
    $$(".tl .del", tl).forEach(btn => btn.addEventListener("click", async () => {
      const id = btn.closest(".tl").dataset.id;
      if (!confirm("Delete this check-in? This can't be undone.")) return;
      checks = checks.filter(c => c.id !== id); await store.putChecks(user.email, checks); render(); toast("Check-in deleted");
    }));
  }
  let rt;
  addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => user && drawChart(), 150); });
})();
