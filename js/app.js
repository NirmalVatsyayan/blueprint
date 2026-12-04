/* Blueprint app: routing, home, lesson player. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const store = BP.store = {
    get(k, d) { try { const v = localStorage.getItem("bp:" + k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem("bp:" + k, JSON.stringify(v)); } catch {} },
  };
  const view = $("#view");
  let stage = null, cleanup = null;

  // course index ---------------------------------------------------------
  const ORDER = [];
  BP.MODULES.forEach((m, mi) => m.lessons.forEach(([id, title], li) => ORDER.push({ id, title, mod: m, mi, li })));
  const meta = (id) => ORDER.find((o) => o.id === id);
  BP.lessonTitle = (id) => (meta(id) || {}).title || id;
  BP.lessonReady = (id) => !!BP.LESSONS[id];
  const done = () => store.get("done", {});
  const KIND = { context: ["Context", "slate"], concept: ["Concept", "blue"], problem: ["Problem", "rose"], fix: ["Fix", "green"], insight: ["Insight", "violet"], tradeoff: ["Trade-off", "amber"], recap: ["Recap", "slate"] };

  // theme ----------------------------------------------------------------
  const applyTheme = (t) => { document.documentElement.dataset.theme = t; $("#theme").innerHTML = BP.icon(t === "dark" ? "sun" : "moon", 17); };
  applyTheme(store.get("theme", matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
  $("#theme").addEventListener("click", () => { const t = document.documentElement.dataset.theme === "dark" ? "light" : "dark"; store.set("theme", t); applyTheme(t); });
  document.querySelectorAll("[data-icon]").forEach((el) => el.insertAdjacentHTML("afterbegin", BP.icon(el.dataset.icon, +el.dataset.size || 16)));

  // router ---------------------------------------------------------------
  function route() {
    if (cleanup) { cleanup(); cleanup = null; }
    if (stage) { stage.destroy(); stage = null; }
    const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
    const page = parts[0] || "home";
    document.querySelectorAll(".nav a").forEach((a) => a.classList.toggle("is-on", a.dataset.page === (page === "learn" || page === "m" ? "home" : page)));
    document.body.dataset.page = page;
    if (page === "learn" && BP.LESSONS[parts[1]]) lesson(parts[1], Math.max(1, +parts[2] || 1));
    else if (page === "practice") cleanup = BP.tools.practice(view, parts[1]) || null;
    else if (page === "lab") cleanup = BP.tools.lab(view, parts[1]) || null;
    else if (page === "sheets") cleanup = BP.tools.sheets(view, parts[1]) || null;
    else home(page === "m" ? parts[1] : null);
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);

  // home -----------------------------------------------------------------
  // small clay preview: the lesson's most distinctive objects (kinds rare across the course), left to right
  let RARE = null;
  function thumb(id) {
    const kindsOf = (L) => { const m = new Map(); L.steps.forEach((st) => Object.values((st.s || {}).nodes || {}).forEach((n) => { if (n && !m.has(n.kind)) m.set(n.kind, n); })); return m; };
    if (!RARE) { RARE = {}; Object.values(BP.LESSONS).forEach((L) => kindsOf(L).forEach((_, k) => { RARE[k] = (RARE[k] || 0) + 1; })); }
    let ns = [...kindsOf(BP.LESSONS[id]).values()].sort((a, b) => RARE[a.kind] - RARE[b.kind]).slice(0, 3).sort((a, b) => a.at[0] - b.at[0] || a.at[1] - b.at[1]);
    const xs = ns.length === 1 ? [130] : ns.length === 2 ? [80, 180] : [50, 130, 210];
    const objs = ns.map((n, k) => {
      const [icon, tint] = BP.KINDS[n.kind] || ["box", "blue"];
      const m = BP.sculpt.draw(n.kind, "clay-" + (n.tint || tint), "ok", icon);
      return `<g transform="translate(${xs[k]},52) scale(.72)"><ellipse class="node__shadow" cx="0" cy="${m.h / 2 + 4}" rx="${m.w / 2.2}" ry="6" filter="url(#blur6)"/>${m.svg}</g>`;
    }).join("");
    const rope = xs.length > 1 ? `<path class="thumb__rope" d="M${xs[0]},52 H${xs[xs.length - 1]}"/>` : "";
    return `<svg class="thumb" viewBox="0 0 260 100" aria-hidden="true">${rope}${objs}</svg>`;
  }
  // one clay object per module for its tile
  const MOD_ART = { web: ["dns"], scale: ["server"], data: ["db"], async: ["queue"], resilience: ["server", "down", "rose"], services: ["gateway"],
    security: ["secret"], delivery: ["monitor"], cases: ["doc"], ai: ["llm"], aifound: ["note"], ml: ["gpu"],
    patterns: ["iface"], architecture: ["layer", "ok", "cyan"], agents: ["agent", "ok", "orange"], agentic: ["pipeline", "ok", "rose"],
    dsa: ["data", "ok", "blue"], algos: ["object", "ok", "violet", "network"], sdalgos: ["index", "ok", "amber"], agentpatterns: ["agent", "ok", "teal"],
    "iv-blocks": ["server", "ok", "slate", "ruler"], "iv-apps": ["camera", "ok", "cyan"], "iv-market": ["payment", "ok", "amber"],
    "iv-lld": ["class", "ok", "green"], stability: ["sandbox", "ok", "green"], complexity: ["monitor", "ok", "amber", "trend"], evals: ["monitor", "ok", "rose", "target"], "iv-ai": ["model", "ok", "violet"],
    coding: ["class", "ok", "green", "code"], ml: ["object", "ok", "green", "flask"], "ml-algos": ["model", "ok", "amber", "chart"], "ml-dl": ["gpu", "ok", "violet"],
    "ml-cv": ["camera", "ok", "cyan"], "ml-nlp": ["object", "ok", "rose", "message"], "ml-ops": ["pipeline", "ok", "green"], math: ["object", "ok", "blue", "chart"], "search-tech": ["search", "ok", "violet"] };
  function modArt(m) {
    const [kind, st = "ok", tint, ico] = MOD_ART[m.id] || ["box"], [icon, t] = BP.KINDS[kind] || [m.icon, "blue"];
    const g = BP.sculpt.draw(kind, "clay-" + (tint || t), st, ico || (kind === "note" ? m.icon : icon));
    const extra = st === "down" ? BP.sculpt.crack(g.h) : "";
    return `<svg class="tile__art" viewBox="-60 -50 120 100" aria-hidden="true"><ellipse class="node__shadow" cx="2" cy="${g.h / 2 + 5}" rx="${g.w / 2.1}" ry="7" filter="url(#blur6)"/><g class="tile__obj ${st === "down" ? "is-down" : ""}">${g.svg}${extra}</g></svg>`;
  }
  BP.modArt = modArt; BP.thumb = thumb; BP.lessonMeta = meta;
  function home(openMod) {
    const d = done(), ready = ORDER.filter((o) => BP.LESSONS[o.id]);
    const last = store.get("last", null), lastL = last && BP.LESSONS[last.id] ? last : null;
    const first = ready.find((o) => !d[o.id]) || ready[0];
    const next = lastL || { id: first.id, step: 1 };
    view.innerHTML = `
      <section class="deck">
        <aside class="deck__side">
          <h1>Learn system design by <em>watching it work</em>.</h1>
          <div class="peek stage" id="peek" data-panel="off"></div>
          <div class="peek__cap" id="cap"></div>
        </aside>
        <section class="deck__main">
          <div class="deck__bar" id="bar"></div>
          <div class="board" id="board"></div>
        </section>
      </section>`;
    stage = BP.Stage($("#peek"));
    // caption + play button for whatever is previewed
    let peekId = null, pt = 0;
    const cap = (id, isNext) => {
      const M = meta(id), L = BP.LESSONS[id];
      $("#cap").innerHTML = `<small class="tint-${M.mod.tint}">${BP.icon(M.mod.icon, 13)} ${esc(M.mod.title)} · ${L.steps.length} steps</small>
        <h3>${esc(L.title)}</h3><p>${esc(L.blurb)}</p>
        <a class="btn btn--primary btn--big" href="#/learn/${id}/${isNext ? next.step || 1 : 1}">${BP.icon("play", 16)} ${isNext ? (lastL ? "Continue" : "Start here") : "Play lesson"}</a>`;
    };
    const peek = (id, isNext) => {
      if (id === peekId) return; peekId = id; clearTimeout(pt);
      pt = setTimeout(() => { stage.show(BP.LESSONS[id].steps[0].s); cap(id, isNext); }, peekId ? 120 : 0);
    };
    const restPeek = () => peek(next.id, true);
    stage.show(BP.LESSONS[next.id].steps[0].s, { instant: true }); peekId = next.id; cap(next.id, true);

    const dots = (m) => `<span class="tile__dots">${m.lessons.map(([id]) => `<i class="${d[id] ? "on" : ""}"></i>`).join("")}</span>`;
    const card = (id, k) => { const M = meta(id), L = BP.LESSONS[id];
      return `<a class="lcard tint-${M.mod.tint} ${d[id] ? "is-done" : ""}" href="#/learn/${id}/1" data-peek="${id}">
        <div class="lcard__art">${thumb(id)}${d[id] ? `<span class="lcard__done">${BP.icon("check", 13)}</span>` : ""}</div>
        <div class="lcard__body"><small>${k} · ${L.steps.length} steps</small><h3>${esc(L.title)}</h3></div></a>`; };
    const search = `<div class="filter">${BP.icon("search", 16)}<input id="q" type="search" placeholder="Search lessons" aria-label="Search lessons"></div>`;

    // sections: the board shows one section's modules at a time, sized to fill the space evenly
    const secOf = (mid) => BP.SECTIONS.find((x) => x.mods.includes(mid)) || BP.SECTIONS[0];
    let sec = (openMod && secOf(openMod).id) || store.get("sec") || BP.SECTIONS[0].id;
    const fit = (n) => { const cols = n <= 3 ? n : n === 4 ? 2 : n <= 6 || n === 9 ? 3 : n === 10 ? 5 : 4; return { cols, rows: Math.max(2, Math.ceil(n / cols)) }; };
    function modules() {
      const S = BP.SECTIONS.find((x) => x.id === sec) || BP.SECTIONS[0], mods = S.mods.map((id) => BP.MODULES.find((m) => m.id === id));
      $("#bar").innerHTML = `<nav class="secs" role="tablist">${BP.SECTIONS.map((x) => `<button role="tab" title="${esc(x.title)}" data-sec="${x.id}" class="${x.id === S.id ? "is-on" : ""}" aria-selected="${x.id === S.id}">${BP.icon(x.icon, 14)}<span>${esc(x.title)}</span></button>`).join("")}</nav>`;
      const { cols, rows } = fit(mods.length);
      $("#board").className = "board board--tiles board--sec"; $("#board").style.cssText = `--cols:${cols};--rows:${rows}`;
      $("#board").innerHTML = mods.map((m, mi) => `<button class="tile tint-${m.tint}" data-mod="${m.id}" data-peek="${m.lessons[0][0]}">
        <span class="tile__num">${String(mi + 1).padStart(2, "0")}</span>${modArt(m)}
        <b>${esc(m.title)}</b><span class="tile__meta">${m.lessons.length} lessons ${dots(m)}</span></button>`).join("");
      document.querySelectorAll("[data-sec]").forEach((b) => b.addEventListener("click", () => { sec = b.dataset.sec; store.set("sec", sec); modules(); restPeek(); }));
      wire();
    }
    function module(id) {
      const mi = BP.MODULES.findIndex((m) => m.id === id), m = BP.MODULES[mi], N = m.lessons.length;
      const prev = BP.MODULES[(mi + BP.MODULES.length - 1) % BP.MODULES.length], nxt = BP.MODULES[(mi + 1) % BP.MODULES.length];
      store.set("sec", secOf(id).id);
      $("#bar").innerHTML = `<a class="back" href="#/">${BP.icon("left", 14)} ${esc(secOf(id).title)}</a>
        <h2 class="tint-${m.tint}"><span class="mod__icon">${BP.icon(m.icon, 17)}</span>${esc(m.title)}</h2>
        <span class="bar__nav"><a class="icon-btn" href="#/m/${prev.id}" title="${esc(prev.title)}" aria-label="Previous module"><span class="flip">${BP.icon("chevron", 15)}</span></a><a class="icon-btn" href="#/m/${nxt.id}" title="${esc(nxt.title)}" aria-label="Next module">${BP.icon("chevron", 15)}</a></span>`;
            $("#board").className = "board board--lessons";
      const cols = N <= 3 ? N : N === 4 ? 2 : N <= 6 || N === 9 ? 3 : N === 10 ? 5 : 4;
      $("#board").style.cssText = `--cols:${cols};--per:${Math.max(3, cols)}`;
      $("#board").innerHTML = m.lessons.map(([lid], k) => card(lid, k + 1)).join("");
      wire();
      peek(m.lessons[0][0]);
    }
    function results(q) {
      const hits = ORDER.filter((o) => (o.title + " " + o.mod.title).toLowerCase().includes(q)).slice(0, 12);
      $("#board").className = "board board--lessons";
      $("#board").style.cssText = `--cols:${Math.max(1, Math.min(hits.length, 4))};--per:4`;
      $("#board").innerHTML = hits.map((o) => card(o.id, o.li + 1)).join("") || `<p class="empty">Nothing matches “${esc(q)}”.</p>`;
      wire();
      if (hits[0]) peek(hits[0].id);
    }
    function wire() {
      document.querySelectorAll("#board [data-peek]").forEach((el) => {
        el.addEventListener("mouseenter", () => peek(el.dataset.peek));
        el.addEventListener("focus", () => peek(el.dataset.peek));
      });
      document.querySelectorAll("#board [data-mod]").forEach((el) => el.addEventListener("click", () => { location.hash = "#/m/" + el.dataset.mod; }));
      const q = $("#q");
      if (q && !q.dataset.wired) {
        q.dataset.wired = 1;
        q.closest(".filter").addEventListener("click", () => q.focus());
        q.addEventListener("input", () => { const v = q.value.trim().toLowerCase(); q.closest(".filter").classList.toggle("has-q", !!v); if (v) results(v); else { $("#board").style.cssText = ""; modules(); $("#q").focus(); } });
      }
    }
    $("#board").addEventListener("mouseleave", () => { if (!openMod) restPeek(); });
    const isMod = openMod && BP.MODULES.some((m) => m.id === openMod);
    $(".deck").classList.toggle("is-mod", !!isMod);
    if (isMod) module(openMod); else modules();
  }

  // lesson player --------------------------------------------------------
  function lesson(id, stepNo) {
    const L = BP.LESSONS[id], M = meta(id), mod = M.mod, steps = L.steps;
    let i = Math.min(stepNo, steps.length) - 1, prevM = null;
    const nextL = ORDER.slice(ORDER.indexOf(M) + 1).find((o) => BP.LESSONS[o.id]);
    view.innerHTML = `
      <div class="lesson">
        <header class="lhead">
          <a class="lhead__back" href="#/">${BP.icon("left", 14)} All lessons</a>
          <h1>${esc(L.title)}</h1>
          <span class="lhead__mod tint-${mod.tint}">${BP.icon(mod.icon, 13)} ${esc(mod.title)}</span>
        </header>
        <ol class="steps" id="steps">${steps.map((s, k) => `<li><button data-go="${k}"><b>${k + 1}</b><span>${esc(s.t)}</span></button></li>`).join("")}</ol>
        <div class="lgrid">
          <section class="stepcard" id="card" aria-live="polite"></section>
          <section class="diagram">
            <div class="stage" id="stage" data-panel="off"></div>
            <div class="stagebar">
              <div class="legend" id="legend"></div>
              <div class="stagebtns"><button class="icon-btn" id="replay" title="Replay" aria-label="Replay">${BP.icon("replay", 16)}</button><button class="icon-btn" id="pause" title="Pause" aria-label="Pause">${BP.icon("pause", 16)}</button></div>
            </div>
            <div class="caption" id="cap"></div>
          </section>
        </div>
      </div>`;
    stage = BP.Stage($("#stage"));
    $("#stage .scene__scroll").addEventListener("scroll", () => $("#stage").classList.add("is-swiped"), { once: true });
    const LEG = { req: "request", res: "response", write: "write", event: "check / signal", slow: "slow request", fail: "failed", token: "token" };
    function legend(sc) {
      const ks = new Set();
      (sc.flows || []).forEach((fl) => { ks.add(fl.kind || "req"); if (fl.back && fl.kind !== "fail") ks.add("res"); });
      $("#legend").innerHTML = [...ks].map((k) => `<span><i class="dot dot--${k}"></i>${LEG[k] || k}</span>`).join("");
    }
    function nums(m) {
      const was = Object.fromEntries((prevM || []).map((r) => [r[0], r[1]]));
      prevM = m;
      if (!m || !m.length) return "";
      return `<div class="nums">${m.map(([label, val, tone]) => {
        const ch = was[label] != null && was[label] !== val;
        return `<div class="num ${tone ? "tone-" + tone : ""} ${ch ? "is-changed" : ""}"><span>${esc(label)}</span><b>${esc(val)}</b>${ch ? `<s>${esc(was[label])}</s>` : ""}</div>`;
      }).join("")}</div>`;
    }
    function info(p) {
      if (!p) return "";
      return `<div class="info"><div class="info__title">${BP.icon(p.icon || "bulb", 14)} ${esc(p.title || "")}</div>${(p.lines || []).map((l) => {
        const k = l[0] === "~" ? "hi" : l[0] === "!" ? "bad" : "";
        return `<div class="info__line ${k}">${esc(k ? l.slice(1).trim() : l)}</div>`;
      }).join("")}</div>`;
    }
    // "What changed": compare this step's diagram with the previous one
    const STATE = { hot: "overloaded", down: "down", warn: "under strain", idle: "idle", ok: "healthy again" };
    function changes(a, b) {
      if (!a) return "";
      a = { ...a, nodes: a.nodes || {} }; b = { ...b, nodes: b.nodes || {} };
      // a brand-new picture (most nodes new or relabelled) has no meaningful "what changed"
      const ids = Object.keys(b.nodes), kept = ids.filter((id) => a.nodes[id] && a.nodes[id].label === b.nodes[id].label && a.nodes[id].kind === b.nodes[id].kind);
      if (ids.length >= 3 && kept.length * 2 < ids.length) return "";
      const out = [], lab = (sc, id) => (sc.nodes[id] && sc.nodes[id].label) || id;
      for (const id in b.nodes) {
        const x = a.nodes[id], y = b.nodes[id];
        if (!x) { out.push(["+", `${y.label} added`]); continue; }
        if ((x.state || "ok") !== (y.state || "ok")) out.push(["~", `${y.label}: ${STATE[y.state || "ok"]}`]);
        else if (y.tag && (!x.tag || x.tag.text !== y.tag.text)) out.push(["~", `${y.label}: ${y.tag.text}`]);
        else if ((x.count || 1) !== (y.count || 1)) out.push(["~", `${y.label}: ${x.count || 1} → ${y.count || 1}`]);
        else if (x.label !== y.label && x.kind === y.kind) out.push(["~", `${x.label} → ${y.label}`]);
        else if (x.kind !== y.kind) out.push(["~", `${x.label} → ${y.label}`]);
      }
      for (const id in a.nodes) if (!b.nodes[id]) out.push(["−", `${a.nodes[id].label} removed`]);
      const ek = (E) => Object.fromEntries((E || []).map(([p, q, o]) => [p + ">" + q, (o && o.style) || "sync"]));
      const ea = ek(a.edges), eb = ek(b.edges);
      for (const k in eb) {
        const [p, q] = k.split(">"); if (!a.nodes[p] || !a.nodes[q]) continue;
        if (!(k in ea)) out.push(["+", `${lab(b, p)} → ${lab(b, q)} connected`]);
        else if (ea[k] !== eb[k] && (eb[k] === "cut" || eb[k] === "off")) out.push(["−", `${lab(b, p)} → ${lab(b, q)} ${eb[k] === "cut" ? "broken" : "unused"}`]);
        else if (ea[k] !== eb[k] && (ea[k] === "cut" || ea[k] === "off")) out.push(["+", `${lab(b, p)} → ${lab(b, q)} back in use`]);
      }
      if (!out.length) return "";
      return `<div class="more"><div class="more__h">${BP.icon("refresh", 13)} What changed</div><ul class="delta">${out.slice(0, 5).map(([k, t]) => `<li class="d-${k === "+" ? "add" : k === "−" ? "rem" : "mod"}"><i>${k}</i>${esc(t)}</li>`).join("")}</ul></div>`;
    }
    function render(instant) {
      const s = steps[i], [kl, kt] = KIND[s.k] || KIND.concept, last = i === steps.length - 1;
      stage.show(s.s, { instant });
      legend(s.s);
      $("#steps").querySelectorAll("li").forEach((li, k) => { li.className = k < i ? "is-past" : k === i ? "is-cur" : ""; });
      $("#steps .is-cur")?.scrollIntoView({ block: "nearest", inline: "center" });
      $("#card").innerHTML = `
        <div class="stepcard__top"><span class="kind tint-${kt}">${kl}</span><span class="stepcard__count">${i + 1} / ${steps.length}</span></div>
        <h2>${esc(s.t)}</h2>
        <div class="stepcard__scroll">
          <div class="stepcard__body">${s.b}</div>
          ${info(s.s.panel)}
          ${nums(s.m)}
          ${s.tip ? `<div class="tip">${BP.icon("bulb", 14)}<p><b>Good to know.</b> ${s.tip}</p></div>` : ""}
        </div>
        <div class="stepcard__nav">
          <button class="btn" id="back" ${i === 0 ? "disabled" : ""} aria-label="Previous step">${BP.icon("left", 16)}</button>
          ${last ? (nextL ? `<a class="btn btn--primary" href="#/learn/${nextL.id}/1">Next lesson ${BP.icon("right", 16)}</a>` : `<a class="btn btn--primary" href="#/">Done ${BP.icon("check", 16)}</a>`)
                 : `<button class="btn btn--primary" id="fwd">Next ${BP.icon("right", 16)}</button>`}
        </div>`;
      const ch = changes(i ? steps[i - 1].s : null, s.s);
      $("#cap").innerHTML = (s.see ? `<div class="caption__see"><div class="more__h">${BP.icon("eye", 13)} In the diagram</div><p>${s.see}</p></div>` : "") + ch;
      $("#cap").hidden = !s.see && !ch;
      $("#back")?.addEventListener("click", () => go(i - 1));
      $("#fwd")?.addEventListener("click", () => go(i + 1));
      store.set("last", { id, step: i + 1 });
      if (last) { const d = done(); d[id] = 1; store.set("done", d); }
      const h = `#/learn/${id}/${i + 1}`;
      if (location.hash !== h) history.replaceState(null, "", h);
    }
    function go(k) { if (k < 0 || k >= steps.length || k === i) return; i = k; render(false); }
    $("#steps").addEventListener("click", (e) => { const b = e.target.closest("[data-go]"); if (b) go(+b.dataset.go); });
    $("#replay").addEventListener("click", () => stage.replay());
    const setPause = (v) => { stage.pause(v); $("#pause").innerHTML = BP.icon(v ? "play" : "pause", 16); $("#pause").title = v ? "Play" : "Pause"; };
    $("#pause").addEventListener("click", () => setPause(!stage.paused));
    const key = (e) => {
      if (e.target.closest("input,textarea,select") || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowRight") go(i + 1);
      else if (e.key === "ArrowLeft") go(i - 1);
      else if (e.key === " ") { e.preventDefault(); setPause(!stage.paused); }
    };
    document.addEventListener("keydown", key);
    cleanup = () => document.removeEventListener("keydown", key);
    render(true);
  }

  route();
})();
