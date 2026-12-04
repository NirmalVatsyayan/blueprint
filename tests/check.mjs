// End-to-end check: opens every page and every lesson step in a real browser.
// Fails (exit 1) on any JavaScript error, overlapping diagram parts, or layout overflow.
//   npm test                     all checks
//   ONLY=caching,rag npm test    just those lessons (plus the page checks)
//   SHOTS=1 npm test             also save screenshots to tests/screenshots/
//   PAGES=0 npm test             lessons only, skip the page checks
import { chromium } from "playwright";
import { mkdir } from "node:fs/promises";
import { serve } from "../scripts/serve.mjs";

const server = await serve(0);
const URL = `http://127.0.0.1:${server.address().port}/`;
const SHOTS = process.env.SHOTS ? "tests/screenshots" : null;
if (SHOTS) await mkdir(SHOTS, { recursive: true });
const browser = await chromium.launch();
const errors = [];
const fail = (where, msg) => errors.push(`${where}: ${msg}`);

async function open(name, viewport, theme = "light") {
  const p = await browser.newPage({ viewport });
  p.on("pageerror", (e) => fail(name, e.message));
  p.on("console", (m) => { if (m.type() === "error") fail(name, "console: " + m.text()); });
  await p.goto(URL);
  await p.evaluate((t) => { localStorage.clear(); localStorage.setItem("bp:theme", JSON.stringify(t)); }, theme);
  await p.reload();
  return p;
}
const go = async (p, hash, wait = 700) => { await p.goto(URL + hash); await p.waitForTimeout(wait); };
const shot = async (p, name) => { if (SHOTS) await p.screenshot({ path: `${SHOTS}/${name}.png` }); };
const noSideScroll = async (p, where) => { if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) fail(where, "page scrolls sideways"); };

// 1. every lesson step: diagram parts must not overlap or leave the stage
const d = await open("desktop", { width: 1440, height: 900 });
await d.waitForTimeout(500);
const info = await d.evaluate(() => {
  const all = BP.MODULES.flatMap((m) => m.lessons.map(([id]) => id));
  return { all, mods: BP.MODULES.length, dataN: BP.MODULES.find((m) => m.id === "data").lessons.length, secs: BP.SECTIONS.map((x) => ({ id: x.id, n: x.mods.length })), missing: all.filter((id) => !BP.LESSONS[id]) };
});
if (info.missing.length) fail("curriculum", "lessons not written: " + info.missing.join(", "));
const ids = process.env.ONLY ? info.all.filter((i) => process.env.ONLY.split(",").includes(i)) : info.all;
let steps = 0;
for (const id of ids) {
  const n = await d.evaluate((id) => BP.LESSONS[id]?.steps.length || 0, id);
  // every step must visibly change the picture (a changed panel or dots alone is not enough)
  const still = await d.evaluate((id) => {
    const sig = (s) => JSON.stringify({ n: Object.fromEntries(Object.entries(s.nodes || {}).map(([k, v]) => [k, [v.at, v.kind, v.label, v.sub, v.state, v.tag, v.count, v.states, v.util, v.icon]])), e: s.edges, z: s.zones, v: s.viz ? JSON.stringify(s.viz, (k, x) => (typeof x === "function" ? String(x) : x)) : null });
    const st = BP.LESSONS[id]?.steps || [], out = [];
    for (let i = 1; i < st.length; i++) if (sig(st[i - 1].s) === sig(st[i].s)) out.push(i + 1);
    return out;
  }, id);
  if (still.length) fail(id, `diagram doesn't change at step ${still.join(", ")}`);
  for (let k = 1; k <= n; k++, steps++) {
    await go(d, `#/learn/${id}/${k}`, k === 1 ? 700 : 620);
    const bad = await d.evaluate(() => {
      const st = document.querySelector("#stage").getBoundingClientRect();
      const parts = [...document.querySelectorAll(".node:not(.is-leaving) .node__obj, .node:not(.is-leaving) .node__label, .node:not(.is-leaving) .node__sub, .node:not(.is-leaving) .node__tag rect:first-child, .edge__label rect, .zone text")]
        .map((r) => ({ id: (r.closest(".node")?.dataset.id || (r.closest(".zone") ? "zonelabel" : "edgelabel")) + ":" + (r.getAttribute("class") || "tag").split(" ")[0], r: r.getBoundingClientRect() }));
      const hit = (a, b) => a.left < b.right - 3 && b.left < a.right - 3 && a.top < b.bottom - 3 && b.top < a.bottom - 3;
      const out = [];
      for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
        const a = parts[i].id.split(":")[0], b = parts[j].id.split(":")[0];
        if (a === b && a !== "edgelabel") continue;
        if (hit(parts[i].r, parts[j].r)) out.push(parts[i].id + " overlaps " + parts[j].id);
      }
      const vz = [...document.querySelectorAll("#stage .vz")].map((g) => g.getBoundingClientRect());
      for (const r of vz) if (r.left < st.left - 1 || r.right > st.right + 1 || r.top < st.top - 1 || r.bottom > st.bottom + 1) out.push("visual outside the stage");
      for (const a of parts) for (const r of vz) if (a.id.split(":")[0] !== "edgelabel" && hit(a.r, { left: r.left + 4, right: r.right - 4, top: r.top + 4, bottom: r.bottom - 4 })) { out.push(a.id + " overlaps a visual"); break; }
      for (const a of parts) if (a.r.left < st.left - 1 || a.r.right > st.right + 1 || a.r.top < st.top - 1 || a.r.bottom > st.bottom + 1) out.push(a.id + " outside the stage");
      return out;
    });
    if (bad.length) fail(`${id}/${k}`, bad.join(", "));
  }
}

