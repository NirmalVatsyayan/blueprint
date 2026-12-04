/* Data Structures · Algorithms · System Design Algorithms. */
(() => {
  const { n, e, f, p } = BP.S, W = BP.S.with;
  const v = (c, r, label, sub, x) => n(c, r, "object", label, sub, x);   // a value / cell
  const cg = (t) => ({ t, tone: "good" }), cb = (t) => ({ t, tone: "bad" }), cw = (t) => ({ t, tone: "warn" });   // coloured table cells
  const VL = [0, 0.8, 7.2, 6.4], VR = [7.6, 0.8, 13, 6.4], VF = [0.3, 0.8, 12.7, 6.4];   // visual boxes: left, right, full

  // ================================================================ DATA STRUCTURES
  BP.L("big-o", "How running time grows as the data grows.", [
    ["concept", "Count steps, not seconds", "Big-O says how work grows with input size n. It ignores constants and hardware.", {
      nodes: { d: n(0, 3, "data", "Input", "n items"), c: n(4, 3, "class", "Your code"), t: n(8, 3, "monitor", "Work") },
      edges: [e("d", "c"), e("c", "t")], flows: [f(["d", "c", "t"], "event", 1)],
      panel: p("Growth", "trend", "O(1)        constant", "O(log n)    halves each step", "O(n)        one pass", "O(n log n)  good sorting", "! O(n²)      every pair") },
      { see: "Input items flow into your code and come out as work done (the dots). Big-O only asks one question: if the input doubles, how much more work is there?",
        tip: "A faster laptop changes seconds, not Big-O. That's why we count steps." }],
    ["concept", "O(1) vs O(n)", "A hash table finds a key in one step. A list may check every item.", {
      nodes: { q: n(0, 3, "app", "Find 'ana'"), h: n(4, 1.4, "cache", "Hash table", "", { tag: { text: "O(1)", tone: "good" } }), l: n(4, 4.6, "data", "List", "", { tag: { text: "O(n)", tone: "warn" } }) },
      edges: [e("q", "h"), e("q", "l")], flows: [f(["q", "h"], "req", 1, { back: true }), f(["q", "l"], "slow", 0.6, { back: true })] }, [["1M items", "1 vs 1M steps"]],
      { see: "The same lookup goes to two places. The hash table answers straight away (fast dots); the list has to be walked item by item (slow dots)." }],
    ["concept", "O(log n)", "Halve the problem every step. A million items take about 20 steps.", {
      nodes: { a: v(0, 3, "1,000,000"), b: v(3, 3, "500,000"), c: v(6, 3, "…"), d: v(9, 3, "1", "", { tag: { text: "20 steps", tone: "good" } }) },
      edges: [e("a", "b"), e("b", "c"), e("c", "d")], flows: [f(["a", "b", "c", "d"], "event", 0.8)] },
      { see: "Each box is what's left after one step: a million, then half a million, and so on. After about 20 halvings only one item is left.",
        tip: "log₂ of a number is roughly how many times you can halve it. log₂(1,000) ≈ 10, log₂(1B) ≈ 30." }],
    ["insight", "Growth at n = 1M", "The gap between classes is huge. At a million items, O(n²) is a trillion steps while O(n log n) is twenty million.", {
      nodes: { a: v(0, 3, "log n", "20"), b: v(3, 3, "n", "1M"), c: v(6, 3, "n log n", "20M"), d: v(9, 3, "n²", "10¹²", { state: "hot", tag: { text: "too slow", tone: "bad" } }) },
      edges: [e("a", "b"), e("b", "c"), e("c", "d")], flows: [f(["a", "b", "c", "d"], "slow", 0.6)] },
      { see: "Each box is one growth class with its step count for a million items written underneath. Moving right, the count jumps by a big factor each time.",
        tip: "Rule of thumb: a computer does about 100M simple steps per second. So 10¹² steps take hours." }],
    ["concept", "Drop the small stuff", "Count the loops, then keep only the fastest-growing term. 3n² + 5n + 2 is just O(n²).", {
      nodes: { c: n(0, 3, "class", "Your code", "loops"), s: n(4, 3, "doc", "3n² + 5n + 2"), o: n(8, 3, "object", "O(n²)", "", { tag: { text: "keep biggest", tone: "good" } }) },
      edges: [e("c", "s"), e("s", "o")], flows: [f(["c", "s", "o"], "event", 0.8)],
      panel: p("Reading code", "code", "one loop          O(n)", "loop in a loop    O(n²)", "two loops in a row O(n)", "~ halving loop    O(log n)") },
      { see: "Your code becomes a step count, then just its biggest part. For large n, the 5n and the 2 barely matter next to 3n²." }],
    ["problem", "O(n²) sneaks in", "A loop inside a loop compares every pair. Fine for 1,000 items, hopeless for 1,000,000.", {
      nodes: { o: n(0, 3, "class", "for each item"), i: n(4, 3, "class", "for each item", "", { state: "hot" }), t: n(8, 3, "monitor", "10¹² steps", "", { tag: { text: "hours", tone: "bad" } }) },
      edges: [e("o", "i"), e("i", "t")], flows: [f(["o", "i", "t"], "slow", 1.5)] },
      { see: "The outer loop runs the inner loop once per item, so the inner box glows hot. A million times a million is a trillion steps.",
        tip: "Watch for hidden loops, like list.includes() or indexOf() inside a for loop. They make it O(n²) too." }],
    ["insight", "Space counts too", "Memory has a Big-O as well. Often you trade memory for speed — that's what a cache does.", {
      nodes: { c: n(0, 3, "class", "Your code"), m: n(4, 3, "cache", "Extra memory", "O(n)"), t: n(8, 3, "monitor", "Faster", "", { tag: { text: "O(n²) → O(n)", tone: "good" } }) },
      edges: [e("c", "m"), e("m", "t")], flows: [f(["c", "m", "t"], "event", 0.8)] },
      { see: "Your code stores what it has seen in extra memory. Lookups hit that memory instead of rescanning, so the pair check drops from O(n²) to O(n).",
        tip: "In interviews, state both: \"O(n) time, O(n) extra space\"." }],
    ["tradeoff", "Best, worst and memory", "Linear search in 1M items: best O(1) if x is first, average O(n), worst O(n) if x is last or missing. Memory stays O(1).",
      { viz: [{ type: "table", box: VL, cols: ["Best", "Average", "Worst", "Memory"], rows: [
      { label: "Linear scan", hi: true, cells: [cg("O(1)"), "O(n)", cb("O(n)"), cg("O(1)")] },
      { label: "Binary search", cells: [cg("O(1)"), "O(log n)", "O(log n)", cg("O(1)")] },
      { label: "Hash set", cells: [cg("O(1)"), cg("O(1)"), cw("O(n)"), cw("O(n)")] }] },
      { type: "bars", box: VR, title: "checks to find x in 1M items", items: [
      { label: "best", v: 1, note: "1", tone: "green" }, { label: "average", v: 500000, note: "500K", tone: "amber" }, { label: "worst", v: 1000000, note: "1M", tone: "rose" }] }] },
      { see: "The table puts linear scan next to two other ways to find x; its worst cell is red. The bars count checks on 1M items: 1 if x is first, about 500K on average, and the full 1M if x is last or missing.",
        tip: "Trade memory for time: a hash set of the items costs O(n) memory but makes each lookup O(1)." }],
  ]);

  BP.L("hash-tables", "Instant lookups by position or by key.", [
    ["concept", "Arrays", "Items sit side by side in memory. Reading slot i is instant; inserting in the middle shifts everything after it.", {
      nodes: { a: v(0, 3, "7", "[0]"), b: v(2.8, 3, "3", "[1]"), c: v(5.6, 3, "9", "[2]"), d: v(8.4, 3, "4", "[3]") },
      edges: [e("a", "b"), e("b", "c"), e("c", "d")], flows: [],
      panel: p("Array", "grid", "read a[i]      O(1)", "append        O(1)*", "! insert middle O(n)") },
      { see: "Four slots in a row, numbered 0 to 3. The computer finds slot i by simple maths (start + i × size), so any slot is one step away.",
        tip: "*Appending is O(1) on average: the array sometimes doubles its space and copies, but rarely." }],
    ["concept", "Hash tables", "A hash function turns a key into a bucket number, so lookups jump straight there.", {
      nodes: { k: n(0, 3.2, "doc", "\"ana\""), h: n(3.5, 3.2, "class", "hash()", "", { icon: "hash" }), b0: v(7, 1, "bucket 0"), b1: v(7, 3.2, "bucket 1", "ana → 31"), b2: v(7, 5.4, "bucket 2") },
      edges: [e("k", "h"), e("h", "b0", "off"), e("h", "b1"), e("h", "b2", "off")], flows: [f(["k", "h", "b1"], "req", 1, { back: true })] },
      { see: "The key \"ana\" goes into hash(), which picks bucket 1. The dots go straight there and back; the other buckets are never touched.",
        tip: "A hash table is an array underneath. The hash just turns a key into an array index." }],
    ["problem", "Collisions: chaining", "Two keys can land in the same bucket. Chaining keeps a short list in each bucket and walks it.", {
      nodes: { a: n(0, 1.4, "doc", "\"ana\""), b: n(0, 4.6, "doc", "\"raj\""), h: n(3.5, 3, "class", "hash()", "", { icon: "hash" }), b1: v(7, 3, "bucket 1", "ana → raj", { tag: { text: "collision", tone: "warn" } }) },
      edges: [e("a", "h"), e("b", "h"), e("h", "b1")], flows: [f(["a", "h", "b1"], "write", 0.6), f(["b", "h", "b1"], "write", 0.6)] },
      { see: "Both \"ana\" and \"raj\" hash to bucket 1. The bucket now holds a tiny list, so a lookup checks ana, then raj.",
        tip: "Java's HashMap chains, and turns a long chain into a small tree if it passes 8 items." }],
    ["concept", "Open addressing", "Or keep one key per slot. If the slot is taken, probe the next one until you find a free slot.", {
      nodes: { k: n(2.8, 0.8, "doc", "\"raj\"", "hash → 1"), s0: v(0, 4.4, "—", "[0]"), s1: v(2.8, 4.4, "ana", "[1]", { state: "warn" }), s2: v(5.6, 4.4, "raj", "[2]", { tag: { text: "next free", tone: "good" } }), s3: v(8.4, 4.4, "—", "[3]") },
      edges: [e("k", "s1"), e("s0", "s1"), e("s1", "s2"), e("s2", "s3")], flows: [f(["k", "s1", "s2"], "write", 0.6)] },
      { see: "\"raj\" wants slot 1, but \"ana\" is already there. It steps to slot 2, which is empty, and settles there. Lookups follow the same path.",
        tip: "Python dicts and Go maps use forms of open addressing. It's cache-friendly because slots sit next to each other." }],
    ["concept", "Load factor and resize", "Load factor = keys ÷ buckets. Past about 0.75, collisions pile up, so double the table and re-hash every key.", {
      nodes: { s: n(0, 3, "data", "8 buckets", "6 keys", { state: "warn" }), r: n(4, 3, "worker", "Rehash"), b: n(8, 3, "data", "16 buckets", "6 keys") },
      edges: [e("s", "r"), e("r", "b")], flows: [f(["s", "r", "b"], "write", 0.8)] }, [["Before", "6 / 8 = 0.75", "warn"], ["After", "6 / 16 = 0.375", "good"], ["Average lookup", "O(1)", "good"]],
      { see: "A table with 8 buckets holds 6 keys and is getting crowded. Every key is re-hashed into a new table of 16 buckets, which is now under half full.",
        tip: "One resize costs O(n), but it happens so rarely that each insert still averages O(1)." }],
    ["problem", "Bad hash, slow table", "If every key lands in one bucket, a lookup walks all of them — O(n). A good hash spreads keys evenly.", {
      nodes: { k: n(0, 3, "users", "10,000 keys"), h: n(4, 3, "class", "weak hash()", "", { icon: "hash", state: "warn" }), b: v(8, 3, "bucket 0", "all 10,000", { state: "hot", tag: { text: "O(n)", tone: "bad" } }) },
      edges: [e("k", "h"), e("h", "b")], flows: [f(["k", "h", "b"], "slow", 1.5)] },
      { see: "All 10,000 keys pass through a weak hash and pile into bucket 0, which glows hot. Lookups there are as slow as scanning a plain list.",
        tip: "Attackers can pick keys that collide on purpose. That's why languages add a random seed to string hashing." }],
    ["insight", "Everywhere", "Dictionaries, sets, caches, counting, de-duplication and database hash joins are all hash tables.", {
      nodes: { h: n(3.5, 3, "cache", "Hash table"), a: n(0, 1, "app", "Dedupe"), b: n(0, 5.2, "app", "Count words"), c: n(7, 1, "db", "Hash join"), d: n(7, 5.2, "cache", "Cache") },
      edges: [e("a", "h"), e("b", "h"), e("h", "c"), e("h", "d")], flows: [] },
      { see: "One hash table in the middle, four common jobs around it. Each one is really \"have I seen this key, and what goes with it?\"",
        tip: "Stuck in an interview? Ask \"would a hash map make this O(n)?\" It often does." }],
    ["tradeoff", "Best, worst and memory", "Best and average O(1) while the load factor stays under about 0.75. Worst O(n) when every key lands in one bucket. Memory O(n).",
      { viz: [{ type: "table", box: VL, cols: ["Best", "Average", "Worst", "Memory"], rows: [
      { label: "Hash table", hi: true, cells: [cg("O(1)"), cg("O(1)"), cb("O(n)"), "O(n)"] },
      { label: "Tree buckets", cells: [cg("O(1)"), cg("O(1)"), cw("O(log n)"), "O(n)"] },
      { label: "Balanced BST", cells: [cg("O(1)"), "O(log n)", "O(log n)", "O(n)"] }] },
      { type: "plot", box: VR, title: "average steps for a miss", x: [0, 0.95], y: [0, 10], xt: [0, 0.25, 0.5, 0.75], yt: [0, 5, 10], xlabel: "load factor",
      fns: [{ f: (a) => 1 + a, tone: "green", label: "chaining", lx: 0.12 }, { f: (a) => 0.5 * (1 + 1 / (1 - a) ** 2), tone: "rose", label: "open addressing", lx: 0.56 }],
      vlines: [{ x: 0.75, label: "resize", tone: "slate" }] }],
      panel: p("Hash table costs", "hash", "resize (rare)       O(n)", "~ insert, amortized  O(1)", "# no order: sort keys O(n log n)") },
      { see: "The table compares lookups; the hash table's worst cell is red because every key can land in one bucket. The curves show the load-factor dial: chaining grows slowly, open addressing shoots up near full, so tables resize around 0.75.",
        tip: "The load factor is a memory-for-speed dial: an emptier table means shorter chains but more wasted slots." }],
  ]);

  BP.L("lists-stacks-queues", "Chains of items, and two ways to take them out.", [
    ["concept", "Linked lists", "Each item points to the next. Inserting at a known spot is instant; finding the 500th item means walking.", {
      nodes: { a: v(0, 3, "7"), b: v(2.8, 3, "3"), c: v(5.6, 3, "9"), d: v(8.4, 3, "null", "", { state: "idle" }) },
      edges: [e("a", "b", { arrow: true }), e("b", "c", { arrow: true }), e("c", "d", { arrow: true })], flows: [f(["a", "b", "c"], "event", 0.6)] },
      { see: "Each box holds a value and an arrow to the next box. The dots walk from 7 to 3 to 9; there's no way to jump to the middle.",
        tip: "A doubly linked list also points backwards, so you can remove a node without knowing the one before it." }],
    ["concept", "Insert by rewiring", "To add 5 after 3, point 5 at 9, then point 3 at 5. Two pointer changes, nothing shifts.", {
      nodes: { a: v(0, 3, "7"), b: v(2.8, 3, "3"), c: v(5.6, 3, "9"), d: v(8.4, 3, "null", "", { state: "idle" }), x: v(4.2, 5.4, "5", "new", { state: "warn" }) },
      edges: [e("a", "b", { arrow: true }), e("b", "c", "cut"), e("b", "x", { arrow: true }), e("x", "c", { arrow: true }), e("c", "d", { arrow: true })], flows: [f(["a", "b", "x", "c"], "event", 0.6)] },
      { see: "The old link from 3 to 9 is cut. The new node 5 sits below and the dots now go 7 → 3 → 5 → 9. In an array, 9 and everything after it would have to move." }],
    ["concept", "Stacks — last in, first out", "Push on top, pop from the top. Undo history and function calls work this way.", {
      nodes: { t: v(3.5, 1, "C", "top"), m: v(3.5, 3.2, "B"), b: v(3.5, 5.4, "A", "bottom"), u: n(0, 1, "app", "push / pop") },
      edges: [e("u", "t"), e("t", "m"), e("m", "b")], flows: [f(["u", "t"], "write", 0.6, { back: true })] },
      { see: "A was pushed first, so it sits at the bottom; C was pushed last, so it's on top. Push and pop only touch the top, so both are O(1).",
        tip: "A \"stack overflow\" is the call stack running out of room, usually from recursion that never stops." }],
    ["concept", "Stack example: brackets", "Is \"( [ ] )\" balanced? Push each opener. On a closer, pop and check it matches. Empty at the end means yes.", {
      nodes: { s: n(0, 3.2, "doc", "( [ ] )"), t: v(4.5, 1, "[", "top"), b: v(4.5, 3.2, "(", "bottom"), r: n(9, 3.2, "object", "Balanced", "", { tag: { text: "✓", tone: "good" } }) },
      edges: [e("s", "t"), e("t", "b"), e("b", "r")], flows: [f(["s", "t"], "write", 0.6, { back: true })],
      panel: p("Check \"( [ ] )\"", "list", "(  push", "[  push", "]  pop [  ✓ match", ")  pop (  ✓ match", "~ stack empty → balanced") },
      { see: "The string on the left is read one character at a time. Openers stack up in the middle; each closer pops the top and must match it.",
        tip: "This exact question is a classic interview warm-up. Code editors use the same idea to match brackets." }],
    ["concept", "Queues — first in, first out", "Join at the back, leave from the front. Job queues and BFS use this.", {
      nodes: { i: n(0, 3, "app", "enqueue"), q: n(4, 3, "queue", "A · B · C"), o: n(8, 3, "worker", "dequeue") },
      edges: [e("i", "q"), e("q", "o")], flows: [f(["i", "q", "o"], "event", 1)] },
      { see: "Items enter on the left and leave on the right in the same order. A arrived first, so the worker gets A first.",
        tip: "Don't build a queue on an array by removing index 0 — that shifts everything. Use a deque or linked list." }],
    ["concept", "Ring buffers", "A fixed-size queue that wraps around and overwrites the oldest item — great for recent logs and audio.", {
      nodes: { a: v(0, 1.4, "slot 0"), b: v(4, 1.4, "slot 1"), c: v(4, 4.6, "slot 2"), d: v(0, 4.6, "slot 3", "next write") },
      edges: [e("a", "b"), e("b", "c"), e("c", "d"), e("d", "a")], flows: [f(["a", "b", "c", "d", "a"], "write", 0.6)] },
      { see: "Four slots joined in a loop. The write position goes round and round; after slot 3 it wraps to slot 0 and overwrites the oldest entry." }],
    ["tradeoff", "Pick the right one", "Need item 500 fast? Array. Lots of inserts in the middle? Linked list. Newest first? Stack. Oldest first? Queue.", {
      nodes: { a: n(0, 3, "data", "Array", "", { tag: { text: "index O(1)", tone: "good" } }), l: n(3.2, 3, "data", "Linked list", "", { tag: { text: "splice O(1)", tone: "good" } }), s: n(6.4, 3, "data", "Stack", "", { tag: { text: "newest", tone: "plain" } }), q: n(9.6, 3, "queue", "Queue", "", { tag: { text: "oldest", tone: "plain" } }) },
      edges: [], flows: [] },
      { see: "Four structures side by side, each tagged with what it does best. None is best at everything; pick by the operation you do most.",
        tip: "In practice arrays often beat linked lists even for inserts, because CPUs read neighbouring memory very fast." }],
    ["tradeoff", "Best, worst and memory", "Finding a value: best O(1) at the head, worst O(n) at the tail or when missing. Push and pop are O(1). Memory O(n), plus pointers.",
      { viz: [{ type: "table", box: VL, cols: ["Best", "Average", "Worst"], rows: [
      { label: "Find a value", hi: true, cells: [cg("O(1)"), "O(n)", cb("O(n)")] },
      { label: "Get index i", cells: [cg("O(1)"), "O(n)", cb("O(n)")] },
      { label: "Insert at node", cells: [cg("O(1)"), cg("O(1)"), cg("O(1)")] },
      { label: "Stack push/pop", cells: [cg("O(1)"), cg("O(1)"), cg("O(1)")] },
      { label: "Queue in/out", cells: [cg("O(1)"), cg("O(1)"), cg("O(1)")] }] },
      { type: "bars", box: VR, title: "bytes per int stored", unit: " B", items: [
      { label: "array", v: 4, tone: "green" }, { label: "singly linked", v: 16, tone: "amber" }, { label: "doubly linked", v: 24, tone: "rose" }] }] },
      { see: "Rows are list operations. Only the ones that walk the chain (find, get index i) are red, because a list can only be walked from the head. The bars show the memory side: a 4-byte int costs 16 bytes in a singly linked node and 24 in a doubly linked one.",
        tip: "An 8-byte pointer per node can make a list of ints 4–6× bigger than an array. Arrays also scan faster." }],
  ]);

  {
    const bst = {
      nodes: { r: v(4, 0.8, "50", "root"), a: v(1.5, 3, "30"), b: v(6.5, 3, "70"), c: v(0, 5.2, "20"), d: v(3, 5.2, "40"), g: v(9, 5.2, "80") },
      edges: [e("r", "a"), e("r", "b"), e("a", "c"), e("a", "d"), e("b", "g")], flows: [f(["r", "a", "d"], "req", 0.6)],
    };
    BP.L("trees", "Hierarchies, and the search tree behind every index.", [
      ["concept", "Trees", "One root, children below, leaves at the bottom. File systems and org charts are trees.", {
        nodes: { r: n(3.5, 0.8, "object", "/", "root", { icon: "layers" }), a: n(1, 3.2, "object", "home", "", { icon: "layers" }), b: n(6, 3.2, "object", "etc", "", { icon: "layers" }), c: n(1, 5.6, "file", "notes.txt"), d: n(6, 5.6, "file", "hosts") },
        edges: [e("r", "a"), e("r", "b"), e("a", "c"), e("b", "d")], flows: [] },
        { see: "The root folder \"/\" is at the top. It has two children, home and etc, and the files at the bottom are leaves with no children.",
          tip: "A tree with n nodes always has n − 1 edges and no loops." }],
      ["concept", "Binary search trees", "Smaller values go left, bigger go right. Each comparison skips half the tree.", W(bst, { panel: p("Find 40", "search", "40 < 50 → left", "40 > 30 → right", "~ found") }),
        { see: "The dots start at the root 50. Since 40 is smaller they go left to 30, then right to 40. The whole right side was never visited." }],
      ["concept", "Insert: walk, then attach", "Search for the value as if finding it. Where you fall off the tree, hang the new node.",
        W(bst, { nodes: { x: v(6, 5.2, "60", "new", { state: "warn" }) }, edges: [...bst.edges, e("b", "x")], flows: [f(["r", "b", "x"], "write", 0.6)], panel: p("Insert 60", "plus", "60 > 50 → right", "60 < 70 → left", "~ empty spot: attach 60") }),
        { see: "The new value 60 follows the same path a search would: right at 50, left at 70. The left spot under 70 is empty, so 60 is attached there.",
          tip: "Deleting a node with two children: swap in the smallest value from its right subtree, then delete that one." }],
      ["problem", "Unbalanced trees", "Insert sorted data and the tree becomes a long chain — back to O(n).", {
        nodes: { a: v(0, 0.6, "10"), b: v(2.6, 2.4, "20"), c: v(5.2, 4.2, "30"), d: v(7.8, 6, "40", "", { tag: { text: "O(n)", tone: "bad" } }) },
        edges: [e("a", "b"), e("b", "c"), e("c", "d")], flows: [f(["a", "b", "c", "d"], "slow", 0.6)] },
        { see: "Values 10, 20, 30, 40 were inserted in order, so each one went right. The tree is really a list, and finding 40 visits every node." }],
      ["fix", "Balanced trees", "AVL and red-black trees rotate to stay short. Databases use B-trees: wide nodes, very few disk reads.",
        W(bst, { panel: p("Height", "layers", "balanced: log₂ n", "~ B-tree: 1B rows in ~4 levels") }),
        { see: "The tree is back to a bushy shape with only three levels. Keeping it like this means every search stays O(log n).",
          tip: "Java's TreeMap and C++'s std::map are red-black trees. Postgres and MySQL indexes are B-trees." }],
      ["concept", "Walking a tree", "In-order visits a search tree in sorted order. Pre-, post- and level-order suit other jobs.",
        W(bst, { nodes: { c: { tag: { text: "1st", tone: "good" } }, a: { tag: { text: "2nd", tone: "good" } }, d: { tag: { text: "3rd", tone: "good" } }, r: { tag: { text: "4th", tone: "good" } }, b: { tag: { text: "5th", tone: "good" } }, g: { tag: { text: "6th", tone: "good" } } },
          flows: [f(["r", "a", "c"], "event", 0.6), f(["r", "b", "g"], "event", 0.6)], panel: p("In-order", "list", "20 30 40 50 70 80") }),
        { see: "Each node is tagged with when in-order visits it: left subtree, then the node, then right subtree. Read the tags 1st to 6th and you get 20, 30, 40, 50, 70, 80, sorted.",
          tip: "Pre-order is good for copying a tree, post-order for deleting one, level-order for printing it by rows." }],
      ["insight", "Recursion fits trees", "Each child is a smaller tree, so most tree code is \"solve left, solve right, combine\".",
        W(bst, { nodes: { c: { tag: { text: "h = 1", tone: "plain" } }, d: { tag: { text: "h = 1", tone: "plain" } }, g: { tag: { text: "h = 1", tone: "plain" } }, a: { tag: { text: "h = 2", tone: "plain" } }, b: { tag: { text: "h = 2", tone: "plain" } }, r: { tag: { text: "h = 3", tone: "good" } } },
          flows: [f(["c", "a", "r"], "event", 0.6), f(["g", "b", "r"], "event", 0.6)], panel: p("Height", "code", "h(empty) = 0", "h(node) = 1 + max(", "    h(left), h(right))", "~ h(50) = 3") }),
        { see: "The dots flow from the leaves up to the root, and each node is tagged with the height it returns: leaves say 1, 30 and 70 say 2, and the root 50 learns the height is 3." }],
      ["tradeoff", "Best, worst and memory", "Every operation costs O(height). Best O(1) at the root, average O(log n) for random inserts, worst O(n) when sorted inserts build a chain.",
        { viz: [{ type: "table", box: VL, cols: ["Best", "Average", "Worst"], rows: [
        { label: "Search", hi: true, cells: [cg("O(1)"), "O(log n)", cb("O(n)")] },
        { label: "Insert", cells: ["O(log n)", "O(log n)", cb("O(n)")] },
        { label: "Delete", cells: ["O(log n)", "O(log n)", cb("O(n)")] },
        { label: "Min or max", cells: [cg("O(1)"), "O(log n)", cb("O(n)")] },
        { label: "In-order walk", cells: ["O(n)", "O(n)", "O(n)"] }] },
        { type: "plot", box: VR, title: "tree height h", x: [1, 64], y: [0, 70], xt: [16, 32, 48, 64], yt: [0, 32, 64], xlabel: "keys inserted (n)",
        fns: [{ f: (n) => n, tone: "rose", label: "sorted inserts: h = n", lx: 24 }, { f: (n) => Math.log2(n) + 1, tone: "green", label: "random: h ≈ log₂ n", lx: 34 }],
        pts: [{ x: 64, y: 64, tone: "rose", label: "64", left: true }, { x: 64, y: 7, tone: "green", label: "7", left: true }] }] },
        { see: "Every cell is really O(h), so the worst column is red: sorted inserts build a chain. The plot shows h itself. After 64 keys, random inserts give a tree about 7 levels tall; sorted inserts give 64 levels.",
          tip: "A sorted array gives the same O(log n) search with no pointers, but inserts cost O(n). Good for read-mostly data." }],
    ]);
  }

  {
    const heap = {
      nodes: { r: v(4, 0.8, "2", "min"), a: v(1.5, 3, "5"), b: v(6.5, 3, "3"), c: v(0, 5.2, "9"), d: v(3, 5.2, "7"), g: v(8, 5.2, "8") },
      edges: [e("r", "a"), e("r", "b"), e("a", "c"), e("a", "d"), e("b", "g")], flows: [],
    };
    BP.L("heaps", "Always know the smallest (or largest) item, fast.", [
      ["concept", "Min-heap", "Every parent is smaller than its children, so the minimum is always on top.", W(heap, { nodes: { r: { tag: { text: "peek O(1)", tone: "good" } } } }),
        { see: "The smallest value, 2, sits at the root. Each parent beats its children (5 < 9 and 7), but siblings like 5 and 3 are in no special order.",
          tip: "A max-heap is the same with \"bigger\" instead of \"smaller\"." }],
      ["concept", "Stored as an array", "No pointers needed. Read the tree row by row into an array; children of slot i sit at 2i+1 and 2i+2.", {
        nodes: { a0: v(0, 3, "2", "[0]"), a1: v(2.8, 3, "5", "[1]", { tag: { text: "parent", tone: "plain" } }), a2: v(5.6, 3, "3", "[2]"), a3: v(8.4, 3, "9", "[3]", { tag: { text: "child", tone: "plain" } }), a4: v(11.2, 3, "7", "[4]", { tag: { text: "child", tone: "plain" } }) },
        edges: [e("a0", "a1"), e("a1", "a2"), e("a2", "a3"), e("a3", "a4")], flows: [f(["a1", "a2", "a3"], "event", 0.6), f(["a1", "a2", "a3", "a4"], "event", 0.6)],
        panel: p("Index maths", "grid", "left child  = 2i + 1", "right child = 2i + 2", "parent      = (i − 1) / 2", "~ 5 at [1] → kids [3], [4]") },
        { see: "The same heap laid out flat: root at [0], then the next row, and so on. Value 5 at slot 1 finds its children 9 and 7 at slots 3 and 4 by simple maths.",
          tip: "Because the array has no gaps, a heap is very memory-friendly and fast in practice." }],
      ["concept", "Insert: bubble up", "Add at the bottom, then swap upward while smaller than the parent.",
        W(heap, { nodes: { n1: v(10.5, 5.2, "1", "new", { state: "warn" }) }, edges: [...heap.edges, e("b", "n1")], flows: [f(["n1", "b", "r"], "write", 0.6)] }), [["Insert", "O(log n)"]],
        { see: "The new value 1 lands in the next free spot under 3. It is smaller than 3, so they swap; it is smaller than 2, so it swaps again and becomes the new root." }],
      ["concept", "Pop: sift down", "Take the top, move the last item up, then swap it down into place.",
        W(heap, { flows: [f(["r", "b", "g"], "event", 0.6)] }), [["Pop", "O(log n)"]],
        { see: "The root 2 is removed and the last item, 8, moves to the top. It swaps with its smaller child, 3, and keeps sinking until both children are bigger.",
          tip: "Always swap with the smaller child, or the heap rule breaks on the other side." }],
      ["concept", "Heapify in O(n)", "To build a heap from n items, sift down every parent, last one first. Most nodes are near the bottom and barely move.", {
        nodes: { r: v(4, 0.8, "9", "", { state: "warn" }), a: v(1.5, 3, "7", "", { state: "warn" }), b: v(6.5, 3, "8", "", { state: "warn" }), c: v(0, 5.2, "2"), d: v(3, 5.2, "5"), g: v(8, 5.2, "3") },
        edges: heap.edges, flows: [f(["b", "g"], "write", 0.6), f(["a", "c"], "write", 0.6), f(["r", "a", "c"], "write", 0.4)],
        panel: p("Heapify [9 7 8 2 5 3]", "layers", "8 sifts down past 3", "7 sifts down past 2", "9 sifts down twice", "~ result: 2 on top") }, [["Heapify", "O(n)", "good"], ["n inserts", "O(n log n)"]],
        { see: "This unsorted array is drawn as a tree. The parents 8, 7 and 9 sift down one by one, starting from 8, then 7, then the root 9; the leaves never move.",
          tip: "Half of all nodes are leaves and do no work. That's why the total is O(n), not O(n log n)." }],
      ["insight", "Priority queues and top-k", "Schedulers, Dijkstra and \"top 10 of a billion\" all use a heap.",
        W(heap, { panel: p("Top 10 of 1B", "trend", "keep a min-heap of size 10", "~ memory: 10 items, not 1B") }),
        { see: "The heap's root is the weakest of the current top 10. Each new item is compared only with that root; if it's bigger, swap it in.",
          tip: "A heap is not sorted. Finding anything other than the top still means scanning it all." }],
      ["tradeoff", "Best, worst and memory", "Push: best O(1), average O(1) on random data, worst O(log n) when a new minimum climbs to the root. Pop is O(log n). Memory O(n) in one flat array.",
        { viz: [{ type: "table", box: VL, cols: ["Best", "Average", "Worst"], rows: [
        { label: "Peek min", cells: [cg("O(1)"), cg("O(1)"), cg("O(1)")] },
        { label: "Push", hi: true, cells: [cg("O(1)"), cg("O(1)"), cw("O(log n)")] },
        { label: "Pop min", cells: ["O(log n)", "O(log n)", "O(log n)"] },
        { label: "Heapify n", cells: ["O(n)", "O(n)", "O(n)"] },
        { label: "Find any item", cells: [cg("O(1)"), "O(n)", cb("O(n)")] }] },
        { type: "bars", box: VR, title: "swaps for one push, heap of 1M (20 levels)", items: [
        { label: "best", v: 0, note: "0", tone: "green" }, { label: "random", v: 1.6, note: "≈ 1.6", tone: "green" }, { label: "new minimum", v: 20, note: "20", tone: "rose" }] }],
        panel: p("Memory", "layers", "~ one flat array, O(n)", "no pointers: children of i", "#   are 2i + 1 and 2i + 2", "heapsort  O(n log n), O(1) mem") },
        { see: "The table lists heap operations; push is highlighted. The bars count its swaps in a heap of 1M items: none when the new item is big, about 1.6 on random data, and all 20 levels when it is a new minimum.",
          tip: "For the top k of n, a size-k heap needs O(k) memory and O(n log k) time. Sorting everything needs O(n) memory and O(n log n)." }],
    ]);
  }

  {
    const trie = {
      nodes: { r: v(0, 3.2, "·", "root"), c: v(3, 3.2, "c"), a: v(6, 3.2, "a"), t: v(9, 1.2, "t", "cat ✓"), rr: v(9, 5.2, "r", "car ✓") },
      edges: [e("r", "c"), e("c", "a"), e("a", "t"), e("a", "rr")], flows: [f(["r", "c", "a", "rr"], "req", 0.6)],
    };
    BP.L("tries", "A tree of letters for instant prefix search.", [
      ["concept", "Prefix tree", "Each step down adds a letter. Words that share a start share a path.", trie,
        { see: "From the root, the path c → a is shared by \"cat\" and \"car\", then it splits into t and r. The dots spell out \"car\".",
          tip: "\"Trie\" comes from \"retrieval\". Many people say it like \"try\" to avoid mixing it up with \"tree\"." }],
      ["concept", "Insert a word", "To add \"cart\", walk c → a → r. Letters that already exist are reused; only the new \"t\" is created.",
        W(trie, { nodes: { x: v(12, 5.2, "t", "cart ✓", { state: "warn" }) }, edges: [...trie.edges, e("rr", "x")], flows: [f(["r", "c", "a", "rr", "x"], "write", 0.6)] }),
        { see: "The dots follow the existing letters c, a, r, then add one new node for the final t. Insert costs one step per letter, no matter how many words are stored." }],
      ["concept", "Mark the word ends", "Each node keeps a \"word ends here\" flag. \"car\" and \"cart\" both exist, but \"ca\" is only a prefix.",
        W(trie, { nodes: { x: v(12, 5.2, "t", "cart ✓"), a: { tag: { text: "not a word", tone: "plain" } }, rr: { tag: { text: "end ✓", tone: "good" } } }, edges: [...trie.edges, e("rr", "x")], flows: [f(["r", "c", "a"], "req", 0.6)] }),
        { see: "The \"r\" node is tagged as an end, so \"car\" is a word even though the path continues to \"cart\". The \"a\" node has no flag, so \"ca\" is not.",
          tip: "Forgetting this flag is the most common trie bug: \"car\" would only be found if nothing came after it." }],
      ["concept", "Autocomplete", "Walk the typed prefix, then collect every word below it.", {
        nodes: { u: n(0, 3, "browser", "Typed: \"ca\""), t: n(4, 3, "index", "Trie"), s: n(8, 3, "doc", "cat · car · cart") },
        edges: [e("u", "t"), e("t", "s")], flows: [f(["u", "t", "s"], "req", 1, { back: true })] }, [["Lookup", "O(prefix length)", "good"]],
        { see: "The search box sends \"ca\". The trie walks two letters, then gathers every word below that node and sends them back.",
          tip: "Real autocomplete stores a popularity score and keeps only the top few suggestions at each node." }],
      ["tradeoff", "Memory heavy", "Many small nodes. Radix tries merge single-child chains to save space.", {
        nodes: { a: v(0, 3, "c → a → r → t"), b: v(5, 3, "\"cart\"", "one node") }, edges: [e("a", "b")], flows: [f(["a", "b"], "write", 0.6)] },
        { see: "On the left, four nodes each hold one letter. On the right, the chain is merged into a single node holding \"cart\" — same meaning, far less memory." }],
      ["insight", "Where tries live", "Search suggestions, spell checkers, and routers finding the longest matching IP prefix.", {
        nodes: { t: n(3.5, 3, "index", "Trie"), a: n(0, 1.4, "browser", "Search box"), b: n(0, 4.6, "doc", "Spell check"), c: n(7, 3, "lb", "IP router") },
        edges: [e("a", "t"), e("b", "t"), e("t", "c")], flows: [] },
        { see: "One trie serves three jobs. All of them ask a prefix question: what starts with this, or what is the longest match?",
          tip: "In interviews, \"word search\" and \"replace words\" questions are usually tries." }],
      ["tradeoff", "Best, worst and memory", "Search costs O(L) for a word of length L, however many words are stored. Best O(1) if the first letter is missing. Memory O(total letters).",
        { viz: [{ type: "table", box: VL, cols: ["Best", "Average", "Worst"], rows: [
        { label: "Search", hi: true, cells: [cg("O(1)"), "O(L)", "O(L)"] },
        { label: "Insert", cells: ["O(L)", "O(L)", "O(L)"] },
        { label: "Starts with?", cells: [cg("O(1)"), "O(L)", "O(L)"] },
        { label: "Autocomplete", cells: ["O(L)", "O(L + k)", "O(L + k)"] },
        { label: "Delete", cells: ["O(L)", "O(L)", "O(L)"] }] },
        { type: "bars", box: VR, title: "memory: 1M words × 8 letters, no shared prefix", unit: " MB", items: [
        { label: "26-slot nodes", v: 1664, note: "1,664", tone: "rose" }, { label: "child lists", v: 192, note: "192", tone: "amber" }, { label: "raw letters", v: 8, note: "8", tone: "green" }] }] },
        { see: "Time is never the problem: every cell is O(L) or better, and k is the number of results. Memory is. With nothing shared, 8M nodes of 208 bytes take about 1.7 GB; nodes with a short child list take 192 MB; the letters alone are 8 MB.",
          tip: "26-slot child arrays are fast but cost 208 bytes per node. A small hash map per node saves memory and is a bit slower." }],
    ]);
  }

  BP.L("graphs", "Things and the connections between them.", [
    ["concept", "Nodes and edges", "People and friendships, cities and roads, pages and links — all graphs.", {
      nodes: { a: n(0, 1.4, "user", "Ana"), b: n(4, 1.4, "user", "Ben"), c: n(0, 4.6, "user", "Chen"), d: n(4, 4.6, "user", "Dee"), x: n(8, 3, "user", "Eli") },
      edges: [e("a", "b"), e("a", "c"), e("b", "d"), e("c", "d"), e("d", "x")], flows: [] },
      { see: "Five people (nodes) and five friendships (edges). Ana has two friends, so her degree is 2; Dee has three, so she's the best connected.",
        tip: "V is the usual name for the number of nodes and E for edges. Graph running times are written with them, like O(V + E)." }],
    ["concept", "Directed and weighted", "Edges can have a direction (follows) and a weight (distance, cost).", {
      nodes: { a: n(0, 3, "dns", "Pune"), b: n(4, 1.4, "dns", "Mumbai"), c: n(4, 4.6, "dns", "Nashik"), d: n(8, 3, "dns", "Surat") },
      edges: [e("a", "b", { label: "150 km", arrow: true }), e("a", "c", { label: "210 km", arrow: true }), e("b", "d", { label: "280 km", arrow: true }), e("c", "d", { label: "240 km", arrow: true })], flows: [] },
      { see: "Arrows show one-way roads from Pune toward Surat, and each label is the cost of that road. Via Mumbai is 430 km; via Nashik is 450 km." }],
    ["concept", "Storing a graph", "An adjacency list stores each node's neighbours — compact for sparse graphs. A matrix suits dense ones.", {
      nodes: { g: n(0, 3, "object", "Graph", "", { icon: "network" }), l: n(4, 1.4, "data", "Adjacency list", "Ana: Ben, Chen"), m: n(4, 4.6, "data", "Matrix", "n × n") },
      edges: [e("g", "l"), e("g", "m", "async")], flows: [] }, [["1M users, 200 friends", ""], ["List", "200M entries", "good"], ["Matrix", "10¹² cells", "bad"]],
      { see: "The same graph can be stored two ways. The list keeps only real friendships; the matrix keeps a yes/no cell for every possible pair.",
        tip: "Default to an adjacency list. Use a matrix only for small, dense graphs or when you need \"is A linked to B?\" in O(1)." }],
    ["concept", "Paths, cycles, groups", "A path is a chain of edges. A cycle returns to its start. A connected component is a group that can all reach each other.", {
      nodes: { a: n(0, 1.4, "user", "Ana"), b: n(4, 1.4, "user", "Ben"), c: n(0, 4.6, "user", "Chen"), d: n(4, 4.6, "user", "Dee"), x: n(8, 3, "user", "Eli"), y: n(11.5, 3, "user", "Fay", "", { state: "idle", tag: { text: "own group", tone: "plain" } }) },
      edges: [e("a", "b"), e("a", "c"), e("b", "d"), e("c", "d"), e("d", "x")], flows: [f(["a", "b", "d", "c", "a"], "event", 0.6)] },
      { see: "The dots loop Ana → Ben → Dee → Chen → Ana, which is a cycle. Fay has no edges, so she forms a second component on her own.",
        tip: "A graph with no cycles that's all connected is a tree." }],
    ["insight", "Match the question", "Most graph problems are one of a few questions, each with a go-to algorithm.", {
      nodes: { g: n(0, 3, "object", "Graph", "", { icon: "network" }) }, edges: [], flows: [],
      panel: p("Question → tool", "route", "fewest hops      → BFS", "cheapest route   → Dijkstra", "order with deps  → topo sort", "same group?      → union-find", "cheapest wiring  → MST") },
      { see: "One graph, many questions. The panel maps each common question to the algorithm that answers it; later lessons cover each one.",
        tip: "In interviews, first say what the nodes and edges are. Half the work is spotting that it's a graph at all." }],
    ["insight", "Graphs power", "Maps, social feeds, recommendations, package managers and knowledge graphs.", {
      nodes: { g: n(3.5, 3, "object", "Graph", "", { icon: "network" }), a: n(0, 1, "dns", "Maps"), b: n(0, 5.2, "users", "Social"), c: n(7, 1, "registry", "Packages"), d: n(7, 5.2, "db", "Knowledge graph") },
      edges: [e("a", "g"), e("b", "g"), e("g", "c"), e("g", "d")], flows: [] },
      { see: "Four real systems, all built on graphs. Roads, friendships, package dependencies and facts are each just nodes and edges." }],
    ["tradeoff", "Best, worst and memory", "Edge check with a list: best O(1), worst O(V) for a hub. A matrix answers in O(1) every time, but costs O(V²) memory.",
      { viz: [{ type: "table", box: [0, 0.8, 7.6, 6.4], cols: ["Adjacency list", "Matrix"], rows: [
      { label: "Edge A–B?", cells: [cw("O(1) to O(V)"), cg("O(1)")] },
      { label: "Neighbours", cells: [cg("O(degree)"), cw("O(V)")] },
      { label: "BFS / DFS", cells: [cg("O(V + E)"), cw("O(V²)")] },
      { label: "Memory", hi: true, cells: [cg("O(V + E)"), cb("O(V²)")] }] },
      { type: "bars", box: [8, 0.8, 13, 6.4], title: "memory for 1M users", items: [
      { label: "list", v: 0.0002, note: "200M entries", tone: "green" }, { label: "matrix", v: 1, note: "10¹² cells", tone: "rose" }] }] },
      { see: "The table compares the two layouts. The list's edge check is yellow because a hub can have V neighbours; the matrix's memory is red. The bars make it concrete: 1M users with 200M edges need 200M list entries, but 10¹² matrix cells.",
        tip: "The matrix buys O(1) edge checks with memory: 10¹² cells for 1M users, against 200M list entries." }],
  ]);

  // ================================================================ ALGORITHMS
  BP.L("sorting", "Putting things in order, and which way to do it.", [
    ["concept", "Why sort", "Sorted data makes searching, de-duplicating and merging fast.", {
      nodes: { a: n(0, 3, "data", "7 3 9 1 4"), s: n(4, 3, "worker", "Sort"), b: n(8, 3, "data", "1 3 4 7 9") }, edges: [e("a", "s"), e("s", "b")], flows: [f(["a", "s", "b"], "event", 0.8)] },
      { see: "Five numbers in any order go into the sorter and come out smallest to largest. Once sorted, duplicates sit next to each other and binary search works.",
        tip: "Comparison sorts can't beat O(n log n) in general. That's a proven lower bound." }],
    ["concept", "Insertion sort", "Take the next item and slide it left past bigger ones into place — like sorting playing cards in your hand.", {
      nodes: { a: v(0, 3, "3", "sorted"), b: v(2.8, 3, "7", "sorted"), c: v(5.6, 3, "9", "sorted"), d: v(8.4, 3, "1", "next", { state: "warn" }) },
      edges: [e("a", "b"), e("b", "c"), e("c", "d")], flows: [f(["d", "c", "b", "a"], "write", 0.6)],
      panel: p("Insertion sort", "list", "[7] 3 9 1", "[3 7] 9 1", "[3 7 9] 1", "~ [1 3 7 9]") }, [["Time", "O(n²)", "warn"], ["Nearly sorted", "≈ O(n)", "good"]],
      { see: "The first three cards are already in order. The next card, 1, slides left past 9, 7 and 3 until nothing bigger is in front of it.",
        tip: "Fast libraries switch to insertion sort for tiny pieces (under about 16 items) because it has almost no overhead." }],
    ["concept", "Merge sort", "Split in half, sort each half, merge them. Always O(n log n) and keeps equal items in order.", {
      nodes: { a: n(0, 3, "data", "7 3 9 1"), l: n(3.5, 1.4, "data", "3 7"), r: n(3.5, 4.6, "data", "1 9"), m: n(7, 3, "data", "1 3 7 9") },
      edges: [e("a", "l"), e("a", "r"), e("l", "m"), e("r", "m")], flows: [f(["a", "l", "m"], "event", 0.6), f(["a", "r", "m"], "event", 0.6)] }, [["Time", "O(n log n)", "good"]],
      { see: "The list splits into two halves, each half gets sorted, and the merge step picks the smaller front item each time: 1, 3, 7, 9.",
        tip: "Merge sort needs O(n) extra memory for merging. That's its main cost." }],
    ["concept", "Quick sort", "Pick a pivot, put smaller items left and bigger right, repeat. Very fast in practice, in place.", {
      nodes: { a: n(0, 3, "data", "7 3 9 1 4"), p1: v(4, 3, "pivot 4"), l: n(8, 1.4, "data", "3 1"), r: n(8, 4.6, "data", "7 9") },
      edges: [e("a", "p1"), e("p1", "l"), e("p1", "r")], flows: [f(["a", "p1", "l"], "event", 0.6), f(["a", "p1", "r"], "event", 0.6)],
      panel: p("Partition around 4", "split", "7 → right", "3 → left", "9 → right, 1 → left", "~ [3 1] 4 [7 9]", "# then sort each side") }, [["Average", "O(n log n)", "good"], ["Worst", "O(n²)", "warn"]],
      { see: "Every item is compared with the pivot 4 and sent left or right. 4 is now in its final place, and each side is sorted the same way.",
        tip: "Always picking the first item as pivot makes sorted input O(n²). Pick a random item or the median of three." }],
    ["tradeoff", "Stable sorting", "A stable sort keeps equal items in their original order. Sort by price, and same-price items stay in the order you had them.", {
      nodes: { x1: v(0, 1, "Ben", "₹499"), x2: v(0, 3.2, "Ana", "₹299"), x3: v(0, 5.4, "Cy", "₹499"), y1: v(6, 1, "Ana", "₹299"), y2: v(6, 3.2, "Ben", "₹499", { tag: { text: "still first", tone: "good" } }), y3: v(6, 5.4, "Cy", "₹499") },
      edges: [e("x2", "y1"), e("x1", "y2"), e("x3", "y3")], flows: [f(["x2", "y1"], "event", 0.6), f(["x1", "y2"], "event", 0.6), f(["x3", "y3"], "event", 0.6)] },
      { see: "Ben and Cy both cost ₹499. Ben came first on the left, and after sorting by price he is still ahead of Cy on the right.",
        tip: "Merge and insertion sort are stable; quick sort and heap sort usually are not. Stability lets you sort by name, then by price, and keep both." }],
    ["concept", "Counting and radix sort", "For small whole numbers, count each value instead of comparing. O(n).", {
      nodes: { a: n(0, 3, "data", "ages 0–120"), c: n(4, 3, "data", "count[age]"), b: n(8, 3, "data", "sorted") }, edges: [e("a", "c"), e("c", "b")], flows: [f(["a", "c", "b"], "event", 0.8)] }, [["Time", "O(n)", "good"]],
      { see: "Each age goes into a counter slot (how many 20s, how many 21s…). Reading the counters in order gives the sorted list without a single comparison." }],
    ["concept", "Bigger than memory", "External sort: sort chunks that fit, write them out, then merge the chunks with a heap.", {
      nodes: { d: n(0, 3, "data", "1 TB file"), a: n(3.5, 1.4, "file", "Sorted chunk"), b: n(3.5, 4.6, "file", "Sorted chunk"), m: n(7, 3, "worker", "k-way merge"), o: n(10.5, 3, "data", "Sorted file") },
      edges: [e("d", "a"), e("d", "b"), e("a", "m"), e("b", "m"), e("m", "o")], flows: [f(["d", "a", "m", "o"], "event", 0.6), f(["d", "b", "m"], "event", 0.6)] },
      { see: "The 1 TB file is cut into chunks that fit in memory, each sorted and saved. The merger keeps one front item per chunk in a heap and always takes the smallest.",
        tip: "Python and Java use Timsort, a merge/insertion hybrid that's very fast on partly sorted data." }],
    ["tradeoff", "Cost: comparison sorts", "Insertion sort: O(n) on sorted input, O(n²) on reversed. Quick sort: O(n log n) average, O(n²) on sorted input with a first-item pivot. Merge and heap: always O(n log n).",
      { viz: [{ type: "table", box: VL, cols: ["Best", "Average", "Worst", "Memory"], rows: [
      { label: "Insertion", cells: [cg("O(n)"), cb("O(n²)"), cb("O(n²)"), cg("O(1)")] },
      { label: "Merge", cells: ["O(n log n)", "O(n log n)", cg("O(n log n)"), cw("O(n)")] },
      { label: "Quick", hi: true, cells: ["O(n log n)", "O(n log n)", cb("O(n²)"), "O(log n)"] },
      { label: "Heap", cells: ["O(n log n)", "O(n log n)", cg("O(n log n)"), cg("O(1)")] },
      { label: "Timsort", cells: [cg("O(n)"), "O(n log n)", cg("O(n log n)"), cw("O(n)")] }] },
      { type: "plot", box: VR, title: "steps to sort n items", x: [0, 100], y: [0, 12000], xt: [0, 50, 100], yt: [0, 5000, 10000], xlabel: "n",
      fns: [{ f: (n) => n * n, tone: "rose", label: "n²", lx: 72 }, { f: (n) => n * Math.log2(Math.max(n, 1)), tone: "green", label: "n log n", lx: 35 }],
      pts: [{ x: 100, y: 10000, label: "quick, bad pivot: 10,000", tone: "rose", left: true }, { x: 100, y: 664, label: "merge, heap: 664", tone: "green", left: true }] }] },
      { see: "Rows are sorts, columns are cases; red cells are the inputs that hurt. The curves show why: at n = 100, a bad pivot costs 10,000 steps against 664 for n log n, and the gap keeps growing.",
        tip: "Merge sort spends O(n) memory for a guaranteed O(n log n) and stability. Heap sort needs O(1) extra but isn't stable." }],
    ["tradeoff", "Cost: non-comparison sorts", "Counting sort is O(n + k) time and memory, where k is the value range. Radix: O(d·(n + b)). Bucket: O(n) average, O(n²) if all values land in one bucket.",
      { viz: [{ type: "table", box: VL, cols: ["Best", "Average", "Worst", "Memory"], rows: [
      { label: "Counting", cells: ["O(n + k)", "O(n + k)", "O(n + k)", cw("O(n + k)")] },
      { label: "Radix", cells: ["O(d·(n + b))", "O(d·(n + b))", "O(d·(n + b))", "O(n + b)"] },
      { label: "Bucket", hi: true, cells: [cg("O(n)"), cg("O(n)"), cb("O(n²)"), "O(n)"] }] },
      { type: "bars", box: VR, title: "counters needed", items: [
      { label: "ages 0–120", v: 121, note: "121", tone: "green" }, { label: "radix, base 256", v: 256, note: "256", tone: "green" }, { label: "32-bit keys", v: 4.3e9, note: "4.3 billion", tone: "rose" }] }],
      panel: p("1M ages, 0 to 120", "chart", "~ about 2M steps, no compares", "radix base 256: 4 passes", "! 32-bit counting: 16 GB") },
      { see: "The table shows three sorts that count instead of compare; bucket sort's worst cell is red because clumped values all fall into one bucket. The bars show the memory catch: 121 counters for ages, 256 per radix pass, but 4.3 billion to count 32-bit keys directly.",
        tip: "32-bit keys need 4 billion counters (16 GB). Radix in base 256 uses 256 counters and 4 passes: far less memory, a bit more time." }],
  ]);

  {
    const arr = {
      nodes: { a: v(0, 3, "8", "[0]"), b: v(2.8, 3, "15", "[1]"), c: v(5.6, 3, "21", "[2]"), d: v(8.4, 3, "30", "[3]"), g: v(11.2, 3, "42", "[4]") },
      edges: [e("a", "b"), e("b", "c"), e("c", "d"), e("d", "g")], flows: [],
    };
    BP.L("binary-search", "Find anything in sorted data by halving.", [
      ["concept", "Check the middle", "Compare with the middle item and throw away the half that can't contain the target.", {
        nodes: { a: v(0, 3, "1 … 1000"), b: v(3, 3, "501 … 1000"), c: v(6, 3, "501 … 750"), d: v(9, 3, "642", "found") },
        edges: [e("a", "b"), e("b", "c"), e("c", "d")], flows: [f(["a", "b", "c", "d"], "req", 0.8)] },
        { see: "Looking for 642 in 1 to 1000. The middle is 500, too small, so the left half is dropped; each box is the range still worth searching.",
          tip: "It only works on sorted data. Sorting first costs O(n log n), so it pays off when you search many times." }],
      ["concept", "Walk-through", "Find 30. lo and hi mark the range still possible; mid is checked each round.",
        W(arr, { nodes: { a: { tag: { text: "lo", tone: "plain" } }, c: { state: "warn", tag: { text: "mid", tone: "warn" } }, g: { tag: { text: "hi", tone: "plain" } } }, flows: [f(["a", "b", "c"], "req", 0.6), f(["g", "d", "c"], "req", 0.6)],
          panel: p("Find 30", "search", "lo 0, hi 4 → mid 2", "a[2] = 21 < 30", "~ so lo = 3") }),
        { see: "lo is at slot 0 and hi at slot 4, so mid is slot 2. It holds 21, which is too small, so everything up to slot 2 is thrown away." }],
      ["concept", "Found in two checks", "Now lo = 3 and hi = 4, so mid = 3. a[3] is 30. Done — two checks instead of four.",
        W(arr, { nodes: { a: { state: "idle" }, b: { state: "idle" }, c: { state: "idle" }, d: { state: "ok", tag: { text: "found", tone: "good" } }, g: { tag: { text: "hi", tone: "plain" } } }, flows: [] }),
        { see: "Slots 0–2 are now out of the running. The middle of what's left is slot 3, which holds 30, and the search stops.",
          tip: "If lo passes hi, the value isn't there — and lo is exactly where it would be inserted." }],
      ["concept", "Tiny step counts", "A billion sorted items need about 30 checks.", {
        nodes: { a: n(0, 3, "data", "1B sorted items"), b: n(4, 3, "class", "Binary search"), c: n(8, 3, "object", "30 checks", "", { tag: { text: "O(log n)", tone: "good" } }) },
        edges: [e("a", "b"), e("b", "c")], flows: [f(["a", "b", "c"], "req", 1)] },
        { see: "A billion items go in and the answer comes out after about 30 checks, because 2³⁰ is just over a billion." }],
      ["concept", "Find the boundary", "Often you want the first item that passes a test, like the first bad release. Keep halving until the yes/no edge is pinned down.", {
        nodes: { a: v(0, 3, "v1", "ok", { state: "ok" }), b: v(2.8, 3, "v2", "ok", { state: "ok" }), c: v(5.6, 3, "v3", "bad", { state: "down", tag: { text: "first bad", tone: "bad" } }), d: v(8.4, 3, "v4", "bad", { state: "down" }), g: v(11.2, 3, "v5", "bad", { state: "down" }) },
        edges: [e("a", "b"), e("b", "c"), e("c", "d"), e("d", "g")], flows: [f(["a", "b", "c"], "req", 0.6), f(["g", "d", "c"], "req", 0.6)] },
        { see: "Releases v1 and v2 are fine; from v3 on they're broken. Binary search on \"is this one bad?\" closes in from both sides on v3.",
          tip: "git bisect does exactly this to find the commit that broke a build." }],
      ["concept", "Search the answer", "If \"is X enough?\" flips from no to yes, binary-search X — like the smallest server count that meets demand.", {
        nodes: { a: v(0, 3, "1 server", "too slow", { state: "warn" }), b: v(4, 3, "8 servers", "?"), c: v(8, 3, "16 servers", "fine") },
        edges: [e("a", "b"), e("b", "c")], flows: [f(["a", "b"], "req", 0.6), f(["c", "b"], "req", 0.6)] },
        { see: "One server is too slow and 16 is fine, so the answer is somewhere between. Test 8 next and halve again, without trying every number." }],
      ["problem", "Easy to get wrong", "Off-by-one bounds and unsorted input are the classic bugs. Test the edges.", {
        nodes: { a: v(0, 3, "lo = 0"), b: v(4, 3, "mid", "", { tag: { text: "lo + (hi − lo) / 2", tone: "plain" } }), c: v(8, 3, "hi = n − 1") },
        edges: [e("a", "b"), e("b", "c")], flows: [] },
        { see: "The three variables that every binary search needs. The tag shows the safe way to find mid.",
          tip: "(lo + hi) / 2 can overflow with big numbers in Java or C. lo + (hi − lo) / 2 can't. Test with 0, 1 and 2 items." }],
      ["tradeoff", "Best, worst and memory", "Best O(1) if the first middle is the target. Average and worst O(log n); the worst is a missing target. Memory O(1) as a loop.",
        { viz: [{ type: "table", box: VL, cols: ["Best", "Average", "Worst", "Memory"], rows: [
        { label: "Binary (loop)", hi: true, cells: [cg("O(1)"), cg("O(log n)"), cg("O(log n)"), cg("O(1)")] },
        { label: "Binary (recursive)", cells: [cg("O(1)"), cg("O(log n)"), cg("O(log n)"), cw("O(log n)")] },
        { label: "Linear scan", cells: [cg("O(1)"), "O(n)", cb("O(n)"), cg("O(1)")] },
        { label: "Hash set", cells: [cg("O(1)"), cg("O(1)"), cw("O(n)"), cw("O(n)")] }] },
        { type: "bars", box: VR, title: "binary search checks, 1M sorted items", items: [
        { label: "best", v: 1, note: "1", tone: "green" }, { label: "average", v: 19, note: "≈ 19", tone: "green" }, { label: "worst", v: 20, note: "20", tone: "amber" }] }] },
        { see: "The table compares binary search with a scan and a hash set; the recursive version pays O(log n) stack. The bars count checks on 1M sorted items: 1 if the first middle hits, about 19 on average, and 20 when the target is missing.",
          tip: "A hash set gives O(1) lookups but costs O(n) memory and can't find the nearest value. A sorted array needs no extra memory." }],
    ]);
  }

  BP.L("two-pointers", "Turn many nested loops into one pass.", [
    ["concept", "Two pointers", "In a sorted list, find a pair summing to 9: start at both ends. Too big? Move right in. Too small? Move left in.", {
      nodes: { l: v(0, 3, "1", "left"), a: v(2.8, 3, "3"), b: v(5.6, 3, "6"), r: v(8.4, 3, "9", "right") },
      edges: [e("l", "a"), e("a", "b"), e("b", "r")], flows: [f(["l", "a"], "event", 0.6), f(["r", "b"], "event", 0.6)],
      panel: p("Target 9", "target", "1 + 9 = 10  too big → r−−", "1 + 6 = 7   too small → l++", "~ 3 + 6 = 9 ✓") }, [["Time", "O(n)", "good"], ["Nested loops", "O(n²)", "warn"]],
      { see: "One pointer starts at 1, the other at 9. The dots show both moving inward one step each round until they land on 3 and 6.",
        tip: "Unsorted input? Sort first (O(n log n)) or use a hash set instead." }],
    ["insight", "Why it's safe", "1 + 9 is already too big, and 1 is the smallest left. So 9 can't be in any pair — drop it for good.", {
      nodes: { l: v(0, 3, "1", "left"), a: v(2.8, 3, "3"), b: v(5.6, 3, "6", "right"), r: v(8.4, 3, "9", "", { state: "idle", tag: { text: "ruled out", tone: "plain" } }) },
      edges: [e("l", "a"), e("a", "b"), e("b", "r", "off")], flows: [f(["l", "a"], "event", 0.6)] },
      { see: "9 is tagged ruled out and its link is cut. Every move throws away one item for certain, so after at most n moves the search is over." }],
    ["concept", "Same direction", "A slow \"write\" pointer and a fast \"read\" pointer. Remove duplicates from [1 1 2 3 3] in place.", {
      nodes: { a: v(0, 3, "1"), b: v(2.8, 3, "2", "", { tag: { text: "write", tone: "good" } }), c: v(5.6, 3, "3"), d: v(8.4, 3, "3"), g: v(11.2, 3, "3", "", { tag: { text: "read", tone: "warn" } }) },
      edges: [e("a", "b"), e("b", "c"), e("c", "d"), e("d", "g")], flows: [f(["a", "b", "c", "d", "g"], "event", 0.6)],
      panel: p("Dedupe", "list", "read moves every step", "new value? copy to write", "~ result: [1 2 3]") },
      { see: "Read scans every item; write only moves when read finds something new. The first three slots now hold 1, 2, 3; the rest is leftover.",
        tip: "This is how you move zeros to the end or filter an array without extra memory." }],
    ["concept", "Sliding window", "Keep a window over the data: grow the right edge, shrink the left when a rule breaks.", {
      nodes: { a: v(0, 3, "a"), b: v(2.8, 3, "b", "", { state: "warn" }), c: v(5.6, 3, "c", "", { state: "warn" }), d: v(8.4, 3, "a", "", { state: "warn" }) },
      edges: [e("a", "b"), e("b", "c"), e("c", "d")], flows: [f(["b", "c", "d"], "event", 0.6)],
      panel: p("Longest run, no repeats", "eye", "window [b c a]", "~ length 3") },
      { see: "The orange cells are the window. Adding the second \"a\" would repeat a letter, so the left edge moved past the first \"a\"." }],
    ["concept", "Fast and slow", "One pointer moves twice as fast. If they ever meet, the list has a loop.", {
      nodes: { a: v(0, 1.4, "1"), b: v(3.5, 1.4, "2"), c: v(7, 1.4, "3"), d: v(7, 4.6, "4"), g: v(3.5, 4.6, "5", "", { tag: { text: "meet = cycle", tone: "warn" } }) },
      edges: [e("a", "b"), e("b", "c"), e("c", "d"), e("d", "g"), e("g", "b")], flows: [f(["b", "c", "d", "g", "b"], "event", 0.8)] },
      { see: "Node 5 links back to 2, making a loop. A fast pointer laps the slow one inside the loop, and they meet at 5.",
        tip: "The same trick finds the middle of a list: when fast hits the end, slow is halfway." }],
    ["insight", "Spot the pattern", "Sorted input, pairs, ranges, subarrays — think pointers before nested loops.", {
      nodes: { a: n(0, 3, "class", "Nested loops", "O(n²)", { state: "warn" }), b: n(5, 3, "class", "Two pointers", "O(n)") }, edges: [e("a", "b")], flows: [f(["a", "b"], "event", 0.6)] },
      { see: "A double loop on the left becomes one pass on the right. The clue is usually a sorted array or a \"contiguous\" range." }],
    ["tradeoff", "Best, worst and memory", "Best O(1) if the two ends already add up. Worst O(n) when no pair exists and the pointers meet. Memory O(1).",
      { viz: [{ type: "table", box: VL, cols: ["Best", "Average", "Worst", "Memory"], rows: [
      { label: "Two pointers", hi: true, cells: [cg("O(1)"), "O(n)", "O(n)", cg("O(1)")] },
      { label: "Sort, then pointers", cells: ["O(n log n)", "O(n log n)", "O(n log n)", cg("O(1)")] },
      { label: "Hash set", cells: [cg("O(1)"), "O(n)", "O(n)", cw("O(n)")] },
      { label: "Nested loops", cells: [cg("O(1)"), cb("O(n²)"), cb("O(n²)"), cg("O(1)")] },
      { label: "3-sum, pointers", cells: ["O(n²)", "O(n²)", "O(n²)", cg("O(1)")] }] },
      { type: "plot", box: VR, title: "checks to find a pair (worst case)", x: [0, 100], y: [0, 5500], xt: [0, 50, 100], yt: [0, 2500, 5000], xlabel: "n",
      fns: [{ f: (n) => (n * (n - 1)) / 2, tone: "rose", label: "nested loops", lx: 55 }, { f: (n) => n, tone: "green", label: "two pointers", lx: 30 }],
      pts: [{ x: 100, y: 4950, label: "4,950", tone: "rose", left: true }, { x: 100, y: 100, label: "≤ 100", tone: "green", left: true }] }] },
      { see: "The table lists ways to find a pair that sums to a target. The plot compares the worst cases on 100 sorted items: nested loops try all 4,950 pairs, while two pointers stop after at most 100 checks.",
        tip: "Unsorted input? Sort and use pointers (O(n log n), little memory), or a hash set (O(n) time, O(n) memory)." }],
  ], "Intermediate");

  {
    const g = {
      nodes: { s: n(0, 3.2, "user", "You", "start"), a: n(3.5, 1, "user", "Ana"), b: n(3.5, 5.4, "user", "Ben"), c: n(7, 1, "user", "Chen"), d: n(7, 5.4, "user", "Dee"), x: n(10.5, 3.2, "user", "Eli") },
      edges: [e("s", "a"), e("s", "b"), e("a", "c"), e("b", "d"), e("c", "x"), e("d", "x")], flows: [],
    };
    const cell = (c, r, land, x = {}) => v(c, r, land ? "land" : "water", "", { state: land ? "ok" : "idle", ...x });
    BP.L("bfs-dfs", "Two ways to explore a graph.", [
      ["concept", "Breadth-first", "Visit all neighbours, then their neighbours — level by level, using a queue. Finds the fewest hops.",
        W(g, { nodes: { a: { tag: { text: "1 hop", tone: "plain" } }, b: { tag: { text: "1 hop", tone: "plain" } }, c: { tag: { text: "2 hops", tone: "plain" } }, d: { tag: { text: "2 hops", tone: "plain" } }, x: { tag: { text: "3 hops", tone: "good" } } },
          flows: [f(["s", "a"], "event", 0.6), f(["s", "b"], "event", 0.6), f(["a", "c"], "event", 0.4), f(["b", "d"], "event", 0.4)], panel: p("Queue", "list", "[You]", "[Ana, Ben]", "[Ben, Chen] → [Chen, Dee]", "~ Eli reached in 3 hops") }),
        { see: "From You, the dots reach Ana and Ben first (tagged 1 hop), then Chen and Dee (2 hops), then Eli (3 hops). The queue always serves the oldest waiting person first.",
          tip: "BFS gives shortest paths only when every edge costs the same. With weights, use Dijkstra." }],
      ["concept", "Depth-first", "Go as deep as possible, then back up — using a stack or recursion. Good for mazes and cycles.",
        W(g, { nodes: { s: { tag: { text: "1st", tone: "good" } }, a: { tag: { text: "2nd", tone: "good" } }, c: { tag: { text: "3rd", tone: "good" } }, x: { tag: { text: "4th", tone: "good" } }, b: { state: "idle" }, d: { state: "idle" } },
          flows: [f(["s", "a", "c", "x"], "event", 0.6)], panel: p("Order", "list", "You → Ana → Chen → Eli", "~ then back to Ben") }),
        { see: "The tags show the visit order: You, Ana, Chen, Eli, straight down one path. Ben and Dee stay grey because the walk hasn't backed up to them yet.",
          tip: "Swap the queue in BFS for a stack and you get DFS. That's the only difference." }],
      ["problem", "Going in circles", "Without a visited set, a loop in the graph means walking forever.",
        W(g, { edges: [...g.edges, e("x", "s", "async")], nodes: { x: { tag: { text: "seen again!", tone: "bad" } } } }),
        { see: "A new dashed edge links Eli back to You. Without memory, the walk goes You → … → Eli → You → … again and again." }],
      ["fix", "Mark as visited", "Mark each node when you first add it, and skip it next time. Every node and edge is handled once: O(V + E).",
        W(g, { edges: [...g.edges, e("x", "s", "async")], nodes: { s: { tag: { text: "seen", tone: "good" } }, a: { tag: { text: "seen", tone: "good" } }, b: { tag: { text: "seen", tone: "good" } } }, flows: [f(["s", "a"], "event", 0.6), f(["s", "b"], "event", 0.6)] }), [["Time", "O(V + E)", "good"]],
        { see: "You, Ana and Ben now carry a \"seen\" tag. When the walk later reaches You again through Eli, it sees the tag and stops.",
          tip: "Mark nodes when you add them to the queue, not when you take them out, or the same node can be queued many times." }],
      ["concept", "Grids are graphs", "Each cell links to its 4 neighbours. Start on one land cell and BFS or DFS marks the whole island — like paint-bucket fill.", {
        nodes: { c00: cell(0, 1.2, true, { tag: { text: "start", tone: "good" } }), c01: cell(3.5, 1.2, true), c02: cell(7, 1.2, false), c10: cell(0, 4.8, true), c11: cell(3.5, 4.8, false), c12: cell(7, 4.8, true, { state: "warn", tag: { text: "island 2", tone: "warn" } }) },
        edges: [e("c00", "c01"), e("c00", "c10"), e("c01", "c02", "off"), e("c10", "c11", "off"), e("c02", "c12", "off"), e("c11", "c12", "off")],
        flows: [f(["c00", "c01"], "event", 0.6), f(["c00", "c10"], "event", 0.6)],
        panel: p("Count islands", "grid", "for each land cell:", "  not seen? fill it", "  islands += 1", "~ answer: 2") },
        { see: "A 2 × 3 map of land and water. The fill starts at the top-left and spreads to the two land cells touching it; the cell tagged island 2 isn't connected, so it's a second island.",
          tip: "\"Number of islands\" and \"rotting oranges\" are classic interview grid questions. Rotting oranges uses BFS to count minutes." }],
      ["insight", "Which one?", "Shortest hops or \"people you may know\": BFS. Dependencies, cycles, puzzles: DFS.", g,
        { see: "The same small graph either way. BFS grows in rings around You; DFS follows one road to the end first. Both visit everyone in O(V + E)." }],
      ["tradeoff", "Best, worst and memory", "Best O(1) if the start is the target. Worst O(V + E) when the target is unreachable. Memory O(V): the visited set plus a queue or stack.",
        { viz: [{ type: "table", box: VL, cols: ["Best", "Average", "Worst", "Memory"], rows: [
        { label: "BFS", hi: true, cells: [cg("O(1)"), "O(V + E)", cb("O(V + E)"), "O(V)"] },
        { label: "DFS", cells: [cg("O(1)"), "O(V + E)", cb("O(V + E)"), "O(V)"] },
        { label: "Matrix input", cells: [cg("O(1)"), "O(V²)", cb("O(V²)"), cw("O(V²)")] },
        { label: "Grid", cells: [cg("O(1)"), "O(R·C)", cb("O(R·C)"), "O(R·C)"] }] },
        { type: "bars", box: VR, title: "nodes held: 10 children, depth 6", items: [
        { label: "BFS queue", v: 1000000, note: "≈ 1M", tone: "rose" }, { label: "DFS stack", v: 60, note: "≈ 60", tone: "green" }, { label: "iterative deepening", v: 60, note: "≈ 60", tone: "green" }] }] },
        { see: "Both searches cost O(V + E) in the worst case, when the target can't be reached and every node and edge is touched. The bars show where they differ: on a wide tree, BFS queues about a million nodes while DFS holds about 60.",
          tip: "Wide tree, 10 children, depth 6: BFS queues ~1M nodes, DFS holds ~60. Iterative deepening gets BFS answers with DFS memory." }],
    ]);
  }

  {
    const roads = {
      nodes: { a: n(0, 3, "dns", "Home"), b: n(4, 1, "dns", "Junction A"), c: n(4, 5.4, "dns", "Junction B"), d: n(8.5, 3, "dns", "Office") },
      edges: [e("a", "b", { label: "4 min" }), e("a", "c", { label: "2 min" }), e("b", "d", { label: "3 min" }), e("c", "d", { label: "9 min" })], flows: [],
    };
    BP.L("shortest-paths", "The cheapest route through a weighted graph.", [
      ["problem", "Fewest hops isn't fastest", "Both routes are two hops, but one takes 7 minutes and the other 11.", roads,
        { see: "Two ways from Home to the Office, each through one junction. The labels are travel times: 4 + 3 = 7 via A, 2 + 9 = 11 via B.",
          tip: "BFS would treat both routes as equal because it only counts hops." }],
      ["concept", "Dijkstra", "Always expand the closest place you haven't finished, using a heap. Works with non-negative weights.",
        W(roads, { flows: [f(["a", "b", "d"], "req", 0.6)], nodes: { d: { tag: { text: "7 min", tone: "good" } } } }), [["Time", "O(E log V)"]],
        { see: "The dots take the route through Junction A, and the Office is tagged 7 min. Dijkstra keeps a best-known time for each place and improves it as it goes." }],
      ["concept", "Walk-through: first pops", "Start: Home = 0, rest = ∞. Pop Home: A = 4, B = 2. Pop B (smallest): Office = 2 + 9 = 11.",
        W(roads, { nodes: { a: { state: "idle", tag: { text: "0 done", tone: "plain" } }, b: { tag: { text: "4", tone: "plain" } }, c: { state: "idle", tag: { text: "2 done", tone: "plain" } }, d: { tag: { text: "11?", tone: "warn" } } }, flows: [f(["a", "c", "d"], "event", 0.6)],
          panel: p("Heap (time, place)", "list", "(0 Home)", "→ (2 B) (4 A)", "→ (4 A) (11 Office)") }),
        { see: "Home and Junction B are tagged done. The dots go Home → B → Office, which gives the Office a first guess of 11 minutes.",
          tip: "A place is final the moment it's popped. Nothing cheaper can show up later, because all weights are non-negative." }],
      ["concept", "Walk-through: relax", "Pop A (4): 4 + 3 = 7 beats 11, so the Office improves to 7. Pop Office: done.",
        W(roads, { nodes: { a: { state: "idle", tag: { text: "0 done", tone: "plain" } }, b: { state: "idle", tag: { text: "4 done", tone: "plain" } }, c: { state: "idle", tag: { text: "2 done", tone: "plain" } }, d: { state: "ok", tag: { text: "7 ✓", tone: "good" } } }, flows: [f(["a", "b", "d"], "req", 0.6)],
          panel: p("Best times", "route", "Home   0", "B      2", "A      4", "~ Office 7 (was 11)") }),
        { see: "Junction A is now done too. The route through it is shorter, so the Office tag changes from 11? to 7. This update is called relaxing an edge.",
          tip: "Store each place's parent when you relax it. Walking parents back from the Office gives the actual route." }],
      ["concept", "A*", "Add a guess of the remaining distance (like straight-line distance) to steer toward the goal. Maps use this.",
        W(roads, { nodes: { a: { tag: { text: "start", tone: "plain" } }, b: { tag: { text: "4 + 3 left = 7", tone: "good" } }, c: { tag: { text: "2 + 8 left = 10", tone: "warn" } }, d: { tag: { text: "goal", tone: "plain" } } },
          flows: [f(["a", "b", "d"], "req", 0.6)], panel: p("A*", "target", "score = distance so far", "~ + estimated distance left") }),
        { see: "Each junction is tagged with time so far plus a guess of time left. Junction A scores 7 and Junction B 10, so A* heads for A first and reaches the Office without exploring B further." }],
      ["concept", "Other cases", "Negative weights: Bellman-Ford. Every pair of places: Floyd–Warshall.",
        W(roads, { viz: [{ type: "table", box: [10, 0.8, 13, 6.4], title: "Pick by graph", cols: ["Use"], rows: [
            { label: "weights ≥ 0", cells: ["Dijkstra, A*"], hi: true }, { label: "negative", cells: ["Bellman-Ford"] },
            { label: "all pairs", cells: ["Floyd–Warshall"] }, { label: "all weights 1", cells: ["BFS"] }] }] }),
        { see: "The table beside the map says which algorithm fits which kind of graph. This road map has only non-negative times, so Dijkstra or A* is the pick.",
          tip: "Bellman-Ford is O(V·E) and can also spot a negative cycle, where a loop keeps getting cheaper forever." }],
      ["tradeoff", "Cost: Dijkstra and A*", "Dijkstra with a binary heap: O((V + E) log V) time, O(V + E) memory. Best: the target is popped early. Worst: it's far away or unreachable.",
        { viz: [{ type: "table", box: VF, cols: ["Best", "Average", "Worst", "Memory"], rows: [
        { label: "Binary heap", hi: true, cells: [cg("a few pops"), "O((V+E) log V)", cb("O((V+E) log V)"), "O(V + E)"] },
        { label: "Plain array", cells: ["O(V)", "O(V²)", "O(V²)", cg("O(V)")] },
        { label: "Fibonacci heap", cells: [cg("a few pops"), "O(E + V log V)", "O(E + V log V)", "O(V + E)"] },
        { label: "A*, good guess", cells: [cg("a few pops"), cg("far fewer pops"), "= Dijkstra", "O(V + E)"] },
        { label: "A*, guess 0", cells: [cg("a few pops"), "= Dijkstra", "= Dijkstra", "O(V + E)"] }] }] },
        { see: "Rows are ways to run a shortest-path search. Best is an early stop when the target is near; worst is a far or unreachable target, where the whole graph is explored. A* only beats Dijkstra when its distance guess is good.",
          tip: "Map apps precompute shortcuts, spending memory once so each route query takes milliseconds." }],
      ["tradeoff", "Cost: Bellman-Ford and Floyd", "BFS is O(V + E) when all weights are 1. Bellman-Ford is O(V·E), best O(E) if a pass changes nothing. Floyd–Warshall is always O(V³) time, O(V²) memory.",
        { viz: [{ type: "table", box: VL, cols: ["Best", "Average", "Worst", "Memory"], rows: [
        { label: "BFS", cells: [cg("O(V + E)"), cg("O(V + E)"), cg("O(V + E)"), "O(V)"] },
        { label: "Bellman-Ford", cells: [cg("O(E)"), "O(V·E)", cw("O(V·E)"), "O(V)"] },
        { label: "Floyd–Warshall", hi: true, cells: [cb("O(V³)"), cb("O(V³)"), cb("O(V³)"), cw("O(V²)")] }] },
        { type: "bars", box: VR, title: "Floyd–Warshall table, 4 B per cell", unit: " MB", items: [
        { label: "1,000 nodes", v: 4, tone: "green" }, { label: "5,000 nodes", v: 100, tone: "amber" }, { label: "10,000 nodes", v: 400, tone: "rose" }] }] },
        { see: "BFS only works when every weight is 1, but then it wins. Floyd–Warshall's row is red in every case: it always does V³ work, even on a sparse graph. The bars show its V × V table growing to 400 MB at 10,000 nodes.",
          tip: "Floyd–Warshall's table answers any pair in O(1), but 10,000 nodes means 100M cells, about 400 MB." }],
    ], "Intermediate");
  }

  {
    const build = {
      nodes: { a: n(0, 3, "file", "fetch deps"), b: n(3.5, 1.4, "worker", "compile"), c: n(3.5, 4.6, "worker", "build assets"), d: n(7, 3, "pipeline", "package"), x: n(10.5, 3, "server", "deploy", "", { icon: "rocket" }) },
      edges: [e("a", "b", { arrow: true }), e("a", "c", { arrow: true }), e("b", "d", { arrow: true }), e("c", "d", { arrow: true }), e("d", "x", { arrow: true })], flows: [],
    };
    const tags = (t) => Object.fromEntries(Object.entries(t).map(([k, [text, tone, state]]) => [k, { tag: { text, tone }, state }]));
    BP.L("topo-union", "Ordering tasks that depend on each other, and spotting when no order exists.", [
      ["context", "Dependency graphs", "An arrow A → B means A must finish before B starts. A build, a course plan or a spreadsheet is a graph like this.",
        W(build, { flows: [f(["a", "b", "d", "x"], "event", 0.6), f(["a", "c", "d"], "event", 0.6)] }),
        { see: "Five build tasks. fetch deps feeds both compile and build assets, and package needs both of them before deploy can run.",
          tip: "A graph with arrows and no loops is called a DAG (directed acyclic graph). Only DAGs have a valid order." }],
      ["concept", "Count incoming arrows", "A task's in-degree is how many tasks it still waits for. In-degree 0 means it's ready to run now.",
        W(build, { nodes: tags({ a: ["in 0", "good"], b: ["in 1", "plain"], c: ["in 1", "plain"], d: ["in 2", "plain"], x: ["in 1", "plain"] }) }),
        { see: "Each task is tagged with its number of incoming arrows. Only fetch deps has 0, so it's the only task that can start." }],
      ["concept", "Kahn's algorithm: start", "Put every in-degree 0 task in a queue. Take one out, add it to the order, and lower the in-degree of everything it points to.",
        W(build, { nodes: tags({ a: ["1st", "good", "idle"], b: ["in 0", "good"], c: ["in 0", "good"], d: ["in 2", "plain"], x: ["in 1", "plain"] }), flows: [f(["a", "b"], "write", 0.6), f(["a", "c"], "write", 0.6)],
          panel: p("Kahn's", "list", "queue: [fetch]", "take fetch → order", "compile 1 → 0, add", "~ assets 1 → 0, add") }),
        { see: "fetch deps is placed 1st. Its arrows are used up, so compile and build assets drop to in 0 and join the queue.",
          tip: "Using a min-heap instead of a plain queue gives the alphabetically first valid order." }],
      ["concept", "Kahn's algorithm: finish", "Keep going. package reaches 0 only after both compile and build assets are done. The final list is a valid order.",
        W(build, { nodes: tags({ a: ["1st", "good", "idle"], b: ["2nd", "good", "idle"], c: ["3rd", "good", "idle"], d: ["4th", "good", "idle"], x: ["5th", "good"] }), flows: [f(["b", "d", "x"], "write", 0.6), f(["c", "d"], "write", 0.6)],
          panel: p("Order", "list", "fetch, compile, assets,", "package, deploy", "~ 5 of 5 placed") }), [["Time", "O(V + E)", "good"]],
        { see: "Every task now carries its position in the order. Each task and each arrow was handled exactly once.",
          tip: "compile and build assets could swap places. A graph often has many valid orders; any one is fine." }],
      ["concept", "DFS ordering", "Or use DFS: a task is \"finished\" once everything after it is finished. Reverse the finish order to get the build order.",
        W(build, { nodes: tags({ x: ["done 1st", "plain"], d: ["done 2nd", "plain"], b: ["done 3rd", "plain"], c: ["done 4th", "plain"], a: ["done 5th", "plain"] }), flows: [f(["a", "b", "d", "x"], "event", 0.6)],
          panel: p("DFS finish order", "list", "deploy, package,", "compile, assets, fetch", "~ reversed: fetch first") }),
        { see: "The dots dive from fetch deps all the way to deploy. deploy finishes first and fetch deps last, so the reversed list starts with fetch deps.",
          tip: "Kahn's is easier to explain in interviews. DFS is shorter to code if you're already writing recursion." }],
      ["problem", "Cycles: no order", "A needs C, C needs B, B needs A. No task ever reaches in-degree 0, so nothing can start.", {
        nodes: { a: n(0, 3, "worker", "A", "", { tag: { text: "in 1", tone: "bad" } }), b: n(4.5, 0.8, "worker", "B", "", { tag: { text: "in 1", tone: "bad" } }), c: n(4.5, 5.2, "worker", "C", "", { tag: { text: "in 1", tone: "bad" } }), r: n(9, 3, "monitor", "Order", "", { tag: { text: "0 of 3", tone: "bad" } }) },
        edges: [e("a", "b", { arrow: true }), e("b", "c", { arrow: true }), e("c", "a", { arrow: true }), e("c", "r", "off")], flows: [f(["a", "b", "c", "a"], "fail", 0.6)] },
        { see: "Three tasks wait on each other in a loop (red dots). Kahn's queue starts empty, so it ends with 0 of 3 placed — that's the cycle alarm.",
          tip: "In DFS, a cycle shows up as an arrow back to a task that is still on the current path. npm, Bazel and spreadsheets all report errors this way." }],
      ["concept", "Strongly connected parts", "A strongly connected component is a group where every task can reach every other. Squash each group into one node and the cycles disappear.", {
        nodes: { a: v(0, 1.4, "A"), b: v(3.2, 1.4, "B"), c: v(1.6, 4.8, "C", "", { tag: { text: "group 1", tone: "warn" } }), d: v(7, 3, "D", "group 2"), x: v(10.5, 3, "E", "group 3") },
        edges: [e("a", "b", { arrow: true }), e("b", "c", { arrow: true }), e("c", "a", { arrow: true }), e("b", "d", { arrow: true }), e("d", "x", { arrow: true })], flows: [f(["a", "b", "c", "a"], "event", 0.6), f(["b", "d", "x"], "event", 0.4)],
        panel: p("Components", "network", "{A, B, C}  loop", "{D}  {E}", "~ squashed graph is a DAG") },
        { see: "A, B and C form a loop, so they're one group. D and E each stand alone. Seen as three groups, the graph flows one way: group 1 → D → E.",
          tip: "Tarjan's and Kosaraju's algorithms find these groups in O(V + E). Compilers use them to find mutually recursive functions." }],
      ["tradeoff", "Best, worst and memory", "Kahn's, DFS order and SCC are O(V + E) on every input, with O(V) extra memory. The risky input for recursive DFS: a long chain, one frame per task.",
        { viz: [{ type: "table", box: VL, cols: ["Best", "Average", "Worst", "Memory"], rows: [
        { label: "Kahn's", cells: ["O(V + E)", "O(V + E)", "O(V + E)", cg("O(V) queue")] },
        { label: "DFS order", hi: true, cells: ["O(V + E)", "O(V + E)", "O(V + E)", cb("O(V) frames")] },
        { label: "SCC (Tarjan)", cells: ["O(V + E)", "O(V + E)", "O(V + E)", cw("O(V) frames")] }] },
        { type: "bars", box: VR, title: "call-stack frames, 1M-task chain", items: [
        { label: "Kahn's", v: 1, note: "1", tone: "green" }, { label: "recursive DFS", v: 1000000, note: "1M", tone: "rose" }, { label: "DFS, own stack", v: 1, note: "1", tone: "green" }] }],
        panel: p("Watch out", "list", "! re-sort per new arrow O(V+E)", "~ keep in-degrees and update them") },
        { see: "All three take O(V + E) on any input, so the time columns match. The difference is where the O(V) memory lives. On a chain of 1M tasks, recursive DFS needs 1M call-stack frames; Kahn's and a DFS with its own stack need one.",
          tip: "Kahn's keeps its queue on the heap, so a million-task chain is fine. Recursive DFS may overflow the stack." }],
    ], "Intermediate");
  }

  {
    const coin = {
      nodes: { a0: v(0, 1.4, "0", "amt 0"), a1: v(3, 1.4, "1", "amt 1"), a2: v(6, 1.4, "2", "amt 2"), a3: v(9, 1.4, "1", "amt 3"),
        a4: v(0, 4.8, "?", "amt 4", { state: "idle" }), a5: v(3, 4.8, "?", "amt 5", { state: "idle" }), a6: v(6, 4.8, "?", "amt 6", { state: "idle" }) },
      edges: [e("a0", "a1"), e("a1", "a2"), e("a2", "a3")], flows: [f(["a0", "a1", "a2", "a3"], "write", 0.6)],
    };
    BP.L("dynamic-programming", "Solve each small problem once and reuse the answer.", [
      ["problem", "Repeated work", "Naive Fibonacci recomputes the same values again and again — exponential time.", {
        nodes: { a: v(3.5, 0.6, "fib(5)"), b: v(1.5, 2.8, "fib(4)"), c: v(5.5, 2.8, "fib(3)", "", { state: "warn" }), d: v(0, 5, "fib(3)", "again", { state: "warn" }), g: v(3, 5, "fib(2)") },
        edges: [e("a", "b"), e("a", "c"), e("b", "d"), e("b", "g")], flows: [f(["a", "b", "d"], "slow", 0.6)] }, [["Calls for fib(40)", "331 million", "bad"]],
        { see: "fib(5) calls fib(4) and fib(3); fib(4) calls fib(3) again. The two fib(3) boxes are the same question being solved twice, and it gets worse lower down.",
          tip: "The sign you need DP: the same smaller question keeps coming up (overlapping subproblems)." }],
      ["fix", "Memoize", "Store each answer the first time; look it up after that.", {
        nodes: { c: n(0, 3, "class", "fib(n)"), m: n(4, 3, "cache", "Memo", "n → answer"), r: n(8, 3, "object", "fib(40)") },
        edges: [e("c", "m"), e("m", "r")], flows: [f(["c", "m"], "req", 1, { back: true })] }, [["Calls for fib(40)", "40", "good"]],
        { see: "Before computing, fib(n) checks the memo (a small cache). If the answer is there it returns at once, so each value is computed only once.",
          tip: "In Python, @functools.cache on a recursive function is often all it takes." }],
      ["concept", "Build a table", "Or fill answers bottom-up, smallest first, so every value you need already exists.", {
        nodes: { a: v(0, 3, "1"), b: v(2.8, 3, "1"), c: v(5.6, 3, "2"), d: v(8.4, 3, "3"), g: v(11.2, 3, "5") },
        edges: [e("a", "b"), e("b", "c"), e("c", "d"), e("d", "g")], flows: [f(["a", "b", "c", "d", "g"], "write", 0.6)] },
        { see: "A row of Fibonacci answers filled left to right. Each cell is the sum of the two before it, which are always ready by then.",
          tip: "Bottom-up avoids deep recursion. If you only need the last two cells, keep two variables instead of the table." }],
      ["concept", "Coin change: set up", "Fewest coins from {1, 3, 4} to make 6? Let best[x] be the answer for amount x. Start with best[0] = 0.",
        W(coin, { panel: p("Rule", "code", "best[x] = 1 + min(", "  best[x−1], best[x−3],", "  best[x−4])", "# skip if x − coin < 0") }),
        { see: "Each cell is one amount, with its fewest-coin count. Amounts 0–3 are filled: 3 needs just one coin. Amounts 4–6 are still unknown (?).",
          tip: "Greedy (biggest coin first) gives 4 + 1 + 1 = three coins for 6. The table will find better." }],
      ["concept", "Coin change: fill", "best[4] = 1 (one 4). best[5] = 2 (4 + 1). best[6] = 1 + min(best[5], best[3], best[2]) = 1 + 1 = 2.",
        W(coin, { nodes: { a4: { label: "1", state: "ok" }, a5: { label: "2", state: "ok" }, a6: { label: "2", state: "ok", tag: { text: "3 + 3", tone: "good" } } },
          edges: [e("a0", "a1"), e("a1", "a2"), e("a2", "a3"), e("a3", "a6"), e("a5", "a6"), e("a2", "a6", "async")], flows: [f(["a3", "a6"], "write", 0.6), f(["a5", "a6"], "write", 0.4)] }), [["Table size", "7 cells"], ["Time", "O(amount × coins)", "good"]],
        { see: "The bottom row is now filled. Amount 6 looks back at amounts 5, 3 and 2; the best is amount 3 (one coin), so 6 needs two coins: 3 + 3.",
          tip: "To recover the coins, remember which coin gave each minimum and walk back from 6." }],
      ["concept", "Classic problems", "Knapsack, coin change, edit distance, longest common subsequence, route counting.", {
        nodes: { d: n(3.5, 3, "class", "DP"), a: n(0, 1, "object", "Knapsack"), b: n(0, 5.2, "object", "Coin change"), c: n(7, 1, "doc", "Edit distance", "spell check · diff"), g: n(7, 5.2, "doc", "LCS", "git diff") },
        edges: [e("a", "d"), e("b", "d"), e("d", "c"), e("d", "g")], flows: [] },
        { see: "Four famous problems around one technique. Edit distance and LCS use a 2-D table, one row per letter of each word." }],
      ["insight", "The recipe", "Define the state, write how it's built from smaller states, set the base cases, pick the order.", {
        nodes: { a: n(0, 3, "doc", "State"), b: n(3.5, 3, "doc", "Recurrence"), c: n(7, 3, "doc", "Base cases"), d: n(10.5, 3, "doc", "Order") },
        edges: [e("a", "b"), e("b", "c"), e("c", "d")], flows: [f(["a", "b", "c", "d"], "event", 0.6)] },
        { see: "Four steps in a row. For coin change they were: best[x], 1 + min over coins, best[0] = 0, and small amounts first.",
          tip: "Say the state out loud in an interview: \"best[x] is the fewest coins for amount x\". Most of the problem is choosing it." }],
      ["tradeoff", "Best, worst and memory", "DP time = states × work per state. Every state is filled once, so there's no lucky input. Fibonacci: ~1.6ⁿ calls naive, O(n) with a memo or table.",
        { viz: [{ type: "table", box: VL, cols: ["Time", "Memory"], rows: [
        { label: "Naive", hi: true, cells: [cb("~1.6ⁿ calls"), "O(n) stack"] },
        { label: "Memo", cells: [cg("O(n)"), "O(n) + stack"] },
        { label: "Table", cells: [cg("O(n)"), "O(n)"] },
        { label: "Two variables", cells: [cg("O(n)"), cg("O(1)")] }] },
        { type: "bars", box: VR, title: "work to compute fib(40)", items: [
        { label: "naive", v: 331160281, note: "331M calls", tone: "rose" }, { label: "memo", v: 79, note: "79 calls", tone: "green" }, { label: "loop", v: 39, note: "39 adds", tone: "green" }] }],
        panel: p("Coin change, amount A", "grid", "time     O(A × coins)", "memory   O(A) table", "~ every cell filled once", "# no best or worst input") },
        { see: "Four ways to compute Fibonacci: time drops first, then memory. The bars show fib(40): 331 million calls naive, 79 with a memo, 39 additions in a loop. The memo and loop bars are too small to see.",
          tip: "Keep only what the recurrence reads: Fibonacci needs two variables, LCS two rows. The catch: you can't rebuild the path." }],
    ], "Advanced");
  }

  // ================================================================ SYSTEM DESIGN ALGORITHMS
  BP.L("bloom-filters", "\"Definitely not\" or \"probably yes\" — in a few bits.", [
    ["problem", "Is this username taken?", "Checking billions of names in the database on every keystroke is too slow.", {
      nodes: { u: n(0, 3, "browser", "Sign-up form"), d: n(5, 3, "db", "Users", "2B rows", { util: 0.95, state: "hot" }) },
      edges: [e("u", "d")], flows: [f(["u", "d"], "slow", 2, { back: true })] },
      { see: "Every keystroke on the sign-up form sends a query to a table of 2 billion users. The database glows hot from the load." }],
    ["concept", "Bits and hashes", "Adding a name sets k bits chosen by k hash functions.", {
      nodes: { k: n(0, 3, "doc", "\"ana\""), h: n(3.5, 3, "class", "3 hashes", "", { icon: "hash" }), b: n(7, 3, "data", "0 1 0 0 1 0 1 0", "bit array") },
      edges: [e("k", "h"), e("h", "b")], flows: [f(["k", "h", "b"], "write", 0.8)],
      panel: p("Add \"ana\"", "hash", "h1 → 1", "h2 → 4", "h3 → 6", "~ set bits 1, 4, 6") },
      { see: "\"ana\" goes through three hash functions, which pick positions 1, 4 and 6. Those three bits flip to 1; the name itself is never stored.",
        tip: "The filter stores no names at all, so it's tiny and safe to keep in memory or send to a browser." }],
    ["concept", "Checking", "Any of those bits 0 → definitely not there. All 1 → probably there; confirm in the database.", {
      nodes: { u: n(0, 3, "browser", "Sign-up form"), b: n(3.5, 3, "index", "Bloom filter", "in memory"), d: n(7, 3, "db", "Users", "", { util: 0.2 }) },
      edges: [e("u", "b"), e("b", "d", "async")], flows: [f(["u", "b"], "req", 2, { back: true }), f(["b", "d"], "req", 0.2, { back: true })] }, [["DB checks", "−99%", "good"]],
      { see: "Most checks stop at the in-memory filter and return at once. Only the few \"maybe\" answers travel on to the database (the thin dashed line)." }],
    ["concept", "A false positive", "\"bo\" hashes to 1, 4, 6 — all set by other names. The filter says \"maybe\" but the database says no.", {
      nodes: { k: n(0, 3, "doc", "\"bo\""), b: n(3.5, 3, "index", "Bloom filter", "bits 1, 4, 6 = 1", { tag: { text: "maybe", tone: "warn" } }), d: n(7.5, 3, "db", "Users", "", { tag: { text: "not found", tone: "plain" } }) },
      edges: [e("k", "b"), e("b", "d")], flows: [f(["k", "b", "d"], "req", 0.6, { back: true })] },
      { see: "\"bo\" was never added, but its three bits happen to be 1 already. The filter can't tell, so one extra database check is spent.",
        tip: "It can never give a false \"no\". If any bit is 0, the item was definitely never added." }],
    ["tradeoff", "Size and deletes", "About 10 bits per item gives ~1% false positives. Plain Bloom filters can't remove items.", {
      nodes: { b: n(0, 3, "index", "Bloom filter"), x: n(4, 3, "object", "maybe", "", { tag: { text: "1% wrong", tone: "warn" } }) }, edges: [e("b", "x")], flows: [],
      panel: p("Sizing", "gauge", "10 bits / item → ~1%", "15 bits / item → ~0.1%", "1B items @1% ≈ 1.2 GB", "! clear a bit = break others") }, [["2B names", "≈ 2.4 GB", "good"]],
      { see: "The filter answers \"maybe\" about 1% of the time for names it never saw. The panel shows how more bits per item buys fewer wrong answers.",
        tip: "Need deletes? A counting Bloom filter or a cuckoo filter keeps small counters instead of single bits." }],
    ["insight", "Where they hide", "Databases skip disk reads for missing keys; browsers check known-bad URLs; crawlers skip seen pages.", {
      nodes: { b: n(3.5, 3, "index", "Bloom filter"), a: n(0, 1.4, "db", "LSM database"), c: n(0, 4.6, "browser", "Safe browsing"), d: n(7, 3, "worker", "Crawler") },
      edges: [e("a", "b"), e("c", "b"), e("b", "d")], flows: [] },
      { see: "Three systems share one trick: ask the cheap filter first, and only do the expensive work when it says \"maybe\".",
        tip: "Cassandra and RocksDB keep a Bloom filter per data file, so a read skips files that can't hold the key." }],
  ], "Intermediate");

  BP.L("cache-eviction", "When the cache is full, what goes?", [
    ["problem", "The cache is full", "A new item arrives and something must be thrown out. The choice decides your hit rate.", {
      nodes: { a: n(0, 3, "app", "App"), c: n(4, 3, "cache", "Cache", "", { tag: { text: "full", tone: "warn" } }), n1: n(8, 3, "object", "New item") },
      edges: [e("a", "c"), e("n1", "c")], flows: [f(["n1", "c"], "write", 0.6)] },
      { see: "The cache is tagged full, and a new item is on its way in. Something already inside has to leave.",
        tip: "Hit rate is the share of reads the cache answers. Going from 90% to 95% halves the load on the database." }],
    ["concept", "LRU", "Evict the least recently used. A hash map plus a linked list makes every operation O(1).", {
      nodes: { h: n(0, 3, "cache", "Hash map", "key → node"), m: v(3.5, 3, "C", "most recent"), x: v(7, 3, "B"), l: v(10.5, 3, "A", "evict", { state: "down" }) },
      edges: [e("h", "m"), e("m", "x"), e("x", "l")], flows: [f(["h", "m"], "req", 0.6)] },
      { see: "Items sit in a list from most recent (C) to least recent (A). The hash map jumps to any item in one step; A at the far end is next to go.",
        tip: "\"Design an LRU cache\" is a top interview question. The answer is exactly this: hash map + doubly linked list." }],
    ["concept", "LRU walk-through", "Capacity 3. Put A, B, C. Read A — it moves to the front. Put D — the back item, B, is evicted.", {
      nodes: { h: n(0, 3, "cache", "Hash map", "key → node"), m: v(3.5, 3, "D", "most recent", { state: "ok" }), x: v(7, 3, "A", "just read"), y: v(10.5, 3, "C"), l: v(10.5, 5.4, "B", "evicted", { state: "down" }) },
      edges: [e("h", "m"), e("m", "x"), e("x", "y"), e("y", "l", "cut")], flows: [f(["h", "x"], "req", 0.6), f(["y", "l"], "fail", 0.4)],
      panel: p("Capacity 3", "list", "put A, B, C → [C B A]", "get A       → [A C B]", "put D       → evict B", "~ [D A C]") },
      { see: "D is new at the front and A moved up when it was read. B was at the back, so it was cut off the list and dropped.",
        tip: "Every read is also a write (moving the node), which makes LRU tricky to share across threads." }],
    ["concept", "LFU", "Evict the least frequently used. Better when the hot set is stable; slow to adapt to new trends.", {
      nodes: { a: v(0, 3, "A", "hits 90"), b: v(3.5, 3, "B", "hits 40"), c: v(7, 3, "C", "hits 2", { state: "down" }) },
      edges: [e("a", "b"), e("b", "c")], flows: [] },
      { see: "Each item shows how often it was read. C has only 2 hits, so it's evicted even if it was read a second ago.",
        tip: "Plain LFU keeps yesterday's stars forever. Real versions slowly halve old counts so new favourites can win." }],
    ["problem", "A scan flushes LRU", "A nightly job reads a million keys once each. LRU keeps them all and throws out the hot keys users need.", {
      nodes: { j: n(0, 3, "worker", "Nightly report", "1M keys once"), c: n(4.5, 3, "cache", "LRU cache", "", { state: "warn", tag: { text: "hot keys gone", tone: "bad" } }), u: n(9, 3, "users", "Users", "", { tag: { text: "misses ↑", tone: "bad" } }) },
      edges: [e("j", "c"), e("c", "u")], flows: [f(["j", "c"], "write", 2), f(["u", "c"], "slow", 0.6, { back: true })] },
      { see: "The report pours a million one-time keys into the cache. Each looks \"recent\", so users' popular keys are pushed out and their reads start missing." }],
    ["concept", "Other policies", "TTL expiry, FIFO, random — and modern hybrids like W-TinyLFU used in Caffeine and Redis' LFU.", {
      nodes: { c: n(3.5, 3, "cache", "Cache") }, edges: [], flows: [],
      panel: p("Policies", "list", "LRU   recency", "LFU   frequency", "TTL   age", "~ W-TinyLFU  both, scan-resistant") },
      { see: "One cache, several ways to choose a victim. The panel lists what each policy looks at; the hybrid weighs both how recent and how often.",
        tip: "Redis evicts by sampling a few random keys and dropping the oldest of those — cheap and close to true LRU." }],
  ], "Intermediate");

  {
    const map = {
      nodes: { u: n(0, 3, "phone", "Rider"), s: n(4, 3, "service", "Nearby search"), i: n(8, 3, "index", "Geo index") },
      edges: [e("u", "s"), e("s", "i")], flows: [f(["u", "s", "i"], "req", 1, { back: true })],
    };
    BP.L("geo-index", "Find what's near a point without scanning the whole map.", [
      ["problem", "Drivers near me", "Measuring the distance to every driver on every request doesn't scale.",
        W(map, { nodes: { i: { kind: "db", label: "All drivers", sub: "2M", util: 0.95, state: "hot" } }, flows: [f(["u", "s", "i"], "slow", 2, { back: true })] }), [["Checks per search", "2M", "bad"]],
        { see: "The rider's search goes to a table of 2 million drivers and computes a distance to each one. With thousands of searches per second, it glows hot." }],
      ["concept", "Geohash", "Turn latitude and longitude into a short string. Nearby places share a prefix; search your cell and its neighbours.",
        W(map, { panel: p("Geohash", "globe", "Pune → te7ud", "~ same prefix = nearby", "~ check 9 cells") }), [["Checks per search", "≈ 50", "good"]],
        { see: "The search now asks the geo index for one short string prefix. Only drivers in matching cells come back, not all 2 million.",
          tip: "Each extra character makes the cell about 32 times smaller. 5 characters ≈ 5 km, 6 ≈ 1.2 km, 7 ≈ 150 m." }],
      ["problem", "Edges of cells", "Two points 200 m apart can sit on either side of a cell border and share no prefix. So always check the 8 neighbouring cells too.", {
        nodes: { r: n(0, 3, "phone", "Rider", "te7ud"), d: n(4, 3, "user", "Driver", "te7ue", { tag: { text: "200 m away", tone: "warn" } }), s: n(8.5, 3, "service", "Search", "own cell + 8", { tag: { text: "found", tone: "good" } }) },
        edges: [e("r", "d", { label: "border" }), e("d", "s")], flows: [f(["r", "s"], "req", 0.8, { back: true })] },
        { see: "The rider and driver are close but in different cells (te7ud vs te7ue). Searching only the rider's own cell would miss the driver; checking all 9 cells finds him." }],
      ["concept", "Quadtree", "Split the map into four until each square holds a few points. Busy cities get deep, small squares.", {
        nodes: { r: n(3.5, 0.6, "dns", "World"), a: n(0.5, 3, "dns", "NW"), b: n(6.5, 3, "dns", "SE", "dense city"), c: n(4.5, 5.4, "dns", "SE·1"), d: n(8.5, 5.4, "dns", "SE·2") },
        edges: [e("r", "a"), e("r", "b"), e("b", "c"), e("b", "d")], flows: [f(["r", "b", "d"], "req", 0.6)] },
        { see: "The world splits into quarters. The empty NW quarter stays whole, while the busy SE quarter splits again. A search walks down only the branch it needs.",
          tip: "Rule of thumb: split a square once it holds more than about 100 points." }],
      ["concept", "Moving points", "Drivers move every few seconds, so the index takes a flood of updates. Keep it in memory and just store each driver's latest cell.", {
        nodes: { d: n(0, 3, "users", "Drivers", "ping every 4 s"), s: n(4, 3, "service", "Location service"), c: n(8, 3, "cache", "In-memory index", "driver → cell") },
        edges: [e("d", "s"), e("s", "c")], flows: [f(["d", "s", "c"], "write", 2)] }, [["2M drivers ÷ 4 s", "500K writes/s", "warn"]],
        { see: "Thousands of driver pings stream through the location service into an in-memory index. Each ping overwrites the driver's old position instead of adding a row.",
          tip: "Redis has GEOADD and GEOSEARCH built in, using geohash under the hood." }],
      ["concept", "Other grids", "Google's S2 and Uber's H3 hexagons, and R-trees inside PostGIS, do the same job.",
        W(map, { panel: p("Options", "grid", "geohash   strings, simple", "quadtree  adapts to density", "~ H3 / S2  even cells, global") }),
        { see: "The same rider → search → index flow as before. The panel compares the main kinds of geo index you could put in the last box.",
          tip: "Hexagons (H3) have 6 neighbours all the same distance away, which makes \"rings around me\" searches neater." }],
    ], "Intermediate");
  }

  {
    const mt = {
      nodes: { r: v(3.5, 0.6, "root", "hash(A+B)", { icon: "hash" }), a: v(1, 3, "A", "hash(1+2)", { icon: "hash" }), b: v(6, 3, "B", "hash(3+4)", { icon: "hash" }), c: n(0, 5.4, "file", "block 1"), d: n(2.4, 5.4, "file", "block 2"), g: n(4.8, 5.4, "file", "block 3"), h: n(7.2, 5.4, "file", "block 4") },
      edges: [e("r", "a"), e("r", "b"), e("a", "c"), e("a", "d"), e("b", "g"), e("b", "h")], flows: [f(["c", "a", "r"], "event", 0.6)],
    };
    BP.L("merkle-trees", "Find which data differs by comparing a handful of hashes.", [
      ["problem", "Which rows differ?", "Two replicas hold a billion rows. Sending all of it to compare is far too much.", {
        nodes: { a: n(0, 3, "db", "Replica A"), b: n(6, 3, "replica", "Replica B") }, edges: [e("a", "b", { label: "1 TB?" })], flows: [f(["a", "b"], "slow", 1)] },
        { see: "Two copies of the same database that may have drifted apart. Shipping the whole terabyte across just to compare is slow and costly." }],
      ["concept", "Hash up the tree", "Hash each block, then hash pairs of hashes, up to a single root hash.", mt,
        { see: "Four data blocks at the bottom. A is the hash of blocks 1 and 2, B of blocks 3 and 4, and the root is the hash of A and B. The dots carry block 1's hash upward.",
          tip: "A hash is a short fingerprint: change one byte of input and it changes completely." }],
      ["concept", "One change ripples up", "Edit block 3 and its hash changes, so B changes, so the root changes. Everything else stays the same.",
        W(mt, { nodes: { g: { state: "warn", tag: { text: "edited", tone: "warn" } }, b: { state: "warn" }, r: { state: "warn" } }, flows: [f(["g", "b", "r"], "event", 0.6)] }),
        { see: "Only block 3, B and the root change: one path from leaf to root. Block 1, 2, 4 and hash A are untouched.",
          tip: "Updating a tree of n blocks only recomputes log₂ n hashes — about 30 for a billion blocks." }],
      ["concept", "Compare top-down", "Roots match? Done. Otherwise check only the branches whose hashes differ.", {
        nodes: { r: v(3.5, 0.6, "root", "differs", { state: "warn" }), a: v(1, 3, "A", "same"), b: v(6, 3, "B", "differs", { state: "warn" }), h: n(7.2, 5.4, "file", "block 4", "", { tag: { text: "sync this", tone: "warn" } }) },
        edges: [e("r", "a", "off"), e("r", "b"), e("b", "h")], flows: [f(["r", "b", "h"], "req", 0.6)] }, [["Data sent", "1 block", "good"]],
        { see: "The replicas swap root hashes first. They differ, so they compare A (same, skipped) and B (differs), and follow B down to the one block to copy." }],
      ["concept", "Proving membership", "To prove block 3 is in the tree, send its sibling's hash and A. Anyone can rebuild the root and check it.",
        W(mt, { nodes: { g: { state: "ok", tag: { text: "prove me", tone: "good" } }, h: { tag: { text: "send", tone: "plain" } }, a: { tag: { text: "send", tone: "plain" } } }, flows: [f(["g", "b", "r"], "event", 0.6), f(["h", "b"], "event", 0.4), f(["a", "r"], "event", 0.4)] }), [["Proof size", "log₂ n hashes", "good"]],
        { see: "Block 3 plus two extra hashes (block 4's and A) are enough to recompute B and then the root. If the root matches the trusted one, block 3 is genuine.",
          tip: "Bitcoin light wallets use these proofs to check a payment without downloading every block." }],
      ["insight", "Used in", "Cassandra and DynamoDB repair, Git, blockchains and certificate transparency logs.", {
        nodes: { m: n(3.5, 3, "object", "Merkle tree", "", { icon: "network" }), a: n(0, 1.4, "db", "Cassandra"), b: n(0, 4.6, "file", "Git"), c: n(7, 3, "secret", "Cert logs") },
        edges: [e("a", "m"), e("b", "m"), e("m", "c")], flows: [] },
        { see: "Three real systems built on the same tree. Each uses it either to find differences cheaply or to prove data wasn't tampered with." }],
    ], "Advanced");
  }

  BP.L("sketches", "Count huge streams approximately, in tiny memory.", [
    ["problem", "Unique visitors", "Counting distinct users exactly means storing every ID — gigabytes per day.", {
      nodes: { u: n(0, 3, "users", "Visits", "1B / day"), s: n(4, 3, "data", "Set of IDs", "", { tag: { text: "40 GB", tone: "bad" } }) }, edges: [e("u", "s")], flows: [f(["u", "s"], "write", 2)] },
      { see: "A billion visits a day pour into one big set so repeats can be ignored. The set has to hold every ID, which is about 40 GB.",
        tip: "Sketches trade a small, known error for huge memory savings. Most dashboards don't need the exact number." }],
    ["concept", "The coin-flip idea", "Hash each ID to random bits. Seeing a hash that starts with 10 zeros is about a 1-in-1,000 event, so you've likely seen ~1,000 different IDs.", {
      nodes: { u: n(0, 3, "users", "IDs"), h: n(4, 3, "class", "hash()", "", { icon: "hash" }), b: v(8, 3, "0000000000 1…", "10 zeros", { tag: { text: "≈ 2¹⁰ seen", tone: "good" } }) },
      edges: [e("u", "h"), e("h", "b")], flows: [f(["u", "h", "b"], "event", 1.2)] },
      { see: "Each ID becomes a random-looking string of bits. The record so far is a hash starting with 10 zeros, which suggests about 2¹⁰ ≈ 1,000 different IDs.",
        tip: "Repeats don't fool it: the same ID always gives the same hash, so it can't set a new record twice." }],
    ["concept", "HyperLogLog", "Split IDs into many buckets, keep each bucket's longest zero run, and average them. Within ~1% using 12 KB.", {
      nodes: { u: n(0, 3, "users", "Visits"), h: n(4, 3, "index", "HyperLogLog", "", { tag: { text: "12 KB", tone: "good" } }), r: n(8, 3, "monitor", "≈ 48.2M unique") },
      edges: [e("u", "h"), e("h", "r")], flows: [f(["u", "h"], "write", 2), f(["h", "r"], "event", 0.4)] }, [["Exact set", "40 GB", "bad"], ["HyperLogLog", "12 KB", "good"]],
      { see: "All visits stream into a 12 KB sketch. It holds 16,384 small records (one per bucket) and turns them into an estimate of 48.2 million.",
        tip: "One lucky hash would throw a single record off. Averaging thousands of buckets is what makes the estimate steady." }],
    ["concept", "Count-min sketch", "Estimate how often each item appears — trending hashtags — with a small grid of counters. It may overcount, never under.", {
      nodes: { s: n(0, 3, "stream", "Hashtags"), c: n(4, 3, "data", "Counter grid", "d rows × w cols"), t: n(8, 3, "monitor", "Top trending") },
      edges: [e("s", "c"), e("c", "t")], flows: [f(["s", "c"], "write", 2), f(["c", "t"], "event", 0.4)] },
      { see: "Each hashtag adds 1 to one counter in every row of a small grid. The grid never grows, no matter how many different hashtags arrive." }],
    ["concept", "Reading a count", "To ask \"how many #ai?\", look up its counter in each row and take the smallest. Collisions only add, so the minimum is closest.", {
      nodes: { q: n(0, 3.2, "doc", "#ai"), r1: v(4, 1, "52", "row 1"), r2: v(4, 3.2, "50", "row 2", { state: "ok" }), r3: v(4, 5.4, "61", "row 3"), a: n(8.5, 3.2, "monitor", "≈ 50", "", { tag: { text: "min", tone: "good" } }) },
      edges: [e("q", "r1"), e("q", "r2"), e("q", "r3"), e("r2", "a")], flows: [f(["q", "r2", "a"], "req", 0.6)] },
      { see: "#ai maps to one counter per row: 52, 50 and 61. Other hashtags sharing those counters pushed some numbers up, so the smallest, 50, is the best guess.",
        tip: "Pair it with a small heap to keep the current top 10 hashtags." }],
    ["insight", "Mergeable", "Sketches from many servers combine by simple addition or max. Redis has HyperLogLog built in.", {
      nodes: { a: n(0, 1.4, "index", "Server 1 sketch"), b: n(0, 4.6, "index", "Server 2 sketch"), m: n(4, 3, "index", "Merged") },
      edges: [e("a", "m"), e("b", "m")], flows: [f(["a", "m"], "event", 0.6), f(["b", "m"], "event", 0.6)] },
      { see: "Two servers each keep their own sketch. Combining them takes the max per bucket (HyperLogLog) or the sum per counter (count-min), with no raw data needed.",
        tip: "Redis: PFADD to add, PFCOUNT to estimate, PFMERGE to combine." }],
  ], "Advanced");

  {
    const ring = {
      nodes: { a: n(0, 1.4, "server", "Node A"), b: n(4, 1.4, "server", "Node B"), c: n(8, 1.4, "server", "Node C"), d: n(2, 4.6, "server", "Node D"), g: n(6, 4.6, "server", "Node E") },
      edges: [e("a", "b", "async"), e("b", "c", "async"), e("a", "d", "async"), e("b", "g", "async"), e("d", "g", "async")],
      flows: [f(["a", "b", "c"], "event", 0.6), f(["a", "d", "g"], "event", 0.6)],
    };
    BP.L("gossip-clocks", "Spreading news without a coordinator, and ordering events without a shared clock.", [
      ["concept", "Gossip", "Each node tells a few random peers what it knows. News reaches everyone in a few rounds.", ring, [["Rounds for 1,000 nodes", "~10"]],
        { see: "Node A has news. It tells B and D, they tell C and E, and so on. The number who know roughly doubles every round.",
          tip: "No single node is in charge, so there's nothing central to fail. That's why Cassandra uses gossip for cluster membership." }],
      ["concept", "Failure detection", "Nodes gossip heartbeats. One that goes quiet for long enough is marked down.",
        W(ring, { nodes: { c: { state: "down", tag: { text: "no heartbeat", tone: "bad" } } }, edges: [e("a", "b", "async"), e("b", "c", "cut"), e("a", "d", "async"), e("b", "g", "async"), e("d", "g", "async")], flows: [f(["a", "d", "g", "b"], "event", 0.6)] }),
        { see: "Node C has stopped sending heartbeats and its link is cut. The others keep gossiping and soon all agree that C is down.",
          tip: "Slow is not the same as dead. Waiting a bit longer avoids marking a busy node down by mistake." }],
      ["problem", "Clocks disagree", "Server clocks drift by milliseconds, so timestamps can't tell which write really came first.", {
        nodes: { a: n(0, 3, "server", "Server 1", "12:00:00.120"), b: n(5, 3, "server", "Server 2", "12:00:00.095", { tag: { text: "which first?", tone: "warn" } }) }, edges: [e("a", "b", "async")], flows: [] },
        { see: "Two servers stamp two writes. Server 2's stamp looks earlier, but its clock might simply be 30 ms behind, so the order is unknown." }],
      ["concept", "Lamport clocks", "Use a counter, not time. Add 1 for each event. On receiving a message, jump to max(mine, theirs) + 1.", {
        nodes: { a: n(0, 3, "server", "Node A", "clock 3"), b: n(6, 3, "server", "Node B", "clock 1 → 4", { tag: { text: "max(1, 3) + 1", tone: "good" } }) },
        edges: [e("a", "b", { label: "msg @3", arrow: true })], flows: [f(["a", "b"], "event", 0.6)] },
        { see: "Node A sends a message stamped 3. Node B was at 1, so it jumps to 4. Now anything B does after reading the message is numbered after it.",
          tip: "If A happened before B, A's number is smaller. But a smaller number alone doesn't prove A came first." }],
      ["concept", "Vector clocks", "Keep one counter per node. If every number in X ≤ Y, X came first. If neither wins, the writes were concurrent.", {
        nodes: { a: n(0, 3, "server", "Node A", "[A:2, B:1]"), b: n(5, 3, "server", "Node B", "[A:1, B:2]"), r: n(10, 3, "object", "Concurrent!", "", { tag: { text: "resolve", tone: "warn" } }) },
        edges: [e("a", "r"), e("b", "r")], flows: [f(["a", "r"], "event", 0.5), f(["b", "r"], "event", 0.5)],
        panel: p("Compare", "list", "[2,1] vs [2,2] → first ≤", "~ [2,2] came after", "[2,1] vs [1,2]", "! neither ≤ → concurrent") },
        { see: "A's write is ahead on A's counter, B's write is ahead on B's counter. Neither is all-smaller, so these two edits happened without seeing each other.",
          tip: "Amazon's original Dynamo used vector clocks and handed both versions back to the app to merge." }],
      ["insight", "Putting it together", "Gossip spreads who's alive and what changed; logical clocks say what happened before what. Neither needs a leader.",
        W(ring, { panel: p("Toolkit", "network", "gossip  → spread news", "heartbeats → spot failures", "Lamport → total order", "~ vector → find conflicts") }),
        { see: "The same five nodes swapping messages. Each message carries news, heartbeats and clock values, so every node builds the same picture on its own." }],
    ], "Advanced");
  }

  BP.L("crdts", "Data types that merge offline edits without conflicts.", [
    ["problem", "Offline edits collide", "Phone and laptop both edit while offline. When they sync, whose version wins?", {
      nodes: { a: n(0, 3, "phone", "Phone", "edit A"), s: n(4, 3, "server", "Sync"), b: n(8, 3, "browser", "Laptop", "edit B") },
      edges: [e("a", "s"), e("b", "s")], flows: [f(["a", "s"], "write", 0.6), f(["b", "s"], "write", 0.6)] },
      { see: "Both devices made changes while disconnected and now send them to the sync server at once. Picking one version would lose the other's work." }],
    ["concept", "Merge is always safe", "A CRDT's merge gives the same result in any order, any number of times.", {
      nodes: { a: n(0, 1.4, "object", "Replica 1"), b: n(0, 4.6, "object", "Replica 2"), m: n(4, 3, "object", "Merged", "same everywhere", { icon: "check" }) },
      edges: [e("a", "m"), e("b", "m")], flows: [f(["a", "m"], "event", 0.6), f(["b", "m"], "event", 0.6)] },
      { see: "Two replicas flow into one merged state. Whether 1 merges into 2 or 2 into 1, and even if a message arrives twice, they end up equal.",
        tip: "The three rules: order doesn't matter, grouping doesn't matter, and merging the same thing twice changes nothing." }],
    ["concept", "A counter that merges", "Each device keeps its own slot. Merge takes the max of each slot; the total is the sum of slots.", {
      nodes: { a: n(0, 1.4, "phone", "Phone", "{P:3, L:0}"), b: n(0, 4.6, "browser", "Laptop", "{P:0, L:5}"), m: n(5, 3, "object", "Likes = 8", "{P:3, L:5}", { icon: "trend" }) },
      edges: [e("a", "m"), e("b", "m")], flows: [f(["a", "m"], "event", 0.6), f(["b", "m"], "event", 0.6)] },
      { see: "The phone counted 3 likes in its own slot, the laptop 5 in its slot. Merging keeps the bigger value per slot, {P:3, L:5}, and the total is 8.",
        tip: "Need to un-like? Keep two of these counters, one for adds and one for removes, and subtract." }],
    ["insight", "Syncing twice is fine", "If the phone's state arrives twice, max(3, 3) is still 3. Plain adding would wrongly give 11.", {
      nodes: { a: n(0, 3, "phone", "Phone", "{P:3}"), m: n(4.5, 1.4, "object", "Max per slot", "8", { tag: { text: "correct", tone: "good" } }), x: n(4.5, 4.8, "object", "Plain add", "11", { state: "warn", tag: { text: "double count", tone: "bad" } }) },
      edges: [e("a", "m"), e("a", "x")], flows: [f(["a", "m"], "event", 0.6), f(["a", "x"], "fail", 0.6)] },
      { see: "The same message from the phone is delivered twice. The max-based merge ignores the repeat; the naive sum counts those 3 likes again.",
        tip: "Networks retry, so duplicates happen. Being safe to repeat is why CRDTs work over flaky connections." }],
    ["concept", "Add-wins sets", "Each add gets a unique tag. A remove deletes only the tags it saw, so an add made at the same time survives.", {
      nodes: { a: n(0, 1.4, "phone", "Phone", "remove milk"), b: n(0, 4.6, "browser", "Laptop", "add milk #2"), m: n(5, 3, "doc", "Shopping list", "milk #2", { tag: { text: "milk stays", tone: "good" } }) },
      edges: [e("a", "m"), e("b", "m")], flows: [f(["a", "m"], "write", 0.6), f(["b", "m"], "write", 0.6)] },
      { see: "The phone removed the milk it knew about while the laptop added milk again. The remove only cancels the old tag, so the new milk #2 stays on the list." }],
    ["concept", "Shared text", "Text CRDTs give every character a unique, ordered ID, so two people typing at once never clash.", {
      nodes: { a: n(0, 3, "user", "Ana", "typing"), d: n(4, 3, "doc", "Shared doc"), b: n(8, 3, "user", "Ben", "typing") },
      edges: [e("a", "d"), e("b", "d")], flows: [f(["a", "d"], "write", 1), f(["b", "d"], "write", 1)] },
      { see: "Ana and Ben type into the same document at the same time. Each letter carries an ID that fixes its place, so every copy ends with the same text.",
        tip: "Yjs and Automerge are popular CRDT libraries. Figma and Apple Notes use CRDT-style ideas for sync." }],
    ["tradeoff", "Metadata costs", "CRDTs carry extra bookkeeping. Last-writer-wins is simpler but silently drops edits.", {
      nodes: { a: n(0, 3, "object", "CRDT", "keeps every edit"), b: n(5, 3, "object", "Last write wins", "", { tag: { text: "drops edits", tone: "warn" } }) }, edges: [], flows: [] },
      { see: "Two choices side by side. The CRDT keeps everyone's edits at the cost of IDs and tags; last-writer-wins is tiny but quietly throws one edit away.",
        tip: "Deleted items often leave \"tombstones\" behind. Long-lived documents need a clean-up step to keep size in check." }],
  ], "Advanced");
})();
