/* Clay models for scene nodes. Each kind is drawn as the real thing:
   servers are rack units, databases are cylinders, caches are RAM sticks, users are little people.
   State shows like hardware does: status lights, steam when overloaded, grey and cracked when down.
   Everything is drawn around (0,0) = centre of the object. */
(() => {
  const CL = 'filter="url(#clay)"';
  const led = (x, y, st, r = 3.2) => `<circle class="led led-${st}" cx="${x}" cy="${y}" r="${r}"/>`;
  const emb = (icon, x, y, s) => `<g class="emb">${BP.iconG(icon, x, y, s)}</g>`;

  // group → { w, h, draw(clay, st, icon) }
  const G = {
    rack: { w: 78, h: 60, draw: (c, st, icon, plain) => {
      let s = `<rect class="node__clay ${c}" x="-39" y="-30" width="78" height="60" rx="11" ${CL}/>`;
      [-21, 1].forEach((u, k) => {
        s += `<rect class="inset" x="-31" y="${u}" width="62" height="18" rx="5"/>`;
        s += `<path class="slot" d="M-25,${u + 5} v8 M-20,${u + 5} v8 M-15,${u + 5} v8"/>`;
        s += led(23, u + 9, st) + `<circle class="led-sm led-${st}" cx="14" cy="${u + 9}" r="1.9" style="animation-delay:${k * 0.4}s"/>`;
      });
      if (!plain) s += emb(icon, -6, -19.5, 13);
      return s;
    } },
    cyl: { w: 70, h: 64, draw: (c, st, icon, plain) => {
      let s = `<path class="node__clay ${c}" d="M-34,-21 v40 a34,11 0 0 0 68,0 v-40 a34,11 0 0 0 -68,0 Z" ${CL}/>`;
      s += `<ellipse class="lite" cx="0" cy="-21" rx="34" ry="11"/>`;
      s += `<path class="band" d="M-34,-6 a34,11 0 0 0 68,0 M-34,8 a34,11 0 0 0 68,0"/>`;
      s += led(24, 6, st, 2.8);
      if (!plain) s += emb(icon, -8, -2, 15);
      return s;
    } },
    ram: { w: 88, h: 42, draw: (c, st) => {
      let s = `<rect class="node__clay ${c}" x="-44" y="-18" width="88" height="32" rx="6" ${CL}/>`;
      for (let i = 0; i < 4; i++) s += `<rect class="chip" x="${-36 + i * 18}" y="-12" width="14" height="15" rx="2.5"/>`;
      for (let i = 0; i < 11; i++) s += `<rect class="pin" x="${-38 + i * 7}" y="14" width="4" height="6" rx="1"/>`;
      s += `<path class="bolt" d="M3,-26 l-7,11 h6 l-3,9 l9,-12 h-6 l3,-8 z"/>`;
      return s + led(38, -12, st, 2.4);
    } },
    people: { w: 86, h: 56, draw: (c, st, icon, plain, n) => {
      const one = n === 1, figs = one ? [[0, 0, c]] : [[-25, 4, "clay-rose"], [25, 4, "clay-cyan"], [0, 0, c]];
      return figs.map(([x, y, cc]) => `<path class="node__clay ${cc}" d="M${x - 13},${26 + y} v-10 a13,13 0 0 1 26,0 v10 Z" ${CL}/><circle class="node__clay ${cc}" cx="${x}" cy="${-10 + y}" r="10.5" ${CL}/>`).join("");
    } },
    screen: { w: 86, h: 62, draw: (c, st, icon, plain) => {
      let s = `<rect class="node__clay ${c}" x="-10" y="18" width="20" height="10" rx="2" ${CL}/><rect class="node__clay ${c}" x="-24" y="25" width="48" height="7" rx="3.5" ${CL}/>`;
      s += `<rect class="node__clay ${c}" x="-42" y="-31" width="84" height="52" rx="8" ${CL}/>`;
      s += `<rect class="screen" x="-35" y="-24" width="70" height="38" rx="3"/>`;
      if (plain === "chart") s += `<path class="screen-line" d="M-28,8 L-14,-2 L-4,4 L10,-12 L28,-16"/>`;
      else s += `<circle class="screen-dot" cx="-29" cy="-19" r="1.6"/><circle class="screen-dot" cx="-24" cy="-19" r="1.6"/><rect class="screen-bar" x="-29" y="-12" width="40" height="4" rx="2"/><rect class="screen-bar" x="-29" y="-4" width="56" height="4" rx="2"/><rect class="screen-bar" x="-29" y="4" width="30" height="4" rx="2"/>`;
      return s;
    } },
    phone: { w: 42, h: 64, draw: (c) => `<rect class="node__clay ${c}" x="-20" y="-32" width="40" height="64" rx="9" ${CL}/><rect class="screen" x="-15" y="-24" width="30" height="44" rx="3"/><circle class="screen-dot" cx="0" cy="26" r="2"/>` },
    box: { w: 86, h: 44, draw: (c, st, icon) => {
      let s = `<rect class="node__clay ${c}" x="-43" y="-22" width="86" height="44" rx="13" ${CL}/>`;
      s += emb(icon, -34, -11, 22);
      [-12, -1, 10].forEach((y, k) => { s += `<rect class="port" x="16" y="${y - 3.5}" width="11" height="7" rx="1.5"/>` + led(33, y, st, 2.2); });
      return s;
    } },
    globe: { w: 62, h: 62, draw: (c, st, icon, plain) => {
      let s = `<circle class="node__clay ${c}" cx="0" cy="0" r="30" ${CL}/>`;
      s += `<path class="band" d="M-30,0 h60 M-26,-14 h52 M-26,14 h52"/><ellipse class="band" cx="0" cy="0" rx="13" ry="30"/>`;
      if (!plain) s += [[-14, -18, "clay-rose"], [17, -6, "clay-amber"], [-4, 16, "clay-green"]].map(([x, y, cc]) => `<circle class="node__clay ${cc}" cx="${x}" cy="${y}" r="5.5" ${CL}/>`).join("");
      return s;
    } },
    conveyor: { w: 92, h: 46, draw: (c) => {
      let s = `<rect class="node__clay clay-slate" x="-46" y="6" width="92" height="16" rx="8" ${CL}/>`;
      for (let i = 0; i < 6; i++) s += `<circle class="roller" cx="${-37 + i * 14.8}" cy="14" r="3.2"/>`;
      [-30, -6, 18].forEach((x) => { s += `<rect class="node__clay ${c}" x="${x - 10}" y="-20" width="22" height="24" rx="4" ${CL}/><path class="band" d="M${x - 8},-16 l9,8 l9,-8"/>`; });
      return s;
    } },
    chip: { w: 66, h: 66, draw: (c, st, icon) => {
      let s = "";
      for (let i = 0; i < 4; i++) { const o = -15 + i * 10; s += `<path class="pinline" d="M${o},-33 v8 M${o},25 v8 M-33,${o} h8 M25,${o} h8"/>`; }
      s += `<rect class="node__clay ${c}" x="-26" y="-26" width="52" height="52" rx="10" ${CL}/><rect class="inset" x="-16" y="-16" width="32" height="32" rx="6"/>`;
      return s + emb(icon, -10, -10, 20);
    } },
    paper: { w: 50, h: 62, draw: (c) => `<path class="node__clay clay-cream" d="M-22,-30 h30 l14,14 v46 h-44 Z" ${CL}/><path class="fold" d="M8,-30 v14 h14"/><path class="band" d="M-14,-6 h28 M-14,4 h28 M-14,14 h18"/>` },
    lock: { w: 54, h: 62, draw: (c) => `<path class="shackle" d="M-14,-6 v-10 a14,14 0 0 1 28,0 v10"/><rect class="node__clay ${c}" x="-24" y="-8" width="48" height="38" rx="8" ${CL}/><circle class="inset" cx="0" cy="7" r="5"/><rect class="inset" x="-2" y="9" width="4" height="10" rx="2"/>` },
    plaque: { w: 62, h: 58, draw: (c, st, icon) => `<rect class="node__clay ${c}" x="-31" y="-29" width="62" height="58" rx="15" ${CL}/>` + emb(icon, -13, -13, 26) },
  };
  const KIND = {
    server: ["rack", 1], service: ["rack"], worker: ["rack"], ws: ["rack"], gpu: ["chip"],
    db: ["cyl", 1], replica: ["cyl", 1], store: ["cyl"], data: ["cyl", 1], vector: ["cyl"], index: ["cyl"], search: ["cyl"],
    cache: ["ram"], users: ["people"], user: ["people", 0, 1], browser: ["screen"], monitor: ["screen", "chart"], phone: ["phone"],
    lb: ["box"], gateway: ["box"], limiter: ["box"], dns: ["globe", 1], cdn: ["globe"],
    queue: ["conveyor"], stream: ["conveyor"], llm: ["chip"], model: ["chip"], agent: ["chip"],
    file: ["paper"], doc: ["paper"], auth: ["lock"], secret: ["lock"],
  };
  const OY = -16; // object centre sits above the label
  BP.sculpt = {
    OY,
    geom(kind) { const g = G[(KIND[kind] || ["plaque"])[0]]; return { w: g.w, h: g.h }; },
    draw(kind, clay, st, icon) {
      const [gk, plain, one] = KIND[kind] || ["plaque"], g = G[gk];
      return { svg: g.draw(clay, st, icon, plain, one ? 1 : 3), w: g.w, h: g.h };
    },
    steam: (h) => `<g class="steam"><circle cx="20" cy="${-h / 2 - 2}" r="5"/><circle cx="29" cy="${-h / 2 - 9}" r="6.5"/><circle cx="24" cy="${-h / 2 - 18}" r="4.5"/></g>`,
    crack: (h) => `<path class="crack" d="M-8,${-h / 2 + 2} l6,12 l-5,8 l7,10"/>`,
  };
})();
