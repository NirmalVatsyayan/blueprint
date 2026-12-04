# Blueprint

Learn system design, algorithms, design patterns, AI, agents, machine learning and the math behind it by watching animated claymation diagrams.

| | |
|---|---|
| **Learn** | 302 step-by-step lessons (2,309 steps) in 35 modules and 6 sections |
| **Practice** | 580 quiz questions, one quiz per module |
| **Design Lab** | Build a system, add traffic, and see whether it holds |
| **Cheatsheets** | 83 printable one-page references |
| **Search** | ⌘K / Ctrl+K or `/` finds lessons, single steps and cheatsheets |

### What's covered

The home page groups the 35 modules into six sections.

- **Systems:**
  - Web: networking (IP, TCP, UDP), DNS, HTTP/1.1 to 3, TLS.
  - Scale: proxies, load balancing, caching, CDNs, autoscaling, rate limiting.
  - Data: SQL vs NoSQL, data modeling, indexes (B-tree and LSM), replication, sharding, transactions, CAP/PACELC, search engines.
  - Async: queues, pub/sub, delivery semantics, stream processing.
  - Reliability: circuit breakers, Raft consensus, observability, SLOs, disaster recovery, chaos engineering.
  - Services: microservices, gRPC/REST/GraphQL, containers and Kubernetes, 2PC and sagas.
  - Security: authentication, OAuth/OIDC/SSO, OWASP, encryption, secrets.
  - Delivery: CI/CD, deployments, feature flags, infra as code, incident response.
  - System design algorithms.
- **Search Technology:** text analysis, inverted indexes, BM25, query understanding, facets, PageRank, distributed search, HNSW/IVF/PQ vector indexes, hybrid search and reranking, learning to rank, nDCG/MRR.
- **Interviews (41 designs):**
  - Infrastructure, apps, marketplaces, low-level design, ML/AI systems and classic case studies.
  - Each has estimates, an API/data model and deep dives.
- **DSA:**
  - Complexity and trade-offs: best/average/worst case, amortized cost, space, time vs memory, cost tables for structures, sorts and graph algorithms. Every DSA, algorithm and pattern lesson ends with a best/worst/memory table.
  - Data structures: arrays, hash tables, lists, monotonic stack, trees, balanced trees (AVL, red-black, B+), heaps, tries, graphs, union-find, segment and Fenwick trees.
  - Algorithms: sorting, binary search, recursion, BFS/DFS, shortest paths, topological sort, MST, network flow, KMP/Rabin-Karp, number theory, randomized algorithms, DP.
  - Coding interview patterns: two pointers, sliding window, prefix sums, intervals, linked lists, trees, heaps, graphs, backtracking, greedy, DP patterns, bit tricks.
- **Patterns:** SOLID, all 23 Gang of Four patterns, dependency injection, anti-patterns, architecture patterns from layered to the strangler fig, and resilience patterns (timeout, retry with backoff, circuit breaker, bulkhead, fallback, rate limiting, load shedding, idempotency, hedging, health checks), each with why it matters, how it helps and when it hurts.
- **AI & Agents:**
  - LLM foundations: embeddings, decoding, RAG variants, gateways, GPU serving, evals.
  - Agents: prompting, reasoning, tools, memory, planning, MCP/A2A, frameworks.
  - Agentic design patterns: chaining, routing, parallelization, reflection, communication, goal monitoring, learning, prioritization, exploration, exception handling, human-in-the-loop, resource-aware.
  - Running agents in production.
  - Evals and hallucinations: eval sets, metrics, LLM-as-judge, RAG and agent evals, hallucination detection (atomic claims, NLI and small detectors, judges, semantic entropy, entity/regex/code checks), reduction, red teaming, online monitoring, evals in CI.
