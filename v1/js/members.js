/* ==========================================================================
   Progress journal — DEMO implementation.
   Accounts and check-ins are stored in this browser (IndexedDB), so the demo
   works with no server. Production: swap the `store` object for a real backend
   (e.g. Supabase Auth + Postgres + Storage) — the UI code stays the same.
   ========================================================================== */
(() => {
  const localDay = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const TRIAL_DAYS = 180;
  const fa = () => document.documentElement.lang === "fa";

  /* ---------------- tiny IndexedDB key/value store ---------------- */
  const dbp = new Promise((res, rej) => {
    const r = indexedDB.open("nn-journal", 1);
    r.onupgradeneeded = () => { r.result.createObjectStore("users"); r.result.createObjectStore("checkins"); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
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
    if (crypto.subtle) {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("nn::" + text));
      return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
    }
    let h = 0; for (const c of text) h = (h * 31 + c.charCodeAt(0)) | 0; return "x" + h;
  }

  const toast = msg => { const t = $(".toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove("show"), 2600); };

  /* ---------------- image downscale (keeps storage small) ---------------- */
  const shrink = (file, max = 1100) => new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas"); c.width = img.width * s; c.height = img.height * s;
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      res(c.toDataURL("image/jpeg", .84)); URL.revokeObjectURL(img.src);
    };
    img.onerror = rej; img.src = URL.createObjectURL(file);
  });

  /* ---------------- auth ---------------- */
  let user = null, checks = [], metric = "weight";
  $$(".tabs button").forEach(b => b.addEventListener("click", () => {
    $$(".tabs button").forEach(x => x.classList.toggle("on", x === b));
    $$(".auth-form").forEach(f => f.classList.toggle("on", f.id === "f-" + b.dataset.tab));
  }));
  const err = (form, msg) => $(".err-msg", form).textContent = msg;

  $("#f-signup").addEventListener("submit", async e => {
    e.preventDefault(); const f = e.target, d = Object.fromEntries(new FormData(f));
    if (!d.name.trim() || !/^\S+@\S+\.\S+$/.test(d.email) || d.password.length < 6) return err(f, fa() ? "نام، ایمیل معتبر و رمز حداقل ۶ کاراکتری لازم است." : "Please enter your name, a valid email and a password of 6+ characters.");
    const email = d.email.trim().toLowerCase();
    if (await store.getUser(email)) return err(f, fa() ? "این ایمیل قبلاً ثبت شده است. وارد شوید." : "This email already has a journal — please log in.");
    const u = { name: d.name.trim(), email, pass: await hash(d.password), code: d.code || "", created: Date.now() };
    await store.putUser(u); login(u); toast(fa() ? "دفترچه‌ات ساخته شد! ۶ ماه رایگان 🎉" : "Journal created — 6 months free 🎉");
  });
  $("#f-login").addEventListener("submit", async e => {
    e.preventDefault(); const f = e.target, d = Object.fromEntries(new FormData(f));
    const u = await store.getUser((d.email || "").trim().toLowerCase());
    if (!u || u.pass !== await hash(d.password || "")) return err(f, fa() ? "ایمیل یا رمز اشتباه است." : "Wrong email or password.");
    login(u);
  });
  $("#demo-btn").addEventListener("click", async () => {
    const email = "demo@nastaran.fit";
    let u = await store.getUser(email);
    if (!u) {
      u = { name: "Sara", email, pass: await hash("demo123"), code: "NN-DEMO", created: Date.now() - 86 * 864e5 };
      await store.putUser(u);
      const base = [[72.0, 84, 104], [71.2, 83, 103.5], [70.6, 81.5, 103], [69.9, 80, 102], [69.0, 79, 101.5], [68.4, 78, 101], [67.6, 76.5, 100], [66.9, 75.5, 99.5], [66.0, 75, 99], [65.6, 74.5, 98.5], [65.1, 74, 98], [64.8, 73.5, 97.5]];
      const list = base.map(([w, wa, h], i) => ({ id: "d" + i, date: localDay(new Date(u.created + i * 7 * 864e5)), weight: w, waist: wa, hips: h, notes: i === 0 ? "Start! Week 1" : "", photo: i === 0 || i === 11 ? demoPhoto(i === 0 ? "WEEK 1" : "WEEK 12", i === 0) : null }));
      await store.putChecks(email, list);
    }
    login(u);
  });
  // generated placeholder "photo" for the demo (no real body photos are bundled)
  function demoPhoto(label, dark) {
    const c = document.createElement("canvas"); c.width = 600; c.height = 800; const x = c.getContext("2d");
    const g = x.createLinearGradient(0, 0, 600, 800);
    g.addColorStop(0, dark ? "#dccbff" : "#ff2e88"); g.addColorStop(1, dark ? "#c4aaff" : "#e0136f");
    x.fillStyle = g; x.fillRect(0, 0, 600, 800);
    x.fillStyle = "rgba(255,255,255,.5)";
    x.beginPath(); x.arc(300, 210, 70, 0, 7); x.fill();
    x.beginPath(); x.ellipse(300, 470, dark ? 135 : 112, 190, 0, 0, 7); x.fill();
    x.fillStyle = dark ? "#2b1030" : "#fff"; x.font = "800 86px Bricolage Grotesque, Arial Black"; x.textAlign = "center"; x.fillText(label, 300, 740);
    return c.toDataURL("image/jpeg", .85);
  }

  async function login(u) {
    user = u; sessionStorage.setItem("nn-user", u.email);
    checks = (await store.getChecks(u.email)).sort((a, b) => a.date.localeCompare(b.date));
    $("#auth").hidden = true; $("#dash").hidden = false;
    $(".u-name").textContent = u.name;
    $('#f-check [name="date"]').value = localDay();
    render();
    if (window.gsap) gsap.from(".dash-head, .kpi, .panel", { y: 40, opacity: 0, duration: 1, stagger: .06, ease: "power4.out" });
    scrollTo(0, 0);
  }
  $("#logout").addEventListener("click", () => { sessionStorage.removeItem("nn-user"); location.reload(); });
  (async () => { const e = sessionStorage.getItem("nn-user"); if (e) { const u = await store.getUser(e); if (u) login(u); } })();

  /* ---------------- check-in form ---------------- */
  const fInput = $('#f-check [name="photo"]'), prev = $(".drop-prev"), empty = $(".drop-empty");
  let pending = null;
  fInput.addEventListener("change", async () => {
    const file = fInput.files[0]; if (!file) return;
    pending = await shrink(file); prev.src = pending; prev.hidden = false; empty.hidden = true;
  });
  $("#f-check").addEventListener("submit", async e => {
    e.preventDefault(); const f = e.target, d = Object.fromEntries(new FormData(f));
    if (!d.date || !d.weight) { toast(fa() ? "تاریخ و وزن را وارد کن" : "Add a date and your weight"); return; }
    checks.push({ id: Date.now().toString(36), date: d.date, weight: +d.weight, waist: d.waist ? +d.waist : null, hips: d.hips ? +d.hips : null, notes: d.notes || "", photo: pending });
    checks.sort((a, b) => a.date.localeCompare(b.date));
    await store.putChecks(user.email, checks);
    f.reset(); pending = null; prev.hidden = true; empty.hidden = false;
    $('#f-check [name="date"]').value = localDay();
    render(); toast(fa() ? "چک‌این ذخیره شد 💪" : "Check-in saved 💪");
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
    const diff = (k, unit) => { if (!first || first[k] == null || last[k] == null || checks.length < 2) return "—"; const v = +(last[k] - first[k]).toFixed(1); return (v > 0 ? "+" : "") + v + " " + unit; };
    const kw = $(".k-weight"), kwa = $(".k-waist");
    kw.textContent = diff("weight", "kg"); kwa.textContent = diff("waist", "cm");
    kw.classList.toggle("good", kw.textContent.startsWith("-")); kwa.classList.toggle("good", kwa.textContent.startsWith("-"));
    $(".k-count").textContent = checks.length;
    $(".k-week").textContent = first ? Math.floor((Date.parse(last.date) - Date.parse(first.date)) / (7 * 864e5)) + 1 : 1;
    drawChart(); renderCompare(); renderTimeline();
  }

  $$(".seg button").forEach(b => b.addEventListener("click", () => { metric = b.dataset.metric; $$(".seg button").forEach(x => x.classList.toggle("on", x === b)); drawChart(); }));

  function drawChart() {
    const c = $("#chart"), ctx = c.getContext("2d"), dpr = Math.min(devicePixelRatio, 2);
    const W = c.clientWidth, H = c.clientHeight; c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const pts = checks.filter(x => x[metric] != null);
    ctx.font = "700 11px Montserrat"; ctx.fillStyle = "rgba(255,255,255,.4)";
    if (pts.length < 2) { ctx.textAlign = "center"; ctx.fillText(fa() ? "حداقل ۲ چک‌این لازم است" : "Add 2+ check-ins to see your chart", W / 2, H / 2); return; }
    const vals = pts.map(p => p[metric]), min = Math.min(...vals) - 1, max = Math.max(...vals) + 1;
    const pad = { l: 44, r: 16, t: 16, b: 30 };
    const X = i => pad.l + i / (pts.length - 1) * (W - pad.l - pad.r), Y = v => pad.t + (1 - (v - min) / (max - min)) * (H - pad.t - pad.b);
    ctx.strokeStyle = "rgba(255,255,255,.07)"; ctx.lineWidth = 1; ctx.textAlign = "right";
    for (let i = 0; i <= 4; i++) { const v = min + (max - min) * i / 4, y = Y(v); ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(W - pad.r, y); ctx.stroke(); ctx.fillText(v.toFixed(0), pad.l - 8, y + 4); }
    ctx.textAlign = "center"; pts.forEach((p, i) => { if (pts.length < 9 || i % Math.ceil(pts.length / 8) === 0) ctx.fillText(p.date.slice(5), X(i), H - 8); });
    const draw = prog => {
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, pad.l + (W - pad.l) * prog, H); ctx.clip();
      const g = ctx.createLinearGradient(0, pad.t, 0, H - pad.b); g.addColorStop(0, "rgba(255,46,136,.35)"); g.addColorStop(1, "rgba(255,46,136,0)");
      ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(X(i), Y(p[metric])) : ctx.moveTo(X(i), Y(p[metric])));
      ctx.lineTo(X(pts.length - 1), H - pad.b); ctx.lineTo(X(0), H - pad.b); ctx.fillStyle = g; ctx.fill();
      ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(X(i), Y(p[metric])) : ctx.moveTo(X(i), Y(p[metric])));
      ctx.strokeStyle = "#ff2e88"; ctx.lineWidth = 3; ctx.lineJoin = "round"; ctx.stroke();
      pts.forEach((p, i) => { ctx.fillStyle = i === pts.length - 1 ? "#fff" : "#ff2e88"; ctx.beginPath(); ctx.arc(X(i), Y(p[metric]), i === pts.length - 1 ? 6 : 3.5, 0, 7); ctx.fill(); });
      ctx.restore();
    };
    if (window.gsap) { const o = { p: 0 }; gsap.to(o, { p: 1, duration: 1.2, ease: "power3.out", onUpdate: () => { ctx.clearRect(pad.l, 0, W, H - pad.b + 2); draw(o.p); } }); } else draw(1);
  }

  function renderCompare() {
    const withPhoto = checks.filter(c => c.photo);
    const a = $("#cmp-a"), b = $("#cmp-b");
    const opts = withPhoto.map(c => `<option value="${c.id}">${c.date} · ${c.weight} kg</option>`).join("");
    a.innerHTML = opts; b.innerHTML = opts;
    if (withPhoto.length) { a.value = withPhoto[0].id; b.value = withPhoto[withPhoto.length - 1].id; }
    upd();
    function upd() {
      const ca = withPhoto.find(c => c.id === a.value), cb = withPhoto.find(c => c.id === b.value);
      $(".cmp .before").src = ca ? ca.photo : ""; $(".cmp .after").src = cb ? cb.photo : "";
      $(".cmp-la").textContent = ca ? ca.date : "—"; $(".cmp-lb").textContent = cb ? cb.date : "—";
    }
    a.onchange = upd; b.onchange = upd;
  }

  function renderTimeline() {
    const tl = $(".timeline"); $(".empty").hidden = checks.length > 0;
    tl.innerHTML = checks.slice().reverse().map(c => `
      <div class="tl" data-id="${c.id}">
        <div class="ph">${c.photo ? `<img src="${c.photo}" alt="Progress photo ${c.date}">` : "NN"}</div>
        <div class="meta"><b>${c.weight} kg</b><span>${c.date}${c.waist ? " · " + c.waist + " cm" : ""}</span>${c.notes ? `<span>${c.notes.replace(/</g, "&lt;")}</span>` : ""}</div>
        <button class="del" aria-label="Delete check-in">✕</button>
      </div>`).join("");
    $$(".tl .del", tl).forEach(btn => btn.addEventListener("click", async () => {
      const id = btn.closest(".tl").dataset.id;
      if (!confirm(fa() ? "این چک‌این حذف شود؟" : "Delete this check-in?")) return;
      checks = checks.filter(c => c.id !== id); await store.putChecks(user.email, checks); render();
    }));
  }
  addEventListener("resize", () => user && drawChart());
})();
