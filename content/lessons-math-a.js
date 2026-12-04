/* Math for AI, part A: vectors, matrices, eigenvectors, derivatives, gradients, chain rule. */
(() => {
  const { p } = BP.S;
  // ---- viz helpers: real plots, arrows and matrices (see js/viz.js)
  const F = [0.6, 0.8, 12.4, 6.4];
  const T = (c, r, text, o = {}) => ({ type: "text", at: [c, r], text, ...o });
  // a plot whose x and y units are the same length on screen (so angles look right), centred on column cx
  const sq = (cx, r0, r1, x, y, o = {}) => {
    const H = (r1 - r0) * 80 - (o.title ? 28 : 6) - (o.xlabel ? 34 : 18), w = ((H * (x[1] - x[0])) / (y[1] - y[0]) + (o.ylabel ? 40 : 26) + 8) / 85;
    return { type: "plot", box: [cx - w / 2, r0, cx + w / 2, r1], x, y, ...o };
  };
  // grid position of data point (x, y) inside plot P, to pin a text label to it
  const on = (P, x, y) => {
    const b = P.box, X0 = 75 + b[0] * 85 + (P.ylabel ? 40 : 26), X1 = 75 + b[2] * 85 - 8, Y0 = 58 + b[1] * 80 + (P.title ? 28 : 6), Y1 = 58 + b[3] * 80 - (P.xlabel ? 34 : 18);
    return [(X0 + ((x - P.x[0]) / (P.x[1] - P.x[0])) * (X1 - X0) - 75) / 85, (Y1 - ((y - P.y[0]) / (P.y[1] - P.y[0])) * (Y1 - Y0) - 58) / 80];
  };
  const lab = (P, x, y, text, o = {}) => T(...on(P, x, y), text, { size: 14, ...o });
  const A = (x, y, label, tone, from = [0, 0]) => ({ from, to: [x, y], label, tone });
  const M = (box, vals, o = {}) => ({ type: "grid", box, vals, brackets: true, ...o });
  // a straight segment from (x0, y0) to (x1, y1), drawn as a function
  const seg = (x0, y0, x1, y1, o = {}) => ({ f: (x) => (x >= Math.min(x0, x1) && x <= Math.max(x0, x1) ? y0 + ((y1 - y0) * (x - x0)) / (x1 - x0) : NaN), ...o });
  // the tangent to g at a, drawn for |x − a| ≤ h
  const tan = (g, a, s, h, o = {}) => seg(a - h, g(a) - s * h, a + h, g(a) + s * h, { dash: true, ...o });
  // a circle of radius r (or an ellipse via fy) as upper and lower halves; xr is the plot's x range so the sides close
  const ring = (r, xr, o = {}) => {
    const st = ((xr[1] - xr[0]) / 160) * 1.01, g = (x) => (Math.abs(x) <= r + st ? Math.sqrt(Math.max(0, r * r - x * x)) : NaN);
    return [{ f: g, ...o }, { f: (x) => -g(x), ...o, label: undefined }];
  };

  // ================================================================ VECTORS
  {
    const V = (arrows, o = {}) => sq(3.6, 0.8, 6.4, [-1, 5], [-1, 4], { xt: [-1, 1, 2, 3, 4, 5], yt: [-1, 1, 2, 3, 4], arrows, ...o });
    const P2 = V([A(3, 0, null, "slate"), A(3, 2, null, "slate", [3, 0]), A(3, 2, "a = [3, 2]", "orange")]);
    const P3 = V([A(1, 2, "b = [1, 2]", "blue"), A(3, 1, "a = [3, 1]", "orange"), A(4, 3, null, "blue", [3, 1]), A(4, 3, null, "green")]);
    const P4 = sq(4.05, 1.2, 6.2, [-3, 5], [-2, 3], { xt: [-3, -2, -1, 1, 2, 3, 4, 5], yt: [-2, -1, 1, 2, 3], arrows: [A(4, 2, null, "green"), A(2, 1, null, "orange"), A(-2, -1, null, "rose")] });
    const P5 = sq(3.4, 0.8, 6.4, [-1, 5], [-1, 5], { xt: [-1, 1, 2, 3, 4, 5], yt: [-1, 1, 2, 3, 4, 5], arrows: [A(3, 0, null, "slate"), A(3, 4, null, "slate", [3, 0]), A(3, 4, "‖a‖ = 5", "orange")] });
    const P6 = sq(4.1, 1.2, 6.4, [-4, 4], [-1, 4], { xt: [-4, -3, -2, -1, 1, 2, 3, 4], yt: [-1, 1, 2, 3, 4], arrows: [A(2, 0, "a", "orange"), A(3, 2, "b", "green"), A(0, 3, "c", "slate"), A(-3, 1, "d", "rose")] });
    const th = Math.atan2(3, 2), r0 = 0.8;
    const P7 = sq(3.6, 0.8, 6.4, [-0.5, 4.8], [-0.8, 3.6], { xt: [1, 2, 3, 4], yt: [1, 2, 3],
      fns: [{ f: (x) => (x >= r0 * Math.cos(th) && x <= r0 + 0.04 ? Math.sqrt(Math.max(0, r0 * r0 - x * x)) : NaN), tone: "violet" }],
      arrows: [A(4, 0, null, "orange"), A(2, 0.06, null, "slate", [2, 3]), A(2, 0, null, "green"), A(2, 3, "b = [2, 3]", "blue")] });
    const P8 = sq(3.4, 0.8, 6.4, [-0.2, 1.4], [-0.2, 1.2], { xt: [0.5, 1], yt: [0.5, 1],
      arrows: [A(1.2, 0.45, "kitten", "green"), A(0.6, 0.2, null, "orange"), A(0.5, 0.4, "dog", "violet"), A(0.2, 1.0, "car", "rose")] });
    BP.L("math-vectors", "Vectors as arrows and as lists of numbers, and how the dot product measures how alike two things are.", [
      ["context", "Everything becomes numbers", "A model can't read a flat or a word. It reads a list of numbers that describes it. That list is a vector.", {
        viz: [{ type: "seq", box: [0.6, 0.9, 12.4, 2.9], title: "Flat #12  →  3 numbers", items: [{ t: "3", sub: "bedrooms" }, { t: "120", sub: "m²" }, { t: "12", sub: "years old" }], tone: "teal" },
          { type: "seq", box: [0.6, 3.7, 12.4, 5.9], title: "the word \"cat\"  →  768 numbers", items: [{ t: "0.21", sub: "#1" }, { t: "−0.70", sub: "#2" }, { t: "0.05", sub: "#3" }, { t: "…", sub: "" }, { t: "0.33", sub: "#768" }], tone: "violet" }] },
        { see: "Top: a flat turned into three numbers, one per feature. Bottom: the word \"cat\" turned into 768 numbers. The model never sees the flat or the word, only these lists.",
          tip: "The word's 768 numbers are its embedding. A model learns them so that similar words get similar lists." }],
      ["concept", "An arrow from the origin", "A vector is an arrow from (0, 0). Its numbers say how far to go along each axis: [3, 2] means 3 right and 2 up.", {
        viz: [P2, lab(P2, 1.5, -0.6, "3 right", { tone: "slate" }), lab(P2, 3.15, 1.05, "2 up", { tone: "slate", anchor: "start" }),
          T(9.9, 2.9, "a = [3, 2]", { size: 34, tone: "orange" }), T(9.9, 3.8, "1st number: how far right", { size: 16 }), T(9.9, 4.35, "2nd number: how far up", { size: 16 })] },
        { see: "Start at the origin, walk 3 along x (grey), then 2 up (grey). The orange arrow a goes straight from the origin to where you end up, the point (3, 2).",
          tip: "With 768 numbers you can't draw it, but the rules are the same as in 2D. Picture 2D and trust the math." }],
      ["concept", "Adding: tip to tail", "Add vectors slot by slot: [3, 1] + [1, 2] = [4, 3]. In the picture, put b's tail on a's tip; the sum is the arrow to where you end.", {
        viz: [P3, lab(P3, 3.9, 3.3, "a + b = [4, 3]", { tone: "green", anchor: "end" }),
          T(9.9, 2.6, "[3, 1] + [1, 2]", { size: 26 }), T(9.9, 3.4, "= [3 + 1, 1 + 2]", { size: 22, tone: "slate" }), T(9.9, 4.2, "= [4, 3]", { size: 28, tone: "green" })] },
        { see: "Walk along a (orange) to [3, 1], then along b (blue, moved so its tail sits on a's tip). You land at [4, 3], the same spot the green a + b arrow reaches in one go.",
          tip: "Famous trick: vector(\"king\") − vector(\"man\") + vector(\"woman\") lands near vector(\"queen\") in word embeddings." }],
      ["concept", "Scaling stretches", "Multiply every number by the same amount. 2 · [2, 1] = [4, 2]: same direction, twice as long. A minus sign flips it.", {
        viz: [P4, lab(P4, 2.15, 0.45, "a = [2, 1]", { tone: "orange", anchor: "start" }), lab(P4, 3.9, 2.35, "2a = [4, 2]", { tone: "green", anchor: "end" }), lab(P4, -2, -1.6, "−a = [−2, −1]", { tone: "rose" }),
          T(10.6, 2.4, "2 · [2, 1] = [4, 2]", { size: 20, tone: "green" }), T(10.6, 3.3, "0.5 · [2, 1] = [1, 0.5]", { size: 20, tone: "slate" }), T(10.6, 4.2, "−1 · [2, 1] = [−2, −1]", { size: 20, tone: "rose" })] },
        { see: "a (orange) points to [2, 1]. Doubling every number gives the green arrow [4, 2], further along the same line. Multiplying by −1 gives the red arrow, pointing exactly backwards.",
          tip: "Training does this all the time: the learning rate scales the update vector before it is added to the weights." }],
      ["concept", "Length (the norm)", "Square each number, add them, take the square root. For a = [3, 4] that is √(9 + 16) = 5.", {
        viz: [P5, lab(P5, 1.5, -0.6, "3", { tone: "slate", size: 16 }), lab(P5, 3.2, 1.9, "4", { tone: "slate", size: 16, anchor: "start" }),
          T(7.2, 2.2, "straight line (L2):  √(3² + 4²) = 5", { size: 19, tone: "orange", anchor: "start" }),
          T(7.2, 3.1, "along the grid (L1):  3 + 4 = 7", { size: 19, tone: "slate", anchor: "start" }),
          T(7.2, 4.0, "unit vector:  a ÷ 5 = [0.6, 0.8]", { size: 19, anchor: "start" })] },
        { see: "The grey sides are 3 across and 4 up, so the orange arrow is the long side of a right triangle: length 5. Walking the grey path instead covers 3 + 4 = 7, the L1 length.",
          tip: "Embeddings are often scaled to length 1 (\"normalised\") so only their direction matters." }],
      ["concept", "Dot product = alignment", "Multiply matching slots and add. With a = [2, 0]: b scores 6, c scores 0, d scores −6.", {
        viz: [P6, { type: "table", box: [8.3, 1.2, 13, 5.8], cols: ["a · v", "score"], rows: [
          { label: "b", cells: ["2·3 + 0·2", { t: "6", tone: "good" }] }, { label: "c", cells: ["2·0 + 0·3", { t: "0", tone: "slate" }] }, { label: "d", cells: ["2·(−3) + 0·1", { t: "−6", tone: "bad" }] }] }] },
        { see: "Every arrow is compared with a (orange, pointing right). b leans the same way and scores 6, c is at a right angle and scores 0, and d leans backwards and scores −6.",
          tip: "A single neuron computes a dot product: weights · inputs. Attention in transformers scores query · key the same way." }],
      ["concept", "Dot product = shadow × length", "Drop b straight down onto a. Its shadow is 2 long, a is 4 long, and 4 × 2 = 8 = a · b. The angle sets the shadow.", {
        viz: [P7, lab(P7, 4, -0.5, "a = [4, 0]", { tone: "orange" }), lab(P7, 1, -0.5, "shadow 2", { tone: "green" }), lab(P7, 0.92, 0.45, "θ = 56°", { tone: "violet", anchor: "start", size: 13 }),
          T(7.4, 2.2, "a · b = 4·2 + 0·3 = 8", { size: 20, anchor: "start" }),
          T(7.4, 3.1, "= ‖a‖ × shadow = 4 × 2 = 8", { size: 20, anchor: "start", tone: "green" }),
          T(7.4, 4.0, "= ‖a‖ ‖b‖ cos θ = 4 × 3.61 × 0.55", { size: 20, anchor: "start", tone: "violet" })] },
        { see: "The grey arrow drops from b's tip straight onto a. The green part of a under it is b's shadow, 2 long. The violet arc marks the 56° angle between a and b; cos 56° ≈ 0.55.",
          tip: "a · b = ‖a‖‖b‖ cos θ is the bridge between numbers and angles. Interviewers love asking why the dot product of perpendicular vectors is 0: cos 90° = 0." }],
      ["concept", "Cosine similarity", "Divide the dot product by both lengths. Only the angle is left: 1 means same direction, 0 means unrelated, −1 opposite.", {
        viz: [P8, lab(P8, 0.62, 0.05, "cat", { tone: "orange", anchor: "start" }),
          { type: "bars", box: [7.4, 0.9, 12.8, 6.4], title: "cosine with \"cat\"", max: 1, fmt: 2, items: [{ label: "kitten", v: 1.0, tone: "green" }, { label: "dog", v: 0.94, tone: "violet" }, { label: "car", v: 0.5, tone: "rose" }] }] },
        { see: "\"kitten\" [1.2, 0.45] is twice as long as \"cat\" [0.6, 0.2] but points the same way, so its cosine is 1.00. \"dog\" is a little off (0.94) and \"car\" is 60° away (0.50).",
          tip: "Cosine ignores length on purpose. A long document and a short one about the same topic still match." }],
      ["insight", "This is semantic search", "Turn the question into a vector, then find the stored vectors with the highest cosine. That's how embedding search and RAG find text.", {
        viz: [{ type: "seq", box: [0.6, 0.8, 12.4, 2.2], chain: true, pulse: true, items: [{ t: "\"comfy shoes\"", tone: "cream" }, { t: "embed", tone: "violet" }, { t: "[0.12, −0.40, …]", tone: "teal" }, { t: "compare 1M", tone: "blue" }] },
          { type: "bars", box: [0.6, 2.8, 12.4, 6.4], title: "cosine with the query (top 3 come back)", max: 1, fmt: 2, items: [
            { label: "soft sneakers", v: 0.91, tone: "green" }, { label: "running shoes", v: 0.84, tone: "green" }, { label: "slippers", v: 0.77, tone: "green" }, { label: "leather boots", v: 0.62, tone: "slate" }, { label: "shoe polish", v: 0.41, tone: "slate" }, { label: "beach towel", v: 0.12, tone: "slate" }] }] },
        [["Dimensions", "768"], ["Stored", "1M vectors"], ["Search", "~10 ms", "good"]],
        { see: "The question is embedded into 768 numbers and compared with a million stored vectors. The bars show the best scores: the top three (green) come back, even \"soft sneakers\", which shares no word with the query.",
          tip: "Vector databases skip most comparisons with an approximate index (like HNSW), trading a little accuracy for big speed." }],
    ], "Beginner");
  }

  // ================================================================ MATRICES
  {
    const seven = [[0, 0, 0, 0, 0, 0, 0, 0], [0, 0.9, 1, 1, 1, 1, 0.9, 0], [0, 0, 0, 0, 0.3, 1, 0.8, 0], [0, 0, 0, 0, 0.9, 1, 0.2, 0], [0, 0, 0, 0.6, 1, 0.4, 0, 0], [0, 0, 0.2, 1, 0.8, 0, 0, 0], [0, 0, 0.7, 1, 0.2, 0, 0, 0], [0, 0, 0.9, 0.8, 0, 0, 0, 0]];
    const Wv = [[2, 1], [0, 3]];
    const byHand = (r, tone) => [
      M([1.5, 1.2, 4.5, 4.4], Wv, { title: "W", boxes: [{ r0: r, c0: 0, r1: r, c1: 1, tone }] }), T(5.0, 2.95, "×", { size: 26 }),
      M([5.4, 1.2, 6.6, 4.4], [[1], [2]], { title: "x", boxes: [{ r0: 0, c0: 0, r1: 1, c1: 0, tone }] }), T(7.5, 2.95, "=", { size: 26 }),
      M([8.4, 1.2, 9.6, 4.4], r ? [[4], [6]] : [[4], ["?"]], { title: "Wx", hi: [[r, 0, tone]] })];
    // before (grey) and after (colour) arrows for a 2 × 2 matrix m
    const move = (m, v) => [m[0][0] * v[0] + m[0][1] * v[1], m[1][0] * v[0] + m[1][1] * v[1]];
    const P4 = sq(3.7, 1.4, 6.4, [-0.6, 3], [-0.6, 1.8], { xt: [1, 2, 3], yt: [1],
      arrows: [A(1, 0, null, "slate"), A(1, 1, null, "slate"), A(0, 1, null, "blue"), A(2, 0, null, "orange"), A(2, 1, "Wx = [2, 1]", "green")] });
    const tr = (cx, m, x, title, xt) => sq(cx, 1.2, 6.0, x, [-0.6, 1.6], { title, xt, yt: [1],
      arrows: [A(1, 0, null, "slate"), A(0, 1, null, "slate"), A(1, 1, null, "slate"), A(...move(m, [1, 1]), null, "green"), A(...move(m, [1, 0]), null, "orange"), A(...move(m, [0, 1]), null, "blue")] });
    const R = [[0, -1], [1, 0]], S = [[1, 1], [0, 1]], PR = tr(3.25, R, [-1.5, 1.5], "R = [[0, −1], [1, 0]]: turn 90°", [-1, 1]), PS = tr(9.75, S, [-0.5, 2.5], "S = [[1, 1], [0, 1]]: shear", [1, 2]);
    const P6 = sq(3.9, 1.6, 6.4, [-2.6, 1.6], [-0.5, 2], { xt: [-2, -1, 1], yt: [1], arrows: [A(1, 1, "x = [1, 1]", "slate"), A(-1, 1, null, "blue"), A(-2, 1, null, "orange")] });
    BP.L("math-matrices", "Matrices as grids of numbers and as machines that rotate and stretch vectors, which is exactly what a neural-network layer does.", [
      ["concept", "A grid of numbers", "A matrix is numbers in rows and columns. Its shape is written rows × columns: W below is 2 × 3.", {
        viz: [M([0.6, 1.6, 5.6, 4.6], [[1, 0, 2], [0, 1, -1]], { boxes: [{ r0: 0, c0: 0, r1: 0, c1: 2, tone: "orange", label: "row 1" }], hi: [[1, 2, "blue"]] }),
          T(3.1, 5.3, "W is 2 × 3", { size: 22 }), T(3.1, 5.9, "row 2, column 3 holds −1", { size: 15, tone: "blue" }),
          { type: "grid", box: [7.2, 0.8, 12.6, 6.4], vals: seven, shade: true, nums: false, max: 1, tone: "slate", title: "a photo is a matrix: 8 × 8 pixels" }] },
        { see: "Left: W with its first row boxed and the number in row 2, column 3 (−1) circled. Right: a tiny photo of a 7, which is also a matrix, one brightness number per pixel.",
          tip: "In code it's a 2D array. NumPy and PyTorch write the shape as (rows, cols), e.g. (2, 3)." }],
      ["fix", "Matrix × vector: row 1", "Each output number is one row of the matrix dotted with the vector. Row 1 of W is [2, 1]: 2·1 + 1·2 = 4.", {
        viz: [...byHand(0, "orange"), T(5.6, 5.5, "row 1 · x  =  2·1 + 1·2  =  4", { size: 24, tone: "orange" })] },
        { see: "Row 1 of W and all of x are boxed in orange. Multiply them pair by pair and add: 2·1 + 1·2 = 4, the first number of the answer. The second is still unknown.",
          tip: "So a matrix-vector product is just many dot products at once, which is why GPUs, built for exactly this, make AI fast." }],
      ["fix", "Matrix × vector: row 2", "Row 2 of W is [0, 3]: 0·1 + 3·2 = 6. Stack the two answers and Wx = [4, 6].", {
        viz: [...byHand(1, "blue"), T(5.6, 5.5, "row 2 · x  =  0·1 + 3·2  =  6", { size: 24, tone: "blue" })] },
        { see: "Now row 2 and x are boxed in blue. 0·1 + 3·2 = 6 fills the second slot, so W = [[2, 1], [0, 3]] turns x = [1, 2] into [4, 6].",
          tip: "Shape check: a 2 × 2 matrix times a length-2 vector gives a length-2 vector. Rows of W = length of the output." }],
      ["concept", "A machine that moves arrows", "W = [[2, 0], [0, 1]] doubles every x-part and keeps every y-part. Its columns are where the axis arrows î and ĵ land.", {
        viz: [P4, lab(P4, 1, -0.35, "î", { tone: "slate" }), lab(P4, 2, -0.35, "Wî = [2, 0]", { tone: "orange" }), lab(P4, 0.95, 1.12, "x = [1, 1]", { tone: "slate", anchor: "end" }), lab(P4, -0.08, 0.6, "ĵ = Wĵ", { tone: "blue", anchor: "end" }),
          M([8.0, 1.0, 12.4, 4.4], [[2, 0], [0, 1]], { title: "W", colors: [["orange", "blue"], ["orange", "blue"]] }),
          T(10.2, 5.2, "column 1 = where î lands", { size: 16, tone: "orange" }), T(10.2, 5.8, "column 2 = where ĵ lands", { size: 16, tone: "blue" })] },
        { see: "Grey arrows are before, coloured are after. î = [1, 0] is pulled to [2, 0], ĵ = [0, 1] stays put, and x = [1, 1] goes to [2, 1]. The matrix's columns are exactly those landing spots.",
          tip: "Think of a matrix as a function: vector in, vector out. Reading its columns as \"where the axes go\" makes the rest of linear algebra click." }],
      ["concept", "Rotation and shear", "R turns every arrow 90°: [1, 0] becomes [0, 1]. S slides the top sideways: [0, 1] becomes [1, 1]. Both are just 2 × 2 grids.", {
        viz: [PR, lab(PR, -1, -0.4, "Rĵ = [−1, 0]", { tone: "blue" }), lab(PR, -1, 1.2, "R[1, 1] = [−1, 1]", { tone: "green" }), lab(PR, 0.15, 0.55, "Rî", { tone: "orange", anchor: "start" }),
          PS, lab(PS, 0.9, 1.15, "Sĵ = [1, 1]", { tone: "blue", anchor: "end" }), lab(PS, 2, 1.25, "S[1, 1] = [2, 1]", { tone: "green" })] },
        { see: "Grey arrows are î, ĵ and [1, 1] before; colours are after. Left: R swings everything a quarter turn. Right: S keeps î but leans ĵ over to [1, 1], so the square becomes a slanted box.",
          tip: "Image models learn to cope with rotated and sheared inputs. Data augmentation literally applies these matrices to training images." }],
      ["concept", "Multiplying = chaining moves", "Rotate with B, then stretch with A. The product C = A · B does both in one step: C·[1, 1] = [−2, 1].", {
        viz: [P6, lab(P6, -0.85, 1.3, "Bx = [−1, 1]", { tone: "blue", anchor: "start" }), lab(P6, -2, 1.3, "A(Bx) = [−2, 1]", { tone: "orange", anchor: "start", size: 13 }),
          M([7.6, 1.0, 9.1, 3.0], [[2, 0], [0, 1]], { title: "A: stretch" }), T(9.35, 2.35, "·", { size: 26 }),
          M([9.6, 1.0, 11.1, 3.0], [[0, -1], [1, 0]], { title: "B: rotate" }), T(11.35, 2.35, "=", { size: 22 }),
          M([11.6, 1.0, 13.0, 3.0], [[0, -2], [1, 0]], { title: "C", tone: "orange", shade: true }),
          T(7.7, 4.1, "C·[1, 1] = [0 − 2, 1 + 0] = [−2, 1]", { size: 17, anchor: "start", tone: "orange" }),
          T(7.7, 4.9, "B·A = [[0, −1], [2, 0]] ≠ A·B", { size: 17, anchor: "start", tone: "rose" })] },
        { see: "x = [1, 1] (grey) is rotated by B to [−1, 1] (blue), then stretched by A to [−2, 1] (orange). The single matrix C lands on the same [−2, 1]. Swapping the order gives a different matrix.",
          tip: "That's why stacking linear layers alone adds nothing: two matrices collapse into one. Neural nets need a bend (like ReLU) between them." }],
      ["concept", "One neural-network layer", "A layer is y = ReLU(W·x + b). W mixes the inputs, b shifts them, ReLU zeroes negatives: [1, 2, 3] becomes [8, 0].", {
        viz: [M([0.4, 0.9, 3.2, 3.8], [[1, 0, 2], [0, 1, -1]], { title: "W" }), T(3.5, 2.55, "·", { size: 26 }),
          M([3.8, 0.9, 4.6, 3.8], [[1], [2], [3]], { title: "x" }), T(5.0, 2.55, "+", { size: 22 }),
          M([5.4, 0.9, 6.2, 3.8], [[1], [-1]], { title: "b" }), T(6.6, 2.55, "=", { size: 22 }),
          M([7.0, 0.9, 7.8, 3.8], [[8], [-2]], { title: "Wx + b", hi: [[1, 0, "rose"]] }), T(8.9, 2.55, "ReLU →", { size: 18, tone: "violet" }),
          M([10.0, 0.9, 10.8, 3.8], [[8], [0]], { title: "y", tone: "green", shade: true }),
          { type: "net", box: [3.4, 4.3, 9.6, 6.4], layers: [3, 2], vals: [[1, 2, 3], [8, 0]], ins: ["x"], outs: ["y"], tones: ["teal", "green"], pulse: "fwd" },
          T(11.2, 5.45, "6 wires = 6 weights in W", { size: 14, tone: "slate" })] },
        { see: "Top: W·x = [1 + 0 + 6, 0 + 2 − 3] = [7, −1]; adding b gives [8, −2]; ReLU clips −2 to 0. Bottom: the same layer drawn as neurons. Each of the 6 wires is one number in W.",
          tip: "PyTorch's nn.Linear(3, 2) is exactly this W (2 × 3) and b (2). Training only ever changes those numbers." }],
      ["problem", "Shapes must line up", "An (m × n) matrix needs a vector of length n and gives back length m. W has 3 columns, so a length-4 vector fails.", {
        viz: [M([0.6, 1.1, 3.6, 3.4], [[1, 0, 2], [0, 1, -1]], { boxes: [{ r0: 0, c0: 0, r1: 1, c1: 2, tone: "green", label: "3 columns" }] }), T(4.0, 2.35, "·", { size: 26 }),
          M([4.3, 0.9, 5.3, 3.4], [[1], [2], [3]], { boxes: [{ r0: 0, c0: 0, r1: 2, c1: 0, tone: "green", label: "3" }] }), T(5.8, 2.35, "=", { size: 22 }),
          M([6.2, 1.1, 7.2, 3.4], [[7], [-1]], { tone: "green", shade: true }), T(9.9, 2.35, "(2 × 3) · (3) → (2)", { size: 20, tone: "green" }),
          M([0.6, 4.1, 3.6, 6.4], [[1, 0, 2], [0, 1, -1]]), T(4.0, 5.45, "·", { size: 26 }),
          M([4.3, 3.9, 5.3, 6.5], [[1], [2], [3], [4]], { boxes: [{ r0: 0, c0: 0, r1: 3, c1: 0, tone: "bad", label: "4" }] }),
          T(9.9, 5.45, "(2 × 3) · (4) → error", { size: 20, tone: "rose" })] },
        { see: "Top: W's 3 columns meet x's 3 numbers, so each row has a partner for every slot and the answer is [7, −1]. Bottom: a length-4 vector has one number with nothing to multiply, so it fails.",
          tip: "Most deep-learning bugs are shape bugs, like \"mat1 and mat2 shapes cannot be multiplied (32x784 and 512x10)\". Print .shape often." }],
      ["insight", "A deep net is stacked matrices", "A digit classifier is W·x + b and ReLU, three times: 784 → 128 → 64 → 10. The biggest of the 10 scores wins.", {
        viz: [{ type: "net", box: [0.3, 0.8, 7.6, 6.4], layers: [6, 5, 4, 3], names: ["784 pixels", "128", "64", "10 scores"], pulse: "fwd" },
          { type: "bars", box: [8.2, 0.9, 12.9, 6.4], title: "weights in each matrix", items: [{ label: "W₁", v: 100352, note: "100,352", tone: "blue" }, { label: "W₂", v: 8192, note: "8,192", tone: "violet" }, { label: "W₃", v: 640, note: "640", tone: "teal" }] }] },
        [["Weights", "≈ 109k"], ["Shapes", "784 → 128 → 64 → 10"]],
        { see: "Signals flow left to right through three weight matrices (fewer neurons drawn than real). The bars count each matrix: 784×128 = 100,352, 128×64 = 8,192 and 64×10 = 640. The first layer holds most of the weights.",
          tip: "Add the 202 biases and the total is ≈ 109k. Big LLMs are the same idea with billions." }],
    ], "Beginner");
  }

  // ================================================================ EIGENVECTORS, PCA, SVD
  {
    const Wm = [[2, 1], [1, 2]], r3 = [-0.6, 3.2], tk = [1, 2, 3];
    const diag = (lo, hi, o = {}) => seg(lo, lo, hi, hi, { dash: true, tone: "slate", ...o });
    const P1 = sq(3.4, 0.8, 6.4, r3, r3, { xt: tk, yt: tk, arrows: [A(1, 0, null, "slate"), A(0, 1, null, "slate"), A(2, 1, "W[1, 0] = [2, 1]", "orange"), A(1, 2, "W[0, 1] = [1, 2]", "blue")] });
    const P2 = sq(3.4, 0.8, 6.4, r3, r3, { xt: tk, yt: tk, fns: [diag(-0.5, 3.1)], arrows: [A(1, 0, null, "slate"), A(2, 1, null, "orange"), A(3, 3, null, "green"), A(1, 1, null, "slate")] });
    const r4 = [-1.4, 3.2];
    const P3 = sq(3.4, 0.8, 6.4, r4, r4, { xt: [-1, 1, 2, 3], yt: [-1, 1, 2, 3], fns: [diag(-1.3, 3.1), seg(-1.3, 1.3, 1.3, -1.3, { dash: true, tone: "slate" })],
      arrows: [A(3, 3, null, "green"), A(1, 1, null, "slate"), A(1, -1, null, "blue")] });
    // the unit circle after W: an ellipse with axes 3 along [1, 1] and 1 along [1, −1]
    const ell = (xr) => { const st = ((xr[1] - xr[0]) / 160) * 1.01, g = (x) => (Math.abs(x) <= Math.sqrt(5) + st ? Math.sqrt(Math.max(0, 5 - x * x)) : NaN);
      return [{ f: (x) => (4 * x + 3 * g(x)) / 5, tone: "orange" }, { f: (x) => (4 * x - 3 * g(x)) / 5, tone: "orange" }]; };
    const flat = (xr) => { const st = ((xr[1] - xr[0]) / 160) * 1.01, g = (x) => (Math.abs(x) <= 3 + st ? Math.sqrt(Math.max(0, 1 - (x * x) / 9)) : NaN);
      return [{ f: g, tone: "orange" }, { f: (x) => -g(x), tone: "orange" }]; };
    const r5 = [-3.2, 3.2], t5 = [-3, -2, -1, 1, 2, 3];
    const P4 = sq(3.4, 0.8, 6.4, r5, r5, { xt: t5, yt: t5, fns: [...ring(1, r5, { tone: "slate", dash: true }), ...ell(r5)], arrows: [A(2.12, 2.12, null, "green"), A(0.71, -0.71, null, "blue")] });
    const people = [[152, 50], [156, 52], [160, 58], [163, 55], [166, 62], [169, 60], [171, 66], [174, 64], [177, 72], [181, 70], [185, 77], [190, 79]];
    const cloud = (o = {}) => sq(3.6, 0.8, 6.4, [146, 196], [44, 85], { xlabel: "height (cm)", ylabel: "weight (kg)", xt: [150, 160, 170, 180, 190], yt: [50, 60, 70, 80], scatter: people.map(([x, y]) => ({ x, y, c: 0 })), ...o });
    const P6 = cloud({ fns: [seg(148, 63.75 - 22.33 * 0.802, 194, 63.75 + 23.67 * 0.802, { dash: true, tone: "green" })],
      arrows: [A(193.6, 82.4, null, "green", [170.3, 63.75]), A(168.2, 66.4, null, "rose", [170.3, 63.75])], pts: [{ x: 170.3, y: 63.75, tone: "amber", r: 6 }] });
    // MNIST: share of pixel spread kept vs number of principal components (approximate)
    const K = [[0, 0], [1, 0.097], [2, 0.168], [5, 0.33], [10, 0.49], [20, 0.64], [50, 0.83], [100, 0.915], [150, 0.95], [200, 0.966], [300, 0.986], [400, 0.993]];
    const kept = (x) => { for (let i = 1; i < K.length; i++) if (x <= K[i][0]) return K[i - 1][1] + ((K[i][1] - K[i - 1][1]) * (x - K[i - 1][0])) / (K[i][0] - K[i - 1][0]); return NaN; };
    const svp = (cx, title, fns, arrows) => sq(cx, 1.5, 4.9, r5, r5, { title, fns: [...ring(1, r5, { tone: "slate", dash: true }), ...fns], arrows });
    const R = [[5, 5, 4, 1, 1], [4, 5, 5, 2, 1], [1, 2, 1, 5, 4], [2, 1, 1, 4, 5]], R2 = [[4.5, 5, 4.5, 1.3, 0.8], [4.5, 5, 4.5, 1.7, 1.2], [1.5, 1.5, 1.1, 4.5, 4.5], [1.4, 1.5, 1, 4.5, 4.5]];
    const users = ["user 1", "user 2", "user 3", "user 4"], films = ["Act 1", "Act 2", "Act 3", "Rom 1", "Rom 2"];
    BP.L("math-eigen", "Eigenvectors are the directions a matrix only stretches; PCA and SVD use them to find what matters in data.", [
      ["context", "Most arrows get turned", "Apply W = [[2, 1], [1, 2]] to [1, 0] and you get [2, 1]. The arrow changed length and direction.", {
        viz: [P1, lab(P1, 1, -0.38, "[1, 0]", { tone: "slate" }), lab(P1, -0.08, 0.75, "[0, 1]", { tone: "slate", anchor: "end", size: 13 }),
          M([7.6, 1.2, 11.6, 4.2], Wm, { title: "W" }), T(9.6, 5.1, "both arrows turn", { size: 18, tone: "slate" })] },
        { see: "Grey arrows are the inputs, coloured the outputs. [1, 0] lies flat but comes out as [2, 1], tilted up. [0, 1] comes out as [1, 2], tilted right. W stretches and turns them both.",
          tip: "Keep this matrix in mind: the next steps find its special directions." }],
      ["concept", "Eigenvectors only stretch", "A few directions don't turn at all. W·[1, 1] = [3, 3] = 3·[1, 1]: same line, three times as long. That's an eigenvector.", {
        viz: [P2, lab(P2, 0.88, 1.12, "v = [1, 1]", { tone: "slate", anchor: "end" }), lab(P2, 2.9, 3.05, "Wv = [3, 3]", { tone: "green", anchor: "end" }),
          T(9.6, 2.3, "W·[1, 1] = [2 + 1, 1 + 2]", { size: 20 }), T(9.6, 3.1, "= [3, 3] = 3 · [1, 1]", { size: 22, tone: "green" }), T(9.6, 4.2, "λ = 3", { size: 32, tone: "green" })] },
        { see: "v = [1, 1] (grey) sits on the dashed diagonal. W sends it to [3, 3] (green), still on that line, just 3 times as long. Compare [1, 0], which W turned to [2, 1] (orange).",
          tip: "\"Eigen\" is German for \"own\": these are the matrix's own directions." }],
      ["concept", "Eigenvalues are the stretch", "Each eigenvector has a number λ: how much W stretches it. Along [1, 1], λ = 3. Along [1, −1], λ = 1: W leaves it alone.", {
        viz: [P3, lab(P3, 2.9, 3.05, "Wv₁ = 3v₁", { tone: "green", anchor: "end" }), lab(P3, 1.15, -0.7, "Wv₂ = v₂ = [1, −1]", { tone: "blue", anchor: "start" }),
          { type: "bars", box: [7.4, 0.9, 12.6, 6.4], title: "eigenvalues of W", max: 3.5, items: [{ label: "λ₁ along [1, 1]", v: 3, tone: "green" }, { label: "λ₂ along [1, −1]", v: 1, tone: "blue" }] }] },
        { see: "Two dashed eigen-lines at right angles. Along v₁ the arrow grows from [1, 1] to [3, 3] (λ = 3). Along v₂, W·[1, −1] = [2 − 1, 1 − 2] = [1, −1]: no change, so λ = 1.",
          tip: "Any arrow is a mix of v₁ and v₂. [1, 0] = ½v₁ + ½v₂, so W gives ½·3v₁ + ½·1v₂ = [2, 1], the turned arrow from step 1." }],
      ["insight", "A circle becomes an ellipse", "Push every point of the unit circle through W. You get an ellipse whose long axis is 3 along [1, 1] and short axis 1 along [1, −1].", {
        viz: [P4, lab(P4, 1.95, 2.45, "×3", { tone: "green", anchor: "end", size: 16 }), lab(P4, 0.85, -1.05, "×1", { tone: "blue", anchor: "start", size: 16 }),
          lab(P4, -0.5, 0.15, "circle", { tone: "slate" }), lab(P4, -2.3, -2.75, "after W", { tone: "orange" }),
          T(9.8, 2.4, "circle → W → ellipse", { size: 22 }), T(9.8, 3.3, "long axis: λ₁ = 3 along [1, 1]", { size: 17, tone: "green" }), T(9.8, 4.0, "short axis: λ₂ = 1 along [1, −1]", { size: 17, tone: "blue" })] },
        { see: "The dashed circle holds every arrow of length 1. After W they form the orange ellipse. Its axes point exactly along the eigenvectors, and their half-lengths are the eigenvalues 3 and 1.",
          tip: "Symmetric matrices, like the covariance matrix next, always have eigenvectors at right angles. That's what makes PCA work." }],
      ["concept", "Covariance: how data spreads", "Plot 12 people's height and weight. The covariance matrix C sums up the cloud: each feature's spread, and whether they rise together.", {
        viz: [cloud(), { type: "heat", box: [7.4, 1.0, 12.8, 5.6], rows: ["height", "weight"], cols: ["height", "weight"], vals: [[136, 107], [107, 89]], fmt: 0, tone: "violet", hi: [[0, 1], [1, 0]], title: "covariance C" },
          T(10.4, 6.15, "107 > 0: they rise together", { size: 15, tone: "violet" })] },
        { see: "Each blue dot is a person; taller ones are heavier, so the cloud runs up a diagonal. In C, 136 and 89 are the spreads of height and weight, and the outlined 107 says they move together.",
          tip: "Diagonal of C = each feature's variance. Off-diagonal = covariance between pairs. Divide by the spreads to get correlation (here 0.97)." }],
      ["fix", "PCA: the direction of most spread", "The eigenvectors of C are the cloud's main directions. PC1 (λ₁ = 222) runs along the cloud; PC2 (λ₂ = 2.9) barely varies.", {
        viz: [P6, lab(P6, 191, 83.6, "PC1", { tone: "green", anchor: "end" }), lab(P6, 167.6, 67.6, "PC2", { tone: "rose", anchor: "end" }),
          { type: "bars", box: [7.4, 0.9, 12.8, 6.4], title: "share of the spread", unit: "%", max: 100, fmt: 1, items: [{ label: "PC1 (λ = 222)", v: 98.7, tone: "green" }, { label: "PC2 (λ = 2.9)", v: 1.3, tone: "rose" }] }] },
        { see: "From the mean (amber), the green arrow points along the cloud and the short red one across it, each 2 standard deviations long. PC1 holds 98.7% of the spread, so one number per person keeps almost everything.",
          tip: "Always centre (and usually scale) features before PCA, or the feature with the biggest units wins." }],
      ["concept", "PCA shrinks big data", "Digit images have 784 pixels. Keep the top 150 principal components and you keep about 95% of the spread in a fifth of the numbers.", {
        viz: [{ type: "plot", box: F, x: [0, 400], y: [0, 1], xt: [0, 50, 100, 150, 200, 300, 400], yt: [0.5, 0.95], xlabel: "components kept (of 784)", ylabel: "spread kept",
          fns: [{ f: kept, tone: "teal", area: true }], vlines: [{ x: 150, tone: "orange" }], hlines: [{ y: 0.95, label: "95%", tone: "orange" }],
          pts: [{ x: 10, y: 0.49, label: "10 → 49%", tone: "slate" }, { x: 150, y: 0.95, label: "150 → 95%" }] }] },
        [["Size", "784 → 150", "good"], ["Spread kept", "≈ 95%", "good"]],
        { see: "The curve rises fast: the first 10 components already hold about half the spread. By 150 it reaches 95% and then flattens, so the remaining 634 directions add little.",
          tip: "PCA is also great for plotting: squash embeddings to 2 numbers and draw them to see clusters." }],
      ["concept", "SVD: any matrix, three moves", "Singular value decomposition splits any matrix, even a non-square one, into rotate → stretch → rotate: A = U · Σ · Vᵀ.", {
        viz: [svp(1.7, "x on a circle", [], [A(0.71, 0.71, null, "orange"), A(-0.71, 0.71, null, "blue")]),
          svp(4.9, "Vᵀ: rotate −45°", [], [A(1, 0, null, "orange"), A(0, 1, null, "blue")]),
          svp(8.1, "Σ: stretch 3 and 1", flat(r5), [A(3, 0, null, "orange"), A(0, 1, null, "blue")]),
          svp(11.3, "U: rotate +45°", ell(r5), [A(2.12, 2.12, null, "orange"), A(-0.71, 0.71, null, "blue")]),
          T(6.5, 5.7, "A = U · Σ · Vᵀ", { size: 26 }), T(6.5, 6.3, "here A = W = [[2, 1], [1, 2]], so Σ holds 3 and 1", { size: 15, tone: "slate" })] },
        { see: "Left to right: two arrows on the unit circle, turned flat by Vᵀ, stretched 3× and 1× by Σ, then turned back by U. The last picture is exactly the ellipse W made in one go.",
          tip: "Eigenvectors need a square matrix; SVD works on any table, like 1M users × 10k films." }],
      ["insight", "Keep the big pieces", "4 users rated 5 films. SVD finds 4 singular values: 13.4, 7.1, 1.7, 0.8. Keep the top 2 and the rebuilt table is within 0.6 of every rating.", {
        viz: [{ type: "heat", box: [0, 1.0, 4.7, 5.4], rows: users, cols: films, vals: R, fmt: 0, max: 5, tone: "orange", title: "real ratings" },
          { type: "bars", box: [5.0, 1.0, 8.1, 5.8], title: "singular values", items: [{ label: "σ₁", v: 13.4, tone: "green" }, { label: "σ₂", v: 7.1, tone: "green" }, { label: "σ₃", v: 1.7, tone: "slate" }, { label: "σ₄", v: 0.8, tone: "slate" }] },
          { type: "heat", box: [8.3, 1.0, 13, 5.4], rows: users, cols: films, vals: R2, fmt: 1, max: 5, tone: "green", title: "rebuilt from σ₁, σ₂" }] },
        [["Numbers stored", "10B → 51M", "good"]],
        { see: "Users 1–2 love action films, users 3–4 love romance. The two big singular values capture exactly those two tastes, so the rebuilt table (right) matches the real one (left) to within 0.6.",
          tip: "At scale, 1M users × 10k films with k = 50 stores 51M numbers instead of 10B. LoRA fine-tunes LLMs with the same low-rank idea." }],
    ], "Intermediate");
  }

  // ================================================================ DERIVATIVES
  {
    const x2 = (x) => x * x, Lw = (w) => (2 * w - 6) ** 2;
    const Pd = (o = {}) => ({ type: "plot", box: F, x: [-2.6, 2.6], y: [-0.6, 6.6], xt: [-2, -1, 1, 2], yt: [1, 2, 3, 4, 5, 6], ...o,
      fns: [{ f: x2, tone: "teal", label: "y = x²", lx: -2.5 }, ...(o.fns || [])] });
    const P2 = Pd({ fns: [seg(0.55, -0.35, 2.5, 5.5, { tone: "orange", dash: true, label: "slope 3", lx: 2.4 })], arrows: [A(2, 1, null, "slate", [1, 1]), A(2, 4, null, "slate", [2, 1])],
      pts: [{ x: 1, y: 1, label: "(1, 1)", left: true }, { x: 2, y: 4, label: "(2, 4)", left: true }] });
    const sec = (s, tone, dash = true) => seg(0.3, 1 - 0.7 * s, 2.3, 1 + 1.3 * s, { tone, dash });
    const PL = (o = {}, tl = "slope −16") => ({ type: "plot", box: F, x: [0, 5], y: [0, 38], xt: [1, 2, 3, 4, 5], yt: [4, 16, 36], xlabel: "weight w", ylabel: "loss L", ...o,
      fns: [{ f: Lw, tone: "teal", area: true, label: "L = (2w − 6)²", lx: 0.15 }, tan(Lw, 1, -16, 0.45, { tone: "rose", label: tl, lx: 1.45 }), ...(o.fns || [])] });
    const steps = []; for (let k = 0, w = 1; k < 10; k++, w = 0.92 * w + 0.24) steps.push([w, Lw(w)]);
    BP.L("math-derivatives", "Slopes and derivatives: how fast something changes, and why the bottom of a curve is where the slope is zero.", [
      ["context", "How fast is it changing?", "A derivative answers one question: if I nudge the input a little, how much does the output move? Training asks this about every weight.", {
        viz: [Pd({ pts: [{ x: -2, y: 4, label: "(−2, 4)" }, { x: -1, y: 1, label: "(−1, 1)" }, { x: 0, y: 0, label: "(0, 0)", tone: "green" }, { x: 1, y: 1, label: "(1, 1)", left: true }, { x: 2, y: 4, label: "(2, 4)", left: true }] })] },
        { see: "The curve y = x² with five points on it. On the left it falls steeply, at (0, 0) it's flat, and on the right it climbs. The derivative measures that steepness at each point.",
          tip: "In ML the curve is usually the loss: how wrong the model is for each setting of a weight." }],
      ["concept", "Slope = rise over run", "Between two points, slope is how far you go up divided by how far you go across. From (1, 1) to (2, 4): 3 ÷ 1 = 3.", {
        viz: [P2, lab(P2, 1.5, 0.55, "run 1", { tone: "slate" }), lab(P2, 2.08, 2.4, "rise 3", { tone: "slate", anchor: "start" })] },
        { see: "The grey arrows go 1 across and 3 up between the two points. The dashed orange line through both, called a secant, has slope 3: the average steepness between x = 1 and x = 2.",
          tip: "Negative slope means going downhill as you move right; zero means flat." }],
      ["concept", "Shrink the run", "Move the second point closer to (1, 1). Run 1 gives slope 3, run 0.5 gives 2.5, run 0.1 gives 2.1. The slopes close in on 2.", {
        viz: [{ type: "plot", box: [0.2, 0.8, 7.0, 6.4], x: [0.3, 2.3], y: [0, 5], xt: [0.5, 1, 1.5, 2], yt: [1, 2, 3, 4], fns: [{ f: x2, tone: "teal" }, sec(3, "slate"), sec(2.5, "violet"), sec(2.1, "amber"), sec(2, "orange", false)],
          pts: [{ x: 1, y: 1, label: "(1, 1)", left: true }] },
          { type: "bars", box: [7.4, 0.9, 12.8, 6.4], title: "secant slope, closing in on 2", max: 3.2, fmt: 2, ref: { v: 2, tone: "orange" },
            items: [{ label: "run 1", v: 3, tone: "slate" }, { label: "run 0.5", v: 2.5, tone: "violet" }, { label: "run 0.1", v: 2.1, tone: "amber" }, { label: "run 0.01", v: 2.01, tone: "orange" }] }] },
        { see: "Each dashed line joins (1, 1) to a point a little further right. As that point slides in, the lines tilt down towards the solid orange one, and the bars drop towards 2. That limit is the derivative at x = 1.",
          tip: "Code can check a derivative the same way: (f(x + 0.0001) − f(x)) / 0.0001. It's called a numerical gradient check." }],
      ["concept", "The tangent line", "The line with that limiting slope just touches the curve: the tangent. At (1, 1) it is y = 2x − 1. Zoom in and curve and tangent become one.", {
        viz: [{ type: "plot", box: [0.2, 0.8, 6.8, 6.4], title: "y = x² and its tangent at x = 1", x: [-2.6, 2.6], y: [-0.6, 6.6], xt: [-2, -1, 1, 2], yt: [1, 2, 3, 4, 5, 6],
          fns: [{ f: x2, tone: "teal" }, seg(-0.2, -1.4, 2.6, 4.2, { tone: "orange", dash: true, label: "slope 2", lx: 2.2 })], pts: [{ x: 1, y: 1, label: "(1, 1)", left: true }] },
          { type: "plot", box: [7.2, 0.8, 12.8, 6.4], title: "zoomed in 25× around (1, 1)", x: [0.9, 1.1], y: [0.8, 1.2], xt: [0.9, 1, 1.1], yt: [0.9, 1, 1.1],
            fns: [{ f: x2, tone: "teal" }, seg(0.9, 0.8, 1.1, 1.2, { tone: "orange", dash: true })], pts: [{ x: 1, y: 1 }] }] },
        { see: "Left: the dashed tangent touches the curve at (1, 1) and has slope 2. Right: the same two lines zoomed in 25×. They are almost the same line, off by only 0.01 at the edges.",
          tip: "That's the whole idea of a derivative: close up, every smooth curve looks like a straight line, and the derivative is that line's slope." }],
      ["concept", "The rule for x²", "No need to zoom every time. For x², the slope at any x is 2x: −4 at x = −2, 0 at x = 0, 4 at x = 2.", {
        viz: [{ type: "plot", box: [0.2, 0.8, 6.5, 6.4], title: "y = x² with tangents", x: [-2.6, 2.6], y: [-0.6, 6.6], xt: [-2, -1, 1, 2], yt: [2, 4, 6],
          fns: [{ f: x2, tone: "teal" }, ...[-2, -1, 0, 1, 2].map((a) => tan(x2, a, 2 * a, 0.42, { tone: "orange", dash: false }))] },
          { type: "plot", box: [6.9, 0.8, 12.8, 6.4], title: "its slope: 2x", x: [-2.6, 2.6], y: [-4.8, 4.8], xt: [-2, -1, 1, 2], yt: [-4, -2, 2, 4],
            fns: [{ f: (x) => 2 * x, tone: "orange" }], pts: [-2, -1, 0, 1, 2].map((a) => ({ x: a, y: 2 * a, label: String(2 * a).replace("-", "−"), tone: a ? "orange" : "green" })) }] },
        { see: "Left: short orange tangents at x = −2, −1, 0, 1, 2, steep and falling on the left, flat at the bottom, steep and rising on the right. Right: their slopes plotted, −4, −2, 0, 2, 4, lie on the line 2x.",
          tip: "Other rules: x³ → 3x², xⁿ → n·xⁿ⁻¹, c·x → c, a constant → 0. f′(x), dy/dx and d/dx f all mean the derivative." }],
      ["insight", "The bottom has slope 0", "At a minimum the curve is flat. To go down, step against the slope: right if it's negative, left if it's positive.", {
        viz: (() => { const P = Pd({ fns: [tan(x2, -1.5, -3, 0.5, { tone: "amber" }), tan(x2, 0, 0, 0.6, { tone: "green" }), tan(x2, 1.5, 3, 0.5, { tone: "amber" })],
          arrows: [A(-0.75, 0.5625, null, "green", [-1.5, 2.25]), A(0.75, 0.5625, null, "green", [1.5, 2.25])], pts: [{ x: 0, y: 0, tone: "green", label: "slope 0: the bottom" }] });
          return [P, lab(P, -0.65, 3.4, "slope −3 → step right", { tone: "amber" }), lab(P, 0.65, 3.4, "slope 3 → step left", { tone: "amber" })]; })() },
        { see: "At x = −1.5 the slope is −3, so downhill is to the right; at x = 1.5 it is 3, so downhill is to the left. The green arrows step that way, towards x = 0 where the tangent is flat.",
          tip: "A hilltop also has slope 0. In ML we're usually happy as long as the loss stops going down." }],
      ["fix", "Slope of a real loss", "A one-weight model predicts 2·w; the right answer is 6. Loss L = (2w − 6)², slope L′ = 8w − 24. At w = 1 the slope is −16: raise w.", {
        viz: (() => { const P = PL({ fns: [tan(Lw, 4, 8, 0.5, { tone: "amber" })], pts: [{ x: 1, y: 16, label: "w = 1: L = 16", tone: "rose" }, { x: 3, y: 0, tone: "green" }, { x: 4, y: 4, tone: "amber" }] });
          return [P, lab(P, 3, 5.5, "w = 3: L = 0, slope 0", { tone: "green" }), lab(P, 4.58, 5.0, "slope 8", { tone: "amber", anchor: "start" })]; })() },
        { see: "The teal bowl is the loss for every w. At w = 1 the red tangent falls steeply (slope −16), at w = 4 the amber one rises (slope 8), and at w = 3 the loss is 0 and the curve is flat.",
          tip: "The slope shrinks near the bottom. That's why gradient descent naturally takes smaller steps as it gets close." }],
      ["insight", "One step of learning", "w ← w − 0.01 × slope. From w = 1: 1 + 0.16 = 1.16, and the loss drops from 16 to 13.5. Repeat and it keeps falling.", {
        viz: [PL({ path: { pts: steps, tone: "orange" }, pts: [{ x: 1, y: 16, label: "start: w = 1, L = 16", tone: "rose" }, { x: 3, y: 0, tone: "green", label: "goal: w = 3" }] }, null)] },
        [["Step size", "0.01"], ["Loss", "16 → 13.5", "good"]],
        { see: "The ball steps down the bowl: w = 1, 1.16, 1.31, 1.44 … 2.06, while the loss falls 16, 13.5, 11.5, 9.7 … 3.6. Steps get shorter as the slope flattens.",
          tip: "The 0.01 is the learning rate. Too small and training crawls; too big and it jumps past the bottom." }],
    ]);
  }

  // ================================================================ GRADIENTS
  {
    // the loss bowl L = w₁² + w₂², seen from above as rings of equal loss (L = 1, 4, 10)
    const rings = (xr) => [...ring(1, xr, { tone: "slate" }), ...ring(2, xr, { tone: "slate" }), ...ring(Math.sqrt(10), xr, { tone: "amber" })];
    const t4 = [-3, -2, -1, 1, 2, 3];
    const bowl = (cx, xr, o = {}) => sq(cx, 0.8, 6.4, xr, [-4, 4], { xt: t4, yt: t4, ...o, fns: [...rings(xr), ...(o.fns || [])] });
    const walk = (k, n) => Array.from({ length: n }, (_, i) => [3 * k ** i, k ** i]);
    const P1 = bowl(3.4, [-4, 4], { pts: [{ x: 0, y: 0, tone: "green" }, { x: 3, y: 1 }] });
    const ringLabels = (P) => [lab(P, 0, 1.12, "L = 1", { size: 12, tone: "slate" }), lab(P, 0, 2.12, "L = 4", { size: 12, tone: "slate" }), lab(P, 0, 3.28, "L = 10", { size: 12, tone: "amber" })];
    const slice = (box, title, xl, g, a, s, h) => ({ type: "plot", box, title, x: [-4, 4], y: [0, 18], xt: t4, yt: [5, 10, 15], xlabel: xl,
      fns: [{ f: g, tone: "teal" }, tan(g, a, s, h, { tone: "rose", label: "slope " + s, lx: a - h + 0.05 })], pts: [{ x: a, y: 10, label: "L = 10", left: true }] });
    const P3 = bowl(3.6, [-4, 5.2], { pts: [{ x: 3, y: 1 }],
      arrows: [A(-2.12, 2.12, null, "rose", [-1.41, 1.41]), A(0, -3, null, "rose", [0, -2]), A(-1.5, 0, null, "rose", [-1, 0]), A(3, -3.67, null, "rose", [2, -2.45]),
        A(4.5, 1.5, "∇L", "rose", [3, 1]), A(1.5, 0.5, null, "green", [3, 1])] });
    const P4 = bowl(3.4, [-4, 4], { path: { pts: walk(0.8, 12), tone: "orange" } });
    const r5 = [-5, 5], lr = (cx, title, pts, tone) => sq(cx, 1.4, 5.8, r5, r5, { title, fns: rings(r5), path: { pts, tone } });
    const bump = (x) => 0.1 * x ** 4 - x * x + 0.4 * x + 3, dbump = (x) => 0.4 * x ** 3 - 2 * x + 0.4;
    const roll = (x, n, g = dbump, eta = 0.08, f = bump) => { const out = []; for (let i = 0; i < n; i++, x -= eta * g(x)) out.push([x, f(x)]); return out; };
    const bumpy = (o = {}) => ({ type: "plot", x: [-3.3, 3.4], y: [-1.3, 5], xt: [-3, -2, -1, 1, 2, 3], yt: [1, 2, 3, 4], fns: [{ f: bump, tone: "teal" }], ...o });
    // the saddle L = w₁² − w₂²: level curves are hyperbolas
    const hyp = (c, tone, xr) => { const st = ((xr[1] - xr[0]) / 160) * 1.01, g = (x) => (c > 0 && Math.abs(x) < Math.sqrt(c) - st ? NaN : Math.sqrt(Math.max(0, x * x - c)));
      return [{ f: g, tone }, { f: (x) => -g(x), tone }]; };
    const r7 = [-3, 3], saddle = [[2.5, 0.05], [2, 0.06], [1.6, 0.072], [1.28, 0.086], [1.024, 0.104], [0.819, 0.124], [0.655, 0.149], [0.524, 0.179], [0.419, 0.215], [0.336, 0.258], [0.268, 0.31],
      [0.215, 0.372], [0.172, 0.446], [0.137, 0.535], [0.11, 0.642], [0.088, 0.77], [0.07, 0.924], [0.056, 1.109], [0.045, 1.331], [0.036, 1.597], [0.029, 1.917]];
    const P7 = sq(3.6, 0.8, 6.4, r7, [-2.5, 2.5], { xt: [-2, -1, 1, 2], yt: [-2, -1, 1, 2],
      fns: [...hyp(1, "amber", r7), ...hyp(4, "amber", r7), ...hyp(-1, "blue", r7), ...hyp(-4, "blue", r7), seg(-2.5, -2.5, 2.5, 2.5, { dash: true, tone: "slate" }), seg(-2.5, 2.5, 2.5, -2.5, { dash: true, tone: "slate" })],
      path: { pts: saddle, tone: "orange" }, pts: [{ x: 0, y: 0, tone: "rose" }] });
    BP.L("math-gradients", "Gradients point uphill on the loss landscape; gradient descent walks the other way to train a model.", [
      ["context", "Many knobs at once", "Real models have many weights, and the loss depends on all of them. Here two knobs, w₁ and w₂, give L = w₁² + w₂². At (3, 1) the loss is 10.", {
        viz: [P1, ...ringLabels(P1), lab(P1, 3, 1.45, "(3, 1)", { tone: "orange" }),
          T(9.8, 2.2, "L = w₁² + w₂²", { size: 26 }), T(9.8, 3.1, "at (3, 1):  9 + 1 = 10", { size: 20, tone: "amber" }), T(9.8, 3.9, "lowest: (0, 0) → 0", { size: 17, tone: "green" })] },
        { see: "The loss is a bowl seen from above: each ring joins the points with the same loss (1, 4 and 10). We stand at (3, 1) on the L = 10 ring; the bottom is the green dot at (0, 0).",
          tip: "A 7B-parameter LLM has 7 billion knobs. Same idea, just a bowl in 7 billion directions." }],
      ["concept", "Partial derivatives", "Wiggle one knob while holding the other still and measure the slope. That's a partial derivative: ∂L/∂w₁ = 2w₁ = 6, ∂L/∂w₂ = 2w₂ = 2.", {
        viz: [slice([0.3, 0.8, 6.4, 6.4], "move w₁ only (w₂ = 1)", "w₁", (x) => x * x + 1, 3, 6, 0.8), slice([6.8, 0.8, 12.9, 6.4], "move w₂ only (w₁ = 3)", "w₂", (x) => 9 + x * x, 1, 2, 1.2)] },
        { see: "Left: a slice through the bowl along w₁ with w₂ held at 1. At w₁ = 3 the red tangent has slope 6. Right: the slice along w₂ with w₁ held at 3. At w₂ = 1 the slope is only 2.",
          tip: "The curly ∂ just means \"partial\": the slope along one direction only. Here w₁ matters 3× more than w₂ right now." }],
      ["concept", "The gradient points uphill", "Stack the partials into one vector: the gradient ∇L = [6, 2]. It points the steepest way up. −∇L points the steepest way down.", {
        viz: [P3, lab(P3, 1.5, 0.05, "−∇L", { tone: "green" }),
          T(9.9, 2.1, "∇L = [2w₁, 2w₂]", { size: 22 }), T(9.9, 2.9, "at (3, 1):  ∇L = [6, 2]", { size: 20, tone: "rose" }),
          T(9.9, 3.7, "−∇L = [−6, −2]: downhill", { size: 18, tone: "green" }), T(9.9, 4.4, "arrows drawn at ¼ length", { size: 14, tone: "slate" })] },
        { see: "At (3, 1) the red arrow ∇L points out of the bowl and the green −∇L points in, towards (0, 0). The small red arrows show the gradient elsewhere: always at right angles to the rings, pointing outwards.",
          tip: "The gradient's length is the steepness: near the bottom it shrinks towards zero." }],
      ["fix", "Walk downhill", "Gradient descent: w ← w − η · ∇L with η = 0.1. From (3, 1): (3, 1) − 0.1 · (6, 2) = (2.4, 0.8). Recompute and repeat.", {
        viz: [P4, ...ringLabels(P4),
          { type: "bars", box: [7.2, 0.9, 12.8, 6.4], title: "loss after each step", fmt: 1, items: [10, 6.4, 4.1, 2.6, 1.7, 1.1].map((v, i) => ({ label: "step " + i, v, tone: i ? "orange" : "amber" })) }] },
        { see: "The ball walks from (3, 1) to (2.4, 0.8), (1.92, 0.64) and on towards the centre, crossing the rings. Each step multiplies the loss by 0.64: 10, 6.4, 4.1, 2.6, 1.7, 1.1.",
          tip: "Real training uses the gradient from a mini-batch of examples, not the whole dataset. That's stochastic gradient descent (SGD)." }],
      ["tradeoff", "Learning rate: step size", "η sets how far each step goes. Too small and training crawls; too big and it jumps over the bottom and blows up.", {
        viz: [lr(2.2, "η = 0.01: crawls", walk(0.98, 11), "amber"), lr(6.5, "η = 0.1: steady", walk(0.8, 11), "green"), lr(10.8, "η = 1.1: blows up", [[3, 1], [-3.6, -1.2], [4.32, 1.44]], "rose"),
          T(2.2, 6.3, "10 steps: L 10 → 6.7", { size: 15, tone: "amber" }), T(6.5, 6.3, "10 steps: L 10 → 0.12", { size: 15, tone: "green" }), T(10.8, 6.3, "L 10 → 14.4 → 20.7", { size: 15, tone: "rose" })] },
        { see: "Same start, (3, 1), three step sizes. Left: 0.01 has crept only to (2.45, 0.82). Middle: 0.1 slides to the centre. Right: 1.1 leaps across to (−3.6, −1.2), then (4.32, 1.44), further out each time.",
          tip: "If your loss suddenly turns into NaN, try a smaller learning rate first. Schedules that warm up then decay η are standard." }],
      ["problem", "Bumpy landscapes", "Real losses have dips that aren't the lowest: local minima. Started on the right, descent settles at loss 1.37 and never finds the −0.41 on the left.", {
        viz: (() => { const P = bumpy({ box: F, xlabel: "weight", ylabel: "loss", path: { pts: roll(3.2, 12), tone: "orange" }, pts: [{ x: -2.33, y: -0.41, tone: "green" }, { x: 2.13, y: 1.37, tone: "amber" }] });
          return [P, lab(P, -2.33, -1.05, "global min: −0.41", { tone: "green" }), lab(P, 2.13, 0.85, "stuck: local min 1.37", { tone: "amber" })]; })() },
        { see: "The ball starts at w = 3.2 and rolls into the right-hand dip, where the slope is 0. The hump around w = 0.2 hides the deeper dip on the left, and plain descent can't see past it.",
          tip: "In huge networks most local minima turn out to be almost as good as the global one. Momentum and noisy mini-batches also help roll past small dips." }],
      ["problem", "Saddle points", "L = w₁² − w₂² curves up along w₁ and down along w₂. At (0, 0) the slope is 0, but it isn't a minimum. Descent stalls there, then slides off.", {
        viz: [P7, lab(P7, 0.12, -0.35, "saddle", { tone: "rose", anchor: "start" }),
          { type: "bars", box: [7.4, 0.9, 12.8, 6.4], title: "gradient size by step", fmt: 2, hi: 2,
            items: [{ label: "step 0", v: 5.0, tone: "slate" }, { label: "5", v: 1.66, tone: "slate" }, { label: "10", v: 0.82, tone: "rose" }, { label: "15", v: 1.55, tone: "slate" }, { label: "20", v: 3.83, tone: "slate" }] }] },
        { see: "Amber curves rise away from the saddle, blue ones fall. The ball starts at (2.5, 0.05), creeps towards (0, 0) as the gradient shrinks to 0.82, then escapes down along w₂ as it grows again.",
          tip: "In networks with millions of weights, saddle points are far more common than bad local minima. Momentum helps push through the flat part." }],
      ["concept", "Convex vs non-convex", "A convex loss is one bowl: any downhill path ends at the best answer. Neural-network losses are non-convex: where you start decides where you end.", {
        viz: [{ type: "plot", box: [0.2, 0.8, 6.4, 6.4], title: "convex: one bottom", x: [-3, 3], y: [0, 9], xt: [-2, -1, 1, 2], yt: [2, 4, 6, 8], fns: [{ f: (x) => x * x, tone: "teal" }],
          path: { pts: roll(2.8, 10, (x) => 2 * x, 0.15, (x) => x * x), tone: "green" } },
          bumpy({ box: [6.8, 0.8, 12.8, 6.4], title: "non-convex: start at 0.6 → local min", path: { pts: roll(0.6, 30), tone: "orange" }, pts: [{ x: -2.33, y: -0.41, tone: "green" }] })] },
        { see: "Left: on the single bowl the ball reaches the bottom from anywhere. Right: started at w = 0.6, just right of the hump, it rolls into the shallow dip, while the green global minimum sits on the other side.",
          tip: "Linear and logistic regression are convex. That's why neural nets care about weight initialisation and random seeds, and linear models don't." }],
      ["insight", "Training is this loop", "Predict, measure the loss, compute the gradient, step downhill, repeat. Every neural network on earth trains this way.", {
        viz: [{ type: "seq", box: [0.3, 0.8, 12.7, 2.4], chain: true, pulse: true, items: [{ t: "mini-batch", sub: "32 examples", tone: "teal" }, { t: "forward", sub: "predict", tone: "blue" },
          { t: "loss", sub: "how wrong", tone: "rose" }, { t: "∇L", sub: "backprop", tone: "violet" }, { t: "w − η·∇L", sub: "update", tone: "orange" }] },
          { type: "plot", box: [0.6, 2.9, 12.4, 6.4], x: [0, 100], y: [0, 2.5], xt: [0, 25, 50, 75, 100], yt: [1, 2], xlabel: "training steps (thousands)", ylabel: "loss",
            fns: [{ f: (s) => 0.1 + 2.2 * Math.exp(-s / 14), tone: "orange", area: true }], pts: [{ x: 0, y: 2.3, label: "2.3" }, { x: 100, y: 0.1, label: "0.1", left: true, tone: "green" }] }] },
        [["Steps", "100,000s"], ["Loss", "2.3 → 0.1", "good"]],
        { see: "Top: one loop, from a batch of 32 examples to a weight update. Bottom: running that loop 100,000 times drives the loss down from 2.3 to about 0.1.",
          tip: "Adam, the most popular optimizer, is this loop plus a per-weight step size and momentum." }],
    ], "Intermediate");
  }

  // ================================================================ CHAIN RULE
  {
    const Lw = (w) => (2 * w - 6) ** 2;
    const fwd = (o = {}) => ({ type: "seq", box: [0.6, 0.9, 12.4, 2.7], chain: true, ...o });
    const G = (items, arcs, o = {}) => ({ type: "seq", box: [0.6, 0.8, 12.4, 4.4], items, arcs, ...o });
    const gItems = (subs, tones = {}) => ["x = 1", "y = 3", "q = x + y", "z = −2", "f = q · z"].map((t, i) => ({ t, sub: subs[i], tone: tones[i] || (i === 2 || i === 4 ? "violet" : "teal") }));
    BP.L("math-chain-rule", "When functions are chained, their slopes multiply. That one rule is backpropagation.", [
      ["context", "Functions in a chain", "Models are functions inside functions. Here x goes into u = 3x, and u goes into y = u². With x = 2: u = 6, y = 36.", {
        viz: [fwd({ pulse: true, items: [{ t: "x = 2", tone: "teal" }, { t: "u = 3x = 6", tone: "blue" }, { t: "y = u² = 36", tone: "violet" }] }),
          { type: "plot", box: [2.5, 3.0, 10.5, 6.4], x: [0, 2.5], y: [0, 60], xt: [1, 2], yt: [12, 36], xlabel: "x", ylabel: "y",
            fns: [{ f: (x) => 9 * x * x, tone: "violet", label: "y = (3x)² = 9x²", lx: 1.25 }], pts: [{ x: 2, y: 36, label: "x = 2 → y = 36", left: true }] }] },
        { see: "Top: the number 2 flows through two links: the first triples it to 6, the second squares it to 36. Bottom: the whole chain is one curve, y = 9x², passing through (2, 36).",
          tip: "Every layer of a network is one link in the chain: x → layer 1 → layer 2 → … → loss." }],
      ["concept", "Multiply the slopes", "The slope of the whole chain is the product of each link's slope: dy/dx = dy/du · du/dx = 12 · 3 = 36.", {
        viz: [fwd({ items: [{ t: "du/dx = 3", tone: "blue" }, { t: "dy/du = 2u = 12", tone: "violet" }, { t: "dy/dx = 36", sub: "3 × 12", tone: "orange", hi: true }] }),
          { type: "plot", box: [0.2, 3.0, 4.3, 6.4], title: "u = 3x: slope 3", x: [0, 3], y: [0, 9], xt: [1, 2], yt: [3, 6], fns: [{ f: (x) => 3 * x, tone: "blue" }], pts: [{ x: 2, y: 6 }] },
          { type: "plot", box: [4.5, 3.0, 8.6, 6.4], title: "y = u²: slope 12 at u = 6", x: [3, 9], y: [0, 81], xt: [6], yt: [36], fns: [{ f: (u) => u * u, tone: "violet" }, tan((u) => u * u, 6, 12, 1.5, { tone: "orange" })], pts: [{ x: 6, y: 36 }] },
          { type: "plot", box: [8.8, 3.0, 12.9, 6.4], title: "y = 9x²: slope 36 at x = 2", x: [0, 3], y: [0, 81], xt: [1, 2], yt: [36], fns: [{ f: (x) => 9 * x * x, tone: "teal" }, tan((x) => 9 * x * x, 2, 36, 0.5, { tone: "orange" })], pts: [{ x: 2, y: 36 }] }] },
        { see: "Each small plot is one link with its tangent at our point: slope 3 for u = 3x, slope 12 for y = u² at u = 6. The whole chain, y = 9x², has slope 36 at x = 2, which is 3 × 12.",
          tip: "Check: y = 9x² gives dy/dx = 18x = 36 at x = 2. Each link's slope is local: it only needs its own input. That's what makes the rule cheap." }],
      ["concept", "Like gears", "Nudge x by 0.01 and watch the nudge grow: ×3 after the first link (0.03), ×12 after the second (0.36). 0.36 ÷ 0.01 = 36.", {
        viz: [fwd({ pulse: true, items: [{ t: "x: 2 → 2.01", sub: "+0.01", tone: "teal" }, { t: "u: 6 → 6.03", sub: "+0.03  (×3)", tone: "blue" }, { t: "y: 36 → 36.36", sub: "+0.36  (×12)", tone: "violet" }] }),
          { type: "bars", box: [2.5, 3.4, 10.5, 6.4], title: "size of the nudge", fmt: 2, items: [{ label: "x", v: 0.01, note: "+0.01", tone: "teal" }, { label: "u", v: 0.03, note: "+0.03", tone: "blue" }, { label: "y", v: 0.36, note: "+0.36", tone: "violet" }] }] },
        { see: "The nudge travels along the chain like meshing gears. It is tiny at x, three times bigger at u, and 36 times bigger by y, exactly the product of the slopes.",
          tip: "If one link has slope 0, the whole product is 0: nothing upstream can learn. Remember that for vanishing gradients." }],
      ["fix", "Worked example: one weight", "Prediction ŷ = w·x, loss L = (ŷ − 6)². With x = 2 and w = 1: ŷ = 2, L = 16. Chain the slopes: −8 × 2 = −16.", {
        viz: [{ type: "seq", box: [0.3, 0.9, 8.3, 2.7], chain: true, pulse: true, title: "forward", items: [{ t: "w = 1", tone: "teal" }, { t: "ŷ = w·x = 2", sub: "x = 2", tone: "blue" }, { t: "L = 16", sub: "(ŷ − 6)²", tone: "rose" }] },
          { type: "seq", box: [0.3, 3.4, 8.3, 5.4], chain: true, title: "backward: multiply local slopes", items: [{ t: "∂L/∂ŷ = −8", sub: "2(ŷ − 6)", tone: "rose" }, { t: "× ∂ŷ/∂w = 2", sub: "= x", tone: "blue" }, { t: "∂L/∂w = −16", tone: "orange", hi: true }] },
          { type: "plot", box: [8.7, 0.8, 12.9, 6.4], title: "L(w): slope −16 at w = 1", x: [0, 4], y: [0, 38], xt: [1, 2, 3], yt: [16, 36], xlabel: "w",
            fns: [{ f: Lw, tone: "teal" }, tan(Lw, 1, -16, 0.55, { tone: "rose" })], pts: [{ x: 1, y: 16, tone: "rose" }] }] },
        [["∂L/∂w", "−16"], ["Meaning", "raise w"]],
        { see: "Top: the forward pass gives ŷ = 2 and a loss of 16. Middle: going back, the loss's slope −8 times ŷ's slope 2 gives −16. Right: the tangent to the loss curve at w = 1 has exactly that slope.",
          tip: "Same −16 as the derivatives lesson, where we expanded the square by hand. The chain rule gets there without expanding." }],
      ["concept", "A computational graph", "Write a formula as tiny operations. Here f = (x + y) · z. Values flow forward: q = 1 + 3 = 4, then f = 4 × (−2) = −8.", {
        viz: [G(gItems(["", "", "= 4", "", "= −8"]), [{ a: 0, b: 2, w: 0.4, tone: "blue", label: "1" }, { a: 1, b: 2, w: 0.4, tone: "blue", label: "3" }, { a: 2, b: 4, w: 0.4, tone: "blue", label: "4" }, { a: 3, b: 4, w: 0.4, tone: "blue", label: "−2" }]),
          T(3.9, 5.5, "q = 1 + 3 = 4", { size: 22, tone: "blue" }), T(9.1, 5.5, "f = 4 × (−2) = −8", { size: 22, tone: "blue" })] },
        { see: "The arcs are the graph's wires, carrying values forward: x and y feed the + node to make q = 4; q and z feed the × node to make f = −8. Each node only knows its own small job.",
          tip: "PyTorch and JAX build this graph for you as your code runs." }],
      ["concept", "Backward: this is backprop", "Start at f with slope 1 and walk back. Each node multiplies the incoming slope by its local slope: × swaps its inputs, + copies.", {
        viz: [G(gItems(["∂f/∂x = −2", "∂f/∂y = −2", "∂f/∂q = −2", "∂f/∂z = 4", "start: 1"], { 0: "rose", 1: "rose", 2: "rose", 3: "rose", 4: "orange" }),
          [{ a: 0, b: 2, w: 0.4, tone: "rose", label: "−2" }, { a: 1, b: 2, w: 0.4, tone: "rose", label: "−2" }, { a: 2, b: 4, w: 0.4, tone: "rose", label: "−2" }, { a: 3, b: 4, w: 0.4, tone: "rose", label: "4" }]),
          T(6.5, 5.3, "× swaps:  ∂f/∂q = z = −2,   ∂f/∂z = q = 4", { size: 19, tone: "rose" }), T(6.5, 6.1, "+ copies:  ∂f/∂x = ∂f/∂y = ∂f/∂q = −2", { size: 19, tone: "rose" })] },
        { see: "The same wires now carry gradients back (red). The × node hands z the value of q (4) and hands q the value of z (−2). The + node copies −2 to both x and y.",
          tip: "Interview favourite: draw a tiny graph like this and backprop by hand. Add copies, multiply swaps." }],
      ["insight", "Backprop at scale", "A deep network is one long chain. One backward pass gives every weight its gradient, for about twice the cost of the forward pass.", {
        viz: [{ type: "net", box: [0.3, 0.8, 8.4, 6.4], layers: [3, 5, 5, 1], names: ["input", "layer 1", "layer 2", ""], outs: ["loss"], pulse: "back" },
          { type: "bars", box: [8.9, 0.9, 12.9, 6.4], title: "cost of one pass", items: [{ label: "forward", v: 1, note: "1×", tone: "blue" }, { label: "backward", v: 2, note: "≈ 2×", tone: "rose" }] }],
        panel: p("In PyTorch", "code", "loss = loss_fn(model(x), y)", "loss.backward()", "# fills .grad on every weight", "optimizer.step()") },
        [["Gradients", "every weight", "good"]],
        { see: "Red dots run from the loss back through each layer. At every layer the incoming gradient is multiplied by that layer's local slope and passed on, so all 45 weights get their gradient in one sweep.",
          tip: "Backprop is the chain rule plus reuse: each layer's product is computed once and shared, so it never repeats work." }],
      ["tradeoff", "Vanishing gradients", "Multiply many slopes below 1 and the product shrinks to almost 0. With 20 layers of slope 0.5, layer 1 gets 0.5²⁰ ≈ 0.000001.", {
        viz: [T(6.5, 1.2, "0.5 × 0.5 × … × 0.5  (20 times)  ≈  0.000001", { size: 20, tone: "rose" }),
          { type: "bars", box: [0.6, 1.6, 12.4, 6.4], title: "gradient reaching each layer", max: 0.5,
            items: [["layer 1", 0.00000095, "0.000001"], ["layer 4", 0.0000076, "0.000008"], ["layer 8", 0.00012, "0.0001"], ["layer 12", 0.002, "0.002"], ["layer 16", 0.031, "0.03"], ["layer 20", 0.5, "0.5"]]
              .map(([label, v, note], i) => ({ label, v, note, tone: i < 4 ? "rose" : i < 5 ? "amber" : "green" })) }] },
        { see: "The loss sits to the right of layer 20, which gets a healthy 0.5. Each layer back halves it again, so by layer 8 the bar is invisible and layer 1 gets about one millionth: its weights barely move.",
          tip: "Fixes: ReLU (slope 1 when active), residual connections (a slope-1 shortcut), and LayerNorm. The opposite, exploding gradients, is tamed with gradient clipping." }],
    ], "Intermediate");
  }
})();