- **ML:**
  - Math for AI: vectors, matrices, eigenvectors/SVD, derivatives, gradients, chain rule, probability, Bayes, distributions, statistics, hypothesis tests, entropy.
  - ML foundations and classic algorithms.
  - Deep learning: backprop to transformers, generative models, training at scale.
  - Computer vision: CNNs to detection, segmentation and CLIP.
  - NLP: tokenization to LLM training and evaluation.
  - MLOps: feature stores, serving, monitoring, A/B tests.

Every lesson step has a short headline, an animated diagram, an "In the diagram" explanation under the picture, an automatic "What changed" list, and often a "Good to know" tip.

## Run it locally

Any static file server works. Pick one:

```sh
npm start                      # Node 18+, serves http://127.0.0.1:4320
PORT=8080 npm start            # another port
python3 -m http.server 4320    # no Node needed
```

Then open the printed address. Opening `index.html` straight from disk mostly works too, but a server is more reliable.

## Set up on a new machine

```sh
git clone <your-repo-url> blueprint
cd blueprint
npm run setup     # installs Playwright + a headless Chromium (only needed for tests)
npm start
```

You need Node 18 or newer for `npm start` and the tests. The site itself needs nothing.

## Test

```sh
npm test                         # everything (takes a few minutes)
ONLY=caching,rag npm test        # just these lessons, plus the page checks
PAGES=0 npm test                 # lessons only, skip the page checks
SHOTS=1 npm test                 # also save screenshots to tests/screenshots/
```

The test (`tests/check.mjs`) starts its own server and opens the site in headless Chromium. It checks that:

- every lesson in the curriculum exists;
- every step of every lesson draws without overlapping parts or anything spilling off the stage;
- the home, a module page, search, a full practice quiz, all Design Lab scenarios and the cheatsheets work at desktop, short laptop, phone and dark mode, with no sideways scrolling.

It exits with code 1 and lists the problems if anything fails. GitHub Actions runs it on every push and pull request (`.github/workflows/check.yml`).

---

## Project layout

```
index.html              page shell; loads the scripts below in order
css/
  app.css               base layout and type
  tools.css             Practice, Design Lab, Cheatsheets
  clay.css              the claymation skin, home deck, responsive rules
js/
  icons.js              Lucide icons (BP.icon)
  sculpt.js             clay objects for each node kind (servers, databases…)
  engine.js             the animated diagram engine (BP.Stage)
  viz.js                charts for math/ML steps: networks, plots, heatmaps, grids, bars, token rows, tables
  tools.js              Practice, Design Lab, Cheatsheets
  app.js                router, home, module pages, lesson player
  search.js             site search (⌘K)
content/
  curriculum.js         modules and lesson order (BP.MODULES), scene helpers (BP.S)
  lessons-*.js          the lessons, one file per area
  tool-data.js          quiz questions and cheatsheets (BP.DATA)
  extra-*.js            more quiz questions and cheatsheets, one file per area
scripts/serve.mjs       zero-dependency static server used by npm start and tests
tests/check.mjs         end-to-end checks
```

Routes are hash-based (`#/`, `#/m/<module>`, `#/learn/<lesson>/<step>`, `#/practice`, `#/lab`, `#/sheets`), so any static host works.

## Add content

### A lesson

1. Add `[id, "Title"]` to a module's `lessons` in `content/curriculum.js`. To add a module, copy an existing entry. Give it an `id`, `title`, `icon` (a Lucide name from `js/icons.js`), `tint` and `blurb`. Add a clay object for its home tile in `MOD_ART` in `js/app.js`.
2. Write the lesson in a `content/lessons-*.js` file:

