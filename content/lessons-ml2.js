/* ML Foundations (math, data, gradient descent, overfitting, metrics) · Classic ML Algorithms. */
(() => {
  const { n, e, f, p } = BP.S, W = BP.S.with;
  const v = (c, r, label, sub, x) => n(c, r, "object", label, sub, x);   // a value / data point
  const tg = (text, tone = "plain") => ({ tag: { text, tone } });

  // ================================================================ ML FOUNDATIONS
  {
    const tools = {
      nodes: { vec: n(0, 1, "object", "Vectors", "lists of numbers", { icon: "grid" }), der: n(3.5, 1, "object", "Derivatives", "slopes", { icon: "trend" }),
        prob: n(0, 5.2, "object", "Probability", "how likely", { icon: "chart" }), stat: n(3.5, 5.2, "object", "Mean, variance", "summaries", { icon: "gauge" }),
        m: n(7.5, 3.1, "model", "Model") },
      edges: [e("vec", "m"), e("der", "m"), e("prob", "m"), e("stat", "m")],
      flows: [f(["vec", "m"], "event", 0.6), f(["der", "m"], "event", 0.6), f(["prob", "m"], "event", 0.6), f(["stat", "m"], "event", 0.6)],
    };
    const dot = {
      nodes: { x: v(0, 3, "[120, 3, 8]", "house x"), w: v(3.5, 3, "[0.5, 10, −1]", "weights w"), s: n(7, 3, "class", "Multiply + add", "", { icon: "braces" }), o: v(10.5, 3, "82", "₹ lakh") },
      edges: [e("x", "w"), e("w", "s"), e("s", "o")], flows: [f(["x", "w", "s", "o"], "event", 1)],
    };
    const hill = {
      nodes: { a: v(0, 0.8, "w = 1", "loss 9", tg("slope −6", "bad")), b: v(3.4, 3.2, "w = 2.5", "loss 2.25", tg("slope −3", "warn")), c: v(6.8, 5.6, "w = 4", "loss 0", tg("slope 0", "good")) },
      edges: [e("a", "b", { arrow: true }), e("b", "c", { arrow: true })], flows: [f(["a", "b", "c"], "event", 0.6)],
    };
    BP.L("ml-math", "Just the vectors, slopes, probability and averages that ML actually uses.", [
      ["context", "Four tools, nothing more", "Most of ML rests on four ideas: vectors, slopes, probability and averages. You don't need a maths degree.", tools,
        { see: "The four clay blocks on the left are the math topics, and each one feeds the model on the right (blue dots). Every later lesson leans on one of these four.", tip: "If an ML formula scares you, ask which of these four it is. Usually it is just a dot product or an average." }],
      ["concept", "Data as vectors", "A vector is a list of numbers. A house becomes [120, 3, 8]: size, rooms, age. Stack many and you get a matrix.",
        W(dot, { nodes: { w: null, s: null, o: null, h: n(0, 0.6, "doc", "One house"), mx: v(4, 3, "1,000 × 3", "matrix") }, edges: [e("h", "x"), e("x", "mx")], flows: [f(["h", "x", "mx"], "write", 0.8)],
          panel: p("House → numbers", "grid", "size 120 m², 3 rooms, 8 yrs", "~ x = [120, 3, 8]", "1,000 houses → 1,000 rows", "# rows: examples, cols: features") }),
        { see: "One house (top) is turned into a vector of three numbers. Stacking 1,000 such vectors gives a matrix with one row per house, which is what a model actually receives.", tip: "In code, shapes matter most: (1000, 3) means 1,000 examples with 3 features. Most bugs are shape mismatches." }],
      ["concept", "The dot product", "Multiply matching numbers and add them up. That single operation is how a linear model makes a prediction.", dot, [["Prediction", "₹82 lakh", "good"]],
        { see: "The house vector meets the weight vector, the block multiplies each pair and adds them, and out comes 82. The panel shows the three products: 60 + 30 − 8.",
          tip: "A neural network layer is thousands of dot products at once: a matrix times a vector. That's why GPUs, built for this, matter." }],
      ["concept", "Derivatives are slopes", "A derivative says how fast the loss changes if you nudge a weight. Negative slope means increase the weight to go downhill.",
        W(hill, { panel: p("loss(w) = (w − 4)²", "trend", "slope = 2(w − 4)", "w = 1   → slope −6", "w = 2.5 → slope −3", "~ w = 4 → slope 0: bottom") }),
        { see: "Each clay block is one weight value with its loss underneath. The tag shows the slope there: steep and negative at w = 1, flat at w = 4 where the loss is lowest. Training walks down this path." }],
      ["concept", "Gradient: many slopes", "Real models have millions of weights. The gradient is just the list of slopes, one per weight, pointing uphill.",
        { nodes: { l: n(0, 3.2, "monitor", "Loss", "0.84"), g1: v(3.5, 1, "∂L/∂w₁ = −2.0"), g2: v(3.5, 3.2, "∂L/∂w₂ = 0.5"), g3: v(3.5, 5.4, "∂L/∂w₃ = 0.0"), g: v(7.5, 3.2, "[−2.0, 0.5, 0.0]", "gradient") },
          edges: [e("l", "g1"), e("l", "g2"), e("l", "g3"), e("g1", "g"), e("g2", "g"), e("g3", "g")], flows: [f(["l", "g1", "g"], "event", 0.6), f(["l", "g2", "g"], "event", 0.6), f(["l", "g3", "g"], "event", 0.6)] },
        { see: "From one loss value, we ask each weight separately how the loss would change (the three middle blocks). Together they form the gradient vector on the right. Training steps the opposite way.",
          tip: "You almost never compute gradients by hand. PyTorch and TensorFlow do it automatically with autograd." }],
      ["concept", "Probability and distributions", "Models often answer with probabilities that add up to 1. A distribution describes how likely each value is.",
        { nodes: { m: n(0, 3.2, "model", "Classifier"), c: v(4, 1, "cat", "", tg("0.7", "good")), d: v(4, 3.4, "dog", "", tg("0.2")), x: v(4, 5.8, "fox", "", tg("0.1")) },
          edges: [e("m", "c"), e("m", "d"), e("m", "x")], flows: [f(["m", "c"], "event", 1), f(["m", "d"], "event", 0.4), f(["m", "x"], "event", 0.2)],
          panel: p("Normal distribution", "chart", "heights: mean 170, sd 10", "68% within 160–180", "95% within 150–190", "# bell curve") },
        { see: "The classifier gives each animal a probability (the tags), and they sum to 1. More dots flow to 'cat' because it is the likeliest. The panel shows the bell-shaped normal distribution, the one you'll meet most.",
          tip: "Conditional probability, P(A | B), is the chance of A given you know B. It's the heart of Naive Bayes and of reading precision and recall." }],
      ["concept", "Mean and variance", "The mean is the centre; variance is the average squared distance from it. Scaling, losses and metrics all use them.",
        { nodes: { a: v(0, 1, "4"), b: v(0, 3.2, "6"), c: v(0, 5.4, "8"), m: v(4, 3.2, "mean 6", "", tg("sd ≈ 1.63")) },
          edges: [e("a", "m"), e("b", "m"), e("c", "m")], flows: [f(["a", "m"], "event", 0.5), f(["b", "m"], "event", 0.5), f(["c", "m"], "event", 0.5)],
          panel: p("Scores 4, 6, 8", "gauge", "mean = (4+6+8)/3 = 6", "var = (4+0+4)/3 ≈ 2.67", "sd = √var ≈ 1.63", "~ MSE is a mean too") },
        { see: "Three numbers flow into one summary on the right. The mean is 6, and they spread about 1.63 on either side (the standard deviation). Both values reappear when we scale features and measure error." }],
      ["insight", "Where each piece shows up", "Vectors hold the data, slopes drive training, probabilities shape outputs, averages build losses and metrics.",
        W(tools, { nodes: { vec: tg("data, layers", "good"), der: tg("training", "good"), prob: tg("outputs, loss", "good"), stat: tg("scaling, metrics", "good") } }),
        { see: "Same picture as the start, but each tool is now tagged with the job it does. Keep this map in mind as you read the next lessons.", tip: "Interview favourite: 'Why do we need derivatives?' To know which way to move each weight to reduce the loss." }],
    ]);
  }

  {
    const split = {
      nodes: { d: n(0, 3.2, "data", "10,000 houses"), tr: n(4, 1, "data", "Train", "7,000"), va: n(4, 3.2, "data", "Validation", "1,500"), te: n(4, 5.4, "data", "Test", "1,500", tg("locked", "warn")),
        m: n(8, 1, "model", "Model") },
      edges: [e("d", "tr"), e("d", "va"), e("d", "te"), e("tr", "m"), e("va", "m", "async")],
      flows: [f(["d", "tr", "m"], "write", 1), f(["va", "m"], "event", 0.5)],
    };
    const pipe = {
      nodes: { r: n(0, 3, "data", "Raw data"), c: n(3.4, 3, "worker", "Clean"), s: n(6.8, 3, "worker", "Scale + encode"), m: n(10.2, 3, "model", "Model") },
      edges: [e("r", "c"), e("c", "s"), e("s", "m")], flows: [f(["r", "c", "s", "m"], "write", 1)],
    };
    BP.L("ml-data", "Turning messy real-world data into something a model can learn from.", [
      ["context", "Features and labels", "Each row is one example. The columns you know are features; the column you want to predict is the label.",
        { nodes: { h: n(0, 3, "doc", "One row"), ft: v(4, 1.4, "Features", "size · rooms · city", { icon: "list" }), lb: v(4, 4.6, "Label", "price", { icon: "target" }), m: n(8, 3, "model", "Model") },
          edges: [e("h", "ft"), e("h", "lb"), e("ft", "m"), e("lb", "m", "async")], flows: [f(["h", "ft", "m"], "write", 1), f(["h", "lb", "m"], "event", 0.5)],
          panel: p("One example", "list", "size 120, rooms 3, Pune", "~ label: ₹85 lakh") },
        { see: "A single row splits in two: features (top) go in as inputs, and the label (bottom) is the answer the model is checked against during training. At prediction time only features are known.",
          tip: "No label column? That's unsupervised learning, like clustering. With labels it's supervised learning." }],
      ["concept", "Split before anything else", "Train on one part, tune on another, and lock a test set away until the very end.", split, [["Train", "70%"], ["Validation", "15%"], ["Test", "15%"]],
        { see: "The 10,000 houses are dealt into three piles. The model learns from Train (purple dots) and is checked on Validation (blue dots) while you tune. Test stays locked, so its score is an honest guess of real-world performance.",
          tip: "For time-based data such as sales or stock prices, split by date: train on the past, test on the future. A random split lets the model peek ahead." }],
      ["problem", "Real data is dirty", "Missing values, duplicates, typos and impossible numbers quietly ruin models. Clean before you train.",
        W(pipe, { nodes: { r: { state: "warn", tag: { text: "messy", tone: "bad" } }, s: null, m: null, o: n(6.8, 3, "data", "Clean data", "", tg("ready", "good")) }, edges: [e("r", "c"), e("c", "o")], flows: [f(["r", "c", "o"], "write", 1)],
          panel: p("Common fixes", "filter", "missing age → fill median", "duplicate rows → drop", "'pune ', 'PUNE' → 'Pune'", "! size 12,000 m² → check it") }),
        { see: "Raw data (flagged messy) passes through a cleaning step and comes out ready. The panel lists the usual problems and one fix for each.", tip: "Add a 'was missing' yes/no column when you fill gaps. Sometimes the fact that a value is missing is itself a strong signal." }],
      ["concept", "Scale the numbers", "Size runs 50–300 while rooms run 1–5. Without scaling, big-range features drown out small ones.",
        W(pipe, { nodes: { s: { label: "Standardise", state: "ok" } }, panel: p("z = (x − mean) / sd", "gauge", "size 120, mean 100, sd 40", "~ z = 0.5", "min-max: (x − min)/(max − min)", "# → values in 0..1") }),
        { see: "The highlighted 'Standardise' block rescales every number column so they share a similar range. The panel works one value: 120 m² becomes 0.5.",
          tip: "Fit the scaler on the training set only, then apply the same numbers to validation and test. Fitting on everything leaks test information." }],
      ["concept", "Encode categories", "Models need numbers, not words. One-hot encoding gives each category its own 0/1 column.",
        { nodes: { c1: n(0, 1, "doc", "\"Pune\""), c2: n(0, 3.2, "doc", "\"Delhi\""), c3: n(0, 5.4, "doc", "\"Goa\""), o1: v(4, 1, "[1, 0, 0]"), o2: v(4, 3.2, "[0, 1, 0]"), o3: v(4, 5.4, "[0, 0, 1]") },
          edges: [e("c1", "o1"), e("c2", "o2"), e("c3", "o3")], flows: [f(["c1", "o1"], "write", 0.6), f(["c2", "o2"], "write", 0.6), f(["c3", "o3"], "write", 0.6)],
          panel: p("Encodings", "hash", "one-hot  few categories", "! 1, 2, 3 → fake order", "target / hashing → many", "embeddings → huge sets") },
        { see: "Each city name on the left becomes a vector with a single 1 in its own position. No city is 'bigger' than another, which is exactly what we want.",
          tip: "Numbering cities 1, 2, 3 tells a linear model that Goa is 'three times' Pune. Use one-hot for a few categories; for 10,000 zip codes use target encoding or embeddings." }],
      ["problem", "Data leakage", "Leakage is when training data contains information the model won't have at prediction time. Scores look amazing, then collapse live.",
        W(split, { nodes: { te: { state: "hot", tag: { text: "leaked!", tone: "bad" } } }, edges: [...split.edges, e("te", "m", { label: "peek", arrow: true })], flows: [f(["d", "tr", "m"], "write", 1), f(["te", "m"], "fail", 0.8)] }),
        [["Offline", "99%", "bad"], ["Live", "61%", "bad"]],
        { see: "A red path now runs from the locked test set into the model. Whatever crosses it makes offline scores lie. Common causes: a column filled in after the event, or scaling using all data.",
          tip: "Predicting churn with a 'cancellation_reason' column is classic leakage: it only exists after the customer has left. Ask of every feature: would I know this at prediction time?" }],
      ["problem", "Imbalanced classes", "If 1 in 1,000 transactions is fraud, a model that always says 'not fraud' is 99.9% accurate and useless.",
        { nodes: { ok: n(0, 1.4, "data", "Normal", "999", { count: 3 }), fr: n(0, 4.6, "data", "Fraud", "1", tg("rare", "warn")), m: n(4, 3, "model", "Model", "", tg("always 'normal'", "bad")), fx: n(8, 3, "worker", "Rebalance") },
          edges: [e("ok", "m"), e("fr", "m"), e("m", "fx")], flows: [f(["ok", "m"], "write", 2), f(["fr", "m"], "write", 0.2)],
          panel: p("Fixes", "refresh", "class weights: fraud × 100", "oversample rare / undersample", "~ judge by recall") },
        { see: "Thousands of normal rows (top) flood the model, while fraud (bottom) barely trickles in, so it learns to ignore fraud. The rebalance step weights or resamples the rare class.",
          tip: "Only rebalance the training data. Validation and test must keep the real-world ratio, or your scores will look better than reality." }],
    ]);
  }

  {
    const loop = {
      nodes: { x: n(0, 3, "data", "Example", "size 100 m²"), m: n(3.4, 3, "model", "Model", "w = 1"), y: v(6.8, 3, "ŷ = 60", "true y = 80"), l: n(10.2, 3, "monitor", "Loss", "400", { state: "warn" }) },
      edges: [e("x", "m"), e("m", "y"), e("y", "l")], flows: [f(["x", "m", "y", "l"], "req", 1), f(["l", "m"], "write", 0.6)],
    };
    const steps = {
      nodes: { a: v(0, 0.8, "w = 1", "loss 9"), b: v(3, 2.4, "w = 1.6", "loss 5.76"), c: v(6, 4, "w = 2.08", "loss 3.69"), d: v(9, 5.6, "w ≈ 4", "loss ≈ 0", tg("minimum", "good")) },
      edges: [e("a", "b", { arrow: true }), e("b", "c", { arrow: true }), e("c", "d", { arrow: true, label: "…" })], flows: [f(["a", "b", "c", "d"], "event", 0.8)],
    };
    BP.L("gradient-descent", "How a model measures its mistakes and walks downhill to fix them.", [
      ["context", "Learning means lowering a number", "A loss function scores how wrong the model is. Training is just changing the weights until that number is small.", W(loop, { flows: [f(["x", "m", "y", "l"], "req", 1)] }),
        { see: "An example goes into the model, it guesses 60 while the truth is 80, and the loss block turns that miss into one number. Everything in training is about pushing this number down." }],
      ["concept", "MSE for numbers", "Mean squared error: square each miss and average. Big misses count far more than small ones.",
        W(loop, { nodes: { l: { sub: "MSE 5" } }, flows: [f(["x", "m", "y", "l"], "req", 1)], panel: p("MSE = mean((y − ŷ)²)", "target", "truth 2, 8 · guesses 3, 5", "misses 1, −3", "squares 1, 9", "~ MSE = (1 + 9)/2 = 5") }),
        { see: "The loss block now uses MSE. The panel works through two predictions: a miss of 3 costs 9, nine times a miss of 1.", tip: "If your data has wild outliers, mean absolute error (MAE) is gentler because it doesn't square the misses." }],
      ["concept", "Cross-entropy for classes", "For classification, loss = −log(probability given to the right answer). Confident and wrong is punished hard.",
        W(loop, { nodes: { x: { label: "Photo", sub: "a cat" }, y: { label: "P(cat)", sub: "0.9 or 0.1" }, l: { sub: "0.11 or 2.3" } }, flows: [f(["x", "m", "y", "l"], "req", 1)],
          panel: p("Loss = −ln P(true class)", "target", "~ P(cat) = 0.9 → 0.11", "P(cat) = 0.5 → 0.69", "! P(cat) = 0.1 → 2.30") }),
        { see: "Now the model outputs a probability for 'cat'. The panel shows the loss shrinking toward 0 as that probability nears 1, and growing fast as it nears 0.",
          tip: "Cross-entropy and log loss are the same thing for two classes. It's the default loss for logistic regression and most neural classifiers." }],
      ["concept", "Step downhill", "Find the slope of the loss, then move each weight a small step the other way. Repeat thousands of times.", steps, [["Learning rate", "0.1"], ["Loss", "9 → 3.69", "good"]],
        { see: "Each block is one training step on loss (w − 4)². Starting at w = 1, the weight creeps toward 4 and the loss drops from 9 toward 0. The steps shrink as the slope flattens.",
          tip: "The update rule fits on a sticky note: w ← w − learning_rate × gradient. Every optimiser, including Adam, is a variation on it." }],
      ["tradeoff", "Learning rate", "Too small and training crawls. Too large and each step overshoots the bottom, so loss bounces or explodes.",
        { nodes: { s: n(0, 3, "model", "η = 0.001", "", tg("crawls", "warn")), g: n(4, 3, "model", "η = 0.1", "", tg("steady", "good")), b: n(8, 3, "model", "η = 1.1", "", { state: "hot", tag: { text: "diverges", tone: "bad" } }) },
          edges: [], flows: [], panel: p("Start w = 1, aim w = 4", "gauge", "η 0.001: 1 → 1.006", "~ η 0.1:   1 → 1.6", "! η 1.1:   1 → 7.6 → −0.3") },
        { see: "Three copies of the same model with different learning rates (η). The hot one on the right jumps right past the minimum each step and ends up further away.",
          tip: "If your loss goes to NaN or shoots up, lower the learning rate first. Try values 10× apart: 0.1, 0.01, 0.001." }],
      ["concept", "Batch, stochastic, mini-batch", "Compute the slope from all data, one example, or a small batch. Mini-batches of 32–512 are the usual choice.",
        { nodes: { d: n(0, 3.2, "data", "1M examples"), b: n(4, 1, "worker", "Full batch", "1M per step", tg("slow, smooth")), s: n(4, 3.2, "worker", "Stochastic", "1 per step", tg("fast, noisy", "warn")), mb: n(4, 5.4, "worker", "Mini-batch", "64 per step", tg("best of both", "good")) },
          edges: [e("d", "b"), e("d", "s"), e("d", "mb")], flows: [f(["d", "b"], "slow", 0.4), f(["d", "s"], "req", 2), f(["d", "mb"], "write", 1)] },
        { see: "The same million examples feed three strategies. Full batch reads everything for one careful step, stochastic takes a quick noisy step per example, and mini-batch sits in between and suits GPUs." }],
      ["insight", "Watch the loss curve", "Plot loss every epoch. A smooth fall that levels off is healthy; flat or zig-zagging means change the learning rate or data.",
        W(steps, { nodes: { a: { label: "epoch 1" }, b: { label: "epoch 5" }, c: { label: "epoch 20" }, d: { label: "epoch 50", sub: "loss 0.08" } } }),
        { see: "The same downhill path, now labelled by epoch (one full pass over the data). Most of the progress comes early, then the curve flattens. That's normal.",
          tip: "Real loss surfaces have flat plateaus and many dips. The noise in mini-batches helps escape them, and optimisers like Adam adapt the step size per weight." }],
    ], "Intermediate");
  }

  {
    const fits = {
      nodes: { u: n(0, 3, "model", "Straight line", "too simple", tg("underfit", "warn")), j: n(4, 3, "model", "Gentle curve", "just right", tg("good fit", "good")), o: n(8, 3, "model", "Wiggly curve", "degree 15", tg("overfit", "bad")) },
      edges: [], flows: [],
    };
    const curve = {
      nodes: { a: v(0, 3, "epoch 5", "val loss 0.40"), b: v(3.4, 3, "epoch 20", "val loss 0.25", tg("best", "good")), c: v(6.8, 3, "epoch 50", "val loss 0.38", tg("overfitting", "bad")) },
      edges: [e("a", "b"), e("b", "c")], flows: [f(["a", "b", "c"], "event", 0.6)],
    };
    BP.L("overfitting", "Why a model that aces its training data can still fail, and how to stop it.", [
      ["problem", "Memorising, not learning", "A model can memorise every training example and still fail new ones, like a student who learnt the answer key.",
        { nodes: { tr: n(0, 3, "data", "Training data"), m: n(4, 3, "model", "Model", "", { state: "warn", tag: { text: "memorised", tone: "bad" } }), nw: n(8, 3, "data", "New data") },
          edges: [e("tr", "m"), e("m", "nw")], flows: [f(["tr", "m"], "write", 1.2), f(["m", "nw"], "fail", 0.6)] }, [["Train", "99%", "good"], ["New data", "70%", "bad"]],
        { see: "Training data flows in smoothly, but predictions on new data (red dots) fail. The gap between 99% and 70% is the signature of overfitting." }],
      ["concept", "Underfit, fit, overfit", "Too simple misses the pattern. Too flexible fits the noise. You want the middle.", fits,
        { see: "Three models of growing flexibility. The straight line can't bend to the data, the wiggly curve threads every noisy point, and the gentle curve captures the trend.",
          tip: "Quick diagnosis: high training error means underfitting. Low training error but much higher validation error means overfitting." }],
      ["concept", "Bias and variance", "Bias is error from being too simple. Variance is error from being too sensitive to which data you saw.",
        W(fits, { nodes: { u: { sub: "high bias" }, j: { sub: "balanced" }, o: { sub: "high variance" } }, panel: p("Total error", "layers", "= bias² + variance + noise", "simple model → high bias", "complex model → high variance", "# noise can't be removed") }),
        { see: "The same three models, now labelled by which error dominates. Moving right lowers bias but raises variance, so total error is smallest in the middle.", tip: "Interview line: 'Regularisation trades a little bias for a big cut in variance.'" }],
      ["concept", "Watch both curves", "Training loss keeps falling. Validation loss falls, then turns back up: that turn is where overfitting starts.", curve,
        { see: "Three checkpoints of one training run. Validation loss is best at epoch 20 (green tag), then climbs while training loss would still be falling. The model has started memorising." }],
      ["fix", "Cross-validation", "Split data into 5 folds. Train on 4, test on 1, rotate, and average. A more reliable score than one split.",
        { nodes: { f1: v(0, 3, "Fold 1", "0.81", tg("test", "warn")), f2: v(2.8, 3, "Fold 2", "0.84"), f3: v(5.6, 3, "Fold 3", "0.79"), f4: v(8.4, 3, "Fold 4", "0.83"), f5: v(11.2, 3, "Fold 5", "0.82"), av: n(5.6, 5.6, "monitor", "Average", "0.82 ± 0.02") },
          edges: [e("f1", "av"), e("f2", "av"), e("f3", "av"), e("f4", "av"), e("f5", "av")], flows: [f(["f1", "av"], "event", 0.5), f(["f3", "av"], "event", 0.5), f(["f5", "av"], "event", 0.5)] },
        { see: "Five folds sit in a row. Each gets one turn as the test fold (Fold 1 is tagged now) while the other four train. The five scores are averaged below, and their spread tells you how stable the model is.",
          tip: "Use k-fold cross-validation when data is small (thousands of rows). With millions, one validation split is enough and far cheaper." }],
      ["fix", "Regularisation", "Add a penalty for large weights to the loss. L2 shrinks all weights; L1 pushes useless ones to exactly zero.",
        { nodes: { w: v(0, 3.2, "[8, −5, 0.3]", "no penalty"), l2: v(4.5, 1, "[2, −1.5, 0.1]", "L2 · Ridge", tg("all shrink", "good")), l1: v(4.5, 5.4, "[1.5, −0.8, 0]", "L1 · Lasso", tg("one zeroed", "good")) },
          edges: [e("w", "l2"), e("w", "l1")], flows: [f(["w", "l2"], "write", 0.6), f(["w", "l1"], "write", 0.6)],
          panel: p("Loss + penalty", "shield", "L2: + λ · Σ w²", "L1: + λ · Σ |w|", "λ = how strong", "~ bigger λ → simpler model") },
        { see: "One set of large weights goes two ways. L2 (top) shrinks every weight; L1 (bottom) shrinks them and sets the useless third weight to exactly 0, which also selects features.",
          tip: "λ (often called alpha) is a hyperparameter. Pick it with cross-validation, trying values like 0.01, 0.1, 1 and 10." }],
      ["fix", "Early stopping and more data", "Stop training when validation loss stops improving. More data, or data augmentation, helps most of all.",
        W(curve, { nodes: { c: { state: "idle", tag: { text: "never reached", tone: "plain" } }, s: n(3.4, 5.6, "monitor", "Save best", "epoch 20") }, edges: [e("a", "b"), e("b", "c", "cut"), e("b", "s")], flows: [f(["a", "b", "s"], "event", 0.6)] }),
        { see: "Training is cut after epoch 20 (the crossed edge) and the best checkpoint is saved below. The overfit epoch 50 never happens.",
          tip: "Set a 'patience' of 5–10 epochs: stop only if validation hasn't improved for that long, since loss is a bit noisy." }],
    ], "Intermediate");
  }

  {
    const cm = {
      nodes: { tp: v(0, 1, "8", "caught fraud", tg("TP", "good")), fn: v(4, 1, "2", "missed fraud", tg("FN", "bad")), fp: v(0, 5.2, "12", "false alarms", tg("FP", "warn")), tn: v(4, 5.2, "978", "correctly ok", tg("TN", "good")) },
      edges: [], flows: [],
    };
    const th = {
      nodes: { s: n(0, 3.2, "model", "Fraud score", "0 to 1"), lo: n(4, 1, "limiter", "Threshold 0.2", "", { icon: "filter", tag: { text: "recall 95%", tone: "good" } }), mid: n(4, 3.4, "limiter", "Threshold 0.5", "", { icon: "filter", tag: { text: "balanced" } }), hi: n(4, 5.8, "limiter", "Threshold 0.9", "", { icon: "filter", tag: { text: "precision 90%", tone: "good" } }) },
      edges: [e("s", "lo"), e("s", "mid"), e("s", "hi")], flows: [f(["s", "lo"], "event", 1.5), f(["s", "mid"], "event", 0.8), f(["s", "hi"], "event", 0.3)],
    };
    BP.L("ml-metrics", "Measuring a model honestly: the right number for the right job.", [
      ["problem", "Accuracy can lie", "1,000 transactions, 10 are fraud. A model that always says 'ok' scores 99% accuracy and catches nothing.",
        { nodes: { d: n(0, 3, "data", "1,000 payments", "10 fraud"), m: n(4, 3, "model", "Lazy model", "", tg("always 'ok'", "bad")), r: n(8, 3, "monitor", "Accuracy 99%", "fraud caught: 0") },
          edges: [e("d", "m"), e("m", "r")], flows: [f(["d", "m", "r"], "req", 1)] }, [["Accuracy", "99%", "warn"], ["Fraud caught", "0 of 10", "bad"]],
        { see: "A model that does nothing still gets a great accuracy number because 99% of payments are fine anyway. The monitor on the right hides a total failure.", tip: "Whenever one class is rare, ignore accuracy. Look at the confusion matrix first." }],
      ["concept", "The confusion matrix", "Count the four outcomes: caught fraud, missed fraud, false alarms and correct passes. Every metric comes from these.",
        W(cm, { panel: p("Predicted vs actual", "grid", "          fraud   ok", "real fraud  TP 8   FN 2", "real ok     FP 12  TN 978") }),
        { see: "Four blocks, one per outcome. Top row: real fraud, caught (TP) or missed (FN). Bottom row: real normal payments, wrongly flagged (FP) or correctly passed (TN).",
          tip: "Read the names as 'was the prediction True or False, and did it say Positive or Negative'. A false negative is a positive the model missed." }],
      ["concept", "Precision and recall", "Precision: of the alerts, how many were real? Recall: of the real fraud, how much did we catch?",
        W(cm, { nodes: { tp: { state: "ok" }, fn: { state: "warn" }, fp: { state: "warn" }, tn: { state: "idle" } }, panel: p("From the matrix", "target", "precision = TP/(TP+FP)", "= 8/20 = 40%", "recall = TP/(TP+FN)", "= 8/10 = 80%") }), [["Precision", "40%", "warn"], ["Recall", "80%", "good"]],
        { see: "True negatives fade out because neither metric uses them. Precision compares TP with false alarms; recall compares TP with misses." }],
      ["concept", "F1 balances both", "F1 is the harmonic mean of precision and recall. It is only high when both are high.",
        W(cm, { panel: p("F1 = 2PR / (P + R)", "gauge", "P = 0.4, R = 0.8", "= 0.64 / 1.2", "~ F1 ≈ 0.53", "# simple average: 0.60") }), [["F1", "0.53"]],
        { see: "Same four counts, one combined score. F1 sits closer to the weaker of the two numbers, so it punishes a model that is good at only one.",
          tip: "Pick by cost: cancer screening wants high recall (don't miss anyone); a spam filter wants high precision (don't bin real mail)." }],
      ["tradeoff", "Choosing the threshold", "Models output a score. Lowering the cut-off catches more fraud but raises false alarms. Raising it does the reverse.", th,
        { see: "One score feeds three possible thresholds. At 0.2 many payments are flagged (lots of dots) and almost all fraud is caught; at 0.9 only a few are flagged but nearly all are real.",
          tip: "Choose the threshold on the validation set using real costs, for example 'a missed fraud costs ₹20,000, a false alarm costs ₹50'." }],
      ["concept", "ROC curve and AUC", "Sweep every threshold and plot catch rate against false-alarm rate. The area under it (AUC) scores the ranking.",
        W(th, { nodes: { lo: null, mid: null, hi: null, roc: n(4, 3.2, "monitor", "ROC curve", "TPR vs FPR"), auc: v(8, 3.2, "AUC 0.92", "", tg("good ranking", "good")) }, edges: [e("s", "roc"), e("roc", "auc")], flows: [f(["s", "roc", "auc"], "event", 0.8)],
          panel: p("AUC", "chart", "0.5 = coin flip", "0.8 = useful", "1.0 = perfect", "# P(fraud scored above ok)") }),
        { see: "Instead of one threshold, the scores go into a ROC curve built from all of them, summarised as one number on the right. AUC 0.92 means a random fraud gets a higher score than a random normal payment 92% of the time.",
          tip: "With very rare positives, also check the precision–recall curve. ROC AUC can look great while precision is poor." }],
      ["concept", "Regression metrics", "For numbers, measure the size of the misses: MAE, RMSE and R².",
        { nodes: { a: v(0, 3, "200 → 210", "miss 10"), b: v(3.4, 3, "300 → 280", "miss −20"), c: v(6.8, 3, "400 → 450", "miss 50", tg("big miss", "warn")), r: n(10.2, 3, "monitor", "Scores") },
          edges: [e("a", "b"), e("b", "c"), e("c", "r")], flows: [f(["a", "b", "c", "r"], "event", 0.8)],
          panel: p("Truth → guess (₹k)", "ruler", "MAE  = (10+20+50)/3 ≈ 26.7", "RMSE = √((100+400+2500)/3)", "     ≈ 31.6", "R²   = 1 − 3000/20000 = 0.85") },
        { see: "Three predictions with their misses. MAE averages the plain misses; RMSE squares them first, so the 50 miss counts more. R² says the model explains 85% of the variation.",
          tip: "RMSE is in the same units as the target, so '₹31.6k typical error' is easy to explain to non-experts." }],
    ], "Intermediate");
  }

  // ================================================================ CLASSIC ML ALGORITHMS
  {
    const pts = {
      nodes: { a: v(0, 5.6, "50 m²", "₹35 lakh"), b: v(3, 4.4, "80 m²", "₹50 lakh"), c: v(6, 3.2, "110 m²", "₹68 lakh"), d: v(9, 2, "140 m²", "₹80 lakh") },
      edges: [e("a", "b"), e("b", "c"), e("c", "d")], flows: [f(["a", "b", "c", "d"], "event", 0.6)],
    };
    const pred = {
      nodes: { x: v(0, 3, "100 m²", "size x"), m: n(3.5, 3, "class", "ŷ = 0.5x + 10", "", { icon: "trend" }), y: v(7, 3, "₹60 lakh", "prediction ŷ") },
      edges: [e("x", "m"), e("m", "y")], flows: [f(["x", "m", "y"], "req", 1)],
    };
    BP.L("linear-regression", "Predict a number by fitting the best straight line through the data.", [
      ["context", "Fit a straight line", "Bigger flats cost more. Linear regression draws the straight line that best follows that trend, then reads predictions off it.",
        W(pts, { panel: p("Pune flats", "list", "50 m²  → ₹35 lakh", "80 m²  → ₹50 lakh", "110 m² → ₹68 lakh", "140 m² → ₹80 lakh") }),
        { see: "Each block is one flat, placed higher as its price rises. The line linking them is roughly straight, which is exactly the pattern a linear model can capture." }],
      ["concept", "The equation", "ŷ = w·x + b. The weight w is the slope (lakh per m²), the bias b is where the line starts.",
        W(pred, { panel: p("ŷ = w·x + b", "trend", "w = 0.5 lakh per m²", "b = 10 lakh", "~ 0.5 × 100 + 10 = 60") }), [["Prediction", "₹60 lakh", "good"]],
        { see: "A 100 m² flat goes into the line's equation and ₹60 lakh comes out. Learning means finding the w and b that make these outputs match real prices.", tip: "Read w as 'each extra m² adds ₹0.5 lakh'. That built-in explanation is why banks and economists love linear models." }],
      ["concept", "Measure the misses", "Residuals are the gaps between real prices and the line. Training picks w and b that make the mean squared gap smallest.",
        W(pts, { nodes: { a: tg("+2", "warn"), b: tg("−3", "warn"), c: tg("+4", "bad"), d: tg("−1", "good") }, panel: p("Residual = y − ŷ", "ruler", "misses +2, −3, +4, −1", "squares 4, 9, 16, 1", "~ MSE = 30 / 4 = 7.5") }),
        { see: "The tag on each flat shows how far its real price sits above (+) or below (−) the fitted line. Squaring and averaging them gives the MSE the model tries to shrink." }],
      ["concept", "Two ways to fit", "For small data, a formula gives the best line in one shot. For big data, gradient descent walks there step by step.",
        { nodes: { d: n(0, 3.2, "data", "Flats data"), ne: n(4, 1, "class", "Normal equation", "one formula", tg("≤ ~10k features")), gd: n(4, 5.4, "worker", "Gradient descent", "many small steps", tg("any size", "good")), r: v(8, 3.2, "w = 0.5, b = 10") },
          edges: [e("d", "ne"), e("d", "gd"), e("ne", "r"), e("gd", "r")], flows: [f(["d", "ne", "r"], "event", 0.6), f(["d", "gd", "r"], "slow", 1.2)],
          panel: p("Closed form", "braces", "w = (XᵀX)⁻¹ Xᵀ y", "# exact, but slow for huge X") },
        { see: "The same data reaches the same answer by two roads. The top road solves it with matrix algebra at once; the bottom road takes many small downhill steps (the slow yellow dots)." }],
      ["concept", "Many features", "Real models use many inputs: ŷ = w₁·size + w₂·rooms + w₃·age + b. Each weight is that feature's effect, others held fixed.",
        { nodes: { s: v(0, 1, "size 120", "w = +0.4"), r: v(0, 3.2, "rooms 3", "w = +5"), a: v(0, 5.4, "age 8 yrs", "w = −0.8"), sum: n(4, 3.2, "class", "Weighted sum", "+ b = 10", { icon: "braces" }), y: v(8, 3.2, "₹66.6 lakh") },
          edges: [e("s", "sum"), e("r", "sum"), e("a", "sum"), e("sum", "y")], flows: [f(["s", "sum", "y"], "event", 0.6), f(["r", "sum"], "event", 0.6), f(["a", "sum"], "event", 0.6)],
          panel: p("Worked", "list", "0.4 × 120 = 48", "5 × 3     = 15", "−0.8 × 8  = −6.4", "~ + 10 → 66.6") },
        { see: "Three features, each with its own weight, flow into one sum. The negative weight on age pulls the price down, which matches common sense: older flats sell for less.",
          tip: "Scale features before comparing weights. A weight on 'size in m²' and one on 'rooms' are in different units, so their raw sizes say little about importance." }],
      ["problem", "Where it breaks", "One wrong data point drags the whole line. Curved patterns, look-alike features and predictions far outside the data also hurt.",
        W(pts, { nodes: { o: v(11.8, 5.6, "150 m²", "₹10 lakh", { state: "hot", tag: { text: "outlier", tone: "bad" } }) }, edges: [...pts.edges, e("d", "o", "async")],
          panel: p("Watch for", "alert", "! outliers pull the line", "! curves: add x² or use trees", "! twin features → unstable", "! 1,000 m² flat: never seen") }),
        { see: "A strange flat on the far right (₹10 lakh for 150 m², likely a typo) is linked in. Because errors are squared, this one point tugs the whole line down.",
          tip: "Plot residuals against predictions. A curve or funnel shape in that plot means a straight line isn't the right model." }],
      ["insight", "Always your baseline", "Linear regression trains in milliseconds and explains itself. Start here; reach for fancier models only if they clearly beat it.",
        { nodes: { l: n(0, 3.2, "model", "Linear"), rg: n(4, 1, "model", "Ridge", "L2 penalty", tg("shrinks weights", "good")), ls: n(4, 5.4, "model", "Lasso", "L1 penalty", tg("drops features", "good")) },
          edges: [e("l", "rg"), e("l", "ls")], flows: [f(["l", "rg"], "event", 0.5), f(["l", "ls"], "event", 0.5)] }, [["Train time", "ms", "good"]],
        { see: "Plain linear regression branches into its two regularised cousins. Ridge keeps every feature but smaller; Lasso can switch features off entirely.", tip: "Interview tip: when asked to predict a number, propose linear regression as the baseline first, then explain what would make you upgrade." }],
    ]);
  }

  {
    const sig = {
      nodes: { z1: v(0, 1, "z = −2"), z2: v(0, 3.2, "z = 0"), z3: v(0, 5.4, "z = 2"), s: n(3.6, 3.2, "class", "Sigmoid", "squash to 0..1", { icon: "trend" }),
        p1: v(7.2, 1, "0.12", "", tg("not spam", "good")), p2: v(7.2, 3.2, "0.50", "", tg("unsure")), p3: v(7.2, 5.4, "0.88", "", tg("spam", "bad")) },
      edges: [e("z1", "s"), e("z2", "s"), e("z3", "s"), e("s", "p1"), e("s", "p2"), e("s", "p3")],
      flows: [f(["z1", "s", "p1"], "event", 0.5), f(["z2", "s", "p2"], "event", 0.5), f(["z3", "s", "p3"], "event", 0.5)],
    };
    const bnd = {
      nodes: { h1: n(0, 1, "mail", "Email A", "0 links", tg("p = 0.02", "good")), h2: n(0, 5.4, "mail", "Email B", "1 link", tg("p = 0.05", "good")), b: n(4, 3.2, "limiter", "Boundary", "p = 0.5", { icon: "split" }),
        s1: n(8, 1, "mail", "Email C", "3 links + 'free'", tg("p = 0.82", "bad")), s2: n(8, 5.4, "mail", "Email D", "6 links", tg("p = 0.88", "bad")) },
      edges: [e("h1", "b", "off"), e("h2", "b", "off"), e("b", "s1", "off"), e("b", "s2", "off")], flows: [],
    };
    BP.L("logistic-regression", "Turn a weighted sum into a probability to answer yes-or-no questions.", [
      ["problem", "Lines don't give probabilities", "Is this email spam? A straight line can output −0.3 or 1.4, which make no sense as chances.",
        { nodes: { em: n(0, 3.2, "mail", "Email"), lin: n(3.6, 3.2, "class", "w·x + b", "plain line"), o1: v(7.2, 1, "−0.3", "", tg("below 0?", "bad")), o2: v(7.2, 5.4, "1.4", "", tg("above 1?", "bad")) },
          edges: [e("em", "lin"), e("lin", "o1"), e("lin", "o2")], flows: [f(["em", "lin", "o1"], "fail", 0.5), f(["em", "lin", "o2"], "fail", 0.5)] },
        { see: "An email goes through a plain linear model, and the outputs on the right fall outside 0 to 1 (red dots). We need something that always lands between 0 and 1." }],
      ["concept", "Squash with a sigmoid", "The sigmoid bends any number into the range 0 to 1. Big positive → near 1, big negative → near 0, zero → 0.5.",
        W(sig, { panel: p("σ(z) = 1 / (1 + e⁻ᶻ)", "trend", "σ(−2) ≈ 0.12", "σ(0)  = 0.50", "σ(2)  ≈ 0.88") }),
        { see: "Three raw scores (z) on the left pass through the S-shaped sigmoid and come out as probabilities on the right. The tags show how we'd read each one for spam.",
          tip: "Logistic regression is linear regression with a sigmoid on the end. Despite the name, it's used for classification." }],
      ["concept", "A worked email", "Score the email with weights, squash it, and compare with 0.5.",
        { nodes: { em: n(0, 3, "mail", "Email", "3 links, says 'free'"), z: v(3.6, 3, "z = 1.5", "raw score"), pr: v(7.2, 3, "p = 0.82", "", tg("spam", "bad")) },
          edges: [e("em", "z"), e("z", "pr")], flows: [f(["em", "z", "pr"], "req", 1)],
          panel: p("z = −4 + 1.0·links + 2.5·free", "braces", "= −4 + 3 + 2.5 = 1.5", "σ(1.5) ≈ 0.82", "~ 0.82 ≥ 0.5 → spam") }, [["P(spam)", "82%", "bad"]],
        { see: "The email's features become one score of 1.5, and the sigmoid turns it into an 82% chance of spam. The bias −4 means an email with no links and no 'free' starts out very likely fine." }],
      ["concept", "The decision boundary", "p = 0.5 exactly where z = 0. That's a straight line (or flat plane) splitting the two classes.", W(bnd, { panel: p("Boundary: z = 0", "split", "−4 + links + 2.5·free = 0", "~ left: not spam", "! right: spam") }),
        { see: "Emails A and B sit on the low-probability side of the boundary in the middle; C and D sit on the spam side. The boundary itself is where the model is exactly 50/50.",
          tip: "Because the boundary is straight, logistic regression can't separate classes that curl around each other. Add features like x² or use a tree model then." }],
      ["concept", "Log loss", "Training uses log loss: −log of the probability given to the right answer. Confident wrong answers cost the most.",
        { nodes: { a: v(0, 3, "p = 0.82", "truly spam", tg("loss 0.20", "good")), b: v(3.6, 3, "p = 0.50", "truly spam", tg("loss 0.69", "warn")), c: v(7.2, 3, "p = 0.05", "truly spam", tg("loss 3.00", "bad")) },
          edges: [e("a", "b"), e("b", "c")], flows: [f(["a", "b", "c"], "event", 0.6)],
          panel: p("Log loss", "target", "−[y·ln p + (1−y)·ln(1−p)]", "# y = 1 if spam, else 0") },
        { see: "Three predictions for the same spam email. As the model's probability for 'spam' drops from 0.82 to 0.05, the loss rises steeply from 0.20 to 3.00." }],
      ["concept", "More classes: softmax", "For cat, dog or fox, compute one score per class and use softmax to turn them into probabilities that sum to 1.",
        { nodes: { m: n(0, 3.2, "model", "Scores", "2 · 1 · 0"), c: v(4, 1, "cat", "", tg("0.67", "good")), d: v(4, 3.4, "dog", "", tg("0.24")), x: v(4, 5.8, "fox", "", tg("0.09")) },
          edges: [e("m", "c"), e("m", "d"), e("m", "x")], flows: [f(["m", "c"], "event", 1), f(["m", "d"], "event", 0.4), f(["m", "x"], "event", 0.2)],
          panel: p("softmax(zᵢ) = eᶻⁱ / Σ eᶻ", "chart", "e² = 7.39, e¹ = 2.72, e⁰ = 1", "sum = 11.11", "~ cat = 7.39 / 11.11 = 0.67") },
        { see: "Raw scores 2, 1 and 0 become probabilities 0.67, 0.24 and 0.09. More dots flow to 'cat' because it has the biggest share." }],
      ["tradeoff", "Strengths and limits", "Fast, well-calibrated and easy to explain. But the boundary is straight, so complex patterns need extra features or another model.",
        W(bnd, { panel: p("Logistic regression", "split", "~ trains in seconds", "~ weights explain decisions", "~ probabilities are meaningful", "! straight boundary only") }),
        { see: "Back to the boundary picture, now with a summary of pros and cons. It works well when the classes split along a straight line.",
          tip: "Still used everywhere: credit scoring, click-through prediction for ads, and as the first baseline in almost any classification project." }],
    ]);
  }

  {
    const tree = {
      nodes: { r: n(4.4, 0.8, "object", "Income > ₹50k?", "", { icon: "split" }), a: n(1.5, 3, "object", "Debt < 30%?", "", { icon: "split" }), b: n(7.3, 3, "object", "Guarantor?", "", { icon: "split" }),
        c: v(0, 5.4, "Approve", "", tg("leaf", "good")), d: v(3, 5.4, "Reject", "", tg("leaf", "bad")), g: v(5.8, 5.4, "Approve", "", tg("leaf", "good")), h: v(8.8, 5.4, "Reject", "", tg("leaf", "bad")) },
      edges: [e("r", "a"), e("r", "b"), e("a", "c"), e("a", "d"), e("b", "g"), e("b", "h")], flows: [f(["r", "a", "c"], "req", 0.6)],
    };
    const split = {
      nodes: { r: v(0, 3.2, "10 loans", "5 good · 5 bad"), l: v(4.5, 1, "Income high", "4 good · 1 bad", tg("Gini 0.32", "good")), rr: v(4.5, 5.4, "Income low", "1 good · 4 bad", tg("Gini 0.32", "good")) },
      edges: [e("r", "l"), e("r", "rr")], flows: [f(["r", "l"], "event", 0.6), f(["r", "rr"], "event", 0.6)],
    };
    BP.L("decision-trees", "A flowchart of yes/no questions learned from data.", [
      ["concept", "A game of questions", "A decision tree asks one question at a time and follows the answer down until it reaches a decision.", tree,
        { see: "The loan application starts at the top question (income), follows the matching branch (orange dots) to the debt question, and ends in a leaf that says Approve.", tip: "You can print a small tree and hand it to a loan officer. Few models are this easy to explain." }],
      ["concept", "Pick the best question", "At each node, try every feature and threshold. Keep the split that makes the two groups most pure.",
        W(split, { nodes: { l: { tag: null }, rr: { tag: null }, alt: v(9, 3.2, "Split on age", "3/2 and 2/3", tg("barely helps", "warn")) }, edges: [e("r", "l"), e("r", "rr"), e("r", "alt", "async")] }),
        { see: "Ten loans (5 good, 5 bad) are split by income into much purer groups. Splitting by age instead (right) leaves both groups mixed, so income wins." }],
      ["concept", "Gini impurity", "Gini measures how mixed a group is: 0 means pure, 0.5 means a 50/50 mix. Choose the split that lowers it most.",
        W(split, { panel: p("Gini = 1 − Σ pᵢ²", "gauge", "before: 1 − (.5² + .5²) = 0.50", "after:  1 − (.8² + .2²) = 0.32", "~ drop 0.18 → good split") }), [["Before", "0.50", "warn"], ["After", "0.32", "good"]],
        { see: "The parent group is a perfect 50/50 mix (Gini 0.5). Each child is 80/20, so its Gini falls to 0.32. That drop is the reason this split is chosen." }],
      ["concept", "Entropy and information gain", "Entropy is another mixedness score, in bits. The drop in entropy after a split is called information gain.",
        W(split, { nodes: { l: tg("H 0.72", "good"), rr: tg("H 0.72", "good"), r: { sub: "H = 1.0 bit" } }, panel: p("H = −Σ pᵢ log₂ pᵢ", "hash", "50/50 → 1.00 bit", "80/20 → 0.72 bits", "~ gain = 1.00 − 0.72 = 0.28") }),
        { see: "Same split, now scored with entropy. The parent carries 1 bit of uncertainty; each child carries 0.72, so the split gains 0.28 bits.", tip: "Gini and entropy almost always choose the same splits. Gini is the default in scikit-learn because it's slightly faster." }],
      ["problem", "Deep trees memorise", "Let a tree grow until every leaf holds one example and it scores 100% on training data but stumbles on new loans.",
        W(tree, { nodes: { c: tg("1 example", "bad"), d: tg("1 example", "bad"), g: tg("1 example", "bad"), h: { state: "warn", tag: { text: "1 example", tone: "bad" } } } }), [["Train", "100%", "good"], ["Test", "72%", "bad"]],
        { see: "Every leaf now holds a single example, a sign the tree has carved out a rule for each training loan. That's memorising, not learning." }],
      ["fix", "Keep the tree short", "Limit depth, require a minimum number of examples per leaf, or prune weak branches afterwards.",
        W(tree, { nodes: { c: tg("40 loans", "good"), d: tg("25 loans", "good"), g: tg("30 loans", "good"), h: tg("35 loans", "good") }, panel: p("Typical limits", "ruler", "max_depth = 5", "min_samples_leaf = 20", "~ or prune afterwards") }),
        [["Train", "88%"], ["Test", "85%", "good"]],
        { see: "Each leaf now covers dozens of loans, so its decision reflects a real pattern. Training accuracy drops a little, test accuracy rises." }],
      ["tradeoff", "Pros and cons", "Trees need no scaling, handle mixed data and explain themselves. But one tree is unstable: small data changes can reshape it.",
        W(tree, { flows: [], panel: p("Decision trees", "split", "~ readable rules", "~ no scaling needed", "~ numbers + categories", "! unstable, overfits") }),
        { see: "The whole tree, read as a rulebook. Its weak spot, instability, is exactly what random forests and boosting fix by combining many trees.", tip: "Trees split along one feature at a time, so a diagonal boundary turns into a staircase of many splits." }],
    ]);
  }

  {
    const bag = {
      nodes: { d: n(0, 3.2, "data", "Training data", "10,000 rows"), t1: n(4, 1, "model", "Tree 1", "random sample", tg("yes", "good")), t2: n(4, 3.2, "model", "Tree 2", "random sample", tg("yes", "good")),
        t3: n(4, 5.4, "model", "Tree 3", "random sample", tg("no", "bad")), vo: n(8, 3.2, "monitor", "Vote", "yes, 2 to 1") },
      edges: [e("d", "t1"), e("d", "t2"), e("d", "t3"), e("t1", "vo"), e("t2", "vo"), e("t3", "vo")],
      flows: [f(["d", "t1", "vo"], "write", 0.6), f(["d", "t2", "vo"], "write", 0.6), f(["d", "t3", "vo"], "write", 0.6)],
    };
    const boost = {
      nodes: { t1: n(0, 3, "model", "Tree 1", "guess 80"), t2: n(3.4, 3, "model", "Tree 2", "learns miss 20"), t3: n(6.8, 3, "model", "Tree 3", "learns miss 10"), s: n(10.2, 3, "monitor", "Sum", "95, truth 100") },
      edges: [e("t1", "t2", { arrow: true }), e("t2", "t3", { arrow: true }), e("t3", "s")], flows: [f(["t1", "t2", "t3", "s"], "write", 0.8)],
    };
    BP.L("ensembles", "Combine many simple trees into one strong model.", [
      ["context", "Many weak opinions", "One tree is shaky. Ask hundreds of different trees and combine their answers, and the mistakes cancel out.",
        { nodes: { d: n(0, 3.2, "data", "Loan data"), one: n(4, 1, "model", "One tree", "", tg("78%", "warn")), many: n(4, 5.4, "model", "500 trees", "", { count: 3, tag: { text: "88%", tone: "good" } }) },
          edges: [e("d", "one"), e("d", "many")], flows: [f(["d", "one"], "write", 0.5), f(["d", "many"], "write", 1.5)] }, [["One tree", "78%", "warn"], ["Ensemble", "88%", "good"]],
        { see: "The same data trains one tree (top) and a crowd of 500 (bottom, stacked). The crowd scores 10 points higher because each tree's random errors get outvoted." }],
      ["concept", "Bagging", "Train each tree on a random sample drawn with replacement, then let them vote (or average for numbers).", bag,
        { see: "Each tree sees its own random resample of the data, so they learn slightly different rules. Their yes/no answers flow into the vote, and the majority wins.",
          tip: "Bagging is short for bootstrap aggregating. A bootstrap sample of 10,000 rows has 10,000 picks with repeats, so about 37% of rows are left out of each tree." }],
      ["concept", "Random forests", "A random forest is bagging plus one twist: each split only looks at a random few features. That keeps trees different.",
        W(bag, { nodes: { t1: { sub: "3 of 9 features" }, t2: { sub: "3 of 9 features" }, t3: { sub: "3 of 9 features" }, vo: { sub: "312 yes · 188 no" } } }), [["Trees", "500"], ["Features per split", "√9 = 3"]],
        { see: "Same picture, but each tree is now limited to 3 random features per split. Without this, every tree would split on the strongest feature first and they'd all look alike.",
          tip: "Random forests work well with default settings. They're a great first model on any table of data." }],
      ["concept", "Boosting", "Boosting builds trees one after another. Each new tree focuses on the mistakes the earlier trees still make.", boost,
        { see: "Trees line up in a chain. Tree 1 makes a rough guess, Tree 2 learns what Tree 1 missed, Tree 3 learns what's still missing, and the sum gets close to the truth." }],
      ["concept", "Gradient boosting by numbers", "Each tree predicts the leftover error (the residual). Add a fraction of it, controlled by the learning rate.",
        W(boost, { nodes: { t1: { at: [0, 0.9] }, t2: { at: [3.4, 0.9] }, t3: { at: [6.8, 0.9] }, s: { at: [10.2, 0.9], tag: { text: "miss 5", tone: "good" } } },
          viz: [{ type: "bars", box: [1.5, 2.8, 11.5, 6.4], title: "Prediction after each tree (rate 0.5)", max: 110,
            items: [{ label: "tree 1", v: 80, tone: "rose", note: "80 · miss 20" }, { label: "+ tree 2", v: 90, tone: "amber", note: "90 · miss 10" }, { label: "+ tree 3", v: 95, tone: "blue", note: "95 · miss 5", hi: true }, { label: "truth", v: 100, tone: "green", note: "100" }] }],
          panel: p("True price: 100, rate 0.5", "trend", "tree 1: 80 → miss 20", "tree 2: + 0.5 × 20 → 90", "tree 3: + 0.5 × 10 → 95", "~ misses shrink each round") }), [["Error", "20 → 5", "good"]],
        { see: "The bars climb toward the green truth bar of 100: 80 after tree 1, 90 after tree 2, 95 after tree 3. Each tree adds half of the remaining gap, so the miss shrinks from 20 to 10 to 5." }],
      ["concept", "XGBoost, LightGBM, CatBoost", "Fast, battle-tested gradient boosting libraries. They add regularisation, handle missing values and train on millions of rows.",
        { nodes: { d: n(0, 3.2, "data", "Big table", "5M rows"), x: n(4, 1, "tool", "XGBoost", "", tg("regularised")), l: n(4, 3.2, "tool", "LightGBM", "", tg("fastest", "good")), c: n(4, 5.4, "tool", "CatBoost", "", tg("categories")), m: n(8, 3.2, "model", "Model") },
          edges: [e("d", "x"), e("d", "l"), e("d", "c"), e("x", "m"), e("l", "m"), e("c", "m")], flows: [f(["d", "l", "m"], "write", 1)] },
        { see: "Three popular libraries can each turn the big table into a boosted model. LightGBM is usually quickest on large data; CatBoost handles text categories with little prep.",
          tip: "These libraries win most Kaggle competitions on tabular data. Tune learning rate, number of trees and tree depth, and use early stopping." }],
      ["tradeoff", "Bagging vs boosting", "Bagging cuts variance and is hard to overfit. Boosting cuts bias and is usually more accurate, but needs careful tuning.",
        { nodes: { bg: n(0, 3, "model", "Random forest", "parallel trees", { count: 3, tag: { text: "safe default", tone: "good" } }), bs: n(5, 3, "model", "Gradient boosting", "trees in sequence", tg("top accuracy", "good")) },
          edges: [], flows: [], panel: p("Compare", "split", "forest:  deep trees, vote", "boost:   shallow trees, sum", "forest:  trains in parallel", "! boost: can overfit, tune it") },
        { see: "Two families side by side. The forest's trees are independent and can train at once; boosting's trees must wait for the one before." }],
      ["insight", "Why they win on tables", "On spreadsheet-style data, tree ensembles usually beat neural networks: no scaling, mixed types, and they catch feature interactions.",
        { nodes: { t: n(0, 3.2, "data", "Tabular data", "rows + columns"), g: n(4.5, 1, "model", "Boosted trees", "", tg("usually wins", "good")), nn: n(4.5, 5.4, "model", "Neural net", "", tg("better on images", "warn")) },
          edges: [e("t", "g"), e("t", "nn", "async")], flows: [f(["t", "g"], "write", 1)] },
        { see: "Tabular data goes mainly to the boosted trees (solid path). Neural networks shine on images, audio and text, where raw pixels or words have no ready-made columns." }],
    ], "Intermediate");
  }

  {
    const base = {
      nodes: { a1: v(0, 1, "A", "", { tint: "blue" }), a2: v(0, 5.2, "A", "", { tint: "blue" }), a3: v(2.8, 3.1, "A", "", { tint: "blue" }), b: n(5.6, 3.1, "limiter", "Boundary", "", { icon: "split" }),
        b3: v(8.4, 3.1, "B", "", { tint: "rose" }), b1: v(11.2, 1, "B", "", { tint: "rose" }), b2: v(11.2, 5.2, "B", "", { tint: "rose" }) },
      edges: [e("a3", "b", "off"), e("b", "b3", "off")], flows: [],
    };
    const margin = W(base, { nodes: { b: tg("widest street", "good") }, edges: [e("a3", "b", { label: "margin" }), e("b", "b3", { label: "margin" })] });
    const sv = W(margin, { nodes: { a3: tg("support vector", "good"), b3: tg("support vector", "good"), a1: { state: "idle" }, a2: { state: "idle" }, b1: { state: "idle" }, b2: { state: "idle" } } });
    BP.L("svm", "Find the boundary with the widest safety gap between two classes.", [
      ["concept", "Many lines work", "Lots of lines can separate class A from class B. Which one will handle new points best?",
        W(base, { nodes: { b: { state: "warn", tag: { text: "which line?", tone: "warn" } } } }),
        { see: "Class A points sit on the left, class B on the right, and the boundary in the middle could be drawn at many angles. All of them get the training data right." }],
      ["concept", "The widest street", "A support vector machine picks the line with the biggest gap, called the margin, to the nearest points on each side.", margin,
        { see: "The boundary now sits exactly halfway between the closest A and the closest B, and the two 'margin' links show the gap on each side. A wide gap leaves room for new points that land a bit off.",
          tip: "Maximising the margin is the same as minimising the size of the weights, ‖w‖. That's why SVMs are naturally regularised." }],
      ["concept", "Support vectors", "Only the points touching the margin matter. They're the support vectors; every other point could move without changing the line.",
        sv,
        { see: "The two points next to the boundary are tagged as support vectors. The faded points further away play no part; delete them and the boundary stays put.", tip: "Because the model is defined by a few points, a trained SVM can be small even if the training set was large." }],
      ["problem", "Messy data: soft margin", "Real data overlaps. A soft margin lets a few points sit inside the street, with a penalty set by C.",
        W(sv, { nodes: { a2: { label: "B", tint: "rose", state: "warn", tag: { text: "on wrong side", tone: "warn" } } }, panel: p("The C knob", "gauge", "large C: few mistakes allowed", "! → narrow street, overfits", "small C: more mistakes ok", "~ → wide street, smoother") }),
        { see: "A B point has landed among the As (bottom left). A hard margin would fail; the soft margin accepts this mistake and pays a penalty instead." }],
      ["concept", "The kernel trick", "Some classes form rings, not sides. A kernel quietly adds new dimensions where a straight cut works.",
        { nodes: { d: n(0, 3.2, "data", "Ring data", "A inside, B around", tg("no line works", "bad")), k: n(4, 3.2, "class", "Add r = x² + y²", "", { icon: "layers" }), s: n(8, 3.2, "limiter", "Split on r", "", { icon: "split", tag: { text: "easy cut", tone: "good" } }) },
          edges: [e("d", "k"), e("k", "s")], flows: [f(["d", "k", "s"], "write", 0.8)],
          panel: p("Kernels", "layers", "linear  straight line", "poly    curved", "~ RBF   flexible, default", "# γ: how wiggly RBF is") },
        { see: "Points in a ring can't be split by a line. Adding the distance from the centre, r, as a new feature lifts the inner points apart, and a flat cut on r separates them.",
          tip: "The kernel computes similarities as if those extra dimensions existed, without ever building them. That's the 'trick'." }],
      ["tradeoff", "When to use an SVM", "Strong on small to medium data and on wide data like text. Slow beyond about 100k rows, and features must be scaled.",
        W(sv, { panel: p("SVM", "split", "~ great with few examples", "~ handles many features", "! slow on huge data", "! scale features first", "! no probabilities by default") }), [["Sweet spot", "< ~100k rows"]],
        { see: "The finished model: a wide street held up by two support vectors. The panel sums up where SVMs shine and where boosted trees or neural nets take over." }],
    ], "Intermediate");
  }

  {
    const nb = {
      nodes: { q: v(4.5, 3.2, "?", "150 g · red 7", { state: "warn" }), n1: v(1.5, 1, "apple", "140 g"), n2: v(1.5, 5.4, "apple", "160 g"), n3: v(7.5, 1, "orange", "170 g"),
        f1: v(7.5, 5.4, "orange", "200 g", { state: "idle" }), f2: v(10.5, 3.2, "orange", "210 g", { state: "idle" }) },
      edges: [e("q", "n1"), e("q", "n2"), e("q", "n3")], flows: [f(["n1", "q"], "event", 0.6), f(["n2", "q"], "event", 0.6), f(["n3", "q"], "event", 0.6)],
    };
    const spam = {
      nodes: { m: n(0, 3.2, "mail", "\"free money\""), sp: v(4, 1, "Spam score", "0.4 × 0.30 × 0.20"), hm: v(4, 5.4, "Not-spam score", "0.6 × 0.02 × 0.05"), r: n(8, 3.2, "monitor", "Verdict") },
      edges: [e("m", "sp"), e("m", "hm"), e("sp", "r"), e("hm", "r")], flows: [f(["m", "sp", "r"], "event", 0.8), f(["m", "hm", "r"], "event", 0.3)],
    };
    BP.L("knn-bayes", "Two simple classifiers: copy your neighbours, or count the evidence.", [
      ["concept", "k-NN: ask the neighbours", "To label a new fruit, find the k most similar fruits you already know and take a vote.",
        W(nb, { nodes: { q: { tag: { text: "apple, 2 of 3", tone: "good" } } } }),
        { see: "The new fruit in the middle links to its 3 nearest known fruits. Two are apples and one is an orange, so the vote says apple. The faded oranges are too far away to count.",
          tip: "k-NN has no training step. It just stores the data, which is why it's called a 'lazy' learner." }],
      ["concept", "Measuring distance", "Nearness is a distance between feature vectors. Euclidean is the straight-line distance; Manhattan adds up the gaps.",
        W(nb, { panel: p("New (150, 7) vs (140, 6)", "ruler", "Euclidean: √(10² + 1²) ≈ 10.05", "Manhattan: 10 + 1 = 11", "# cosine for text vectors") }),
        { see: "The links from the new fruit are now distances. The panel works out the distance to the 140 g apple both ways." }],
      ["tradeoff", "Choosing k", "Small k follows every noisy point. Large k blurs real boundaries. Pick k by cross-validation.",
        { nodes: { k1: n(0, 3, "model", "k = 1", "", tg("noisy", "warn")), k5: n(4, 3, "model", "k = 5", "", tg("balanced", "good")), k100: n(8, 3, "model", "k = 100", "", tg("too blurry", "warn")) }, edges: [], flows: [] },
        { see: "Three versions of the same classifier. With k = 1 a single mislabelled fruit decides; with k = 100 the majority class swamps everything nearby.", tip: "For two classes use an odd k, like 5 or 7, so votes can't tie." }],
      ["problem", "Scale and speed", "Grams range in hundreds while colour runs 1–10, so weight dominates distance. And every prediction compares against all stored points.",
        W(nb, { nodes: { q: { state: "hot" } }, panel: p("Watch out", "alert", "! unscaled: grams drown colour", "~ fix: standardise features", "! 1M points → 1M distances", "~ fix: KD-tree or ANN index") }), [["Predict time", "grows with data", "warn"]],
        { see: "The query is hot because it must measure the distance to every point. Without scaling, a 10 g difference outweighs the full colour range.",
          tip: "In very high dimensions everything is roughly equally far apart. k-NN works best with a modest number of meaningful features or good embeddings." }],
      ["concept", "Naive Bayes: count the evidence", "Learn how often each word appears in spam and in normal mail. Then multiply the clues together for a new email.",
        { nodes: { tr: n(0, 3.2, "data", "10,000 emails", "40% spam"), c1: v(4, 1, "'free' in spam", "30%"), c2: v(4, 3.4, "'free' in normal", "2%"), c3: v(4, 5.8, "'money' in spam", "20%") },
          edges: [e("tr", "c1"), e("tr", "c2"), e("tr", "c3")], flows: [f(["tr", "c1"], "write", 0.6), f(["tr", "c2"], "write", 0.6), f(["tr", "c3"], "write", 0.6)] },
        { see: "Training just counts. From 10,000 labelled emails we learn that 'free' appears in 30% of spam but only 2% of normal mail. Those rates are the whole model." }],
      ["concept", "Scoring 'free money'", "Multiply the prior by each word's rate, for both classes, then compare. Spam wins by a mile here.", spam, [["P(spam)", "97.6%", "bad"]],
        { see: "The email flows to both scores. Spam's score multiplies big numbers; the normal-mail score multiplies tiny ones. The panel turns them into a probability.",
          tip: "If a word never appeared in training spam, its rate is 0 and wipes out the whole product. Add 1 to every count (Laplace smoothing) to avoid this." }],
      ["tradeoff", "Naive, but useful", "It assumes words are independent, which is false. Yet it's fast, needs little data and makes a strong text baseline.",
        W(spam, { nodes: { r: tg("spam", "bad") }, panel: p("Spam: 0.4·0.30·0.20 = 0.024", "mail", "Normal: 0.6·0.02·0.05 = 0.0006", "~ 0.024 / 0.0246 ≈ 97.6%", "# 'naive' = words independent") }),
        { see: "The verdict is in: spam. The panel shows the two scores and how dividing by their sum gives 97.6%." }],
    ]);
  }

  {
    const km = {
      nodes: { p1: v(0, 1, "₹1k", "per month"), p2: v(0, 5.4, "₹3k", "per month"), c1: n(4.5, 1, "object", "Centre A", "₹1k", { icon: "target", tag: { text: "random start", tone: "warn" } }),
        c2: n(4.5, 5.4, "object", "Centre B", "₹3k", { icon: "target", tag: { text: "random start", tone: "warn" } }), q1: v(9, 1, "₹10k", "per month"), q2: v(9, 5.4, "₹12k", "per month") },
      edges: [], flows: [],
    };
    const assign1 = W(km, { edges: [e("p1", "c1"), e("p2", "c2"), e("q1", "c2"), e("q2", "c2")], flows: [f(["p1", "c1"], "event", 0.5), f(["p2", "c2"], "event", 0.5), f(["q1", "c2"], "event", 0.5), f(["q2", "c2"], "event", 0.5)] });
    BP.L("clustering", "Finding natural groups in data that has no labels.", [
      ["context", "Groups without labels", "Nobody has tagged your customers. Clustering finds groups that behave alike, such as bargain hunters and big spenders.",
        { nodes: { d: n(0, 3.2, "data", "50,000 customers", "no labels"), c: n(4, 3.2, "worker", "Clustering"), s1: n(8, 1, "users", "Bargain hunters"), s2: n(8, 3.4, "users", "Regulars"), s3: n(8, 5.8, "users", "Big spenders") },
          edges: [e("d", "c"), e("c", "s1"), e("c", "s2"), e("c", "s3")], flows: [f(["d", "c"], "write", 1), f(["c", "s1"], "event", 0.5), f(["c", "s2"], "event", 0.5), f(["c", "s3"], "event", 0.5)] },
        { see: "Customers without any labels go in on the left and come out as three groups. The algorithm found the groups; a person names them afterwards.", tip: "This is unsupervised learning. With no right answers to check against, judging a clustering takes domain sense as much as metrics." }],
      ["concept", "k-means: drop k centres", "Choose k, the number of groups. Place k centres, here at two random customers.", W(km, { panel: p("Monthly spend", "list", "customers: 1k, 3k, 10k, 12k", "k = 2", "start: A = 1k, B = 3k") }),
        { see: "Four customers sit at the corners and two centres in the middle. The starting centres are poor guesses on purpose, to show k-means fixing them." }],
      ["concept", "Assign to the nearest centre", "Every point joins the centre closest to it.", W(assign1, { panel: p("Distances", "ruler", "1k  → A (0)", "3k  → B (0)", "10k → B (7 vs 9)", "12k → B (9 vs 11)") }),
        { see: "Links show which centre each customer joins. Centre B grabs three customers because it started a little closer to the big spenders." }],
      ["concept", "Move the centres, repeat", "Move each centre to the average of its points, then reassign. Stop when nothing changes.",
        W(km, { nodes: { c1: { sub: "₹2k", tag: { text: "settled", tone: "good" } }, c2: { sub: "₹11k", tag: { text: "settled", tone: "good" } } }, edges: [e("p1", "c1"), e("p2", "c1"), e("q1", "c2"), e("q2", "c2")],
          flows: [f(["p1", "c1"], "event", 0.5), f(["p2", "c1"], "event", 0.5), f(["q1", "c2"], "event", 0.5), f(["q2", "c2"], "event", 0.5)],
          panel: p("Iterations", "refresh", "B → mean(3, 10, 12) = 8.3k", "3k now nearer A → switches", "A → 2k, B → 11k", "~ no change → done") }),
        { see: "After one update B moves to 8.3k, so the 3k customer switches to A. One more update leaves A at 2k and B at 11k, and the links stop changing." }],
      ["concept", "Choosing k: the elbow", "Plot the total distance to centres (inertia) for k = 1, 2, 3… Pick the k where the curve stops dropping fast.",
        { nodes: { k1: v(0, 0.8, "k = 1", "inertia 500"), k2: v(3, 3.4, "k = 2", "inertia 200"), k3: v(6, 5.6, "k = 3", "inertia 90", tg("elbow", "good")), k4: v(9, 5.6, "k = 4", "inertia 80"), k5: v(12, 5.6, "k = 5", "inertia 75") },
          edges: [e("k1", "k2"), e("k2", "k3"), e("k3", "k4"), e("k4", "k5")], flows: [f(["k1", "k2", "k3", "k4", "k5"], "event", 0.6)] },
        { see: "Each block is one k with its inertia. The drop is steep up to k = 3, then almost flat, so k = 3 is the elbow.", tip: "The silhouette score is a second opinion: it checks how much closer each point is to its own cluster than to the next one. Higher is better." }],
      ["problem", "Where k-means struggles", "k-means expects round, similar-sized blobs. Long or curved shapes, outliers and bad starting centres trip it up.",
        { nodes: { a: n(0, 3, "object", "Curved shapes", "", { icon: "waves", tag: { text: "split wrongly", tone: "bad" } }), b: n(4, 3, "object", "Outliers", "", { icon: "alert", tag: { text: "drag centres", tone: "bad" } }), c: n(8, 3, "object", "Bad start", "", { icon: "refresh", tag: { text: "use k-means++", tone: "good" } }) },
          edges: [], flows: [] },
        { see: "Three common failure cases. The first two are about the data's shape; the third is fixed by k-means++, which spreads the starting centres apart." }],
      ["concept", "DBSCAN: follow the crowd", "DBSCAN grows clusters through dense areas and labels lonely points as noise. No k needed, and any shape works.",
        { nodes: { c1: v(0, 3, "core"), c2: v(3, 3, "core"), c3: v(6, 3, "core"), bd: v(9, 3, "border"), ns: v(4.5, 5.6, "noise", "", { state: "idle", tag: { text: "no cluster", tone: "warn" } }) },
          edges: [e("c1", "c2"), e("c2", "c3"), e("c3", "bd")], flows: [f(["c1", "c2", "c3", "bd"], "event", 0.6)],
          panel: p("Two settings", "target", "eps: neighbour radius", "minPts: crowd size", "~ core: ≥ minPts within eps", "# border: near a core") },
        { see: "Core points, each with enough neighbours, link into one chain-shaped cluster that ends at a border point. The isolated point below joins nothing and is marked as noise." }],
      ["concept", "Hierarchical clustering", "Start with every point alone, keep merging the two closest groups, and draw the merges as a tree. Cut it at any level.",
        { nodes: { a: v(0, 5.4, "Ana"), b: v(3, 5.4, "Ben"), c: v(6, 5.4, "Chen"), d: v(9, 5.4, "Dee"), ab: v(1.5, 3.2, "Ana + Ben"), cd: v(7.5, 3.2, "Chen + Dee"), all: v(4.5, 1, "Everyone") },
          edges: [e("a", "ab"), e("b", "ab"), e("c", "cd"), e("d", "cd"), e("ab", "all"), e("cd", "all")], flows: [f(["a", "ab", "all"], "event", 0.5), f(["d", "cd", "all"], "event", 0.5)] },
        { see: "Four customers at the bottom merge in pairs, then into one group at the top. Cutting the tree at the middle level gives two clusters; cutting lower gives four.",
          tip: "This tree is called a dendrogram. It's handy when you don't know k, but it gets slow beyond tens of thousands of points." }],
    ]);
  }

  {
    const pipe = {
      nodes: { c: n(0, 3, "worker", "Centre data"), cv: n(3.4, 3, "class", "Covariance", "", { icon: "grid" }), ev: n(6.8, 3, "class", "Top directions", "", { icon: "trend" }), pr: n(10.2, 3, "data", "Project", "1,000 → 50 cols") },
      edges: [e("c", "cv"), e("cv", "ev"), e("ev", "pr")], flows: [f(["c", "cv", "ev", "pr"], "write", 0.8)],
    };
    BP.L("dim-reduction", "Squeeze many columns into a few that keep most of the information.", [
      ["problem", "Too many columns", "1,000 features make models slow, data impossible to plot, and distances less meaningful.",
        { nodes: { d: n(0, 3, "data", "Survey data", "1,000 columns", { state: "hot" }), m: n(4, 3, "model", "Model", "", tg("slow, overfits", "bad")), pl: n(8, 3, "monitor", "Plot it?", "", tg("can't see 1,000-D", "bad")) },
          edges: [e("d", "m"), e("d", "pl", "async")], flows: [f(["d", "m"], "slow", 1)] },
        { see: "A very wide table weighs down both the model and any attempt to look at the data. Many of those columns repeat the same information anyway.", tip: "This is the 'curse of dimensionality': with many dimensions, every point is far from every other, so nearest-neighbour ideas weaken." }],
      ["concept", "PCA: find the main direction", "Height and weight rise together. PCA spots that shared direction and replaces both with one 'body size' number.",
        { nodes: { h: v(0, 1.4, "Height", "cm"), w: v(0, 4.6, "Weight", "kg"), pca: n(4, 3, "class", "PCA", "", { icon: "trend" }), pc: v(8, 3, "PC1", "'body size'", tg("keeps 95%", "good")) },
          edges: [e("h", "pca"), e("w", "pca"), e("pca", "pc")], flows: [f(["h", "pca", "pc"], "write", 0.6), f(["w", "pca"], "write", 0.6)] },
        { see: "Two related columns flow into PCA and come out as one. That single new column, the first principal component, keeps 95% of the spread of the original pair." }],
      ["concept", "Explained variance", "Each component explains a share of the total spread. Keep enough components to reach about 90–95%.",
        { nodes: { p1: v(0, 3, "PC1", "", tg("72%", "good")), p2: v(3, 3, "PC2", "", tg("18%", "good")), p3: v(6, 3, "PC3", "", { state: "idle", tag: { text: "6%" } }), p4: v(9, 3, "PC4", "", { state: "idle", tag: { text: "4%" } }) },
          edges: [e("p1", "p2"), e("p2", "p3", "off"), e("p3", "p4", "off")], flows: [f(["p1", "p2"], "event", 0.6)],
          panel: p("Keep the top 2", "chart", "72% + 18% = 90%", "~ 4 columns → 2", "# drop the faded ones") }, [["Kept", "90%", "good"], ["Columns", "4 → 2", "good"]],
        { see: "Components are sorted from most to least useful. The first two carry 90% of the information; the faded last two add little and are dropped." }],
      ["concept", "How PCA works", "Centre each column, measure how columns vary together, find the directions of greatest spread, and project onto the top few.", pipe,
        { see: "Four steps from left to right. The 'top directions' are the eigenvectors of the covariance matrix; projecting means taking a dot product with each one.", tip: "In practice you call PCA(n_components=0.95) in scikit-learn and it keeps as many components as needed for 95%." }],
      ["tradeoff", "PCA pitfalls", "Scale first, or the biggest-unit column wins. New components mix features, so they're hard to explain. And PCA only finds straight directions.",
        W(pipe, { nodes: { c: { state: "warn", tag: { text: "scale first!", tone: "warn" } } }, panel: p("Watch out", "alert", "! salary (₹) swamps age", "! PC1 = 0.6·a + 0.4·b …", "! linear only", "~ fit on train data only") }),
        { see: "The first step now carries a warning. If salary is in rupees and age in years, salary's huge numbers would hijack every component." }],
      ["concept", "t-SNE and UMAP for pictures", "To see high-dimensional data, t-SNE and UMAP squeeze it to 2D while keeping close neighbours close.",
        { nodes: { d: n(0, 3, "data", "70,000 digits", "784 pixels each"), t: n(4, 3, "class", "UMAP / t-SNE", "", { icon: "layers" }), m: n(8, 3, "monitor", "2D map", "", tg("10 clear islands", "good")) },
          edges: [e("d", "t"), e("t", "m")], flows: [f(["d", "t", "m"], "write", 1)] },
        { see: "Handwritten digits, each a 784-number vector, are mapped to points on a flat chart. The ten digits appear as ten separate islands, something PCA alone can't show as clearly.",
          tip: "Don't read too much into the map: island sizes and the gaps between islands are not reliable. Use these tools to look, not as features for a model." }],
      ["insight", "Which one when", "PCA to compress or speed up a model. t-SNE or UMAP to look at the data. Autoencoders when you need a non-linear squeeze.",
        { nodes: { pca: n(0, 3, "class", "PCA", "", tg("compress", "good")), um: n(4, 3, "class", "UMAP / t-SNE", "", tg("visualise", "good")), ae: n(8, 3, "model", "Autoencoder", "", tg("non-linear", "good")) }, edges: [], flows: [] },
        { see: "Three tools, three jobs. Start with PCA; it is fast, repeatable and easy to undo." }],
    ], "Intermediate");
  }

  {
    const mx = {
      nodes: { ana: n(0, 1, "user", "Ana"), ben: n(0, 3.2, "user", "Ben"), chen: n(0, 5.4, "user", "Chen"), inc: n(6, 1, "camera", "Inception"), int: n(6, 3.2, "camera", "Interstellar"), nb: n(6, 5.4, "camera", "The Notebook") },
      edges: [e("ana", "inc"), e("ana", "nb"), e("ben", "inc"), e("ben", "int"), e("ben", "nb"), e("chen", "inc"), e("chen", "nb")], flows: [],
    };
    BP.L("recsys-basics", "Suggest what each person will like, from what everyone has done.", [
      ["context", "The user–item matrix", "Rows are users, columns are items, cells hold ratings or clicks. Most cells are empty, and filling them is the job.",
        W(mx, { panel: p("Ratings (1–5)", "grid", "      Inc  Int  Note", "Ana    5    ?    1", "Ben    5    4    1", "Chen   1    ?    5") }), [["Cells empty", "~99%", "warn"]],
        { see: "Each line links a user to a film they rated. Ana has never rated Interstellar, the '?' in the panel. A recommender predicts that missing number." }],
      ["concept", "User-based: people like you", "Find users who rated things like you did, and suggest what they liked that you haven't seen.",
        W(mx, { nodes: { ben: tg("rates like Ana", "good"), int: tg("for Ana", "good") }, edges: [...mx.edges, e("int", "ana", { style: "async", arrow: true })], flows: [f(["ben", "int", "ana"], "event", 0.6)] }),
        { see: "Ben matches Ana on both films they share (5 and 1). Ben liked Interstellar, so the dashed arrow passes it on to Ana as a recommendation." }],
      ["concept", "Item-based: liked together", "Compare items instead of users: films rated alike by the same people are similar. Recommend neighbours of what you liked.",
        W(mx, { nodes: { inc: tg("liked together", "good"), int: tg("liked together", "good") }, flows: [f(["ben", "inc"], "event", 0.5), f(["ben", "int"], "event", 0.5)] }),
        { see: "Inception and Interstellar are tagged because the same viewers rate them highly. Anyone who loved Inception gets Interstellar suggested.", tip: "'Customers who bought this also bought' is item-based filtering. Item similarities change slowly, so they can be computed overnight." }],
      ["concept", "Matrix factorisation", "Give every user and item a short vector of hidden tastes. A predicted rating is their dot product.",
        { nodes: { u: v(0, 3, "Ana", "[2.0, 0.5]"), it: v(3.6, 3, "Interstellar", "[2.0, 0.4]"), d: n(7.2, 3, "class", "Dot product", "", { icon: "braces" }), r: v(10.6, 3, "4.2 ★", "predicted") },
          edges: [e("u", "it"), e("it", "d"), e("d", "r")], flows: [f(["u", "it", "d", "r"], "event", 0.8)],
          panel: p("R ≈ U × Vᵀ", "grid", "factor 1 ≈ 'sci-fi'", "factor 2 ≈ 'romance'", "~ 2.0·2.0 + 0.5·0.4 = 4.2") }, [["Prediction", "4.2 ★", "good"]],
        { see: "Ana's taste vector meets Interstellar's vector, and their dot product is 4.2 stars. The vectors are learned by making dot products match all the known ratings.",
          tip: "The factors aren't labelled by anyone; 'sci-fi' is just how we might read them afterwards. This approach was made famous by the Netflix Prize." }],
      ["concept", "Content-based", "Describe items by their features (genre, director, text) and match them to the features a user tends to like.",
        { nodes: { pr: v(0, 3.2, "Ana's profile", "sci-fi, Nolan"), m: n(4, 3.2, "class", "Match features", "", { icon: "target" }), i1: n(8, 1, "camera", "Tenet", "sci-fi, Nolan", tg("strong match", "good")), i2: n(8, 5.4, "camera", "Rom-com", "romance", tg("weak match", "warn")) },
          edges: [e("pr", "m"), e("m", "i1"), e("m", "i2", "async")], flows: [f(["pr", "m", "i1"], "event", 0.8)] },
        { see: "Ana's profile is built from films she liked. Tenet shares both features and gets a strong match; the rom-com shares none." }],
      ["problem", "Cold start", "A new user has no history and a new item has no ratings, so collaborative filtering has nothing to work with.",
        W(mx, { nodes: { chen: null, nb: null, dia: n(0, 5.4, "user", "Dia", "new user", { state: "warn" }), nw: n(6, 5.4, "camera", "New film", "0 ratings", { state: "warn" }) },
          edges: [e("ana", "inc"), e("ben", "inc"), e("ben", "int")],
          panel: p("Fixes", "refresh", "~ show popular items first", "~ ask a few taste questions", "~ use content features", "~ hybrid of both methods") }),
        { see: "Dia and the new film on the bottom row have no links at all. Without links, 'people like you' has nobody to compare with, so we fall back on popularity and item features." }],
      ["insight", "Real systems mix it all", "Large services first pull a few hundred candidates with cheap methods, then rank them with a richer model.",
        { nodes: { c: n(0, 3, "data", "10M items"), g: n(3.4, 3, "worker", "Candidates", "CF + content"), rk: n(6.8, 3, "model", "Ranker", "many signals"), t: n(10.2, 3, "app", "Top 10") },
          edges: [e("c", "g"), e("g", "rk"), e("rk", "t")], flows: [f(["c", "g", "rk", "t"], "req", 1)] }, [["Candidates", "~500"], ["Shown", "10", "good"]],
        { see: "Ten million items shrink to about 500 candidates, then a ranking model orders those to show the best 10. Each stage is cheaper per item than the next.",
          tip: "Most real data is implicit (clicks, watch time), not star ratings. Judge offline with precision@k, then confirm with an A/B test." }],
    ], "Intermediate");
  }
})();