// 2. pages, on desktop, a short laptop, a phone, and in dark mode
const sizes = process.env.PAGES === "0" ? [] : [["desktop", { width: 1440, height: 900 }, "light"], ["laptop", { width: 1280, height: 720 }, "light"], ["phone", { width: 390, height: 844 }, "light"], ["dark", { width: 1440, height: 900 }, "dark"]];
for (const [tag, vp, theme] of sizes) {
  const p = await open(tag, vp, theme);
  const wide = vp.width > 900;
  await go(p, "#/", 900); await noSideScroll(p, tag + " home"); await shot(p, `${tag}-home`);
  for (const sec of info.secs) {
    await p.click(`[data-sec="${sec.id}"]`); await p.waitForTimeout(350); await noSideScroll(p, `${tag} home ${sec.id}`);
    if (await p.$$eval(".tile", (t) => t.length) !== sec.n) fail(`${tag} home ${sec.id}`, `expected ${sec.n} module tiles`);
    const clipped = await p.evaluate(() => [...document.querySelectorAll(".tile")].some((t) => t.getBoundingClientRect().bottom > innerHeight + 1));
    if (clipped && vp.width > 900) fail(`${tag} home ${sec.id}`, "tiles run off the screen");
  }
  await p.click('[data-sec="sd"]'); await p.waitForTimeout(300);
  if (wide) { await p.hover('[data-mod="data"]'); await p.waitForTimeout(400); }
  await p.click('[data-mod="data"]'); await p.waitForTimeout(800); await noSideScroll(p, tag + " module");
  const nData = info.dataN; if (await p.$$eval(".lcard", (c) => c.length) !== nData) fail(tag + " module", `expected ${nData} lesson cards in Data at Scale`);
  await go(p, "#/"); await p.click(".findbtn"); await p.fill("#finder-q", "cach"); await p.waitForTimeout(300);
  if (!(await p.$$eval(".finder__item", (c) => c.length))) fail(tag + " search", "no results for 'cach'");
  await p.keyboard.press("Enter"); await p.waitForTimeout(300);
  if (!(await p.evaluate(() => location.hash.startsWith("#/learn/")))) fail(tag + " search", "Enter did not open a result");

  // the lesson's Next button stays on screen and at the same height on every step
  const nextY = new Set();
  for (const [lid, n] of [["design-chat", 8], ["backprop", 8], ["replication", 7]]) for (let k = 1; k <= n; k++) {
    await go(p, `#/learn/${lid}/${k}`, 150);
    const r = await p.evaluate(() => { const b = document.querySelector(".stepcard__nav .btn--primary").getBoundingClientRect(); return [Math.round(b.top), b.bottom <= innerHeight + 1]; });
    nextY.add(r[0]); if (!r[1]) fail(`${tag} lesson ${lid}/${k}`, "Next button is below the screen");
  }
  if (nextY.size > 1) fail(tag + " lesson", `Next button moves between steps (${[...nextY].join(", ")})`);

  await go(p, "#/practice"); await noSideScroll(p, tag + " practice"); await shot(p, `${tag}-practice`);
  await go(p, "#/practice/web", 900);
  for (let k = 0; k < 20; k++) { const o = await p.$(".qopt:not(:disabled)"); if (o) await o.click(); const nb = await p.$("#qn:not(:disabled)"); if (!nb) break; await nb.click(); await p.waitForTimeout(120); }
  if (!(await p.$(".medal"))) fail(tag + " practice", "quiz did not reach the results screen");
  await noSideScroll(p, tag + " quiz"); await shot(p, `${tag}-quiz-result`);

  for (const sc of ["url", "feed", "chat", "rag", "llm"]) { await go(p, "#/lab/" + sc, 800); await noSideScroll(p, `${tag} lab ${sc}`); }
  for (const k of ["lb", "cache", "monitoring", "multiAZ"]) { await p.click(`[data-t="${k}"]`); await p.waitForTimeout(80); }
  await p.click('[data-n="servers"][data-d="1"]'); await p.waitForTimeout(900); await shot(p, `${tag}-lab`);

  await go(p, "#/sheets"); await noSideScroll(p, tag + " sheets");
  await p.click('[data-g="AI engineering"]'); await p.waitForTimeout(300); await shot(p, `${tag}-sheets`);
  if (wide) {
    const over = await p.evaluate(() => document.querySelector(".page1").getBoundingClientRect().bottom > innerHeight + 2);
    if (over && vp.height >= 900) fail(tag + " sheets", "page taller than the screen");
  }
  await p.close();
}

await browser.close(); server.close();
console.log(`Checked ${ids.length} lessons (${steps} steps) and all pages at 4 sizes.`);
if (errors.length) { console.log(`\n${errors.length} problem(s):`); errors.forEach((e) => console.log("  - " + e)); process.exit(1); }
console.log("All good.");
