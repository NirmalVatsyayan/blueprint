/* Deep Learning · Computer Vision. */
(() => {
  const { n, e, f, p } = BP.S, W = BP.S.with;
  const v = (c, r, label, sub, x) => n(c, r, "object", label, sub, x);      // a value / cell
  const ly = (c, r, label, sub, x) => n(c, r, "layer", label, sub, x);      // a network layer
  const img = (c, r, label, sub, x = {}) => n(c, r, "object", label, sub, { icon: "scan", ...x }); // an image

  // ================================================================ DEEP LEARNING
  // Visual helpers for the deep-learning lessons (real nets, curves, heatmaps instead of boxes).
  const dlv = {
    F: [0.6, 0.8, 12.4, 6.4], L: [0, 0.8, 6.3, 6.4], R: [6.9, 0.8, 13, 6.4],
    txt: (c, r, text, o = {}) => ({ type: "text", at: [c, r], text, ...o }),
    sig: (z) => 1 / (1 + Math.exp(-z)),
    relu: (z) => Math.max(0, z),
    gelu: (z) => 0.5 * z * (1 + Math.tanh(Math.sqrt(2 / Math.PI) * (z + 0.044715 * z ** 3))),
  };

  {
    const T = dlv.txt;
    // the tiny worked example: x = 2 → h = w1·x → ŷ = w2·h, target 4
    const chain = (box, o = {}) => ({ type: "net", box, layers: [1, 1, 1], names: ["input x", "hidden h", "output ŷ"], outs: ["target 4"], ...o });
    const big = { type: "net", box: dlv.F, layers: [4, 6, 6, 3], names: ["input", "layer 1", "layer 2", "output"] };
    const CB = [2, 1.3, 11, 4.3];
    const lossW1 = (w) => (6 * w - 4) ** 2;
    BP.L("backprop", "How a network works out which way to nudge every weight.", [
      ["context", "Which knob to turn?", "Even this small network has 78 weights; real ones have billions. After a wrong guess, we need to know which way to nudge each one, and by how much.",
        { viz: [{ ...big, hot: [[0, 1], [1, 2], [2, 3], [3, 0]], pulse: "fwd" }] },
        { see: "One path through the network is lit: one weight's route from an input to the output. Backpropagation answers the same question for all 78 weights at once: if I raise this weight a little, does the loss go up or down?",
          tip: "The backward pass costs only about twice the forward pass, however many weights there are. That's why we can train models with billions of them." }],
      ["concept", "Forward pass", "Take the smallest possible network. Multiply through the layers: h = 0.5 × 2 = 1, then ŷ = 3 × 1 = 3. That's the guess.",
        { viz: [chain(CB, { vals: [[2], [1], [3]], pulse: "fwd" }), T(4.3, 2.4, "× w1 = 0.5", { size: 16 }), T(8.2, 2.4, "× w2 = 3", { size: 16 }),
          T(6.5, 5.2, "h = 0.5 × 2 = 1   →   ŷ = 3 × 1 = 3", { size: 20 })] },
        { see: "Three neurons in a row. The orange dots carry the input 2 left to right. The first wire multiplies by w1 = 0.5 to give h = 1, the second by w2 = 3 to give the guess ŷ = 3. The target is 4." }],
      ["concept", "Score it with a loss", "Squared error: (ŷ − y)² = (3 − 4)² = 1. Training means pushing this number towards zero.",
        { viz: [
          { type: "plot", box: [1.5, 0.8, 11.5, 6.4], x: [1, 7], y: [0, 9], fns: [{ f: (y) => (y - 4) ** 2, tone: "teal", area: true, label: "loss = (ŷ − 4)²", lx: 5.6 }],
            pts: [{ x: 3, y: 1, label: "ŷ = 3 → loss 1", tone: "rose" }, { x: 4, y: 0, label: "target", tone: "green" }], xt: [1, 2, 3, 4, 5, 6, 7], yt: [0, 3, 6, 9], xlabel: "guess ŷ", ylabel: "loss" }] },
        { see: "The curve is the loss for every possible guess: a bowl with its bottom at the target 4. Our guess of 3 sits at loss 1, on the left wall, so the guess needs to go up.",
          tip: "Squared error suits numbers like prices. For picking a class, networks use cross-entropy, which punishes confident wrong answers hard." }],
      ["concept", "The chain rule", "A weight's effect on the loss is the product of the local slopes along its path to the loss: −2 × 3 × 2 = −12.",
        { viz: [chain([2, 0.9, 11, 3.4], { vals: [[2], [1], [3]], outs: ["loss 1"] }), T(4.3, 1.76, "∂h/∂w1 = x = 2", { size: 15, tone: "violet" }), T(8.2, 1.76, "∂ŷ/∂h = w2 = 3", { size: 15, tone: "violet" }),
          { type: "seq", box: [1.5, 4.0, 11.5, 5.8], items: [{ t: "−2", sub: "∂L/∂ŷ = 2(ŷ − y)" }, { t: "× 3", sub: "∂ŷ/∂h = w2" }, { t: "× 2", sub: "∂h/∂w1 = x" }, { t: "= −12", sub: "∂L/∂w1", tone: "orange", hi: true }] }] },
        { see: "Each wire only knows its own slope: how much its output moves when its input moves. The second wire's slope is w2 = 3, the first wire's slope with respect to w1 is x = 2, and the loss's slope is 2(3 − 4) = −2. The chips multiply them into w1's total effect: −12.",
          tip: "Interview angle: the chain rule is the whole of backprop. The rest is bookkeeping to reuse shared factors." }],
      ["concept", "Gradients flow back", "Start at the loss and walk backwards, multiplying slopes: −2 at the output, −6 at the hidden layer, −12 for w1.",
        { viz: [chain(CB, { vals: [[2], [1], [3]], pulse: "back", names: ["input x", "∂L/∂h = −6", "∂L/∂ŷ = −2"] }),
          T(4.3, 2.4, "∂L/∂w1 = −12", { size: 16, tone: "rose" }), T(8.2, 2.4, "∂L/∂w2 = −2", { size: 16, tone: "rose" }),
          T(6.5, 5.2, "∂L/∂h = −2 × 3 = −6   →   ∂L/∂w1 = −6 × 2 = −12", { size: 19 })] },
        { see: "The red dots run right to left. The output's gradient −2 is multiplied by w2 = 3 to give −6 at h, then by x = 2 to give −12 for w1. w2's own gradient is −2 × h = −2. Negative means raising that weight lowers the loss.",
          tip: "Reuse is the trick: ∂L/∂h is computed once and shared by everything before it. That's what makes backprop fast instead of one pass per weight." }],
      ["fix", "Step downhill", "Move each weight against its gradient: w ← w − lr × grad. With lr = 0.01, w1 goes from 0.5 to 0.62 and the loss falls from 1 to 0.08.",
        { viz: [{ type: "plot", box: dlv.F, x: [0.35, 0.95], y: [0, 4], xt: [0.4, 0.5, 0.6, 0.7, 0.8, 0.9], yt: [0, 1, 2, 3, 4], xlabel: "w1", ylabel: "loss",
          fns: [{ f: lossW1, tone: "teal", area: true }, { f: (w) => (w > 0.41 && w < 0.59 ? 1 - 12 * (w - 0.5) : NaN), tone: "rose", dash: true, label: "slope −12", lx: 0.41 }],
          vlines: [{ x: 0.667, label: "best w1 ≈ 0.67", tone: "green" }],
          path: { pts: [[0.5, 1], [0.62, lossW1(0.62)], [0.654, lossW1(0.654)], [0.663, lossW1(0.663)]], tone: "orange" },
          pts: [{ x: 0.5, y: 1, label: "start: w1 = 0.5, loss 1" }] }] },
        [["Loss", "1 → 0.08", "good"], ["w1", "0.5 → 0.62"]],
        { see: "The curve is the loss for every value of w1, with w2 held at 3. The ball starts at 0.5, where the slope is −12 (dashed), and steps to 0.62, then 0.65, then 0.66. Steps shrink as the slope flattens near the bottom, where 6 × w1 = 4.",
          tip: "In the real update w2 moves too (3 → 3.02), so together the loss falls to about 0.07 after one step." }],
      ["concept", "Computational graph", "Frameworks record every operation as it runs, then replay the list backwards for you. That's what loss.backward() does.",
        { viz: [
          { type: "seq", box: [0.4, 0.8, 12.6, 3.1], title: "forward: record each operation", chain: true, pulse: true,
            items: [{ t: "× w1", sub: "2 → 1" }, { t: "ReLU", sub: "1 → 1" }, { t: "× w2", sub: "1 → 3" }, { t: "(ŷ − 4)²", sub: "3 → loss 1" }] },
          { type: "seq", box: [0.4, 3.8, 12.6, 6.1], title: "backward: replay in reverse", chain: true, pulse: true, tone: "rose",
            items: [{ t: "(ŷ − 4)²", sub: "grad −2" }, { t: "× w2", sub: "× 3 → −6" }, { t: "ReLU", sub: "× 1 → −6" }, { t: "× w1", sub: "× 2 → −12" }] }] },
        { see: "Top: the forward pass leaves a trail of four operations, each with its input and output. Bottom: the same list replayed in reverse. Each operation multiplies the incoming gradient by its own local slope (ReLU's slope is 1 because its input was positive).",
          tip: "PyTorch adds new gradients onto old ones. Call optimizer.zero_grad() every step, or gradients pile up across batches: a classic beginner bug." }],
      ["problem", "Memory cost", "Backward needs the values from the forward pass, so every layer's outputs stay in memory until the gradients are done. Bigger batches mean more of them.",
        { viz: [{ type: "bars", box: [0.8, 0.8, 12.2, 6.4], title: "GPU memory while training an image model (≈ 100 MB saved per image)", unit: " GB", fmt: 1,
          items: [{ label: "weights", v: 0.1, tone: "teal" }, { label: "gradients", v: 0.1, tone: "teal" }, { label: "batch 8", v: 0.8 }, { label: "batch 32", v: 3.2 }, { label: "batch 128", v: 12.8, tone: "rose" }] }] },
        [["Memory", "grows with depth × batch", "warn"]],
        { see: "The two green bars are the weights and their gradients: tiny. The blue and red bars are the saved layer outputs, about 100 MB per image, so they grow with the batch: 0.8 GB at 8 images, 12.8 GB at 128. That's usually what runs a GPU out of memory.",
          tip: "Gradient checkpointing keeps only some layer outputs and recomputes the rest during backward, trading about 30% extra compute for a lot less memory." }],
    ], "Intermediate");
  }

  {
    const { sig, relu, gelu } = dlv, T = dlv.txt;
    const layers = ["layer 1", "layer 2", "layer 3", "layer 4"];
    const grads = (vals, tone, title = "gradient reaching each layer") => ({ type: "bars", box: dlv.R, title, max: 1,
      items: [...layers.map((l, k) => ({ label: l, v: vals[k], note: String(vals[k]), tone })), { label: "loss", v: 1, note: "1", tone: "slate" }] });
    BP.L("activations", "The bends that make depth useful, and starting weights that keep signals alive.", [
      ["problem", "Lines stack into a line", "Without a bend between layers, a 3x layer followed by a 2x layer is just one 6x layer. Depth adds nothing.",
        { viz: [
          { type: "plot", box: dlv.L, x: [-1, 1], y: [-6, 6], xt: [-1, 0, 1], yt: [-6, 0, 6], xlabel: "no activation: still a line",
            fns: [{ f: (x) => 3 * x, tone: "blue", label: "layer 1: 3x", lx: 1 }, { f: (x) => 6 * x, tone: "rose", label: "layer 2: 6x", lx: 0.92 }] },
          { type: "plot", box: dlv.R, x: [-2, 2], y: [-0.3, 1.4], xt: [-1, 0, 1], yt: [0, 1], xlabel: "with ReLU: a bump",
            fns: [{ f: (x) => relu(x + 1) - 2 * relu(x) + relu(x - 1), tone: "orange", label: "3 ReLU neurons", lx: 0.35 }] }] },
        { see: "Left: two stacked linear layers give 6x, just a steeper straight line. Right: three ReLU neurons, max(0, x + 1) − 2·max(0, x) + max(0, x − 1), already make a bump. Enough bumps can trace any curve, which is why every layer needs an activation." }],
      ["concept", "Sigmoid and tanh", "Sigmoid squeezes any number into 0 to 1; tanh squeezes into −1 to 1. Early networks used them everywhere.",
        { viz: [{ type: "plot", box: dlv.F, x: [-5, 5], y: [-1.2, 1.25], xt: [-4, -2, 0, 2, 4], yt: [-1, 0, 0.5, 1], xlabel: "z (weighted sum)",
          fns: [{ f: sig, tone: "blue" }, { f: Math.tanh, tone: "violet", label: "tanh", lx: -3.2 }],
          pts: [{ x: -4, y: sig(-4), label: "σ(−4) = 0.02" }, { x: 0, y: 0.5, label: "σ(0) = 0.5", left: true }, { x: 1, y: Math.tanh(1), label: "tanh(1) = 0.76", left: true, tone: "violet" }] },
          T(10.6, 1.98, "sigmoid", { size: 15, tone: "blue" })] },
        { see: "Both curves are S-shaped. Sigmoid (blue) maps big negatives near 0 and big positives near 1, passing 0.5 at zero. Tanh (purple) does the same between −1 and 1. Far from zero both go flat, and flat means no slope." }],
      ["problem", "Vanishing gradients", "Sigmoid's slope is at most 0.25. Backprop multiplies one slope per layer, so after 4 layers 0.004 of the signal is left, and after 10 about a millionth.",
        { viz: [
          { type: "plot", box: dlv.L, x: [-6, 6], y: [0, 0.3], xt: [-4, 0, 4], yt: [0, 0.25], xlabel: "z",
            fns: [{ f: (z) => sig(z) * (1 - sig(z)), tone: "blue", area: true, label: "sigmoid's slope", lx: 1.4 }], hlines: [{ y: 0.25, label: "max 0.25", tone: "rose" }] },
          grads([0.004, 0.016, 0.06, 0.25], "rose")] },
        [["After 10 layers", "0.25¹⁰ ≈ 0.000001", "bad"]],
        { see: "Left: the slope of sigmoid peaks at 0.25 and is nearly 0 at the flat ends. Right: the gradient arriving at each layer, starting from 1 at the loss. Each layer multiplies by at most 0.25, so layer 1 gets 0.004 and barely learns.",
          tip: "Flat ends are the worst part: once a sigmoid saturates near 0 or 1 its slope is nearly 0, and the neuron stops learning." }],
      ["fix", "ReLU", "ReLU(z) = max(0, z). Its slope is exactly 1 for positive inputs, so gradients pass through deep stacks intact.",
        { viz: [
          { type: "plot", box: dlv.L, x: [-3, 3], y: [-0.3, 3], xt: [-2, 0, 2], yt: [0, 1, 2, 3], xlabel: "z",
            fns: [{ f: relu, tone: "orange", label: "ReLU", lx: 1.6 }, { f: (z) => (z < 0 ? 0 : 1), tone: "blue", dash: true, label: "slope: 0 or 1", lx: -2.9 }] },
          grads([1, 1, 1, 1], "green")] },
        { see: "Left: ReLU is flat at 0 for negatives and a 45° line for positives, so its slope (dashed) is either 0 or exactly 1. Right: with ReLU in every layer, the gradient reaches layer 1 at full strength. It is also cheap: one comparison with zero.",
          tip: "ReLU made deep networks practical around 2012. AlexNet reported it trained several times faster than tanh." }],
      ["problem", "Dead neurons", "If a ReLU's input is negative for every example, its slope is 0 forever and it never learns again.",
        { viz: [
          { type: "plot", box: dlv.L, x: [-3, 3], y: [-0.4, 3], xt: [-2, 0, 2], yt: [0, 1, 2, 3], xlabel: "z",
            fns: [{ f: relu, tone: "slate" }], scatter: [{ x: -2.5, y: 0, c: 4 }, { x: -1.9, y: 0, c: 4 }, { x: -1.4, y: 0, c: 4 }, { x: -0.6, y: 0, c: 4 }],
            pts: [{ x: -1, y: 0, label: "every z < 0: output 0, slope 0", tone: "rose" }] },
          { type: "net", box: dlv.R, layers: [4, 6, 6, 3], names: ["in", "layer 1", "layer 2", "out"], drop: [[1, 1], [1, 4], [2, 2]], pulse: "fwd" }] },
        { see: "Left: this neuron's inputs (red dots) all land on the flat part of ReLU, so it outputs 0 and passes back a 0 gradient. Right: three such dead neurons are crossed out; no signal or gradient flows through them, so nothing can revive their weights.",
          tip: "Leaky ReLU keeps a tiny slope (like 0.01) for negative inputs, so a dead neuron can recover. A too-high learning rate often kills many neurons at once." }],
      ["concept", "GELU", "GELU is a smooth ReLU: it gently lets small negative values through. Transformers like BERT and GPT use it.",
        { viz: [{ type: "plot", box: dlv.F, x: [-3, 3], y: [-0.8, 3], xt: [-2, -1, 0, 1, 2], yt: [0, 1, 2, 3], xlabel: "z",
          fns: [{ f: relu, tone: "slate", dash: true, label: "ReLU", lx: -2.7 }, { f: gelu, tone: "orange", label: "GELU", lx: 2.45 }],
          pts: [{ x: -1, y: gelu(-1) }, { x: 1, y: gelu(1), label: "GELU(1) ≈ 0.84" }, { x: 2, y: gelu(2), label: "GELU(2) ≈ 1.95", left: true }] },
          T(4.71, 5.44, "GELU(−1) ≈ −0.16", { size: 14 })] },
        { see: "GELU (orange) sits on top of ReLU (dashed) for large values, but the corner at zero is rounded and it dips slightly below zero around z = −1. The smooth bend tends to train a little better in very deep models.",
          tip: "LLaMA-style LLMs use SwiGLU, a gated cousin of GELU. For most CNNs, plain ReLU is still a fine default." }],
      ["problem", "Bad starting weights", "Weights a bit too big and each layer multiplies the spread of its outputs, here by 4, until values blow up. Too small and they shrink to nothing.",
        { viz: [
          { type: "bars", box: dlv.L, title: "weights too big: spread × 4", items: [4, 16, 64, 256].map((v, k) => ({ label: layers[k], v, tone: "rose" })) },
          { type: "bars", box: dlv.R, title: "weights too small: spread ÷ 4", items: [0.25, 0.06, 0.016, 0.004].map((v, k) => ({ label: layers[k], v, note: String(v), tone: "slate" })) }] },
        { see: "Each bar is how spread out a layer's outputs are when the input spread is 1. Left: with weights a bit too large the spread reaches 256 by layer 4 and the loss soon turns into NaN. Right: a bit too small and the signal fades to 0.004, so there's nothing left to learn from." }],
      ["fix", "Xavier and He", "Scale random starting weights by the number of inputs, so the signal keeps the same size through every layer.",
        { viz: [
          { type: "bars", box: dlv.L, title: "He init: spread per layer", max: 2, items: layers.map((l) => ({ label: l, v: 1, note: "1.0", tone: "green" })) },
          { type: "plot", box: dlv.R, x: [-0.2, 0.2], y: [0, 7], xt: [-0.2, -0.1, 0, 0.1, 0.2], xlabel: "starting weight value",
            fns: [{ f: (w) => Math.exp(-(w * w) / (2 * 0.0625 ** 2)) / (0.0625 * Math.sqrt(2 * Math.PI)), tone: "teal", area: true }],
            vlines: [{ x: -0.0625, label: "−0.06" }, { x: 0.0625, label: "+0.06" }] }] },
        [["Spread per layer", "stays ≈ 1", "good"]],
        { see: "Right: a neuron with n = 512 inputs draws its starting weights from a bell curve with std √(2/512) ≈ 0.06 (lines). Left: summing 512 such small terms keeps each layer's spread at about 1, all the way down.",
          tip: "PyTorch's default init is close to this, so you rarely set it by hand. It matters when you write custom layers or very deep nets." }],
    ], "Intermediate");
  }

  {
    const T = dlv.txt, sq = (w) => w * w;
    const gd = (lr, n) => Array.from({ length: n + 1 }, (_, k) => { const w = 4 * (1 - 2 * lr) ** k; return [w, w * w]; });
    // a long narrow valley: loss = 0.05·x² + 2·y²
    const ell = (c) => [1, -1].map((s) => ({ f: (x) => { const t = c - 0.05 * x * x; return t < 0 ? NaN : s * Math.sqrt(t / 2); }, tone: "slate", dash: true }));
    const valley = (box, path, xlabel) => ({ type: "plot", box, x: [-11, 11], y: [-2.2, 2.2], xlabel, fns: [...ell(0.5), ...ell(2), ...ell(5)], path,
      pts: [{ x: 0, y: 0, tone: "green", label: "minimum" }] });
    const SGD = [[-9.5, 1.5], [-9.07, -1.2], [-8.66, 0.96], [-8.27, -0.77], [-7.9, 0.61], [-7.55, -0.49], [-7.21, 0.39], [-6.88, -0.31], [-6.57, 0.25], [-6.28, -0.2], [-5.99, 0.16], [-5.72, -0.13], [-5.47, 0.1]];
    const MOM = [[-9.5, 1.5], [-9.16, -0.66], [-8.55, -1.44], [-7.76, 0.01], [-6.85, 1.15], [-5.88, 0.41], [-4.88, -0.78], [-3.91, -0.61], [-3, 0.4], [-2.16, 0.63], [-1.4, -0.1], [-0.75, -0.54], [-0.21, -0.12]];
    const ADAM = [[-9.5, 1.5], [-8.7, 0.7], [-7.9, -0.04], [-7.11, -0.6], [-6.32, -0.87], [-5.55, -0.88], [-4.79, -0.72], [-4.04, -0.46], [-3.32, -0.15], [-2.62, 0.14], [-1.95, 0.38], [-1.31, 0.53], [-0.72, 0.58]];
    const bowl = (box, lr, n, xlabel, tone) => ({ type: "plot", box, x: [-7.5, 7.5], y: [0, 50], xlabel, fns: [{ f: sq, tone: "slate" }], path: { pts: gd(lr, n), tone } });
    const sched = (x) => (x < 5 ? (3 * x) / 5 : 0.3 + 1.35 * (1 + Math.cos((Math.PI * (x - 5)) / 95)));
    BP.L("optimizers", "How the weights actually move: SGD, momentum, Adam and learning-rate schedules.", [
      ["concept", "Walk downhill", "Gradient descent repeats one move: step against the slope. For loss = w², starting at w = 4 with learning rate 0.1, w shrinks 20% each step.",
        { viz: [{ type: "plot", box: dlv.F, x: [-5, 5], y: [0, 26], xt: [-4, -2, 0, 2, 4], yt: [0, 4, 16, 25], xlabel: "weight w", ylabel: "loss = w²",
          fns: [{ f: sq, tone: "teal", area: true }], path: { pts: gd(0.1, 8), tone: "orange" },
          pts: [{ x: 4, y: 16, label: "start: w = 4, loss 16", left: true }, { x: 0, y: 0, tone: "green", label: "minimum" }] }],
          panel: p("Update", "trend", "w ← w − lr · ∂L/∂w", "grad = 2w = 8", "w = 4 − 0.1·8 = 3.2", "then 2.56, 2.05, 1.64 …") },
        { see: "The ball rolls down the loss curve one update at a time: w = 4, 3.2, 2.56 and so on, while the loss falls from 16 to 10.2 to 6.6. The steps shrink on their own because the slope flattens near the bottom." }],
      ["tradeoff", "Step size is everything", "Too big and you leap past the bottom and diverge; too small and training crawls.",
        { viz: [bowl([0, 0.8, 4.1, 6.4], 0.001, 20, "lr 0.001: crawls", "amber"), bowl([4.45, 0.8, 8.55, 6.4], 0.1, 8, "lr 0.1: just right", "green"), bowl([8.9, 0.8, 13, 6.4], 1.1, 3, "lr 1.1: blows up", "rose")],
          panel: p("Same start, w = 4", "gauge", "lr 0.001: 4 → 3.99 → 3.98", "~ lr 0.1:   4 → 3.2 → 2.56", "! lr 1.1:   4 → −4.8 → 5.76") },
        { see: "The same bowl three times. Left: with lr 0.001 the ball has barely moved after 20 steps. Middle: lr 0.1 rolls smoothly to the bottom. Right: lr 1.1 overshoots to the other wall, lands higher each time (−4.8, 5.76, −6.9) and the loss explodes.",
          tip: "If the loss suddenly becomes NaN, the learning rate is the first suspect. Divide it by 3 to 10 and try again." }],
      ["concept", "Mini-batches", "Computing the gradient over all 1M examples per step is slow. SGD estimates it from a random batch of 100: noisy, but 10,000× cheaper.",
        { viz: [{ type: "plot", box: dlv.F, x: [0, 60], y: [0, 2.4], xt: [0, 15, 30, 45, 60], yt: [0, 1, 2], xlabel: "minutes of training", ylabel: "loss",
          fns: [{ f: (x) => 0.25 + 1.95 * Math.exp(-x / 90), tone: "slate", label: "all 1M examples per step", lx: 24 },
            { f: (x) => 0.25 + 1.95 * Math.exp(-x / 8) + 0.07 * Math.sin(3.1 * x) * Math.cos(1.3 * x), tone: "orange", label: "batches of 100: noisy but fast", lx: 8 }] }] },
        [["Steps per epoch", "10,000"]],
        { see: "Both curves get the same compute time. The grey one takes one careful step per pass over the data and barely moves. The orange one takes 10,000 rough steps per pass: it jitters because each batch is a sample, but it gets far lower, far sooner.",
          tip: "The noise is partly a feature: it jostles the weights out of sharp, narrow dips that tend to generalise badly." }],
      ["problem", "Zig-zag", "In a long, narrow valley the slope points mostly across it, so plain SGD bounces from wall to wall and inches forward.",
        { viz: [valley(dlv.F, { pts: SGD, tone: "rose" }, "loss = 0.05·x² + 2·y²: steep across (y), gentle along (x)")] },
        { see: "The dashed ovals are contour lines of the loss, like a map of a long valley. The ball starts top left. Each step is pushed mostly across the valley by its steep walls, so it bounces up and down and covers only 4 units of the 9.5 to the minimum in 12 steps." }],
      ["fix", "Momentum", "Keep a running velocity: v = 0.8·v + grad. Side-to-side pushes partly cancel; the steady push along the valley adds up.",
        { viz: [valley(dlv.L, { pts: SGD, tone: "rose" }, "plain SGD: 12 steps"), valley(dlv.R, { pts: MOM, tone: "green" }, "momentum: 12 steps")],
          panel: p("Momentum", "trend", "v ← 0.8·v + grad", "w ← w − lr · v", "~ 12 steps: 9.3 units vs 4") },
        { see: "Same valley, same start, 12 steps each. Left: plain SGD is still far from the minimum. Right: with momentum the ball still swings across the valley, but its speed along it builds up like a heavy ball, and it arrives almost at the minimum.",
          tip: "0.9 is the classic momentum value. SGD with momentum is still the go-to optimiser for many image models." }],
      ["concept", "Adam", "Adam gives every weight its own step size: momentum for direction, divided by the typical size of that weight's gradients.",
        { viz: [valley(dlv.L, { pts: ADAM, tone: "violet" }, "Adam: 12 steps"),
          { type: "bars", box: dlv.R, title: "size of the first step, per weight", fmt: 2,
            items: [{ label: "SGD: x", v: 0.43, tone: "rose" }, { label: "SGD: y", v: 2.7, tone: "rose" }, { label: "Adam: x", v: 0.8, tone: "violet" }, { label: "Adam: y", v: 0.8, tone: "violet" }] }],
          panel: p("Adam", "gauge", "m = 0.9·m + 0.1·g", "v = 0.999·v + 0.001·g²", "w ← w − lr · m / (√v + ε)", "# default lr = 0.001") },
        { see: "Right: at the start, the y gradient is 6× bigger than the x gradient, so plain SGD takes a 2.7 step across the valley but only 0.43 along it. Adam divides each by its own typical size, so both weights move 0.8. Left: Adam's path heads down the valley from the very first step.",
          tip: "Use AdamW for transformers: it applies weight decay directly to the weights instead of mixing it into the gradient, which works better." }],
      ["concept", "Warmup and decay", "Start with a tiny learning rate, ramp up over the first few thousand steps, then glide down along a cosine curve.",
        { viz: [{ type: "plot", box: dlv.F, x: [0, 100], y: [0, 3.4], xt: [0, 25, 50, 75, 100], yt: [0, 1, 2, 3], xlabel: "training step (thousands)", ylabel: "lr (× 0.0001)",
          fns: [{ f: sched, tone: "blue", area: true }],
          pts: [{ x: 5, y: 3, label: "peak 3e-4 at step 5k" }, { x: 50, y: sched(50), label: "step 50k: ≈ 1.8e-4" }, { x: 100, y: 0.3, label: "3e-5 at the end", left: true }] }] },
        { see: "The curve is the learning rate over 100,000 steps. It climbs in a straight line from 0 to its peak of 3e-4 in the first 5,000 steps, then follows half a cosine down to a tenth of the peak by the end.",
          tip: "Warmup matters most for Adam and transformers: early gradient statistics are unreliable, and a full-size first step can wreck the model." }],
      ["insight", "Good defaults", "You rarely need to invent an optimiser. Start from a known recipe and tune the learning rate first.",
        { viz: [{ type: "plot", box: dlv.F, x: [0, 100], y: [0, 2.4], xt: [0, 25, 50, 75, 100], yt: [0, 1, 2], xlabel: "training step (thousands)", ylabel: "loss",
          fns: [{ f: (x) => 0.3 + 2 * Math.exp(-x / 60), tone: "rose", label: "SGD", lx: 72 }, { f: (x) => 0.25 + 2 * Math.exp(-x / 25), tone: "green", label: "SGD + momentum", lx: 40 },
            { f: (x) => 0.22 + 2 * Math.exp(-x / 10), tone: "violet", label: "Adam", lx: 12 }] }],
          panel: p("Recipes", "list", "Transformers: AdamW, 3e-4", "CNNs: SGD + momentum 0.9", "Always: warmup + decay", "! loss NaN → lower lr") },
        { see: "Typical loss curves for the same model: Adam drops fastest at the start, momentum catches up, plain SGD lags behind. In practice a well-tuned learning rate and schedule matter more than which of these you pick." }],
    ], "Intermediate");
  }

  {
    const T = dlv.txt;
    const real = (x) => 2 + 1.2 * Math.sin(x / 1.6), wig = (x) => real(x) + 0.5 * Math.sin(2.7 * x + 1);
    const dots = [0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5, 8.5, 9.5].map((x) => ({ x, y: wig(x), c: 0 }));
    const big = { type: "net", layers: [4, 6, 6, 3], names: ["input", "layer 1", "layer 2", "output"] };
    const trainL = (x) => 0.02 + 1.8 * Math.exp(-x / 8), valL = (x) => 0.5 + 1.4 * Math.exp(-x / 7) + 0.00035 * x * x;
    // a cat sitting, facing right (7 × 7 pixels)
    const CAT = [[0, 0, 0, 0, 1, 0, 1], [0, 0, 0, 0, 1, 1, 1], [0, 0, 0, 0, 1, 1, 1], [0, 1, 1, 1, 1, 1, 0], [1, 1, 1, 1, 1, 1, 0], [1, 1, 1, 1, 1, 1, 0], [1, 0, 1, 0, 1, 0, 0]];
    const flip = CAT.map((r) => [...r].reverse()), shift = CAT.map((r, i) => (i === 0 ? [0, 0, 0, 0, 0, 0, 0] : CAT[i - 1]));
    const noise = CAT.map((r, i) => r.map((v, k) => +(v * 0.75 + (((i * 7 + k * 3) % 5) === 0 ? 0.45 : 0)).toFixed(2)));
    const pic = (k, vals, title, tone) => ({ type: "grid", box: [0.1 + k * 3.25, 1.1, 2.95 + k * 3.25, 5.3], vals, title, shade: true, nums: false, tone });
    const line = (box, before, after, mean, std) => ({ type: "plot", box, x: [-3, 14], y: [-0.6, 1.7], xt: [-2, 0, 2, 4, 6, 8],
      hlines: [{ y: 1, label: `before: mean ${mean}, std ${std}` }, { y: 0, label: "after: mean 0, std 1", tone: "orange" }],
      arrows: before.map((b, k) => ({ from: [b, 0.92], to: [after[k], 0.1], tone: "slate" })),
      pts: [...before.map((b) => ({ x: b, y: 1, tone: "blue", label: String(b) })), ...after.map((a) => ({ x: a, y: 0, tone: "orange" }))] });
    BP.L("dl-regularization", "Stopping big networks from memorising, and keeping training stable.", [
      ["problem", "Too many knobs", "A 10M-weight network can memorise 50,000 photos instead of learning what a cat actually looks like.",
        { viz: [
          { type: "plot", box: dlv.L, x: [0, 10], y: [0, 4], xlabel: "input", scatter: dots,
            fns: [{ f: wig, tone: "rose", label: "memorised", lx: 7.1 }, { f: real, tone: "green", dash: true, label: "real pattern", lx: 3.2 }] },
          { type: "plot", box: dlv.R, x: [0, 50], y: [0, 2], xt: [0, 10, 20, 30, 40, 50], yt: [0, 1, 2], xlabel: "epoch",
            fns: [{ f: trainL, tone: "blue", label: "train loss", lx: 30 }, { f: valL, tone: "rose", label: "validation loss", lx: 32 }] }] },
        [["Train", "99%", "good"], ["Validation", "72%", "bad"]],
        { see: "Left: a big network bends its curve through every training dot, noise and all, instead of the smooth real pattern (dashed). Right: training loss keeps falling towards 0, but validation loss turns and climbs after about epoch 18. That gap is overfitting." }],
      ["fix", "Dropout", "During training, randomly switch off half the neurons at each step. No neuron can lean on one partner, so the network learns backups.",
        { viz: [{ ...big, box: dlv.F, drop: [[1, 1], [1, 3], [1, 4], [2, 0], [2, 2], [2, 5]], pulse: "fwd" }],
          panel: p("Dropout p = 0.5", "x", "acts  [2, 4, 1, 3]", "mask  [1, 0, 1, 0]", "out   [4, 0, 2, 0]  # ×2", "~ test: all neurons on") },
        { see: "This step, three of the six neurons in each hidden layer are crossed out and their wires are gone. The forward pulse only travels through the survivors. Next step a different random half drops out, and the survivors are doubled so the total signal stays the same size.",
          tip: "Because survivors are scaled up during training (\"inverted dropout\"), nothing needs to change at test time: just turn dropout off." }],
      ["fix", "Weight decay", "Add a penalty for large weights. Every step shrinks each weight a little, so only weights the data really needs stay big.",
        { viz: [
          { type: "bars", box: dlv.L, title: "weight sizes, no decay", max: 4.2, fmt: 1, items: [0.3, 4.2, 0.1, 3.8, 0.6, 2.9].map((v, k) => ({ label: "w" + (k + 1), v, tone: "rose" })) },
          { type: "bars", box: dlv.R, title: "with weight decay λ = 0.01", max: 4.2, fmt: 1, items: [0.3, 1.1, 0.05, 0.9, 0.5, 0.8].map((v, k) => ({ label: "w" + (k + 1), v, note: String(v), tone: "green" })) }],
          panel: p("Weight decay", "gauge", "loss = data loss + λ·Σw²", "w ← w − lr·(grad + λ·w)", "# AdamW: λ ≈ 0.01–0.1") },
        { see: "Six weights of the same network after training. Left: without decay a few weights grew huge (4.2, 3.8) to chase noise. Right: with decay every weight is pulled towards zero each step, and the big ones shrink to about 1. Smaller weights mean a smoother function.",
          tip: "Weight decay is also called L2 regularisation. In Adam the two behave differently, which is why AdamW exists." }],
      ["fix", "Data augmentation", "Show each image flipped, shifted and with noise added. One image becomes many, so the model learns the cat, not the exact pixels.",
        { viz: [pic(0, CAT, "original", "blue"), pic(1, flip, "flipped", "violet"), pic(2, shift, "shifted down", "teal"), pic(3, noise, "noise added", "orange"),
          T(6.5, 6.2, "4 training images, one label: “cat”", { size: 16 })] },
        { see: "A tiny 7 × 7 cat facing right, then three random variations of it. Each epoch makes fresh random versions, so the model never sees exactly the same pixels twice and can't just memorise them.",
          tip: "Pick changes that keep the label true: flipping a cat is fine, but flipping the digit 7 or a road sign changes what it means." }],
      ["concept", "Batch norm", "Normalise each feature across the batch to mean 0 and spread 1, then let the network rescale it. Training gets faster and steadier.",
        { viz: [{ type: "grid", box: [0.3, 1.2, 5.6, 6.0], title: "4 images × 4 features", shade: true, tone: "blue", vals: [[2, 1, 5, 3], [4, 2, 7, 1], [6, 3, 2, 4], [8, 1, 6, 2]], hi: [[0, 0], [1, 0], [2, 0], [3, 0]] },
          line(dlv.R, [2, 4, 6, 8], [-1.34, -0.45, 0.45, 1.34], 5, 2.24)],
          panel: p("One feature, 4 images", "layers", "batch  [2, 4, 6, 8]", "mean 5, std 2.24", "→ [−1.3, −0.4, 0.4, 1.3]", "then γ·x̂ + β (learned)") },
        { see: "Left: a batch of 4 images, each a row of 4 features. Batch norm works down one column (outlined): feature 1 across all 4 images. Right: those values 2, 4, 6, 8 are shifted by the mean 5 and squeezed by the spread 2.24, landing around 0.",
          tip: "Batch norm lets you use higher learning rates. It is standard in CNNs like ResNet." }],
      ["concept", "Layer norm", "Normalise across one example's own features instead. It doesn't depend on the batch, so transformers use it.",
        { viz: [{ type: "grid", box: [0.3, 1.2, 5.6, 6.0], title: "4 tokens × 4 features", shade: true, tone: "violet", vals: [[1, 2, 3, 6], [4, 1, 0, 2], [3, 5, 2, 2], [0, 2, 4, 1]], hi: [[0, 0], [0, 1], [0, 2], [0, 3]] },
          line(dlv.R, [1, 2, 3, 6], [-1.07, -0.53, 0, 1.6], 3, 1.87)],
          panel: p("One token's features", "layers", "x  [1, 2, 3, 6]", "mean 3, std 1.87", "→ [−1.1, −0.5, 0, 1.6]") },
        { see: "Now the outlined cells run across one row: a single token's own four features, 1, 2, 3 and 6. They are normalised with their own mean 3 and spread 1.87. Other tokens in the batch don't matter, so it works the same with a batch of 1 or 1,000.",
          tip: "Batch norm struggles with tiny batches (say 2) because the batch statistics are too noisy. Layer norm doesn't care." }],
      ["problem", "Train vs eval mode", "Forget to switch to eval mode and dropout keeps firing while batch norm uses the test batch's own stats. Predictions turn random.",
        { viz: [{ ...big, box: dlv.L, names: ["in", "1", "2", "out"], drop: [[1, 2], [2, 1], [2, 4]], pulse: "fwd" },
          { type: "bars", box: dlv.R, title: "same photo: P(cat)", max: 1, fmt: 2,
            items: [{ label: "run 1", v: 0.81, tone: "rose" }, { label: "run 2", v: 0.52, tone: "rose" }, { label: "run 3", v: 0.67, tone: "rose" }, { label: "eval()", v: 0.74, tone: "green" }] }],
          panel: p("Two modes", "cog", "model.train()  # learning", "model.eval()   # serving", "! forget it → noisy output") },
        { see: "This is serving time, but neurons are still being dropped at random (left), so the same photo scores 0.81, then 0.52, then 0.67. After model.eval() dropout is off and batch norm uses its saved averages: 0.74 every time." }],
      ["insight", "Combine and stop early", "Use several together, watch the validation loss, and stop training when it starts to rise.",
        { viz: [{ type: "plot", box: dlv.F, x: [0, 50], y: [0, 2], xt: [0, 10, 20, 30, 40, 50], yt: [0, 1, 2], xlabel: "epoch", ylabel: "loss",
          fns: [{ f: valL, tone: "slate", dash: true, label: "validation, no regularisation", lx: 33 },
            { f: (x) => 0.42 + 1.4 * Math.exp(-x / 8) + 0.0002 * x * x, tone: "rose", label: "validation, regularised", lx: 36 },
            { f: (x) => 0.15 + 1.7 * Math.exp(-x / 9), tone: "blue", label: "train, regularised", lx: 38 }],
          vlines: [{ x: 23, label: "best: stop here", tone: "green" }] }] },
        [["Train", "94%"], ["Validation", "90%", "good"]],
        { see: "With augmentation, dropout and weight decay, training loss falls more slowly and validation loss (red) stays lower than before (dashed). It bottoms out around epoch 23: early stopping saves the model there and ends training.",
          tip: "Early stopping: save the model at its best validation score, and stop if it hasn't improved for a few epochs." }],
    ], "Intermediate");
  }

  {
    const T = dlv.txt;
    BP.L("rnns", "Networks with memory for sequences, and the gates that help them remember.", [
      ["context", "Order matters", "“Dog bites man” and “man bites dog” use the same words. A model for sequences must remember what came before.",
        { viz: [{ type: "seq", box: [0.2, 1.0, 6.3, 2.4], items: ["dog", "bites", "man"] }, { type: "seq", box: [0.2, 2.9, 6.3, 4.3], items: ["man", "bites", "dog"], tone: "rose" },
          T(3.25, 5.4, "same words, opposite meaning", { size: 16 }),
          { type: "bars", box: dlv.R, title: "word counts: identical for both", max: 2, items: [{ label: "dog", v: 1 }, { label: "bites", v: 1 }, { label: "man", v: 1 }] }] },
        { see: "Left: two sentences with opposite meanings. Right: a model that only counts words sees exactly the same input for both, so it must give the same answer. Language, speech, prices and sensor readings all need a model that keeps track of order." }],
      ["concept", "A loop with memory", "An RNN reads one token at a time and carries a hidden state h, a running summary, into the next step.",
        { viz: [{ type: "net", box: [1.2, 0.8, 11.8, 5.6], layers: [2, 4, 2], ins: ["x t", "h t−1"], outs: ["h t", "y t"], names: ["token + old memory", "tanh cell", "new memory + output"], pulse: "fwd" },
          T(6.5, 6.3, "h t comes back in as h t−1 when the next token arrives", { size: 15, tone: "blue" })],
          panel: p("RNN step", "refresh", "h t = tanh(W·x t + U·h t−1)", "# same W, U every step") },
        { see: "The cell has two inputs: the current token x t and its own previous memory h t−1. It mixes them through one tanh layer and outputs a new memory h t (plus an optional prediction y t). The same weights W and U are used at every step, so it handles sentences of any length." }],
      ["concept", "Unroll it", "Draw one copy of the cell per word; all copies share the same weights. Watch the first word's trace fade: 0.46, 0.35, 0.28.",
        { viz: [{ type: "seq", box: [0.4, 0.8, 12.6, 2.2], chain: true, pulse: true, tone: "blue", items: ["h1 = 0.46", "h2 = 0.35", "h3 = 0.28"] },
          { type: "seq", box: [0.4, 2.4, 12.6, 3.7], items: [{ t: "“the”", sub: "x = 1" }, { t: "“cat”", sub: "x = 0" }, { t: "“sat”", sub: "x = 0" }] },
          { type: "bars", box: [0.4, 4.2, 12.6, 6.5], title: "how much of “the” is left in memory", max: 0.5, items: [0.46, 0.35, 0.28].map((v, k) => ({ label: "step " + (k + 1), v, tone: "blue" })) }],
          panel: p("W = 0.5, U = 0.8", "hash", "h1 = tanh(0.5·1) = 0.46", "h2 = tanh(0.8·0.46) = 0.35", "h3 = tanh(0.8·0.35) = 0.28") },
        { see: "Each column is the same cell at a later time step. Memory flows left to right along the top row. Only the first word had input 1 here, so the bars show its trace shrinking as it is passed along: 0.46, 0.35, 0.28." }],
      ["concept", "Backprop through time", "To train, gradients travel back along the unrolled chain. Every hop multiplies them by U × tanh′, here about 0.7.",
        { viz: [{ type: "net", box: [0.6, 1.2, 12.4, 4.0], layers: [1, 1, 1, 1], names: ["h1", "h2", "h3", "loss"], vals: [[0.52], [0.74], [1], ["L"]], pulse: "back" },
          T(2.9, 2.2, "× 0.70", { size: 16, tone: "rose" }), T(6.7, 2.2, "× 0.74", { size: 16, tone: "rose" }),
          T(6.5, 5.0, "∂h t / ∂h t−1 = U · (1 − h t²) = 0.8 × (1 − 0.28²) ≈ 0.74", { size: 17 })] },
        { see: "The red dots run right to left, from the loss back through h3, h2 and h1. The numbers inside are the gradient's size at each step: 1 at h3, then × 0.74 = 0.74 at h2, then × 0.70 = 0.52 at h1. A long sentence means a long product." }],
      ["problem", "Long-range forgetting", "Multiply by 0.8 fifty times and you get 0.00001: word 1 can't teach word 50. Factors above 1 explode instead.",
        { viz: [
          { type: "bars", box: dlv.L, title: "× 0.8 per step: vanishes", items: [["0", 1, "1"], ["10", 0.11, "0.11"], ["20", 0.012, "0.01"], ["30", 0.0012, "0.001"], ["50", 0.00001, "0.00001"]].map(([label, v, note]) => ({ label: label + " back", v, note, tone: "slate" })) },
          { type: "bars", box: dlv.R, title: "× 1.2 per step: explodes", items: [["0", 1, "1"], ["10", 6.2, "6"], ["20", 38, "38"], ["30", 237, "237"], ["50", 9100, "9,100"]].map(([label, v, note]) => ({ label: label + " back", v, note, tone: "rose" })) }] },
        [["0.8⁵⁰", "0.00001", "bad"], ["1.2⁵⁰", "≈ 9,100", "bad"]],
        { see: "Each bar is the gradient that reaches a word some steps back. Left: with a factor of 0.8 it is gone after 20 steps. Right: with 1.2 it is 9,100 times too big after 50. In “The keys that I left in the car yesterday are…”, the verb depends on “keys” many words back, and a plain RNN struggles to learn that link.",
          tip: "Exploding gradients have an easy fix: gradient clipping caps the gradient's size (e.g. norm 1.0) before each update." }],
      ["fix", "LSTM gates", "An LSTM adds a memory lane plus three gates, valves from 0 to 1, that decide what to forget, what to write and what to show.",
        { viz: [{ type: "seq", box: [0.4, 0.8, 12.6, 2.5], chain: true, pulse: true, tone: "green",
            items: [{ t: "c = 1.00", sub: "step 1" }, { t: "0.99", sub: "step 2" }, { t: "0.98", sub: "step 3" }, { t: "…" }, { t: "0.61", sub: "step 50" }] },
          { type: "bars", box: [0.2, 3.0, 6.3, 6.5], title: "gates (0 = shut, 1 = open)", max: 1, fmt: 2,
            items: [{ label: "forget", v: 0.99, tone: "green" }, { label: "input", v: 0.1, tone: "blue" }, { label: "output", v: 0.7, tone: "violet" }] },
          { type: "plot", box: [6.9, 3.0, 13, 6.5], x: [0, 50], y: [0, 1.05], xt: [0, 25, 50], yt: [0, 1], xlabel: "steps back",
            fns: [{ f: (k) => 0.99 ** k, tone: "green", label: "LSTM, forget 0.99", lx: 12 }, { f: (k) => 0.8 ** k, tone: "rose", label: "plain RNN, × 0.8", lx: 7 }],
            pts: [{ x: 50, y: 0.605, label: "0.61", left: true, tone: "green" }] }],
          panel: p("LSTM", "filter", "c t = f·c t−1 + i·g", "h t = o · tanh(c t)", "~ f ≈ 1 → memory survives") },
        { see: "Top: the memory lane c. Each step the forget gate multiplies it by 0.99, so after 50 steps 0.61 is left. Bottom left: the three gate values for this step. Bottom right: what survives 50 steps back, the LSTM's 0.61 against the plain RNN's near 0.",
          tip: "LSTMs powered Google Translate, Siri and keyboard prediction in the mid-2010s." }],
      ["concept", "GRU", "A GRU merges memory and output into one state and uses two gates, update and reset. About 25% fewer weights, similar accuracy.",
        { viz: [{ type: "net", box: [0.8, 0.8, 6.0, 6.0], layers: [2, 3, 1], ins: ["x t", "h t−1"], outs: ["h t"], names: ["inputs", "update · reset · new", "state"], pulse: "fwd" },
          { type: "bars", box: dlv.R, title: "weights per cell (256 units)", items: [{ label: "plain RNN", v: 131, note: "131k", tone: "slate" }, { label: "GRU", v: 394, note: "394k", tone: "teal" }, { label: "LSTM", v: 525, note: "525k", tone: "blue" }] }] },
        { see: "Left: a GRU cell takes the token and the old state, computes an update gate, a reset gate and a candidate state, and blends old with new. Right: that is three weight blocks instead of the LSTM's four, so 394k weights instead of 525k for 256 units." }],
      ["tradeoff", "Why transformers took over", "Step 100 must wait for step 99, so an RNN can't use a GPU's parallel power across time. Attention looks at all words at once.",
        { viz: [{ type: "seq", box: [0.2, 0.8, 12.8, 2.6], title: "RNN: one step after another", chain: true, pulse: true, items: ["the", "cat", "sat", "on", "the", "mat"] },
          { type: "seq", box: [0.2, 3.1, 12.8, 6.3], title: "attention: every pair in one go", items: ["the", "cat", "sat", "on", "the", "mat"],
            arcs: [{ a: 5, b: 0, w: 0.2 }, { a: 5, b: 1, w: 0.5 }, { a: 5, b: 2, w: 0.4 }, { a: 5, b: 3, w: 0.6 }, { a: 2, b: 1, w: 0.8, tone: "orange" }] }] },
        [["Parallel over time", "no", "bad"], ["Memory per step", "constant", "good"]],
        { see: "Top: the dot must pass through every word in turn, so a long text means a long wait. Bottom: attention links any two words directly (arcs) and computes all the links at the same time, which suits a GPU.",
          tip: "RNNs still suit tiny streaming models on phones and sensors, and state-space models such as Mamba revive the constant-memory idea at scale." }],
    ], "Intermediate");
  }

  {
    const T = dlv.txt, tk = ["the", "cat", "sat"], tk4 = ["the", "cat", "sat", "down"];
    const mat = (box, vals, title) => ({ type: "grid", box, vals, title, brackets: true, shade: true, tone: "violet" });
    const qkv = (k, W, name, out, meaning) => {
      const y0 = 0.75 + k * 1.95, y1 = y0 + 1.8;
      return [mat([0.3, y0 + 0.45, 2.0, y1], [[1, 1]], "x"), T(2.45, y0 + 1.3, "×", { size: 22 }), mat([2.9, y0, 5.0, y1], W, name),
        T(5.45, y0 + 1.3, "=", { size: 22 }), { ...mat([5.9, y0 + 0.45, 7.6, y1], [out], meaning[0]), tone: "orange" }, T(8.3, y0 + 1.3, meaning[1], { size: 15, anchor: "start" })];
    };
    const head = (k, vals, title, tone) => ({ type: "heat", box: [k * 4.45, 1.0, k * 4.45 + 4.1, 5.4], rows: tk4, cols: tk4, vals, title, tone, fmt: 1, max: 1 });
    const mask = (box, vals, title, tone) => ({ type: "heat", box, rows: ["t1", "t2", "t3", "t4"], cols: ["t1", "t2", "t3", "t4"], vals, title, tone, fmt: 0, max: 1 });
    const sq = (n, box, title) => ({ type: "grid", box, title, shade: true, nums: false, tone: "violet", vals: Array.from({ length: n }, () => Array(n).fill(1)) });
    BP.L("transformers", "Self-attention, multi-head attention and the block behind every modern LLM.", [
      ["problem", "One word at a time", "RNNs pass information word by word. Word 1 reaches word 50 only after 49 hops, and training can't run in parallel.",
        { viz: [{ type: "seq", box: [0.2, 0.8, 12.8, 2.6], title: "RNN: 49 hops from word 1 to word 50", chain: true, pulse: true, items: ["the", "cat", "sat", "on", "…", "word 50"] },
          { type: "seq", box: [0.2, 3.1, 12.8, 6.3], title: "attention: one hop to any word", items: ["the", "cat", "sat", "on", "…", { t: "word 50", hi: true }],
            arcs: [0, 1, 2, 3].map((b) => ({ a: 5, b, w: b === 1 ? 0.8 : 0.3 })) }] },
        { see: "Top: information hops along a chain, one word per step, and each hop waits for the one before. Bottom: the transformer's idea. Every word looks at every other word directly, so word 50 can reach “cat” in one hop (thick arc)." }],
      ["concept", "Query, key, value", "Each token makes three vectors by multiplying its embedding by three learned matrices: a query, a key and a value.",
        { viz: [...qkv(0, [[0, 0], [0, 1]], "Wq", [0, 1], ["q", "query: what am I looking for?"]), ...qkv(1, [[1, 0], [0, 1]], "Wk", [1, 1], ["k", "key: what do I offer?"]),
          ...qkv(2, [[1, 0], [0, 1]], "Wv", [1, 1], ["v", "value: what I'll pass on"])] },
        { see: "The token “sat” has embedding x = [1, 1]. Each row multiplies it by a different 2 × 2 weight matrix: Wq gives the query [0, 1], Wk the key [1, 1], Wv the value [1, 1]. Think of a library: the query is your search, keys are the labels on the books, values are what's inside.",
          tip: "Wq, Wk and Wv are the only new weights in attention. Everything else is dot products and a softmax." }],
      ["concept", "Score every pair", "Every query is compared with every key. “sat” scores 0, 2, 1; softmax turns that row into weights 0.09, 0.67, 0.24.",
        { viz: [{ type: "heat", box: [0, 1.7, 6.3, 5.4], rows: tk, cols: tk, vals: [[0, 0, 0], [0, 4, 2], [0, 2, 1]], hi: [[2, 0], [2, 1], [2, 2]], title: "q · k (rows ask, columns answer)", tone: "violet" },
          { type: "bars", box: dlv.R, title: "softmax of the “sat” row", fmt: 2, max: 1, hi: 1, items: [{ label: "the", v: 0.09 }, { label: "cat", v: 0.67 }, { label: "sat", v: 0.24 }] }] },
        { see: "Left: the full table of query·key scores; each row is one token asking about all the others. The outlined row is “sat”: 0 for “the”, 2 for “cat”, 1 for itself. Right: softmax turns that row into weights that sum to 1, and two-thirds go to “cat”, which makes sense since the cat is who sat.",
          tip: "Real models divide scores by √d (the vector length) before softmax so they don't get so large that one token takes all the weight. We skip that here to keep the numbers simple." }],
      ["concept", "Blend the values", "The output is the values mixed by those weights: [0.33, 1.58]. Now “sat” carries information about who sat.",
        { viz: [{ type: "seq", box: [0.6, 0.8, 12.4, 4.0], items: [{ t: "the", sub: "v = [1, 0]" }, { t: "cat", sub: "v = [0, 2]" }, { t: "sat", sub: "v = [1, 1], self 0.24", hi: true }],
            arcs: [{ a: 2, b: 0, w: 0.09, label: "0.09" }, { a: 2, b: 1, w: 0.67, label: "0.67" }] },
          T(6.5, 5.0, "0.09·[1, 0] + 0.67·[0, 2] + 0.24·[1, 1] = [0.33, 1.58]", { size: 20 }),
          T(6.5, 5.9, "softmax(Q·Kᵀ / √d) · V, for every token at once", { size: 15, tone: "violet" })] },
        { see: "The arcs from “sat” are as thick as its attention weights: thin to “the”, thick to “cat”. Each value vector is scaled by its weight and added up, giving the new “sat” vector [0.33, 1.58]. Every token does this in parallel, so the whole sentence updates in one step." }],
      ["concept", "Many heads", "Run 8 to 96 attention heads side by side, each with its own Q, K, V weights. Each learns to look for a different relationship.",
        { viz: [head(0, [[1, 0, 0, 0], [0.9, 0.1, 0, 0], [0, 0.9, 0.1, 0], [0, 0, 0.9, 0.1]], "head 1: previous word", "violet"),
          head(1, [[0.1, 0.8, 0.1, 0], [0.1, 0.8, 0.1, 0], [0, 0.8, 0.1, 0.1], [0, 0.8, 0.1, 0.1]], "head 2: the subject", "teal"),
          head(2, [[0.7, 0.1, 0.1, 0.1], [0.1, 0.7, 0.1, 0.1], [0.1, 0.1, 0.7, 0.1], [0.1, 0.1, 0.1, 0.7]], "head 3: itself", "orange"),
          T(6.5, 6.2, "outputs joined side by side, then mixed by one more matrix", { size: 15 })] },
        { see: "Three heads reading “the cat sat down”. Each row shows where one word looks. Head 1 looks one word back, head 2 sends every word to “cat”, head 3 mostly looks at the word itself. Nobody programs these; they emerge from training." }],
      ["concept", "Add positions", "Attention alone ignores order: “cat sat” and “sat cat” look identical. So each token gets a position signal added to it.",
        { viz: [{ type: "seq", box: [0.6, 0.8, 12.4, 2.3], items: [{ t: "the", sub: "+ position 0" }, { t: "cat", sub: "+ position 1" }, { t: "sat", sub: "+ position 2" }] },
          { type: "plot", box: [0.6, 2.9, 12.4, 6.5], x: [0, 8], y: [-1.3, 1.3], xt: [0, 1, 2, 4, 6, 8], xlabel: "position",
            fns: [{ f: Math.sin, tone: "orange", label: "fast wave", lx: 4.6 }, { f: (x) => Math.sin(x / 4), tone: "blue", label: "slow wave", lx: 6.6 }],
            pts: [0, 1, 2].map((x) => ({ x, y: Math.sin(x), tone: "orange" })) }] },
        { see: "Each position gets its own pattern of wave values: the fast wave reads 0, 0.84, 0.91 at positions 0, 1, 2 (dots), while the slow wave changes gently. Mixing many waves of different speeds gives every position a unique fingerprint, added to the token's embedding.",
          tip: "The original paper used sine waves like these. Most modern LLMs use RoPE, which rotates queries and keys by an angle that depends on position." }],
      ["concept", "The transformer block", "Attention, then a feed-forward network, each with a skip connection and layer norm. Stack 12 to 100+ of these blocks.",
        { viz: [{ type: "seq", box: [0.2, 0.8, 12.8, 2.5], chain: true, pulse: true, tone: "blue",
            items: [{ t: "Embed" }, { t: "Attention", sub: "mix tokens" }, { t: "Add & norm", sub: "skip + LayerNorm" }, { t: "Feed-forward", sub: "each token" }, { t: "Add & norm" }, { t: "× N", sub: "12 to 100+", tone: "orange" }] },
          mask([0.4, 3.0, 6.1, 6.5], [[1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1]], "encoder (BERT): sees all", "teal"),
          mask([6.9, 3.0, 12.6, 6.5], [[1, 0, 0, 0], [1, 1, 0, 0], [1, 1, 1, 0], [1, 1, 1, 1]], "decoder (GPT): past only", "violet")] },
        { see: "Top: one block, repeated N times. Attention mixes information between tokens, the feed-forward layer works on each token on its own. Bottom: who may look at whom. An encoder lets every token see every other; a decoder hides the future (zeros), so it can learn to predict the next token without peeking.",
          tip: "Encoder–decoder models such as T5 add cross-attention: the decoder's queries look at the encoder's keys and values." }],
      ["tradeoff", "The n² cost", "Every token scores every other token, so 1,000 tokens means a million scores and 100,000 tokens means 10 billion.",
        { viz: [sq(4, [1.08, 2.95, 2.115, 4.35], "4 tokens: 16"), sq(8, [3.97, 2.4, 6.04, 4.9], "8 tokens: 64"), sq(16, [7.93, 1.3, 12.07, 6.0], "16 tokens: 256 scores"),
          T(3.0, 5.8, "double the tokens → 4× the scores", { size: 16, tone: "rose" })] },
        [["1k tokens", "1M scores"], ["100k tokens", "10B scores", "bad"], ["Parallel training", "yes", "good"]],
        { see: "Each square is one attention table, one cell per pair of tokens, drawn at the same cell size. Doubling the sentence from 8 to 16 tokens quadruples the table from 64 to 256 cells. The work grows with the square of the length, though every cell can be computed in parallel.",
          tip: "FlashAttention computes exactly the same result in GPU-friendly tiles, and a KV cache saves past keys and values so generation doesn't redo them." }],
    ], "Advanced");
  }

  {
    const T = dlv.txt;
    const mid = (x) => 2.5 + 1.3 * Math.sin(0.7 * x);
    const band = (n, x0, c) => Array.from({ length: n }, (_, k) => { const x = x0 + (9 / n) * k; return { x, y: mid(x) + 0.3 * Math.sin(k * 2.7 + x0 * 7), c }; });
    const SMILE = [[0, 0, 1, 1, 1, 0, 0], [0, 1, 0, 0, 0, 1, 0], [1, 0, 1, 0, 1, 0, 1], [1, 0, 0, 0, 0, 0, 1], [1, 0, 1, 1, 1, 0, 1], [0, 1, 0, 0, 0, 1, 0], [0, 0, 1, 1, 1, 0, 0]];
    let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const U = SMILE.map((r) => r.map(() => rnd()));
    const noisy = (a) => SMILE.map((r, i) => r.map((v, k) => +(a * v + (1 - a) * U[i][k]).toFixed(2)));
    const strip = (titles, keep, tone) => titles.map((title, k) => ({ type: "grid", box: [0.1 + k * 2.6, 1.2, 2.5 + k * 2.6, 4.6], vals: noisy(keep[k]), title, shade: true, nums: false, tone }));
    const ten = (vals, tone) => vals.map((v, k) => ({ label: String(k), v, note: v + "%", tone }));
    const circ = (s) => ({ f: (x) => (Math.abs(x) > 1 ? NaN : s * Math.sqrt(1 - x * x)), tone: "slate", dash: true });
    const blob = (cx, cy, c) => [[0, 0], [0.25, 0.15], [-0.2, 0.2], [0.15, -0.22], [-0.25, -0.1], [0.05, 0.3]].map(([dx, dy]) => ({ x: cx + dx, y: cy + dy, c }));
    BP.L("generative-models", "Models that create new images: autoencoders, VAEs, GANs and diffusion.", [
      ["context", "Make new data", "A classifier maps a photo to “cat”. A generative model learns where real data lives, so it can make new examples that look real.",
        { viz: [{ type: "plot", box: dlv.F, x: [0, 10], y: [0, 5], xlabel: "two of the many numbers that describe an image",
          fns: [{ f: (x) => mid(x) + 0.5, tone: "slate", dash: true }, { f: (x) => mid(x) - 0.5, tone: "slate", dash: true }],
          scatter: band(26, 0.5, 0),
          pts: band(5, 1.3, 1).map((q, k) => ({ ...q, tone: "orange", label: k === 2 ? "new sample" : "" })) }] },
        { see: "Blue dots are real images, reduced to two numbers each. They all sit inside one wavy band (dashed lines); most of the space is empty because random pixels don't look like anything. Orange dots are new samples from a trained generator: they never existed, but they land inside the band, so they look real." }],
      ["concept", "Autoencoder", "An encoder squeezes a 28×28 digit (784 numbers) down to 16. A decoder rebuilds it. The loss is how different the copy looks.",
        { viz: [{ type: "net", box: dlv.F, layers: [6, 4, 2, 4, 6], names: ["784 pixels", "encoder", "16 numbers", "decoder", "784 pixels"], tones: ["teal", "blue", "violet", "blue", "teal"], pulse: "fwd" }] },
        { see: "The network narrows to a bottleneck and widens again (each circle stands for many neurons). The digit is squeezed into 16 numbers in the middle and expanded back. To rebuild it from so little, the network must learn what matters: stroke shape, slant, thickness.",
          tip: "Autoencoders are also handy for compression and anomaly detection: a rebuild that comes out badly hints the input is unusual." }],
      ["concept", "VAE: a smooth space", "A variational autoencoder encodes to a small cloud (a mean and a spread), not a point, and packs the clouds near the centre. Any point there decodes to a sensible digit.",
        { viz: [{ type: "plot", box: [1.5, 0.8, 11.5, 6.4], x: [-1.6, 1.6], y: [-1.2, 1.2], xlabel: "the 2-number latent space",
          fns: [circ(1), circ(-1)], scatter: [...blob(-0.55, 0.35, 0), ...blob(0.6, 0.4, 1), ...blob(0.05, -0.5, 2)],
          pts: [{ x: -0.55, y: -0.45, label: "random z → a new, plausible digit", tone: "violet", left: true }] }],
          panel: p("VAE", "sparkles", "z = μ + σ · ε", "loss = rebuild error", "+ KL pull toward N(0, 1)") },
        { see: "Each colour is one digit class (0s, 1s, 7s) after encoding. The KL term pulls them all inside the dashed circle, the area a standard normal distribution covers, with no big gaps. So you can pick a random z inside it, decode, and get a new digit.",
          tip: "VAE samples tend to be a bit blurry. Stable Diffusion still uses a VAE, but only to compress images before diffusion." }],
      ["concept", "GAN: forger vs detective", "A generator turns noise into fakes; a discriminator scores real or fake. Each improves by beating the other.",
        { viz: [{ type: "net", box: [0, 1.0, 6.0, 5.8], layers: [2, 4, 6], names: ["noise", "generator", "fake image"], tones: ["slate", "blue", "orange"], pulse: "fwd" },
          { type: "net", box: [6.9, 1.0, 12.4, 5.8], layers: [6, 4, 1], names: ["image", "discriminator", "score"], outs: ["P(real) 0.3"], tones: ["orange", "violet", "violet"], pulse: "fwd" },
          T(9.65, 6.4, "also sees real photos, labelled real", { size: 14, tone: "slate" })] },
        { see: "Left: the generator turns random noise into a fake image. Right: the discriminator reads an image and outputs how real it looks, here 0.3 for this fake. The discriminator trains to push fakes down; the generator trains to push its fakes up.",
          tip: "StyleGAN produced famously sharp faces in a single fast pass, but GANs are fiddly to train, one reason diffusion took over." }],
      ["problem", "Unstable training", "If one player wins too easily, learning stalls. A classic failure is mode collapse: the generator makes the same few things again and again.",
        { viz: [{ type: "bars", box: dlv.L, title: "real digits", max: 70, items: ten([10, 10, 10, 10, 10, 10, 10, 10, 10, 10], "blue") },
          { type: "bars", box: dlv.R, title: "collapsed generator", max: 70, items: ten([0, 70, 0, 0, 0, 0, 0, 25, 5, 0], "rose") }] },
        { see: "Left: the real data has all ten digits in equal shares. Right: the generator found that 1s and 7s fool the discriminator and makes almost nothing else: 70% 1s, 25% 7s. Each image looks fine, but the variety is gone." }],
      ["concept", "Diffusion: add noise", "Take a real image and blend in a little noise, 1,000 times, until it's pure static. This direction needs no learning.",
        { viz: [...strip(["t = 0", "t = 250", "t = 500", "t = 750", "t = 1000"], [1, 0.75, 0.5, 0.25, 0], "blue"),
          T(6.5, 5.6, "we add the noise ourselves, so we know exactly what was added", { size: 16 })] },
        { see: "Left to right, the same 7 × 7 smiley with more noise blended in: 75% image at t = 250, 50% at t = 500, nothing left at t = 1000. Because we made the noise, every noisy picture comes with the right answer, which is perfect training data." }],
      ["concept", "Diffusion: undo it", "A network learns to predict the noise in a noisy image. To generate, start from static and remove noise step by step, in 20 to 50 steps.",
        { viz: [...strip(["step 0", "step 12", "step 25", "step 37", "step 50"], [0, 0.25, 0.5, 0.75, 1], "violet"),
          T(6.5, 5.5, "prompt: “a smiley face” steers every step", { size: 16, tone: "violet" }), T(6.5, 6.3, "predict the noise → remove a little → repeat", { size: 15 })],
          panel: p("Training", "target", "loss = ‖ε − ε̂(x t, t)‖²", "# guess the added noise") },
        { see: "Now the strip runs the other way: static on the left, a clean smiley on the right. At each step the denoiser guesses which part of the picture is noise and a little of it is removed. The text prompt nudges every guess towards what was asked for.",
          tip: "Stable Diffusion runs this in a compressed space of 64×64×4 numbers instead of 512×512×3 pixels, about 48× less work per step." }],
      ["tradeoff", "Which to use", "VAEs are fast but blurry, GANs are sharp but fragile, and diffusion gives the best quality and variety at the cost of many steps.",
        { viz: [{ type: "heat", box: [0, 1.6, 6.3, 5.4], rows: ["VAE", "GAN", "Diffusion"], cols: ["speed", "sharp", "variety", "stable"], vals: [[3, 1, 2, 3], [3, 3, 1, 1], [1, 3, 3, 3]], title: "1 = weak, 3 = strong", tone: "teal", fmt: 0 },
          { type: "bars", box: dlv.R, title: "network passes per image", items: [{ label: "VAE", v: 1, tone: "teal" }, { label: "GAN", v: 1, tone: "teal" }, { label: "Diffusion", v: 50, note: "20–50", tone: "rose" }] }] },
        [["GAN / VAE", "1 pass"], ["Diffusion", "20–50 passes", "warn"]],
        { see: "Left: the three families scored on speed, sharpness, variety and training stability. Diffusion wins everything except speed. Right: that's because it runs the network 20 to 50 times per image, against once for the others. It now drives most image, video and audio generators.",
          tip: "Distillation research is cutting diffusion down to a few steps, closing the speed gap." }],
    ], "Advanced");
  }

  {
    const T = dlv.txt;
    const dp = {
      nodes: { d: n(0, 3.2, "data", "Batch", "768 examples"), g1: n(4, 1, "gpu", "GPU 1", "256 examples", { util: 0.9 }), g2: n(4, 3.2, "gpu", "GPU 2", "256 examples", { util: 0.9 }), g3: n(4, 5.4, "gpu", "GPU 3", "256 examples", { util: 0.9 }),
        ar: n(7.6, 3.2, "class", "All-reduce", "average grads", { icon: "refresh" }) },
      edges: [e("d", "g1"), e("d", "g2"), e("d", "g3"), e("g1", "ar"), e("g2", "ar"), e("g3", "ar")],
      flows: [f(["d", "g1", "ar"], "req", 0.8), f(["d", "g2", "ar"], "req", 0.8), f(["d", "g3", "ar"], "req", 0.8)],
    };
    const bits = (row, s, ex, total) => ({ type: "grid", box: [2.0, row - 0.35, 2.0 + (28 * total) / 85, row + 0.35], nums: false,
      vals: [Array(total).fill("")], colors: [Array.from({ length: total }, (_, k) => (k < s ? "rose" : k < s + ex ? "amber" : "blue"))] });
    const MB = ["blue", "orange", "green", "violet", "teal", "rose"];
    const pipe = Array.from({ length: 4 }, (_, st) => Array.from({ length: 9 }, (_, t) => (t - st >= 0 && t - st < 6 ? t - st + 1 : "")));
    const run = (x) => (x <= 30 ? 1.4 * x : x < 30.6 ? NaN : 41 + 1.4 * (x - 30.6));
    const fit = (x) => 1.8 + 3.2 * 10 ** (-0.15 * (x - 18));
    BP.L("training-at-scale", "GPUs, mixed precision, splitting work across many GPUs, and scaling laws.", [
      ["concept", "Batches feed GPUs", "A GPU has thousands of cores doing matrix maths at once. Feeding it 256 images per step keeps them busy; one at a time leaves most idle.", {
        nodes: { d: n(0.5, 1.2, "data", "Dataset"), b: v(4.5, 1.2, "Batch", "256 images"), g: n(8.5, 1.2, "gpu", "GPU", "", { util: 0.9 }), m: n(12.3, 1.2, "model", "Weights") },
        edges: [e("d", "b"), e("b", "g"), e("g", "m")], flows: [f(["d", "b", "g", "m"], "write", 2)],
        viz: [{ type: "bars", box: [0.5, 2.9, 12.5, 6.5], title: "how busy the GPU is, by batch size", unit: "%", hi: 4,
          items: [{ label: "batch 1", v: 5 }, { label: "batch 8", v: 30 }, { label: "batch 32", v: 60 }, { label: "batch 128", v: 82 }, { label: "batch 256", v: 90 }] }] },
        [["GPU busy", "90%", "good"]],
        { see: "Top: batches stream from the dataset into the GPU, which processes the whole batch in one big matrix multiply and updates the weights. Bottom: one image at a time keeps the GPU only 5% busy; 256 at a time, 90%. The fuller the GPU, the cheaper each example.",
          tip: "The data loader is often the real bottleneck. If the GPU sits below ~70% busy, add loader workers or pre-process data ahead of time." }],
      ["concept", "Mixed precision", "Do the maths in 16-bit numbers instead of 32-bit: half the memory and several times faster, while a 32-bit master copy of the weights keeps accuracy.",
        { viz: [T(1.8, 1.4, "fp32", { anchor: "end", size: 15 }), bits(1.3, 1, 8, 32), T(1.8, 2.3, "bf16", { anchor: "end", size: 15 }), bits(2.2, 1, 8, 16),
          T(1.8, 3.2, "fp16", { anchor: "end", size: 15 }), bits(3.1, 1, 5, 16), T(7.6, 2.3, "same range as fp32", { anchor: "start", size: 14, tone: "amber" }),
          T(7.6, 3.2, "less range: needs loss scaling", { anchor: "start", size: 14, tone: "slate" }),
          T(2.0, 3.95, "sign", { anchor: "start", size: 14, tone: "rose" }), T(3.0, 3.95, "exponent (range)", { anchor: "start", size: 14, tone: "amber" }), T(5.4, 3.95, "mantissa (precision)", { anchor: "start", size: 14, tone: "blue" }),
          { type: "bars", box: [2.0, 4.3, 11.5, 6.6], title: "7B weights in memory", unit: " GB", items: [{ label: "fp32", v: 28, tone: "slate" }, { label: "bf16", v: 14, tone: "green" }, { label: "fp8", v: 7, tone: "teal" }] }] },
        [["Bytes per number", "4 → 2", "good"], ["Speed", "2–8×", "good"]],
        { see: "Top: each square is one bit. fp32 spends 32 bits per number; bf16 keeps fp32's 8 exponent bits (its range) and drops most of the mantissa (fine precision). Bottom: that halves a 7B model's weights from 28 GB to 14 GB. The 32-bit master copy still takes the tiny updates so they aren't rounded away.",
          tip: "bf16 has the same range as fp32, so it rarely needs tricks. Older fp16 needs loss scaling to stop small gradients rounding to zero." }],
      ["problem", "Doesn't fit", "Training with Adam needs about 16 bytes per weight. A 7-billion-weight model needs ~112 GB, more than one 80 GB GPU.",
        { viz: [{ type: "bars", box: dlv.F, title: "training memory for a 7B model, before activations", unit: " GB",
          items: [{ label: "weights", v: 14, tone: "blue" }, { label: "gradients", v: 14, tone: "blue" }, { label: "fp32 master", v: 28, tone: "violet" }, { label: "Adam m + v", v: 56, tone: "violet" }, { label: "total", v: 112, tone: "rose", hi: true }, { label: "one GPU", v: 80, tone: "slate" }] }],
          panel: p("Per weight", "database", "weights (bf16)      2 B", "gradients (bf16)    2 B", "fp32 master copy    4 B", "Adam m + v          8 B", "! 16 B × 7B = 112 GB") },
        { see: "The weights themselves are only 14 GB. Gradients add 14, the fp32 master copy 28, and Adam's two running averages 56, for 112 GB in total: well over the 80 GB on one GPU, before any activations. We need to split the work." }],
      ["concept", "Data parallelism", "Copy the model onto every GPU and give each a different slice of the batch. Then average the gradients so every copy stays identical.",
        { ...dp, viz: [{ type: "bars", box: [9.6, 0.8, 13, 6.4], title: "one weight's gradient", fmt: 1, items: [{ label: "GPU 1", v: 0.4 }, { label: "GPU 2", v: 0.1 }, { label: "GPU 3", v: 0.4 }, { label: "avg", v: 0.3, tone: "orange" }] }] },
        { see: "A batch of 768 is split three ways. Each GPU runs forward and backward on its 256 examples and gets a slightly different gradient (0.4, 0.1, 0.4 for one weight). All-reduce averages them to 0.3 and shares it, so all copies take the same step." }],
      ["fix", "Shard the state", "FSDP (also called ZeRO) splits the weights, gradients and Adam state across the GPUs instead of copying them. Each holds only a slice.",
        { viz: [{ type: "bars", box: dlv.F, title: "memory per GPU, 7B model", unit: " GB",
          items: [{ label: "GPU limit", v: 80, tone: "slate" }, { label: "1 GPU", v: 112, tone: "rose" }, { label: "8 GPUs, copies", v: 112, tone: "rose" }, { label: "8 GPUs, FSDP", v: 14, tone: "green", hi: true }] }] },
        [["Per GPU", "112 → 14 GB", "good"]],
        { see: "Plain data parallelism keeps a full 112 GB copy on every GPU, so adding GPUs doesn't help it fit. FSDP slices the state 8 ways: 112 ÷ 8 = 14 GB per GPU, with room left for activations. Each layer's weights are gathered just in time and dropped again after use.",
          tip: "The price is extra network traffic: every layer's weights are fetched from the other GPUs on each pass." }],
      ["concept", "Tensor parallelism", "Split each big matrix across GPUs: each computes half of the output columns, then they swap results. It needs very fast links inside one server.",
        { viz: [{ type: "grid", box: [0.3, 2.85, 2.18, 4.15], title: "activations", nums: false, vals: [["", "", "", ""], ["", "", "", ""]], colors: [Array(4).fill("teal"), Array(4).fill("teal")] },
          T(2.6, 4.25, "×", { size: 24 }),
          { type: "grid", box: [3.0, 2.35, 6.76, 4.65], title: "weights: GPU 1 | GPU 2", nums: false, vals: Array.from({ length: 4 }, () => Array(8).fill("")), colors: Array.from({ length: 4 }, () => Array.from({ length: 8 }, (_, k) => (k < 4 ? "blue" : "orange"))) },
          T(7.25, 4.25, "=", { size: 24 }),
          { type: "grid", box: [7.7, 2.85, 11.46, 4.15], title: "output", nums: false, vals: [Array(8).fill(""), Array(8).fill("")], colors: [0, 1].map(() => Array.from({ length: 8 }, (_, k) => (k < 4 ? "blue" : "orange"))) },
          T(6.5, 5.6, "both GPUs get the same input; each computes its half; halves are swapped over NVLink", { size: 15 })] },
        { see: "One layer's weight matrix is cut down the middle: GPU 1 holds the blue columns, GPU 2 the orange ones. Both multiply the same activations, so each produces its half of the output. They exchange halves after every layer, which is why they need a very fast link like NVLink." }],
      ["concept", "Pipeline parallelism", "Put layers 1–20 on one GPU, 21–40 on the next, and so on. Split the batch into micro-batches so every stage stays busy.",
        { viz: [{ type: "grid", box: [4.2, 1.2, 10.34, 4.4], title: "micro-batches over time →", vals: pipe, colors: pipe.map((r) => r.map((m) => (m ? MB[m - 1] : null))) },
          ...[1, 2, 3, 4].map((g, k) => T(3.9, 1.95 + k * 0.725, `GPU ${g} · layers ${k * 20 + 1}–${k * 20 + 20}`, { anchor: "end", size: 14 })),
          T(7.27, 5.3, "empty cells = idle “bubble”", { size: 15, tone: "slate" })] },
        [["Bubble, 6 micro-batches", "33%", "warn"], ["Bubble, 32 micro-batches", "~9%", "good"]],
        { see: "Each row is a GPU holding 20 layers; each column is a moment in time; each number is a micro-batch. Micro-batch 1 moves down the stages like an assembly line, and GPU 1 starts micro-batch 2 while GPU 2 works on 1. The empty corners are idle time, which shrinks as you add micro-batches.",
          tip: "Large LLM runs combine all three: tensor parallel inside a server, pipeline across servers, and data parallel across groups. This is often called 3D parallelism." }],
      ["concept", "Checkpoints", "Save weights and optimiser state every few hundred steps. With thousands of GPUs something fails every day; you resume instead of restarting.",
        { viz: [{ type: "plot", box: dlv.F, x: [0, 48], y: [0, 70], xt: [0, 12, 24, 36, 48], yt: [0, 20, 40, 60], xlabel: "hours", ylabel: "training step (thousands)",
          fns: [{ f: run, tone: "green", label: "resume from checkpoint", lx: 38 }, { f: (x) => (x < 30.6 ? NaN : 1.4 * (x - 30.6)), tone: "rose", dash: true, label: "no checkpoint: start over", lx: 36 }],
          vlines: [{ x: 30, label: "a GPU fails", tone: "rose" }], pts: [{ x: 30.6, y: 41, label: "reload step 41,000", left: true, tone: "green" }] }] },
        { see: "Training climbs steadily until a GPU dies at hour 30, around step 42,000. With checkpoints (green) it reloads the last save at step 41,000 and carries on, losing minutes. Without them (red dashed) it restarts from step 0 and loses 30 hours.",
          tip: "Activation checkpointing is a different trick with a similar name: throw away activations in the forward pass and recompute them during backward to save memory." }],
      ["insight", "Scaling laws", "Loss falls smoothly and predictably as you grow parameters, data and compute together. Rule of thumb: about 20 training tokens per parameter.",
        { viz: [{ type: "plot", box: dlv.F, x: [18, 25], y: [1.5, 5.2], xt: [18, 19, 20, 21, 22, 23, 24, 25], yt: [2, 3, 4, 5], xlabel: "compute (log₁₀ FLOPs)", ylabel: "loss",
          fns: [{ f: (x) => (x <= 21 ? fit(x) : NaN), tone: "blue", label: "small test runs", lx: 18.3 }, { f: (x) => (x >= 21 ? fit(x) : NaN), tone: "blue", dash: true, label: "predicted", lx: 22 }],
          scatter: [18.5, 19, 19.5, 20, 20.5, 21].map((x, k) => ({ x, y: fit(x) + (k % 2 ? 0.08 : -0.06), c: 0 })),
          pts: [{ x: 23.8, y: fit(23.8), label: "70B model: 6e23", tone: "orange" }] }],
          panel: p("Compute-optimal", "trend", "compute ≈ 6 · N · D", "70B params → 1.4T tokens", "6 · 70e9 · 1.4e12 ≈ 6e23") },
        { see: "Each blue dot is a small training run. Plotted against compute on a log scale they fall on one smooth curve. Labs fit that curve, extend it (dashed) and read off what a huge run will reach, like the orange 70B model at 6e23 FLOPs, before paying for it.",
          tip: "That 20-tokens-per-parameter ratio comes from DeepMind's Chinchilla study. Many modern models train on far more tokens, because a smaller model is cheaper to serve." }],
    ], "Advanced");
  }

  // ================================================================ COMPUTER VISION
  // Real pictures (pixel grids, kernels, bars, plots, token rows) drawn with BP.viz; see js/viz.js.
  {
    const G = (box, vals, o = {}) => ({ type: "grid", box, vals, ...o });
    const BR = (box, items, o = {}) => ({ type: "bars", box, items, ...o });
    const SQ = (box, items, o = {}) => ({ type: "seq", box, items, ...o });
    const PL = (box, o) => ({ type: "plot", box, ...o });
    const HT = (box, o) => ({ type: "heat", box, ...o });
    const NT = (box, o) => ({ type: "net", box, ...o });
    const TX = (at, text, o = {}) => ({ type: "text", at, text, ...o });
    const V = (...viz) => ({ viz });
    const L2 = [0, 0.8, 6.3, 6.4], R2 = [6.9, 0.8, 13, 6.4], FULL = [0, 0.8, 13, 6.4];
    const paint = (m, tones) => m.map((r) => r.map((c) => tones[c] ?? null));          // class ids → cell colours
    const blank = (m) => m.map((r) => r.map(() => ""));
    const slide = (rows, cols, s = 1, h = 1, w = 1) => { const a = []; for (let r = 0; r + h <= rows; r += s) for (let c = 0; c + w <= cols; c += s) a.push([r, c]); return a; };
    const lerp = (pts) => (x) => { if (x < pts[0][0] || x > pts[pts.length - 1][0]) return NaN; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, b] = pts[i - 1], [c, d] = pts[i]; return b + ((d - b) * (x - a)) / (c - a); } return NaN; };
    const four = (k, r0, r1) => [k * 3.4, r0, k * 3.4 + 2.8, r1];                       // 4 boxes across

    // ---------------------------------------------------------------- image-basics
    {
      const seven = [[0, 0, 0, 0, 0, 0, 0, 0], [0, 180, 255, 255, 255, 255, 120, 0], [0, 0, 0, 0, 0, 230, 60, 0], [0, 0, 0, 0, 120, 200, 0, 0],
        [0, 0, 0, 40, 250, 40, 0, 0], [0, 0, 0, 180, 160, 0, 0, 0], [0, 0, 60, 255, 30, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0]];
      const R = [[40, 40, 40, 40], [40, 255, 255, 40], [40, 255, 255, 40], [60, 60, 60, 60]];
      const Gn = [[120, 120, 120, 120], [120, 140, 140, 120], [120, 140, 140, 120], [170, 170, 170, 170]];
      const B = [[230, 230, 230, 230], [230, 0, 0, 230], [230, 0, 0, 230], [50, 50, 50, 50]];
      const look = paint([[0, 0, 0, 0], [0, 1, 1, 0], [0, 1, 1, 0], [2, 2, 2, 2]], ["blue", "orange", "green"]);
      const raw = [[0, 64, 128], [191, 255, 128]], unit = [[0, 0.25, 0.5], [0.75, 1, 0.5]], norm = [[-2.12, -1.02, 0.07], [1.15, 2.25, 0.07]];
      const edge = Array.from({ length: 6 }, () => [10, 10, 10, 200, 200, 200]);
      const sq = [[0, 0, 0, 0, 0, 0], [0, 9, 9, 9, 9, 0], [0, 9, 9, 9, 9, 0], [0, 9, 9, 9, 9, 0], [0, 9, 9, 9, 9, 0], [0, 0, 0, 0, 0, 0]];
      const sobX = [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]], sobY = [[-1, -2, -1], [0, 0, 0], [1, 2, 1]];
      const k3 = (k, r0, r1) => [1.4 + k * 2.9, r0, 1.4 + k * 2.9 + 2.5, r1];
      BP.L("image-basics", "Pixels, colour channels, tensors and the filters that find edges.", [
        ["concept", "Pixels are numbers", "A grayscale image is a grid of brightness values from 0 (black) to 255 (white). This 8×8 handwritten 7 is just 64 numbers.",
          V(G(L2, seven, { shade: true, tone: "amber", max: 255, title: "What the computer stores" }), G(R2, seven, { shade: true, tone: "amber", nums: false, max: 255, title: "What you see" })),
          { see: "Left: the 64 numbers of a tiny handwritten 7. Right: the same numbers drawn as colour strength, where 255 is full and 0 is empty. Nothing else is stored: the picture is the numbers.",
            tip: "255 is the largest number one byte holds, which is why 8-bit images use 0–255. A 12-megapixel phone photo is the same grid with 12 million cells." }],
        ["concept", "Three colour channels", "A colour pixel stores three numbers: how much red, green and blue light. The sun pixel here is (255, 140, 0), which is orange.",
          V(G(four(0, 1, 5.6), R, { shade: true, tone: "rose", max: 255, title: "Red", hi: [[1, 1]] }), TX([3.1, 3.55], "+", { size: 26 }),
            G(four(1, 1, 5.6), Gn, { shade: true, tone: "green", max: 255, title: "Green", hi: [[1, 1]] }), TX([6.5, 3.55], "+", { size: 26 }),
            G(four(2, 1, 5.6), B, { shade: true, tone: "blue", max: 255, title: "Blue", hi: [[1, 1]] }), TX([9.9, 3.55], "=", { size: 26 }),
            G(four(3, 1, 5.6), blank(look), { colors: look, title: "The picture", hi: [[1, 1]] }),
            TX([6.5, 6.3], "ringed pixel = (R 255, G 140, B 0) → orange", { size: 15 })),
          { see: "The red, green and blue grids hold one number per pixel each. Together they make the picture on the right: blue sky, an orange sun and green grass. The ringed sun pixel reads 255, 140 and 0 across the three grids.",
            tip: "(0, 0, 0) is black and (255, 255, 255) is white. OpenCV loads channels as B, G, R, so swap them before feeding a model trained on RGB." }],
        ["concept", "Images are tensors", "Stack the channels and an image becomes a 3-D block of numbers: height × width × channels. A batch of images adds a fourth dimension.",
          V(G([0.6, 0.8, 4, 3.4], R, { shade: true, tone: "rose", nums: false, max: 255, title: "R" }), G([4.8, 0.8, 8.2, 3.4], Gn, { shade: true, tone: "green", nums: false, max: 255, title: "G" }),
            G([9, 0.8, 12.4, 3.4], B, { shade: true, tone: "blue", nums: false, max: 255, title: "B" }),
            TX([6.5, 4.05], "this image: 4 × 4 × 3 = 48 numbers", { size: 15 }),
            SQ([0, 4.5, 13, 5.9], [{ t: "32", sub: "batch" }, { t: "3", sub: "channels" }, { t: "224", sub: "height" }, { t: "224", sub: "width" }, { t: "4.8M", sub: "numbers", tone: "orange" }])),
          { see: "Top: the three channel grids from the last step, stacked into one 4 × 4 × 3 block of 48 numbers. Bottom: the shape of a real training batch in PyTorch order: 32 images × 3 channels × 224 × 224 pixels, about 4.8 million numbers.",
            tip: "Shape bugs are the most common vision bug. PyTorch wants channels first (N × C × H × W); many image libraries give channels last (H × W × C)." }],
        ["tradeoff", "Resolution costs memory", "Double the side and you get 4× the numbers. A 1024×1024 colour image holds 3.1M numbers, 12.6 MB as 32-bit floats.",
          V(BR(FULL, [{ label: "64 × 64", v: 12.3, note: "12K" }, { label: "224 × 224", v: 150.5, note: "151K" }, { label: "512 × 512", v: 786.4, note: "786K" }, { label: "1024 × 1024", v: 3145.7, note: "3.1M", tone: "rose" }],
            { title: "Numbers in one RGB image", hi: 1 })),
          [["224 × 224", "0.6 MB"], ["Batch of 32", "19 MB"]],
          { see: "Each bar is one colour image at a different size. The count grows with the square of the side, so 1024 × 1024 holds 256 times more numbers than 64 × 64. That is why most models train on 224 or 384 pixels.",
            tip: "The activations inside the network take far more memory than the input. Halving the image side cuts them about 4×." }],
        ["concept", "Scale the numbers", "Networks train best on small numbers centred on 0. Divide by 255, then subtract the channel's mean and divide by its spread (std).",
          V(G([0, 0.8, 3.4, 3.4], raw, { shade: true, tone: "amber", title: "Raw red values" }), TX([4.1, 2.45], "→", { size: 26 }),
            G([4.8, 0.8, 8.2, 3.4], unit, { shade: true, tone: "amber", fmt: 2, title: "÷ 255" }), TX([8.9, 2.45], "→", { size: 26 }),
            G([9.6, 0.8, 13, 3.4], norm, { shade: true, fmt: 2, title: "− 0.485, then ÷ 0.229" }),
            SQ([1.5, 4.0, 11.5, 5.5], [{ t: "128", sub: "raw", tone: "amber" }, { t: "0.502", sub: "÷ 255" }, { t: "0.017", sub: "− 0.485" }, { t: "0.07", sub: "÷ 0.229", tone: "blue" }], { chain: true, pulse: true }),
            TX([6.5, 6.35], "ImageNet red channel: mean 0.485, std 0.229", { size: 15 })),
          { see: "Six red values pass through two steps. Dividing by 255 squeezes them into 0–1. Subtracting 0.485 and dividing by 0.229 centres them on 0: dark pixels turn negative (red), bright ones positive (blue), and the bottom row follows 128 all the way to 0.07.",
            tip: "Use exactly the mean and std the pretrained model was trained with (ImageNet: 0.485, 0.456, 0.406 for R, G, B). A mismatch silently costs accuracy." }],
        ["concept", "A filter slides along", "A filter (kernel) is a tiny grid of weights. At each spot, multiply it with the pixels under it and add up. Where dark meets bright, the sum jumps.",
          V(G([0, 0.8, 5, 6.4], edge, { shade: true, tone: "amber", title: "Image", win: { h: 3, w: 3, at: slide(6, 6, 1, 3, 3) } }), TX([5.3, 3.75], "∗", { size: 28 }),
            G([5.6, 2.1, 7.6, 4.9], [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]], { shade: true, brackets: true, title: "Kernel" }), TX([8.1, 3.75], "=", { size: 28 }),
            G([8.4, 1.4, 13, 5.8], [[0, 570, 570, 0], [0, 570, 570, 0], [0, 570, 570, 0], [0, 570, 570, 0]], { shade: true, tone: "violet", title: "Output", win: { h: 1, w: 1, at: slide(4, 4) } }),
            TX([6.5, 6.35], "on the edge: −(10 × 3) + (200 × 3) = 570 · flat areas: 0", { size: 15 })),
          { see: "The orange window walks over the image while the matching output cell is marked on the right. Over flat dark or flat bright pixels the sum is 0. Where the window straddles the edge it is −30 + 600 = 570, so the output lights up in a vertical band.",
            tip: "A kernel of all 1/9 blurs; a big centre with negative neighbours sharpens. Same sliding sum, different weights." }],
        ["concept", "Edge detectors", "2-D kernels find edges in any direction. Sobel-x lights up on vertical edges; turn it 90° (Sobel-y) and it finds horizontal ones.",
          V(G([0, 1.2, 4.2, 6.2], sq, { shade: true, tone: "amber", title: "Input" }),
            TX([4.65, 2.35], "∗", { size: 26 }), G([5, 0.8, 7.4, 3.5], sobX, { shade: true, brackets: true, title: "Sobel-x" }), TX([7.85, 2.35], "=", { size: 26 }),
            G([8.3, 0.8, 12.7, 3.5], [[27, 0, 0, 27], [36, 0, 0, 36], [36, 0, 0, 36], [27, 0, 0, 27]], { shade: true, tone: "violet", title: "Vertical edges" }),
            TX([4.65, 5.45], "∗", { size: 26 }), G([5, 3.9, 7.4, 6.6], sobY, { shade: true, brackets: true, title: "Sobel-y" }), TX([7.85, 5.45], "=", { size: 26 }),
            G([8.3, 3.9, 12.7, 6.6], [[27, 36, 36, 27], [0, 0, 0, 0], [0, 0, 0, 0], [27, 36, 36, 27]], { shade: true, tone: "violet", title: "Horizontal edges" })),
          { see: "The input is a bright 4 × 4 square on black. Sobel-x (top row) responds only along the square's left and right sides; Sobel-y (bottom row) only along its top and bottom. Inside the square and out in the black, both give 0.",
            tip: "These maps show strength (the absolute value). The raw sum is negative on one side and positive on the other, which also tells you which way brightness changes." }],
        ["insight", "From hand-made to learned", "Classic vision used hand-designed kernels like Sobel, blur and sharpen. A CNN learns its own kernels from data, which is the next lesson.",
          V(TX([0.65, 2.25], "Hand-made", { size: 15 }), TX([0.65, 5.35], "Learned", { size: 15 }),
            G(k3(0, 0.8, 3.4), sobX, { shade: true, title: "Sobel-x" }), G(k3(1, 0.8, 3.4), sobY, { shade: true, title: "Sobel-y" }),
            G(k3(2, 0.8, 3.4), [[1, 1, 1], [1, 1, 1], [1, 1, 1]], { shade: true, title: "Blur (÷ 9)" }), G(k3(3, 0.8, 3.4), [[0, -1, 0], [-1, 5, -1], [0, -1, 0]], { shade: true, title: "Sharpen" }),
            G(k3(0, 3.9, 6.5), [[-0.4, 0.1, 0.5], [-0.6, 0.1, 0.6], [-0.3, 0, 0.4]], { shade: true, fmt: 1, title: "≈ vertical edge" }),
            G(k3(1, 3.9, 6.5), [[0.6, 0.3, -0.1], [0.3, 0, -0.4], [-0.1, -0.4, -0.6]], { shade: true, fmt: 1, title: "≈ diagonal edge" }),
            G(k3(2, 3.9, 6.5), [[-0.2, -0.3, -0.2], [-0.3, 1.2, -0.3], [-0.2, -0.3, -0.2]], { shade: true, fmt: 1, title: "≈ bright spot" }),
            G(k3(3, 3.9, 6.5), [[0.3, 0.4, 0.3], [-0.1, 0, -0.1], [-0.4, -0.5, -0.3]], { shade: true, fmt: 1, title: "≈ horizontal edge" })),
          { see: "Top row: kernels people designed by hand. Bottom row: the kind of kernels a CNN's first layer learns by itself, blue for positive weights and red for negative. Training rediscovers edge and spot detectors, at many angles.",
            tip: "Nobody tells the network to find edges. Edges are simply the most useful first step for recognising anything, so gradient descent finds them." }],
      ], "Beginner");
    }

    // ---------------------------------------------------------------- cnns
    {
      const I = [[3, 1, 2, 0, 1], [0, 2, 1, 3, 2], [1, 0, 3, 1, 0], [2, 1, 0, 2, 3], [0, 3, 1, 1, 2]];
      const K = [[1, 0, 1], [0, 1, 0], [1, 0, 1]];
      const pad = [[0, 0, 0, 0, 0, 0, 0], ...I.map((r) => [0, ...r, 0]), [0, 0, 0, 0, 0, 0, 0]];
      const ring = pad.map((r, i) => r.map((_, j) => (i === 0 || j === 0 || i === 6 || j === 6 ? "slate" : null)));
      const seven = [[0, 0, 0, 0, 0, 0, 0, 0], [0, 180, 255, 255, 255, 255, 120, 0], [0, 0, 0, 0, 0, 230, 60, 0], [0, 0, 0, 0, 120, 200, 0, 0],
        [0, 0, 0, 40, 250, 40, 0, 0], [0, 0, 0, 180, 160, 0, 0, 0], [0, 0, 60, 255, 30, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0]];
      const kv = [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]], kh = [[1, 1, 1], [0, 0, 0], [-1, -1, -1]], kd = [[-1, -1, 2], [-1, 2, -1], [2, -1, -1]];
      const mv = [[3, 1, 0, 2, 0, 0], [3, 1, 1, 4, 0, 0], [0, 0, 4, 4, 0, 0], [0, 2, 5, 0, 0, 0], [1, 5, 4, 0, 0, 0], [1, 4, 1, 0, 0, 0]];
      const mh = [[0, 0, 0, 0, 0, 0], [4, 7, 6, 4, 3, 2], [0, 0, 0, 0, 0, 3], [0, 0, 0, 0, 2, 2], [0, 0, 0, 0, 3, 0], [0, 2, 3, 3, 2, 0]];
      const md = [[1, 1, 0, 0, 0, 4], [3, 1, 0, 0, 2, 0], [0, 0, 0, 3, 6, 0], [0, 0, 0, 9, 0, 0], [0, 0, 5, 4, 0, 0], [0, 2, 6, 0, 0, 0]];
      const fmCol = (k, kern, map, name, what) => { const c = 4.1 + k * 3; return [G([c, 0.8, c + 2.7, 2.9], kern, { shade: true, title: name }), TX([c + 1.35, 3.3], "↓", { size: 22 }),
        G([c, 3.4, c + 2.7, 6.4], map, { shade: true, tone: "violet", max: 9, title: what })]; };
      const pool = [[1, 3, 2, 1], [2, 8, 0, 4], [5, 1, 6, 2], [0, 3, 1, 7]];
      const rf = paint([[3, 3, 3, 3, 3, 3, 3], [3, 2, 2, 2, 2, 2, 3], [3, 2, 1, 1, 1, 2, 3], [3, 2, 1, 0, 1, 2, 3], [3, 2, 1, 1, 1, 2, 3], [3, 2, 2, 2, 2, 2, 3], [3, 3, 3, 3, 3, 3, 3]], ["orange", "teal", "blue", "violet"]);
      const edgeP = paint([[0, 0, 0, 1, 1], [0, 0, 1, 1, 0], [0, 1, 1, 0, 0], [1, 1, 0, 0, 0], [1, 0, 0, 0, 0]], [null, "teal"]);
      const texP = paint([[1, 0, 1, 0, 1], [0, 1, 0, 1, 0], [1, 0, 1, 0, 1], [0, 1, 0, 1, 0], [1, 0, 1, 0, 1]], [null, "blue"]);
      const eyeP = paint([[0, 1, 1, 1, 0], [1, 0, 0, 0, 1], [1, 0, 2, 0, 1], [1, 0, 0, 0, 1], [0, 1, 1, 1, 0]], [null, "violet", "slate"]);
      const catP = paint([[1, 0, 0, 0, 0, 0, 1], [1, 1, 0, 0, 0, 1, 1], [1, 1, 1, 1, 1, 1, 1], [1, 2, 1, 1, 1, 2, 1], [1, 1, 1, 3, 1, 1, 1], [0, 1, 1, 1, 1, 1, 0], [0, 0, 1, 1, 1, 0, 0]], [null, "amber", "teal", "rose"]);
      const bars3 = [[0, 1, 0, 0, 0, 0, 0, 0], [0, 1, 0, 0, 0, 0, 0, 0], [0, 1, 0, 1, 1, 1, 0, 0], [0, 0, 0, 0, 0, 0, 1, 0], [0, 0, 0, 0, 0, 0, 1, 0], [0, 0, 0, 0, 0, 0, 1, 0]];
      BP.L("cnns", "Sliding small learned filters over an image, layer after layer.", [
        ["problem", "Dense layers don't scale", "Wiring a 224×224×3 photo to 1,000 neurons takes 150 million weights. And a cat moved 10 pixels hits completely different weights.",
          V(NT([1, 0.8, 6.3, 6.4], { layers: [8, 5], names: ["150,528 pixels", "1,000 neurons"], tones: ["amber", "rose"] }),
            BR(R2, [{ label: "Dense layer", v: 150.5, note: "150.5M", tone: "rose" }, { label: "Conv layer", v: 0.0018, note: "1,792", tone: "green" }], { title: "Weights in the first layer" })),
          [["Dense weights", "150M", "bad"]],
          { see: "Left: a dense layer wires every pixel to every neuron (8 and 5 drawn here). Right: that costs 150.5 million weights, against 1,792 for the conv layer this lesson builds, a bar too small to see.",
            tip: "224 × 224 × 3 = 150,528 inputs, times 1,000 neurons = 150.5M weights, before the network has learned anything." }],
        ["concept", "Slide one small kernel", "A 3×3 kernel has 9 weights and reuses them at every position, so it finds its pattern anywhere in the image.",
          V(G([0, 0.9, 4.6, 6], I, { shade: true, tone: "amber", title: "Input 5 × 5", win: { h: 3, w: 3, at: slide(5, 5, 1, 3, 3) } }), TX([5.05, 3.75], "∗", { size: 28 }),
            G([5.5, 2, 7.9, 5], K, { shade: true, brackets: true, title: "Kernel" }), TX([8.4, 3.75], "=", { size: 28 }),
            G([8.9, 1.6, 12.9, 5.4], [[11, 3, 9], [3, 11, 7], [6, 5, 8]], { shade: true, tone: "violet", title: "Feature map", win: { h: 1, w: 1, at: slide(3, 3) } }),
            TX([6.5, 6.4], "top-left: 3 + 2 + 2 + 1 + 3 = 11", { size: 15 })),
          { see: "The orange window walks over the 5 × 5 input, and the matching output cell is marked on the right. This kernel adds up the four corners and the centre under it: 3 + 2 + 2 + 1 + 3 = 11 at the top-left. The same 9 weights are used at all 9 stops.",
            tip: "This sharing is why CNNs need so few weights, and why a cat in a corner and a cat in the centre trigger the same filters." }],
        ["concept", "Stride and padding", "Stride is how far the kernel jumps each move. Padding adds a border of zeros so edge pixels count. Output size = (W − K + 2P) / S + 1.",
          V(G([0, 0.8, 5.2, 6.4], pad, { shade: true, tone: "amber", colors: ring, title: "Padded input", win: { h: 3, w: 3, at: slide(7, 7, 2, 3, 3) } }),
            TX([5.65, 3.75], "→", { size: 26 }),
            G([6.1, 1.8, 9.2, 5.4], [[5, 7, 4], [4, 11, 5], [1, 4, 4]], { shade: true, tone: "violet", title: "Stride 2", win: { h: 1, w: 1, at: slide(3, 3) } }),
            TX([9.8, 2.6], "(W − K + 2P) / S + 1", { size: 15, anchor: "start" }), TX([9.8, 3.4], "(5 − 3 + 2) / 2 + 1 = 3", { size: 15, anchor: "start", tone: "orange" }),
            TX([9.8, 4.5], "stride 1, pad 1: 5 → 5", { size: 14, anchor: "start" }), TX([9.8, 5.1], "stride 1, no pad: 5 → 3", { size: 14, anchor: "start" })),
          { see: "The grey ring is one pixel of zero padding around the same 5 × 5 input and kernel. The window now jumps 2 cells at a time, so it stops at only 9 places and the output is 3 × 3. With stride 1 and padding 1, the output would stay 5 × 5.",
            tip: "Stride 2 is the cheap way to shrink a map: on a 32 × 32 input with padding 1 it gives 16 × 16." }],
        ["concept", "Many feature maps", "A layer has many kernels, say 64, and each makes its own feature map. Here are 3 of them run on the 7, after ReLU keeps only positive values.",
          V(G([0, 0.8, 3.6, 6.4], seven, { shade: true, tone: "amber", nums: false, title: "Input" }),
            ...fmCol(0, kv, mv, "Vertical kernel", "left side of strokes"), ...fmCol(1, kh, mh, "Horizontal kernel", "under the top bar"), ...fmCol(2, kd, md, "Diagonal kernel", "along the slant")),
          { see: "Each column is one kernel (top) and the 6 × 6 map it makes from the 7 (bottom, values ÷ 100). The vertical kernel fires on the left side of strokes, the horizontal one just under the top bar, and the diagonal one right along the slanted stroke. 64 kernels give 64 maps, stacked as 64 channels.",
            tip: "In the next layer each kernel is 3 × 3 × 64: it combines many earlier maps into a new, more complex pattern." }],
        ["concept", "Pooling", "Max pooling keeps the strongest value in each 2×2 block. The map halves each way, 32×32 becomes 16×16, and small shifts stop mattering.",
          V(G([0.5, 0.8, 5.5, 6.4], pool, { shade: true, tone: "violet", title: "Feature map 4 × 4", hi: [[1, 1], [1, 3], [2, 0], [3, 3]], win: { h: 2, w: 2, at: slide(4, 4, 2, 2, 2) } }),
            G([6.3, 0.8, 8.8, 3.5], [[8, 4], [5, 7]], { shade: true, tone: "violet", title: "Max pool", win: { h: 1, w: 1, at: slide(2, 2) } }),
            G([6.3, 3.9, 8.8, 6.6], [[3.5, 1.75], [2.25, 4]], { shade: true, tone: "blue", fmt: 2, title: "Average pool", win: { h: 1, w: 1, at: slide(2, 2) } }),
            TX([9.3, 2.45], "max(1, 3, 2, 8) = 8", { size: 15, anchor: "start" }), TX([9.3, 5.55], "(1 + 3 + 2 + 8) / 4 = 3.5", { size: 15, anchor: "start" })),
          { see: "The orange window jumps across the 4 × 4 map in 2 × 2 blocks. Max pooling keeps the biggest number in each (ringed: 8, 4, 5, 7); average pooling keeps the mean (3.50, 1.75, 2.25, 4.00). Either way 16 values become 4.",
            tip: "Max pooling is the usual choice between conv layers. Global average pooling, which averages a whole map to one number, sits right before the classifier." }],
        ["concept", "Receptive field grows", "Each 3×3 layer widens what a unit sees by 2 pixels. After a pool, each layer widens it by 4, then 8, so deep units see whole objects.",
          V(G([0, 0.8, 5.6, 6.4], blank(rf), { colors: rf, title: "What one unit sees" }),
            BR([6.2, 0.8, 13, 6.4], [{ label: "conv 1", v: 3, tone: "teal" }, { label: "conv 2", v: 5, tone: "blue" }, { label: "conv 3", v: 7, tone: "violet" }, { label: "pool", v: 8, tone: "amber" },
              { label: "conv 4", v: 12 }, { label: "conv 5", v: 16 }, { label: "pool", v: 18, tone: "amber" }, { label: "conv 6", v: 26, tone: "orange" }], { title: "Pixels seen (side length)" })),
          { see: "Left: one deep unit (orange) depends on a 3 × 3 patch after one conv layer (teal), 5 × 5 after two (blue) and 7 × 7 after three (violet). Right: keep stacking with pools and the view grows faster, to 26 pixels after six convs and two pools.",
            tip: "Big modern CNNs reach receptive fields of several hundred pixels, more than the whole 224-pixel input." }],
        ["concept", "Edges → parts → objects", "Repeat conv → ReLU → pool, then classify. Early layers find edges, middle layers textures, later layers parts like eyes, and the top sees whole objects.",
          V(G(four(0, 0.8, 4.4), blank(edgeP), { colors: edgeP, title: "Layer 1: edges" }), G(four(1, 0.8, 4.4), blank(texP), { colors: texP, title: "Layer 2: textures" }),
            G(four(2, 0.8, 4.4), blank(eyeP), { colors: eyeP, title: "Layer 3: parts" }), G(four(3, 0.8, 4.4), blank(catP), { colors: catP, title: "Layer 5: objects" }),
            SQ([0, 4.9, 13, 6.4], [{ t: "photo", tone: "amber" }, "conv 1", "conv 2", "conv 3", "pool + dense", { t: "cat 94%", tone: "green" }], { chain: true, pulse: true })),
          { see: "Top: the kind of pattern that makes a unit fire at each depth, from one slanted edge, to a checker texture, to an eye, to a whole cat face. Bottom: the photo flows through the stages (moving dot) and the classifier reads the top features to answer “cat, 94%”.",
            tip: "You can see this yourself by finding the image patches that most excite each unit: early ones are edges, deep ones are faces, wheels and text." }],
        ["tradeoff", "Strengths and limits", "Shared kernels need 1,792 weights where a dense layer needs 150M, and they find a pattern wherever it sits. But a rotated pattern is a different pattern.",
          V(G([0, 0.8, 5.4, 6.4], bars3, { shade: true, tone: "amber", title: "Input" }), TX([5.65, 3.75], "∗", { size: 26 }),
            G([5.9, 2.2, 7.9, 4.8], [[-1, 2, -1], [-1, 2, -1], [-1, 2, -1]], { shade: true, brackets: true, title: "Bar kernel" }), TX([8.3, 3.75], "=", { size: 26 }),
            G([8.6, 1.4, 13, 5.8], [[6, 0, 1, 0, 1, 0], [4, 0, 1, 0, 0, 1], [2, 0, 1, 0, 0, 3], [0, 0, 0, 0, 0, 6]], { shade: true, tone: "violet", title: "Map (after ReLU)", hi: [[0, 0], [3, 5]] })),
          [["Conv layer", "1,792 weights", "good"], ["Dense layer", "150M weights", "bad"]],
          { see: "The kernel looks for a short vertical bar. It scores 6 at both vertical bars, top-left and bottom-right (ringed), with no extra training. The same bar lying sideways in the middle only scores 1, so rotation has to be learned from data.",
            tip: "Add flips, rotations and crops to the training data to teach the invariances the architecture doesn't give you." }],
      ], "Intermediate");
    }

    // ---------------------------------------------------------------- cv-architectures
    {
      const weights = (hi, box = [0, 3.4, 13, 6.4]) => BR(box, [{ label: "LeNet", v: 0.06, note: "0.06M" }, { label: "AlexNet", v: 60, note: "60M" }, { label: "VGG-16", v: 138, note: "138M" },
        { label: "ResNet-50", v: 25.6, note: "25.6M" }, { label: "EfficientNet-B0", v: 5.3, note: "5.3M" }, { label: "ViT-B/16", v: 86, note: "86M" }], { title: "Weights", hi });
      const top = [0, 0.8, 13, 2.9];
      const pic = [[0, 0, 0, 0], [0, 1, 1, 0], [0, 1, 1, 0], [2, 2, 2, 2]], picT = paint(pic, ["blue", "orange", "green"]);
      const tok = (i) => ({ t: String(i), tone: ["blue", "orange", "green"][pic[Math.floor((i - 1) / 4)][(i - 1) % 4]], sub: "+ pos" });
      BP.L("cv-architectures", "The milestone vision networks and the one idea each added.", [
        ["context", "The ImageNet race", "ImageNet has 1.2 million photos in 1,000 classes. Each new architecture cut the error, from 26% in 2011 to 3.6% by 2015.",
          V(BR(FULL, [{ label: "2011, no CNN", v: 25.8, note: "26%", tone: "slate" }, { label: "AlexNet '12", v: 15.3, note: "15.3%" }, { label: "VGG '14", v: 7.3, note: "7.3%" },
            { label: "GoogLeNet '14", v: 6.7, note: "6.7%" }, { label: "ResNet '15", v: 3.6, note: "3.6%", tone: "green" }], { title: "ImageNet top-5 error (lower is better)" })),
          [["2011", "26%", "bad"], ["2015", "3.6%", "good"]],
          { see: "Each bar is the winning error on ImageNet's 1,000-class test. It fell from 26% to 3.6% in four years, below the roughly 5% a careful human gets on the same task. Each network added one idea the next one kept.",
            tip: "Top-5 error means the right label wasn't among the model's five best guesses." }],
        ["concept", "LeNet", "Two small conv + pool stages and about 60,000 weights. In the 1990s it read handwritten digits on bank cheques.",
          V(SQ(top, [{ t: "32×32", sub: "input", tone: "amber" }, { t: "6@28×28", sub: "conv 5×5" }, { t: "6@14×14", sub: "pool" }, { t: "16@10×10", sub: "conv 5×5" },
            { t: "16@5×5", sub: "pool" }, { t: "120", sub: "dense" }, { t: "84", sub: "dense" }, { t: "10", sub: "digits", tone: "orange" }], { chain: true, pulse: true }), weights(0)),
          { see: "Top: LeNet's layers left to right with the shape after each: 6 maps of 28 × 28, pooled to 14 × 14, then 16 maps, then dense layers down to 10 digit scores. Bottom: its 0.06M weights, invisible next to later networks.",
            tip: "It already had the full recipe: convolution, pooling, then a classifier. Computers and datasets were simply too small to go further." }],
        ["concept", "AlexNet", "8 layers, 60M weights, ReLU, dropout and two GPUs. It cut ImageNet error from 26% to 15% and kicked off the deep learning boom.",
          V(SQ(top, [{ t: "227×227×3", sub: "input", tone: "amber" }, { t: "96@55²", sub: "conv 11×11" }, { t: "256@27²", sub: "conv 5×5" }, { t: "384@13²", sub: "conv 3×3" },
            { t: "384@13²", sub: "conv 3×3" }, { t: "256@13²", sub: "conv 3×3" }, { t: "4096", sub: "dense" }, { t: "4096", sub: "dense" }, { t: "1000", sub: "classes", tone: "orange" }], { chain: true, pulse: true }), weights(1)),
          { see: "Top: AlexNet's 5 conv layers and 3 dense layers (pools left out). The first layer uses big 11 × 11 kernels with stride 4. Bottom: 60M weights, 1,000× LeNet, most of them in the two 4,096-wide dense layers.",
            tip: "The model was too big for one GPU of the time, so it was split across two. Data and compute were the real breakthrough." }],
        ["concept", "VGG", "Only 3×3 kernels, stacked 16 to 19 layers deep. Two 3×3 layers see as far as one 5×5 but use 18 weights instead of 25.",
          V(SQ(top, [{ t: "224²", sub: "input", tone: "amber" }, { t: "64 × 2", sub: "at 224²" }, { t: "128 × 2", sub: "at 112²" }, { t: "256 × 3", sub: "at 56²" },
            { t: "512 × 3", sub: "at 28²" }, { t: "512 × 3", sub: "at 14²" }, { t: "4096 × 2", sub: "dense" }, { t: "1000", sub: "classes", tone: "orange" }], { chain: true, pulse: true }),
            BR([0, 3.4, 13, 6.4], [{ label: "one 5×5", v: 25, tone: "rose" }, { label: "two 3×3", v: 18, tone: "green" }, { label: "one 7×7", v: 49, tone: "rose" }, { label: "three 3×3", v: 27, tone: "green" }],
              { title: "Weights per channel for the same view" })),
          [["VGG-16", "138M weights", "warn"], ["Top-5 error", "7.3%"]],
          { see: "Top: VGG-16 is five stages of stacked 3 × 3 convs (channels × repeats, map size below), each ending in a pool, then three dense layers. Bottom: stacked small kernels see as far as one big kernel with fewer weights, and get a ReLU between each.",
            tip: "Most of VGG's 138M weights sit in the first dense layer: 7 × 7 × 512 × 4,096 ≈ 103M." }],
        ["problem", "Deeper got worse", "A plain 56-layer net trained worse than a 20-layer one. Not overfitting: the extra layers were simply too hard to optimise.",
          V(PL(FULL, { x: [0, 6], y: [0, 20], xt: [0, 2, 4, 6], yt: [0, 5, 10, 15, 20], xlabel: "training iterations (×10k)", ylabel: "training error %",
            fns: [{ f: (x) => 4 + 16 * Math.exp(-x / 1.3), tone: "blue", label: "20 layers", lx: 4.6 }, { f: (x) => 8 + 12 * Math.exp(-x / 1.6), tone: "rose", label: "56 layers", lx: 4.6 }] })),
          [["20 layers", "lower error", "good"], ["56 layers", "higher error", "bad"]],
          { see: "Both curves are training error, not test error. The deeper plain network (rose) ends at about 8%, the shallow one (blue) at about 4%. If depth only caused overfitting, the 56-layer net would at least fit the training data better. It can't even do that.",
            tip: "In theory the extra 36 layers could just copy their input and match the 20-layer net. Plain layers find copying surprisingly hard to learn." }],
        ["fix", "ResNet: skip connections", "Each block adds its input back to its output: y = F(x) + x. The block only learns a correction, and gradients ride the shortcut.",
          V(SQ([0, 0.8, 13, 3.6], [{ t: "x", tone: "teal" }, "conv 3×3", "ReLU", "conv 3×3", { t: "+", tone: "orange" }, "ReLU", { t: "y", tone: "violet" }],
            { chain: true, pulse: true, arcs: [{ a: 0, b: 4, w: 0.8, tone: "orange", label: "skip: add x back" }] }),
            BR([0, 4, 13, 6.4], [{ label: "AlexNet", v: 8 }, { label: "VGG-19", v: 19 }, { label: "GoogLeNet", v: 22 }, { label: "ResNet-152", v: 152, tone: "green" }], { title: "Layers in the network" })),
          [["Depth", "152 layers"], ["Top-5 error", "3.6%", "good"]],
          { see: "Top: one residual block. The input x goes through two convs and is also carried over the arc and added back at “+”. If the convs aren't helping they can learn to output 0, and the block passes x through. Bottom: this let ResNet go to 152 layers.",
            tip: "Skip connections are everywhere now: every transformer block has two of them." }],
        ["concept", "EfficientNet", "Grow depth, width and image size together by fixed ratios. EfficientNet-B0 beats ResNet-50 with about 5× fewer weights.",
          V(PL(FULL, { x: [0, 70], y: [74, 86], xt: [0, 20, 40, 60], yt: [76, 80, 84], xlabel: "weights (millions)", ylabel: "ImageNet top-1 %",
            fns: [{ f: lerp([[5.3, 77.1], [12, 81.6], [66, 84.3]]), tone: "green", label: "EfficientNet", lx: 30 }, { f: lerp([[25.6, 76], [60.2, 77.8]]), tone: "slate", dash: true }],
            pts: [{ x: 5.3, y: 77.1, label: "B0", tone: "green" }, { x: 12, y: 81.6, label: "B3", tone: "green" }, { x: 66, y: 84.3, label: "B7", tone: "green", left: true },
              { x: 25.6, y: 76, label: "ResNet-50", tone: "slate" }, { x: 60.2, y: 77.8, label: "ResNet-152", tone: "slate", left: true }] })),
          [["EfficientNet-B0", "5.3M · 77%", "good"], ["ResNet-50", "25.6M · 76%"]],
          { see: "Each dot is a model: further left means fewer weights, higher means more accurate. The EfficientNet family (green) sits above and left of the ResNets (grey): B0 beats ResNet-50 with a fifth of the weights, and B7 reaches 84.3%.",
            tip: "Going from B0 to B1 multiplies depth by about 1.2, width by 1.1 and image size by 1.15, all at once. The ratios came from a search." }],
        ["concept", "Vision Transformer", "Cut the image into 16×16-pixel patches, 196 for a 224-pixel image. Treat each patch like a word token and run a standard transformer.",
          V(G([0, 0.8, 4.4, 5.8], [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16]], { colors: picT, title: "Image → patches" }),
            SQ([4.9, 1.0, 13, 5.4], [{ t: "CLS", tone: "violet", sub: "class" }, tok(1), tok(2), tok(5), tok(6), tok(7), tok(13), tok(16)],
              { arcs: [{ a: 0, b: 4, w: 0.8, tone: "violet", label: "CLS ↔ sun" }, { a: 4, b: 5, w: 0.6, tone: "orange" }, { a: 2, b: 7, w: 0.25, tone: "slate" }] }),
            TX([6.5, 6.35], "each patch: 16 × 16 × 3 = 768 numbers → one token", { size: 15 })),
          { see: "Left: the image cut into patches (4 × 4 shown; a real 224-pixel image gives 14 × 14 = 196). Right: some of the patch tokens in a row, each with its position added, plus a CLS token whose output is used to classify. Attention arcs let any patch look at any other from the very first layer.",
            tip: "Patch 16 × 16 × 3 = 768 numbers, which a linear layer maps to a 768-wide token: the same width as BERT-base." }],
        ["tradeoff", "CNN or transformer?", "ViTs build in fewer assumptions about images, so they need more data. Pretrained on 1.3M images a ResNet wins; on 300M images a ViT pulls ahead.",
          V(PL(FULL, { x: [0.6, 3.4], y: [72, 90], yt: [75, 80, 85, 90], xlabel: "pretraining images (1.3M → 14M → 300M)", ylabel: "ImageNet top-1 %",
            vlines: [{ x: 1, label: "1.3M" }, { x: 2, label: "14M" }, { x: 3, label: "300M" }],
            fns: [{ f: lerp([[1, 77.5], [2, 84], [3, 87.5]]), tone: "blue" }, { f: lerp([[1, 75], [2, 84.5], [3, 88.5]]), tone: "violet" }],
            pts: [{ x: 1, y: 77.5, label: "CNN 77.5%", tone: "blue" }, { x: 1, y: 75, label: "ViT 75%", tone: "violet" }, { x: 3, y: 88.5, label: "ViT 88.5%", tone: "violet", left: true }, { x: 3, y: 87.5, label: "CNN 87.5%", tone: "blue", left: true }] })),
          { see: "ImageNet accuracy against how many images each model was pretrained on. With only ImageNet's 1.3M images the CNN (blue) is ahead. With 300M the ViT (violet) overtakes it, because it learns from data what a CNN has built in.",
            tip: "ConvNeXt later showed a modernised CNN can match ViTs, so both are fine choices today. Hybrids put a few conv layers before the transformer." }],
      ], "Intermediate");
    }

    // ---------------------------------------------------------------- transfer-learning
    {
      const L = [4, 6, 6, 6, 4], names = ["photo", "edges", "textures", "parts", "head"], outs = ["scratch", "dent", "crack", "stain"];
      const nbox = [0, 1.3, 9.4, 6.4], acc = (items, hi) => BR([10, 0.8, 13, 6.4], items, { title: "Validation", max: 100, unit: "%", hi });
      const all = (li) => Array.from({ length: L[li] }, (_, k) => [li, k]);
      const tag = (txt) => [TX([2.6, 1.0], txt[0], { size: 14, tone: "slate" }), TX([8.3, 1.0], txt[1], { size: 14, tone: "orange" })];
      const crack = [[1, 1, 1, 1, 1], [1, 8, 1, 1, 1], [1, 1, 8, 1, 1], [1, 1, 1, 8, 8], [1, 1, 1, 1, 1]];
      const flip = crack.map((r) => [...r].reverse());
      const shift = crack.map((r, i) => r.map((_, j) => (i > 0 && j > 0 ? crack[i - 1][j - 1] : 1)));
      const bright = crack.map((r) => r.map((x) => x + 2));
      const ft = (x) => 94 - 69 * Math.exp(-x / 200), sc = (x) => 25 + 47.5 * (1 - Math.exp(-x / 800));
      const mini = (k, tones) => NT([k * 4.5, 1.6, k * 4.5 + 4, 5.6], { layers: [3, 4, 4, 2], tones });
      BP.L("transfer-learning", "Reusing a model trained on millions of images for your small dataset.", [
        ["problem", "Only 800 photos", "800 labelled photos of 4 defect types can't train 25 million weights from scratch. The model just memorises.",
          V(PL(FULL, { x: [0, 30], y: [0, 100], xt: [0, 10, 20, 30], yt: [25, 50, 75, 100], xlabel: "epochs", ylabel: "accuracy %",
            hlines: [{ y: 25, label: "random guess (4 classes)" }],
            fns: [{ f: (x) => 99 - 74 * Math.exp(-x / 6), tone: "blue", label: "train 99%", lx: 24 }, { f: (x) => 55 - 30 * Math.exp(-x / 4), tone: "rose", label: "validation 55%", lx: 22 }] })),
          [["Train", "99%"], ["Validation", "55%", "bad"]],
          { see: "Training from random weights: training accuracy (blue) climbs to 99% while validation accuracy (rose) stalls at 55%. The gap is memorisation: 25 million weights can store 800 photos instead of learning what a dent looks like." }],
        ["concept", "Borrow a trained backbone", "A network trained on ImageNet's 1.2M photos already knows edges, textures and shapes. Keep those layers (the backbone) and swap in a new 4-class head.",
          V(...tag(["pretrained backbone", "new head"]), NT(nbox, { layers: L, names, outs, tones: ["teal", "green", "green", "green", "orange"] }),
            BR([10, 0.8, 13, 6.4], [{ label: "ImageNet", v: 1200, note: "1.2M", tone: "green" }, { label: "Yours", v: 0.8, note: "800", tone: "orange" }], { title: "Labelled photos" })),
          { see: "The green layers come pretrained from ImageNet and turn any photo into useful features. Only the orange head is new, with one output per defect type. On the right, why this works: ImageNet's 1.2 million labelled photos against your 800.",
            tip: "Early layers learn very general features: edges and textures look the same in cats, cars and circuit boards." }],
        ["concept", "Freeze, train the head", "Lock the backbone and train only the head: 2,048 × 4 weights + 4 biases = 8,196. It takes minutes, even on a laptop.",
          V(...tag(["frozen", "trains"]), NT(nbox, { layers: L, names, outs, tones: ["slate", "slate", "slate", "slate", "orange"], hot: [...all(3), ...all(4)], pulse: "back" }),
            acc([{ label: "scratch", v: 55, tone: "rose" }, { label: "head only", v: 85, tone: "green" }], 1)),
          [["Trainable weights", "8,196"], ["Validation", "85%", "good"]],
          { see: "The grey layers are frozen. Gradients (red dots) flow back only through the head's wires, so only those 8,196 weights change. Validation accuracy jumps from 55% to 85%, because the frozen backbone already gives good features." }],
        ["concept", "Fine-tune deeper", "Then unfreeze the last block and train it with a tiny learning rate, so you adjust what it knew instead of erasing it.",
          V(...tag(["frozen  ·  last block 1e-5", "head 1e-3"]), NT(nbox, { layers: L, names, outs, tones: ["slate", "slate", "slate", "amber", "orange"], hot: [...all(2), ...all(3), ...all(4)], pulse: "back" }),
            acc([{ label: "scratch", v: 55, tone: "rose" }, { label: "head", v: 85 }, { label: "fine-tune", v: 93, tone: "green" }], 2)),
          [["Validation", "93%", "good"]],
          { see: "Now the last backbone block (amber) learns too, 100× more gently than the head (1e-5 vs 1e-3). The red gradient dots reach one layer further back, while the early edge layers stay frozen. Validation climbs to 93%.",
            tip: "Train the head first, then unfreeze. A random head sends huge gradients that can wreck the pretrained weights." }],
        ["insight", "Far less data needed", "A pretrained model reaches 93% with your 800 photos. From scratch, even 2,000 photos only gets about 69%.",
          V(PL(FULL, { x: [0, 2000], y: [0, 100], xt: [0, 500, 1000, 1500, 2000], yt: [25, 50, 75, 100], xlabel: "labelled photos", ylabel: "validation %",
            vlines: [{ x: 800, label: "your 800" }],
            fns: [{ f: ft, tone: "green", label: "fine-tuned", lx: 1500 }, { f: sc, tone: "rose", label: "from scratch", lx: 1450 }],
            pts: [{ x: 800, y: ft(800), label: "93%", tone: "green", left: true }, { x: 800, y: sc(800), label: "55%", tone: "rose", left: true }] })),
          { see: "Accuracy against the number of labelled photos. The fine-tuned curve (green) shoots up within the first few hundred; the from-scratch curve (rose) crawls. At your 800 photos (dashed line) the gap is 93% against 55%.",
            tip: "Both curves start at 25%: random guessing among 4 classes." }],
        ["concept", "Augment the little data", "Random crops, flips, small rotations and colour changes turn 800 photos into endless variations.",
          V(G(four(0, 0.8, 5.6), crack, { shade: true, tone: "rose", max: 10, title: "Original" }), G(four(1, 0.8, 5.6), flip, { shade: true, tone: "rose", max: 10, title: "Flipped" }),
            G(four(2, 0.8, 5.6), shift, { shade: true, tone: "rose", max: 10, title: "Shifted" }), G(four(3, 0.8, 5.6), bright, { shade: true, tone: "rose", max: 10, title: "Brighter (+2)" }),
            TX([6.5, 6.1], "high numbers = the crack", { size: 15 })),
          { see: "One photo of a crack (the 8s) and three random variants: mirrored, shifted one pixel down and right (cropping one crack pixel off), and brightened by 2. Each epoch draws fresh variants, so the model learns the crack, not one photo's angle or lighting.",
            tip: "Mixup and CutMix go further by blending two images and their labels; they're standard in modern training recipes." }],
        ["problem", "Common mistakes", "Mismatched preprocessing, augmenting the validation set, and flips that change the meaning are the usual quiet failures.",
          V(G([0.3, 0.8, 5.3, 3.8], [[-2.12, -1.02, 0.07], [1.15, 2.25, 0.07]], { shade: true, fmt: 2, max: 255, title: "Trained on (scaled)" }), TX([6.5, 2.65], "≈ 100× too big →", { size: 16, tone: "rose" }),
            G([7.7, 0.8, 12.7, 3.8], [[0, 64, 128], [191, 255, 128]], { shade: true, tone: "rose", max: 255, title: "Fed at serving (raw)" }),
            TX([6.5, 4.7], "Also quiet: augmenting the validation set", { size: 15 }),
            TX([6.5, 5.35], "flips that change meaning (text, X-rays)", { size: 15 }), TX([6.5, 6.0], "BGR vs RGB channel order", { size: 15 })),
          { see: "Left: the scaled values the backbone saw in training, roughly −2 to +2. Right: the same pixels sent raw at serving time, up to 255, about 100× too big. Nothing crashes; the features are just wrong and accuracy quietly drops." }],
        ["insight", "Pick a strategy", "Little data, similar images: freeze. More data, or a very different domain like X-rays or satellites: fine-tune more layers.",
          V(TX([2, 1.0], "Few photos, everyday", { size: 15 }), TX([6.5, 1.0], "More photos, everyday", { size: 15 }), TX([11, 1.0], "X-rays, satellites", { size: 15 }),
            mini(0, ["slate", "slate", "slate", "orange"]), mini(1, ["slate", "slate", "amber", "orange"]), mini(2, ["amber", "amber", "amber", "orange"]),
            TX([2, 6.3], "head only", { size: 15, tone: "orange" }), TX([6.5, 6.3], "+ top block", { size: 15, tone: "orange" }), TX([11, 6.3], "tune everything", { size: 15, tone: "orange" })),
          { see: "Three ways to reuse the same pretrained network. Grey layers stay frozen, amber ones fine-tune gently and the orange head always trains. The less data you have and the closer it is to everyday photos, the more you freeze.",
            tip: "Always start pretrained. timm and torchvision ship hundreds of backbones; DINOv2 and CLIP features are strong general starting points." }],
      ], "Beginner");
    }

    // ---------------------------------------------------------------- object-detection
    {
      const street = [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 1, 0, 0, 2, 0, 0, 3, 0], [0, 1, 1, 0, 2, 2, 2, 0, 3, 0], [1, 1, 1, 0, 2, 2, 2, 0, 3, 0], [4, 4, 4, 4, 4, 4, 4, 4, 4, 4]];
      const col = paint(street, [null, "amber", "blue", "violet", "slate"]);
      const lab = street.map((r, i) => r.map((_, j) => (i === 2 && j === 1 ? "dog" : i === 2 && j === 5 ? "car" : i === 2 && j === 8 ? "person" : "")));
      const boxes = [{ r0: 1, c0: 0, r1: 3, c1: 2, tone: "orange", label: "dog 0.92" }, { r0: 1, c0: 4, r1: 3, c1: 6, tone: "orange", label: "car 0.88" }, { r0: 1, c0: 8, r1: 3, c1: 8, tone: "orange", label: "person 0.75" }];
      const plain = boxes.map((b) => ({ ...b, label: null }));
      const io = [[0, 0, 0, 0, 0, 0, 0, 0], [0, 1, 1, 3, 3, 2, 2, 0], [0, 1, 1, 3, 3, 2, 2, 0], [0, 1, 1, 3, 3, 2, 2, 0], [0, 1, 1, 3, 3, 2, 2, 0], [0, 0, 0, 0, 0, 0, 0, 0]];
      const ioC = paint(io, [null, "orange", "blue", "violet"]);
      const centre = paint([[0, 0, 0, 0, 0], [0, 0, 0, 0, 0], [0, 0, 1, 0, 0], [0, 0, 0, 0, 0], [0, 0, 0, 0, 0]], [null, "orange"]);
      const anchor = (r0, c0, r1, c1) => ({ colors: centre, boxes: [{ r0, c0, r1, c1, tone: "cyan" }] });
      const tall = [[0, 1, 1, 1, 0], [0, 1, 1, 1, 0], [0, 1, 1, 1, 0], [0, 1, 1, 1, 0], [0, 1, 1, 1, 0]];
      const square = [[0, 0, 0, 0, 0], [0, 1, 1, 1, 0], [0, 1, 1, 1, 0], [0, 1, 1, 1, 0], [0, 0, 0, 0, 0]];
      const wide = [[0, 0, 0, 0, 0], [1, 1, 1, 1, 1], [1, 1, 1, 1, 1], [1, 1, 1, 1, 1], [0, 0, 0, 0, 0]];
      const far = col.map((r, i) => r.map((c, j) => (i === 0 && j === 9 ? "rose" : c)));
      const scene = (o = {}) => G([0, 0.8, 8.2, 6.0], lab, { colors: col, title: "Street photo (each cell 32 px)", ...o });
      BP.L("object-detection", "Finding every object in an image with a box, a label and a score.", [
        ["concept", "What and where", "Detection outputs a list of boxes, each with a class and a confidence score, like “dog at x 0, y 32, size 96 × 96, 92%”.",
          V(scene({ vals: blank(lab), boxes }), BR([8.8, 0.8, 13, 6.4], [{ label: "dog", v: 0.92, tone: "amber" }, { label: "car", v: 0.88, tone: "blue" }, { label: "person", v: 0.75, tone: "violet" }], { title: "Score", max: 1, fmt: 2 })),
          { see: "A street scene where each cell is 32 × 32 pixels. Each object gets a box, the smallest rectangle around it (so it also covers some background), plus a label and a score. Unlike classification, the number of outputs changes with the image.",
            tip: "A box is usually 4 numbers: x, y, width, height (or two corners). Everything else is the class and the score." }],
        ["concept", "IoU: how good is a box?", "Intersection over union: overlap ÷ combined area. Two 4×4 boxes shifted by 2 cells share 8 cells, so IoU = 8 ÷ 24 = 0.33.",
          V(G([0, 0.8, 6.3, 5.6], blank(io), { colors: ioC, boxes: [{ r0: 1, c0: 1, r1: 4, c1: 4, tone: "orange", label: "predicted" }, { r0: 1, c0: 3, r1: 4, c1: 6, tone: "blue", label: "true" }] }), TX([3.15, 6.2], "IoU = 8 / (16 + 16 − 8) = 0.33", { size: 15 }),
            BR(R2, [{ label: "0", v: 1, tone: "green" }, { label: "1", v: 0.6, tone: "green" }, { label: "2", v: 0.33, tone: "rose" }, { label: "3", v: 0.14, tone: "rose" }, { label: "4", v: 0, tone: "rose" }],
              { title: "IoU vs shift (cells)", max: 1, fmt: 2, hi: 2 })),
          { see: "Orange is the predicted box, blue the true one and violet their 8 shared cells. The union is 16 + 16 − 8 = 24 cells. On the right, IoU drops fast as the box slides: shifted by 2 cells it is already below the usual 0.5 pass mark.",
            tip: "IoU is used everywhere in detection: to match predictions to truth, to train, to remove duplicates and to score models." }],
        ["concept", "Anchors", "Place a few template boxes (tall, square, wide) at every grid cell. The model predicts small corrections to each, plus “is something here?”.",
          V(G([0.2, 0.8, 3.8, 4.8], blank(tall), { ...anchor(0, 1, 4, 3), title: "Tall" }), G([4.7, 0.8, 8.3, 4.8], blank(square), { ...anchor(1, 1, 3, 3), title: "Square" }),
            G([9.2, 0.8, 12.8, 4.8], blank(wide), { ...anchor(1, 0, 3, 4), title: "Wide" }),
            TX([6.5, 5.55], "13 × 13 cells × 3 anchors = 507 candidate boxes", { size: 15 }),
            TX([6.5, 6.2], "each predicts: shift (dx, dy), stretch (dw, dh), object?, class", { size: 14, tone: "slate" })),
          { see: "The same grid cell (orange) gets three starting boxes (blue outlines) of different shapes. The network predicts how to shift and stretch each one and whether anything is inside. On a 13 × 13 grid that is 507 candidates, most of them empty background.",
            tip: "Newer detectors such as FCOS and recent YOLO versions are anchor-free: they predict box edges directly from each location." }],
        ["concept", "Two-stage vs one-stage", "Two-stage detectors propose ~300 likely regions, then classify and refine each one. One-stage detectors predict every box in a single pass.",
          V(SQ([0, 0.8, 13, 3.0], ["photo", "backbone", { t: "proposals", sub: "~300 regions" }, { t: "crop each", sub: "from features" }, { t: "classify", sub: "+ refine box" }, { t: "boxes", tone: "orange" }],
            { chain: true, pulse: true, title: "Two-stage: Faster R-CNN" }),
            SQ([0, 3.8, 13, 6.0], ["photo", "backbone", { t: "dense head", sub: "every cell at once" }, { t: "boxes", tone: "orange" }], { chain: true, pulse: true, title: "One-stage: YOLO, SSD" })),
          [["Two-stage", "~5–15 fps", "warn"], ["One-stage", "30–150+ fps", "good"]],
          { see: "Top: Faster R-CNN looks twice. A small network proposes regions, then each region is cropped from the features and examined closely. Bottom: one-stage detectors skip the proposals and read all boxes off the feature grid at once, so their dot gets through sooner.",
            tip: "In interviews, frame it as a trade-off: two-stage for accuracy on hard, small objects; one-stage for real time. The gap has mostly closed." }],
        ["concept", "One-stage: YOLO", "YOLO splits the image into a grid. The cell holding an object's centre predicts its box, an “object here?” score and class scores.",
          V(scene({ boxes: plain, hi: [[2, 1, "rose"], [2, 5, "rose"], [2, 8, "rose"]], title: "Cells holding a centre" }),
            BR([8.8, 0.8, 13, 6.4], [{ label: "object?", v: 0.95, tone: "orange" }, { label: "dog", v: 0.97, tone: "amber" }, { label: "car", v: 0.02 }, { label: "person", v: 0.01 }], { title: "The dog's cell", max: 1, fmt: 2 })),
          [["Score", "0.95 × 0.97 ≈ 0.92"]],
          { see: "Inside each box, the cell ringed in red holds the box's centre : those three cells are responsible for the dog, the car and the person; every other cell should say “no object”. The bars show the dog's cell: 0.95 sure something is there and 0.97 that it's a dog, giving the 0.92 score from the first step." }],
        ["fix", "Non-max suppression", "Detectors fire several boxes on the same dog. Keep the top score, drop any box overlapping it with IoU above 0.5, and repeat with what's left.",
          V(HT([0, 0.8, 6.3, 6.4], { rows: ["dog A", "dog B", "dog C", "cat"], cols: ["dog A", "dog B", "dog C", "cat"], fmt: 2, title: "IoU between boxes",
            vals: [[1, 0.8, 0.62, 0], [0.8, 1, 0.55, 0], [0.62, 0.55, 1, 0], [0, 0, 0, 1]], hi: [[0, 1], [0, 2]] }),
            BR(R2, [{ label: "dog A", v: 0.92, note: "0.92 keep", tone: "green" }, { label: "dog B", v: 0.85, note: "0.85 drop", tone: "rose" }, { label: "dog C", v: 0.71, note: "0.71 drop", tone: "rose" },
              { label: "cat", v: 0.6, note: "0.60 keep", tone: "green" }], { title: "Scores, best first", max: 1 })),
          { see: "Left: how much each pair of boxes overlaps. Dog B and dog C overlap the top box, dog A, by 0.80 and 0.62 (ringed), so both are dropped. The cat overlaps nothing and is kept. Two objects remain out of four boxes.",
            tip: "Set the NMS threshold too low and you lose real objects standing close together, like people in a crowd." }],
        ["concept", "Measuring: mAP", "For each class, rank detections by score and trace precision against recall. The area under that curve is AP; the mean over classes is mAP.",
          V(PL([0, 0.8, 13, 5.8], { x: [0, 1], y: [0, 1.08], xt: [0, 0.25, 0.5, 0.75, 1], yt: [0, 0.5, 1], xlabel: "recall (share of real objects found)", ylabel: "precision",
            fns: [{ f: (r) => 1 - Math.pow(r, 6), tone: "green", area: true, label: "dog AP 0.86", lx: 0.12 }, { f: (r) => 1 - Math.pow(r, 1.2), tone: "violet", area: true, label: "person AP 0.55", lx: 0.42 }] }),
            TX([6.5, 6.4], "mAP = (0.86 + 0.55) / 2 = 0.70", { size: 16 })),
          [["mAP here", "0.70"], ["Strong on COCO", "50%+"]],
          { see: "Each curve walks down one class's detections from highest score to lowest. Precision is the share of boxes so far that were right; recall is the share of real objects found. The shaded areas are the APs, 0.86 for dogs and 0.55 for people; their mean is the mAP.",
            tip: "COCO's main mAP also averages over IoU thresholds from 0.5 to 0.95, rewarding tight boxes, not just roughly right ones." }],
        ["tradeoff", "The hard parts", "Tiny objects, crowds and rare classes are where detectors fail. Speed versus accuracy is the main design choice.",
          V(G([0, 0.8, 8.2, 6.0], lab, { colors: far, title: "A far-away person: one cell", boxes: [...plain, { r0: 0, c0: 9, r1: 0, c1: 9, tone: "rose" }] }),
            BR([8.8, 0.8, 13, 6.4], [{ label: "small", v: 0.3, tone: "rose" }, { label: "medium", v: 0.52 }, { label: "large", v: 0.65, tone: "green" }], { title: "AP by object size", max: 1, fmt: 2 })),
          { see: "The far person (red box, top right) covers a single 32-pixel cell. After the backbone shrinks the image 32×, almost nothing of them is left, so the detector misses them. On the right, a typical detector's accuracy by object size: small objects score about half as well as large ones.",
            tip: "Higher input resolution and multi-scale feature pyramids help small objects, at a speed cost. DETR-style detectors predict a fixed set of boxes and skip NMS entirely." }],
      ], "Intermediate");
    }

    // ---------------------------------------------------------------- segmentation
    {
      const seg = [[0, 0, 0, 0, 0, 0, 1, 1], [0, 0, 0, 0, 0, 1, 1, 1], [0, 0, 0, 0, 0, 1, 1, 1], [2, 2, 3, 2, 2, 2, 3, 3], [2, 2, 3, 2, 2, 2, 3, 3], [3, 3, 3, 3, 3, 3, 3, 3]];
      const TONES = ["cyan", "green", "orange", "slate"];
      const photo = seg.map((r, i) => r.map((c, j) => [210, 70, 40, 120][c] + ((i * 7 + j * 3) % 5) * 3));
      const car = (i, j) => (seg[i][j] !== 2 ? 0 : j < 2 ? 1 : 2);
      const inst = seg.map((r, i) => r.map((_, j) => [null, "orange", "violet"][car(i, j)]));
      const instV = seg.map((r, i) => r.map((_, j) => ["", "1", "2"][car(i, j)]));
      const pan = seg.map((r, i) => r.map((c, j) => (c === 2 ? [null, "orange", "violet"][car(i, j)] : TONES[c])));
      const panV = seg.map((r, i) => r.map((c, j) => (c === 2 ? "c" + car(i, j) : String(c))));
      const carBox = [{ r0: 3, c0: 0, r1: 4, c1: 1, tone: "orange", label: "car 1" }, { r0: 3, c0: 3, r1: 4, c1: 5, tone: "violet", label: "car 2" }];
      const m1 = [[0, 1, 1, 0], [1, 1, 1, 1], [1, 1, 1, 1], [0, 1, 0, 1]], m2 = [[0, 0, 1, 1, 0, 0], [0, 1, 1, 1, 1, 0], [1, 1, 1, 1, 1, 1], [1, 1, 1, 1, 1, 1], [0, 1, 0, 0, 1, 0]];
      const dice = [[0, 0, 0, 0, 0, 0], [0, 2, 3, 3, 1, 0], [0, 2, 3, 3, 3, 0], [0, 2, 3, 3, 0, 0], [0, 0, 0, 0, 0, 0]];
      const sam = seg.map((r, i) => r.map((_, j) => (car(i, j) === 2 ? "violet" : null)));
      const st = [256, 128, 64, 32, 16, 32, 64, 128, 256];
      const stLab = ["input", "enc 1", "enc 2", "enc 3", "bottleneck", "dec 3", "dec 2", "dec 1", "mask"];
      const stTone = ["slate", "blue", "blue", "blue", "violet", "teal", "teal", "teal", "orange"];
      BP.L("segmentation", "Labelling every pixel: semantic, instance and panoptic, U-Net and SAM.", [
        ["concept", "A label for every pixel", "Segmentation outputs a mask the size of the image, with a class for every pixel. Here 48 pixels become 48 labels.",
          V(G([0, 0.8, 6.3, 5.9], photo, { shade: true, tone: "amber", title: "Photo (brightness)" }), G([6.9, 0.8, 13, 5.9], seg, { colors: paint(seg, TONES), title: "Mask (class per pixel)" }),
            TX([9.95, 6.45], "0 sky · 1 tree · 2 car · 3 road", { size: 15 }), TX([3.15, 6.45], "48 numbers in", { size: 15 })),
          { see: "Left: the photo as brightness numbers. Right: what the model outputs, one class number per pixel, coloured by class. A real mask is the same at full resolution: exact outlines instead of boxes.",
            tip: "Self-driving cars, photo background removal and tumour outlining in medical scans are all segmentation." }],
        ["concept", "Three flavours", "Semantic: a class per pixel. Instance: a separate mask per object. Panoptic: both, so every pixel gets a class and each object an ID.",
          V(G([0, 0.8, 4.1, 6.4], seg, { colors: paint(seg, TONES), title: "Semantic" }), G([4.45, 0.8, 8.55, 6.4], instV, { colors: inst, title: "Instance" }),
            G([8.9, 0.8, 13, 6.4], panV, { colors: pan, title: "Panoptic" })),
          { see: "One street, three outputs. Semantic paints both cars the same “car” class (2). Instance separates car 1 from car 2 but ignores sky, tree and road. Panoptic does both, covering every pixel and naming each car." }],
        ["concept", "Shrink, then grow", "An encoder shrinks the image into small, meaningful features. A decoder grows it back to full size to place each label.",
          V(BR(FULL, st.map((v, k) => ({ label: stLab[k], v, tone: stTone[k], note: v + "²" })), { title: "Feature map size at each stage" })),
          { see: "Each bar is the feature map's size at one stage. The encoder (blue) halves it four times, from 256 to a 16 × 16 bottleneck that knows “there's a car around here”. The decoder (teal) doubles it back to 256 so every pixel gets a label.",
            tip: "While the size shrinks, the channel count grows, typically 64 → 128 → 256 → 512, so meaning replaces detail." }],
        ["fix", "U-Net skips", "Upsampling alone gives blurry borders. U-Net copies each encoder level straight across to the decoder level of the same size.",
          V(SQ(FULL, st.map((v, k) => ({ t: String(v), sub: stLab[k], tone: stTone[k] })),
            { chain: true, pulse: true, arcs: [{ a: 0, b: 8, w: 0.5, tone: "orange", label: "copy 256²" }, { a: 1, b: 7, w: 0.5, tone: "orange" }, { a: 2, b: 6, w: 0.5, tone: "orange" }, { a: 3, b: 5, w: 0.5, tone: "orange" }] })),
          { see: "The row is the U-Net laid flat: sizes shrink to 16 in the middle and grow back to 256. Each orange arc copies an encoder level to the decoder level of the same size. The decoder gets both “what” (from the bottleneck) and “exactly where” (from the copies), so borders come out crisp.",
            tip: "U-Net was built for medical images in 2015 and is still the default there. It is also the denoiser inside many diffusion models." }],
        ["concept", "Instance masks", "Mask R-CNN detects each object's box first, then predicts a small 28×28 mask inside each box. Two cars get two masks.",
          V(G([0, 0.8, 6.3, 5.9], photo, { shade: true, tone: "amber", nums: false, title: "Detector boxes", boxes: carBox }),
            G([7, 1.2, 9.7, 5.4], blank(m1), { colors: paint(m1, [null, "orange"]), title: "Mask #1" }), G([10.1, 1.2, 13, 5.4], blank(m2), { colors: paint(m2, [null, "violet"]), title: "Mask #2" }),
            TX([10, 6.1], "coarse here; 28 × 28 in the real model", { size: 14, tone: "slate" })),
          { see: "Left: the detector's two car boxes (orange and violet outlines). Right: inside each box a small mask head marks exactly which pixels belong to that car. Each mask is then stretched back to its box's size on the image.",
            tip: "Because each mask lives inside its own box, two touching cars still get separate masks." }],
        ["concept", "Loss and metrics", "Train with per-pixel cross-entropy, often plus Dice loss for small regions. Score with IoU per class, averaged over classes as mIoU.",
          V(G([0, 0.8, 6.3, 5.6], blank(dice), { colors: paint(dice, [null, "orange", "blue", "violet"]) }), TX([3.15, 6.2], "IoU = 7 / 11   ·   Dice = 2·7 / (8 + 10)", { size: 15 }),
            BR(R2, [{ label: "IoU", v: 0.64, tone: "violet" }, { label: "Dice", v: 0.78, tone: "teal" }], { max: 1, fmt: 2, title: "Scores (1 = perfect)" })),
          { see: "Violet cells are where prediction and truth agree (7), blue are true pixels the model missed (3), orange is a false alarm (1). The prediction has 8 pixels and the truth 10. IoU = 7 ÷ 11 = 0.64; Dice counts the overlap twice: 14 ÷ 18 = 0.78.",
            tip: "Dice loss is popular in medical imaging, where a tumour may be 1% of the pixels and plain cross-entropy would ignore it." }],
        ["concept", "Segment Anything", "SAM segments whatever you point at: click a point or draw a box and get a mask. It was trained on a billion masks and needs no class list.",
          V(G([0, 0.8, 6.3, 4.6], photo, { shade: true, tone: "amber", nums: false, title: "Your click", hi: [[3, 4, "rose"]] }), G([6.9, 0.8, 13, 4.6], blank(seg), { colors: sam, title: "SAM's mask" }),
            SQ([0, 5.0, 13, 6.4], [{ t: "image", tone: "amber" }, { t: "encoder", sub: "once per image" }, { t: "+ click", tone: "rose" }, { t: "decoder", sub: "ms per click" }, { t: "mask", tone: "violet" }], { chain: true, pulse: true })),
          { see: "Top left: one click (ringed) on the second car. Top right: the mask SAM returns, covering exactly that car, with no class name. Bottom: the heavy encoder runs once per image; each new click only reruns the light decoder, so masks appear as fast as you click.",
            tip: "SAM gives masks, not names. Pair it with a detector or CLIP to say what each mask is." }],
        ["tradeoff", "Pitfalls", "Pixel labels take over an hour per street scene. Small classes get drowned out, and masks must never be resized with smoothing.",
          V(BR([0, 0.8, 6.6, 6.4], [{ label: "road", v: 40 }, { label: "building", v: 25 }, { label: "sky", v: 15 }, { label: "car", v: 8 }, { label: "person", v: 2 }, { label: "pole", v: 1, tone: "rose" }], { title: "Share of pixels", unit: "%" }),
            G([7.2, 0.8, 13, 2.8], [[0, 0, 0, 2, 2, 2]], { colors: [["cyan", "cyan", "cyan", "orange", "orange", "orange"]], title: "Resize, nearest" }),
            G([7.2, 3.4, 13, 5.4], [[0, 0, 1, 1, 2, 2]], { colors: [["cyan", "cyan", "rose", "rose", "orange", "orange"]], title: "Resize, smoothed" }),
            TX([10.1, 6.1], "1 means “tree”: a label that isn't there", { size: 14, tone: "rose" })),
          { see: "Left: in a typical street dataset roads fill 40% of pixels and poles 1%, so the loss barely notices poles. Right: resizing a sky-to-car edge (0 to 2) with smoothing invents 1s, which means “tree”. Always resize masks with nearest-neighbour.",
            tip: "Labelling is the expensive part. Teams use SAM-style tools to pre-draw masks that people only correct." }],
      ], "Intermediate");
    }

    // ---------------------------------------------------------------- vision-language
    {
      const pics = ["dog", "cat", "car", "kite", "pizza", "tree"];
      const sims = [[0.9, 0.3, 0, 0.1, 0, 0.1], [0.3, 0.8, 0, 0, 0.1, 0], [0, 0.1, 0.9, 0.1, 0, 0.1], [0.1, 0, 0.1, 0.8, 0, 0.2], [0, 0.1, 0, 0, 0.9, 0], [0.1, 0, 0.1, 0.2, 0, 0.8]];
      const big = Array.from({ length: 24 }, (_, r) => Array.from({ length: 24 }, (_, c) => {
        if (Math.hypot(r - 5, c - 18) < 3.2) return "orange";
        if (Math.abs(r - 8) + Math.abs(c - 7) < 3) return "rose";
        if (r > 16 + 2 * Math.sin(c / 4)) return "green";
        return null;
      }));
      const target = [[0, 9, 0, 0, 9, 0], [0, 9, 9, 9, 9, 0], [0, 9, 3, 9, 3, 0], [0, 9, 9, 9, 9, 0], [0, 0, 9, 9, 0, 0], [0, 0, 0, 0, 0, 0]];
      let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) % 10;
      const noise = target.map((r) => r.map(() => rnd()));
      const mix = (a) => target.map((r, i) => r.map((v, j) => Math.round(a * v + (1 - a) * noise[i][j])));
      BP.L("vision-language", "Models that connect pictures and words: CLIP, captioning, multimodal LLMs and text-to-image.", [
        ["context", "Fixed label lists", "An ImageNet classifier knows exactly 1,000 labels. Ask it for “a corgi in sunglasses” and it has no way to answer.",
          V(BR(FULL, [{ label: "Pembroke corgi", v: 0.71, tone: "orange" }, { label: "Cardigan corgi", v: 0.15 }, { label: "dingo", v: 0.05 }, { label: "sunglass", v: 0.04 }, { label: "996 others", v: 0.05, tone: "slate" }],
            { title: "Classifier output over its 1,000 fixed labels", max: 1, fmt: 2 })),
          { see: "The classifier spreads its probability over its fixed list. It is 71% sure of “Pembroke corgi” and gives “sunglass” 4%, but it can't say “a corgi wearing sunglasses”, because that label doesn't exist. Language can describe anything." }],
        ["concept", "CLIP: two encoders", "CLIP has an image encoder and a text encoder that output vectors in the same space. A photo and its caption land close together.",
          V(SQ([0, 1.0, 6.3, 2.6], [{ t: "dog photo", tone: "teal" }, "image enc", { t: "512 nums", tone: "blue" }], { chain: true, pulse: true }),
            SQ([0, 4.2, 6.3, 5.8], [{ t: "“a dog”", tone: "amber" }, "text enc", { t: "512 nums", tone: "orange" }], { chain: true, pulse: true }),
            PL(R2, { x: [-1, 1], y: [-1, 1], xlabel: "shared space (2 of 512 dims)",
              pts: [{ x: 0.45, y: 0.6, label: "dog photo", tone: "blue" }, { x: 0.6, y: 0.35, label: "“a dog”", tone: "orange" }, { x: -0.55, y: 0.55, label: "cat photo", tone: "blue" },
                { x: -0.45, y: 0.3, label: "“a cat”", tone: "orange" }, { x: 0.05, y: -0.45, label: "car photo", tone: "blue" }, { x: 0.2, y: -0.7, label: "“a car”", tone: "orange" }] })),
          [["Training pairs", "400M"]],
          { see: "Left: a photo and a caption go through separate encoders, each ending in 512 numbers. Right: those vectors drawn in 2 of the 512 dimensions. Each photo (blue) lands next to its own caption (orange), so images and text can be compared with a dot product.",
            tip: "The image encoder is usually a ViT; the text encoder is a small transformer. Both are trained from scratch together." }],
        ["concept", "Contrastive training", "Take a batch of N image–caption pairs and score all N×N combinations. Push the N true pairs up and everything else down.",
          V(HT([0.5, 0.8, 12.5, 6.4], { rows: pics.map((s) => s + " photo"), cols: pics.map((s) => "“" + s + "”"), vals: sims, fmt: 1, tone: "violet", hi: pics.map((_, i) => [i, i]) })),
          { see: "Rows are photos and columns are captions from a batch of 6. The ringed diagonal holds the true pairs, which training pushes towards high similarity; every other cell is a mismatch pushed low. Dog and cat stay a little similar (0.3), which is fine. Real batches are tens of thousands wide.",
            tip: "No one labels anything: the pairs are images and their alt-text scraped from the web, which is why CLIP scaled to hundreds of millions." }],
        ["concept", "Zero-shot classification", "Write each class as text, embed it, and pick the prompt closest to the image. No training on your classes.",
          V(BR(FULL, [{ label: "“a corgi in sunglasses”", v: 0.34, tone: "green" }, { label: "“a dog”", v: 0.31 }, { label: "“a cat”", v: 0.22 }, { label: "“a car”", v: 0.11 }],
            { title: "Similarity: corgi photo vs each prompt", fmt: 2, hi: 0 })),
          { see: "The corgi photo's vector is compared with four written prompts. “a corgi in sunglasses” wins with 0.34, so CLIP answers the question the fixed classifier couldn't. Adding a class is just adding a sentence.",
            tip: "Prompt wording matters: “a photo of a {class}” beats the bare class name, and averaging several templates helps more." }],
        ["concept", "Captioning and VQA", "Feed image features into a text decoder and it can describe the picture, or answer a question about it, one word at a time.",
          V(G([0, 0.7, 1.9, 2.9], [["1", "2"], ["3", "4"]], { colors: [["cyan", "rose"], ["green", "green"]], title: "photo" }),
            SQ([0, 1.4, 13, 6.2], [{ t: "patch 1", tone: "cyan" }, { t: "patch 2", tone: "rose" }, { t: "patch 3", tone: "green" }, { t: "patch 4", tone: "green" }, "What", "colour?",
              { t: "A", tone: "amber" }, { t: "red", tone: "amber", hi: true }, { t: "kite", tone: "amber" }],
              { arcs: [{ a: 7, b: 1, w: 0.9, tone: "rose" }, { a: 8, b: 1, w: 0.6, tone: "rose" }, { a: 8, b: 0, w: 0.15, tone: "slate" }] })),
          { see: "Four image patches (patch 2 holds the red kite) and the question “What colour?” form the input. As the decoder writes “A red kite”, each new word attends back to the image: the thick arcs show “red” and “kite” looking mostly at patch 2.",
            tip: "With no question the same model writes a caption; with one it does visual question answering (VQA)." }],
        ["concept", "Multimodal LLMs", "A vision encoder turns the image into a few hundred tokens. A small projector maps them into the LLM's word space, right beside your text.",
          V(G([0, 0.8, 4.8, 6.4], blank(big), { colors: big, title: "336 px ÷ 14 px = 24 × 24" }),
            SQ([5.3, 1.0, 13, 2.6], ["patches", "ViT encoder", "projector", { t: "LLM", tone: "violet" }], { chain: true, pulse: true }),
            SQ([5.3, 3.4, 13, 5.0], [{ t: "img 1", tone: "teal" }, { t: "img 2", tone: "teal" }, { t: "…", tone: "teal" }, { t: "img 576", tone: "teal" }, "What's", "in", "this?"]),
            TX([9.15, 5.9], "576 image tokens + your words = one sequence", { size: 15 })),
          { see: "Left: a 336-pixel image cut into 24 × 24 = 576 patches of 14 pixels. Top right: each patch is encoded by a ViT and projected into the LLM's word space. Below: the LLM reads the 576 image tokens and your words as one sequence, then writes its answer.",
            tip: "LLaVA is a well-known open example of this design. Many commercial assistants accept images in broadly similar ways." }],
        ["concept", "Text-to-image", "Flip it around: a text encoder turns the prompt into vectors that steer a diffusion model, step by step, from noise to picture.",
          V(SQ([2.5, 0.8, 10.5, 2.0], [{ t: "fox", tone: "amber" }, { t: "in", tone: "amber" }, { t: "snow", tone: "amber" }], { chain: true, pulse: true }),
            G(four(0, 2.5, 6.4), mix(0), { shade: true, tone: "orange", nums: false, max: 9, title: "step 50: noise" }), G(four(1, 2.5, 6.4), mix(0.35), { shade: true, tone: "orange", nums: false, max: 9, title: "step 35" }),
            G(four(2, 2.5, 6.4), mix(0.75), { shade: true, tone: "orange", nums: false, max: 9, title: "step 15" }), G(four(3, 2.5, 6.4), mix(1), { shade: true, tone: "orange", nums: false, max: 9, title: "step 0: image" })),
          { see: "Top: the prompt's tokens, which feed every step through cross-attention. Bottom: the same 6 × 6 picture at four moments of a 50-step run. It starts as pure noise, and each step removes a little noise in the direction the prompt points, until an orange fox face on white snow is left.",
            tip: "Guidance scale (often ~7) trades variety for sticking closer to the prompt. Too high gives harsh, over-saturated images." }],
        ["tradeoff", "Known weak spots", "Web-scraped pairs carry web biases. These models struggle with counting and “left of”, can be fooled by written text, and may describe things that aren't there.",
          V(BR(L2, [{ label: "apple", v: 0.86, tone: "green" }, { label: "pear", v: 0.08 }, { label: "iPod", v: 0.01 }], { title: "Plain apple", max: 1, fmt: 2 }),
            BR(R2, [{ label: "apple", v: 0.06 }, { label: "pear", v: 0.01 }, { label: "iPod", v: 0.91, tone: "rose" }], { title: "Apple + paper note “iPod”", max: 1, fmt: 2 })),
          { see: "Left: zero-shot guesses for a plain apple, clearly “apple”. Right: the same apple with a paper note reading “iPod” stuck on it. Now “iPod” wins with 0.91: the model reads text so well that it trusts the words over the object.",
            tip: "Always test on your own images before relying on zero-shot results. A vision-language model's fluent caption can still be wrong." }],
      ], "Intermediate");
    }
  }
})();
