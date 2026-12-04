/* Case Studies. */
(() => {
  const { n, e, f, p } = BP.S, W = BP.S.with;
  const TB = (box, cols, rows, title) => ({ type: "table", box, cols, rows, title });
  const row = (label, ...cells) => ({ label, cells }), rowH = (label, ...cells) => ({ label, cells, hi: true });
  const BR = (box, title, items, o = {}) => ({ type: "bars", box, title, items, ...o });
  const c = (t, tone) => ({ t, tone });
  const VL = [0, 2.9, 6.3, 6.4], VR = [6.9, 2.9, 13, 6.4];   // below a top row of nodes

  // ---------------------------------------------------------------- From requirements to design
  {
    const v1 = {
      nodes: { u: n(0, 3, "users", "Users"), a: n(4, 3, "server", "App"), d: n(8, 3, "db", "Database") },
      edges: [e("u", "a"), e("a", "d")], flows: [f(["u", "a", "d"], "req", 1.5, { back: true })],
    };
    const up = W(v1, { nodes: { u: { at: [0, 1] }, a: { at: [4.6, 1] }, d: { at: [9.2, 1] } } });   // same system, moved up to make room below
    BP.L("hld-lld", "A repeatable way to approach any design.", [
      ["context", "Ask first", "Before drawing anything, pin down who uses it, what it must do, and how fast and reliable it must be.",
        W(v1, { nodes: { a: { label: "???", tag: { text: "what are we building?", tone: "warn" } }, d: null }, edges: [e("u", "a")], panel: p("Questions", "list", "who and how many?", "what must it do?", "how fast, how reliable?", "# what's out of scope?") }),
        { see: "There's only a user and a question mark so far. The panel lists what to settle first: the features (functional requirements) and the speed, scale and reliability targets (non-functional ones).",
          tip: "Interview tip: spend the first 5 minutes here and write the answers down. Interviewers mark you down for designing the wrong thing." }],
      ["concept", "Estimate", "Rough traffic and storage numbers tell you how big to go.",
        W(up, { panel: p("Numbers", "ruler", "5M daily users × 10 actions", "÷ 100k s a day ≈ 500 req/s", "~ peak ×4 ≈ 2,000 req/s", "~ 1 KB each → 500 GB a year"),
          viz: [BR(VL, "requests per second", [{ label: "average", v: 500, note: "500", tone: "blue" }, { label: "peak", v: 2000, note: "2,000", tone: "amber" }]),
            BR(VR, "data stored (GB)", [{ label: "year 1", v: 500, note: "500" }, { label: "year 2", v: 1000, note: "1,000" }, { label: "year 3", v: 1500, note: "1,500" }], { tone: "teal" })] }),
        { see: "The boxes move up and the numbers appear below. Left: 500 requests a second on average, 2,000 at peak, which a handful of servers can handle. Right: about 500 GB a year, so one database is fine for a while.",
          tip: "Handy shortcut: a day has about 100,000 seconds, so daily count ÷ 100k gives the average per second." }],
      ["concept", "Draw the simplest version", "Users, one app, one database. Make sure it works end to end.", v1,
        { see: "Requests (orange) go from users to one App and on to one Database, and replies (teal) come back. Every feature should be traceable through these three boxes before you add more." }],
      ["concept", "Define the API", "List the main calls and what each sends and returns. It forces the design to be concrete.",
        W(up, { nodes: { a: { tag: { text: "2 calls", tone: "plain" } } },
          viz: [TB([0, 2.9, 13, 6.2], ["Sends", "Returns"], [row("POST /posts", "{text}", "201 {id}"), rowH("GET /feed", "?cursor=…", "200 [posts], next")], "API")] }),
        { see: "The arrow from users to the App is now two named calls, listed in the table. Each one hints at what the database must store and which queries must be fast; the lit feed call returns a cursor for the next page.",
          tip: "Use cursors, not page numbers, for long lists. They stay correct while new items are added." }],
      ["problem", "Find the bottleneck", "Push the numbers through. Something breaks first; here, the database.",
        W(v1, { nodes: { d: { util: 0.95, state: "hot" } }, flows: [f(["u", "a", "d"], "slow", 3, { back: true })] }), [["DB load", "95%", "bad"]],
        { see: "Traffic is heavier and slower (amber dots). The database is red-hot at 95% load while the app is fine, so that's the part to fix first." }],
      ["fix", "Fix it, then the next one", "Add a cache and replicas, re-check the numbers, repeat.",
        W(v1, { nodes: { a: { count: 3 }, c: n(8, 0.8, "cache", "Cache"), d: { util: 0.3, count: 2 } }, edges: [e("u", "a"), e("a", "c"), e("a", "d")], flows: [f(["u", "a", "c"], "req", 2.5, { back: true }), f(["u", "a", "d"], "req", 0.5, { back: true })] }), [["DB load", "30%", "good"]],
        { see: "Most reads now hit the Cache, and only a trickle reaches the database, which has a replica beside it. The app runs three copies. Then you look for the next weakest part.",
          tip: "Say the trade-off with each fix: a cache adds speed but can serve stale data." }],
      ["insight", "Then zoom in", "High-level design is the boxes. Low-level design is the APIs, tables and classes inside each one.",
        W(up, { nodes: { a: { label: "PostService", tag: { text: "create()", tone: "plain" } } }, panel: p("Low-level", "code", "index on (user_id, created)", "~ PostService.create()"),
          viz: [TB([0, 2.9, 13, 6.4], ["Type", "Note"], [row("id", "bigint", "primary key"), rowH("user_id", "bigint", c("index part 1", "good")), row("text", "text", "—"), rowH("created", "timestamp", c("index part 2", "good"))], "posts table")] }),
        { see: "Back to one App, now opened up as the PostService class. The table below is the posts table it writes; the two lit columns form the index that keeps 'latest posts by this user' fast.",
          tip: "A 45-minute interview often runs: 5 requirements, 5 estimates, 15 high-level, 15 deep dive, 5 wrap-up." }],
    ], "Intermediate");
  }

  // ---------------------------------------------------------------- URL shortener
  {
    const full = {
      nodes: { u: n(0, 3, "users", "Visitors"), lb: n(2.8, 3, "lb", "Load balancer"), a: n(5.6, 3, "server", "Redirect API", "", { count: 3 }),
        c: n(8.6, 1.2, "cache", "Cache", "hot links"), d: n(8.6, 4.8, "db", "Links DB") },
      edges: [e("u", "lb"), e("lb", "a"), e("a", "c"), e("a", "d")],
      flows: [f(["u", "lb", "a", "c"], "req", 3, { back: true }), f(["u", "lb", "a", "d"], "req", 0.4, { back: true })],
    };
    const top = { nodes: { u: n(0, 1, "users", "Visitors"), a: n(3.4, 1, "server", "Redirect API", "", { count: 3 }), c: n(6.8, 1, "cache", "Cache", "hot links"), d: n(10.2, 1, "db", "Links DB") },
      edges: [e("u", "a"), e("a", "c"), e("a", "d")], flows: [f(["u", "a", "c"], "req", 3, { back: true }), f(["a", "d"], "req", 0.4, { back: true })] };
    BP.L("design-url-shortener", "Turn long links into short ones, at huge read volume.", [
      ["context", "Requirements", "Mostly reads: every link is created once and clicked many times.",
        W(full, { panel: p("Targets", "target", "100M new links a month", "10B redirects a month", "~ redirect in under 50 ms", "# custom names, expiry: maybe") }), [["Reads : writes", "100 : 1"]],
        { see: "Visitors arrive through a load balancer at the Redirect API, which mostly reads from a Cache (lots of orange) and rarely from the database. The whole design follows from that read-heavy shape.",
          tip: "Ask whether links can expire and whether users choose custom names. Both change the data model." }],
      ["concept", "Capacity estimates", "Writes are tiny; reads are the load. Storage stays small for years.",
        { ...top, panel: p("Back of envelope", "ruler", "writes 100M/mo ≈ 40/s", "reads 10B/mo ≈ 4,000/s", "~ peak ×5 ≈ 20,000/s", "6B links × 500 B = 3 TB"),
          viz: [BR(VL, "requests per second", [{ label: "writes", v: 40, note: "40", tone: "violet" }, { label: "reads", v: 4000, note: "4,000", tone: "blue" }, { label: "peak reads", v: 20000, note: "20,000", tone: "amber" }]),
            BR(VR, "storage after 5 years", [{ label: "all links", v: 3, note: "3 TB", tone: "teal" }, { label: "hot 20%", v: 0.6, note: "600 GB", tone: "amber" }])] },
        [["Peak reads/s", "20k"], ["Storage, 5 years", "3 TB", "good"]],
        { see: "Left: 40 writes a second barely shows next to 20,000 redirects a second at peak, which is why the cache and the ×3 API pool exist. Right: all links fit in 3 TB, and the hot 20% in about 600 GB of cache.",
          tip: "If 20% of links get 80% of clicks, caching just that hot 20% answers most reads." }],
      ["concept", "API and data model", "Two calls and one table. The short code is the key for every lookup.",
        { ...top, viz: [TB(VL, ["Returns"], [row("POST /links {url}", "code"), rowH("GET /{code}", "301 redirect")], "API"),
          TB(VR, ["Example"], [rowH("code (key)", "g8Xb"), row("long_url", "https://…"), row("owner", "u81"), row("created", "2026-03-01"), row("expires", "never")], "links table")] },
        { see: "Left: the two calls. Right: one row of the links table, found by its code (lit). A simple key-value store like DynamoDB or Cassandra fits well because every read is \"get by key\".",
          tip: "There are no joins and no complex queries here, which is a good reason to choose a key-value store." }],
      ["concept", "Making the code", "Give each link a number, then write it in base 62 (0–9, a–z, A–Z).",
        { ...top, viz: [{ type: "seq", box: [0, 3.1, 6.3, 5.6], title: "id 3,847,669 in base 62", items: [{ t: "g", sub: "16", tone: "orange" }, { t: "8", sub: "8", tone: "orange" }, { t: "X", sub: "59", tone: "orange" }, { t: "b", sub: "11", tone: "orange" }] },
          TB(VR, ["Codes"], [row("5 characters", "916 million"), row("6 characters", "57 billion"), rowH("7 characters", c("3.5 trillion", "good"))], "62 symbols per character")] },
        { see: "Left: id 3,847,669 written in base 62 is \"g8Xb\"; each chip is one digit, with its value underneath (16·62³ + 8·62² + 59·62 + 11). Right: seven characters give 62⁷, about 3.5 trillion codes, centuries of headroom at 100M a month.",
          tip: "Sequential ids make codes guessable. Shuffle the bits or add a random offset if links should be hard to enumerate." }],
      ["concept", "Unique ids without clashes", "Each server reserves a range of ids, then hands them out from memory.",
        W(full, { nodes: { u: { label: "Creator", kind: "user" }, ids: n(5.6, 5.6, "service", "ID ranges") }, edges: [...full.edges, e("a", "ids", "async")],
          flows: [f(["u", "lb", "a", "d"], "write", 1), f(["a", "ids"], "event", 0.3, { back: true })],
          panel: p("Ranges", "list", "server 1: ids 1M–2M", "server 2: ids 2M–3M", "~ no clashes, no lookups") }),
        { see: "When a server runs low it asks ID ranges for the next block of a million (blue). Each new link (purple) gets the next id, is encoded, and is saved to the Links DB.",
          tip: "The other option is hashing the long URL and checking for collisions. It works, but every create costs an extra read." }],
      ["concept", "Following a link", "Look the code up in the cache, fall back to the database, reply with a redirect.",
        W(full, { panel: p("Redirect", "right", "GET /g8Xb", "~ ← 302 → long URL") }), [["Cache hit", "95%", "good"], ["Redirect", "8 ms", "good"]],
        { see: "Most lookups (thick orange stream) are answered by the Cache in about a millisecond; the thin stream to the database is cache misses. The API replies with a redirect to the long URL.",
          tip: "A 301 is cached by browsers, so repeat clicks never reach you. Use 302 if you need to count every click." }],
      ["concept", "Count clicks without slowing down", "Send click events to a queue; workers update analytics later.",
        W(full, { nodes: { q: n(5.6, 5.6, "queue", "Click events"), an: n(2.8, 5.6, "worker", "Analytics") }, edges: [...full.edges, e("a", "q", "async"), e("q", "an")], flows: [...full.flows, f(["a", "q", "an"], "event", 1.5)] }),
        { see: "Each redirect also drops a small event (blue) into Click events without waiting. Analytics workers count them in batches, so a slow report never delays a redirect.",
          tip: "As the Links DB grows, shard it by short code. Hashing the code spreads both data and traffic evenly." }],
    ], "Intermediate");
  }

  // ---------------------------------------------------------------- News feed
  {
    const base = {
      nodes: { au: n(0, 1.4, "user", "Author"), ps: n(3.2, 1.4, "service", "Post service"), pd: n(6.4, 1.4, "db", "Posts"),
        rd: n(0, 4.8, "users", "Readers"), fs: n(3.2, 4.8, "service", "Feed service"), fc: n(6.4, 4.8, "cache", "Feed cache", "per user") },
      edges: [e("au", "ps"), e("ps", "pd"), e("rd", "fs"), e("fs", "fc")],
      flows: [f(["au", "ps", "pd"], "write", 0.6), f(["rd", "fs", "fc"], "req", 2, { back: true })],
    };
    const fan = W(base, { nodes: { q: n(9.6, 1.4, "queue", "Fan-out"), w: n(9.6, 4.8, "worker", "Workers") },
      edges: [...base.edges, e("pd", "q", "async"), e("q", "w"), e("w", "fc")], flows: [...base.flows, f(["pd", "q", "w", "fc"], "event", 1)] });
    BP.L("design-news-feed", "Show each user the latest posts from people they follow.", [
      ["context", "Two paths", "Writing a post is rare. Reading a feed happens constantly, so make reads cheap.",
        W(base, { panel: p("Targets", "target", "300M daily users", "~ feed loads in under 200 ms", "# new posts can lag a few s") }), [["Reads : writes", "50 : 1"]],
        { see: "The top row is the write path: an author's post (purple) is saved in Posts. The bottom row is the read path: readers ask the Feed service (orange) many times a day.",
          tip: "Interview tip: ask whether the feed is newest-first or ranked. Ranked feeds add a scoring step." }],
      ["concept", "Capacity estimates", "Feed reads dominate. Storing ready-made feeds as post ids keeps the cache affordable.",
        W(base, { nodes: { fc: { count: 6, tag: { text: "1.2 TB", tone: "warn" } } }, panel: p("Back of envelope", "ruler", "reads 300M × 10/day ≈ 35k/s", "posts 300M × 1/day ≈ 3.5k/s", "feed: 500 ids × 8 B = 4 KB", "~ 300M × 4 KB ≈ 1.2 TB"),
          viz: [BR([8.2, 0.8, 13, 6.4], "requests per second", [{ label: "feed reads", v: 35, note: "35k", tone: "orange" }, { label: "new posts", v: 3.5, note: "3.5k", tone: "violet" }])] }),
        [["Feed reads/s", "35k"], ["Feed cache", "1.2 TB", "warn"]],
        { see: "The bars compare 35k feed loads a second against 3.5k new posts. Each ready feed is 500 post ids, about 4 KB, so 300M feeds come to 1.2 TB; the Feed cache becomes a cluster of Redis machines.",
          tip: "Store ids, not whole posts, in each feed. A post is then stored once, however many feeds contain it." }],
      ["concept", "API and data model", "Two calls. Posts and follows live in databases; each feed is a list in the cache.",
        W(base, { viz: [TB([8.2, 0.8, 13, 2.9], ["Sends"], [row("POST /posts", "{text, media}"), row("GET /feed", "?cursor=…")]),
          TB([8.2, 3.2, 13, 6.4], ["Key", "Holds"], [row("posts", "id", "author·text·ts"), row("follows", "follower", "followee"), rowH("feed", "user", "[500 post ids]")])] }),
        { see: "Top table: the two calls. Bottom table: what is stored. Posts are kept by id, follows record who follows whom, and the lit feed row is one id list per reader in the Feed cache. The cursor lets the app ask for the next page.",
          tip: "Use time-sortable ids (like Twitter's Snowflake ids) so sorting by id also sorts by time." }],
      ["concept", "Fan-out on write", "When someone posts, workers add it to each follower's ready-made feed.", fan, [["Feed load", "5 ms", "good"]],
        { see: "A new post now triggers a job (blue) in the Fan-out queue. Workers look up the author's followers and push the post id into each follower's feed list, so reading is a single lookup." }],
      ["problem", "Celebrities", "A post from someone with 50M followers means 50M feed writes.",
        W(fan, { nodes: { au: { label: "Celebrity", tag: { text: "50M followers", tone: "bad" } }, q: { tag: { text: "50M jobs", tone: "bad" } }, w: { state: "hot", util: 1 } }, flows: [...base.flows, f(["pd", "q", "w", "fc"], "event", 4)] }), [["Fan-out", "50M writes", "bad"]],
        { see: "One post floods the Fan-out queue with 50 million jobs and the workers run red-hot. Followers at the back of the queue see the post minutes late." }],
      ["fix", "Hybrid", "Fan out for normal users. For celebrities, fetch their posts at read time and merge.",
        W(fan, { edges: [...fan.edges, e("fs", "pd")], flows: [...fan.flows, f(["rd", "fs", "pd"], "req", 0.6, { back: true })], panel: p("Hybrid feed", "split", "normal authors → pushed", "~ celebrities → pulled and merged") }), [["Fan-out", "bounded", "good"]],
        { see: "A new link runs from the Feed service to Posts. At read time it pulls recent posts from the few celebrities you follow and merges them with your ready-made list.",
          tip: "Twitter described this mix publicly. Skipping fan-out for inactive users also saves a lot of work." }],
      ["concept", "Building the page", "Read ids from the cache, fetch the posts in one batch, rank them, and return a page.",
        W(fan, { nodes: { fc: { tag: { text: "ids only", tone: "plain" } } }, panel: p("Read path", "list", "1 read 500 ids from cache", "2 fetch posts in one batch", "3 rank: recency, likes", "~ 4 return 20 + cursor") }),
        { see: "The Feed service turns a list of ids into a real page. It \"hydrates\" the ids with post text, author names and like counts, mostly from caches, then returns 20 at a time." }],
      ["concept", "Photos and video", "Media lives in object storage and is served from a CDN.",
        W(fan, { nodes: { cdn: n(0, 6.8, "cdn", "CDN") }, edges: [...fan.edges, e("rd", "cdn")], flows: [...fan.flows, f(["rd", "cdn"], "req", 2, { back: true })] }),
        { see: "Readers fetch images and videos straight from a nearby CDN server (bottom left), not through the Feed service. Posts store only a link to the file.",
          tip: "Upload media directly from the phone to storage using a short-lived signed URL, so your servers never handle the bytes." }],
    ], "Advanced");
  }

  // ---------------------------------------------------------------- Chat
  {
    const base = {
      nodes: { a: n(0, 1.4, "phone", "Ana"), b: n(0, 4.8, "phone", "Ben"), ga: n(3, 1.4, "ws", "Gateway 1"), gb: n(3, 4.8, "ws", "Gateway 2"),
        cs: n(6.2, 3, "service", "Chat service"), d: n(9.4, 3, "db", "Messages") },
      edges: [e("a", "ga", { label: "WebSocket" }), e("b", "gb", { label: "WebSocket" }), e("ga", "cs"), e("gb", "cs"), e("cs", "d")],
      flows: [f(["a", "ga", "cs", "d"], "write", 0.8), f(["cs", "gb", "b"], "event", 0.8)],
    };
    BP.L("design-chat", "Real-time messages, delivered in order, even to offline users.", [
      ["context", "Requirements", "One-to-one and group chat, delivered instantly, stored for history.",
        W(base, { flows: [], panel: p("Targets", "target", "50M daily users", "groups up to 500", "~ delivery under 200 ms", "~ never lose a message") }),
        { see: "Ana and Ben each keep a WebSocket open to a gateway. The Chat service in the middle stores messages and decides where each one goes.",
          tip: "Clarify early: are read receipts, media and end-to-end encryption in scope? Each adds a real chunk of design." }],
      ["concept", "Capacity estimates", "About 23,000 messages a second, 400 GB a day, and 10 million open connections.",
        W(base, { flows: [], nodes: { ga: { count: 3 }, gb: { count: 3 } }, panel: p("Back of envelope", "ruler", "50M × 40 msgs = 2B/day", "≈ 23k/s, peak ≈ 70k/s", "2B × 200 B = 400 GB/day", "~ 10M online ÷ 100k = 100 gw") }), [["Messages/s", "23k"], ["Gateways", "about 100"]],
        { see: "The gateways are now stacks: about 100 machines, each holding about 100,000 connections. Storage grows by roughly 400 GB a day, so the message store must scale out.",
          tip: "Open connections, not messages per second, usually decide how many gateway machines you need." }],
      ["concept", "API and data model", "Messages go over the socket. They're stored by conversation, in order, so history is one fast range read.",
        W(base, { flows: [], panel: p("API + table", "code", "send {conv, client_id, text}", "~ ← ack {seq}", "messages(conv_id, seq,", "  sender, text, ts)", "# key: conv_id, sorted by seq") }),
        { see: "The Messages store keeps each conversation's messages together, sorted by sequence number. Loading the last 50 messages is one read from one partition.",
          tip: "Wide-column stores like Cassandra or HBase suit this. Discord and Facebook Messenger have used them for chat history." }],
      ["concept", "Sending a message", "Save it first, then find Ben's gateway in the session map and push it there.",
        W(base, { nodes: { sm: n(9.4, 5.4, "cache", "Session map", "user → gateway") }, edges: [...base.edges, e("cs", "sm")],
          flows: [f(["a", "ga", "cs", "d"], "write", 0.8), f(["cs", "sm"], "req", 0.8, { back: true }), f(["cs", "gb", "b"], "event", 0.8)] }), [["Delivery", "120 ms", "good"]],
        { see: "Ana's message (purple) is stored before anything else, so even if Ben is offline nothing is lost. The Chat service asks the Session map which gateway holds Ben (orange), then pushes it there (blue).",
          tip: "Ana's phone shows one tick when the server has stored it and two when Ben's phone confirms delivery." }],
      ["concept", "No repeats, right order", "The phone tags each message with its own id, so retries are spotted. The server adds a number per chat.",
        W(base, { nodes: { cs: { tag: { text: "seen c-9f2 → re-ack", tone: "good" } } }, flows: [f(["a", "ga", "cs"], "write", 1.2), f(["cs", "gb", "b"], "event", 0.8)],
          panel: p("Ids", "hash", "client id c-9f2 (from phone)", "retry → same c-9f2", "~ duplicate → just ack again", "server seq #1042 in conv 81", "~ gap at #1041 → fetch it") }),
        { see: "Ana's phone resends (extra purple dots) after a dropped connection. The Chat service recognises c-9f2, skips the duplicate and acks again. Ben's app sorts by sequence number and fetches any gaps.",
          tip: "Don't order by phone clocks; they drift. Let the server assign the order within each conversation." }],
      ["concept", "Offline users", "If Ben isn't connected, send a push notification instead. He syncs from his last seen number later.",
        W(base, { nodes: { b: { state: "idle" }, pn: n(6.2, 5.6, "phone", "Push service") }, edges: [...base.edges, e("cs", "pn", "async")], flows: [f(["a", "ga", "cs", "d"], "write", 0.8), f(["cs", "pn"], "event", 0.8)] }),
        { see: "Ben is greyed out with no connection. The message is still saved, and the Chat service asks the Push service (blue) to wake his phone. When he opens the app, it asks for everything after #1041.",
          tip: "Push goes through Apple's APNs and Google's FCM. Delivery isn't guaranteed, so the sync on reconnect is what really counts." }],
      ["problem", "Group chats", "A message to a 500-person group must reach every member's gateway.",
        W(base, { nodes: { b: { kind: "users", label: "Group · 500" }, gb: { count: 3 }, cs: { state: "warn", tag: { text: "1 → 500 pushes", tone: "warn" } } }, flows: [f(["a", "ga", "cs", "d"], "write", 0.8), f(["cs", "gb", "b"], "event", 3)],
          panel: p("Group fan-out", "users", "store the message once", "look up 500 members", "group them by gateway", "~ one push per gateway") }),
        { see: "One message in, hundreds of deliveries out (dense blue). It's stored once; the Chat service finds which gateways hold online members and sends each gateway one batch.",
          tip: "WhatsApp caps groups (1,024 members). Bigger audiences become broadcast channels where members pull instead." }],
      ["concept", "Who's online", "Phones send a heartbeat every 30 s. A fast cache keeps \"last seen\", and friends get updates in batches.",
        W(base, { nodes: { pr: n(6.2, 0.4, "cache", "Presence", "last seen") }, edges: [...base.edges, e("ga", "pr", "async"), e("gb", "pr", "async")], flows: [...base.flows, f(["ga", "pr"], "event", 1), f(["gb", "pr"], "event", 1)] }),
        { see: "Both gateways report heartbeats (blue) to the Presence cache. If a user misses a few beats, they're marked offline. Friends see the change when they open a chat, not instantly to everyone.",
          tip: "Broadcasting every status change to every friend is a huge fan-out. Most apps only push presence for the chat you have open." }],
    ], "Advanced");
  }
})();
