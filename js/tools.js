/* Practice, Design Lab and Cheatsheets pages. */
(() => {
  const D = BP.DATA;
  if (!D) return;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem("bp:" + k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem("bp:" + k, JSON.stringify(v)); } catch {} },
  };
  const P = {
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M10 2h4"/>', sigma: '<path d="M18 7V4H6l6 8-6 8h12v-3"/>',
    heartPulse: '<path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z"/><path d="M3.2 12h3.3l2-3 3 5 2-2h3.3"/>',
    gauge: '<path d="m12 14 4-4"/><path d="M3.3 19a10 10 0 1 1 17.4 0"/>', zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z"/>',
    database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5"/><path d="M3 12a9 3 0 0 0 18 0"/>',
    layers: '<path d="m12 2 10 5-10 5L2 7l10-5Z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>', split: '<path d="M16 3h5v5M8 3H3v5M12 22v-8.3a4 4 0 0 0-1.2-2.9L3 3M21 3l-7.8 7.8"/>',
    inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.7 1.1Z"/>',
    code: '<path d="m16 18 6-6-6-6M8 6l-6 6 6 6"/>', listChecks: '<path d="m3 17 2 2 4-4M3 7l2 2 4-4M13 6h8M13 12h8M13 18h8"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.7 9a1 1 0 0 1-.7 0C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.2-2.7a1.2 1.2 0 0 1 1.6 0C14.5 3.8 17 5 19 5a1 1 0 0 1 1 1Z"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>', dollar: '<path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
    cpu: '<rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/><path d="M15 2v2M15 20v2M2 15h2M2 9h2M20 15h2M20 9h2M9 2v2M9 20v2"/>',
    rocket: '<path d="M4.5 16.5c-1.5 1.3-2 5-2 5s3.7-.5 5-2c.7-.8.7-2.1-.1-2.9a2.2 2.2 0 0 0-2.9-.1ZM12 15l-3-3a22 22 0 0 1 2-3.9A12.9 12.9 0 0 1 22 2c0 2.7-.8 7.5-6 11a22.4 22.4 0 0 1-4 2Z"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>', signpost: '<path d="M12 3v3M18.5 13h-13L2 9.5 5.5 6h13L22 9.5ZM12 13v8"/>',
    bot: '<path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2M20 14h2M15 13v2M9 13v2"/>',
    flask: '<path d="M10 2v7.5L4.3 19A2 2 0 0 0 6 22h12a2 2 0 0 0 1.7-3L14 9.5V2M8.5 2h7M7 16h10"/>', route: '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
    check: '<path d="M20 6 9 17l-5-5"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>', arrow: '<path d="M5 12h14M12 5l7 7-7 7"/>', reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    printer: '<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 9V3h12v6"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
  };
  const ic = (n, s = 16) => !P[n] && BP.icon ? BP.icon(n, s) : `<svg class="i" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || P.layers}</svg>`;

  let host = null;
  // regroup questions by this course's modules
  const QM = {};
  Object.values(BP.DATA.Q).flat().forEach((q) => { const m = (BP.MODULES.find((m) => m.lessons.some(([id]) => id === q.l)) || BP.MODULES[0]).id; (QM[m] = QM[m] || []).push(q); });
  const MODS = BP.MODULES.filter((m) => QM[m.id]).map((m) => [m.id, m.title]);
  const review = (l, txt) => BP.lessonReady(l) ? `<a href="#/learn/${l}/1">${txt}</a>` : `<span class="bpx__muted">${txt} · lesson coming soon</span>`;
  const head = (eyebrow, title, sub, right = "") => `<div class="bpx__head"><div><div class="bpx__eyebrow">${eyebrow}</div><h1 class="bpx__title">${title}</h1><p class="bpx__sub">${sub}</p></div>${right}</div>`;

  const { n: N, e: E, f: F } = BP.S;
  let stg = null;
  const newStage = (el) => { if (stg) stg.destroy(); stg = BP.Stage(el); return stg; };
  const done = () => { if (stg) { stg.destroy(); stg = null; } };
  const mod = (id) => BP.MODULES.find((m) => m.id === id);

  // ---------------------------------------------------------------- Practice
  const best = () => store.get("pq:best", {});
  let pSec = null;
  function practiceBoard() {
    const b = best(), total = Object.values(QM).reduce((n, a) => n + a.length, 0), got = Object.values(b).reduce((n, v) => n + (v || 0), 0);
    const secs = (BP.SECTIONS || [{ id: "all", title: "All", icon: "layers", mods: MODS.map(([id]) => id) }]).map((x) => ({ ...x, mods: x.mods.filter((id) => QM[id]) })).filter((x) => x.mods.length);
    pSec = pSec || BP.store.get("psec") || secs[0].id;
    const S = secs.find((x) => x.id === pSec) || secs[0], n = S.mods.length;
    const cols = n <= 3 ? n : n === 4 ? 2 : n <= 6 || n === 9 ? 3 : n === 10 ? 5 : 4, rows = Math.max(2, Math.ceil(n / cols));
    host.innerHTML = `<div class="page1">
      <div class="deck__bar"><h1 class="page1__title">Practice</h1><nav class="secs" role="tablist">${secs.map((x) => `<button role="tab" title="${esc(x.title)}" data-psec="${x.id}" class="${x.id === S.id ? "is-on" : ""}">${BP.icon(x.icon, 14)}<span>${esc(x.title)}</span></button>`).join("")}</nav><span class="page1__stat">${ic("check", 14)} ${got} / ${total}</span></div>
      <div class="board board--tiles board--sec" style="--cols:${cols};--rows:${rows}">${S.mods.map((id) => { const m = mod(id), qs = QM[id], s = b[id] || 0, full = s === qs.length;
        return `<a class="tile tint-${m.tint} ${full ? "is-full" : ""}" href="#/practice/${id}">
          <span class="tile__num">${qs.length} Q</span>${full ? `<span class="tile__star">${ic("check", 13)}</span>` : ""}${BP.modArt(m)}
          <b>${esc(m.title)}</b><span class="tile__bar"><i style="width:${(s / qs.length) * 100}%"></i></span></a>`; }).join("")}</div></div>`;
    host.querySelectorAll("[data-psec]").forEach((el) => el.addEventListener("click", () => { pSec = el.dataset.psec; BP.store.set("psec", pSec); practiceBoard(); }));
  }
  function practiceQuiz(id) {
    const m = mod(id), qs = QM[id], picks = [];
    let i = 0;
    host.innerHTML = `<div class="page1 tint-${m.tint}">
      <div class="deck__bar"><a class="back" href="#/practice">${ic("arrow", 14).replace("<svg", '<svg style="transform:scaleX(-1)"')} All quizzes</a>
        <h2><span class="mod__icon">${BP.icon(m.icon, 17)}</span>${esc(m.title)}</h2><span class="pebbles" id="pb"></span></div>
      <div class="quiz">
        <section class="qcard" id="qc" aria-live="polite"></section>
        <aside class="quiz__side"><div class="peek stage" id="qs" data-panel="off"></div><div class="quiz__cap" id="qcap"></div></aside>
      </div></div>`;
    const S = newStage($("#qs"));
    let shown = null;
    const side = (lid) => {
      if (!BP.LESSONS[lid] || lid === shown) return; shown = lid;
      S.show(BP.LESSONS[lid].steps[0].s);
      $("#qcap").innerHTML = `<small>From the lesson</small><a href="#/learn/${lid}/1">${esc(BP.lessonTitle(lid))} ${ic("arrow", 14)}</a>`;
    };
    const pebbles = () => { $("#pb").innerHTML = qs.map((q, k) => `<i class="${k === i ? "cur " : ""}${picks[k] == null ? "" : picks[k] === q.a ? "ok" : "bad"}"></i>`).join(""); };
    const score = () => qs.reduce((n, q, k) => n + (picks[k] === q.a ? 1 : 0), 0);
    function question() {
      const q = qs[i], p = picks[i], ans = p != null;
      pebbles(); side(q.l);
      $("#qc").innerHTML = `<small class="qcard__n">${i + 1} / ${qs.length}</small><h3>${esc(q.q)}</h3>
        <div class="qopts">${q.o.map((o, k) => `<button class="qopt ${ans && k === q.a ? "ok" : ""} ${ans && k === p && k !== q.a ? "bad" : ""}" data-k="${k}" ${ans ? "disabled" : ""}><b>${"ABCD"[k]}</b><span>${esc(o)}</span></button>`).join("")}</div>
        <div class="qwhy ${ans ? (p === q.a ? "ok" : "bad") : ""}">${ans ? `<b>${p === q.a ? "Correct" : "Not quite"}</b> ${esc(q.e)}` : ""}</div>
        <div class="qfoot"><button class="icon-btn" id="qb" ${i ? "" : "disabled"} aria-label="Previous"><span class="flip">${BP.icon("chevron", 15)}</span></button>
          <button class="btn btn--primary" id="qn" ${ans ? "" : "disabled"}>${i === qs.length - 1 ? "Finish" : "Next"} ${BP.icon("chevron", 15)}</button></div>`;
      $("#qc").querySelectorAll("[data-k]").forEach((b) => b.addEventListener("click", () => pick(+b.dataset.k)));
      $("#qb").addEventListener("click", back); $("#qn").addEventListener("click", fwd);
    }
    const pick = (k) => { if (picks[i] != null || i >= qs.length) return; picks[i] = k; question(); };
    const back = () => { if (i > 0 && i <= qs.length) { i = Math.min(i, qs.length) - 1; question(); } };
    const fwd = () => { if (i >= qs.length || picks[i] == null) return; i++; i >= qs.length ? result() : question(); };
    function result() {
      const sc = score(), b = best(); b[id] = Math.max(b[id] || 0, sc); store.set("pq:best", b);
      pebbles();
      const miss = qs.filter((q, k) => picks[k] !== q.a);
      const nextMod = MODS[(MODS.findIndex(([x]) => x === id) + 1) % MODS.length][0];
      $("#qc").innerHTML = `<div class="medal"><span>${sc}</span><small>/ ${qs.length}</small></div>
        <h3 class="medal__msg">${sc === qs.length ? "Perfect." : sc >= qs.length * 0.7 ? "Solid." : "Worth another pass."}</h3>
        ${miss.length ? `<div class="misses">${miss.map((q) => `<a href="#/learn/${q.l}/1"><span>${esc(q.q)}</span>${ic("arrow", 14)}</a>`).join("")}</div>` : ""}
        <div class="qfoot"><button class="btn" id="qa">${ic("reset", 14)} Try again</button><a class="btn btn--primary" href="#/practice/${nextMod}">Next quiz ${BP.icon("chevron", 15)}</a></div>`;
      $("#qa").addEventListener("click", () => { picks.length = 0; i = 0; question(); });
      if (miss[0]) side(miss[0].l);
    }
    question();
    const key = (ev) => {
      if (ev.target.closest("input, textarea")) return;
      const k = "1234".indexOf(ev.key) >= 0 ? "1234".indexOf(ev.key) : "abcd".indexOf(ev.key.toLowerCase());
      if (k >= 0 && ev.key.length === 1 && i < qs.length && k < qs[i].o.length) pick(k);
      else if (ev.key === "Enter" || ev.key === "ArrowRight") fwd();
      else if (ev.key === "ArrowLeft") back();
    };
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("keydown", key); done(); };
  }

  // ---------------------------------------------------------------- Design Lab
  const SCEN = [
    { id: "url", name: "URL shortener", brief: "Redirect billions of clicks. Mostly reads; must be fast and always up.",
      req: { peak: 20000, write: 0.02, p95: 100, avail: 99.99, storageTB: 6, staticShare: 0 }, needs: { cache: 1, rateLimit: 1 } },
    { id: "feed", name: "Photo feed", brief: "Post photos, scroll a feed. Media is huge; fan-out happens in the background.",
      req: { peak: 50000, write: 0.05, p95: 250, avail: 99.95, storageTB: 600, mediaShare: 0.98, staticShare: 0.6 }, needs: { cdn: 1, objectStore: 1, queue: 1, cache: 1 } },
    { id: "chat", name: "Chat app", brief: "Real-time messages, stored for history, in order per conversation.",
      req: { peak: 30000, write: 0.4, p95: 150, avail: 99.95, storageTB: 60, staticShare: 0.1 }, needs: { queue: 1, realtime: 1 } },
    { id: "rag", name: "AI assistant", brief: "Answer customers from 50,000 help articles, with citations.",
      req: { peak: 60, write: 0.05, p95: 2500, avail: 99.9, storageTB: 1, staticShare: 0.2, ai: 1, hosted: 1 }, needs: { vector: 1, search: 1, gateway: 1, rateLimit: 1 } },
    { id: "llm", name: "LLM API", brief: "Serve an open model to developers. Spiky traffic; GPUs are the big cost.",
      req: { peak: 200, write: 0.01, p95: 1200, avail: 99.9, storageTB: 2, staticShare: 0, ai: 1, selfHost: 1 }, needs: { gateway: 1, rateLimit: 1, gpus: 1 } },
  ];
  const DEF = { cdn: 0, lb: 0, servers: 1, cache: 0, replicas: 0, shards: 1, queue: 0, objectStore: 0, search: 0, vector: 0, gateway: 0, gpus: 0, rateLimit: 0, multiAZ: 0, monitoring: 0, realtime: 0 };
  const LAB = { scen: store.get("lab:scen", "url"), st: store.get("lab:st", {}) };
  const st = () => (LAB.st[LAB.scen] = { ...DEF, ...(LAB.st[LAB.scen] || {}) });
  const fmt = (n) => n >= 1e6 ? (n / 1e6).toFixed(1) + "M" : n >= 1e4 ? Math.round(n / 1e3) + "k" : n >= 1e3 ? (n / 1e3).toFixed(1) + "k" : String(Math.round(n));
  const money = (n) => "$" + (n >= 1e6 ? (n / 1e6).toFixed(2) + "M" : n >= 1e4 ? Math.round(n / 1e3) + "k" : Math.round(n).toLocaleString("en-US"));
  const ms = (v) => v >= 1000 ? (v / 1000).toFixed(1) + " s" : Math.round(v) + " ms";
  const pct = (u) => `${Math.round(u * 100)}%`;

  function simulate(sc, s) {
    const r = sc.req, out = {};
    const cdnOff = s.cdn ? (r.staticShare || 0) * 0.9 : 0;
    const dyn = r.peak * (1 - cdnOff);
    const SRV = r.ai ? 400 : 1000;
    out.srvUtil = dyn / (s.servers * SRV);
    out.readsRaw = dyn * (1 - r.write) * (r.ai ? 0.3 : 1); const reads = out.readsRaw * (s.cache ? 0.12 : 1);
    const writes = dyn * r.write * (s.queue ? 0.6 : 1);
    out.readUtil = reads / ((5000 + s.replicas * 5000) * s.shards); out.writeUtil = writes / (1500 * s.shards);
    out.storageUtil = r.storageTB * (s.objectStore ? 1 - (r.mediaShare || 0) : 1) / (4 * s.shards);
    const q = (u) => (u >= 1 ? 8 : 1 / (1 - Math.min(u, 0.95)));
    let p95 = 25 * q(out.srvUtil) + (s.cache ? 6 : 30 * q(Math.max(out.readUtil, out.writeUtil)));
    if (r.staticShare && !s.cdn) p95 += 60;
    if (s.multiAZ) p95 += 2;
    out.gpuUtil = 0; out.llmCost = 0;
    if (r.ai) {
      const llmRps = r.peak * (s.gateway ? 0.75 : 1);
      if (r.selfHost || s.gpus > 0) { out.gpuUtil = s.gpus ? llmRps / (s.gpus * 5) : 9; p95 += 700 * q(out.gpuUtil); }
      else { p95 += 1100; out.llmCost = (llmRps / 3) * 2.6e6 * 0.002; }
      if (s.vector || s.search) p95 += 120;
      if (s.vector && s.search) p95 += 60;
    }
    out.p95 = p95;
    let avail = (s.servers >= 2 && s.lb ? 0.9995 : 0.99) * (s.replicas >= 1 ? 0.9999 : 0.999) * (s.cache && !s.multiAZ ? 0.9999 : 1) * (s.multiAZ ? 1.0004 : 1);
    if (r.ai && s.gateway) avail *= 1.0005; else if (r.ai) avail *= 0.999;
    out.avail = Math.min(avail, 0.99995) * 100;
    out.cost = s.servers * (r.ai ? 220 : 150) + s.lb * 25 + s.cdn * (r.staticShare ? 1500 : 200) + s.cache * 300 + (s.shards * (1 + s.replicas)) * 450
      + s.queue * 150 + s.objectStore * (r.storageTB * (r.mediaShare || 0.5) * 23) + s.search * 600 + s.vector * 400 + s.gateway * 150 + s.gpus * 1800 + s.rateLimit * 50 + s.monitoring * 300 + s.realtime * 400;
    if (s.multiAZ) out.cost *= 1.35;
    out.cost += out.llmCost;
    out.dbUtil = Math.max(out.readUtil, out.writeUtil);
    out.busiest = Math.max(out.srvUtil, out.dbUtil, out.gpuUtil, out.storageUtil);
    // checks: [ok, short label, what to do]
    const C = out.checks = [], need = sc.needs, add = (ok, t, fix) => C.push([!!ok, t, fix]);
    add(out.srvUtil < 0.7, `Servers ${pct(out.srvUtil)}`, "Add app servers until peak is under 70%.");
    if (s.servers > 1) add(s.lb, "Load balancer", "Put a load balancer in front of the servers.");
    add(out.readUtil < 0.8, `DB reads ${pct(out.readUtil)}`, "Add a cache or read replicas.");
    add(out.writeUtil < 0.8, `DB writes ${pct(out.writeUtil)}`, "Shard the database or queue the writes.");
    add(out.storageUtil < 0.8, `Storage ${pct(out.storageUtil)}`, r.mediaShare && !s.objectStore ? "Move media to object storage." : "Add shards to spread the data.");
    add(out.p95 <= r.p95, `Latency ${ms(out.p95)}`, "Find the slow hop: busy servers, uncached reads, no CDN or GPUs.");
    add(out.avail >= r.avail, `Uptime ${out.avail.toFixed(2)}%`, "Remove single points of failure: 2+ servers with a load balancer, a replica, 2 zones.");
    if (need.cdn) add(s.cdn, "CDN", "Serve images and video from a CDN.");
    if (need.objectStore) add(s.objectStore, "Object storage", "Keep media in object storage, not the database.");
    if (need.queue) add(s.queue, "Queue", sc.id === "chat" ? "Deliver messages through a queue." : "Do the fan-out in background workers.");
    if (need.realtime) add(s.realtime, "WebSockets", "Add a WebSocket gateway so the server can push messages.");
    if (need.cache) add(s.cache, "Cache", "Cache the hot items.");
    if (need.rateLimit) add(s.rateLimit, "Rate limit", "Rate-limit the public API.");
    if (need.vector) add(s.vector, "Vector index", "Add a vector index so the assistant can retrieve articles.");
    if (need.search) add(s.search, "Keyword search", "Add keyword search for exact terms like error codes.");
    if (need.gateway) add(s.gateway, "LLM gateway", "Route model calls through an LLM gateway.");
    if (need.gpus) add(s.gpus > 0 && out.gpuUtil < 0.8, s.gpus ? `GPUs ${pct(out.gpuUtil)}` : "GPUs", "Add GPUs until peak is under 80% (≈5 req/s each).");
    add(s.monitoring, "Monitoring", "Add monitoring — you can't fix what you can't see.");
    out.pass = C.filter((c) => c[0]).length;
    return out;
  }
  // the design, as a live clay scene
  function labScene(sc, s, o) {
    const r = sc.req, cols = [], state = (u) => (u >= 1 ? "hot" : u >= 0.7 ? "warn" : "ok"), tag = (u) => (u >= 1 ? { text: pct(u), tone: "bad" } : null);
    cols.push([["u", "users", "Clients", fmt(r.peak) + " req/s"]]);
    const edge = [];
    if (s.cdn) edge.push(["cdn", "cdn", "CDN"]);
    if (s.rateLimit) edge.push(["rl", "limiter", "Rate limiter"]);
    if (s.lb) edge.push(["lb", "lb", "Load balancer"]);
    if (edge.length) cols.push(edge);
    const app = [["app", "server", "App servers", pct(o.srvUtil), { count: s.servers, util: Math.min(o.srvUtil, 1), state: state(o.srvUtil), tag: tag(o.srvUtil) }]];
    if (s.realtime) app.push(["ws", "ws", "WebSockets"]);
    if (s.monitoring) app.push(["mon", "monitor", "Monitoring"]);
    cols.push(app);
    const data = [];
    if (s.cache) data.push(["cache", "cache", "Cache"]);
    data.push(["db", "db", "Database", (s.shards > 1 ? s.shards + " shards" : "") + (s.replicas ? (s.shards > 1 ? " · " : "") + "+" + s.replicas + " replica" + (s.replicas > 1 ? "s" : "") : "") || pct(o.dbUtil),
      { count: s.shards, util: Math.min(o.dbUtil, 1), state: state(Math.max(o.dbUtil, o.storageUtil)), tag: tag(Math.max(o.dbUtil, o.storageUtil)) }]);
    if (s.objectStore) data.push(["obj", "store", "Object storage"]);
    cols.push(data);
    const more = [];
    if (s.queue) more.push(["q", "queue", "Queue + workers"]);
    if (s.search) more.push(["srch", "search", "Keyword index"]);
    if (s.vector) more.push(["vec", "vector", "Vector index"]);
    if (s.gateway) more.push(["gw", "gateway", "LLM gateway"]);
    if (s.gpus) more.push(["gpu", "gpu", "GPUs", pct(o.gpuUtil), { count: s.gpus, util: Math.min(o.gpuUtil, 1), state: state(o.gpuUtil), tag: tag(o.gpuUtil) }]);
    else if (r.ai) more.push(["llm", "llm", r.selfHost ? "No GPUs" : "Hosted LLM", "", r.selfHost ? { state: "down" } : {}]);
    if (more.length) cols.push(more);
    const nodes = {};
    cols.forEach((col, ci) => col.forEach(([id, kind, label, sub, extra], k) => { nodes[id] = N(ci * 2.8, 3 + (k - (col.length - 1) / 2) * 2.3, kind, label, sub || "", extra || {}); }));
    const has = (id) => !!nodes[id], entry = ["u", ...["rl", "lb"].filter(has), "app"];
    const edges = [], flows = [];
    for (let k = 1; k < entry.length; k++) edges.push(E(entry[k - 1], entry[k]));
    const bad = o.srvUtil >= 1 ? "fail" : o.p95 > r.p95 ? "slow" : "req";
    flows.push(F(entry, bad, Math.min(3, 1 + r.peak / 20000), { back: bad !== "fail" }));
    if (has("cdn")) { edges.push(E("u", "cdn")); flows.push(F(["u", "cdn"], "req", 1.5, { back: true })); }
    if (has("ws")) { edges.push(E("u", "ws")); flows.push(F(["ws", "u"], "event", 1)); }
    if (has("mon")) edges.push(E("app", "mon", "async"));
    if (has("cache")) { edges.push(E("app", "cache")); flows.push(F(["app", "cache"], "req", 1.5, { back: true })); }
    edges.push(E("app", "db")); flows.push(F(["app", "db"], o.dbUtil >= 1 ? "fail" : "req", s.cache ? 0.5 : 1.4, { back: o.dbUtil < 1 }));
    if (has("obj")) { edges.push(E("app", "obj")); flows.push(F(["app", "obj"], "write", 0.6)); }
    if (has("q")) { edges.push(E("app", "q", "async")); flows.push(F(["app", "q"], "event", 1)); }
    if (has("srch")) { edges.push(E("app", "srch")); flows.push(F(["app", "srch"], "req", 0.8, { back: true })); }
    if (has("vec")) { edges.push(E("app", "vec")); flows.push(F(["app", "vec"], "req", 0.8, { back: true })); }
    const model = has("gpu") ? "gpu" : has("llm") ? "llm" : null;
    if (model) {
      const path = has("gw") ? ["app", "gw", model] : ["app", model];
      for (let k = 1; k < path.length; k++) edges.push(E(path[k - 1], path[k], model === "llm" && r.selfHost && k === path.length - 1 ? "cut" : undefined));
      if (!(model === "llm" && r.selfHost)) flows.push(F(path, "token", 1.4, { back: true }));
    } else if (has("gw")) edges.push(E("app", "gw"));
    const scene = { nodes, edges, flows };
    if (s.multiAZ) scene.zones = [{ around: ["app", "db"], label: "2 zones", bottom: 1 }];
    return scene;
  }
  const PARTS = [
    ["Edge", [["cdn", "CDN", "dns"], ["rateLimit", "Rate limiter", "limiter"], ["lb", "Load balancer", "lb"]]],
    ["Compute", [["servers", "App servers", "server", 1, 40], ["realtime", "WebSockets", "ws"], ["queue", "Queue + workers", "queue"]]],
    ["Data", [["cache", "Cache", "cache"], ["replicas", "Read replicas", "replica", 0, 5], ["shards", "Shards", "db", 1, 16], ["objectStore", "Object storage", "store"], ["search", "Keyword index", "search"]]],
    ["AI", [["vector", "Vector index", "vector"], ["gateway", "LLM gateway", "gateway"], ["gpus", "GPUs", "gpu", 0, 64]]],
    ["Run", [["multiAZ", "Two zones", "dns"], ["monitoring", "Monitoring", "monitor"]]],
  ];
  function renderLab(scenId) {
    if (scenId && SCEN.some((x) => x.id === scenId)) { LAB.scen = scenId; store.set("lab:scen", scenId); }
    const sc = SCEN.find((x) => x.id === LAB.scen) || SCEN[0], r = sc.req;
    host.innerHTML = `<div class="page1">
      <div class="deck__bar"><h1 class="page1__title">Design Lab</h1>
        <div class="tracks" role="tablist">${SCEN.map((x) => `<a role="tab" href="#/lab/${x.id}" aria-selected="${x.id === sc.id}">${esc(x.name)}</a>`).join("")}</div>
        <button class="icon-btn" id="dl-reset" title="Start over" aria-label="Start over">${ic("reset", 16)}</button></div>
      <div class="lab">
        <aside class="tray" id="tray"></aside>
        <section class="lab__main">
          <p class="lab__brief">${esc(sc.brief)}</p>
          <div class="meters" id="meters"></div>
          <div class="lab__stage stage" id="lab-stage" data-panel="off"></div>
          <div class="verdict" id="verdict"></div>
        </section>
      </div></div>`;
    const S = newStage($("#lab-stage"));
    const kindIcon = (k) => (BP.KINDS[k] || ["box"])[0];
    function update(first) {
      const s = st(), o = simulate(sc, s);
      $("#tray").innerHTML = PARTS.map(([g, items]) => `<div class="tray__g"><small>${g}</small>${items.map(([k, label, kind, min, max]) => {
        const isNum = min != null, on = s[k] > (isNum ? min : 0);
        return isNum
          ? `<div class="part ${on ? "is-on" : ""}"><span class="part__ic">${BP.icon(kindIcon(kind), 15)}</span><span>${label}</span><span class="stepper"><button data-n="${k}" data-d="-1" ${s[k] <= min ? "disabled" : ""} aria-label="Fewer ${label}">−</button><b>${s[k]}</b><button data-n="${k}" data-d="1" ${s[k] >= max ? "disabled" : ""} aria-label="More ${label}">+</button></span></div>`
          : `<button class="part ${on ? "is-on" : ""}" data-t="${k}" aria-pressed="${on}"><span class="part__ic">${BP.icon(kindIcon(kind), 15)}</span><span>${label}</span><i class="switch"></i></button>`;
      }).join("")}</div>`).join("");
      const lvl = (good, warn) => (good ? "good" : warn ? "warn" : "bad");
      $("#meters").innerHTML = [
        ["Latency", ms(o.p95), "goal " + ms(r.p95), lvl(o.p95 <= r.p95, o.p95 <= r.p95 * 1.5)],
        ["Uptime", o.avail.toFixed(2) + "%", "goal " + r.avail + "%", lvl(o.avail >= r.avail, o.avail >= r.avail - 0.05)],
        ["Busiest part", pct(o.busiest), "keep < 70%", lvl(o.busiest < 0.7, o.busiest < 1)],
        ["Cost", money(o.cost), "per month", ""],
      ].map(([t, v, g, c]) => `<div class="meter ${c}"><small>${t}</small><b>${v}</b><em>${g}</em></div>`).join("");
      const fail = o.checks.find((c) => !c[0]), all = o.checks.length;
      $("#verdict").innerHTML = `<div class="verdict__score ${o.pass === all ? "good" : ""}"><b>${o.pass}</b><small>/ ${all}</small></div>
        <div class="verdict__next">${fail ? `<small>Next fix</small><span>${esc(fail[2])}</span>` : `<small>Done</small><span>Ship it — every check passes.</span>`}</div>
        <div class="verdict__pills">${o.checks.map(([ok, t, fix]) => `<span class="pill ${ok ? "ok" : "no"}" title="${esc(ok ? t : fix)}">${ic(ok ? "check" : "x", 12)}${esc(t)}</span>`).join("")}</div>`;
      S.show(labScene(sc, s, o), first ? { instant: true } : undefined);
    }
    const save = () => { store.set("lab:st", LAB.st); update(); };
    $("#tray").addEventListener("click", (ev) => {
      const s = st(), t = ev.target.closest("[data-t]"), nb = ev.target.closest("[data-n]");
      if (t) { s[t.dataset.t] = s[t.dataset.t] ? 0 : 1; save(); }
      else if (nb && !nb.disabled) { s[nb.dataset.n] += +nb.dataset.d; save(); }
    });
    $("#dl-reset").addEventListener("click", () => { LAB.st[LAB.scen] = { ...DEF }; save(); });
    update(true);
    return done;
  }

  // ---------------------------------------------------------------- Cheatsheets
  const GT = { "System design": "blue", "Interviews": "amber", "Algorithms": "cyan", "Patterns": "teal", "AI engineering": "violet", "AI agents": "orange", "Machine learning": "green" };
  const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  function renderSheets(sel) {
    const groups = Object.keys(GT).filter((g) => D.SHEETS.some((s) => s.g === g));
    let cur = D.SHEETS.find((s) => slug(s.t) === sel) || D.SHEETS.find((s) => slug(s.t) === store.get("cs:sel", "")) || D.SHEETS[0];
    let g = cur.g, q = "";
    host.innerHTML = `<div class="page1">
      <div class="deck__bar"><h1 class="page1__title">Cheatsheets</h1>
        <div class="tracks" role="tablist">${groups.map((x) => `<button role="tab" data-g="${esc(x)}">${esc(x)}</button>`).join("")}</div>
        <div class="filter">${BP.icon("search", 16)}<input id="cs-q" type="search" placeholder="Search" aria-label="Search cheatsheets"></div>
        <button class="icon-btn" id="cs-print" title="Print all" aria-label="Print all">${ic("printer", 16)}</button></div>
      <div class="shelf">
        <nav class="shelf__list" id="cs-list" aria-label="Cheatsheets"></nav>
        <article class="reader" id="cs-read"></article>
      </div>
      <div class="cs__all">${D.SHEETS.map((s) => `<article class="cs__card"><h3>${esc(s.t)}</h3>${s.b}</article>`).join("")}</div></div>`;
    const list = () => {
      const qq = q.trim().toLowerCase();
      const items = D.SHEETS.filter((s) => (qq ? (s.t + " " + s.b.replace(/<[^>]+>/g, " ")).toLowerCase().includes(qq) : s.g === g));
      host.querySelectorAll("[data-g]").forEach((b) => b.setAttribute("aria-selected", !qq && b.dataset.g === g));
      $("#cs-list").innerHTML = items.map((s) => `<button class="sheet tint-${GT[s.g]} ${s === cur ? "is-on" : ""}" data-s="${esc(s.t)}"><span class="sheet__ic">${ic(s.i, 17)}</span><span>${esc(s.t)}</span></button>`).join("") || `<p class="empty">Nothing matches.</p>`;
    };
    const read = () => {
      const pool = D.SHEETS.filter((s) => s.g === cur.g), k = pool.indexOf(cur);
      const prev = pool[(k + pool.length - 1) % pool.length], nxt = pool[(k + 1) % pool.length];
      $("#cs-read").className = `reader tint-${GT[cur.g]}`;
      $("#cs-read").innerHTML = `<header><span class="reader__ic">${ic(cur.i, 22)}</span><div><small>${esc(cur.g)} · ${k + 1} / ${pool.length}</small><h2>${esc(cur.t)}</h2></div>
        <span class="bar__nav"><button class="icon-btn" data-go="${esc(prev.t)}" aria-label="Previous"><span class="flip">${BP.icon("chevron", 15)}</span></button><button class="icon-btn" data-go="${esc(nxt.t)}" aria-label="Next">${BP.icon("chevron", 15)}</button></span></header>
        <div class="reader__body cs__card">${cur.b}</div>`;
    };
    const open = (t) => { cur = D.SHEETS.find((s) => s.t === t) || cur; store.set("cs:sel", slug(cur.t)); if (!q) g = cur.g; list(); read(); };
    $("#cs-list").addEventListener("click", (ev) => { const b = ev.target.closest("[data-s]"); if (b) open(b.dataset.s); });
    $("#cs-read").addEventListener("click", (ev) => { const b = ev.target.closest("[data-go]"); if (b) open(b.dataset.go); });
    host.querySelectorAll("[data-g]").forEach((b) => b.addEventListener("click", () => { g = b.dataset.g; q = ""; $("#cs-q").value = ""; cur = D.SHEETS.find((s) => s.g === g); open(cur.t); }));
    $("#cs-q").addEventListener("input", (ev) => { q = ev.target.value; list(); });
    $("#cs-print").addEventListener("click", () => window.print());
    const key = (ev) => {
      if (ev.target.closest("input")) return;
      if (ev.key === "ArrowRight" || ev.key === "ArrowLeft") { const b = host.querySelectorAll("[data-go]")[ev.key === "ArrowRight" ? 1 : 0]; if (b) open(b.dataset.go); }
    };
    document.addEventListener("keydown", key);
    list(); read();
    return () => document.removeEventListener("keydown", key);
  }

  BP.tools = {
    practice(el, id) { host = el; done(); if (id && QM[id]) return practiceQuiz(id); practiceBoard(); },
    lab(el, id) { host = el; return renderLab(id); },
    sheets(el, id) { host = el; return renderSheets(id); },
  };
})();
