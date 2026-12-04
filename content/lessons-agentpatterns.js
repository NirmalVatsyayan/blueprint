/* Agentic Design Patterns · Agents in Production: twelve patterns, each with when, how, code shape, failure modes and combinations. */
(() => {
  const { n, e, f, p } = BP.S, W = BP.S.with;
  const code = (...lines) => p("Code shape", "code", ...lines);

  // ================================================================ PROMPT CHAINING
  {
    const base = {
      nodes: { r: n(0, 3.2, "doc", "Trip request"), s1: n(3.2, 3.2, "llm", "1 · Extract"), s2: n(6.4, 3.2, "llm", "2 · Plan days"), s3: n(9.6, 3.2, "llm", "3 · Write email"), o: n(12.8, 3.2, "mail", "Email") },
      edges: [e("r", "s1"), e("s1", "s2"), e("s2", "s3"), e("s3", "o")],
      flows: [f(["r", "s1", "s2", "s3", "o"], "token", 0.8)],
    };
    BP.L("prompt-chaining", "Split one big job into a fixed series of small model calls, each feeding the next.", [
      ["problem", "One giant prompt", "Ask one call to read a trip request, plan five days, keep to budget and write a friendly email, and it quietly drops parts.", {
        nodes: { r: n(0, 3.2, "doc", "Trip request"), m: n(4, 3.2, "llm", "One big call", "", { state: "hot" }), o: n(8, 3.2, "mail", "Email", "", { tag: { text: "ignored budget", tone: "bad" } }) },
        edges: [e("r", "m"), e("m", "o")], flows: [f(["r", "m", "o"], "token", 0.8)] },
        [["Instructions", "6 at once", "warn"], ["Followed", "4 of 6", "bad"]],
        { see: "The trip request goes into a single model call that must do everything at once. The email it writes has a red tag: it forgot the ₹60,000 budget. Many instructions in one prompt compete for the model's attention.",
          tip: "If your prompt keeps growing with \"and also…\", that is the signal to split it into steps." }],
      ["concept", "A chain of small calls", "Give each call one job. The output of step 1 becomes the input of step 2, and so on, like an assembly line.", base,
        { see: "The request flows left to right through three model calls (purple dots are tokens moving along). Extract pulls out the facts, Plan days builds the schedule, and Write email only worries about tone. Each prompt is short and easy to test on its own." }],
      ["concept", "Pass structure, not prose", "Have each step return JSON with named fields, so the next step gets clean facts instead of a paragraph to re-read.",
        W(base, { nodes: { s1: { tag: { text: "JSON out", tone: "good" } } }, flows: [f(["r", "s1", "s2"], "token", 0.8)],
          panel: p("Step 1 output", "braces", "{ \"city\": \"Goa\",", "  \"nights\": 4,", "  \"adults\": 2,", "  \"budget\": 60000 }") }),
        { see: "Only the first hop is moving now: the request becomes a small JSON object (shown in the panel). Step 2 reads exact numbers like nights and budget instead of guessing from free text.",
          tip: "Ask for a schema (JSON mode or structured output) so you can parse it in code and fail loudly if a field is missing." }],
      ["fix", "Gates between steps", "Put a plain code check after a step. If the dates are invalid or the budget is missing, retry or ask the user before going on.",
        W(base, { nodes: { g: n(4.8, 5.6, "monitor", "Check", "", { icon: "check", tag: { text: "dates valid?", tone: "warn" } }) },
          edges: [e("r", "s1"), e("s1", "g"), e("g", "s2"), e("s2", "s3"), e("s3", "o")],
          flows: [f(["r", "s1", "g", "s2", "s3", "o"], "token", 0.8)] }),
        { see: "A Check node now sits between Extract and Plan days, and every token passes through it. It is ordinary code, not a model, so it is cheap and never makes things up. Bad output stops here instead of poisoning the later steps.",
          tip: "Gates are where chains beat a single prompt: you can see exactly which step broke." }],
      ["concept", "What the code looks like", "A chain is just functions called in order. Keep each step's input and output in the logs so you can replay any step.",
        W(base, { panel: code("facts = extract(request)", "assert facts.budget > 0", "plan = plan_days(facts)", "email = write(plan, tone)", "~ log(facts, plan, email)") }),
        { see: "The same three steps, with the code that drives them in the panel. There is no agent loop here: the order is fixed by you, so it is predictable and cheap to debug.",
          tip: "You rarely need a framework for this. Plain functions plus a schema validator go a long way." }],
      ["tradeoff", "Costs add up", "Each step adds latency, and small error rates multiply. Pass too little between steps and later steps lose facts they needed.",
        W(base, { nodes: { s2: { state: "warn" }, s3: { state: "warn" } } }),
        [["Latency", "3 × 1.5 s", "warn"], ["Success", "0.95³ ≈ 86%", "warn"]],
        { see: "Steps 2 and 3 are amber: they inherit any mistake from earlier. If each step is right 95% of the time, the whole chain is right only about 86% of the time.",
          tip: "Common bug: step 3 needs the customer's name but step 1 never passed it on. Forward the original request alongside the JSON." }],
      ["insight", "When to chain", "Use a chain when the steps are known in advance. If the steps depend on what you discover, you need planning or an agent loop instead.",
        W(base, { panel: p("Use it when", "list", "~ steps are fixed and known", "~ each step is checkable", "! steps depend on results", "# combine: route → chain →", "#   reflect on the last step") }),
        { see: "The chain from before, with a quick rule card. Chaining combines well with others: a router picks which chain to run, a step can fan out in parallel, and the final step can be reviewed by a critic.",
          tip: "Interview tip: call this a \"workflow\", not an agent. The code decides the path, not the model." }],
    ], "Beginner");
  }

  // ================================================================ ROUTING
  {
    const base = {
      nodes: { u: n(0, 3.2, "user", "Customer"), r: n(3.5, 3.2, "gateway", "Router", "", { icon: "route" }), b: n(7, 1, "agent", "Billing"), t: n(7, 3.2, "agent", "Tech help"), k: n(7, 5.4, "agent", "Bookings") },
      edges: [e("u", "r"), e("r", "b"), e("r", "t"), e("r", "k")],
      flows: [f(["u", "r", "b"], "req", 0.8, { back: true })],
    };
    BP.L("routing", "Look at each request and send it to the prompt, tool set or agent built for it.", [
      ["problem", "One agent, every job", "A single support agent with 40 tools and every policy in its prompt picks the wrong tool more often as it grows.", {
        nodes: { u: n(0, 3.2, "user", "Customer"), a: n(4, 3.2, "agent", "Do-it-all agent", "", { state: "hot", tag: { text: "40 tools", tone: "warn" } }), x: n(8, 3.2, "tool", "Wrong tool", "", { state: "warn" }) },
        edges: [e("u", "a"), e("a", "x")], flows: [f(["u", "a", "x"], "req", 0.8)] },
        [["Prompt size", "18k tokens", "warn"], ["Wrong tool", "1 in 8", "bad"]],
        { see: "The customer's message lands on one overloaded agent (steam means it's struggling). With 40 tools to choose from, it often grabs the wrong one. Every message also pays for the full 18k-token prompt.",
          tip: "Tool-choice accuracy usually drops once an agent has more than about 10–20 tools." }],
      ["concept", "Classify, then dispatch", "A router reads the message, picks a route, and hands it to a specialist with its own short prompt, tools and even model.",
        W(base, { nodes: { r: { tag: { text: "billing · 0.92", tone: "good" } } } }),
        { see: "The orange request goes from the customer to the Router, which tags it \"billing\" with 92% confidence and passes it to the Billing agent. Tech help and Bookings never see it, so each specialist stays small and focused." }],
      ["concept", "Three ways to route", "Rules match keywords or fields. Embeddings compare the message to example phrases. An LLM reads it and decides. Each is slower but smarter than the last.", {
        nodes: { u: n(0, 3.2, "user", "Customer"), rr: n(3.5, 1, "object", "Rules", "", { icon: "filter", tag: { text: "~0 ms", tone: "good" } }), re: n(3.5, 3.2, "vector", "Embeddings", "", { tag: { text: "~20 ms", tone: "good" } }), rl: n(3.5, 5.4, "llm", "LLM classifier", "", { tag: { text: "~400 ms", tone: "warn" } }), d: n(7.5, 3.2, "agent", "Specialists", "", { count: 3 }) },
        edges: [e("u", "rr"), e("u", "re"), e("u", "rl"), e("rr", "d"), e("re", "d"), e("rl", "d")],
        flows: [f(["u", "rr", "d"], "req", 0.6), f(["u", "re", "d"], "req", 0.6), f(["u", "rl", "d"], "slow", 0.4)],
        panel: p("Router types", "route", "rules     fast, brittle", "embedding fast, fuzzy match", "LLM       slow, understands", "# also: a small trained model") },
        { see: "Three possible routers sit between the customer and the specialists. Rules are instant but miss rephrasings. Embeddings compare the message's meaning to 20–50 example phrases per route. The LLM (yellow, slow dots) understands odd wording but costs time and money.",
          tip: "Once you have a few thousand labelled messages, a small fine-tuned classifier often beats an LLM router on cost and speed." }],
      ["fix", "Cheap first, smart last", "Chain the routers: rules catch the obvious, embeddings most of the rest, and only unclear messages reach the LLM.", {
        nodes: { u: n(0, 3.2, "user", "Customer"), rr: n(3, 3.2, "object", "Rules", "", { icon: "filter" }), re: n(6, 3.2, "vector", "Embeddings"), rl: n(9, 3.2, "llm", "LLM"), d: n(6, 5.8, "agent", "Specialists", "", { count: 3 }) },
        edges: [e("u", "rr"), e("rr", "re"), e("re", "rl"), e("rr", "d"), e("re", "d"), e("rl", "d")],
        flows: [f(["u", "rr", "d"], "req", 1), f(["u", "rr", "re", "d"], "req", 0.6), f(["u", "rr", "re", "rl", "d"], "slow", 0.25)] },
        [["Rules", "55%", "good"], ["Embeddings", "30%", "good"], ["LLM", "15%"]],
        { see: "Most dots leave early: the busy stream drops from Rules straight to the Specialists. Fewer continue to Embeddings, and only a trickle (yellow) reaches the LLM. You get LLM-level accuracy at a fraction of the cost.",
          tip: "Each stage needs a confidence threshold. Below it, pass the message to the next stage instead of guessing." }],
      ["concept", "Make the output strict", "The router returns a route from a fixed list, a confidence and a short reason. Code, not the model, does the dispatch.",
        W(base, { panel: code("r = classify(msg)  # enum", "if r.conf < 0.7:", "    return clarify_or_human()", "agent = AGENTS[r.route]", "return agent.run(msg, ctx)") }),
        { see: "The panel shows the router's code shape. Because the route must be one of a fixed set of names, a typo or invented route is impossible. Logging the reason helps you debug misroutes later.",
          tip: "Include a \"none of these\" option. Without it the router forces every message into some bucket." }],
      ["problem", "Misroutes need a way back", "Low confidence goes to a generalist, a clarifying question or a person. A specialist can bounce a message back once, never in a loop.",
        W(base, { nodes: { h: n(10.5, 3.2, "user", "Human agent"), t: { tag: { text: "not mine ↩", tone: "warn" } } }, edges: [...base.edges, e("r", "h", "async")],
          flows: [f(["u", "r", "t"], "req", 0.6), f(["t", "r"], "fail", 0.4), f(["r", "h"], "event", 0.4)] }),
        { see: "A message went to Tech help, which sent it back (red dots) because it was really about a booking. The router now tries again or passes it to a Human agent with the history attached.",
          tip: "Cap bounces at one or two. Two specialists handing a message back and forth is a classic agent bug." }],
      ["insight", "Measure the router", "Keep a labelled set of a few hundred real messages and track accuracy per route. Fix the weakest route first.",
        W(base, { nodes: { k: { state: "warn" } }, panel: p("Route accuracy", "target", "~ billing    96%", "~ tech help  91%", "! bookings   78%", "# 300 labelled messages") }),
        { see: "Bookings is amber: the panel shows its messages are routed correctly only 78% of the time. That is where to add examples or sharpen the route description. Routing combines with chaining (each route is a chain) and with cost control (easy routes use small models).",
          tip: "A misroute looks like a bad answer to users. Check routing first when quality drops." }],
    ], "Intermediate");
  }

  // ================================================================ PARALLELIZATION
  {
    const base = {
      nodes: { a: n(0, 3.2, "agent", "Trip agent"), fl: n(4, 1, "tool", "Flights", "4 s"), ho: n(4, 3.2, "tool", "Hotels", "5 s"), we: n(4, 5.4, "tool", "Weather", "2 s"), m: n(8, 3.2, "llm", "Combine") },
      edges: [e("a", "fl"), e("a", "ho"), e("a", "we"), e("fl", "m"), e("ho", "m"), e("we", "m")],
      flows: [f(["a", "fl", "m"], "event", 0.7), f(["a", "ho", "m"], "event", 0.7), f(["a", "we", "m"], "event", 0.7)],
    };
    BP.L("parallelization", "Run independent pieces of work at the same time, then merge the results.", [
      ["problem", "Waiting in line", "The trip agent checks flights, then hotels, then weather. None depends on the others, yet each waits its turn.", {
        nodes: { a: n(0, 3.2, "agent", "Trip agent"), fl: n(3, 3.2, "tool", "Flights", "4 s"), ho: n(6, 3.2, "tool", "Hotels", "5 s"), we: n(9, 3.2, "tool", "Weather", "2 s"), m: n(12, 3.2, "doc", "Answer") },
        edges: [e("a", "fl"), e("fl", "ho"), e("ho", "we"), e("we", "m")], flows: [f(["a", "fl", "ho", "we", "m"], "slow", 0.6)] },
        [["Total", "4 + 5 + 2 = 11 s", "bad"]],
        { see: "Yellow dots crawl through Flights, Hotels and Weather one after another. The times add up to 11 seconds even though the three lookups don't need each other's results." }],
      ["concept", "Fan out, fan in", "Start all independent calls at once and wait for them together. Total time becomes the slowest branch, not the sum.", base,
        [["Total", "max(4, 5, 2) = 5 s", "good"]],
        { see: "The agent now fans out to three tools at the same moment (blue dots leave together), and a Combine step merges what comes back. The answer is ready after 5 seconds, the time of the slowest branch.",
          tip: "This is the same idea as map-reduce: map work across workers, then reduce it into one result." }],
      ["concept", "Sectioning", "Split one task into different parts and run them side by side, such as answering the user while a second call screens for policy problems.",
        W(base, { nodes: { a: { label: "Support agent" }, fl: { kind: "llm", label: "Draft reply", sub: "" }, ho: { kind: "model", label: "Policy check", sub: "", icon: "shield" }, we: { kind: "model", label: "Tone check", sub: "", icon: "message" }, m: { label: "Merge" } } }),
        { see: "The three branches now do different jobs on the same message: one drafts the reply, one checks policy, one checks tone. Running them together means the safety checks add no extra waiting time.",
          tip: "Long documents work the same way: summarise 40 chunks in parallel, then summarise the summaries." }],
      ["concept", "Voting", "Run the same task several times, with different prompts or models, and combine the answers to get a more reliable one.", {
        nodes: { q: n(0, 3.2, "doc", "Is this review OK?"), a: n(3.8, 1, "llm", "Run 1", "", { tag: { text: "unsafe", tone: "bad" } }), b: n(3.8, 3.2, "llm", "Run 2", "", { tag: { text: "safe", tone: "good" } }), c: n(3.8, 5.4, "llm", "Run 3", "", { tag: { text: "safe", tone: "good" } }), v: n(8, 3.2, "object", "Hold for review", "any-flag rule", { icon: "shield" }) },
        edges: [e("q", "a"), e("q", "b"), e("q", "c"), e("a", "v"), e("b", "v"), e("c", "v")],
        flows: [f(["q", "a", "v"], "token", 0.6), f(["q", "b", "v"], "token", 0.6), f(["q", "c", "v"], "token", 0.6)] },
        { see: "One customer review is judged by three runs. Two say safe, one says unsafe. For safety we use an \"any flag\" rule, so one unsafe vote is enough to hold it for review.",
          tip: "Majority vote on reasoning questions is called self-consistency. It often adds several points of accuracy." }],
      ["concept", "How to merge", "Pick the merge rule on purpose: majority for answers, any-flag for safety, an LLM synthesiser for research notes, average for scores.",
        W(base, { nodes: { m: { tag: { text: "synthesise", tone: "plain" } } }, panel: code("res = await gather(", "  flights(q), hotels(q),", "  weather(q), timeout=8)", "ok = [r for r in res if r.ok]", "return combine(ok)") }),
        { see: "The fan-out from step 2 with the code that drives it. Each branch has a timeout, and Combine works with whatever came back. If the branches disagree, the synthesiser must see all of them and say which one it trusted.",
          tip: "Return partial results with a note (\"weather unavailable\") rather than failing the whole answer." }],
      ["problem", "Where it goes wrong", "Too many branches hit rate limits, one slow branch sets the pace, costs multiply, and hidden dependencies break results.",
        W(base, { nodes: { ho: { state: "hot", tag: { text: "429 rate limit", tone: "bad" } }, we: { state: "warn" } }, flows: [f(["a", "fl", "m"], "event", 0.7), f(["a", "ho"], "fail", 0.7), f(["a", "we", "m"], "slow", 0.4)] }),
        [["Cost", "3×", "warn"]],
        { see: "Hotels is overheating and rejecting calls (red dots) because too many branches hit it at once. Weather is slow (yellow), so everyone waits for it. Fix: cap concurrency (say 5 at a time), set a timeout per branch, and retry with backoff.",
          tip: "Watch for fake independence: if hotel search really needs the flight dates, those two must run in order." }],
      ["insight", "When to parallelise", "Use it when subtasks are independent or when several opinions beat one. Don't when each step needs the last one's output.",
        W(base, { panel: p("Use it when", "list", "~ parts don't depend on", "~   each other", "~ you want several opinions", "! steps need prior results", "# then chain them instead") }),
        { see: "The fan-out again, with a rule card. Parallelization mixes well with the others: route first and then fan out, run several critics at once for reflection, or let a supervisor send work to many agents together." }],
    ], "Intermediate");
  }

  // ================================================================ REFLECTION
  {
    const loop = {
      nodes: { g: n(0, 3.2, "agent", "Generator"), d: n(4, 1, "doc", "Draft v1"), c: n(8, 3.2, "model", "Critic", "", { icon: "check" }) },
      edges: [e("g", "d"), e("d", "c"), e("c", "g", { label: "issues", arrow: true })],
      flows: [f(["g", "d", "c"], "token", 0.7), f(["c", "g"], "event", 0.5)],
    };
    BP.L("reflection", "Have the agent check its own work against clear criteria and improve it before anyone sees it.", [
      ["problem", "First drafts miss things", "The trip agent's first itinerary is over budget and sends Ana to a museum on the one day it's closed.", {
        nodes: { a: n(0, 3.2, "agent", "Trip agent"), d: n(4.5, 3.2, "doc", "Itinerary v1", "", { state: "warn", tag: { text: "₹72k > ₹60k", tone: "bad" } }), u: n(9, 3.2, "user", "Ana", "", { state: "warn" }) },
        edges: [e("a", "d"), e("d", "u")], flows: [f(["a", "d", "u"], "token", 0.7)] },
        { see: "The agent writes one draft and sends it straight to Ana. The draft is amber with a red tag: it is ₹12,000 over budget. Nobody checked it, so the user finds the mistakes instead.",
          tip: "People rarely get things right in one pass either. We draft, re-read and fix. Reflection gives the model that same second pass." }],
      ["concept", "Generator and critic", "One call writes the draft. A second call, with a reviewer's prompt, lists what's wrong. The generator then revises using that list.", loop,
        { see: "Purple tokens carry the draft from the Generator to the Critic. Blue dots on the curved arrow carry the list of issues back. This round trip is the core of the pattern; when the critic is a separate judge it is often called evaluator–optimizer." }],
      ["concept", "Critique with a rubric", "Give the critic explicit, checkable criteria and ask for structured issues, or the word PASS when nothing is wrong.",
        W(loop, { nodes: { c: { sub: "rubric: 3 checks", tag: { text: "2 issues", tone: "bad" } } },
          viz: [{ type: "table", box: [9.8, 0.8, 13, 6.4], title: "Rubric on draft v1", cols: ["Result"],
            rows: [{ label: "≤ ₹60,000", cells: [{ t: "fail: ₹72k", tone: "bad" }] }, { label: "open that day", cells: [{ t: "fail: museum", tone: "bad" }] }, { label: "≤ 2 h travel", cells: [{ t: "pass", tone: "good" }] }] }],
          panel: p("Critic returns", "list", "[{issue, fix}, …]", "~ or \"PASS\" if nothing is wrong") }),
        { see: "The critic now scores draft v1 against a three-line rubric, shown beside it: over budget (₹72k), a closed museum, and travel time within limits. It returns the two failures with fixes.",
          tip: "A critic told only \"find problems\" will always find some. Allow it to say PASS, or the loop never ends." }],
      ["concept", "The loop converges", "Draft, critique, revise, repeat. Each round should leave fewer issues until the critic passes the draft.", {
        nodes: { g: n(0, 3.2, "agent", "Generator"), v1: n(3.2, 3.2, "doc", "v1", "", { tag: { text: "3 issues", tone: "bad" } }), v2: n(6.4, 3.2, "doc", "v2", "", { tag: { text: "1 issue", tone: "warn" } }), v3: n(9.6, 3.2, "doc", "v3", "", { tag: { text: "PASS", tone: "good" } }), c: n(6.4, 5.6, "model", "Critic", "", { icon: "check" }) },
        edges: [e("g", "v1"), e("v1", "v2"), e("v2", "v3"), e("v1", "c", "async"), e("v2", "c", "async"), e("v3", "c", "async")],
        flows: [f(["g", "v1", "v2", "v3"], "token", 0.6), f(["v2", "c"], "event", 0.4)] },
        [["Issues", "3 → 1 → 0", "good"], ["Calls", "6"]],
        { see: "Three versions of the itinerary sit in a row. The critic below checks each one: v1 has 3 issues, v2 has 1, v3 passes. Six model calls bought a draft that is right the first time Ana sees it." }],
      ["fix", "Real checks beat opinions", "Where you can test the work for real, do it: run the code's tests, re-price the hotel by API, validate the JSON. Use an LLM critic only for what code can't check.", {
        nodes: { g: n(0, 3.2, "agent", "Coder"), d: n(4, 1, "file", "patch.py"), t: n(8, 3.2, "sandbox", "Run tests", "", { tag: { text: "2 failing", tone: "bad" } }) },
        edges: [e("g", "d"), e("d", "t"), e("t", "g", { label: "errors", arrow: true })],
        flows: [f(["g", "d", "t"], "token", 0.7), f(["t", "g"], "fail", 0.5)] },
        { see: "A coding agent writes a patch and runs the tests in a sandbox. Two tests fail, and the real error messages (red dots) go back to the agent. Feedback from a test can't be talked out of, unlike a model critic.",
          tip: "Coding agents get most of their quality from this loop: write, run tests, read the error, fix." }],
      ["concept", "When to stop", "Stop when the critic passes, after a maximum number of rounds, when the score stops improving, or when the budget runs out. Return the best version so far.",
        W(loop, { panel: code("best = draft", "for i in range(3):", "  issues = critique(draft)", "  if not issues: break", "  draft = revise(draft, issues)") }),
        { see: "The same loop with its code in the panel. The loop is capped at three rounds and breaks early on a pass. Keep the best-scoring draft, because a later round can make things worse.",
          tip: "Two or three rounds capture most of the gain. Past that, it is mostly cost." }],
      ["problem", "Failure modes", "A model is often blind to its own mistakes, critics nitpick forever, and revisions can make a good draft worse.",
        W(loop, { nodes: { d: { label: "Draft v4", state: "warn", tag: { text: "worse than v2", tone: "bad" } }, c: { state: "warn" } } }),
        [["Cost", "2–4×", "warn"], ["Latency", "+6 s", "warn"]],
        { see: "Round four produced a draft worse than round two: the critic kept asking for changes and the generator over-edited. Fixes: use a different model or a fresh context for the critic, keep the best-so-far, and cap the rounds.",
          tip: "Same model, same context, same blind spot. A critic that hasn't seen the generator's reasoning catches more." }],
      ["insight", "When and with what", "Use reflection when quality matters more than speed and you can state what \"good\" means. Skip it for quick chat replies.", {
        nodes: { g: n(0, 3.2, "agent", "Generator"), c1: n(4.5, 1, "model", "Budget critic", "", { icon: "dollar" }), c2: n(4.5, 3.2, "model", "Facts critic", "", { icon: "search" }), c3: n(4.5, 5.4, "user", "Human reviewer"), m: n(9, 3.2, "doc", "Final itinerary", "", { tag: { text: "PASS", tone: "good" } }) },
        edges: [e("g", "c1"), e("g", "c2"), e("g", "c3", "async"), e("c1", "m"), e("c2", "m"), e("c3", "m")],
        flows: [f(["g", "c1", "m"], "token", 0.6), f(["g", "c2", "m"], "token", 0.6)] },
        { see: "Reflection combined with other patterns: two specialised critics run in parallel, and a human reviewer is one more critic for high-stakes cases. Critiques that keep coming up can also be saved as lessons the agent learns from." }],
    ], "Intermediate");
  }

  // ================================================================ AGENT COMMUNICATION
  {
    const ho = {
      nodes: { u: n(0, 3.2, "user", "Customer"), t: n(3.5, 3.2, "agent", "Triage agent"), b: n(7, 1, "agent", "Billing agent"), r: n(7, 3.2, "agent", "Returns agent"), h: n(7, 5.4, "user", "Human") },
      edges: [e("u", "t"), e("t", "b"), e("t", "r"), e("t", "h", "async")], flows: [f(["u", "t", "r"], "req", 0.8, { back: true })],
    };
    BP.L("agent-topologies", "How several agents are wired together, what they pass to each other and where they share state.", [
      ["concept", "Supervisor", "One agent receives the job, decides which worker goes next, and checks every result. Workers only talk to the supervisor.", {
        nodes: { s: n(4, 0.8, "agent", "Supervisor"), a: n(0, 4.2, "agent", "Flights"), b: n(4, 4.2, "agent", "Hotels"), c: n(8, 4.2, "agent", "Visa") },
        edges: [e("s", "a"), e("s", "b"), e("s", "c")], flows: [f(["s", "a"], "event", 0.6, { back: true }), f(["s", "b"], "event", 0.6, { back: true }), f(["s", "c"], "event", 0.6, { back: true })] },
        { see: "The Supervisor at the top sends tasks down to Flights, Hotels and Visa, and results come back up (blue dots go both ways). Workers never message each other, so there's one place to see and control everything.",
          tip: "This is the most common shape in practice. Start here unless you have a reason not to." }],
      ["concept", "Hierarchy", "For big jobs, supervisors manage other supervisors. Each lead owns a team, so no single agent has to track everything.", {
        nodes: { t: n(4.5, 0.6, "agent", "Trip lead"), a: n(1.5, 3.2, "agent", "Transport lead"), b: n(7.5, 3.2, "agent", "Stay lead"), a1: n(0, 5.8, "agent", "Flights"), a2: n(3, 5.8, "agent", "Trains"), b1: n(6, 5.8, "agent", "Hotels"), b2: n(9, 5.8, "agent", "Activities") },
        edges: [e("t", "a"), e("t", "b"), e("a", "a1"), e("a", "a2"), e("b", "b1"), e("b", "b2")], flows: [f(["t", "a", "a1"], "event", 0.5), f(["t", "b", "b2"], "event", 0.5)] },
        { see: "The Trip lead talks to two team leads, and each lead runs its own workers. Tasks flow down the tree. Each agent sees only its own branch, which keeps prompts small, but every extra level adds delay and a chance to lose detail." }],
      ["concept", "Pipeline", "A fixed order: each agent does its part and passes the result on, like an assembly line. Simple and predictable.", {
        nodes: { a: n(0, 3.2, "agent", "Research"), b: n(3.2, 3.2, "agent", "Plan"), c: n(6.4, 3.2, "agent", "Book"), d: n(9.6, 3.2, "agent", "Confirm") },
        edges: [e("a", "b"), e("b", "c"), e("c", "d")], flows: [f(["a", "b", "c", "d"], "token", 0.8)] },
        { see: "Work moves strictly left to right through four agents. Nobody decides the order at run time, so it is easy to test and debug, but it can't skip a stage or go back on its own.",
          tip: "A pipeline of agents is prompt chaining where each step happens to be an agent." }],
      ["concept", "Network", "Any agent can message any other. Most flexible, but hardest to predict, debug and stop from looping.", {
        nodes: { a: n(0, 1.2, "agent", "Flights"), b: n(4.5, 1.2, "agent", "Hotels"), c: n(0, 5.2, "agent", "Visa"), d: n(4.5, 5.2, "agent", "Budget") },
        edges: [e("a", "b"), e("a", "c"), e("a", "d"), e("b", "c"), e("b", "d"), e("c", "d")], flows: [f(["a", "d"], "event", 0.5), f(["c", "b"], "event", 0.5), f(["d", "b"], "event", 0.4)] },
        { see: "Every agent is linked to every other, and messages cross in all directions. With 4 agents there are already 6 links; with 10 there are 45. Debate is a small network: two agents argue and a judge decides.",
          tip: "If you pick a network, add a turn limit and a shared stop signal." }],
      ["concept", "Hand-offs carry context", "When one agent passes work to another, it sends a short note with the key facts, so the customer never repeats themselves.",
        W(ho, { panel: p("Hand-off note", "file", "order A81 · Goa trip", "customer: Ana, gold tier", "~ wants refund, not credit", "# tried: rebooking (declined)") }),
        { see: "The triage agent works out the customer needs Returns and transfers the chat, with a hand-off note (panel). The Returns agent starts with the facts instead of the whole raw transcript.",
          tip: "Alternative: keep one agent in charge and call specialists as tools. It then owns the final answer and the tone stays consistent." }],
      ["concept", "Shared memory", "Instead of messaging, agents read and write a shared board: a log, file or database. Each one acts when it can add something.", {
        nodes: { bb: n(4.5, 3.2, "stream", "Shared log", "append only"), a: n(0, 1, "agent", "Researcher"), c: n(0, 5.4, "agent", "Analyst"), d: n(9, 1, "agent", "Writer"), g: n(9, 5.4, "agent", "Checker") },
        edges: [e("a", "bb"), e("c", "bb"), e("d", "bb"), e("g", "bb")],
        flows: [f(["a", "bb"], "write", 0.6), f(["c", "bb"], "write", 0.4), f(["bb", "d"], "event", 0.6), f(["bb", "g"], "event", 0.4)] },
        { see: "Researcher and Analyst post findings to the Shared log (purple writes). Writer and Checker read from it (blue events). This is called a blackboard: no fixed order, whoever can make progress acts next.",
          tip: "Append, don't overwrite. If two agents edit the same note at once, one loses its work." }],
      ["concept", "Message formats", "Use a fixed envelope for every message: who it's from, the task id, the type, the payload and links to context. Agents then parse, not guess.", {
        nodes: { a: n(0, 3.2, "agent", "Supervisor"), b: n(6, 3.2, "agent", "Hotels agent") },
        edges: [e("a", "b", { label: "task message", arrow: true })], flows: [f(["a", "b"], "event", 0.6, { back: true })],
        panel: p("Envelope", "braces", "from: supervisor", "task: T-812  type: request", "goal: 4 nights, ≤ ₹30k", "context: memory/T-812", "~ reply type: result|error") },
        { see: "One message travels from the Supervisor to the Hotels agent and a reply comes back. The panel shows the envelope: a task id ties request and reply together, and the type tells the receiver whether it got a result or an error.",
          tip: "Protocols such as A2A standardise this between agents from different teams or vendors." }],
      ["tradeoff", "Least freedom that works", "Pipeline if the order is fixed, supervisor if it varies, network only if you must. Watch for lost context, ping-pong and token blow-up.", {
        nodes: { a: n(0, 3.2, "pipeline", "Pipeline", "most predictable"), b: n(4.5, 3.2, "agent", "Supervisor"), c: n(9, 3.2, "object", "Network", "most flexible", { icon: "network" }) },
        edges: [e("a", "b"), e("b", "c")], flows: [],
        panel: p("Failure modes", "alert", "! context lost in hand-offs", "! agents bounce work back", "! every agent re-reads all", "~ fix: notes, turn caps,", "~   one owner per task") },
        { see: "The three shapes on a scale from predictable to flexible. The panel lists what goes wrong as freedom grows. Most production systems are a supervisor with a few workers.",
          tip: "Multi-agent systems often use several times more tokens than one agent. Make sure the split earns it." }],
    ], "Intermediate");
  }

  // ================================================================ GOAL SETTING AND MONITORING
  {
    const run = {
      nodes: { g: n(0, 1, "doc", "Goal", "", { icon: "target" }), a: n(0, 4.2, "agent", "Trip agent"), t: n(4.5, 4.2, "tool", "Tools"), m: n(4.5, 1, "monitor", "Monitor") },
      edges: [e("g", "a"), e("a", "t"), e("a", "m", "async"), e("g", "m", "async")],
      flows: [f(["a", "t"], "req", 0.7, { back: true }), f(["a", "m"], "event", 0.4)],
    };
    BP.L("goal-monitoring", "Give the agent a measurable goal, check progress after every step, and notice drift, loops and overspending.", [
      ["problem", "Vague goal, endless run", "\"Plan us a nice trip\" has no finish line. The agent keeps searching and comparing, 40 steps in, and never commits.", {
        nodes: { a: n(0, 3.2, "agent", "Trip agent", "", { state: "hot", tag: { text: "step 40", tone: "bad" } }), s: n(4.5, 3.2, "search", "Search") },
        edges: [e("a", "s")], flows: [f(["a", "s"], "slow", 1, { back: true })] },
        [["Steps", "40", "bad"], ["Cost", "$4.10", "bad"]],
        { see: "The agent is overheating, going back and forth with Search. Nothing tells it when it is done, so it keeps going until something external stops it.",
          tip: "An agent without a stop condition stops only when it runs out of context, money or patience." }],
      ["concept", "Make it measurable", "Turn the wish into constraints code can check, plus a clear definition of done.", {
        nodes: { u: n(0, 3.2, "user", "Ana"), g: n(4, 3.2, "doc", "Goal", "", { icon: "target" }), a: n(8, 3.2, "agent", "Trip agent") },
        edges: [e("u", "g"), e("g", "a")], flows: [f(["u", "g", "a"], "write", 0.6)],
        panel: p("Goal", "target", "Goa, 2 adults, 12–16 Mar", "~ total ≤ ₹60,000", "~ hotel ≤ 500 m from beach", "~ done: booked + emailed") },
        { see: "Ana's request becomes a goal document (panel). Every line can be checked by code: a date, a price, a distance. \"Done\" is a state you can see in the system, not a feeling.",
          tip: "If you can't write the check, the agent can't know it succeeded either. Ask the user to clarify first." }],
      ["concept", "Milestones", "Break the goal into ordered checkpoints, each with its own pass test, so progress is visible.", {
        nodes: { m1: n(0, 3.2, "object", "Flights found", "", { icon: "check", tag: { text: "done", tone: "good" } }), m2: n(3.2, 3.2, "object", "Hotel held", "", { icon: "check", tag: { text: "done", tone: "good" } }), m3: n(6.4, 3.2, "payment", "Paid", "", { tag: { text: "now", tone: "warn" } }), m4: n(9.6, 3.2, "mail", "Emailed", "", { state: "idle", tag: { text: "to do", tone: "plain" } }) },
        edges: [e("m1", "m2"), e("m2", "m3"), e("m3", "m4")], flows: [f(["m1", "m2", "m3"], "event", 0.6)] },
        [["Progress", "2 / 4", "good"]],
        { see: "Four milestones in order. Two are done (green), payment is in progress, the email is still waiting. A planner usually writes these, and the monitor checks them." }],
      ["concept", "Check after every step", "A monitor compares the current state with the goal after each action: milestones, spend, steps used and whether constraints still hold.",
        W(run, { panel: p("Status", "activity", "milestones   2 / 4", "spend   ₹41,200 / 60,000", "steps        9 / 25", "~ on track") }),
        { see: "While the agent calls tools, it reports each step to the Monitor (blue dots). The Monitor also reads the Goal and keeps the status card in the panel. It can be plain code for numbers and a small model for fuzzy checks.",
          tip: "Feed the status back into the agent's prompt each turn. Agents behave better when they can see their own budget." }],
      ["problem", "Drift and loops", "The agent starts researching Kerala instead, or repeats the same search five times. Both burn budget without progress.",
        W(run, { nodes: { a: { state: "warn" }, t: { tag: { text: "same query ×5", tone: "bad" } }, m: { state: "warn", tag: { text: "no progress", tone: "warn" } } }, flows: [f(["a", "t"], "slow", 1.2, { back: true })] }),
        { see: "The tool is tagged \"same query ×5\" and the monitor has turned amber. Detect loops by hashing tool calls and spotting repeats; detect drift by asking whether this step serves the goal; detect stalls when N steps pass with no milestone.",
          tip: "Loops are the most common failure in long-running agents. A simple repeat counter catches most of them." }],
      ["fix", "Budgets and interventions", "Set hard limits on steps, tokens, money and time. When one trips, replan, ask the user, or stop and return the best partial result.",
        W(run, { nodes: { m: { tag: { text: "replan", tone: "good" } } }, panel: code("while not goal.done(s):", "  if budget.over(): stop()", "  if looping(log): replan()", "  s = run(agent.next(s))", "  log.append(s)") }),
        [["Max steps", "25"], ["Max spend", "$1.00"]],
        { see: "The monitor has stepped in and told the agent to replan. The panel shows the control loop: check the goal, check the budget, check for loops, then take the next step. The limits live in code, not in the prompt, so the model can't argue past them." }],
      ["insight", "Goals tie patterns together", "The goal feeds planning, ordering and recovery. Skip the monitor for single-shot answers; add it as soon as runs span many steps.", {
        nodes: { g: n(4.5, 3.2, "doc", "Goal", "", { icon: "target" }), pl: n(0, 1, "plan", "Planner"), pr: n(9, 1, "queue", "Prioritiser"), m: n(0, 5.4, "monitor", "Monitor"), h: n(9, 5.4, "user", "Human") },
        edges: [e("g", "pl"), e("g", "pr"), e("g", "m"), e("g", "h", "async")], flows: [f(["g", "pl"], "event", 0.5), f(["g", "pr"], "event", 0.5), f(["m", "g"], "event", 0.5)] },
        { see: "The goal sits in the middle. The planner splits it into steps, the prioritiser picks which comes next, the monitor reports progress, and a human is asked when the goal is unclear or about to be missed." }],
    ], "Intermediate");
  }

  // ================================================================ LEARNING AND ADAPTATION
  BP.L("learning-adaptation", "Agents that improve from feedback: remembered lessons, reusable skills, better prompts and fine-tuned models.", [
    ["context", "Same mistake every week", "Ana told the agent she travels with her dog. Next booking, it suggests a no-pets hotel again. It starts from zero each time.", {
      nodes: { u: n(0, 3.2, "user", "Ana"), a: n(4, 3.2, "agent", "Trip agent"), h: n(8, 3.2, "object", "No-pets hotel", "", { icon: "x", state: "warn", tag: { text: "again", tone: "bad" } }) },
      edges: [e("u", "a"), e("a", "h")], flows: [f(["u", "a", "h"], "req", 0.7)] },
      { see: "The agent recommends the same wrong kind of hotel it was corrected on last week. Model weights don't change between runs, so without some memory every correction is forgotten.",
        tip: "\"Learning\" for most agents means changing what goes into the prompt, not retraining the model." }],
    ["concept", "Collect feedback", "Signals come from thumbs and corrections, from what users edit or undo, from outcomes like cancellations, and from failed evals.", {
      nodes: { a: n(0, 3.2, "agent", "Agent"), o: n(4, 1, "user", "User edits"), x: n(4, 3.2, "monitor", "Outcomes"), v: n(4, 5.4, "data", "Eval fails"), s: n(8, 3.2, "db", "Feedback store") },
      edges: [e("a", "o"), e("a", "x"), e("a", "v"), e("o", "s"), e("x", "s"), e("v", "s")],
      flows: [f(["a", "o", "s"], "write", 0.5), f(["a", "x", "s"], "write", 0.5), f(["a", "v", "s"], "write", 0.4)] },
      { see: "Three kinds of signal flow into one Feedback store: what users change, what actually happened (booked, cancelled, refunded) and which test cases failed. Outcomes are the most honest signal because they don't depend on anyone clicking a button.",
        tip: "Implicit signals (user rewrote the reply) are far more plentiful than explicit thumbs." }],
    ["concept", "A memory of lessons", "Turn feedback into a short, general rule, store it, and retrieve the relevant rules into the prompt next time.", {
      nodes: { a: n(0, 3.2, "agent", "Agent"), r: n(4, 1, "llm", "Reflect"), m: n(8, 3.2, "vector", "Lessons") },
      edges: [e("a", "r"), e("r", "m"), e("m", "a", { label: "recall", arrow: true })], flows: [f(["a", "r", "m"], "write", 0.6), f(["m", "a"], "event", 0.4)],
      panel: p("Lesson #31", "bulb", "If a guest mentions a pet,", "  filter pet-friendly hotels", "# source: run 812, user fix", "~ used 14× · helped 12×") },
      { see: "After a correction, a Reflect step writes a general lesson and saves it in a vector store. On the next run the agent searches Lessons with the new request and the relevant rule is added to its prompt. The panel shows one lesson with its source and a usage score.",
        tip: "Store where each lesson came from and how often it helped. You will need both to clean up later." }],
    ["concept", "A skill library", "When the agent solves something well, save the working procedure or code as a named skill it can call next time.", {
      nodes: { t: n(0, 3.2, "doc", "New task"), a: n(4, 3.2, "agent", "Agent"), s: n(8, 3.2, "registry", "Skills", "compare_fares · …") },
      edges: [e("t", "a"), e("a", "s")], flows: [f(["t", "a", "s"], "req", 0.6, { back: true })] },
      { see: "A new task arrives and the agent first looks in its Skills library. If compare_fares already exists and passed its tests, the agent reuses it instead of working it out again, which is faster and more reliable.",
        tip: "Only save a skill after it has worked. A skill library full of half-working scripts makes things worse." }],
    ["concept", "Tune the prompt", "Run the agent on an eval set, have a model propose prompt edits from the failures, and keep an edit only if the score goes up.", {
      nodes: { pr: n(0, 3.2, "doc", "Prompt v3"), ev: n(3.5, 3.2, "data", "Eval set", "200 cases"), o: n(7, 3.2, "llm", "Optimiser"), n2: n(10.5, 3.2, "doc", "Prompt v4", "", { tag: { text: "+6 points", tone: "good" } }) },
      edges: [e("pr", "ev"), e("ev", "o"), e("o", "n2")], flows: [f(["pr", "ev", "o", "n2"], "event", 0.6)] },
      [["Score", "71% → 77%", "good"]],
      { see: "Prompt v3 is scored on 200 test cases. The optimiser reads the failures and suggests changes, giving Prompt v4. It is kept only because the score rose by 6 points; otherwise it would be thrown away.",
        tip: "Score candidates on cases the optimiser never saw, or it will overfit to the eval set." }],
    ["concept", "Fine-tune from traces", "Collect runs that succeeded, filter them carefully, and train a smaller model to copy them. Pairs of good and bad runs teach preferences.", {
      nodes: { tr: n(0, 3.2, "data", "Run traces", "10k runs"), fi: n(3.5, 3.2, "object", "Keep good ones", "", { icon: "filter" }), g: n(7, 3.2, "gpu", "Fine-tune"), s: n(10.5, 3.2, "llm", "Small model") },
      edges: [e("tr", "fi"), e("fi", "g"), e("g", "s")], flows: [f(["tr", "fi", "g", "s"], "write", 0.6)] },
      [["Kept", "2,300 runs"], ["Cost per task", "−70%", "good"]],
      { see: "Ten thousand run traces go through a filter that keeps only good, reviewed ones. Those train a smaller model, which then does the same job much more cheaply. This is the heaviest kind of learning and the slowest to undo." }],
    ["problem", "Bad lessons stick", "A wrong lesson (\"always pick the cheapest\") or an injected one from a malicious page spreads to every future run.", {
      nodes: { w: n(0, 3.2, "doc", "Web page", "", { state: "warn", tag: { text: "hidden prompt", tone: "bad" } }), m: n(4, 3.2, "vector", "Lessons", "", { state: "warn" }), g: n(8, 3.2, "model", "Review gate", "", { icon: "shield", tag: { text: "blocked", tone: "good" } }) },
      edges: [e("w", "m"), e("m", "g")], flows: [f(["w", "m", "g"], "fail", 0.5)] },
      { see: "Text hidden in a web page tries to write itself into memory as a lesson (red dots). A Review gate checks new lessons before they become active. Other guards: record the source, let lessons expire, test on evals, and keep a way to roll back.",
        tip: "Never let content the agent read (pages, emails, files) write to memory without a check." }],
    ["insight", "Climb the ladder slowly", "Start with the cheapest, most reversible change: memory, then skills, then prompts, and fine-tuning last.", {
      nodes: { a: n(0, 3.2, "vector", "Memory", "minutes"), b: n(3.2, 3.2, "registry", "Skills", "hours"), c: n(6.4, 3.2, "doc", "Prompt", "days"), d: n(9.6, 3.2, "gpu", "Fine-tune", "weeks") },
      edges: [e("a", "b"), e("b", "c"), e("c", "d")], flows: [f(["a", "b", "c", "d"], "event", 0.4)] },
      { see: "Four ways to adapt, from left (fast, easy to undo) to right (slow, hard to undo). Reflection produces the lessons, goal monitoring supplies outcome signals, and a human approves what gets learned.",
        tip: "Interview tip: when asked how an agent improves, start with memory and evals before mentioning fine-tuning." }],
  ], "Advanced");

  // ================================================================ PRIORITIZATION
  {
    const q = {
      nodes: { i: n(0, 3.2, "doc", "New tasks", "", { count: 3 }), s: n(3.5, 3.2, "model", "Scorer", "", { icon: "gauge" }), q: n(7, 3.2, "queue", "Priority queue"), a: n(10.5, 3.2, "agent", "Ops agent") },
      edges: [e("i", "s"), e("s", "q"), e("q", "a")],
      flows: [f(["i", "s", "q", "a"], "event", 0.7)],
    };
    BP.L("prioritization", "Decide what the agent works on next by urgency, value, effort and dependencies, and re-decide as things change.", [
      ["problem", "First come, first served", "A travel-ops agent handles tasks in arrival order. A cancelled flight for a guest leaving in 3 hours waits behind brochure edits.", {
        nodes: { i: n(0, 3.2, "doc", "Tasks", "", { count: 3 }), q: n(4, 3.2, "queue", "FIFO queue"), a: n(8, 3.2, "agent", "Ops agent", "", { tag: { text: "on brochure", tone: "warn" } }) },
        edges: [e("i", "q"), e("q", "a")], flows: [f(["i", "q", "a"], "slow", 0.7)],
        panel: p("Queue order", "list", "1 brochure edit", "2 visa reminder", "3 refund ₹8,000", "! 4 flight cancelled, 3 h") },
        { see: "Tasks enter a plain first-in, first-out queue. The panel shows the order: the urgent cancelled flight is last. The agent is busy with a brochure while a guest is about to be stranded." }],
      ["concept", "Score every task", "Rate each task on urgency, value and effort, and sort by the score. The agent always takes the top task.",
        W(q, { panel: p("Scores", "gauge", "~ flight cancelled   9.1", "  refund ₹8,000      6.4", "  visa reminder      4.0", "# brochure edit      1.2") }),
        [["Score", "3·urgency + 2·value − effort"]],
        { see: "New tasks pass through a Scorer before the queue. The panel shows the resulting order: the cancelled flight now jumps to the top with 9.1. The agent pulls from the front of a priority queue.",
          tip: "Write the reason with each score (\"departs in 3 h\"). It makes the ranking auditable." }],
      ["concept", "Rules plus judgement", "Hard facts go through rules: departure within 4 hours means top priority. Fuzzy value, like how upset a customer sounds, can come from an LLM.",
        W(q, { nodes: { s: { label: "Rules + LLM", tag: { text: "P0: < 4 h", tone: "bad" } } } }),
        { see: "The Scorer is now a mix: rules set firm floors (anything departing within 4 hours is P0) and a model reads the message to judge things rules can't, such as tone or business value. Rules win when they disagree.",
          tip: "Don't let the LLM override safety or deadline rules. Use it only to break ties and fill gaps." }],
      ["concept", "Respect dependencies", "Some tasks can't start yet. Booking the hotel needs the new flight dates. Only tasks whose inputs are ready can be picked.", {
        nodes: { fl: n(0, 2, "object", "Rebook flight", "", { icon: "rocket", tag: { text: "ready", tone: "good" } }), ho: n(4, 2, "object", "Move hotel", "", { icon: "package", tag: { text: "blocked", tone: "warn" } }), em: n(8, 2, "mail", "Email guest", "", { tag: { text: "blocked", tone: "warn" } }), vi: n(0, 5, "doc", "Visa reminder", "", { tag: { text: "ready", tone: "good" } }) },
        edges: [e("fl", "ho"), e("ho", "em")], flows: [f(["fl", "ho", "em"], "event", 0.5)] },
        { see: "Rebook flight → Move hotel → Email guest form a chain, so only the first is ready. The visa reminder has no dependencies and is also ready. Among ready tasks, the highest score goes first.",
          tip: "This is a topological sort with priorities: the same idea build systems and job schedulers use." }],
      ["concept", "Re-prioritise on events", "When something new happens, re-score. A strike announcement can push ten bookings to the top. Switch tasks only at safe checkpoints.",
        W(q, { nodes: { ev: n(3.5, 0.8, "event", "Airline strike"), q: { state: "warn", tag: { text: "re-ranked", tone: "warn" } } }, edges: [...q.edges, e("ev", "q")], flows: [f(["ev", "q", "a"], "event", 1), f(["i", "s", "q"], "event", 0.5)] }),
        { see: "An Airline strike event arrives (orange) and triggers a re-rank of the queue. Affected bookings move up. The agent finishes its current step first, then picks the new top task.",
          tip: "Don't interrupt an agent mid-payment. Pre-empt only between steps that are safe to pause." }],
      ["problem", "Starvation and thrashing", "Low tasks may never run, and constant re-ranking means nothing finishes. Add aging so waiting tasks rise, and re-rank only on real changes.",
        W(q, { nodes: { i: { tag: { text: "waiting 3 days", tone: "bad" } } }, panel: code("score = base(t)", "  + 0.2 * hours_waiting", "ready = [t for t in queue", "         if deps_done(t)]", "run(max(ready, key=score))") }),
        { see: "One task has been waiting three days because something more urgent always arrived. The code in the panel adds aging: every hour waiting raises a task's score, so it eventually reaches the top. Only ready tasks are eligible.",
          tip: "Thrashing sign: lots of tasks started, few finished. Limit how many can be in progress at once." }],
      ["insight", "Where it fits", "Prioritization picks the next sub-goal or plan step. It also decides where to spend expensive models and human attention.",
        W(q, { nodes: { h: n(10.5, 0.8, "user", "Ops lead") }, edges: [...q.edges, e("h", "s", "async")], panel: p("Use it when", "list", "~ many tasks, limited capacity", "~ deadlines differ", "! one task at a time? skip", "# people set the policy,", "#   the agent applies it") }),
        { see: "An Ops lead now connects to the Scorer: people set the scoring policy, the agent applies it all day. Prioritization works with goal monitoring (which sub-goal next), planning (step order) and cost control (big models for top tasks)." }],
    ], "Intermediate");
  }

  // ================================================================ EXPLORATION AND DISCOVERY
  {
    const loop = {
      nodes: { a: n(0, 3.2, "agent", "Research agent"), s: n(4, 1, "search", "Search & read"), nt: n(8, 3.2, "doc", "Notes", "findings"), qq: n(4, 5.4, "queue", "Open questions") },
      edges: [e("a", "s"), e("s", "nt"), e("nt", "qq"), e("qq", "a")],
      flows: [f(["a", "s", "nt", "qq", "a"], "event", 0.6)],
    };
    BP.L("exploration", "Open-ended discovery: agents that ask their own questions, form hypotheses and test them safely.", [
      ["context", "No known path", "\"Find new destinations our customers would love\" has no fixed steps. The agent must decide what to look at as it learns.", {
        nodes: { a: n(0, 3.2, "agent", "Research agent"), x: n(4.5, 1, "object", "Reviews?", "", { icon: "search", state: "idle" }), y: n(4.5, 3.2, "object", "Booking data?", "", { icon: "chart", state: "idle" }), z: n(4.5, 5.4, "object", "Flight routes?", "", { icon: "globe", state: "idle" }) },
        edges: [e("a", "x", "async"), e("a", "y", "async"), e("a", "z", "async")], flows: [] },
        { see: "The agent faces several directions it could look in, all grey because none has been explored yet. Unlike a workflow, nobody can write the steps in advance; the next step depends on what the last one found.",
          tip: "Exploration is the opposite of exploitation: you spend effort to learn, not to finish fast." }],
      ["concept", "The research loop", "Search and read, write down findings, turn gaps into new questions, pick the next question, repeat.", loop,
        { see: "Dots travel around a loop: the agent searches, findings land in Notes, gaps become Open questions, and the agent picks the next one. The notes are the agent's growing memory of what it has learned so far.",
          tip: "\"Deep research\" features in chat assistants run this loop for many minutes and dozens of searches." }],
      ["concept", "Generate hypotheses", "Propose several possible explanations or ideas, then rank them by how likely and how cheap they are to test.",
        W(loop, { nodes: { nt: { label: "Hypotheses", sub: "ranked" } }, panel: p("Hypotheses", "bulb", "~ 0.7 families want direct", "      short-haul flights", "  0.5 monsoon trips are cheap", "# 0.2 people want ski trips") }),
        { see: "The Notes node now holds ranked hypotheses (panel). The top one, that families want direct short-haul flights, is both likely and easy to test against booking data, so it goes first.",
          tip: "Ask for many diverse ideas first, then judge. Generating and judging in one step narrows the ideas too early." }],
      ["concept", "Test in a sandbox", "Run experiments where they can't hurt anything: code in a sandbox, queries on a copy of the data, a trial on 1% of users.", {
        nodes: { a: n(0, 3.2, "agent", "Research agent"), sb: n(4, 3.2, "sandbox", "Sandbox", "copy of data"), r: n(8, 3.2, "object", "Result", "", { icon: "chart", tag: { text: "+18% direct", tone: "good" } }), p1: n(4, 0.8, "db", "Production DB", "", { state: "idle" }) },
        edges: [e("a", "sb"), e("sb", "r"), e("a", "p1", "cut")], flows: [f(["a", "sb", "r"], "event", 0.6)] },
        { see: "The agent runs its analysis in a Sandbox on a copy of the data; the link to the Production DB is cut. The result supports the hypothesis: direct-flight packages convert 18% better.",
          tip: "Give exploring agents read-only access by default. Discovery needs freedom, but not write access." }],
      ["tradeoff", "Explore or exploit", "Spend most effort deepening the best lead and some on new directions. Skip ideas too similar to what you've already seen.", {
        nodes: { a: n(0, 3.2, "agent", "Research agent"), b: n(4.5, 1.4, "object", "Best lead", "", { icon: "target", util: 0.8 }), c: n(4.5, 5, "object", "New directions", "", { icon: "globe", util: 0.2 }) },
        edges: [e("a", "b"), e("a", "c")], flows: [f(["a", "b"], "event", 1), f(["a", "c"], "event", 0.3)] },
        [["Exploit", "80%"], ["Explore", "20%"]],
        { see: "Most dots go to the Best lead and a few to New directions; the bars show the 80/20 split. Too much exploiting misses better ideas; too much exploring never goes deep. Measuring how different a new idea is (embedding distance) helps avoid going over old ground.",
          tip: "This is the multi-armed bandit problem. Methods like UCB give unexplored options a bonus." }],
      ["concept", "Code shape", "Keep a frontier of open questions with scores, a notes store, and a budget. Pop the most promising question, investigate, push new ones.",
        W(loop, { panel: code("frontier = [root_question]", "while frontier and budget:", "  q = pop_best(frontier)", "  facts = investigate(q)", "  frontier += follow_ups(facts)") }),
        { see: "The research loop with its code in the panel. The frontier is just a priority queue of questions, so prioritization does the choosing. The budget check means the loop always ends." }],
      ["problem", "Rabbit holes", "Agents chase one thread too deep, report findings they never verified, or only look for evidence that agrees with them.",
        W(loop, { nodes: { s: { state: "hot", tag: { text: "depth 14", tone: "bad" } }, nt: { state: "warn", tag: { text: "no source", tone: "bad" } } } }),
        { see: "Search is overheating at depth 14 on one thread, and the notes are tagged \"no source\". Fixes: a budget per branch, a citation for every claim, a reviewer agent that tries to disprove findings, and a human check before acting on them.",
          tip: "Ask the agent to look for evidence against its top hypothesis. It is the cheapest guard against confirmation bias." }],
      ["insight", "When to explore", "Use it for research, idea finding and debugging unknowns. Don't use it when the steps are known; it is slower and costlier than a workflow.", {
        nodes: { a: n(0, 3.2, "agent", "Explorer"), r: n(4, 1, "model", "Reviewer", "", { icon: "check" }), m: n(4, 5.4, "vector", "Notes memory"), h: n(8, 3.2, "user", "Human", "", { tag: { text: "approves", tone: "good" } }) },
        edges: [e("a", "r"), e("a", "m"), e("r", "h"), e("m", "h", "async")], flows: [f(["a", "r", "h"], "event", 0.5), f(["a", "m"], "write", 0.5)] },
        { see: "A full exploring setup: the Explorer writes to a Notes memory, a Reviewer checks its claims (reflection), and a Human approves before anything is acted on. Prioritization chooses questions and a budget keeps cost bounded." }],
    ], "Advanced");
  }

  // ================================================================ EXCEPTION HANDLING AND RECOVERY
  {
    const call = {
      nodes: { a: n(0, 3.2, "agent", "Trip agent"), api: n(4.5, 3.2, "server", "Flights API"), l: n(9, 3.2, "doc", "Result") },
      edges: [e("a", "api"), e("api", "l")],
      flows: [f(["a", "api", "l"], "req", 0.7)],
    };
    BP.L("exception-handling", "Agents call flaky tools many times per task. Plan for errors: classify, retry, fall back, checkpoint and escalate.", [
      ["problem", "Something always fails", "Each API call fails 2% of the time. A booking needs 30 calls, so almost half of all runs hit at least one error.",
        W(call, { nodes: { api: { state: "down" } }, flows: [f(["a", "api"], "fail", 0.8)] }),
        [["Per call", "2% fail"], ["Per 30-call run", "1 − 0.98³⁰ ≈ 45%", "bad"]],
        { see: "The Flights API is cracked and the request dots turn red. A small failure rate per call becomes a large one per run because agents make so many calls. Without handling, the agent either crashes or makes up an answer.",
          tip: "Models sometimes \"fill in\" a failed tool result with an invented one. Always surface errors explicitly." }],
      ["concept", "Classify the error", "Different errors need different responses: retry the temporary ones, fix the input for bad requests, replan for business failures.",
        W(call, { nodes: { api: { state: "warn" } }, panel: p("Error → action", "alert", "timeout, 503, 429 → retry", "400 bad args → fix input", "bad JSON → re-ask model", "sold out → replan", "! 401 auth → stop, alert") }),
        { see: "The panel maps error types to actions. Retrying a 400 just fails again, and retrying a 401 can lock an account. Only temporary errors (timeouts, overload, rate limits) deserve a retry." }],
      ["fix", "Retry with backoff", "Wait 1 s, then 2 s, then 4 s, plus a little randomness, and give up after 3 tries. For writes like payments, send an idempotency key.",
        W(call, { nodes: { api: { state: "warn", tag: { text: "try 3 of 3", tone: "warn" } } }, flows: [f(["a", "api"], "fail", 0.4), f(["a", "api", "l"], "req", 0.6)] }),
        [["Waits", "1 s · 2 s · 4 s"], ["Success after retry", "99.9%", "good"]],
        { see: "Some calls fail (red) and are retried until one succeeds (orange reaching Result). The growing waits stop a struggling server from being hammered, and the random jitter stops all clients retrying at the same instant.",
          tip: "An idempotency key lets the server recognise a retried payment, so a timeout never charges Ana twice." }],
      ["fix", "Show the model the error", "For bad arguments, return the error message as the tool result. The model reads \"date must be YYYY-MM-DD\" and fixes its own call.",
        W(call, { nodes: { api: { tag: { text: "400: bad date", tone: "bad" } } }, flows: [f(["a", "api"], "req", 0.6), f(["api", "a"], "fail", 0.5)] }),
        { see: "The API rejects the call and the error text goes back to the agent (red dots on the arrow). The model treats it like any other tool result and tries again with a correct date. Clear, specific error messages make this work far better.",
          tip: "Cap self-correction at 2–3 attempts so a confused model can't loop forever." }],
      ["fix", "Fallbacks and degrading", "If the main provider is down, switch to a backup. If nothing works, give a reduced answer with a clear label rather than none.", {
        nodes: { a: n(0, 3.2, "agent", "Trip agent"), p1: n(4.5, 1, "server", "Main API", "", { state: "down" }), p2: n(4.5, 5.4, "server", "Backup API"), c: n(9, 3.2, "cache", "Cached prices", "", { tag: { text: "as of 2 h ago", tone: "warn" } }) },
        edges: [e("a", "p1", "cut"), e("a", "p2"), e("a", "c", "async")], flows: [f(["a", "p2"], "req", 0.7, { back: true })] },
        { see: "The Main API is down and its link is cut; requests go to the Backup API instead. If that failed too, the agent could show Cached prices, honestly labelled \"as of 2 h ago\". The same idea applies to models: fall back to another provider.",
          tip: "A circuit breaker stops calling a provider that keeps failing, and checks again after a cool-down." }],
      ["fix", "Checkpoint and resume", "Save the run's state after every step. If the process crashes at step 7, resume at step 7, not step 1, and never repeat a payment.", {
        nodes: { s1: n(0, 2, "object", "Search", "", { icon: "check", tag: { text: "saved", tone: "good" } }), s2: n(3.5, 2, "object", "Hold hotel", "", { icon: "check", tag: { text: "saved", tone: "good" } }), s3: n(7, 2, "payment", "Pay", "", { state: "down", tag: { text: "crashed", tone: "bad" } }), db: n(3.5, 5, "db", "Run state") },
        edges: [e("s1", "s2"), e("s2", "s3"), e("s1", "db", "async"), e("s2", "db", "async"), e("db", "s3", { label: "resume", arrow: true })],
        flows: [f(["s1", "db"], "write", 0.4), f(["s2", "db"], "write", 0.4), f(["db", "s3"], "event", 0.5)] },
        { see: "Search and Hold hotel each wrote their result to Run state (purple). The Pay step crashed. On restart the run reads its saved state and continues at Pay, without searching or holding the hotel again.",
          tip: "Durable-execution engines like Temporal or similar workflow tools do this checkpointing for you." }],
      ["fix", "Undo and escalate", "If the flight fails after the hotel was booked, cancel the hotel (a compensating step), then hand the case to a person with the full history.", {
        nodes: { f1: n(0, 3.2, "server", "Book flight", "", { state: "down" }), h: n(4, 3.2, "object", "Cancel hotel", "", { icon: "refresh", tag: { text: "compensate", tone: "warn" } }), p1: n(8, 3.2, "user", "Support agent", "", { tag: { text: "with history", tone: "good" } }) },
        edges: [e("f1", "h"), e("h", "p1")], flows: [f(["f1", "h", "p1"], "event", 0.6)] },
        { see: "Booking the flight failed for good, so the agent undoes the earlier hotel booking, then escalates to a human Support agent with everything tried so far. This is the saga pattern applied to an agent.",
          tip: "Escalate early for money, safety or angry customers. Retrying is not always the kind choice." }],
      ["insight", "Put it together", "One wrapper around every tool call applies these rules. Goal monitoring spots stuck runs; humans handle what code can't.",
        W(call, { panel: code("try: r = call(tool, args)", "except Temporary: backoff()", "except BadArgs as e:", "  return show_model(e)", "except Fatal: save(); escalate()") }),
        { see: "The normal call path with the shared error wrapper in the panel. Every tool goes through it, so handling is consistent. Track retry and fallback rates on a dashboard: a rising retry rate is an early warning.",
          tip: "Retries cost tokens and time too. Count them against the run's budget." }],
    ], "Intermediate");
  }

  // ================================================================ HUMAN IN THE LOOP
  {
    const base = {
      nodes: { a: n(0, 3.2, "agent", "Agent"), q: n(3.5, 3.2, "queue", "Approval inbox"), h: n(7, 3.2, "user", "Reviewer"), x: n(10.5, 3.2, "payment", "Refund ₹4,000") },
      edges: [e("a", "q"), e("q", "h"), e("h", "x")], flows: [f(["a", "q", "h"], "event", 0.6), f(["h", "x"], "write", 0.4)],
    };
    BP.L("human-in-the-loop", "Bring people in exactly where judgement, risk or ambiguity needs them, and make their part fast.", [
      ["concept", "Approve before acting", "Before a risky or irreversible step, the agent pauses and waits for a person to say yes.", base,
        { see: "The agent proposes a ₹4,000 refund but can't pay it directly. The request waits in an Approval inbox (blue dots) until a Reviewer approves it; only then does the payment go through (purple).",
          tip: "Good candidates: money, deleting data, emails to customers, anything you can't take back." }],
      ["concept", "Edit, not just approve", "Let the reviewer change the proposal in place. The agent continues from the edited version.",
        W(base, { nodes: { h: { tag: { text: "edited amount", tone: "plain" } }, x: { label: "Refund ₹3,200" } } }),
        { see: "The reviewer changed the amount from ₹4,000 to ₹3,200 before approving. The agent carries on with the corrected value, so a small fix doesn't mean a full rejection and restart.",
          tip: "Edits are excellent training data: they show exactly what the agent got wrong." }],
      ["concept", "Ask when unsure", "If a required detail is missing or confidence is low, ask a short question instead of guessing.", {
        nodes: { a: n(0, 3.2, "agent", "Agent", "", { tag: { text: "which booking?", tone: "warn" } }), u: n(5, 3.2, "user", "Ana") },
        edges: [e("a", "u")], flows: [f(["a", "u"], "event", 0.6, { back: true })] },
        { see: "Ana has two bookings, so the agent asks which one she means before changing anything. One quick question is cheaper than cancelling the wrong trip.",
          tip: "Offer choices (\"Goa, 12 Mar or Delhi, 20 Apr?\") rather than open questions. Users answer faster." }],
      ["concept", "Gate by risk", "Not everything needs a person. Set tiers by amount, reversibility and the agent's confidence.",
        W(base, { panel: p("Gates", "shield", "~ < ₹500: automatic", "₹500–5,000: one reviewer", "! > ₹5,000: two reviewers", "! low confidence: review") }),
        { see: "The panel shows a tiered policy. Small refunds go straight through, medium ones need one reviewer, large ones need two. Low confidence sends anything to review regardless of amount." }],
      ["concept", "Pause and resume", "A person may answer hours later. Save the run's state, free the worker, and resume when the decision arrives.",
        W(base, { nodes: { s: n(3.5, 5.6, "db", "Saved run") }, edges: [...base.edges, e("q", "s", "async")], panel: code("if risk(action) > LIMIT:", "  id = save_state(run)", "  notify(reviewer, card)", "  return PAUSED", "# later: resume(id, decision)") }),
        { see: "The inbox now writes the paused run to a Saved run store. Nothing waits in memory, so a restart or deploy loses nothing. The code panel shows the shape: save, notify, return; resume when the reviewer decides.",
          tip: "Set a deadline. If nobody answers in 24 hours, reject safely or escalate, so runs don't wait forever." }],
      ["concept", "Design for the reviewer", "Show what will happen, why, the evidence and a one-click approve, edit or reject. A good card takes 10 seconds to judge.",
        W(base, { nodes: { h: { tag: { text: "10 s per card", tone: "good" } } }, panel: p("Review card", "check", "Refund ₹4,000 · order A81", "why: item arrived damaged", "evidence: photo, policy 4.2", "~ [Approve] [Edit] [Reject]") }),
        { see: "The panel shows what the reviewer sees: the action, the reason, the evidence and three buttons. Without context, reviewers either open five tabs or approve blindly. Both defeat the point.",
          tip: "Group similar requests so a reviewer can work through them quickly." }],
      ["tradeoff", "Rubber stamps and backlogs", "Review too much and people approve without looking, or the inbox piles up. Measure approval rates and adjust the gates.",
        W(base, { nodes: { q: { state: "hot", tag: { text: "212 waiting", tone: "bad" } }, h: { state: "warn" } } }),
        [["Approved", "99.6%", "warn"], ["Wait", "6 h", "bad"]],
        { see: "The inbox is overheating with 212 requests and the reviewer is overloaded. A 99.6% approval rate suggests the gate is too strict: raise the automatic limit and keep random spot checks instead.",
          tip: "Automation bias is real: people tend to trust a confident machine. Hide the agent's recommendation in some audits." }],
      ["insight", "How it combines", "People act as approvers, critics and teachers. Their edits feed learning, and escalation handles what recovery can't.", {
        nodes: { a: n(0, 3.2, "agent", "Agent"), h: n(4.5, 3.2, "user", "Reviewer"), m: n(9, 1, "vector", "Lessons"), x: n(9, 5.4, "payment", "Action") },
        edges: [e("a", "h"), e("h", "m"), e("h", "x")], flows: [f(["a", "h", "x"], "event", 0.6), f(["h", "m"], "write", 0.4)] },
        { see: "Each review decision does two jobs: it lets the action through and it records a lesson (purple) the agent can learn from. Over time, fewer cases need a person." }],
    ], "Intermediate");
  }

  // ================================================================ RESOURCE-AWARE OPTIMIZATION
  {
    const r = {
      nodes: { a: n(0, 3.2, "agent", "Trip agent"), rt: n(3.5, 3.2, "gateway", "Model router", "", { icon: "route" }), s: n(7, 1, "llm", "Small model", "$0.10 / M"), l: n(7, 5.4, "llm", "Large model", "$5 / M") },
      edges: [e("a", "rt"), e("rt", "s"), e("rt", "l")],
      flows: [f(["a", "rt", "s"], "token", 1, { back: true }), f(["a", "rt", "l"], "token", 0.3, { back: true })],
    };
    BP.L("resource-aware", "Keep agents fast and affordable: budgets, the right model for each step, caching, trimming and stopping early.", [
      ["problem", "The bill grows quietly", "A 20-step run that re-sends 30,000 tokens of history to the largest model each step costs far more than anyone expected.", {
        nodes: { a: n(0, 3.2, "agent", "Trip agent", "", { tag: { text: "20 steps", tone: "warn" } }), l: n(4.5, 3.2, "llm", "Large model", "", { state: "hot" }), b: n(9, 3.2, "payment", "Bill", "", { tag: { text: "$1.20 / run", tone: "bad" } }) },
        edges: [e("a", "l"), e("l", "b")], flows: [f(["a", "l"], "token", 1.4, { back: true }), f(["l", "b"], "slow", 0.5)] },
        [["Tokens", "600k / run", "bad"], ["Time", "40 s", "bad"]],
        { see: "Every step sends the whole growing history to the large model (dense purple dots), and it overheats. 20 steps × 30k tokens is 600k tokens per run. At 50,000 runs a day, that is a serious bill.",
          tip: "Input tokens usually dominate agent costs, because the history is re-sent on every step." }],
      ["concept", "Set budgets", "Give each run limits on tokens, money, time and tool calls. A meter tracks spend and the agent sees what's left.", {
        nodes: { a: n(0, 3.2, "agent", "Trip agent"), m: n(4.5, 3.2, "monitor", "Budget meter", "", { util: 0.55 }), l: n(9, 3.2, "llm", "Models") },
        edges: [e("a", "m"), e("m", "l")], flows: [f(["a", "m", "l"], "token", 0.8, { back: true })],
        panel: p("Per-run budget", "gauge", "tokens   120k  (55% used)", "money    $0.25", "time     20 s", "~ tool calls  15") },
        { see: "Every model call passes through a Budget meter, whose bar shows 55% used. When it gets close to the limit, the agent is told to wrap up, and at the limit code stops it.",
          tip: "Budgets belong in code. A prompt saying \"be efficient\" is not a limit." }],
      ["concept", "Small model first", "Send easy steps (classify, extract, format) to a small, cheap model and only hard reasoning to the large one. Escalate if the small one isn't confident.", r,
        [["Steps on small", "80%", "good"], ["Cost", "−65%", "good"]],
        { see: "The Model router sends most traffic (the busy upper stream) to the small model at $0.10 per million tokens. Only a trickle goes to the large model at $5. If the small model's answer fails a check, the step is retried on the large one.",
          tip: "The same router idea as the Routing lesson, but choosing a model by difficulty rather than a specialist by topic." }],
      ["concept", "Cache what repeats", "Cache the fixed prompt prefix, repeated questions, and tool results like prices for a few minutes. Cache hits cost little and return fast.",
        W(r, { nodes: { c: n(3.5, 0.8, "cache", "Cache", "", { tag: { text: "62% hits", tone: "good" } }) }, edges: [...r.edges, e("a", "c")], flows: [f(["a", "c"], "req", 1.2, { back: true }), f(["a", "rt", "l"], "token", 0.3, { back: true })] }),
        { see: "A Cache now sits beside the router, and most requests come back from it quickly (orange). Three layers help: prompt caching for the long fixed system prompt and tool list, an answer cache for repeated questions, and a short-lived cache for tool results.",
          tip: "Put the parts that never change at the start of the prompt. Prompt caching only works on an identical prefix." }],
      ["concept", "Trim the context", "Summarise old turns, drop tool outputs you've already used, and retrieve only the documents this step needs.", {
        nodes: { h: n(0, 3.2, "doc", "Full history", "30k tokens", { state: "warn" }), t: n(4.5, 3.2, "llm", "Summarise + filter"), c: n(9, 3.2, "doc", "Working context", "6k tokens", { tag: { text: "−80%", tone: "good" } }) },
        edges: [e("h", "t"), e("t", "c")], flows: [f(["h", "t", "c"], "token", 0.8)] },
        { see: "A 30k-token history is squeezed into a 6k-token working context. Old turns become a short summary and raw search results are dropped once their facts are in the notes. Smaller context is cheaper, faster, and often more accurate.",
          tip: "Long contexts also hurt quality: models miss facts buried in the middle." }],
      ["concept", "Stop early", "Quit as soon as the answer is good enough: a confident first answer, two of three votes agreeing, or a short reply with a token cap.",
        W(r, { nodes: { s: { tag: { text: "confident: stop", tone: "good" } }, l: { state: "idle" } }, flows: [f(["a", "rt", "s"], "token", 1, { back: true })] }),
        { see: "The small model answered with high confidence, so the large model stays idle (grey). With voting, stop once two runs agree instead of always running five. Setting max_tokens stops wordy replies from running on." }],
      ["tradeoff", "Parallel or sequential", "Parallel is faster but pays for every branch. A sequential cascade is cheaper but slower. Pick by whether time or money is tighter.", {
        nodes: { p1: n(0, 1.4, "llm", "3 in parallel", "", { count: 3, tag: { text: "fast, 3× cost", tone: "warn" } }), s1: n(0, 5, "llm", "Small"), s2: n(4, 5, "llm", "Medium"), s3: n(8, 5, "llm", "Large", "", { state: "idle" }) },
        edges: [e("s1", "s2"), e("s2", "s3")], flows: [f(["s1", "s2"], "slow", 0.5)] },
        [["Parallel", "2 s · $0.03"], ["Cascade", "3.5 s · $0.01"]],
        { see: "Top: three models run at once and you pay for all three. Bottom: a cascade tries Small, then Medium, and only reaches Large (idle here) when needed. The cascade is a third of the cost but takes longer.",
          tip: "For a chat reply, latency usually wins. For a nightly batch job, cost usually wins." }],
      ["insight", "Measure, then cut", "Log tokens, cost and time per step, find the biggest spender, and fix that first. Check quality on evals after every saving.",
        W(r, { panel: code("m = SMALL if easy(step) else BIG", "if hit := cache.get(key): return hit", "ctx = trim(history, 6000)", "out = call(m, ctx, max_tokens=400)", "budget.charge(out.usage)") }),
        [["Cost / run", "$1.20 → $0.18", "good"], ["Time", "40 s → 9 s", "good"]],
        { see: "The router again, with a code shape that puts the techniques together: pick a model, check the cache, trim context, cap output, and charge the budget. Combined, they cut this run from $1.20 to $0.18.",
          tip: "A cheaper agent that fails more often is not cheaper. Watch the eval score alongside the bill." }],
    ], "Advanced");
  }
})();
