/* Data at Scale. */
(() => {
  const { n, e, f, p } = BP.S, W = BP.S.with;
  const idle = { state: "idle" }, on = { state: "ok" };

  // ---------------------------------------------------------------- Choosing a datastore
  {
    const base = {
      nodes: { a: n(0, 3, "service", "App"), sql: n(4, 1, "db", "Relational", "Postgres"), kv: n(4, 3.2, "store", "Key-value", "DynamoDB"), doc: n(4, 5.4, "store", "Document", "MongoDB"),
        srch: n(8, 2, "search", "Search index", "Elasticsearch"), obj: n(8, 4.4, "store", "Object storage", "S3") },
      edges: [e("a", "sql"), e("a", "kv"), e("a", "doc"), e("a", "srch", "off"), e("a", "obj", "off")],
      flows: [f(["a", "sql"], "req", 0.8, { back: true }), f(["a", "kv"], "req", 0.8, { back: true }), f(["a", "doc"], "req", 0.8, { back: true })],
    };
    const only = (k, panel) => W(base, { nodes: Object.fromEntries(["sql", "kv", "doc", "srch", "obj"].map((x) => [x, x === k ? on : idle])),
      edges: ["sql", "kv", "doc", "srch", "obj"].map((x) => e("a", x, x === k ? "sync" : "off")), flows: [f(["a", k], "req", 2, { back: true })], panel });
    BP.L("storage-engines", "Which kind of database for which job.", [
      ["context", "No single best database", "Each kind is great at some questions and bad at others. Start from how you'll read the data.", base,
        { see: "The App in the middle can talk to five kinds of store: relational, key-value, document, a search index and object storage. Orange dots are queries going out and teal dots are answers coming back. Each store is shaped for a different kind of question.",
          tip: "In an interview, list your main read and write patterns first, then pick the store. Naming a database before the access pattern is a common red flag." }],
      ["concept", "Relational", "Tables, joins and transactions. The safe default for most apps.", only("sql", p("Good at", "database", "joins across tables", "transactions", "~ flexible queries")),
        { see: "Only the Relational store (Postgres) is lit; the rest are greyed out. Data lives in tables with fixed columns, and one query can join orders, users and products together.",
          tip: "Postgres or MySQL handle far more than people expect: a single well-tuned machine serves tens of thousands of queries a second." }],
      ["concept", "Key-value", "Get or put by key — extremely fast and easy to scale. No joins.", only("kv", p("Good at", "key", "get(user:42)", "~ millions of lookups a second")),
        { see: "Now only the Key-value store is active. The app asks for one exact key, like user:42, and gets one value back. Because every lookup touches one key, the data splits across many machines easily." }],
      ["concept", "Document", "Store whole JSON-like records. Good when you read an object all at once.", only("doc", p("Good at", "file", "{ user, address, prefs }", "~ flexible shape")),
        { see: "The Document store holds each user as one JSON-like record with the address and preferences nested inside. One read returns the whole object, with no joins needed.",
          tip: "Documents shine when records differ in shape, such as product catalogues. They get awkward when you often need to join across documents." }],
      ["concept", "Search index", "Full-text search, ranking and filters — kept in sync from the main database.", only("srch", p("Good at", "search", "\"red running shoes\"", "~ ranked results")),
        { see: "The Search index answers a free-text query like \"red running shoes\" with results ranked by relevance. It is a copy built from the main database, not the source of truth." }],
      ["insight", "Mix them", "Real systems combine a relational database, a cache, a search index and object storage.",
        W(base, { nodes: { kv: { label: "Cache", kind: "cache", sub: "Redis" }, doc: idle }, edges: [e("a", "sql"), e("a", "kv"), e("a", "srch"), e("a", "obj"), e("a", "doc", "off")],
          flows: [f(["a", "kv"], "req", 2, { back: true }), f(["a", "sql"], "req", 0.6, { back: true }), f(["a", "srch"], "req", 0.6, { back: true }), f(["a", "obj"], "req", 0.6, { back: true })] }),
        { see: "The key-value slot is now a Redis cache, and the App uses four stores at once. Most traffic (the busiest dots) hits the cache, while Postgres, search and object storage each handle their own job.",
          tip: "Each extra store is one more thing to run, back up and keep in sync. Add one only when the main database clearly can't do the job." }],
    ]);
  }

  // ---------------------------------------------------------------- Indexes
  {
    const base = {
      nodes: { a: n(0, 3, "service", "App"), d: n(5, 3, "db", "Users table", "10M rows", { util: 0.95, state: "hot" }) },
      edges: [e("a", "d")], flows: [f(["a", "d"], "slow", 1, { back: true })],
      panel: p("Query", "search", "SELECT * FROM users", "WHERE email = 'ana@x.io'", "! reads all 10M rows"),
    };
    const fast = W(base, { nodes: { d: { util: 0.15, state: "ok", tag: { text: "index on email", tone: "good" } } }, flows: [f(["a", "d"], "req", 2, { back: true })],
      panel: p("With an index", "list", "sorted tree of emails", "~ 3–4 hops to the row") });
    const btree = {
      nodes: { a: n(0, 3, "service", "App"), r: n(3.5, 3, "index", "Root page", "a–m | n–z"), b1: n(7, 1.2, "index", "Branch", "a–f | g–m"), b2: n(7, 4.8, "index", "Branch", "n–s | t–z", idle),
        lf: n(10.5, 1.2, "file", "Leaf page", "ana@x.io → row 812"), d: n(10.5, 4.8, "db", "Users table", "10M rows") },
      edges: [e("a", "r"), e("r", "b1"), e("r", "b2", "off"), e("b1", "lf"), e("lf", "d")],
      flows: [f(["a", "r", "b1", "lf", "d"], "req", 1.2, { back: true })],
      panel: p("B-tree lookup", "list", "root → branch → leaf → row", "~ 4 page reads for 10M rows", "~ also handles ranges: a…c"),
    };
    const lsm = {
      nodes: { a: n(0, 3, "service", "App", "50k writes/s"), m: n(3.5, 3, "cache", "Memtable", "sorted, in RAM"), s: n(7, 3, "file", "Sorted files", "on disk", { count: 3 }),
        c: n(10.5, 3, "worker", "Compaction", "merges files") },
      edges: [e("a", "m"), e("m", "s"), e("s", "c", "async")],
      flows: [f(["a", "m"], "write", 2.2), f(["m", "s"], "write", 0.6), f(["s", "c"], "event", 0.4, { back: true })],
      panel: p("B-tree vs LSM", "layers", "B-tree  read-friendly", "LSM     write-friendly", "~ B-tree: Postgres, MySQL", "~ LSM: Cassandra, RocksDB"),
    };
    BP.L("indexes", "Find rows without reading the whole table.", [
      ["problem", "Reading every row", "Without help, the database checks every row to find one email.", base, [["Query time", "2.1 s", "bad"]],
        { see: "The App asks the Users table for one email. The table glows hot and the yellow dots crawl because the database has to scan all 10 million rows to find a single match.",
          tip: "This is called a full table scan. Run EXPLAIN on a slow query; if it says \"Seq Scan\" on a big table, an index is usually missing." }],
      ["fix", "Add an index", "An index keeps emails sorted, so the database jumps straight to the right row.", fast, [["Query time", "2 ms", "good"]],
        { see: "Same query, but the table now has an index on email (green tag). The dots move fast and the load bar drops, because the database follows a sorted structure instead of scanning everything." }],
      ["concept", "Inside a B-tree", "Most indexes are B-trees: short, wide trees of sorted pages. Each hop narrows the search until a leaf points at the row.", btree, [["Page reads", "4", "good"]],
        { see: "The request starts at the Root page, which says emails a–m are on the left branch. The Branch narrows it again, the Leaf page holds ana@x.io with its row number, and only then is the table read. The greyed right branch is never touched.",
          tip: "Each page holds hundreds of keys, so even a billion rows need only 4–5 levels. That is why B-tree lookups stay fast as tables grow." }],
      ["concept", "Column order matters", "A combined index works left to right.",
        W(fast, { nodes: { d: { tag: { text: "index (country, city)", tone: "plain" } } }, panel: p("Index (country, city)", "list", "~ WHERE country = 'IN'", "~ WHERE country = 'IN' AND city = 'Pune'", "! WHERE city = 'Pune' alone") }),
        { see: "The table now has one composite index on (country, city). Think of a phone book sorted by surname, then first name: you can look up a surname, or a surname plus a first name, but not a first name alone.",
          tip: "Put the column you always filter on first. If a query only reads columns that are in the index, the database never touches the table at all (a covering index)." }],
      ["tradeoff", "Writes pay for it", "Every insert or update must also update each index. Index what you query, not everything.",
        W(fast, { flows: [f(["a", "d"], "write", 1.5)], panel: p("Cost", "layers", "1 index → 1 extra write", "8 indexes → 8 extra writes") }), [["Insert time", "+30%", "warn"]],
        { see: "Purple dots are inserts going into the table. Each one must also be added to every index on that table, so more indexes means slower writes and more disk." }],
      ["concept", "LSM trees for heavy writes", "LSM trees collect writes in memory, flush them as sorted files, and merge files in the background. Writes are fast; reads may check several files.", lsm, [["Writes", "50k/s", "good"]],
        { see: "Writes (purple) land in the Memtable, a sorted list in RAM, which is cheap. When it fills up it is flushed to disk as a new Sorted file. Compaction then merges files in the background (blue dots) so reads don't have to check too many.",
          tip: "LSM stores add Bloom filters so a read can skip files that surely don't hold the key. Pick LSM for write-heavy data like logs, metrics and messages." }],
      ["insight", "Index for your queries", "Start from the slow queries, add the index they need, and confirm it's used.",
        W(fast, { panel: p("Rules of thumb", "bulb", "index WHERE and JOIN columns", "~ EXPLAIN shows if it's used", "! yes/no columns rarely help") }),
        { see: "We're back to the fast table with its email index. The panel sums up the habits: index the columns your queries filter and join on, and check the plan instead of guessing.",
          tip: "An index on a low-variety column like is_active rarely helps, because half the table still matches." }],
    ], "Intermediate");
  }

  // ---------------------------------------------------------------- Replication
  {
    const one = {
      nodes: { a: n(0, 3, "server", "App"), p: n(4, 3, "db", "Primary", "", { util: 0.95, state: "hot" }) },
      edges: [e("a", "p")], flows: [f(["a", "p"], "slow", 3, { back: true })],
    };
    const rep = {
      nodes: { a: n(0, 3, "server", "App"), p: n(4, 3, "db", "Primary", "writes", { util: 0.35 }), r1: n(8, 1.4, "replica", "Replica 1", "reads", { util: 0.4 }), r2: n(8, 4.6, "replica", "Replica 2", "reads", { util: 0.4 }) },
      edges: [e("a", "p"), e("p", "r1", "async"), e("p", "r2", "async"), e("a", "r1"), e("a", "r2")],
      flows: [f(["a", "p"], "write", 0.7), f(["p", "r1"], "event", 0.7), f(["p", "r2"], "event", 0.7), f(["a", "r1"], "req", 1.3, { back: true }), f(["a", "r2"], "req", 1.3, { back: true })],
    };
    const elect = W(rep, {
      nodes: { p: { state: "down", util: 0, tag: { text: "no heartbeat", tone: "bad" } }, z: n(4, 5.6, "monitor", "Watchers", "Raft / etcd"), r1: { tag: { text: "2 of 3 votes", tone: "good" } } },
      edges: [e("a", "p", "cut"), e("p", "r1", "off"), e("p", "r2", "off"), e("z", "r1", "async"), e("z", "r2", "async")],
      flows: [f(["z", "r1"], "event", 0.8, { back: true }), f(["z", "r2"], "event", 0.8, { back: true })],
      panel: p("Election", "activity", "no heartbeat for 10 s", "~ most up-to-date replica wins", "~ needs a majority vote"),
    });
    const failover = W(rep, { nodes: { p: { state: "down", util: 0 }, r1: { label: "New primary", sub: "writes", tag: { text: "promoted", tone: "good" } } },
      edges: [e("a", "p", "cut"), e("a", "r1"), e("a", "r2"), e("r1", "r2", "async"), e("p", "r1", "off"), e("p", "r2", "off")],
      flows: [f(["a", "r1"], "write", 0.8), f(["r1", "r2"], "event", 0.8), f(["a", "r2"], "req", 1.5, { back: true })] });
    BP.L("replication", "Keep copies of the database on several machines.", [
      ["problem", "One database, all the reads", "Reads far outnumber writes, and they all hit one machine.", one, [["DB load", "95%", "bad"]],
        { see: "One App sends every request to a single Primary database. It glows hot at 95% load and the yellow dots show slow answers. If this one machine dies, so does the whole app.",
          tip: "Most apps read 10 to 100 times more than they write, so copying data for reads is often the first big database win." }],
      ["fix", "Copy the data", "Writes go to the primary, which streams changes to replicas. Reads spread across the replicas.", rep, [["Primary load", "35%", "good"], ["Read capacity", "3×", "good"]],
        { see: "Purple write dots go only to the Primary. It streams each change to Replica 1 and Replica 2 (blue dots on dashed lines), and the App sends reads (orange) to the replicas, so the load is shared three ways." }],
      ["problem", "Replication lag", "Replicas are slightly behind. You save a post, refresh, and it's not there yet.",
        W(rep, { nodes: { r1: { tag: { text: "200 ms behind", tone: "warn" } } }, panel: p("Fix", "refresh", "read your own writes", "~ from the primary for a few seconds") }), [["Lag", "200 ms", "warn"]],
        { see: "Replica 1 carries a \"200 ms behind\" tag: changes are still on their way along the dashed line. A read that lands there right after a write returns the old data.",
          tip: "A common fix: after a user writes, send that user's reads to the primary for a few seconds, or until the replica has caught up to the write's position." }],
      ["tradeoff", "Sync or async", "Async copies are fast but can lose the last writes in a crash. Sync copies lose nothing but every write waits.",
        W(rep, { nodes: { r1: { tag: { text: "sync: waits", tone: "good" } }, r2: { tag: { text: "async: later", tone: "warn" } } },
          edges: [e("a", "p"), e("p", "r1"), e("p", "r2", "async"), e("a", "r1"), e("a", "r2")],
          flows: [f(["a", "p", "r1"], "write", 0.8, { back: true }), f(["p", "r2"], "event", 0.5), f(["a", "r2"], "req", 1, { back: true })],
          panel: p("Semi-sync", "split", "1 replica sync → no data loss", "~ the rest async → fast writes") }), [["Write time", "+2 ms", "warn"], ["Lost on crash", "0", "good"]],
        { see: "The write now travels App → Primary → Replica 1 and only then returns, because Replica 1 is synchronous. Replica 2 is still updated later on a dashed line. One sync copy is enough to survive losing the primary.",
          tip: "This mix is called semi-synchronous replication. MySQL and Postgres both support it, and cloud databases often use it across availability zones." }],
      ["concept", "Electing a new leader", "When the primary goes silent, the remaining machines vote. The most up-to-date replica that wins a majority becomes the new primary.", elect, [["Votes needed", "2 of 3"]],
        { see: "The Primary has stopped sending heartbeats and is cut off. The Watchers (a small Raft or etcd group) ask the replicas for their state, shown by blue dots, and Replica 1 wins 2 of 3 votes because it has the newest data.",
          tip: "A majority is required so that two halves of a split network can never both elect a leader. That is why clusters use odd sizes like 3 or 5." }],
      ["concept", "Failover", "The winner is promoted and takes the writes. Apps reconnect to it.", failover, [["Downtime", "~30 s", "warn"]],
        { see: "Replica 1 is now labelled New primary. Purple writes go to it and it streams changes on to Replica 2, while the old primary stays cut off. The whole switch usually takes 10–30 seconds." }],
      ["problem", "Split brain", "The old primary comes back still thinking it leads. Two primaries accept writes and the data forks.",
        W(failover, { nodes: { p: { state: "warn", util: 0.3, label: "Old primary", tag: { text: "thinks it leads", tone: "bad" } } },
          edges: [e("a", "p"), e("a", "r1"), e("a", "r2"), e("r1", "r2", "async"), e("p", "r1", "off"), e("p", "r2", "off")],
          flows: [f(["a", "r1"], "write", 0.8), f(["a", "p"], "write", 0.6), f(["r1", "r2"], "event", 0.8)],
          panel: p("Fencing", "shield", "new leader = new term: 7 → 8", "~ term 7 writes are rejected", "~ or power off the old node") }), [["Primaries", "2", "bad"]],
        { see: "The old primary is back and some writes (purple) still reach it, while others go to the new primary. Now two machines hold different versions of the truth, which is very hard to merge later.",
          tip: "Besides leader-based setups there are multi-leader (one leader per region) and leaderless systems like Cassandra, which write to several nodes and use quorums instead." }],
    ], "Intermediate");
  }

  // ---------------------------------------------------------------- Sharding
  {
    const big = {
      nodes: { a: n(0, 3, "server", "App"), d: n(4.5, 3, "db", "Database", "", { util: 0.97, state: "hot", tag: { text: "8 TB", tone: "bad" } }) },
      edges: [e("a", "d")], flows: [f(["a", "d"], "slow", 3, { back: true })],
    };
    const sh = {
      nodes: { a: n(0, 3, "server", "App", "routes by key"), s1: n(5, 1, "db", "Shard 1", "users A–H", { util: 0.4 }), s2: n(5, 3.2, "db", "Shard 2", "users I–P", { util: 0.4 }), s3: n(5, 5.4, "db", "Shard 3", "users Q–Z", { util: 0.4 }) },
      edges: [e("a", "s1"), e("a", "s2"), e("a", "s3")],
      flows: [f(["a", "s1"], "req", 1, { back: true }), f(["a", "s2"], "req", 1, { back: true }), f(["a", "s3"], "req", 1, { back: true })],
    };
    const hot = W(sh, { nodes: { s2: { util: 0.98, state: "hot", tag: { text: "celebrity", tone: "bad" } } }, flows: [f(["a", "s1"], "req", 0.6, { back: true }), f(["a", "s2"], "slow", 3, { back: true }), f(["a", "s3"], "req", 0.6, { back: true })] });
    BP.L("sharding", "Split one big database into many smaller ones.", [
      ["problem", "Too big for one machine", "Data and writes outgrew the biggest server you can buy.", big, [["DB load", "97%", "bad"]],
        { see: "A single Database holds 8 TB and runs at 97% load. The slow yellow dots show every request waiting in line, and replicas won't help because the problem is writes and size, not only reads." }],
      ["fix", "Split by key", "Each shard holds part of the data. The app picks the shard from the key.", sh, [["Load per shard", "40%", "good"]],
        { see: "The data is now spread over three shards: users A–H, I–P and Q–Z. The App looks at each user's name and sends the request straight to the one shard that holds it, so each shard carries about a third of the load.",
          tip: "Each shard is usually also replicated, so in practice you run shards × replicas machines, like 3 shards × 3 copies = 9." }],
      ["concept", "Range or hash", "Ranges keep nearby keys together, which suits scans but can be uneven. Hashing the ID spreads data evenly.",
        W(sh, { nodes: { s1: { sub: "hash 0–33" }, s2: { sub: "hash 34–66" }, s3: { sub: "hash 67–99" } },
          panel: p("Shard key", "key", "range: easy scans, can skew", "~ hash(user_id): even spread", "! country: one giant shard") }),
        { see: "The shards are the same, but each now owns a band of hash values instead of a band of names. A hash scatters similar keys, so new users and busy names spread evenly over all three shards.",
          tip: "Range sharding suits time-series and ordered scans (HBase, Bigtable). Hash sharding suits lookups by ID (DynamoDB, Cassandra). A key with few values, like country, always makes uneven shards." }],
      ["problem", "Hot shard", "One celebrity account gets a flood of traffic, all on one shard.", hot, [["Shard 2", "98%", "bad"]],
        { see: "Shard 2 glows hot at 98% while shards 1 and 3 are nearly idle. Every request for one very popular account maps to the same key, so even a perfect hash can't spread it." }],
      ["fix", "Cool the hot key", "Cache the hot reads, or split one hot key into sub-keys like celeb#1 … celeb#4 that land on different shards.",
        W(hot, { nodes: { s2: { util: 0.5, state: "ok", tag: { text: "load shared", tone: "good" } }, c: n(2.4, 5.6, "cache", "Cache", "hot keys") },
          edges: [e("a", "s1"), e("a", "s2"), e("a", "s3"), e("a", "c")],
          flows: [f(["a", "c"], "req", 2.4, { back: true }), f(["a", "s1"], "req", 0.9, { back: true }), f(["a", "s2"], "req", 0.9, { back: true }), f(["a", "s3"], "req", 0.9, { back: true })],
          panel: p("Hot key fixes", "zap", "cache the popular reads", "add a suffix: key#1 … key#4", "~ one key now uses 4 shards") }), [["Shard 2", "50%", "good"]],
        { see: "A Cache now answers most reads for the celebrity (the busiest dots), and the remaining traffic is spread evenly over all three shards. Shard 2 is back to normal load.",
          tip: "Splitting a key makes writes cheap but reads must gather all the sub-keys. Do it only for the few keys that are truly hot." }],
      ["tradeoff", "Queries across shards", "Anything that needs every shard is slow. Keep data that's read together on the same shard.",
        W(sh, { flows: [f(["a", "s1"], "slow", 1, { back: true }), f(["a", "s2"], "slow", 1, { back: true }), f(["a", "s3"], "slow", 1, { back: true })], panel: p("Cross-shard", "network", "\"top 10 posts overall\"", "! asks all 3, merges") }),
        { see: "For \"top 10 posts overall\" the App must ask all three shards (yellow dots on every line) and merge the answers. The query is only as fast as the slowest shard.",
          tip: "Shard a user's posts by user_id so their profile page hits one shard. Build global views like \"trending\" separately, from an event stream." }],
      ["concept", "Resharding", "When shards fill up, add more and move data. Splitting into many small slots up front means you move whole slots, not rows.",
        W(sh, { nodes: { s4: n(9, 3.2, "db", "Shard 4", "new", { tag: { text: "copying slots", tone: "warn" } }) },
          edges: [e("a", "s1"), e("a", "s2"), e("a", "s3"), e("s1", "s4", "async"), e("s3", "s4", "async")],
          flows: [f(["a", "s1"], "req", 0.8, { back: true }), f(["a", "s2"], "req", 0.8, { back: true }), f(["a", "s3"], "req", 0.8, { back: true }), f(["s1", "s4"], "write", 0.5), f(["s3", "s4"], "write", 0.5)],
          panel: p("Resharding", "refresh", "data split into 1,024 slots", "~ move whole slots to shard 4", "~ copy, catch up, then switch") }), [["Downtime", "0", "good"]],
        { see: "Shard 4 is new. Purple dots copy some slots to it from shards 1 and 3 while the App keeps serving traffic. Once a slot has caught up, the routing table points that slot at shard 4.",
          tip: "Redis Cluster uses 16,384 fixed slots and Vitess splits key ranges online. Never shard by hash % N directly: changing N moves almost every key." }],
    ], "Intermediate");
  }

  // ---------------------------------------------------------------- Consistent hashing
  {
    const ring = {
      nodes: { k: n(4.5, 3, "file", "key user:42"), A: n(4.5, 0.6, "cache", "Cache A"), B: n(8.4, 3, "cache", "Cache B"), C: n(4.5, 5.6, "cache", "Cache C"), D: n(0.6, 3, "cache", "Cache D") },
      edges: [e("A", "B", "async"), e("B", "C", "async"), e("C", "D", "async"), e("D", "A", "async"), e("k", "B")],
      flows: [f(["k", "B"], "req", 1.2)],
    };
    BP.L("consistent-hashing", "Add or remove servers without moving most of the data.", [
      ["problem", "hash % N breaks", "With key % servers, adding one server changes where almost every key lives. Caches go empty at once.",
        W(ring, { edges: [e("k", "A"), e("k", "B"), e("k", "C"), e("k", "D")], flows: [f(["k", "A"], "fail", 0.6), f(["k", "C"], "fail", 0.6), f(["k", "D"], "fail", 0.6)], panel: p("Modulo", "hash", "42 % 3 = 0  → server 0", "42 % 4 = 2  → server 2", "! ~75% of keys move") }), [["Keys moved", "75%", "bad"]],
        { see: "The key user:42 sits in the middle with lines to every cache. Red dots show lookups that now miss: when the server count went from 3 to 4, the modulo answer changed for most keys, so they all point somewhere new.",
          tip: "A mass cache miss like this can flood the database right when you're adding capacity, the worst possible moment." }],
      ["fix", "Put servers on a ring", "Hash servers and keys onto the same circle. A key belongs to the next server clockwise.", ring, [["Keys moved", "—"]],
        { see: "The four caches sit on a circle joined by dashed lines. The key user:42 hashes to a point on the circle, and walking clockwise the first server it meets is Cache B, so the orange dots go there." }],
      ["concept", "Adding a server", "Only the keys between the new server and its neighbour move.",
        W(ring, { nodes: { E: n(7.6, 0.9, "cache", "Cache E", "new") }, edges: [e("A", "E", "async"), e("E", "B", "async"), e("B", "C", "async"), e("C", "D", "async"), e("D", "A", "async"), e("k", "B")] }), [["Keys moved", "~20%", "good"]],
        { see: "Cache E joins the ring between A and B. Only the keys in the arc from A to E change owner; user:42 still goes to B and the other caches are untouched.",
          tip: "Removing a server works the same way in reverse: its keys move to the next server clockwise and nothing else changes." }],
      ["concept", "Virtual nodes", "Each server appears at many points on the ring, which evens out the load.",
        W(ring, { panel: p("Virtual nodes", "layers", "each server = 100 points", "~ smoother balance") }),
        { see: "The ring looks the same, but imagine each cache placed at 100 spots instead of one. With so many small arcs, every server gets close to an equal share, and a bigger machine can simply get more points." }],
      ["concept", "Copies on the next servers", "For safety, store each key on the next 2–3 servers clockwise. If one dies, the next already has a copy.",
        W(ring, { nodes: { B: { tag: { text: "copy 1", tone: "good" } }, C: { tag: { text: "copy 2", tone: "good" } } }, edges: [...ring.edges, e("k", "C")],
          flows: [f(["k", "B"], "write", 1), f(["k", "C"], "write", 0.8)] }), [["Copies", "2"]],
        { see: "The key is now written (purple dots) to Cache B and to the next server clockwise, Cache C. If B goes down, reads simply continue at C.",
          tip: "Dynamo-style stores call this list of next servers the preference list, and skip virtual nodes that belong to the same physical machine." }],
      ["insight", "Used everywhere", "Distributed caches, Cassandra, DynamoDB and CDNs all rely on it.", ring,
        { see: "The same ring is the core of many real systems. Whenever servers come and go often, it keeps the movement of data small and predictable." }],
    ], "Intermediate");
  }

  // ---------------------------------------------------------------- Transactions
  {
    const base = { nodes: { a: n(0, 3, "service", "Bank app"), d: n(5, 3, "db", "Accounts") }, edges: [e("a", "d")], flows: [f(["a", "d"], "write", 1)] };
    const race = {
      nodes: { a1: n(0, 1.4, "service", "Request 1", "withdraw $80"), a2: n(0, 4.6, "service", "Request 2", "withdraw $80"), d: n(5, 3, "db", "Balance", "$100") },
      edges: [e("a1", "d"), e("a2", "d")], flows: [f(["a1", "d"], "write", 1), f(["a2", "d"], "write", 1)],
    };
    BP.L("transactions", "All-or-nothing changes and safe concurrency.", [
      ["problem", "Half a transfer", "Move $100: take it from A, add it to B. A crash in between and the money vanishes.",
        W(base, { nodes: { a: { state: "down" } }, panel: p("Transfer", "dollar", "A − $100  ✓", "! crash", "! B + $100  never ran") }), [["Money lost", "$100", "bad"]],
        { see: "The Bank app sent the first write (purple) to Accounts, then crashed before the second one. The database now holds a state that should never exist: money left A but never reached B." }],
      ["fix", "All or nothing", "Wrap both steps in a transaction. Either both happen or neither does.",
        W(base, { panel: p("Transaction", "check", "BEGIN", "A − 100;  B + 100", "~ COMMIT  (or ROLLBACK)") }), [["Money lost", "$0", "good"]],
        { see: "Both writes now sit inside BEGIN … COMMIT. If the app crashes before COMMIT, the database throws away the half-done work on restart, so the balance is never half moved.",
          tip: "Databases do this with a write-ahead log: changes are recorded in a log first, so after a crash they can be finished or undone." }],
      ["concept", "ACID", "The four promises a transaction makes.",
        W(base, { nodes: { a: { at: [0, 3] }, d: { at: [3.8, 3], tag: { text: "ACID", tone: "good" } } },
          viz: [{ type: "table", box: [7, 0.8, 13, 6.4], title: "four promises", cols: ["Means", "Guards against"], rows: [
            { label: "Atomic", cells: ["all or nothing", { t: "crash", tone: "bad" }] }, { label: "Consistent", cells: ["rules hold", { t: "bad data", tone: "warn" }] },
            { label: "Isolated", cells: ["no half peeks", { t: "other requests", tone: "violet" }], hi: true }, { label: "Durable", cells: ["survives crash", { t: "crash", tone: "bad" }] }] }] }),
        { see: "A table now sits beside the bank app: one row per promise and what each one guards against. Atomic and Durable protect you from crashes; the highlighted Isolated row protects you from other requests running at the same time, which is what the next steps are about." }],
      ["problem", "Two at once", "Both requests read $100, both approve $80. The balance ends at −$60.",
        W(race, { nodes: { d: { tag: { text: "−$60", tone: "bad" } } } }), [["Balance", "−$60", "bad"]],
        { see: "Two requests arrive together, each wanting $80. Both read the balance as $100 before either writes, so both say yes, and the account ends at −$60.",
          tip: "This is called a lost update. It shows up wherever code reads a value, checks it, then writes: stock counts, seat bookings, coupon limits." }],
      ["fix", "Lock the row", "The second request waits until the first commits, then sees $20 and is refused.",
        W(race, { nodes: { d: { tag: { text: "$20", tone: "good" } }, a2: { state: "idle" } }, flows: [f(["a1", "d"], "write", 1), f(["a2", "d"], "fail", 0.6)], panel: p("Lock", "lock", "SELECT … FOR UPDATE", "~ others wait their turn") }), [["Balance", "$20", "good"]],
        { see: "Request 1 locks the balance row and writes. Request 2 is greyed out while it waits, then reads $20 and is refused (red dots). This is pessimistic locking: assume a clash and block it up front." }],
      ["concept", "Or check a version", "Optimistic locking skips the lock. Each write checks the row's version; if someone changed it first, retry.",
        W(race, { nodes: { d: { tag: { text: "version 7 → 8", tone: "plain" } }, a2: { state: "warn" } }, flows: [f(["a1", "d"], "write", 1), f(["a2", "d"], "fail", 0.6)],
          panel: p("Optimistic", "refresh", "read balance + version 7", "UPDATE … WHERE version = 7", "! 0 rows → someone won, retry") }),
        { see: "Both requests read version 7. Request 1 writes first and bumps it to 8. Request 2's update says \"only if still version 7\", matches nothing (red), and must read again and retry.",
          tip: "Use optimistic locking when conflicts are rare, like editing a profile. Use locks when they are common, like the last seats for a concert." }],
      ["concept", "Read anomalies", "Without strict isolation, overlapping transactions can see half-done or shifting data. Each problem has a name.",
        W(race, { nodes: { a1: { label: "Transaction 1", sub: "sets balance $20" }, a2: { label: "Transaction 2", sub: "reads it twice", tag: { text: "saw $100, then $20", tone: "bad" } } },
          flows: [f(["a1", "d"], "write", 1), f(["a2", "d"], "req", 1.2, { back: true })],
          panel: p("Anomalies", "alert", "dirty     sees uncommitted", "non-repeatable  value changes", "phantom   new rows appear", "write skew  both pass a check") }),
        { see: "Transaction 1 is changing the balance while Transaction 2 reads it twice (orange out, teal back). Its two reads disagree, which is a non-repeatable read. The panel lists the other common anomalies.",
          tip: "Write skew is the sneakiest: two doctors each check \"is someone else on call?\", both see yes, and both go off call." }],
      ["tradeoff", "Isolation levels", "Each level blocks more anomalies. Stricter is safer but slower.",
        W(race, { panel: p("Levels", "layers", "read committed  no dirty reads", "repeatable read  stable rows", "serializable  one at a time", "~ stricter = more waiting") }),
        { see: "Back to our two requests. The panel goes from the loosest common level to the strictest: each one hides more of the other transaction's work, at the cost of more locking or retries.",
          tip: "Postgres defaults to read committed and MySQL to repeatable read. Neither stops every anomaly, so for money, use serializable or explicit locks." }],
    ], "Intermediate");
  }

  // ---------------------------------------------------------------- CAP
  {
    const base = {
      nodes: { u1: n(0, 1.4, "users", "Users in EU"), d1: n(3.5, 1.4, "db", "EU copy"), d2: n(7, 4.6, "db", "US copy"), u2: n(10.5, 4.6, "users", "Users in US") },
      edges: [e("u1", "d1"), e("d1", "d2", { style: "async", label: "replication" }), e("u2", "d2")],
      flows: [f(["u1", "d1"], "write", 1), f(["d1", "d2"], "event", 1), f(["u2", "d2"], "req", 1, { back: true })],
    };
    const cut = W(base, { edges: [e("u1", "d1"), e("d1", "d2", "cut"), e("u2", "d2")], flows: [f(["u1", "d1"], "write", 1), f(["u2", "d2"], "req", 1, { back: true })] });
    BP.L("cap", "When the network splits: stay correct or stay up.", [
      ["context", "Two copies, two places", "Data lives in Europe and the US and stays in sync.", base,
        { see: "Users in the EU write to the EU copy (purple dots). Each change is copied to the US copy over the replication line (blue dots), and US users read from their nearby copy." }],
      ["problem", "The link breaks", "A network partition: both sides are running but can't talk to each other.", cut, [["Partition", "yes", "bad"]],
        { see: "The replication line is cut. Both databases are healthy and both groups of users can still reach their own copy, but the copies can no longer hear each other.",
          tip: "CAP says: during a partition you must pick consistency or availability. It doesn't mean \"pick any two of three\", because partitions aren't optional." }],
      ["concept", "Choose consistency", "Refuse writes until the copies can sync. Nobody sees wrong data — some see errors.",
        W(cut, { nodes: { d2: { tag: { text: "read-only", tone: "warn" } } }, flows: [f(["u1", "d1"], "write", 1), f(["u2", "d2"], "fail", 1)], panel: p("CP", "lock", "correct, but partly down", "~ banks, stock levels") }), [["Errors", "US users", "warn"]],
        { see: "The US copy marks itself read-only because it can't confirm it has the latest data. US users get errors (red dots), but nobody is shown a wrong answer." }],
      ["concept", "Choose availability", "Keep accepting writes on both sides and merge later. Everyone is served — data may disagree for a while.",
        W(cut, { nodes: { d1: { tag: { text: "likes = 10", tone: "warn" } }, d2: { tag: { text: "likes = 12", tone: "warn" } } }, flows: [f(["u1", "d1"], "write", 1), f(["u2", "d2"], "write", 1)], panel: p("AP", "globe", "always up, briefly inconsistent", "~ likes, carts, feeds") }), [["Errors", "0"], ["Copies agree", "later", "warn"]],
        { see: "Both sides keep taking writes, so the EU copy says 10 likes and the US copy says 12. When the link returns, the copies must merge their changes.",
          tip: "Merging needs a rule: last write wins (simple, may drop data), or data types that merge cleanly, like counters that add up (CRDTs)." }],
      ["concept", "PACELC: the everyday case", "If Partitioned, pick Availability or Consistency. Else, pick Latency or Consistency.",
        W(base, { nodes: { d1: { tag: { text: "waits for US", tone: "warn" } } }, flows: [f(["u1", "d1", "d2"], "slow", 1, { back: true }), f(["u2", "d2"], "req", 1, { back: true })],
          panel: p("PACELC", "split", "P → A or C", "E → L or C", "~ DynamoDB, Cassandra: PA/EL", "~ Spanner: PC/EC") }), [["EU write", "+80 ms", "warn"]],
        { see: "The link is back. To stay strongly consistent, each EU write now waits for the US copy to confirm (the slow yellow round trip), adding about 80 ms. Skipping that wait is faster but lets the US read old data.",
          tip: "Partitions happen a few times a year; the latency choice happens on every request. PACELC is the more useful question in most design talks." }],
      ["concept", "Shades of consistency", "Between strong and eventual sit useful middle levels.",
        W(base, { panel: p("Consistency", "layers", "strong: always the latest", "read-your-writes: see your own", "monotonic: never go back", "eventual: catches up later") }),
        { see: "We're back to normal replication. The panel lists guarantees from strongest to weakest. Many apps only need read-your-writes: you always see your own post, even if strangers see it a moment later.",
          tip: "Quorums give tunable consistency: with 3 copies, writing to 2 and reading from 2 always overlaps on one fresh copy." }],
      ["insight", "Choose per feature", "Money and stock need strong consistency. Likes, feeds and view counts can be eventual. One system can mix both.",
        W(base, { nodes: { d1: { tag: { text: "leader", tone: "good" } }, d2: { tag: { text: "nearest copy", tone: "plain" } } },
          viz: [{ type: "table", box: [6.2, 0.7, 13, 3.5], cols: ["Consistency", "Read from"], rows: [
            { label: "payments, seats", cells: [{ t: "strong", tone: "good" }, "the leader"] }, { label: "likes, views", cells: [{ t: "eventual", tone: "warn" }, "nearest copy"] }] }] }),
        { see: "The EU copy is tagged leader and the US copy nearest copy. The table on the right maps each feature to a choice: a payment read goes to the leader and waits, while a like count is read from whichever copy is closest." }],
    ], "Intermediate");
  }

  // ---------------------------------------------------------------- Unique IDs
  {
    const clash = {
      nodes: { a: n(0, 1.4, "service", "Server A"), b: n(0, 4.6, "service", "Server B"), d1: n(5, 1.4, "db", "Shard 1", "", { tag: { text: "next id 1001", tone: "bad" } }), d2: n(5, 4.6, "db", "Shard 2", "", { tag: { text: "next id 1001", tone: "bad" } }) },
      edges: [e("a", "d1"), e("b", "d2")], flows: [f(["a", "d1"], "write", 1), f(["b", "d2"], "write", 1)],
    };
    const gen = {
      nodes: { a: n(0, 1.4, "service", "Server A", "machine 7"), b: n(0, 4.6, "service", "Server B", "machine 9"), d1: n(5, 1.4, "db", "Shard 1"), d2: n(5, 4.6, "db", "Shard 2") },
      edges: [e("a", "d1"), e("b", "d2")], flows: [f(["a", "d1"], "write", 1), f(["b", "d2"], "write", 1)],
    };
    BP.L("unique-ids", "Generate IDs on many machines without collisions.", [
      ["problem", "Counters collide", "Each shard counts on its own, so two records get the same ID.", clash, [["Collisions", "yes", "bad"]],
        { see: "Server A writes to Shard 1 and Server B writes to Shard 2. Each shard has its own auto-increment counter, and both are about to hand out ID 1001, so two different orders would share one ID.",
          tip: "A quick patch is giving each shard its own step: shard 1 uses odd numbers, shard 2 even. It breaks as soon as you add a third shard." }],
      ["concept", "UUIDs", "Random 128-bit IDs. No coordination needed — but long and not in time order.",
        W(gen, { panel: p("UUID", "hash", "550e8400-e29b-41d4-a716-…", "~ unique without talking", "! not sortable by time") }),
        { see: "The tags are gone: each server now makes its own random 128-bit ID. The chance of two matching is so small it can be ignored, so the servers never need to talk.",
          tip: "Random IDs land all over a B-tree index, which slows inserts on big tables. UUIDv7 puts the time first to fix this." }],
      ["fix", "Snowflake IDs", "Timestamp + machine number + counter. Unique, 64 bits, and sorted by time.",
        W(gen, {
          viz: [{ type: "seq", box: [7, 0.8, 13, 3.2], title: "Server A's ID", items: [{ t: "…0123", sub: "41 bits · time", tone: "blue" }, { t: "7", sub: "10 bits · machine", tone: "orange", hi: true }, { t: "0", sub: "12 bits · counter", tone: "teal" }] },
            { type: "seq", box: [7, 3.8, 13, 6.2], title: "Server B's ID, same ms", items: [{ t: "…0123", sub: "41 bits · time", tone: "blue" }, { t: "9", sub: "10 bits · machine", tone: "orange", hi: true }, { t: "0", sub: "12 bits · counter", tone: "teal" }] }] }),
        [["Collisions", "0", "good"], ["Per machine", "4M/s"]],
        { see: "Each server's 64-bit ID is drawn as three parts: time, machine number, counter. Both servers made an ID in the same millisecond, but the highlighted machine part differs (7 vs 9), so the two IDs can never be equal." }],
      ["problem", "Clocks go backwards", "Snowflake trusts the clock. If a server's clock jumps back, it could repeat an old ID.",
        W(gen, { nodes: { a: { state: "warn", tag: { text: "clock −2 ms", tone: "bad" } } }, flows: [f(["a", "d1"], "fail", 0.6), f(["b", "d2"], "write", 1)],
          panel: p("Clock safety", "clock", "! time moved backwards", "~ wait until it catches up", "~ or refuse IDs for a moment") }),
        { see: "Server A's clock was corrected backwards by 2 ms, so its next IDs could match ones it already issued. It pauses writes (red dots) until the clock passes the last time it used, while Server B carries on.",
          tip: "Clock time is never fully trusted in distributed systems. Machines sync with NTP, which can nudge clocks in either direction." }],
      ["concept", "Ranges from a counter", "A central service hands each server a block of 1,000 IDs at a time.",
        W(gen, { nodes: { t: n(2.5, 3, "cache", "ID service") }, edges: [e("a", "d1"), e("b", "d2"), e("a", "t", "async"), e("b", "t", "async")], flows: [...gen.flows, f(["a", "t"], "event", 0.3, { back: true }), f(["b", "t"], "event", 0.3, { back: true })],
          panel: p("Blocks", "list", "A gets 1,000–1,999", "B gets 2,000–2,999") }),
        { see: "A small ID service sits between the servers. Now and then each server asks it for a new block (blue dots), then hands out IDs from that block locally, so the service is asked only once per thousand IDs.",
          tip: "This gives short, dense numbers, which is great for URL shorteners. Run the ID service with a replica, or no new blocks can be handed out." }],
      ["insight", "Pick by need", "No coordination? UUIDv7. Small and sortable? Snowflake. Short for URLs? Blocks from a counter.",
        W(gen, { panel: p("Which ID?", "list", "UUIDv4   random, simple", "UUIDv7   128-bit, time-sorted", "Snowflake  64-bit, time-sorted", "blocks   short, needs a service") }),
        { see: "Both servers are writing happily again. The panel compares the options: they differ in size, whether they sort by time, and whether any shared service is needed." }],
    ]);
  }

  // ---------------------------------------------------------------- Files
  {
    const bad = {
      nodes: { u: n(0, 3, "phone", "App"), s: n(3.5, 3, "server", "API"), d: n(7, 3, "db", "Database", "", { util: 0.95, state: "hot", tag: { text: "40 TB of photos", tone: "bad" } }) },
      edges: [e("u", "s"), e("s", "d")], flows: [f(["u", "s", "d"], "slow", 1.5, { back: true })],
    };
    const good = {
      nodes: { u: n(0, 3, "phone", "App"), s: n(3.5, 3, "server", "API"), d: n(7, 4.8, "db", "Database", "", { tag: { text: "URL + metadata", tone: "good" } }), o: n(7, 1.2, "store", "Object storage", "S3") },
      edges: [e("u", "s"), e("s", "d"), e("u", "o")],
      flows: [f(["u", "s", "d"], "req", 1, { back: true }), f(["u", "o"], "write", 1)],
    };
    BP.L("files", "Keep photos and videos out of the database.", [
      ["problem", "Files in the database", "Big files make the database huge, slow and expensive to back up.", bad, [["DB size", "40 TB", "bad"]],
        { see: "Every photo travels App → API → Database and is stored inside it, so the Database glows hot with 40 TB of photos. Normal queries now compete with huge file reads, and a backup takes days." }],
      ["fix", "Object storage", "Put files in object storage. The database keeps only the URL and details.", good, [["DB size", "50 GB", "good"]],
        { see: "Photos (purple) now go to Object storage such as S3, while the Database keeps a small row with the file's URL, size and owner. The database shrinks from 40 TB to 50 GB.",
          tip: "Object storage has no folders or in-place edits: you put and get whole objects by key. That simplicity is what makes it cheap and nearly limitless." }],
      ["concept", "Upload directly", "The API hands out a short-lived upload link. The file goes straight to storage, not through your servers.",
        W(good, { nodes: { s: { tag: { text: "never sees the bytes", tone: "good" } }, o: { sub: "PUT to signed URL" } }, edges: [e("u", "s", { label: "1. signed URL" }), e("s", "d"), e("u", "o")],
          flows: [f(["u", "s"], "req", 0.6, { back: true }), f(["u", "o"], "write", 1.2)] }),
        { see: "Step 1 is the labelled link: the App asks the API for a signed URL (small orange dots) valid for a few minutes. Step 2: the file goes straight up to Object storage (purple). The API is tagged: it never carries the heavy bytes." }],
      ["concept", "Big files in parts", "Large files upload in parts, several at a time. A failed part is resent alone.",
        W(good, { nodes: { u: { tag: { text: "2 GB video", tone: "plain" } } }, flows: [f(["u", "s"], "req", 0.4, { back: true }), f(["u", "o"], "write", 2.6)],
          viz: [{ type: "grid", box: [9.2, 0.8, 13, 6.4], title: "first 20 of 200 parts", vals: [[1, 2, 3, 4, 5], [6, 7, 8, 9, 10], [11, 12, 13, 14, 15], [16, 17, 18, 19, 20]],
            colors: [["good", "good", "good", "good", "good"], ["good", "good", "good", "good", "bad"], ["orange", "orange", "orange", null, null], [null, null, null, null, null]], hi: [[1, 4, "bad"]] }] }),
        [["Part size", "10 MB"], ["Retry cost", "10 MB", "good"]],
        { see: "The grid shows the video's first 20 parts of 10 MB each: 1–9 are done (green), 11–13 are uploading (orange), and part 10 failed in a tunnel (red) and is being resent alone. Four parts are in flight at once, and nothing else is re-uploaded.",
          tip: "S3 requires multipart for objects over 5 GB and recommends it above about 100 MB." }],
      ["concept", "Process after upload", "Storage fires an event when a file lands. Workers make thumbnails or video sizes in the background.",
        W(good, { nodes: { w: n(10.5, 1.2, "worker", "Workers", "thumbnails, 720p") }, edges: [...good.edges, e("o", "w", "async")],
          flows: [f(["u", "o"], "write", 1), f(["o", "w"], "event", 0.8, { back: true })] }),
        { see: "When a file lands in Object storage it sends an event (blue dots) to Workers. They read the original, write back thumbnails or smaller video versions, and the app shows \"processing\" until they finish." }],
      ["concept", "Serve through a CDN", "Downloads come from edge servers near users.",
        W(good, { nodes: { c: n(3.5, 0.6, "cdn", "CDN") }, edges: [...good.edges, e("u", "c"), e("c", "o")], flows: [f(["u", "c"], "req", 2, { back: true }), f(["u", "s", "d"], "req", 0.6, { back: true })] }),
        { see: "A CDN sits between the App and Object storage. Most downloads (the busiest dots) are answered by the CDN edge near the user, which fetches from storage only the first time.",
          tip: "Keep the bucket private and let only the CDN read it, using signed URLs for paid or private files." }],
      ["insight", "Cheap and durable", "Object storage keeps many copies and costs a fraction of database disk.",
        W(good, { panel: p("Object storage", "package", "~ 99.999999999% durable", "~ cheap cold tiers for old files") }),
        { see: "The final shape: metadata in the Database, bytes in Object storage. Storage copies every file across several data centres, and old files can move to colder, cheaper tiers automatically." }],
    ]);
  }
})();
