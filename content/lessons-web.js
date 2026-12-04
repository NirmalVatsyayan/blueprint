/* Lessons: How the Web Works + Growing a Service (first set). */
(() => {
  const { n, e, f } = BP.S, W = BP.S.with;

  // ------------------------------------------------------------------ The Journey of a Request
  {
    const base = {
      nodes: {
        you: n(0.3, 3, "browser", "Your browser", "shop.example"),
        web: n(5, 3, "server", "Web server", "203.0.113.7", { tag: { text: "where is it?", tone: "plain" } }),
      },
      edges: [e("you", "web", "off")],
      flows: [],
    };
    const dns = W(base, {
      nodes: { res: n(2.6, 5.4, "dns", "DNS resolver", "your ISP", { tag: { text: "not cached", tone: "warn" } }), ns: n(6.4, 5.4, "dns", "Name servers", "root → .example"), web: { tag: null } },
      edges: [e("you", "web", "off"), e("you", "res"), e("res", "ns")],
      flows: [f(["you", "res", "ns"], "req", 0.9, { back: true })],
      panel: { title: "DNS lookup", icon: "globe", lines: ["shop.example → ?", "~ answer: 203.0.113.7 · keep 5 min"] },
    });
    const tcp = W(dns, {
      nodes: { res: { state: "idle", tag: { text: "cached now", tone: "good" } }, ns: { state: "idle" } },
      edges: [e("you", "web"), e("you", "res", "off"), e("res", "ns", "off")],
      flows: [f(["you", "web"], "event", 1.1, { back: true })],
      panel: { title: "TCP handshake", icon: "refresh", lines: ["SYN        →", "           ← SYN-ACK", "ACK        →   connection open"] },
    });
    const tls = W(tcp, {
      nodes: { web: { tag: { text: "certificate", icon: "lock", tone: "good" } } },
      edges: [e("you", "web", { label: "TLS 1.3" }), e("you", "res", "off"), e("res", "ns", "off")],
      panel: { title: "TLS handshake", icon: "lock", lines: ["hello        →", "             ← certificate", "~ shared secret key"] },
    });
    const http = W(tls, {
      nodes: { web: { tag: null }, app: n(8.6, 3, "service", "App", "renders page"), db: n(8.6, 5.4, "db", "Database", "products") },
      edges: [e("you", "web", { label: "HTTPS" }), e("web", "app"), e("app", "db"), e("you", "res", "off"), e("res", "ns", "off")],
      flows: [f(["you", "web", "app", "db"], "req", 1, { back: true })],
      panel: { title: "The request", icon: "code", at: "tl", lines: ["GET /products/42", "Host: shop.example", "Cookie: session=7f3a…"] },
    });
    const render = W(http, {
      nodes: { cdn: n(5, 0.7, "cdn", "CDN", "nearby copy"), db: { state: "idle" } },
      edges: [...http.edges, e("you", "cdn")],
      flows: [f(["you", "cdn"], "req", 3.2, { back: true }), f(["you", "web", "app"], "req", 0.4, { back: true })],
      panel: { title: "Building the page", icon: "window", at: "tl", lines: ["1 HTML page", "17 files: CSS, JS, images", "~ loaded in parallel"] },
    });
    const budget = W(render, {
      flows: [f(["you", "res", "ns"], "req", 0.3, { back: true }), f(["you", "web", "app", "db"], "req", 0.5, { back: true }), f(["you", "cdn"], "req", 1, { back: true })],
      nodes: { res: { state: "ok", tag: null }, ns: { state: "ok" }, db: { state: "ok" } },
      edges: [e("you", "web"), e("web", "app"), e("app", "db"), e("you", "res"), e("res", "ns"), e("you", "cdn")],
      panel: { title: "Where 220 ms went", icon: "timer", at: "tl", lines: ["DNS + TCP + TLS    80 ms", "server + database  50 ms", "files + render     90 ms"] },
    });
    BP.lesson({
      id: "request-lifecycle", mod: "web", title: "The Journey of a Request", minutes: 6, level: "Beginner",
      blurb: "DNS, TCP, TLS, HTTP — what happens when you open a page.",
      steps: [
        { k: "context", t: "You press Enter", s: base, m: [["Time", "0 ms"], ["Round trips", "0"]],
          b: "<p>Your browser knows the <b>name</b> <code>shop.example</code>, but the network only delivers to <b>IP addresses</b>.</p>",
          see: "Your browser is on the left and the web server on the right, with a dotted line between them because they aren't connected yet. The browser knows the name shop.example but not the server's number, its IP address.",
          tip: "Typing a URL starts the same chain whether the page is Google or a tiny blog: DNS, TCP, TLS, then HTTP." },
        { k: "concept", t: "DNS finds the address", s: dns, m: [["Time", "20 ms", "warn"], ["Round trips", "1"]],
          b: "<p>A <b>DNS</b> resolver looks up the IP and caches it, so the next visit skips this step.</p>",
          see: "Orange dots go from your browser to the DNS resolver run by your ISP, which asks the name servers below, and the answer comes back in teal. The panel shows the result: shop.example lives at 203.0.113.7, kept for 5 minutes." },
        { k: "concept", t: "TCP opens a connection", s: tcp, m: [["Time", "50 ms", "warn"], ["Round trips", "2"]],
          b: "<p>A three-message handshake. One full round trip before any data moves.</p>",
          see: "The resolver is greyed out now that the address is cached. Blue dots bounce between browser and server: SYN, SYN-ACK, ACK. Only after this round trip can real data flow.",
          tip: "The further away the server, the longer every round trip. Sydney to Virginia costs about 160 ms each time, before any data moves." },
        { k: "concept", t: "TLS encrypts it", s: tls, m: [["Time", "80 ms", "warn"], ["Round trips", "3"]],
          b: "<p><b>TLS</b> checks the server's certificate and agrees on a key. One more round trip.</p>",
          see: "The line now reads TLS 1.3 and the server shows a certificate tag. The browser checks the certificate proves this really is shop.example, and both sides agree on a secret key nobody else can see.",
          tip: "TLS 1.3 needs one round trip, and a returning visitor can often skip it. Older TLS 1.2 needed two." },
        { k: "concept", t: "HTTP request and response", s: http, m: [["Time", "130 ms"], ["Round trips", "4"]],
          b: "<p>The request finally goes out. The server asks the app, the app asks the database, the HTML comes back.</p>",
          see: "The request (orange) goes from the browser to the web server, on to the App, then to the Database for product 42. The HTML comes back the same way in teal. The panel shows what the request actually says." },
        { k: "concept", t: "The page loads its files", s: render, m: [["Time", "220 ms"], ["Requests", "18"]],
          b: "<p>The HTML lists CSS, scripts and images. They load in parallel, mostly from a nearby <b>CDN</b>.</p>",
          see: "A CDN appears above the server. The fast dots to the CDN are the 17 CSS, script and image files loading in parallel from a nearby copy, while only a few requests still go to the app.",
          tip: "Browsers reuse one connection for many files, and HTTP/2 lets them all travel at once over it." },
        { k: "insight", t: "Most time is travel", s: budget, m: [["Time", "220 ms"], ["Waiting on network", "~70%", "warn"]],
          b: "<p>The server's work is small. Round trips dominate — so reuse connections, cache, and move content closer.</p>",
          see: "Every path is active at once: DNS, the app and the CDN. The panel splits the 220 ms: most of it is setting up connections and moving files, and only 50 ms is the server and database actually working.",
          tip: "When a page is slow, measure before optimising code. Browser dev tools show a waterfall of exactly where the time goes." },
      ],
    });
  }

  // ------------------------------------------------------------------ Latency vs Throughput
  {
    const base = {
      nodes: { users: n(0.3, 3, "users", "Clients", "30 req/s"), srv: n(5.5, 3, "server", "Server", "4 workers", { util: 0.75 }) },
      edges: [e("users", "srv")],
      flows: [f(["users", "srv"], "req", 3, { back: true })],
    };
    const cap = W(base, {
      nodes: { srv: { tag: { text: "75% busy", tone: "plain" } } },
      panel: { title: "Capacity", icon: "gauge", lines: ["4 workers", "100 ms per request", "~ max 40 requests/s"] },
    });
    const grow = W(base, {
      nodes: { users: { sub: "38 req/s" }, q: n(2.9, 3, "queue", "Waiting line", "requests queue", { tag: { text: "12 waiting", tone: "warn" } }), srv: { util: 0.95, state: "hot", tag: { text: "95% busy", tone: "bad" } } },
      edges: [e("users", "q"), e("q", "srv")],
      flows: [f(["users", "q", "srv"], "slow", 3.8, { back: true })],
      panel: null,
    });
    const curve = W(grow, {
      viz: [{ type: "plot", box: [7, 0.8, 13, 6.4], title: "wait time vs how busy", x: [0, 1], y: [0, 20], xt: [0, 0.5, 0.8, 0.9], yt: [0, 4, 9, 19], xlabel: "busy", ylabel: "wait ÷ work",
        fns: [{ f: (u) => Math.min(20, u / (1 - u)), tone: "rose", area: true }],
        pts: [{ x: 0.5, y: 1, label: "1×", tone: "green", left: true }, { x: 0.8, y: 4, label: "4×", tone: "amber", left: true }, { x: 0.9, y: 9, label: "9×", tone: "amber", left: true }, { x: 0.95, y: 19, label: "19×", tone: "rose", left: true }] }],
    });
    const pct = W(grow, {
      nodes: { srv: { tag: { text: "avg 210 ms", tone: "plain" } } },
      viz: [{ type: "bars", box: [7, 0.8, 13, 6.4], title: "one minute of requests", unit: " ms", items: [
        { label: "p50", v: 110, tone: "green" }, { label: "p95", v: 480, tone: "amber" }, { label: "p99", v: 900, tone: "rose", hi: true }] }],
    });
    const fixed = {
      nodes: { users: n(0.3, 3, "users", "Clients", "38 req/s"), srv: n(5.5, 3, "server", "Servers", "4 workers each", { count: 2, util: 0.48, tag: { text: "48% busy", tone: "good" } }) },
      edges: [e("users", "srv")],
      flows: [f(["users", "srv"], "req", 3.8, { back: true })],
      panel: { title: "Little's law", icon: "bulb", lines: ["in flight = arrival rate × time spent", "38/s × 0.1 s ≈ 4 requests in flight", "~ more workers → more throughput"] },
    };
    const batch = W(fixed, {
      nodes: { db: n(9, 3, "db", "Database", "writes to disk", { tag: { text: "batches of 100", tone: "plain" } }) },
      edges: [e("users", "srv"), e("srv", "db")],
      flows: [f(["users", "srv"], "req", 3, { back: true }), f(["srv", "db"], "write", 0.6, { speed: 0.7 })],
      panel: { title: "Batching 100 writes", icon: "layers", at: "bl", lines: ["one by one: 500 ms of disk", "batched:    20 ms", "! but each write may wait 50 ms for the batch"] },
    });
    BP.lesson({
      id: "latency-throughput", mod: "web", title: "Latency vs Throughput", minutes: 6, level: "Beginner",
      blurb: "Time per request vs requests per second, and why busy systems get slow.",
      steps: [
        { k: "context", t: "Two numbers", s: base, m: [["Latency", "100 ms"], ["Throughput", "30/s"]],
          b: "<p><b>Latency</b>: how long one request takes. <b>Throughput</b>: how many finish per second.</p>",
          see: "Clients on the left send 30 requests a second to one Server with 4 workers. Each dot's trip there and back is the latency; how many dots finish each second is the throughput.",
          tip: "Latency is measured in milliseconds per request; throughput in requests per second. Improving one doesn't always improve the other." },
        { k: "concept", t: "Capacity", s: cap, m: [["Capacity", "40/s"], ["Busy", "75%"]],
          b: "<p>4 workers × 100 ms per request = at most <b>40 requests/s</b>.</p>",
          see: "The server now shows \"75% busy\". With 4 workers each taking 100 ms, it can finish at most 40 requests a second, and it's already doing 30." },
        { k: "problem", t: "Busy means waiting", s: grow, m: [["Latency", "210 ms", "bad"], ["Busy", "95%", "bad"]],
          b: "<p>At 38/s it's still under capacity — but requests start to <b>queue</b>, and latency doubles.</p>",
          see: "Traffic rose to 38 a second. A Waiting line forms in front of the server with 12 requests queued, the yellow dots are slow, and the server glows hot at 95% busy.",
          tip: "A queue that keeps growing is the clearest sign you're past capacity. Alert on queue length, not only CPU." },
        { k: "insight", t: "Waiting grows fast", s: curve, m: [["Busy", "95%", "bad"], ["Wait", "19× work", "bad"]],
          b: "<p>Past ~70% busy, waiting time shoots up. Keep headroom.</p>",
          see: "Same busy server, with a curve beside it. Wait time stays near 1× the work at 50% busy, then bends up: 4× at 80%, 9× at 90% and 19× at 95%, because each new request lands behind a longer line.",
          tip: "Plan for about 60–70% busy at peak. Above that, small traffic bumps cause big latency jumps." },
        { k: "concept", t: "Look at p99, not the average", s: pct, m: [["p50", "110 ms"], ["p99", "900 ms", "bad"]],
          b: "<p><b>p99</b> = 1 in 100 requests is slower than this. Pages make many calls, so users hit it often.</p>",
          see: "The bars sort one minute of requests by time. Half finish in 110 ms (p50), 1 in 20 take 480 ms (p95), and the slowest 1 in 100 take 900 ms (p99), all hidden behind the 210 ms average tagged on the server.",
          tip: "A page that makes 50 backend calls will hit a p99-slow call on most loads. Amazon and Google set targets on p99 for this reason." },
        { k: "fix", t: "Add capacity", s: fixed, m: [["Latency", "105 ms", "good"], ["Busy", "48%", "good"]],
          b: "<p>A second server ends the queue. Doing less work per request helps both numbers.</p>",
          see: "A second server joins, shown as a stack of two, each now 48% busy. The waiting line is gone and the dots move at normal speed again. Little's law in the panel links rate, time and requests in flight." },
        { k: "tradeoff", t: "Batching", s: batch, m: [["Disk work", "−96%", "good"], ["Extra wait", "≤ 50 ms", "warn"]],
          b: "<p>Group writes to raise throughput — each write waits a little longer.</p>",
          see: "A Database joins on the right. The server collects writes into batches of 100 (purple dots) and sends them together, so the disk does one big write instead of 100 small ones.",
          tip: "Kafka producers, database group commit and log shippers all batch. Most let you set a maximum wait, like 10 ms, to cap the delay." },
      ],
    });
  }

  // ------------------------------------------------------------------ Load Balancers
  {
    const one = {
      nodes: { users: n(0.3, 3, "users", "Users", "4,000 req/s"), s1: n(6, 3, "server", "Server", "1,000 req/s max", { util: 0.99, state: "hot", tag: { text: "overloaded", tone: "bad" } }) },
      edges: [e("users", "s1")],
      flows: [f(["users", "s1"], "slow", 3, { back: true }), f(["users", "s1"], "fail", 1.4)],
    };
    const three = {
      nodes: {
        users: n(0.3, 3, "users", "Users", "4,000 req/s"),
        s1: n(6, 1.2, "server", "Server 1", "", { util: 0.99, state: "hot", tag: { text: "still overloaded", tone: "bad" } }),
        s2: n(6, 3, "server", "Server 2", "", { util: 0.02, state: "idle" }),
        s3: n(6, 4.8, "server", "Server 3", "", { util: 0.02, state: "idle" }),
      },
      edges: [e("users", "s1")],
      flows: [f(["users", "s1"], "slow", 3, { back: true }), f(["users", "s1"], "fail", 1.4)],
    };
    const S = (u, x = {}) => ({ util: u, state: "ok", tag: null, ...x });
    const lb = {
      nodes: { ...three.nodes, lb: n(3, 3, "lb", "Load balancer", "one public address"), s1: { ...three.nodes.s1, ...S(0.67) }, s2: { ...three.nodes.s2, ...S(0.67) }, s3: { ...three.nodes.s3, ...S(0.67) } },
      edges: [e("users", "lb"), e("lb", "s1"), e("lb", "s2"), e("lb", "s3")],
      flows: [f(["users", "lb", "s1"], "req", 1.3, { back: true }), f(["users", "lb", "s2"], "req", 1.3, { back: true }), f(["users", "lb", "s3"], "req", 1.3, { back: true })],
    };
    const rr = W(lb, { panel: { title: "Round robin", icon: "refresh", at: "bl", lines: ["request 1 → server 1", "request 2 → server 2", "request 3 → server 3, repeat"] } });
    const hash = W(lb, {
      nodes: { lb: { sub: "hash(user id)" }, s1: S(0.6, { tag: { text: "Ana, every time", tone: "good" } }), s2: S(0.6), s3: S(0.6) },
      panel: { title: "Consistent hashing", icon: "hash", at: "bl", lines: ["hash(user id) → a server", "~ same user, same server", "~ add a server: few users move"] },
    });
    const algo = W(lb, {
      nodes: { s1: S(0.55), s2: S(0.9, { sub: "slow disk", state: "warn", tag: { text: "slow", tone: "warn" } }), s3: S(0.55), lb: { sub: "least connections" } },
      flows: [f(["users", "lb", "s1"], "req", 1.7, { back: true }), f(["users", "lb", "s2"], "slow", 0.5, { back: true }), f(["users", "lb", "s3"], "req", 1.7, { back: true })],
      panel: { title: "Picking a server", icon: "split", at: "bl", lines: ["round robin → take turns", "least busy  → fewest open", "hash(user)  → same server"] },
    });
    const health = W(lb, {
      nodes: { s1: S(0.9, { state: "warn" }), s2: S(0.9, { state: "warn" }), s3: S(0, { state: "down", tag: { text: "3 failed checks", tone: "bad" } }), lb: { sub: "health checks on" } },
      flows: [f(["users", "lb", "s1"], "req", 2, { back: true }), f(["users", "lb", "s2"], "req", 2, { back: true }), f(["lb", "s1"], "event", 0.5, { back: true }), f(["lb", "s2"], "event", 0.5, { back: true }), f(["lb", "s3"], "fail", 0.5)],
      panel: { title: "Health checks", icon: "activity", lines: ["GET /healthz every 5 s", "3 failures in a row → stop sending", "~ 2 passes → back into rotation"] },
    });
    const l7 = W(lb, {
      nodes: { lb: { sub: "reads HTTP (L7)" }, s1: S(0.5, { label: "API servers", sub: "/api/*" }), s2: S(0.5, { label: "Web servers", sub: "/*" }), s3: S(0.4, { label: "Uploads", sub: "/upload" }) },
      edges: [e("users", "lb"), e("lb", "s1", { label: "/api" }), e("lb", "s2"), e("lb", "s3", { label: "/upload" })],
      flows: [f(["users", "lb", "s1"], "req", 1.8, { back: true }), f(["users", "lb", "s2"], "req", 1.4, { back: true }), f(["users", "lb", "s3"], "write", 0.5)],
      panel: { title: "Layer 4 vs Layer 7", icon: "layers", at: "bl", lines: ["L4: sees IPs and ports only", "L7: reads HTTP paths, headers, cookies"] },
    });
    const pair = W(lb, {
      nodes: { lb: { label: "Active LB", sub: "holds the virtual IP", at: [3, 2] }, lb2: n(3, 4.6, "lb", "Standby LB", "ready to take over", { state: "idle" }) },
      edges: [...lb.edges, e("lb", "lb2", { style: "async", label: "heartbeat" })],
      flows: [...lb.flows, f(["lb", "lb2"], "event", 0.6)],
      panel: { title: "No single point of failure", icon: "shield", lines: ["both share one virtual IP", "standby listens for heartbeats", "~ silence → standby claims the IP"] },
    });
    BP.lesson({
      id: "load-balancing", mod: "scale", title: "Load Balancers", minutes: 8, level: "Beginner",
      blurb: "Spread traffic across servers and route around failures.",
      steps: [
        { k: "problem", t: "One server is overloaded", s: one, m: [["Errors", "6%", "bad"], ["Servers", "1"]],
          b: "<p>4,000 requests/s hit a server built for 1,000. Requests fail.</p>",
          see: "4,000 requests a second hit one server built for 1,000. It glows hot, the yellow dots are slow, and the red dots are requests that time out." },
        { k: "problem", t: "New servers sit idle", s: three, m: [["Errors", "6%", "bad"], ["Idle servers", "2", "warn"]],
          b: "<p>Users only know the first server's address, so the new ones get nothing.</p>",
          see: "Two new servers appear below, but they're idle. Users still only know Server 1's address, so all the traffic keeps going there.",
          tip: "This is why scaling out always needs something in front: a load balancer or DNS that spreads users across servers." },
        { k: "fix", t: "Add a load balancer", s: rr, m: [["Errors", "0%", "good"], ["Each server", "67% busy"]],
          b: "<p>Users talk to the <b>load balancer</b>; it hands each request to a server. The simplest rule is taking turns: <b>round robin</b>.</p>",
          see: "A Load balancer now owns the one public address. It sends request 1 to server 1, request 2 to server 2, and so on, so each server ends up 67% busy with no errors.",
          tip: "Round robin is great when servers and requests are alike. It fails when one server is slower or some requests are much heavier." },
        { k: "concept", t: "Pick the least busy", s: algo, m: [["Slow server gets", "0.5/s", "good"]],
          b: "<p><b>Least connections</b> sends work to whoever has the least in progress, so a slow server gets less.</p>",
          see: "Server 2 has a slow disk and shows a warning. The balancer counts open requests on each server, so it sends the slow one fewer dots and the healthy ones more." },
        { k: "concept", t: "Same user, same server", s: hash, m: [["Users moved when adding 1", "~25%", "good"]],
          b: "<p><b>Hashing</b> the user ID sends each user to the same server every time, keeping its local cache warm. <b>Consistent hashing</b> means adding a server moves few users.</p>",
          see: "Every server is evenly busy, but Server 1 carries a tag: Ana always lands there. The balancer hashes her user ID to pick a server, so her data stays warm in that server's memory.",
          tip: "Use consistent hashing, not hash % N: with % N, adding one server moves most users. Envoy and NGINX both offer ring-hash balancing." },
        { k: "concept", t: "Health checks", s: health, m: [["Errors", "0.1%", "good"], ["Healthy", "2 of 3", "warn"]],
          b: "<p>The balancer pings each server. A server that keeps failing is taken out.</p>",
          see: "Blue dots are the balancer's health checks. Server 3 failed three in a row (red), so it's marked down and gets no traffic; servers 1 and 2 take its share.",
          tip: "Make /healthz check what the server truly needs, like its database connection, but keep it cheap: it runs every few seconds." },
        { k: "concept", t: "Route by path (Layer 7)", s: l7, m: [["Server pools", "3"]],
          b: "<p>A <b>Layer 7</b> balancer reads the URL, so <code>/api</code> and uploads can go to different servers.</p>",
          see: "The three servers are now three pools: API, Web and Uploads. The balancer reads each request's URL and sends /api and /upload to their own pools.",
          tip: "Layer 4 balancers (like AWS NLB) only see IPs and ports, so they're faster. Layer 7 (like AWS ALB or NGINX) can route by path, header or cookie, and end TLS." },
        { k: "tradeoff", t: "Back up the balancer", s: pair, m: [["Single points of failure", "0", "good"]],
          b: "<p>A standby balancer takes over if the active one stops sending heartbeats.</p>",
          see: "A Standby LB sits below the Active one, joined by a dashed heartbeat line. If the heartbeats stop, the standby claims the shared virtual IP and traffic carries on." },
      ],
    });
  }

  // ------------------------------------------------------------------ Caching
  {
    const base = {
      nodes: { users: n(0.3, 3, "users", "Users", "5,000 reads/s"), app: n(3.6, 3, "server", "App servers"), db: n(7.4, 4.6, "db", "Database", "", { util: 0.85, state: "warn", tag: { text: "85% CPU", tone: "warn" } }) },
      edges: [e("users", "app"), e("app", "db")],
      flows: [f(["users", "app", "db"], "req", 3, { back: true })],
    };
    const aside = W(base, {
      nodes: { cache: n(7.4, 1.4, "cache", "Cache", "in memory"), db: { util: 0.25, state: "ok", tag: null } },
      edges: [e("users", "app"), e("app", "cache"), e("app", "db")],
      flows: [f(["users", "app", "cache"], "req", 3, { back: true }), f(["users", "app", "db"], "slow", 0.6, { back: true }), f(["app", "cache"], "write", 0.6)],
      panel: { title: "Cache-aside read", icon: "zap", at: "bl", lines: ["hit  → ~1 ms", "miss → database, ~20 ms", "~ then save it in the cache"] },
    });
    const hit = W(aside, {
      nodes: { cache: { tag: { text: "95% hits", tone: "good" } }, db: { util: 0.08 } },
      flows: [f(["users", "app", "cache"], "req", 3.6, { back: true }), f(["users", "app", "db"], "slow", 0.2, { back: true }), f(["app", "cache"], "write", 0.2)],
      panel: { title: "Average read time", icon: "timer", at: "bl", lines: ["80% hits  0.8 × 1 + 0.2 × 20 = 4.8 ms", "95% hits  0.95 × 1 + 0.05 × 20 = 2 ms", "~ and 4 × fewer database reads"] },
    });
    const stale = W(hit, {
      nodes: { cache: { tag: { text: "price $10 (old)", tone: "bad" } }, db: { tag: { text: "price $12", tone: "good" } } },
      flows: [f(["users", "app", "db"], "write", 0.5), f(["users", "app", "cache"], "req", 2.5, { back: true })],
      panel: { title: "Keeping it fresh", icon: "refresh", at: "bl", lines: ["TTL: entries expire after N seconds", "on write: delete the cached key", "~ next read misses and loads the new value"] },
    });
    const writes = W(hit, {
      nodes: { cache: { tag: { text: "write-back", tone: "warn" } }, db: { tag: null, util: 0.1 } },
      edges: [e("users", "app"), e("app", "cache"), e("cache", "db", { style: "async", label: "later" })],
      flows: [f(["users", "app", "cache"], "write", 1.5), f(["cache", "db"], "write", 0.4)],
      panel: { title: "Three ways to write", icon: "layers", at: "bl", lines: ["cache-aside  app fills on miss", "write-through  cache + DB now", "write-back  DB updated later", "! crash before flush = lost"] },
    });
    const evict = W(hit, {
      nodes: { cache: { tag: { text: "memory full", tone: "warn" } } },
      panel: { title: "Eviction policies", icon: "filter", at: "bl", lines: ["LRU   drop least recently used", "LFU   drop least frequently used", "TTL   drop expired entries first"] },
    });
    const herd = W(hit, {
      nodes: { cache: { tag: { text: "hot key expired", tone: "warn" } }, db: { util: 0.99, state: "hot", tag: { text: "99% CPU", tone: "bad" } } },
      flows: [f(["users", "app", "db"], "slow", 4, { back: true }), f(["users", "app", "cache"], "fail", 1.5)],
      panel: { title: "Taming a stampede", icon: "shield", at: "bl", lines: ["one request rebuilds, the rest wait", "refresh popular keys before they expire", "add random jitter to TTLs"] },
    });
    const layers = W(hit, {
      nodes: { users: { tag: { text: "browser cache", tone: "plain" } }, cdn: n(3.6, 0.8, "cdn", "CDN", "static files"), db: { tag: { text: "pages in RAM", tone: "plain" } } },
      edges: [...aside.edges, e("users", "cdn")],
      flows: [...hit.flows, f(["users", "cdn"], "req", 1.6, { back: true })],
      panel: { title: "Caches everywhere", icon: "layers", at: "bl", lines: ["browser   per user, seconds to days", "CDN       files near the user", "app cache shared hot data"] },
    });
    BP.lesson({
      id: "caching", mod: "scale", title: "Caching", minutes: 8, level: "Beginner",
      blurb: "Keep popular answers in memory so reads skip the database.",
      steps: [
        { k: "problem", t: "Same reads, again and again", s: base, m: [["Latency", "120 ms", "warn"], ["Database load", "85%", "warn"]],
          b: "<p>Every page view runs the same queries. The database is close to its limit.</p>",
          see: "5,000 reads a second flow from Users through the App servers to the Database. It shows 85% CPU, mostly answering the same popular questions over and over.",
          tip: "Check your query logs: often a handful of queries make up most of the load. Those are your first cache candidates." },
        { k: "fix", t: "Check the cache first", s: aside, m: [["Latency", "30 ms", "good"], ["Database load", "25%", "good"], ["Hit rate", "80%"]],
          b: "<p><b>Hit</b>: answer from memory in ~1 ms. <b>Miss</b>: read the database, then store it in the cache.</p>",
          see: "A Cache now sits above the database. Most orange dots stop at the cache (hits); a few yellow dots still reach the Database (misses), and purple dots save those answers into the cache.",
          tip: "This pattern is called cache-aside or lazy loading. The app owns the logic: check the cache, fall back to the database, then fill the cache." },
        { k: "insight", t: "Hit rate matters most", s: hit, m: [["Latency", "12 ms", "good"], ["Database load", "8%", "good"], ["Hit rate", "95%", "good"]],
          b: "<p>80% → 95% hits cuts database reads by 4×.</p>",
          see: "The cache now shows 95% hits, and the database bar barely moves. The panel's maths shows why: every miss costs 20 times a hit." },
        { k: "problem", t: "Stale data", s: stale, m: [["Wrong prices", "yes", "bad"]],
          b: "<p>The database changed but the cache didn't. Expire entries (<b>TTL</b>) and delete them on write.</p>",
          see: "The database says the price is $12, but the cache still holds $10. Purple dots show the price update going to the database only, so readers keep seeing the old price.",
          tip: "Delete the key on write rather than updating it. Two racing updates can leave the wrong value in the cache, while a delete just forces a fresh read." },
        { k: "tradeoff", t: "Writing to a cache", s: writes, m: [["Write time", "1 ms", "good"], ["Risk", "data loss", "warn"]],
          b: "<p><b>Write-through</b> updates cache and database together. <b>Write-back</b> updates only the cache and saves to the database later: fastest, but riskier.</p>",
          see: "Writes (purple) now go to the Cache first. In write-back mode, the cache passes them to the Database later on the dashed line, often in batches. If the cache crashes before that, those writes are lost.",
          tip: "Write-through suits data that's read right after it's written. Write-back suits heavy writes like counters, where losing a few seconds is acceptable." },
        { k: "concept", t: "Memory fills up", s: evict, m: [["Cache memory", "100%", "warn"]],
          b: "<p>The cache drops the <b>least recently used</b> entries (LRU) to make room.</p>",
          see: "The cache is tagged \"memory full\". To store a new entry it must drop an old one, and the panel lists the common rules for choosing which.",
          tip: "Redis is often run with maxmemory and allkeys-lru, so it quietly evicts instead of running out of memory." },
        { k: "problem", t: "Stampede", s: herd, m: [["Database load", "99%", "bad"]],
          b: "<p>A hot key expires and hundreds of requests hit the database at once. Let one request refresh it; others wait.</p>",
          see: "A hot key just expired. Red dots are misses at the cache, and the yellow flood shows hundreds of requests rebuilding the same value at once, pushing the database to 99%.",
          tip: "Also called a thundering herd or dog-piling. A lock per key, or serving the stale value while one request refreshes, stops it." },
        { k: "concept", t: "Caches at every layer", s: layers, m: [["Layers", "4"]],
          b: "<p>Browser, CDN, app cache, database memory. Closer to the user saves more.</p>",
          see: "A CDN appears above, the users carry a browser-cache tag and the database keeps pages in RAM. A request can be answered at any of these layers, and the closer to the user, the less work for everyone." },
      ],
    });
  }
})();
