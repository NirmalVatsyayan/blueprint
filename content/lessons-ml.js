/* AI Foundations + Machine Learning. */
(() => {
  const { n, e, f, p } = BP.S, W = BP.S.with;
  const v = (c, r, label, sub, x) => n(c, r, "object", label, sub, x);   // a value
  const tg = (text, tone = "plain") => ({ tag: { text, tone } });

  // ================================================================ AI FOUNDATIONS
  {
    const base = {
      nodes: { t: n(0, 3, "doc", "Your text"), tk: n(3.5, 3, "worker", "Tokenizer"), m: n(7, 3, "llm", "Model"), o: n(10.5, 3, "doc", "Next token") },
      edges: [e("t", "tk"), e("tk", "m"), e("m", "o")], flows: [f(["t", "tk", "m"], "token", 4), f(["m", "o"], "token", 1)],
    };
    const up = { t: { at: [0, 0.9] }, tk: { at: [3.5, 0.9] }, m: { at: [7, 0.9] }, o: { at: [10.5, 0.9] } };
    BP.L("how-llms-work", "Tokens, next-token prediction, attention and training.", [
      ["concept", "Text becomes tokens", "Text is cut into pieces — whole words or parts of words — and each piece becomes a number.",
        W(base, { nodes: up, viz: [{ type: "seq", box: [1.5, 3, 11.5, 5.6], title: "\"unbelievable\" → 3 tokens", items: [{ t: "un", sub: "ID 403", tone: "violet" }, { t: "believ", sub: "ID 31907", tone: "violet" }, { t: "able", sub: "ID 481", tone: "violet" }] }] }),
        { see: "Below the pipeline, the word 'unbelievable' is cut into three token chips: un, believ and able, each with its ID number. The model never sees letters, only these IDs.",
          tip: "A rough rule for English: one token is about three-quarters of a word. Pricing and context limits are counted in tokens, not words." }],
      ["concept", "Predict the next token", "The model scores every possible next token and picks one. Then it does it again.",
        W(base, { nodes: { ...up, o: { at: [10.5, 0.9], label: "Paris", tag: { text: "picked", tone: "good" } } }, viz: [{ type: "bars", box: [2.5, 2.8, 10.5, 6.4], title: "Next token after \"The capital of France is\"", unit: "%", hi: 0, max: 100,
          items: [{ label: "Paris", v: 92 }, { label: "Lyon", v: 3 }, { label: "a", v: 2 }, { label: "the", v: 1 }] }] }),
        { see: "The bars are the model's scores for the next token: Paris 92%, Lyon 3%, 'a' 2%. Paris wins, shows up as the output, and is added to the text for the next round." }],
      ["concept", "Attention", "Each token looks back at the others to work out what matters — \"it\" finds \"the cat\".",
        W(base, { nodes: { ...up, m: { at: [7, 0.9], tag: { text: "attention", tone: "plain" } } }, viz: [{ type: "seq", box: [0.6, 2.6, 12.4, 6], items: ["The", { t: "cat", tone: "violet" }, "sat", ",", { t: "it", hi: true }, "was", "tired"],
          arcs: [{ a: 4, b: 1, w: 0.9, label: "0.71" }, { a: 4, b: 2, w: 0.2, tone: "slate", label: "0.12" }, { a: 4, b: 0, w: 0.1, tone: "slate" }] }] }),
        { see: "The token 'it' (outlined) draws arcs back to earlier tokens. The thick arc to 'cat' carries most of its attention (0.71), which is how the model keeps track of who is who.",
          tip: "Attention compares every token with every other one, so cost grows with the square of the context length. That's why long contexts are expensive." }],
      ["concept", "Training", "Show it trillions of tokens. Each time it guesses wrong, nudge the weights a little.",
        W(base, { nodes: { t: { label: "Internet text", kind: "data" }, tk: { label: "Training", kind: "gpu" }, o: { label: "Weights", kind: "store" } }, flows: [f(["t", "tk", "m", "o"], "write", 2)] }), [["Tokens seen", "~10 trillion"]],
        { see: "The same pipeline, now used for learning: text flows through training on GPUs and the result is stored as weights. The 'lesson' every time is simply: predict the next token better." }],
      ["concept", "Becoming an assistant", "Then it's tuned on example conversations and human ratings to be helpful and safe.",
        W(base, { nodes: { h: n(7, 0.6, "users", "Human ratings") }, edges: [...base.edges, e("h", "m")], flows: [...base.flows, f(["h", "m"], "event", 0.8)] }),
        { see: "People join the picture above the model. Their example chats and preference ratings steer a raw text predictor into an assistant that follows instructions.",
          tip: "This stage is often called RLHF (reinforcement learning from human feedback). It shapes behaviour more than it adds knowledge." }],
      ["concept", "Temperature", "Low temperature picks the likeliest token; higher allows more variety.",
        W(base, { panel: p("Temperature", "gauge", "0   → same answer each time", "1   → more creative", "! 2   → often nonsense") }),
        { see: "The panel shows how one setting changes the output. Temperature reshapes the next-token scores before one is picked: low makes the top choice dominate, high flattens them." }],
      ["insight", "Limits to remember", "LLMs only know what was in training plus your prompt. They can sound sure while being wrong, and they forget past the context window.",
        W(base, { nodes: { m: { state: "warn", tag: { text: "can hallucinate", tone: "warn" } } }, panel: p("Keep in mind", "alert", "! knowledge has a cutoff date", "! confident ≠ correct", "~ give facts in the prompt", "~ check important answers") }),
        { see: "The model is flagged because fluent text is not proof of truth. Feeding it the right facts in the prompt, as RAG does, is the usual fix.",
          tip: "In interviews, mention grounding (RAG), evaluation and guardrails whenever you put an LLM in a product." }],
    ]);
  }
  {
    const nxm = {
      nodes: { a1: n(0, 1, "browser", "Chat app"), a2: n(0, 3.2, "browser", "IDE"), a3: n(0, 5.4, "browser", "Agent"),
        s1: n(6, 1, "tool", "GitHub"), s2: n(6, 3.2, "db", "Database"), s3: n(6, 5.4, "file", "Files") },
      edges: [e("a1", "s1"), e("a1", "s2"), e("a1", "s3"), e("a2", "s1"), e("a2", "s2"), e("a2", "s3"), e("a3", "s1"), e("a3", "s2"), e("a3", "s3")],
      flows: [],
    };
    const mcp = {
      nodes: { u: n(0, 3, "user", "You"), h: n(3.2, 3, "browser", "Host app"), m: n(3.2, 0.6, "llm", "Model"),
        s1: n(7, 1, "tool", "GitHub", "MCP server"), s2: n(7, 3.2, "db", "Database", "MCP server"), s3: n(7, 5.4, "file", "Files", "MCP server") },
      edges: [e("u", "h"), e("h", "m"), e("h", "s1", { label: "MCP" }), e("h", "s2", { label: "MCP" }), e("h", "s3", { label: "MCP" })],
      flows: [f(["h", "s1"], "event", 0.6, { back: true }), f(["h", "s2"], "event", 0.6, { back: true }), f(["h", "s3"], "event", 0.6, { back: true })],
    };
    BP.L("mcp", "One standard way to connect AI apps to tools and data.", [
      ["problem", "Every app × every tool", "Three apps and three tools means nine custom integrations.", nxm, [["Integrations", "9", "bad"]],
        { see: "Every app on the left needs its own wire to every tool on the right. Add one more app and you need three more integrations, each built and maintained separately." }],
      ["fix", "One protocol", "Each tool ships one MCP server. Any MCP-aware app can use it.", mcp, [["Integrations", "3", "good"]],
        { see: "The host app talks to each tool through a standard MCP link. A tool writes its server once, and every MCP-aware app can use it.",
          tip: "It's the same idea as USB or the Language Server Protocol for editors: agree on one plug shape, and N × M becomes N + M." }],
      ["concept", "What a server offers", "Tools to do things, resources to read, and ready-made prompts.",
        W(mcp, { nodes: { s1: { tag: { text: "offers 3 kinds", tone: "good" } }, s2: { state: "idle" }, s3: { state: "idle" } },
          viz: [{ type: "table", box: [8.8, 0.8, 13, 6.2], title: "GitHub server offers", cols: ["Example"], rows: [{ label: "tools", cells: ["create_issue()"], hi: true }, { label: "resources", cells: ["repo files"] }, { label: "prompts", cells: ["\"review PR\""] }] }] }),
        { see: "The GitHub server is in focus and the other two are dimmed. The table beside it lists the three kinds of things a server can offer: tools to call, resources to read and ready-made prompts." }],
      ["concept", "A tool call", "The model asks for a tool, the host runs it on the server, and the result goes back to the model.",
        W(mcp, { nodes: { m: { tag: { text: "wants create_issue", tone: "plain" } }, h: { tag: { text: "runs the call", tone: "plain" } }, s1: { tag: { text: "← issue #4182", tone: "good" } }, s2: { state: "idle" }, s3: { state: "idle" } },
          edges: [e("u", "h"), e("h", "m"), e("h", "s1", { label: "create_issue(\"login bug\")" }), e("h", "s2", "off"), e("h", "s3", "off")],
          flows: [f(["u", "h", "m"], "req", 0.6, { back: true }), f(["h", "s1"], "event", 0.6, { back: true })] }),
        { see: "Only the GitHub link is live now. The model asks for create_issue, the host sends that call to the GitHub server, and the tag shows issue #4182 coming back. The other servers sit idle.",
          tip: "The model never calls the server directly. The host sits in the middle, which is where permissions and logging live." }],
      ["concept", "Local or remote", "A server can run on your machine (talking over stdin/stdout) or as a web service other people share.",
        W(mcp, { nodes: { s3: { sub: "local · stdio", tag: { text: "on your laptop" } }, s1: { sub: "remote · HTTP", tag: { text: "hosted" } } } }),
        { see: "The Files server runs locally next to the host; the GitHub server is reached over the network. The protocol messages are the same either way." }],
      ["concept", "Stay in control", "The host asks you before risky actions and only connects servers you trust.",
        W(mcp, { nodes: { s1: { tag: { text: "ask first", icon: "lock", tone: "warn" } } } }),
        { see: "The GitHub server now carries an 'ask first' lock: anything that writes or deletes waits for your approval.",
          tip: "Treat an MCP server like any installed software. A malicious one can feed the model instructions hidden in its tool results." }],
    ]);
  }
  {
    const base = {
      nodes: { u: n(0, 3, "user", "Question"), a: n(3.5, 3, "service", "App"), m: n(7, 3, "llm", "Model") },
      edges: [e("u", "a"), e("a", "m")], flows: [f(["u", "a", "m"], "req", 1, { back: true })],
    };
    BP.L("adapt-models", "When to prompt, when to retrieve, when to fine-tune.", [
      ["concept", "Start with the prompt", "Clear instructions and a few examples solve most problems — cheap and instant to change.",
        W(base, { panel: p("Prompt", "message", "You are a support agent.", "Answer in 3 bullet points.", "~ Example: …") }), [["Cost", "$", "good"]],
        { see: "The question passes through your app, which wraps it in instructions before it reaches the model. Changing the prompt is a code change, not a training run.",
          tip: "Two or three worked examples in the prompt (few-shot) often fix format problems faster than any other method." }],
      ["concept", "Need new facts? Retrieve", "Fetch your documents at question time. Facts stay fresh without retraining.",
        W(base, { nodes: { v: n(3.5, 0.6, "vector", "Your docs") }, edges: [...base.edges, e("a", "v")], flows: [...base.flows, f(["a", "v"], "req", 1, { back: true })] }), [["Cost", "$$"]],
        { see: "Your documents appear above the app. For each question the app looks up the relevant passages and pastes them into the prompt, so answers use today's facts." }],
      ["concept", "Need new behaviour? Fine-tune", "Train on examples to lock in a style, format or narrow skill.",
        W(base, { nodes: { d: n(7, 0.6, "data", "1,000 examples") }, edges: [...base.edges, e("d", "m")], flows: [...base.flows, f(["d", "m"], "write", 1)] }), [["Cost", "$$$", "warn"]],
        { see: "Training examples now flow into the model itself (purple dots). The model's weights change, so the new behaviour no longer needs to be spelled out in every prompt.",
          tip: "Fine-tuning is poor at teaching facts: the model may blend them up. Use it for tone, format and narrow skills." }],
      ["tradeoff", "Cost, speed and freshness", "Prompts change in minutes. Retrieval needs an index to maintain. Fine-tuning needs data, training runs and re-tuning when the base model changes.",
        W(base, { panel: p("Compare", "split", "prompt     minutes · $", "RAG        days · $$", "fine-tune  weeks · $$$", "# effort to set up") }),
        { see: "Same flow; the panel ranks the three methods by setup time and cost. Move down the list only when the cheaper option has clearly hit its limit." }],
      ["concept", "Combine them", "Real products mix all three: a good prompt, retrieved facts, and sometimes a lightly tuned model.",
        W(base, { nodes: { v: n(3.5, 0.6, "vector", "Your docs"), d: n(7, 0.6, "data", "Examples") }, edges: [...base.edges, e("a", "v"), e("d", "m")], flows: [...base.flows, f(["a", "v"], "req", 1, { back: true }), f(["d", "m"], "write", 0.6)] }),
        { see: "Both extras are now in place: documents feed facts through the app, and examples have shaped the model. Each fixes a different gap." }],
      ["insight", "Pick by what's missing", "Missing knowledge → retrieval. Wrong style or format → fine-tuning. Try prompting first.",
        W(base, { panel: p("Rule of thumb", "bulb", "facts   → RAG", "style   → fine-tune", "~ always → prompt first") }),
        { see: "Back to the simple flow, with the decision rule in the panel. Ask what the model is missing before choosing a method.",
          tip: "Build a small evaluation set first. Without it you can't tell whether RAG or fine-tuning actually helped." }],
    ]);
  }
  {
    const base = {
      nodes: { t: n(0, 3, "doc", "\"cheap flights\""), em: n(3.5, 3, "model", "Embedding model"), v: n(7, 3, "vector", "Vector index", "100M vectors") },
      edges: [e("t", "em"), e("em", "v")], flows: [f(["t", "em", "v"], "req", 1, { back: true })],
    };
    BP.L("vector-search", "Find things by meaning, not exact words.", [
      ["concept", "Text becomes a vector", "An embedding model turns text into a list of numbers that captures its meaning.",
        W(base, { panel: p("Embedding", "hash", "\"cheap flights\"", "~ [0.12, −0.48, 0.91, …]", "# 768 numbers") }),
        { see: "The search text goes through an embedding model and comes out as 768 numbers. Those numbers are then compared against millions of stored vectors in the index." }],
      ["concept", "Close means similar", "\"budget airfare\" lands near \"cheap flights\"; \"pasta recipe\" lands far away.",
        W(base, { nodes: { v: { tag: { text: "nearest: 0.08", tone: "good" } } }, viz: [{ type: "plot", box: [8.7, 0.8, 13, 6.4], title: "Meaning space (2 of 768 dims)", x: [0, 10], y: [0, 10],
          pts: [{ x: 3, y: 7.6, label: "cheap flights", tone: "orange" }, { x: 3.8, y: 6.2, label: "budget airfare", tone: "blue" }, { x: 1.4, y: 5.2, label: "low-cost tickets", tone: "blue" }, { x: 7.4, y: 1.8, label: "pasta recipe", tone: "bad", left: true }] }] }),
        { see: "The plot on the right is a slice of the vector space. 'Budget airfare' (distance 0.08) and 'low-cost tickets' (0.11) sit right next to the query, while 'pasta recipe' (0.92) lands far away, even though no words are shared.",
          tip: "Cosine similarity, the angle between two vectors, is the usual measure for text embeddings." }],
      ["concept", "Chunk before you embed", "Long documents are split into passages of a few hundred tokens, and each passage gets its own vector.",
        { nodes: { d: n(0, 3.2, "doc", "50-page manual"), c1: v(4, 1, "Chunk 1", "~300 tokens"), c2: v(4, 3.2, "Chunk 2", "~300 tokens"), c3: v(4, 5.4, "Chunk 3", "~300 tokens"), vx: n(8, 3.2, "vector", "Vector index") },
          edges: [e("d", "c1"), e("d", "c2"), e("d", "c3"), e("c1", "vx"), e("c2", "vx"), e("c3", "vx")], flows: [f(["d", "c1", "vx"], "write", 0.6), f(["d", "c2", "vx"], "write", 0.6), f(["d", "c3", "vx"], "write", 0.6)] },
        { see: "One long manual is cut into passages, and each passage is stored as its own vector. A search then returns the exact passage that answers the question, not the whole manual.",
          tip: "Overlap chunks by a sentence or two so an answer that crosses a boundary isn't cut in half." }],
      ["problem", "Checking everything is slow", "Comparing against 100 million vectors one by one takes seconds.",
        W(base, { nodes: { v: { state: "hot", util: 0.99 } }, flows: [f(["t", "em", "v"], "slow", 1, { back: true })] }), [["Search time", "4 s", "bad"]],
        { see: "The index is hot and nearly maxed out because it compares the query with every stored vector (slow yellow dots)." }],
      ["fix", "Approximate index", "Indexes like HNSW hop through a graph of neighbours and check only a few thousand.",
        W(base, { nodes: { v: { sub: "HNSW index", util: 0.3 } } }), [["Search time", "8 ms", "good"], ["Recall", "~98%", "warn"]],
        { see: "The index is calm again. It now walks a graph of near neighbours toward the query and checks only a tiny fraction of vectors, at the cost of sometimes missing a true match.",
          tip: "Approximate nearest neighbour (ANN) indexes trade a little recall for huge speed. Tune them to hit your recall target, often 95–99%." }],
      ["concept", "Filter as you search", "Combine meaning with rules: only in-stock items, only this customer's documents.",
        W(base, { panel: p("Filter", "filter", "near(\"cheap flights\")", "~ AND country = 'IN'") }),
        { see: "The query now carries a filter alongside its vector, so results must be both similar in meaning and match the rule.",
          tip: "Filters are also how you enforce access control: never let one customer's search return another customer's documents." }],
    ]);
  }

  // ================================================================ MACHINE LEARNING
  {
    const base = {
      nodes: { d: n(0, 3, "data", "Examples", "houses + prices"), t: n(3.5, 3, "gpu", "Training"), m: n(7, 3, "model", "Model"), q: n(10.5, 3, "monitor", "Predictions") },
      edges: [e("d", "t"), e("t", "m"), e("m", "q")], flows: [f(["d", "t", "m"], "write", 1.5), f(["m", "q"], "event", 1)],
    };
    const up = { d: { at: [0, 0.9] }, t: { at: [3.5, 0.9] }, m: { at: [7, 0.9] }, q: { at: [10.5, 0.9] } };
    BP.L("ml-fundamentals", "Learning patterns from examples instead of writing rules.", [
      ["concept", "Learn from examples", "Show the computer many examples with answers; it learns a rule that maps one to the other.", base,
        { see: "Examples flow into training (purple dots), which produces a model. The model then turns new inputs into predictions (blue dots). Nobody wrote the pricing rule by hand.",
          tip: "Use ML when the rule is too fuzzy to write down, like 'is this photo a cat?', and you have plenty of examples. If a few if-statements work, use those." }],
      ["concept", "Three kinds of learning", "Supervised learning has answers to copy. Unsupervised finds structure without answers. Reinforcement learns from rewards.",
        { nodes: { s: n(0, 3, "data", "Supervised", "inputs + answers", tg("price, spam")), u: n(4, 3, "data", "Unsupervised", "inputs only", tg("customer groups")), r: n(8, 3, "agent", "Reinforcement", "trial + reward", tg("games, robots")) }, edges: [], flows: [] },
        { see: "Three families side by side, each tagged with a typical use. Most business ML is the first kind: predicting a known answer from examples." }],
      ["concept", "Features and labels", "Features are the inputs, the label is what you want predicted.",
        W(base, { nodes: up, viz: [{ type: "table", box: [1, 2.8, 12, 6.4], title: "Training examples", cols: ["Size", "Rooms", "City", "Price (label)"],
          rows: [{ label: "House 1", cells: ["120 m²", "3", "Pune", { t: "₹85 lakh", tone: "good" }], hi: true }, { label: "House 2", cells: ["65 m²", "2", "Nagpur", { t: "₹38 lakh", tone: "good" }] }, { label: "House 3", cells: ["200 m²", "4", "Mumbai", { t: "₹4.1 crore", tone: "good" }] }] }] }),
        { see: "The pipeline moves up and the examples appear as a table. Size, rooms and city are the features; the green price column is the label the model learns to predict. House 1 is 120 m², 3 rooms in Pune at ₹85 lakh." }],
      ["concept", "Split the data", "Train on most of it, tune on a slice, and keep a final slice untouched for an honest test.",
        W(base, { nodes: { ...up, d: { at: [0, 0.9], sub: "10,000 houses" } }, viz: [{ type: "bars", box: [2.5, 2.8, 10.5, 6.4], title: "10,000 examples split three ways", unit: "%", max: 100, hi: 0,
          items: [{ label: "train", v: 70, note: "70% · 7,000" }, { label: "validation", v: 15, tone: "amber", note: "15% · 1,500" }, { label: "test", v: 15, tone: "slate", note: "15% · 1,500" }] }] }),
        { see: "The bars split 10,000 houses: 7,000 for training (orange), 1,500 for validation and 1,500 held back as the test set. Only the training slice flows into training.",
          tip: "If you tune against the test set again and again, it quietly becomes a second validation set and stops being honest." }],
      ["problem", "Overfitting", "The model memorised the training data and fails on new houses.",
        W(base, { nodes: { m: { state: "warn", tag: { text: "memorised", tone: "bad" } } } }), [["Train", "99%", "good"], ["New data", "70%", "bad"]],
        { see: "The model is flagged as having memorised. It scores 99% on houses it has seen but only 70% on new ones, and new ones are all that matter." }],
      ["fix", "Generalise", "More data, simpler models and regularisation close the gap.",
        W(base, { nodes: { m: { tag: { text: "generalises", tone: "good" } } } }), [["Train", "91%"], ["New data", "88%", "good"]],
        { see: "Same model, now generalising. Training accuracy dropped a little, but accuracy on new houses rose, which is the trade we want.",
          tip: "A small gap between training and validation scores is healthy. A big gap means overfitting; two low scores mean underfitting." }],
      ["concept", "Pick the right metric", "For rare events, accuracy lies. Look at precision and recall.",
        W(base, { panel: p("Fraud: 1 in 1,000", "target", "! 'never fraud' → 99.9% right", "~ recall: share of fraud caught", "~ precision: real alerts share") }),
        { see: "The panel shows why: a model that never flags fraud is still 99.9% accurate. Recall and precision expose that it catches nothing.",
          tip: "Before training anything, agree on the metric and what 'good enough' means. It decides every later choice." }],
    ]);
  }
  {
    const tx = (c, r, text, o = {}) => ({ type: "text", at: [c, r], text, ...o });
    const NET = { type: "net", box: [0.6, 0.8, 12.4, 6.4], layers: [4, 6, 6, 3], names: ["pixels", "layer 1", "layer 2", "output"], ins: ["x₁", "x₂", "x₃", "x₄"], outs: ["cat", "dog", "bird"] };
    const relu = (z) => Math.max(0, z), fall = (x) => 0.05 + 1.05 * Math.exp(-x / 4);
    const EDGE = [[1, 0, 0, 0, 0], [0, 1, 0, 0, 0], [0, 0, 1, 0, 0], [0, 0, 0, 1, 0], [0, 0, 0, 0, 1]];
    const RING = [[0, 1, 1, 1, 0], [1, 0, 0, 0, 1], [1, 0, 0, 0, 1], [1, 0, 0, 0, 1], [0, 1, 1, 1, 0]];
    const EAR = [[0, 0, 1, 0, 0], [0, 1, 1, 1, 0], [0, 1, 0, 1, 0], [1, 0, 0, 0, 1], [1, 1, 1, 1, 1]];
    const feat = (k, vals, title, tone) => ({ type: "grid", box: [0.2 + k * 3.9, 1.3, 3.2 + k * 3.9, 5.4], vals, title, shade: true, nums: false, tone });
    BP.L("deep-learning", "Neural networks: stacked layers that learn features.", [
      ["concept", "Layers of neurons", "Each circle is a neuron and each line a learned weight. Every layer turns the numbers from the last one into new numbers.",
        { viz: [{ ...NET, pulse: "fwd" }] },
        { see: "Four pixel values enter on the left, pass through two hidden layers of six neurons, and reach three outputs, one per class. The orange dots show one forward pass moving layer by layer. Even this toy net has 4·6 + 6·6 + 6·3 = 78 weights.",
          tip: "Real image models have millions to billions of weights, but the picture is the same: layers of neurons joined by weights." }],
      ["concept", "One neuron", "A neuron takes a weighted sum of its inputs, adds a bias, then bends the result with an activation such as ReLU.",
        { viz: [{ type: "net", box: [0.6, 1.2, 6.2, 6.0], layers: [2, 1, 1], vals: [[2, "−1"], ["−1.5"], [0]], ins: ["x₁", "x₂"], names: ["inputs", "sum z", "ReLU"] },
          tx(2.5, 2.6, "× 0.5", { size: 15, tone: "orange" }), tx(2.5, 4.45, "× 3", { size: 15, tone: "orange" }), tx(3.7, 4.0, "+ 0.5 bias", { size: 13, tone: "slate" }),
          { type: "plot", box: [6.9, 0.8, 13, 6.4], x: [-3, 3], y: [-0.5, 3], xt: [-2, 0, 2], yt: [0, 1, 2, 3], xlabel: "z", ylabel: "output",
            fns: [{ f: relu, tone: "orange", label: "ReLU = max(0, z)", lx: 0.6 }], pts: [{ x: -1.5, y: 0, label: "z = −1.5 → 0", tone: "rose" }] }],
          panel: p("Neuron", "braces", "z = 0.5·2 + 3·(−1) + 0.5", "  = −1.5", "~ ReLU(−1.5) = 0") },
        { see: "Left: inputs 2 and −1 are multiplied by their weights 0.5 and 3, summed with a bias of 0.5 to give z = −1.5, then passed through ReLU. Right: ReLU's curve. Any negative z lands on the flat part, so this neuron outputs 0.",
          tip: "Without an activation, stacking layers is pointless: many linear layers collapse into one. The bend is what lets networks learn curves." }],
      ["concept", "Forward pass", "Data flows through the layers to produce a prediction: one probability per class.",
        { viz: [{ ...NET, box: [0.6, 0.8, 8.8, 6.4], vals: [[0.2, 0.9, 0.4, 0.7], [], [], [0.94, 0.05, 0.01]], pulse: "fwd" },
          { type: "bars", box: [9.6, 1.0, 13, 6.2], title: "prediction", fmt: 2, max: 1, hi: 0, items: [{ label: "cat", v: 0.94 }, { label: "dog", v: 0.05 }, { label: "bird", v: 0.01 }] }] },
        { see: "Four pixel values (0.2, 0.9, 0.4, 0.7) flow left to right. The output layer ends with softmax, which turns its three numbers into probabilities that add up to 1: cat 0.94, dog 0.05, bird 0.01. This is all that happens at prediction time." }],
      ["concept", "Features build up", "Early layers find simple patterns like edges; later layers combine them into shapes, then parts, then whole objects.",
        { viz: [feat(0, EDGE, "layer 1: edges", "blue"), feat(1, RING, "layer 2: shapes", "violet"), feat(2, EAR, "layer 3: parts", "orange"),
          tx(3.55, 3.6, "→", { size: 26 }), tx(7.45, 3.6, "→", { size: 26 }), tx(11.35, 3.6, "→", { size: 26 }), tx(12.3, 3.6, "cat", { size: 22, tone: "orange" })] },
        { see: "Typical patterns that make neurons fire, layer by layer. Layer 1 reacts to a simple diagonal edge, layer 2 to a ring built from edges, layer 3 to a pointed ear built from shapes. The output combines parts like ears and eyes into “cat”. Nobody designs these; training finds them." }],
      ["concept", "Backpropagation", "Compare with the right answer, then send the error backwards so every weight moves a little.",
        { viz: [{ ...NET, vals: [[], [], [], [0.94, 0.05, 0.01]], outs: ["want 1", "want 0", "want 0"], pulse: "back" }] },
        { see: "The right answer is cat, but the network only gave it 0.94, so the loss is −ln 0.94 ≈ 0.06. The red dots carry that error right to left, layer by layer, so each of the 78 weights learns how much it contributed and which way to move.",
          tip: "Backprop is just the chain rule from calculus applied layer by layer. Frameworks do it for you automatically." }],
      ["concept", "The training loop", "Forward, loss, backward, update. One pass over all the data is an epoch, and the loss falls epoch after epoch.",
        { viz: [{ type: "plot", box: [0.8, 0.8, 12.2, 6.4], x: [0, 20], y: [0, 1.25], xt: [0, 5, 10, 15, 20], yt: [0, 0.5, 1], xlabel: "epoch", ylabel: "loss",
          fns: [{ f: fall, tone: "blue", area: true, label: "training loss", lx: 6 }],
          pts: [{ x: 0, y: fall(0), label: "start: 1.10, a random guess among 3" }, { x: 20, y: fall(20), label: "epoch 20: 0.06", left: true, tone: "green" }] }] },
        { see: "At the start the network guesses at random among 3 classes, a loss of ln 3 ≈ 1.10. Each epoch nudges all the weights, and the loss falls fast at first, then levels off near 0.06.",
          tip: "Always watch the validation loss next to this curve. Training loss alone can't tell you the model is just memorising." }],
      ["concept", "Learning rate", "How big each adjustment is. Too big and the loss bounces around; too small and it barely moves.",
        { viz: [{ type: "plot", box: [0.8, 0.8, 12.2, 6.4], x: [0, 20], y: [0, 1.4], xt: [0, 5, 10, 15, 20], yt: [0, 0.5, 1], xlabel: "epoch", ylabel: "loss",
          fns: [{ f: (x) => 0.6 + 0.25 * Math.abs(Math.sin(1.3 * x)) + 0.5 * Math.exp(-2 * x), tone: "rose", label: "lr 1.0: bounces", lx: 15 },
            { f: fall, tone: "green", label: "lr 0.001: steady", lx: 15 }, { f: (x) => 1.1 - 0.002 * x, tone: "slate", dash: true, label: "lr 0.0000001: stuck", lx: 15 }] }],
          panel: p("Learning rate", "gauge", "! 1.0    bounces around", "~ 0.001  steady", "  1e-7   barely moves") },
        { see: "Three runs of the same network with different step sizes. Red overshoots on every step, so its loss jumps around and never settles. Grey takes steps so tiny the loss hardly changes. Green, with 0.001, falls smoothly. That's a common starting point for the Adam optimiser." }],
      ["insight", "Why GPUs", "Each layer is one big matrix multiply: billions of multiply-adds that can all run at once, which is exactly what GPUs are built for.",
        { viz: [{ type: "grid", box: [0.6, 1.0, 5.6, 6.2], title: "layer 1 weights (6 × 4)", brackets: true, shade: true, tone: "violet", fmt: 1,
            vals: [[0.3, -0.5, 0.8, 0.1], [-0.2, 0.6, 0.4, -0.7], [0.9, 0.1, -0.3, 0.5], [-0.4, 0.7, 0.2, 0.3], [0.5, -0.1, -0.6, 0.8], [0.1, 0.4, 0.7, -0.2]] },
          { type: "bars", box: [6.9, 1.0, 12.8, 6.2], title: "time for one epoch", unit: " min", items: [{ label: "CPU", v: 50, tone: "rose" }, { label: "GPU", v: 1, tone: "green" }] }] },
        [["Speed-up vs CPU", "~50×", "good"]],
        { see: "Left: the weights between the inputs and layer 1 form one matrix (red cells are negative); the whole layer is the input vector times this matrix. Right: a GPU splits that multiply across thousands of small cores, turning a 50-minute epoch into about 1 minute.",
          tip: "Deep learning shines on images, audio and text. For spreadsheet-style data, boosted trees are often better and far cheaper." }],
    ], "Intermediate");
  }
  {
    const base = {
      nodes: { t: n(0, 3, "doc", "Review", "\"loved it, but…\""), tk: n(3.5, 3, "worker", "Tokens + embeddings"), m: n(7, 3, "model", "Language model"), o: n(10.5, 3, "monitor", "Result") },
      edges: [e("t", "tk"), e("tk", "m"), e("m", "o")], flows: [f(["t", "tk", "m", "o"], "token", 2)],
    };
    const up = { t: { at: [0, 0.9] }, tk: { at: [3.5, 0.9] }, m: { at: [7, 0.9] }, o: { at: [10.5, 0.9] } };
    BP.L("nlp", "Teaching computers to work with language.", [
      ["concept", "Text to numbers", "Split text into tokens and map each to a vector the model can work with.",
        W(base, { nodes: up, viz: [{ type: "seq", box: [0.4, 2.6, 12.6, 4.2], title: "tokens → IDs", items: [["loved", "10571"], ["it", "340"], [",", "11"], ["but", "475"], ["…", "1399"]].map(([t, id]) => ({ t, sub: "id " + id })) },
          { type: "grid", box: [3.5, 4.6, 9.5, 6.5], title: "each ID picks one row of numbers: its vector", shade: true, nums: false, tone: "blue",
            vals: [[0.2, -0.6, 0.8, 0.1, -0.3, 0.5, 0.7, -0.2], [0.5, 0.1, -0.4, 0.6, 0.2, -0.7, 0.3, 0.4], [-0.1, 0.3, 0.2, -0.5, 0.9, 0.1, -0.2, 0.6]] }] }),
        { see: "The pipeline moves up and its first step opens below it. The review is cut into 5 tokens, each swapped for its ID in the vocabulary. Each ID then picks a row of numbers from a table (the shaded grid shows three rows; red is negative), and those vectors are what the model reads." }],
      ["concept", "Meaning as vectors", "Embeddings place words with similar meanings close together, so 'great' and 'excellent' look alike to the model.",
        W(base, { nodes: { ...up, tk: { at: [3.5, 0.9], tag: { text: "word → vector", tone: "plain" } } }, viz: [{ type: "plot", box: [2, 2.7, 11, 6.5], x: [0, 10], y: [0, 10], xlabel: "embedding dim 1", ylabel: "dim 2",
          pts: [{ x: 7.2, y: 7.8, label: "great", tone: "green" }, { x: 8.1, y: 6.6, label: "excellent", tone: "green" }, { x: 6.2, y: 6.4, label: "superb", tone: "green", left: true }, { x: 1.8, y: 2.2, label: "terrible", tone: "bad" }, { x: 2.8, y: 3.2, label: "awful", tone: "bad" }] }] }),
        { see: "The pipeline moves up and the embedding space opens below it. 'Great', 'excellent' and 'superb' cluster together in the top right; 'terrible' and 'awful' sit far away in the bottom left.",
          tip: "Older systems counted words (bag of words), so 'not good' and 'good' looked nearly the same. Embeddings plus context fixed much of that." }],
      ["concept", "Classic tasks", "Most language problems fall into a few task types.",
        W(base, { nodes: { ...up, o: { at: [10.5, 0.9], label: "Result = ?", tag: { text: "depends on task", tone: "plain" } } }, viz: [{ type: "table", box: [0.8, 2.7, 12.2, 6.4], title: "Same review, three task types", cols: ["Output", "Metric"],
          rows: [{ label: "classify", cells: ["mixed", "accuracy, F1"] }, { label: "extract", cells: ["\"battery\" → bad", "precision"] }, { label: "generate", cells: ["1-line summary", "human rating"] }] }] }),
        { see: "The table lists three task types for the same review: classify it (mixed), extract what it mentions (battery, bad), or generate a one-line summary. Only the output and the metric change; the pipeline above stays the same." }],
      ["concept", "Transformers", "Attention lets every word use context from the whole sentence at once.",
        W(base, { nodes: { ...up, m: { at: [7, 0.9], label: "Transformer" } }, viz: [
          { type: "seq", box: [0, 2.6, 6.3, 6.2], title: "\"bank\" looks at \"river\"", items: ["sat", "by", "the", { t: "river", tone: "teal" }, { t: "bank", hi: true }], arcs: [{ a: 4, b: 3, w: 0.8, tone: "teal" }, { a: 4, b: 0, w: 0.15 }, { a: 4, b: 2, w: 0.1 }] },
          { type: "seq", box: [6.9, 2.6, 13, 6.2], title: "\"bank\" looks at \"loan\"", items: ["the", { t: "bank", hi: true }, "gave", "a", { t: "loan", tone: "violet" }], arcs: [{ a: 1, b: 4, w: 0.8, tone: "violet" }, { a: 1, b: 2, w: 0.2 }, { a: 1, b: 0, w: 0.1 }] }] }),
        { see: "The model block is now a transformer. Below, attention in two sentences: the thick arcs show 'bank' drawing most of its meaning from 'river' on the left and from 'loan' on the right, so the same word ends up with two different vectors.",
          tip: "BERT-style transformers read the whole sentence in both directions and suit understanding tasks; GPT-style ones read left to right and suit generation." }],
      ["concept", "Pretrain, then fine-tune", "First learn language from billions of sentences. Then adapt the model to your task with a few thousand labelled examples.",
        { nodes: { w: n(0, 0.9, "data", "Web text", "billions of words"), pt: n(3.5, 0.9, "gpu", "Pretraining"), b: n(7, 0.9, "model", "Base model"), ft: n(10.5, 0.9, "model", "Your classifier", "", tg("fine-tuned", "good")) },
          edges: [e("w", "pt"), e("pt", "b"), e("b", "ft")], flows: [f(["w", "pt", "b"], "write", 2), f(["b", "ft"], "write", 0.6)],
          viz: [{ type: "plot", box: [0.6, 2.7, 12.4, 6.4], x: [0, 10], y: [50, 100], xt: [0, 2, 4, 6, 8, 10], yt: [50, 75, 100], xlabel: "labelled reviews (thousands)", ylabel: "accuracy %",
            fns: [{ f: (x) => 93.4 - 33 * Math.exp(-x / 1.2), tone: "green", label: "pretrained, then fine-tuned", lx: 6.5 }, { f: (x) => 50 + 35 * (1 - Math.exp(-x / 6)), tone: "rose", label: "trained from scratch", lx: 6.5 }],
            pts: [{ x: 5, y: 92.9, label: "93%", tone: "green" }, { x: 5, y: 69.8, label: "70%", tone: "rose" }] }] }, [["Your labels needed", "~5,000", "good"]],
        { see: "Top: huge amounts of text train a general base model once, then a small labelled set turns it into your specialist. Below: with the same 5,000 labelled reviews, the pretrained model reaches 93% while a model trained from scratch is stuck near 70%." }],
      ["tradeoff", "Small model or LLM?", "A small fine-tuned model is fast and cheap for one task. An LLM is flexible but slower.",
        W(base, { nodes: up, viz: [{ type: "bars", box: [0, 2.6, 6.3, 6.4], title: "time per call", items: [{ label: "small model", v: 5, note: "5 ms", tone: "green" }, { label: "LLM", v: 1000, note: "1,000 ms", tone: "amber" }] },
          { type: "table", box: [6.9, 2.6, 13, 6.4], cols: ["small", "LLM"], rows: [{ label: "jobs", cells: ["one", { t: "any", tone: "good" }] }, { label: "labels", cells: [{ t: "~5,000", tone: "warn" }, { t: "none", tone: "good" }] }, { label: "cost", cells: [{ t: "low", tone: "good" }, { t: "high", tone: "bad" }] }] }] }),
        { see: "Left: a small fine-tuned model answers in 5 ms, an LLM in about 1,000 ms. Right: the LLM handles any job with no labels, but costs far more per call. Pick on latency, cost and how many different jobs you need done.",
          tip: "A common pattern: prototype with an LLM, then distil it into a small fine-tuned model once traffic grows." }],
    ]);
  }
  {
    const base = {
      nodes: { c: n(0, 3, "camera", "Camera"), px: n(3.5, 3, "data", "Pixels", "224 × 224 × 3"), m: n(7, 3, "model", "Vision model"), o: n(10.5, 3, "monitor", "\"bicycle\"") },
      edges: [e("c", "px"), e("px", "m"), e("m", "o")], flows: [f(["c", "px", "m", "o"], "req", 1.5)],
    };
    BP.L("computer-vision", "How models see images and video.", [
      ["concept", "Images are numbers", "Each pixel is three numbers: red, green and blue.", base,
        { see: "A camera frame becomes a grid of 224 × 224 pixels with 3 colour values each, about 150,000 numbers. The model reads those numbers and outputs a label.",
          tip: "Models expect a fixed input size, so images are resized and their values scaled to 0–1 before use." }],
      ["concept", "Convolution filters", "A small filter, say 3 × 3, slides over the image and lights up where its pattern appears, such as a vertical edge.",
        W(base, { nodes: { m: { label: "Conv layer", sub: "32 filters" } }, panel: p("3 × 3 edge filter", "grid", "−1  0  +1", "−1  0  +1", "−1  0  +1", "~ bright where dark meets light") }),
        { see: "The model block is now a convolution layer. The panel shows one filter's weights: it responds strongly wherever brightness jumps from left to right, which is an edge.",
          tip: "The same filter is reused at every position, so a CNN needs far fewer weights than a fully connected network and spots a pattern wherever it appears." }],
      ["concept", "Patterns build up", "Early layers spot edges, middle layers shapes, late layers whole objects.",
        W(base, { panel: p("Layers see", "layers", "edges → corners", "→ wheels, frames", "~ → bicycle") }),
        { see: "Stacking convolution layers combines small patterns into bigger ones. The panel traces that build-up from edges to a whole bicycle." }],
      ["concept", "Common tasks", "Say what's in it, where it is, or exactly which pixels belong to it.",
        W(base, { nodes: { o: { at: [10.5, 0.8], label: "\"bicycle\"", sub: "classify", tag: { text: "label ~1 s", tone: "good" } }, o2: n(10.5, 3.1, "monitor", "Box around it", "detect", { tag: { text: "label ~10 s", tone: "warn" } }), o3: n(10.5, 5.4, "monitor", "Exact outline", "segment", { tag: { text: "label: minutes", tone: "bad" } }) },
          edges: [e("c", "px"), e("px", "m"), e("m", "o"), e("m", "o2"), e("m", "o3")], flows: [f(["c", "px", "m", "o"], "req", 1), f(["m", "o2"], "req", 0.8), f(["m", "o3"], "req", 0.6)] }),
        { see: "The one output splits into three: a class name, a box around the bike, and an exact pixel outline. Each tag shows how long a person needs to label one image for that task.", tip: "Labelling cost grows fast: a class label takes seconds, a box takes about ten, and a pixel-perfect outline can take minutes." }],
      ["concept", "Real-time video", "Run the model on every frame — fast enough for 30 frames a second.",
        W(base, { nodes: { m: { kind: "gpu", util: 0.7 } }, flows: [f(["c", "px", "m", "o"], "req", 5)] }), [["Speed", "30 fps", "good"]],
        { see: "The flow is much faster now and the model runs on a GPU at 70% use. At 30 frames per second, each frame must be handled in about 33 ms." }],
      ["concept", "Start from a trained model", "Reuse a model trained on millions of images and fine-tune it on a few hundred of yours.",
        W(base, { panel: p("Transfer learning", "refresh", "pretrained on 14M images", "~ + 300 of your photos") }), [["Your images needed", "300", "good"]],
        { see: "The vision model starts with knowledge from a huge public dataset, so a few hundred of your own photos are enough to teach it your new classes.",
          tip: "Flip, crop and recolour your training photos (data augmentation) to make a small dataset go further." }],
    ], "Intermediate");
  }
  {
    const loop = {
      nodes: { d: n(0, 3, "data", "Data"), t: n(2.8, 3, "pipeline", "Training"), r: n(5.6, 3, "registry", "Model registry"), s: n(8.4, 3, "server", "Serving"), mo: n(8.4, 5.6, "monitor", "Monitoring") },
      edges: [e("d", "t"), e("t", "r"), e("r", "s"), e("s", "mo")], flows: [f(["d", "t", "r", "s"], "event", 0.8), f(["s", "mo"], "event", 1)],
    };
    BP.L("mlops", "Keeping models working after launch.", [
      ["concept", "The model isn't the product", "You need repeatable training, versioned models, serving and monitoring.", loop,
        { see: "Data feeds a training pipeline, finished models are stored in a registry, serving answers live requests, and monitoring watches what happens. Each box is its own system to run.",
          tip: "In many teams the model code is a small fraction of the work; data pipelines, serving and monitoring are most of it." }],
      ["concept", "Version everything", "Data, code and model together, so any result can be reproduced.",
        W(loop, { nodes: { r: { tag: { text: "v12 · data 03-11", tone: "plain" } } } }),
        { see: "The registry now labels the model with its version and the date of the data it was trained on. If v12 misbehaves you can roll back to v11 or rebuild it exactly." }],
      ["problem", "Training–serving skew", "If features are computed one way in training and another way live, the model sees different inputs and quietly gets worse.",
        W(loop, { nodes: { s: { state: "warn", tag: { text: "features differ", tone: "bad" } } } }), [["Offline", "92%"], ["Live", "81%", "bad"]],
        { see: "Serving is flagged because it builds features with different code from training, for example averaging over 7 days instead of 30. Scores drop live even though nothing 'broke'.",
          tip: "A feature store fixes this by computing each feature once and serving the same values to both training and live traffic." }],
      ["concept", "Ship carefully", "Run the new model in shadow first, then send it a little live traffic.",
        W(loop, { nodes: { s2: n(8.4, 0.4, "server", "New model", "shadow") }, edges: [...loop.edges, e("r", "s2", "async")], flows: [...loop.flows, f(["r", "s2"], "event", 0.6)] }),
        { see: "A new model appears above the live one. It receives copies of real requests but its answers aren't shown to users, so you can compare safely before switching." }],
      ["problem", "Drift", "The world changes and accuracy slowly drops.",
        W(loop, { nodes: { mo: { tag: { text: "accuracy 91% → 78%", tone: "bad" } } } }), [["Accuracy", "78%", "bad"]],
        { see: "Monitoring flags a fall from 91% to 78%. Nothing in the code changed; the incoming data did, such as new products or new user habits.", tip: "Labels often arrive late. Watch input distributions and prediction rates too, since they move before accuracy can be measured." }],
      ["fix", "Retrain automatically", "When monitoring sees drift, fresh data triggers a new training run.",
        W(loop, { edges: [...loop.edges, e("mo", "d", "async")], flows: [...loop.flows, f(["mo", "d"], "event", 0.6)] }), [["Accuracy", "90%", "good"]],
        { see: "A new link closes the loop from monitoring back to data. Drift alerts kick off training on recent data, and the new model goes through the same careful rollout." }],
    ], "Intermediate");
  }
})();
