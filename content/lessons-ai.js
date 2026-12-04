/* AI Engineering · "What Makes an Agent" · "Multi-agent Collaboration". */
(() => {
  const { n, e, f, p } = BP.S, W = BP.S.with;

  // ---------------------------------------------------------------- Serving an LLM
  {
    const base = {
      nodes: { u: n(0, 3, "users", "Users"), a: n(3.5, 3, "server", "API"), g: n(7, 3, "gpu", "GPU", "runs the model", { util: 0.5 }) },
      edges: [e("u", "a"), e("a", "g")], flows: [f(["u", "a", "g"], "req", 0.6), f(["g", "a", "u"], "token", 6)],
    };
    BP.L("llm-inference", "What happens on the server when you send a prompt.", [
      ["concept", "Tokens in, tokens out", "The model reads the prompt, then writes the answer one token (about ¾ of a word) at a time.", W(base, { panel: p("Generation", "sparkles", "prompt → model", "~ one token per step", "~ streamed back as it goes") }),
        { see: "Requests travel from users through the API to the GPU (orange dots). A fast stream of purple token dots comes back, one per generated token.",
          tip: "Providers charge per token, and output tokens usually cost 3 to 5 times more than input tokens." }],
      ["concept", "Two phases", "Reading the prompt (prefill) is fast and parallel. Writing the answer (decode) is slow, one token after another.",
        W(base, { nodes: { u: { at: [0, 1] }, a: { at: [3.5, 1] }, g: { at: [7, 1], tag: { text: "prefill → decode", tone: "plain" } } },
          viz: [{ type: "seq", box: [0.4, 3.2, 12.6, 5.6], chain: true, pulse: true, title: "One answer on a timeline",
            items: [{ t: "prefill", sub: "300 ms", tone: "blue", hi: true }, { t: "Refunds", sub: "+25 ms", tone: "violet" }, { t: "take", sub: "+25 ms", tone: "violet" }, { t: "5", sub: "+25 ms", tone: "violet" }, { t: "days", sub: "+25 ms", tone: "violet" }, { t: "…", sub: "40 tok/s" }] }] }),
        [["First token", "300 ms"], ["Then", "40 tokens/s"]],
        { see: "The timeline below the GPU shows both phases. One blue prefill chip reads the whole prompt in 300 ms; then purple decode chips arrive one by one, 25 ms apart (40 tokens a second).",
          tip: "Two numbers describe LLM speed: time to first token (TTFT) and tokens per second. Track both." }],
      ["problem", "One request at a time", "Serving requests one by one leaves the GPU mostly idle while others wait in line.",
        W(base, { nodes: { q: n(3.5, 5.4, "queue", "Waiting", "", { tag: { text: "40 waiting", tone: "warn" } }), g: { util: 0.2 } }, edges: [...base.edges, e("a", "q", "async")] }), [["GPU busy", "20%", "bad"]],
        { see: "A queue of 40 waiting requests has appeared under the API, while the GPU's bar shows only 20% busy. Decoding one token for one user barely uses the chip.",
          tip: "Decode is limited by memory speed, not maths. Reading the weights once to serve 32 users costs about the same as serving one." }],
      ["fix", "Batch requests together", "Run many conversations through the GPU in the same step, adding and removing them as they finish.",
        W(base, { nodes: { g: { util: 0.85, tag: { text: "32 at once", tone: "good" } } }, flows: [f(["u", "a", "g"], "req", 2), f(["g", "a", "u"], "token", 14)] }), [["GPU busy", "85%", "good"], ["Throughput", "8×", "good"]],
        { see: "The GPU now serves 32 conversations at once and its bar is at 85%. Many more dots flow in both directions for the same hardware.",
          tip: "This is called continuous batching. Serving engines like vLLM, TGI and TensorRT-LLM do it for you." }],
      ["concept", "The KV cache", "The model stores its work for earlier tokens so it doesn't redo it. Long chats use a lot of GPU memory.",
        W(base, { nodes: { g: { util: 0.9, tag: { text: "memory filling", tone: "warn" } } }, viz: [{ type: "bars", box: [8.9, 0.8, 13, 6.4], title: "GPU memory, 8B model", unit: " GB",
          items: [{ label: "weights", v: 16, tone: "slate" }, { label: "4K chat", v: 0.5, tone: "amber" }, { label: "32K chat", v: 4, tone: "rose" }] }],
          panel: p("KV cache", "layers", "stores past attention", "! grows with context length", "~ paged, like OS memory") }),
        { see: "The bars show GPU memory for an 8B model: 16 GB of weights, then about 0.5 GB of KV cache for a 4K-token chat and 4 GB for a 32K-token chat. Longer chats mean fewer fit at once.",
          tip: "vLLM's PagedAttention stores the cache in small pages, like an operating system, which wastes far less memory." }],
      ["fix", "Reuse shared prefixes", "Many requests start with the same long system prompt. Cache its work once and reuse it for every request.",
        W(base, { nodes: { c: n(7, 0.8, "cache", "Prefix cache", "system prompt") }, edges: [...base.edges, e("g", "c")], flows: [...base.flows, f(["g", "c"], "event", 0.6, { back: true })] }), [["First token", "300 → 90 ms", "good"]],
        { see: "A prefix cache sits above the GPU. When a new request shares the same opening, the GPU loads the saved work (blue dots) instead of reading it again.",
          tip: "Put stable content (instructions, tools, documents) first and changing content last, so the shared prefix stays long." }],
      ["insight", "Stream the answer", "Showing tokens as they arrive makes a 5-second answer feel almost instant.", base, [["Feels like", "300 ms", "good"]],
        { see: "Token dots stream back to users continuously rather than in one block at the end. People start reading while the model is still writing.",
          tip: "Use server-sent events or WebSockets to stream. Almost every chat product does this." }],
    ], "Intermediate");
  }

  // ---------------------------------------------------------------- RAG
  {
    const plain = {
      nodes: { u: n(0, 3, "user", "Customer"), a: n(3.5, 3, "service", "Assistant"), m: n(7, 3, "llm", "LLM", "", { tag: { text: "makes it up", tone: "bad" } }) },
      edges: [e("u", "a"), e("a", "m")], flows: [f(["u", "a", "m"], "req", 1, { back: true })],
    };
    const rag = {
      nodes: { u: n(0, 3, "user", "Customer"), a: n(3.5, 3, "service", "Assistant"), v: n(7, 1, "vector", "Vector DB", "your docs"), m: n(7, 5, "llm", "LLM") },
      edges: [e("u", "a"), e("a", "v"), e("a", "m")], flows: [f(["u", "a", "v"], "req", 1, { back: true }), f(["a", "m"], "req", 1, { back: true })],
    };
    BP.L("rag", "Let a model answer from your own documents.", [
      ["problem", "The model doesn't know your docs", "Ask about your refund policy and it confidently guesses, because it never saw your policy.", plain, [["Correct", "40%", "bad"]],
        { see: "The customer's question goes through the assistant straight to the model (orange dots). With nothing to look at, the model writes something that sounds right.",
          tip: "Models are trained to produce likely text, not checked facts. A confident tone tells you nothing about accuracy." }],
      ["fix", "Retrieve, then generate", "Find the most relevant passages first, then give them to the model along with the question.", rag, [["Correct", "88%", "good"]],
        { see: "The assistant now asks the vector database first (top), then sends the question plus the found passages to the model (bottom). The model answers from your text.",
          tip: "RAG means retrieval-augmented generation: look it up, then write the answer." }],
      ["concept", "Indexing your documents", "Ahead of time, split documents into chunks, turn each into an embedding, and store them.",
        W(rag, { nodes: { d: n(0, 0.6, "doc", "Help articles"), em: n(3.5, 0.6, "model", "Embedding model") }, edges: [...rag.edges, e("d", "em"), e("em", "v")], flows: [f(["d", "em", "v"], "write", 1)] }),
        { see: "A new row at the top shows the offline step: help articles go through an embedding model into the vector database (purple dots). This runs before any customer asks.",
          tip: "An embedding is a list of numbers that captures meaning, so \"refund\" and \"money back\" end up close together." }],
      ["concept", "Chunk size matters", "Too big and the match is vague. Too small and the surrounding context is lost.",
        W(rag, { panel: p("Chunking", "file", "~300–800 tokens each", "~ small overlap between chunks", "# split on headings") }),
        { see: "The panel gives typical chunk settings. Each chunk is one searchable unit, so its size decides what one search result contains.",
          tip: "Split on natural boundaries like headings and paragraphs, and keep the page title with each chunk." }],
      ["concept", "Cite sources", "Ask the model to say which passages it used, so people can check the answer.",
        W(rag, { nodes: { m: { tag: { text: "\"5 days [1]\"", tone: "good" } }, src: n(10.6, 3, "doc", "help/refunds", "source [1]", { tag: { text: "click to check", tone: "plain" } }) },
          edges: [...rag.edges, e("m", "src", { style: "async", label: "[1]" })], flows: [...rag.flows, f(["m", "src"], "event", 0.5)],
          panel: p("Answer", "message", "Refunds take 5 days [1].", "[1] help/refunds#timing") }),
        { see: "The model's answer now carries a [1] marker, and a dashed link points from it to the source page, help/refunds. A reader can open that page and confirm the 5 days.",
          tip: "Citations also help you debug: a wrong answer with a wrong citation points to retrieval, not the model." }],
      ["problem", "Bad search, bad answer", "If retrieval brings back the wrong passage, the model can't recover. Measure retrieval on its own.",
        W(rag, { nodes: { v: { tag: { text: "wrong passage", tone: "warn" } } } }), [["Right passage found", "70%", "warn"]],
        { see: "The vector database is flagged for returning the wrong passage. The model will faithfully answer from it, so the final answer is wrong too.",
          tip: "Track recall@5: for each test question, is the right passage in the top five results?" }],
      ["concept", "Keep the index fresh", "When docs change, re-embed the changed chunks and delete removed ones, or answers will quote old rules.",
        W(rag, { nodes: { d: n(0, 0.6, "doc", "Help articles", "", { tag: { text: "updated", tone: "plain" } }) }, edges: [...rag.edges, e("d", "v", "async")], flows: [...rag.flows, f(["d", "v"], "write", 0.4)] }),
        { see: "The help articles were just updated, and a dashed sync line carries the changes into the vector database (purple dots). Only what changed is re-embedded.",
          tip: "Store each chunk's source URL and last-updated time, so you can find and replace stale chunks easily." }],
    ], "Intermediate");
  }

  // ---------------------------------------------------------------- Hybrid RAG
  {
    const both = {
      nodes: { u: n(0, 3, "user", "Customer", "\"error E-4012?\""), a: n(2.8, 3, "service", "Assistant"),
        v: n(5.6, 1.2, "vector", "Vector index", "meaning"), k: n(5.6, 4.8, "search", "Keyword index", "exact words"), m: n(8.6, 3, "llm", "LLM") },
      edges: [e("u", "a"), e("a", "v"), e("a", "k"), e("v", "m"), e("k", "m"), e("m", "a", "async")],
      flows: [f(["u", "a", "v"], "req", 1), f(["u", "a", "k"], "req", 1), f(["v", "m"], "event", 1), f(["k", "m"], "event", 1), f(["m", "a", "u"], "token", 3)],
    };
    const ranked = W(both, { nodes: { m: { at: [11.2, 3] }, r: n(8.4, 3, "model", "Reranker", "top 50 → 5") },
      edges: [e("u", "a"), e("a", "v"), e("a", "k"), e("v", "r"), e("k", "r"), e("r", "m")],
      flows: [f(["u", "a", "v", "r"], "req", 1), f(["u", "a", "k", "r"], "req", 1), f(["r", "m"], "event", 1.2, { back: true })] });
    BP.L("hybrid-rag", "RAG that retrieves by meaning and by exact words.", [
      ["problem", "Plain RAG misses exact words", "Codes, names and part numbers have little \"meaning\". Vector search fetches the wrong page and the model answers from it.",
        W(both, { nodes: { k: null, v: { tag: { text: "fetches E-4021", tone: "bad" } }, m: { tag: { text: "wrong answer", tone: "bad" } } },
          edges: [e("u", "a"), e("a", "v"), e("v", "m"), e("m", "a", "async")], flows: [f(["u", "a", "v"], "req", 1), f(["v", "m"], "event", 1), f(["m", "a", "u"], "token", 3)] }), [["Answer", "wrong", "bad"]],
        { see: "Only the vector index is in use. It thinks E-4021 looks \"close enough\" to E-4012, so the model gets the wrong page and gives a wrong answer.",
          tip: "To an embedding model, E-4012 and E-4021 look almost the same. To your customer, they're different errors." }],
      ["fix", "Retrieve two ways", "Run keyword search (BM25) next to vector search, and give the model passages from both.", both, [["Right page found", "yes", "good"]],
        { see: "The assistant now queries a keyword index too (bottom). It matches the exact string E-4012, so the right page reaches the model alongside the vector results.",
          tip: "BM25 is the classic keyword ranking used by Elasticsearch and OpenSearch. Many vector databases now include it." }],
      ["concept", "Merge the lists", "Reciprocal rank fusion rewards passages that rank near the top of either list.",
        W(both, { nodes: { m: { at: [11.2, 3] }, fu: n(8.4, 3, "service", "RRF merge", "one list", { tag: { text: "E-4012 → #1", tone: "good" } }),
          v: { tag: { text: "E-4012 at #3", tone: "plain" } }, k: { tag: { text: "E-4012 at #1", tone: "good" } } },
          edges: [e("u", "a"), e("a", "v"), e("a", "k"), e("v", "fu"), e("k", "fu"), e("fu", "m")],
          flows: [f(["u", "a", "v", "fu"], "req", 1), f(["u", "a", "k", "fu"], "req", 1), f(["fu", "m"], "event", 1)],
          panel: p("Fusion", "list", "score = Σ 1 / (60 + rank)", "~ E-4012: 1/61 + 1/63 = 0.032", "# only in one list: ≤ 0.016") }),
        { see: "A merge step now sits between the two indexes and the model. The E-4012 page is #1 in keyword search and #3 in vector search, so its fused score (0.032) beats any page found by only one list.",
          tip: "Fusion uses ranks, not raw scores, so you don't have to make BM25 scores and vector scores comparable." }],
      ["concept", "Rerank before the model", "A reranker reads the question and each passage together, and keeps the best five for the prompt.", ranked, [["Top-5 accuracy", "+15%", "good"]],
        { see: "A reranker now sits between the indexes and the model. It takes about 50 candidates and passes only the best 5 on (blue dots), so the prompt stays short and relevant.",
          tip: "Rerankers (cross-encoders) are slower per passage but much more accurate. That's why they only see the top 50, not the whole index." }],
      ["concept", "Answer with sources", "The model answers only from those passages, and cites them.",
        W(ranked, { nodes: { m: { tag: { text: "\"card expired [1]\"", tone: "good" } }, src: n(11.2, 5.4, "doc", "help/errors", "#E-4012 · [1]") },
          edges: [...ranked.edges, e("m", "src", { style: "async", label: "cites" })], flows: [...ranked.flows, f(["m", "src"], "event", 0.5)],
          panel: p("Answer", "message", "E-4012 means the card expired [1].", "[1] help/errors#E-4012") }), [["Correct answers", "92%", "good"]],
        { see: "The model's answer, 'card expired [1]', now links down to its source page, help/errors#E-4012. Every claim points to a passage the customer can open.",
          tip: "Tell the model to say \"I don't know\" when the passages don't cover the question." }],
      ["tradeoff", "Two indexes to run", "Hybrid search means two indexes to build and keep in sync, plus a reranking step that adds latency.",
        W(ranked, { nodes: { v: { tag: { text: "index 1 to sync", tone: "warn" } }, k: { tag: { text: "index 2 to sync", tone: "warn" } }, r: { state: "hot", tag: { text: "+50–150 ms", tone: "warn" } } } }), [["Latency", "+100 ms", "warn"]],
        { see: "Each costly part is now flagged: two indexes that must both be kept fresh, and a reranker running hot that adds 50–150 ms to every question.",
          tip: "If your users rarely search for codes or names, plain vector search plus a reranker may be enough." }],
    ], "Intermediate");
  }

  // ---------------------------------------------------------------- Graph RAG
  {
    const base = {
      nodes: { d: n(0, 3, "doc", "Reports"), x: n(3.5, 3, "llm", "Extractor", "finds entities"), g: n(7, 3, "db", "Knowledge graph", "", { tint: "violet" }) },
      edges: [e("d", "x"), e("x", "g")], flows: [f(["d", "x", "g"], "write", 1)],
    };
    const walk = W(base, { nodes: { u: n(3.5, 5.6, "user", "Question"), m: n(10.5, 3, "llm", "LLM") }, edges: [...base.edges, e("u", "g"), e("g", "m")], flows: [f(["u", "g", "m"], "req", 1, { back: true })] });
    BP.L("graph-rag", "Answer questions that need connected facts.", [
      ["problem", "Facts spread across documents", "\"Which suppliers of our top product had delays?\" No single chunk holds the answer.",
        W(base, { nodes: { x: null, g: null, v: n(4, 3, "vector", "Vector DB", "", { tag: { text: "3 unrelated chunks", tone: "warn" } }) }, edges: [e("d", "v")], flows: [f(["d", "v"], "write", 1)] }),
        { see: "Reports go into an ordinary vector database. A search returns three chunks that each hold one piece of the answer, but nothing links them.",
          tip: "These are called multi-hop questions: you need to follow a chain of facts, not find one passage." }],
      ["concept", "Build a graph", "An LLM reads each document and pulls out entities and their links: product → supplier → shipment.", base,
        { see: "Reports flow through an extractor model into a knowledge graph (purple dots). Each fact becomes a node or a link, so connections are stored explicitly.",
          tip: "Give the extractor a fixed list of entity and link types. Without one, you get \"Acme\", \"Acme Ltd\" and \"ACME\" as three different suppliers." }],
      ["concept", "Walk the links", "Start at the product, follow links to its suppliers and their shipments, then answer from what you find.",
        W(walk, { panel: p("Path", "network", "Widget → made by → Acme", "Acme → shipment #88", "~ #88 → delayed 9 days") }),
        { see: "A question enters the graph from below, the matching path is found, and the facts go to the model (orange dots). The panel traces the three hops.",
          tip: "Graph databases like Neo4j can run these walks with a query language such as Cypher." }],
      ["concept", "Start with vectors, then walk", "Use vector search to find the right starting entities, then follow the graph from there.",
        W(walk, { nodes: { v: n(7, 0.6, "vector", "Vector index", "entity names") }, edges: [...base.edges, e("u", "v"), e("v", "g"), e("g", "m")], flows: [f(["u", "v", "g", "m"], "req", 1)] }),
        { see: "A vector index above the graph now matches the question to entity names first. The walk then starts from those entities instead of guessing.",
          tip: "This mix is the most common real setup: vectors for \"where to start\", the graph for \"what's connected\"." }],
      ["concept", "Summaries for big questions", "Group closely linked entities into communities and summarise each. \"What are the main risks?\" is answered from the summaries.",
        W(base, { nodes: { s: n(10.5, 3, "doc", "Community summaries", "", { count: 3 }) }, edges: [...base.edges, e("g", "s")], flows: [...base.flows, f(["g", "s"], "write", 0.6)] }),
        { see: "The graph now feeds a stack of community summaries (purple dots), one per cluster of related entities. Broad questions read these summaries instead of single facts.",
          tip: "Microsoft's GraphRAG popularised this approach for questions about a whole collection of documents." }],
      ["tradeoff", "Worth it for connected questions", "Building the graph costs many LLM calls. Use it when relationships matter.",
        W(base, { panel: p("Cost", "dollar", "! extraction over every doc", "! re-run when docs change", "~ big wins on multi-hop") }),
        { see: "Back to the build step, with its costs in the panel. Every document goes through the extractor, and changes mean extracting again.",
          tip: "Try hybrid RAG first. Move to a graph only when testing shows multi-hop questions are where you fail." }],
    ], "Advanced");
  }

  // ---------------------------------------------------------------- What makes an agent
  {
    const base = {
      nodes: { u: n(0, 3, "user", "You", "\"book a meeting\""), ag: n(3.5, 3, "agent", "Agent"), m: n(3.5, 0.6, "llm", "LLM", "decides"),
        t1: n(7.5, 1.6, "tool", "Calendar"), t2: n(7.5, 4.4, "mail", "Email") },
      edges: [e("u", "ag"), e("ag", "m"), e("ag", "t1"), e("ag", "t2")],
      flows: [f(["ag", "m"], "req", 1, { back: true }), f(["ag", "t1"], "event", 0.8, { back: true })],
    };
    BP.L("ai-agents", "A model that plans, uses tools and checks its own work.", [
      ["context", "From chatbot to agent", "A chatbot answers. An agent acts: you give it a goal, and it takes steps in the world until the goal is met.", {
        nodes: { u: n(0, 3, "user", "You"), c: n(3.5, 1.4, "llm", "Chatbot", "replies with text"), ag: n(3.5, 4.6, "agent", "Agent", "takes actions"), t: n(7.5, 4.6, "tool", "Calendar") },
        edges: [e("u", "c"), e("u", "ag"), e("ag", "t")], flows: [f(["u", "c"], "req", 0.6, { back: true }), f(["u", "ag"], "req", 0.4), f(["ag", "t"], "event", 0.6, { back: true })] },
        { see: "Top: you ask the chatbot and get text back. Bottom: you give the agent a goal and it reaches out to a calendar tool (blue dots) to actually do the work.",
          tip: "\"Tell me how to book a meeting\" is a chatbot task. \"Book the meeting\" is an agent task." }],
      ["concept", "A loop, not one call", "The model decides a step, a tool runs it, and the result goes back to the model. Repeat until done.",
        W(base, { panel: p("Agent loop", "refresh", "think → act → observe", "~ repeat until done") }),
        { see: "The agent asks the model what to do (orange dots), runs that step on the calendar (blue dots), and feeds the result back. Each pass round the loop is one step.",
          tip: "The model also decides when to stop. That's what makes it an agent rather than a fixed script." }],
      ["concept", "The parts of an agent", "A model to decide, instructions that set the goal, tools to act, memory to keep track, and a loop that runs it all.",
        W(base, { nodes: { ins: n(0, 0.6, "note", "Instructions", "goal + rules"), mem: n(0, 5.6, "cache", "Memory", "", { state: "idle" }),
          m: { tag: { text: "the model", tone: "plain" } }, ag: { tag: { text: "the loop", tone: "plain" } }, t1: { tag: { text: "tool", tone: "good" } }, t2: { tag: { text: "tool", tone: "good" } } },
          edges: [...base.edges, e("ins", "ag"), e("ag", "mem", "off")] }),
        { see: "All five parts are on the board: instructions top left, the LLM that decides, the agent loop in the middle, two tools on the right, and a memory store below (still idle).",
          tip: "In an interview, sketch these five boxes first. Almost every agent design question starts from them." }],
      ["concept", "Tools", "Tools are functions the model can ask to call: search, calendar, email, run code.",
        W(base, { nodes: { t1: { sub: "find_slot(day)", tag: { text: "→ Tue 10:00", tone: "good" } }, t2: { sub: "send_invite(to, time)" } },
          flows: [f(["ag", "m"], "req", 1, { back: true }), f(["ag", "t1"], "event", 0.8, { back: true }), f(["ag", "t2"], "event", 0.5)] }),
        { see: "Each tool now shows its function: find_slot(day) on the calendar, which returns Tue 10:00, and send_invite(to, time) on email. The model only requests them; the agent's code makes the calls.",
          tip: "An agent is only as capable as its tools. A great model with no tools is still just a chatbot." }],
      ["concept", "Memory", "Keep notes between steps and sessions so the agent doesn't start from zero every time.",
        W(base, { nodes: { mem: n(0, 5.6, "cache", "Memory") }, edges: [...base.edges, e("ag", "mem")], flows: [...base.flows, f(["ag", "mem"], "event", 0.6, { back: true })] }),
        { see: "A memory store now sits below you. The agent reads and writes it (blue dots), so it remembers that you prefer mornings without being told again.",
          tip: "Short-term memory is the conversation itself. Long-term memory is anything saved outside it, like a database." }],
      ["concept", "Levels of autonomy", "Systems range from \"the model suggests, a human acts\" to \"the agent acts alone\". More autonomy means more care.",
        W(base, { panel: p("Autonomy", "gauge", "1 suggests, you act", "2 acts after approval", "3 acts, you can undo", "! 4 acts alone, end to end") }),
        { see: "The panel ranks four levels of autonomy. The same agent in the scene could run at any level; what changes is when a person steps in.",
          tip: "Like self-driving cars, most useful agents today sit at level 2 or 3, not fully hands-off." }],
      ["problem", "Going in circles", "Agents can loop or drift off course. Without limits, they burn time and money.",
        W(base, { nodes: { ag: { state: "hot", tag: { text: "step 37…", tone: "bad" } } }, flows: [f(["ag", "m"], "req", 3, { back: true }), f(["ag", "t1"], "event", 3, { back: true })] }), [["Steps", "37", "bad"]],
        { see: "The agent is overheating at step 37, and the dots race faster and faster between it, the model and the calendar. It keeps trying the same thing.",
          tip: "A common cause is a tool that returns an unhelpful error, so the model keeps retrying the same call." }],
      ["fix", "Limits and approvals", "Cap steps, time and cost. Let the agent read freely, but require approval to send, pay or delete.",
        W(base, { nodes: { t2: { tag: { text: "needs approval", icon: "lock", tone: "warn" } } }, flows: [f(["ag", "t2"], "event", 0.6), f(["ag", "u"], "event", 0.6)] }), [["Max steps", "10", "good"]],
        { see: "Email is now locked behind your approval, and the agent sends you a request (blue dots) before acting. A step cap stops runaway loops.",
          tip: "Reading is usually safe to automate. Anything that can't be undone should need a human yes." }],
    ], "Intermediate");
  }

  // ---------------------------------------------------------------- Multi-agent collaboration
  {
    const base = {
      nodes: { u: n(0, 3, "user", "Request"), pl: n(3.2, 3, "agent", "Planner"), r: n(6.6, 0.8, "agent", "Researcher"), w: n(6.6, 3, "agent", "Writer"), c: n(6.6, 5.2, "agent", "Reviewer") },
      edges: [e("u", "pl"), e("pl", "r"), e("pl", "w"), e("pl", "c")],
      flows: [f(["u", "pl"], "req", 0.6), f(["pl", "r"], "event", 0.6, { back: true }), f(["pl", "w"], "event", 0.6, { back: true }), f(["pl", "c"], "event", 0.6, { back: true })],
    };
    BP.L("agentic-systems", "Several focused agents working together.", [
      ["problem", "One agent, too many hats", "One prompt that must research, write, check facts and format, with 30 tools, starts mixing jobs up.", {
        nodes: { u: n(0, 3, "user", "Request"), ag: n(3.5, 3, "agent", "Do-it-all agent", "", { state: "warn", tag: { text: "30 tools", tone: "warn" } }), o: n(7, 3, "doc", "Report", "", { tag: { text: "misses facts", tone: "bad" } }) },
        edges: [e("u", "ag"), e("ag", "o")], flows: [f(["u", "ag", "o"], "req", 0.6)] },
        { see: "A single agent carries every job and every tool, and its output report misses facts. Its prompt is long and its attention is spread thin.",
          tip: "The warning signs: a system prompt over several pages, many tools, and the agent forgetting rules from the top." }],
      ["concept", "Split the work", "A planner breaks the job down and hands pieces to specialist agents.", base,
        { see: "A planner in the middle sends tasks to a researcher, a writer and a reviewer (blue dots) and collects their results. Each specialist sees only its part.",
          tip: "This planner-and-workers shape is often called a supervisor or orchestrator pattern." }],
      ["concept", "Give each a role", "Each agent gets its own instructions, its own small set of tools and a clear definition of done.",
        W(base, { nodes: { r: { sub: "tools: search, read", tag: { text: "2 tools", tone: "good" } }, w: { sub: "drafts the report", tag: { text: "no tools", tone: "plain" } }, c: { sub: "checks facts", tag: { text: "1 tool", tone: "good" } } } }),
        { see: "Each agent now shows its role and tool count: the researcher can search and read, the writer has no tools at all, and the reviewer checks facts. No one carries all 30 tools any more.",
          tip: "Roles can share one model. A \"specialist\" is often just a different prompt and tool list, not a different model." }],
      ["concept", "Hand-offs in a pipeline", "Agents pass work along a line. Each gets only what it needs, which keeps prompts short and focused.",
        W(base, { edges: [e("u", "pl"), e("pl", "r"), e("r", "w"), e("w", "c"), e("pl", "c", "off")], flows: [f(["pl", "r", "w", "c"], "event", 0.8)] }),
        { see: "Now the work flows in a chain: planner to researcher to writer to reviewer (blue dots). The direct link from planner to reviewer is off.",
          tip: "Pass structured notes between agents, not whole transcripts. Long hand-offs lose detail, like a game of telephone." }],
      ["concept", "Run in parallel", "Independent pieces can run at the same time. Three researchers each take one sub-question, then the results merge.",
        W(base, { nodes: { r: { count: 3, label: "Researchers" } }, flows: [f(["u", "pl"], "req", 0.6), f(["pl", "r"], "event", 1.2, { back: true }), f(["pl", "w"], "event", 0.4, { back: true })] }), [["Time", "12 → 4 min", "good"]],
        { see: "The researcher is now a stack of three working at once, so dots move faster on that link. Breadth-first tasks like research finish much sooner.",
          tip: "Deep-research products use exactly this: a lead agent spawns several search agents in parallel." }],
      ["concept", "Ways to coordinate", "A supervisor gives orders, a pipeline passes work along, or peers share a board and pick up tasks.",
        W(base, { nodes: { b: n(3.2, 5.6, "note", "Shared board") }, edges: [...base.edges, e("pl", "b", "async")], flows: [...base.flows, f(["pl", "b"], "write", 0.4)],
          panel: p("Shapes", "network", "supervisor: one boss", "pipeline: fixed order", "board: shared notes", "# see Agent Communication") }),
        { see: "A shared board appears under the planner, where results are posted for everyone (purple dots). The panel names the three common coordination shapes.",
          tip: "The more freedom agents have to talk to each other, the harder the system is to debug. Start with a supervisor." }],
      ["tradeoff", "More agents, more cost", "Every agent re-reads context and every hand-off adds tokens and another chance to go wrong.",
        W(base, { viz: [{ type: "bars", box: [8.9, 0.8, 13, 6.4], title: "Tokens per task", unit: "×", items: [{ label: "chat", v: 1, tone: "green" }, { label: "1 agent", v: 4, tone: "amber" }, { label: "team", v: 15, tone: "rose", hi: true }] }] }), [["Tokens", "~15×", "warn"]],
        { see: "Beside the team, the bars show the token bill: a single chat is 1×, one agent about 4×, and this multi-agent team about 15×. Each specialist reads its own instructions and inputs.",
          tip: "Anthropic reported its multi-agent research system used about 15 times the tokens of a normal chat. It only pays off for valuable tasks." }],
      ["insight", "Start with one agent", "Add more only when one agent clearly can't cope, and measure that it actually helps.", base,
        { see: "The full team again. It's powerful, but every box is another prompt to maintain and another place for errors to start.",
          tip: "A good first split is often just two agents: one that does the work and one that reviews it." }],
    ], "Advanced");
  }

  // ---------------------------------------------------------------- LLM gateway
  {
    const base = {
      nodes: { a1: n(0, 1, "service", "Support bot"), a2: n(0, 3.2, "service", "Search"), a3: n(0, 5.4, "service", "Docs tool"),
        g: n(3.6, 3.2, "gateway", "LLM gateway"), p1: n(7.4, 1.6, "llm", "Provider A"), p2: n(7.4, 4.8, "llm", "Provider B") },
      edges: [e("a1", "g"), e("a2", "g"), e("a3", "g"), e("g", "p1"), e("g", "p2", "off")],
      flows: [f(["a1", "g", "p1"], "req", 0.7, { back: true }), f(["a2", "g", "p1"], "req", 0.7, { back: true }), f(["a3", "g", "p1"], "req", 0.7, { back: true })],
    };
    BP.L("llm-gateway", "One front door for every model call.", [
      ["problem", "Every team calls models directly", "API keys everywhere, no limits, and no idea what anything costs.",
        W(base, { nodes: { g: null }, edges: [e("a1", "p1"), e("a2", "p1"), e("a3", "p2")], flows: [f(["a1", "p1"], "req", 0.7, { back: true }), f(["a2", "p1"], "req", 0.7, { back: true }), f(["a3", "p2"], "req", 0.7, { back: true })] }), [["Spend tracked", "no", "bad"]],
        { see: "Three apps each connect straight to a provider (orange dots). Each holds its own key, and nobody has one view of usage or cost.",
          tip: "A leaked key in one app's config can run up a big bill before anyone notices." }],
      ["fix", "One front door", "All calls go through a gateway that holds the keys and applies the rules.", base, [["Spend tracked", "yes", "good"]],
        { see: "Every app now talks only to the gateway in the middle, and the gateway talks to the providers. Keys live in one place.",
          tip: "LiteLLM, Portkey, Kong and Cloudflare AI Gateway are common choices. Many teams also build a thin one in-house." }],
      ["concept", "Fallbacks", "Provider A is down? The gateway retries on Provider B, and the apps don't notice.",
        W(base, { nodes: { p1: { state: "down" } }, edges: [e("a1", "g"), e("a2", "g"), e("a3", "g"), e("g", "p1", "cut"), e("g", "p2")], flows: [f(["a1", "g", "p2"], "req", 0.7, { back: true }), f(["a2", "g", "p2"], "req", 0.7, { back: true })] }), [["Errors", "0", "good"]],
        { see: "Provider A is cracked and its link is cut. Traffic now flows to Provider B instead (orange dots), with no change in the apps.",
          tip: "Test your fallback prompts on Provider B too. The same prompt can behave differently on another model." }],
      ["concept", "Route by task", "Send easy requests to a small, cheap model and hard ones to a large one, based on rules or a quick classifier.",
        W(base, { nodes: { p1: { label: "Small model", tag: { text: "80% of calls", tone: "good" } }, p2: { label: "Large model" } }, edges: [e("a1", "g"), e("a2", "g"), e("a3", "g"), e("g", "p1"), e("g", "p2")],
          flows: [f(["a1", "g", "p1"], "req", 1, { back: true }), f(["a2", "g", "p1"], "req", 0.7, { back: true }), f(["a3", "g", "p2"], "req", 0.4, { back: true })] }), [["Cost", "−50%", "good"]],
        { see: "Both providers are now active as a small and a large model. Most traffic goes to the small one, and only the docs tool's hard requests go to the large one.",
          tip: "Start by routing per app (\"search always uses small\"). Routing per request needs evals to prove it doesn't hurt quality." }],
      ["concept", "Cache and budgets", "Repeat questions are answered from a cache. Each team gets a spending limit.",
        W(base, { nodes: { c: n(3.6, 5.8, "cache", "Response cache") }, edges: [...base.edges, e("g", "c")], flows: [f(["a1", "g", "c"], "req", 1.2, { back: true }), f(["a2", "g", "p1"], "req", 0.7, { back: true })], panel: p("Controls", "gauge", "support bot: ₹40,000 / day", "~ 25% answered from cache") }), [["Calls saved", "25%", "good"]],
        { see: "A response cache sits under the gateway. The support bot's repeat questions are answered from it (orange dots) without calling a provider at all.",
          tip: "Semantic caching matches questions by meaning, so \"refund time?\" and \"how long do refunds take?\" share one answer." }],
      ["concept", "See and guard everything", "Because every call passes through it, the gateway can log usage, redact personal data and block unsafe prompts.",
        W(base, { nodes: { lg: n(3.6, 0.6, "monitor", "Logs and usage") }, edges: [...base.edges, e("g", "lg", "async")], flows: [...base.flows, f(["g", "lg"], "event", 0.6)],
          panel: p("Per call", "shield", "team, model, tokens, ₹", "~ phone numbers masked", "! blocked: 12 today") }),
        { see: "A logging node sits above the gateway and receives an event for every call (blue dots). The panel shows what's recorded and what's filtered.",
          tip: "Gateway logs are the easiest place to start building an eval set from real traffic." }],
    ], "Intermediate");
  }

  // ---------------------------------------------------------------- GPU serving
  {
    const base = {
      nodes: { u: n(0, 3, "users", "Requests"), q: n(3.2, 3, "queue", "Queue"), g: n(6.6, 3, "gpu", "GPUs", "", { count: 2, util: 0.7 }) },
      edges: [e("u", "q"), e("q", "g")], flows: [f(["u", "q", "g"], "req", 2, { back: true })],
    };
    BP.L("gpu-serving", "Running your own models without wasting money.", [
      ["context", "GPUs are the big cost", "A single high-end GPU costs a few dollars an hour. Keep them busy.", base, [["Per GPU", "$2–4 / h", "warn"]],
        { see: "Requests wait in a queue, then two GPUs process them (orange dots). The bar shows they're 70% busy. Idle time is money spent for nothing.",
          tip: "Before hosting your own, compare with an API. Below a few million tokens a day, the API is usually cheaper." }],
      ["concept", "Will it fit?", "The model's weights must fit in GPU memory, with room left over for the KV cache.",
        W(base, { nodes: { g: { tag: { text: "2 × 80 GB", tone: "plain" } } }, viz: [{ type: "bars", box: [9, 0.8, 13, 6.4], title: "70B model at 16-bit", unit: " GB", max: 170,
          items: [{ label: "weights", v: 140, tone: "rose", hi: true }, { label: "1 GPU", v: 80, tone: "amber" }, { label: "2 GPUs", v: 160, tone: "green" }] }] }),
        { see: "The bars do the sizing sum: 70 billion parameters × 2 bytes = 140 GB of weights. One GPU holds only 80 GB, but two give 160 GB, so the model is split across the pair.",
          tip: "Leave 20–30% of memory for the KV cache. A model that \"just fits\" can serve only a handful of users." }],
      ["concept", "Quantization", "Store weights in fewer bits. Much smaller and faster, with a small loss in quality.",
        W(base, { nodes: { g: { count: 1, util: 0.6, tag: { text: "fits on 1", tone: "good" } } }, viz: [{ type: "bars", box: [9, 0.8, 13, 6.4], title: "Same 70B model", unit: " GB", max: 170, ref: { v: 80, label: "one GPU: 80 GB" },
          items: [{ label: "16-bit", v: 140, tone: "rose" }, { label: "8-bit", v: 70, tone: "amber" }, { label: "4-bit", v: 35, tone: "green", hi: true }] }] }), [["GPUs needed", "1", "good"]],
        { see: "The bars shrink with precision: 140 GB at 16-bit, 70 GB at 8-bit and 35 GB at 4-bit. Both 8-bit and 4-bit fall under the 80 GB line, so the GPU stack drops from two to one.",
          tip: "8-bit usually loses almost nothing. Test 4-bit on your own eval set, because some tasks suffer more than others." }],
      ["concept", "Scale on the queue", "Add GPUs when the queue grows, and remove them when it's empty.",
        W(base, { nodes: { q: { tag: { text: "growing", tone: "warn" } }, g: { count: 3 } } }), [["GPUs", "2 → 4"]],
        { see: "The queue is tagged as growing, so the GPU stack grows too. Scaling on queue length reacts to real demand better than CPU-style metrics.",
          tip: "GPU utilisation is a poor scaling signal for LLMs. Queue length or waiting time works better." }],
      ["problem", "Cold starts are slow", "A new GPU must load 140 GB of weights before serving anything. That can take minutes.",
        W(base, { nodes: { n2: n(6.6, 5.6, "gpu", "New GPU", "", { state: "idle", tag: { text: "loading 4 min", tone: "warn" } }) }, edges: [...base.edges, e("q", "n2", "off")] }), [["Cold start", "2–5 min", "bad"]],
        { see: "A new GPU has been added below but sits idle, still loading weights. Its link to the queue is off until it's ready.",
          tip: "Keep a small pool of warm GPUs, scale before peaks you can predict, and cache weights on fast local disk." }],
      ["concept", "Small model first", "Send easy requests to a small, cheap model and only hard ones to the big one.",
        W(base, { nodes: { s: n(6.6, 0.6, "gpu", "Small model", "", { util: 0.5 }), g: { label: "Large model" } }, edges: [...base.edges, e("q", "s")], flows: [f(["u", "q", "s"], "req", 2, { back: true }), f(["u", "q", "g"], "req", 0.6, { back: true })] }), [["Cost", "−60%", "good"]],
        { see: "A small model now sits above the large one. Most dots go to the small model; only a few hard requests reach the large one.",
          tip: "You can also train the small model on the large one's answers (distillation) so it handles more cases." }],
    ], "Advanced");
  }

  // ---------------------------------------------------------------- Evals
  {
    const base = {
      nodes: { ds: n(0, 3, "data", "Test set", "200 questions"), app: n(3.5, 3, "service", "Your AI app"), sc: n(7, 3, "model", "Scorer"), r: n(10.5, 3, "monitor", "Results") },
      edges: [e("ds", "app"), e("app", "sc"), e("sc", "r")], flows: [f(["ds", "app", "sc", "r"], "event", 1)],
    };
    BP.L("ai-evals", "Measure quality before and after every change.", [
      ["problem", "It looked fine in the demo", "A prompt tweak fixed one answer and quietly broke ten others.",
        W(base, { nodes: { ds: null, sc: null, r: null, u: n(0, 3, "user", "Users", "", { tag: { text: "worse answers", tone: "bad" } }) }, edges: [e("u", "app")], flows: [f(["u", "app"], "req", 1, { back: true })] }),
        { see: "Only users and the app remain, and the users are getting worse answers. Nobody measured, so the first people to notice are customers.",
          tip: "Checking five examples by eye before shipping is sometimes called \"vibe testing\". It misses most regressions." }],
      ["fix", "Keep a test set", "Collect real questions with known good answers. Run them all on every change.", base, [["Pass rate", "86%"]],
        { see: "A test set of 200 questions runs through your app, each answer is scored, and the results are summed up (blue dots).",
          tip: "Start with 30–50 cases. A small set you actually run beats a big one you never finish building." }],
      ["concept", "Ways to score", "Use exact checks where possible, an LLM judge for open answers, and humans for spot checks.",
        W(base, { nodes: { ds: { at: [0, 0.9] }, app: { at: [3.5, 0.9] }, sc: { at: [7, 0.9], tag: { text: "3 ways", tone: "plain" } }, r: { at: [10.5, 0.9] } },
          viz: [{ type: "table", box: [0.8, 2.7, 12.2, 6.4], title: "Ways to score", cols: ["Good for", "Cost"],
            rows: [{ label: "exact / regex", cells: ["JSON, numbers", { t: "free", tone: "good" }] }, { label: "LLM judge", cells: ["tone, summaries", { t: "cents each", tone: "warn" }] }, { label: "human review", cells: ["spot checks", { t: "minutes each", tone: "bad" }] }] }] }),
        { see: "The pipeline moves up and a table of scoring methods appears below. Exact checks are free, an LLM judge costs cents per answer, and a human takes minutes. Use the cheapest one that's reliable for each question.",
          tip: "JSON fields, numbers and categories can be checked by code. Save the judge for tone, helpfulness and summaries." }],
      ["problem", "Judges make mistakes too", "An LLM judge may prefer longer answers or its own style. Check it against human grades first.",
        W(base, { nodes: { sc: { label: "LLM judge", state: "warn", tag: { text: "likes long answers", tone: "warn" } }, h: n(7, 5.4, "user", "Human grades", "50 cases") }, edges: [...base.edges, e("h", "sc", "async")] }), [["Agrees with humans", "72% → 90%", "good"]],
        { see: "The scorer is now an LLM judge with a known bias. Human grades below it are used to check and tune its rubric until the two agree.",
          tip: "Ask the judge for a short reason before its score, and give it a clear rubric with examples of each grade." }],
      ["concept", "Block bad changes", "Run evals in CI. If the score drops, the change doesn't ship.",
        W(base, { nodes: { r: { tag: { text: "86% → 79%", tone: "bad" } } } }), [["Change", "blocked", "good"]],
        { see: "The results node shows a drop from 86% to 79%. Just like a failing unit test, that blocks the change from going live.",
          tip: "Run the eval when you switch model versions too. A \"better\" model can still be worse for your use." }],
      ["concept", "Watch real traffic", "Track thumbs-up rate and sample real conversations to grow the test set.",
        W(base, { nodes: { ds: { label: "Live traffic", kind: "users", sub: "sampled" } } }),
        { see: "The test set has been replaced by a sample of live traffic. Scoring real conversations catches problems your test set didn't think of.",
          tip: "Every bad conversation you find should become a new test case, so it can't quietly come back." }],
    ], "Intermediate");
  }
})();
