/* Coding Interview Patterns. (two-pointers lives in lessons-algos.js.) */
(() => {
  const { n, e, f, p } = BP.S, W = BP.S.with;
  const v = (c, r, label, sub, x) => n(c, r, "object", label, sub, x);   // a value / cell
  const cg = (t) => ({ t, tone: "good" }), cb = (t) => ({ t, tone: "bad" }), cw = (t) => ({ t, tone: "warn" });   // coloured table cells
  const VL = [0, 0.8, 7.2, 6.4], VR = [7.6, 0.8, 13, 6.4], VF = [0.3, 0.8, 12.7, 6.4];   // visual boxes: left, right, full
  const chain = (ids, o) => ids.slice(1).map((id, i) => e(ids[i], id, o));
  const arrow = { arrow: true };
  // a hub with four classic problems around it
  const where = (center, items) => ({
    nodes: {
      h: n(5.2, 3.2, "class", center),
      a: n(0, 1, "doc", items[0][0], items[0][1]), b: n(0, 5.4, "doc", items[1][0], items[1][1]),
      c: n(10.4, 1, "doc", items[2][0], items[2][1]), d: n(10.4, 5.4, "doc", items[3][0], items[3][1]),
    },
    edges: [e("h", "a"), e("h", "b"), e("h", "c"), e("h", "d")],
    flows: [f(["h", "a"], "event", 0.4), f(["h", "b"], "event", 0.4), f(["h", "c"], "event", 0.4), f(["h", "d"], "event", 0.4)],
  });

  // ================================================================ SLIDING WINDOW
  {
    const sw = {
      nodes: { a: v(0, 3.2, "2", "[0]"), b: v(2.8, 3.2, "1", "[1]"), c: v(5.6, 3.2, "5", "[2]"), d: v(8.4, 3.2, "1", "[3]"), g: v(11.2, 3.2, "3", "[4]") },
      edges: chain(["a", "b", "c", "d", "g"]), flows: [],
    };
    const sv = {
      nodes: { a: v(0, 3.2, "a", "[0]"), b: v(2.8, 3.2, "b", "[1]"), c: v(5.6, 3.2, "c", "[2]"), d: v(8.4, 3.2, "b", "[3]"), g: v(11.2, 3.2, "d", "[4]") },
      edges: chain(["a", "b", "c", "d", "g"]), flows: [],
    };
    const shrunk = W(sv, {
      nodes: { a: { state: "idle" }, b: { state: "idle" }, c: { state: "ok", tag: { text: "l", tone: "plain" } }, d: { state: "ok" }, g: { state: "ok", tag: { text: "r", tone: "plain" } } },
      flows: [f(["c", "d", "g"], "event", 0.7)],
    });
    BP.L("sliding-window", "One pass over a contiguous run: grow the right edge, shrink the left.", [
      ["context", "Spot a window", "The problem asks about a contiguous run (subarray or substring) and a best value: longest, shortest or biggest sum.",
        W(sw, { panel: p("Clues in the wording", "search", "contiguous subarray/substring", "longest, shortest, max, min", "of size k, at most k distinct", "# sums: values are ≥ 0") }),
        { see: "The five boxes are the array [2, 1, 5, 1, 3], with each index underneath. The panel lists the words that hint at a window. Checking every subarray separately costs O(n²); a window does it in one pass.",
          tip: "\"Subsequence\" means items may be skipped. That is usually DP, not a window." }],
      ["concept", "Fixed window, k = 3", "First, add up the first k items once. That is the starting window.",
        W(sw, { nodes: { a: { state: "ok" }, b: { state: "ok" }, c: { state: "ok", tag: { text: "sum 8", tone: "plain" } } }, flows: [f(["a", "b", "c"], "event", 0.7)] }),
        { see: "The green boxes are inside the window: 2 + 1 + 5 = 8. The dots show this one-time pass adding them up. After this, the whole window is never added up again." }],
      ["concept", "Slide: add one, drop one", "To move right, add the new item and subtract the one that fell off the left. Each slide is O(1).",
        W(sw, { nodes: { a: { state: "idle" }, b: { state: "idle" }, c: { state: "ok" }, d: { state: "ok" }, g: { state: "ok", tag: { text: "sum 9 · best", tone: "good" } } },
          flows: [f(["c", "d", "g"], "event", 0.7)], panel: p("Slide", "refresh", "[2 1 5] = 8", "[1 5 1] = 8 − 2 + 1 = 7", "[5 1 3] = 7 − 1 + 3 = 9", "~ best = 9") }),
        [["Time", "O(n)", "good"], ["Brute force", "O(n·k)", "warn"]],
        { see: "The window has slid twice. The grey boxes fell off the left; the green [5, 1, 3] is the current window. Each new sum in the panel comes from the old one with one add and one subtract.",
          tip: "Example: \"max average of any 7 straight days\" of sales is this exact loop." }],
      ["concept", "Variable window", "When the size isn't fixed, grow the right edge every step. Shrink the left edge only when a rule breaks.",
        W(sv, { nodes: { a: { state: "ok", tag: { text: "l", tone: "plain" } }, b: { state: "ok" }, c: { state: "ok", tag: { text: "r", tone: "plain" } } }, flows: [f(["a", "b", "c"], "event", 0.7)],
          panel: p("Longest, no repeats", "eye", "counts {a:1, b:1, c:1}", "no count above 1", "~ window abc, length 3") }),
        { see: "Now the boxes are the string \"abcbd\". The right pointer r has added a, b and c. The counts map in the panel shows every letter once, so the window is valid and 3 is the best length so far." }],
      ["fix", "Shrink until valid", "Adding the second b makes its count 2. Move l forward, removing letters, until b is back to 1.",
        W(shrunk, { panel: p("Shrink", "refresh", "! add b → b:2, repeat", "drop a, drop b → l = 2", "add d → window c b d", "~ best stays 3") }),
        { see: "The two grey letters were dropped from the left. The window is now c, b, d with no repeats. Each letter enters once and leaves once, so the scan is O(n) even with the inner loop.",
          tip: "Shrink with a while loop, not an if. Sometimes several items must leave before the window is valid again." }],
      ["concept", "The template", "Every variable window is the same four moves: expand r, update counts, shrink l while invalid, record the answer.", {
        nodes: { x1: n(0, 1, "class", "Expand r"), x2: n(4, 1, "cache", "Update counts"), x3: n(4, 5.4, "class", "Shrink l", "while invalid", { state: "warn" }), x4: n(0, 5.4, "monitor", "Record best") },
        edges: [e("x1", "x2", arrow), e("x2", "x3", arrow), e("x3", "x4", arrow), e("x4", "x1", "async")],
        flows: [f(["x1", "x2", "x3", "x4", "x1"], "event", 0.8)],
        panel: p("Template", "code", "for r in range(n):", "  add(a[r])", "  while invalid():", "    remove(a[l]); l += 1", "  best = max(best, r-l+1)") },
        [["Time", "O(n)", "good"], ["Space", "O(alphabet)"]],
        { see: "The four boxes are the loop body, and the dots go round once per new item. Only the shrink step changes from problem to problem: it encodes the rule (no repeats, at most k distinct, sum ≤ target).",
          tip: "For \"shortest\" problems, record the answer inside the shrink loop, while the window is still valid." }],
      ["insight", "Where it shows up", "Most string and subarray questions with \"longest\", \"shortest\" or \"of size k\" are one of these four.",
        where("Sliding window", [["No-repeat substring", "variable"], ["Min window cover", "variable, shortest"], ["Max sum of k", "fixed"], ["At most k distinct", "variable + counts"]]),
        { see: "Each card is a classic problem built on a window. \"Max sum of k\" slides a fixed window. The other three grow and shrink with a counts map. \"Find an anagram in a string\" is a fixed window of letter counts." }],
      ["problem", "Common bugs", "Most window bugs are in the shrink step, the counts map or the length formula.",
        W(shrunk, { nodes: { d: { state: "hot" } }, panel: p("Common bugs", "alert", "! if instead of while", "! zero counts left in map", "! length r − l (needs + 1)", "! negatives with sum rules") }),
        { see: "The red box is where the rule broke; that is where these bugs bite. If the rule is \"at most k distinct\", delete letters whose count reaches 0, or the map's size will be wrong.",
          tip: "With negative numbers, a bigger window can have a smaller sum, so \"shrink when too big\" fails. Use prefix sums with a hashmap instead." }],
      ["tradeoff", "Best, worst and memory", "Every case is O(n): each item enters once and leaves once. Best: nothing to shrink. Worst: input like \"aaaa\", about 2n moves. Memory O(1), or O(k) for counts.",
        { viz: [{ type: "table", box: VL, cols: ["Time", "Memory"], rows: [
        { label: "Fixed window sum", cells: [cg("O(n)"), cg("O(1)")] },
        { label: "Variable + counts", hi: true, cells: [cg("O(n)"), "O(k)"] },
        { label: "26-letter array", cells: [cg("O(n)"), cg("O(26)")] },
        { label: "Brute force", cells: [cb("O(n²)"), cg("O(1)")] }] },
        { type: "bars", box: VR, title: "pointer moves, n = 1,000", items: [
        { label: "no shrinking", v: 1000, note: "1,000", tone: "green" }, { label: "\"aaaa\"", v: 2000, note: "2,000", tone: "amber" }, { label: "brute force", v: 500500, note: "500,500", tone: "rose" }] }] },
        { see: "The table lists window patterns; k is the number of distinct items in the window. The bars count moves on 1,000 items: 1,000 when the window never shrinks, about 2,000 at worst, and 500,500 for brute force.",
          tip: "For lowercase letters, a 26-slot array beats a hash map: fixed memory and faster." }],
    ], "Intermediate");
  }

  // ================================================================ PREFIX SUMS
  {
    const ps = {
      nodes: { a: v(0, 3.2, "3", "[0]"), b: v(2.8, 3.2, "1", "[1]"), c: v(5.6, 3.2, "4", "[2]"), d: v(8.4, 3.2, "1", "[3]"), g: v(11.2, 3.2, "5", "[4]") },
      edges: chain(["a", "b", "c", "d", "g"]), flows: [],
    };
    const run = W(ps, { nodes: { a: { tag: { text: "run 3", tone: "plain" } }, b: { tag: { text: "run 4", tone: "plain" } }, c: { tag: { text: "run 8", tone: "plain" } }, d: { tag: { text: "run 9", tone: "plain" } }, g: { tag: { text: "run 14", tone: "plain" } } } });
    const sk = {
      nodes: { x: v(0, 1.2, "1", "[0]"), y: v(3, 1.2, "2", "[1]"), z: v(6, 1.2, "3", "[2]"), m: n(6, 5, "cache", "Seen totals", "{0: 1}") },
      edges: [...chain(["x", "y", "z"]), e("z", "m", "async")], flows: [f(["x", "y", "z"], "event", 0.6)],
    };
    BP.L("prefix-sums", "Store running totals once, then answer any range sum in O(1).", [
      ["context", "Spot it", "Many questions about the sum of a range, or \"count subarrays that add up to k\"? Precompute running totals once.",
        W(ps, { panel: p("Clues in the wording", "search", "sum of a[l..r], many times", "subarray sum equals k", "count / longest with sum", "add x to a range, many times") }),
        { see: "The boxes are the array [3, 1, 4, 1, 5]. The panel lists the phrases that point to prefix sums. Adding up a range each time it is asked costs O(n) per question; we want O(1)." }],
      ["concept", "Running totals", "Walk the array once and store the total so far at every index. That list is the prefix sum array.",
        W(run, { flows: [f(["a", "b", "c", "d", "g"], "event", 0.8)] }), [["Build", "O(n)"], ["Memory", "O(n)"]],
        { see: "The dots carry the running total left to right. Each tag is the sum of everything up to and including that box: 3, then 3 + 1 = 4, then 4 + 4 = 8, and so on up to 14." }],
      ["concept", "Any range in O(1)", "The sum from l to r is the running total at r minus the running total just before l.",
        W(run, { nodes: { b: { state: "ok" }, c: { state: "ok" }, d: { state: "ok" } }, panel: p("Range sum", "hash", "sum(l..r) = run[r] − run[l−1]", "sum(1..3) = 9 − 3", "~ = 1 + 4 + 1 = 6") }),
        [["Per query", "O(1)", "good"], ["Without", "O(n)", "warn"]],
        { see: "The green boxes are the range 1..3. Its sum is the total up to index 3 (run 9) minus the total before index 1 (run 3). Two lookups and a subtraction, however long the range.",
          tip: "Store an extra 0 in front (P[0] = 0). Then sum(l..r) = P[r+1] − P[l], and ranges starting at 0 need no special case." }],
      ["concept", "Subarray sum equals k", "Two running totals differ by k exactly when the items between them add up to k. A hashmap counts the totals seen so far.",
        W(sk, { panel: p("Template", "code", "seen = {0: 1}; run = 0", "for x in a:", "  run += x", "  ans += seen[run − k]", "  seen[run] += 1", ), }),
        [["Time", "O(n)", "good"], ["Brute force", "O(n²)", "warn"]],
        { see: "Three boxes hold a = [1, 2, 3] and the map below remembers how many times each running total has appeared. At each step we ask: \"how many earlier totals equal run − k?\" Each one marks the start of a subarray that sums to k.",
          tip: "This works with negative numbers, unlike a sliding window." }],
      ["concept", "Trace with k = 3", "At each step, look up run − k in the map, then add the current total to the map.",
        W(sk, { nodes: { x: { tag: { text: "run 1", tone: "plain" } }, y: { tag: { text: "run 3 · +1", tone: "good" } }, z: { tag: { text: "run 6 · +1", tone: "good" } }, m: { sub: "{0, 1, 3, 6}", tag: { text: "answer 2", tone: "good" } } },
          panel: p("Trace", "list", "run 1: need −2 → none", "run 3: need 0 → +1  [1,2]", "run 6: need 3 → +1  [3]", "~ answer 2") }),
        { see: "Each tag shows the total after that box. At run 3 we need 0, which is in the map from the start, so [1, 2] counts. At run 6 we need 3, seen one step ago, so [3] counts.",
          tip: "Seed the map with {0: 1} before the loop, or every subarray that starts at index 0 is missed." }],
      ["concept", "2D prefix sums", "For a grid, store the sum of the rectangle from the top-left corner to each cell. Any rectangle then takes four lookups.", {
        nodes: { A: v(0, 1, "A", "above-left", { tag: { text: "+", tone: "good" } }), B: v(4, 1, "B", "above", { tag: { text: "−", tone: "bad" } }), C: v(0, 5.4, "C", "left", { tag: { text: "−", tone: "bad" } }), D: v(4, 5.4, "D", "bottom-right", { state: "ok", tag: { text: "+", tone: "good" } }) },
        edges: [e("A", "B"), e("A", "C"), e("B", "D"), e("C", "D")], flows: [f(["A", "B", "D"], "event", 0.5), f(["A", "C", "D"], "event", 0.5)] },
        [["Rectangle", "D − B − C + A"], ["Per query", "O(1)", "good"]],
        { see: "D is the total from the top-left corner to the rectangle's bottom-right. Subtract B (the strip above) and C (the strip to the left). A was subtracted twice, so add it back once.",
          tip: "Build it the same way: S[r][c] = grid[r][c] + S[r−1][c] + S[r][c−1] − S[r−1][c−1]." }],
      ["concept", "Difference arrays", "Many updates like \"add 5 to a[1..3]\"? Write +5 at index 1 and −5 at index 4, then take one prefix sum at the end.",
        W(ps, { nodes: { a: { label: "0", tag: { text: "→ 0", tone: "plain" } }, b: { label: "+5", state: "warn", tag: { text: "→ 5", tone: "good" } }, c: { label: "0", tag: { text: "→ 5", tone: "good" } }, d: { label: "0", tag: { text: "→ 5", tone: "good" } }, g: { label: "−5", state: "warn", tag: { text: "→ 0", tone: "plain" } } },
          flows: [f(["a", "b", "c", "d", "g"], "event", 0.8)] }),
        [["Per update", "O(1)", "good"], ["Final pass", "O(n)"]],
        { see: "The boxes now hold the difference array: +5 where the range starts and −5 just after it ends. The running total (tags) turns that back into 5, 5, 5 on indexes 1 to 3 and 0 everywhere else." }],
      ["insight", "Where it shows up", "Range sum queries, subarray sum equals k, equal 0s and 1s, and range updates all come down to running totals.",
        where("Prefix sums", [["Range sum query", "1D or 2D"], ["Sum equals k", "totals + hashmap"], ["Equal 0s and 1s", "0 → −1, sum 0"], ["Car pooling", "difference array"]]),
        { see: "Each card is a classic problem. \"Equal 0s and 1s\" turns 0 into −1 and looks for subarrays that sum to 0. \"Product of array except self\" is the same idea with running products from both ends.",
          tip: "Common bugs: forgetting the {0: 1} seed, mixing up run[r] and P[r+1], and integer overflow when totals get large." }],
      ["tradeoff", "Best, worst and memory", "Build O(n), every query O(1). Updates are the weak spot: O(1) for the last item, O(n) for the first. Memory O(n).",
        { viz: [{ type: "table", box: [0, 0.8, 6.6, 6.4], cols: ["Best", "Worst"], rows: [
        { label: "Build", cells: ["O(n)", "O(n)"] },
        { label: "Range sum", cells: [cg("O(1)"), cg("O(1)")] },
        { label: "Update a[i]", hi: true, cells: [cg("O(1): last"), cb("O(n): a[0]")] },
        { label: "Sum equals k", cells: ["O(n)", "O(n)"] }] },
        { type: "grid", box: [7, 0.9, 13, 3.1], title: "a: a[0] goes from 3 to 4", vals: [[4, 1, 4, 1, 5]], colors: [["rose", null, null, null, null]] },
        { type: "grid", box: [7, 3.8, 13, 6.4], title: "running totals: all 5 rewritten", vals: [[4, 5, 9, 10, 15]], colors: [["rose", "rose", "rose", "rose", "rose"]] }] },
        { see: "The table shows the costs; the update cell is red. The grids show why: a[0] changes from 3 to 4, so every running total from there on (3, 4, 8, 9, 14) goes up by one and must be rewritten. Changing the last item would touch only one total.",
          tip: "Overwrite the input with its totals for O(1) extra memory. Values keep changing? A Fenwick tree makes both O(log n)." }],
    ], "Intermediate");
  }

  // ================================================================ INTERVALS
  {
    const iv = {
      nodes: { a: v(0, 3.2, "[8,10]"), b: v(2.8, 3.2, "[1,3]"), c: v(5.6, 3.2, "[9,12]"), d: v(8.4, 3.2, "[2,6]") },
      edges: chain(["a", "b", "c", "d"]), flows: [],
    };
    const sorted = W(iv, { nodes: { a: { label: "[1,3]" }, b: { label: "[2,6]" }, c: { label: "[8,10]" }, d: { label: "[9,12]" } } });
    const merged = {
      nodes: { a: v(0, 1, "[1,3]"), b: v(2.8, 1, "[2,6]"), c: v(5.6, 1, "[8,10]"), d: v(8.4, 1, "[9,12]"), o1: v(1.4, 4.4, "[1,6]", "merged", { state: "ok" }), o2: v(7, 4.4, "[8,12]", "merged", { state: "ok" }) },
      edges: [e("a", "o1"), e("b", "o1"), e("c", "o2"), e("d", "o2")], flows: [f(["a", "o1"], "write", 0.5), f(["b", "o1"], "write", 0.5), f(["c", "o2"], "write", 0.5), f(["d", "o2"], "write", 0.5)],
    };
    const meet = {
      nodes: { m1: v(0, 1, "[0,30]"), m2: v(3.5, 1, "[5,10]"), m3: v(7, 1, "[15,20]"), h: n(3.5, 4.8, "cache", "End-time heap", "{20, 30}", { tag: { text: "2 rooms", tone: "good" } }) },
      edges: [e("m1", "h"), e("m2", "h"), e("m3", "h")], flows: [f(["m1", "h"], "write", 0.5), f(["m2", "h"], "write", 0.5), f(["m3", "h"], "write", 0.5)],
    };
    BP.L("intervals", "Sort by start, then merge, insert, or count overlaps in one sweep.", [
      ["context", "Spot it", "The input is pairs of start and end: meetings, bookings, ranges. The question says overlap, merge, free time or rooms needed.",
        W(iv, { panel: p("Clues in the wording", "search", "overlap / merge / conflict", "how many rooms needed", "free time between", "# nearly always: sort first") }),
        { see: "Each box is one interval [start, end], in the order they arrived. Jumbled like this, any two might overlap, so you would have to compare every pair. Sorting fixes that.",
          tip: "Ask the interviewer whether [1,2] and [2,3] overlap. Touching endpoints change the comparison from < to ≤." }],
      ["concept", "Sort by start", "After sorting by start, an interval can only overlap its neighbours, so one scan is enough.",
        W(sorted, { flows: [f(["a", "b", "c", "d"], "event", 0.6)], panel: p("Overlap test", "check", "sorted by start, so:", "next.start ≤ cur.end", "~ → they overlap") }),
        [["Sort", "O(n log n)"], ["Scan", "O(n)", "good"]],
        { see: "The same four intervals, now sorted by start. The dots walk left to right once. [2,6] starts before [1,3] ends, so they overlap; [8,10] starts after 6, so it doesn't." }],
      ["concept", "Merge", "Keep the last merged interval. If the next one starts before it ends, stretch its end. Otherwise start a new one.",
        W(merged, { panel: p("Template", "code", "sort by start", "for s, e in intervals:", "  if s <= out[-1].end:", "    out[-1].end = max(..)", "  else: out.append([s, e])") }),
        { see: "The top row is the sorted input; the bottom row is the output. [1,3] and [2,6] flow into [1,6]; [8,10] and [9,12] flow into [8,12]. Two intervals remain.",
          tip: "Use max for the new end. [1,10] followed by [2,3] must stay [1,10], not shrink to [1,3]." }],
      ["concept", "Insert an interval", "The list is already sorted and non-overlapping. Copy everything before, merge everything that overlaps, copy the rest.", {
        nodes: { nw: v(4.2, 1, "[4,9]", "new", { state: "warn" }), x: v(0, 4.4, "[1,3]", "", { tag: { text: "before", tone: "plain" } }), y: v(4.2, 4.4, "[6,7]", "", { state: "warn", tag: { text: "overlaps", tone: "warn" } }), z: v(8.4, 4.4, "[10,12]", "", { tag: { text: "after", tone: "plain" } }) },
        edges: [e("x", "y"), e("y", "z"), e("nw", "y")], flows: [f(["nw", "y"], "write", 0.6)],
        panel: p("Three phases", "list", "1. copy all ending < 4", "2. merge overlaps → [4,9]", "3. copy the rest", "~ [1,3] [4,9] [10,12]") },
        [["Time", "O(n)", "good"]],
        { see: "The new interval [4,9] (top) meets the sorted list below. [1,3] ends before 4, so it is copied. [6,7] overlaps and is absorbed. [10,12] starts after 9, so it is copied unchanged." }],
      ["concept", "Meeting rooms with a heap", "Sort meetings by start. Keep a min-heap of end times: one entry per room in use.",
        W(meet, { panel: p("Trace", "list", "[0,30]: heap {30}", "[5,10]: 5 < 30 → new room", "[15,20]: 15 ≥ 10 → reuse", "~ heap {20, 30} → 2 rooms") }),
        [["Time", "O(n log n)"], ["Rooms", "2", "good"]],
        { see: "Three meetings flow into the heap of end times. The heap's top is the room that frees up first: if a meeting starts after that, pop it and reuse the room, otherwise push a new one. The final heap size is the answer.",
          tip: "This is \"meeting rooms II\". Version I (can one person attend everything?) only needs a sort and a neighbour check." }],
      ["concept", "Sweep line", "Turn each interval into two events: +1 at start, −1 at end. Sort the events and keep a running count.", {
        nodes: { a: v(0, 3.2, "+1 @0", "", { tag: { text: "live 1", tone: "plain" } }), b: v(2.8, 3.2, "+1 @5", "", { state: "ok", tag: { text: "live 2 · max", tone: "good" } }), c: v(5.6, 3.2, "−1 @10", "", { tag: { text: "live 1", tone: "plain" } }), d: v(8.4, 3.2, "+1 @15", "", { state: "ok", tag: { text: "live 2", tone: "good" } }), g: v(11.2, 3.2, "−1 @20", "", { tag: { text: "live 1", tone: "plain" } }) },
        edges: chain(["a", "b", "c", "d", "g"]), flows: [f(["a", "b", "c", "d", "g"], "event", 0.8)] },
        [["Time", "O(n log n)"], ["Peak", "2 rooms", "good"]],
        { see: "Each box is an event for the same three meetings, sorted by time (the final −1 at 30 is left off). The dots sweep left to right and the tags show how many meetings are live. The highest tag, 2, is the answer.",
          tip: "When a start and an end share a time, process the end first, so back-to-back meetings don't count as a clash." }],
      ["insight", "Where it shows up", "Calendars, bookings, CPU jobs and genome ranges. All are sorting plus one of merge, heap or sweep.",
        where("Intervals", [["Merge intervals", "sort + merge"], ["Meeting rooms II", "heap or sweep"], ["Remove overlaps", "greedy by end"], ["Employee free time", "merge, then gaps"]]),
        { see: "Each card is a classic problem. \"Remove the fewest intervals so none overlap\" sorts by end instead of start and keeps every interval that fits, which is the greedy idea. \"Minimum arrows to burst balloons\" is the same problem." }],
      ["problem", "Common bugs", "Interval bugs hide in the sort key, the end update and how touching endpoints are treated.",
        W(merged, { nodes: { o1: { state: "hot" } }, panel: p("Common bugs", "alert", "! forgot to sort first", "! end = e instead of max", "! < vs ≤ for touching", "! sweep: start before end") }),
        { see: "The red output box is where these mistakes show up. Without max, [1,10] then [2,3] would wrongly become [1,3]. With the wrong comparison, [1,2] and [2,3] merge when they shouldn't, or the other way round.",
          tip: "Sort with an explicit key, such as sort(key=lambda x: x[0]), so you never sort by the wrong field." }],
      ["tradeoff", "Best, worst and memory", "The sort dominates: O(n log n) average and worst, O(n) if the input is already sorted. Memory O(n); the rooms heap holds n when all meetings overlap.",
        { viz: [{ type: "table", box: VL, cols: ["Time", "Memory"], rows: [
        { label: "Merge", hi: true, cells: ["O(n log n)", "O(n)"] },
        { label: "Insert, sorted", cells: [cg("O(n)"), "O(n)"] },
        { label: "Rooms (heap)", cells: ["O(n log n)", cw("heap ≤ n")] },
        { label: "Sweep line", cells: ["O(n log n)", "2n events"] },
        { label: "Difference array", cells: [cg("O(n + T)"), "O(T)"] }] },
        { type: "bars", box: VR, title: "steps for 1M intervals", items: [
        { label: "sort", v: 20000000, note: "≈ 20M", tone: "rose" }, { label: "scan", v: 1000000, note: "1M", tone: "green" }] }] },
        { see: "The table lists interval tasks; T is the number of time slots. The bars show why the sort dominates: on 1M intervals the sort takes about 20M steps and the merge scan only 1M. Already-sorted input skips the sort, so the best case is O(n).",
          tip: "Small whole-number times? A difference array of 1,441 minutes replaces the sort: O(n + T) time, O(T) memory." }],
    ], "Intermediate");
  }

  // ================================================================ LINKED LISTS
  {
    const ll = {
      nodes: { a: v(0, 3.2, "1"), b: v(2.8, 3.2, "2"), c: v(5.6, 3.2, "3"), d: v(8.4, 3.2, "4"), g: v(11.2, 3.2, "5") },
      edges: chain(["a", "b", "c", "d", "g"], arrow), flows: [],
    };
    BP.L("linked-list-patterns", "Dummy heads, in-place reversal and fast/slow pointers solve most list questions.", [
      ["context", "Spot it", "Linked list questions want O(1) extra memory: reverse it, find the middle, detect a loop, merge, remove the kth from the end.",
        W(ll, { panel: p("Toolbox", "code", "dummy head node", "reverse with 3 pointers", "fast and slow pointers", "two pointers, n apart") }),
        { see: "Five boxes linked by arrows: 1 → 2 → 3 → 4 → 5. You can only move forward, one link at a time, and you can't jump to an index. Four small tricks (panel) cover almost every question." }],
      ["concept", "Dummy head", "Put a fake node before the head. Now removing or inserting at the front is no different from anywhere else.",
        W(ll, { nodes: { dm: v(0, 1, "dummy", "", { state: "idle" }) }, edges: [e("dm", "a", arrow), ...ll.edges], flows: [f(["dm", "a", "b"], "event", 0.6)] }),
        { see: "The grey dummy box sits in front of 1. Every real node now has a node before it, so \"remove the head\" is the same code as \"remove any node\". At the end, return dummy.next." }],
      ["concept", "Reverse in place", "Walk the list with three pointers: prev, cur and next. Point cur back at prev, then step all three forward.",
        W(ll, { nodes: { b: { tag: { text: "prev", tone: "plain" } }, c: { state: "warn", tag: { text: "cur", tone: "warn" } }, d: { tag: { text: "next", tone: "plain" } } },
          edges: [e("b", "a", arrow), e("c", "d", arrow), e("d", "g", arrow), e("b", "c", "cut")],
          panel: p("Template", "code", "prev, cur = None, head", "while cur:", "  nxt = cur.next", "  cur.next = prev", "  prev, cur = cur, nxt") }),
        [["Time", "O(n)"], ["Memory", "O(1)", "good"]],
        { see: "Halfway through: 2 already points back to 1, and the dashed link from 2 to 3 is cut. Next, 3 will point at 2 and the pointers move one step right. When cur runs off the end, prev is the new head (5).",
          tip: "Save cur.next before you overwrite it, or you lose the rest of the list." }],
      ["concept", "Fast and slow: the middle", "Slow moves one step, fast moves two. When fast reaches the end, slow is in the middle.",
        W(ll, { nodes: { c: { state: "ok", tag: { text: "slow", tone: "good" } }, g: { tag: { text: "fast", tone: "plain" } } }, flows: [f(["a", "b", "c"], "event", 0.4), f(["a", "c", "g"], "req", 0.8)],
          panel: p("Trace", "list", "slow 1 · fast 1", "slow 2 · fast 3", "slow 3 · fast 5 (end)", "~ middle = 3") }),
        { see: "The slow dots move one box per step; the fast dots skip every other box. After two steps fast sits on 5 with no next node, and slow is on 3, the middle.",
          tip: "Loop while fast and fast.next. Checking only fast crashes on even-length lists." }],
      ["concept", "Fast and slow: a cycle", "If the list loops back, fast laps slow and they meet. If fast reaches null, there is no loop.",
        W(ll, { nodes: { c: { tag: { text: "loop start", tone: "warn" } }, d: { state: "warn", tag: { text: "they meet", tone: "warn" } } }, edges: [...ll.edges, e("g", "c", { arrow: true, style: "async" })], flows: [f(["c", "d", "g", "c"], "event", 0.8)] }),
        [["Time", "O(n)"], ["Memory", "O(1)", "good"]],
        { see: "The dashed arrow sends 5 back to 3, making a loop through 3, 4 and 5. Inside the loop fast gains one step per move, so it must catch slow. Here they meet at 4.",
          tip: "To find where the loop starts, move one pointer back to the head and step both one at a time. They meet at the loop's start (3 here)." }],
      ["concept", "Merge two sorted lists", "Keep a tail pointer from a dummy. Each step, attach the smaller of the two heads and move that list forward.", {
        nodes: { a1: v(0, 1, "1"), a2: v(3.5, 1, "4"), a3: v(7, 1, "6"), b1: v(0, 5.4, "2"), b2: v(3.5, 5.4, "3"), b3: v(7, 5.4, "7") },
        edges: [...chain(["a1", "a2", "a3"], arrow), ...chain(["b1", "b2", "b3"], arrow), e("a1", "b1", { label: "1 → 2", arrow: true }), e("b2", "a2", { label: "3 → 4", arrow: true })],
        flows: [f(["a1", "b1", "b2", "a2", "a3", "b3"], "write", 0.8)],
        panel: p("Template", "code", "tail = dummy", "while a and b:", "  tail.next = smaller head", "  advance that list, tail", "tail.next = a or b") },
        [["Time", "O(n + m)"], ["Memory", "O(1)", "good"]],
        { see: "Two sorted lists: 1, 4, 6 on top and 2, 3, 7 below. The dots follow the merged order 1, 2, 3, 4, 6, 7, zig-zagging to whichever head is smaller. When one list runs out, attach the rest of the other in one step." }],
      ["concept", "Remove nth from the end", "To remove the 2nd from the end, move fast 2 steps ahead, then move both until fast is on the last node.",
        W(ll, { nodes: { c: { tag: { text: "slow", tone: "plain" } }, d: { state: "down", tag: { text: "remove", tone: "bad" } }, g: { tag: { text: "fast", tone: "plain" } } },
          edges: [e("a", "b", arrow), e("b", "c", arrow), e("c", "d", "cut"), e("d", "g", "cut"), e("c", "g", { arrow: true, style: "async" })], flows: [f(["a", "b", "c", "g"], "event", 0.6)] }),
        [["Passes", "1", "good"], ["Memory", "O(1)", "good"]],
        { see: "Fast started 2 nodes ahead, so when it lands on 5, slow is on 3, just before the target. Setting 3.next to 5 skips over 4. The cut links show 4 dropping out of the list.",
          tip: "Start both pointers at a dummy node, so removing the real head (n = length) needs no special case." }],
      ["insight", "Where it shows up", "Reverse a list, reorder a list, palindrome list, add two numbers and LRU cache all reuse these four moves.",
        where("List patterns", [["Reverse list", "3 pointers"], ["Palindrome list", "middle + reverse"], ["Linked list cycle", "fast and slow"], ["Merge k lists", "heap of heads"]]),
        { see: "Each card is a classic problem. \"Palindrome list\" combines two moves: find the middle with fast and slow, then reverse the second half and compare it with the first half.",
          tip: "Common bugs: losing next before re-pointing, null checks on fast.next, forgetting to cut the old tail (making a loop), and returning head instead of dummy.next." }],
      ["tradeoff", "Best, worst and memory", "Cycle check: best O(1) on an empty list, worst O(n) for a long tail into a long loop. Reverse, middle and remove-nth are O(n). All use O(1) memory.",
        { viz: [{ type: "table", box: VL, cols: ["Time", "Memory"], rows: [
        { label: "Reverse", cells: ["O(n)", cg("O(1)")] },
        { label: "Middle", cells: ["O(n)", cg("O(1)")] },
        { label: "Cycle check", hi: true, cells: ["O(n)", cg("O(1)")] },
        { label: "Merge two", cells: ["O(n + m)", cg("O(1)")] },
        { label: "Merge k lists", cells: ["O(N log k)", "O(k) heap"] },
        { label: "Recursive reverse", cells: ["O(n)", cb("O(n) stack")] }] },
        { type: "bars", box: VR, title: "extra memory, 1M nodes", items: [
        { label: "two pointers", v: 0.000016, note: "16 B", tone: "green" }, { label: "seen set", v: 50, note: "≈ 50 MB", tone: "amber" }, { label: "recursion", v: 100, note: "≈ 100 MB", tone: "rose" }] }] },
        { see: "Almost every pattern walks the list once and keeps a pointer or two, so memory is green. The bars compare cycle checks on 1M nodes: two pointers use 16 bytes, a set of seen nodes about 50 MB, and recursion about 100 MB of stack.",
          tip: "A hash set of seen nodes also finds cycles, but costs O(n) memory. Two pointers do it in O(1)." }],
    ], "Intermediate");
  }

  // ================================================================ TREES
  {
    const tr = {
      nodes: { r: v(4.2, 0.8, "5", "root"), a: v(1.6, 3, "3"), b: v(6.8, 3, "8"), c: v(0, 5.4, "1"), d: v(3.2, 5.4, "4"), g: v(8.4, 5.4, "9") },
      edges: [e("r", "a"), e("r", "b"), e("a", "c"), e("a", "d"), e("b", "g")], flows: [],
    };
    BP.L("tree-patterns", "Recursion that returns a value, level-order BFS, and passing bounds down.", [
      ["context", "Spot it", "For any tree question, ask: what does each node need from its children, or what must it pass down to them?",
        W(tr, { panel: p("Two directions", "layers", "up: child returns a value", "  height, sums, found?", "down: pass info to child", "  depth, bounds, path so far") }),
        { see: "A binary tree with root 5, children 3 and 8, and leaves 1, 4 and 9. Almost every tree problem either collects answers upward from the leaves or carries information downward from the root.",
          tip: "Say the plan out loud in interviews: \"each call returns the height of its subtree\". It makes the recursion obvious." }],
      ["concept", "DFS that returns a value", "Each call asks both children for their answer, then combines them. Height = 1 + the taller child.",
        W(tr, { nodes: { r: { tag: { text: "h 3", tone: "good" } }, a: { tag: { text: "h 2", tone: "plain" } }, b: { tag: { text: "h 2", tone: "plain" } }, c: { tag: { text: "h 1", tone: "plain" } }, d: { tag: { text: "h 1", tone: "plain" } }, g: { tag: { text: "h 1", tone: "plain" } } },
          flows: [f(["c", "a", "r"], "event", 0.6), f(["g", "b", "r"], "event", 0.6)],
          panel: p("Template", "code", "def h(node):", "  if not node: return 0", "  L = h(node.left)", "  R = h(node.right)", "  return 1 + max(L, R)") }),
        [["Time", "O(n)"], ["Stack", "O(height)"]],
        { see: "The dots carry answers up from the leaves. Leaves return 1, nodes 3 and 8 return 2, and the root returns 3. Diameter, balanced-tree checks and max path sum all use this shape with a different combine step." }],
      ["concept", "BFS level order", "Use a queue. Each round, note its size, pop that many nodes and push their children. That's one level.",
        W(tr, { nodes: { r: { tag: { text: "level 0", tone: "plain" } }, a: { tag: { text: "level 1", tone: "plain" } }, b: { tag: { text: "level 1", tone: "plain" } }, c: { tag: { text: "level 2", tone: "plain" } }, d: { tag: { text: "level 2", tone: "plain" } }, g: { tag: { text: "level 2", tone: "plain" } } },
          flows: [f(["r", "a"], "event", 0.5), f(["r", "b"], "event", 0.5), f(["a", "c"], "event", 0.4), f(["b", "g"], "event", 0.4)],
          panel: p("Queue per round", "list", "[5]", "[3, 8]", "[1, 4, 9]", "~ right view: 5, 8, 9") }),
        { see: "The tags show which level each node is on. The queue (panel) holds exactly one level per round. Right-side view, zig-zag order and minimum depth are small changes to this loop.",
          tip: "Save len(queue) before the inner loop. Children you push during the round must wait for the next one." }],
      ["concept", "Path sum", "Pass the remaining target down. At a leaf, the path works if what's left is exactly 0.",
        W(tr, { nodes: { r: { state: "ok", tag: { text: "need 12", tone: "plain" } }, a: { state: "ok", tag: { text: "need 7", tone: "plain" } }, d: { state: "ok", tag: { text: "need 4 → 0 ✓", tone: "good" } }, c: { state: "idle" } },
          flows: [f(["r", "a", "d"], "req", 0.6)] }),
        { see: "Looking for a root-to-leaf path that adds up to 12. Each node subtracts its value before passing the rest down: 12 − 5 = 7, 7 − 3 = 4, and leaf 4 leaves 0. The green path 5 → 3 → 4 works; leaf 1 leaves 3, so it doesn't." }],
      ["concept", "Lowest common ancestor", "Search both sides. If one target is found on the left and the other on the right, this node is the meeting point.",
        W(tr, { nodes: { r: { state: "ok", tag: { text: "LCA(1, 9)", tone: "good" } }, c: { state: "warn" }, g: { state: "warn" } }, flows: [f(["c", "a", "r"], "event", 0.6), f(["g", "b", "r"], "event", 0.6)],
          panel: p("Template", "code", "if node in (None, p, q):", "  return node", "L, R = lca(left), lca(right)", "if L and R: return node", "return L or R") }),
        { see: "The targets 1 and 9 are highlighted. Node 3 reports \"found 1\" and node 8 reports \"found 9\", so root 5 has a hit on both sides and is the LCA. For 1 and 4, node 3 would be the answer.",
          tip: "In a binary search tree it's simpler: walk down from the root while both targets are on the same side." }],
      ["problem", "Validate a BST", "Checking each node against its children isn't enough. Pass the allowed range (low, high) down instead.",
        W(tr, { nodes: { d: { label: "6", state: "down", tag: { text: "6 > 5 ✗", tone: "bad" } } }, flows: [f(["r", "a", "d"], "fail", 0.6)],
          panel: p("Bounds", "shield", "5: (−∞, ∞)", "3: (−∞, 5)", "! 6: must be in (3, 5)") }),
        { see: "The leaf changed to 6, which is bigger than its parent 3, so a local check passes. But it sits in the root's left subtree, where everything must be less than 5. Passing the range down catches it.",
          tip: "Another way: an in-order walk of a valid BST is strictly increasing." }],
      ["concept", "Serialize and rebuild", "Write a pre-order walk with a marker for every missing child. Reading it back in the same order rebuilds the tree.",
        W(tr, { flows: [f(["r", "a", "c"], "event", 0.6), f(["a", "d"], "event", 0.5), f(["r", "b", "g"], "event", 0.6)],
          panel: p("Pre-order with #", "file", "5 3 1 # # 4 # # 8 # 9 # #", "# read a token:", "#  '#' → empty", "#  else node, left, right") }),
        [["Time", "O(n)"], ["Length", "2n + 1 tokens"]],
        { see: "The dots show the pre-order walk: root, then the whole left side, then the right. Each # records an empty child, so the shape is exact. 8 has no left child, which is why \"8 #\" comes before 9." }],
      ["insight", "Where it shows up", "Max depth, diameter, level order, path sum, LCA, validate BST and serialize cover a big share of tree questions.",
        where("Tree patterns", [["Max depth", "DFS returns up"], ["Right side view", "BFS levels"], ["Max path sum", "return + global"], ["Kth smallest", "in-order walk"]]),
        { see: "Each card is a classic problem and the pattern behind it. \"Max path sum\" returns the best single branch upward while keeping a global best that may use both branches.",
          tip: "Common bugs: forgetting the null base case, mixing up returning a value with updating a global, and stack overflow on a tree that is really a long chain." }],
      ["tradeoff", "Best, worst and memory", "Time is O(n) for any shape. Memory depends on shape: DFS is O(log n) on a balanced tree, O(n) on a chain. BFS holds up to n/2 on a full tree.",
        { viz: [{ type: "table", box: VF, cols: ["Time", "DFS stack", "BFS queue"], rows: [
        { label: "Balanced, 1M", cells: ["O(n)", cg("≈ 20 frames"), cb("≈ 500K")] },
        { label: "Random shape", cells: ["O(n)", "O(log n)", "O(width)"] },
        { label: "Chain, 1M", hi: true, cells: ["O(n)", cb("1M frames"), cg("1")] }] }] },
        { see: "Time is O(n) in every row: each node is visited once. Memory flips with the shape. A balanced tree keeps DFS at about 20 frames but leaves 500K nodes in BFS's bottom level; a chain needs 1M DFS frames and a one-node queue.",
          tip: "Deep and narrow? Use BFS. Wide and shallow? Use DFS." }],
    ], "Intermediate");
  }

  // ================================================================ HEAPS
  {
    const topk = {
      nodes: { s: n(0, 3.2, "stream", "Stream", "5 1 9 3 7 2"), r: v(5.6, 1, "5", "min · kth", { state: "ok" }), x: v(4.2, 3.4, "7"), y: v(7, 3.4, "9"), o: n(10.6, 3.2, "monitor", "Top 3", "9, 7, 5") },
      edges: [e("s", "r"), e("r", "x"), e("r", "y"), e("r", "o")], flows: [f(["s", "r"], "write", 0.8), f(["r", "o"], "event", 0.5)],
    };
    const kw = {
      nodes: { l1: n(0, 1, "data", "A", "1 4 7"), l2: n(0, 3.2, "data", "B", "2 5 8"), l3: n(0, 5.4, "data", "C", "3 6 9"), h: n(4.4, 3.2, "cache", "Heap of heads", "(1,A) (2,B) (3,C)"), o: n(9, 3.2, "data", "Output", "1 2 3 4 …") },
      edges: [e("l1", "h"), e("l2", "h"), e("l3", "h"), e("h", "o")], flows: [f(["l1", "h", "o"], "write", 0.7), f(["l2", "h"], "write", 0.5), f(["l3", "h"], "write", 0.5)],
    };
    BP.L("heap-patterns", "Top-k, merging k sorted lists and running medians, all with a small heap.", [
      ["context", "Spot it", "\"k largest\", \"k most frequent\", \"k closest\", \"merge k sorted\", or \"median of a stream\". These point to a heap.",
        W(topk, { panel: p("Clues in the wording", "search", "top k / kth largest", "k closest, k most frequent", "merge k sorted lists", "running median") }),
        { see: "A stream of numbers flows into a tiny heap that keeps only what matters. A heap gives the smallest (or largest) item in O(1) and adds or removes in O(log size).",
          tip: "If k is fixed and n is huge, a heap of size k beats sorting everything: O(n log k) instead of O(n log n)." }],
      ["concept", "Top-k: min-heap of size k", "For the k largest, keep a min-heap of size k. Push each item; if the heap grows past k, pop the smallest.",
        W(topk, { nodes: { r: { tag: { text: "k = 3 · evict smallest", tone: "plain" } } },
          viz: [{ type: "seq", box: [0.3, 5.1, 12.7, 6.5], chain: true, items: [{ t: "push 5", sub: "{5}" }, { t: "push 1", sub: "{1,5}" }, { t: "push 9", sub: "{1,5,9}" },
            { t: "push 3", sub: "pop 1", tone: "rose" }, { t: "push 7", sub: "pop 3", tone: "rose" }, { t: "push 2", sub: "pop 2", tone: "rose" }, { t: "done", sub: "{5,7,9}", tone: "green", hi: true }] }] }),
        [["Time", "O(n log k)", "good"], ["Memory", "O(k)", "good"]],
        { see: "The heap holds three items with the smallest, 5, on top. The trace below shows each push: once the heap passes 3 items, the smallest is popped (red). It ends holding {5, 7, 9}, and its root is the 3rd largest.",
          tip: "It feels backwards: a min-heap for the largest items. The root is the weakest of the current winners, so it's the one to evict." }],
      ["concept", "Top-k frequent", "Count with a hashmap first. Then run the same size-k heap on the counts instead of the values.", {
        nodes: { s: n(0, 3.2, "data", "Words", "a b a c a b"), m: n(3.6, 3.2, "cache", "Counts", "a:3 b:2 c:1"), h: n(7.2, 3.2, "cache", "Heap, k = 2", "by count"), o: n(10.8, 3.2, "monitor", "Answer", "a, b", { state: "ok" }) },
        edges: [e("s", "m"), e("m", "h"), e("h", "o")], flows: [f(["s", "m", "h", "o"], "event", 0.8)] },
        [["Time", "O(n log k)"]],
        { see: "Words flow into a counts map, then the (count, word) pairs flow through a heap of size 2. \"c\" is pushed out because its count is lowest. The answer is a and b." }],
      ["concept", "K-way merge", "Put the head of each sorted list in a min-heap. Pop the smallest, output it, and push the next item from the same list.",
        W(kw, { panel: p("Template", "code", "heap = [(l[0], i, 0) …]", "while heap:", "  v, i, j = pop(heap)", "  out.append(v)", "  push next of list i") }),
        [["Time", "O(N log k)", "good"], ["Heap size", "k"]],
        { see: "Three sorted lists, A, B and C, feed one heap that holds only their current heads. Popping 1 from A brings A's next value, 4, into the heap. The output comes out fully sorted.",
          tip: "Store (value, list id, index) so the heap knows where to fetch the next item, and so ties never compare the list objects themselves." }],
      ["concept", "Trace the merge", "Each pop removes one item and pushes at most one, so the heap never holds more than k items.",
        W(kw, { nodes: { h: { sub: "(4,A) (5,B) (6,C)" }, o: { sub: "1 2 3", state: "ok" } }, flows: [f(["l1", "h"], "write", 0.6), f(["l2", "h"], "write", 0.6), f(["l3", "h"], "write", 0.6)],
          panel: p("Trace", "list", "pop 1 (A) → push 4", "pop 2 (B) → push 5", "pop 3 (C) → push 6", "~ heap stays at 3 items") }),
        { see: "After three pops, the output holds 1, 2, 3 and the heap holds the next head of each list. External sort, merging log files and \"smallest range covering k lists\" all work this way." }],
      ["concept", "Two heaps: running median", "Keep the smaller half in a max-heap and the larger half in a min-heap. The median sits on their tops.", {
        nodes: { s: n(0, 3.2, "stream", "Stream", "5 2 8 3"), lo: n(4.4, 1.2, "cache", "Low half", "max-heap {3, 2}"), hi: n(4.4, 5.2, "cache", "High half", "min-heap {5, 8}"), m: n(9, 3.2, "monitor", "Median", "(3 + 5) / 2 = 4", { state: "ok" }) },
        edges: [e("s", "lo"), e("s", "hi"), e("lo", "m"), e("hi", "m")], flows: [f(["s", "lo", "m"], "event", 0.6), f(["s", "hi", "m"], "event", 0.6)],
        panel: p("Template", "code", "push x into low", "move low's top to high", "if high bigger: move back", "median = low.top or avg") },
        [["Add", "O(log n)"], ["Median", "O(1)", "good"]],
        { see: "After 5, 2, 8, 3 the low half holds {2, 3} with 3 on top and the high half holds {5, 8} with 5 on top. With an even count, the median is the average of the two tops: 4.",
          tip: "Python's heapq is min-only. For a max-heap, push −x and negate when you pop." }],
      ["insight", "Where it shows up", "Kth largest, k closest points, top-k frequent, merge k lists and find median from a stream are all heap questions.",
        where("Heap patterns", [["Kth largest", "min-heap of k"], ["K closest points", "max-heap of k"], ["Merge k lists", "heap of heads"], ["Stream median", "two heaps"]]),
        { see: "Each card names a classic problem and its heap. \"K closest points\" keeps a max-heap by distance, so the farthest of the current k is the one evicted.",
          tip: "Common bugs: wrong heap direction, a heap of size n where k was enough, letting the two median heaps drift more than one apart, and comparing objects on ties." }],
      ["tradeoff", "Best, worst and memory", "Top-k with a size-k heap: best O(n) on falling input, worst O(n log k) on rising input, where every item swaps in. Memory O(k).",
        { viz: [{ type: "table", box: VL, cols: ["Time", "Memory"], rows: [
        { label: "Top-k heap", hi: true, cells: ["O(n log k)", cg("O(k)")] },
        { label: "k-way merge", cells: ["O(N log k)", cg("O(k)")] },
        { label: "Running median", cells: ["O(log n) add", "O(n)"] },
        { label: "Sort all", cells: [cw("O(n log n)"), cw("O(n)")] },
        { label: "Quickselect", cells: ["O(n) avg", "O(n)"] }] },
        { type: "bars", box: VR, title: "steps for top 10 of 1M", items: [
        { label: "falling input", v: 1000000, note: "1M", tone: "green" }, { label: "rising input", v: 3300000, note: "≈ 3.3M", tone: "amber" }, { label: "sort all", v: 20000000, note: "≈ 20M", tone: "rose" }] }] },
        { see: "The table lists heap patterns with their time and memory. The bars price top-10 of 1M items: about 1M steps when most items are turned away at the root, about 3.3M when every item swaps in (log₂ 10 ≈ 3.3 each), and about 20M to sort everything.",
          tip: "Quickselect is O(n) but needs all n items in memory. The heap works on a stream with O(k) memory." }],
    ], "Intermediate");
  }

  // ================================================================ GRAPHS
  {
    const grid = {
      nodes: { a: v(0, 1, "1", "(0,0)"), b: v(3, 1, "1", "(0,1)"), c: v(6, 1, "0", "(0,2)", { state: "idle" }), d: v(0, 3.6, "0", "(1,0)", { state: "idle" }), g: v(3, 3.6, "0", "(1,1)", { state: "idle" }), h: v(6, 3.6, "1", "(1,2)") },
      edges: [e("a", "b"), e("b", "c"), e("d", "g"), e("g", "h"), e("a", "d"), e("b", "g"), e("c", "h")], flows: [],
    };
    const maze = {
      nodes: { a: v(0, 1, "S", "start"), b: v(3, 1, "·"), c: v(6, 1, "#", "wall", { state: "down" }), d: v(0, 3.6, "·"), g: v(3, 3.6, "·"), h: v(6, 3.6, "T", "target") },
      edges: [e("a", "b"), e("b", "c", "off"), e("d", "g"), e("g", "h"), e("a", "d"), e("b", "g"), e("c", "h", "off")], flows: [],
    };
    BP.L("graph-patterns", "Grids, islands, multi-source BFS, cycles and two-colouring.", [
      ["context", "Spot it", "A grid of cells, connected things, prerequisites, \"fewest steps\" or \"split into two groups\" all hide a graph.",
        W(grid, { panel: p("Clues in the wording", "search", "grid of 0s and 1s, a maze", "islands, regions, rooms", "fewest moves / steps", "prerequisites, two teams") }),
        { see: "A 2 × 3 grid: 1 is land, 0 (grey) is water. Each cell is a node and the lines join cells that share a side. Once you see that, every graph tool applies." }],
      ["concept", "Grid as a graph", "A cell's neighbours are up, down, left and right. Skip cells off the grid, walls and cells already seen.",
        W(grid, { nodes: { b: { state: "ok", tag: { text: "current", tone: "plain" } } }, flows: [f(["b", "a"], "event", 0.6), f(["b", "c"], "event", 0.6), f(["b", "g"], "event", 0.6)],
          panel: p("Neighbours", "grid", "for dr, dc in 4 directions:", "  r2, c2 = r + dr, c + dc", "  skip if off the grid", "  skip if wall or seen") }),
        [["Nodes", "rows × cols"], ["Edges", "≤ 4 per cell"]],
        { see: "From the current cell (0,1), the dots go to its three neighbours. It has no cell above, so that direction is skipped. No adjacency list is built; neighbours are worked out on the fly." }],
      ["concept", "Flood fill: count islands", "Scan every cell. When you find unseen land, count one island and flood it with DFS so it's never counted again.",
        W(grid, { nodes: { a: { state: "ok", tag: { text: "island 1", tone: "good" } }, b: { state: "ok" }, h: { state: "ok", tag: { text: "island 2", tone: "good" } } }, flows: [f(["a", "b"], "write", 0.6)],
          panel: p("Template", "code", "for each cell:", "  if land and not seen:", "    count += 1", "    dfs(cell)  # marks all") }),
        [["Time", "O(rows × cols)", "good"], ["Islands", "2"]],
        { see: "Cells (0,0) and (0,1) form island 1: the DFS floods from one to the other. Cell (1,2) only touches water on its sides, so it is island 2 on its own.",
          tip: "Mark a cell as seen when you push it, not when you pop it, or it can be queued many times." }],
      ["concept", "Multi-source BFS", "When many starting points spread at once (fire, rot, exits), put them all in the queue at step 0.", {
        nodes: { a: v(0, 3.2, "exit", "", { state: "ok", tag: { text: "0", tone: "good" } }), b: v(2.8, 3.2, "·", "", { tag: { text: "1", tone: "plain" } }), c: v(5.6, 3.2, "·", "", { tag: { text: "2", tone: "warn" } }), d: v(8.4, 3.2, "·", "", { tag: { text: "1", tone: "plain" } }), g: v(11.2, 3.2, "exit", "", { state: "ok", tag: { text: "0", tone: "good" } }) },
        edges: chain(["a", "b", "c", "d", "g"]), flows: [f(["a", "b", "c"], "event", 0.6), f(["g", "d", "c"], "event", 0.6)] },
        [["Time", "O(cells)", "good"], ["Per-source BFS", "O(cells × sources)", "warn"]],
        { see: "Both exits start in the queue together, so the waves spread from both ends at once. The tags are each cell's distance to its nearest exit. The middle cell is 2 steps from either exit.",
          tip: "\"Rotting oranges\" and \"walls and gates\" are this pattern. The number of BFS rounds is the number of minutes." }],
      ["concept", "Shortest path in a grid", "With every step costing 1, BFS reaches each cell first by a shortest route. The first time you reach the target is the answer.",
        W(maze, { nodes: { a: { tag: { text: "0", tone: "plain" } }, b: { tag: { text: "1", tone: "plain" } }, d: { tag: { text: "1", tone: "plain" } }, g: { tag: { text: "2", tone: "plain" } }, h: { state: "ok", tag: { text: "3 steps", tone: "good" } } },
          flows: [f(["a", "d", "g", "h"], "req", 0.7), f(["a", "b"], "event", 0.4)],
          panel: p("Template", "code", "q = deque([start]); d = 0", "while q:", "  for _ in range(len(q)):", "    pop; push unseen nbrs", "  d += 1") }),
        [["Time", "O(cells)", "good"]],
        { see: "S is the start, T the target and # a wall. Tags show how many steps BFS took to reach each cell. The wall blocks the top route, so T is first reached in 3 steps through the bottom row.",
          tip: "DFS does not find shortest paths. If steps have different costs, switch to Dijkstra." }],
      ["problem", "Cycle detection", "In a directed graph, colour nodes: unseen, in progress, done. Reaching a node that's still in progress means a cycle.", {
        nodes: { a: n(0, 3.2, "doc", "Course A", "", { state: "warn", tag: { text: "in progress", tone: "warn" } }), b: n(4.4, 1, "doc", "Course B", "", { state: "warn" }), c: n(4.4, 5.4, "doc", "Course C", "", { state: "hot", tag: { text: "→ A: cycle!", tone: "bad" } }), d: n(9, 3.2, "doc", "Course D", "", { state: "ok", tag: { text: "done", tone: "good" } }) },
        edges: [e("a", "b", arrow), e("b", "c", arrow), e("c", "a", { arrow: true, style: "cut" }), e("b", "d", arrow)], flows: [f(["a", "b", "c", "a"], "fail", 0.6)] },
        { see: "A needs B, B needs C, and C needs A. The DFS started at A and is still inside it, so finding the edge back to A proves a loop. D finished cleanly, so it is marked done.",
          tip: "Undirected graphs: a cycle exists if you meet a seen node that isn't your parent. You can also use union-find, or Kahn's topological sort: leftover nodes mean a cycle." }],
      ["concept", "Bipartite check", "Colour each node the opposite of its neighbour with BFS. If two neighbours ever end up the same colour, it can't be split.", {
        nodes: { a: n(0, 1, "user", "Ana", "", { tag: { text: "red", tone: "bad" } }), b: n(5, 1, "user", "Ben", "", { tag: { text: "blue", tone: "plain" } }), c: n(5, 5.4, "user", "Chen", "", { tag: { text: "red", tone: "bad" } }), d: n(0, 5.4, "user", "Dee", "", { tag: { text: "blue", tone: "plain" } }) },
        edges: [e("a", "b"), e("b", "c"), e("c", "d"), e("d", "a")], flows: [f(["a", "b", "c"], "event", 0.6), f(["a", "d", "c"], "event", 0.6)] },
        [["Time", "O(V + E)", "good"]],
        { see: "Four people where each line means \"must be on different teams\". Colours alternate around the square, so red and blue never touch: the graph is bipartite. A triangle would fail, since any odd loop forces two neighbours to share a colour." }],
      ["insight", "Where it shows up", "Number of islands, rotting oranges, shortest path in a maze, course schedule and \"possible bipartition\" are the classic set.",
        where("Graph patterns", [["Number of islands", "flood fill"], ["Rotting oranges", "multi-source BFS"], ["Course schedule", "cycle / topo sort"], ["Word ladder", "BFS on words"]]),
        { see: "Each card is a classic problem. \"Word ladder\" looks like a string problem, but each word is a node and words one letter apart are neighbours, so it is a shortest path by BFS.",
          tip: "Common bugs: marking visited on pop (duplicates), no bounds check, deep recursion on a 1000 × 1000 grid (use an explicit stack), and changing the input grid without asking." }],
      ["tradeoff", "Best, worst and memory", "Grid BFS: best O(1) if the target is next door, worst O(rows × cols) if it's walled off. Memory O(rows × cols).",
        { viz: [{ type: "table", box: [0, 0.8, 6.8, 6.4], cols: ["Best", "Worst", "Memory"], rows: [
        { label: "Grid BFS", hi: true, cells: [cg("O(1)"), cb("O(R·C)"), "O(R·C)"] },
        { label: "Islands", cells: ["O(R·C)", "O(R·C)", "O(R·C)"] },
        { label: "Multi-source", cells: ["O(R·C)", "O(R·C)", "O(R·C)"] },
        { label: "DFS, all land", cells: ["O(R·C)", "O(R·C)", cb("R·C deep")] }] },
        { type: "grid", box: [7.2, 0.9, 13, 6.4], title: "BFS from S: T is walled off", nums: true,
        vals: [["S", 1, 2, 3, 4, 5], [1, 2, 3, 4, 5, 6], [2, 3, 4, 5, 6, 7], [3, 4, 5, 6, 7, ""], [4, 5, 6, 7, "", "T"]],
        colors: [["green", null, null, null, null, null], [null, null, null, null, null, null], [null, null, null, null, null, null], [null, null, null, null, null, "slate"], [null, null, null, null, "slate", "rose"]] }] },
        { see: "The table lists grid patterns. The grid shows the worst case: BFS spreads from S, numbering each cell with its distance, but T is cut off by two walls (grey). It must fill all 27 open cells before it can say T can't be reached.",
          tip: "Marking seen cells in the grid saves 1M flags on a 1000 × 1000 grid, but changes the input. Ask first." }],
    ], "Intermediate");
  }

  // ================================================================ BACKTRACKING
  {
    const sub = {
      nodes: { r: v(4.5, 0.6, "[ ]", "start"), y: v(1.5, 2.8, "[1]", "take 1"), nn: v(7.5, 2.8, "[ ]", "skip 1"), y1: v(0, 5.2, "[1,2]"), y2: v(3, 5.2, "[1]"), n1: v(6, 5.2, "[2]"), n2: v(9, 5.2, "[ ]") },
      edges: [e("r", "y"), e("r", "nn"), e("y", "y1"), e("y", "y2"), e("nn", "n1"), e("nn", "n2")], flows: [f(["r", "y", "y1"], "event", 0.6)],
    };
    BP.L("backtracking", "Build answers one choice at a time, undo, and try the next choice.", [
      ["context", "Spot it", "\"All\", \"every\", \"generate\", \"list each\": subsets, permutations, combinations, boards to fill. Usually with small inputs (n ≤ 20).",
        W(sub, { panel: p("Clues in the wording", "search", "return all / every …", "subsets, permutations", "combinations that sum to x", "place pieces on a board") }),
        { see: "This tree shows every choice for the first two items of [1, 2, 3]: take or skip 1, then take or skip 2. Backtracking walks it depth-first, and each leaf is one candidate answer." }],
      ["concept", "Choose, explore, unchoose", "Add a choice to the path, recurse, then remove it so the next choice starts clean.",
        W(sub, { nodes: { y: { tag: { text: "choose 1", tone: "plain" } }, y1: { tag: { text: "record [1,2]", tone: "good" } }, y2: { tag: { text: "after pop 2", tone: "warn" } }, nn: { state: "idle" }, n1: { state: "idle" }, n2: { state: "idle" } },
          flows: [f(["r", "y", "y1"], "event", 0.6), f(["y1", "y", "y2"], "slow", 0.4)],
          panel: p("Template", "code", "def bt(path, start):", "  record(path[:])", "  for i in range(start, n):", "    path.append(a[i])", "    bt(path, i+1); path.pop()") }),
        { see: "The fast dots go down: choose 1, then choose 2, and [1,2] is recorded. The slow dots come back up: pop 2, then go down the next branch to [1]. The 'skip 1' side stays grey until later.",
          tip: "Record a copy (path[:]), not path itself. Otherwise every saved answer is the same list that ends up empty." }],
      ["concept", "Subsets of [1, 2, 3]", "Each item is either in or out. Three items give 2³ = 8 subsets, one per leaf of the full tree.",
        W(sub, { nodes: { y1: { state: "ok" }, y2: { state: "ok" }, n1: { state: "ok" }, n2: { state: "ok" } }, flows: [f(["r", "y", "y1"], "event", 0.5), f(["r", "nn", "n2"], "event", 0.5)] }),
        [["Answers", "2ⁿ"], ["Time", "O(n · 2ⁿ)"]],
        { see: "The bottom row shows the four subsets of [1, 2]. Adding item 3 doubles every leaf, giving 8. The n in the time is the cost of copying each answer out.",
          tip: "With duplicates such as [1, 2, 2], sort first and skip a value equal to the previous one at the same depth." }],
      ["concept", "Permutations", "Every position can take any unused item. Keep a used[] flag, and the tree has n! leaves.", {
        nodes: { r: v(4.5, 0.6, "[ ]"), a: v(1.5, 2.8, "1"), b: v(4.5, 2.8, "2"), c: v(7.5, 2.8, "3"), a1: v(0, 5.2, "1 2 3", "", { state: "ok" }), a2: v(3, 5.2, "1 3 2", "", { state: "ok" }) },
        edges: [e("r", "a"), e("r", "b"), e("r", "c"), e("a", "a1"), e("a", "a2")], flows: [f(["r", "a", "a1"], "event", 0.6), f(["r", "a", "a2"], "event", 0.6)],
        panel: p("Template", "code", "for x in a:", "  if used[x]: continue", "  used[x] = True; path += x", "  bt(); undo both") },
        [["Answers", "n! = 6"], ["Time", "O(n · n!)"]],
        { see: "Starting with 1, the two finished leaves are 1 2 3 and 1 3 2. The branches under 2 and 3 work the same way, giving 6 in total. Unlike subsets, every branch loops over all items and skips the used ones." }],
      ["concept", "Combination sum", "Find sums to 8 from [2, 3, 5], reusing numbers. Pass the same start index down so a number can repeat but order can't.", {
        nodes: { r: v(4.5, 0.6, "8 left"), a: v(1.5, 2.8, "6", "took 2"), b: v(4.5, 2.8, "5", "took 3"), c: v(7.5, 2.8, "3", "took 5"), a1: v(0, 5.2, "0 ✓", "2 2 2 2", { state: "ok" }), b1: v(4.5, 5.2, "0 ✓", "3 5", { state: "ok" }) },
        edges: [e("r", "a"), e("r", "b"), e("r", "c"), e("a", "a1", "async"), e("b", "b1")], flows: [f(["r", "a", "a1"], "event", 0.5), f(["r", "b", "b1"], "event", 0.5)],
        panel: p("Answers", "check", "~ 2 2 2 2", "~ 2 3 3", "~ 3 5") },
        { see: "Each box shows the amount still needed, and 0 means a hit (the dashed edge hides a few more levels of 2s). Because each call starts from its own index, 3 5 is found but 5 3 never is.",
          tip: "Pass i (not i + 1) when an item may be reused. Pass i + 1 when each item may be used once." }],
      ["concept", "N-queens", "Place one queen per row. Before placing, check the column and both diagonals in O(1) using three sets.", {
        nodes: { r0: v(0, 0.6, "· Q · ·", "row 0"), r1: v(0, 2.6, "· · · Q", "row 1"), r2: v(0, 4.6, "Q · · ·", "row 2"), r3: v(0, 6.6, "· · Q ·", "row 3", { state: "ok" }) },
        edges: chain(["r0", "r1", "r2", "r3"]), flows: [f(["r0", "r1", "r2", "r3"], "event", 0.6)],
        panel: p("Is (r, c) safe?", "shield", "c not in cols", "r − c not in diag1", "r + c not in diag2", "~ 4×4: 2 solutions") },
        { see: "One solution for a 4 × 4 board, built row by row from the top. Each row tries every column and only keeps going if the three sets say no queen attacks it. Otherwise it undoes and tries the next column." }],
      ["fix", "Pruning", "Cut a branch the moment it can't succeed. Sorting the choices often lets you stop a whole loop early.",
        W(sub, { nodes: { nn: { state: "down", tag: { text: "pruned", tone: "bad" } }, n1: { state: "idle" }, n2: { state: "idle" } }, edges: [e("r", "y"), e("r", "nn", "cut"), e("y", "y1"), e("y", "y2"), e("nn", "n1", "off"), e("nn", "n2", "off")],
          panel: p("Prune when…", "filter", "sum already > target", "sorted: break, not continue", "queen attacked → skip", "seen this value at this depth") }),
        { see: "The whole right branch is cut (red), so nothing below it is visited. In combination sum with sorted candidates, once one number is too big every later one is too, so you break out of the loop.",
          tip: "Pruning doesn't change the worst-case Big-O, but in practice it decides whether you pass or time out." }],
      ["insight", "Where it shows up", "Subsets, permutations, combination sum, N-queens, word search, sudoku and phone-letter combinations all use this template.",
        where("Backtracking", [["Subsets", "take or skip"], ["Permutations", "used[] flags"], ["Word search", "grid + undo mark"], ["Sudoku", "prune hard"]]),
        { see: "Each card is a classic problem built on choose, explore, unchoose. \"Word search\" marks a grid cell as used while exploring and unmarks it on the way back, the same undo step.",
          tip: "Common bugs: forgetting to undo, saving path instead of a copy, using the wrong start index (getting duplicates), and no base case." }],
      ["tradeoff", "Best, worst and memory", "Pruning can end the best case at once. The worst case is the full tree: O(n · 2ⁿ) for subsets, O(n · n!) for permutations. Memory O(n) for the path.",
        { viz: [{ type: "table", box: VL, cols: ["Time", "Memory"], rows: [
        { label: "Subsets", cells: ["O(n · 2ⁿ)", cg("O(n)")] },
        { label: "Permutations", hi: true, cells: [cb("O(n · n!)"), cg("O(n)")] },
        { label: "N-queens", cells: [cw("O(n!) bound"), cg("O(n)")] },
        { label: "+ memo", cells: [cg("DP: states"), cw("O(states)")] }] },
        { type: "bars", box: VR, title: "answers to generate", items: [
        { label: "subsets, n = 20", v: 1048576, note: "≈ 1M", tone: "green" }, { label: "perms, n = 10", v: 3628800, note: "≈ 3.6M", tone: "amber" }, { label: "perms, n = 12", v: 479001600, note: "≈ 479M", tone: "rose" }] }] },
        { see: "The table gives each search's worst case, when nothing is pruned; memory is only the current path. The bars show how fast n! outgrows 2ⁿ: 20 items give about 1M subsets, but just 12 items give about 479M orderings.",
          tip: "Only need a count? Don't store the answers. Repeated sub-states? Add a memo and it becomes DP." }],
    ], "Intermediate");
  }

  // ================================================================ GREEDY
  {
    const sched = {
      nodes: { a: v(0, 3.2, "[1,4]", "end 4"), b: v(2.8, 3.2, "[3,5]", "end 5"), c: v(5.6, 3.2, "[0,6]", "end 6"), d: v(8.4, 3.2, "[5,7]", "end 7"), g: v(11.2, 3.2, "[8,9]", "end 9") },
      edges: chain(["a", "b", "c", "d", "g"]), flows: [],
    };
    BP.L("greedy", "Take the best-looking choice now, and prove you never need to undo it.", [
      ["context", "Spot it", "\"Maximum number of…\", \"minimum number of…\", \"can you reach…\" where one obvious local choice looks right. Then try to prove it.",
        W(sched, { panel: p("Clues in the wording", "search", "most non-overlapping", "can you reach the end", "fewest coins, jumps, arrows", "# needs a proof, not a hunch") }),
        { see: "Five meetings, each with its end time underneath. A greedy algorithm makes one choice at a time and never goes back. It's fast, usually a sort plus one pass, but only correct for some problems." }],
      ["concept", "Exchange argument", "Take any best answer. Swap its first choice for the greedy choice. If it's still valid and no worse, greedy is safe.", {
        nodes: { o: n(0, 3.2, "plan", "Some best answer", "starts with X"), s: n(4.6, 3.2, "worker", "Swap X for G", "G = greedy pick"), g: n(9.2, 3.2, "monitor", "Still best", "repeat for the rest", { state: "ok" }) },
        edges: [e("o", "s", arrow), e("s", "g", arrow)], flows: [f(["o", "s", "g"], "event", 0.7)] },
        { see: "The left box is any optimal answer. In the middle, its first choice is swapped for greedy's choice, G. If the result is still valid and just as good, there is an optimal answer that starts with G, and repeating the argument proves the whole greedy run.",
          tip: "For meetings: the one ending first frees the room earliest, so swapping it in never blocks anything that came later." }],
      ["concept", "Interval scheduling", "To fit the most meetings, sort by end time. Take each meeting that starts after the last one you took ends.",
        W(sched, { nodes: { a: { state: "ok", tag: { text: "take", tone: "good" } }, b: { state: "idle" }, c: { state: "idle" }, d: { state: "ok", tag: { text: "take", tone: "good" } }, g: { state: "ok", tag: { text: "take", tone: "good" } } },
          flows: [f(["a", "b", "c", "d", "g"], "event", 0.7)] }),
        [["Meetings", "3", "good"], ["Time", "O(n log n)"]],
        { see: "Already sorted by end. Take [1,4]. [3,5] and [0,6] start before 4, so they are skipped (grey). [5,7] starts at 5 ≥ 4, so take it, then [8,9]. Three meetings, the most possible.",
          tip: "Sorting by start time is the classic mistake: [0,6] would be picked first and block two others." }],
      ["concept", "Jump game", "Each value is the longest jump from that spot. Track the farthest reachable index; if you ever stand past it, you're stuck.", {
        nodes: { a: v(0, 3.2, "2", "[0]", { tag: { text: "reach 2", tone: "plain" } }), b: v(2.8, 3.2, "3", "[1]", { state: "ok", tag: { text: "reach 4", tone: "good" } }), c: v(5.6, 3.2, "1", "[2]"), d: v(8.4, 3.2, "1", "[3]"), g: v(11.2, 3.2, "4", "[4] end", { state: "ok" }) },
        edges: chain(["a", "b", "c", "d", "g"]), flows: [f(["a", "b", "g"], "req", 0.7)],
        panel: p("Template", "code", "reach = 0", "for i, x in enumerate(a):", "  if i > reach: return False", "  reach = max(reach, i + x)", "return True") },
        [["Time", "O(n)", "good"], ["Memory", "O(1)", "good"]],
        { see: "From index 0 you can reach index 2. From index 1, 1 + 3 = 4 reaches the end, so the answer is yes. In [3, 2, 1, 0, 4] reach stops at 3, and index 4 is past it: stuck.",
          tip: "\"Minimum jumps\" is greedy too: BFS-like levels, where each level is the range reachable with one more jump." }],
      ["concept", "Gas station", "If total gas ≥ total cost, a start exists. Drive with a running tank; whenever it goes negative, restart from the next station.", {
        nodes: { a: v(0, 3.2, "−2", "st 0", { state: "idle", tag: { text: "tank −2 ✗", tone: "bad" } }), b: v(2.8, 3.2, "−2", "st 1", { state: "idle", tag: { text: "tank −2 ✗", tone: "bad" } }), c: v(5.6, 3.2, "−2", "st 2", { state: "idle", tag: { text: "tank −2 ✗", tone: "bad" } }), d: v(8.4, 3.2, "+3", "st 3", { state: "ok", tag: { text: "start here", tone: "good" } }), g: v(11.2, 3.2, "+3", "st 4", { state: "ok", tag: { text: "tank 6", tone: "good" } }) },
        edges: chain(["a", "b", "c", "d", "g"]), flows: [f(["d", "g"], "req", 0.7)] },
        [["Total", "0 ≥ 0 ✓", "good"], ["Answer", "station 3"]],
        { see: "Each box shows gas minus cost at that station: gas [1,2,3,4,5], cost [3,4,5,1,2]. Starting at 0, 1 or 2 runs dry at once, so each is ruled out. From station 3 the tank only grows, and since the totals balance, it makes the full loop." }],
      ["concept", "Huffman coding", "Repeatedly merge the two rarest symbols with a min-heap. Frequent symbols end up near the top with short codes.", {
        nodes: { r: v(4, 0.6, "9", "root"), a: v(1.4, 2.6, "a: 5", "code 0", { state: "ok" }), x: v(6.6, 2.6, "4"), b: v(4, 4.6, "b: 2", "code 10"), y: v(9.2, 4.6, "2"), c: v(7.8, 6.6, "c: 1", "110"), d: v(10.6, 6.6, "d: 1", "111") },
        edges: [e("r", "a"), e("r", "x"), e("x", "b"), e("x", "y"), e("y", "c"), e("y", "d")], flows: [f(["c", "y", "x", "r"], "event", 0.5)] },
        [["Huffman", "15 bits", "good"], ["Fixed 2-bit", "18 bits", "warn"]],
        { see: "With counts a 5, b 2, c 1 and d 1, c and d merge first into 2, which joins b to make 4, which joins a to make 9. Reading left as 0 and right as 1 gives a = 0 and d = 111. Total: 5×1 + 2×2 + 1×3 + 1×3 = 15 bits." }],
      ["problem", "When greedy fails", "Coins [1, 3, 4], amount 6: greedy takes 4 + 1 + 1 (three coins), but 3 + 3 uses only two. Use DP here.", {
        nodes: { s: v(0, 3.2, "6", "amount"), g1: v(4, 1, "4 + 1 + 1", "greedy", { state: "down", tag: { text: "3 coins", tone: "bad" } }), d1: v(4, 5.4, "3 + 3", "best", { state: "ok", tag: { text: "2 coins", tone: "good" } }), dp: n(8.5, 3.2, "class", "Use DP", "try every coin") },
        edges: [e("s", "g1"), e("s", "d1"), e("g1", "dp", "off"), e("d1", "dp")], flows: [f(["s", "g1"], "fail", 0.6), f(["s", "d1", "dp"], "event", 0.6)] },
        { see: "Starting from 6, greedy grabs the biggest coin, 4, and is left with 1 + 1. Trying every option finds 3 + 3. Greedy only works for coin systems built to allow it, like 1, 2, 5, 10.",
          tip: "0/1 knapsack is the same trap: best value-per-kg first can miss the best total. Test greedy on small tricky cases before trusting it." }],
      ["insight", "Where it shows up", "Interval scheduling, jump game, gas station, task scheduler, assign cookies and Huffman coding. Each has a short swap proof.",
        where("Greedy", [["Non-overlapping", "sort by end"], ["Jump game", "farthest reach"], ["Gas station", "reset on < 0"], ["Task scheduler", "most frequent first"]]),
        { see: "Each card shows a classic problem and the greedy rule that solves it. Most start with a sort; the rest keep a single running value.",
          tip: "Common bugs: sorting by the wrong key, assuming greedy without a proof, and mishandling ties (like meetings that touch)." }],
      ["tradeoff", "Best, worst and memory", "Usually a sort plus one pass: O(n log n) average and worst, O(n) if already sorted. Memory O(1) beyond the sort.",
        { viz: [{ type: "table", box: VL, cols: ["Time", "Memory"], rows: [
        { label: "Scheduling", hi: true, cells: ["O(n log n)", cg("O(1)")] },
        { label: "Jump game", cells: [cg("O(n)"), cg("O(1)")] },
        { label: "Gas station", cells: [cg("O(n)"), cg("O(1)")] },
        { label: "Huffman", cells: ["O(n log n)", "O(n)"] },
        { label: "Coin change DP", cells: [cb("O(A × coins)"), cw("O(A)")] }] },
        { type: "bars", box: VR, title: "steps for 1M meetings", items: [
        { label: "sort by end", v: 20000000, note: "≈ 20M", tone: "rose" }, { label: "greedy pass", v: 1000000, note: "1M", tone: "green" }] }] },
        { see: "The table lists greedy problems; the DP row shows what a non-greedy fallback costs. The bars split scheduling 1M meetings: the sort takes about 20M steps, the greedy pass 1M, and the pass only keeps the last end time.",
          tip: "Greedy coins: O(coins) time, O(1) memory. DP: O(amount × coins) time and an O(amount) table. Use DP only when greedy fails." }],
    ], "Intermediate");
  }

  // ================================================================ DP
  {
    const ks = {
      nodes: { a: v(0, 3.2, "0", "cap 0"), b: v(2.8, 3.2, "2", "cap 1"), c: v(5.6, 3.2, "2", "cap 2"), d: v(8.4, 3.2, "4", "cap 3"), g: v(11.2, 3.2, "6", "cap 4", { state: "ok", tag: { text: "best 6", tone: "good" } }) },
      edges: chain(["a", "b", "c", "d", "g"]), flows: [f(["b", "g"], "event", 0.6)],
    };
    BP.L("dp-patterns", "Name the state, write the recurrence, then fill a table. The common DP families.", [
      ["context", "Spot it, define the state", "\"Number of ways\", \"min or max cost\", \"can you…\" with choices that repeat across branches. Then ask four questions.", {
        nodes: { s: n(0, 3.2, "plan", "State", "dp[i] means …"), r: n(3.6, 3.2, "class", "Recurrence", "from smaller states"), b: n(7.2, 3.2, "object", "Base cases", "dp[0] = …"), o: n(10.8, 3.2, "data", "Order", "small → big", { state: "ok" }) },
        edges: [e("s", "r", arrow), e("r", "b", arrow), e("b", "o", arrow)], flows: [f(["s", "r", "b", "o"], "event", 0.7)] },
        { see: "The four boxes are the four decisions behind every DP. The state is the smallest description of a subproblem, like \"best value using the first i items with capacity c\". Get that right and the rest usually follows.",
          tip: "Write the state as an English sentence before any code. Most DP bugs are a fuzzy state." }],
      ["concept", "0/1 knapsack", "Items (weight, value): A(1, 2), B(3, 4), C(4, 5); capacity 4. dp[c] = best value with capacity c. Go backwards so each item is used once.",
        W(ks, { panel: p("Template", "code", "for w, v in items:", "  for c in range(C, w-1, -1):", "    dp[c] = max(dp[c],", "               dp[c-w] + v)") }),
        [["Time", "O(n · C)"], ["Memory", "O(C)", "good"]],
        { see: "The boxes are dp for capacities 0 to 4 after all three items. Taking A and B fills capacity 4 with value 6, which beats taking C alone (5). Going backwards means dp[c − w] still holds the old value, before this item was added.",
          tip: "Iterating forwards by mistake turns this into the unbounded version, where an item can be taken twice." }],
      ["concept", "Unbounded: coin change", "Coins [1, 3, 4], amount 6. dp[a] = fewest coins for a. Iterate forwards, because coins can repeat.", {
        nodes: { a: v(0, 1, "0", "dp[0]"), b: v(2.8, 1, "1", "dp[1]"), c: v(5.6, 1, "2", "dp[2]"), d: v(8.4, 1, "1", "dp[3]"), g: v(1.4, 4, "1", "dp[4]"), h: v(4.2, 4, "2", "dp[5]"), i: v(7, 4, "2", "dp[6]", { state: "ok", tag: { text: "3 + 3", tone: "good" } }) },
        edges: [...chain(["a", "b", "c", "d"]), ...chain(["g", "h", "i"]), e("d", "i", { label: "+3" })], flows: [f(["d", "i"], "event", 0.6)],
        panel: p("Template", "code", "dp[0] = 0, rest = ∞", "for a in 1..amount:", "  for c in coins:", "    dp[a] = min(dp[a],", "      dp[a − c] + 1)") },
        [["Time", "O(amount · coins)"]],
        { see: "Each box is the fewest coins for that amount. dp[6] looks at dp[5], dp[3] and dp[2], each plus one coin. The best is dp[3] + 1 = 2, meaning 3 + 3, which beats greedy's three coins.",
          tip: "\"Number of ways to make change\" swaps min for +, and loops coins on the outside so each combination is counted once." }],
      ["concept", "Longest increasing subsequence", "dp[i] = length of the longest increasing run ending at i. Look back at every smaller value before it.", {
        nodes: { a: v(0, 3.2, "3", "", { tag: { text: "1", tone: "plain" } }), b: v(2.8, 3.2, "1", "", { tag: { text: "1", tone: "plain" } }), c: v(5.6, 3.2, "4", "", { state: "ok", tag: { text: "2", tone: "plain" } }), d: v(8.4, 3.2, "2", "", { tag: { text: "2", tone: "plain" } }), g: v(11.2, 3.2, "5", "", { state: "ok", tag: { text: "3 · best", tone: "good" } }) },
        edges: chain(["a", "b", "c", "d", "g"]), flows: [f(["a", "c", "g"], "event", 0.6)],
        panel: p("Recurrence", "code", "dp[i] = 1 + max(dp[j])", "  for j < i with a[j] < a[i]", "~ 3 → 4 → 5, length 3") },
        [["Simple", "O(n²)"], ["Patience + binary search", "O(n log n)", "good"]],
        { see: "The tags are dp values for [3, 1, 4, 2, 5]. 4 can extend 3 or 1, so it gets 2. 5 can extend 4 (dp 2), so it gets 3. The green run 3 → 4 → 5 is one longest answer." }],
      ["concept", "LCS and edit distance", "dp[i][j] compares the first i letters of one string with the first j of the other. Each cell uses three neighbours.", {
        nodes: { dg: v(0, 1, "diag", "dp[i−1][j−1]"), up: v(4, 1, "up", "dp[i−1][j]"), lf: v(0, 5.2, "left", "dp[i][j−1]"), me: v(4, 5.2, "dp[i][j]", "this cell", { state: "ok" }) },
        edges: [e("dg", "me", arrow), e("up", "me", arrow), e("lf", "me", arrow)], flows: [f(["dg", "me"], "event", 0.6), f(["up", "me"], "event", 0.5), f(["lf", "me"], "event", 0.5)] },
        [["Time", "O(n · m)"], ["\"cat\" → \"cut\"", "1 edit"]],
        { see: "To fill one cell, look at the three cells above and to the left. LCS: if the letters match, take diag + 1, otherwise the bigger of up and left. Edit distance: if they match, copy diag, otherwise 1 + the smallest of the three (replace, delete, insert).",
          tip: "Add a blank row and column for the empty prefix. They are the base cases: turning \"\" into \"abc\" takes 3 inserts." }],
      ["concept", "Grid paths", "Moving only right or down, the ways to reach a cell = ways from above + ways from the left.", {
        nodes: { a: v(0, 1, "1"), b: v(3, 1, "1"), c: v(6, 1, "1"), d: v(0, 3.6, "1"), g: v(3, 3.6, "2"), h: v(6, 3.6, "3", "", { state: "ok", tag: { text: "3 paths", tone: "good" } }) },
        edges: [e("a", "b", arrow), e("b", "c", arrow), e("d", "g", arrow), e("g", "h", arrow), e("a", "d", arrow), e("b", "g", arrow), e("c", "h", arrow)],
        flows: [f(["a", "b", "g", "h"], "event", 0.6), f(["a", "d", "g"], "event", 0.4), f(["c", "h"], "event", 0.4)] },
        [["Time", "O(rows · cols)"], ["Memory", "O(cols)", "good"]],
        { see: "In this 2 × 3 grid, the top row and left column have only one way in, so they are 1. The middle-bottom cell is 1 + 1 = 2, and the corner is 2 + 1 = 3. Minimum path sum uses the same shape with min." }],
      ["concept", "Interval and bitmask DP", "Some states are a range [i, j] split at k. Others are a set of chosen items, stored as the bits of a number.", {
        nodes: { iv: n(0, 3.2, "class", "Interval DP", "dp[i][j]"), k: v(4.2, 1, "split at k", "try every k"), m: n(8.4, 3.2, "class", "Bitmask DP", "dp[mask][last]"), s: v(4.2, 5.4, "mask 1011", "items 0, 1, 3") },
        edges: [e("iv", "k"), e("m", "s"), e("k", "m", "off"), e("iv", "s", "off")], flows: [f(["iv", "k"], "event", 0.5), f(["m", "s"], "event", 0.5)] },
        [["Interval", "O(n³)"], ["Bitmask", "O(2ⁿ · n²)", "warn"]],
        { see: "Left: interval DP fills short ranges first, then longer ones, trying every split point k (burst balloons, matrix chain, longest palindromic subsequence). Right: bitmask DP stores which items are used as bits, as in the travelling salesman problem.",
          tip: "2ⁿ states only fit when n ≤ about 20, so a small n is the hint for bitmask DP." }],
      ["tradeoff", "Top-down vs bottom-up", "Top-down: plain recursion plus a memo, easy to write. Bottom-up: fill a table in order, with no recursion limit and easy space savings.", {
        nodes: { t: n(0, 1.4, "class", "Top-down", "recursion + memo"), b: n(0, 5, "data", "Bottom-up", "loops + table"), m: n(5, 3.2, "cache", "Same states", "same answer", { state: "ok" }) },
        edges: [e("t", "m"), e("b", "m")], flows: [f(["t", "m"], "event", 0.6), f(["b", "m"], "event", 0.6)],
        panel: p("Common bugs", "alert", "! state misses information", "! wrong loop direction", "! base cases missing", "! ∞ + 1 overflow") },
        { see: "Both routes compute the same states and reach the same answer. Start top-down in interviews: it mirrors the recurrence. Switch to bottom-up if recursion depth or speed is a problem.",
          tip: "Classic DP set: climbing stairs, house robber, coin change, LIS, LCS, edit distance, knapsack, unique paths, word break." }],
      ["tradeoff", "Best, worst and memory", "DP cost = states × work per state, the same for any input of a given size. Knapsack is O(n · C): a capacity of 10⁹ is hopeless even with 3 items.",
        { viz: [{ type: "table", box: VL, cols: ["Time", "Full table", "Rolling"], rows: [
        { label: "Knapsack", hi: true, cells: [cb("O(n · C)"), "O(n · C)", cg("O(C)")] },
        { label: "LCS / edit", cells: ["O(n · m)", "O(n · m)", cg("O(min(n,m))")] },
        { label: "Grid paths", cells: ["O(r · c)", "O(r · c)", cg("O(c)")] },
        { label: "LIS", cells: [cg("O(n log n)"), "O(n)", "—"] },
        { label: "Bitmask", cells: [cw("O(2ⁿ · n²)"), "O(2ⁿ · n)", "—"] }] },
        { type: "grid", box: [7.6, 0.9, 13, 6.4], title: "grid paths: keep only 2 rows",
        vals: [[1, 1, 1, 1, 1], [1, 2, 3, 4, 5], [1, 3, 6, 10, 15], [1, 4, 10, 20, 35], [1, 5, 15, 35, 70]],
        boxes: [{ r0: 3, c0: 0, r1: 4, c1: 4, tone: "green", label: "kept" }] }] },
        { see: "The table gives each DP family's time and memory. Knapsack is red because C is a value, not a count. The grid counts paths: each cell adds the one above and the one to the left, so only the last two rows (green box) are needed and the rows above can be thrown away.",
          tip: "Rolling arrays keep only the rows the recurrence reads: knapsack memory drops from O(n·C) to O(C)." }],
    ], "Advanced");
  }

  // ================================================================ BITS
  {
    const bits = {
      nodes: { b3: v(0, 3.2, "1", "8s"), b2: v(2.8, 3.2, "1", "4s"), b1: v(5.6, 3.2, "0", "2s", { state: "idle" }), b0: v(8.4, 3.2, "1", "1s") },
      edges: chain(["b3", "b2", "b1", "b0"]), flows: [],
    };
    BP.L("bit-tricks", "Treat a number as a row of switches: test, set, clear and combine them in O(1).", [
      ["context", "Binary basics", "Each bit is a power of two. 13 is 1101: 8 + 4 + 0 + 1. Bit 0 is the rightmost.",
        W(bits, { panel: p("13 in binary", "hash", "1101 = 8 + 4 + 1", "bit k is worth 2ᵏ", "# hints: XOR, pairs, subsets,", "# \"without extra space\"") }),
        { see: "The four boxes are the bits of 13, worth 8, 4, 2 and 1 from left to right. The 2s bit is off (grey). Bit tricks treat a number as a row of switches you can test and flip in one CPU step.",
          tip: "Small limits like n ≤ 20 or \"find the one item that appears once\" are strong hints for bits." }],
      ["concept", "AND, OR, XOR, shifts", "AND keeps bits on in both. OR keeps bits on in either. XOR keeps bits that differ. Shifts move every bit left or right.", {
        nodes: { x: v(0, 1, "12", "1100"), y: v(0, 5.4, "10", "1010"), op: n(4, 3.2, "class", "bitwise op"), r1: v(8.4, 1, "8", "12 & 10 = 1000"), r2: v(8.4, 3.2, "14", "12 | 10 = 1110"), r3: v(8.4, 5.4, "6", "12 ^ 10 = 0110") },
        edges: [e("x", "op"), e("y", "op"), e("op", "r1"), e("op", "r2"), e("op", "r3")], flows: [f(["x", "op", "r1"], "event", 0.6), f(["y", "op", "r3"], "event", 0.6)] },
        [["1 << 3", "8"], ["13 >> 1", "6"]],
        { see: "12 (1100) and 10 (1010) go through each operator. Only the 8s bit is on in both, so AND gives 8, while OR gives 14 and XOR gives 6. Shifting left by k multiplies by 2ᵏ; shifting right divides and drops the remainder.",
          tip: "In C, Java and JavaScript, == binds tighter than &. Write (x & 1) == 0 with brackets." }],
      ["concept", "Check, set, clear a bit", "Make a mask with 1 << k. Then test with &, switch on with |, switch off with & ~, and flip with ^.",
        W(bits, { nodes: { b1: { state: "ok", tag: { text: "set → 15", tone: "good" } }, b0: { state: "warn", tag: { text: "clear → 12", tone: "warn" } } },
          panel: p("x = 13, mask = 1 << k", "code", "check: (x >> k) & 1", "set:   x | (1 << 1) = 15", "clear: x & ~(1 << 0) = 12", "flip:  x ^ (1 << k)") }),
        [["Each", "O(1)", "good"]],
        { see: "Starting from 13 (1101): setting bit 1 turns on the 2s switch, giving 15. Clearing bit 0 turns off the 1s switch, giving 12. Each is one operation with a mask that has a single 1 in it." }],
      ["concept", "x & (x − 1)", "Subtracting 1 flips the lowest 1 bit and everything below it. AND-ing with x removes that lowest 1.",
        W(bits, { nodes: { b3: { label: "1" }, b2: { label: "0", state: "down", tag: { text: "removed", tone: "bad" } }, b1: { label: "0" }, b0: { label: "0", state: "idle" } },
          panel: p("x = 12", "code", "x       = 1100", "x − 1   = 1011", "x & (x−1) = 1000", "~ power of 2: x & (x−1) == 0") }),
        { see: "Now the boxes show 12 = 1100. Its lowest 1 is the 4s bit (red), which x & (x − 1) switches off, leaving 8. Repeating until x is 0 counts the 1 bits, one loop per 1.",
          tip: "x & −x does the opposite: it keeps only the lowest 1 bit. Fenwick trees are built on it." }],
      ["concept", "Single number with XOR", "Every value appears twice except one. XOR everything: pairs cancel (a ^ a = 0) and the lone value is left.", {
        nodes: { a: v(0, 3.2, "4", "", { tag: { text: "xor 4", tone: "plain" } }), b: v(2.8, 3.2, "1", "", { tag: { text: "xor 5", tone: "plain" } }), c: v(5.6, 3.2, "2", "", { tag: { text: "xor 7", tone: "plain" } }), d: v(8.4, 3.2, "1", "", { tag: { text: "xor 6", tone: "plain" } }), g: v(11.2, 3.2, "2", "", { state: "ok", tag: { text: "xor 4 ✓", tone: "good" } }) },
        edges: chain(["a", "b", "c", "d", "g"]), flows: [f(["a", "b", "c", "d", "g"], "event", 0.8)] },
        [["Time", "O(n)", "good"], ["Memory", "O(1)", "good"]],
        { see: "The tags show the running XOR of [4, 1, 2, 1, 2]. It wanders (5, 7, 6) but each 1 and 2 cancels its twin, so it ends at 4. Order doesn't matter, because XOR can be regrouped freely.",
          tip: "\"Missing number\" in 0..n works the same way: XOR all indexes and all values, and only the missing one survives." }],
      ["concept", "Subsets via bitmasks", "For n items, every number from 0 to 2ⁿ − 1 is one subset. Bit i says whether item i is in.", {
        nodes: { mk: v(0, 3.2, "mask 5", "101"), ia: n(4.4, 1, "object", "a", "bit 0 = 1", { state: "ok" }), ib: n(4.4, 3.2, "object", "b", "bit 1 = 0", { state: "idle" }), ic: n(4.4, 5.4, "object", "c", "bit 2 = 1", { state: "ok" }), ss: v(8.8, 3.2, "{a, c}", "subset", { state: "ok" }) },
        edges: [e("mk", "ia"), e("mk", "ib", "off"), e("mk", "ic"), e("ia", "ss"), e("ic", "ss")], flows: [f(["mk", "ia", "ss"], "event", 0.6), f(["mk", "ic", "ss"], "event", 0.6)],
        panel: p("Template", "code", "for mask in range(1 << n):", "  for i in range(n):", "    if mask >> i & 1:", "      take a[i]") },
        [["Subsets", "2ⁿ = 8"], ["Time", "O(n · 2ⁿ)"]],
        { see: "Mask 5 is 101 in binary, so bits 0 and 2 are on and the subset is {a, c}. Counting from 0 to 7 visits all 8 subsets with no recursion. Bitmask DP stores these masks as its state." }],
      ["concept", "Counting bits 0..n", "The 1s in i equal the 1s in i >> 1, plus one if i is odd. Reuse earlier answers.", {
        nodes: { a: v(0, 3.2, "0", "0", { tag: { text: "0", tone: "plain" } }), b: v(2.8, 3.2, "1", "1", { tag: { text: "1", tone: "plain" } }), c: v(5.6, 3.2, "2", "10", { tag: { text: "1", tone: "plain" } }), d: v(8.4, 3.2, "3", "11", { tag: { text: "2", tone: "plain" } }), g: v(11.2, 3.2, "6", "110", { state: "ok", tag: { text: "= bits[3] + 0", tone: "good" } }) },
        edges: chain(["a", "b", "c", "d"]), flows: [f(["d", "g"], "event", 0.6)],
        panel: p("Recurrence", "code", "bits[i] = bits[i >> 1]", "        + (i & 1)", "~ bits[6] = bits[3] + 0 = 2") },
        [["Time", "O(n)", "good"]],
        { see: "Each box shows a number with its binary form underneath; the tags count its 1s. 6 is 110, which is 3 (11) shifted left, so it has the same two 1s. This is a tiny DP that uses a bit shift as its recurrence." }],
      ["insight", "Where it shows up", "Single number, missing number, number of 1 bits, power of two, counting bits, reverse bits and subsets all use these tricks.",
        where("Bit tricks", [["Single number", "XOR all"], ["Power of two", "x & (x−1) == 0"], ["Counting bits", "i >> 1 DP"], ["Subsets", "masks 0..2ⁿ−1"]]),
        { see: "Each card is a classic problem with the one-line trick behind it. Most bit questions are short once you know the trick, so learn these few by heart.",
          tip: "Common bugs: missing brackets around &, 1 << 31 overflowing a 32-bit int, >> vs >>> on negatives in Java and JS, and Python's endless ints (mask with 0xFFFFFFFF)." }],
      ["tradeoff", "Best, worst and memory", "Bit operations are O(1). Counting 1s with x & (x − 1): best 1 loop for a power of two, worst 64 loops when all bits are set. Memory O(1).",
        { viz: [{ type: "table", box: VL, cols: ["Time", "Memory"], rows: [
        { label: "and, or, xor, shift", cells: [cg("O(1)"), cg("O(1)")] },
        { label: "Count 1s", hi: true, cells: ["O(set bits)", cg("O(1)")] },
        { label: "Single number", cells: ["O(n)", cg("O(1)")] },
        { label: "All subsets", cells: [cw("O(n · 2ⁿ)"), "O(n)"] },
        { label: "Bitset", cells: [cg("O(1) access"), cg("1 bit / flag")] }] },
        { type: "bars", box: VR, title: "loops of x & (x − 1), 64-bit x", items: [
        { label: "power of 2", v: 1, tone: "green" }, { label: "random", v: 32, note: "≈ 32", tone: "amber" }, { label: "all bits set", v: 64, tone: "rose" }] }] },
        { see: "The table lists bit tricks; nearly everything is O(1) time and memory. The bars show the one loop that varies: x & (x − 1) clears one set bit per turn, so it runs once for a power of two, about 32 times for a random number, and 64 times when every bit is on.",
          tip: "A bitset stores a million flags in 125 KB, against 1 MB as bools. Each access costs a shift and a mask." }],
    ], "Intermediate");
  }
})();
