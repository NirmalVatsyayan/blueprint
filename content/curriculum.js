/* Course map. A lesson listed here but not yet written shows as "coming soon". */
window.BP = window.BP || {};
BP.MODULES = [
  { id: "web", title: "How the Web Works", icon: "globe", tint: "cyan",
    blurb: "What actually happens between pressing Enter and seeing a page — and the two numbers every design is judged by.",
    lessons: [["request-lifecycle", "The Journey of a Request"], ["networking-basics", "IP, TCP and UDP"], ["dns", "DNS in Depth"], ["http-versions", "HTTP/1.1, 2 and 3"], ["tls", "TLS and HTTPS"], ["apis", "Designing APIs"], ["latency-throughput", "Latency vs Throughput"], ["napkin-math", "Back-of-the-Envelope Math"]] },
  { id: "scale", title: "Growing a Service", icon: "trend", tint: "blue",
    blurb: "From one box to many: spreading load, remembering answers and protecting the system from its own users.",
    lessons: [["vertical-horizontal", "Scale Up or Scale Out"], ["stateless", "Stateless Servers"], ["load-balancing", "Load Balancers"], ["caching", "Caching"], ["cdn", "CDNs and the Edge"], ["rate-limiting", "Rate Limiting"], ["proxies", "Proxies and Reverse Proxies"], ["autoscaling", "Autoscaling"]] },
  { id: "data", title: "Data at Scale", icon: "database", tint: "teal",
    blurb: "Choosing a database, finding rows fast, copying and splitting data, and keeping it correct.",
    lessons: [["sql-nosql", "SQL vs NoSQL"], ["data-modeling", "Data Modeling"], ["storage-engines", "Choosing a Datastore"], ["indexes", "Indexes"], ["replication", "Replication"], ["sharding", "Sharding"], ["consistent-hashing", "Consistent Hashing"], ["transactions", "Transactions"], ["cap", "Consistency and CAP"], ["unique-ids", "Unique IDs"], ["files", "Files and Object Storage"], ["search-engines", "Search Engines"]] },
  { id: "async", title: "Async and Events", icon: "inbox", tint: "orange",
    blurb: "Doing work later, telling many services at once, and pushing updates the moment they happen.",
    lessons: [["queues", "Message Queues"], ["pubsub", "Publish / Subscribe"], ["batch-stream", "Batch vs Stream"], ["realtime", "Real-time Updates"], ["delivery-semantics", "Delivery Guarantees"], ["stream-processing", "Stream Processing"]] },
  { id: "resilience", title: "When Things Fail", icon: "shield", tint: "rose",
    blurb: "Everything breaks eventually. Timeouts, spare capacity, agreement between machines and seeing what is going on.",
    lessons: [["timeouts-retries", "Timeouts and Retries"], ["circuit-breakers", "Circuit Breakers"], ["redundancy", "Redundancy and Failover"], ["consensus", "Consensus"], ["observability", "Observability"], ["slos", "SLIs, SLOs and Error Budgets"], ["disaster-recovery", "Disaster Recovery"], ["chaos-engineering", "Chaos Engineering"]] },
  { id: "services", title: "Many Services", icon: "network", tint: "violet",
    blurb: "When one codebase becomes many: finding each other and keeping work consistent across services.",
    lessons: [["microservices", "Monolith or Microservices"], ["service-communication", "REST, gRPC and Messaging"], ["service-discovery", "Service Discovery"], ["containers", "Containers and Kubernetes"], ["two-phase-commit", "Two-Phase Commit"], ["sagas", "Sagas"]] },
  { id: "security", title: "Security", icon: "lock", tint: "green",
    blurb: "Who are you, what may you do, and who else can read it.",
    lessons: [["authentication", "Authentication"], ["oauth-sso", "OAuth, OIDC and SSO"], ["authorization", "Authorization"], ["encryption", "Encryption"], ["web-security", "Web Security (OWASP)"], ["secrets", "Secrets and Zero Trust"]] },
  { id: "delivery", title: "Shipping Safely", icon: "rocket", tint: "amber",
    blurb: "Getting changes from a laptop to production without waking anyone up.",
    lessons: [["testing", "Testing Strategy"], ["cicd", "CI/CD and Rollouts"], ["deployments", "Deployment Strategies"], ["feature-flags", "Feature Flags"], ["infra-as-code", "Infrastructure as Code"], ["incident-response", "Incident Response"]] },
  { id: "search-tech", title: "Search Technology", icon: "search", tint: "violet",
    blurb: "How search engines find and rank results: text analysis, inverted indexes, BM25, PageRank, vectors, hybrid search and learning to rank.",
    lessons: [["search-basics", "How Search Works"], ["text-analysis", "Tokenizers and Analyzers"], ["inverted-index", "Inverted Indexes"], ["ranking-bm25", "Relevance: TF-IDF and BM25"], ["query-understanding", "Query Understanding"], ["faceted-search", "Filters, Facets and Aggregations"], ["pagerank", "Link Analysis and PageRank"], ["distributed-search", "Distributed Search Clusters"], ["ann-indexes", "Vector Indexes: HNSW, IVF, PQ"], ["hybrid-search", "Hybrid Search and Reranking"], ["learning-to-rank", "Learning to Rank"], ["search-eval", "Measuring Search Quality"]] },
  { id: "sdalgos", title: "System Design Algorithms", icon: "filter", tint: "amber",
    blurb: "The clever structures inside real systems: probabilistic counting, eviction, geo search, sync and conflict-free data.",
    lessons: [["bloom-filters", "Bloom Filters"], ["cache-eviction", "LRU and LFU Eviction"], ["geo-index", "Geohash and Quadtrees"], ["merkle-trees", "Merkle Trees"], ["sketches", "HyperLogLog and Count-Min"], ["gossip-clocks", "Gossip and Vector Clocks"], ["crdts", "CRDTs"]] },
  { id: "iv-blocks", title: "Infra Interviews", icon: "server", tint: "slate",
    blurb: "Classic interview questions about the pieces other systems are built from.",
    lessons: [["design-rate-limiter", "Design a Rate Limiter"], ["design-kv-store", "Design a Key-Value Store"], ["design-message-queue", "Design a Message Queue"], ["design-web-crawler", "Design a Web Crawler"], ["design-notifications", "Design a Notification System"], ["design-typeahead", "Design Search Autocomplete"], ["design-job-scheduler", "Design a Job Scheduler"], ["design-metrics", "Design a Metrics System"]] },
  { id: "iv-apps", title: "App Interviews", icon: "video", tint: "cyan",
    blurb: "Design the apps everyone uses — start with the approach, then links, feeds, chat, video, files, docs, calls and chatbots.",
    lessons: [["hld-lld", "How to Approach a Design"], ["design-url-shortener", "Design a URL Shortener"], ["design-news-feed", "Design a News Feed"], ["design-chat", "Design WhatsApp"], ["design-youtube", "Design YouTube"], ["design-dropbox", "Design Dropbox"], ["design-google-docs", "Design Google Docs"], ["design-video-calls", "Design Zoom"], ["design-live-comments", "Design Live Comments"], ["design-leaderboard", "Design a Leaderboard"], ["design-chatgpt", "Design ChatGPT"], ["design-search", "Design Twitter Search"]] },
  { id: "iv-market", title: "Marketplace Interviews", icon: "dollar", tint: "amber",
    blurb: "Ride-hailing, maps, bookings, shops, payments, exchanges and ad billing.",
    lessons: [["design-uber", "Design Uber"], ["design-maps", "Design Google Maps"], ["design-yelp", "Design Yelp"], ["design-ticketmaster", "Design Ticketmaster"], ["design-ecommerce", "Design Amazon Checkout"], ["design-payments", "Design a Payment System"], ["design-stock-exchange", "Design a Stock Exchange"], ["design-ad-clicks", "Design an Ad Click Counter"]] },
  { id: "iv-lld", title: "LLD Interviews", icon: "braces", tint: "green",
    blurb: "Low-level design questions: model the classes, states and rules of a real thing.",
    lessons: [["lld-parking-lot", "Design a Parking Lot"], ["lld-elevator", "Design an Elevator"], ["lld-vending-machine", "Design a Vending Machine"], ["lld-splitwise", "Design Splitwise"], ["lld-chess", "Design Chess"], ["lld-movie-booking", "Design Movie Booking"], ["lld-logger", "Design a Logger"]] },
  { id: "iv-ai", title: "ML & AI Interviews", icon: "sparkles", tint: "violet",
    blurb: "ML and AI design questions: recommendations, ranking, ads, fraud, moderation, assistants and agents.",
    lessons: [["design-recommendations", "Design Recommendations"], ["design-feed-ranking", "Design Feed Ranking"], ["design-ads-ranking", "Design Ad Ranking"], ["design-fraud-detection", "Design Fraud Detection"], ["design-moderation", "Design Content Moderation"], ["design-doc-qa", "Design a Company Q&A Bot"], ["design-coding-agent", "Design a Coding Agent"]] },
  { id: "complexity", title: "Complexity and Trade-offs", icon: "trend", tint: "amber",
    blurb: "Best, average and worst case, amortized cost, memory, and when to spend memory to save time.",
    lessons: [["cx-cases", "Best, Average and Worst Case"], ["cx-amortized", "Amortized Cost"], ["cx-space", "Space Complexity"], ["cx-tradeoff", "Time vs Memory"], ["cx-structures", "Data Structure Costs"], ["cx-sorts", "Sorting Algorithms Compared"], ["cx-graphs", "Graph and Search Costs"], ["cx-practice", "Big-O Meets Real Hardware"]] },
  { id: "dsa", title: "Data Structures", icon: "grid", tint: "blue",
    blurb: "How data is laid out in memory, and what each layout makes fast or slow.",
    lessons: [["big-o", "Big-O in Practice"], ["arrays-strings", "Arrays and Strings"], ["hash-tables", "Hash Tables"], ["lists-stacks-queues", "Lists, Stacks and Queues"], ["monotonic-stack", "Monotonic Stack and Deque"], ["trees", "Trees and Binary Search Trees"], ["balanced-trees", "Balanced Trees and B-Trees"], ["heaps", "Heaps and Priority Queues"], ["tries", "Tries"], ["graphs", "Graphs"], ["union-find", "Union-Find"], ["segment-trees", "Segment and Fenwick Trees"]] },
  { id: "algos", title: "Algorithms", icon: "network", tint: "violet",
    blurb: "The classic techniques: sorting, searching, graph walks, shortest paths, dynamic programming and more.",
    lessons: [["sorting", "Sorting"], ["binary-search", "Binary Search"], ["recursion", "Recursion and Divide and Conquer"], ["bfs-dfs", "BFS and DFS"], ["shortest-paths", "Shortest Paths"], ["topo-union", "Topological Sort and Cycles"], ["mst", "Minimum Spanning Trees"], ["network-flow", "Network Flow and Matching"], ["string-algos", "String Matching"], ["math-algos", "Math for Algorithms"], ["randomized", "Randomized Algorithms"], ["dynamic-programming", "Dynamic Programming"]] },
  { id: "coding", title: "Coding Interview Patterns", icon: "code", tint: "green",
    blurb: "The handful of patterns behind most coding interview questions, and how to spot which one fits.",
    lessons: [["two-pointers", "Two Pointers"], ["sliding-window", "Sliding Window"], ["prefix-sums", "Prefix Sums"], ["intervals", "Intervals and Sweep Line"], ["linked-list-patterns", "Linked List Patterns"], ["tree-patterns", "Tree Patterns"], ["heap-patterns", "Top-K and K-way Merge"], ["graph-patterns", "Graph Patterns"], ["backtracking", "Backtracking"], ["greedy", "Greedy"], ["dp-patterns", "DP Patterns"], ["bit-tricks", "Bit Tricks"]] },
  { id: "patterns", title: "Code Design Patterns", icon: "puzzle", tint: "teal",
    blurb: "Proven shapes for code: SOLID, the classic creational, structural and behavioral patterns, and when not to use them.",
    lessons: [["solid", "SOLID Principles"], ["creational", "Creational Patterns"], ["structural", "Structural Patterns"], ["behavioral", "Behavioral Patterns"], ["behavioral-2", "More Behavioral Patterns"], ["di", "Dependency Injection"], ["anti-patterns", "Anti-patterns"]] },
  { id: "architecture", title: "Architecture Patterns", icon: "layers", tint: "cyan",
    blurb: "How whole systems are shaped: layers, ports and adapters, events, CQRS, service and data patterns, and safe migrations.",
    lessons: [["layered", "Layered and MVC"], ["hexagonal", "Hexagonal and Clean"], ["event-driven", "Event-Driven Architecture"], ["cqrs-es", "CQRS and Event Sourcing"], ["service-patterns", "Gateway, BFF and Sidecar"], ["data-patterns", "Outbox and Change Data Capture"], ["resilience-patterns", "Bulkheads and Load Shedding"], ["strangler", "Strangler Fig Migration"]] },
  { id: "stability", title: "Resilience Patterns", icon: "shield", tint: "green",
    blurb: "The patterns that stop one failure from taking everything down: what each one does, why it matters and when it hurts.",
    lessons: [["rp-cascading", "How Failures Spread"], ["rp-timeout", "Timeout"], ["rp-retry", "Retry with Backoff"], ["rp-circuit-breaker", "Circuit Breaker"], ["rp-bulkhead", "Bulkhead"], ["rp-fallback", "Fallback and Degradation"], ["rp-rate-limit", "Rate Limiting and Throttling"], ["rp-load-shedding", "Load Shedding and Backpressure"], ["rp-idempotency", "Idempotency"], ["rp-hedging", "Hedged Requests"], ["rp-health", "Health Checks and Failover"], ["rp-together", "Putting Them Together"]] },
  { id: "aifound", title: "AI Foundations", icon: "bulb", tint: "amber",
    blurb: "How language models work inside, how they connect to tools, and how to adapt and search with them.",
    lessons: [["how-llms-work", "How LLMs Work"], ["mcp", "Model Context Protocol"], ["adapt-models", "Prompting, RAG or Fine-tuning"], ["vector-search", "Vector Search"], ["embeddings", "Embeddings"], ["decoding", "Decoding and Sampling"]] },
  { id: "ai", title: "AI Engineering", icon: "sparkles", tint: "violet",
    blurb: "Building products on top of language models: serving, retrieval, agents, gateways and evaluation.",
    lessons: [["llm-inference", "Serving an LLM"], ["rag", "Retrieval-Augmented Generation"], ["hybrid-rag", "Hybrid RAG"], ["graph-rag", "Graph RAG"], ["llm-gateway", "LLM Gateways"], ["gpu-serving", "GPU Serving"], ["ai-evals", "Evaluating AI"]] },
  { id: "agents", title: "AI Agents", icon: "bot", tint: "orange",
    blurb: "What an agent is, how it thinks, remembers, retrieves and connects — and the frameworks and kinds of agents in use today.",
    lessons: [["ai-agents", "What Makes an Agent"], ["workflows", "Workflows vs Agents"], ["prompting", "Prompting for Agents"], ["reasoning", "Reasoning Techniques"], ["agent-memory", "Memory Management"], ["agentic-rag", "Knowledge Retrieval"], ["agent-protocols", "MCP and A2A"], ["agent-frameworks", "Agent Frameworks"], ["agent-types", "Kinds of Agents"]] },
  { id: "agentpatterns", title: "Agentic Design Patterns", icon: "puzzle", tint: "teal",
    blurb: "Twelve reusable patterns for building agents, from chaining calls to agents that set goals, learn and explore.",
    lessons: [["prompt-chaining", "Prompt Chaining"], ["routing", "Routing"], ["parallelization", "Parallelization"], ["reflection", "Reflection"], ["tool-use", "Tool Use"], ["planning", "Planning"], ["agentic-systems", "Multi-agent Collaboration"], ["agent-topologies", "Agent Communication"], ["goal-monitoring", "Goal Setting and Monitoring"], ["learning-adaptation", "Learning and Adaptation"], ["prioritization", "Prioritization"], ["exploration", "Exploration and Discovery"]] },
  { id: "agentic", title: "Agents in Production", icon: "workflow", tint: "rose",
    blurb: "Patterns that make agents dependable: recovering from errors, people in the loop, safety, evaluation and cost.",
    lessons: [["exception-handling", "Exception Handling and Recovery"], ["human-in-the-loop", "Human in the Loop"], ["agent-guardrails", "Guardrails and Safety"], ["agent-evals", "Evaluation and Monitoring"], ["resource-aware", "Resource-Aware Optimization"], ["agents-production", "Running Agents at Scale"]] },
  { id: "evals", title: "Evals and Hallucinations", icon: "target", tint: "rose",
    blurb: "How to measure LLM apps and agents, and how to catch and reduce made-up answers.",
    lessons: [["ev-why", "Why Evals"], ["ev-datasets", "Building an Eval Set"], ["ev-metrics", "Metrics for LLM Output"], ["ev-judge", "LLM as a Judge"], ["ev-rag", "Evaluating RAG"], ["ev-agents", "Evaluating Agents"], ["ev-halluc", "What Hallucinations Are"], ["ev-detect", "Detecting Hallucinations"], ["ev-reduce", "Reducing Hallucinations"], ["ev-redteam", "Safety Evals and Red Teaming"], ["ev-online", "Online Evals and Monitoring"], ["ev-ci", "Evals in CI"]] },
  { id: "math", title: "Math for AI", icon: "chart", tint: "blue",
    blurb: "The math behind machine learning, shown as pictures: vectors, matrices, slopes, chances and information.",
    lessons: [["math-vectors", "Vectors and Dot Products"], ["math-matrices", "Matrices as Transformations"], ["math-eigen", "Eigenvectors, SVD and PCA"], ["math-derivatives", "Derivatives and Slopes"], ["math-gradients", "Gradients and Optimization"], ["math-chain-rule", "The Chain Rule"], ["math-probability", "Probability Basics"], ["math-bayes", "Conditional Probability and Bayes"], ["math-distributions", "Distributions"], ["math-statistics", "Descriptive Statistics"], ["math-hypothesis", "Sampling and Hypothesis Tests"], ["math-information", "Entropy and Cross-Entropy"]] },
  { id: "ml", title: "ML Foundations", icon: "flask", tint: "green",
    blurb: "What machine learning is, the math behind it, and how to train and judge a model honestly.",
    lessons: [["ml-fundamentals", "ML Fundamentals"], ["ml-math", "Math You Need"], ["ml-data", "Data and Features"], ["gradient-descent", "Loss and Gradient Descent"], ["overfitting", "Overfitting and Regularization"], ["ml-metrics", "Evaluating Models"]] },
  { id: "ml-algos", title: "Classic ML Algorithms", icon: "chart", tint: "amber",
    blurb: "The workhorse algorithms before deep learning — still the best choice for most tabular data.",
    lessons: [["linear-regression", "Linear Regression"], ["logistic-regression", "Logistic Regression"], ["decision-trees", "Decision Trees"], ["ensembles", "Random Forests and Boosting"], ["svm", "Support Vector Machines"], ["knn-bayes", "k-NN and Naive Bayes"], ["clustering", "Clustering"], ["dim-reduction", "Dimensionality Reduction"], ["recsys-basics", "Recommender Basics"]] },
  { id: "ml-dl", title: "Deep Learning", icon: "layers", tint: "violet",
    blurb: "Neural networks from a single neuron to transformers and generative models.",
    lessons: [["deep-learning", "Deep Learning"], ["backprop", "Backpropagation"], ["activations", "Activations and Initialization"], ["optimizers", "Optimizers and Learning Rates"], ["dl-regularization", "Dropout and Normalization"], ["rnns", "RNNs and LSTMs"], ["transformers", "Attention and Transformers"], ["generative-models", "Generative Models"], ["training-at-scale", "Training at Scale"]] },
  { id: "ml-cv", title: "Computer Vision", icon: "eye", tint: "cyan",
    blurb: "How machines see: convolutions, classic architectures, detection, segmentation and vision-language models.",
    lessons: [["computer-vision", "Computer Vision"], ["image-basics", "Images as Numbers"], ["cnns", "Convolutional Networks"], ["cv-architectures", "ResNet to Vision Transformers"], ["transfer-learning", "Transfer Learning and Augmentation"], ["object-detection", "Object Detection"], ["segmentation", "Segmentation"], ["vision-language", "Vision-Language Models"]] },
  { id: "ml-nlp", title: "Natural Language Processing", icon: "message", tint: "rose",
    blurb: "From raw text to language models: tokens, embeddings, sequence models, BERT, GPT and how they're trained.",
    lessons: [["nlp", "Natural Language Processing"], ["text-preprocessing", "Text Preprocessing"], ["word-embeddings", "Word Embeddings"], ["seq2seq", "Sequence to Sequence"], ["bert-gpt", "BERT vs GPT"], ["nlp-tasks", "Core NLP Tasks"], ["llm-training", "Pretraining to RLHF"], ["nlp-eval", "Evaluating Language Models"]] },
  { id: "ml-ops", title: "MLOps", icon: "rocket", tint: "green",
    blurb: "Getting models into production and keeping them good: features, pipelines, serving, monitoring and experiments.",
    lessons: [["mlops", "MLOps"], ["feature-stores", "Feature Stores"], ["training-pipelines", "Training Pipelines"], ["model-serving", "Model Serving"], ["ml-monitoring", "Monitoring and Drift"], ["ab-testing", "A/B Testing Models"]] },
];
/* Home sections: groups of modules shown together */
BP.SECTIONS = [
  { id: "sd", title: "Systems", icon: "server", mods: ["web", "scale", "data", "async", "resilience", "services", "security", "delivery", "sdalgos", "search-tech"] },
  { id: "iv", title: "Interviews", icon: "ruler", mods: ["iv-blocks", "iv-apps", "iv-market", "iv-lld", "iv-ai"] },
  { id: "dsa", title: "DSA", icon: "grid", mods: ["complexity", "dsa", "algos", "coding"] },
  { id: "sw", title: "Patterns", icon: "puzzle", mods: ["patterns", "architecture", "stability"] },
  { id: "ai", title: "AI & Agents", icon: "bot", mods: ["aifound", "ai", "agents", "agentpatterns", "agentic", "evals"] },
  { id: "ml", title: "ML", icon: "flask", mods: ["math", "ml", "ml-algos", "ml-dl", "ml-cv", "ml-nlp", "ml-ops"] },
];
BP.LESSONS = {};
BP.lesson = (l) => { BP.LESSONS[l.id] = l; };

