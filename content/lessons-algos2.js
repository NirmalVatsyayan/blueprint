/* Data Structures (arrays, monotonic stack, balanced trees, union-find, segment trees)
   and Algorithms (recursion, MST, network flow, strings, math, randomized). */
(() => {
  const { n, e, f, p } = BP.S, W = BP.S.with;
  const v = (c, r, label, sub, x) => n(c, r, "object", label, sub, x);   // a value / cell
  const cg = (t) => ({ t, tone: "good" }), cb = (t) => ({ t, tone: "bad" }), cw = (t) => ({ t, tone: "warn" });   // coloured table cells
  const VL = [0, 0.8, 7.2, 6.4], VR = [7.6, 0.8, 13, 6.4], VF = [0.3, 0.8, 12.7, 6.4];   // visual boxes: left, right, full

  // ================================================================ ARRAYS AND STRINGS
  {
    const cell = (c, val, i, x) => v(c, 3.2, val, `[${i}]`, x);
    const arr = {
      nodes: { a0: cell(0, "7", 0), a1: cell(2.8, "3", 1), a2: cell(5.6, "9", 2), a3: cell(8.4, "1", 3), a4: cell(11.2, "4", 4) },
      edges: [e("a0", "a1"), e("a1", "a2"), e("a2", "a3"), e("a3", "a4")], flows: [],
    };
    BP.L("arrays-strings", "Items side by side in memory: instant reads, costly inserts, and how lists and strings grow.", [
      ["concept", "One block of memory", "An array stores items side by side, so the computer finds a[i] with one bit of arithmetic, no searching.",
        W(arr, { nodes: { q: n(8.4, 0.8, "app", "read a[3]") }, edges: [...arr.edges, e("q", "a3")], flows: [f(["q", "a3"], "req", 1, { back: true })],
          panel: p("Address math", "hash", "start = 1000, 4-byte ints", "a[3] → 1000 + 3 × 4", "    = 1012", "~ one jump: O(1)") }),
        { see: "Five cells hold 7, 3, 9, 1, 4 at indexes 0 to 4. The request for a[3] jumps straight to the cell holding 1 (orange dots), because its address is start + 3 × cell size.",
          tip: "Arrays are also cache-friendly: neighbours share a memory line, so scanning an array is many times faster than walking a linked list." }],
      ["problem", "Inserting in the middle", "To put 5 at index 1, every item after it must shift one place right. On a million items, that's a million moves.",
        W(arr, { nodes: { ins: n(2.8, 0.8, "app", "insert 5 at [1]"), a1: { state: "warn" }, a2: { state: "warn" }, a3: { state: "warn" }, a4: { state: "warn" } },
          edges: [...arr.edges, e("ins", "a1")], flows: [f(["a1", "a2", "a3", "a4"], "write", 0.8)],
          panel: p("Cost", "list", "read / write a[i]  O(1)", "append at end      O(1)", "! insert at i       O(n)", "! delete at i       O(n)") }),
        [["Insert in middle", "O(n)", "bad"]],
        { see: "The new value 5 wants slot [1]. The purple dots show 3, 9, 1 and 4 each moving one slot right to make room. The work grows with how many items sit after the insert point.",
          tip: "Removing from the front is just as slow. For fast removal at both ends use a deque; for fast inserts in the middle, a linked list." }],
      ["concept", "Growing by doubling", "A growable list (Python list, Java ArrayList) keeps spare room. When it fills up, it grabs twice the space and copies everything over.", {
        nodes: { old: n(0, 3.2, "data", "Full array", "cap 4: 7 3 9 1", { state: "warn", tag: { text: "append 4?", tone: "warn" } }), cp: n(4.5, 3.2, "worker", "Copy all"), nw: n(9, 3.2, "data", "New array", "cap 8: 7 3 9 1 4") },
        edges: [e("old", "cp"), e("cp", "nw")], flows: [f(["old", "cp", "nw"], "write", 1)] },
        [["This append", "O(n)", "warn"], ["Most appends", "O(1)", "good"]],
        { see: "The old block holds 4 items and has no room for a 5th. The worker copies all four into a new block of 8 (purple dots), then adds 4. The old block is freed." }],
      ["insight", "Amortized O(1)", "Copies get rarer as the array grows. Spread over all appends, the cost averages out to a constant per append.", {
        nodes: { s1: v(0, 3.2, "1", "capacity"), s2: v(2.8, 3.2, "2"), s4: v(5.6, 3.2, "4"), s8: v(8.4, 3.2, "8"), s16: v(11.2, 3.2, "16", "", { tag: { text: "doubled again", tone: "plain" } }) },
        edges: [e("s1", "s2"), e("s2", "s4"), e("s4", "s8"), e("s8", "s16")], flows: [f(["s1", "s2", "s4", "s8", "s16"], "event", 0.6)],
        panel: p("16 appends", "chart", "copies: 1 + 2 + 4 + 8 = 15", "~ total work under 2n", "~ per append: O(1) average") },
        { see: "Capacity doubles 1 → 2 → 4 → 8 → 16. Each copy is big, but it only happens when the size hits a power of two, so 16 appends cause just 15 copies in total.",
          tip: "\"Amortized\" means averaged over a run of operations, not every single call. A latency-sensitive system can still notice the occasional slow resize." }],
      ["problem", "Strings don't change", "In Java, Python and JavaScript, strings are immutable arrays of characters. Each s += c builds a brand-new string and copies the old one.", {
        nodes: { s1: v(0, 3.2, "\"ab\""), s2: v(4, 3.2, "\"abc\"", "new copy"), s3: v(8, 3.2, "\"abcd\"", "new copy", { state: "warn", tag: { text: "O(n²) total", tone: "bad" } }) },
        edges: [e("s1", "s2"), e("s2", "s3")], flows: [f(["s1", "s2", "s3"], "write", 0.8)] },
        [["n appends", "O(n²)", "bad"]],
        { see: "Each box is a separate string in memory. Adding one letter copies everything before it, so building a 10,000-character string this way copies about 50 million characters.",
          tip: "Immutability is a feature: strings can be shared, cached and used as hash keys without fear of them changing." }],
      ["fix", "Build, then join", "Collect the pieces in a growable buffer and make the final string once. The total work drops to O(n).", {
        nodes: { a: v(0, 1, "\"a\""), b: v(0, 3.2, "\"b\""), c: v(0, 5.4, "\"c\""), sb: n(4.5, 3.2, "class", "StringBuilder", "growable buffer"), out: v(9, 3.2, "\"abc\"", "one copy", { tag: { text: "O(n)", tone: "good" } }) },
        edges: [e("a", "sb"), e("b", "sb"), e("c", "sb"), e("sb", "out")], flows: [f(["a", "sb", "out"], "write", 0.6), f(["b", "sb"], "write", 0.6), f(["c", "sb"], "write", 0.6)],
        panel: p("Do this", "code", "Java: StringBuilder", "Python: \"\".join(parts)", "JS: parts.join(\"\")", "~ one final copy") },
        { see: "The letters a, b and c flow into one StringBuilder, which is really a dynamic array of characters. Only at the end is a single string made from it.",
          tip: "Interview favourites: reverse the words, check a palindrome with two pointers, and count letters with a 26-slot array instead of a hash map." }],
      ["concept", "Grids are 2D arrays", "A grid is an array of rows. Islands, mazes and flood fill are graph problems where each cell links to its 4 neighbours.", {
        nodes: { g00: v(0, 1, "1", "(0,0)"), g01: v(3, 1, "1", "(0,1)"), g02: v(6, 1, "0", "(0,2)"), g10: v(0, 3.4, "0", "(1,0)"), g11: v(3, 3.4, "1", "(1,1)", { state: "ok", tag: { text: "start", tone: "good" } }), g12: v(6, 3.4, "0", "(1,2)") },
        edges: [e("g00", "g01"), e("g01", "g02"), e("g10", "g11"), e("g11", "g12"), e("g00", "g10"), e("g01", "g11"), e("g02", "g12")],
        flows: [f(["g11", "g01"], "event", 0.6), f(["g11", "g10"], "event", 0.6), f(["g11", "g12"], "event", 0.6)],
        panel: p("Grid", "grid", "cell (r, c) → r × cols + c", "neighbours: r ± 1 or c ± 1", "~ check bounds first", "visit each cell once: O(r·c)") },
        { see: "Six cells in 2 rows and 3 columns, each labelled (row, col). From cell (1,1) the dots go to its up, left and right neighbours — that's how BFS or DFS walks a grid.",
          tip: "Memory stores the grid row after row (row-major), so put rows in the outer loop. Always check bounds before stepping off the edge." }],
      ["tradeoff", "Best, worst and memory", "Insert at i shifts n − i items. Best O(1) at the end, average O(n), worst O(n) at index 0 or on a resize. Memory O(n).",
        { viz: [{ type: "table", box: VL, cols: ["Best", "Average", "Worst"], rows: [
        { label: "Read a[i]", cells: [cg("O(1)"), cg("O(1)"), cg("O(1)")] },
        { label: "Append", cells: [cg("O(1)"), cg("O(1)*"), cw("O(n) resize")] },
        { label: "Insert at i", hi: true, cells: [cg("O(1) at end"), "O(n)", cb("O(n) at [0]")] },
        { label: "Search", cells: [cg("O(1)"), "O(n)", "O(n)"] },
        { label: "s += c in loop", cells: [cb("O(n²)"), cb("O(n²)"), cb("O(n²)")] }] },
        { type: "bars", box: VR, title: "items shifted to insert into 1M", items: [
        { label: "at the end", v: 0, note: "0", tone: "green" }, { label: "middle", v: 500000, note: "500K", tone: "amber" }, { label: "at [0]", v: 1000000, note: "1M", tone: "rose" }] }] },
        { see: "The table lists array operations; * means amortized. The bars show the insert row in numbers: nothing moves at the end, 500K items shift for the middle, and all 1M shift for slot 0.",
          tip: "Doubling can leave half the block empty but keeps appends O(1). Know the size? Reserve it and skip every resize." }],
    ], "Beginner");
  }

  // ================================================================ MONOTONIC STACK
  {
    const ms = {
      nodes: { c0: v(0, 1.2, "2", "[0]"), c1: v(2.8, 1.2, "1", "[1]"), c2: v(5.6, 1.2, "5", "[2]"), c3: v(8.4, 1.2, "3", "[3]"), c4: v(11.2, 1.2, "6", "[4]"),
        st: n(2.8, 4.8, "layer", "Stack", "empty"), an: n(0, 4.8, "data", "Answers", "_ _ _ _ _") },
      edges: [e("c0", "c1"), e("c1", "c2"), e("c2", "c3"), e("c3", "c4")], flows: [],
    };
    const row = ms.edges;
    const win = {
      nodes: { c0: v(0, 1.2, "1", "[0]"), c1: v(2.8, 1.2, "3", "[1]"), c2: v(5.6, 1.2, "-1", "[2]"), c3: v(8.4, 1.2, "-3", "[3]"), c4: v(11.2, 1.2, "5", "[4]"),
        dq: n(8.4, 4.8, "queue", "Deque", "[3, -1, -3]"), out: n(4.2, 4.8, "data", "Window max", "3 3") },
      edges: [...row, e("c3", "dq"), e("dq", "out")], flows: [],
    };
    BP.L("monotonic-stack", "A stack (or deque) kept in sorted order answers \"next bigger\" and \"window max\" questions in one pass.", [
      ["problem", "Next greater element", "For each number, find the first bigger number to its right. Checking every pair works, but costs O(n²).",
        W(ms, { nodes: { st: null, an: null }, flows: [f(["c0", "c1", "c2"], "slow", 0.6)],
          panel: p("Example", "list", "in:   2  1  5  3  6", "out:  5  5  6  6  -1", "! brute force: O(n²)") }),
        { see: "The five cells hold 2, 1, 5, 3, 6. Brute force starts at 2 and walks right (slow dots) until it meets 5. Repeating that walk from every cell is what makes it quadratic.",
          tip: "Variants of this question: daily temperatures (days until warmer), stock span, and next smaller element." }],
      ["concept", "A decreasing stack", "Scan left to right. Keep a stack of numbers still waiting for an answer; from bottom to top they only go down.",
        W(ms, { nodes: { c0: { state: "warn" }, c1: { state: "warn", tag: { text: "i = 1", tone: "plain" } }, st: { sub: "[2, 1]" } },
          edges: [...row, e("c1", "st"), e("st", "an")], flows: [f(["c1", "st"], "write", 0.8)],
          panel: p("So far", "list", "i=0: push 2", "i=1: 1 < 2, push 1", "~ stack: [2, 1]") }),
        { see: "2 and 1 are still waiting: nothing bigger has shown up yet. Both sit in the stack with 1 on top, so a new number only has to compare against the top.",
          tip: "Store indexes in the stack, not values. Then you can write each answer into the right slot and measure distances." }],
      ["concept", "Pop while smaller", "When a bigger number arrives, pop every smaller number off the top. The new number is their answer.",
        W(ms, { nodes: { c0: { state: "ok", tag: { text: "→ 5", tone: "good" } }, c1: { state: "ok", tag: { text: "→ 5", tone: "good" } }, c2: { tag: { text: "i = 2", tone: "plain" } }, st: { at: [5.6, 4.8], sub: "[5]" }, an: { sub: "5 5 _ _ _" } },
          edges: [...row, e("c2", "st"), e("st", "an")], flows: [f(["c2", "st", "an"], "write", 0.8)],
          panel: p("i = 2, value 5", "list", "5 > 1 → pop, ans[1] = 5", "5 > 2 → pop, ans[0] = 5", "~ push 5") }),
        { see: "5 knocks 1 and then 2 off the stack (purple dots); both get the tag → 5. Then 5 itself is pushed and waits for its own answer." }],
      ["concept", "Finish the scan", "3 waits on top of 5, then 6 pops them both. Whatever is still in the stack at the end has no bigger number: answer -1.",
        W(ms, { nodes: { c0: { state: "ok", tag: { text: "→ 5", tone: "good" } }, c1: { state: "ok", tag: { text: "→ 5", tone: "good" } }, c2: { state: "ok", tag: { text: "→ 6", tone: "good" } },
          c3: { state: "ok", tag: { text: "→ 6", tone: "good" } }, c4: { state: "idle", tag: { text: "→ -1", tone: "plain" } }, st: { at: [11.2, 4.8], sub: "[6]" }, an: { sub: "5 5 6 6 -1" } },
          edges: [...row, e("c4", "st"), e("st", "an")], flows: [f(["c4", "st", "an"], "write", 0.8)],
          panel: p("Rest of the scan", "list", "i=3: 3 < 5, push", "i=4: 6 pops 3, then 5", "~ 6 left over → -1") }),
        [["Result", "5 5 6 6 -1", "good"]],
        { see: "Every cell now shows its answer. 6 is faded because nothing to its right is bigger, so it stays in the stack and gets -1." }],
      ["insight", "Why it's O(n)", "Each index is pushed once and popped at most once. Even with the inner while loop, the total work is at most 2n steps.", {
        nodes: { pu: v(0, 3.2, "n pushes"), po: v(4.5, 3.2, "≤ n pops"), t: v(9, 3.2, "≤ 2n steps", "", { tag: { text: "O(n)", tone: "good" } }) },
        edges: [e("pu", "po"), e("po", "t")], flows: [f(["pu", "po", "t"], "event", 0.8)],
        panel: p("Next greater", "code", "for i in 0..n-1:", "  while a[top] < a[i]:", "    ans[pop()] = a[i]", "  push(i)", "~ left in stack → -1") },
        { see: "Each number makes one trip into the stack and at most one trip out. n pushes plus at most n pops is at most 2n, however the numbers are arranged.",
          tip: "\"Each item enters and leaves once\" is the standard way to show a nested loop is still linear." }],
      ["concept", "Sliding window max", "For the max of every window of 3, keep a deque of candidates in decreasing order. Its front is always the current max.",
        W(win, { nodes: { c0: { state: "idle" }, c1: { state: "ok", tag: { text: "front = max", tone: "good" } }, c2: { state: "ok" }, c3: { state: "ok" } },
          flows: [f(["c3", "dq"], "write", 0.6)],
          panel: p("Window [3, -1, -3]", "list", "deque front → back:", "  3, -1, -3 (falling)", "~ max = front = 3") }),
        { see: "The window is 3, -1, -3, in cells [1] to [3]. The deque keeps them in falling order, so its front, 3, is the window's max. 1 is faded: it left the deque when the bigger 3 arrived.",
          tip: "A deque lets you add and remove at both ends in O(1). Python has collections.deque; Java has ArrayDeque." }],
      ["concept", "Slide and clean up", "When the window slides: drop the front if it fell out, pop smaller values off the back, then add the new one. Still O(n).",
        W(win, { nodes: { c0: { state: "idle" }, c1: { state: "idle" }, c2: { state: "ok" }, c3: { state: "ok" }, c4: { state: "ok", tag: { text: "max = 5", tone: "good" } }, dq: { at: [11.2, 4.8], sub: "[5]" }, out: { sub: "3 3 5" } },
          edges: [...row, e("c4", "dq"), e("dq", "out")], flows: [f(["c4", "dq", "out"], "write", 0.8)],
          panel: p("i = 4, value 5", "list", "drop 3: left the window", "pop -3, -1: smaller than 5", "push 5", "~ front = 5 = max") }),
        { see: "3 slid out of the window, so it leaves from the front. 5 beats -3 and -1, so they can never be a max again and are popped from the back. The deque is just [5].",
          tip: "Same pattern: stock span, largest rectangle in a histogram, trapping rain water." }],
      ["tradeoff", "Best, worst and memory", "Time is O(n) in every case: each index is pushed and popped at most once. Memory varies: falling input like 5 4 3 2 1 keeps all n in the stack.",
        { viz: [{ type: "table", box: VL, cols: ["Time", "Memory"], rows: [
        { label: "Next greater", hi: true, cells: [cg("O(n)"), cw("O(n) stack")] },
        { label: "Window max", cells: [cg("O(n)"), cg("O(k) deque")] },
        { label: "Brute force", cells: [cb("O(n²)"), cg("O(1)")] },
        { label: "Brute window", cells: [cb("O(n·k)"), cg("O(1)")] }] },
        { type: "bars", box: VR, title: "stack size, falling input 5 4 3 2 1", items: [
        { label: "5", v: 1 }, { label: "4", v: 2 }, { label: "3", v: 3 }, { label: "2", v: 4, tone: "amber" }, { label: "1", v: 5, tone: "rose" }] }] },
        { see: "The table pairs each stack method with brute force: the stack spends memory to save time. The bars show its worst memory case: on falling input no item finds a bigger one, so the stack grows by one with each item.",
          tip: "Brute force uses O(1) memory but O(n²) time. The stack spends O(n) memory to get O(n) time." }],
    ], "Intermediate");
  }

  // ================================================================ BALANCED TREES
  {
    const chain = {
      nodes: { a: v(0, 0.8, "10"), b: v(2.8, 2.6, "20"), c: v(5.6, 4.4, "30"), d: v(8.4, 6.2, "40", "", { tag: { text: "height 4", tone: "bad" } }) },
      edges: [e("a", "b"), e("b", "c"), e("c", "d")], flows: [f(["a", "b", "c", "d"], "slow", 0.6)],
    };
    const full = {
      nodes: { r: v(4.5, 0.8, "40", "root"), l: v(1.5, 3.2, "20"), rr: v(7.5, 3.2, "60"), ll: v(0, 5.6, "10"), lr: v(3, 5.6, "30"), rl: v(6, 5.6, "50"), r2: v(9, 5.6, "70") },
      edges: [e("r", "l"), e("r", "rr"), e("l", "ll"), e("l", "lr"), e("rr", "rl"), e("rr", "r2")], flows: [f(["r", "rr", "rl"], "req", 0.6)],
    };
    const bt = {
      nodes: { r: v(4.5, 0.8, "20 | 40", "root"), a: v(0, 3.6, "5 · 10", "leaf"), m: v(4.5, 3.6, "25 · 30", "leaf"), z: v(9, 3.6, "50 · 60 · 70", "leaf") },
      edges: [e("r", "a"), e("r", "m"), e("r", "z")], flows: [f(["r", "m"], "req", 0.8)],
    };
    BP.L("balanced-trees", "Keep search trees short with rotations, and go wide with B-trees for disks and databases.", [
      ["problem", "Sorted input makes a chain", "Insert 10, 20, 30, 40 into a plain search tree and each lands right of the last. The tree is really a list, so searches take O(n).", chain,
        [["Search, 1M sorted keys", "1M steps", "bad"]],
        { see: "Each new key is bigger than all before it, so it hangs off the right. Finding 40 means visiting every node (slow dots), exactly like scanning a list.",
          tip: "Sorted input is common in real life — timestamps, auto-increment IDs — so this isn't a rare edge case." }],
      ["fix", "Rotate to rebalance", "A rotation lifts a child above its parent while keeping smaller-left, bigger-right order. It changes a few pointers: O(1).",
        W(chain, { nodes: { b: { at: [4.2, 0.8], sub: "root" }, a: { at: [1.4, 3.2] }, c: { at: [7, 3.2] }, d: { at: [9.8, 5.6], tag: null } },
          edges: [e("b", "a"), e("b", "c"), e("c", "d")], flows: [f(["b", "c", "d"], "req", 0.6)],
          panel: p("Rotate left at 10", "refresh", "20 moves up to the root", "10 becomes 20's left child", "~ order kept: 10 20 30 40", "~ cost: 3 pointer changes") }),
        { see: "20 has moved up to the root, with 10 on its left and 30 on its right; 40 still hangs under 30. Reading left to right still gives 10, 20, 30, 40, but the tree is shorter.",
          tip: "Four cases: left, right, left-right, right-left. The double cases are two single rotations." }],
      ["concept", "Height stays log n", "A balanced tree keeps every path short: about log₂ n levels. A million keys need only about 20 comparisons.",
        W(full, { panel: p("Find 50", "search", "50 > 40 → go right", "50 < 60 → go left", "~ found in 3 steps") }),
        [["1M keys", "~20 levels", "good"], ["Search · insert · delete", "O(log n)", "good"]],
        { see: "Seven keys fill three full levels. The orange dots find 50 by going right at 40, then left at 60 — three steps instead of up to seven." }],
      ["tradeoff", "AVL vs red-black", "AVL trees keep both sides of every node within one level of each other. Red-black trees allow more slack and rotate less on writes.",
        W(full, { flows: [], nodes: { r: { tag: { text: "h3 black", tone: "plain" } }, l: { tag: { text: "h2 red", tone: "bad" } }, rr: { tag: { text: "h2 red", tone: "bad" } },
            ll: { tag: { text: "h1 black", tone: "plain" } }, lr: { tag: { text: "h1 black", tone: "plain" } }, rl: { tag: { text: "h1 black", tone: "plain" } }, r2: { tag: { text: "h1 black", tone: "plain" } } },
          panel: p("Two balance rules", "layers", "AVL: heights differ ≤ 1", "  stricter → faster reads", "Red-black: height ≤ 2 log n", "  fewer rotations on writes") }),
        { see: "Each node is tagged with what each tree stores: its AVL height and its red-black colour. Both rules hold: sibling heights match, no red node has a red child, and every path passes two black nodes.",
          tip: "Java's TreeMap and C++'s std::map are red-black trees. Know the guarantees; you'll rarely code one." }],
      ["problem", "Disks want wide nodes", "On disk, each node visit can be a separate read. A binary tree over a billion rows is 30 levels deep — 30 reads per lookup.", {
        nodes: { q: n(0, 3.2, "app", "Lookup"), t: n(4.5, 3.2, "index", "Binary tree", "30 levels", { state: "warn" }), d: n(9, 3.2, "db", "Disk", "", { tag: { text: "30 reads", tone: "bad" } }) },
        edges: [e("q", "t"), e("t", "d")], flows: [f(["q", "t", "d"], "slow", 1.2, { back: true })] },
        [["1B rows, binary tree", "30 reads", "bad"]],
        { see: "Each hop down a binary tree may be another trip to disk (slow dots). In memory that's fine, but disk and SSD reads are thousands of times slower than RAM." }],
      ["concept", "B-trees: many keys per node", "A B-tree node holds many sorted keys and children — enough to fill one disk page. Full nodes split, so all leaves stay at the same depth.",
        W(bt, { panel: p("B-tree node", "layers", "sorted keys + child links", "one node = one page (~8 KB)", "~ fan-out ≈ 100–500") }),
        { see: "The root holds 20 and 40, which split keys into three ranges. To find 30, look inside the root (30 is between 20 and 40) and follow the middle link: one read per level.",
          tip: "Fan-out 500: 3 levels hold 125 million keys, 4 hold 60+ billion. Top levels stay cached in RAM." }],
      ["concept", "B+ trees: linked leaves", "Databases use B+ trees: inner nodes only guide the search, rows live in the leaves, and each leaf links to the next. Range scans walk sideways.",
        W(bt, { nodes: { a: { sub: "+ rows" }, m: { sub: "+ rows" }, z: { sub: "+ rows" } },
          edges: [...bt.edges, e("a", "m", { arrow: true }), e("m", "z", { arrow: true })], flows: [f(["r", "m", "z"], "req", 0.8)],
          panel: p("25 ≤ key ≤ 60", "list", "go down once to 25", "~ then follow leaf links →", "~ read 25 30 50 60 in order") }),
        { see: "To read keys 25 to 60, go down once to the middle leaf, then follow the leaf links to the right (orange dots). No need to climb back up the tree.",
          tip: "MySQL InnoDB, PostgreSQL and SQLite indexes are B+ trees. That's why BETWEEN and ORDER BY on an indexed column are cheap." }],
      ["tradeoff", "Best, worst and memory", "Best O(1) at the root. Average and worst O(log n), even for sorted input. Memory O(n), plus a height or colour bit per node.",
        { viz: [{ type: "table", box: VL, cols: ["Best", "Average", "Worst"], rows: [
        { label: "Plain BST", cells: [cg("O(1)"), "O(log n)", cb("O(n)")] },
        { label: "AVL", hi: true, cells: [cg("O(1)"), "O(log n)", cg("O(log n)")] },
        { label: "Red-black", cells: [cg("O(1)"), "O(log n)", cg("O(log n)")] },
        { label: "B-tree on disk", cells: [cg("1 read"), "3–4 reads", cg("3–4 reads")] }] },
        { type: "bars", box: VR, title: "worst height, 1M keys", items: [
        { label: "perfect", v: 20, tone: "green" }, { label: "AVL", v: 29, note: "≤ 29", tone: "green" }, { label: "red-black", v: 40, note: "≤ 40", tone: "amber" }, { label: "B-tree", v: 3, note: "3–4", tone: "teal" }] }],
        panel: p("Guarantees", "shield", "insert: at most 2 rotations", "range scan  O(log n + k)", "memory: + 1 bit or byte / node") },
        { see: "The table shows search cost; for once the worst column is green, because rotations keep even sorted input short. The bars show how short: 1M keys stay within 29 levels in an AVL tree and 40 in a red-black tree, and a wide B-tree needs only 3 or 4.",
          tip: "B-tree nodes stay 50–100% full. The spare room wastes disk but avoids splits and keeps lookups at 3–4 reads." }],
    ], "Intermediate");
  }

  // ================================================================ UNION-FIND
  {
    const uf = {
      nodes: { u1: v(3, 1, "1"), u2: v(0.5, 3.4, "2"), u3: v(5.5, 3.4, "3"), u4: v(8, 5.6, "4"), u5: v(11, 1, "5"), u6: v(11, 3.4, "6") },
      edges: [], flows: [],
    };
    const to = (a, b, x) => e(a, b, { arrow: true, ...(x || {}) });
    const three = [to("u2", "u1"), to("u4", "u3"), to("u6", "u5")];
    BP.L("union-find", "Track which items belong together, merging groups in nearly constant time.", [
      ["problem", "Who's in the same group?", "Links arrive one by one: 1–2, 3–4, 5–6, 2–4. After each, we may ask \"are 1 and 4 connected?\" Running BFS for every question is far too slow.",
        W(uf, { panel: p("Operations", "list", "union(1, 2)", "union(3, 4)", "union(5, 6)", "union(2, 4)", "find: same group?") }),
        [["BFS per question", "O(n + m)", "bad"]],
        { see: "Six items start as six separate groups, with no links yet. We need two fast operations: union merges two groups, and find tells us which group an item is in." }],
      ["concept", "Every item has a parent", "Store one number per item: its parent. Following parents up leads to a root, and the root is the group's name.",
        W(uf, { nodes: { u1: { tag: { text: "root", tone: "plain" } }, u3: { tag: { text: "root", tone: "plain" } }, u5: { tag: { text: "root", tone: "plain" } } }, edges: three,
          panel: p("Parent array", "grid", "item:   1 2 3 4 5 6", "parent: 1 1 3 3 5 5", "~ a root is its own parent") }),
        { see: "The arrows point from child to parent: 2→1, 4→3 and 6→5. That's three groups, each named by its root. The panel shows the same thing as a plain array.",
          tip: "The whole structure is just an int array (plus one for sizes). No node objects or pointers needed." }],
      ["concept", "find walks up, union links roots", "To join 2 and 4, find each one's root (1 and 3), then make one root the parent of the other. Now 1, 2, 3 and 4 share root 1.",
        W(uf, { nodes: { u1: { tag: { text: "root", tone: "plain" } }, u5: { tag: { text: "root", tone: "plain" } } }, edges: [...three, to("u3", "u1")],
          flows: [f(["u4", "u3", "u1"], "req", 0.8)],
          panel: p("Code", "code", "find(x):", "  while parent[x] != x:", "    x = parent[x]", "  return x", "union(a, b): link the roots") }),
        { see: "The orange dots climb from 4 to 3 to 1: that's find. The new arrow 3→1 is the union. Items 1–4 now form one group, while 5 and 6 are still separate." }],
      ["fix", "Union by size", "Always hang the smaller tree under the bigger root. Then no tree can grow taller than log₂ n.",
        W(uf, { nodes: { u1: { tag: { text: "size 6", tone: "good" } } }, edges: [...three, to("u3", "u1"), to("u5", "u1")],
          flows: [f(["u6", "u5", "u1"], "write", 0.8)],
          panel: p("union(6, 4)", "layers", "roots: 5 (size 2), 1 (size 4)", "~ smaller goes under bigger", "! careless: chain → O(n) finds", "~ by size: height ≤ log₂ n") }),
        { see: "union(6, 4) finds roots 5 (size 2) and 1 (size 4). The smaller group goes under the bigger one, so the new arrow is 5→1 and no path gets much longer.",
          tip: "Union by rank (an estimate of height) works the same way. Either one alone keeps find at O(log n)." }],
      ["fix", "Path compression", "While find walks up, point every item it passes straight at the root. The next find from there takes one hop.",
        W(uf, { nodes: { u1: { tag: { text: "root", tone: "plain" } }, u4: { state: "ok" } }, edges: [to("u2", "u1"), to("u6", "u5"), to("u3", "u1"), to("u5", "u1"), to("u4", "u1")],
          flows: [f(["u4", "u1"], "req", 0.8)],
          panel: p("find with compression", "code", "find(x):", "  if p[x] != x:", "    p[x] = find(p[x])", "  return p[x]") }),
        { see: "find(4) climbed 4 → 3 → 1. Afterwards 4's arrow points straight at root 1, and the old link 4→3 is gone. The tree got flatter for free." }],
      ["insight", "Nearly O(1)", "With both tricks, each operation costs O(α(n)) on average. α, the inverse Ackermann function, is under 5 for any input that fits in the universe.",
        W(uf, { nodes: { u1: { tag: { text: "root", tone: "good" } } }, edges: [to("u2", "u1"), to("u3", "u1"), to("u4", "u1"), to("u5", "u1"), to("u6", "u1")],
          flows: [f(["u6", "u1"], "req", 0.6), f(["u4", "u1"], "req", 0.6)] }),
        [["find / union", "≈ O(1)", "good"], ["Memory", "O(n)"]],
        { see: "After a few finds, every item points straight at root 1. That's why real workloads see about one hop per question.",
          tip: "Union-find can merge groups but not split them. If links get deleted, you need another tool — or process the links offline in reverse." }],
      ["concept", "Where it shows up", "Use it whenever groups only merge: counting connected components, Kruskal's MST, merging accounts that share an email, spotting a cycle.", {
        nodes: { h: n(4.5, 3.2, "object", "Union-find", "", { icon: "users" }), a: n(0, 1, "object", "Components", "islands, networks", { icon: "network" }), b: n(0, 5.4, "object", "Kruskal's MST", "skip cycles", { icon: "route" }),
          c: n(9, 1, "users", "Merge accounts", "shared emails"), d: n(9, 5.4, "object", "Cycle check", "redundant edge", { icon: "refresh" }) },
        edges: [e("a", "h"), e("b", "h"), e("h", "c"), e("h", "d")], flows: [f(["a", "h", "c"], "event", 0.6)] },
        { see: "Each problem feeds pairs into the same structure. For account merging, union every account with the others that share an email; accounts with the same root belong to one person.",
          tip: "Interview tells: \"groups\", \"connected\", \"merge\", \"redundant connection\". Keep a group counter and subtract one on every union that actually merges." }],
      ["tradeoff", "Best, worst and memory", "find: best O(1) if the item points at its root, O(α(n)) amortized with both tricks, O(log n) for one long find. No tricks: O(n).",
        { viz: [{ type: "table", box: VF, cols: ["Best", "Amortized", "One find", "Memory"], rows: [
        { label: "No tricks", cells: [cg("O(1)"), cb("O(n)"), cb("O(n)"), "1 int array"] },
        { label: "Union by size", cells: [cg("O(1)"), "O(log n)", "O(log n)", "2 int arrays"] },
        { label: "+ path compression", hi: true, cells: [cg("O(1)"), cg("O(α(n))"), cw("O(log n)"), "2 int arrays"] }] }],
        panel: p("m operations", "users", "~ both tricks  O(m · α(n))", "α(n) ≤ 4 for any real n", "# so ≈ O(1) per operation") },
        { see: "Each row adds one trick. Without them a find can walk a line of n items. Union by size caps the height at log n, and path compression makes the amortized cost almost constant. A single long find before compression is still O(log n).",
          tip: "The size array costs n ints and keeps trees short. Member lists make find O(1), but every merge copies a list." }],
    ], "Intermediate");
  }

  // ================================================================ SEGMENT AND FENWICK TREES
  {
    const seg = {
      nodes: { r: v(4.5, 0.8, "16", "[0..3]"), L: v(1.5, 3.2, "7", "[0..1]"), R: v(7.5, 3.2, "9", "[2..3]"),
        l0: v(0, 5.6, "5", "a[0]"), l1: v(3, 5.6, "2", "a[1]"), l2: v(6, 5.6, "6", "a[2]"), l3: v(9, 5.6, "3", "a[3]") },
      edges: [e("r", "L"), e("r", "R"), e("L", "l0"), e("L", "l1"), e("R", "l2"), e("R", "l3")], flows: [],
    };
    BP.L("segment-trees", "Answer range queries on data that keeps changing, in O(log n) each.", [
      ["problem", "Prefix sums aren't enough", "Prefix sums answer any range sum in O(1) — until values change. One update means rebuilding the prefix array: O(n).",
        W(seg, { nodes: { r: null, L: null, R: null, l0: { at: [0, 3.2] }, l1: { at: [3, 3.2] }, l2: { at: [6, 3.2], tag: { text: "changes!", tone: "warn" } }, l3: { at: [9, 3.2] } },
          edges: [e("l0", "l1"), e("l1", "l2"), e("l2", "l3")],
          panel: p("Prefix sums", "list", "a:      5  2  6  3", "prefix: 5  7  13 16", "~ sum(1..3) = 16 − 5 = 11", "! a[2] changes → redo O(n)") }),
        { see: "Four values 5, 2, 6, 3. The panel's prefix row lets you subtract two numbers for any range. But change a[2] and every prefix from there on is wrong.",
          tip: "If the data never changes, prefix sums are the right answer." }],
      ["concept", "A tree of ranges", "Each node stores the sum of a range. Leaves are single items, each parent covers its two children, and the root covers everything.", seg,
        [["Build", "O(n)"], ["Memory", "O(n)"]],
        { see: "Root 16 covers indexes 0–3. Its children 7 and 9 cover [0..1] and [2..3], and the leaves are the raw values. Each level halves the ranges, so the tree is about log₂ n deep.",
          tip: "Store it in an array of size 4n: node i has children 2i and 2i + 1, just like a heap." }],
      ["concept", "Answer a range query", "Start at the root. Use any node whose range is fully inside the query, skip ones fully outside, and split the rest.",
        W(seg, { nodes: { l1: { tag: { text: "use 2", tone: "good" } }, R: { tag: { text: "use 9", tone: "good" } } }, flows: [f(["r", "L", "l1"], "req", 0.6), f(["r", "R"], "req", 0.6)],
          panel: p("sum(1..3)", "search", "[0..3], [0..1]: split", "[1] fully in → 2", "[2..3] fully in → 9", "~ 2 + 9 = 11") }),
        [["Query", "O(log n)", "good"]],
        { see: "The query [1..3] uses just two nodes: leaf a[1] = 2 and the whole node [2..3] = 9 (both tagged). It never touches a[2] or a[3] one by one, which is where the speed comes from." }],
      ["concept", "Update one value", "Change a leaf, then fix each parent on the way up. Only the nodes on one leaf-to-root path change.",
        W(seg, { nodes: { l2: { label: "1", state: "warn" }, R: { label: "4", state: "warn" }, r: { label: "11", state: "warn" } }, flows: [f(["l2", "R", "r"], "write", 0.8)],
          panel: p("a[2] = 1", "refresh", "leaf: 6 → 1", "[2..3]: 9 → 4", "root: 16 → 11", "~ only log n nodes change") }),
        [["Update", "O(log n)", "good"]],
        { see: "The leaf changes from 6 to 1, and the purple dots carry the change up: [2..3] becomes 4 and the root becomes 11. Nodes 7, 5 and 2 are untouched." }],
      ["concept", "Not just sums", "Swap the combine rule and the same tree answers range min, max, GCD or XOR. Any associative operation works.",
        W(seg, { nodes: { r: { label: "2", sub: "min [0..3]" }, L: { label: "2", sub: "min [0..1]" }, R: { label: "3", sub: "min [2..3]" } }, flows: [f(["l1", "L", "r"], "event", 0.6)],
          panel: p("Any combine rule", "layers", "sum, min, max, gcd, xor", "~ must be associative", "range update? lazy tags") }),
        { see: "Same leaves, but each parent now keeps the smaller of its children: [0..1] holds 2, [2..3] holds 3, and the root holds 2, the minimum of everything.",
          tip: "To add a value to a whole range at once, use lazy propagation: park the pending change on a node and push it down only when someone looks inside." }],
      ["concept", "Fenwick tree (BIT)", "A Fenwick tree packs prefix sums into one array. Bit tricks pick which cells to add: about 10 lines of code, O(log n) each.", {
        nodes: { t4: v(7, 1, "16", "t[4] = a1..a4"), t2: v(3.5, 3.2, "7", "t[2] = a1..a2"), t3: v(7, 3.4, "6", "t[3] = a3"), t1: v(3.5, 5.6, "5", "t[1] = a1") },
        edges: [e("t1", "t2", { arrow: true }), e("t2", "t4", { arrow: true }), e("t3", "t4", { arrow: true })], flows: [f(["t1", "t2", "t4"], "write", 0.8)],
        panel: p("Fenwick (1-indexed)", "code", "sum(i): while i > 0:", "  s += t[i]; i -= i & -i", "add(i, x): while i <= n:", "  t[i] += x; i += i & -i") },
        { see: "Each cell covers a block ending at its index: t[2] holds a1..a2 = 7 and t[4] holds everything, 16. sum(3) adds t[3] + t[2] = 13; an update to a1 climbs the arrows 1 → 2 → 4 (purple dots).",
          tip: "Works for sums and XOR, not min or max — use a segment tree for those." }],
      ["tradeoff", "Pick the right tool", "No updates: prefix sums. Sums with point updates: Fenwick. Min, max, custom merges or range updates: segment tree.", {
        nodes: { ps: n(0, 3.2, "data", "Prefix sums", "static data"), bit: n(4.5, 3.2, "object", "Fenwick tree", "sums + updates", { icon: "list" }), st: n(9, 3.2, "index", "Segment tree", "any op, ranges", { icon: "layers" }) },
        edges: [e("ps", "bit"), e("bit", "st")], flows: [f(["ps", "bit", "st"], "event", 0.6)],
        panel: p("Choose", "target", "no updates → prefix sums", "sum + point update → BIT", "min/max, range update → seg", "~ both trees: O(log n) ops") },
        { see: "From left to right, the tools get more powerful and need more code. Pick the simplest one that supports the mix of operations your problem needs.",
          tip: "Used for live leaderboard ranks, counting inversions and range-sum queries." }],
      ["tradeoff", "Best, worst and memory", "Query: best O(1) if one node covers it, otherwise O(log n), about 4 nodes per level. Update O(log n), build O(n), memory up to 4n.",
        { viz: [{ type: "table", box: VL, cols: ["Best", "Average", "Worst"], rows: [
        { label: "Build", cells: ["O(n)", "O(n)", "O(n)"] },
        { label: "Point update", cells: ["O(log n)", "O(log n)", "O(log n)"] },
        { label: "Range query", hi: true, cells: [cg("O(1)"), "O(log n)", cw("O(log n)")] },
        { label: "Lazy range update", cells: ["O(log n)", "O(log n)", "O(log n)"] },
        { label: "Prefix-sum update", cells: [cg("O(1)"), "O(n)", cb("O(n)")] }] },
        { type: "bars", box: VR, title: "cells stored for n = 1M", items: [
        { label: "plain array", v: 1, note: "1M", tone: "slate" }, { label: "segment tree", v: 4, note: "up to 4M", tone: "amber" }, { label: "Fenwick", v: 1, note: "1M + 1", tone: "green" }] }] },
        { see: "The table lists segment tree operations, with a prefix-sum array's update for contrast. A query is worst when its two edges split down both sides of the tree, still about 4 nodes per level. The bars show the memory: up to 4n cells, against n + 1 for a Fenwick tree.",
          tip: "A Fenwick tree uses n + 1 cells instead of 4n, but only for sums and XOR." }],
    ], "Advanced");
  }

  // ================================================================ RECURSION
  {
    const ms = {
      nodes: { r: v(4.5, 0.8, "8 3 5 1", "→ 1 3 5 8"), L: v(1.5, 3.2, "8 3", "→ 3 8"), R: v(7.5, 3.2, "5 1", "→ 1 5"),
        l0: v(0, 5.6, "8"), l1: v(3, 5.6, "3"), l2: v(6, 5.6, "5"), l3: v(9, 5.6, "1") },
      edges: [e("r", "L"), e("r", "R"), e("L", "l0"), e("L", "l1"), e("R", "l2"), e("R", "l3")],
      flows: [f(["r", "L", "l0"], "event", 0.6), f(["r", "R", "l3"], "event", 0.6)],
    };
    BP.L("recursion", "Solve a problem with smaller copies of itself, and divide big problems into halves.", [
      ["concept", "A function that calls itself", "Recursion solves a problem using a smaller copy of the same problem. Every recursive function needs a base case that stops the calls.", {
        nodes: { c3: v(0, 3.2, "fact(3)"), c2: v(4, 3.2, "fact(2)"), c1: v(8, 3.2, "fact(1)", "base case", { tag: { text: "returns 1", tone: "good" } }) },
        edges: [e("c3", "c2", { arrow: true }), e("c2", "c1", { arrow: true })], flows: [f(["c3", "c2", "c1"], "req", 0.8, { back: true })],
        panel: p("Factorial", "code", "fact(n):", "  if n <= 1: return 1", "  return n * fact(n - 1)") },
        { see: "fact(3) calls fact(2), which calls fact(1). fact(1) is the base case and returns 1 at once; the dots travel back carrying 1, then 2, then 6.",
          tip: "First ask: what's the smallest input I can answer directly?" }],
      ["concept", "The call stack", "Each call gets a frame holding its own n and where to return. Frames pile up until the base case, then pop off one by one.", {
        nodes: { f1: v(3.5, 1, "fact(1)", "top", { tag: { text: "→ 1", tone: "good" } }), f2: v(3.5, 3.3, "fact(2)", "", { tag: { text: "→ 2 × 1 = 2", tone: "plain" } }),
          f3: v(3.5, 5.6, "fact(3)", "bottom", { tag: { text: "→ 3 × 2 = 6", tone: "plain" } }), m: n(8, 5.6, "app", "main()", "gets 6") },
        edges: [e("f1", "f2"), e("f2", "f3"), e("f3", "m")], flows: [f(["f1", "f2", "f3", "m"], "event", 0.7)] },
        [["Stack memory", "O(depth)"]],
        { see: "fact(3) sits at the bottom and fact(1) on top. Results flow down (dots): 1 comes back, fact(2) turns it into 2, and fact(3) turns that into 6 for main.",
          tip: "Recursion isn't free memory-wise: a depth of n means n frames, even if each one is small." }],
      ["problem", "Stack overflow", "Forget the base case, or recurse 100,000 levels deep, and the stack runs out. Python stops at about 1,000 frames by default.", {
        nodes: { c: n(0, 3.2, "class", "sum(list)", "recursive"), s: n(4.5, 3.2, "layer", "Call stack", "100,000 frames", { count: 3, state: "hot", tag: { text: "overflow!", tone: "bad" } }), err: n(9, 3.2, "monitor", "RecursionError", "", { state: "down" }) },
        edges: [e("c", "s"), e("s", "err")], flows: [f(["c", "s", "err"], "fail", 1.2)] },
        [["Python default limit", "~1,000 frames", "warn"]],
        { see: "Each call adds a frame. Summing a 100,000-item list one item per call needs 100,000 frames, far past the limit, so the program crashes.",
          tip: "Some languages (Scheme, Scala with @tailrec) turn a tail call — a recursive call that is the very last step — into a loop. Python and Java don't, so use a loop or your own stack." }],
      ["concept", "Divide and conquer", "Split the problem into parts, solve each part recursively, then combine. Merge sort halves the list, sorts both halves, and merges them.",
        W(ms, { panel: p("Merge sort", "code", "sort(a):", "  if len(a) <= 1: return a", "  split into halves", "  sort each half", "  merge them") }),
        [["Merge sort", "O(n log n)", "good"]],
        { see: "8 3 5 1 splits into halves, then into single items, which are already sorted. On the way back up, 8 and 3 merge into 3 8, 5 and 1 into 1 5, and those merge into 1 3 5 8." }],
      ["concept", "Count work per level", "To find the cost, add up the work on each level of the recursion tree. Merge sort does n work per level, across log n levels.", {
        nodes: { a: v(0, 1, "1 call × n", "level 0", { tag: { text: "n work", tone: "plain" } }), b: v(0, 3.3, "2 calls × n/2", "level 1", { tag: { text: "n work", tone: "plain" } }),
          c: v(0, 5.6, "4 calls × n/4", "level 2", { tag: { text: "n work", tone: "plain" } }), t: n(6, 3.3, "object", "log n levels", "× n each", { icon: "layers", tag: { text: "O(n log n)", tone: "good" } }) },
        edges: [e("a", "b"), e("b", "c"), e("b", "t")], flows: [f(["a", "b", "c"], "event", 0.6)],
        panel: p("Master theorem, roughly", "chart", "T(n) = a·T(n/b) + f(n)", "merge sort 2T(n/2)+n: n log n", "bin. search T(n/2)+1: log n", "quickselect T(n/2)+n: n") },
        { see: "Level 0 has one call on n items, level 1 has two calls on n/2, level 2 has four on n/4 — each level totals n. Halving gives log n levels, so the total is n log n.",
          tip: "If every level does equal work, multiply it by the number of levels." }],
      ["concept", "Only recurse where needed", "Binary search and quickselect make one recursive call and throw the other part away. That's why they're O(log n) and O(n).", {
        nodes: { r: v(4.5, 0.8, "1 3 5 7 9 11", "find 9"), L: v(1.5, 3.2, "1 3 5", "skipped", { state: "idle" }), R: v(7.5, 3.2, "7 9 11"), R2: v(9.5, 5.6, "9", "", { tag: { text: "found", tone: "good" } }) },
        edges: [e("r", "L", "off"), e("r", "R"), e("R", "R2")], flows: [f(["r", "R", "R2"], "req", 0.8)] },
        { see: "To find 9, check the middle and keep only the right half; the faded left half is never visited. Each level does constant work, so there are only about log n steps.",
          tip: "Count the branches and the work per call. One branch with halving: log n. Two branches with linear merging: n log n." }],
      ["insight", "A recursion checklist", "Write the base case first, make sure every call shrinks the input, trust the recursive call, then combine its answer.", {
        nodes: { a: n(0, 3.2, "doc", "Base case"), b: n(3.5, 3.2, "doc", "Smaller input"), c: n(7, 3.2, "doc", "Trust the call"), d: n(10.5, 3.2, "doc", "Combine") },
        edges: [e("a", "b"), e("b", "c"), e("c", "d")], flows: [f(["a", "b", "c", "d"], "event", 0.6)] },
        { see: "The four boxes are the steps in order. When a recursive function misbehaves, one of them is usually missing — most often a base case for empty or one-item input.",
          tip: "If the same subproblem appears many times in the recursion tree (like fib(3) inside fib(5)), add a memo — that's dynamic programming." }],
      ["tradeoff", "Best, worst and memory", "Time is all the calls' work; memory is the deepest chain of frames. Quickselect is O(n) on average, O(n²) when every pivot is the smallest or largest.",
        { viz: [{ type: "table", box: VL, cols: ["Time", "Stack depth"], rows: [
        { label: "fact(n)", cells: ["O(n)", cw("n")] },
        { label: "Binary search", cells: [cg("O(log n)"), cg("log n")] },
        { label: "Merge sort", cells: ["O(n log n)", cg("log n")] },
        { label: "Naive fib(n)", cells: [cb("~1.6ⁿ"), cw("n")] },
        { label: "Quickselect", hi: true, cells: [cb("n² worst"), cb("n worst")] }] },
        { type: "bars", box: VR, title: "stack frames at n = 1M", items: [
        { label: "fact", v: 1000000, note: "1M", tone: "rose" }, { label: "binary search", v: 20, note: "20", tone: "green" }, { label: "merge sort", v: 20, note: "20", tone: "green" }, { label: "bad pivots", v: 1000000, note: "1M", tone: "rose" }] }] },
        { see: "The table gives each recursive algorithm's time and stack depth. Quickselect averages O(n), but a run of bad pivots peels off one item at a time. The bars show depth at n = 1M: halving needs 20 frames, peeling one at a time needs 1M.",
          tip: "Depth n means n stack frames. A loop with your own stack gives the same time with no overflow risk." }],
    ], "Intermediate");
  }

  // ================================================================ MINIMUM SPANNING TREES
  {
    const W8 = (a, b, w, style) => e(a, b, style ? { label: String(w), style } : { label: String(w) });
    const g = {
      nodes: { A: n(0, 1.2, "server", "A"), B: n(5, 1.2, "server", "B"), C: n(10, 1.2, "server", "C"), D: n(2.5, 5.4, "server", "D"), E: n(7.5, 5.4, "server", "E") },
      edges: [W8("A", "B", 4), W8("A", "D", 2), W8("B", "D", 5), W8("B", "E", 1), W8("B", "C", 7), W8("C", "E", 3), W8("D", "E", 6)], flows: [],
    };
    const tree = [W8("A", "B", 4), W8("A", "D", 2), W8("B", "D", 5, "off"), W8("B", "E", 1), W8("B", "C", 7, "off"), W8("C", "E", 3), W8("D", "E", 6, "off")];
    BP.L("mst", "Connect every point for the least total cost, with Kruskal's and Prim's greedy algorithms.", [
      ["problem", "Connect every office", "Five offices, seven possible cable routes, each with a cost. Connect them all as cheaply as possible — any loop would be wasted cable.",
        W(g, { panel: p("Goal", "target", "reach every office", "no loops: n − 1 cables", "~ minimum total cost") }),
        { see: "Each line is a cable you could lay, labelled with its cost in ₹ lakh. A spanning tree uses exactly 4 cables to join 5 offices; we want the cheapest one.",
          tip: "This works for connected, undirected graphs. The directed version (an arborescence) is a different and harder problem." }],
      ["concept", "Kruskal: cheapest first", "Sort all edges by cost and walk the list. Take an edge if it joins two separate pieces; skip it if it would close a loop.",
        W(g, { edges: [W8("A", "B", 4, "off"), W8("A", "D", 2), W8("B", "D", 5, "off"), W8("B", "E", 1), W8("B", "C", 7, "off"), W8("C", "E", 3), W8("D", "E", 6, "off")],
          flows: [f(["B", "E"], "event", 0.6), f(["A", "D"], "event", 0.6), f(["C", "E"], "event", 0.6)],
          panel: p("Sorted edges", "list", "~ 1  B–E  take", "~ 2  A–D  take", "~ 3  C–E  take", "4  A–B  ?", "5  B–D  ?") }),
        { see: "The three cheapest cables, B–E, A–D and C–E, each join separate pieces, so all are taken (solid lines). The faded lines haven't been decided yet." }],
      ["concept", "Union-find spots loops", "Union-find tracks which offices are already linked. A–B joins two groups, so take it. B–D's ends share a root — a loop — so skip it.",
        W(g, { nodes: { A: { state: "ok" }, B: { state: "ok" }, C: { state: "ok" }, D: { state: "ok" }, E: { state: "ok" } },
          edges: [W8("A", "B", 4), W8("A", "D", 2), e("B", "D", "cut"), W8("B", "E", 1), e("B", "C", "cut"), W8("C", "E", 3), e("D", "E", "cut")],
          flows: [f(["A", "B"], "event", 0.6)],
          panel: p("Rest of the list", "list", "~ 4  A–B  take: joins groups", "! 5  B–D  skip: same root", "! 6  D–E  skip", "! 7  B–C  skip") }),
        [["Total cost", "₹10 lakh", "good"]],
        { see: "After A–B, all five offices are in one group, so every remaining cable is crossed out. Four cables, total 1 + 2 + 3 + 4 = 10.",
          tip: "You can stop as soon as you've taken n − 1 edges." }],
      ["concept", "Prim: grow from one office", "Start anywhere and keep a min-heap of edges leaving the tree. Always add the cheapest one that reaches a new office.",
        W(g, { nodes: { A: { tag: { text: "start", tone: "plain" } } }, edges: tree, flows: [f(["A", "D"], "event", 0.6), f(["A", "B", "E", "C"], "event", 0.6)],
          panel: p("Prim from A", "list", "heap: edges leaving the tree", "take A–D (2), then A–B (4)", "then B–E (1), then E–C (3)", "~ same total: 10") }),
        [["Time (with a heap)", "O(E log V)"]],
        { see: "Starting at A, the tree grabs A–D, then A–B, then B–E and E–C. The order differs from Kruskal's, but the final tree and its cost of 10 are the same." }],
      ["insight", "Why greedy works", "Split the offices into any two sides. The cheapest cable crossing between them is always safe to take — both algorithms only take such edges.",
        W(g, { nodes: { A: { tag: { text: "side 1", tone: "warn" } }, D: { tag: { text: "side 1", tone: "warn" } } },
          edges: [W8("A", "B", 4), W8("A", "D", 2, "off"), W8("B", "D", 5, "async"), W8("B", "E", 1, "off"), W8("B", "C", 7, "off"), W8("C", "E", 3, "off"), W8("D", "E", 6, "async")],
          flows: [f(["A", "B"], "event", 0.6)] }),
        { see: "A and D (tagged side 1) form one side, the rest the other. Three cables cross: A–B (4), B–D (5) and D–E (6). The cheapest, A–B, belongs in a minimum tree — the \"cut property\".",
          tip: "If all edge costs are different, the MST is unique. With ties, several trees can share the same minimum cost." }],
      ["tradeoff", "Kruskal or Prim?", "Kruskal suits sparse graphs given as an edge list. Prim with a heap suits dense graphs stored as adjacency lists. Both give the minimum.",
        W(g, { edges: tree, panel: p("Pick one", "list", "Kruskal: sort edges + DSU", "  O(E log E), edge lists", "Prim: heap from a start", "  O(E log V), adjacency lists") }),
        { see: "The final tree is shown with its four cables. Either algorithm produces it; the choice depends on how the graph is stored and how many edges it has.",
          tip: "The MST is not a shortest-path tree. Here the tree route from D to E costs 2 + 4 + 1 = 7, while the direct cable D–E costs 6." }],
      ["insight", "Where MSTs are used", "Laying cables, pipes or roads; clustering points by cutting the longest tree edges; and as a quick first step for travelling-salesman approximations.", {
        nodes: { m: n(4.5, 3.2, "object", "MST", "", { icon: "network" }), a: n(0, 1, "server", "Network cabling"), b: n(0, 5.4, "users", "Clustering", "cut longest edges"),
          c: n(9, 1, "dns", "Roads and pipes"), d: n(9, 5.4, "object", "Approx. TSP", "within 2× optimal", { icon: "route" }) },
        edges: [e("a", "m"), e("b", "m"), e("m", "c"), e("m", "d")], flows: [f(["a", "m", "c"], "event", 0.6)] },
        { see: "Each box is a real job that hands a weighted graph to an MST algorithm. For k clusters, build the tree and delete its k − 1 most expensive edges.",
          tip: "Interview tell: \"connect all points with minimum total cost\". Use Prim on the full graph, or Kruskal on the sorted pairs." }],
      ["tradeoff", "Best, worst and memory", "Kruskal: O(E log E), mostly the sort. Prim + heap: O(E log V). Worst input: a dense graph with E ≈ V², where array Prim at O(V²) wins.",
        { viz: [{ type: "table", box: VL, cols: ["Time", "Memory", "Suits"], rows: [
        { label: "Kruskal", hi: true, cells: ["O(E log E)", cb("O(V + E)"), "sparse"] },
        { label: "Prim + heap", cells: ["O(E log V)", "O(V + E)", "sparse"] },
        { label: "Prim + array", cells: [cg("O(V²)"), cg("O(V)"), cg("dense")] }] },
        { type: "bars", box: VR, title: "items held, 10,000 points, all pairs", items: [
        { label: "Kruskal: edges", v: 50000000, note: "≈ 50M", tone: "rose" }, { label: "Prim + array", v: 10000, note: "10K", tone: "green" }] }],
        panel: p("10,000 points, all pairs", "network", "edges ≈ 50 million", "Prim + array: V² = 10⁸ steps") },
        { see: "The table compares the three ways to build the tree. On a dense graph, Kruskal must hold and sort every edge, so its memory is red. The bars show it: about 50M edges for 10,000 points, against 10K distances for array Prim.",
          tip: "Array Prim computes distances on the fly: O(V) memory. Kruskal must first store ~V²/2 edges." }],
    ], "Intermediate");
  }

  // ================================================================ NETWORK FLOW
  {
    const fl = (a, b, label, style) => e(a, b, style ? { label, arrow: true, style } : { label, arrow: true });
    const net = {
      nodes: { S: n(0, 3.2, "server", "Source", "S"), A: n(4.5, 1, "lb", "A"), B: n(4.5, 5.4, "lb", "B"), T: n(9, 3.2, "db", "Sink", "T") },
      edges: [fl("S", "A", "10"), fl("S", "B", "10"), fl("A", "B", "10"), fl("A", "T", "10"), fl("B", "T", "10")], flows: [],
    };
    const done = [fl("S", "A", "10/10"), fl("S", "B", "10/10"), fl("A", "B", "0/10"), fl("A", "T", "10/10"), fl("B", "T", "10/10")];
    BP.L("network-flow", "Push as much as possible through a network of capacities — and use it to match people to jobs.", [
      ["context", "How much can get through?", "Each pipe has a capacity. How much can we push from the source S to the sink T in total?",
        W(net, { panel: p("Max flow", "waves", "each pipe: capacity 10", "flow in = flow out at A, B", "~ maximise flow into T") }),
        { see: "Water, data or cars enter at S and leave at T. Every pipe is labelled with its capacity, 10 units, and the middle pipe lets A pass flow down to B.",
          tip: "It models bandwidth between data centres, rail capacity, and assignment problems in disguise." }],
      ["concept", "Push along a path", "Find any path from S to T with spare room and push as much as its tightest pipe allows. That's an augmenting path.",
        W(net, { edges: [fl("S", "A", "10/10"), fl("S", "B", "0/10"), fl("A", "B", "10/10"), fl("A", "T", "0/10"), fl("B", "T", "10/10")], flows: [f(["S", "A", "B", "T"], "req", 0.8)] }),
        [["Flow so far", "10"]],
        { see: "The dots take the route S → A → B → T. Each pipe on it now carries 10 of 10, so that path is full." }],
      ["problem", "Stuck at 10", "Now every path is blocked: S→A and B→T are full. But the true maximum is 20 — the first path was a poor choice.",
        W(net, { nodes: { T: { tag: { text: "10, but max is 20", tone: "bad" } } },
          edges: [fl("S", "A", "10/10"), fl("S", "B", "0/10"), fl("A", "B", "10/10"), fl("A", "T", "0/10"), fl("B", "T", "10/10")], flows: [f(["S", "B"], "slow", 0.6)] }),
        { see: "Flow can still reach B from S, but B's only exit, B→T, is full, so the slow dots stop at B. A plain greedy search sees no way forward." }],
      ["fix", "Allow undo: residual graph", "Pushing flow along A→B also creates a reverse \"undo\" edge B→A. The next path S→B→A→T uses it, rerouting the flow. Total: 20.",
        W(net, { nodes: { T: { tag: { text: "20", tone: "good" } } }, edges: done, flows: [f(["S", "B", "A", "T"], "req", 0.8)],
          panel: p("Residual graph", "refresh", "for each flow f on u→v:", "  add v→u with room f", "~ path S→B→A→T uses B→A", "~ cancels the A→B flow") }),
        [["Max flow", "20", "good"]],
        { see: "The dots go S → B, back up the middle pipe from B to A, then A → T. Using B→A undoes the earlier A→B flow, which is why the middle pipe now shows 0/10." }],
      ["concept", "Ford–Fulkerson", "Repeat: find a path in the residual graph and push its bottleneck. Using BFS to find the path (Edmonds–Karp) gives O(V·E²).",
        W(net, { edges: done, flows: [f(["S", "A", "T"], "req", 0.7), f(["S", "B", "T"], "req", 0.7)],
          panel: p("Max flow", "code", "while path in residual graph:", "  push its bottleneck", "  add the reverse edges", "~ BFS path → Edmonds–Karp") }),
        { see: "The final flows: S→A, A→T, S→B and B→T each carry 10 and the middle pipe is idle. No path with spare room remains, so the algorithm stops.",
          tip: "Dinic's algorithm is faster still and popular in contests." }],
      ["concept", "Max flow = min cut", "When no path remains, the nodes still reachable from S form one side of a cut. The pipes crossing it are full, and their total equals the max flow.",
        W(net, { nodes: { S: { state: "warn", tag: { text: "cut = 20", tone: "warn" } } },
          edges: [e("S", "A", "cut"), e("S", "B", "cut"), fl("A", "B", "0/10"), fl("A", "T", "10/10"), fl("B", "T", "10/10")],
          panel: p("Min cut", "filter", "side 1 = reachable from S", "cut = full pipes across", "~ 10 + 10 = 20", "~ equals the max flow") }),
        { see: "Only S is reachable now, so the cut is the two pipes leaving S (crossed out), 10 + 10 = 20. No plan can ever push more than the smallest cut allows.",
          tip: "Min cut answers \"which links, if cut, separate A from B most cheaply?\" — useful for finding network bottlenecks and in image segmentation." }],
      ["concept", "Bipartite matching", "To pair workers with jobs they can do, link a source to every worker and every job to a sink, all with capacity 1. Max flow = largest matching.", {
        nodes: { s: n(0, 3.2, "object", "S", "", { icon: "play" }), w1: n(3.5, 1, "user", "Ana"), w2: n(3.5, 5.4, "user", "Ben"), j1: n(7, 1, "tool", "Job 1"), j2: n(7, 5.4, "tool", "Job 2"), t: n(10.5, 3.2, "object", "T", "", { icon: "target" }) },
        edges: [e("s", "w1"), e("s", "w2"), e("w1", "j1", "off"), e("w1", "j2"), e("w2", "j1"), e("j1", "t"), e("j2", "t")],
        flows: [f(["s", "w1", "j2", "t"], "req", 0.6), f(["s", "w2", "j1", "t"], "req", 0.6)],
        panel: p("Matching as flow", "users", "S → each worker: cap 1", "each job → T: cap 1", "can-do edges: cap 1", "~ max flow = max matching") },
        { see: "Ana can do both jobs, Ben only Job 1. Greedy might give Ana Job 1 and leave Ben idle; max flow finds Ana → Job 2 and Ben → Job 1 (dots), so both work.",
          tip: "Hopcroft–Karp is faster for pure matching. In interviews, spotting the flow model matters most." }],
      ["tradeoff", "Best, worst and memory", "Ford–Fulkerson is O(E · F). Worst input: huge capacities and a 1-unit middle pipe, so each path adds just 1. Edmonds–Karp caps it at O(V·E²).",
        { viz: [{ type: "table", box: VL, cols: ["Time", "Memory"], rows: [
        { label: "Ford–Fulkerson", hi: true, cells: [cb("O(E · F)"), "O(V + E)"] },
        { label: "Edmonds–Karp", cells: ["O(V·E²)", "O(V + E)"] },
        { label: "Dinic", cells: ["O(V²·E)", "O(V + E)"] },
        { label: "Hopcroft–Karp", cells: [cg("O(E·√V)"), "O(V + E)"] }] },
        { type: "bars", box: VR, title: "paths found, capacities 1M, flow 2M", items: [
        { label: "zig-zag DFS", v: 2000000, note: "2M", tone: "rose" }, { label: "BFS paths", v: 2, note: "2", tone: "green" }] }] },
        { see: "The table lists max-flow methods; Hopcroft–Karp is the matching special case. Plain Ford–Fulkerson is red because its work grows with the flow value F. The bars show the bad input: DFS can zig-zag through a 1-unit pipe 2M times, while BFS finds the flow in 2 paths.",
          tip: "The residual graph stores each pipe twice. A capacity matrix is simpler but O(V²): fine for 500 nodes, not 1M." }],
    ], "Advanced");
  }

  // ================================================================ STRING MATCHING
  {
    const pat = {
      nodes: { p0: v(0, 3.2, "A", "[0]"), p1: v(2.8, 3.2, "B", "[1]"), p2: v(5.6, 3.2, "A", "[2]"), p3: v(8.4, 3.2, "B", "[3]"), p4: v(11.2, 3.2, "C", "[4]") },
      edges: [e("p0", "p1"), e("p1", "p2"), e("p2", "p3"), e("p3", "p4")], flows: [],
    };
    const lps = { p0: { tag: { text: "lps 0", tone: "plain" } }, p1: { tag: { text: "lps 0", tone: "plain" } }, p2: { tag: { text: "lps 1", tone: "plain" } }, p3: { tag: { text: "lps 2", tone: "good" } }, p4: { tag: { text: "lps 0", tone: "plain" } } };
    BP.L("string-algos", "Find a pattern inside text without re-reading characters: KMP, rolling hashes and friends.", [
      ["problem", "Find a pattern in text", "The simple way: line the pattern up at every position and compare character by character. Fine for short strings, painful for big ones.", {
        nodes: { t: n(0, 3.2, "doc", "Text", "n = 1M chars"), c: n(4.5, 3.2, "class", "Compare", "every shift"), pt: n(9, 3.2, "doc", "Pattern", "m = 1,000 chars") },
        edges: [e("t", "c"), e("pt", "c")], flows: [f(["t", "c"], "slow", 1), f(["pt", "c"], "slow", 1)],
        panel: p("Naive search", "search", "for each shift s in text:", "  compare up to m chars", "! worst: n × m steps", "! 1M × 1,000 = 10⁹") },
        { see: "Text and pattern both feed the comparer, which tries every shift. With many near-matches (like AAAB inside AAAAAAAA), each shift does almost m comparisons.",
          tip: "Built-in find is fine day to day; these matter for huge inputs or many patterns." }],
      ["problem", "Naive forgets what it saw", "Searching ABABC in ABABABC: four characters match, then C fails. Naive search slides one place and re-reads characters it already knows.",
        W(pat, { nodes: { p0: { state: "ok" }, p1: { state: "ok" }, p2: { state: "ok" }, p3: { state: "ok" }, p4: { state: "down", tag: { text: "mismatch", tone: "bad" } } },
          flows: [f(["p0", "p1", "p2", "p3", "p4"], "slow", 0.6)],
          panel: p("Text ABABABC", "eye", "T: A B A B A B C", "P: A B A B C", "           ^ fail", "P:   A B A B C  (shift 1)") }),
        { see: "The pattern's letters A B A B C sit in a row; the first four match and the last, C, fails. The panel shows naive search restarting one step right and re-checking letters it has already seen." }],
      ["concept", "KMP's prefix table", "For each position, KMP precomputes how long a prefix of the pattern also ends there. That number says how much of a match survives a failure.",
        W(pat, { nodes: lps, panel: p("lps[i]", "list", "longest prefix that is", "also a suffix of P[0..i]", "ABAB: \"AB\" → lps = 2", "~ built once in O(m)") }),
        { see: "The tags above the letters are the table: 0 0 1 2 0. At the second B, \"AB\" is both the start of the pattern and the end of \"ABAB\", so its value is 2.",
          tip: "Also called the failure function or prefix function. Building it is a mini-KMP of the pattern against itself." }],
      ["concept", "Never step back in the text", "On a mismatch after j matches, KMP jumps to j = lps[j−1] and carries on. The text pointer only moves forward, so the total is O(n + m).",
        W(pat, { nodes: { ...lps, p0: { state: "ok", tag: { text: "kept", tone: "good" } }, p1: { state: "ok", tag: { text: "kept", tone: "good" } }, p2: { tag: { text: "resume here", tone: "plain" } } },
          flows: [f(["p2", "p3", "p4"], "req", 0.6)],
          panel: p("After the mismatch", "eye", "T: A B A B A B C", "P:     A B A B C", "~ kept \"AB\", no re-check", "~ match at index 2") }),
        [["KMP", "O(n + m)", "good"]],
        { see: "After failing at C with 4 matched, KMP reads lps[3] = 2: the first two letters (tagged kept) are known to match already. It resumes at the third letter and finds the pattern at index 2." }],
      ["concept", "Rabin–Karp: rolling hash", "Turn each window of m characters into a number. Sliding by one drops the left character and adds the right one in O(1).", {
        nodes: { d0: v(0, 3.2, "3", "", { state: "idle" }), d1: v(2.8, 3.2, "1", "", { state: "ok", tag: { text: "window = 141", tone: "good" } }), d2: v(5.6, 3.2, "4", "", { state: "ok" }), d3: v(8.4, 3.2, "1", "", { state: "ok" }), d4: v(11.2, 3.2, "5") },
        edges: [e("d0", "d1"), e("d1", "d2"), e("d2", "d3"), e("d3", "d4")], flows: [f(["d0", "d1", "d2", "d3"], "event", 0.6)],
        panel: p("Rolling hash", "hash", "314 → drop 3, add 1", "(314 − 3×100)×10 + 1 = 141", "~ O(1) per slide", "hash equal? check the chars") },
        { see: "Treat digits as characters in base 10: window 3 1 4 is 314. Sliding right drops the 3 and adds the next 1, giving 141 (the tagged window) without re-reading the middle.",
          tip: "Real hashes work mod a large prime. Always confirm a hash match by comparing characters." }],
      ["concept", "More tools", "The Z-algorithm finds, for each position, how far the text matches the pattern's start. Aho–Corasick looks for thousands of patterns in one pass.", {
        nodes: { z: n(0, 1.2, "class", "Z-algorithm", "match lengths"), ac: n(4.5, 1.2, "class", "Aho–Corasick", "many patterns"), bm: n(9, 1.2, "class", "Boyer–Moore", "skips ahead"), sa: n(4.5, 4.8, "index", "Suffix array", "many queries") },
        edges: [e("z", "ac", "off"), e("ac", "bm", "off"), e("ac", "sa", "off")], flows: [],
        panel: p("Which one", "list", "one pattern → KMP or Z", "many patterns → Aho–Corasick", "fuzzy, many docs → hashing", "many queries → suffix array") },
        { see: "Each box is a tool for a different job. Z on P + \"$\" + T finds every match in O(n + m); Boyer–Moore skips ahead using the last letter; a suffix array indexes a text once for many searches." }],
      ["insight", "Where matching runs", "Editors and grep find words; plagiarism checkers compare hashed chunks; genome tools match DNA reads; antivirus scans for thousands of signatures at once.", {
        nodes: { s: n(4.5, 3.2, "search", "Matching"), a: n(0, 1, "app", "Find in editor"), b: n(0, 5.4, "doc", "Plagiarism check"), c: n(9, 1, "data", "DNA reads", "A C G T"), d: n(9, 5.4, "sandbox", "Virus scan") },
        edges: [e("a", "s"), e("b", "s"), e("s", "c"), e("s", "d")], flows: [f(["a", "s", "c"], "event", 0.6), f(["b", "s", "d"], "event", 0.6)] },
        { see: "All four send text through a matcher. Plagiarism tools hash every 5-word chunk (Rabin–Karp style) and compare the sets; virus scanners run Aho–Corasick over all signatures.",
          tip: "Interview tells: \"repeated substring\", \"shortest palindrome\" and \"find all occurrences\" often want the KMP table or a rolling hash." }],
      ["tradeoff", "Best, worst and memory", "Naive: best O(n), worst O(n·m) on text like AAAA…A with pattern AAAB. KMP: O(n + m) always. Rabin–Karp: O(n + m) average, O(n·m) with many collisions.",
        { viz: [{ type: "table", box: VL, cols: ["Best", "Average", "Worst", "Memory"], rows: [
        { label: "Naive", hi: true, cells: [cg("O(n)"), "O(n)", cb("O(n·m)"), cg("O(1)")] },
        { label: "KMP", cells: ["O(n + m)", "O(n + m)", cg("O(n + m)"), "O(m)"] },
        { label: "Rabin–Karp", cells: ["O(n + m)", "O(n + m)", cw("O(n·m)"), cg("O(1)")] },
        { label: "Z-algorithm", cells: ["O(n + m)", "O(n + m)", cg("O(n + m)"), "O(n + m)"] }] },
        { type: "bars", box: VR, title: "letter checks: 1M A's, pattern of 1,000", items: [
        { label: "naive", v: 1e9, note: "≈ 10⁹", tone: "rose" }, { label: "KMP", v: 2e6, note: "≤ 2M", tone: "green" }, { label: "Rabin–Karp", v: 1e6, note: "≈ 1M", tone: "green" }] }] },
        { see: "The table compares the matchers; naive search is red in the worst column. The bars show that worst case: on text of 1M A's and a 1,000-letter pattern that ends in B, naive search re-checks almost 1,000 letters at every shift, about 10⁹ in all.",
          tip: "KMP spends O(m) on its table to never re-read text. A suffix array spends O(n) once, then each search is O(m log n)." }],
    ], "Intermediate");
  }

  // ================================================================ MATH FOR ALGORITHMS
  BP.L("math-algos", "GCD, primes, fast powers, modular arithmetic and counting — the math that shows up in coding problems.", [
    ["concept", "GCD in a few steps", "The greatest common divisor of a and b equals the GCD of b and a mod b. Repeat until the remainder is 0.", {
      nodes: { g0: v(0, 3.2, "48, 18"), g1: v(3, 3.2, "18, 12"), g2: v(6, 3.2, "12, 6"), g3: v(9, 3.2, "6, 0", "", { tag: { text: "gcd = 6", tone: "good" } }) },
      edges: [e("g0", "g1", { arrow: true }), e("g1", "g2", { arrow: true }), e("g2", "g3", { arrow: true })], flows: [f(["g0", "g1", "g2", "g3"], "event", 0.7)],
      panel: p("Euclid", "code", "gcd(a, b):", "  if b == 0: return a", "  return gcd(b, a % b)", "~ O(log min(a, b))") },
      { see: "48 and 18 become 18 and 12 (since 48 mod 18 = 12), then 12 and 6, then 6 and 0. The last non-zero number, 6, is the GCD.",
        tip: "lcm(a, b) = a / gcd(a, b) × b. Divide first, then multiply, so the middle step doesn't overflow." }],
    ["concept", "Sieve of Eratosthenes", "To find all primes up to n, take the next number not yet crossed out — it's prime — and cross out its multiples. Repeat.", {
      nodes: { p2: v(0, 1, "2", "prime", { state: "ok" }), m2: v(4, 1, "4 6 8 10 …", "crossed out", { state: "idle" }), p3: v(0, 3.2, "3", "prime", { state: "ok" }), m3: v(4, 3.2, "9 12 15 …", "crossed out", { state: "idle" }),
        p5: v(0, 5.4, "5", "prime", { state: "ok" }), m5: v(4, 5.4, "25 30 …", "crossed out", { state: "idle" }), out: n(9, 3.2, "data", "Primes ≤ 30", "2 3 5 7 11 13 …") },
      edges: [e("p2", "m2"), e("p3", "m3"), e("p5", "m5"), e("m3", "out")], flows: [f(["p2", "m2"], "write", 0.6), f(["p3", "m3", "out"], "write", 0.6), f(["p5", "m5"], "write", 0.6)],
      panel: p("Sieve up to n", "code", "for p in 2..√n:", "  if p not crossed:", "    cross p², p²+p, …", "~ O(n log log n)") },
      { see: "2 is prime, so 4, 6, 8… are crossed out (faded). The next survivor, 3, crosses 9, 12, 15…, then 5 crosses from 25. Whatever is never crossed is prime.",
        tip: "Start crossing at p²: smaller multiples are already crossed." }],
    ["concept", "Fast power by squaring", "For 3¹³, don't multiply 13 times. Square repeatedly (3, 9, 81, 6561) and multiply in the squares that match the 1-bits of 13.", {
      nodes: { b1: v(0, 3.2, "3¹ = 3", "bit 1", { state: "ok" }), b2: v(2.8, 3.2, "3² = 9", "bit 0", { state: "idle" }), b4: v(5.6, 3.2, "3⁴ = 81", "bit 1", { state: "ok" }),
        b8: v(8.4, 3.2, "3⁸ = 6561", "bit 1", { state: "ok" }), r: v(11.2, 3.2, "1,594,323", "= 3¹³", { tag: { text: "4 squarings", tone: "good" } }) },
      edges: [e("b1", "b2"), e("b2", "b4"), e("b4", "b8"), e("b8", "r")], flows: [f(["b1", "b2", "b4", "b8", "r"], "event", 0.6)],
      panel: p("pow(b, e)", "code", "r = 1", "while e > 0:", "  if e & 1: r = r × b", "  b = b × b; e = e >> 1", "~ 13 = 1101₂ → 3⁸·3⁴·3¹") },
      { see: "13 in binary is 1101, so 3¹³ = 3⁸ × 3⁴ × 3¹. We multiply in the squares whose bit is 1; 3² is faded because its bit is 0.",
        tip: "On matrices, the same trick gives Fibonacci in O(log n)." }],
    ["concept", "Modular arithmetic", "Huge answers are often asked mod 10⁹ + 7. Take the mod after every add and multiply so numbers stay small.", {
      nodes: { a: v(0, 3.2, "a × b", "could be huge"), m: n(4.5, 3.2, "class", "mod (10⁹ + 7)", "after every step"), o: v(9, 3.2, "small result", "fits in 64 bits", { tag: { text: "no overflow", tone: "good" } }) },
      edges: [e("a", "m"), e("m", "o")], flows: [f(["a", "m", "o"], "event", 0.8)],
      panel: p("Mod rules", "list", "(a + b) % m: reduce first", "(a × b) % m: reduce first", "! (a − b) % m: add m if < 0", "~ inv(b) = b^(m−2) mod m") },
      { see: "The product a × b passes through the mod step before it's stored, so every value stays below m and fits in a 64-bit integer. The panel lists the safe rules.",
        tip: "You can't divide under a mod: multiply by the inverse, from fast power when m is prime." }],
    ["problem", "Overflow bites", "A 32-bit int tops out near 2.1 billion. 50,000 × 50,000 = 2.5 billion silently wraps to a negative number in Java, C++ and Go.", {
      nodes: { x: v(0, 3.2, "50,000 × 50,000"), i: n(4.5, 3.2, "class", "int32", "max ≈ 2.1 billion", { state: "hot" }), r: v(9, 3.2, "−1,794,967,296", "", { state: "down", tag: { text: "wrapped!", tone: "bad" } }) },
      edges: [e("x", "i"), e("i", "r")], flows: [f(["x", "i", "r"], "fail", 1)] },
      [["int32 max", "2,147,483,647"], ["int64 max", "≈ 9.2 × 10¹⁸"]],
      { see: "The product flows into a 32-bit int (red hot) and comes out as −1,794,967,296 with no error. Nothing crashes; the answer is just wrong.",
        tip: "Use 64-bit for products and mid = lo + (hi − lo) / 2. Python ints never overflow." }],
    ["concept", "Counting with nCr", "C(n, r) counts the ways to choose r items from n. Build it with Pascal's triangle, where each number is the sum of the two above it.", {
      nodes: { r2: v(4, 0.8, "1 2 1", "n = 2"), r3: v(4, 3, "1 3 3 1", "n = 3"), r4: v(4, 5.2, "1 4 6 4 1", "n = 4", { tag: { text: "C(4, 2) = 6", tone: "good" } }),
        gp: n(9, 5.2, "object", "Grid paths", "2 right + 2 down", { icon: "grid" }) },
      edges: [e("r2", "r3"), e("r3", "r4"), e("r4", "gp")], flows: [f(["r2", "r3", "r4", "gp"], "event", 0.6)],
      panel: p("nCr", "list", "C(n, r) = n! / (r!·(n−r)!)", "C(5, 2) = 10 pairs from 5", "Pascal: sum of the two above", "~ big n: factorials mod p") },
      { see: "Each row comes from the one above: 1 3 3 1 gives 1 4 6 4 1. The middle 6 is C(4, 2), which also counts the paths across a 2×2 grid using 2 rights and 2 downs.",
        tip: "For big n under a prime mod, precompute factorials and inverse factorials once; then each C(n, r) is O(1)." }],
    ["insight", "Spot the math", "Ratios or \"evenly divides\": GCD. Many prime checks: a sieve. Huge exponents: fast power. \"How many ways\": combinatorics, usually mod 10⁹ + 7.", {
      nodes: { h: n(4.5, 3.2, "class", "Math toolkit"), a: n(0, 1, "object", "GCD", "fractions, ratios", { icon: "hash" }), b: n(0, 5.4, "object", "Sieve", "many prime checks", { icon: "filter" }),
        c: n(9, 1, "object", "Fast power", "huge exponents", { icon: "zap" }), d: n(9, 5.4, "object", "nCr", "count the ways", { icon: "grid" }) },
      edges: [e("a", "h"), e("b", "h"), e("h", "c"), e("h", "d")], flows: [] },
      { see: "Each corner box is one tool from this lesson, with the kind of question that calls for it. Spotting the right tool is most of the work.",
        tip: "\"Return the answer modulo 10⁹ + 7\" means the true answer is huge — think DP or combinatorics, and apply the mod at every step." }],
    ["tradeoff", "Best, worst and memory", "GCD: best O(1) if one number divides the other, worst on neighbouring Fibonacci numbers, still O(log min(a, b)). Sieve: O(n log log n). Fast power: O(log e).",
      { viz: [{ type: "table", box: VL, cols: ["Time", "Memory"], rows: [
      { label: "gcd(a, b)", hi: true, cells: ["O(log min(a,b))", cg("O(1)")] },
      { label: "Is n prime?", cells: [cw("O(√n)"), cg("O(1)")] },
      { label: "Sieve to n", cells: ["O(n log log n)", cw("O(n)")] },
      { label: "pow(b, e)", cells: [cg("O(log e)"), cg("O(1)")] },
      { label: "nCr, tables", cells: [cg("O(1) each"), "O(n) tables"] }] },
      { type: "bars", box: VR, title: "Euclid's mod steps", items: [
      { label: "gcd(90, 45)", v: 1, tone: "green" }, { label: "gcd(96, 60)", v: 4, tone: "amber" }, { label: "gcd(89, 55)", v: 9, tone: "rose" }] }] },
      { see: "The table lists each tool's cost. The bars show GCD's best and worst inputs below 100: 90 and 45 finish in one step, while neighbouring Fibonacci numbers 89 and 55 need 9, the most for their size.",
        tip: "A sieve spends memory for O(1) prime checks: 10⁸ numbers is 12.5 MB as bits. Trial division uses none but costs O(√n)." }],
  ], "Intermediate");

  // ================================================================ RANDOMIZED ALGORITHMS
  BP.L("randomized", "Use coin flips to dodge worst cases, sample streams and shuffle fairly.", [
    ["concept", "Let a coin decide", "A randomized algorithm flips coins as it runs. No input can reliably trigger its worst case, so the expected cost is good for every input.", {
      nodes: { i: n(0, 3.2, "data", "Any input", "even nasty ones"), r: n(4.5, 3.2, "class", "Random choice", "pivot, sample", { icon: "refresh" }), o: n(9, 3.2, "monitor", "Fast on average", "", { tag: { text: "expected time", tone: "good" } }) },
      edges: [e("i", "r"), e("r", "o")], flows: [f(["i", "r", "o"], "event", 0.8)] },
      { see: "The input passes through a random choice before the real work. Because the choice is made at run time, neither an attacker nor unlucky data can line up a bad case in advance.",
        tip: "\"Expected time\" averages over the algorithm's own coin flips, not over inputs. That's a stronger promise than \"fast on typical data\"." }],
    ["problem", "Bad pivots", "Quick sort that always picks the first item as pivot is O(n²) on already-sorted input: each split peels off just one item.", {
      nodes: { q0: v(0, 0.8, "1 … 8", "pivot = 1"), q1: v(2.8, 2.6, "2 … 8", "pivot = 2"), q2: v(5.6, 4.4, "3 … 8", "pivot = 3"), q3: v(8.4, 6.2, "…", "", { tag: { text: "n levels: O(n²)", tone: "bad" } }) },
      edges: [e("q0", "q1"), e("q1", "q2"), e("q2", "q3")], flows: [f(["q0", "q1", "q2", "q3"], "slow", 0.6)] },
      [["Sorted 1M items", "~5 × 10¹¹ compares", "bad"]],
      { see: "Sorting 1…8 with the first item as pivot: 1 has nothing smaller, so one side is empty and the other keeps 7 items. Each level shrinks by just one, giving n levels." }],
    ["fix", "Pick the pivot at random", "Choose the pivot uniformly at random. Splits are usually fairly even, so the expected time is O(n log n) whatever the input order.", {
      nodes: { r: v(4.5, 0.8, "1 … 8", "pivot = 5"), L: v(1.5, 3.2, "1 … 4", "pivot = 3"), R: v(7.5, 3.2, "6 … 8", "pivot = 7"),
        a: v(0, 5.6, "1 2"), b: v(3, 5.6, "4"), c: v(6, 5.6, "6"), d: v(9, 5.6, "8") },
      edges: [e("r", "L"), e("r", "R"), e("L", "a"), e("L", "b"), e("R", "c"), e("R", "d")], flows: [f(["r", "L", "a"], "event", 0.6), f(["r", "R", "d"], "event", 0.6)] },
      [["Expected", "O(n log n)", "good"]],
      { see: "With pivot 5, the 8 items split into 1…4 and 6…8, and each side splits again. The tree is about log n deep, like merge sort's.",
        tip: "A random pivot lands in the middle half with probability 1/2. That alone keeps the expected depth around 2 log n." }],
    ["concept", "Quickselect: k-th smallest", "To find the k-th smallest, partition around a random pivot and recurse only into the side that holds position k. Expected O(n).", {
      nodes: { r: v(4.5, 0.8, "7 2 9 4 1", "k = 2, pivot 4"), L: v(1.5, 3.2, "2 1", "smaller: keep"), R: v(7.5, 3.2, "7 9", "bigger: skip", { state: "idle" }), a: v(1.5, 5.6, "2", "2nd smallest", { tag: { text: "answer", tone: "good" } }) },
      edges: [e("r", "L"), e("r", "R", "off"), e("L", "a")], flows: [f(["r", "L", "a"], "req", 0.7)],
      panel: p("Expected work", "chart", "n + n/2 + n/4 + … ≈ 2n", "~ O(n), vs O(n log n) to sort") },
      { see: "Pivot 4 puts 2 and 1 on its left. The 2nd smallest must be one of those two, so the right side 7 9 is faded and never touched. Partitioning 2 1 gives the answer: 2.",
        tip: "C++'s nth_element uses this idea. For \"k-th largest\" or \"median\" questions, quickselect beats sorting when you need a single rank." }],
    ["concept", "Reservoir sampling", "To pick a random item from a stream of unknown length in O(1) memory, keep the i-th item with probability 1/i.", {
      nodes: { s1: v(0, 1.2, "a", "keep: 1/1"), s2: v(2.8, 1.2, "b", "keep: 1/2"), s3: v(5.6, 1.2, "c", "keep: 1/3", { state: "ok" }), s4: v(8.4, 1.2, "d", "keep: 1/4"), res: n(5.6, 4.8, "store", "Sample", "now holds c") },
      edges: [e("s1", "s2"), e("s2", "s3"), e("s3", "s4"), e("s3", "res")], flows: [f(["s3", "res"], "write", 0.6)],
      panel: p("Pick 1 from a stream", "code", "for i, x in stream (from 1):", "  with prob 1/i: keep = x", "~ every item ends at 1/n", "k items: keep with prob k/i") },
      { see: "Items a, b, c, d arrive one at a time; under each is its chance of replacing the current pick. Here c wins its 1-in-3 chance (dots) and becomes the sample.",
        tip: "Check with 3 items: a survives b (1/2) and c (2/3), so 1/2 × 2/3 = 1/3." }],
    ["concept", "Fisher–Yates shuffle", "Walk from the back and swap each item with a random one at or before it. All n! orders are equally likely, in O(n).", {
      nodes: { c0: v(0, 3.2, "A", "[0]"), c1: v(2.8, 3.2, "D", "[1]", { tag: { text: "j = 1", tone: "plain" } }), c2: v(5.6, 3.2, "C", "[2]"), c3: v(8.4, 3.2, "B", "[3]", { state: "ok", tag: { text: "i = 3, fixed", tone: "good" } }) },
      edges: [e("c0", "c1"), e("c1", "c2"), e("c2", "c3")], flows: [f(["c1", "c2", "c3"], "write", 0.6, { back: true })],
      panel: p("Shuffle", "code", "for i from n−1 down to 1:", "  j = random(0..i)", "  swap a[i], a[j]", "! j = random(0..n−1) is biased") },
      { see: "The array started as A B C D. At i = 3 the random pick was j = 1, so D and B swapped; B is now fixed in the last slot. Next, i = 2 picks only among the first three slots.",
        tip: "The tempting version — swap each item with any position — makes n^n equally likely runs, which can't split evenly into n! orders, so some orders come up more often." }],
    ["tradeoff", "Las Vegas or Monte Carlo", "Las Vegas algorithms are always right but their running time varies. Monte Carlo algorithms run in fixed time but can be wrong with a small, tunable chance.", {
      nodes: { lv: n(1.5, 3.2, "class", "Las Vegas", "always correct", { tag: { text: "time varies", tone: "warn" } }), mc: n(7.5, 3.2, "class", "Monte Carlo", "fixed time", { tag: { text: "may be wrong", tone: "warn" } }) },
      edges: [e("lv", "mc", "off")], flows: [],
      panel: p("Examples", "list", "Las Vegas: random quicksort,", "  quickselect", "Monte Carlo: Miller–Rabin,", "  Karger min cut, π estimate") },
      { see: "Random quick sort is Las Vegas: its output is always sorted, only the time varies. Miller–Rabin primality testing is Monte Carlo: run it 20 times and a wrong \"prime\" has odds below one in a trillion.",
        tip: "Seed the random generator in tests so failures can be reproduced. For security, such as tokens or real-money card shuffles, use a cryptographic random source." }],
    ["tradeoff", "Best, worst and memory", "Random-pivot quick sort: best and expected O(n log n). Worst O(n²) needs bad luck, not a bad input. Trap: all-equal keys, if equal items all go to one side.",
      { viz: [{ type: "table", box: VL, cols: ["Best", "Expected", "Worst", "Memory"], rows: [
      { label: "Quick sort", hi: true, cells: ["O(n log n)", cg("O(n log n)"), cb("O(n²)"), "O(log n)"] },
      { label: "Quickselect", cells: ["O(n)", cg("O(n)"), cb("O(n²)"), "O(log n)"] },
      { label: "Median of medians", cells: ["O(n)", "O(n)", cg("O(n)"), "O(log n)"] },
      { label: "Reservoir", cells: ["O(n)", "O(n)", "O(n)", cg("O(k)")] },
      { label: "Fisher–Yates", cells: ["O(n)", "O(n)", "O(n)", cg("O(1)")] }] },
      { type: "plot", box: VR, title: "steps to sort n items", x: [0, 100], y: [0, 12000], xt: [0, 50, 100], yt: [0, 5000, 10000], xlabel: "n",
      fns: [{ f: (n) => n * n, tone: "rose", label: "n²", lx: 72 }, { f: (n) => n * Math.log2(Math.max(n, 1)), tone: "green", label: "n log n", lx: 35 }],
      pts: [{ x: 100, y: 10000, label: "bad luck: n²", tone: "rose", left: true }, { x: 100, y: 664, label: "expected: 664", tone: "green", left: true }] }] },
      { see: "The table lists the randomized tools. Red worst cells need a long streak of bad coin flips, not a bad input. The curves show what that streak would cost at n = 100: 10,000 steps instead of about 664.",
        tip: "Reservoir sampling keeps k items, O(k), instead of the whole stream. Fisher–Yates shuffles with O(1) extra memory." }],
  ], "Intermediate");
})();
