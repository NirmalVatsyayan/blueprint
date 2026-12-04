/* Blueprint scene engine.
   A scene is plain data:
     nodes:  { id: { at:[col,row], kind, label, sub, state, util, count, tag:{text,tone,icon}, w } }
     edges:  [ [fromId, toId, { style:"sync|async|off|cut", label, arrow }] ]
     flows:  [ { via:[id,id,...], kind:"req|write|fail|token|event|slow", rate, back } ]
     panel:  { title, icon, lines:[], at:"tr|tl|br|bl" }
     zones:  [ { around:[ids], label } ]
   Grid: 11 columns × 7 rows on a 1000 × 600 sheet. */
(() => {
  const W = 1000, H = 600, NW = 150, NH = 62;
  const gx = (c) => 75 + c * 85, gy = (r) => 58 + r * 80;
  const KINDS = {
    users: ["users", "orange"], user: ["user", "orange"], phone: ["phone", "slate"], browser: ["window", "slate"],
    dns: ["globe", "cyan"], cdn: ["globe", "cyan"], lb: ["split", "violet"], gateway: ["route", "violet"], limiter: ["gauge", "violet"],
    server: ["server", "blue"], service: ["box", "blue"], worker: ["cog", "blue"], ws: ["radio", "blue"],
    cache: ["zap", "amber"], db: ["database", "teal"], replica: ["database", "teal"], store: ["package", "teal"], index: ["search", "teal"], vector: ["layers", "teal"],
    queue: ["inbox", "orange"], stream: ["waves", "orange"], scheduler: ["clock", "orange"],
    llm: ["sparkles", "violet"], gpu: ["cpu", "rose"], agent: ["bot", "violet"], tool: ["hammer", "green"], model: ["puzzle", "violet"],
    monitor: ["activity", "green"], auth: ["key", "green"], secret: ["lock", "green"], file: ["file", "slate"], doc: ["file", "slate"],
    data: ["database", "slate"], pipeline: ["workflow", "blue"], registry: ["package", "slate"], camera: ["video", "slate"],
    note: ["bulb", "amber"], mail: ["mail", "blue"], payment: ["dollar", "green"], search: ["search", "teal"],
    class: ["braces", "blue"], iface: ["puzzle", "violet"], object: ["box", "teal"], event: ["zap", "orange"], layer: ["layers", "slate"],
    plan: ["list", "amber"], sandbox: ["shield", "green"], app: ["window", "blue"],
  };
  BP.KINDS = KINDS;
  const SPEED = 300; // px per second
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // nodes are a clay object (centre at y + OY) with a label underneath (bottom at y + lb)
  function anchors(a, b) {
    const OY = BP.sculpt.OY, dx = b.x - a.x, dy = b.y - a.y;
    if (Math.abs(dx) * 0.8 >= Math.abs(dy)) {
      const s = Math.sign(dx) || 1;
      const x1 = a.x + s * (a.w / 2 + 4), x2 = b.x - s * (b.w / 2 + 4), y1 = a.y + OY, y2 = b.y + OY, m = (x2 - x1) / 2;
      return { d: `M${x1},${y1} C${x1 + m},${y1} ${x2 - m},${y2} ${x2},${y2}`, mx: (x1 + x2) / 2, my: (y1 + y2) / 2 };
    }
    const s = Math.sign(dy) || 1;
    const x1 = a.x, x2 = b.x, y1 = s > 0 ? a.y + a.lb : a.y + OY - a.h / 2 - 4, y2 = s > 0 ? b.y + OY - b.h / 2 - 4 : b.y + b.lb, m = (y2 - y1) / 2;
    return { d: `M${x1},${y1} C${x1},${y1 + m} ${x2},${y2 - m} ${x2},${y2}`, mx: (x1 + x2) / 2, my: (y1 + y2) / 2 };
  }

  const DEFS = `<defs>
        <filter id="clay" x="-15%" y="-25%" width="130%" height="150%" color-interpolation-filters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="7" result="warp"/>
          <feDisplacementMap in="SourceGraphic" in2="warp" scale="4" xChannelSelector="R" yChannelSelector="G" result="shape"/>
          <feGaussianBlur in="shape" stdDeviation="5" result="soft"/>
          <feSpecularLighting in="soft" surfaceScale="5" specularConstant=".75" specularExponent="16" lighting-color="#ffffff" result="spec"><feDistantLight azimuth="225" elevation="48"/></feSpecularLighting>
          <feComposite in="spec" in2="shape" operator="in" result="specIn"/>
          <feDiffuseLighting in="soft" surfaceScale="4" diffuseConstant="1.14" lighting-color="#ffffff" result="dif"><feDistantLight azimuth="225" elevation="60"/></feDiffuseLighting>
          <feComposite in="shape" in2="dif" operator="arithmetic" k1="1" k2="0" k3="0" k4="0" result="lit"/>
          <feComposite in="lit" in2="shape" operator="in" result="litIn"/>
          <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="2" result="grain"/>
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 .2  0 0 0 0 .12  0 0 0 0 .05  0 0 0 .14 0" result="grainA"/>
          <feComposite in="grainA" in2="shape" operator="in" result="grainIn"/>
          <feMerge><feMergeNode in="litIn"/><feMergeNode in="grainIn"/><feMergeNode in="specIn"/></feMerge>
        </filter>
        <filter id="blur6" x="-30%" y="-100%" width="160%" height="300%"><feGaussianBlur stdDeviation="5"/></filter>
        <radialGradient id="ball-req" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".22" stop-color="#ff8a4c"/><stop offset="1" stop-color="#d9531c"/></radialGradient><radialGradient id="ball-res" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".22" stop-color="#4fd6c6"/><stop offset="1" stop-color="#13998c"/></radialGradient><radialGradient id="ball-write" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".22" stop-color="#b49bff"/><stop offset="1" stop-color="#6c4fe0"/></radialGradient><radialGradient id="ball-event" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".22" stop-color="#7fb0ff"/><stop offset="1" stop-color="#2f6fe4"/></radialGradient><radialGradient id="ball-slow" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".22" stop-color="#ffd36b"/><stop offset="1" stop-color="#d99a12"/></radialGradient><radialGradient id="ball-fail" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".22" stop-color="#ff7b6e"/><stop offset="1" stop-color="#cc3326"/></radialGradient><radialGradient id="ball-token" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".22" stop-color="#d4a7ff"/><stop offset="1" stop-color="#8a4fe0"/></radialGradient>
        <marker id="bp-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,1 L9,5 L0,9 Z" class="scene__arrow"/></marker>
      </defs>`;
  // one page-wide copy so clay objects outside a stage (tiles, cards) get the same filters
  if (!document.getElementById("bp-defs")) document.body.insertAdjacentHTML("afterbegin", `<svg id="bp-defs" width="0" height="0" style="position:absolute" aria-hidden="true">${DEFS}</svg>`);

  function Stage(host) {
    host.classList.add("scene");
    host.innerHTML = `<div class="scene__scroll"><svg class="scene__svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img">
      ${DEFS}
      <g class="l-zones"></g><g class="l-viz"></g><g class="l-edges"></g><g class="l-dots"></g><g class="l-nodes"></g><g class="l-labels"></g>
    </svg></div><div class="scene__panel" hidden></div>`;
    const svg = host.querySelector("svg"), L = (n) => svg.querySelector(".l-" + n), panelEl = host.querySelector(".scene__panel");
    let vb = { x: 0, y: 0, w: W, h: H }, vbTo = vb, vizB = [];
    let scene = { nodes: {}, edges: [], flows: [] }, pos = {}, nodeEls = {}, edgeEls = [], dots = [], timers = [], paused = false, last = 0, tween = null, raf = 0;

    const edgeKey = (a, b) => a + ">" + b;
    function edgePath(a, b) {
      for (const e of edgeEls) {
        if (e.a === a && e.b === b) return { el: e.path, rev: false };
        if (e.a === b && e.b === a) return { el: e.path, rev: true };
      }
      return null;
    }

    // a node with count > 1 is drawn as a cluster: up to 6 small machines on a pad, each with its own state
    function cluster(n) {
      if (!(n.count > 1)) return null;
      const g = BP.sculpt.geom(n.kind), K = Math.min(n.count, 6), cols = K <= 3 ? K : 3, rows = K <= 3 ? 1 : 2, sc = K <= 3 ? 0.64 : 0.56;
      const mw = g.w * sc, mh = g.h * sc, gap = 6, pad = 9;
      return { K, cols, rows, sc, mw, mh, gap, pad, w: cols * mw + (cols - 1) * gap + 2 * pad, h: rows * mh + (rows - 1) * gap + 2 * pad };
    }
    function geomOf(n) { const c = cluster(n); return c ? { w: c.w, h: c.h } : BP.sculpt.geom(n.kind); }
    function labelTop(n, g) { return BP.sculpt.OY + g.h / 2 + 8 + (n.util != null ? 9 : 0); }
    function nodeMarkup(id, n) {
      const [icon0, tint] = KINDS[n.kind] || ["box", "blue"], icon = n.icon || icon0;
      const st = n.state || "ok", clay = "clay-" + (n.tint || tint), OY = BP.sculpt.OY;
      const C = cluster(n), one = BP.sculpt.draw(n.kind, clay, st, n.icon || icon), sc = C ? { w: C.w, h: C.h } : one, top = OY - sc.h / 2, bot = OY + sc.h / 2;
      let s = `<ellipse class="node__shadow" cx="3" cy="${bot + 3}" rx="${sc.w / 2}" ry="7" filter="url(#blur6)"/><g class="node__body">`;
      if (C) {
        let m = `<rect class="node__pad" x="${-C.w / 2}" y="${-C.h / 2}" width="${C.w}" height="${C.h}" rx="14"/>`;
        for (let i = 0; i < C.K; i++) {
          const r = Math.floor(i / C.cols), inRow = r === C.rows - 1 ? C.K - r * C.cols : C.cols, c = i - r * C.cols;
          const rowW = inRow * C.mw + (inRow - 1) * C.gap, x = -rowW / 2 + C.mw / 2 + c * (C.mw + C.gap), y = -C.h / 2 + C.pad + C.mh / 2 + r * (C.mh + C.gap);
          const sti = (n.states && n.states[i]) || st, mini = BP.sculpt.draw(n.kind, clay, sti, n.icon || icon);
          m += `<g class="mini state-${sti}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${C.sc})">${mini.svg}${sti === "down" ? BP.sculpt.crack(mini.h) : ""}</g>`;
        }
        s += `<g class="node__obj node__cluster" transform="translate(0 ${OY})">${m}${st === "hot" && !n.states ? BP.sculpt.steam(sc.h) : ""}</g></g>`;
      } else s += `<g class="node__obj" transform="translate(0 ${OY})">${one.svg}${st === "hot" ? BP.sculpt.steam(sc.h) : ""}${st === "down" ? BP.sculpt.crack(sc.h) : ""}</g></g>`;
      if (n.util != null) {
        const u = Math.max(0, Math.min(1, n.util)), lvl = u >= 0.9 ? "bad" : u >= 0.7 ? "warn" : "good";
        s += `<rect class="node__bar" x="-32" y="${bot + 8}" width="64" height="5" rx="2.5"/><rect class="node__fill lvl-${lvl}" x="-32" y="${bot + 8}" width="${Math.max(5, 64 * u)}" height="5" rx="2.5"/>`;
      }
      const ly = labelTop(n, sc) + 13, lab = String(n.label || id), fit = (t, px) => (t.length * px > 150 ? ' textLength="150" lengthAdjust="spacingAndGlyphs"' : "");
      s += `<text class="node__label" x="0" y="${ly}" text-anchor="middle"${fit(lab, 8.4)}>${esc(lab)}</text>`;
      if (n.sub) s += `<text class="node__sub" x="0" y="${ly + 14}" text-anchor="middle"${fit(n.sub, 6.6)}>${esc(n.sub)}</text>`;
      if (n.count > 1) s += `<g class="node__count" transform="translate(${sc.w / 2 + (C ? 2 : 14)} ${top - (C ? 0 : 2)})"><circle r="13" class="clay-cream" filter="url(#clay)"/><text y="4" text-anchor="middle">×${n.count}</text></g>`;
      if (n.tag) {
        const t = typeof n.tag === "string" ? { text: n.tag } : n.tag, tw = t.text.length * 6.6 + (t.icon ? 34 : 22);
        s += `<g class="node__tag tone-${t.tone || "plain"}" transform="translate(0 ${top - (st === "hot" ? 34 : 18)}) rotate(-2.5)"><rect x="${-tw / 2}" y="-12" width="${tw}" height="22" rx="3"/><rect class="tape" x="-11" y="-16" width="22" height="7" rx="1.5"/>${t.icon ? BP.iconG(t.icon, -tw / 2 + 9, -7, 12) : ""}<text x="${t.icon ? -tw / 2 + 26 : 0}" y="3.5" ${t.icon ? "" : 'text-anchor="middle"'}>${esc(t.text)}</text></g>`;
      }
      return { html: s, cls: `node kind-${n.kind || "x"} state-${st}` };
    }

    function target(n) {
      const g = geomOf(n), lt = labelTop(n, g), lw = Math.min(150, Math.max(String(n.label || "").length * 8.4, (n.sub || "").length * 6.6));
      return { x: gx(n.at[0]), y: gy(n.at[1]), w: g.w, h: g.h, lb: lt + (n.sub ? 32 : 18), lw: Math.max(g.w, lw) };
    }

    function drawEdges(P) {
      L("edges").innerHTML = ""; L("labels").innerHTML = ""; edgeEls = [];
      for (const [a, b, o = {}] of scene.edges) {
        if (!P[a] || !P[b]) continue;
        const g = anchors(P[a], P[b]);
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", g.d);
        path.setAttribute("class", `edge edge--${o.style || "sync"}`);
        if (o.arrow) path.setAttribute("marker-end", "url(#bp-arrow)");
        L("edges").appendChild(path);
        const sheen = path.cloneNode(); sheen.setAttribute("class", `edge__sheen edge__sheen--${o.style || "sync"}`); sheen.removeAttribute("marker-end"); L("edges").appendChild(sheen);
        edgeEls.push({ a, b, path });
        if (o.label) {
          const tw = o.label.length * 6.2 + 14;
          L("labels").insertAdjacentHTML("beforeend", `<g class="edge__label"><rect x="${g.mx - tw / 2}" y="${g.my - 11}" width="${tw}" height="22" rx="11"/><text x="${g.mx}" y="${g.my + 4}" text-anchor="middle">${esc(o.label)}</text></g>`);
        }
        if (o.style === "cut") L("labels").insertAdjacentHTML("beforeend", `<g class="edge__cut" transform="translate(${g.mx} ${g.my})"><circle r="11"/>${BP.iconG("x", -7, -7, 14)}</g>`);
      }
    }

    function drawZones(P) {
      L("zones").innerHTML = (scene.zones || []).map((z) => {
        const ids = z.around.filter((id) => P[id]), ps = ids.map((id) => P[id]);
        if (!ps.length) return "";
        const lift = (id) => { const nd = scene.nodes[id] || {}; return nd.tag ? (nd.state === "hot" ? 52 : 36) : nd.state === "hot" ? 30 : 0; };
        const x0 = Math.min(...ps.map((p) => p.x - p.lw / 2)) - 18, x1 = Math.max(...ps.map((p) => p.x + p.lw / 2)) + 18;
        const y0 = Math.min(...ids.map((id) => P[id].y + BP.sculpt.OY - P[id].h / 2 - lift(id))) - 40, y1 = Math.max(...ps.map((p) => p.y + p.lb)) + 14;
        return `<g class="zone ${z.tone ? "tone-" + z.tone : ""}"><rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" rx="14"/><text x="${x0 + 14}" y="${z.bottom ? y1 - 8 : y0 + 17}">${esc(z.label || "")}</text></g>`;
      }).join("");
    }

    function placeNodes(P, opacity) {
      for (const id in nodeEls) {
        const p = P[id]; if (!p) continue;
        nodeEls[id].setAttribute("transform", `translate(${p.x} ${p.y})`);
        if (opacity && opacity[id] != null) nodeEls[id].style.opacity = opacity[id];
      }
    }

    function fitBox(T) {
      const ids = Object.keys(T); if (!ids.length && !vizB.length) return { x: 0, y: 0, w: W, h: H };
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const b of vizB) { x0 = Math.min(x0, b.x0); y0 = Math.min(y0, b.y0); x1 = Math.max(x1, b.x1); y1 = Math.max(y1, b.y1); }
      for (const id of ids) {
        const t = T[id], n = scene.nodes[id];
        const tagW = n.tag ? (typeof n.tag === "string" ? n.tag : n.tag.text).length * 6.6 + 30 : 0, half = Math.max(t.lw, tagW) / 2;
        x0 = Math.min(x0, t.x - half - 6); x1 = Math.max(x1, t.x + Math.max(half, t.w / 2 + (n.count > 1 ? 28 : 0)) + 6);
        y0 = Math.min(y0, t.y + BP.sculpt.OY - t.h / 2 - (n.tag ? (n.state === "hot" ? 52 : 36) : n.state === "hot" ? 34 : n.count > 1 ? 20 : 8)); y1 = Math.max(y1, t.y + t.lb + 10);
      }
      if ((scene.zones || []).length) { x0 -= 20; x1 += 20; y0 -= 36; y1 += 18; }
      const pad = 34; x0 -= pad; y0 -= pad; x1 += pad; y1 += pad;
      const bw = svg.clientWidth, bh = svg.clientHeight, A = bh > 20 ? bw / bh : W / H;
      let w = Math.max(x1 - x0, 700), h = y1 - y0;
      if (w / h < A) w = h * A; else h = w / A;
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      return { x: cx - w / 2, y: cy - h / 2, w, h };
    }
    const setVB = (b) => { vb = b; svg.setAttribute("viewBox", `${b.x} ${b.y} ${b.w} ${b.h}`); };
    const ro = new ResizeObserver(() => { if (!tween && (Object.keys(pos).length || vizB.length)) setVB(vbTo = fitBox(pos)); });
    ro.observe(host);

    function renderPanel() {
      const p = scene.panel;
      if (!p || host.dataset.panel === "off") { panelEl.hidden = true; return; }
      panelEl.hidden = false;
      panelEl.className = "scene__panel at-" + (p.at || "tr");
      panelEl.innerHTML = `<div class="scene__panel-title">${BP.icon(p.icon || "bulb", 14)}<span>${esc(p.title || "")}</span></div>` +
        (p.lines || []).map((l) => {
          const k = l[0] === "#" ? "muted" : l[0] === "~" ? "hi" : l[0] === "!" ? "bad" : "";
          return `<div class="scene__line ${k}">${esc(k ? l.slice(1).trim() : l)}</div>`;
        }).join("");
    }

    function show(next, { instant = false } = {}) {
      const prev = scene;
      scene = { nodes: {}, edges: [], flows: [], ...next };
      dots.forEach((d) => d.el.remove()); dots = []; timers = (scene.flows || []).map((f) => ({ f, acc: 1 / (f.rate || 1) * .6 }));
      const from = { ...pos }, to = {};
      for (const id in scene.nodes) to[id] = target(scene.nodes[id]);
      // remove vanished nodes
      for (const id in nodeEls) if (!scene.nodes[id]) { const el = nodeEls[id]; el.classList.add("is-leaving"); setTimeout(() => el.remove(), 350); delete nodeEls[id]; }
      // create / update nodes
      for (const id in scene.nodes) {
        const m = nodeMarkup(id, scene.nodes[id]);
        let el = nodeEls[id];
        if (!el) {
          el = document.createElementNS("http://www.w3.org/2000/svg", "g");
          el.dataset.id = id; L("nodes").appendChild(el); nodeEls[id] = el;
          from[id] = { ...to[id], y: to[id].y + 14 };
          el.style.opacity = 0;
          if (Object.keys(prev.nodes).length) { el.dataset.fresh = "1"; setTimeout(() => { if (el) delete el.dataset.fresh; el?.setAttribute("class", (el.getAttribute("class") || "").replace(" is-new", "")); }, 2600); }
        }
        const was = prev.nodes && prev.nodes[id], cur = scene.nodes[id], key = (x) => x && JSON.stringify([x.state || "ok", x.tag && (x.tag.text || x.tag), x.count || 1, x.states, x.label, x.sub, x.util]);
        if (was && !el.dataset.fresh && key(was) !== key(cur)) { el.dataset.changed = "1"; clearTimeout(el._ct); el._ct = setTimeout(() => { delete el.dataset.changed; el.classList.remove("is-changed"); }, 2600); }
        el.setAttribute("class", m.cls + (el.dataset.fresh ? " is-new" : "") + (el.dataset.changed ? " is-changed" : ""));
        el.innerHTML = m.html;
      }
      renderPanel();
      const V = BP.viz ? BP.viz.render(scene.viz) : [], vl = L("viz");
      vizB = V.map((v) => v.b);
      vl.innerHTML = V.map((v) => v.svg).join("");
      vl.classList.remove("is-in"); void vl.getBoundingClientRect(); vl.classList.add("is-in");
      if (paused) svg.pauseAnimations();
      const dur = instant || !(Object.keys(prev.nodes).length || prev.viz) ? 1 : 520;
      const t0 = performance.now();
      vbTo = fitBox(to);
      tween = { from, to, t0, dur, vbFrom: Object.keys(prev.nodes).length || prev.viz ? vb : vbTo };
      if (!raf) raf = requestAnimationFrame(frame);
    }

    const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
      if (tween) {
        const k = Math.min(1, (now - tween.t0) / tween.dur), e = ease(k), P = {}, op = {};
        for (const id in tween.to) {
          const a = tween.from[id] || tween.to[id], b = tween.to[id];
          P[id] = { ...b, x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e };
          op[id] = Math.min(1, (parseFloat(nodeEls[id]?.style.opacity) || 0) + 0.12);
          if (k >= 1) op[id] = 1;
        }
        const A = tween.vbFrom, B = vbTo;
        setVB({ x: A.x + (B.x - A.x) * e, y: A.y + (B.y - A.y) * e, w: A.w + (B.w - A.w) * e, h: A.h + (B.h - A.h) * e });
        placeNodes(P, op); drawEdges(P); drawZones(P); pos = P;
        if (k >= 1) tween = null;
        return;
      }
      if (paused) return;
      // spawn
      for (const t of timers) {
        t.acc += dt;
        const every = 1 / (t.f.rate || 1);
        while (t.acc >= every) { t.acc -= every; spawn(t.f); }
      }
      // move
      for (const d of dots) {
        d.dist += SPEED * (d.f.speed || 1) * dt * (d.f.kind === "slow" ? .55 : 1);
        while (d.seg && d.dist >= d.seg.len) {
          d.dist -= d.seg.len; d.i++;
          if (d.i >= d.route.length - 1) {
            if (d.f.back && !d.returning && d.f.kind !== "fail") { d.returning = true; d.route = [...d.route].reverse(); d.i = 0; d.el.setAttribute("class", "dot dot--res"); d.el.setAttribute("fill", "url(#ball-res)"); }
            else { d.done = true; if (d.f.kind === "fail") burst(d); break; }
          }
          d.seg = seg(d.route[d.i], d.route[d.i + 1]);
        }
        if (d.done || !d.seg) { d.done = true; continue; }
        const L2 = d.seg.rev ? d.seg.len - d.dist : d.dist, pt = d.seg.el.getPointAtLength(Math.max(0, L2));
        d.el.setAttribute("cx", pt.x); d.el.setAttribute("cy", pt.y);
      }
      dots = dots.filter((d) => (d.done ? (d.el.remove(), false) : true));
    }
    function seg(a, b) {
      const e = edgePath(a, b); if (!e) return null;
      return { el: e.el, rev: e.rev, len: e.el.getTotalLength() };
    }
    function spawn(f) {
      if (dots.length > 140) return;
      const route = f.via; const s0 = seg(route[0], route[1]); if (!s0) return;
      const el = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      el.setAttribute("r", f.kind === "token" ? 4.5 : 7);
      el.setAttribute("fill", `url(#ball-${f.kind || "req"})`);
      el.setAttribute("class", "dot dot--" + (f.kind || "req"));
      L("dots").appendChild(el);
      dots.push({ f, route, i: 0, dist: 0, seg: s0, el });
    }
    function burst(d) {
      const x = d.el.getAttribute("cx"), y = d.el.getAttribute("cy");
      L("labels").insertAdjacentHTML("beforeend", `<circle class="burst" cx="${x}" cy="${y}" r="5"/>`);
      const b = L("labels").lastElementChild; setTimeout(() => b && b.remove(), 600);
    }

    return {
      show,
      pause(v) { paused = v; host.classList.toggle("is-paused", v); v ? svg.pauseAnimations() : svg.unpauseAnimations(); },
      get paused() { return paused; },
      replay() { const s = scene; pos = {}; for (const id in nodeEls) { nodeEls[id].remove(); delete nodeEls[id]; } scene = { nodes: {}, edges: [], flows: [] }; show(s); },
      destroy() { cancelAnimationFrame(raf); raf = 0; ro.disconnect(); host.innerHTML = ""; },
    };
  }
  BP.Stage = Stage;
})();