```js
(() => {
  const { n, e, f, p } = BP.S, W = BP.S.with;
  const base = {
    nodes: { u: n(0, 3, "user", "You"), s: n(4, 3, "server", "Server"), d: n(8, 3, "db", "Database") },
    edges: [e("u", "s"), e("s", "d")],
    flows: [f(["u", "s", "d"], "req", 1, { back: true })],
  };
  BP.L("my-lesson", "One-line summary.", [
    ["concept", "Step title", "One or two short sentences.", base],
    ["problem", "Something breaks", "What goes wrong.", W(base, { nodes: { d: { state: "hot" } } }), [["Latency", "2 s", "bad"]]],
  ], "Intermediate");
})();
```

   - `n(col, row, kind, label, sub, extra)` places a node. Columns run from about 0 to 13 and rows from about 0.6 to 6.6. Keep nodes about 3 columns and 2 rows apart.
   - `kind` picks the clay object (`user`, `server`, `db`, `cache`, `queue`, `llm`, `agent`, `class`…). See `KINDS` in `js/engine.js`.
   - A scene can also carry `viz: [...]` for real charts (`net`, `plot`, `heat`, `grid`, `bars`, `seq`, `table`, `text`). The options are listed at the top of `js/viz.js`.
   - `extra` can set `state` (`ok`, `warn`, `hot`, `down`, `idle`), `count`, `util`, `tag: { text, tone }` and `icon`.
   - `e(a, b, style)` draws an edge. `style` is `"async"`, `"cut"`, `"off"` or `{ label, arrow }`.
   - `f(path, type, rate, { back })` animates packets. `type` is one of `req`, `write`, `event`, `token`, `slow`, `fail`.
   - `p(title, icon, ...lines)` draws a small panel. Lines starting with `~` are good, `!` bad, `#` muted.
   - `W(scene, changes)` makes a variant of a scene. Setting a node to `null` removes it.
   - Step kinds: `context`, `concept`, `problem`, `fix`, `tradeoff`, `insight`.
   - Each step can end with `{ see, tip }`. `see` (2–3 sentences, shown under the diagram) walks a beginner through the picture. `tip` is an optional "Good to know". The object goes in the 5th slot when the step has no metrics, otherwise the 6th.
   - To put a module on the home page, add its id to a section in `BP.SECTIONS` (in `content/curriculum.js`).
3. If you created a new file, add its `<script>` tag to `index.html` after the other lesson files.
4. Run `ONLY=my-lesson npm test`.

### A quiz question

Add to any list in `Q` in `content/tool-data.js`, or to an area's `content/extra-*.js` file (`BP.DATA.Q["key"] = [...]`):

```js
{ l: "my-lesson", q: "Question?", o: ["A", "B", "C", "D"], a: 1, e: "Why B is right." }
```

Questions are grouped into module quizzes by their lesson id (`l`).

### A cheatsheet

Add to `SHEETS` in `content/tool-data.js`, or call `BP.DATA.SHEETS.push(...)` in an `extra-*.js` file:

```js
{ g: "System design", t: "Title", i: "gauge", b: T([["Row", "value"]], ["Head 1", "Head 2"]) }
```

`g` is the tab and `i` is an icon. Use `T(rows, head)` for a table or `L(items)` for a list. A new tab needs a colour in `GT` in `js/tools.js`.

---

## Publish on GitHub Pages

```sh
gh auth login                                   # once
git init && git add -A && git commit -m "Blueprint"
gh repo create blueprint --public --source . --push
gh api -X POST repos/{owner}/blueprint/pages -f "source[branch]=main" -f "source[path]=/"
```

The site appears at `https://<user>.github.io/blueprint/` after a minute. `.nojekyll` is already included so GitHub serves the files as they are. Any other static host (Netlify, Vercel, Cloudflare Pages) also works with no build command and the project root as the output folder.

## Credits

Built by [Nirmal Vatsyayan](https://www.linkedin.com/in/nirmal-vatsyayan-65189016/). Icons: [Lucide](https://lucide.dev) (ISC licence).

## License

- **Code** (`js/`, `css/`, `scripts/`, `tests/`, `index.html`): [MIT](LICENSE).
- **Course content** (`content/`: lessons, quiz questions, cheatsheets): [CC BY-NC-SA 4.0](content/LICENSE). Share and adapt it with credit, not for commercial use, and under the same license.
- **Icons** in `js/icons.js`: Lucide, ISC. See [THIRD-PARTY-NOTICES](THIRD-PARTY-NOTICES).
