/* How the Web Works (rest) + Growing a Service (rest). */
(() => {
  const { n, e, f, p } = BP.S, W = BP.S.with;

  // ---------------------------------------------------------------- Napkin math
  {
    const VR = [7.2, 0.8, 13, 6.4];
    const base = {
      nodes: { u: n(0, 3, "users", "Users", "10M a day"), s: n(3, 3, "server", "App servers", "", { util: 0.4 }), d: n(6, 3, "db", "Database") },
      edges: [e("u", "s"), e("s", "d")],
      flows: [f(["u", "s", "d"], "req", 2, { back: true })],
    };
    BP.L("napkin-math", "Quick estimates for traffic, servers and storage.", [
      ["context", "Estimate before you build", "Rough numbers tell you if you need one server or a hundred.", base, [["Daily users", "10M"]],
        { see: "A simple setup: 10 million users a day talk to App servers, which read and write a Database. Before drawing anything fancier, we estimate how much traffic and data this really means.",
          tip: "Round hard: 86,400 seconds a day is about 100,000. Being within 2–3× is good enough to choose a design." }],
      ["concept", "Requests per second", "Turn daily numbers into per-second numbers — that's what servers feel.",
        W(base, { nodes: { s: { tag: { text: "2,300/s", tone: "plain" } } }, viz: [{ type: "table", box: VR, title: "daily → per second", cols: ["Value"], rows: [
          { label: "Users a day", cells: ["10M"] }, { label: "× requests each", cells: ["20"] }, { label: "= requests a day", cells: ["200M"] },
          { label: "÷ seconds a day", cells: ["86,400"] }, { label: "= per second", cells: [{ t: "≈ 2,300", tone: "good" }], hi: true }] }] }), [["Average", "2,300/s"]],
        { see: "A worked table sits beside the system. 10M users making 20 requests each is 200M a day; divided by 86,400 seconds that is about 2,300 a second, the number now tagged on the App servers." }],
      ["concept", "Plan for the peak", "Traffic isn't flat. Busy hours run 2–3× the average.",
        W(base, { nodes: { s: { util: 0.95, state: "hot" } }, flows: [f(["u", "s", "d"], "req", 5, { back: true })], panel: p("Peak", "trend", "2,300/s × 3", "~ ≈ 7,000/s") }), [["Peak", "7,000/s", "warn"]],
        { see: "The dots speed up and the App servers glow hot: this is the evening peak at about 7,000 requests a second. Servers sized for the average would fall over right now.",
          tip: "Special events spike far higher: a sale, a cricket final or New Year's midnight can bring 10× normal traffic." }],
      ["concept", "How many servers?", "Divide peak by what one server handles, then add headroom.",
        W(base, { nodes: { s: { count: 10, util: 0.7, state: "ok" } }, flows: [f(["u", "s", "d"], "req", 5, { back: true })], panel: p("Servers", "server", "7,000 ÷ 1,000 per server = 7", "~ + 30% headroom → 10") }), [["Servers", "10"]],
        { see: "The App servers are now a stack of 10. Each runs at about 70% even at the peak, leaving room for a server to fail or traffic to jump." }],
      ["concept", "How much storage?", "Size × count × time.",
        W(base, { nodes: { d: { tag: { text: "~1 TB / year", tone: "plain" } } }, panel: p("Storage", "database", "1M posts a day × 2 KB", "= 2 GB a day", "~ ≈ 730 GB a year") }), [["Per year", "~1 TB"]],
        { see: "The Database now carries a \"~1 TB / year\" tag. One million small posts a day add up to under a terabyte a year, which fits on one machine; photos would be a very different story.",
          tip: "Multiply by the number of copies too: 3 replicas plus backups turns 1 TB into 4 TB or more." }],
      ["concept", "Bandwidth", "Requests × response size gives the traffic leaving your servers.",
        W(base, { flows: [f(["u", "s", "d"], "req", 2, { back: true }), f(["s", "u"], "write", 3)], panel: p("Bandwidth", "waves", "7,000/s × 50 KB", "= 350 MB/s", "~ ≈ 2.8 Gbit/s at peak") }), [["Peak egress", "2.8 Gbit/s", "warn"]],
        { see: "The purple dots flowing back to Users are page data. At 7,000 responses a second of 50 KB each, the servers push out about 2.8 gigabits a second, which shapes network and cloud bills.",
          tip: "Bytes × 8 = bits. Network links are sold in bits per second, while files are measured in bytes, so this mix-up is common." }],
      ["insight", "Numbers worth knowing", "Memory is fast, disks are slower, crossing the planet is slowest.",
        W(base, { viz: [{ type: "table", box: VR, title: "rough time for one access", cols: ["Time", "vs memory"], rows: [
          { label: "Memory", cells: [{ t: "100 ns", tone: "good" }, "1×"] }, { label: "SSD read", cells: ["100 µs", "1,000×"] },
          { label: "Same datacenter", cells: ["0.5 ms", "5,000×"] }, { label: "Other continent", cells: [{ t: "150 ms", tone: "bad" }, { t: "1.5M×", tone: "bad" }], hi: true }] }] }), [["Memory vs SSD", "1,000×"]],
        { see: "Back to the simple picture with a latency table beside it. Memory takes 100 ns, an SSD read 1,000 times longer, and a trip to another continent 150 ms, which is why caches live in memory and data lives near its users." }],
    ]);
  }

  // ---------------------------------------------------------------- APIs
  {
    const base = {
      nodes: { a: n(0, 3, "phone", "Mobile app"), g: n(3, 3, "gateway", "API"), s: n(6, 3, "service", "Orders"), d: n(9, 3, "db", "Orders DB") },
      edges: [e("a", "g"), e("g", "s"), e("s", "d")],
      flows: [f(["a", "g", "s", "d"], "req", 1.2, { back: true })],
    };
    // nodes on the top row, a table underneath
    const top = W(base, { nodes: { a: { at: [0, 1] }, g: { at: [3, 1] }, s: { at: [6, 1] }, d: { at: [9, 1] } } }), VB = [0.2, 2.9, 12.8, 6.5];
    BP.L("apis", "REST, GraphQL, gRPC, paging and safe retries.", [
      ["context", "A contract between programs", "An API says what you can ask for and what you get back. Clients depend on it, so change it carefully.", base,
        { see: "The Mobile app sends a request (orange) through the API to the Orders service, which reads the Orders DB; the answer returns in teal. The app only knows the API's shape, never the database behind it.",
          tip: "Old app versions stay on phones for years, so a mobile API must keep working for clients you can't update." }],
      ["concept", "REST", "Things are URLs, actions are HTTP verbs. Simple and easy to cache.",
        W(top, { viz: [{ type: "table", box: VB, cols: ["Does", "Answer"], rows: [
          { label: "GET /orders/42", cells: ["read one", "200 OK"] }, { label: "GET /orders", cells: ["list", "200 OK"] },
          { label: "POST /orders", cells: ["create", { t: "201 Created", tone: "good" }], hi: true }, { label: "PUT /orders/42", cells: ["replace", "200 OK"] },
          { label: "DELETE /orders/42", cells: ["remove", "204 No Content"] }] }] }),
        { see: "The system moves up and a table of REST calls fills the space below. Each order has its own URL and the verb says what to do; the highlighted POST creates an order and answers 201 Created." }],
      ["concept", "GraphQL", "The client asks for exactly the fields it needs, in one request.",
        W(top, { nodes: { g: { label: "GraphQL API", tag: { text: "order(42) { total }", tone: "plain" } } }, viz: [{ type: "table", box: VB, title: "showing one order's total", cols: ["REST", "GraphQL"], rows: [
          { label: "Round trips", cells: ["3", { t: "1", tone: "good" }] }, { label: "Fields sent back", cells: ["all 40", { t: "1", tone: "good" }] },
          { label: "HTTP caching", cells: [{ t: "easy", tone: "good" }, { t: "hard", tone: "warn" }] }, { label: "Cost of one call", cells: ["fixed", { t: "client decides", tone: "warn" }] }] }] }),
        { see: "The API is now a GraphQL endpoint, tagged with the query the app sends. The table compares it with REST for one screen: one round trip and one field instead of three calls and 40 fields, but caching gets harder.",
          tip: "GraphQL makes HTTP caching harder and lets clients write very expensive queries, so add depth and cost limits." }],
      ["concept", "gRPC between services", "Binary, fast and strictly typed — common for service-to-service calls.",
        W(base, { nodes: { pay: n(6, 5.4, "service", "Payments") }, edges: [...base.edges, e("s", "pay", { label: "gRPC" })], flows: [...base.flows, f(["s", "pay"], "event", 1, { back: true })] }),
        { see: "A Payments service appears below Orders. Orders calls it over gRPC (blue dots): compact binary messages with a shared schema, so both sides agree on every field type." }],
      ["concept", "Pagination", "Never return everything. Return a page plus a cursor for the next one.",
        W(base, { panel: p("Paging", "list", "GET /orders?limit=20", "~ → items + next=abc123") }), [["Per page", "20"]],
        { see: "The app asks for 20 orders and gets back those 20 plus a cursor, a bookmark for where to continue. The next request passes the cursor to get the following page.",
          tip: "Prefer cursors over page numbers with OFFSET: offsets get slow on deep pages and skip or repeat items when new rows arrive." }],
      ["concept", "Safe retries", "Networks retry. An idempotency key makes a repeated request harmless.",
        W(top, { nodes: { s: { tag: { text: "seen 7f3a", tone: "good" } } }, flows: [f(["a", "g", "s"], "write", 1.2, { back: true }), f(["a", "g"], "fail", 0.5)],
          viz: [{ type: "table", box: VB, title: "Idempotency-Key: 7f3a", cols: ["Key", "What Orders does"], rows: [
            { label: "Try 1", cells: ["7f3a", { t: "charge $30", tone: "good" }] }, { label: "Try 2 (retry)", cells: ["7f3a", "replay reply"], hi: true },
            { label: "Try 3 (retry)", cells: ["7f3a", "replay reply"] }] }] }), [["Double charges", "0", "good"]],
        { see: "Some requests fail on the way (red dots) and the app sends them again. The table shows three tries with the same key, 7f3a: only the first charges $30, and Orders, tagged \"seen 7f3a\", replays that first reply for the retries.",
          tip: "Stripe's payments API works exactly this way. GET, PUT and DELETE should be safe to repeat by design; POST needs a key." }],
      ["tradeoff", "Versioning", "Adding fields is safe. For breaking changes, ship a new version and keep the old one running for a while.",
        W(base, { nodes: { a: { at: [0, 1.6], label: "Old app", tag: { text: "version 3.1", tone: "warn" } }, a2: n(0, 4.6, "phone", "New app", "", { tag: { text: "version 4.0", tone: "good" } }) },
          edges: [e("a", "g", { label: "/v1" }), e("a2", "g", { label: "/v2" }), e("g", "s"), e("s", "d")],
          flows: [f(["a", "g", "s", "d"], "req", 0.5, { back: true }), f(["a2", "g", "s", "d"], "req", 1.2, { back: true })] }),
        { see: "There are now two apps. The Old app still calls /v1 and the New app calls /v2; the API serves both side by side, and old-app traffic (fewer dots) fades as people update." }],
    ]);
  }

  // ---------------------------------------------------------------- Scale up or out
  {
    const one = {
      nodes: { u: n(0, 3, "users", "Users", "3,000 req/s"), s: n(4, 3, "server", "Server", "8 cores", { util: 0.98, state: "hot" }) },
      edges: [e("u", "s")], flows: [f(["u", "s"], "slow", 3, { back: true })],
    };
    const out = {
      nodes: { u: n(0, 3, "users", "Users", "3,000 req/s"), lb: n(3, 3, "lb", "Load balancer"),
        a: n(6, 1, "server", "Server", "", { util: 0.5 }), b: n(6, 3, "server", "Server", "", { util: 0.5 }), c: n(6, 5, "server", "Server", "", { util: 0.5 }) },
      edges: [e("u", "lb"), e("lb", "a"), e("lb", "b"), e("lb", "c")],
      flows: [f(["u", "lb", "a"], "req", 1, { back: true }), f(["u", "lb", "b"], "req", 1, { back: true }), f(["u", "lb", "c"], "req", 1, { back: true })],
    };
    BP.L("vertical-horizontal", "Bigger machine or more machines.", [
      ["problem", "One server is full", "Traffic outgrew the box.", one, [["CPU", "98%", "bad"]],
        { see: "3,000 requests a second hit one 8-core Server. It glows hot at 98% CPU and the yellow dots crawl because every request waits for a turn." }],
      ["fix", "Scale up", "Buy a bigger machine. No code changes — but there's a size limit, and it's still one box that can fail.",
        W(one, { nodes: { s: { label: "Bigger server", sub: "64 cores", util: 0.45, state: "ok", tag: { text: "$$$", tone: "warn" } } }, flows: [f(["u", "s"], "req", 3, { back: true })] }), [["CPU", "45%", "good"], ["Cost", "8×", "warn"]],
        { see: "The same single box, swapped for a 64-core machine. CPU drops to 45% and requests flow normally, but the \"$$$\" tag shows the price: big machines cost far more per core.",
          tip: "This is called vertical scaling. The largest cloud machines have hundreds of cores and terabytes of RAM, so it goes further than people expect." }],
      ["fix", "Scale out", "Add more ordinary machines behind a load balancer. Almost no limit, and one can fail safely.", out, [["CPU", "50% each", "good"], ["Can lose", "1 server", "good"]],
        { see: "Now a Load balancer spreads the traffic over three ordinary Servers, each about half busy. Need more? Add a fourth. If one dies, the other two carry on." }],
      ["tradeoff", "The catch", "Scaling out only works if servers keep no user data of their own.",
        W(out, { nodes: { u: { label: "Ana", sub: "logged in", kind: "user" }, a: { tag: { text: "Ana's session", tone: "warn" } }, b: { tag: { text: "who is Ana?", tone: "bad" } }, c: { state: "idle" } },
          flows: [f(["u", "lb", "a"], "req", 0.8, { back: true }), f(["u", "lb", "b"], "fail", 0.8)],
          panel: p("Scale out needs", "list", "stateless servers", "~ shared data somewhere else") }),
        { see: "Ana logged in on the top server, which keeps her session in its own memory. Her next request lands on the middle server (red dots), which has never heard of her, so scaling out breaks until that state moves somewhere shared.",
          tip: "This is why the next lesson, Stateless Servers, matters: it's the price of admission for scaling out." }],
      ["problem", "The database is next", "Scaling out the app moves the bottleneck to the shared database.",
        W(out, { nodes: { d: n(9, 3, "db", "Database", "one box", { util: 0.95, state: "hot", tag: { text: "95% CPU", tone: "bad" } }) },
          edges: [...out.edges, e("a", "d"), e("b", "d"), e("c", "d")],
          flows: [f(["u", "lb", "a", "d"], "req", 1, { back: true }), f(["u", "lb", "b", "d"], "slow", 1, { back: true }), f(["u", "lb", "c", "d"], "req", 1, { back: true })] }), [["DB CPU", "95%", "bad"]],
        { see: "All three servers query one Database, which now glows hot at 95%. Adding more app servers would only send it more work.",
          tip: "Databases are harder to scale out than app servers. The usual order is: cache, read replicas, then sharding." }],
      ["insight", "Usually both", "Scale up first — it's simple. Scale out when you hit the ceiling or need redundancy.", out,
        { see: "Back to the load-balanced servers. Each one can itself be a reasonably big machine, so real systems scale up and out at the same time." }],
    ]);
  }

  // ---------------------------------------------------------------- Stateless servers
  {
    const base = {
      nodes: { u: n(0, 3, "user", "Ana"), lb: n(3, 3, "lb", "Load balancer"),
        a: n(6, 1.6, "server", "Server 1", "", { tag: { text: "Ana's session", tone: "plain" } }), b: n(6, 4.6, "server", "Server 2", "", { tag: { text: "who is Ana?", tone: "bad" } }) },
      edges: [e("u", "lb"), e("lb", "a"), e("lb", "b")],
      flows: [f(["u", "lb", "b"], "fail", 0.8)],
    };
    const shared = {
      nodes: { u: n(0, 3, "user", "Ana"), lb: n(3, 3, "lb", "Load balancer"), a: n(6, 1.6, "server", "Server 1"), b: n(6, 4.6, "server", "Server 2"),
        st: n(9, 3, "cache", "Session store", "shared") },
      edges: [e("u", "lb"), e("lb", "a"), e("lb", "b"), e("a", "st"), e("b", "st")],
      flows: [f(["u", "lb", "a", "st"], "req", 1, { back: true }), f(["u", "lb", "b", "st"], "req", 1, { back: true })],
    };
    BP.L("stateless", "Keep user state out of the servers.", [
      ["problem", "Sessions in memory", "Ana logged in on server 1. Her next request lands on server 2, which doesn't know her.", base, [["Logged out", "50%", "bad"]],
        { see: "Server 1 holds Ana's session in its own memory. The Load balancer sends her next request to Server 2 (red dots), which has never seen her, so she's suddenly logged out.",
          tip: "Anything kept in one server's memory or local disk is state: sessions, shopping carts, uploaded files, in-memory counters." }],
      ["fix", "Sticky sessions", "Pin each user to one server. It works, but load gets uneven and sessions vanish if that server dies.",
        W(base, { nodes: { lb: { sub: "sticky" }, b: { tag: null, state: "idle" } }, flows: [f(["u", "lb", "a"], "req", 1.5, { back: true })] }), [["Logged out", "0%"], ["If server 1 dies", "lost", "warn"]],
        { see: "The Load balancer is now sticky: it remembers Ana belongs to Server 1 and always sends her there. Server 2 sits idle for her, and if Server 1 restarts her session is gone." }],
      ["fix", "Move state out", "Keep sessions in a shared store. Any server can answer any request.", shared, [["Logged out", "0%", "good"]],
        { see: "A shared Session store (often Redis) sits to the right. Whichever server gets Ana's request looks up her session there, so both servers work equally well for her.",
          tip: "The session store itself must be fast and replicated, since every request now depends on it." }],
      ["concept", "Or use a token", "Put the session in a signed token the client sends every time. No lookup needed.",
        W(shared, { nodes: { st: null }, edges: [e("u", "lb"), e("lb", "a"), e("lb", "b")], flows: [f(["u", "lb", "a"], "req", 1, { back: true }), f(["u", "lb", "b"], "req", 1, { back: true })],
          panel: p("Signed token", "key", "{ user: Ana, expires: 18:00 }", "+ signature", "~ server checks the signature") }),
        { see: "The Session store is gone. Ana's app sends a signed token with each request, and any server can check the signature on its own without asking anyone.",
          tip: "Tokens such as JWTs are hard to revoke before they expire, so keep their lifetime short, like 15 minutes, and refresh them." }],
      ["insight", "Now servers are disposable", "Add, remove or restart servers any time — nobody gets logged out.",
        W(shared, { nodes: { a: { count: 3 }, b: { count: 3 } } }), [["Servers", "6"], ["Logged out", "0%", "good"]],
        { see: "Each server is now a stack of three, six in all. Because none of them holds anything unique, autoscaling and rolling deploys can add or kill them freely." }],
    ]);
  }

  // ---------------------------------------------------------------- CDN
  {
    const far = {
      nodes: { u: n(0, 3, "user", "You", "Sydney"), o: n(9, 3, "server", "Origin", "Virginia", { util: 0.9, state: "warn" }) },
      edges: [e("u", "o", { label: "16,000 km" })],
      flows: [f(["u", "o"], "slow", 1.2, { back: true })],
    };
    const near = {
      nodes: { u: n(0, 3, "user", "You", "Sydney"), c: n(4.5, 3, "cdn", "CDN edge", "Sydney"), o: n(9, 3, "server", "Origin", "Virginia", { util: 0.1 }) },
      edges: [e("u", "c", { label: "20 km" }), e("c", "o")],
      flows: [f(["u", "c"], "req", 2.5, { back: true })],
    };
    const nearTop = W(near, { nodes: { u: { at: [0, 1] }, c: { at: [4.5, 1] }, o: { at: [9, 1] } } }), VB = [0.2, 2.9, 12.8, 6.5];
    BP.L("cdn", "Serve files from servers close to users.", [
      ["problem", "Far away is slow", "Every image crosses the planet and back.", far, [["Load time", "250 ms", "bad"]],
        { see: "You are in Sydney and the Origin server is in Virginia, 16,000 km away. Every file makes that round trip, shown by the slow yellow dots, and light in fibre still needs about 160 ms for it.",
          tip: "No amount of server tuning beats the speed of light. Distance is fixed; the only fix is moving the content closer." }],
      ["fix", "A copy nearby", "A CDN keeps copies of your files in cities around the world.", near, [["Load time", "20 ms", "good"]],
        { see: "A CDN edge server in Sydney now sits between you and the origin. Your requests travel just 20 km and come straight back, while the origin is barely busy." }],
      ["concept", "First request fills it", "On a miss the edge fetches from the origin once, then serves everyone nearby.",
        W(near, { nodes: { c: { tag: { text: "cached after #1", tone: "good" } } }, flows: [f(["u", "c", "o"], "slow", 0.4, { back: true }), f(["u", "c"], "req", 2, { back: true })],
          viz: [{ type: "seq", box: [0.2, 4.9, 12.8, 6.3], items: [{ t: "#1 miss", sub: "250 ms", tone: "rose" }, { t: "#2 hit", sub: "20 ms", tone: "green" }, { t: "#3 hit", sub: "20 ms", tone: "green" },
            { t: "#4 hit", sub: "20 ms", tone: "green" }, { t: "#5 hit", sub: "20 ms", tone: "green" }, { t: "#6 hit", sub: "20 ms", tone: "green" }] }] }),
        { see: "The row of chips is six visitors in Sydney asking for the same image. Only #1 misses and waits 250 ms while the edge fetches from the Origin (slow dots); #2 to #6 are hits served in 20 ms.",
          tip: "This is a pull CDN. A push CDN is when you upload files to the edge yourself, useful for big releases like game patches." }],
      ["concept", "What goes on a CDN", "Anything many people download: images, video, CSS, JavaScript.",
        W(nearTop, { viz: [{ type: "table", box: VB, cols: ["Same for all?", "Served from"], rows: [
          { label: "Images and video", cells: ["yes", { t: "edge", tone: "good" }] }, { label: "CSS and JavaScript", cells: ["yes", { t: "edge", tone: "good" }] },
          { label: "Home page HTML", cells: ["mostly", { t: "edge, 60 s", tone: "warn" }] }, { label: "Your bank balance", cells: ["no", { t: "origin", tone: "bad" }], hi: true }] }] }),
        { see: "The system moves up and a table sorts content by where it is served. Files that are the same for everyone go on the edge; your bank balance is personal, so it still comes from the origin." }],
      ["concept", "Updating files", "Put a content hash in file names. A new version gets a new URL, so nothing stale is served.",
        W(nearTop, { nodes: { c: { tag: { text: "holds both", tone: "plain" } } }, viz: [{ type: "table", box: VB, title: "after a deploy", cols: ["Version", "Edge keeps it"], rows: [
          { label: "app.3f9a.js", cells: [{ t: "old", tone: "slate" }, "1 year"] }, { label: "app.c71b.js", cells: [{ t: "new", tone: "good" }, "1 year"], hi: true },
          { label: "index.html", cells: ["→ app.c71b.js", { t: "60 s", tone: "warn" }] }] }] }),
        { see: "The edge holds both builds of the script. The page index.html is cached for only 60 seconds and now points to app.c71b.js, a URL the edge has never seen, so everyone gets the new file at once.",
          tip: "Set long cache times on hashed files and short ones on the HTML page that links to them. CDNs also offer a purge button for emergencies." }],
      ["insight", "The origin relaxes", "Most traffic never reaches your servers.",
        W(near, { nodes: { u: { kind: "users", label: "Everyone", sub: "Sydney" }, c: { tag: { text: "serves 90%", tone: "good" } }, o: { tag: { text: "10% load", tone: "good" } } },
          flows: [f(["u", "c"], "req", 3, { back: true }), f(["u", "c", "o"], "req", 0.3, { back: true })] }), [["Origin load", "10%", "good"], ["Served by CDN", "90%", "good"]],
        { see: "Now it's everyone in the city. The edge is tagged \"serves 90%\" and nearly all dots stop there; only a trickle reaches the Origin, tagged \"10% load\". A CDN also absorbs spikes and many attacks before they reach you." }],
    ]);
  }

  // ---------------------------------------------------------------- Rate limiting
  {
    const flood = {
      nodes: { bot: n(0, 1.6, "user", "Buggy script", "", { tag: { text: "5,000 req/s", tone: "bad" } }), u: n(0, 4.6, "users", "Real users"), api: n(5, 3, "server", "API", "", { util: 0.99, state: "hot" }) },
      edges: [e("bot", "api"), e("u", "api")],
      flows: [f(["bot", "api"], "req", 4), f(["u", "api"], "fail", 1)],
    };
    const lim = {
      nodes: { bot: flood.nodes.bot, u: flood.nodes.u, l: n(3.2, 3, "limiter", "Rate limiter"), api: n(6.4, 3, "server", "API", "", { util: 0.4 }) },
      edges: [e("bot", "l"), e("u", "l"), e("l", "api")],
      flows: [f(["bot", "l"], "fail", 3), f(["u", "l", "api"], "req", 1.2, { back: true })],
    };
    BP.L("rate-limiting", "Cap how fast each client can call you.", [
      ["problem", "One client floods you", "A buggy script sends thousands of requests. Real users get errors.", flood, [["Errors for users", "40%", "bad"]],
        { see: "A Buggy script fires 5,000 requests a second at the API, which glows hot. The Real users' requests below now fail (red dots), even though they did nothing wrong.",
          tip: "Most floods aren't attacks: a retry loop with no delay, or a cron job run by thousands of devices at once, does the same damage." }],
      ["fix", "Limit per client", "Each API key gets a budget. Extra requests are rejected with 429.",
        W(lim, { panel: p("Limit", "gauge", "100 requests / minute / key", "~ over → 429 Too Many Requests") }), [["Errors for users", "0%", "good"]],
        { see: "A Rate limiter now stands in front of the API. The script's extra requests are turned away at the limiter (red dots), while real users pass straight through to a calm API." }],
      ["concept", "Token bucket", "Tokens refill steadily; each request spends one. Short bursts are fine, floods are not.",
        W(lim, { nodes: { l: { tag: { text: "1 bucket per key", tone: "plain" } } }, panel: p("Token bucket", "inbox", "holds 100 tokens", "refills 10 per second", "~ each request takes 1"),
          viz: [{ type: "plot", box: [8, 0.8, 13, 6.4], title: "tokens in one client's bucket", x: [0, 12], y: [0, 110], xt: [0, 2, 6, 12], yt: [0, 50, 100], xlabel: "seconds",
            fns: [{ f: (x) => (x < 1 ? 100 : x < 2 ? 100 - 100 * (x - 1) : Math.min(100, 10 * (x - 2))), tone: "violet", area: true }],
            pts: [{ x: 1.5, y: 50, label: "burst of 100", tone: "orange" }, { x: 8, y: 60, label: "+10 a second", tone: "green" }] }] }),
        { see: "The chart tracks one client's bucket. It starts full at 100, a burst of 100 requests empties it in one second, and then it refills at 10 tokens a second, so the client can only go that fast until it waits.",
          tip: "Token bucket is the most common choice: AWS API Gateway and Stripe both use versions of it." }],
      ["concept", "Window counters", "Or count requests per time window. Fixed windows are simple but allow bursts at the edge; sliding windows are smoother.",
        W(lim, { nodes: { l: { tag: { text: "fixed window", tone: "warn" } } }, panel: p("Counting", "clock", "fixed: reset every minute", "sliding: always the last 60 s", "~ fairer, a little more memory"),
          viz: [{ type: "bars", box: [8, 0.8, 13, 6.4], title: "limit 100 per minute", items: [
            { label: "0:58", v: 0 }, { label: "0:59", v: 100, tone: "amber", note: "100 ✓" }, { label: "1:00", v: 100, tone: "rose", note: "100 ✓" }, { label: "1:01", v: 0 }], max: 120 }] }),
        { see: "The bars are one client's requests per second around a minute boundary. 100 at 0:59 counts in the first window and 100 at 1:00 in the next, so both pass: double the limit in two seconds. A sliding window would see all 200 in the last 60 seconds and block half." }],
      ["concept", "Shared counters", "With several limiter servers, keep the counts in one fast shared store.",
        W(lim, { nodes: { l: { count: 3 }, c: n(3.2, 5.4, "cache", "Counters", "Redis") }, edges: [...lim.edges, e("l", "c")], flows: [...lim.flows, f(["l", "c"], "event", 1.5, { back: true })] }),
        { see: "The limiter is now three servers, and each checks a shared Counters store in Redis (blue dots). Without it, a client could get 100 requests on each limiter, 300 in total.",
          tip: "Decide what happens if Redis is down: fail open (allow everything) to stay up, or fail closed (block) to protect the backend." }],
      ["concept", "Tell clients when to retry", "Good clients slow down when you tell them how long to wait.",
        W(lim, { panel: p("Response", "clock", "429 Too Many Requests", "~ Retry-After: 30") }),
        { see: "The rejected requests now come back with a 429 and a Retry-After header. Well-behaved clients pause for 30 seconds instead of hammering the limiter again." }],
    ]);
  }
})();
