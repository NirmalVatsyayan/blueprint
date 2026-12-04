/* Core lessons (A): networking, DNS, HTTP, TLS, proxies, autoscaling, databases, search, delivery and streams. */
(() => {
  const { n, e, f, p } = BP.S, W = BP.S.with;

  // ================================================================ HOW THE WEB WORKS
  // ---------------------------------------------------------------- IP, TCP and UDP
  {
    const path = {
      nodes: { a: n(0, 3.2, "browser", "Ana's laptop", "192.168.1.5"), r: n(3.2, 3.2, "server", "Home router", "public IP", { icon: "network" }),
        i: n(6.4, 3.2, "server", "Internet routers", "", { icon: "globe", count: 3 }), s: n(9.6, 3.2, "server", "Shop server", "203.0.113.7") },
      edges: [e("a", "r"), e("r", "i"), e("i", "s")],
      flows: [f(["a", "r", "i", "s"], "req", 1, { back: true })],
    };
    const split = {
      nodes: { a: n(0, 3.2, "browser", "Ana's laptop"), r1: n(4, 1.2, "server", "Route A", "via Chennai", { icon: "network" }), r2: n(4, 5.2, "server", "Route B", "via Singapore", { icon: "network" }), s: n(8, 3.2, "server", "Shop server", "puts them back") },
      edges: [e("a", "r1"), e("a", "r2"), e("r1", "s"), e("r2", "s")],
      flows: [f(["a", "r1", "s"], "req", 1.4), f(["a", "r2", "s"], "req", 1.1)],
    };
    const ports = {
      nodes: { a: n(0, 3.2, "browser", "Ana's laptop"), s: n(3.6, 3.2, "server", "203.0.113.7", "one machine"),
        w: n(7.4, 1, "service", "Web server", ":443", { tag: { text: "port 443", tone: "good" } }), d: n(7.4, 3.2, "db", "Postgres", ":5432"), h: n(7.4, 5.4, "service", "SSH", ":22", { icon: "key" }) },
      edges: [e("a", "s"), e("s", "w"), e("s", "d", "off"), e("s", "h", "off")],
      flows: [f(["a", "s", "w"], "req", 1, { back: true })],
    };
    const tcp = {
      nodes: { a: n(0, 3.2, "browser", "Ana's laptop", "Mumbai"), s: n(7, 3.2, "server", "Shop server", "Virginia") },
      edges: [e("a", "s", { label: "TCP connection" })],
      flows: [f(["a", "s"], "event", 0.9, { back: true })],
    };
    BP.L("networking-basics", "How data finds a machine, and the two ways it can travel: careful TCP or fast UDP.", [
      ["context", "Every machine has an address", "Each machine online has an IP address, like a street address. Routers pass data hop by hop until it reaches that address.",
        W(path, { panel: p("IP addresses", "globe", "IPv4  203.0.113.7", "IPv6  2001:db8::7", "# 4.3 billion IPv4 in total") }),
        { see: "Ana's laptop sends a request (dots) to her home router, which hands it to a chain of internet routers until it reaches the shop server's address. The reply walks back the same way. No single router knows the full path; each just picks the next hop.",
          tip: "IPv4 addresses ran out years ago. Your home router uses NAT so every device in the house shares one public IP." }],
      ["concept", "Data travels in packets", "Big messages are chopped into small packets of about 1,500 bytes. Each one travels alone and may take a different route.", split,
        [["Packet size", "≈ 1,500 bytes"], ["1 MB photo", "≈ 700 packets"]],
        { see: "Ana's photo is split into packets. Some go via Route A and some via Route B, so they can arrive out of order. The shop server has to put them back together.",
          tip: "Packets can be lost, delayed, duplicated or reordered. Everything above IP has to cope with that." }],
      ["concept", "Ports pick the program", "The IP address finds the machine. The port number finds the program on it: 443 for HTTPS, 5432 for Postgres, 22 for SSH.", ports,
        { see: "One server (one IP) runs three programs. Ana's request is addressed to port 443, so it goes to the web server and not to Postgres or SSH, whose links are greyed out.",
          tip: "A connection is identified by four things: your IP and port plus the server's IP and port. That's how one server keeps thousands of clients apart." }],
      ["concept", "TCP opens with a handshake", "Before any data, TCP swaps three messages: SYN, SYN-ACK, ACK. That costs one full round trip.",
        W(tcp, { panel: p("Handshake", "refresh", "SYN       →", "          ← SYN-ACK", "ACK       →", "~ now data can flow") }),
        [["Round trip Mumbai ↔ Virginia", "≈ 190 ms", "warn"]],
        { see: "Ana's laptop and the server trade the three handshake messages (dots going both ways) before a single byte of the web page moves. Across the world that alone takes about 190 ms.",
          tip: "This is why reusing connections (keep-alive, connection pools) matters so much: you pay the handshake once instead of every request." }],
      ["concept", "TCP is reliable", "TCP numbers every packet, the receiver acknowledges them, and anything lost is resent. Data arrives complete and in order.",
        W(tcp, { nodes: { s: { tag: { text: "missing packet 3", tone: "warn" } } }, edges: [e("a", "s")],
          flows: [f(["a", "s"], "req", 1), f(["a", "s"], "fail", 0.3)], panel: p("TCP gives you", "check", "~ ordered bytes", "~ lost packets resent", "~ slows down if network busy") }),
        { see: "Most packets arrive (blue dots) but one is dropped (red). The server notices packet 3 is missing and asks for it again, and waits for it before handing data to the app.",
          tip: "TCP also backs off when the network is congested, which keeps the internet from collapsing under load." }],
      ["tradeoff", "UDP just sends", "UDP has no handshake, no resends and no ordering. Lost packets stay lost, but nothing ever waits.", {
        nodes: { g: n(0, 3.2, "server", "Game server"), p1: n(4.2, 1, "user", "Player 1"), p2: n(4.2, 3.2, "user", "Player 2", "", { tag: { text: "missed 1 update", tone: "warn" } }), p3: n(4.2, 5.4, "user", "Player 3") },
        edges: [e("g", "p1"), e("g", "p2"), e("g", "p3")],
        flows: [f(["g", "p1"], "event", 2), f(["g", "p2"], "event", 2), f(["g", "p2"], "fail", 0.4), f(["g", "p3"], "event", 2)],
        panel: p("UDP", "zap", "~ no setup round trip", "~ tiny 8-byte header", "! no resend, no order") },
        [["Setup cost", "0 round trips", "good"]],
        { see: "The game server fires position updates at 3 players many times a second. One update to Player 2 is lost (red), but the next one arrives 30 ms later anyway, so resending the old one would be pointless.",
          tip: "For live data, a late packet is as bad as a lost one. That's why calls, games and DNS lookups use UDP." }],
      ["insight", "Picking one", "Use TCP when every byte must arrive: pages, payments, files. Use UDP when fresh beats complete: calls, games, live video.", {
        nodes: { t: n(0, 1.4, "service", "TCP", "correct first", { icon: "check", tag: { text: "web · DB · email", tone: "plain" } }), u: n(0, 5, "service", "UDP", "fast first", { icon: "zap", tag: { text: "calls · games · DNS", tone: "plain" } }), q: n(4.4, 3.2, "service", "QUIC", "reliable, on UDP", { icon: "layers" }) },
        edges: [e("t", "q", "async"), e("u", "q")], flows: [f(["u", "q"], "event", 1)],
        panel: p("Rule of thumb", "bulb", "must be correct  → TCP", "must be live     → UDP", "~ want both      → QUIC") },
        { see: "TCP and UDP sit on the left with the kinds of apps that use each. QUIC, on the right, is built on UDP but adds TCP-style reliability itself, which is what HTTP/3 uses.",
          tip: "In interviews, say why: \"chat messages need TCP because none can be lost; the voice stream uses UDP because a late packet is useless.\"" }],
    ]);
  }

  // ---------------------------------------------------------------- DNS in Depth
  {
    const base = {
      nodes: { b: n(0, 3.2, "browser", "Browser", "shop.example.com"), r: n(3.4, 3.2, "dns", "Resolver", "ISP or 1.1.1.1"),
        root: n(7, 1, "dns", "Root servers", "\".\""), tld: n(7, 3.2, "dns", ".com servers", "TLD"), auth: n(7, 5.4, "dns", "Authoritative", "example.com"),
        w: n(10.4, 3.2, "server", "Shop server", "203.0.113.7") },
      edges: [e("b", "r"), e("r", "root"), e("r", "tld"), e("r", "auth"), e("b", "w", "off")],
      flows: [f(["r", "root"], "req", 0.7, { back: true }), f(["r", "tld"], "req", 0.7, { back: true }), f(["r", "auth"], "req", 0.7, { back: true })],
    };
    const simple = W(base, { nodes: { root: null, tld: null, auth: null }, edges: [e("b", "r"), e("b", "w", "off")], flows: [f(["b", "r"], "req", 1, { back: true })] });
    const geo = {
      nodes: { in: n(0, 1.2, "users", "Users in India"), us: n(0, 5.2, "users", "Users in the US"), d: n(3.8, 3.2, "dns", "GeoDNS", "health checks"),
        m: n(7.6, 1.2, "server", "Mumbai", "13.0.0.10", { count: 2 }), v: n(7.6, 5.2, "server", "Virginia", "54.0.0.20", { count: 2 }) },
      edges: [e("in", "d"), e("us", "d"), e("d", "m"), e("d", "v")],
      flows: [f(["in", "d", "m"], "req", 0.8), f(["us", "d", "v"], "req", 0.8)],
    };
    BP.L("dns", "How a name like shop.example.com becomes an IP address, and how DNS also steers traffic.", [
      ["context", "Names to numbers", "People type shop.example.com, but computers connect to 203.0.113.7. DNS is the internet's phone book that turns one into the other.",
        W(simple, { panel: p("Question", "globe", "shop.example.com → ?", "~ 203.0.113.7") }),
        { see: "The browser can't reach the shop server yet (grey link) because it only knows a name. It asks a DNS resolver first (dots out and back) and gets the IP address in reply.",
          tip: "Every new site you visit starts with a DNS lookup, so slow DNS makes the whole web feel slow." }],
      ["concept", "The resolver does the work", "Your device asks one recursive resolver, from your ISP or a public one like 8.8.8.8. It chases the answer and hands back just the IP.",
        W(base, { nodes: { r: { tag: { text: "recursive", tone: "good" } }, root: { state: "idle" }, tld: { state: "idle" }, auth: { state: "idle" } },
          edges: [e("b", "r"), e("r", "root", "off"), e("r", "tld", "off"), e("r", "auth", "off"), e("b", "w", "off")],
          flows: [f(["b", "r"], "req", 1, { back: true })], zones: [{ around: ["root", "tld", "auth"], label: "hidden from the browser" }] }),
        { see: "The browser talks only to the resolver, tagged recursive. Three more DNS servers now appear on the right, greyed out inside a box: the browser never sees them, because chasing them is the resolver's job.",
          tip: "Public resolvers like Cloudflare's 1.1.1.1 and Google's 8.8.8.8 are popular because they are fast and have huge shared caches." }],
      ["concept", "Root, TLD, authoritative", "The resolver asks a root server who runs .com, asks the .com servers who runs example.com, then asks that domain's own servers.", base,
        [["Root server systems", "13 names, 1,000+ copies"]],
        { see: "Three round trips leave the resolver: to the root, to the .com TLD servers and to example.com's authoritative servers. Only the last one knows the real IP; the first two just point the way.",
          tip: "\"Authoritative\" means the source of truth for a domain. Route 53, Cloudflare DNS and your registrar can all host it." }],
      ["concept", "Caching and TTL", "Each answer carries a TTL, such as 300 seconds. The browser, the OS and the resolver keep it that long, so most lookups never leave your network.",
        W(base, { nodes: { r: { tag: { text: "cached · 300 s", tone: "good" } }, root: { state: "idle" }, tld: { state: "idle" }, auth: { state: "idle" } },
          edges: [e("b", "r"), e("r", "root", "off"), e("r", "tld", "off"), e("r", "auth", "off"), e("b", "w")],
          flows: [f(["b", "r"], "req", 1, { back: true }), f(["b", "w"], "req", 1, { back: true })] }),
        [["Cached lookup", "≈ 1 ms", "good"], ["Full lookup", "≈ 100 ms", "warn"]],
        { see: "The resolver already has the answer cached, so the root, TLD and authoritative servers sit idle. The browser gets the IP at once and goes straight to the shop server.",
          tip: "Before moving a site, lower the TTL a day ahead (say to 60 s), so the switch spreads in minutes instead of hours." }],
      ["concept", "Record types", "A domain holds several kinds of records: addresses, aliases, mail servers and free-form text.",
        W(base, { nodes: { root: null, tld: null, auth: { at: [3.4, 5.4] } }, edges: [e("b", "r"), e("r", "auth"), e("b", "w", "off")], flows: [f(["r", "auth"], "req", 0.8, { back: true })],
          panel: p("example.com zone", "list", "A      shop → 203.0.113.7", "AAAA   shop → 2001:db8::7", "CNAME  www → shop", "MX     mail → mx1.mailhost", "TXT    \"v=spf1 …\"") }),
        { see: "The authoritative server holds a zone, a list of records (panel). The resolver asks for the record type it needs: A for an IPv4 address, AAAA for IPv6, MX when sending email.",
          tip: "A CNAME points one name at another name, not an IP. CDNs use it: www.shop.com → shop.cdnprovider.net." }],
      ["problem", "Changes are slow to spread", "A cached answer lives until its TTL runs out. Change the IP behind a 1-day TTL and some users hit the old server for a day.",
        W(base, { nodes: { r: { tag: { text: "old IP cached", tone: "bad" } }, w: { state: "down", tag: { text: "old server", tone: "bad" } }, root: { state: "idle" }, tld: { state: "idle" }, auth: { state: "idle" } },
          edges: [e("b", "r"), e("r", "root", "off"), e("r", "tld", "off"), e("r", "auth", "off"), e("b", "w")],
          flows: [f(["b", "r"], "req", 1, { back: true }), f(["b", "w"], "fail", 0.8)] }),
        { see: "The resolver still has yesterday's IP cached and never asks the authoritative server. The browser is sent to the old, retired server, and its requests fail (red dots).",
          tip: "This is why DNS alone is a slow failover tool. Load balancers react in seconds; DNS reacts in TTLs." }],
      ["concept", "DNS as a traffic director", "GeoDNS returns a different IP depending on where the user is, and health checks drop a region that's down.", geo,
        { see: "Users in India get the Mumbai IP and users in the US get the Virginia IP from the same name. If Mumbai failed its health checks, GeoDNS would hand out Virginia to everyone.",
          tip: "Route 53, Cloudflare and NS1 offer latency-based, weighted and failover routing on top of plain DNS." }],
      ["tradeoff", "DNS is a single point", "If your DNS provider goes down, your site looks down even when every server is fine.",
        W(geo, { nodes: { d: { state: "down", tag: { text: "provider outage", tone: "bad" } }, m: { state: "idle" }, v: { state: "idle" } },
          edges: [e("in", "d", "cut"), e("us", "d", "cut"), e("d", "m"), e("d", "v")], flows: [f(["in", "d"], "fail", 0.6), f(["us", "d"], "fail", 0.6)] }),
        { see: "Both regions are healthy but idle, because no one can look up their addresses. The users' lookups fail (red) at the DNS step.",
          tip: "In 2016 an attack on one DNS provider (Dyn) took down Twitter, GitHub and Netflix for hours. Big sites now use two DNS providers." }],
    ], "Intermediate");
  }

  // ---------------------------------------------------------------- HTTP/1.1, 2 and 3
  {
    const base = {
      nodes: { b: n(0, 3.2, "browser", "Browser"), c: n(3.6, 1, "doc", "style.css"), j: n(3.6, 3.2, "doc", "app.js"), i: n(3.6, 5.4, "doc", "logo.png"), s: n(7.4, 3.2, "server", "Web server") },
      edges: [e("b", "c"), e("b", "j"), e("b", "i"), e("c", "s"), e("j", "s"), e("i", "s")],
      flows: [f(["b", "c", "s"], "req", 0.9, { back: true }), f(["b", "j", "s"], "req", 0.9, { back: true }), f(["b", "i", "s"], "req", 0.9, { back: true })],
    };
    const blocked = W(base, {
      nodes: { c: { state: "hot", tag: { text: "slow · 800 ms", tone: "bad" } }, j: { state: "idle", tag: { text: "waiting", tone: "warn" } }, i: { state: "idle", tag: { text: "waiting", tone: "warn" } } },
      edges: [e("b", "c"), e("b", "j", "off"), e("b", "i", "off"), e("c", "s"), e("j", "s", "off"), e("i", "s", "off")],
      flows: [f(["b", "c", "s"], "slow", 0.6, { back: true })],
    });
    const h2 = W(base, { nodes: { c: { tag: { text: "stream 1", tone: "good" } }, j: { tag: { text: "stream 3", tone: "good" } }, i: { tag: { text: "stream 5", tone: "good" } } } });
    const rr = { nodes: { b: n(0, 3.2, "browser", "Browser"), s: n(7, 3.2, "server", "shop.example") }, edges: [e("b", "s")], flows: [f(["b", "s"], "req", 1, { back: true })] };
    BP.L("http-versions", "How browsers and servers talk, and how each HTTP version made it faster.", [
      ["context", "Request and response", "HTTP is a simple conversation: the browser sends a method, a path and headers; the server answers with a status code, headers and a body.",
        W(rr, { panel: p("Request → response", "code", "GET /cart HTTP/1.1", "Host: shop.example", "Cookie: session=7f3a", "~ 200 OK", "~ Content-Type: text/html") }),
        { see: "The browser's request (dots going right) carries the lines at the top of the panel. The server's response (dots coming back) starts with a status line and headers, then the page itself.",
          tip: "Headers carry everything that isn't the content: cookies, caching rules (Cache-Control), content type and compression." }],
      ["concept", "Methods and status codes", "The method says what you want: GET reads, POST creates, PUT or PATCH change, DELETE removes. The status code says how it went.",
        W(rr, { nodes: { b: { at: [0, 1.4] }, s: { at: [3.8, 1.4] } },
          viz: [{ type: "table", box: [0, 3.4, 6.2, 6.4], title: "methods", cols: ["Does", "Safe twice?"], rows: [
            { label: "GET", cells: ["read", { t: "yes", tone: "good" }] }, { label: "POST", cells: ["create", { t: "no", tone: "bad" }] },
            { label: "PUT", cells: ["replace", { t: "yes", tone: "good" }] }, { label: "DELETE", cells: ["remove", { t: "yes", tone: "good" }] }] },
          { type: "table", box: [7, 0.8, 13, 6.4], title: "status codes", cols: ["Means", "Retry?"], rows: [
            { label: "2xx", cells: [{ t: "it worked", tone: "good" }, "—"] }, { label: "3xx", cells: ["look elsewhere", "follow"] },
            { label: "4xx", cells: [{ t: "your mistake", tone: "warn" }, "fix it first"] }, { label: "5xx", cells: [{ t: "server broke", tone: "bad" }, "later"] }] }] }),
        { see: "The browser and server move to the top left. Below them a table lists the main methods and whether sending each twice is safe; on the right a table shows the status code families. The first digit alone tells a client whether to retry: a 5xx might work later, a 4xx won't until the request changes.",
          tip: "GET, PUT and DELETE should be idempotent: sending them twice has the same effect as once. POST usually isn't." }],
      ["concept", "HTTP/1.1 keep-alive", "HTTP/1.0 opened a new TCP connection for every file. HTTP/1.1 keeps one open and reuses it, skipping a handshake each time.",
        W(rr, { edges: [e("b", "s", { label: "one kept-alive connection" })], flows: [f(["b", "s"], "req", 2, { back: true })] }),
        [["Handshakes for 30 files", "30 → 1", "good"]],
        { see: "Many requests and responses (dots) travel over a single connection that stays open between them. The handshake cost is paid once instead of for every file.",
          tip: "A page today loads 50–100 files, so connection reuse is one of the biggest speed-ups the web ever got." }],
      ["problem", "Head-of-line blocking", "On one HTTP/1.1 connection, requests go one at a time. A slow file blocks everything queued behind it.", blocked,
        { see: "style.css takes 800 ms (slow orange dots), so app.js and logo.png sit waiting with their links greyed out. The server may be free, but this connection is busy.",
          tip: "Browsers work around it by opening about 6 connections per site, and sites used to split files across extra domains to get more." }],
      ["fix", "HTTP/2 multiplexing", "HTTP/2 cuts each request into small frames tagged with a stream id and interleaves them all over one connection. Nothing waits its turn.", h2,
        [["Connections per site", "6 → 1", "good"]],
        { see: "All three files now flow at once, each in its own numbered stream, over the same connection. The browser reassembles each file by stream id.",
          tip: "HTTP/2 also compresses headers (HPACK), which saves a lot because cookies repeat on every request." }],
      ["problem", "TCP still blocks", "HTTP/2 fixed waiting at the HTTP level, but TCP delivers bytes in order. One lost packet stalls every stream until it is resent.",
        W(h2, { nodes: { j: { state: "idle", tag: { text: "stalled", tone: "warn" } }, i: { state: "idle", tag: { text: "stalled", tone: "warn" } }, c: { tag: { text: "packet lost", tone: "bad" } } },
          flows: [f(["b", "c", "s"], "fail", 0.5), f(["b", "j", "s"], "slow", 0.4), f(["b", "i", "s"], "slow", 0.4)] }),
        { see: "A packet for style.css is lost (red). TCP refuses to hand over anything after it, so app.js and logo.png stall too, even though their data already arrived.",
          tip: "On a lossy phone network, HTTP/2 can be slower than HTTP/1.1 with 6 connections, because one loss stalls everything." }],
      ["fix", "HTTP/3 over QUIC", "HTTP/3 runs on QUIC, which is built on UDP. Each stream recovers its own losses, and TLS is built in, so setup takes one round trip.",
        W(h2, { nodes: { c: { tag: { text: "resending 1 packet", tone: "warn" } } }, edges: [e("b", "c"), e("b", "j"), e("b", "i"), e("c", "s"), e("j", "s"), e("i", "s")],
          flows: [f(["b", "c", "s"], "slow", 0.5, { back: true }), f(["b", "j", "s"], "req", 0.9, { back: true }), f(["b", "i", "s"], "req", 0.9, { back: true })] }),
        [["New connection", "1 round trip", "good"], ["Returning visit", "0 round trips", "good"]],
        { see: "style.css is still recovering its lost packet, but app.js and logo.png keep flowing. Losses no longer spread across streams.",
          tip: "QUIC connections survive a network change, so a video keeps playing when your phone switches from Wi-Fi to 4G." }],
      ["insight", "Which one you get", "You rarely choose. Browsers and CDNs agree on the best version they both speak; inside the data centre, HTTP/1.1 and HTTP/2 are common.",
        W(rr, { panel: p("Versions", "layers", "1.1  text, 1 at a time", "2    frames, many at once", "3    QUIC on UDP", "~ all keep the same methods") }),
        { see: "The browser and server settle on a version during the TLS handshake. Methods, status codes and headers mean the same in all three; only how bytes move changes.",
          tip: "gRPC runs on HTTP/2 because it relies on multiplexed streams." }],
    ], "Intermediate");
  }

  // ---------------------------------------------------------------- TLS and HTTPS
  {
    const wire = {
      nodes: { a: n(0, 3.2, "user", "Ana"), w: n(3.6, 3.2, "server", "Café Wi-Fi", "", { icon: "radio" }), b: n(7.2, 3.2, "server", "Bank server", "bank.com"), x: n(3.6, 5.6, "user", "Eavesdropper", "same Wi-Fi", { state: "hot" }) },
      edges: [e("a", "w"), e("w", "b"), e("w", "x", "async")],
      flows: [f(["a", "w", "b"], "req", 1, { back: true }), f(["w", "x"], "fail", 0.6)],
    };
    const hs = {
      nodes: { a: n(0, 3.2, "browser", "Browser"), b: n(7, 3.2, "server", "bank.com", "", { tag: { text: "certificate", tone: "good" } }) },
      edges: [e("a", "b")], flows: [f(["a", "b"], "event", 0.9, { back: true })],
    };
    const lb = {
      nodes: { u: n(0, 3.2, "users", "Users"), l: n(3.6, 3.2, "lb", "Load balancer", "", { tag: { text: "TLS ends here", tone: "good" } }), s: n(7.4, 3.2, "server", "App servers", "", { count: 3 }), k: n(3.6, 5.6, "secret", "Certificates", "one place") },
      edges: [e("u", "l", { label: "HTTPS" }), e("l", "s", { label: "HTTP" }), e("k", "l")],
      flows: [f(["u", "l", "s"], "req", 1.2, { back: true })],
    };
    BP.L("tls", "How HTTPS keeps data private and proves you're talking to the real site.", [
      ["problem", "Plain HTTP is a postcard", "Plain HTTP crosses Wi-Fi, ISPs and routers as readable text. Anyone along the way can read it or change it.",
        W(wire, { panel: p("What they see", "eye", "POST /login", "! user=ana", "! password=ana123") }),
        { see: "Ana's login travels through the café Wi-Fi to the bank. An eavesdropper on the same Wi-Fi copies every packet (red dots) and can read her password straight off the wire.",
          tip: "Attackers can also change pages in flight, for example injecting ads or malware into a plain-HTTP download." }],
      ["concept", "What TLS adds", "TLS wraps the connection with three promises: no one can read it, no one can change it unnoticed, and the server is really bank.com. HTTPS is HTTP inside TLS.",
        W(wire, { nodes: { x: { state: "idle", tag: { text: "sees only noise", tone: "good" } } }, edges: [e("a", "w", { label: "TLS" }), e("w", "b"), e("w", "x", "async")], flows: [f(["a", "w", "b"], "req", 1, { back: true }), f(["w", "x"], "slow", 0.3)],
          panel: p("TLS gives", "lock", "~ encryption: private", "~ integrity: untampered", "~ authentication: real site") }),
        { see: "The same traffic flows, but it's now encrypted. The eavesdropper still captures packets but sees random-looking bytes, and any change would break the check on them.",
          tip: "Browsers mark plain-HTTP pages as \"Not secure\", and HTTP/2 and HTTP/3 are only used over TLS in practice." }],
      ["concept", "Two kinds of keys", "Public/private key pairs let strangers agree on a secret but are slow. One shared key (AES) is fast. TLS uses the first to set up the second.", {
        nodes: { a: n(0, 3.2, "browser", "Browser"), pk: n(3.6, 1, "auth", "Public / private", "slow, for setup"), sk: n(3.6, 5.4, "secret", "Session key", "fast, for data"), b: n(7.2, 3.2, "server", "bank.com") },
        edges: [e("a", "pk"), e("pk", "b"), e("a", "sk"), e("sk", "b")],
        flows: [f(["a", "pk", "b"], "event", 0.5, { back: true }), f(["a", "sk", "b"], "req", 1.6, { back: true })] },
        [["AES speed", "GB per second", "good"]],
        { see: "The top path (few dots) is the slow public-key exchange, used only at the start to agree a secret. The bottom path (many dots) is all the real traffic, encrypted with the fast shared session key.",
          tip: "Modern TLS uses ephemeral key exchange (ECDHE), so even if the server's private key leaks later, old recorded traffic stays secret." }],
      ["concept", "The TLS 1.3 handshake", "The browser says hello with its key share. The server replies with its key share and certificate. Both now compute the same session key.",
        W(hs, { panel: p("TLS 1.3", "refresh", "hello + key share    →", "  ← key share + certificate", "~ both derive session key", "~ encrypted data      →") }),
        [["Setup cost", "1 round trip"], ["Resumed session", "0 round trips", "good"]],
        { see: "One round trip of handshake messages (dots both ways) happens before the page loads. After it, every byte between browser and bank is encrypted with the new session key.",
          tip: "TLS 1.2 needed two round trips. TLS 1.3 cut it to one, which is a noticeable win on far-away or mobile connections." }],
      ["concept", "Certificates and CAs", "A certificate says \"this public key belongs to bank.com\", signed by a certificate authority. Browsers ship with a list of CAs they trust.", {
        nodes: { r: n(0, 1, "auth", "Root CA", "built into browser"), i: n(3.6, 1, "auth", "Intermediate CA"), c: n(7.2, 1, "doc", "bank.com cert", "public key"), a: n(3.6, 4.6, "browser", "Browser", "checks the chain", { tag: { text: "trusted ✓", tone: "good" } }) },
        edges: [e("r", "i", { label: "signs" }), e("i", "c", { label: "signs" }), e("c", "a"), e("r", "a", "async")],
        flows: [f(["c", "a"], "event", 0.8), f(["r", "a"], "event", 0.4)] },
        { see: "The root CA signs an intermediate, which signs bank.com's certificate. The browser follows that chain back to a root it already trusts; if any link fails, you get a warning page.",
          tip: "Let's Encrypt issues free certificates that last 90 days, so renew them automatically. Expired certificates cause real outages every year." }],
      ["concept", "Terminate at the load balancer", "Usually the load balancer decrypts TLS and passes plain HTTP to app servers. Certificates live in one place and servers skip the crypto work.", lb,
        { see: "Users connect over HTTPS to the load balancer, which holds the certificates. Behind it, traffic to the app servers is plain HTTP inside the private network.",
          tip: "If your rules require encryption everywhere, the load balancer re-encrypts to the servers. That's called TLS bridging or end-to-end TLS." }],
      ["concept", "mTLS between services", "In mutual TLS, both sides show a certificate. Services prove who they are to each other, not just the server to the client.", {
        nodes: { o: n(0, 3.2, "service", "Orders", "", { tag: { text: "cert: orders", tone: "good" } }), pay: n(6.6, 3.2, "service", "Payments", "", { tag: { text: "cert: payments", tone: "good" } }), ca: n(3.3, 5.6, "auth", "Internal CA", "issues both"), x: n(3.3, 0.8, "service", "Unknown pod", "", { state: "down", tag: { text: "no cert", tone: "bad" } }) },
        edges: [e("o", "pay", { label: "mTLS" }), e("ca", "o", "async"), e("ca", "pay", "async"), e("x", "pay", "cut")],
        flows: [f(["o", "pay"], "req", 1, { back: true }), f(["x", "pay"], "fail", 0.4)] },
        { see: "Orders and Payments each hold a certificate from the company's internal CA and check each other's before talking. A pod with no certificate is refused (red, cut link).",
          tip: "Service meshes like Istio and Linkerd add mTLS to every call automatically, which is a core part of zero-trust networking." }],
    ], "Intermediate");
  }

  // ================================================================ GROWING A SERVICE
  // ---------------------------------------------------------------- Proxies and Reverse Proxies
  {
    const mid = {
      nodes: { c: n(0, 3.2, "user", "Client"), x: n(3.6, 3.2, "gateway", "Proxy", "middleman"), s: n(7.2, 3.2, "server", "Server") },
      edges: [e("c", "x"), e("x", "s")], flows: [f(["c", "x", "s"], "req", 1, { back: true })],
    };
    const rev = {
      nodes: { u: n(0, 3.2, "users", "Users", "see one address"), x: n(3.6, 3.2, "gateway", "Reverse proxy", "nginx"), s: n(7.4, 3.2, "server", "App servers", "hidden", { count: 3 }) },
      edges: [e("u", "x"), e("x", "s")], flows: [f(["u", "x", "s"], "req", 1.2, { back: true })],
    };
    const route = {
      nodes: { u: n(0, 3.2, "users", "Users"), x: n(3.6, 3.2, "gateway", "Reverse proxy", "", { tag: { text: "routes by path", tone: "plain" } }),
        a: n(7.4, 1, "service", "API service", "/api/*"), i: n(7.4, 3.2, "service", "Image service", "/img/*"), w: n(7.4, 5.4, "service", "Web app", "/*"), c: n(3.6, 5.6, "cache", "Proxy cache", "static files") },
      edges: [e("u", "x"), e("x", "a"), e("x", "i"), e("x", "w"), e("x", "c")],
      flows: [f(["u", "x", "a"], "req", 0.8, { back: true }), f(["u", "x", "i"], "req", 0.6, { back: true }), f(["u", "x", "c"], "req", 1, { back: true })],
    };
    BP.L("proxies", "Servers that stand in the middle: forward proxies act for clients, reverse proxies act for servers.", [
      ["concept", "A middleman", "A proxy sits between a client and a server and passes requests along. Whose side it works for decides its name.", mid,
        { see: "The client's request (dots) goes to the proxy first, and the proxy makes its own request to the server. The answer comes back the same way.",
          tip: "The same software (nginx, HAProxy, Envoy) can act as either kind. What matters is who set it up and for whom." }],
      ["concept", "Forward proxy", "A forward proxy acts for clients. A company's proxy sends staff traffic out, blocks some sites and hides staff IPs.", {
        nodes: { e1: n(0, 3.2, "users", "Staff laptops", "", { count: 3 }), x: n(3.6, 3.2, "gateway", "Forward proxy", "company network"), s1: n(7.4, 1.2, "server", "news.com", "sees proxy IP"), s2: n(7.4, 5.2, "server", "games.com", "", { state: "down", tag: { text: "blocked", tone: "bad" } }) },
        edges: [e("e1", "x"), e("x", "s1"), e("x", "s2", "cut")], flows: [f(["e1", "x", "s1"], "req", 1, { back: true }), f(["e1", "x"], "fail", 0.3)] },
        { see: "Staff laptops send everything to the forward proxy. It fetches news.com for them, so the site only sees the proxy's IP, and it refuses the request to a blocked site.",
          tip: "A VPN and a school's web filter are everyday forward proxies." }],
      ["concept", "Reverse proxy", "A reverse proxy acts for servers. Users talk to one public address, and the proxy hands each request to a backend they never see.", rev,
        { see: "Users only know the reverse proxy's address. It passes each request on to one of three app servers, which have no public address at all.",
          tip: "A load balancer and an API gateway are both reverse proxies with a specialised job." }],
      ["concept", "It handles the boring work", "The reverse proxy ends TLS, compresses responses and buffers slow clients, so app servers only run app code.",
        W(rev, { nodes: { x: { tag: { text: "TLS · gzip", tone: "good" } } }, edges: [e("u", "x", { label: "HTTPS" }), e("x", "s")],
          panel: p("One place for", "shield", "TLS termination", "gzip / brotli compression", "slow-client buffering", "~ rate limits, IP blocks") }),
        [["Page size after gzip", "300 → 60 KB", "good"]],
        { see: "Encrypted traffic from users stops at the proxy. It decrypts, forwards plain requests to the app servers, and compresses their replies on the way out.",
          tip: "Buffering matters: a phone on slow 3G can tie up an app thread for seconds, but nginx holds that slow connection cheaply instead." }],
      ["concept", "Caching and routing", "It can answer repeat requests from its own cache, and send each path to a different service: /api to the API, /img to the image service.", route,
        { see: "Requests for /api go to the API service and /img to the image service. Requests for static files are answered straight from the proxy's cache without bothering any backend.",
          tip: "Path routing lets you split a monolith gradually: move /search to a new service by changing one proxy rule." }],
      ["tradeoff", "One more hop", "A proxy adds a little latency and becomes a single point of failure. Run at least two, and keep its config simple.",
        W(rev, { nodes: { x: { count: 2, tag: { text: "2 copies", tone: "good" } } }, panel: p("Popular proxies", "layers", "nginx    web + static", "HAProxy  fast L4/L7", "Envoy    service mesh", "~ adds ≈ 1 ms") }),
        { see: "The reverse proxy now runs as two copies, so losing one doesn't take the site down. Every request still pays one extra hop of about a millisecond.",
          tip: "Interview shortcut: \"forward proxy protects clients, reverse proxy protects servers.\"" }],
    ]);
  }

  // ---------------------------------------------------------------- Autoscaling
  {
    const base = {
      nodes: { u: n(0, 3.2, "users", "Users"), l: n(3.4, 3.2, "lb", "Load balancer"), s: n(7, 3.2, "server", "App servers", "", { count: 3, util: 0.5 }), m: n(7, 0.9, "monitor", "Autoscaler", "target CPU 60%"), d: n(10.4, 3.2, "db", "Database") },
      edges: [e("u", "l"), e("l", "s"), e("s", "d"), e("s", "m", "async")],
      flows: [f(["u", "l", "s"], "req", 1, { back: true }), f(["s", "d"], "req", 0.6, { back: true })],
    };
    const busy = W(base, { nodes: { s: { util: 0.88, state: "hot", tag: { text: "CPU 88%", tone: "bad" } } }, flows: [f(["u", "l", "s"], "req", 2.6, { back: true }), f(["s", "d"], "req", 1, { back: true })] });
    const out = W(busy, { nodes: { s: { count: 6, util: 0.55, state: "ok", tag: { text: "CPU 55%", tone: "good" } } } });
    BP.L("autoscaling", "Add servers when load rises and remove them when it falls, automatically.", [
      ["problem", "Traffic isn't flat", "A food app gets 10× more orders at 8 pm than at 4 am. Size for the peak and you waste money; size for the average and dinner falls over.",
        W(base, { nodes: { m: null }, edges: [e("u", "l"), e("l", "s"), e("s", "d")], panel: p("Orders per minute", "chart", "4 am     200", "1 pm   1,400", "! 8 pm   2,000", "# fixed fleet: wrong often") }),
        [["Peak vs quiet", "10×", "warn"]],
        { see: "A fixed fleet of 3 app servers sits behind the load balancer. The panel shows the daily swing: that fleet is either idle at night or overloaded at dinner.",
          tip: "Cloud billing is per second or per hour, so idle servers at 4 am are money spent on nothing." }],
      ["concept", "Scale on a metric", "Pick a metric and a target, such as 60% average CPU. The autoscaler watches it and adds or removes servers to stay near the target.", busy,
        { see: "Traffic has jumped (more dots) and the app servers are running at 88% CPU. The autoscaler above them sees the metric well over its 60% target.",
          tip: "CPU is the default, but requests per second per server or queue length often track real load better." }],
      ["fix", "Scale out", "The autoscaler starts 3 more servers and the load balancer spreads traffic across all 6. CPU drops back near the target.", out,
        [["Servers", "3 → 6"], ["CPU", "88% → 55%", "good"]],
        { see: "The app servers stack has grown from 3 to 6, and each one now runs at 55%. The load balancer started sending them traffic as soon as they passed health checks.",
          tip: "Scaling out only works if servers are stateless; any session data must live in Redis or the database, not in memory." }],
      ["problem", "Flapping", "Add a server, CPU drops, remove one, CPU rises, add again… The fleet keeps churning. Scale out fast, scale in slowly, with a cooldown between moves.",
        W(out, { nodes: { m: { tag: { text: "+1 −1 +1 −1", tone: "bad" } } }, panel: p("Calmer rules", "gauge", "out if CPU > 70% for 2 min", "in if CPU < 40% for 15 min", "~ cooldown 5 min", "~ gap 40–70% does nothing") }),
        { see: "The autoscaler keeps flipping between adding and removing a server. The rules in the panel fix it: a wide gap where nothing happens, and a wait after every change.",
          tip: "Scale-in is the risky direction. Removing too fast drops in-flight requests, so drain connections before shutting a server down." }],
      ["problem", "New servers aren't instant", "Booting, pulling the image and warming caches takes 1–5 minutes. A sudden spike arrives faster than help does.",
        W(busy, { nodes: { s: { count: 4 }, n2: n(10.4, 0.9, "server", "Booting", "ready in 3 min", { state: "idle" }) }, edges: [...base.edges, e("m", "n2", "async")] }),
        [["VM start", "1–3 min", "warn"], ["Container start", "5–30 s"]],
        { see: "The autoscaler has asked for a new server, but it's still booting (idle) while the existing ones stay hot. Users feel those minutes as slow pages.",
          tip: "Keep some headroom, use small images and warm pools. Serverless functions have the same issue, called a cold start." }],
      ["concept", "Predictive and scheduled", "If 8 pm always spikes, don't wait for it: schedule extra servers at 7:45. Predictive scaling learns the daily pattern and does this for you.",
        W(out, { nodes: { m: { sub: "scheduled", tag: { text: "7:45 pm → 6", tone: "good" } }, s: { tag: { text: "ready before peak", tone: "good" } } } }),
        { see: "By the time the dinner rush hits, 6 servers are already running at a comfortable load because the autoscaler acted on the clock, not on CPU.",
          tip: "Big known events, like a sale or a cricket final, are best handled by scaling up by hand hours ahead." }],
      ["tradeoff", "Limits and bottlenecks", "Always set a minimum and a maximum. Adding app servers can just move the problem to the database, which can't scale the same way.",
        W(out, { nodes: { s: { count: 12, tag: { text: "max 12", tone: "warn" } }, d: { state: "hot", util: 0.95, tag: { text: "out of connections", tone: "bad" } } }, flows: [f(["u", "l", "s"], "req", 2.6, { back: true }), f(["s", "d"], "slow", 1.6, { back: true })] }),
        { see: "The app tier has grown to 12 servers, each holding database connections. The database is now the hot spot and every query slows down (orange dots).",
          tip: "A maximum also protects your bill: a bug or a bot attack can otherwise scale you to hundreds of servers overnight." }],
    ], "Intermediate");
  }

  // ================================================================ DATA AT SCALE
  // ---------------------------------------------------------------- SQL vs NoSQL
  {
    const sql = {
      nodes: { a: n(0, 3.2, "app", "App"), d: n(4, 3.2, "db", "Postgres", "tables + joins") },
      edges: [e("a", "d")], flows: [f(["a", "d"], "req", 1, { back: true })],
    };
    const kinds = {
      nodes: { a: n(0, 3.2, "app", "App"), doc: n(4, 1, "store", "Document", "MongoDB"), kv: n(4, 5.4, "cache", "Key-value", "Redis · DynamoDB"),
        wc: n(8, 1, "db", "Wide-column", "Cassandra"), g: n(8, 5.4, "db", "Graph", "Neo4j", { icon: "network" }) },
      edges: [e("a", "doc"), e("a", "kv"), e("a", "wc", "off"), e("a", "g", "off")],
      flows: [f(["a", "doc"], "req", 0.8, { back: true }), f(["a", "kv"], "req", 1.4, { back: true })],
    };
    BP.L("sql-nosql", "Relational databases versus the NoSQL families, and how to choose.", [
      ["concept", "Relational databases", "SQL databases store data in tables with fixed columns. Joins link tables, and SQL can answer almost any question you think of later.",
        W(sql, { panel: p("orders", "grid", "id   user   total", "81   ana    ₹499", "82   ben    ₹1,250", "# JOIN users ON user = id") }),
        { see: "The app sends SQL queries to Postgres (dots). Data lives in rows and columns like the orders table in the panel, and a join pulls in matching user rows.",
          tip: "Postgres and MySQL run a huge share of the world's products. \"Just use Postgres\" is a good default answer." }],
      ["concept", "ACID transactions", "A transaction is all-or-nothing. Move ₹500 from Ana to Ben and either both balances change or neither does, even if the server crashes halfway.",
        W(sql, { nodes: { d: { at: [3.6, 3.2] }, ana: n(7.6, 1.4, "object", "Ana −₹500", "₹2,000 → ₹1,500"), ben: n(7.6, 5, "object", "Ben +₹500", "₹300 → ₹800") },
          edges: [e("a", "d"), e("d", "ana"), e("d", "ben")], zones: [{ around: ["ana", "ben"], label: "both or neither" }],
          flows: [f(["a", "d"], "write", 1), f(["d", "ana"], "write", 0.8), f(["d", "ben"], "write", 0.8)],
          panel: p("ACID", "lock", "Atomic      all or nothing", "Consistent  rules hold", "Isolated    no half-views", "Durable     survives crash") }),
        { see: "Two balance rows now appear inside one box marked both or neither: Ana loses ₹500 and Ben gains ₹500. Postgres writes both changes (purple dots) as a single unit, so a crash can never leave just one of them done.",
          tip: "Anything involving money, stock levels or bookings is a strong reason to want ACID." }],
      ["problem", "Hard to spread out", "A relational database likes to live on one big machine. Joins and transactions across many machines are hard, and changing columns on a billion rows is slow.",
        W(sql, { nodes: { d: { state: "hot", util: 0.92, tag: { text: "one machine, 92%", tone: "bad" } } }, flows: [f(["a", "d"], "slow", 2, { back: true })] }),
        [["Rows", "2 billion"], ["Write load", "40k / s", "warn"]],
        { see: "All traffic piles onto one Postgres server, which is running hot. Read replicas help reads, but every write still lands on this one machine.",
          tip: "Sharding SQL is possible (Vitess, Citus) but adds real work. Many teams scale one machine a long way first." }],
      ["concept", "Document and key-value", "NoSQL databases drop fixed tables. A document store keeps a whole object as JSON; a key-value store is a giant, fast hash map.", kinds,
        { see: "The app talks to a document store, which returns a whole user profile in one read, and to a key-value store, which returns a value for a key in about a millisecond.",
          tip: "Documents shine when an object is read as a whole, like a product page with its options, reviews summary and images." }],
      ["concept", "Wide-column and graph", "Wide-column stores (Cassandra) handle massive write loads per key. Graph databases (Neo4j) follow relationships, like friends of friends, quickly.",
        W(kinds, { nodes: { doc: { state: "idle" }, kv: { state: "idle" } }, edges: [e("a", "doc", "off"), e("a", "kv", "off"), e("a", "wc"), e("a", "g")],
          flows: [f(["a", "wc"], "write", 1.6), f(["a", "g"], "req", 0.6, { back: true })] }),
        { see: "Now the other two families are active. Many writes (green dots) stream into the wide-column store, and the graph database answers a question that walks several relationships.",
          tip: "Discord stores trillions of chat messages in a wide-column store (ScyllaDB), keyed by channel and time." }],
      ["tradeoff", "ACID vs BASE", "Many NoSQL systems trade strict ACID for BASE: always answer, and let replicas catch up a moment later. You get scale and uptime; you may read stale data.",
        W(kinds, { nodes: { doc: null, g: null, kv: { at: [4, 3.2], label: "Replica 1", sub: "", tag: { text: "has v2", tone: "good" } }, wc: { at: [8, 3.2], label: "Replica 2", sub: "", tag: { text: "still v1", tone: "warn" } } },
          edges: [e("a", "kv"), e("kv", "wc", "async")], flows: [f(["a", "kv"], "write", 1), f(["kv", "wc"], "event", 0.5)],
          panel: p("BASE", "refresh", "Basically Available", "Soft state", "Eventually consistent") }),
        { see: "The app writes v2 to Replica 1, which copies it to Replica 2 in the background. For a short moment a reader on Replica 2 still sees v1.",
          tip: "This isn't all-or-nothing: DynamoDB and MongoDB offer transactions and strongly consistent reads when you ask for them." }],
      ["insight", "How to pick", "Start with a relational database. Reach for NoSQL when you have a clear reason: huge scale, simple key lookups, very flexible shapes, or graph walks.",
        W(kinds, { panel: p("Pick by need", "bulb", "money, joins   → SQL", "by key, huge   → key-value", "nested JSON    → document", "heavy writes   → wide-column", "relationships  → graph") }),
        { see: "The app is linked to every family, and the panel maps each need to the store that fits it. Real systems often use two or three side by side.",
          tip: "In interviews, name the access pattern first (\"we read a user's last 50 messages\") and let it justify the database choice." }],
    ]);
  }

  // ---------------------------------------------------------------- Data Modeling
  {
    const er = {
      nodes: { u: n(0, 3.2, "object", "users", "id, name"), o: n(4, 3.2, "object", "orders", "id, user_id"), pr: n(9.6, 3.2, "object", "products", "id, name, price") },
      edges: [e("u", "o", { label: "1 → many" }), e("o", "pr", "off")],
      flows: [f(["u", "o"], "event", 0.6)],
    };
    const m2m = W(er, {
      nodes: { oi: n(6.8, 5.4, "object", "order_items", "order_id, product_id"), pr: { at: [9.6, 3.2] } },
      edges: [e("u", "o", { label: "1 → many" }), e("o", "oi"), e("pr", "oi")],
      flows: [f(["u", "o"], "event", 0.6), f(["o", "oi"], "event", 0.6), f(["pr", "oi"], "event", 0.6)],
    });
    BP.L("data-modeling", "Turn the real world into tables or documents that answer your queries fast.", [
      ["context", "Start with the nouns", "List the things (entities) and how they relate. A shop has users, orders and products; a user places many orders.", er,
        { see: "Three entities sit in a row. The line from users to orders reads \"1 → many\": one user, many orders. How orders relate to products is still undecided (grey).",
          tip: "Saying the relationships out loud (\"a user has many orders\") before drawing tables avoids most modeling mistakes." }],
      ["concept", "One-to-many", "Put the parent's id in each child row. Every order stores user_id, which points back at one user.",
        W(er, { nodes: { u: { at: [0, 1.2] }, o: { at: [4, 1.2], tag: { text: "index on user_id", tone: "good" } }, pr: { at: [9.6, 1.2], state: "idle" } },
          viz: [{ type: "table", box: [0, 3.3, 7.6, 6.4], title: "orders", cols: ["user_id", "total"], rows: [
            { label: "81", cells: [{ t: "ana", tone: "orange" }, "₹499"], hi: true }, { label: "82", cells: [{ t: "ana", tone: "orange" }, "₹99"], hi: true }, { label: "83", cells: ["ben", "₹1,250"] }] },
          { type: "table", box: [8.4, 3.3, 13, 6.4], title: "users", cols: ["name"], rows: [{ label: "ana", cells: [{ t: "Ana", tone: "orange" }], hi: true }, { label: "ben", cells: ["Ben"] }] }] }),
        { see: "The orders table below has a user_id column: rows 81 and 82 both point at ana in the users table on the right. To list Ana's orders, the database looks up user_id = ana, which the index makes instant.",
          tip: "Always index foreign keys you query by. Without it, \"Ana's orders\" scans the whole table." }],
      ["concept", "Many-to-many", "An order holds many products and a product sits in many orders. Add a join table, order_items, with one row per pair.", m2m,
        { see: "order_items sits between orders and products. Each row links one order to one product, plus extras such as quantity.",
          tip: "Join tables often carry useful data of their own: quantity, price paid, or the date someone joined a group." }],
      ["concept", "Normalize", "Store each fact once. The product name lives only in products, so renaming it is one update and copies can never disagree.",
        W(m2m, { nodes: { pr: { tag: { text: "name stored once", tone: "good" } } } }),
        { see: "Every table holds only its own facts; order_items just points at products by id. To show a product name on an order, you join back to products.",
          tip: "Normalized schemas are the right default for systems that write a lot and need correct data, like banking or inventory." }],
      ["problem", "Joins get slow", "The order history page joins four tables over millions of rows. It gets slow, and once tables live on different shards, joins barely work.",
        W(m2m, { nodes: { o: { state: "hot" }, oi: { state: "hot" }, pr: { state: "hot" } }, flows: [f(["u", "o"], "slow", 1), f(["o", "oi"], "slow", 1), f(["pr", "oi"], "slow", 1)] }),
        [["Order page p99", "450 ms", "bad"]],
        { see: "To build one page, the query has to walk users → orders → order_items → products (slow orange dots), and every table involved is running hot.",
          tip: "Reads usually outnumber writes 10 to 1 or more, so read cost tends to matter most." }],
      ["fix", "Denormalize for reads", "Copy what the page needs into the row it reads: product name and price go into order_items. One lookup, no joins.",
        W(m2m, { nodes: { oi: { sub: "+ name, price copied", tag: { text: "1 read", tone: "good" } }, pr: { state: "idle" } }, edges: [e("u", "o", { label: "1 → many" }), e("o", "oi"), e("pr", "oi", "async")],
          flows: [f(["u", "o"], "event", 0.6), f(["o", "oi"], "req", 1, { back: true })] }),
        [["Order page p99", "450 → 40 ms", "good"]],
        { see: "order_items now holds its own copy of the name and price, so the page never touches products (idle). The price copy is also correct on purpose: it's what Ana actually paid.",
          tip: "The cost is on writes: if a copied value can change, something must update every copy, often a background job or CDC." }],
      ["concept", "Model for access patterns", "In NoSQL you list the queries first, then design keys to answer each in one read. One table can hold users and their orders side by side.", {
        nodes: { q: n(0, 3.2, "app", "Query", "Ana + her orders"), t: n(4, 3.2, "db", "One table", "DynamoDB") },
        edges: [e("q", "t")], flows: [f(["q", "t"], "req", 1, { back: true })],
        panel: p("PK = USER#ana", "list", "SK  PROFILE     name, email", "SK  ORDER#0612  ₹499", "SK  ORDER#0619  ₹99", "~ one query, sorted by date") },
        { see: "One request to one table returns Ana's profile and all her orders, because they share the partition key USER#ana and are sorted by the sort key.",
          tip: "Rule of thumb: in SQL, normalize first and denormalize hot paths; in NoSQL, start from the queries and duplicate freely." }],
    ], "Intermediate");
  }

  // ---------------------------------------------------------------- Search Engines
  {
    const idx = {
      nodes: { d: n(0, 3.2, "doc", "Products", "50M rows", { count: 3 }), a: n(3.6, 3.2, "worker", "Analyzer", "split + clean"), i: n(7.2, 3.2, "index", "Inverted index") },
      edges: [e("d", "a"), e("a", "i")], flows: [f(["d", "a", "i"], "write", 1)],
    };
    const cluster = {
      nodes: { q: n(0, 3.2, "app", "Search \"red shoe\""), c: n(3.6, 3.2, "search", "Coordinator"),
        s1: n(7.2, 1, "index", "Shard 1", "", { count: 2 }), s2: n(7.2, 3.2, "index", "Shard 2", "", { count: 2 }), s3: n(7.2, 5.4, "index", "Shard 3", "", { count: 2 }) },
      edges: [e("q", "c"), e("c", "s1"), e("c", "s2"), e("c", "s3")],
      flows: [f(["q", "c"], "req", 1, { back: true }), f(["c", "s1"], "req", 0.8, { back: true }), f(["c", "s2"], "req", 0.8, { back: true }), f(["c", "s3"], "req", 0.8, { back: true })],
    };
    const sync = {
      nodes: { a: n(0, 3.2, "app", "App"), d: n(3, 3.2, "db", "Postgres", "source of truth"), cdc: n(3, 5.6, "worker", "CDC", "reads DB log"), k: n(6.2, 5.6, "stream", "Kafka"), x: n(9.4, 5.6, "worker", "Indexer"), es: n(9.4, 3.2, "search", "Elasticsearch") },
      edges: [e("a", "d"), e("d", "cdc"), e("cdc", "k"), e("k", "x"), e("x", "es"), e("a", "es")],
      flows: [f(["a", "d"], "write", 0.8), f(["d", "cdc", "k", "x", "es"], "event", 0.8), f(["a", "es"], "req", 0.6, { back: true })],
    };
    BP.L("search-engines", "How full-text search finds and ranks matches in milliseconds, and how to keep it in sync.", [
      ["problem", "LIKE '%shoe%' doesn't scale", "A SQL wildcard search reads every row. It can't rank results, and it misses \"shoes\" when you type \"shoe\".", {
        nodes: { q: n(0, 3.2, "app", "Search box"), d: n(4, 3.2, "db", "Products table", "50M rows", { state: "hot", util: 0.95 }) },
        edges: [e("q", "d")], flows: [f(["q", "d"], "slow", 1, { back: true })],
        panel: p("Query", "code", "WHERE name LIKE '%shoe%'", "! full table scan", "! no ranking") },
        [["Time", "8 s", "bad"]],
        { see: "A single search makes the database scan all 50 million product rows (slow orange dots). An ordinary index can't help because the word could be anywhere in the text.",
          tip: "A leading wildcard ('%shoe') defeats a normal B-tree index, which only helps when you know how the text starts." }],
      ["concept", "The inverted index", "Like the index at the back of a book: map each word to the list of documents that contain it. A search looks up words, not rows.",
        W(idx, { panel: p("Word → documents", "search", "red      → 1, 4, 9", "run      → 4, 7", "shoe     → 1, 4, 7", "~ red AND shoe → 1, 4") }),
        [["Lookup", "≈ 10 ms", "good"]],
        { see: "Products flow through an analyzer into the inverted index. For \"red shoe\", the engine fetches two short lists and keeps the documents in both (1 and 4).",
          tip: "Lucene builds these index files; Elasticsearch, OpenSearch and Solr are all built on top of Lucene." }],
      ["concept", "Analyzers clean the text", "Before indexing, text is split into tokens, lowercased, filler words dropped and words cut to their root. \"Running Shoes!\" becomes run, shoe.",
        W(idx, { nodes: { a: { tag: { text: "Running Shoes!", tone: "plain" } }, i: { tag: { text: "run · shoe", tone: "good" } } },
          panel: p("Analyzer steps", "filter", "tokenize   Running | Shoes", "lowercase  running | shoes", "stem       run | shoe", "~ same steps on queries") }),
        { see: "The raw title goes into the analyzer and comes out as clean tokens, which are what the index stores. The same analyzer runs on the search query, so both sides match.",
          tip: "Synonyms (sneaker = shoe) and typo tolerance (fuzzy matching) are added at this stage too." }],
      ["concept", "Ranking by relevance", "Score each match: a word counts more if it appears often in this document and rarely across all documents. BM25 adds sensible limits to that.",
        W(idx, { nodes: { i: { tag: { text: "doc 4 ranks first", tone: "good" } } }, panel: p("Scoring idea", "chart", "TF   often in this doc ↑", "IDF  rare everywhere ↑", "BM25 caps repeats,", "     favours short docs", "# \"the\" scores ≈ 0") }),
        { see: "The index finds the matches, then each gets a score using the rules in the panel. Document 4 mentions \"red\" and \"shoe\" more and is shorter, so it lands on top.",
          tip: "Real search mixes this text score with business signals like popularity, ratings and stock." }],
      ["concept", "Shards and replicas", "Elasticsearch splits the index into shards on different machines. A query fans out to every shard, and the coordinator merges the top results.", cluster,
        [["Shards", "3"], ["Copies of each", "2"]],
        { see: "The coordinator sends \"red shoe\" to all three shards at once (dots), each returns its best hits, and the coordinator merges them into one list. Each shard has a replica copy for safety and extra read capacity.",
          tip: "You can't change the number of primary shards later without reindexing, so pick it with growth in mind." }],
      ["problem", "Two copies drift apart", "The database is the truth; the index is a copy. If the app writes to both and one write fails, they disagree.",
        W(sync, { nodes: { cdc: null, k: null, x: null, es: { tag: { text: "old price ₹999", tone: "bad" } }, d: { tag: { text: "price ₹799", tone: "good" } } },
          edges: [e("a", "d"), e("a", "es")], flows: [f(["a", "d"], "write", 0.8), f(["a", "es"], "fail", 0.6)] }),
        { see: "The app updates the price in Postgres, but its second write to Elasticsearch fails (red). Search now shows ₹999 while the product page says ₹799.",
          tip: "This \"dual write\" problem shows up everywhere two systems must agree, not just in search." }],
      ["fix", "Sync with change data capture", "Write only to the database. A CDC tool reads its change log into Kafka, and an indexer updates Elasticsearch, usually within a second.", sync,
        [["Index lag", "≈ 1 s", "good"]],
        { see: "Every committed change in Postgres is read from its log by CDC (Debezium, for example), sent through Kafka, and applied to Elasticsearch by the indexer. If the indexer stops, it picks up where it left off.",
          tip: "Because the log replays, you can rebuild the whole index from scratch whenever you change analyzers or mappings." }],
    ], "Intermediate");
  }

  // ================================================================ ASYNC AND EVENTS
  // ---------------------------------------------------------------- Delivery Guarantees
  {
    const base = {
      nodes: { p: n(0, 3.2, "service", "Checkout", "producer"), b: n(3.6, 3.2, "queue", "Broker", "queue / topic"), c: n(7.2, 3.2, "worker", "Payment worker", "consumer"), d: n(10.6, 3.2, "db", "Payments DB") },
      edges: [e("p", "b"), e("b", "c"), e("c", "d")],
      flows: [f(["p", "b", "c", "d"], "event", 0.9)],
    };
    BP.L("delivery-semantics", "At-most-once, at-least-once and exactly-once: what each really means and how to stay correct.", [
      ["problem", "Did it arrive?", "The producer sends a message and waits for an ack. If no ack comes, it can't tell if the message was lost or only the ack was.",
        W(base, { nodes: { p: { tag: { text: "no ack… resend?", tone: "warn" } } }, flows: [f(["p", "b"], "event", 0.8), f(["b", "p"], "fail", 0.5)] }),
        { see: "Checkout sends a payment message to the broker. The acknowledgement coming back is lost (red), so from Checkout's side a lost message and a lost ack look exactly the same.",
          tip: "This is the core reason exactly-once delivery over a network is impossible in general; every guarantee is a choice about this moment." }],
      ["concept", "At-most-once", "Send once and never retry. Nothing is ever doubled, but some messages simply vanish.",
        W(base, { nodes: { c: { tag: { text: "some missing", tone: "warn" } } }, flows: [f(["p", "b", "c", "d"], "event", 0.9), f(["p", "b"], "fail", 0.3)] }),
        { see: "Most messages make it through, but the one that was dropped (red) is never sent again. The consumer never knows it existed.",
          tip: "Fine for metrics, logs or sensor readings, where losing 0.1% doesn't matter. Never for payments." }],
      ["concept", "At-least-once", "Retry until an ack arrives. Nothing is lost, but if only the ack was lost, the same message arrives twice.",
        W(base, { nodes: { b: { tag: { text: "msg 42 × 2", tone: "warn" } } }, flows: [f(["p", "b", "c", "d"], "event", 1.2)] }),
        [["Lost", "never", "good"], ["Duplicates", "sometimes", "warn"]],
        { see: "Checkout resent message 42 because its ack went missing, so the broker now holds two copies and the worker will see both.",
          tip: "SQS, RabbitMQ and Kafka all default to at-least-once. Plan for duplicates from day one." }],
      ["concept", "Ack after the work", "The consumer acks only after it finishes. If it crashes halfway, the broker redelivers to another worker.",
        W(base, { nodes: { c: { state: "down", tag: { text: "crashed mid-job", tone: "bad" } }, c2: n(7.2, 5.6, "worker", "Worker 2", "gets it again") },
          edges: [e("p", "b"), e("b", "c"), e("c", "d"), e("b", "c2"), e("c2", "d")], flows: [f(["p", "b", "c2", "d"], "event", 0.9)],
          panel: p("Consumer order", "list", "1. receive", "2. process + save", "3. ack", "! ack first = at-most-once") }),
        { see: "Worker 1 crashed before acking, so the broker hands the same message to Worker 2, which finishes and saves it. Nothing is lost, but the work may happen twice.",
          tip: "In Kafka this means committing the offset after processing, not before. Auto-commit can quietly turn into at-most-once." }],
      ["problem", "Duplicates cost money", "With at-least-once, Ana's ₹499 payment message arrives twice. A naive worker charges her twice.",
        W(base, { nodes: { d: { state: "hot", tag: { text: "charged ₹998", tone: "bad" } } }, flows: [f(["p", "b", "c", "d"], "event", 1.2), f(["c", "d"], "fail", 0.5)] }),
        { see: "Both copies of the message reach the payment worker and both write a charge (red) to the database. Ana sees ₹998 on her card.",
          tip: "Stripe and most payment APIs ask for an idempotency key on every charge for exactly this reason." }],
      ["fix", "Idempotent consumers", "Give every message a unique id. The worker records processed ids in the same transaction as the work and skips any it has seen.",
        W(base, { nodes: { c: { tag: { text: "msg 42 seen → skip", tone: "good" } }, d: { tag: { text: "charged ₹499", tone: "good" } } },
          panel: p("Dedupe", "check", "BEGIN", "  insert msg_id 42 (unique)", "  insert charge ₹499", "COMMIT", "~ dup → unique error → skip") }),
        { see: "The second copy of message 42 hits the unique msg_id check and is skipped. Because the id and the charge are saved together, a crash can't leave one without the other.",
          tip: "Some operations are idempotent by nature: \"set status = shipped\" is safe to repeat; \"add ₹499\" is not." }],
      ["insight", "Exactly-once, honestly", "\"Exactly-once\" in practice means at-least-once delivery plus idempotent processing. The effect happens once, even if the message arrives twice.",
        W(base, { nodes: { b: { sub: "at-least-once" }, c: { sub: "idempotent" }, d: { tag: { text: "effect once", tone: "good" } } } }),
        { see: "The same pipeline, now labelled with what each part does: the broker may deliver twice, the worker makes that harmless, and the database ends up with exactly one charge.",
          tip: "Kafka transactions give exactly-once inside Kafka (read, process, write back). Once you call an outside system, you need idempotency again." }],
      ["concept", "What about order?", "Order holds only within one partition or queue, and parallel workers or retries can still reorder. Key by order id and carry a version number.",
        W(base, { nodes: { b: { sub: "keyed by order_id" }, c: { tag: { text: "v3 after v2 ✓", tone: "good" } } },
          panel: p("Keep order", "list", "same key → same partition", "one consumer per partition", "~ ignore older versions") }),
        { see: "All events for one order go to the same partition, so a single worker sees them in sequence. If a stale version slips through on a retry, the worker drops it by comparing versions.",
          tip: "Global order across all messages kills parallelism. Ask which things really need ordering, usually just per user or per order." }],
    ], "Intermediate");
  }

  // ---------------------------------------------------------------- Stream Processing
  {
    const base = {
      nodes: { s: n(0, 3.2, "users", "App clicks"), k: n(3.2, 3.2, "stream", "Kafka topic"), j: n(6.4, 3.2, "worker", "Stream job", "Flink"), o: n(9.6, 3.2, "monitor", "Live dashboard") },
      edges: [e("s", "k"), e("k", "j"), e("j", "o")],
      flows: [f(["s", "k", "j", "o"], "event", 2)],
    };
    BP.L("stream-processing", "Compute answers over endless event streams: windows, time, watermarks and state.", [
      ["context", "Batch vs stream", "Batch jobs process a finished pile of data on a schedule. Stream jobs process events one by one as they arrive, so answers are seconds old, not hours.",
        W(base, { nodes: { b: n(6.4, 5.6, "worker", "Nightly batch", "Spark", { state: "idle" }) }, edges: [...base.edges, e("k", "b", "async")] }),
        [["Batch freshness", "hours", "warn"], ["Stream freshness", "seconds", "good"]],
        { see: "Clicks flow into a Kafka topic and the stream job processes each one immediately, updating the live dashboard. The nightly batch job below reads the same data, but only once a day.",
          tip: "Fraud checks, live dashboards and surge pricing need streams. Monthly reports and model training are fine as batch." }],
      ["concept", "Tumbling windows", "A stream never ends, so you count in windows. Tumbling windows are fixed, back-to-back buckets, such as one per minute.",
        W(base, { nodes: { s: { at: [0, 1] }, k: { at: [3.2, 1] }, j: { at: [6.4, 1], tag: { text: "counting 12:03", tone: "warn" } }, o: { at: [9.6, 1] } },
          viz: [{ type: "seq", box: [0, 3, 13, 5.6], title: "clicks per minute: back-to-back buckets", items: [
            { t: "12:00–12:01", sub: "4,210 · sent", tone: "blue" }, { t: "12:01–12:02", sub: "3,980 · sent", tone: "blue" }, { t: "12:02–12:03", sub: "4,455 · sent", tone: "blue" }, { t: "12:03–12:04", sub: "open, still counting", tone: "amber", hi: true }] }] }),
        { see: "The pipeline moves to the top. Below it, a row of one-minute buckets: three are closed and their counts (4,210, 3,980, 4,455) were sent to the dashboard. The highlighted 12:03 bucket is still open and filling.",
          tip: "Most \"per minute\" or \"per hour\" metrics you see on dashboards are tumbling windows." }],
      ["concept", "Sliding and session windows", "Sliding windows overlap, like the last 5 minutes updated every minute. Session windows group a user's actions until they go quiet for, say, 30 minutes.",
        W(base, { nodes: { s: { at: [0, 1] }, k: { at: [3.2, 1] }, j: { at: [6.4, 1], tag: { text: "3 window types", tone: "plain" } }, o: { at: [9.6, 1] } },
          viz: [{ type: "grid", box: [4.2, 2.5, 11.1, 6.5], title: "minutes 12:00 → 12:09", vals: Array.from({ length: 5 }, () => Array(10).fill("")),
            colors: [
              ["blue", "teal", "blue", "teal", "blue", "teal", "blue", "teal", "blue", "teal"],
              ["orange", "orange", "orange", "orange", "orange", null, null, null, null, null],
              [null, "violet", "violet", "violet", "violet", "violet", null, null, null, null],
              [null, null, "green", "green", "green", "green", "green", null, null, null],
              ["rose", "rose", "rose", "rose", null, null, "amber", "amber", "amber", null]] },
            { type: "text", at: [4, 3.26], text: "tumbling", anchor: "end", size: 14 },
            { type: "text", at: [4, 4.71], text: "sliding", anchor: "end", size: 14 },
            { type: "text", at: [4, 6.16], text: "session", anchor: "end", size: 14 },
            { type: "text", at: [11.4, 6.16], text: "ana · ben", anchor: "start", size: 13 }] }),
        { see: "Each row of the grid is one way to slice the same ten minutes. Tumbling: one-minute buckets, back to back. Sliding: three 5-minute windows, each starting a minute later, so they overlap like stairs. Session: Ana's clicks form one group and Ben's another, split by the quiet gap between them.",
          tip: "Sliding windows suit \"more than 5 failed logins in 10 minutes\"; session windows suit \"how long did people stay?\"" }],
      ["problem", "Events arrive late", "Ana taps at 12:00:50 in a tunnel and her phone sends it at 12:07. Counting by arrival time puts it in the wrong minute.",
        W(base, { nodes: { s: { tag: { text: "happened 12:00", tone: "plain" } }, j: { tag: { text: "arrived 12:07", tone: "bad" } } }, flows: [f(["s", "k", "j", "o"], "event", 2), f(["s", "k", "j"], "slow", 0.4)],
          panel: p("Two clocks", "clock", "event time       12:00:50", "processing time  12:07:02", "~ count by event time") }),
        { see: "Most clicks arrive at once, but Ana's (slow orange dot) shows up seven minutes late. Its event time says it belongs to 12:00, not 12:07.",
          tip: "Always put the event's own timestamp in the event. Processing time is easy but gives wrong answers when anything is delayed." }],
      ["fix", "Watermarks", "A watermark says \"I've probably seen every event up to 12:05.\" A window closes when the watermark passes its end; stragglers after that are handled separately.",
        W(base, { nodes: { j: { tag: { text: "watermark 12:05", tone: "good" } }, l: n(6.4, 5.6, "queue", "Late events", "side output") }, edges: [...base.edges, e("j", "l", "async")],
          flows: [f(["s", "k", "j", "o"], "event", 2), f(["j", "l"], "slow", 0.3)] }),
        [["Allowed lateness", "2 min"]],
        { see: "The stream job tracks a watermark that trails behind the newest events. Windows before 12:05 are final and sent on; very late events go to a side output instead of being lost.",
          tip: "A watermark is a trade-off: wait longer and you're more correct but slower; wait less and results are faster but may miss late data." }],
      ["concept", "State and checkpoints", "Counting, joining and deduping need memory across events. The job keeps state locally and checkpoints it to durable storage so a crash can resume.",
        W(base, { nodes: { st: n(6.4, 0.9, "db", "Local state", "RocksDB"), ck: n(9.6, 0.9, "store", "Checkpoints", "S3 · every 30 s") },
          edges: [...base.edges, e("j", "st"), e("st", "ck", "async")], flows: [f(["s", "k", "j", "o"], "event", 2), f(["j", "st"], "write", 1), f(["st", "ck"], "write", 0.3)] }),
        { see: "The stream job keeps running counts in local state above it, and every 30 seconds a snapshot is copied to S3 along with the Kafka offsets it had reached. After a crash it reloads both and continues.",
          tip: "Saving state and input position together is what gives Flink exactly-once results for its own state." }],
      ["tradeoff", "Choosing a tool", "Kafka Streams is a library inside your service. Flink is a separate cluster for big, complex jobs. Spark runs streams as tiny batches.",
        W(base, { panel: p("Tools", "cog", "Kafka Streams  in your app", "Flink          own cluster,", "               true streaming", "Spark          micro-batches", "~ start simple") }),
        { see: "The stream job in the middle could be any of these. The panel lists where each one runs and how it processes events.",
          tip: "If a simple consumer that updates Redis is enough, use it. Reach for Flink when you need event time, large state or joins between streams." }],
    ], "Advanced");
  }
})();
