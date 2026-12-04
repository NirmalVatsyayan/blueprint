/* Interview questions: Building Blocks · Popular Apps · Marketplaces & Money. */
(() => {
  const { n, e, f, p } = BP.S, W = BP.S.with;
  const R = (...lines) => p("Requirements", "target", ...lines);
  const EST = (...lines) => p("Estimates", "chart", ...lines);
  const API = (...lines) => p("API", "code", ...lines);
  const DM = (...lines) => p("Data model", "database", ...lines);
  // a compact copy of the system on the left (cols 0–5) and a visual on the right.
  // pos: id → [col,row] (move a base node) or an object (merge onto / create a node)
  const side = (base, pos, viz, x = {}) => {
    const nodes = {};
    for (const id in pos) nodes[id] = Array.isArray(pos[id]) ? { ...base.nodes[id], at: pos[id] } : { ...(base.nodes[id] || {}), ...pos[id] };
    const has = (id) => id in nodes;
    return { nodes, edges: x.edges || base.edges.filter(([a, b]) => has(a) && has(b)), flows: x.flows || base.flows.filter((q) => q.via.every(has)),
      ...(x.zones ? { zones: x.zones } : {}), viz: [].concat(viz).map((v) => ({ box: [7, 0.8, 13, 6.4], ...v })) };
  };
  // zoom in on part of a system: everything else goes idle and a zone wraps the focus (ch.$z: narrower zone, ch.$b: label at the bottom)
  const focus = (base, ids, label, ch = {}, flows) => {
    const nodes = {};
    for (const k in base.nodes) {
      const { tag, util, ...rest } = base.nodes[k];
      nodes[k] = ids.includes(k) ? { ...base.nodes[k], ...(ch[k] || {}) } : { ...rest, state: "idle" };
    }
    const z = ch.$z || ids;
    return { ...base, nodes, zones: [{ around: z, label, bottom: !!ch.$b }], flows: flows || base.flows.filter((q) => q.via.some((id) => ids.includes(id))) };
  };
  const tg = (text, tone = "plain") => ({ tag: { text, tone } });

  // ================================================================ BUILDING BLOCKS
  {
    const b = {
      nodes: { u: n(0, 3.2, "users", "Clients"), g: n(3.5, 3.2, "gateway", "API gateway", "limiter inside"), s: n(7, 3.2, "server", "API servers", "", { count: 3 }), r: n(3.5, 0.8, "cache", "Redis", "counters") },
      edges: [e("u", "g"), e("g", "s"), e("g", "r")], flows: [f(["u", "g", "s"], "req", 1.2, { back: true }), f(["g", "r"], "req", 1.2, { back: true })],
    };
    BP.L("design-rate-limiter", "Cap each client's requests across a fleet of servers.", [
      ["context", "Requirements", "Limit per user or API key, the same limit on every server, adding under a millisecond.", W(b, { panel: R("100 req/min per key", "1M req/s total", "~ < 1 ms added", "~ clear errors for clients") }),
        { see: "Clients (left) call the API gateway, which checks a counter in Redis (top) before passing the request to the API servers. Orange dots are requests; teal dots are the answers coming back.", tip: "Ask first: limit by user, API key or IP? Per endpoint? Hard or soft limit? Interviewers want you to pin these down before drawing boxes." }],
      ["context", "Back-of-envelope", "10M keys need only 1 GB of counters, but 1M checks a second is too many for one Redis.",
        W(b, { nodes: { r: { count: 3, tag: { text: "≈ 10 shards", tone: "plain" } } } }), [["Counter memory", "≈ 1 GB"], ["Checks", "1M / s", "warn"]],
        { see: "Redis is now drawn as a stack of shards. Memory is small, so the limit is operations per second: one Redis node handles roughly 100k simple commands a second, so we split keys over about 10 nodes.", tip: "Say the numbers out loud: keys × bytes for memory, requests ÷ per-node capacity for nodes. It shows you size things before choosing them." }],
      ["concept", "Where it runs", "In the gateway, before the request reaches any app server.", b,
        { see: "Every request passes through the gateway first. Rejected requests stop there (orange dots that never reach the servers), so abusive traffic costs the app servers nothing." }],
      ["concept", "Rules and headers", "Rules live in config; each answer tells the client how much budget is left.",
        side(b, { u: [0, 3.2], g: { at: [3.8, 3.2], ...tg("reads rules") }, r: [3.8, 0.9], s: [3.8, 5.4] }, { type: "table", title: "Stored and returned", cols: ["Example"], rows: [
          { label: "Rule", cells: ["100 / min per key"] }, { label: "Counter key", cells: ["rl:k81:12:04"] },
          { label: "Remaining header", cells: [{ t: "42", tone: "good" }] }, { label: "Over the limit", cells: [{ t: "429, retry in 12 s", tone: "bad" }] }] }),
        { see: "The system shrinks to the left and a table fills the right. It shows a rule per key, a counter whose name includes the current minute, the 'remaining' header, and the 429 reply with a retry time." }],
      ["concept", "Pick an algorithm", "Token bucket allows short bursts; sliding window is the most even.",
        side(b, { u: [0, 3.2], g: { at: [3.8, 3.2], ...tg("token bucket", "good") }, r: [3.8, 0.9], s: [3.8, 5.4] }, { type: "table", title: "Four ways to count", cols: ["Bursts", "Memory / key"], rows: [
          { label: "Token bucket", cells: [{ t: "allowed", tone: "good" }, "2 numbers"], hi: true }, { label: "Leaky bucket", cells: ["smoothed out", "a queue"] },
          { label: "Fixed window", cells: [{ t: "2× at the edge", tone: "bad" }, "1 counter"] }, { label: "Sliding window", cells: [{ t: "even", tone: "good" }, "2 counters"] }] }),
        { see: "The table compares four algorithms and the gateway is tagged with the usual pick, token bucket. A fixed window shows its flaw in red: a client can send 100 at 0:59 and 100 more at 1:00.", tip: "Token bucket is what most cloud APIs use (AWS, Stripe). Be ready to explain the fixed-window edge spike: 100 at 0:59 plus 100 at 1:00." }],
      ["problem", "Many servers, one limit", "Each gateway counting alone lets a client get N × the limit.",
        W(b, { nodes: { r: null, g: { count: 3, tag: { text: "3 × 100", tone: "bad" } } }, edges: [e("u", "g"), e("g", "s")] }),
        { see: "Redis has been removed and there are three gateways, each keeping its own count. A client spread over all three gets 100 at each, 300 in total." }],
      ["fix", "Shared, atomic counters", "Keep counters in Redis and update them with one atomic script per request.",
        W(b, { panel: p("Per request", "code", "INCR key:minute", "EXPIRE 60", "~ > 100 → 429") }),
        { see: "Redis is back and every gateway sends its check to it (orange dots up to Redis). Running INCR and EXPIRE inside one Lua script means two gateways can't both read 99 and both allow.", tip: "To save the network hop, gateways can take small local batches of tokens and sync them every few hundred milliseconds, trading a little accuracy for speed." }],
      ["tradeoff", "If Redis is down", "Fail open (allow) to keep the product up, or fail closed to protect the backend.",
        W(b, { nodes: { r: { state: "down" } }, edges: [e("u", "g"), e("g", "s"), e("g", "r", "cut")], panel: p("Reply", "alert", "429 Too Many Requests", "~ Retry-After: 12") }),
        { see: "The link to Redis is cut and Redis is down. Requests still flow to the servers because the gateway chose to fail open; the panel shows the reply clients get when they are over the limit.", tip: "Most products fail open for rate limits but fail closed for login attempts. Saying which and why is what interviewers listen for." }],
    ], "Intermediate");
  }
  {
    const ring = {
      nodes: { c: n(0, 3.2, "app", "Client"), co: n(3.5, 3.2, "service", "Coordinator"), a: n(7, 1, "server", "Node A"), b2: n(7, 3.2, "server", "Node B"), d: n(7, 5.4, "server", "Node C") },
      edges: [e("c", "co"), e("co", "a"), e("co", "b2"), e("co", "d")],
      flows: [f(["c", "co"], "write", 0.8, { back: true }), f(["co", "a"], "write", 0.6), f(["co", "b2"], "write", 0.6), f(["co", "d"], "write", 0.6)],
    };
    BP.L("design-kv-store", "A Dynamo-style store: always writable, spread over many nodes.", [
      ["context", "Requirements", "get(key) and put(key, value), always available, scales by adding nodes.", W(ring, { panel: R("100 TB of data", "500k ops/s", "~ writes never rejected", "~ p99 < 10 ms") }),
        { see: "A client sends a write (purple dots) to a coordinator, which copies it to three storage nodes. The rest of the lesson explains how keys are placed, copied and kept in agreement.", tip: "Ask whether the interviewer wants availability (Dynamo, Cassandra) or strong consistency (etcd, Spanner). The whole design changes with that answer." }],
      ["context", "Back-of-envelope", "100 TB kept 3 times is 300 TB. At 2 TB per node that's about 150 nodes, each doing only a few thousand ops a second.",
        side(ring, { c: [0.3, 1], co: [0.3, 3.6], st: n(4, 3.6, "server", "Storage nodes", "≈ 150 needed", { count: 150, ...tg("2 TB per node") }) },
          { type: "bars", title: "Storage decides the node count", unit: " TB", items: [{ label: "Raw data", v: 100 }, { label: "× 3 copies", v: 300, tone: "amber" }, { label: "Per node", v: 2, tone: "teal", note: "2 TB" }], hi: 1 },
          { edges: [e("c", "co"), e("co", "st")], flows: [f(["c", "co", "st"], "write", 0.8)] }), [["Nodes", "≈ 150"], ["Ops per node", "≈ 3.3k / s", "good"]],
        { see: "The bars show 100 TB of data becoming 300 TB once copied 3 times; at 2 TB per node that is about 150 nodes, drawn as the storage cluster. 500k ops a second spread over 150 nodes is only about 3.3k each.", tip: "When storage drives node count, say so; it tells the interviewer the hard part is data placement, not CPU." }],
      ["concept", "API", "Reads may return more than one version, with a context that the next write sends back.",
        side(ring, { c: [0.3, 1], co: [0.3, 3.6], st: n(4, 3.6, "server", "Storage nodes", "2 TB each", { count: 6 }) }, { type: "table", title: "Two calls", cols: ["Returns"], rows: [
          { label: "get(key)", cells: ["[values], ctx"] }, { label: "put(key, val, ctx)", cells: ["ok"] },
          { label: "ctx", cells: ["version clock"] }, { label: "2+ values back", cells: [{ t: "a conflict", tone: "warn" }] }] },
          { edges: [e("c", "co"), e("co", "st")], flows: [f(["c", "co", "st"], "req", 0.8, { back: true })] }),
        { see: "The table lists get and put. The context (a version clock) comes back with every read and goes out with the next write, so the store can tell whether a write replaces an old one or happened alongside it." }],
      ["concept", "Partition with a hash ring", "Consistent hashing maps each key to a node; adding a node moves only a slice.",
        side(ring, { c: [0.3, 1], co: [0.3, 3.4], a: [4, 1], b2: { at: [4, 3.2], ...tg("owns user:81", "good") }, d: [4, 5.4] }, { type: "grid", title: "Ring cut into 12 slices · user:81 → B",
          vals: [["A", "A", "A", "A", "B", "B", "B", "B", "C", "C", "C", "C"]], colors: [["blue", "blue", "blue", "blue", "orange", "orange", "orange", "orange", "teal", "teal", "teal", "teal"]], hi: [[0, 5, "rose"]] },
          { flows: [f(["c", "co", "b2"], "req", 0.8, { back: true })] }),
        { see: "The ring is unrolled into 12 slices, coloured by the node that owns them. user:81 hashes into slice 6 (ringed), which belongs to Node B, so only Node B is asked. Adding a node D would take over a few slices and leave the rest alone.", tip: "Mention virtual nodes: each machine takes ~100 spots on the ring so load evens out and a new machine takes a little from everyone." }],
      ["concept", "Replicate and use quorums", "Store each key on 3 nodes. With W + R > N, reads see the latest write.",
        W(ring, { nodes: { a: tg("ack ✓", "good"), b2: tg("ack ✓", "good"), d: { state: "idle", ...tg("still copying") } }, zones: [{ around: ["a", "b2"], label: "W = 2 acks → reply" }] }), [["N / W / R", "3 / 2 / 2"]],
        { see: "The write fans out to all three nodes. Nodes A and B have acknowledged (zone), so the coordinator replies even though Node C is still copying. A read asks 2 nodes, so at least one of them always has the newest value.", tip: "W = 1 gives fast writes but weaker reads. Expect the follow-up: what do you choose for a shopping cart versus a bank balance?" }],
      ["problem", "Conflicting versions", "During a partition, two replicas accept different writes for the same key.",
        W(ring, { nodes: { a: { tag: { text: "v1: blue", tone: "warn" } }, d: { tag: { text: "v1: red", tone: "warn" } } } }),
        { see: "Node A and Node C each hold a different value for the same version. Because we never reject writes, both were accepted while the nodes couldn't talk to each other." }],
      ["fix", "Version and repair", "Vector clocks detect conflicts; read repair and Merkle-tree sync heal replicas; gossip spots failures.",
        W(ring, { panel: p("Healing", "refresh", "vector clocks", "hinted hand-off", "~ Merkle anti-entropy") }),
        { see: "The tags are gone: replicas agree again. Vector clocks show the two writes were concurrent, so the client (or a last-write-wins rule) merges them; background Merkle-tree comparison finds any other differences cheaply.", tip: "Last-write-wins is simple but silently drops one write. Amazon's cart merged both versions instead, which is why deleted items sometimes came back." }],
      ["concept", "On each node: an LSM tree", "Writes go to a log and memory table, flushed to sorted files; Bloom filters skip files on reads.", {
        nodes: { w: n(0, 3, "app", "Write"), l: n(3, 1.2, "file", "Commit log"), m: n(3, 4.8, "cache", "Memtable"), s: n(6.5, 4.8, "file", "SSTables", "", { count: 3 }), bf: n(9.5, 4.8, "index", "Bloom filters") },
        edges: [e("w", "l"), e("w", "m"), e("m", "s"), e("s", "bf")], flows: [f(["w", "l"], "write", 0.8), f(["w", "m", "s"], "write", 0.6)] },
        { see: "Zooming into one node: each write is appended to the commit log (for crash safety) and put in the in-memory memtable. When the memtable fills, it is written out as a sorted SSTable; Bloom filters tell a read which files can't contain the key.", tip: "LSM trees turn random writes into sequential ones, which is why Cassandra, RocksDB and LevelDB use them for write-heavy loads." }],
    ], "Advanced");
  }
  {
    const b = {
      nodes: { p1: n(0, 3.2, "service", "Producers"), k1: n(3.5, 1, "stream", "Partition 0"), k2: n(3.5, 3.2, "stream", "Partition 1"), k3: n(3.5, 5.4, "stream", "Partition 2"), cg: n(7.5, 3.2, "worker", "Consumer group", "", { count: 3 }) },
      edges: [e("p1", "k1"), e("p1", "k2"), e("p1", "k3"), e("k1", "cg"), e("k2", "cg"), e("k3", "cg")],
      flows: [f(["p1", "k1", "cg"], "event", 0.8), f(["p1", "k2", "cg"], "event", 0.8), f(["p1", "k3", "cg"], "event", 0.8)],
    };
    const MQS = { p1: [0.3, 1], k2: [4, 3.2], cg: [0.3, 5.4] };
    BP.L("design-message-queue", "A Kafka-style log: durable, ordered, and replayable.", [
      ["context", "Requirements", "Millions of messages a second, kept for days, consumers can replay.", W(b, { panel: R("2M msgs/s", "7-day retention", "~ order per key", "~ no message loss") }),
        { see: "Producers (left) write messages, shown as blue dots, into three partitions. A group of consumers (right) reads them. Messages stay in the partitions after being read, which is what makes replay possible.", tip: "Clarify early: is this a work queue (each message handled once, then gone) or a log (kept and replayable)? Kafka is a log; SQS is a queue." }],
      ["context", "Back-of-envelope", "2M messages a second at 1 KB is 2 GB/s. Kept 7 days and copied 3 times, that's about 3.6 PB of disk.",
        side(b, { p1: [0.3, 3.2], br: n(4, 3.2, "server", "Brokers", "≈ 60 needed", { count: 60, ...tg("60 TB each", "warn") }) },
          { type: "bars", title: "Disk needed", unit: " PB", items: [{ label: "1 day", v: 0.17 }, { label: "7 days", v: 1.2 }, { label: "× 3 replicas", v: 3.6, tone: "amber" }], hi: 2 },
          { edges: [e("p1", "br")], flows: [f(["p1", "br"], "write", 1.2)] }), [["Write rate", "2 GB/s"], ["Disk", "3.6 PB", "warn"]],
        { see: "The bars grow from one day of messages (0.17 PB) to a week (1.2 PB) to three copies (3.6 PB). The partitions are drawn as the brokers that hold them: at about 60 TB of disk each, that is roughly 60 machines.", tip: "Interviewers like hearing that throughput sets the partition count and retention sets the disk count. They are separate dials." }],
      ["concept", "Topics split into partitions", "Messages with the same key go to the same partition, so their order holds.", b,
        { see: "Each producer message goes down exactly one of the three paths. All messages for order #7 hash to the same partition, so they stay in order relative to each other." }],
      ["concept", "API", "Producers append and get an offset back; consumers poll a batch and commit how far they've read.",
        side(b, MQS, { type: "table", title: "Three calls", cols: ["Returns"], rows: [
          { label: "produce(key, msg)", cells: ["partition, offset"] }, { label: "poll(group)", cells: ["a batch"] }, { label: "commit(group, offset)", cells: [{ t: "saved position", tone: "good" }] }] }),
        { see: "The producer, Partition 1 and the consumer group sit on the left; the table lists the calls. The broker never deletes on read: a consumer just moves its own offset forward, and can move it back to replay.", tip: "Committing the offset after processing gives at-least-once delivery; committing before gives at-most-once. Expect to be asked which you'd pick." }],
      ["concept", "An append-only log on disk", "Sequential writes and reads are fast; consumers just track an offset.",
        side(b, { ...MQS, k2: { at: [4, 3.2], ...tg("append only") } }, { type: "seq", title: "Partition 1 · consumer at 812", chain: true, pulse: true, items: [
          { t: "810", sub: "#5 paid" }, { t: "811", sub: "#7 placed" }, { t: "812", sub: "#7 paid", hi: true, tone: "blue" }, { t: "813", sub: "#7 shipped" }, { t: "814", sub: "new →", tone: "violet" }] }),
        { see: "Partition 1 is drawn as a row of numbered messages (offsets). New ones only go on the right end; the ringed chip at 812 is where the consumer has read up to. That one number is all it takes to track a reader.", tip: "Kafka relies on the OS page cache and zero-copy sends, which is why a single broker can push hundreds of MB/s." }],
      ["concept", "Replicate each partition", "One leader takes writes; followers copy it. Acknowledge once the in-sync replicas have it.",
        W(b, { nodes: { r: n(0, 0.6, "replica", "Followers", "in-sync") }, edges: [...b.edges, e("k1", "r", "async")] }),
        { see: "A Followers node appears, copying Partition 0 over a dashed link. With acks=all the producer only hears success once the in-sync followers have the message too, so losing one machine loses nothing." }],
      ["concept", "Consumer groups", "Partitions are shared out among a group's consumers; add consumers to read faster.", b, [["Max parallelism", "= partitions"]],
        { see: "The stacked worker is three consumers in one group. Each partition goes to exactly one of them, so with 3 partitions a 4th consumer would sit idle.", tip: "A classic mistake is creating too few partitions; you can add them later, but that breaks the key-to-partition mapping and therefore ordering." }],
      ["tradeoff", "Delivery guarantees", "At-least-once is the default; make consumers idempotent. Exactly-once needs transactions.",
        side(b, { ...MQS, cg: { at: [0.3, 5.4], states: ["ok", "down", "ok"], ...tg("crashed before commit", "bad") } }, { type: "table", title: "Delivery guarantees", cols: ["Loss", "Repeats", "Cost"], rows: [
          { label: "At-most-once", cells: [{ t: "may lose", tone: "bad" }, "never", "low"] }, { label: "At-least-once", cells: ["never", { t: "may repeat", tone: "warn" }, "low"], hi: true },
          { label: "Exactly-once", cells: ["never", "never", { t: "high", tone: "bad" }] }] }),
        { see: "One consumer in the group has crashed after processing a message but before committing it, so its replacement will read that message again. The table shows why at-least-once (highlighted) is the default: nothing is lost, and repeats are made harmless.", tip: "Idempotent consumers (for example, an upsert keyed by message ID) are the practical answer interviewers want, rather than promising exactly-once everywhere." }],
    ], "Advanced");
  }
  {
    const b = {
      nodes: { s: n(0, 3.2, "doc", "Seed URLs"), fr: n(3, 3.2, "queue", "URL frontier"), fe: n(6, 3.2, "worker", "Fetchers", "", { count: 3 }), pa: n(9, 3.2, "worker", "Parser"), st: n(9, 0.8, "store", "Page store"), dd: n(6, 5.6, "index", "Seen URLs", "Bloom filter") },
      edges: [e("s", "fr"), e("fr", "fe"), e("fe", "pa"), e("pa", "st"), e("pa", "dd"), e("dd", "fr")],
      flows: [f(["s", "fr", "fe", "pa"], "req", 1), f(["pa", "st"], "write", 0.8), f(["pa", "dd", "fr"], "event", 0.8)],
    };
    const WCS = { fr: [0.3, 1], fe: [4, 1], dd: [0.3, 3.6], pa: [4, 3.6], st: [4, 5.8] };
    BP.L("design-web-crawler", "Fetch billions of pages politely and without repeats.", [
      ["context", "Requirements", "Crawl the web for a search index, revisiting popular pages often.", W(b, { panel: R("1B pages / month", "≈ 400 pages/s", "~ obey robots.txt", "~ skip duplicates") }),
        { see: "Start at the seed URLs (left). They go into the frontier, fetchers download them, the parser saves pages (purple dots up to the page store) and sends new links back round (blue dots) via the seen-URL check.", tip: "Ask about scope: HTML only or images too? One country or the whole web? How fresh? These set every number that follows." }],
      ["context", "Back-of-envelope", "1 billion pages a month is about 400 a second. At 100 KB each, that's 100 TB of raw pages a month.",
        W(b, { nodes: { st: { tag: { text: "100 TB / month", tone: "warn" } } }, panel: EST("1B ÷ 30 days ≈ 400/s", "peak × 2 ≈ 800/s", "100 KB × 1B = 100 TB", "~ compressed ≈ 25 TB") }),
        { see: "The page store now carries its monthly size. 400 fetches a second is modest; the store is the big cost, so pages are compressed and kept in cheap blob storage.", tip: "Most of a fetch is waiting on the network, so one machine can hold hundreds of connections open at once. A handful of fetcher machines is enough." }],
      ["concept", "The crawl loop", "Take a URL, fetch, store, pull out links, add new ones back to the frontier.", b,
        { see: "Follow the dots in a circle: frontier → fetchers → parser → seen check → frontier. The loop keeps itself fed, since every page brings new links." }],
      ["concept", "Data model", "One row per URL tracks when we fetched it and when to come back; page bodies live in blob storage.",
        side(b, WCS, { type: "table", title: "One row per URL", cols: ["Example"], rows: [
          { label: "url_hash", cells: ["9f2c41…"] }, { label: "host · priority", cells: ["news.in · 0.9"] }, { label: "last_fetch", cells: ["today 09:00"] },
          { label: "next_due", cells: [{ t: "today 10:00", tone: "blue" }] }, { label: "content_hash", cells: ["SimHash, 64 bits"] }, { label: "body", cells: ["→ page store"] }] }),
        { see: "The crawl loop sits compactly on the left and a sample URL row fills the right. next_due (blue) is what the frontier sorts by; content_hash spots copies of a page living at different URLs; the body itself goes to the page store." }],
      ["concept", "Be polite", "One queue per website, with a delay between hits and robots.txt respected.",
        side(b, { ...WCS, fr: { at: [0.3, 1], ...tg("1 queue per host") } }, { type: "table", title: "Inside the frontier", cols: ["Waiting", "Next hit"], rows: [
          { label: "news.in", cells: ["1,200 URLs", "in 1 s"] }, { label: "blog.dev", cells: ["40 URLs", { t: "now", tone: "good" }], hi: true },
          { label: "tinyshop.in", cells: ["3 URLs", { t: "in 5 s", tone: "warn" }] }, { label: "robots.txt", cells: ["obeyed", "per host"] }] },
          { zones: [{ around: ["fr", "fe"], label: "politeness gate" }] }),
        { see: "The frontier and fetchers are wrapped as the politeness gate, and the table opens the frontier: one queue per website, each with its own next allowed hit. Only blog.dev (highlighted) is ready now, so no site is flooded.", tip: "Forgetting politeness is the most common miss here. A crawler that hammers a small site gets blocked, or worse, takes the site down." }],
      ["concept", "Skip what you've seen", "A Bloom filter for URLs; a content fingerprint (SimHash) for near-duplicate pages.",
        focus(b, ["pa", "dd", "fr"], "dedupe check", { $z: ["dd"], $b: true, dd: tg("probably seen → skip", "good") }), [["Duplicate pages on the web", "≈ 30%"]],
        { see: "Back to the full loop, with only the parser, the Seen URLs check and the frontier lit. Every new link is checked first; a Bloom filter answers 'definitely new' or 'probably seen' using about 1 GB for billions of URLs.", tip: "A Bloom filter can wrongly say 'seen' (so we skip a few new pages) but never wrongly says 'new'. Say which way the error goes." }],
      ["problem", "Traps and slow spots", "Endless calendar pages, huge files, slow DNS.",
        W(b, { nodes: { fe: { state: "warn", tag: { text: "spider trap", tone: "bad" } } }, panel: p("Defences", "shield", "max depth and URL length", "~ size and time limits", "~ local DNS cache") }),
        { see: "The fetchers are flagged: one site generates a new 'next month' link forever. The panel lists the guards: cap depth and URL length, stop large or slow downloads, and cache DNS answers locally." }],
      ["tradeoff", "Revisit by change rate", "News front pages change hourly; an old blog post may never change. Recrawl each at its own pace.",
        W(b, { nodes: { fr: { tag: { text: "next_due varies", tone: "plain" } } }, panel: p("Recrawl", "refresh", "news home  every 1 h", "blog post  every 30 d", "~ If-Modified-Since → 304") }),
        { see: "The frontier now orders URLs by next_due. Pages that changed last time come back sooner; pages that didn't drift further out, and a 304 reply means nothing was downloaded at all.", tip: "A good follow-up answer: learn each page's change rate from past fetches, and spend the fixed fetch budget where it buys the most freshness." }],
    ], "Intermediate");
  }
  {
    const b = {
      nodes: { s: n(0, 3.2, "service", "Product services"), ns: n(3.2, 3.2, "service", "Notification service"), pr: n(3.2, 0.8, "db", "Prefs + templates"),
        q1: n(6.6, 1, "queue", "Push"), q2: n(6.6, 3.2, "queue", "Email"), q3: n(6.6, 5.4, "queue", "SMS"), x: n(10, 3.2, "cloud", "APNs · FCM · SES · Twilio") },
      edges: [e("s", "ns"), e("ns", "pr"), e("ns", "q1"), e("ns", "q2"), e("ns", "q3"), e("q1", "x"), e("q2", "x"), e("q3", "x")],
      flows: [f(["s", "ns", "q1", "x"], "event", 0.8), f(["s", "ns", "q2", "x"], "event", 0.6), f(["s", "ns", "q3", "x"], "event", 0.3)],
    };
    BP.L("design-notifications", "Send push, email and SMS reliably, without spamming anyone.", [
      ["context", "Requirements", "Many services trigger messages; users choose channels; nothing lost, nothing doubled.", W(b, { panel: R("10M notifications / day", "push · email · SMS", "~ respect preferences", "~ soft real-time") }),
        { see: "Product services (left) ask the notification service to tell a user something. It looks up preferences, then drops the message on a per-channel queue that feeds outside providers like APNs or Twilio (right).", tip: "Ask which notifications are urgent (a login code) and which can wait (a weekly digest). That one question shapes priorities later." }],
      ["context", "Back-of-envelope", "10M a day averages only 115 a second, but one marketing blast to 5M users can ask for 50k a second.",
        W(b, { nodes: { ns: { util: 0.8, tag: { text: "peak 50k/s", tone: "warn" } } }, panel: EST("10M / day ≈ 115/s avg", "! blast: 5M users at once", "log: 10M × 500 B = 5 GB/d", "~ size for peaks, not avg") }),
        { see: "The notification service shows a high load tag. The average is tiny; the danger is bursts, which is exactly why queues sit between the service and the providers.", tip: "Providers have their own limits (SMS gateways often cap per second), so your peak is partly set by them, not you." }],
      ["concept", "One front door", "Services call one notification service; it checks preferences and fills templates.", b,
        { see: "Every product service uses the same path in. The notification service reads the preferences and templates database (top) so teams don't each re-implement opt-outs or wording." }],
      ["concept", "API", "One call with a user, a template and an idempotency key; preferences live per user and channel.",
        side(b, { s: [0.3, 3.2], ns: [4, 3.2], pr: [4, 0.9] }, { type: "table", title: "POST /notify, then prefs", cols: ["Example"], rows: [
          { label: "user", cells: ["u_81"] }, { label: "template", cells: ["order_shipped"] }, { label: "idempotency_key", cells: [{ t: "order-81-shipped", tone: "blue" }] },
          { label: "prefs: push · email", cells: [{ t: "on · on", tone: "good" }] }, { label: "prefs: SMS", cells: [{ t: "off", tone: "bad" }] }, { label: "quiet hours", cells: ["22:00 – 07:00"] }] }, { flows: [f(["s", "ns", "pr"], "req", 0.8, { back: true })] }),
        { see: "Only the caller, the notification service and the preferences store remain, beside a table of one request and the user's settings. The caller never picks the channel: here SMS is off, so only push and email go out.", tip: "Interviewers often probe the idempotency key here. Have it come from the caller, e.g. 'order-81-shipped', so a retried call is recognised." }],
      ["concept", "A queue per channel", "Slow SMS can't hold up push. Each queue has its own workers and retries.",
        focus(b, ["q1", "q2", "q3", "x"], "one queue per channel", { q1: tg("flowing", "good"), q3: { state: "hot", ...tg("SMS backlog", "warn") } }),
        { see: "The three queues and the providers are lit. The SMS queue is hot with a backlog, yet push (tagged flowing) and email keep moving at their own speed, because each channel has its own queue and workers." }],
      ["problem", "Doubles and floods", "Retries send the same alert twice; a bug sends 40 alerts in a minute.",
        W(b, { nodes: { x: { tag: { text: "sent twice", tone: "bad" } } } }),
        { see: "The providers node is tagged 'sent twice'. A worker sent the message, timed out waiting for the reply, and retried, so the user's phone buzzed twice." }],
      ["fix", "Idempotency and limits", "A notification ID makes sends idempotent; per-user caps and quiet hours stop floods.",
        W(b, { panel: p("Guards", "shield", "dedupe by notification id", "~ max 5 per hour per user", "~ retries with backoff → DLQ") }),
        { see: "The tag is gone. Before sending, a worker records the notification ID; a second attempt with the same ID is skipped. Caps and quiet hours are checked in the same place.", tip: "Push providers deliver at-least-once anyway, so mention that perfect 'exactly once' isn't possible end to end; you minimise doubles." }],
      ["tradeoff", "Priority lanes", "Login codes go in a fast lane; marketing blasts are batched and throttled so they never delay them.",
        W(b, { nodes: { q1: { tag: { text: "high priority", tone: "good" } }, q3: { tag: { text: "batched", tone: "plain" } } } }),
        { see: "The push queue is marked high priority and the SMS queue batched. A 5M-user campaign is split into small chunks by a fan-out job, so a one-time password sent in the middle still arrives in seconds.", tip: "Real systems keep separate queues (or topics) per priority, because a single FIFO queue can't let urgent messages jump ahead." }],
    ]);
  }
  {
    const b = {
      nodes: { u: n(0, 3.2, "browser", "Search box"), c: n(3.5, 3.2, "cdn", "Prefix cache"), s: n(7, 3.2, "service", "Suggest service", "trie in memory"),
        l: n(7, 0.8, "stream", "Query logs"), bj: n(10.5, 0.8, "worker", "Build job", "hourly"), t: n(10.5, 3.2, "store", "Trie snapshots") },
      edges: [e("u", "c"), e("c", "s"), e("l", "bj"), e("bj", "t"), e("t", "s", "async")],
      flows: [f(["u", "c"], "req", 2, { back: true }), f(["c", "s"], "req", 0.6, { back: true }), f(["l", "bj", "t"], "event", 0.4)],
    };
    BP.L("design-typeahead", "Suggest top completions on every keystroke.", [
      ["context", "Requirements", "Top 5 suggestions per prefix, under 100 ms, for every letter typed.", W(b, { panel: R("50k keystrokes/s", "~ < 100 ms", "~ popular first", "~ hourly freshness ok") }),
        { see: "Two paths: along the bottom, the search box asks for suggestions (orange dots) and mostly gets them from a cache. Along the top, query logs feed an hourly build job that produces a new trie (blue dots).", tip: "Separating the read path from the build path early is what interviewers want to see; it makes the rest of the design simple." }],
      ["context", "Back-of-envelope", "50k keystrokes a second drops to about 20k requests after debouncing. The top 10M queries fit in a 5 GB trie.",
        W(b, { nodes: { s: { tag: { text: "≈ 5 GB in RAM", tone: "good" } } }, panel: EST("50k keystrokes/s peak", "debounce → ≈ 20k req/s", "keep top 10M queries", "~ trie ≈ 5 GB, fits RAM") }),
        { see: "The suggest service is tagged with its memory size. Since the whole trie fits on one machine, each server can hold a full copy and we scale by adding copies.", tip: "Only keep queries searched more than a few times. The long tail of one-off typos would blow up the trie and is useless as a suggestion." }],
      ["concept", "API", "One GET per prefix, cacheable by URL, returning a short ranked list.",
        side(b, { u: [0.3, 3.2], c: [4, 3.2], s: [4, 0.9] }, { type: "table", title: "One cacheable call", cols: ["Example"], rows: [
          { label: "Request", cells: ["GET /suggest?q=ca"] }, { label: "Reply", cells: ["[camera, car rental, …]"] },
          { label: "Cache-Control", cells: [{ t: "max-age 1 h", tone: "good" }] }, { label: "Client debounce", cells: ["100 ms"] }] }),
        { see: "The read path sits on the left and the table shows one call and its reply. Because the URL fully describes the answer, the browser and the prefix cache can keep it for an hour." }],
      ["concept", "Trie with top-k at each node", "Store the best 5 completions on every prefix node, so a lookup is one walk.",
        side(b, { u: [0.3, 3.2], c: [4, 3.2], s: { at: [4, 0.9], ...tg("trie in RAM", "good") } }, { type: "bars", title: "Top 5 stored at node \"ca\" (k searches / day)", items: [
          { label: "camera", v: 9.1 }, { label: "car rental", v: 7.4 }, { label: "cat food", v: 6 }, { label: "cake", v: 5.2 }, { label: "cartoon", v: 4.8 }], hi: 0, tone: "violet" }),
        { see: "The bars open the trie node for 'ca': its five best completions and how often each is searched are stored right on that node. The server walks two letters down and returns them, without searching the subtree below.", tip: "Storing top-k at every node costs memory but turns each lookup into O(prefix length). Say that trade out loud." }],
      ["concept", "Build offline", "Count queries from logs, rebuild the trie hourly, and swap it in.",
        focus(b, ["l", "bj", "t", "s"], "hourly build path", { bj: tg("counts last hour", "plain") }),
        { see: "Back to the full system, with the read path dimmed. Only the top row is lit: logs → build job → snapshot store → suggest service. Servers load the new snapshot in the background and switch over in one step, so users never see a half-built trie." }],
      ["concept", "Cache everywhere", "Short prefixes repeat endlessly — cache in the browser and CDN; debounce keystrokes.",
        focus(b, ["u", "c"], "answered at the edge", { c: tg("85% hits", "good") }, [f(["u", "c"], "req", 2.4, { back: true }), f(["c", "s"], "req", 0.3, { back: true })]), [["Cache hit", "85%", "good"]],
        { see: "Now the browser and prefix cache are lit and the build path is idle. Most orange dots bounce straight back from the cache; only a trickle reaches the suggest service. Prefixes like 'a' or 'how' are asked millions of times with the same answer.", tip: "Debounce on the client: wait ~100 ms after the last key before asking. Fast typists skip several prefixes entirely." }],
      ["tradeoff", "Shard by prefix", "If the trie outgrows one machine, split it by first letters, sized by traffic rather than alphabet.",
        W(b, { nodes: { s: { count: 3, tag: { text: "a–h · i–r · s–z", tone: "plain" } } } }),
        { see: "The suggest service is now three shards, each owning a range of first letters. Ranges are uneven on purpose, since far more queries start with 's' than with 'x'.", tip: "A follow-up to expect: per-language or per-country tries. They are often split that way first, before by letter." }],
      ["tradeoff", "Trends and safety", "A fast stream layer boosts breaking queries; a filter removes offensive ones.",
        W(b, { nodes: { l: { tag: { text: "trending", tone: "plain" } } } }),
        { see: "The query logs are marked trending. A small real-time layer counts the last few minutes and blends sudden risers (like a breaking news name) into the hourly results; a blocklist removes harmful completions before they are stored." }],
    ], "Intermediate");
  }
  {
    const b = {
      nodes: { u: n(0, 3.2, "app", "Clients", "submit jobs"), d: n(3.5, 3.2, "db", "Jobs", "by next_run"), sc: n(7, 1, "scheduler", "Schedulers", "", { count: 2 }), q: n(7, 3.2, "queue", "Due jobs"), w: n(10.5, 3.2, "worker", "Workers", "", { count: 3 }) },
      edges: [e("u", "d"), e("sc", "d"), e("sc", "q"), e("q", "w"), e("w", "d", "async")],
      flows: [f(["u", "d"], "write", 0.6), f(["sc", "q", "w"], "event", 1), f(["w", "d"], "write", 0.6)],
    };
    BP.L("design-job-scheduler", "Run millions of cron and one-off jobs on time, at least once.", [
      ["context", "Requirements", "Schedule jobs for later or on repeat; run each on time even if machines die.", W(b, { panel: R("10M jobs / day", "~ start within 1 s", "~ at-least-once", "~ retries + history") }),
        { see: "Clients write jobs into the jobs database (purple dots). Schedulers (top) look for jobs that are due and push them onto a queue (blue dots); workers run them and record the result back in the database.", tip: "Ask whether a job running twice is acceptable. If not, the jobs themselves must be idempotent, because at-least-once is the realistic promise." }],
      ["context", "Back-of-envelope", "10M a day is only about 120 a second on average, but a million jobs are set for midnight.",
        W(b, { nodes: { d: { tag: { text: "10 GB / day", tone: "plain" } } }, panel: EST("10M / day ≈ 120/s avg", "! 1M due at 00:00", "row ≈ 1 KB → 10 GB/day", "~ keep 30 days of history") }),
        { see: "The jobs database shows its daily growth. The average is easy; the hard number is a million jobs all due in the same second, which a single poller can't hand out fast enough.", tip: "Round times (midnight, top of the hour) are where schedulers break. Calling this out early earns credit." }],
      ["concept", "Data model and API", "A job row stores its schedule and the next time it should run, indexed by that time.",
        side(b, { u: [0.3, 3.2], d: [4, 3.2], sc: [4, 0.9] }, { type: "table", title: "One job row", cols: ["Example"], rows: [
          { label: "id · owner", cells: ["job_81 · billing"] }, { label: "schedule", cells: ["0 0 * * *  (daily)"] }, { label: "next_run", cells: [{ t: "00:00:00", tone: "blue" }] },
          { label: "status · attempts", cells: ["scheduled · 0"] }, { label: "index", cells: [{ t: "(shard, next_run)", tone: "good" }] }] }),
        { see: "The clients, the jobs database and the schedulers sit on the left; the table shows one job row. The index on next_run (green) lets a scheduler ask 'what is due now?' cheaply. The API is just create, cancel and list runs." }],
      ["concept", "Store, find due, enqueue", "Schedulers poll for jobs due now and push them onto a queue for workers.", b,
        { see: "The schedulers read due rows from the database and move them onto the Due jobs queue. Workers never touch the schedule; they just take work from the queue." }],
      ["problem", "Two schedulers grab one job", "Both see it due and both enqueue it.",
        W(b, { nodes: { q: { tag: { text: "job 81 × 2", tone: "bad" } } } }),
        { see: "The queue holds job 81 twice. Two scheduler copies (the stacked node) ran the same query at the same moment and both pushed it." }],
      ["fix", "Partition and lease", "Each scheduler owns a shard of jobs; a worker takes a lease and heartbeats while it runs.",
        W(b, { panel: p("Lease", "lock", "job 81 → worker 2", "expires in 30 s", "~ heartbeat renews") }),
        { see: "The duplicate is gone. Each scheduler only reads its own shard, and a worker marks the job as leased with an expiry; if the worker dies, the lease runs out and another worker picks it up.", tip: "Use a conditional update to claim: UPDATE … SET owner = me WHERE id = 81 AND owner IS NULL. Only one claim can succeed." }],
      ["concept", "Retries and dead letters", "Retry with backoff; after N failures park the job in a dead-letter queue and alert.",
        W(b, { nodes: { dl: n(10.5, 5.6, "queue", "Dead letters") }, edges: [...b.edges, e("w", "dl", "async")] }),
        { see: "A Dead letters queue appears below the workers. A job that keeps failing (say 5 times, with waits of 1 s, 2 s, 4 s…) is moved there instead of retrying forever, and someone is alerted." }],
      ["tradeoff", "Exact vs smooth", "Jobs that allow it get a few seconds of jitter, spreading the midnight spike; others are pre-loaded before it.",
        W(b, { nodes: { w: { count: 3, util: 0.9, tag: { text: "scaled up 23:55", tone: "good" } } } }),
        { see: "The workers are tagged as scaled up ahead of time. Schedulers also load jobs due in the next minute into a timer queue early, so at 00:00 they only need to release them, not search for them.", tip: "Ask each job type how exact it must be. A report can run at 00:00:37; a billing cutoff can't." }],
    ], "Intermediate");
  }
  {
    const b = {
      nodes: { h: n(0, 3.2, "server", "Hosts", "agents", { count: 3 }), k: n(3.2, 3.2, "stream", "Ingest stream"), ts: n(6.4, 3.2, "db", "Time-series DB"), d: n(9.6, 1, "monitor", "Dashboards"), a: n(9.6, 5.4, "worker", "Alert rules") },
      edges: [e("h", "k"), e("k", "ts"), e("ts", "d"), e("ts", "a")], flows: [f(["h", "k", "ts"], "write", 1.5), f(["ts", "d"], "req", 0.6, { back: true }), f(["ts", "a"], "event", 0.6)],
    };
    BP.L("design-metrics", "Collect, store and alert on millions of time series.", [
      ["context", "Requirements", "CPU, latency, errors from every host every 10 s; dashboards and alerts.", W(b, { panel: R("10M active series", "1M points/s", "~ 1 year history", "~ alert within 1 min") }),
        { see: "Agents on the hosts (left) send numbers (purple dots) through an ingest stream into a time-series database. Dashboards query it (orange and teal), and alert rules check it on a schedule (blue).", tip: "Clarify push versus pull up front. Prometheus pulls (scrapes) from hosts; Datadog-style agents push. Both work; know why you chose one." }],
      ["context", "Back-of-envelope", "1M points a second at 16 bytes is 1.4 TB a day raw, but time-series compression cuts that to about 120 GB.",
        W(b, { nodes: { ts: { tag: { text: "≈ 120 GB / day", tone: "good" } } }, panel: EST("1M points/s × 16 B", "≈ 1.4 TB / day raw", "~ ≈ 1.4 B/point compressed", "~ ≈ 120 GB / day") }),
        { see: "The database is tagged with its compressed daily size. Neighbouring points in a series are very similar, so storing only the differences shrinks each point from 16 bytes to under 2.", tip: "Mention Facebook's Gorilla paper: delta-of-delta timestamps and XOR'd values. It's the standard trick and interviewers recognise it." }],
      ["concept", "Ingest through a stream", "Agents push (or a scraper pulls); a stream buffers bursts.", b,
        { see: "The stream in the middle absorbs bursts: when a deploy restarts 1,000 hosts and they all flush at once, the database still receives points at a steady rate." }],
      ["concept", "Data model", "A series is a metric name plus labels; each point is just a time and a value.",
        side(b, { h: [0.3, 1], k: [0.3, 3.8], ts: [4, 3.8] }, { type: "table", title: "One series", cols: ["Example"], rows: [
          { label: "metric", cells: ["http_errors"] }, { label: "label: svc", cells: [{ t: "cart", tone: "blue" }] }, { label: "label: region", cells: [{ t: "eu", tone: "blue" }] },
          { label: "point", cells: ["(12:00:10, 4)"] }, { label: "query", cells: ["rate(…[5m])"] }] }),
        { see: "The ingest path sits on the left and the table opens one series: a metric name, two labels (blue) and a point of time plus value. Every unique combination of labels is its own series, which matters in the next steps." }],
      ["concept", "Time-series storage", "Group points by series and time, compress deltas, and roll old data up to 1-minute or 1-hour averages.",
        side(b, { h: [0.3, 1], k: [0.3, 3.8], ts: { at: [4, 3.8], ...tg("rolls up old data", "good") } }, { type: "table", title: "Retention tiers (one series)", cols: ["Kept for", "Points / day"], rows: [
          { label: "Raw, every 10 s", cells: ["15 days", { t: "8,640", tone: "warn" }] }, { label: "1-minute rollup", cells: ["90 days", "1,440"] },
          { label: "1-hour rollup", cells: ["2 years", { t: "24", tone: "good" }], hi: true }] }),
        { see: "The table lists the retention tiers. Raw points every 10 s make 8,640 a day per series; the 1-hour rollup keeps just 24, which is how two years of history stays affordable.", tip: "Keep min, max and count when rolling up, not only the average, or spikes vanish from old graphs." }],
      ["problem", "Cardinality explosion", "Adding user_id as a label creates millions of new series.",
        W(b, { nodes: { ts: { state: "hot", tag: { text: "40M series", tone: "bad" } } } }),
        { see: "The database is overheating with 40M series. One engineer added user_id as a label, so each user created a new series, multiplying memory and index size." }],
      ["fix", "Cap the labels", "Limit series per metric, reject unbounded labels, and send per-user detail to logs or traces instead.",
        W(b, { nodes: { ts: { state: "ok", tag: { text: "10M series", tone: "good" } } }, panel: p("Guards", "shield", "! no user_id, no request_id", "~ max 10k series / metric", "~ per-user → logs, traces") }),
        { see: "The database is healthy again at 10M series. The ingest layer counts series per metric and drops (or alerts on) new ones beyond the cap.", tip: "This is the most common real-world metrics outage. Bringing it up yourself shows production experience." }],
      ["concept", "Alerting", "Rules evaluate queries on a schedule; alerts are grouped and routed to on-call.", b,
        { see: "Follow the blue dots down to Alert rules. Every 30 seconds each rule runs a query such as 'error rate over 2% for 5 minutes'; firing alerts are grouped so one outage pages a person once, not 500 times." }],
    ], "Intermediate");
  }

  // ================================================================ POPULAR APPS
  {
    const b = {
      nodes: { c: n(0, 3.2, "user", "Creator"), o: n(3.2, 3.2, "store", "Raw uploads"), t: n(6.4, 3.2, "worker", "Transcoders", "", { count: 3 }), v: n(9.6, 3.2, "store", "Encoded videos"),
        cd: n(9.6, 5.6, "cdn", "CDN"), w: n(6.4, 5.6, "users", "Viewers"), m: n(3.2, 0.8, "db", "Metadata") },
      edges: [e("c", "o"), e("o", "t"), e("t", "v"), e("v", "cd"), e("cd", "w"), e("c", "m")],
      flows: [f(["c", "o", "t", "v"], "write", 0.6), f(["v", "cd", "w"], "req", 2)],
    };
    BP.L("design-youtube", "Upload, process and stream video to millions.", [
      ["context", "Requirements", "Upload big files, play smoothly on any network, at huge scale.", W(b, { panel: R("500 hours uploaded / min", "1B views / day", "~ start playing < 2 s", "~ any device") }),
        { see: "Two journeys share this picture. Across the middle, a creator's upload (purple dots) goes to raw storage, through transcoders, to encoded storage. Along the bottom, viewers stream from the CDN (orange dots).", tip: "Interviewers usually want you to pick one journey to go deep on. Ask: upload pipeline or playback?" }],
      ["context", "Back-of-envelope", "About 0.5 TB of raw video arrives every minute. 1B views a day is 12k plays starting each second.",
        W(b, { nodes: { o: { tag: { text: "≈ 720 TB / day", tone: "warn" } } }, panel: EST("500 h/min × 1 GB/h", "≈ 0.5 TB / min raw", "1B views/day ≈ 12k/s", "~ egress is the big cost") }),
        { see: "The raw uploads store is tagged with its daily intake. Storage grows fast, but the larger bill is bandwidth: every view sends megabytes out, which is why the CDN matters so much.", tip: "Quick check: 1 hour of 1080p is roughly 1–2 GB. Having one or two such anchors in memory makes estimates fast." }],
      ["concept", "API", "Ask for an upload URL, send chunks, then players fetch a manifest that lists the segments.",
        side(b, { c: [0.3, 3.2], m: [4, 0.9], o: [4, 3.2] }, { type: "table", title: "Calls and the video row", cols: ["Gives back"], rows: [
          { label: "POST /videos", cells: ["signed upload URL"] }, { label: "PUT chunk 1…n", cells: [{ t: "resumable", tone: "good" }] },
          { label: "GET master.m3u8", cells: ["list of segments"] }, { label: "video.status", cells: [{ t: "processing → ready", tone: "blue" }] }] }, { flows: [f(["c", "o"], "write", 0.8), f(["c", "m"], "write", 0.4)] }),
        { see: "The creator, the metadata store and raw storage sit on the left; the table lists the calls. The status field moves from uploading to processing to ready, so the app can say 'processing' while transcoders work." }],
      ["concept", "Upload straight to storage", "The app gets a signed URL and sends the file directly, in resumable chunks.",
        focus(b, ["c", "o"], "direct upload", { o: tg("chunk 7 of 40", "plain") }, [f(["c", "o"], "write", 1.2)]),
        { see: "Back to the full picture, with only the creator and raw storage lit. Purple chunks go straight into storage; our API servers never touch the gigabytes, and a dropped connection resumes from the last chunk.", tip: "Saying 'pre-signed URL to object storage' (like S3) is the expected answer; routing video bytes through app servers is a common mistake." }],
      ["concept", "Transcode in parallel", "Split into segments; workers encode each into several resolutions and codecs.",
        focus(b, ["o", "t", "v"], "transcode", { t: { count: 6, ...tg("1 h → 360 pieces", "plain") } }, [f(["o", "t", "v"], "event", 1.2)]), [["Renditions", "240p → 4K"]],
        { see: "Now the transcoder pool is lit and has grown to six workers. A one-hour video becomes 360 ten-second pieces, encoded at the same time, then stitched into each quality level in encoded storage.", tip: "A job queue (with retries) between storage and transcoders is the usual follow-up. Mention it if asked how you handle a crashed worker." }],
      ["concept", "Adaptive streaming via CDN", "Players fetch short segments (HLS/DASH) and switch quality as bandwidth changes.",
        focus(b, ["v", "cd", "w"], "playback", { $z: ["cd", "w"], cd: tg("95% from edge", "good"), w: tg("1080p → 480p", "plain") }, [f(["v", "cd", "w"], "req", 2)]), [["Served from CDN", "95%", "good"]],
        { see: "The playback path is lit: encoded storage → CDN → viewers. The player downloads a few seconds at a time; when a segment arrives slowly it drops from 1080p to 480p, so playback rarely stalls." }],
      ["tradeoff", "Hot vs long tail", "Popular videos live at the edge; rarely watched ones come from cheaper origin storage.",
        W(b, { nodes: { cd: { tag: { text: "top 10% videos", tone: "good" } }, v: { tag: { text: "long tail", tone: "plain" } } } }),
        { see: "The CDN holds the small set of popular videos, which serve most views. The long tail stays in origin storage and is pulled through the CDN only when someone actually asks for it.", tip: "Netflix places its own cache boxes inside internet providers' networks (Open Connect) because popular titles are so predictable." }],
      ["concept", "Counting views", "Views go to a stream and are aggregated in batches, not written per click.",
        W(b, { nodes: { s: n(0, 5.6, "stream", "View events") }, edges: [...b.edges, e("w", "s", "async")], flows: [...b.flows, f(["w", "s"], "event", 1)] }),
        { see: "A View events stream appears bottom left, fed by viewers. Instead of 12k database updates a second on one hot row, counts are summed per minute and written once." }],
    ], "Advanced");
  }
  {
    const b = {
      nodes: { c: n(0, 3.2, "browser", "Desktop client"), ap: n(3.5, 3.2, "service", "Sync API"), bl: n(7, 1, "store", "Block store", "4 MB chunks"), md: n(7, 3.2, "db", "Metadata", "files · versions"),
        nt: n(7, 5.4, "ws", "Change notifier"), c2: n(10.5, 5.4, "phone", "Other devices") },
      edges: [e("c", "ap"), e("ap", "bl"), e("ap", "md"), e("md", "nt", "async"), e("nt", "c2")],
      flows: [f(["c", "ap", "bl"], "write", 0.8), f(["ap", "md"], "write", 0.6), f(["md", "nt", "c2"], "event", 0.6)],
    };
    BP.L("design-dropbox", "Keep files in sync across devices.", [
      ["context", "Requirements", "Edit on one device, see it everywhere; handle big files and flaky networks.", W(b, { panel: R("500M users", "files up to 50 GB", "~ sync in seconds", "~ version history") }),
        { see: "The desktop client sends changes to the sync API, which stores file content in the block store (top) and file details in the metadata database (middle). The change notifier then tells the user's other devices (blue dots).", tip: "Keep content and metadata apart from the very first diagram. That split is the core idea interviewers are checking for." }],
      ["context", "Back-of-envelope", "500M users with 2 GB each is about 1 exabyte. 100M daily users making 10 changes is 12k metadata writes a second.",
        W(b, { nodes: { bl: { tag: { text: "≈ 1 EB", tone: "warn" } } }, panel: EST("500M × 2 GB ≈ 1 EB", "dedupe saves ≈ 30%", "100M DAU × 10 changes", "~ ≈ 12k metadata writes/s") }),
        { see: "The block store carries the huge number, but its traffic is simple. The metadata database has far less data and much harder work: thousands of small transactional writes a second.", tip: "Point out that the two stores scale differently: blobs by capacity, metadata by write rate." }],
      ["concept", "Split files into blocks", "Hash each 4 MB block; upload only blocks the server doesn't have.", b, [["Re-upload after small edit", "1 block", "good"]],
        { see: "Purple dots go from client to the block store. The client first sends a list of block hashes, the server replies with the ones it is missing, and only those are uploaded.", tip: "The same hash trick gives deduplication for free: two users uploading the same file store it once." }],
      ["concept", "Metadata is the truth", "A file is a list of block hashes plus a version number; a commit swaps the list atomically.",
        side(b, { c: [0.3, 1], ap: [0.3, 3.6], bl: [4, 1], md: { at: [4, 3.6], ...tg("source of truth", "good") } }, { type: "table", title: "One file row and two calls", cols: ["Example"], rows: [
          { label: "path", cells: ["/docs/plan.pdf"] }, { label: "version", cells: [{ t: "v6 → v7", tone: "blue" }] }, { label: "blocks", cells: ["a1f · 9c2 · e07"] },
          { label: "commit", cells: [{ t: "only if still v6", tone: "good" }] }, { label: "GET /changes", cells: ["?cursor=81"] }] }),
        { see: "The upload path sits on the left with metadata tagged as the source of truth. The table shows a file as a list of block hashes plus a version; the commit only succeeds if the file is still at v6, so nobody sees half a file." }],
      ["concept", "Tell other devices", "Devices hold a long-poll or WebSocket; on change they pull the new metadata and missing blocks.",
        focus(b, ["md", "nt", "c2"], "change feed", { c2: tg("pulls 1 new block", "good") }, [f(["md", "nt", "c2"], "event", 0.8)]),
        { see: "Back to the full system, with the upload side dimmed. The notice runs from metadata through the notifier to the other devices and says only 'something changed'; the phone then asks for changes since its cursor and fetches the one block it lacks." }],
      ["problem", "Edits on two devices", "Both edit offline, then sync.", W(b, { nodes: { md: { tag: { text: "v7 vs v7", tone: "warn" } } } }),
        { see: "The metadata node shows two different version 7s. A laptop and a phone both started from version 6 while offline, and both now want to commit." }],
      ["fix", "Keep both", "The first write wins; the other is saved as a \"conflicted copy\" for the user to merge.", b,
        { see: "The warning is gone. The commit is a compare-and-set on the version number: the second device's commit fails, so it saves its edits as a separate file named as a conflicted copy.", tip: "Interviewers may ask why not merge automatically. For arbitrary binary files there is no safe merge, so keeping both is the honest answer." }],
      ["concept", "Shard metadata", "Shard by user or shared folder, so every commit stays inside one database and one transaction.",
        W(b, { nodes: { md: { count: 3, tag: { text: "by namespace", tone: "plain" } } } }),
        { see: "The metadata database is now three shards. All files in a user's space (or a shared folder) live on the same shard, so a commit never needs a cross-shard transaction.", tip: "Dropbox moved metadata from one big MySQL setup to a sharded system for exactly this reason. Mentioning a real migration adds weight." }],
    ], "Advanced");
  }
  {
    const b = {
      nodes: { a: n(0, 1.4, "user", "Ana"), bn: n(0, 4.8, "user", "Ben"), cs: n(3.8, 3.1, "ws", "Collab server", "one per doc"), ol: n(7.4, 1.4, "stream", "Operation log"), sn: n(7.4, 4.8, "store", "Snapshots") },
      edges: [e("a", "cs"), e("bn", "cs"), e("cs", "ol"), e("ol", "sn", "async")],
      flows: [f(["a", "cs", "bn"], "write", 1), f(["bn", "cs", "a"], "write", 1), f(["cs", "ol"], "write", 1)],
    };
    BP.L("design-google-docs", "Many people editing one document live.", [
      ["context", "Requirements", "See each other's typing instantly; never lose or scramble text.", W(b, { panel: R("up to 100 editors / doc", "~ < 100 ms to others", "~ offline edits", "~ full history") }),
        { see: "Ana and Ben (left) both connect to the same collab server. Their edits (purple dots) pass through it to each other and are appended to an operation log; snapshots are made from the log in the background.", tip: "Ask how many editors per document and whether offline editing matters. Offline support pushes you towards CRDTs." }],
      ["context", "Back-of-envelope", "1M open docs, 2 editors each, about 1 edit a second: 2M small operations a second, roughly 100 servers.",
        W(b, { nodes: { cs: { count: 3, tag: { text: "≈ 100 servers", tone: "plain" } } }, panel: EST("1M docs open at peak", "× 2 editors × 1 op/s", "≈ 2M ops/s × 100 B", "~ 10k docs per server") }),
        { see: "The collab server is now a stack. Each server holds about 10k live documents in memory; operations are tiny, so network and CPU, not storage, set the server count." }],
      ["concept", "Send operations, not files", "Each keystroke is a small operation: insert \"x\" at 42.", b,
        { see: "The dots are small operations, not the document. Sending 'insert x at 42' costs a few bytes, whereas re-sending a 50-page file on every key would be impossible." }],
      ["concept", "API", "Clients send operations tagged with the revision they were based on; the server replies with the new revision.",
        side(b, { a: [0.3, 1], bn: [0.3, 5.4], cs: [4, 3.2] }, { type: "table", title: "One operation over the WebSocket", cols: ["Example"], rows: [
          { label: "doc", cells: ["81"] }, { label: "base_rev", cells: [{ t: "41", tone: "blue" }] }, { label: "op", cells: ["insert(5, \"x\")"] },
          { label: "server reply", cells: [{ t: "ack rev 42", tone: "good" }] }, { label: "open a doc", cells: ["snapshot + ops after"] }] }),
        { see: "Ana, Ben and the collab server sit on the left; the table shows one operation. base_rev (blue) tells the server what the client had seen, which is exactly what it needs to fix up concurrent edits.", tip: "Loading a doc = latest snapshot + the few ops after it. Interviewers like hearing why you don't replay the whole history." }],
      ["problem", "Edits cross in flight", "Ana inserts at 5 while Ben deletes at 3; applied naively, the doc diverges.", W(b, { nodes: { cs: { tag: { text: "positions shift", tone: "warn" } } } }),
        { see: "The collab server warns that positions shifted. Ben's delete at 3 moves every later character left, so Ana's 'insert at 5' now points one place too far." }],
      ["fix", "OT or CRDT", "Operational transforms adjust positions on a central server; CRDTs give every character a stable ID.",
        side(b, { a: [0.3, 1], bn: [0.3, 5.4], cs: { at: [4, 3.2], ...tg("insert at 5 → 4", "good") } }, { type: "table", title: "Two ways to fix crossed edits", cols: ["Ana's op becomes", "Works offline"], rows: [
          { label: "OT", cells: [{ t: "insert at 4", tone: "good" }, { t: "hard", tone: "warn" }] }, { label: "CRDT", cells: ["after char #a7", { t: "yes", tone: "good" }] }] }),
        { see: "The collab server now shows the fix applied: Ana's insert moves from 5 to 4. The table compares the two answers: OT rewrites positions on a central server; a CRDT gives every character an ID, so 'insert after #a7' never needs rewriting.", tip: "Google Docs uses OT; Figma and many newer editors use CRDT-like approaches. Either is fine if you explain the trade-off." }],
      ["concept", "Route a doc to one server", "Sticky routing by doc ID keeps the order in one place; snapshots make loading fast.",
        W(b, { nodes: { cs: { count: 3, states: ["idle", "ok", "idle"], tag: { text: "doc 81 → server 2", tone: "good" } } } }),
        { see: "The collab tier is drawn as three servers, and only the middle one is lit: everyone editing doc 81 is routed to server 2, which gives each operation the next revision number. With one owner per doc, there's a single agreed order." }],
      ["concept", "Presence", "Cursors and selections are sent as lightweight, throw-away messages.",
        W(b, { nodes: { a: tg("cursor @ 120"), bn: tg("cursor @ 37"), ol: { state: "idle", ...tg("not logged") }, sn: { state: "idle" } }, flows: [f(["a", "cs", "bn"], "event", 2), f(["bn", "cs", "a"], "event", 2)] }),
        { see: "Ana and Ben are tagged with their cursor positions, travelling as fast blue dots between them. The log and snapshots are idle: cursors are never written down, and if one is lost the next one a moment later replaces it.", tip: "Throttle cursor updates to about 10 a second per user; with 100 editors that's still 1,000 messages a second per doc." }],
    ], "Advanced");
  }
  {
    const two = { nodes: { a: n(0, 3, "user", "Ana"), b: n(6, 3, "user", "Ben") }, edges: [e("a", "b")], flows: [f(["a", "b"], "event", 1.5, { back: true })] };
    const sig = {
      nodes: { a: n(0, 3, "user", "Ana"), sg: n(4, 0.8, "ws", "Signalling"), b: n(8, 3, "user", "Ben") },
      edges: [e("a", "sg"), e("sg", "b"), e("a", "b", { label: "media" })], flows: [f(["a", "sg", "b"], "event", 0.5), f(["a", "b"], "event", 1.5, { back: true })] };
    BP.L("design-video-calls", "Real-time video for 2 people or 200.", [
      ["context", "Requirements", "Low delay matters more than perfect quality.", W(two, { panel: R("< 150 ms one way", "~ survive packet loss", "~ up to 1,000 per call") }),
        { see: "Ana and Ben send video to each other (blue dots both ways). Everything in this lesson is about keeping that delay low while networks drop packets and calls grow.", tip: "State the key difference from YouTube early: a late video frame is useless, so we drop it rather than wait for a resend." }],
      ["context", "Back-of-envelope", "A 720p stream is about 1.5 Mbps. A million calls of 4 people sends roughly 6 Tbps into media servers.",
        W(two, { nodes: { b: { tag: { text: "1.5 Mbps in", tone: "plain" } } }, panel: EST("720p video ≈ 1.5 Mbps", "audio ≈ 50 kbps", "1M calls × 4 people", "~ ≈ 6 Tbps into SFUs") }),
        { see: "Ben is tagged with what one incoming video costs. Multiply by people and calls and the answer is bandwidth, not CPU, which is why media servers are placed in many regions close to users." }],
      ["concept", "Signalling, then media", "A signalling server swaps connection details; media then flows over UDP (WebRTC).", sig,
        { see: "A Signalling server appears at the top. Ana and Ben exchange a few small messages through it (slow blue dots), then the heavy video goes directly between them along the 'media' link.", tip: "UDP, not TCP: TCP would pause everything to resend one lost packet, which is exactly the stall you can't have in a call." }],
      ["concept", "API", "Signalling is a few WebSocket messages; a room service says which media server hosts the call.",
        side(sig, { a: [0.3, 1], b: [0.3, 5.4], sg: { at: [4, 3.2], ...tg("WebSocket") } }, { type: "table", title: "Signalling messages", cols: ["Carries"], rows: [
          { label: "join(room)", cells: [{ t: "→ SFU address", tone: "blue" }] }, { label: "offer · answer", cells: ["SDP: codecs"] },
          { label: "ice_candidate", cells: ["ip:port to try"] }, { label: "room row", cells: ["id, sfu, members"] }] }),
        { see: "Ana and Ben sit on the left, still joined by the media link, with the signalling server between them. The table lists its few messages: SDP says which codecs each side supports; ICE candidates are addresses each side might be reached at." }],
      ["concept", "Get through firewalls", "STUN finds your public address; if direct fails, a TURN server relays.", {
        nodes: { a: n(0, 3, "user", "Ana"), t: n(4, 3, "server", "TURN relay"), b: n(8, 3, "user", "Ben") },
        edges: [e("a", "t"), e("t", "b")], flows: [f(["a", "t", "b"], "event", 1.2, { back: true })] },
        { see: "Media now passes through a TURN relay between them. This happens when strict office or mobile networks block a direct path; it adds a hop and bandwidth cost but keeps the call working.", tip: "Roughly 10–20% of calls need TURN in practice. Budget relay bandwidth for them." }],
      ["problem", "Mesh doesn't scale", "If everyone sends video to everyone, each person uploads one stream per other person.", {
        nodes: { a: n(1, 1, "user", "A"), b: n(7, 1, "user", "B"), c: n(1, 5.2, "user", "C"), d: n(7, 5.2, "user", "D", "", { tag: { text: "3 uploads", tone: "bad" } }) },
        edges: [e("a", "b"), e("c", "d"), e("a", "c"), e("b", "d"), e("a", "d"), e("b", "c")], flows: [f(["d", "b"], "event", 0.8), f(["d", "c"], "event", 0.8), f(["d", "a"], "event", 0.8)] }, [["10 people", "9 uploads each", "bad"]],
        { see: "Four people, every pair linked. D alone sends three copies of its video. With 10 people that's 9 uploads each, more than a home connection's upload speed." }],
      ["fix", "Selective forwarding unit", "Each person uploads once to an SFU, which forwards the streams others need.", {
        nodes: { s: n(4, 3.1, "server", "SFU"), a: n(0, 1, "user", "A"), b: n(0, 5.2, "user", "B"), c: n(8, 1, "user", "C"), d: n(8, 5.2, "user", "D") },
        edges: [e("a", "s"), e("b", "s"), e("s", "c"), e("s", "d")], flows: [f(["a", "s", "c"], "event", 1), f(["b", "s", "d"], "event", 1)] },
        { see: "An SFU sits in the middle. A and B each send one stream to it; it copies them on to C and D. The SFU forwards packets without decoding them, so one server can handle many calls.", tip: "Contrast with an MCU, which decodes and mixes everyone into one video. It's easier on clients but very costly on servers." }],
      ["concept", "Simulcast", "Senders upload a few qualities; the SFU gives each viewer the one their network can take.", {
        nodes: { a: n(0, 3.1, "user", "Sender", "high · mid · low"), s: n(4, 3.1, "server", "SFU"), b: n(8, 1, "browser", "Fast Wi-Fi", "high"), c: n(8, 5.2, "phone", "Weak 4G", "low") },
        edges: [e("a", "s"), e("s", "b"), e("s", "c")], flows: [f(["a", "s", "b"], "event", 1), f(["a", "s", "c"], "event", 0.5)] },
        { see: "The sender uploads three qualities at once. The SFU forwards high quality to the fast Wi-Fi laptop and low to the weak phone (slower dots), so one bad connection doesn't drag everyone down." }],
    ], "Advanced");
  }
  {
    const b = {
      nodes: { w: n(0, 3.2, "users", "Commenters"), ap: n(3.2, 3.2, "service", "Comment API"), ps: n(6.4, 3.2, "stream", "Pub/sub", "topic per video"),
        g: n(9.6, 3.2, "ws", "WebSocket gateways", "", { count: 3 }), v: n(12.8, 3.2, "users", "Viewers"), d: n(3.2, 0.8, "db", "Comments") },
      edges: [e("w", "ap"), e("ap", "d"), e("ap", "ps"), e("ps", "g"), e("g", "v")],
      flows: [f(["w", "ap", "ps", "g", "v"], "event", 1.2), f(["ap", "d"], "write", 0.6)],
    };
    BP.L("design-live-comments", "Comments on a live stream, shown to millions within a second.", [
      ["context", "Requirements", "A star's live video: thousands of comments a second, millions watching.", W(b, { panel: R("5M concurrent viewers", "10k comments/s", "~ < 1 s to appear", "~ order not critical") }),
        { see: "Read left to right: commenters post to the Comment API, which saves to the database and publishes to the video's topic. WebSocket gateways subscribed to that topic push it to viewers (blue dots).", tip: "Ask whether ordering must be exact. For live comments it usually needn't be, which frees you to use simple, fast pub/sub." }],
      ["context", "Back-of-envelope", "5M viewers at 100k connections per gateway is 50 gateways. Sending every comment to everyone would be 50B messages a second.",
        W(b, { nodes: { g: { tag: { text: "50 gateways", tone: "plain" } } }, panel: EST("5M ÷ 100k = 50 gateways", "10k comments/s in", "! × 5M viewers = 50B/s", "~ so we must sample") }),
        { see: "The gateways are labelled with their count. The panel shows why the naive plan fails: the inbound rate is fine, but multiplying it by every viewer is far beyond any network." }],
      ["concept", "API", "Post with a normal request; receive by subscribing to the video over a WebSocket.",
        W(b, { panel: API("POST /videos/81/comments", "{text}", "WS subscribe(video 81)", "~ ← {user, text, ts}") }),
        { see: "The panel shows the two directions. Writing is a plain request that can be rate limited; reading is a long-lived connection that receives pushes." }],
      ["concept", "Push over WebSockets", "Viewers keep a connection to a gateway; gateways subscribe to the video's topic.",
        focus(b, ["ps", "g", "v"], "subscribed only where watched", { g: tg("subscribed: video 81"), v: tg("1 open socket each", "good") }),
        { see: "The write side is dimmed. Each viewer holds one open connection to a gateway, and a gateway subscribes to video 81's topic only if one of its viewers is watching it, so topics reach only the gateways that need them." }],
      ["concept", "Fan-out in layers", "One message → each gateway once → its thousands of local viewers.",
        focus(b, ["ps", "g"], "1 → 50 → 5M", { g: { count: 6, tag: { text: "50 × 100k viewers", tone: "plain" } } }), [["Gateway connections", "≈ 100k each"]],
        { see: "Pub/sub and the gateway pool are lit, and the pool now shows its many machines. One blue dot leaves pub/sub per gateway, not per viewer; each of the 50 gateways copies it to its own 100k connections.", tip: "This two-level fan-out is the main idea. If you only remember one thing for live comments, remember this." }],
      ["problem", "Too many to read anyway", "10,000 comments a second scroll past unreadably and flood phones.", W(b, { nodes: { v: { tag: { text: "unreadable", tone: "bad" } } } }),
        { see: "The viewers are tagged 'unreadable'. Even if we could deliver everything, a human can read a few comments a second, and phones would drain their battery and data." }],
      ["fix", "Sample and rank", "Send each viewer a sample — friends and top comments first — at a readable rate.", W(b, { panel: p("Per viewer", "filter", "≈ 10 comments / s", "~ friends first") }),
        { see: "The tag is gone. Gateways pick about 10 comments a second per viewer, favouring friends and well-liked comments. The product gets better and the load drops 1,000 times.", tip: "Interviewers love when a product decision removes a scaling problem. Say that explicitly." }],
      ["problem", "Reconnect storms", "A gateway crash drops 100k viewers, who all reconnect in the same second.",
        W(b, { nodes: { g: { state: "hot", tag: { text: "100k reconnects", tone: "bad" } } } }),
        { see: "The gateways are overheating. Viewers from the failed gateway retry together, and the surge can topple the next gateway too. Clients should retry after a random delay, and spare gateway capacity should be kept.", tip: "Random 'jitter' in retry delays is the standard answer to any thundering-herd question." }],
    ], "Intermediate");
  }
  {
    const b = {
      nodes: { g: n(0, 3.2, "app", "Game servers"), s: n(3.5, 3.2, "service", "Score service"), z: n(7, 3.2, "cache", "Sorted set", "Redis ZSET"), d: n(7, 0.8, "db", "Scores DB"), p1: n(10.5, 3.2, "phone", "Players") },
      edges: [e("g", "s"), e("s", "z"), e("s", "d", "async"), e("z", "p1")], flows: [f(["g", "s", "z"], "write", 1), f(["z", "p1"], "req", 1, { back: true })],
    };
    BP.L("design-leaderboard", "Real-time ranks for millions of players.", [
      ["context", "Requirements", "Update scores live; show the top 10 and \"you are #48,213\".", W(b, { panel: R("50M players", "20k score updates/s", "~ my rank in < 50 ms", "~ daily and all-time") }),
        { see: "Game servers report scores (purple dots) to the score service, which updates a sorted set and also saves to a database. Players read ranks from the sorted set (orange dots out, teal back).", tip: "Scores should come from game servers, not the phone. Otherwise cheaters just post a huge score." }],
      ["context", "Back-of-envelope", "50M players take about 4 GB in a sorted set; 20k updates a second is well within one Redis.",
        W(b, { nodes: { z: { tag: { text: "≈ 4 GB", tone: "good" } } }, panel: EST("50M × ≈ 80 B ≈ 4 GB", "20k writes/s + reads", "one Redis ≈ 100k ops/s", "~ fits one node + replica") }),
        { see: "The sorted set is tagged with its memory size. Both memory and load fit on a single Redis node, so we don't need sharding until much later." }],
      ["concept", "API", "Report a score change, read the top N, and read one player's rank with neighbours.",
        W(b, { panel: API("POST /scores {player, delta}", "GET /top?n=10", "GET /rank/ana", "~ → {rank, score, nearby}") }),
        { see: "The panel lists three calls. 'nearby' returns the players just above and below you, which is what most players actually look at." }],
      ["problem", "SQL rank is slow", "COUNT of everyone above you scans millions of rows on each request.", W(b, { nodes: { z: null }, edges: [e("g", "s"), e("s", "d")], flows: [f(["s", "d"], "slow", 1, { back: true })] }),
        { see: "The sorted set is gone and requests go to the database (yellow, slow dots). Finding your rank means counting every player with a higher score, which gets slower as the game grows." }],
      ["fix", "A sorted set", "Redis keeps members sorted by score: add, top-k and rank are all O(log n).",
        W(b, { panel: p("Commands", "code", "ZINCRBY lb 50 ana", "ZREVRANGE lb 0 9", "~ ZREVRANK lb ana") }),
        { see: "The sorted set is back. Inside, Redis uses a skip list, so updating a score or asking for a rank takes about 26 steps for 50M players instead of a full scan.", tip: "Know that ZSET is a skip list plus a hash map. It's a common 'how does it work?' follow-up." }],
      ["concept", "Durable and windowed", "Write scores to a database too; keep one set per day or week and expire old ones.", W(b, { nodes: { z: { label: "lb:2026-12-01", sub: "TTL 7 days" } } }),
        { see: "The sorted set is now named for one day and expires after a week. The database is the source of truth, so if Redis is lost we rebuild the sets from it." }],
      ["concept", "Ties and neighbours", "Equal scores are ordered by who got there first; your neighbours are a range around your rank.",
        W(b, { panel: p("Tie-break", "code", "score × 10¹⁰ + (MAX − ts)", "ZREVRANGE lb r−2 r+2", "~ earlier wins ties") }),
        { see: "The panel packs the time into the score so earlier players rank higher on ties. Neighbours are fetched with a single range read around your rank r.", tip: "Ties are a favourite interviewer twist. Having a concrete encoding ready is impressive." }],
      ["tradeoff", "Beyond one machine", "Shard by score range, or give exact ranks for the top and approximate percentiles for the rest.", W(b, { nodes: { z: { count: 3, tag: { text: "by score range", tone: "plain" } } } }),
        { see: "The sorted set is now three shards by score range. Your rank is your rank within your shard plus the sizes of all higher shards; for most players 'top 12%' is as useful as an exact number." }],
    ], "Intermediate");
  }
  {
    const b = {
      nodes: { u: n(0, 3.2, "browser", "Chat app"), ap: n(3.2, 3.2, "service", "Chat API"), cv: n(3.2, 0.8, "db", "Conversations"), md: n(3.2, 5.6, "model", "Moderation", "", { icon: "shield" }),
        gw: n(6.4, 3.2, "gateway", "LLM gateway"), gp: n(9.6, 3.2, "gpu", "GPU fleet", "", { count: 3 }) },
      edges: [e("u", "ap"), e("ap", "cv"), e("ap", "md"), e("ap", "gw"), e("gw", "gp")],
      flows: [f(["u", "ap", "gw", "gp"], "req", 1), f(["gp", "gw", "ap", "u"], "token", 3), f(["ap", "cv"], "write", 0.6)],
    };
    const CGS = { u: [0.3, 1], ap: [4, 1], cv: [0.3, 4], gp: [4, 4.2] };
    const CGX = { edges: [e("u", "ap"), e("ap", "cv"), e("ap", "gp")], flows: [f(["u", "ap", "gp"], "req", 1), f(["gp", "ap", "u"], "token", 3), f(["ap", "cv"], "write", 0.6)] };
    BP.L("design-chatgpt", "An LLM chat app for millions of users.", [
      ["context", "Requirements", "Stream answers token by token, keep history, stay safe, control GPU cost.", W(b, { panel: R("10M daily users", "~ first token < 1 s", "~ conversation history", "~ fair use per user") }),
        { see: "A message goes from the chat app through the chat API and LLM gateway to the GPU fleet (orange dots). The answer streams back as many small purple tokens, while the conversation is saved on the side.", tip: "Ask what 'scale' means here: users, messages, or tokens. For LLM apps, tokens and GPUs are the real cost." }],
      ["context", "Back-of-envelope", "100M messages a day, 500 tokens per answer: about 1.5M output tokens a second at peak, or roughly 500 GPU servers.",
        W(b, { nodes: { gp: { tag: { text: "≈ 500 servers", tone: "warn" } } }, panel: EST("10M users × 10 msgs/day", "≈ 1.2k msgs/s, peak 3k", "× 500 tokens ≈ 1.5M tok/s", "~ ≈ 3k tok/s per server") }),
        { see: "The GPU fleet is tagged with its rough size. Web traffic of a few thousand requests a second is easy; generating 1.5M tokens a second is the expensive part.", tip: "Always convert requests to tokens for LLM systems. It's the number that drives cost and capacity." }],
      ["concept", "API and data model", "Post a message, get a stream back; store conversations and messages with their token counts.",
        side(b, CGS, { type: "table", title: "The call and two tables", cols: ["Example"], rows: [
          { label: "POST /conv/81/msgs", cells: ["{text}"] }, { label: "reply", cells: [{ t: "text/event-stream", tone: "blue" }] },
          { label: "conv row", cells: ["id, user, title"] }, { label: "msg row", cells: ["role, text, tokens"] }, { label: "tokens (this answer)", cells: [{ t: "512", tone: "good" }] }] }, CGX),
        { see: "The chat app, API, conversation store and GPUs sit on the left; the table shows the call and the two tables behind it. Token counts on each message make usage limits and billing simple to compute." }],
      ["concept", "Stream the answer", "Send tokens as they're made over server-sent events, so the user reads while it writes.",
        side(b, { ...CGS, u: { at: [0.3, 1], ...tg("reading already", "good") } }, { type: "seq", title: "Tokens arrive as they are made", chain: true, pulse: true, items: [
          { t: "Caching", sub: "0.6 s", tone: "violet", hi: true }, { t: "keeps", sub: "0.63 s", tone: "violet" }, { t: "hot", sub: "0.66 s", tone: "violet" }, { t: "data", sub: "0.69 s", tone: "violet" }, { t: "…", sub: "20 s" }] }, CGX),
        { see: "The answer is drawn as a chain of tokens with the time each one arrives. The first word lands at 0.6 s and the rest follow every few hundredths of a second, so a 20-second answer feels fast; purple tokens stream back from the GPUs to the app." }],
      ["concept", "Build the context", "Load recent turns, summarise older ones, add files or search results, stay within the window.",
        side(b, { ...CGS, cv: { at: [0.3, 4], ...tg("feeds history") } }, { type: "bars", title: "Prompt tokens sent each turn", items: [
          { label: "System", v: 500 }, { label: "Old-turn summary", v: 800, tone: "teal" }, { label: "Last 10 msgs", v: 3000, tone: "blue" }, { label: "Files", v: 2000, tone: "amber" }], hi: 2 },
          { ...CGX, flows: [f(["cv", "ap", "gp"], "req", 0.8), f(["gp", "ap", "u"], "token", 3)] }), [["Prompt", "≈ 6.3k tokens"]],
        { see: "The bars show what the API puts in front of the model on every turn, about 6.3k tokens in all; the last 10 messages are the biggest part. The conversation store is tagged because the model remembers nothing between calls, so history is fed in each time.", tip: "A common miss: sending the whole history every turn. Costs grow with each message, so summarise or trim." }],
      ["problem", "GPUs are the bottleneck", "A spike queues requests and the first token takes 20 s.", W(b, { nodes: { gp: { state: "hot", util: 1 } } }), [["First token", "20 s", "bad"]],
        { see: "The GPU fleet is fully used and overheating. New requests wait in line behind long answers, so users stare at a blank reply." }],
      ["fix", "Batch, queue, limit, cache", "Continuous batching on GPUs, per-user rate limits, priority tiers, and prompt caching.", b, [["First token", "0.6 s", "good"]],
        { see: "The fleet is healthy again. Continuous batching lets one GPU work on dozens of conversations at once, joining new ones mid-flight; reused prompt prefixes are cached so they aren't recomputed.", tip: "Name the levers precisely: batching raises throughput, caching cuts repeated work, rate limits and tiers protect the fleet. Vague 'add more GPUs' answers score low." }],
      ["concept", "Safety", "Moderate input and output, and log flagged turns for review.",
        focus(b, ["ap", "md", "cv"], "checked in and out", { md: tg("input + output", "good") }, [f(["u", "ap", "md"], "req", 1, { back: true }), f(["ap", "cv"], "write", 0.4)]),
        { see: "The GPU side is dimmed and the Moderation node below the API is lit: every message going in and every answer coming out is checked there. Flagged turns are saved to the conversation store for human review and to improve the filters." }],
    ], "Advanced");
  }
  {
    const b = {
      nodes: { w: n(0, 1, "stream", "New posts"), ix: n(3.5, 1, "worker", "Indexer"), sh: n(7, 3.2, "index", "Index shards", "", { count: 3 }),
        u: n(0, 5.4, "browser", "Searcher"), q: n(3.5, 5.4, "service", "Query service"), rk: n(10.5, 5.4, "model", "Ranker") },
      edges: [e("w", "ix"), e("ix", "sh"), e("u", "q"), e("q", "sh"), e("q", "rk")],
      flows: [f(["w", "ix", "sh"], "write", 1), f(["u", "q", "sh"], "req", 1, { back: true }), f(["q", "rk"], "req", 0.6, { back: true })],
    };
    BP.L("design-search", "Full-text search over billions of posts, fresh within seconds.", [
      ["context", "Requirements", "Search all posts by words, newest relevant first, including ones posted seconds ago.", W(b, { panel: R("500M new posts / day", "50k searches/s", "~ < 200 ms", "~ fresh in 10 s") }),
        { see: "Top row: new posts flow into an indexer that writes to the index shards (purple dots). Bottom row: a search goes to the query service, which asks the shards and a ranker (orange dots, teal answers).", tip: "Write path and read path again. Drawing them on separate rows makes your explanation much easier to follow." }],
      ["context", "Back-of-envelope", "500M posts a day of 20 words is 10B index entries daily; a year is about 30 TB of index, or 300 shards.",
        W(b, { nodes: { sh: { tag: { text: "≈ 300 shards", tone: "plain" } } }, panel: EST("500M posts × 20 words", "≈ 10B postings / day", "≈ 80 GB / day compressed", "~ 1 year ≈ 30 TB → 300") }),
        { see: "The shard stack is tagged with its count at 100 GB each. 50k searches a second, each touching every shard, is why we also need replicas of each shard." }],
      ["concept", "API and data model", "One search call with a cursor; the index maps each word to posts sorted newest first.",
        side(b, { u: [0.3, 3.2], q: [4, 3.2], sh: [4, 0.9] }, { type: "table", title: "The call and the index entry", cols: ["Example"], rows: [
          { label: "Request", cells: ["GET /search?q=rain+pune"] }, { label: "Next page", cells: ["&cursor=…"] },
          { label: "Index entry", cells: ["word → (post, time)"] }, { label: "Order", cells: [{ t: "newest first", tone: "good" }] }] }),
        { see: "The search path sits on the left and the table shows the call plus the core data structure. Keeping each word's list sorted newest first lets a 'latest' search stop early instead of reading the whole list." }],
      ["concept", "Inverted index", "For each word, keep the list of posts that contain it.",
        side(b, { u: [0.3, 3.2], q: [4, 3.2], sh: { at: [4, 0.9], ...tg("word → posts") } }, { type: "table", title: "Two word lists", cols: ["Posts"], rows: [
          { label: "\"rain\"", cells: ["81 · 93 · 140"] }, { label: "\"pune\"", cells: ["12 · 81"] }, { label: "rain AND pune", cells: [{ t: "81", tone: "good" }], hi: true }] }),
        { see: "The table shows two word lists. Searching 'rain pune' means walking both sorted lists together and keeping the posts that appear in both, here only post 81.", tip: "Be ready to explain why it's called 'inverted': a document lists words; the index flips it to list documents per word." }],
      ["concept", "Shard and scatter-gather", "Split the index across shards; query all, merge the top results.",
        focus(b, ["q", "sh"], "scatter, then gather", { sh: tg("all shards asked", "plain") }, [f(["u", "q", "sh"], "req", 1.4, { back: true })]),
        { see: "The write path and ranker are dimmed. The query service sends the search to every shard at once (orange dots) and merges the best results from each (teal dots). Shards are split by post, so each holds a slice of all words." }],
      ["concept", "Rank in two stages", "Cheap scoring picks a few thousand; a heavier model re-ranks the top.",
        focus(b, ["q", "rk"], "stage 2: re-rank", { rk: tg("top 300 → 10", "good") }, [f(["q", "rk"], "req", 1, { back: true })]),
        { see: "Now the query service and the Ranker are lit. After the shards return their top results, the query service sends a few hundred to the Ranker, which picks the final 10. The expensive model only ever sees a small, pre-filtered set." }],
      ["problem", "One slow shard", "A query waits for the slowest of 300 shards, so rare hiccups become common delays.",
        W(b, { nodes: { sh: { state: "warn", tag: { text: "p99 shard 900 ms", tone: "bad" } } }, flows: [f(["w", "ix", "sh"], "write", 1), f(["u", "q", "sh"], "slow", 1, { back: true }), f(["q", "rk"], "req", 0.6, { back: true })] }),
        { see: "The shards are warning and the search dots turn slow. If each shard is slow 1% of the time, a query touching 300 shards is nearly always waiting on at least one of them. Fixes: send a backup request to a replica after a short wait, and return partial results at a deadline.", tip: "This is 'the tail at scale'. Naming hedged requests is a strong signal in senior interviews." }],
      ["tradeoff", "Fresh vs big", "A small in-memory index takes new posts instantly; older posts live in big on-disk shards.", W(b, { nodes: { ix: { tag: { text: "live index (RAM)", tone: "good" } } } }),
        { see: "The indexer now holds a small live index in memory. New posts are searchable in seconds there; every so often it is merged into the large on-disk shards." }],
    ], "Advanced");
  }

  // ================================================================ MARKETPLACES & MONEY
  {
    const b = {
      nodes: { d: n(0, 1, "phone", "Drivers", "location every 4 s"), l: n(3.5, 1, "service", "Location service"), gi: n(7, 1, "cache", "Geo index", "in memory"),
        r: n(0, 5.2, "phone", "Rider"), m: n(3.5, 5.2, "service", "Matching"), t: n(7, 5.2, "service", "Trip service"), td: n(10.5, 5.2, "db", "Trips") },
      edges: [e("d", "l"), e("l", "gi"), e("r", "m"), e("m", "gi"), e("m", "t"), e("t", "td")],
      flows: [f(["d", "l", "gi"], "write", 2), f(["r", "m", "gi"], "req", 0.6, { back: true }), f(["m", "t", "td"], "write", 0.4)],
    };
    const UBS = { d: [0.3, 1], l: [4, 1], gi: [4, 3.4], r: [0.3, 5.6], m: [4, 5.6] };
    const UBG = { type: "grid", shade: true, tone: "violet", vals: [[2, 0, 1, 3, 1], [4, 6, 2, 0, 1], [1, 3, 7, 2, 0], [0, 2, 5, 8, 3], [1, 0, 2, 4, 2]] };
    BP.L("design-uber", "Match riders with nearby drivers in seconds.", [
      ["context", "Requirements", "Track drivers live, match fast, and never give one driver two rides.", W(b, { panel: R("5M active drivers", "1.2M location updates/s", "~ match in < 5 s", "~ one ride per driver") }),
        { see: "Top row: drivers' phones send their position every 4 seconds (purple dots) into an in-memory geo index. Bottom row: a rider's request goes to matching, which searches that index, then hands off to the trip service.", tip: "The location write rate is the surprise number here. Work it out early; it rules out writing every update to a normal database." }],
      ["context", "Back-of-envelope", "5M drivers every 4 s is 1.25M updates a second, yet current positions take only about 500 MB of memory.",
        W(b, { nodes: { gi: { tag: { text: "≈ 500 MB", tone: "good" } } }, panel: EST("5M ÷ 4 s ≈ 1.25M writes/s", "5M × 100 B ≈ 500 MB", "20M trips/day ≈ 230/s", "~ shard by city / region") }),
        { see: "The geo index is tagged with its size. The data is small but changes constantly, so it lives in memory, split by region so each machine handles a share of the writes.", tip: "Contrast the two loads: a million tiny overwrites a second versus a few hundred trip writes. They belong in different stores." }],
      ["concept", "API", "Drivers send pings; riders request a ride; offers and updates come back over a live connection.",
        side(b, UBS, { type: "table", title: "Three channels", cols: ["Carries"], rows: [
          { label: "PUT /drivers/7/loc", cells: [{ t: "every 4 s", tone: "violet" }] }, { label: "POST /rides", cells: ["pickup, drop"] },
          { label: "reply", cells: ["ride_id, status"] }, { label: "WebSocket push", cells: [{ t: "offer · arrived", tone: "blue" }] }] }),
        { see: "Both rows of the system sit on the left: drivers and the location service on top, the rider and matching below, sharing the geo index. The table lists the driver ping, the ride request, and the live channel for offers and status." }],
      ["concept", "Live locations in memory", "Updates overwrite the last position in a geo index (geohash or H3 cells); history goes to a stream.",
        side(b, { ...UBS, r: { at: [0.3, 5.6], state: "idle" }, m: { at: [4, 5.6], state: "idle" }, gi: { at: [4, 3.4], ...tg("≈ 500 MB in RAM", "good") } }, { ...UBG, title: "Drivers per cell, overwritten every 4 s", hi: [[3, 3, "violet"]] }),
        { see: "The grid is the geo index: each cell holds the drivers currently inside it. Driver 7 has just moved into the ringed cell, and the update simply overwrote its old position; the rider side is idle." }],
      ["concept", "Find and offer", "Search nearby cells, rank by ETA, offer to the best driver with a short timeout.",
        side(b, { ...UBS, d: { at: [0.3, 1], state: "idle" }, l: { at: [4, 1], state: "idle" }, m: { at: [4, 5.6], ...tg("rank by ETA") } }, { ...UBG, title: "Rider's cell + 8 around: 35 drivers", hi: [[2, 2, "orange"]], boxes: [{ r0: 1, c0: 1, r1: 3, c1: 3, tone: "orange" }] }),
        { see: "Now the rider side is lit. Matching searches the rider's cell (ringed) plus the 8 around it, the orange square, and finds 35 drivers. It ranks them by ETA, offers the best one, and moves on if there's no answer in about 10 seconds.", tip: "Rank by road ETA, not straight-line distance; the closest driver may be across a river." }],
      ["problem", "Double booking", "Two riders' requests offer the same driver at once.", W(b, { nodes: { m: { tag: { text: "driver 7 × 2", tone: "bad" } } } }),
        { see: "Matching is tagged 'driver 7 × 2'. Two matching servers, handling two nearby riders, both picked the same best driver in the same moment." }],
      ["fix", "Lock the driver", "Atomically mark the driver as offered (compare-and-set) before sending the offer.", b,
        { see: "The tag is gone. Before sending an offer, matching changes driver 7 from 'free' to 'offered to ride 81' in one atomic step; the second attempt sees 'offered' and picks another driver.", tip: "A lock with an expiry (say 15 s) is key: if the driver ignores the offer, they become free again automatically." }],
      ["concept", "Trip as a state machine", "requested → accepted → arrived → in-trip → completed → paid, each step stored.",
        W(b, { nodes: { td: { tag: { text: "IN_TRIP", tone: "good" } } } }),
        { see: "The trips database shows the current state. Each change is a recorded step, so a crashed server or app can resume exactly where the trip was, and payments only run after 'completed'." }],
    ], "Advanced");
  }
  {
    const b = {
      nodes: { u: n(0, 3.2, "phone", "Maps app"), cd: n(3.5, 0.8, "cdn", "Map tiles", "CDN"), rt: n(3.5, 3.2, "service", "Routing"), g: n(7, 3.2, "data", "Road graph", "pre-processed"), tr: n(7, 5.6, "stream", "Live traffic"), et: n(10.5, 3.2, "model", "ETA model") },
      edges: [e("u", "cd"), e("u", "rt"), e("rt", "g"), e("tr", "g", "async"), e("rt", "et")],
      flows: [f(["u", "cd"], "req", 2, { back: true }), f(["u", "rt", "g"], "req", 0.8, { back: true }), f(["tr", "g"], "event", 1)],
    };
    const MPS = { u: [0.3, 3.2], cd: [4, 0.9], rt: [4, 3.2], g: [4, 5.4] };
    BP.L("design-maps", "Show maps, find routes and predict arrival times.", [
      ["context", "Requirements", "Smooth map browsing, routes in under a second, ETAs that account for traffic.", W(b, { panel: R("1B users", "~ route < 1 s", "~ live traffic", "~ offline areas") }),
        { see: "The app does two different things: fetch map tiles from a CDN (top, many quick dots) and ask for routes (middle). Live traffic (bottom) keeps updating the road graph that routing uses.", tip: "Split the problem out loud: drawing the map, finding a route, predicting arrival. Interviewers usually want depth on routing." }],
      ["context", "Back-of-envelope", "50M routes a day peaks near 3k a second over a road graph of about 500M edges.",
        W(b, { nodes: { g: { tag: { text: "≈ 500M edges", tone: "plain" } } }, panel: EST("1B users × 5% route / day", "≈ 50M routes ≈ 3k/s peak", "graph ≈ 500M edges", "~ tiles ≈ 95% CDN hits") }),
        { see: "The road graph is tagged with its size. A few thousand route requests a second is fine only if each one is fast, which a naive search over this graph is not." }],
      ["concept", "API and data model", "Tiles by zoom and position; one route call; the graph is nodes (junctions) and edges (road pieces).",
        side(b, MPS, { type: "table", title: "Calls and one edge row", cols: ["Example"], rows: [
          { label: "GET /tiles/z/x/y", cells: ["one square of map"] }, { label: "POST /route", cells: ["polyline, eta, steps"] },
          { label: "edge row", cells: ["from, to, length"] }, { label: "edge speed", cells: [{ t: "set by live traffic", tone: "blue" }] }] }),
        { see: "The app, CDN, routing and road graph sit on the left; the table lists the calls and one edge row. Each edge's speed is what live traffic updates and what the router adds up into a travel time." }],
      ["concept", "Pre-rendered tiles", "The world is cut into square tiles per zoom level, served from a CDN.",
        side(b, { ...MPS, cd: { at: [4, 0.9], ...tg("95% hits", "good") }, rt: { at: [4, 3.2], state: "idle" }, g: { at: [4, 5.4], state: "idle" } }, { type: "grid", title: "Zoom 2: 4² = 16 tiles, 4 on screen",
          vals: [0, 1, 2, 3].map((y) => [0, 1, 2, 3].map((x) => x + "," + y)), colors: [0, 1, 2, 3].map((y) => [0, 1, 2, 3].map((x) => (x > 0 && x < 3 && y > 0 && y < 3 ? "blue" : null))) }),
        { see: "The grid is the world at zoom 2: 16 square tiles, named by x,y. The 4 blue ones are on screen, fetched from the CDN (quick orange dots); routing is idle. Panning only loads the few new squares coming into view.", tip: "Vector tiles (road shapes, drawn on the phone) are smaller than images and can be restyled, which is why modern apps use them." }],
      ["problem", "Dijkstra on a continent is slow", "A cross-country route would explore millions of roads.", W(b, { nodes: { rt: { state: "warn", tag: { text: "8 s", tone: "bad" } } } }),
        { see: "Routing is flagged at 8 seconds. Plain Dijkstra spreads out in a circle from the start, visiting every small street before reaching the far city." }],
      ["fix", "Pre-process the graph", "Contraction hierarchies add shortcuts so queries mostly use highways.", b, [["Route time", "≈ 5 ms", "good"]],
        { see: "Routing is fast again. Offline, minor roads are 'contracted' and replaced by shortcut edges; a query climbs from local streets to highways and back down, touching only a few thousand nodes.", tip: "Name the technique (contraction hierarchies) and the idea (pre-computed shortcuts). A* alone helps, but not by 1000×." }],
      ["concept", "Traffic and ETA", "Phone speeds update edge weights; a model predicts arrival from route, time and history.",
        focus(b, ["tr", "g", "rt", "et"], "live weights + ETA", { g: tg("speeds updated", "good"), et: tg("rush hour +6 min", "warn") }, [f(["tr", "g"], "event", 1.4), f(["rt", "et"], "req", 0.8, { back: true })]),
        { see: "The tiles path is dimmed. Blue dots from Live traffic update edge speeds in the graph. The ETA model on the right then corrects the summed time using patterns like rush hour and the history of similar trips." }],
      ["tradeoff", "Traffic vs shortcuts", "Shortcuts take hours to build but traffic changes every minute; keep the structure fixed and refresh only the weights.",
        W(b, { nodes: { g: { tag: { text: "weights: 1 min", tone: "good" } } } }),
        { see: "The road graph shows its weights refresh each minute. The shortcut structure is rebuilt rarely; a fast step recomputes just the shortcut lengths from new speeds in seconds.", tip: "This split is called customizable route planning. It's a strong follow-up answer to 'how do you handle live traffic?'" }],
    ], "Advanced");
  }
  {
    const b = {
      nodes: { u: n(0, 3.2, "phone", "User"), lb: n(3.5, 3.2, "lb", "Load balancer"), ps: n(7, 1, "service", "Nearby search"), gi: n(10.5, 1, "index", "Geo index", "geohash"),
        bs: n(7, 5.4, "service", "Business API"), d: n(10.5, 5.4, "db", "Businesses"), c: n(10.5, 3.2, "cache", "Cache") },
      edges: [e("u", "lb"), e("lb", "ps"), e("ps", "gi"), e("lb", "bs"), e("bs", "c"), e("bs", "d")],
      flows: [f(["u", "lb", "ps", "gi"], "req", 2, { back: true }), f(["u", "lb", "bs", "c"], "req", 1, { back: true })],
    };
    const YLS = { u: [0.3, 3.2], ps: [4, 1], gi: [4, 3.6] }, YLX = { edges: [e("u", "ps"), e("ps", "gi")], flows: [f(["u", "ps", "gi"], "req", 1.4, { back: true })] };
    BP.L("design-yelp", "Find restaurants and shops near a location.", [
      ["context", "Requirements", "Search within a radius, view details and reviews. Almost all reads.", W(b, { panel: R("200M places", "100k searches/s", "~ < 200 ms", "~ new places within a day") }),
        { see: "Requests split at the load balancer. 'What's near me?' goes up to nearby search and the geo index; 'show this place' goes down to the business API, its cache and database.", tip: "Point out that the two paths have different shapes: search is a spatial query, details are simple lookups by ID." }],
      ["context", "Back-of-envelope", "The geo index needs only about 3 GB, so every search server can hold a full copy in memory.",
        W(b, { nodes: { gi: { count: 3, tag: { text: "≈ 3 GB each", tone: "good" } } }, panel: EST("200M × 1 KB ≈ 200 GB data", "index: 200M × 16 B ≈ 3 GB", "100k/s ÷ 5k per box", "~ ≈ 20 replicas") }),
        { see: "The geo index is now a stack of replicas. The full place data is bigger, but the index only stores a cell and an ID per place, which fits easily in memory on each copy.", tip: "Read-heavy plus small index means 'replicate everything' beats 'shard'. Say why you didn't shard." }],
      ["concept", "API", "A search by location and radius with filters; details and reviews by ID.",
        side(b, { u: [0.3, 3.2], ps: [4, 1], bs: [4, 5.4] }, { type: "table", title: "Three calls", cols: ["Served by"], rows: [
          { label: "GET /search?lat&lng&q", cells: [{ t: "geo index", tone: "orange" }] }, { label: "GET /places/81", cells: ["cache, then DB"] },
          { label: "POST …/81/reviews", cells: ["DB"] }] }, { edges: [e("u", "ps"), e("u", "bs")], flows: [f(["u", "ps"], "req", 1.4, { back: true }), f(["u", "bs"], "req", 0.8, { back: true })] }),
        { see: "The user, nearby search and the business API sit on the left; the table lists the three calls. Only the search touches the geo index; the other two are plain lookups by ID, served mostly from cache." }],
      ["concept", "Geohash index", "Index places by geohash; search your cell plus the 8 around it, then filter by exact distance.",
        side(b, YLS, { type: "grid", title: "Your cell + 8 around, all inside tdr1", vals: [["tdr1g", "tdr1u", "tdr1v"], ["tdr1e", "tdr1s", "tdr1t"], ["tdr17", "tdr1k", "tdr1m"]],
          colors: [["amber", "amber", "amber"], ["amber", "orange", "amber"], ["amber", "amber", "amber"]], hi: [[1, 1, "rose"]] }, YLX),
        { see: "The grid shows 9 geohash cells: yours in the middle (ringed) and its 8 neighbours. Nearby cells share a prefix, so 'near me' becomes 'look up these 9 strings', followed by an exact distance check.", tip: "Always search the 8 neighbouring cells too; someone standing on a cell edge has their nearest café in the next cell." }],
      ["problem", "Busy cities, empty deserts", "A 1 km cell in Manhattan holds 5,000 places; one in a desert holds none.",
        W(b, { nodes: { ps: { state: "warn", tag: { text: "5,000 in one cell", tone: "bad" } } } }),
        { see: "Nearby search is struggling with one huge cell. Fixed-size cells are too coarse in dense cities and wastefully fine in empty areas." }],
      ["tradeoff", "Fixed vs adaptive cells", "Geohash is simple; a quadtree splits busy areas into smaller cells but needs rebuilding.",
        side(b, { ...YLS, gi: { at: [4, 3.6], ...tg("quadtree", "good") } }, { type: "grid", title: "Split any square with over 100 places", shade: true, tone: "rose", vals: [[90, 80, 3, 1], [70, 95, 2, 0], [4, 2, 0, 0], [1, 3, 0, 0]],
          boxes: [{ r0: 0, c0: 0, r1: 0, c1: 0, tone: "rose" }, { r0: 0, c0: 1, r1: 0, c1: 1, tone: "rose" }, { r0: 1, c0: 0, r1: 1, c1: 0, tone: "rose" }, { r0: 1, c0: 1, r1: 1, c1: 1, tone: "rose" },
            { r0: 0, c0: 2, r1: 1, c1: 3, tone: "teal" }, { r0: 2, c0: 0, r1: 3, c1: 1, tone: "teal" }, { r0: 2, c0: 2, r1: 3, c1: 3, tone: "teal" }] }, YLX),
        { see: "The grid holds place counts. The busy top-left quarter (335 places) is split into four small cells (red outlines); the quiet quarters stay as single big cells (teal). Any square with more than 100 places splits into four. Every cell ends up with a similar number of places, so searches cost about the same everywhere.", tip: "New places arriving within a day means the quadtree can be rebuilt nightly. Tying the choice back to a requirement is what interviewers like." }],
      ["concept", "Read-optimised", "Place data changes rarely: cache it heavily and serve the geo index from replicas.",
        focus(b, ["bs", "c", "d"], "details: cache first", { c: tg("most reads stop here", "good") }), [["Reads : writes", "1000 : 1"]],
        { see: "The search side is dimmed and the details path is lit. The business API's orange dots mostly stop at the cache. With a thousand reads per write, cached details and replicated indexes take nearly all the load off the database." }],
      ["concept", "Rank, not just distance", "Order results by a mix of distance, rating, open now and popularity, after the geo filter.",
        side(b, { ...YLS, ps: { at: [4, 1], ...tg("scores candidates") } }, { type: "bars", title: "Final score for 'pizza' near you", max: 1, items: [
          { label: "Nonna's", v: 0.92, note: "★4.7 · 0.9 km" }, { label: "Slice Co", v: 0.81, note: "★4.5 · 0.4 km" }, { label: "Forno 9", v: 0.64, note: "★4.1 · 1.6 km" }, { label: "Crust", v: 0.31, note: "closed now", tone: "slate" }], hi: 0 }, YLX),
        { see: "The bars score four candidates the geo index found, mixing distance, rating, review count and 'open now'. Nonna's wins even though Slice Co is closer, and Crust drops because it is closed." }],
    ], "Intermediate");
  }
  {
    const b = {
      nodes: { u: n(0, 3.2, "users", "Fans"), wr: n(3.2, 3.2, "queue", "Waiting room"), bk: n(6.4, 3.2, "service", "Booking"), h: n(6.4, 0.8, "cache", "Seat holds", "TTL 10 min"), d: n(9.6, 3.2, "db", "Seats"), pay: n(9.6, 5.6, "payment", "Payments") },
      edges: [e("u", "wr"), e("wr", "bk"), e("bk", "h"), e("bk", "d"), e("bk", "pay")],
      flows: [f(["u", "wr", "bk"], "req", 1.2), f(["bk", "h"], "write", 0.8), f(["bk", "d"], "write", 0.4), f(["bk", "pay"], "req", 0.4, { back: true })],
    };
    BP.L("design-ticketmaster", "Sell limited seats to a huge rush, with no double sales.", [
      ["context", "Requirements", "A concert goes on sale; a million fans want 50,000 seats.", W(b, { panel: R("1M users in 1 min", "50k seats", "~ never sell a seat twice", "~ fair queue") }),
        { see: "Fans first enter a waiting room (left), which lets them through to booking at a steady pace. Booking places short holds on seats (top), records sales in the seats database and calls payments.", tip: "This is a correctness-under-contention question. Lead with 'never sell a seat twice' and design everything around it." }],
      ["context", "Back-of-envelope", "A million fans in a minute, refreshing, is about 100k requests a second; the seats database safely takes about 2k bookings a second.",
        W(b, { nodes: { wr: { tag: { text: "admit 2k/s", tone: "good" } } }, panel: EST("1M fans ÷ 60 s ≈ 17k/s", "× refreshes ≈ 100k req/s", "DB: ≈ 2k bookings/s", "~ 50k seats gone in ≈ 30 s") }),
        { see: "The waiting room shows its admission rate. The rush is 50 times what the database can take, so the waiting room exists to turn the flood into a steady stream." }],
      ["concept", "API", "View the seat map, hold seats for a few minutes, then book the hold with a payment.",
        side(b, { u: [0.3, 1], wr: [0.3, 3.6], bk: [4, 3.6], h: [4, 1] }, { type: "table", title: "Three calls", cols: ["Gives back"], rows: [
          { label: "GET /events/81/seats", cells: ["seat map"] }, { label: "POST /holds {seats}", cells: [{ t: "hold_id, 10 min", tone: "blue" }] },
          { label: "POST /bookings", cells: ["needs hold_id"] }, { label: "idempotency_key", cells: [{ t: "one charge only", tone: "good" }] }] }),
        { see: "Fans, the waiting room, booking and seat holds sit on the left; the table lists the calls. A booking refers to a hold, not to seats, so only someone who won the hold can pay for those seats." }],
      ["concept", "Virtual waiting room", "Let people in at a rate the system can handle, in order.",
        focus(b, ["u", "wr"], "waiting room", { u: tg("you are #48,213"), wr: tg("admit 2k/s", "good") }, [f(["u", "wr"], "req", 2.5), f(["wr", "bk"], "req", 0.6)]),
        { see: "Back to the full system with only the fans and the waiting room lit. The orange dots queue up in the waiting room and leave at a steady rate. Each fan gets a position and a signed token; booking accepts only valid tokens, so nobody skips the line.", tip: "The waiting room is often a static page on a CDN that polls for its turn, so even 10M fans waiting cost almost nothing." }],
      ["concept", "Hold, then book", "Pick a seat → hold it for 10 minutes; pay → confirm in the database.",
        focus(b, ["bk", "h", "d"], "hold → book", { h: tg("A12 held · 10 min") }, [f(["bk", "h"], "write", 0.9), f(["bk", "d"], "write", 0.4)]),
        { see: "Now booking, seat holds and the seats database are lit, and seat A12 is held for 10 minutes. Purple dots go to the seat holds cache first, then later to the seats database once payment succeeds. Holds expire on their own, so abandoned carts free their seats." }],
      ["problem", "Two fans, one seat", "Both see seat A12 free and both try to hold it.", W(b, { nodes: { h: { tag: { text: "A12 × 2", tone: "bad" } } } }),
        { see: "Seat holds is tagged 'A12 × 2'. Both fans read 'free' and both wrote a hold, because checking and writing were two separate steps." }],
      ["fix", "Atomic hold", "SET seat NX with an expiry; or a conditional update WHERE status = 'free'. Only one wins.", b,
        { see: "The tag is gone. 'Set only if not already set' happens in one step inside Redis, so the second fan's hold fails and their app shows the seat as taken.", tip: "Mention both options (Redis NX or a conditional SQL update) and that the database update is the final safety net either way." }],
      ["concept", "Idempotent payment", "Retrying a payment uses the same key, so nobody is charged twice.",
        focus(b, ["bk", "pay"], "same key, one charge", { $z: ["pay"], pay: tg("key k81 → 1 charge", "good") }, [f(["bk", "pay"], "req", 1, { back: true })]),
        { see: "Only booking and payments are lit. The orange dots to Payments come back with a result. If the phone times out and retries, it sends the same idempotency key, and the payment service returns the first result instead of charging again." }],
    ], "Advanced");
  }
  {
    const b = {
      nodes: { u: n(0, 3.2, "users", "Shoppers"), cd: n(3, 0.8, "cdn", "Catalog", "CDN + cache"), ct: n(3, 3.2, "service", "Cart"), or: n(6.2, 3.2, "service", "Orders"),
        iv: n(9.4, 1, "db", "Inventory"), py: n(9.4, 3.2, "payment", "Payment"), sh: n(9.4, 5.4, "service", "Shipping") },
      edges: [e("u", "cd"), e("u", "ct"), e("ct", "or"), e("or", "iv"), e("or", "py"), e("or", "sh", "async")],
      flows: [f(["u", "cd"], "req", 2, { back: true }), f(["u", "ct", "or"], "req", 0.8), f(["or", "iv"], "write", 0.6), f(["or", "py"], "req", 0.6, { back: true })],
    };
    BP.L("design-ecommerce", "Browse, cart and checkout — and survive a flash sale.", [
      ["context", "Requirements", "Fast browsing, correct stock, reliable checkout, even on sale day.", W(b, { panel: R("100M products", "peak 50k orders/min", "~ no overselling", "~ browse < 200 ms") }),
        { see: "Shoppers browse the catalog from a CDN (top, many fast dots) and check out through cart and orders. The orders service reserves inventory, charges payment and, later, tells shipping.", tip: "Browsing and buying have very different needs: browsing wants speed, buying wants correctness. Design them separately." }],
      ["context", "Back-of-envelope", "50k orders a minute is about 830 a second, but browsing is 100 times that: 80k page views a second.",
        W(b, { nodes: { cd: { tag: { text: "80k views/s", tone: "plain" } }, or: { tag: { text: "830 orders/s", tone: "plain" } } }, panel: EST("50k / min ≈ 830 orders/s", "× 100 views ≈ 80k/s", "100M × 5 KB ≈ 500 GB", "~ catalog fits in cache") }),
        { see: "Two tags show the gap: the catalog takes 100 times the traffic of orders. That's why the catalog is cached at the edge while orders go to a careful transactional path." }],
      ["concept", "API and data model", "Cart and checkout are simple calls; an order records items, prices paid and a status.",
        W(b, { panel: API("GET /products/81", "POST /cart/items {sku, qty}", "POST /checkout {cart,", "  idempotency_key}", "~ order: items, total, status") }),
        { see: "The panel lists the calls and the order row. The order copies the price at the time of purchase, so later price changes never alter a past order." }],
      ["concept", "Cache the catalog", "Product pages are read millions of times; serve them from CDN and cache.",
        focus(b, ["u", "cd"], "browse path", { $z: ["cd"], cd: tg("cached for minutes", "good") }, [f(["u", "cd"], "req", 2.4, { back: true })]),
        { see: "Only the shoppers and the catalog are lit; the checkout side is idle. Most dots stop at the catalog CDN and return quickly. Prices and descriptions change rarely, so a few minutes of caching takes almost all the load off the product database." }],
      ["concept", "Checkout as a saga", "Reserve stock → charge → confirm. If payment fails, release the stock.",
        side(b, { or: [0.3, 3.2], iv: [4, 1], py: [4, 3.2], sh: [4, 5.4] }, { type: "seq", title: "Saga: every step has an undo", chain: true, pulse: true, w: 130, items: [
          { t: "Reserve stock", sub: "undo: release", tone: "violet" }, { t: "Charge card", sub: "undo: refund", tone: "orange", hi: true }, { t: "Confirm", sub: "then ship", tone: "green" }] }),
        { see: "Orders sits on the left with the three services it calls. The chain on the right is the saga: reserve stock, charge the card, confirm. There's no single transaction across services, so each step has an undo that runs if a later one fails.", tip: "Name the pattern (saga) and say what the compensating step is. 'Release the reserved stock' is the answer interviewers expect." }],
      ["problem", "Flash sale overselling", "1,000 units, 200,000 buyers in the first second.", W(b, { nodes: { iv: { state: "hot", tag: { text: "−312 stock", tone: "bad" } } } }),
        { see: "Inventory is overheating and shows negative stock. Many requests read '1 left' at the same time and all decremented it, selling 312 items that don't exist." }],
      ["fix", "Atomic decrement and a queue", "Decrement stock atomically in a cache, queue the orders, and process at a steady rate.",
        W(b, { panel: p("Stock", "code", "DECR stock:sku81", "~ < 0 → sold out", "~ queue order") }),
        { see: "The panel shows the gate: one atomic DECR in Redis decides who gets a unit. Winners' orders join a queue that the order service drains at a pace the database can handle.", tip: "Rejecting losers instantly at the cache, before they reach the database, is what keeps the system up during the sale." }],
      ["tradeoff", "Stale stock on pages", "Cached pages may say 'in stock' after it's gone; treat the page as a hint and check for real at checkout.",
        W(b, { nodes: { cd: { tag: { text: "says 3 left", tone: "warn" } }, iv: { tag: { text: "0 left", tone: "plain" } } } }),
        { see: "The catalog says 3 left while inventory says 0. That's acceptable on a browse page; the authoritative check happens when the shopper adds to cart and again at checkout." }],
    ], "Advanced");
  }
  {
    const b = {
      nodes: { c: n(0, 3.2, "app", "Checkout"), ps: n(3.5, 3.2, "service", "Payment service"), lg: n(7, 1, "db", "Ledger", "double entry"), psp: n(7, 5.4, "payment", "Card network / PSP"), rc: n(10.5, 3.2, "worker", "Reconciliation") },
      edges: [e("c", "ps"), e("ps", "lg"), e("ps", "psp"), e("psp", "rc", "async"), e("lg", "rc", "async")],
      flows: [f(["c", "ps", "psp"], "req", 0.8, { back: true }), f(["ps", "lg"], "write", 0.6), f(["psp", "rc"], "event", 0.3)],
    };
    const PYS = { c: [0.3, 3.2], ps: [4, 3.2], lg: [4, 0.9], psp: [4, 5.4] };
    BP.L("design-payments", "Move money correctly: no double charges, no lost cents.", [
      ["context", "Requirements", "Correctness beats speed. Every cent must be accounted for.", W(b, { panel: R("1M payments / day", "~ exactly-once charging", "~ full audit trail", "~ 99.99% available") }),
        { see: "Checkout asks the payment service to charge a card. It records money movements in a ledger (top) and talks to the card network or payment provider (bottom); reconciliation compares both sides later.", tip: "Say early that throughput is low and correctness is everything. It shows you've read the problem, not a template." }],
      ["context", "Back-of-envelope", "1M payments a day is just 12 a second (100 at peak). Seven years of ledger rows is only about 1 TB.",
        W(b, { nodes: { lg: { tag: { text: "≈ 1 TB / 7 yrs", tone: "good" } } }, panel: EST("1M / day ≈ 12/s, peak 100", "2 ledger rows × 200 B", "≈ 400 MB / day", "~ 7 yrs ≈ 1 TB") }),
        { see: "The ledger is tagged with its total size over the legal retention period. One well-run relational database handles this load; there's no need to shard." }],
      ["concept", "API", "Amounts in the smallest unit, a client-chosen idempotency key, and a status the client can poll or receive by webhook.",
        side(b, PYS, { type: "table", title: "POST /payments", cols: ["Example"], rows: [
          { label: "amount", cells: ["49900 (₹499)"] }, { label: "currency", cells: ["INR"] }, { label: "idempotency_key", cells: ["7f3a…"] },
          { label: "first reply", cells: [{ t: "pending", tone: "warn" }] }, { label: "later, by webhook", cells: [{ t: "succeeded", tone: "good" }] }] }),
        { see: "The table shows a ₹499 payment as 49900 paise. The first answer is 'pending'; the final result arrives later, because card networks don't always answer immediately.", tip: "Never use floating point for money. Integers of the smallest unit (paise, cents) avoid rounding errors." }],
      ["concept", "Idempotency keys", "Each payment carries a unique key; a retry with the same key returns the first result.",
        side(b, { ...PYS, ps: { at: [4, 3.2], ...tg("stores key → result") } }, { type: "table", title: "Keys the service has seen", cols: ["Outcome"], rows: [
          { label: "7f3a…  first try", cells: ["charged ₹499"] }, { label: "7f3a…  retry", cells: [{ t: "saved result", tone: "good" }], hi: true }, { label: "9c21…  new", cells: ["charged ₹120"] }] }),
        { see: "The table lists keys the payment service has seen. The retry of 7f3a… (highlighted) finds its key and gets the first result back without charging the card again; a new key (9c21…) is a new payment." }],
      ["concept", "Double-entry ledger", "Every movement is two rows — a debit and a credit — that sum to zero. Rows are never edited.",
        side(b, { ...PYS, lg: { at: [4, 0.9], ...tg("append only") } }, { type: "table", title: "Payment p_81 in the ledger", cols: ["Amount"], rows: [
          { label: "customer", cells: [{ t: "−₹499", tone: "bad" }] }, { label: "merchant", cells: [{ t: "+₹499", tone: "good" }] }, { label: "sum", cells: [{ t: "0", tone: "good" }], hi: true }] }),
        { see: "The table shows one payment as two ledger rows. Because every movement balances to zero, any bug that creates or loses money shows up immediately as a non-zero total.", tip: "Refunds are new rows that reverse the old ones, never edits. Auditors and interviewers both expect append-only." }],
      ["problem", "Unknown outcome", "The card network times out. Did the charge go through?", W(b, { nodes: { psp: { state: "warn", tag: { text: "timeout", tone: "warn" } } } }),
        { see: "The card network is flagged with a timeout. The request may have charged the card or not; retrying blindly could charge the customer twice." }],
      ["fix", "Ask, don't retry blindly", "Mark it pending; check status or wait for the webhook; retry only with the same key.", b,
        { see: "The warning has cleared. The payment stays 'pending' until the provider's status check or webhook says what happened; any retry reuses the same key, so the provider ignores duplicates." }],
      ["concept", "Reconcile daily", "Compare your ledger with the bank's settlement files and flag every mismatch.",
        focus(b, ["lg", "psp", "rc"], "nightly match", { rc: tg("1 mismatch → person", "warn") }, [f(["lg", "rc"], "event", 0.6), f(["psp", "rc"], "event", 0.6)]),
        { see: "The ledger, the provider and Reconciliation are lit, and both dashed lines into it carry data. Each night it matches every ledger row with the provider's settlement file; anything missing on either side goes to a person to investigate.", tip: "Reconciliation is the safety net that catches bugs everything else missed. Leaving it out is a common gap in answers." }],
    ], "Advanced");
  }
  {
    const b = {
      nodes: { t: n(0, 3.2, "users", "Traders"), gw: n(3, 3.2, "gateway", "Order gateway", "risk checks"), sq: n(6, 3.2, "stream", "Sequencer"), me: n(9, 3.2, "server", "Matching engine", "in memory"),
        md: n(12, 1, "ws", "Market data", "", { icon: "radio" }), lg: n(12, 5.4, "file", "Event log") },
      edges: [e("t", "gw"), e("gw", "sq"), e("sq", "me"), e("me", "md"), e("me", "lg")],
      flows: [f(["t", "gw", "sq", "me"], "req", 1.5), f(["me", "md"], "event", 2), f(["me", "lg"], "write", 1)],
    };
    const SXS = { t: [0.3, 1], gw: [4, 1], sq: [4, 3.4], me: [4, 5.6] };
    BP.L("design-stock-exchange", "Match buy and sell orders in microseconds, fairly.", [
      ["context", "Requirements", "Strict order, very low latency, and the ability to replay everything.", W(b, { panel: R("1M orders/s", "~ < 100 µs matching", "~ strict fairness", "~ replayable") }),
        { see: "Orders flow left to right: traders → gateway (risk checks) → sequencer → matching engine. The engine publishes trades as market data (top right) and writes every event to a log (bottom right).", tip: "Ask whether this is the exchange itself or a broker app. They are very different designs." }],
      ["context", "Back-of-envelope", "1M orders a second is spread over thousands of symbols; the busiest gets about 50k a second, which one core can handle.",
        W(b, { nodes: { me: { tag: { text: "≈ 10 µs / order", tone: "good" } } }, panel: EST("1M orders/s, 10k symbols", "busiest symbol ≈ 50k/s", "10 µs → 100k/s per core", "~ log ≈ 100 MB/s") }),
        { see: "The matching engine is tagged with its time per order. At 10 microseconds each, one core can do 100k orders a second, more than the busiest symbol needs." }],
      ["concept", "API", "Orders and cancels in; acknowledgements, fills and market data out.",
        side(b, SXS, { type: "table", title: "Messages in and out", cols: ["Fields"], rows: [
          { label: "→ NewOrder", cells: ["sym, side, price, qty"] }, { label: "→ Cancel", cells: ["order id"] }, { label: "← Ack", cells: [{ t: "accepted", tone: "good" }] },
          { label: "← Fill", cells: ["price, qty"] }, { label: "format", cells: [{ t: "binary, not JSON", tone: "blue" }] }] }),
        { see: "The order path runs down the left: traders, gateway, sequencer, engine. The table lists the messages. Real exchanges use compact binary formats over long-lived connections rather than JSON over HTTP, because every microsecond counts." }],
      ["concept", "Order book", "Buys sorted high to low, sells low to high; a match happens when they cross.",
        side(b, { ...SXS, me: { at: [4, 5.6], ...tg("holds the book") } }, { type: "bars", title: "Order book: buys (green) | sells (red)", items: [
          { label: "100.9", v: 700, tone: "green" }, { label: "101.0", v: 200, tone: "green", note: "best buy 200" }, { label: "101.1", v: 500, tone: "rose", note: "best sell 500" }, { label: "101.2", v: 300, tone: "rose" }] }),
        { see: "The bars are the order book: quantity waiting at each price, buys in green and sells in red. The best buy (101.0) is below the best sell (101.1), so nothing trades; a new buy at 101.1 would match the 500 waiting to sell.", tip: "At the same price, the earlier order fills first (price-time priority). Expect to be asked about it." }],
      ["concept", "Sequence everything", "One sequencer stamps each order with a number, so processing order is fixed.",
        side(b, { ...SXS, sq: { at: [4, 3.4], ...tg("stamps 1, 2, 3…", "good") } }, { type: "seq", title: "Every order gets the next number", chain: true, pulse: true, items: [
          { t: "1000001", sub: "buy 200", tone: "green", hi: true }, { t: "1000002", sub: "sell 500", tone: "rose" }, { t: "1000003", sub: "cancel", tone: "slate" }, { t: "1000004", sub: "buy 50", tone: "green" }] }),
        { see: "The chain on the right is the sequencer's output: each order stamped with the next number. Every order passes through this single sequencer. Once order 1,000,001 is stamped, everything downstream processes it in exactly that position, which makes the system fair and repeatable." }],
      ["concept", "Single-threaded engine", "One thread per symbol, all in memory, no locks — that's how it's fast and deterministic.",
        focus(b, ["sq", "me"], "one thread per symbol", { me: tg("no locks · 10 µs", "good") }), [["Match latency", "≈ 10 µs", "good"]],
        { see: "Back to the full system with the sequencer and engine lit. The matching engine works alone on each symbol's book in memory. With no locks or disk waits in the hot path, the same input always gives the same output.", tip: "LMAX's 'disruptor' design is the well-known example: a single thread doing millions of operations a second." }],
      ["concept", "Recover by replay", "The engine's state can be rebuilt from the event log; a hot standby replays it live.",
        W(b, { nodes: { sb: n(6, 5.6, "server", "Standby engine", "replays live", tg("same state", "good")), lg: tg("every event") },
          edges: [...b.edges, e("sq", "sb", "async")], flows: [...b.flows, f(["sq", "sb"], "req", 1.5)] }),
        { see: "A standby engine appears under the sequencer, and every event is written to the log (purple dots). The standby reads the same sequenced stream and stays in the same state, so it can take over in milliseconds if the primary fails." }],
      ["concept", "Market data fan-out", "Trades and price changes go to thousands of subscribers by multicast, numbered so gaps are noticed.",
        W(b, { nodes: { md: { count: 3, tag: { text: "seq 81 → 82 → 84?", tone: "warn" } } } }),
        { see: "Market data is now several feeds. Each message carries a sequence number; a subscriber that sees 82 then 84 knows 83 was lost and asks a recovery server for it.", tip: "UDP multicast sends one packet to everyone at once, which is both fast and fair. Interviewers like hearing why TCP per subscriber isn't used." }],
    ], "Advanced");
  }
  {
    const b = {
      nodes: { u: n(0, 3.2, "users", "Ad clicks"), cl: n(3, 3.2, "service", "Click API"), k: n(6, 3.2, "stream", "Click stream"), fl: n(9, 1, "worker", "Stream aggregator", "1-min windows"),
        ol: n(12, 1, "db", "OLAP store"), bt: n(9, 5.4, "worker", "Daily batch", "recount"), rw: n(12, 5.4, "store", "Raw clicks") },
      edges: [e("u", "cl"), e("cl", "k"), e("k", "fl"), e("fl", "ol"), e("k", "rw", "async"), e("rw", "bt"), e("bt", "ol")],
      flows: [f(["u", "cl", "k", "fl", "ol"], "event", 1.5), f(["k", "rw"], "write", 0.8), f(["rw", "bt", "ol"], "event", 0.3)],
    };
    const ADS = { cl: [0.3, 1], k: [0.3, 3.6], fl: [4, 3.6], ol: [4, 1] }, ADX = { flows: [f(["cl", "k", "fl", "ol"], "event", 1.5)] };
    BP.L("design-ad-clicks", "Count billions of ad clicks accurately for billing.", [
      ["context", "Requirements", "Advertisers pay per click, so counts must be right — and near real-time.", W(b, { panel: R("10B clicks / day", "~ dashboards < 1 min", "~ exact for billing", "~ drop fraud") }),
        { see: "Clicks come in through the click API into a stream. The top path counts them in real time for dashboards; the bottom path saves every raw click so a daily batch can recount exactly.", tip: "Two paths, fast and exact, is the classic answer (often called lambda architecture). Draw both early." }],
      ["context", "Back-of-envelope", "10B clicks a day is about 115k a second, peaking near 500k. At 100 bytes each that's 1 TB of raw clicks daily.",
        W(b, { nodes: { rw: { tag: { text: "≈ 1 TB / day", tone: "plain" } } }, panel: EST("10B / day ≈ 115k/s avg", "peak ≈ 500k/s", "× 100 B ≈ 1 TB / day", "~ aggregates: ad × minute") }),
        { see: "Raw clicks are tagged with their daily volume. The aggregated table is much smaller: one row per ad per minute, no matter how many clicks." }],
      ["concept", "Data model", "Each click is an event with a unique ID; the store keeps a count per ad per minute.",
        side(b, ADS, { type: "table", title: "Raw event and aggregate row", cols: ["Example"], rows: [
          { label: "click id", cells: [{ t: "c_9f2a…", tone: "blue" }] }, { label: "ad · time", cells: ["81 · 12:01:07"] }, { label: "user · ip", cells: ["hashed"] },
          { label: "agg (ad, minute)", cells: [{ t: "(81, 12:01) → 388", tone: "good" }] }, { label: "dashboard query", cells: ["sum, last 1 h"] }] }, ADX),
        { see: "The fast path sits on the left and the table shows a raw click and an aggregate row. Every click has a unique ID (blue) for dedupe later; dashboards only ever query the small aggregate table." }],
      ["concept", "Aggregate in windows", "A stream processor sums clicks per ad per minute and writes to an analytics store.",
        side(b, { ...ADS, fl: { at: [4, 3.6], ...tg("12:03 still open") } }, { type: "grid", title: "Clicks per ad (rows) per minute, 12:00–12:03", shade: true, tone: "blue",
          vals: [[412, 388, 405, 97], [51, 60, 48, 12], [230, 244, 251, 70]], boxes: [{ r0: 0, c0: 3, r1: 2, c1: 3, tone: "orange" }] }, ADX),
        { see: "The grid holds one count per ad (rows: ads 81, 82, 83) per minute. Closed minutes are written to the OLAP store; the orange column, 12:03, is still open, so its counts keep growing in the aggregator." }],
      ["problem", "Late and repeated events", "Phones send clicks late; retries send them twice.", W(b, { nodes: { fl: { tag: { text: "late · duplicate", tone: "warn" } } } }),
        { see: "The aggregator is tagged 'late · duplicate'. A phone in a tunnel sends a 12:01 click at 12:04, after that minute closed, and a retry sends the same click twice." }],
      ["fix", "Watermarks and dedupe", "Wait a short time for late events; drop repeats by click ID.", b,
        { see: "The tag is gone. The aggregator keeps each minute open a little longer (the watermark) and remembers recent click IDs, skipping any it has already counted.", tip: "Count by event time (when the click happened), not arrival time. Mixing them up is a common mistake." }],
      ["concept", "Batch to correct", "Keep raw clicks; a daily batch recounts and fixes the totals used for billing.",
        focus(b, ["rw", "bt", "ol"], "daily recount", { $z: ["rw", "bt"], $b: true, bt: tg("overwrites totals", "good") }, [f(["rw", "bt", "ol"], "event", 0.6)]),
        { see: "The real-time path is dimmed. The slow bottom path runs once a day over all raw clicks, with full deduplication and fraud filtering, and overwrites the day's totals. Invoices use these numbers." }],
      ["problem", "Hot ads", "A viral ad gets 50k clicks a second, all on one stream partition.",
        W(b, { nodes: { k: { state: "hot", tag: { text: "ad 81: 50k/s", tone: "bad" } } }, panel: p("Fix", "split", "key = ad 81 + rand(0–9)", "~ 10 partitions share it", "~ merge sums afterwards") }),
        { see: "The click stream is overheating because every click for ad 81 hashes to the same partition. Adding a random suffix spreads it over 10 partitions; their partial counts are added up at the end.", tip: "Salting a hot key is a standard trick. Expect 'what if one key gets most of the traffic?' as a follow-up." }],
    ], "Advanced");
  }
})();
