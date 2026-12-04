/* Search Technology: how search engines analyze, index, rank and evaluate. */
(() => {
  const { n, e, f, p } = BP.S, W = BP.S.with;
  const v = (c, r, label, sub, x) => n(c, r, "object", label, sub, x);   // a value / cell
  const d = (c, r, label, sub, x) => n(c, r, "doc", label, sub, x);      // a document
  const t = (text, tone = "plain") => ({ tag: { text, tone } });
  const at = (where, panel) => ({ ...panel, at: where });

  // ================================================================ HOW SEARCH WORKS
  const pipe = {
    nodes: { src: n(0, 1.2, "data", "Sources", "pages, products"), an: n(3.4, 1.2, "pipeline", "Analyze"), ix: n(6.8, 1.2, "index", "Index"),
      u: n(0, 5, "user", "Ana"), q: n(3.4, 5, "service", "Query"), rk: n(6.8, 5, "model", "Rank") },
    edges: [e("src", "an"), e("an", "ix"), e("u", "q"), e("q", "ix"), e("ix", "rk"), e("rk", "u", "async")],
    flows: [f(["src", "an", "ix"], "write", 0.6), f(["u", "q", "ix", "rk"], "req", 1)],
  };
  BP.L("search-basics", "The six stages every search engine runs, from collecting text to serving ranked results.", [
    ["problem", "LIKE can't keep up", "A wildcard query like LIKE '%shoe%' reads every row, every time. It can't rank results, and \"shoe\" won't find \"shoes\".", {
      nodes: { q: n(0, 3.2, "app", "Search box", "LIKE '%shoe%'"), db: n(4, 3.2, "db", "Products", "50M rows", { state: "hot", util: 0.95 }) },
      edges: [e("q", "db")], flows: [f(["q", "db"], "slow", 1, { back: true })] },
      [["Rows read", "50M / query", "bad"], ["Time", "≈ 6 s", "bad"]],
      { see: "One search sends the database through all 50 million product rows (slow yellow dots). A normal index can't help, because the word could sit anywhere inside the text.",
        tip: "At 200 searches a second, that's 10 billion row reads a second. No database survives that." }],
    ["context", "Two paths: write and read", "Search engines do the hard work once, when text arrives. Then each query only does cheap lookups.", pipe,
      { see: "The top row is the write path: sources are analyzed and stored in an index (purple dots). The bottom row is the read path: Ana's query hits the index and gets ranked (orange dots).",
        tip: "Elasticsearch, OpenSearch, Solr and Google all follow this same shape." }],
    ["concept", "Crawl and ingest", "First collect the text. A web engine crawls links; a shop streams product updates from its database.",
      W(pipe, { nodes: { src: t("3 docs", "good"), an: { state: "idle" }, ix: { state: "idle" }, u: { state: "idle" }, q: { state: "idle" }, rk: { state: "idle" } },
        flows: [f(["src", "an"], "write", 0.8)], panel: at("br", p("Our 3 documents", "file", "D1  red running shoes", "D2  blue shoes on sale", "D3  how to start running")) }),
      { see: "Only the Sources box is active now. Three tiny documents (in the panel) flow out towards the analyzer; we'll follow them through the whole lesson.",
        tip: "For a shop, ingest is usually change-data-capture from the main database, so edits appear in search within seconds." }],
    ["concept", "Analyze, then index", "Each document is split into clean words, then stored as word → list of documents. That map is the inverted index.",
      W(pipe, { nodes: { an: t("run · shoe · red", "good"), ix: t("shoe → D1, D2", "good"), u: { state: "idle" }, q: { state: "idle" }, rk: { state: "idle" } },
        flows: [f(["src", "an", "ix"], "write", 1)], panel: at("br", p("Inverted index", "search", "red    → D1", "shoe   → D1, D2", "run    → D1, D3", "blue   → D2", "# one list per word")) }),
      { see: "The analyzer turns \"red running shoes\" into the clean words run, shoe and red. The index then records which documents hold each word, like the index at the back of a book.",
        tip: "Building the index is slow and done ahead of time. That's the trade that makes every query fast." }],
    ["concept", "Query, rank, serve", "Ana types \"red shoes\". The engine looks up two short lists, scores the matching documents and returns the best first.",
      W(pipe, { nodes: { src: { state: "idle" }, an: { state: "idle" }, q: t("red · shoe"), ix: t("D1, D2 match", "good"), rk: t("D1 2.1 · D2 0.9", "good") },
        flows: [f(["u", "q", "ix", "rk", "u"], "req", 1)] }), [["Lookups", "2 lists"], ["Latency", "≈ 15 ms", "good"]],
      { see: "The query is cleaned by the same analyzer, then the index returns D1 and D2. The ranker gives D1 a higher score (2.1) because it has both words, so Ana sees D1 first.",
        tip: "The work per query depends on the length of the lists it reads, not on the total number of documents." }],
    ["tradeoff", "Recall vs precision", "Recall: did we find all the good results? Precision: are the results we showed good? Pushing one up often pulls the other down.", {
      nodes: { rel: v(0, 3.2, "Relevant", "10 exist"), ret: v(4, 3.2, "Returned", "8 shown"), hit: v(8, 3.2, "Both", "6 docs", t("6 good hits", "good")) },
      edges: [e("rel", "hit"), e("ret", "hit")], flows: [f(["rel", "hit"], "event", 0.6), f(["ret", "hit"], "event", 0.6)],
      panel: at("bl", p("Scores", "target", "precision = 6 / 8 = 75%", "recall    = 6 / 10 = 60%", "# looser match → recall ↑", "# stricter match → precision ↑")) },
      { see: "Ten documents are truly relevant and the engine shows eight. Six are in both groups. So 6 of 8 shown are good (precision), but 4 good ones were missed (recall).",
        tip: "Stemming and synonyms raise recall; phrases and filters raise precision." }],
    ["insight", "Work early, answer fast", "Search is a pipeline: ingest, analyze, index, query, rank, serve. Heavy work happens at write time so reads stay in milliseconds.",
      W(pipe, { nodes: { ix: t("built once", "good"), rk: t("p99 40 ms", "good") } }),
      { see: "Both paths are running together now. Documents keep flowing into the index while queries flow out of it, and neither waits for the other.",
        tip: "Interview tip: draw these two paths first, then go deeper into whichever stage the interviewer cares about." }],
  ], "Beginner");

  // ================================================================ TEXT ANALYSIS
  const chain = {
    nodes: { raw: d(0, 3.2, "Raw text", "\"Running Shoes!\""), cf: n(3.2, 3.2, "pipeline", "Char filter"), tk: n(6.4, 3.2, "class", "Tokenizer", "", { icon: "scan" }),
      tf: n(9.6, 3.2, "pipeline", "Token filters", "", { icon: "filter" }), out: v(12.8, 3.2, "Tokens", "run · shoe") },
    edges: [e("raw", "cf"), e("cf", "tk"), e("tk", "tf"), e("tf", "out")],
    flows: [f(["raw", "cf", "tk", "tf", "out"], "event", 0.8)],
  };
  const toks = {
    nodes: { in: d(0, 1, "\"Running Shoes for Kids\""), tk: n(5, 1, "class", "Tokenizer", "", { icon: "scan" }),
      a: v(0, 4.4, "Running"), b: v(3, 4.4, "Shoes"), c: v(6, 4.4, "for"), k: v(9, 4.4, "Kids") },
    edges: [e("in", "tk"), e("tk", "a"), e("tk", "b"), e("tk", "c"), e("tk", "k")],
    flows: [f(["in", "tk", "b"], "event", 0.8)],
  };
  BP.L("text-analysis", "How raw text becomes clean, searchable tokens, and why the query must be cleaned the same way.", [
    ["problem", "Strings don't match", "Ana searches \"Running Shoes\". The product says \"red running shoe\". As plain strings, they share nothing exact.", {
      nodes: { q: d(0, 3.2, "Query", "\"Running Shoes\""), doc: d(4, 3.2, "Product", "\"red running shoe\""), m: v(8, 3.2, "Exact match?", "", t("no", "bad")) },
      edges: [e("q", "doc", "cut"), e("doc", "m")], flows: [f(["q", "doc"], "fail", 0.6)] },
      { see: "The query and the product title meet, but the link is cut. Capital letters, plural endings and extra words all stop a plain string comparison.",
        tip: "Users expect \"Shoes\", \"shoe\" and \"SHOES\" to behave the same. That's the analyzer's job." }],
    ["concept", "The analyzer chain", "An analyzer is three steps in a row: char filters tidy the text, a tokenizer splits it, and token filters reshape each word.", chain,
      { see: "\"Running Shoes!\" passes left to right. The char filter strips symbols or HTML, the tokenizer cuts it into words, and the filters turn those words into run and shoe.",
        tip: "In Elasticsearch you can test any analyzer with the _analyze API before you index a single document." }],
    ["concept", "Tokenizers split text", "The tokenizer decides where words start and end. The standard one splits on spaces and punctuation, following Unicode word rules.", toks,
      { see: "One title goes into the tokenizer and comes out as four separate tokens. Each token remembers its position (1, 2, 3, 4), which phrase search uses later.",
        tip: "Tricky cases: \"Wi-Fi\", \"C++\", emails and URLs. Chinese and Japanese have no spaces, so they need dictionary-based tokenizers." }],
    ["concept", "Lowercase, drop stop words", "Lowercasing makes \"Shoes\" equal \"shoes\". Stop-word filters drop very common words like \"for\" and \"the\" that carry little meaning.",
      W(toks, { nodes: { a: { label: "running" }, b: { label: "shoes" }, c: { label: "for", state: "idle", ...t("stop word", "warn") }, k: { label: "kids" } },
        flows: [f(["in", "tk", "a"], "event", 0.8), f(["in", "tk", "k"], "event", 0.8)] }),
      { see: "The same four tokens, now all lowercase. \"for\" is greyed out and tagged as a stop word, so it isn't stored in the index.",
        tip: "Modern engines often keep stop words: BM25 already gives them tiny scores, and phrases like \"to be or not to be\" need them." }],
    ["tradeoff", "Stemming vs lemmatization", "Stemming chops endings by rules: fast, sometimes ugly. Lemmatization looks words up to find the real base form: slower, more accurate.", {
      nodes: { w1: v(0, 1.2, "studies"), st: n(4, 1.2, "class", "Stemmer", "rules"), o1: v(8, 1.2, "studi", "", t("chops suffix", "warn")),
        w2: v(0, 5, "better"), lm: n(4, 5, "class", "Lemmatizer", "dictionary"), o2: v(8, 5, "good", "", t("real word", "good")) },
      edges: [e("w1", "st"), e("st", "o1"), e("w2", "lm"), e("lm", "o2")],
      flows: [f(["w1", "st", "o1"], "event", 0.8), f(["w2", "lm", "o2"], "event", 0.6)] },
      { see: "Top row: the stemmer cuts \"studies\" down to \"studi\". That's not a word, but \"study\" becomes \"studi\" too, so they still match. Bottom row: the lemmatizer knows \"better\" comes from \"good\".",
        tip: "Most search engines use a light stemmer (Porter, Snowball, or Elasticsearch's english analyzer). Too aggressive and \"university\" matches \"universe\"." }],
    ["concept", "Synonyms", "A synonym filter adds related words, so \"sneakers\" also finds products that say \"trainers\" or \"shoes\".", {
      nodes: { w: v(0, 3.2, "sneakers"), sy: n(4, 3.2, "pipeline", "Synonym filter", "", { icon: "book" }), a: v(8, 1.2, "sneaker"), b: v(8, 3.2, "trainer"), c: v(8, 5.2, "shoe") },
      edges: [e("w", "sy"), e("sy", "a"), e("sy", "b"), e("sy", "c")], flows: [f(["w", "sy", "b"], "event", 0.8), f(["w", "sy", "c"], "event", 0.8)] },
      { see: "One word goes in and three come out at the same position. The query now matches any document that uses any of the three words.",
        tip: "Apply synonyms at query time when you can. Changing an index-time synonym list means reindexing everything." }],
    ["concept", "Edge n-grams for autocomplete", "For search-as-you-type, index the start of every word: s, sh, sho, shoe. Then a half-typed prefix is just a normal lookup.", {
      nodes: { w: v(0, 1, "shoe"), g: n(5, 1, "pipeline", "Edge n-gram", "min 1, max 4"), a: v(0, 4.4, "s"), b: v(3, 4.4, "sh"), c: v(6, 4.4, "sho", "", t("user typed", "good")), k: v(9, 4.4, "shoe") },
      edges: [e("w", "g"), e("g", "a"), e("g", "b"), e("g", "c"), e("g", "k")], flows: [f(["w", "g", "c"], "event", 0.8)] },
      [["Index size", "≈ 3× bigger", "warn"]],
      { see: "\"shoe\" is stored as four prefixes. When Ana has typed \"sho\", the engine finds it as an ordinary word, with no scanning.",
        tip: "Use edge n-grams only when indexing. If the query \"sho\" were split too, its \"s\" would match almost everything." }],
    ["insight", "Same analyzer, both sides", "Index and query text must be cleaned the same way. If the index stores \"run\" but the query asks for \"running\", nothing matches.", {
      nodes: { dt: d(0, 1.2, "Document", "\"running shoes\""), ai: n(4, 1.2, "pipeline", "english analyzer"), ix: n(8, 1.2, "index", "Index", "run · shoe"),
        qt: d(0, 5, "Query", "\"Running\""), aq: n(4, 5, "pipeline", "english analyzer"), m: v(8, 5, "run", "", t("match", "good")) },
      edges: [e("dt", "ai"), e("ai", "ix"), e("qt", "aq"), e("aq", "m"), e("m", "ix")],
      flows: [f(["dt", "ai", "ix"], "write", 0.6), f(["qt", "aq", "m", "ix"], "req", 0.8)] },
      { see: "Both the document (top) and the query (bottom) pass through the same english analyzer. They both end up as \"run\", so the lookup meets in the index.",
        tip: "Pick a language analyzer per field: English stems words, German also splits long compound words, and a product code field should not be stemmed at all." }],
  ], "Beginner");

  // ================================================================ INVERTED INDEX
  const postings = {
    nodes: { d1: d(0, 1, "D1", "red running shoes"), d2: d(0, 3.2, "D2", "blue shoes on sale"), d3: d(0, 5.4, "D3", "how to start running"),
      red: v(5.5, 1, "red", "", t("→ 1", "plain")), shoe: v(5.5, 3.2, "shoe", "", t("→ 1, 2", "plain")), run: v(5.5, 5.4, "run", "", t("→ 1, 3", "plain")) },
    edges: [e("d1", "red"), e("d1", "shoe"), e("d1", "run"), e("d2", "shoe"), e("d3", "run")],
    flows: [f(["d1", "shoe"], "write", 0.6), f(["d2", "shoe"], "write", 0.6), f(["d3", "run"], "write", 0.6)],
  };
  const segs = {
    nodes: { w: d(0, 3.2, "New docs"), buf: n(3.4, 3.2, "cache", "Memory buffer"), s: n(7, 3.2, "store", "Segments", "on disk", { count: 3, ...t("immutable", "good") }), q: n(10.6, 3.2, "search", "Search") },
    edges: [e("w", "buf"), e("buf", "s"), e("q", "s")],
    flows: [f(["w", "buf", "s"], "write", 0.8), f(["q", "s"], "req", 0.8, { back: true })],
  };
  BP.L("inverted-index", "The data structure inside every search engine: words mapped to sorted lists of documents.", [
    ["concept", "Word → posting list", "For each word, keep a sorted list of the documents that contain it. That list is called a posting list.", postings,
      { see: "Each document on the left links to the words it contains. On the right, each word keeps its own list of document ids: shoe → 1, 2. A search never reads the documents themselves.",
        tip: "The sorted list of all words is the term dictionary. Lucene keeps it in a compact structure called an FST so lookups are fast." }],
    ["concept", "AND = walk two lists", "For \"red AND shoe\", walk both sorted lists side by side and keep the ids in both. No document is read.", {
      nodes: { s1: v(0, 1.2, "1", "shoe"), s2: v(3, 1.2, "2"), s5: v(6, 1.2, "5"), s9: v(9, 1.2, "9"),
        r1: v(0, 4.6, "1", "red", t("in both", "good")), r5: v(6, 4.6, "5", "", t("in both", "good")), r7: v(9, 4.6, "7") },
      edges: [e("s1", "s2"), e("s2", "s5"), e("s5", "s9"), e("r1", "r5"), e("r5", "r7"), e("s1", "r1", "async"), e("s5", "r5", "async")],
      flows: [f(["s1", "s2", "s5", "s9"], "event", 0.7), f(["r1", "r5", "r7"], "event", 0.7)] },
      [["Cost", "O(n + m)"], ["Result", "D1, D5", "good"]],
      { see: "Two pointers move along the shoe list (top) and the red list (bottom), always advancing the smaller id. Where both lists hold the same id (1 and 5), that document matches.",
        tip: "OR is the same walk but keeps every id. NOT removes ids found in the second list." }],
    ["concept", "Positions for phrases", "To answer \"running shoes\" as a phrase, store where each word appears. A match needs \"shoe\" right after \"run\".", {
      nodes: { q: d(0, 3.2, "Phrase", "\"running shoes\""), run: v(4, 1.2, "run", "", t("D1@2 · D3@4")), shoe: v(4, 5.2, "shoe", "", t("D1@3 · D2@2")), m: v(8.5, 3.2, "D1", "2 then 3", t("phrase match", "good")) },
      edges: [e("q", "run"), e("q", "shoe"), e("run", "m"), e("shoe", "m")], flows: [f(["q", "run", "m"], "req", 0.8), f(["q", "shoe", "m"], "req", 0.8)] },
      { see: "Each posting now carries a position: run is word 2 in D1, shoe is word 3 in D1. Only D1 has them next to each other, so only D1 matches the phrase.",
        tip: "Positions can double the index size. Fields you never phrase-search (like tags) can turn them off." }],
    ["fix", "Skip lists jump ahead", "When a long list meets a short one, don't step one by one. Skip pointers let the walk leap over big runs of ids.", {
      nodes: { k1: v(0, 1.2, "3", "skip level"), k2: v(9, 1.2, "88", "", t("jump", "good")),
        a: v(0, 4.6, "3", "all ids"), b: v(3, 4.6, "17", "", { state: "idle" }), c: v(6, 4.6, "40", "", { state: "idle" }), dd: v(9, 4.6, "88"), z: v(12, 4.6, "130", "", t("target", "good")) },
      edges: [e("k1", "k2", { label: "skip", arrow: true }), e("k1", "a"), e("k2", "dd"), e("a", "b"), e("b", "c"), e("c", "dd"), e("dd", "z")],
      flows: [f(["k1", "k2", "dd", "z"], "event", 0.8)] },
      [["Short list", "10 ids"], ["Long list", "1M ids"], ["Steps", "≈ 200 not 1M", "good"]],
      { see: "We need id 130. The top row is a sparse skip level: from 3 it jumps straight to 88, skipping 17 and 40 (greyed). Then it steps to 130.",
        tip: "Lucene stores skip data every 128 ids or so, in several levels, much like a skip list." }],
    ["concept", "Compress: delta + varint", "Store the gap between sorted ids, not the ids. Gaps are small numbers, and small numbers fit in one byte.", {
      nodes: { raw: v(0, 3.2, "Ids", "1000 1003 1010 1100"), dl: n(3.6, 3.2, "class", "Delta"), gp: v(7.2, 3.2, "Gaps", "1000 3 7 90"), vb: n(10.8, 3.2, "class", "Varint", "7 bits / byte") },
      edges: [e("raw", "dl"), e("dl", "gp"), e("gp", "vb")], flows: [f(["raw", "dl", "gp", "vb"], "event", 0.8)] },
      [["Plain ints", "16 bytes"], ["Delta + varint", "5 bytes", "good"]],
      { see: "Four sorted ids become one starting id plus three tiny gaps. Varint stores each number in as few bytes as it needs: 3, 7 and 90 take one byte each, 1000 takes two.",
        tip: "Real engines pack blocks of 128 gaps with bit-packing (Lucene's FOR) because it decodes very fast. Smaller lists also fit in the OS page cache." }],
    ["concept", "Segments", "New documents collect in memory, then get written as a small segment file that is never changed. A search reads all segments.", segs,
      [["Segments", "many small"], ["Writes", "append only", "good"]],
      { see: "New documents (purple) land in a memory buffer and are flushed to disk as a new segment. The search box asks every segment and merges what they return.",
        tip: "This is Lucene's design, used by Elasticsearch, OpenSearch and Solr. It's the same idea as an LSM tree in databases." }],
    ["concept", "Deletes and merging", "A segment can't change, so a delete just marks the doc as dead. An update is a delete plus an add. Merges clean up later.", {
      nodes: { a: n(0, 1, "store", "Segment 1", "10k docs"), b: n(0, 3.2, "store", "Segment 2", "", t("2 deleted", "warn")), c: n(0, 5.4, "store", "Segment 3", "8k docs"),
        m: n(4.4, 3.2, "worker", "Merge"), big: n(8.6, 3.2, "store", "Segment 4", "big", t("deletes gone", "good")) },
      edges: [e("a", "m"), e("b", "m"), e("c", "m"), e("m", "big")], flows: [f(["a", "m", "big"], "write", 0.6), f(["b", "m", "big"], "write", 0.6), f(["c", "m", "big"], "write", 0.6)] },
      { see: "Three small segments, one with deleted docs, stream into a background merge. Out comes one bigger segment with the dead documents finally removed.",
        tip: "Heavy updates mean lots of dead docs and lots of merge I/O. Watch the deleted-docs ratio in production." }],
    ["insight", "Why immutable wins", "Files that never change need no locks, cache well and compress tightly. The cost is merge work and a short delay before new docs show up.",
      W(segs, { panel: at("bl", p("Immutable segments", "layers", "~ readers need no locks", "~ cache and compress well", "! merges use disk I/O", "! deletes linger till merge")) }),
      { see: "The same write and read paths as before, with the trade-offs listed in the panel. Writers only ever add files, so readers never wait for them.",
        tip: "Interview line: sorted terms, compressed posting lists, immutable segments, background merges." }],
  ], "Intermediate");

  // ================================================================ BM25
  const tfidf = {
    nodes: { a: d(0, 3.2, "Doc A", "red ×1 · shoe ×3"), b: d(4.2, 3.2, "Doc B", "red ×2"), c: d(8.4, 3.2, "Doc C", "shoe ×10") },
    edges: [], flows: [],
  };
  BP.L("ranking-bm25", "How engines score how well a document matches a query, with worked numbers.", [
    ["problem", "500 matches, which first?", "The index finds every document with \"red shoe\". Now it must sort them, so the best ones land in the top 10.", {
      nodes: { q: n(0, 3.2, "app", "\"red shoe\""), ix: n(4, 3.2, "index", "Index"), r: d(8, 3.2, "Matches", "unsorted", { count: 3, ...t("500 docs", "warn") }) },
      edges: [e("q", "ix"), e("ix", "r")], flows: [f(["q", "ix", "r"], "req", 1)] },
      { see: "The query goes to the index and 500 matching documents come back in no useful order. A relevance score per document decides the order.",
        tip: "Users rarely look past the first page, so the top 10 is all that really matters." }],
    ["concept", "Term frequency (TF)", "A document that says \"shoe\" three times is probably more about shoes than one that says it once.", {
      nodes: { a: d(0, 3.2, "Doc A", "shoe ×3", t("tf = 3", "good")), b: d(4.2, 3.2, "Doc B", "shoe ×1", t("tf = 1")) }, edges: [], flows: [] },
      { see: "Two documents both contain \"shoe\". Doc A uses it three times, so its term frequency (tf) is 3 and it looks more relevant than Doc B.",
        tip: "TF alone is easy to game: just repeat the word. Hold that thought." }],
    ["concept", "Rare words matter more", "\"the\" is in almost every document, so it tells us nothing. Inverse document frequency (IDF) gives rare words more weight.", {
      nodes: { r: v(0, 3.2, "red", "in 10 docs", t("idf 2.0", "good")), s: v(4.2, 3.2, "shoe", "in 100 docs", t("idf 1.0")), th: v(8.4, 3.2, "the", "in 990 docs", t("idf ≈ 0", "bad")) },
      edges: [], flows: [], panel: at("bl", p("IDF", "chart", "idf = log10(N / df)", "N = 1,000 docs", "red  log10(100) = 2", "shoe log10(10)  = 1")) },
      { see: "Out of 1,000 documents, \"red\" appears in only 10, so it gets weight 2. \"shoe\" is in 100 (weight 1). \"the\" is in 990, so its weight is almost zero.",
        tip: "df means document frequency: how many documents contain the word at least once." }],
    ["problem", "TF-IDF can be gamed", "TF-IDF multiplies the two: tf × idf for each query word, then adds. A page that repeats \"shoe\" ten times wins.",
      W(tfidf, { nodes: { a: t("1×2 + 3×1 = 5"), b: t("2×2 = 4"), c: { state: "warn", ...t("10×1 = 10", "bad") } } }),
      { see: "Each tag is the TF-IDF score. Doc A has both words and should win, but Doc C just repeats \"shoe\" ten times and scores 10, double Doc A.",
        tip: "Score = sum over query words of tf × idf. Here red has idf 2 and shoe has idf 1." }],
    ["fix", "BM25 saturates TF", "BM25 bends the TF curve: each extra repeat adds less. With k1 = 1.2, ten repeats are worth only about twice one mention.",
      W(tfidf, { nodes: { a: t("2.0 + 1.57 = 3.57", "good"), b: t("1.38 × 2 = 2.75"), c: t("1.96 × 1 = 1.96") },
        panel: at("br", p("TF part of BM25", "trend", "tf·(k1+1) / (tf+k1)", "tf 1  → 1.00", "tf 3  → 1.57", "tf 10 → 1.96")) }),
      [["Winner", "Doc A", "good"]],
      { see: "The same three documents, now scored with BM25. Each word's tf is first squashed by the formula in the panel, then multiplied by idf. Doc A, which has both words, comes out on top.",
        tip: "k1 = 1.2 is the usual default; k1 = 0 ignores TF." }],
    ["concept", "Length normalization (b)", "One mention in a 10-word title means more than one mention in a 2,000-word article. BM25 lowers scores for longer-than-average documents.", {
      nodes: { s: d(0, 3.2, "Short doc", "half avg length", t("score 1.26", "good")), l: d(5, 3.2, "Long doc", "4× avg length", t("score 0.45", "warn")) },
      edges: [], flows: [], panel: at("bl", p("With b = 0.75, tf = 1", "ruler", "K = k1·(1−b + b·len/avg)", "short: K = 0.75", "long:  K = 3.9", "score = 2.2 / (1 + K)")) },
      { see: "Both documents mention \"shoe\" once. The short one keeps a score of 1.26, the long one drops to 0.45, because a long document mentions many things by chance.",
        tip: "b = 0 turns length normalization off; b = 1 applies it fully. 0.75 is the standard default." }],
    ["concept", "Field boosts", "A match in the title usually matters more than one in the description. Boost the title field, for example ×3.", {
      nodes: { q: n(0, 3.2, "app", "\"red shoe\""), ti: v(4.2, 1.2, "title", "BM25 2.4", t("× 3 = 7.2", "good")), bo: v(4.2, 5.2, "body", "BM25 1.1", t("× 1 = 1.1")), s: v(8.6, 3.2, "Total", "8.3") },
      edges: [e("q", "ti"), e("q", "bo"), e("ti", "s"), e("bo", "s")], flows: [f(["q", "ti", "s"], "req", 0.8), f(["q", "bo", "s"], "req", 0.6)] },
      { see: "The query is scored separately against the title and the body. The title's score is tripled, then both are added into a total of 8.3.",
        tip: "Each field has its own term statistics and average length, so BM25 is computed per field before boosting." }],
    ["insight", "BM25 is the baseline", "BM25 = IDF × saturated TF × length normalization, summed over query words. It is the default in Lucene, Elasticsearch and OpenSearch.", {
      nodes: { q: n(0, 3.2, "app", "Query"), b: n(4, 3.2, "class", "BM25", "k1 1.2 · b 0.75"), o: n(8, 3.2, "monitor", "Ranked list", "", t("A · B · C", "good")) },
      edges: [e("q", "b"), e("b", "o")], flows: [f(["q", "b", "o"], "req", 1)],
      panel: at("bl", p("BM25 per word", "code", "idf ×", "  tf·(k1+1)", "  ──────────────", "  tf + k1·(1−b+b·L/avgL)")) },
      { see: "A query goes into BM25 with the two default knobs and comes out as a ranked list. The full per-word formula is in the panel.",
        tip: "Real systems add popularity, freshness or a learned model on top of BM25." }],
  ], "Intermediate");

  // ================================================================ QUERY UNDERSTANDING
  BP.L("query-understanding", "Fixing typos, completing prefixes and working out what the user actually means before searching.", [
    ["context", "Queries are messy", "People type fast and loosely: \"nike runing shoes under 5000\". The engine should fix, expand and understand that before it searches.", {
      nodes: { u: n(0, 3.2, "user", "Ana"), q: d(4, 3.2, "Raw query", "nike runing shoes…", t("typo + price", "warn")), qu: n(8, 3.2, "pipeline", "Understanding"), ix: n(12, 3.2, "index", "Search") },
      edges: [e("u", "q"), e("q", "qu"), e("qu", "ix")], flows: [f(["u", "q", "qu", "ix"], "req", 0.8)] },
      { see: "Ana's query passes through a query-understanding step before it reaches the index. That step is what the rest of this lesson unpacks.",
        tip: "About 10–15% of search queries contain a spelling mistake." }],
    ["concept", "Edit distance", "Count the single-letter edits (insert, delete, swap, change) that turn one word into another. \"runing\" → \"running\" is one insert.", {
      nodes: { a: v(0, 3.2, "runing"), op: n(4, 3.2, "class", "Levenshtein", "insert 'n'"), b: v(8, 3.2, "running", "", t("distance 1", "good")) },
      edges: [e("a", "op"), e("op", "b")], flows: [f(["a", "op", "b"], "event", 0.8)],
      panel: at("bl", p("Fuzzy query", "code", "\"runing\"~1 → running", "\"shoos\"~1  → shoes", "# 1 edit short, 2 edits long")) },
      { see: "\"runing\" is one inserted letter away from \"running\", so a fuzzy query allowing one edit finds it. The panel shows the usual limits.",
        tip: "Lucene walks the term dictionary with a small automaton of all words within 2 edits, so it never checks every word." }],
    ["concept", "Did you mean?", "Spell correction makes candidates within 1–2 edits, then picks the one people search most. Common beats close.", {
      nodes: { q: v(0, 3.2, "shoos"), c1: v(4.5, 1, "shoes", "", t("90k searches", "good")), c2: v(4.5, 3.2, "shoots", "", t("12k searches")), c3: v(4.5, 5.4, "shoo", "", t("40 searches", "warn")), o: n(9, 3.2, "app", "Did you mean", "shoes?") },
      edges: [e("q", "c1"), e("q", "c2"), e("q", "c3"), e("c1", "o")], flows: [f(["q", "c1", "o"], "req", 0.8)] },
      { see: "\"shoos\" has three neighbours one edit away. \"shoes\" is searched far more often, so it wins and is offered as the correction.",
        tip: "Query logs are the best spelling dictionary: they show both common typos and what people searched next." }],
    ["concept", "Autocomplete with a trie", "A trie stores words letter by letter, so all words with prefix \"sh\" sit under one branch. Keep the top few completions at each node.", {
      nodes: { s: v(0, 3.2, "s"), h: v(3, 3.2, "sh", "", t("user typed", "good")), o: v(6, 1.2, "sho"), i: v(6, 5.2, "shi"),
        oe: v(9.5, 1.2, "shoes", "", t("12k / day", "good")), rt: v(9.5, 5.2, "shirt", "", t("8k / day")) },
      edges: [e("s", "h"), e("h", "o"), e("h", "i"), e("o", "oe"), e("i", "rt")], flows: [f(["s", "h", "o", "oe"], "event", 0.8), f(["s", "h", "i", "rt"], "event", 0.6)] },
      [["Lookup", "O(prefix length)", "good"], ["Budget", "< 50 ms", "warn"]],
      { see: "Ana has typed \"sh\". From that node, the branches lead to \"shoes\" and \"shirt\". The most popular completions are stored right at the \"sh\" node, so no deep walk is needed.",
        tip: "Lucene's suggesters use an FST, a trie that also shares common endings, so millions of phrases fit in a few MB of memory." }],
    ["concept", "Query expansion", "Add related terms to catch more good results: \"tv\" also searches \"television\". Weight the added terms lower than the original.", {
      nodes: { q: v(0, 3.2, "tv"), ex: n(4, 3.2, "pipeline", "Expander", "synonyms, embeddings"), o: v(8.5, 3.2, "tv OR television", "", t("television × 0.5")) },
      edges: [e("q", "ex"), e("ex", "o")], flows: [f(["q", "ex", "o"], "event", 0.8)] },
      { see: "The short query goes into the expander and comes out with an extra term. The original word keeps full weight; the added one counts half.",
        tip: "Expand carefully: \"apple\" → \"fruit\" is great for a grocery store and terrible for an electronics shop." }],
    ["concept", "Intent classification", "A small model guesses what kind of query this is: a product category, a brand, a question, or a site to navigate to.", {
      nodes: { q: d(0, 3.2, "Query", "running shoes…"), m: n(4, 3.2, "model", "Intent model"), a: v(8.5, 1.2, "Shoes", "category", t("0.92", "good")), b: v(8.5, 3.2, "Brand page", "", t("0.05")), c: v(8.5, 5.2, "Question", "", t("0.03")) },
      edges: [e("q", "m"), e("m", "a"), e("m", "b", "off"), e("m", "c", "off")], flows: [f(["q", "m", "a"], "req", 0.8)] },
      { see: "The query goes into the intent model, which gives a probability for each kind. \"Shoes\" wins with 0.92, so the search is sent to the shoe category.",
        tip: "Intent decides routing: product grid, help article, store locator, or a direct answer box." }],
    ["insight", "Entities become filters", "Entity recognition pulls out brand, category and price, turning loose words into a structured query that filters and scores precisely.", {
      nodes: { q: d(0, 3.2, "Query", "nike running shoes…"), ner: n(4, 3.2, "model", "Entity model"), b: v(8.5, 1.2, "brand", "nike"), c: v(8.5, 3.2, "category", "running shoes"), pr: v(8.5, 5.2, "price", "< 5000") },
      edges: [e("q", "ner"), e("ner", "b"), e("ner", "c"), e("ner", "pr")], flows: [f(["q", "ner", "c"], "req", 0.8), f(["q", "ner", "pr"], "req", 0.6)],
      panel: at("br", p("Rewritten query", "code", "filter brand = nike", "filter price < 5000", "match  \"running shoe\"", "~ typo fixed: runing")) },
      { see: "The entity model labels each part of the query. Brand and price become exact filters, and only \"running shoes\" is left for text scoring, as the panel shows.",
        tip: "Without this step, \"5000\" would be searched as a word and match product codes instead of acting as a price cap." }],
  ], "Intermediate");

  // ================================================================ FACETS
  const facet = {
    nodes: { r: d(0, 3.2, "Results", "\"shoes\"", t("245 hits")), ag: n(4, 3.2, "worker", "Aggregation", "terms: brand"),
      a: v(8.5, 1.2, "Nike", "", t("120", "good")), b: v(8.5, 3.2, "Adidas", "", t("85")), c: v(8.5, 5.2, "Puma", "", t("40")) },
    edges: [e("r", "ag"), e("ag", "a"), e("ag", "b"), e("ag", "c")], flows: [f(["r", "ag", "a"], "event", 0.8), f(["r", "ag", "b"], "event", 0.6), f(["r", "ag", "c"], "event", 0.4)],
  };
  BP.L("faceted-search", "Filters, sidebar counts, sorting and paging: the parts of search that aren't about relevance.", [
    ["concept", "Filters vs scoring", "Text clauses ask \"how well does it match?\" and give a score. Filters ask \"yes or no?\" and never change the score.", {
      nodes: { q: n(0, 3.2, "app", "Search", "shoes · Nike · size 9"), m: v(4.5, 1.2, "match: shoes", "", t("scored", "good")), fl: v(4.5, 5.2, "filter: Nike, 9", "", t("yes / no")), o: n(9, 3.2, "monitor", "Results", "38 hits") },
      edges: [e("q", "m"), e("q", "fl"), e("m", "o"), e("fl", "o")], flows: [f(["q", "m", "o"], "req", 0.8), f(["q", "fl", "o"], "event", 0.8)] },
      { see: "One search splits into two parts. The text part scores documents (orange); the filter part just keeps or drops them (blue). Only documents passing both are shown.",
        tip: "In Elasticsearch, put exact conditions in bool.filter, not bool.must. They skip scoring and can be cached." }],
    ["concept", "Facets show counts", "Facets are the sidebar counts: Nike (120), Adidas (85). An aggregation groups the matching documents by a field and counts each group.", facet,
      { see: "All 245 matching documents flow into a terms aggregation on the brand field. Out come three buckets with their counts, ready for the sidebar.",
        tip: "Facets also do ranges (price 0–999, 1000–2999) and averages, all in the same request as the search." }],
    ["concept", "Doc values: columns", "Counting needs doc → brand, the reverse of the inverted index. Doc values store each field as a column on disk, one value per doc.", {
      nodes: { h: v(0, 3.2, "brand column", "doc values"), a: v(4, 1, "D1", "Nike"), b: v(4, 3.2, "D2", "Puma"), c: v(4, 5.4, "D3", "Nike"), ag: n(8.5, 3.2, "worker", "Count", "", t("Nike 2 · Puma 1", "good")) },
      edges: [e("h", "a"), e("h", "b"), e("h", "c"), e("a", "ag"), e("b", "ag"), e("c", "ag")], flows: [f(["a", "ag"], "event", 0.7), f(["b", "ag"], "event", 0.7), f(["c", "ag"], "event", 0.7)] },
      { see: "The brand column lists one value per document, in doc-id order. The counter reads straight down it, which is fast because the values sit side by side.",
        tip: "This is a column store, like the ones analytics databases use. Text fields don't have doc values by default; use a keyword field for facets." }],
    ["fix", "Filter caching", "Common filters like in_stock = true are saved as a bitset per segment, one bit per document. The next query reuses it for free.", {
      nodes: { q: n(0, 3.2, "app", "Next query"), c: n(4, 3.2, "cache", "Filter cache", "in_stock = true", t("bits 1 0 1 1 …", "good")), s: n(8.5, 3.2, "store", "Segment", "", { count: 2 }) },
      edges: [e("q", "c"), e("c", "s", "async")], flows: [f(["q", "c"], "req", 1, { back: true })] },
      [["Cache hit", "≈ 0.1 ms", "good"], ["Recompute", "≈ 20 ms", "warn"]],
      { see: "The query finds the filter already worked out in the cache and doesn't touch the segment. Because segments never change, the cached bits stay valid until a merge.",
        tip: "Filters with \"now\" in them (last 1 hour) change every millisecond and never hit the cache. Round them: now/h." }],
    ["concept", "Sorting by a field", "Sorting by price or date skips relevance and reads the field's doc values. Each shard keeps only its top 10 while it scans.", {
      nodes: { q: n(0, 3.2, "app", "Sort", "price ascending"), dv: v(4, 3.2, "price column", "doc values"), o: n(8.5, 3.2, "monitor", "Top 10", "", t("₹499 first", "good")) },
      edges: [e("q", "dv"), e("dv", "o")], flows: [f(["q", "dv", "o"], "req", 0.8)] },
      { see: "The sort request reads the price column for the matching documents and keeps a small top-10 heap. The cheapest shoe, ₹499, comes out first.",
        tip: "Add a tie-breaker field (like product id) so results with the same price keep a stable order between pages." }],
    ["problem", "Deep pages are costly", "Page 1,000 means from = 9,990. Every shard must return its top 10,000, and the coordinator sorts all of them to keep 10.", {
      nodes: { u: n(0, 3.2, "user", "Page 1000"), co: n(4, 3.2, "server", "Coordinator", "", { state: "hot" }), s: n(8.5, 3.2, "index", "Shards", "", { count: 5, state: "warn", ...t("10k hits each", "bad") }) },
      edges: [e("u", "co"), e("co", "s")], flows: [f(["u", "co", "s"], "slow", 1, { back: true })] },
      [["Hits moved", "50,000", "bad"], ["Kept", "10"]],
      { see: "The coordinator asks five shards for their top 10,000 each (slow dots), then sorts 50,000 hits just to show 10. Memory and time grow with the page number.",
        tip: "Elasticsearch blocks from + size beyond 10,000 by default (index.max_result_window)." }],
    ["fix", "search_after", "Instead of skipping, pass the last result's sort values. Each shard returns only the next 10 after that point.", {
      nodes: { u: n(0, 3.2, "user", "Next page"), cur: v(4, 3.2, "Cursor", "price 4999 · id 812"), s: n(8.5, 3.2, "index", "Shards", "", { count: 5, state: "ok", ...t("10 hits each", "good") }) },
      edges: [e("u", "cur"), e("cur", "s")], flows: [f(["u", "cur", "s"], "req", 1, { back: true })] },
      [["Hits moved", "50", "good"], ["Cost", "same on page 1 and 1000", "good"]],
      { see: "The request carries a cursor: the price and id of the last item already shown. Each shard jumps straight past it, so page 1,000 costs the same as page 2.",
        tip: "Pair search_after with a point-in-time (PIT) so new writes don't shift results between pages. You lose \"jump to page 57\", which users rarely need." }],
  ], "Intermediate");

  // ================================================================ PAGERANK
  const web = {
    nodes: { a: n(0, 1.2, "browser", "Page A"), b: n(0, 5.2, "browser", "Page B"), c: n(6, 3.2, "browser", "Page C") },
    edges: [e("a", "b", { arrow: true }), e("a", "c", { arrow: true }), e("b", "c", { arrow: true }), e("c", "a", { arrow: true })],
    flows: [f(["a", "b", "c", "a"], "event", 0.6)],
  };
  const pr = (A, B, C, panel, tones = ["plain", "plain", "plain"]) => W(web, { nodes: { a: t("PR " + A, tones[0]), b: t("PR " + B, tones[1]), c: t("PR " + C, tones[2]) }, panel });
  BP.L("pagerank", "How the link structure of the web says which pages matter, worked through on three pages.", [
    ["context", "The web is a graph", "Pages are nodes and links are arrows. A link from A to C is like A voting for C.", W(web, { flows: [f(["a", "c"], "event", 0.6), f(["b", "c"], "event", 0.6)] }),
      { see: "Three pages link to each other: A → B, A → C, B → C and C → A. Page C receives two links (dots flowing in), so it looks the most popular.",
        tip: "Before PageRank (1998), engines ranked mostly on page text, which was easy to stuff with keywords." }],
    ["concept", "The random surfer", "Picture someone clicking random links forever. A page's PageRank is the share of time they spend on it.",
      W(web, { nodes: { a: t("400 visits", "good"), b: t("200 visits", "warn"), c: t("400 visits", "good") },
        viz: [{ type: "bars", box: [8.4, 0.8, 13, 6.4], title: "visits per 1,000 clicks", items: [{ label: "A", v: 400, tone: "blue" }, { label: "B", v: 200, tone: "amber" }, { label: "C", v: 400, tone: "blue" }], max: 500 }] }),
      { see: "The dot wanders A → B → C → A, always following a link out of the current page. The bars count where the surfer was over 1,000 clicks: A and C get 400 visits each, B only 200, because B is reached by just half of A's clicks.",
        tip: "A vote from a high-ranked page is worth more, because the surfer is there more often to follow it." }],
    ["concept", "Damping: 0.85", "85% of the time the surfer follows a link; 15% of the time they jump to a random page. This stops them getting stuck.",
      W(web, { nodes: { j: n(2.6, 3.2, "scheduler", "Random jump", "15% of clicks", { icon: "refresh" }) },
        edges: [...web.edges, e("j", "a", { style: "async", arrow: true }), e("j", "b", { style: "async", arrow: true }), e("j", "c", { style: "async", arrow: true })],
        flows: [f(["a", "b", "c", "a"], "event", 0.6), f(["j", "a"], "slow", 0.25), f(["j", "b"], "slow", 0.25), f(["j", "c"], "slow", 0.25)],
        panel: at("br", p("PageRank formula", "code", "PR(p) = (1−d)/N", "  + d · Σ PR(q)/out(q)", "d = 0.85, N = 3", "# q: pages linking to p")) }),
      { see: "A Random jump node now sits in the middle with dashed lines to all three pages. 85% of clicks still follow links (blue dots); 15% teleport to any page (slow yellow dots), which gives every page a small base share of 0.05.",
        tip: "Without the jump, a page with no out-links (a dead end) would trap the surfer and soak up all the rank." }],
    ["concept", "Round 1", "Start every page at 1/3. Then each page collects shares from pages that link to it, plus the base 0.05.",
      pr("0.333", "0.192", "0.475", at("br", p("Round 1", "list", "base = 0.15/3 = 0.05", "A ← C: 0.05+.85×.333", "B ← A/2: 0.05+.85×.167", "C ← A/2 + B", "# sum stays 1.0")), ["plain", "warn", "good"]),
      { see: "A splits its 0.333 between B and C; B gives all of its share to C; C gives all of its share to A. C collects from two pages, so it jumps to 0.475.",
        tip: "Add the three numbers: they always sum to 1. Rank is passed around, never created." }],
    ["concept", "Round 2", "Repeat with the new numbers. A now inherits C's big score, so A rises and C falls back a little.",
      pr("0.454", "0.192", "0.355", at("br", p("Round 2", "list", "A = 0.05+.85×0.475", "B = 0.05+.85×0.333/2", "C = 0.05+.85×(.167+.192)")), ["good", "warn", "plain"]),
      { see: "Each page's tag shows its score after round 2. The rank swings around as it flows along the links, but the swings get smaller each round." }],
    ["insight", "Converged", "After about 20 rounds the numbers stop moving. C and A end up close at the top; B, with one weak in-link, is last.",
      pr("0.39", "0.21", "0.40", null, ["good", "warn", "good"]), [["Rounds", "≈ 20"], ["Top page", "C", "good"]],
      { see: "These are the final, stable scores. C has two in-links, A has one strong in-link from C, and B only gets half of A's share.",
        tip: "The web graph has billions of nodes, so this iteration runs as a big batch job (Google originally used MapReduce)." }],
    ["concept", "Crawling politely", "A crawler pulls URLs from a frontier queue, fetches pages and adds the new links it finds. It obeys robots.txt and rate-limits each site.", {
      nodes: { fr: n(0, 3.2, "queue", "Frontier", "URLs to visit"), fe: n(4, 3.2, "worker", "Fetchers", "", { count: 3 }), site: n(8.4, 1.2, "cdn", "shop.com", "", t("1 req / s", "warn")), seen: n(8.4, 5.2, "cache", "Seen URLs", "dedupe") },
      edges: [e("fr", "fe"), e("fe", "site"), e("fe", "seen"), e("seen", "fr", "async")],
      flows: [f(["fr", "fe", "site"], "req", 0.6, { back: true }), f(["fe", "seen", "fr"], "write", 0.6)] },
      { see: "Fetchers take URLs from the frontier and politely request pages from each site. New links are checked against the seen set, and only unseen ones go back into the frontier.",
        tip: "Group the frontier by host, so one site is never hit by many fetchers at once. Recrawl news sites often and static pages rarely." }],
    ["problem", "Link spam", "If links are votes, spammers fake votes: link farms of thousands of junk pages all point at one target.", {
      nodes: { f: n(0, 3.2, "browser", "Link farm", "1,000 fake pages", { count: 3, state: "warn" }), tg: n(4.5, 3.2, "browser", "Spam page", "", { state: "hot", ...t("PR inflated", "bad") }), g: n(9, 3.2, "sandbox", "Spam detection") },
      edges: [e("f", "tg"), e("tg", "g", "cut")], flows: [f(["f", "tg"], "fail", 1.2)] },
      { see: "A thousand junk pages all link to one spam page, pumping up its rank (red dots). Detection cuts it off before it can reach search results.",
        tip: "Defences include rel=\"nofollow\" links, TrustRank (rank flowing out from trusted seed sites) and spotting dense link clusters. Today PageRank is just one of hundreds of signals." }],
  ], "Intermediate");

  // ================================================================ DISTRIBUTED SEARCH
  const clus = {
    nodes: { co: n(0, 3.2, "server", "Coordinator"), s0: n(5, 1, "index", "Shard 0"), s1: n(5, 3.2, "index", "Shard 1"), s2: n(5, 5.4, "index", "Shard 2"),
      r0: n(9.5, 1, "replica", "Replica 0"), r1: n(9.5, 3.2, "replica", "Replica 1"), r2: n(9.5, 5.4, "replica", "Replica 2") },
    edges: [e("co", "s0"), e("co", "s1"), e("co", "s2"), e("s0", "r0", "async"), e("s1", "r1", "async"), e("s2", "r2", "async")],
    flows: [f(["co", "s0"], "req", 1, { back: true }), f(["co", "s1"], "req", 1, { back: true }), f(["co", "s2"], "req", 1, { back: true })],
  };
  BP.L("distributed-search", "How a search cluster splits an index across machines and still answers in milliseconds.", [
    ["problem", "One machine isn't enough", "2 TB of index won't fit one server's memory, and 5,000 queries a second will melt its CPUs.", {
      nodes: { u: n(0, 3.2, "users", "Users", "5k queries/s"), s: n(4.5, 3.2, "index", "One node", "2 TB index", { state: "hot", util: 0.98 }) },
      edges: [e("u", "s")], flows: [f(["u", "s"], "slow", 2, { back: true })] }, [["p99", "2 s", "bad"], ["RAM", "64 GB of 2 TB", "bad"]],
      { see: "All users hit one search node holding the whole index. It's red-hot and most of its index can't stay in memory, so every query waits on disk.",
        tip: "Search is memory-hungry: the OS page cache should hold the hot parts of the index." }],
    ["concept", "Shards split the index", "Cut the index into shards. Each document goes to one shard, chosen by hash(id) % number of shards.", {
      nodes: { dd: d(0, 3.2, "Doc id 42"), rt: n(4, 3.2, "lb", "Router", "hash(42) % 3 = 0"), s0: n(8.5, 1, "index", "Shard 0", "", t("doc 42", "good")), s1: n(8.5, 3.2, "index", "Shard 1"), s2: n(8.5, 5.4, "index", "Shard 2") },
      edges: [e("dd", "rt"), e("rt", "s0"), e("rt", "s1", "off"), e("rt", "s2", "off")], flows: [f(["dd", "rt", "s0"], "write", 0.8)] },
      { see: "Document 42 goes through the router, which hashes its id and picks shard 0. Each shard is a complete small index (a Lucene index) on its own.",
        tip: "Elasticsearch, OpenSearch and Solr all work this way. The shard count is fixed at index creation, so changing it means reindexing or splitting." }],
    ["concept", "Replicas for safety and reads", "Each shard has a copy on another machine. If a node dies, its replica takes over, and both copies can serve searches.", clus,
      [["Primaries", "3"], ["Read capacity", "×2", "good"]],
      { see: "Each shard on the middle column is copied to a replica on the right (dotted lines). Writes go to the primary first, then to its replica.",
        tip: "Replicas add query throughput; shards add data capacity." }],
    ["concept", "Scatter-gather", "The coordinator sends the query to one copy of every shard. Each returns its own top 10, and the coordinator merges them into the global top 10.",
      W(clus, { nodes: { s0: t("top 10"), s1: t("top 10"), s2: t("top 10"), co: t("merge 30 → 10", "good") } }),
      { see: "The same query fans out to all three shards at once (orange dots) and their answers come back. The coordinator merge-sorts 30 hits by score and keeps the best 10.",
        tip: "Any node can be the coordinator. Busy clusters often use dedicated coordinating nodes so data nodes only search." }],
    ["concept", "Query, then fetch", "Phase one returns only ids and scores. Phase two fetches the full documents for just the final 10, so little data crosses the network.", {
      nodes: { co: n(0, 3.2, "server", "Coordinator"), s: n(5, 1.2, "index", "Shards", "", { count: 3, ...t("1: ids + scores") }), fe: n(5, 5.2, "store", "Shards", "", { count: 2, ...t("2: fetch 10 docs", "good") }) },
      edges: [e("co", "s"), e("co", "fe")], flows: [f(["co", "s"], "req", 1, { back: true }), f(["co", "fe"], "event", 0.6, { back: true })] },
      [["Phase 1", "30 ids"], ["Phase 2", "10 docs", "good"]],
      { see: "First the coordinator asks every shard for ids and scores only (top). Then it asks only the shards that hold the winning 10 for their full text (bottom).",
        tip: "Without the split, each shard would send 10 full documents, and 20 of the 30 would be thrown away." }],
    ["concept", "Custom routing", "Route by a key such as tenant id, so all of a tenant's documents sit on one shard. Their searches then hit 1 shard, not all of them.", {
      nodes: { q: n(0, 3.2, "app", "Tenant 7", "routing = 7"), s0: n(5, 1, "index", "Shard 0", "", { state: "idle" }), s1: n(5, 3.2, "index", "Shard 1", "", t("tenant 7", "good")), s2: n(5, 5.4, "index", "Shard 2", "", { state: "idle" }) },
      edges: [e("q", "s0", "off"), e("q", "s1"), e("q", "s2", "off")], flows: [f(["q", "s1"], "req", 1, { back: true })] },
      { see: "The query carries routing value 7, so it goes straight to shard 1 and skips the others (greyed out). That's one third of the work.",
        tip: "Watch out for one giant tenant making its shard hot. Big tenants may need their own index." }],
    ["concept", "Near-real-time refresh", "New writes sit in a memory buffer and a log (translog). Every second a refresh turns the buffer into a searchable segment.", {
      nodes: { w: d(0, 3.2, "Write"), buf: n(4, 1.2, "cache", "Buffer", "", t("not searchable", "warn")), tl: n(4, 5.2, "store", "Translog", "for crash safety"), sg: n(8.5, 1.2, "store", "New segment", "", t("visible ≈ 1 s", "good")) },
      edges: [e("w", "buf"), e("w", "tl"), e("buf", "sg", { label: "refresh", arrow: true })], flows: [f(["w", "buf", "sg"], "write", 0.8), f(["w", "tl"], "write", 0.6)] },
      { see: "Each write goes to both the buffer and the translog. Once a second the buffer is refreshed into a new segment and becomes searchable; the translog lets a crashed node replay lost writes.",
        tip: "During a big bulk load, set refresh_interval to -1 and turn it back on after. Thousands of tiny segments slow everything down." }],
    ["problem", "Tail latency", "The query is only as fast as the slowest shard. Fan out to 50 shards and a rare 1% slow reply becomes common.", {
      nodes: { co: n(0, 3.2, "server", "Coordinator", "", t("waits for all", "warn")), s: n(5, 1.2, "index", "Shards", "49 fast", { count: 3 }), sl: n(5, 5.2, "index", "Shard 31", "GC pause", { state: "hot" }) },
      edges: [e("co", "s"), e("co", "sl")], flows: [f(["co", "s"], "req", 1, { back: true }), f(["co", "sl"], "slow", 0.6, { back: true })] },
      [["Shard p99", "100 ms"], ["P(any slow)", "1 − 0.99⁵⁰ ≈ 40%", "bad"]],
      { see: "Forty-nine shards reply quickly but one is stuck in a garbage-collection pause (slow dots). The coordinator can't answer until it hears from every shard.",
        tip: "Fixes: fewer, bigger shards; adaptive replica selection (skip slow copies); hedged requests to a second replica; or a timeout that returns partial results." }],
  ], "Advanced");

  // ================================================================ ANN INDEXES
  BP.L("ann-indexes", "How vector databases find nearest neighbours among millions of embeddings without comparing them all.", [
    ["problem", "Exact kNN is too slow", "Exact search compares the query with every vector. 100M vectors × 768 numbers is 77 billion multiplications per query.", {
      nodes: { q: v(0, 3.2, "Query vector", "768 dims"), db: n(4.5, 3.2, "vector", "100M vectors", "scan all", { state: "hot", util: 0.97 }), o: n(9, 3.2, "monitor", "Top 10") },
      edges: [e("q", "db"), e("db", "o")], flows: [f(["q", "db", "o"], "slow", 1)] },
      [["Memory", "307 GB", "bad"], ["Time", "seconds / query", "bad"]],
      { see: "One query vector has to be compared with every stored vector before the top 10 can be picked. The vector store is red-hot and the answer takes seconds.",
        tip: "Exact (\"flat\") search is fine for up to about 100k vectors. pgvector with no index does exactly this." }],
    ["concept", "Approximate is fine", "Approximate nearest neighbour (ANN) search checks a tiny, well-chosen part of the data. It may miss a few true neighbours, but it's 100× faster.", {
      nodes: { q: v(0, 3.2, "Query"), ix: n(4.5, 3.2, "vector", "ANN index", "visit 0.1%"), o: n(9, 3.2, "monitor", "Top 10", "", t("9 of 10 true", "good")) },
      edges: [e("q", "ix"), e("ix", "o")], flows: [f(["q", "ix", "o"], "req", 1)] },
      [["Recall@10", "0.95", "good"], ["Latency", "≈ 5 ms", "good"]],
      { see: "Now the query goes through an index that only looks in promising places. The answer arrives in milliseconds, with almost all of the true top 10.",
        tip: "Recall@10 = how many of the true 10 nearest you returned. 0.95 is a common target." }],
    ["concept", "HNSW: a layered graph", "HNSW links each vector to its nearest neighbours, in layers. Top layers are sparse with long jumps; the bottom layer holds every vector.", {
      nodes: { ep: v(0, 1, "Entry", "", t("layer 2")), a: v(6, 1, "Long jump"), a1: v(6, 3.2, "Drop down", "", t("layer 1")), b: v(9.5, 3.2, "Closer"), b0: v(9.5, 5.4, "Drop down", "", t("layer 0")), q: n(12.8, 5.4, "vector", "Nearest", "", t("found", "good")) },
      edges: [e("ep", "a"), e("a", "a1", "async"), e("a1", "b"), e("b", "b0", "async"), e("b0", "q")],
      flows: [f(["ep", "a", "a1", "b", "b0", "q"], "req", 0.8)] },
      { see: "The search starts at the entry point on the top layer and takes one long jump. It drops down a layer (dotted line), takes shorter hops, and reaches the nearest vector on layer 0.",
        tip: "It's like an express train, then a local train, then walking. Layers make search about log(N) hops." }],
    ["concept", "Greedy steps, tunable", "At each layer, move to whichever neighbour is closer to the query. Stop when none is. Keep a short candidate list (efSearch) to avoid dead ends.", {
      nodes: { c: v(0, 3.2, "current"), n1: v(4, 1.2, "neighbour", "dist 0.8"), n2: v(4, 5.2, "neighbour", "dist 0.3", t("closest", "good")), nx: v(8, 5.2, "next step") },
      edges: [e("c", "n1", "off"), e("c", "n2"), e("n2", "nx")], flows: [f(["c", "n2", "nx"], "req", 0.8)],
      panel: at("tr", p("HNSW knobs", "cog", "M = 16 · efSearch = 64", "~ ef ↑ → recall ↑", "! ef ↑ → slower")) },
      { see: "From the current point, two neighbours are checked. The lower one is closer to the query (0.3), so the search moves there and repeats.",
        tip: "HNSW is fast with high recall but uses a lot of RAM: the graph links add roughly M × 8 bytes per vector on top of the vectors." }],
    ["concept", "IVF: cluster first", "IVF groups vectors into clusters with k-means. A query compares itself with the cluster centres, then scans only the nprobe closest clusters.", {
      nodes: { q: v(0, 3.2, "Query"), c1: n(4.5, 1, "vector", "Cluster 12", "", t("probe", "good")), c2: n(4.5, 3.2, "vector", "Cluster 87", "", t("probe", "good")), c3: n(4.5, 5.4, "vector", "4,094 others", "", { state: "idle" }), o: n(9, 3.2, "monitor", "Top 10") },
      edges: [e("q", "c1"), e("q", "c2"), e("q", "c3", "off"), e("c1", "o"), e("c2", "o")], flows: [f(["q", "c1", "o"], "req", 0.8), f(["q", "c2", "o"], "req", 0.8)] },
      [["nprobe", "2 of 4,096"], ["Scanned", "≈ 0.05%", "good"]],
      { see: "Of 4,096 clusters, the query only opens the two whose centres are nearest. Everything in the greyed-out clusters is never looked at.",
        tip: "A true neighbour sitting just over a cluster border is missed when its cluster isn't probed. That's the recall you trade away." }],
    ["tradeoff", "nprobe: recall vs speed", "Probing more clusters finds more true neighbours but scans more vectors. Pick the smallest nprobe that hits your recall target.", {
      nodes: { a: v(0, 3.2, "nprobe 1", "2 ms", t("recall 0.70", "bad")), b: v(4.2, 3.2, "nprobe 16", "12 ms", t("recall 0.95", "good")), c: v(8.4, 3.2, "nprobe 128", "90 ms", t("recall 0.99", "warn")) },
      edges: [e("a", "b"), e("b", "c")], flows: [f(["a", "b", "c"], "slow", 0.6)] },
      { see: "Three settings from left to right. Going from 1 to 16 probes buys a big jump in recall for 10 ms; going to 128 adds very little recall for 78 ms more.",
        tip: "Measure recall on your own data against exact search. The right nprobe depends on how clustered your vectors are." }],
    ["concept", "Product quantization", "PQ shrinks each vector: cut it into 96 pieces and replace each piece with the id (1 byte) of its closest of 256 learned codes.", {
      nodes: { v0: v(0, 3.2, "Vector", "768 floats"), sp: n(4, 3.2, "class", "Split", "96 chunks of 8"), cb: n(8, 3.2, "data", "Codebooks", "256 per chunk"), o: v(12, 3.2, "PQ code", "96 bytes", t("32× smaller", "good")) },
      edges: [e("v0", "sp"), e("sp", "cb"), e("cb", "o")], flows: [f(["v0", "sp", "cb", "o"], "event", 0.8)] },
      [["Per vector", "3,072 → 96 B", "good"], ["100M vectors", "≈ 10 GB", "good"]],
      { see: "A 768-number vector is split into 96 small chunks. Each chunk is swapped for the number of its nearest codebook entry, leaving 96 bytes in total.",
        tip: "Distances are then computed from small lookup tables, very fast. IVF + PQ (IVFPQ) is how FAISS searches billions of vectors on one machine." }],
    ["insight", "Pick by size and memory", "HNSW for fast, high-recall search when vectors fit in RAM. IVF-PQ when you have billions and need them compressed.", {
      nodes: { h: n(0, 3.2, "vector", "HNSW", "pgvector, Lucene, Qdrant", t("fast, RAM heavy")), i: n(5, 3.2, "vector", "IVF-PQ", "FAISS, Milvus", t("compact, lossy", "warn")), fl: n(10, 3.2, "vector", "Flat", "exact", t("< 100k vectors", "good")) },
      edges: [], flows: [] },
      { see: "Three index families side by side, each with where you meet it and its main trade-off. Most production RAG systems start with HNSW.",
        tip: "Always re-rank the top few hundred ANN hits with full-precision vectors if you used compression." }],
  ], "Advanced");

  // ================================================================ HYBRID SEARCH
  const two = {
    nodes: { q: n(0, 3.2, "app", "Query"), kw: n(4.2, 1.2, "index", "BM25 index"), ve: n(4.2, 5.2, "vector", "Vector index"), fu: n(8.4, 3.2, "pipeline", "Fusion"), o: n(12.4, 3.2, "monitor", "Results") },
    edges: [e("q", "kw"), e("q", "ve"), e("kw", "fu"), e("ve", "fu"), e("fu", "o")],
    flows: [f(["q", "kw", "fu", "o"], "req", 0.8), f(["q", "ve", "fu", "o"], "token", 0.8)],
  };
  BP.L("hybrid-search", "Combining keyword and vector search, then reranking the top results with a stronger model.", [
    ["problem", "Keywords miss meaning", "\"cheap laptop for college\" shares no useful word with \"budget notebook for students\". BM25 scores it zero.", {
      nodes: { q: d(0, 3.2, "Query", "cheap laptop for college"), b: n(4.5, 3.2, "index", "BM25"), doc: d(9, 3.2, "Doc", "budget notebook…", t("score 0", "bad")) },
      edges: [e("q", "b"), e("b", "doc", "cut")], flows: [f(["q", "b"], "fail", 0.6)] },
      { see: "The query reaches the BM25 index but the link to the perfect document is cut: different words, same meaning.",
        tip: "Synonym lists help, but nobody can write synonyms for every phrasing." }],
    ["problem", "Vectors miss exact terms", "Embeddings capture meaning but blur specifics. Search \"error E1234\" and you get any error page, not the one about E1234.", {
      nodes: { q: d(0, 3.2, "Query", "error E1234"), ve: n(4.5, 3.2, "vector", "Vector search"), doc: d(9, 3.2, "Top hit", "error E1187", t("close, but wrong", "warn")) },
      edges: [e("q", "ve"), e("ve", "doc")], flows: [f(["q", "ve", "doc"], "token", 0.8)] },
      { see: "The vector search returns a page that is about errors in general. To an embedding, E1234 and E1187 look almost the same.",
        tip: "Product codes, names, SKUs and rare jargon are where keyword search beats vectors." }],
    ["concept", "Run both", "Send the query to a BM25 index and a vector index in parallel. You get two ranked lists, each strong where the other is weak.", two,
      { see: "The query splits into keyword search (orange) and vector search (purple) at the same time. Both ranked lists meet in a fusion step.",
        tip: "Elasticsearch, OpenSearch, Vespa, Weaviate and Qdrant all offer hybrid queries built in." }],
    ["concept", "Reciprocal rank fusion", "RRF scores each document by 1 / (60 + rank) in every list, then adds. Documents near the top of both lists win.", {
      nodes: { kw: v(0, 1.2, "BM25 ranks", "A, B, D"), ve: v(0, 5.2, "Vector ranks", "B, C, A"),
        b: v(5, 1.2, "B", "", t("1/62+1/61 = .0325", "good")), a: v(5, 3.2, "A", "", t("1/61+1/63 = .0323")), c: v(5, 5.2, "C", "", t("1/62 = .0161")), o: n(10, 3.2, "monitor", "Fused", "B, A, C, D") },
      edges: [e("kw", "b"), e("kw", "a"), e("ve", "b"), e("ve", "a"), e("ve", "c"), e("b", "o"), e("a", "o"), e("c", "o")],
      flows: [f(["kw", "b", "o"], "req", 0.6), f(["ve", "c", "o"], "token", 0.6)] },
      { see: "B is 2nd in BM25 and 1st in vectors, so its two small scores add up to the highest total. A is 1st and 3rd, close behind. C is only in the vector list, so it gets half as much.",
        tip: "RRF uses ranks, not raw scores. That matters because BM25 scores run 0–30 while cosine scores run 0–1, and they can't be added directly." }],
    ["concept", "Cross-encoder rerankers", "A bi-encoder embeds query and document separately. A cross-encoder reads them together, so it judges relevance much better, but far more slowly.", {
      nodes: { q: v(0, 3.2, "Query + Doc", "read together"), ce: n(4.5, 3.2, "model", "Cross-encoder"), s: v(9, 3.2, "Relevance", "0.94", t("≈ 10 ms / pair", "warn")) },
      edges: [e("q", "ce"), e("ce", "s")], flows: [f(["q", "ce", "s"], "token", 0.8)] },
      { see: "The query and one document go into the model as a single input. Every word can attend to every other word, and out comes one relevance score.",
        tip: "Doc embeddings can be computed ahead of time; cross-encoder scores can't. That's why they only run on a short list." }],
    ["insight", "Retrieve, then rerank", "Stage 1: cheap hybrid retrieval picks 200 candidates from millions. Stage 2: the reranker orders those 200 and keeps the best 10.", {
      nodes: { all: n(0, 3.2, "data", "10M docs"), r: n(4.2, 3.2, "pipeline", "Hybrid retrieve", "", t("200 docs")), rr: n(8.4, 3.2, "model", "Reranker", "", t("top 10", "good")), o: n(12.4, 3.2, "user", "Ana") },
      edges: [e("all", "r"), e("r", "rr"), e("rr", "o")], flows: [f(["all", "r", "rr", "o"], "req", 0.8)] },
      [["Rerank 200", "≈ 80 ms", "warn"], ["nDCG@10", "+10–20%", "good"]],
      { see: "Ten million documents are cut down to 200 by fast retrieval, then the slower reranker orders those 200, and Ana sees the best 10.",
        tip: "This is the standard RAG retrieval stack. Common rerankers: Cohere Rerank, bge-reranker, or a small LLM." }],
  ], "Advanced");

  // ================================================================ LEARNING TO RANK
  BP.L("learning-to-rank", "Training a model to order results from many signals, using judgements and clicks.", [
    ["problem", "Hand-tuned formulas stall", "score = BM25 + 0.3·log(sales) + 2·in_stock … With 50 signals, nobody can tune the weights by hand.", {
      nodes: { s: n(0, 3.2, "data", "50 signals"), h: n(4.5, 3.2, "user", "Engineer", "guessing weights", { state: "warn" }), r: n(9, 3.2, "monitor", "Ranking", "", t("stuck", "bad")) },
      edges: [e("s", "h"), e("h", "r")], flows: [f(["s", "h", "r"], "slow", 0.6)] },
      { see: "Fifty signals pass through one engineer trying weights by hand. Each change fixes some queries and breaks others, so quality stops improving.",
        tip: "LTR replaces the hand formula with a model trained on examples of good and bad rankings." }],
    ["concept", "Features per query-doc pair", "Each (query, document) pair becomes a row of numbers, plus a label: how relevant it is, from 0 (bad) to 3 (perfect).", {
      nodes: { q: d(0, 3.2, "\"red shoe\"", "+ Doc 812"), fx: n(4.5, 3.2, "pipeline", "Feature logger"), row: v(9, 3.2, "Training row", "label 3", t("6 features", "good")) },
      edges: [e("q", "fx"), e("fx", "row")], flows: [f(["q", "fx", "row"], "event", 0.8)],
      panel: at("br", p("Features", "list", "bm25_title   7.2", "bm25_body    3.1", "clicks_30d   840", "days_old     3")) },
      { see: "A query and one document go through the feature logger and come out as one training row: numbers like those in the panel, plus a relevance label of 3.",
        tip: "Log features at the moment results were shown." }],
    ["concept", "Pointwise", "Pointwise: predict each document's grade on its own, like regression. Simple, but it never sees how documents compare.", {
      nodes: { a: d(0, 3.2, "Doc A", "features"), m: n(4.5, 3.2, "model", "Regressor"), o: v(9, 3.2, "Grade", "2.7 of 3") },
      edges: [e("a", "m"), e("m", "o")], flows: [f(["a", "m", "o"], "event", 0.8)] },
      { see: "One document goes in and one predicted grade comes out. The model is rewarded for getting the number right, even though only the order matters to users." }],
    ["concept", "Pairwise", "Pairwise: show the model two documents for the same query and teach it which should rank higher. Fewer wrong orderings is the goal.", {
      nodes: { a: d(0, 1.2, "Doc A", "grade 3"), b: d(0, 5.2, "Doc B", "grade 1"), m: n(4.5, 3.2, "model", "Pair model", "RankNet"), o: v(9, 3.2, "A above B", "", t("correct", "good")) },
      edges: [e("a", "m"), e("b", "m"), e("m", "o")], flows: [f(["a", "m", "o"], "event", 0.7), f(["b", "m"], "event", 0.7)] },
      { see: "Two documents for the same query enter the model together. It learns from the fact that A (grade 3) should sit above B (grade 1), not from the grades themselves.",
        tip: "A swap at ranks 1–2 hurts users far more than a swap at ranks 50–51. Plain pairwise treats them the same." }],
    ["concept", "Listwise and LambdaMART", "Listwise methods optimise the whole list's quality, like nDCG. LambdaMART weights each pair by how much swapping them would change nDCG.", {
      nodes: { l: d(0, 3.2, "Ranked list", "for one query", { count: 3 }), lm: n(4.5, 3.2, "model", "LambdaMART", "boosted trees"), o: n(9, 3.2, "monitor", "Better top 10", "", t("nDCG ↑", "good")) },
      edges: [e("l", "lm"), e("lm", "o")], flows: [f(["l", "lm", "o"], "event", 0.8)] },
      { see: "A whole ranked list goes in at once. The boosted trees focus on fixing mistakes near the top, where they change nDCG the most.",
        tip: "LambdaMART is the workhorse: XGBoost (rank:ndcg), LightGBM (lambdarank), and the Elasticsearch, OpenSearch and Solr LTR plugins all support it." }],
    ["problem", "Clicks are biased", "Clicks are cheap labels, but people click the top result partly because it's on top. That's position bias.", {
      nodes: { r1: v(0, 3.2, "Rank 1", "", t("30% click", "good")), r3: v(4, 3.2, "Rank 3", "", t("10% click")), r5: v(8, 3.2, "Rank 5", "same quality", t("5% click", "warn")) },
      edges: [e("r1", "r3"), e("r3", "r5")], flows: [f(["r1", "r3", "r5"], "slow", 0.5)],
      panel: at("bl", p("Debiasing", "shield", "weight clicks by 1/P(seen)", "randomly swap a few results", "skipped-above = negative", "# click models (cascade)")) },
      { see: "Three equally good results get 30%, 10% and 5% of clicks just because of where they sit. Train on raw clicks and the model learns to copy its own old ranking.",
        tip: "Estimate how likely each position is to be seen (propensity), then weight clicks by its inverse. This is called inverse propensity weighting." }],
    ["tradeoff", "Offline, then online", "Train offline on judgements and logs, check nDCG on held-out queries, then confirm with a live A/B test or interleaving.", {
      nodes: { tr: n(0, 3.2, "data", "Logs + judgements"), m: n(4, 3.2, "model", "Train", "offline nDCG"), ab: n(8, 3.2, "lb", "A/B test", "live users"), ok: n(12, 3.2, "service", "Ship", "", { icon: "rocket", ...t("if CTR ↑", "good") }) },
      edges: [e("tr", "m"), e("m", "ab"), e("ab", "ok")], flows: [f(["tr", "m", "ab", "ok"], "event", 0.8)] },
      { see: "Data feeds offline training, the best model goes to a live test, and only a real win gets shipped. Offline gains don't always survive contact with users.",
        tip: "Run the LTR model only on the top 100–1,000 BM25 or hybrid results. Scoring every document with 50 features is too slow." }],
  ], "Advanced");

  // ================================================================ SEARCH EVAL
  const top5 = (tags, x = {}) => ({
    nodes: { r1: v(0, 3.2, "#1", "", tags[0]), r2: v(2.9, 3.2, "#2", "", tags[1]), r3: v(5.8, 3.2, "#3", "", tags[2]), r4: v(8.7, 3.2, "#4", "", tags[3]), r5: v(11.6, 3.2, "#5", "", tags[4]) },
    edges: [e("r1", "r2"), e("r2", "r3"), e("r3", "r4"), e("r4", "r5")], flows: [f(["r1", "r2", "r3", "r4", "r5"], "event", 0.5)], ...x,
  });
  const R = t("relevant", "good"), N = t("not", "bad");
  BP.L("search-eval", "How to measure if search results are good, offline with judgements and online with real users.", [
    ["context", "Judgement lists", "To measure quality, collect real queries and have people grade results: 0 = useless, 3 = perfect. That table is a judgement list.", {
      nodes: { q: n(0, 3.2, "data", "500 real queries"), r: n(4.5, 3.2, "users", "Raters", "or an LLM judge"), j: d(9, 3.2, "Judgements", "query, doc, grade", t("12k rows", "good")) },
      edges: [e("q", "r"), e("r", "j")], flows: [f(["q", "r", "j"], "write", 0.8)] },
      { see: "Sample queries go to raters, who grade the top results for each one. The output is a table of query, document and grade that every metric below uses.",
        tip: "Sample queries from real logs, both popular ones and the long tail. Check that two raters usually agree." }],
    ["concept", "Precision@k", "Of the top k results, how many are relevant? Here 3 of the top 5 are good, so P@5 = 0.6.",
      top5([R, N, R, R, N]), [["P@5", "3 / 5 = 0.6"]],
      { see: "Five results in rank order, each tagged by the raters. Three are relevant and two aren't.",
        tip: "Precision@k ignores order inside the top k: good results at #1 or at #5 count the same." }],
    ["concept", "Recall@k", "Of all relevant documents, how many made the top k? If 6 relevant docs exist and 3 appear here, R@5 = 0.5.",
      W(top5([R, N, R, R, N]), { nodes: { miss: v(5.8, 5.6, "3 more relevant", "not shown", { state: "idle", ...t("missed", "warn") }) } }), [["R@5", "3 / 6 = 0.5", "warn"]],
      { see: "The same five results, plus three relevant documents below that the engine didn't put in the top 5 (greyed out).",
        tip: "Recall needs to know every relevant document, which is hard for big collections. It matters most for the first stage of retrieval." }],
    ["concept", "MRR: first good hit", "Reciprocal rank = 1 / position of the first relevant result. Average it over queries to get MRR.", {
      nodes: { a: v(0, 3.2, "Query 1", "first good #1", t("1", "good")), b: v(4.2, 3.2, "Query 2", "first good #3", t("1/3")), c: v(8.4, 3.2, "Query 3", "first good #2", t("1/2")) },
      edges: [], flows: [] }, [["MRR", "(1 + 0.33 + 0.5) / 3 = 0.61"]],
      { see: "Three queries, each with the rank of its first relevant result. Their reciprocals are averaged into one number.",
        tip: "MRR suits \"one right answer\" searches, like navigation or question answering." }],
    ["concept", "nDCG with grades", "nDCG uses graded labels and discounts lower ranks. Compare your list's score (DCG) with the best possible order (ideal DCG).",
      top5([t("grade 1"), t("grade 3", "good"), t("grade 0", "bad"), t("grade 2"), t("grade 0", "bad")],
        { panel: at("bl", p("nDCG@4", "chart", "gain = (2^g − 1) / log2(i+1)", "DCG  = 1 + 4.42 + 0 + 1.29", "IDCG (3,2,1,0) = 9.39", "~ nDCG = 6.71 / 9.39 = 0.71")) }),
      { see: "The best result (grade 3) is stuck at #2 behind a weaker one. The panel scores this order, scores the perfect order 3, 2, 1, 0, and divides: 0.71.",
        tip: "nDCG runs from 0 to 1 and is the standard offline metric for ranking. Swapping #1 and #2 here would raise it a lot." }],
    ["concept", "A/B tests and interleaving", "Online, real behaviour decides. A/B splits users between two rankers; interleaving mixes both rankers into one list and counts whose results get clicked.", {
      nodes: { u: n(0, 3.2, "users", "Users"), a: n(4.5, 1.2, "model", "Ranker A", "", t("40% of clicks")), b: n(4.5, 5.2, "model", "Ranker B", "", t("60% of clicks", "good")), il: n(9, 3.2, "monitor", "Interleaved list") },
      edges: [e("u", "il"), e("a", "il"), e("b", "il")], flows: [f(["a", "il"], "event", 0.6), f(["b", "il"], "event", 0.6), f(["u", "il"], "req", 0.8)] },
      { see: "Results from A and B are merged into one list for each user. Clicks are credited to whichever ranker supplied the result, and B wins 60 to 40.",
        tip: "Interleaving needs 10–100× less traffic than A/B to spot a winner. A/B is still needed for business metrics like revenue." }],
    ["problem", "Zero results", "When a search returns nothing, users usually leave. Track the zero-result rate and fix the worst queries first.", {
      nodes: { u: n(0, 3.2, "user", "Ana", "\"addidas superstr\""), s: n(4.5, 3.2, "search", "Search"), z: v(9, 3.2, "0 results", "", { state: "down", ...t("4% of queries", "bad") }) },
      edges: [e("u", "s"), e("s", "z")], flows: [f(["u", "s", "z"], "fail", 0.8)],
      panel: at("bl", p("Fixes", "bulb", "spell-correct the query", "relax AND → OR", "fall back to vectors", "# also: reformulation rate")) },
      { see: "Ana's misspelled brand search finds nothing and dead-ends (red dots). The panel lists the usual fixes.",
        tip: "Aim for under 1%. Also watch users retyping queries and leaving without a click." }],
    ["insight", "Offline guides, online decides", "Use judgement lists and nDCG to iterate quickly, then confirm with live tests. Track a small dashboard of both.", {
      nodes: { off: n(0, 3.2, "data", "Offline", "nDCG, P@k, MRR"), on: n(4.5, 3.2, "monitor", "Online", "CTR, zero results"), ok: n(9, 3.2, "service", "Ship", "", { icon: "rocket", ...t("both improve", "good") }) },
      edges: [e("off", "on"), e("on", "ok")], flows: [f(["off", "on", "ok"], "event", 0.8)] },
      { see: "Changes are first checked offline, which is fast and cheap, then online with real users. Only a change that wins both gets shipped.",
        tip: "Interview tip: when asked \"how would you know search got better?\", name one offline metric (nDCG@10) and one online metric (CTR or zero-result rate)." }],
  ], "Intermediate");
})();