/* Scene helpers shared by lesson files.
   n(col,row,kind,label,sub,extra) → node; e(a,b,opts) → edge; f(via,kind,rate,extra) → flow */
BP.S = {
  n: (c, r, kind, label, sub, x = {}) => ({ at: [c, r], kind, label, sub, ...x }),
  e: (a, b, o = {}) => [a, b, typeof o === "string" ? { style: o } : o],
  f: (via, kind = "req", rate = 1, x = {}) => ({ via, kind, rate, ...x }),
  // copy a scene and apply changes: nodes merged by id (null removes), edges/flows replaced if given
  with(base, ch = {}) {
    const nodes = { ...base.nodes };
    for (const k in ch.nodes || {}) ch.nodes[k] === null ? delete nodes[k] : (nodes[k] = { ...(nodes[k] || {}), ...ch.nodes[k] });
    return { ...base, ...ch, nodes, edges: ch.edges || base.edges, flows: ch.flows || base.flows };
  },
};

/* Compact lesson builder: BP.L(id, blurb, [[kind, title, text, scene, metrics?, { see, tip }?], ...])
   see: what the diagram is showing and why (2–3 sentences) · tip: optional "good to know" */
BP.S.p = (title, icon, ...lines) => ({ title, icon, lines });
BP.L = (id, blurb, steps, level = "Beginner") => {
  const m = BP.MODULES.find((x) => x.lessons.some(([l]) => l === id));
  if (!m) throw new Error("not in curriculum: " + id);
  const title = m.lessons.find(([l]) => l === id)[1];
  BP.lesson({ id, mod: m.id, title, blurb, level, minutes: Math.max(3, steps.length),
    steps: steps.map(([k, t, b, s, mm, more]) => {
      if (mm && !Array.isArray(mm)) { more = mm; mm = null; }
      return { k, t, b: `<p>${b}</p>`, s, m: mm || [], see: more && more.see, tip: more && more.tip };
    }) });
};
