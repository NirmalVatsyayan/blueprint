/* Blueprint visuals: math and ML pictures that boxes-and-arrows can't show.
   A scene may carry `viz: [spec, ...]` next to (or instead of) nodes. Each spec has a `type` and a
   `box: [col0, row0, col1, row1]` in the same grid units as nodes (cols 0–13, rows 0.6–6.6).

   net    { layers:[3,4,2], names?, ins?, outs?, vals?:[[..]], hot?:[[layer,i]], drop?:[[layer,i]], pulse?:"fwd"|"back", tone? }
   plot   { title?, x:[min,max], y:[min,max], fns?:[{f, tone, label, dash, area (true | "only" = fill without line), from?, to? (x-interval)}], pts?:[{x,y,label,tone}], path?:{pts:[[x,y]..], tone},
            arrows?:[{from:[x,y], to:[x,y], label, tone}], scatter?:[{x,y,c}], vlines?/hlines?:[{x|y, label, tone}], xlabel?, ylabel?, xt?, yt? }
   heat   { rows:[..], cols:[..], vals:[[..]], tone?, nums?, fmt?, max?, hi?:[[r,c]], title? }
   grid   { vals:[[..]], tone?, shade?, max?, colors?:[[tone|null]], hi?:[[r,c,tone?]], boxes?:[{r0,c0,r1,c1,tone,label}], win?:{h,w,at:[[r,c]..]}, title?, brackets?, nums? }
   bars   { items:[{label, v, tone?, note?}], max?, fmt?, hi?, title?, unit?, ref?:{v, label, tone} }
   seq    { w?: chip width, items:["the", {t:"cat", sub, tone, hi}], arcs?:[{a,b,w,tone,label}], chain?:true, pulse?:true, title?, tone? }
   table  { cols:["Best","Worst"], rows:[{label, cells:["O(1)", {t:"O(n)", tone:"bad"}], hi?}], title?, align?:"left"|"right", cw? }
   text   { at:[col,row], text, size?, tone?, anchor? }                                                                      */
