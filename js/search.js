/* Global search: lessons, every step inside them, and cheatsheets. Open with the top-bar button, ⌘K / Ctrl+K or "/". */
(() => {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const plain = (h) => String(h || "").replace(/<[^>]+>/g, " ").replace(/&[a-z]+;/g, " ").replace(/\s+/g, " ").trim();
  const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const norm = (s) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");

  let INDEX = null;
  function build() {
    INDEX = [];
    BP.MODULES.forEach((m) => m.lessons.forEach(([id, title]) => {
      const L = BP.LESSONS[id]; if (!L) return;
      INDEX.push({ type: "lesson", href: `#/learn/${id}/1`, title, sub: m.title, tint: m.tint, icon: m.icon, text: plain(L.blurb), hay: norm(`${title} ${m.title} ${L.blurb}`), w: 3 });
      L.steps.forEach((s, k) => {
        const body = plain(`${s.b} ${s.see || ""} ${s.tip || ""} ${((s.s && s.s.panel && s.s.panel.lines) || []).join(" ")}`);
        INDEX.push({ type: "step", href: `#/learn/${id}/${k + 1}`, title: s.t, sub: `${title} · step ${k + 1}`, tint: m.tint, icon: m.icon, text: body, hay: norm(`${s.t} ${title} ${body}`), w: 1 });
      });
    }));
    (BP.DATA && BP.DATA.SHEETS || []).forEach((s) => {
      const body = plain(s.b);
      INDEX.push({ type: "sheet", href: `#/sheets/${slug(s.t)}`, title: s.t, sub: `Cheatsheet · ${s.g}`, tint: "slate", icon: s.i || "grid", text: body, hay: norm(`${s.t} ${s.g} ${body}`), w: 2 });
    });
  }

  function find(q) {
    const words = norm(q).split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    const out = [];
    for (const it of INDEX) {
      if (!words.every((w) => it.hay.includes(w))) continue;
      const t = norm(it.title);
      let score = it.w;
      for (const w of words) {
        if (t === w) score += 30; else if (t.startsWith(w)) score += 14; else if (new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(t)) score += 10; else if (t.includes(w)) score += 6;
        if (norm(it.sub).includes(w)) score += 2;
      }
      out.push([score, it]);
    }
    return out.sort((a, b) => b[0] - a[0]).slice(0, 40).map((x) => x[1]);
  }

  // short snippet around the first matching word, with matches marked
  function snippet(text, words) {
    const low = norm(text); let at = -1;
    for (const w of words) { const i = low.indexOf(w); if (i >= 0 && (at < 0 || i < at)) at = i; }
    let s = at < 0 ? text.slice(0, 110) : text.slice(Math.max(0, at - 40), at + 90);
    if (at > 40) s = "…" + s; if (text.length > (at < 0 ? 110 : at + 90)) s += "…";
    return mark(s, words);
  }
  function mark(s, words) {
    let h = esc(s);
    words.filter((w) => w.length > 1).forEach((w) => { h = h.replace(new RegExp(`(${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi"), "<mark>$1</mark>"); });
    return h;
  }

  // ---------------------------------------------------------------- UI
  let box, input, list, hits = [], sel = 0, lastFocus = null;
  const LABEL = { lesson: "Lessons", step: "Inside lessons", sheet: "Cheatsheets" };
  function ui() {
    box = document.createElement("div");
    box.className = "finder"; box.hidden = true;
    box.innerHTML = `<div class="finder__veil" data-close></div>
      <div class="finder__panel" role="dialog" aria-modal="true" aria-label="Search">
        <div class="finder__bar">${BP.icon("search", 18)}<input id="finder-q" type="search" placeholder="Search lessons, steps and cheatsheets" autocomplete="off" spellcheck="false" aria-label="Search"><kbd data-close>Esc</kbd></div>
        <div class="finder__list" id="finder-list" role="listbox"></div>
      </div>`;
    document.body.appendChild(box);
    input = box.querySelector("#finder-q"); list = box.querySelector("#finder-list");
    box.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) close(); });
    input.addEventListener("input", draw);
    input.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); move(e.key === "ArrowDown" ? 1 : -1); }
      else if (e.key === "Enter") { const a = list.querySelector(`[data-i="${sel}"]`); if (a) { e.preventDefault(); go(a.getAttribute("href")); } }
      else if (e.key === "Escape") { e.preventDefault(); close(); }
    });
    list.addEventListener("click", (e) => { const a = e.target.closest("a[data-i]"); if (a) { e.preventDefault(); go(a.getAttribute("href")); } });
    list.addEventListener("mousemove", (e) => { const a = e.target.closest("a[data-i]"); if (a && +a.dataset.i !== sel) { sel = +a.dataset.i; paintSel(); } });
  }
  function suggestions() {
    const picks = ["caching", "consistent hashing", "rate limiter", "transformers", "dynamic programming", "RAG", "Kafka", "SOLID", "gradient descent", "agents"];
    return `<div class="finder__empty"><p>Try</p><div class="finder__chips">${picks.map((p) => `<button type="button" data-q="${esc(p)}">${esc(p)}</button>`).join("")}</div></div>`;
  }
  function draw() {
    const q = input.value.trim();
    if (!q) { hits = []; list.innerHTML = suggestions(); list.querySelectorAll("[data-q]").forEach((b) => b.addEventListener("click", () => { input.value = b.dataset.q; draw(); input.focus(); })); return; }
    const words = norm(q).split(/\s+/).filter(Boolean);
    hits = find(q); sel = 0;
    if (!hits.length) { list.innerHTML = `<div class="finder__none">Nothing found for “${esc(q)}”.</div>`; return; }
    const groups = ["lesson", "step", "sheet"].map((t) => [t, hits.filter((h) => h.type === t).slice(0, t === "step" ? 12 : 8)]).filter((g) => g[1].length);
    let k = 0; hits = [];
    list.innerHTML = groups.map(([t, items]) => `<div class="finder__group">${LABEL[t]}</div>` + items.map((it) => {
      hits.push(it); const i = k++;
      return `<a href="${it.href}" data-i="${i}" role="option" class="finder__item tint-${it.tint}">
        <span class="finder__ic">${BP.icon(it.icon, 16)}</span>
        <span class="finder__txt"><b>${mark(it.title, words)}</b><small>${esc(it.sub)}</small>${it.type !== "lesson" || it.text ? `<em>${snippet(it.text, words)}</em>` : ""}</span>
        <span class="finder__go">${BP.icon("right", 14)}</span></a>`;
    }).join("")).join("");
    paintSel();
  }
  function move(d) { if (!hits.length) return; sel = (sel + d + hits.length) % hits.length; paintSel(true); }
  function paintSel(scroll) {
    list.querySelectorAll("[data-i]").forEach((a) => a.classList.toggle("is-sel", +a.dataset.i === sel));
    if (scroll) list.querySelector(".is-sel")?.scrollIntoView({ block: "nearest" });
  }
  function go(href) { close(); if (location.hash === href) window.dispatchEvent(new HashChangeEvent("hashchange")); else location.hash = href; }
  function open(prefill) {
    if (!INDEX) build();
    if (!box) ui();
    lastFocus = document.activeElement;
    box.hidden = false; document.body.classList.add("has-finder");
    if (prefill != null) input.value = prefill;
    draw(); input.focus(); input.select();
  }
  function close() { if (!box || box.hidden) return; box.hidden = true; document.body.classList.remove("has-finder"); if (lastFocus && lastFocus.focus) lastFocus.focus(); }

  // top-bar button
  const btn = document.createElement("button");
  btn.className = "findbtn"; btn.type = "button"; btn.setAttribute("aria-label", "Search (Ctrl+K)");
  const mac = /Mac|iPhone|iPad/.test(navigator.platform);
  btn.innerHTML = `${BP.icon("search", 16)}<span>Search</span><kbd>${mac ? "⌘" : "Ctrl"} K</kbd>`;
  btn.addEventListener("click", () => open());
  const end = document.querySelector(".top__end"); if (end) end.prepend(btn);

  document.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); box && !box.hidden ? close() : open(); }
    else if (e.key === "/" && !e.target.closest("input,textarea,select,[contenteditable]") && (!box || box.hidden)) { e.preventDefault(); open(); }
  });
  BP.search = { open, close, find: (q) => { if (!INDEX) build(); return find(q); } };
})();