(() => {
  const gx = (c) => 75 + c * 85, gy = (r) => 58 + r * 80;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const TONE = { orange: "#f26b3a", blue: "#3f7be8", violet: "#7d5ce6", teal: "#13998c", rose: "#e0475e", green: "#3aa35a", amber: "#e0a020", slate: "#7a8699", cyan: "#1aa3c9",
    good: "#3aa35a", bad: "#e0475e", warn: "#e0a020", plain: "#7a8699" };
  const col = (t, d = "blue") => TONE[t] || (t && t[0] === "#" ? t : TONE[d]);
  const CLAY = { orange: "orange", blue: "blue", violet: "violet", teal: "teal", rose: "rose", green: "green", amber: "amber", slate: "slate", cyan: "cyan", good: "green", bad: "rose", warn: "amber", plain: "cream", cream: "cream" };
  const clay = (t, d = "blue") => "clay-" + (CLAY[t] || CLAY[d]);
  const SCAT = ["blue", "orange", "green", "violet", "rose", "teal"];
  const num = (v, fmt) => (typeof v === "number" ? (fmt != null ? v.toFixed(fmt) : String(Math.round(v * 100) / 100)) : String(v ?? ""));
  const tx = (x, y, s, cls = "vz-t", extra = "") => `<text class="${cls}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" ${extra}>${esc(s)}</text>`;
  const BOX = (b) => ({ x0: gx(b[0]), y0: gy(b[1]), x1: gx(b[2]), y1: gy(b[3]) });

  // ------------------------------------------------------------------ net
  function net(o) {
    const B = BOX(o.box), L = o.layers, maxN = Math.max(...L), nL = L.length;
    const names = o.names || [], top = B.y0, bot = B.y1 - (names.length ? 30 : 0), h = bot - top;
    const gap = h / maxN, r = Math.max(9, Math.min(24, gap * 0.36));
    const lw = (a) => Math.max(0, ...(a || []).map((t) => String(t).length * 7.6)), padL = o.ins ? Math.max(60, lw(o.ins) + r + 14) : r + 6, padR = o.outs ? Math.max(70, lw(o.outs) + r + 14) : r + 6;
    const xs = L.map((_, i) => (nL === 1 ? (B.x0 + B.x1) / 2 : B.x0 + padL + (i * (B.x1 - B.x0 - padL - padR)) / (nL - 1)));
    const ys = L.map((n) => Array.from({ length: n }, (_, k) => top + h / 2 + (k - (n - 1) / 2) * gap));
    const isIn = (arr, li, k) => (arr || []).some(([a, b]) => a === li && b === k);
    const hot = o.hot || [], drop = o.drop || [], anyHot = hot.length > 0;
    let edges = "", dots = "", nodes = "", labels = "";
    const cyc = Math.max(1, nL - 1) * 0.9;
    for (let li = 0; li < nL - 1; li++) for (let a = 0; a < L[li]; a++) for (let b = 0; b < L[li + 1]; b++) {
      if (isIn(drop, li, a) || isIn(drop, li + 1, b)) continue;
      const x1 = xs[li] + r, y1 = ys[li][a], x2 = xs[li + 1] - r, y2 = ys[li + 1][b];
      const lit = anyHot && isIn(hot, li, a) && isIn(hot, li + 1, b);
      edges += `<line class="vz-wire${lit ? " is-lit" : ""}${anyHot && !lit ? " is-dim" : ""}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" style="--c:${col(o.tone, o.pulse === "back" ? "rose" : "orange")}"/>`;
      if (o.pulse && (!anyHot || lit)) {
        const back = o.pulse === "back", seg = back ? nL - 2 - li : li, a0 = Math.max(0.001, seg / (nL - 1)), a1 = Math.min(0.999, (seg + 1) / (nL - 1));
        const path = back ? `M${x2},${y2} L${x1},${y1}` : `M${x1},${y1} L${x2},${y2}`;
        dots += `<circle class="vz-pulse" r="5" fill="${col(o.tone, back ? "rose" : "orange")}" opacity="0"><animateMotion dur="${cyc}s" repeatCount="indefinite" path="${path}" keyPoints="0;0;1;1" keyTimes="0;${a0.toFixed(3)};${a1.toFixed(3)};1" calcMode="linear"/><animate attributeName="opacity" dur="${cyc}s" repeatCount="indefinite" values="0;0;1;1;0;0" keyTimes="0;${a0.toFixed(3)};${(a0 + 0.001).toFixed(3)};${(a1 - 0.001).toFixed(3)};${a1.toFixed(3)};1"/></circle>`;
      }
    }
    const tint = (li) => (li === 0 ? "teal" : li === nL - 1 ? "violet" : "blue");
    L.forEach((n, li) => ys[li].forEach((y, k) => {
      const x = xs[li], d = isIn(drop, li, k), h1 = isIn(hot, li, k), v = o.vals && o.vals[li] && o.vals[li][k];
      nodes += `<g class="vz-neuron${d ? " is-drop" : ""}${h1 ? " is-hot" : ""}${anyHot && !h1 ? " is-dim" : ""}"><circle cx="${x}" cy="${y}" r="${r}" class="${d ? "clay-slate" : clay(o.tones && o.tones[li], tint(li))}" filter="url(#clay)"/>` +
        (h1 ? `<circle cx="${x}" cy="${y}" r="${r + 4}" class="vz-ring"/>` : "") +
        (d ? `<path class="vz-x" d="M${x - r * 0.45},${y - r * 0.45} L${x + r * 0.45},${y + r * 0.45} M${x + r * 0.45},${y - r * 0.45} L${x - r * 0.45},${y + r * 0.45}"/>` : "") +
        (v != null && !d ? tx(x, y + 4, num(v, o.fmt), "vz-val", 'text-anchor="middle"') : "") + `</g>`;
    }));
    names.forEach((nm, li) => { if (nm) labels += tx(xs[li], B.y1 - 4, nm, "vz-name", 'text-anchor="middle"'); });
    (o.ins || []).forEach((s, k) => { if (ys[0][k] != null) labels += tx(xs[0] - r - 8, ys[0][k] + 4, s, "vz-lab", 'text-anchor="end"'); });
    (o.outs || []).forEach((s, k) => { if (ys[nL - 1][k] != null) labels += tx(xs[nL - 1] + r + 8, ys[nL - 1][k] + 4, s, "vz-lab"); });
    return { svg: edges + dots + nodes + labels, b: { x0: Math.min(B.x0, xs[0] - padL), y0: top - gap / 2 + gap * 0.14 - 6, x1: Math.max(B.x1, xs[nL - 1] + padR), y1: B.y1 } };
  }

  // ------------------------------------------------------------------ plot
  function plot(o) {
    const B = BOX(o.box), ml = o.ylabel ? 40 : 26, mb = o.xlabel ? 34 : 18;
    const X0 = B.x0 + ml, X1 = B.x1 - 8, Y0 = B.y0 + (o.title ? 28 : 6), Y1 = B.y1 - mb;
    const [xa, xb] = o.x, [ya, yb] = o.y;
    const X = (x) => X0 + ((x - xa) / (xb - xa)) * (X1 - X0), Y = (y) => Y1 - ((y - ya) / (yb - ya)) * (Y1 - Y0);
    const inY = (y) => y >= ya - 1e-9 && y <= yb + 1e-9;
    let s = (o.title ? tx((X0 + X1) / 2, B.y0 + 14, o.title, "vz-name", 'text-anchor="middle"') : "") + `<rect class="vz-plotbg" x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}" rx="10"/>`;
    (o.xt || []).filter((v) => v >= xa && v <= xb).forEach((v) => { s += `<line class="vz-gridl" x1="${X(v)}" y1="${Y0}" x2="${X(v)}" y2="${Y1}"/>` + tx(X(v), Y1 + 14, num(v), "vz-tick", 'text-anchor="middle"'); });
    (o.yt || []).filter((v) => v >= ya && v <= yb).forEach((v) => { s += `<line class="vz-gridl" x1="${X0}" y1="${Y(v)}" x2="${X1}" y2="${Y(v)}"/>` + tx(X0 - 6, Y(v) + 4, num(v), "vz-tick", 'text-anchor="end"'); });
    const ax = xa <= 0 && xb >= 0 ? X(0) : X0, ay = ya <= 0 && yb >= 0 ? Y(0) : Y1;
    s += `<line class="vz-axis" x1="${X0}" y1="${ay}" x2="${X1}" y2="${ay}"/><line class="vz-axis" x1="${ax}" y1="${Y0}" x2="${ax}" y2="${Y1}"/>`;
    if (o.xlabel) s += tx((X0 + X1) / 2, B.y1 - 4, o.xlabel, "vz-name", 'text-anchor="middle"');
    if (o.ylabel) s += tx(B.x0 + 12, (Y0 + Y1) / 2, o.ylabel, "vz-name", `text-anchor="middle" transform="rotate(-90 ${B.x0 + 12} ${(Y0 + Y1) / 2})"`);
    (o.vlines || []).forEach((l) => { s += `<line class="vz-ref" x1="${X(l.x)}" y1="${Y0}" x2="${X(l.x)}" y2="${Y1}" style="stroke:${col(l.tone, "slate")}"/>` + (l.label ? tx(X(l.x) + 5, Y0 + 14, l.label, "vz-lab vz-small") : ""); });
    (o.hlines || []).forEach((l) => { s += `<line class="vz-ref" x1="${X0}" y1="${Y(l.y)}" x2="${X1}" y2="${Y(l.y)}" style="stroke:${col(l.tone, "slate")}"/>` + (l.label ? tx(X1 - 4, Y(l.y) - 6, l.label, "vz-lab vz-small", 'text-anchor="end"') : ""); });
    (o.fns || []).forEach((fn, k) => {
      const c = col(fn.tone, SCAT[k % SCAT.length]), N = 400, fa = fn.from != null ? fn.from : xa, fb = fn.to != null ? fn.to : xb; let d = "", pen = false, last = null, first = null;
      for (let i = 0; i <= N; i++) {
        const x = fa + ((fb - fa) * i) / N, y = fn.f(x);
        if (!isFinite(y) || !inY(y)) { pen = false; continue; }
        d += `${pen ? "L" : "M"}${X(x).toFixed(1)},${Y(y).toFixed(1)} `; pen = true; last = [x, y]; if (!first) first = [x, y];
      }
      if (fn.area && d) s += `<path class="vz-area" d="${d} L${X(last[0])},${ay} L${X(first[0])},${ay} Z" style="fill:${c}"/>`;
      if (fn.area === "only") return;
      s += `<path class="vz-curve" d="${d}" style="stroke:${c}${fn.dash ? ";stroke-dasharray:7 6" : ""}"/>`;
      if (fn.label && last) {
        const lx = fn.lx != null ? fn.lx : Math.min(last[0], xb - (xb - xa) * 0.2 * k), ly0 = fn.f(lx), ly = inY(ly0) ? ly0 : last[1];
        const h = (xb - xa) / 200, slope = (Y(fn.f(lx + h)) - Y(fn.f(lx - h))) / (X(lx + h) - X(lx - h)) || 0;   // screen slope: < 0 means rising
        const left = slope < -0.05 || X(lx) > X1 - 60, px = X(lx) + (left ? -9 : 9), py = Y(ly) - 12 - Math.min(14, Math.abs(slope) * 6);
        s += tx(Math.max(X0 + 4, Math.min(px, X1 - 4)), Math.max(Y0 + 12, py), fn.label, "vz-lab", `style="fill:${c}" text-anchor="${left ? "end" : "start"}"`);
      }
    });
    (o.scatter || []).forEach((p) => { s += `<circle class="${clay(SCAT[(p.c || 0) % SCAT.length])}" filter="url(#clay)" cx="${X(p.x)}" cy="${Y(p.y)}" r="${p.r || 7}"/>`; });
    (o.arrows || []).forEach((a) => {
      const c = col(a.tone, "orange"), x1 = X(a.from[0]), y1 = Y(a.from[1]), x2 = X(a.to[0]), y2 = Y(a.to[1]), ang = Math.atan2(y2 - y1, x2 - x1), hl = 11;
      s += `<line class="vz-vec" x1="${x1}" y1="${y1}" x2="${x2 - Math.cos(ang) * 6}" y2="${y2 - Math.sin(ang) * 6}" style="stroke:${c}"/>` +
        `<path d="M${x2},${y2} L${x2 - hl * Math.cos(ang - 0.45)},${y2 - hl * Math.sin(ang - 0.45)} L${x2 - hl * Math.cos(ang + 0.45)},${y2 - hl * Math.sin(ang + 0.45)} Z" style="fill:${c}"/>` +
        (a.label ? tx(x2 + 8, y2 - 6, a.label, "vz-lab", `style="fill:${c}"`) : "");
    });
    if (o.path && o.path.pts.length > 1) {
      const c = col(o.path.tone, "orange"), P = o.path.pts.map(([x, y]) => [X(x), Y(y)]), d = P.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
      s += `<path class="vz-trail" d="${d}" style="stroke:${c}"/>` + P.map((p) => `<circle class="vz-step" cx="${p[0]}" cy="${p[1]}" r="3.5" style="fill:${c}"/>`).join("");
      const dur = o.path.dur || Math.max(2.4, P.length * 0.45);
      s += `<circle r="10" class="${clay(o.path.tone, "orange")}" filter="url(#clay)"><animateMotion dur="${dur}s" repeatCount="indefinite" path="${d}" keyPoints="0;1;1" keyTimes="0;0.8;1" calcMode="linear"/></circle>`;
    }
    (o.pts || []).forEach((p) => {
      const c = p.tone || "orange";
      s += `<circle class="${clay(c, "orange")}" filter="url(#clay)" cx="${X(p.x)}" cy="${Y(p.y)}" r="${p.r || 8}"/>` + (p.label ? tx(X(p.x) + (p.left ? -12 : 12), Y(p.y) - 10, p.label, "vz-lab", `text-anchor="${p.left ? "end" : "start"}"`) : "");
    });
    return { svg: s, b: { x0: B.x0, y0: B.y0 - 8, x1: B.x1, y1: B.y1 } };
  }

  // ------------------------------------------------------------------ heat
  function heat(o) {
    const B = BOX(o.box), R = o.vals.length, C = o.vals[0].length, ml = o.rows ? 64 : 0, mt = (o.cols ? 22 : 0) + (o.title ? 22 : 0);
    const cw = Math.min(90, (B.x1 - B.x0 - ml) / C), chh = Math.min(66, (B.y1 - B.y0 - mt) / R), cs = Math.min(cw, chh * 1.5);
    const W = cs * C, H = chh * R, x0 = B.x0 + ml + (B.x1 - B.x0 - ml - W) / 2, y0 = B.y0 + mt + Math.max(0, (B.y1 - B.y0 - mt - H) / 2);
    const mx = o.max != null ? o.max : Math.max(...o.vals.flat().map(Math.abs), 1e-9), c = col(o.tone, "violet"), nums = o.nums !== false && cs >= 30;
    let s = o.title ? tx(x0 + W / 2, y0 - mt + 14, o.title, "vz-name", 'text-anchor="middle"') : "";
    o.vals.forEach((row, r) => row.forEach((v, k) => {
      const x = x0 + k * cs, y = y0 + r * chh, a = Math.max(0, Math.min(1, Math.abs(v) / mx));
      const neg = v < 0, hi = (o.hi || []).some(([p, q]) => p === r && q === k);
      s += `<rect class="vz-cell" x="${x + 1.5}" y="${y + 1.5}" width="${cs - 3}" height="${chh - 3}" rx="6"/><rect x="${x + 1.5}" y="${y + 1.5}" width="${cs - 3}" height="${chh - 3}" rx="6" style="fill:${neg ? TONE.blue : c};opacity:${(0.08 + a * 0.82).toFixed(2)}"/>` +
        (hi ? `<rect class="vz-hi" x="${x}" y="${y}" width="${cs}" height="${chh}" rx="7"/>` : "") +
        (nums ? tx(x + cs / 2, y + chh / 2 + 4, num(v, o.fmt), a > 0.55 ? "vz-val vz-cellv vz-on" : "vz-val vz-cellv", 'text-anchor="middle"') : "");
    }));
    (o.cols || []).forEach((t, k) => { s += tx(x0 + k * cs + cs / 2, y0 - 8, t, "vz-lab", 'text-anchor="middle"'); });
    (o.rows || []).forEach((t, r) => { s += tx(x0 - 8, y0 + r * chh + chh / 2 + 4, t, "vz-lab", 'text-anchor="end"'); });
    return { svg: s, b: { x0: x0 - ml, y0: y0 - mt, x1: x0 + W, y1: y0 + H } };
  }

  // ------------------------------------------------------------------ grid (pixels, matrices, kernels)
  function grid(o) {
    const B = BOX(o.box), R = o.vals.length, C = o.vals[0].length, mt = o.title ? 24 : 0;
    const cs = Math.min(58, (B.x1 - B.x0) / C, (B.y1 - B.y0 - mt) / R), W = cs * C, H = cs * R;
    const x0 = (B.x0 + B.x1 - W) / 2, y0 = B.y0 + mt + (B.y1 - B.y0 - mt - H) / 2;
    const nums = o.nums !== false && cs >= 24, flat = o.vals.flat().filter((v) => typeof v === "number"), mx = o.max != null ? o.max : Math.max(...flat.map(Math.abs), 1e-9), c = col(o.tone, "blue");
    let s = o.title ? tx((x0 + x0 + W) / 2, y0 - 10, o.title, "vz-name", 'text-anchor="middle"') : "";
    o.vals.forEach((row, r) => row.forEach((v, k) => {
      const x = x0 + k * cs, y = y0 + r * cs, ct = o.colors && o.colors[r] && o.colors[r][k];
      s += `<rect class="vz-cell" x="${x + 1}" y="${y + 1}" width="${cs - 2}" height="${cs - 2}" rx="${Math.min(6, cs / 5)}"/>`;
      if (ct) s += `<rect x="${x + 1}" y="${y + 1}" width="${cs - 2}" height="${cs - 2}" rx="${Math.min(6, cs / 5)}" style="fill:${col(ct)}"/>`;
      else if (o.shade && typeof v === "number") s += `<rect x="${x + 1}" y="${y + 1}" width="${cs - 2}" height="${cs - 2}" rx="${Math.min(6, cs / 5)}" style="fill:${v < 0 ? TONE.rose : c};opacity:${(0.06 + 0.84 * Math.abs(v) / mx).toFixed(2)}"/>`;
      if (nums && v !== null && v !== "") s += tx(x + cs / 2, y + cs / 2 + 4, num(v, o.fmt), (o.shade && Math.abs(v) / mx > 0.6) || ct ? "vz-val vz-cellv vz-on" : "vz-val vz-cellv", 'text-anchor="middle"');
    }));
    (o.hi || []).forEach(([r, k, t]) => { s += `<rect class="vz-hi" x="${x0 + k * cs}" y="${y0 + r * cs}" width="${cs}" height="${cs}" rx="6" style="stroke:${col(t, "orange")}"/>`; });
    (o.boxes || []).forEach((q) => {
      const c = col(q.tone, "orange"), bx = x0 + q.c0 * cs, by = y0 + q.r0 * cs, bw = (q.c1 - q.c0 + 1) * cs, bh = (q.r1 - q.r0 + 1) * cs;
      s += `<rect class="vz-box" x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="6" style="stroke:${c}"/>`;
      if (q.label) { const lw = String(q.label).length * 7 + 12; s += `<rect x="${bx}" y="${by - 20}" width="${lw}" height="19" rx="5" style="fill:${c}"/>` + tx(bx + 6, by - 6, q.label, "vz-boxlab"); }
    });
    if (o.brackets) s += `<path class="vz-brk" d="M${x0 - 4},${y0} h-6 v${H} h6 M${x0 + W + 4},${y0} h6 v${H} h-6"/>`;
    if (o.win) {
      const w = o.win, at = w.at || [[0, 0]], dur = (w.dur || 0.7) * at.length;
      const vals = at.map(([r, k]) => `${(x0 + k * cs).toFixed(1)},${(y0 + r * cs).toFixed(1)}`).join(";");
      s += `<rect class="vz-win" x="0" y="0" width="${w.w * cs}" height="${w.h * cs}" rx="8" style="stroke:${col(w.tone, "orange")}">` +
        (at.length > 1 ? `<animateTransform attributeName="transform" type="translate" values="${vals}" dur="${dur}s" calcMode="discrete" repeatCount="indefinite"/>` : "") + `</rect>`;
      if (at.length === 1) s = s.replace(/<rect class="vz-win" x="0" y="0"/, `<rect class="vz-win" x="${x0 + at[0][1] * cs}" y="${y0 + at[0][0] * cs}"`);
    }
    return { svg: s, b: { x0: x0 - (o.brackets ? 12 : 0), y0: y0 - mt, x1: x0 + W + (o.brackets ? 12 : 0), y1: y0 + H } };
  }

  // ------------------------------------------------------------------ bars
  function bars(o) {
    const B = BOX(o.box), N = o.items.length, mt = o.title ? 24 : 0, mb = 30;
    const mx = o.max != null ? o.max : Math.max(...o.items.map((i) => i.v), 1e-9);
    const slot = (B.x1 - B.x0) / N, bw = Math.min(64, slot * 0.62), base = B.y1 - mb, top = B.y0 + mt + 22;
    let s = o.title ? tx((B.x0 + B.x1) / 2, B.y0 + 14, o.title, "vz-name", 'text-anchor="middle"') : "";
    s += `<line class="vz-axis" x1="${B.x0}" y1="${base}" x2="${B.x1}" y2="${base}"/>`;
    o.items.forEach((it, k) => {
      const cx = B.x0 + slot * (k + 0.5), h = Math.max(3, ((base - top) * Math.max(0, it.v)) / mx), hi = o.hi === k || it.hi;
      s += `<rect class="vz-bar ${clay(it.tone || (hi ? "orange" : o.tone), "blue")}" filter="url(#clay)" x="${cx - bw / 2}" y="${base - h}" width="${bw}" height="${h}" rx="7" style="animation-delay:${k * 0.06}s"/>`;
      s += tx(cx, base - h - 8, (it.note != null ? it.note : num(it.v, o.fmt) + (o.unit || "")), hi ? "vz-val vz-strong" : "vz-val", 'text-anchor="middle"');
      s += tx(cx, base + 18, it.label, "vz-lab", `text-anchor="middle"${String(it.label).length * 7.4 > slot ? ` textLength="${slot - 6}" lengthAdjust="spacingAndGlyphs"` : ""}`);
    });
    if (o.ref) { const ry = base - ((base - top) * o.ref.v) / mx; s += `<line class="vz-ref" x1="${B.x0}" y1="${ry}" x2="${B.x1}" y2="${ry}" style="stroke:${col(o.ref.tone, "bad")}"/>` + (o.ref.label ? `<rect x="${B.x1 - String(o.ref.label).length * 6.6 - 12}" y="${ry - 19}" width="${String(o.ref.label).length * 6.6 + 12}" height="17" rx="5" style="fill:${col(o.ref.tone, "bad")}"/>` + tx(B.x1 - String(o.ref.label).length * 6.6 - 6, ry - 6.5, o.ref.label, "vz-boxlab") : ""); }
    return { svg: s, b: { x0: B.x0, y0: B.y0, x1: B.x1, y1: B.y1 } };
  }

  // ------------------------------------------------------------------ seq (tokens, time steps)
  function seq(o) {
    const B = BOX(o.box), N = o.items.length, items = o.items.map((i) => (typeof i === "object" ? i : { t: i }));
    const slot = (B.x1 - B.x0) / N, w = o.w || Math.min(120, o.chain ? slot * 0.66 : slot - 14), h = 42, cy = o.arcs ? B.y1 - h / 2 - (items.some((i) => i.sub) ? 20 : 4) : (B.y0 + B.y1) / 2;
    const cx = (k) => B.x0 + slot * (k + 0.5);
    let s = o.title ? tx((B.x0 + B.x1) / 2, B.y0 + 14, o.title, "vz-name", 'text-anchor="middle"') : "";
    (o.arcs || []).forEach((a) => {
      const x1 = cx(a.a), x2 = cx(a.b), top = cy - h / 2 - 4, lift = Math.min(top - B.y0 - (o.title ? 26 : 8), 26 + Math.abs(a.b - a.a) * 24), c = col(a.tone, "violet");
      s += `<path class="vz-arc" d="M${x1},${top} C${x1},${top - lift} ${x2},${top - lift} ${x2},${top}" style="stroke:${c};stroke-width:${(1.5 + (a.w ?? 0.5) * 9).toFixed(1)};opacity:${(0.35 + (a.w ?? 0.5) * 0.6).toFixed(2)}"/>`;
      if (a.label) s += tx((x1 + x2) / 2, top - lift * 0.75 - 6, a.label, "vz-lab vz-small", `text-anchor="middle" style="fill:${c}"`);
    });
    if (o.chain) for (let k = 0; k < N - 1; k++) {
      const x1 = cx(k) + w / 2 + 3, x2 = cx(k + 1) - w / 2 - 3;
      s += `<line class="vz-link" x1="${x1}" y1="${cy}" x2="${x2 - 6}" y2="${cy}"/><path class="vz-head" d="M${x2},${cy} l-9,-5 v10 Z"/>`;
      if (o.pulse) { const T = (N - 1) * 0.7, a0 = Math.max(0.001, k / (N - 1)), a1 = Math.min(0.999, (k + 1) / (N - 1)); s += `<circle r="4.5" fill="${TONE.orange}" opacity="0"><animateMotion dur="${T}s" repeatCount="indefinite" path="M${x1},${cy} L${x2},${cy}" keyPoints="0;0;1;1" keyTimes="0;${a0.toFixed(3)};${a1.toFixed(3)};1" calcMode="linear"/><animate attributeName="opacity" dur="${T}s" repeatCount="indefinite" values="0;0;1;1;0;0" keyTimes="0;${a0.toFixed(3)};${(a0 + 0.001).toFixed(3)};${(a1 - 0.001).toFixed(3)};${a1.toFixed(3)};1"/></circle>`; }
    }
    items.forEach((it, k) => {
      const x = cx(k), t = String(it.t), fit = t.length * 8.6 > w - 12 ? ` textLength="${w - 14}" lengthAdjust="spacingAndGlyphs"` : "";
      s += `<rect class="${clay(it.tone || o.tone, "cream")}${it.hi ? " vz-chip-hi" : ""}" filter="url(#clay)" x="${x - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" rx="13"/>` +
        (it.hi ? `<rect class="vz-hi" x="${x - w / 2 - 3}" y="${cy - h / 2 - 3}" width="${w + 6}" height="${h + 6}" rx="15"/>` : "") +
        tx(x, cy + 5, t, "vz-tok", `text-anchor="middle"${fit}`) + (it.sub ? tx(x, cy + h / 2 + 16, it.sub, "vz-lab vz-small", 'text-anchor="middle"') : "");
    });
    const yTop = Math.min(cy - h / 2, ...(o.arcs || []).map((a) => cy - h / 2 - 4 - Math.min(cy - h / 2 - 4 - B.y0 - (o.title ? 26 : 8), 26 + Math.abs(a.b - a.a) * 24) - 22));
    return { svg: s, b: { x0: B.x0, y0: Math.min(o.title ? B.y0 : 1e9, yTop), x1: B.x1, y1: cy + h / 2 + (items.some((i) => i.sub) ? 22 : 0) } };
  }

  // ------------------------------------------------------------------ table (cost tables, comparisons)
  function table(o) {
    const B = BOX(o.box), C = o.cols.length, R = o.rows.length, mt = o.title ? 26 : 0;
    const lw = Math.min(200, Math.max(70, ...o.rows.map((r) => String(r.label || "").length * 8.4 + 22)));
    const cw = Math.min(o.cw || 220, (B.x1 - B.x0 - lw) / C), rh = Math.min(54, (B.y1 - B.y0 - mt - 30) / R);
    const W = lw + cw * C, x0 = o.align === "left" ? B.x0 : o.align === "right" ? B.x1 - W : (B.x0 + B.x1 - W) / 2, y0 = B.y0 + mt + Math.max(0, (B.y1 - B.y0 - mt - 30 - rh * R) / 2);
    let s = o.title ? tx(x0 + W / 2, y0 - 12, o.title, "vz-name", 'text-anchor="middle"') : "";
    o.cols.forEach((c, k) => { s += tx(x0 + lw + cw * k + cw / 2, y0 + 18, c, "vz-name vz-th", 'text-anchor="middle"'); });
    o.rows.forEach((row, r) => {
      const y = y0 + 30 + r * rh, hi = row.hi;
      s += `<rect class="vz-cell${hi ? " vz-rowhi" : ""}" x="${x0}" y="${y + 2}" width="${lw - 6}" height="${rh - 4}" rx="8"/>` + tx(x0 + 12, y + rh / 2 + 5, row.label, "vz-lab vz-rowlab");
      row.cells.forEach((c, k) => {
        const cell = typeof c === "object" && c !== null ? c : { t: c }, x = x0 + lw + cw * k, t = String(cell.t ?? "");
        s += `<rect class="vz-cell" x="${x + 3}" y="${y + 2}" width="${cw - 6}" height="${rh - 4}" rx="8"/>`;
        if (cell.tone) s += `<rect x="${x + 3}" y="${y + 2}" width="${cw - 6}" height="${rh - 4}" rx="8" style="fill:${col(cell.tone)};opacity:.22"/>`;
        s += tx(x + cw / 2, y + rh / 2 + 5, t, "vz-val vz-cellv vz-tcell", `text-anchor="middle"${cell.tone ? ` style="fill:${col(cell.tone)}"` : ""}${t.length * 7.6 > cw - 14 ? ` textLength="${cw - 16}" lengthAdjust="spacingAndGlyphs"` : ""}`);
      });
      if (hi) s += `<rect class="vz-hi" x="${x0 - 3}" y="${y - 1}" width="${W + 3}" height="${rh + 2}" rx="10"/>`;
    });
    return { svg: s, b: { x0, y0: y0 - mt, x1: x0 + W, y1: y0 + 30 + rh * R } };
  }

  function text(o) {
    const x = gx(o.at[0]), y = gy(o.at[1]), sz = o.size || 15, a = o.anchor || "middle";
    const w = String(o.text).length * sz * 0.55, x0 = a === "middle" ? x - w / 2 : a === "end" ? x - w : x;
    return { svg: tx(x, y, o.text, "vz-free", `text-anchor="${a}" style="font-size:${sz}px${o.tone ? ";fill:" + col(o.tone) : ""}"`), b: { x0, y0: y - sz, x1: x0 + w, y1: y + 4 } };
  }

  const T = { net, plot, heat, grid, bars, seq, text, table };
  BP.viz = {
    render(list) {
      const out = [];
      for (const o of [].concat(list || [])) {
        const fn = T[o.type]; if (!fn) { console.warn("viz: unknown type", o.type); continue; }
        const r = fn(o);
        out.push({ svg: `<g class="vz vz--${o.type}">${r.svg}</g>`, b: r.b });
      }
      return out;
    },
  };
})();
