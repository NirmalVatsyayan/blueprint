/* Async and Events · When Things Fail · Many Services · Security · Shipping Safely. */
(() => {
  const { n, e, f, p } = BP.S, W = BP.S.with;

  // ================================================================ ASYNC
  {
    const sync = {
      nodes: { u: n(0, 3, "user", "Shopper"), web: n(3, 3, "server", "Web app", "", { util: 0.8, state: "warn" }), m: n(6, 3, "mail", "Email service", "slow") },
      edges: [e("u", "web"), e("web", "m")], flows: [f(["u", "web", "m"], "slow", 1, { back: true })],
    };
    const q = {
      nodes: { u: n(0, 3, "user", "Shopper"), web: n(2.8, 3, "server", "Web app", "", { util: 0.3 }), q: n(5.6, 3, "queue", "Queue"), w: n(8.4, 3, "worker", "Workers"), m: n(8.4, 5.4, "mail", "Email service") },
      edges: [e("u", "web"), e("web", "q"), e("q", "w"), e("w", "m")],
      flows: [f(["u", "web"], "req", 1.5, { back: true }), f(["web", "q"], "write", 1.5), f(["q", "w", "m"], "event", 1)],
    };
    BP.L("queues", "Do slow work later, in the background.", [
      ["problem", "Slow work inside the request", "The shopper waits while the app sends a confirmation email.", sync, [["Response", "3 s", "bad"]],
        { see: "The shopper's click (slow amber dots) goes to the Web app, which calls the Email service and waits for its answer. The web app's load bar is high because its threads sit idle, waiting on email.",
          tip: "Rule of thumb: if the user doesn't need the result to see the next page, it doesn't belong inside the request." }],
      ["fix", "Put it in a queue", "The app drops a message in a queue and answers at once. Workers send the email later.", q, [["Response", "50 ms", "good"]],
        { see: "The web app writes a small message (purple dots) into the Queue and replies straight away. Separately, Workers pull messages (blue dots) and talk to the Email service at their own pace.",
          tip: "Real examples: Amazon SQS, RabbitMQ, or a Redis list with Sidekiq or Celery workers." }],
      ["concept", "Absorb spikes", "A sale brings a burst. The queue holds the work; workers keep a steady pace.",
        W(q, { nodes: { q: { tag: { text: "12,000 waiting", tone: "warn" } } }, flows: [f(["u", "web"], "req", 4, { back: true }), f(["web", "q"], "write", 4), f(["q", "w", "m"], "event", 1)] }), [["Waiting", "12,000", "warn"]],
        { see: "Many more purple dots now enter the queue than blue dots leave it, so a backlog builds up. Nothing crashes: the email provider still sees the same steady rate." }],
      ["fix", "Add workers", "More workers drain the queue faster. Scale them on queue length.",
        W(q, { nodes: { w: { count: 4 }, q: { tag: { text: "drained", tone: "good" } } }, flows: [f(["u", "web"], "req", 4, { back: true }), f(["web", "q"], "write", 4), f(["q", "w", "m"], "event", 4)] }), [["Waiting", "0", "good"]],
        { see: "The Workers box is now a stack of four copies, and blue dots leave the queue as fast as purple ones arrive. The backlog tag reads \"drained\".",
          tip: "Autoscale workers on queue depth or on the age of the oldest message, not on CPU. Age is what users actually feel." }],
      ["concept", "Acknowledge when done", "A worker takes a message, does the job, then confirms. If it crashes first, the message comes back.",
        W(q, { nodes: { w: { state: "down", tag: { text: "crashed mid-job", tone: "bad" } }, q: { tag: { text: "hidden 30 s", tone: "warn" } } }, flows: [f(["u", "web"], "req", 1.5, { back: true }), f(["web", "q"], "write", 1.5), f(["q", "w"], "fail", 0.5)],
          panel: p("Acknowledge", "check", "1 worker takes a message", "2 queue hides it for 30 s", "~ 3 done → ack → deleted", "! no ack → it reappears") }),
        { see: "A worker crashed (red dot) halfway through a job. The queue had only hidden that message, not deleted it, so after 30 seconds another worker will pick it up again.",
          tip: "In SQS this is the visibility timeout. Set it longer than your slowest normal job, or a slow job gets handed to a second worker." }],
      ["concept", "Delivered at least once", "Because of retries, a message can arrive twice. Make handlers safe to repeat.",
        W(q, { panel: p("Idempotent handler", "check", "got: send email #81", "seen #81 already?", "~ yes → skip", "~ no → send, then record #81") }),
        { see: "The flow looks normal, but some blue dots are repeats of jobs a crashed worker had already half done. The handler checks a record of finished job ids before acting.",
          tip: "Interview tip: when you add a queue, say \"at-least-once, so the consumer is idempotent\". It shows you know the catch." }],
      ["problem", "A message that always fails", "Retry a few times, then park it in a dead-letter queue so it doesn't block the rest.",
        W(q, { nodes: { dl: n(5.6, 5.4, "queue", "Dead letters", "", { tint: "rose" }) }, edges: [...q.edges, e("w", "dl", "async")], flows: [...q.flows, f(["q", "w", "dl"], "fail", 0.3)] }),
        { see: "Most blue dots still reach the Email service. The rare red dot is a broken message (say, a bad address); after 5 tries it moves to Dead letters, where a person can inspect it.",
          tip: "Alert when the dead-letter queue grows. A silent DLQ is just a place where orders quietly disappear." }],
    ]);
  }
  {
    const direct = {
      nodes: { o: n(0, 3, "service", "Orders", "", { util: 0.85, state: "warn" }), m: n(5, 0.8, "mail", "Email"), i: n(5, 3, "service", "Inventory"), a: n(5, 5.2, "service", "Analytics", "", { state: "down" }) },
      edges: [e("o", "m"), e("o", "i"), e("o", "a", "cut")], flows: [f(["o", "m"], "req", 1, { back: true }), f(["o", "i"], "req", 1, { back: true }), f(["o", "a"], "fail", 1)],
    };
    const topic = {
      nodes: { o: n(0, 3, "service", "Orders"), t: n(3.4, 3, "stream", "order-placed", "topic"), m: n(7, 0.8, "mail", "Email"), i: n(7, 3, "service", "Inventory"), a: n(7, 5.2, "service", "Analytics") },
      edges: [e("o", "t"), e("t", "m", "async"), e("t", "i", "async"), e("t", "a", "async")],
      flows: [f(["o", "t"], "write", 1), f(["t", "m"], "event", 1), f(["t", "i"], "event", 1), f(["t", "a"], "event", 1)],
    };
    BP.L("pubsub", "Announce an event once; anyone can listen.", [
      ["problem", "Calling everyone yourself", "Orders calls three services. If Analytics is down, placing an order fails.", direct, [["Orders failing", "yes", "bad"]],
        { see: "Orders sends a request (orange dots) to Email, Inventory and Analytics and waits for every reply. The link to Analytics is broken (red), so the whole order fails even though Analytics isn't essential." }],
      ["fix", "Publish an event", "Orders publishes \"order placed\" once. Each service subscribes and reacts on its own.", topic, [["Orders failing", "no", "good"]],
        { see: "Orders writes one event (purple) to the order-placed topic and is done. The topic hands a copy (blue) to each subscriber over dashed, asynchronous links.",
          tip: "Real examples: Kafka, Google Pub/Sub, Amazon SNS, or Redis Pub/Sub for lightweight cases." }],
      ["concept", "Add listeners freely", "A new fraud check subscribes. Orders doesn't change at all.",
        W(topic, { nodes: { fr: n(10.4, 3, "service", "Fraud check", "new") }, edges: [...topic.edges, e("t", "fr", "async")], flows: [...topic.flows, f(["t", "fr"], "event", 1)] }),
        { see: "Fraud check appears on the right with its own dashed link from the topic. Nothing on the Orders side changed: no new code, no new deploy.",
          tip: "This is the main reason teams adopt events: the producer doesn't need to know who is listening." }],
      ["concept", "Queue vs topic", "A queue gives each message to one worker. A topic gives it to every subscriber.",
        W(topic, { panel: p("Delivery", "split", "queue → one worker", "topic → every subscriber", "~ topic + groups → both") }),
        { see: "Each of the three services gets its own copy of every event. If Inventory ran 5 copies, those 5 would share Inventory's copy like a queue.",
          tip: "Kafka calls this a consumer group: each group sees every event, and within a group each event goes to one member." }],
      ["concept", "Each listener has its own pace", "Every subscriber tracks how far it has read. A slow one falls behind without slowing the others.",
        W(topic, { nodes: { a: { state: "warn", tag: { text: "10 min behind", tone: "warn" } } }, flows: [f(["o", "t"], "write", 1), f(["t", "m"], "event", 1), f(["t", "i"], "event", 1), f(["t", "a"], "slow", 0.4)],
          panel: p("Read position", "list", "Email      #9,120", "Inventory  #9,120", "! Analytics  #6,400") }),
        { see: "Analytics now reads slowly (amber dots) and its tag shows it is 10 minutes behind. Email and Inventory carry on at full speed, because each one keeps its own read position." }],
      ["concept", "Keep the history", "Event logs like Kafka keep events for days, so a new service can replay the past.",
        W(topic, { nodes: { t: { label: "Event log", sub: "kept 7 days" } }, panel: p("Replay", "replay", "new service starts", "~ reads events from day 1") }),
        { see: "The topic is now an event log that keeps events for 7 days instead of deleting them on delivery. A brand-new service can start from the oldest event and catch up.",
          tip: "Replay is also how you fix bugs: deploy the fix, rewind the consumer, and reprocess." }],
      ["tradeoff", "Events have costs", "Nobody replies, so Orders can't know if the email went out. Flows get harder to follow and debug.",
        W(topic, { panel: p("Watch out", "alert", "! no reply from listeners", "! harder to trace a flow", "~ version the event schema", "~ pass a trace id along") }),
        { see: "The arrows only go one way, away from Orders. That decoupling is the point, but it means you need tracing and a clear event format to know what happened.",
          tip: "Interview tip: use a direct call when you need an answer now (is the card valid?), and an event when you're just announcing a fact." }],
    ], "Intermediate");
  }
  {
    const batch = {
      nodes: { ev: n(0, 1, "users", "Clicks"), s: n(3, 1, "store", "Raw files"), j: n(6, 1, "worker", "Nightly job"), r: n(9, 1, "monitor", "Report") },
      edges: [e("ev", "s"), e("s", "j"), e("j", "r")], flows: [f(["ev", "s"], "write", 2), f(["s", "j", "r"], "event", 0.3)],
      viz: [{ type: "seq", box: [0, 3.2, 11, 6.2], title: "Today's clicks wait for tonight's run", items: [
        { t: "00–06h", tone: "slate" }, { t: "06–12h", tone: "slate" }, { t: "12–18h", tone: "slate" }, { t: "18–24h", tone: "slate" }, { t: "02:00 run", tone: "orange", hi: true }], chain: true }],
    };
    const mr = {
      nodes: { ev: n(0, 1, "users", "Clicks"), s: n(2.7, 1, "store", "Raw files", "1 TB"), j: n(5.4, 1, "worker", "Map workers", "", { count: 4 }), rd: n(8.1, 1, "worker", "Reduce"), r: n(10.8, 1, "monitor", "Report") },
      edges: [e("ev", "s"), e("s", "j", { label: "chunks" }), e("j", "rd", { label: "shuffle" }), e("rd", "r")],
      flows: [f(["ev", "s"], "write", 2), f(["s", "j", "rd", "r"], "event", 1)],
      viz: [{ type: "bars", box: [1, 3.4, 10, 6.4], title: "Time to process 1 TB", unit: " min", items: [
        { label: "1 machine", v: 480, note: "8 h", tone: "rose" }, { label: "4 workers", v: 120, note: "2 h", tone: "amber" }, { label: "100 workers", v: 6, note: "6 min", tone: "green" }] }],
    };
    const stream = {
      nodes: { ev: n(0, 1, "users", "Clicks"), s: n(3, 1, "stream", "Stream"), j: n(6, 1, "worker", "Processor"), r: n(9, 1, "monitor", "Live dashboard") },
      edges: [e("ev", "s"), e("s", "j"), e("j", "r")], flows: [f(["ev", "s", "j", "r"], "event", 2)],
      viz: [{ type: "seq", box: [0, 3.2, 11, 6.2], title: "Each click is handled as it lands", chain: true, pulse: true, items: [
        { t: "12:00:04", tone: "blue" }, { t: "12:00:09", tone: "blue" }, { t: "12:00:11", tone: "blue" }, { t: "12:00:15", tone: "blue" }, { t: "12:00:18", tone: "blue", hi: true }] }],
    };
    const wins = (first, extra) => ({ type: "seq", box: [0, 3, 11, 6.5], title: "Clicks per one-minute window", items: [
      first, { t: "3,980", sub: "12:01–12:02", tone: "blue" }, { t: "4,105", sub: "12:02–12:03", tone: "blue" }, { t: "1,262 …", sub: "12:03 still open", tone: "amber", hi: !extra }, ...(extra ? [extra] : [])],
      ...(extra ? { arcs: [{ a: 4, b: 0, w: 0.4, tone: "rose", label: "happened at 12:00:59" }] } : {}) });
    const top = W(stream, { viz: undefined });
    BP.L("batch-stream", "Process data in big chunks or as it arrives.", [
      ["concept", "Batch", "Collect the day's data, process it all at night. Simple and cheap, but results are hours old.", batch, [["Freshness", "hours", "warn"]],
        { see: "Clicks pile into Raw files all day (purple dots). The timeline below shows the whole day's data waiting for one job run at 02:00, which produces the Report." }],
      ["concept", "Split the work", "A big batch job splits the files into chunks, processes them in parallel, then combines the results.", mr, [["1 TB on 1 machine", "8 h"], ["On 100 machines", "6 min", "good"]],
        { see: "The job is now a cluster of 4 map workers. Each counts clicks in its own chunk, a shuffle groups the counts by page, and Reduce adds them up. The bars show 1 TB taking 8 h on one machine, 2 h on 4 and 6 min on 100.",
          tip: "This is the idea behind Hadoop MapReduce and Spark. Spark keeps data in memory between steps, so it's much faster." }],
      ["concept", "Stream", "Process each event the moment it arrives. Fresh results, more moving parts.", stream, [["Freshness", "seconds", "good"]],
        { see: "Raw files become a Stream. Every click flows straight through the Processor to the Live dashboard, and the timeline below shows clicks handled one by one, seconds apart.",
          tip: "Real examples: Kafka plus Flink, Kafka Streams, or Spark Structured Streaming." }],
      ["concept", "Windows", "Streams can't wait for \"all\" the data, so they count in small time windows.",
        W(top, { nodes: { j: { tag: { text: "1-min windows", tone: "plain" } } }, viz: [wins({ t: "4,210", sub: "12:00–12:01", tone: "blue" })] }),
        { see: "The Processor groups clicks into one-minute buckets. Three windows have closed with 4,210, 3,980 and 4,105 clicks; the 12:03 window is still open and counting." }],
      ["problem", "Late events", "A phone was offline. Its 12:00 click arrives at 12:03, after that window closed.",
        W(top, { nodes: { ev: { tag: { text: "phone was offline", tone: "warn" } }, j: { tag: { text: "waits 2 min", tone: "warn" } } },
          flows: [f(["ev", "s", "j", "r"], "event", 2), f(["ev", "s"], "slow", 0.4)],
          viz: [wins({ t: "4,210 → 4,211", sub: "12:00 corrected", tone: "amber", hi: true }, { t: "late click", sub: "arrived 12:03:10", tone: "rose", hi: true })] }),
        { see: "A red late click arrives at 12:03:10, but it happened at 12:00:59. The arc sends it back to the 12:00 window, which is corrected from 4,210 to 4,211. The Processor holds windows open 2 minutes (a watermark) so most late clicks still count.",
          tip: "Always count by the time the event happened, not the time it arrived. Otherwise a network hiccup reshapes your graphs." }],
      ["fix", "Survive crashes", "The processor saves its counts and read position every few seconds. After a crash it resumes from there.",
        W(top, { nodes: { j: { tag: { text: "restarted", tone: "good" } }, ck: n(6, 3.1, "store", "Checkpoints") }, edges: [...stream.edges, e("j", "ck", "async")], flows: [...stream.flows, f(["j", "ck"], "write", 0.4)],
          viz: [{ type: "seq", box: [0, 4.7, 11, 6.5], items: [{ t: "#81,000", tone: "slate" }, { t: "#81,200", sub: "checkpoint", tone: "green", hi: true }, { t: "#81,300", sub: "replayed", tone: "blue" }, { t: "#81,450", sub: "crash", tone: "rose" }, { t: "#81,500", sub: "new", tone: "slate" }], chain: true }] }),
        { see: "A Checkpoints store sits under the Processor. The strip below is the stream: the last snapshot was at #81,200, the crash hit at #81,450, and the restarted Processor replays from #81,200 onward.",
          tip: "This snapshot-plus-replay is how Flink gives exactly-once results even though events may be read twice." }],
      ["tradeoff", "Often both", "Stream for live numbers, batch for exact daily reports.",
        W(top, { nodes: { b: n(6, 3.6, "worker", "Nightly job", "exact totals") }, edges: [...stream.edges, e("s", "b", "async"), e("b", "r", "async")], flows: [...stream.flows, f(["s", "b", "r"], "event", 0.3)] }),
        { see: "The same stream feeds two paths: the live Processor on top, and a Nightly job below that recomputes the day carefully. Its exact result replaces the quick live estimate on the dashboard.",
          tip: "Interview tip: ask how fresh the numbers must be. \"By tomorrow\" means batch; \"within seconds\" means stream." }],
    ]);
  }
  {
    const poll = {
      nodes: { ph: n(0, 3, "phone", "Chat app"), s: n(5, 3, "server", "Server", "", { util: 0.8, state: "warn" }) },
      edges: [e("ph", "s")], flows: [f(["ph", "s"], "req", 3, { back: true })],
      panel: p("Polling", "refresh", "anything new?  no", "anything new?  no", "~ anything new?  yes!"),
    };
    const ws = {
      nodes: { ph: n(0, 3, "phone", "Chat app"), g: n(4, 3, "ws", "WebSocket gateway"), s: n(8, 3, "server", "Chat server", "", { util: 0.2 }) },
      edges: [e("ph", "g", { label: "open connection" }), e("g", "s")], flows: [f(["s", "g", "ph"], "event", 0.8)],
    };
    BP.L("realtime", "Push updates the moment they happen.", [
      ["problem", "Polling", "The app asks every 2 seconds. Almost every answer is \"nothing new\".", poll, [["Wasted requests", "98%", "bad"]],
        { see: "A steady stream of orange requests goes to the server and teal replies come back, but nearly all say \"no\". The server's load bar is high from answering pointless questions.",
          tip: "Polling is fine when updates are rare and a delay is OK, like checking an export job every 10 seconds." }],
      ["concept", "Long polling", "The server holds the request open until there's news, then the app asks again.",
        W(poll, { nodes: { s: { util: 0.4, state: "ok" } }, flows: [f(["ph", "s"], "slow", 0.6, { back: true })], panel: p("Long poll", "clock", "request waits up to 30 s", "~ answers as soon as news arrives") }),
        { see: "Far fewer dots now: each request (amber) waits at the server until there's news or 30 seconds pass. Load drops, and news still arrives quickly." }],
      ["fix", "WebSockets", "One connection stays open both ways. The server pushes messages instantly.", ws, [["Delay", "under 100 ms", "good"]],
        { see: "The phone opens one long-lived connection to the gateway. New messages (blue dots) flow from the chat server out to the phone with no request needed.",
          tip: "A WebSocket starts as a normal HTTP request that asks to \"upgrade\", so it works through most proxies and firewalls." }],
      ["concept", "Server-Sent Events", "A simpler one-way stream over plain HTTP, fine for feeds and notifications.",
        W(ws, { edges: [e("ph", "g", { label: "SSE" }), e("g", "s")] }),
        { see: "Same picture, but the link is labelled SSE: the server can push, while the app sends anything else as ordinary requests. Browsers reconnect SSE automatically.",
          tip: "ChatGPT-style streaming answers commonly use SSE: one request, then tokens pushed as they're generated." }],
      ["concept", "Many connections", "Gateways hold the connections; chat servers tell them who to notify.",
        W(ws, { nodes: { g: { count: 3 }, ph: { label: "Millions of apps", kind: "users" } }, panel: p("Scale", "network", "1 gateway ≈ 100k connections", "~ pub/sub routes to the right one") }),
        { see: "The gateway is now a stack of machines, each holding about 100,000 open connections. The chat server doesn't hold any; it just tells the right gateway to push.",
          tip: "Open connections use memory, not CPU. Plan capacity in connections per machine, and drain them slowly during deploys." }],
      ["problem", "Dropped connections", "Phones lose signal. The app reconnects and asks for what it missed since its last message.",
        W(ws, { nodes: { ph: { tag: { text: "back online", tone: "good" } } }, flows: [f(["ph", "g", "s"], "req", 0.8, { back: true })],
          panel: p("Resume", "refresh", "heartbeat every 30 s", "reconnect with last id 812", "~ server sends 813–820") }),
        { see: "After a tunnel, the phone opens a new connection and sends a request (orange) with the last message id it saw. The server replies (teal) with everything newer.",
          tip: "Add random delay to reconnects. If a gateway restarts, a million phones reconnecting in the same second will knock it over again." }],
      ["tradeoff", "Picking one", "Match the tool to how often data changes and which way it flows.",
        W(ws, { panel: p("Choose", "list", "rare updates → polling", "one-way feed → SSE", "~ chat, games → WebSocket", "# long poll → old fallback") }),
        { see: "The open connection is the most capable option but also the most work to run at scale. Simpler tools win when they're good enough.",
          tip: "Interview tip: for chat or multiplayer, pick WebSockets and say how you'd route a message to the gateway holding the user." }],
    ]);
  }

  // ================================================================ RESILIENCE
  {
    const base = {
      nodes: { u: n(0, 3, "users", "Shoppers"), a: n(3.5, 3, "service", "Checkout"), b: n(7, 3, "service", "Payments", "slow", { state: "warn" }) },
      edges: [e("u", "a"), e("a", "b")], flows: [f(["u", "a", "b"], "slow", 2, { back: true })],
    };
    BP.L("timeouts-retries", "Fail fast, retry gently, and stop calling what's broken.", [
      ["problem", "Waiting forever", "Payments is slow. Checkout's threads all wait on it, and checkout stalls too.",
        W(base, { nodes: { a: { util: 0.99, state: "hot" } } }), [["Checkout", "stuck", "bad"]],
        { see: "Slow amber dots crawl from Checkout to Payments. Each one holds a Checkout thread, so its load bar is full and it can't serve even shoppers who don't need payments." }],
      ["fix", "Timeouts", "Give up after a set time and free the thread.", W(base, { nodes: { a: { util: 0.4 } }, panel: p("Timeout", "timer", "wait at most 2 s", "~ then fail fast") }), [["Checkout", "responsive", "good"]],
        { see: "Payments is still slow, but Checkout's load bar has dropped. Calls that take longer than 2 seconds are abandoned, so threads come back for other work.",
          tip: "Many HTTP clients default to no timeout at all. Always set one, a bit above the dependency's normal p99." }],
      ["concept", "Retry with backoff", "Retry a few times, waiting longer each time, with a bit of randomness.",
        W(base, { flows: [f(["u", "a", "b"], "req", 1.5, { back: true }), f(["a", "b"], "fail", 0.6)], panel: p("Backoff", "refresh", "retry 1 after 0.2 s", "retry 2 after 0.4 s", "~ retry 3 after 0.8 s + jitter") }),
        { see: "Some calls fail (red dots) and Checkout tries again after a growing pause. Most requests (orange) succeed, often on the second try.",
          tip: "The random \"jitter\" matters: without it, all clients retry at the same instants and hit the service in waves." }],
      ["problem", "Is it safe to retry?", "The charge went through but the reply was lost. A blind retry charges the card twice.",
        W(base, { nodes: { b: { tag: { text: "charged twice?", tone: "bad" } } }, flows: [f(["u", "a", "b"], "req", 1.2), f(["a", "b"], "write", 0.6)],
          panel: p("Idempotency key", "key", "POST /charge  key=ord-81", "retry → same key", "~ server returns first result") }),
        { see: "Checkout sends the charge again (purple dots) because it never heard back. Payments sees the same key, ord-81, and returns the original result instead of charging again.",
          tip: "Stripe's API works this way: send an Idempotency-Key header and retries are safe." }],
      ["problem", "Retry storm", "Everyone retries at once and buries the struggling service.",
        W(base, { nodes: { b: { state: "hot", util: 1 } }, flows: [f(["u", "a", "b"], "slow", 4, { back: true }), f(["a", "b"], "fail", 2)] }), [["Payments load", "3×", "bad"]],
        { see: "The dot stream is now dense: original calls plus retries. Payments is red-hot at full load, and every extra retry makes it slower to recover." }],
      ["fix", "Circuit breaker", "After many failures, stop calling for a while and fail instantly. Then test with a few requests.",
        W(base, { nodes: { cb: n(5.25, 5.2, "limiter", "Breaker", "open") }, edges: [e("u", "a"), e("a", "b", "cut"), e("a", "cb", "async")], flows: [f(["u", "a"], "req", 2, { back: true })], panel: p("States", "activity", "closed → calls go through", "open → fail fast", "~ half-open → try a few") }), [["Payments", "recovering", "good"]],
        { see: "The breaker is open, so the link to Payments is cut and Checkout answers shoppers immediately. Payments gets a quiet period to recover; then a few test calls decide whether to close the breaker.",
          tip: "Libraries such as Resilience4j or Polly give you breakers, retries and timeouts together. Service meshes like Istio can do it outside your code." }],
      ["concept", "Fallbacks", "Offer something useful instead of an error.",
        W(base, { edges: [e("u", "a"), e("a", "b", "cut")], flows: [f(["u", "a"], "req", 2, { back: true })], panel: p("Fallback", "shield", "\"We'll charge you shortly\"", "~ queue the payment for later") }),
        { see: "Shoppers still get answers (teal) while Payments is unavailable. Checkout accepts the order and queues the payment to retry later.",
          tip: "Netflix shows a generic \"popular\" row when the personalised one fails. A slightly worse page beats an error page." }],
    ], "Intermediate");
  }
  {
    const spof = {
      nodes: { u: n(0, 3, "users", "Users"), a: n(3.5, 3, "server", "App"), d: n(7, 3, "db", "Database", "", { state: "down" }) },
      edges: [e("u", "a"), e("a", "d", "cut")], flows: [f(["u", "a"], "fail", 1.5)],
    };
    const two = {
      nodes: { u: n(0, 3, "users", "Users"), lb: n(2.8, 3, "lb", "Load balancer"), a1: n(5.6, 1.4, "server", "App"), a2: n(5.6, 4.6, "server", "App"), d1: n(8.6, 1.4, "db", "Primary"), d2: n(8.6, 4.6, "replica", "Standby") },
      edges: [e("u", "lb"), e("lb", "a1"), e("lb", "a2"), e("a1", "d1"), e("a2", "d1"), e("d1", "d2", "async")],
      flows: [f(["u", "lb", "a1", "d1"], "req", 1, { back: true }), f(["u", "lb", "a2", "d1"], "req", 1, { back: true }), f(["d1", "d2"], "event", 0.6)],
    };
    BP.L("redundancy", "No single part should be able to take you down.", [
      ["problem", "Single point of failure", "One database dies and the whole site is down.", spof, [["Site", "down", "bad"]],
        { see: "There is exactly one of each box. The database is down and its link is cut, so every request (red dots) fails, even though the App itself is healthy." }],
      ["fix", "Two of everything", "Spare servers behind a balancer, and a standby database ready to take over.", two, [["Site", "up", "good"]],
        { see: "The load balancer spreads requests across two App servers. The Primary database copies every change (blue dots) to a Standby that is ready to take over.",
          tip: "Interview tip: walk your diagram box by box and ask \"what if this one dies?\". Each answer should be a spare." }],
      ["fix", "Failover", "Health checks notice the primary is gone. The standby is promoted and the apps switch to it.",
        W(two, { nodes: { d1: { state: "down" }, d2: { kind: "db", label: "New primary", tag: { text: "promoted", tone: "good" } } },
          edges: [e("u", "lb"), e("lb", "a1"), e("lb", "a2"), e("a1", "d2"), e("a2", "d2"), e("d1", "d2", "cut")],
          flows: [f(["u", "lb", "a1", "d2"], "req", 1, { back: true }), f(["u", "lb", "a2", "d2"], "req", 1, { back: true })] }), [["Downtime", "about 30 s", "warn"]],
        { see: "The old primary is down and cut off. The standby has been promoted, and both apps now send their requests to it. Users notice a short blip, not an outage.",
          tip: "Writes that hadn't reached the standby yet can be lost. Synchronous copying avoids that, at the cost of slower writes." }],
      ["concept", "Separate zones", "Put the copies in different data centres so one power cut can't hit both.",
        W(two, { zones: [{ around: ["a1", "d1"], label: "Zone A" }, { around: ["a2", "d2"], label: "Zone B" }] }),
        { see: "The boxes are grouped into Zone A and Zone B: separate buildings with separate power and network. A fire or a bad switch in one zone leaves the other running.",
          tip: "Cloud regions have 3 or more zones a few kilometres apart, close enough for fast copying." }],
      ["tradeoff", "Standby or both active?", "A standby sits idle until needed. Running both copies live uses everything but is harder to keep consistent.",
        W(two, { nodes: { a1: { tag: { text: "active", tone: "good" } }, a2: { tag: { text: "active", tone: "good" } }, d1: { tag: { text: "active", tone: "good" } }, d2: { state: "idle", tag: { text: "passive", tone: "plain" } } },
          panel: p("Two styles", "split", "active-passive", "# simple, spare sits idle", "active-active", "# full use, conflicts possible") }),
        { see: "Both apps are tagged active: they share live traffic. The databases are active-passive: the Primary takes every write while the greyed Standby only copies and waits. That mix is the most common setup." }],
      ["concept", "Counting nines", "Each extra nine cuts allowed downtime by 10×.",
        { nodes: { u: n(0, 3, "users", "Users"), lb: n(2.3, 3, "lb", "Load balancer"), a1: n(4.6, 1.4, "server", "App"), a2: n(4.6, 4.6, "server", "App"), d1: n(6.9, 1.4, "db", "Primary"), d2: n(6.9, 4.6, "replica", "Standby") },
          edges: two.edges, flows: two.flows,
          viz: [{ type: "bars", box: [8.7, 0.8, 13, 6.4], title: "Downtime per year", unit: " min", items: [
            { label: "99.9%", v: 526, note: "8.8 h", tone: "rose" }, { label: "99.99%", v: 53, note: "53 min", tone: "amber" }, { label: "99.999%", v: 5, note: "5 min", tone: "green" }] }] },
        { see: "The system slides left to make room for the bars. At 99.9% you may be down 8.8 hours a year, at 99.99% 53 minutes, at 99.999% just 5 minutes. Every extra nine needs more spares, more automation and much more money.",
          tip: "Parts in a chain multiply: three services at 99.9% each give about 99.7% overall." }],
      ["insight", "Test it on purpose", "Failover you've never tried doesn't work. Turn things off deliberately and watch.",
        W(two, { nodes: { a1: { state: "down" } }, edges: [e("u", "lb"), e("lb", "a1", "cut"), e("lb", "a2"), e("a2", "d1"), e("d1", "d2", "async")], flows: [f(["u", "lb", "a2", "d1"], "req", 2, { back: true })] }), [["Users affected", "0", "good"]],
        { see: "One App server was switched off on purpose. The balancer stopped sending it traffic, and all requests flow through the other one. Nobody noticed.",
          tip: "Netflix's Chaos Monkey randomly kills production servers during work hours, so teams must build for it." }],
    ]);
  }
  {
    const tri = {
      nodes: { c: n(0, 3, "service", "Client"), n1: n(4, 1, "server", "Node 1"), n2: n(8, 1, "server", "Node 2"), n3: n(6, 5, "server", "Node 3") },
      edges: [e("c", "n1"), e("n1", "n2", "async"), e("n2", "n3", "async"), e("n3", "n1", "async")],
      flows: [],
    };
    const elected = W(tri, { nodes: { n1: { state: "down" }, n2: { tag: { text: "leader · term 5", tone: "good" } } }, edges: [e("c", "n2"), e("n1", "n2", "off"), e("n2", "n3", "async"), e("n3", "n1", "off")] });
    BP.L("consensus", "How machines agree on one answer.", [
      ["problem", "Two leaders", "After a network blip, two nodes both think they're in charge and accept different writes.",
        W(tri, { nodes: { n1: { tag: { text: "I'm leader", tone: "bad" } }, n2: { tag: { text: "I'm leader", tone: "bad" } } }, edges: [e("c", "n1"), e("n1", "n2", "cut"), e("n2", "n3", "async"), e("n3", "n1", "async")] }), [["Leaders", "2", "bad"]],
        { see: "The link between Node 1 and Node 2 is cut, and both claim to lead. If both accept writes, the copies disagree and data is lost when they reconnect. This is called split brain.",
          tip: "This matters for anything that must have one owner: a lock, a database primary, a cluster's config." }],
      ["concept", "Majority wins", "A leader needs votes from more than half. Two majorities always share a node, so only one can win.",
        W(tri, { panel: p("Quorum", "users", "3 nodes → 2 votes", "5 nodes → 3 votes", "~ survives losing a minority") }),
        { see: "With three nodes, any two make a majority. Any two majorities overlap in at least one node, and a node votes only once per round, so two leaders can't both win.",
          tip: "Use an odd number of nodes. Four nodes tolerate one failure, the same as three, but cost more." }],
      ["concept", "Leader, followers, terms", "Raft picks one leader per numbered term. The leader sends heartbeats so followers know it's alive.",
        W(tri, { nodes: { n1: { tag: { text: "leader · term 4", tone: "good" } } }, flows: [f(["n1", "n2"], "event", 1), f(["n1", "n3"], "event", 1)] }),
        { see: "Node 1 leads term 4 and sends a heartbeat (blue dots) to each follower many times a second. As long as heartbeats arrive, followers stay followers.",
          tip: "The term number is a logical clock. Any message from an older term is ignored, which is what stops stale leaders." }],
      ["concept", "Electing a leader", "The leader dies. A follower's timer runs out first; it starts term 5, asks for votes, and wins.",
        W(elected, { flows: [f(["n2", "n3"], "event", 1, { back: true })], panel: p("Election", "users", "n2 hears nothing for 210 ms", "→ candidate, term 5", "n3 votes yes → 2 of 3", "~ n2 is the new leader") }), [["Leaders", "1", "good"]],
        { see: "Node 1 is down. Node 2's timer fired first, so it asked Node 3 for a vote (blue dot out) and got one back. Two of three is a majority, so Node 2 now leads term 5.",
          tip: "Each node picks a random timeout, say 150 to 300 ms, so usually one node wakes up first and wins cleanly." }],
      ["concept", "Replicating the log", "Writes go to the leader, which copies them to followers. Once a majority has it, it's committed.",
        W(elected, { nodes: { c: { at: [0, 3] }, n2: { at: [3.2, 3] }, n3: { at: [6.2, 1.2] }, n1: { at: [6.2, 4.9] } },
          edges: [e("c", "n2", { label: "set x=2" }), e("n1", "n2", "off"), e("n2", "n3", "async"), e("n3", "n1", "off")],
          flows: [f(["c", "n2"], "write", 0.8, { back: true }), f(["n2", "n3"], "event", 0.8, { back: true })],
          viz: [{ type: "table", box: [7.9, 0.8, 13, 6.4], title: "Each node's log", cols: ["#6", "#7", "#8"], rows: [
            { label: "Node 2", cells: ["x=1", "y=4", { t: "x=2", tone: "good" }], hi: true },
            { label: "Node 3", cells: ["x=1", "y=4", { t: "x=2", tone: "good" }] },
            { label: "Node 1", cells: [{ t: "—", tone: "bad" }, { t: "—", tone: "bad" }, { t: "—", tone: "bad" }] },
            { label: "Status", cells: ["done", "done", { t: "2 of 3 ✓", tone: "good" }] }] }] }), [["Copies needed", "2 of 3"]],
        { see: "The client's write x=2 (purple) goes to leader Node 2, which sends it to Node 3. The log table shows entry #8 on Node 2 and Node 3 but not on the down Node 1: two of three is a majority, so #8 is committed.",
          tip: "This is why consensus writes are slower: every write waits for a round trip to a majority." }],
      ["concept", "The old leader returns", "Node 1 comes back still on term 4. It sees term 5, steps down, and copies the entries it missed.",
        W(elected, { nodes: { n1: { state: "ok", tag: { text: "steps down", tone: "warn" } } }, edges: [e("c", "n2"), e("n1", "n2", "async"), e("n2", "n3", "async"), e("n3", "n1", "async")], flows: [f(["n2", "n1"], "event", 1), f(["n2", "n3"], "event", 0.6)],
          panel: p("Catch up", "refresh", "n1 log: #1–#5, term 4", "leader is on term 5", "~ n1 becomes a follower", "~ leader sends #6–#8") }),
        { see: "Node 1 is back up. The leader's messages (blue) carry term 5, so Node 1 knows it's stale, steps down, and fills in log entries #6 to #8. Any uncommitted entry it had is thrown away." }],
      ["insight", "Use, don't build", "etcd, ZooKeeper and Consul do this for you. Use them for locks, leaders and config.",
        W(tri, { panel: p("Built on consensus", "shield", "etcd → Kubernetes state", "ZooKeeper → Kafka (older)", "~ CockroachDB, Spanner") }),
        { see: "The three-node cluster is what these tools run internally. Your services ask it small questions, like who is leader or who holds this lock, and trust the answer.",
          tip: "Interview tip: say \"leader election through etcd or ZooKeeper\". Nobody expects you to write Raft." }],
    ], "Advanced");
  }
  {
    const base = {
      nodes: { u: n(0, 3, "users", "Users"), a: n(3.5, 3, "service", "Checkout", "", { state: "warn", tag: { text: "slow… why?", tone: "warn" } }), p2: n(7, 1.4, "service", "Payments"), d: n(7, 4.6, "db", "Database") },
      edges: [e("u", "a"), e("a", "p2"), e("a", "d")], flows: [f(["u", "a", "p2"], "slow", 1, { back: true }), f(["u", "a", "d"], "req", 1, { back: true })],
    };
    const mon = W(base, { nodes: { m: n(3.5, 5.6, "monitor", "Dashboards") }, edges: [...base.edges, e("a", "m", "async")], flows: [...base.flows, f(["a", "m"], "event", 1)] });
    BP.L("observability", "Metrics, logs and traces: see what your system is doing.", [
      ["problem", "Slow, but where?", "Users say checkout is slow. Without data you're guessing.", base,
        { see: "Some requests (amber) are slow and some (orange) are fine, but from outside you can't tell which path is slow. Checkout calls two things; either could be the problem." }],
      ["concept", "Three kinds of signal", "Metrics say something is wrong. Logs say what happened. Traces say where the time went.",
        W(mon, { panel: p("Three pillars", "layers", "metrics → is it broken?", "logs → what happened?", "traces → where is it slow?") }),
        { see: "Checkout now sends data (blue dots) to Dashboards. That data comes in three forms, and each answers a different question during an incident.",
          tip: "OpenTelemetry is the common standard for producing all three, so you aren't tied to one vendor." }],
      ["concept", "Metrics", "Numbers over time: requests, errors, latency. Cheap to keep, great for graphs and alerts.",
        W(mon, { nodes: { m: { tag: { text: "p99 2.4 s", tone: "bad" } } },
          viz: [{ type: "plot", box: [8.8, 0.8, 13, 6.4], title: "Checkout latency", x: [0, 60], y: [0, 3], xt: [0, 30, 60], yt: [0, 1, 2, 3], xlabel: "minutes", ylabel: "seconds",
            fns: [{ f: (x) => 0.6 + 1.8 * Math.pow(x / 60, 2), tone: "rose", label: "p99", lx: 30 }, { f: () => 0.18, tone: "green", label: "median", lx: 40 }] }] }),
        [["p99", "2.4 s", "bad"], ["Median", "180 ms", "good"]],
        { see: "The chart on the right plots latency over the last hour. The median (green) sits flat at 180 ms, but the p99 line (red, the slowest 1%) has climbed to 2.4 seconds: some users really are suffering.",
          tip: "Watch percentiles, not averages. An average of 200 ms can hide 1 in 100 users waiting 3 seconds." }],
      ["concept", "Logs", "Detailed records of single events. They tell you what happened, and to which order.",
        W(mon, { nodes: { m: { kind: "file", label: "Logs" } }, panel: p("Log line", "file", "12:03:07 WARN", "payment took 2.1 s", "order=8812 trace=4bf9") }),
        { see: "The sink is now a log store. Each line records one event with its details, including a trace id that links it to everything else in the same request.",
          tip: "Write logs as structured fields (JSON), not prose. Then you can search \"order=8812\" across every service at once." }],
      ["concept", "Traces", "Follow one request across services and see where the time went.",
        W(mon, { nodes: { p2: { state: "hot", tag: { text: "1.9 s", tone: "bad" } }, a: { tag: null } }, panel: p("One request", "activity", "checkout   2.1 s", "├ database 0.1 s", "! └ payments 1.9 s") }), [["Culprit", "Payments", "bad"]],
        { see: "One request has been timed at each hop. The database took 0.1 s, but Payments took 1.9 s and is now red: that's where to look.",
          tip: "Tools: Jaeger, Zipkin, Grafana Tempo, Honeycomb, Datadog APM." }],
      ["concept", "How tracing works", "Each hop records a span: a name, start, duration and parent. A trace id in the headers ties them together.",
        W(mon, { nodes: { a: { tag: { text: "span A · root", tone: "plain" } }, p2: { tag: { text: "span B · parent A", tone: "plain" } }, d: { tag: { text: "span C · parent A", tone: "plain" } } },
          panel: p("Header", "code", "traceparent: 4bf9…-A", "~ same trace id everywhere", "~ new span id per hop") }),
        { see: "Checkout starts span A and passes the trace id in each outgoing call. Payments and the database record spans B and C with A as their parent, and the tool draws them as a tree.",
          tip: "Tracing every request is expensive. Most teams keep about 1% of normal traces but always keep slow or failed ones." }],
      ["insight", "Alert on symptoms", "Page a human when users are hurting, not for every blip. Set a target and alert when it's at risk.",
        W(mon, { panel: p("SLO", "alert", "99.9% under 300 ms", "error budget: 43 min/month", "~ burning fast → page on-call") }),
        { see: "The dashboard checks one promise to users: 99.9% of checkouts under 300 ms. Only when that promise is being broken quickly does someone get woken up.",
          tip: "Google's SRE book names four golden signals to watch: latency, traffic, errors and saturation." }],
    ]);
  }

  // ================================================================ SERVICES
  {
    const mono = {
      nodes: { u: n(0, 3, "users", "Users"), m: n(4, 3, "server", "Shop app", "everything", { util: 0.8, state: "warn" }), d: n(8, 3, "db", "One database") },
      edges: [e("u", "m"), e("m", "d")], flows: [f(["u", "m", "d"], "req", 2, { back: true })],
    };
    const micro = {
      nodes: { u: n(0, 3, "users", "Users"), g: n(2.8, 3, "gateway", "API gateway"),
        s1: n(5.8, 0.8, "service", "Accounts"), s2: n(5.8, 3, "service", "Orders"), s3: n(5.8, 5.2, "service", "Payments"),
        d1: n(9, 0.8, "db", "Accounts DB"), d2: n(9, 3, "db", "Orders DB"), d3: n(9, 5.2, "db", "Payments DB") },
      edges: [e("u", "g"), e("g", "s1"), e("g", "s2"), e("g", "s3"), e("s1", "d1"), e("s2", "d2"), e("s3", "d3")],
      flows: [f(["u", "g", "s1", "d1"], "req", 0.8, { back: true }), f(["u", "g", "s2", "d2"], "req", 0.8, { back: true }), f(["u", "g", "s3", "d3"], "req", 0.8, { back: true })],
    };
    BP.L("microservices", "When to split one app into many services.", [
      ["context", "One app does everything", "A monolith: one codebase, one deploy, one database. Simple to start.", mono,
        { see: "All requests (orange) go to one Shop app that holds every feature, backed by one database. A function call inside the app is fast and can't get lost on the network.",
          tip: "Shopify and Stack Overflow have run huge businesses on well-organised monoliths." }],
      ["problem", "Growing pains", "Fifty engineers, one deploy. A bug in search can take down payments.",
        W(mono, { nodes: { m: { state: "hot", util: 0.95, tag: { text: "search bug → all down", tone: "bad" } }, t: n(4, 5.6, "users", "50 engineers", "one deploy") },
          edges: [...mono.edges, e("t", "m", { label: "deploy", style: "async" })], flows: [...mono.flows, f(["t", "m"], "write", 0.6)],
          panel: p("Pain", "alert", "one slow test suite", "one risky deploy", "! one bug, whole site") }),
        { see: "Fifty engineers now push into the one Shop app through a single deploy. The app runs hot, and its tag shows a bug in search taking the whole site down, payments included." }],
      ["fix", "Split by business area", "Each service owns its code and its data, and ships on its own.", micro, [["Teams blocked", "fewer", "good"]],
        { see: "Accounts, Orders and Payments each have their own database. Nobody reads another service's tables; they ask through its API.",
          tip: "Split along business areas (orders, payments), not technical layers (a \"database service\"). Layers just recreate the monolith over the network." }],
      ["concept", "One front door", "An API gateway routes each request to the right service and handles login checks and rate limits once.",
        W(micro, { nodes: { g: { tag: { text: "auth · routing", tone: "plain" } } }, panel: p("Gateway", "route", "/account/* → Accounts", "/orders/*  → Orders", "~ checks the token once") }),
        { see: "Every request passes through the gateway first. It reads the path, checks the user's token, and forwards the call to the right service.",
          tip: "Examples: Kong, AWS API Gateway, Envoy, or NGINX." }],
      ["concept", "How services talk", "Call directly when you need an answer now. Send an event when you're just announcing something.",
        W(micro, { edges: [...micro.edges, e("s2", "s3")], flows: [f(["u", "g", "s2", "d2"], "req", 0.8, { back: true }), f(["s2", "s3"], "req", 0.8, { back: true })],
          panel: p("Styles", "network", "sync: REST or gRPC", "# caller waits for reply", "async: events, queue", "# caller moves on") }),
        { see: "Orders now calls Payments directly (orange out, teal back) because it needs to know if the charge worked before confirming. Sending an email could be an event instead." }],
      ["tradeoff", "New problems", "Calls now cross the network and can fail. Data is spread out.",
        W(micro, { edges: [...micro.edges, e("s2", "s3", "cut")], panel: p("Costs", "network", "network failures", "no cross-service transactions", "~ needs good monitoring") }),
        { see: "The Orders-to-Payments link is cut. In a monolith that was a function call; now it's a network call that can time out, so you need retries, tracing and sagas.",
          tip: "Watch for a \"distributed monolith\": services that must always deploy together. You pay all the costs and get none of the benefits." }],
      ["insight", "Start with a monolith", "Split when team size or scaling forces you to, not on day one.", mono,
        { see: "Back to the single app. Keep it modular inside (clear boundaries between features) so pieces can be pulled out later if needed.",
          tip: "Interview tip: don't jump to 12 microservices. Say why each split exists: separate scaling, separate team, or separate failure." }],
    ], "Intermediate");
  }
  {
    const base = {
      nodes: { o: n(0, 3, "service", "Orders"), p1: n(5, 1.4, "service", "Payments", "10.0.0.5"), p2: n(5, 4.6, "service", "Payments", "10.0.0.9") },
      edges: [e("o", "p1"), e("o", "p2", "off")], flows: [f(["o", "p1"], "req", 1, { back: true })],
    };
    const reg = W(base, { nodes: { r: n(9, 3, "registry", "Registry", "who's where") }, edges: [e("o", "p1"), e("o", "p2"), e("o", "r", "async"), e("p1", "r", "async"), e("p2", "r", "async")],
      flows: [f(["o", "r"], "event", 0.4, { back: true }), f(["o", "p1"], "req", 0.8, { back: true }), f(["o", "p2"], "req", 0.8, { back: true }), f(["p1", "r"], "event", 0.3), f(["p2", "r"], "event", 0.3)] });
    BP.L("service-discovery", "How services find each other when addresses keep changing.", [
      ["problem", "Hard-coded addresses", "Orders knows one Payments address. That machine is replaced, and calls fail.",
        W(base, { nodes: { p1: { state: "down" } }, edges: [e("o", "p1", "cut"), e("o", "p2", "off")], flows: [f(["o", "p1"], "fail", 1)] }), [["Calls failing", "100%", "bad"]],
        { see: "Orders only knows 10.0.0.5. That machine is down, and a perfectly healthy Payments copy at 10.0.0.9 sits unused because nobody told Orders about it.",
          tip: "In the cloud, machines and containers come and go all day, so addresses change all day too." }],
      ["fix", "A registry", "Instances register themselves. Orders asks the registry for a healthy address.", reg, [["Calls failing", "0%", "good"]],
        { see: "Each Payments copy checks in with the Registry (blue dots). Orders asks the Registry who is available, then spreads its calls (orange) across both copies." }],
      ["concept", "Dead instances drop out", "Instances that stop checking in are removed automatically.",
        W(reg, { nodes: { p1: { state: "down" } }, edges: [e("o", "p1", "off"), e("o", "p2"), e("o", "r", "async"), e("p2", "r", "async")], flows: [f(["o", "p2"], "req", 1.5, { back: true }), f(["p2", "r"], "event", 0.3)] }),
        { see: "10.0.0.5 stopped sending heartbeats, so the registry removed it. Orders now sends all calls to 10.0.0.9 without any human doing anything.",
          tip: "Heartbeats prove the process is running, not that it works. Pair them with a real health check like GET /health that touches the database." }],
      ["concept", "Don't ask every time", "Orders caches the address list for a few seconds. The registry runs as a small cluster so it isn't a weak spot.",
        W(reg, { nodes: { r: { count: 3, tag: { text: "3 nodes · Raft", tone: "good" } }, o: { tag: { text: "list cached 30 s", tone: "plain" } } } }),
        { see: "The registry is now a stack of three machines that agree using consensus. Orders keeps a copy of the list, so even a short registry outage doesn't stop calls.",
          tip: "Consul and etcd are common registries. Both use the Raft algorithm to stay consistent." }],
      ["tradeoff", "Who does the lookup?", "The caller can pick an instance itself, or a load balancer can pick for it.",
        W(reg, { nodes: { o: { tag: { text: "client-side: I pick", tone: "plain" } } }, panel: p("Two styles", "split", "client-side: Orders picks", "# fewer hops, smarter client", "server-side: LB picks", "# simple client, extra hop") }),
        { see: "Orders is tagged client-side: it fetches the list and picks a copy itself. In this picture Orders talks to the registry itself, which is client-side discovery. In server-side discovery, Orders would call one load balancer address and it would look up the registry." }],
      ["concept", "DNS or a mesh", "Often it's just internal DNS, or a sidecar proxy that does the lookup for you.",
        W(reg, { nodes: { r: { kind: "dns", label: "Internal DNS", sub: "payments.internal" }, o: { tag: { text: "calls payments.internal", tone: "plain" } } },
          panel: p("Options", "route", "payments.internal → healthy IPs", "~ or a service mesh sidecar") }),
        { see: "The registry has become Internal DNS. Orders just calls the name payments.internal, and DNS answers with the healthy copies' addresses, 10.0.0.5 and 10.0.0.9.",
          tip: "In Kubernetes, a Service plus its DNS name does all of this for you." }],
    ], "Intermediate");
  }
  {
    const base = {
      nodes: { o: n(0, 3, "service", "Orders"), p2: n(3.5, 3, "payment", "Payments"), i: n(7, 3, "service", "Inventory"), s: n(10.5, 3, "service", "Shipping") },
      edges: [e("o", "p2"), e("p2", "i"), e("i", "s")], flows: [f(["o", "p2", "i", "s"], "event", 0.8)],
    };
    BP.L("sagas", "Multi-step work across services, with undo.", [
      ["problem", "No shared transaction", "Each service has its own database, so one big all-or-nothing transaction is impossible.", base,
        { see: "An order passes through four services in turn (blue dots). Each one commits to its own database, so if step 3 fails, steps 1 and 2 have already happened.",
          tip: "Two-phase commit across services exists but locks everything while it waits. Few teams use it at scale." }],
      ["fix", "Steps with undo", "Run the steps in order. Each one has a matching undo, called a compensation.",
        W(base, { nodes: { o: { tag: { text: "undo: cancel", tone: "warn" } }, p2: { tag: { text: "undo: refund", tone: "warn" } }, i: { tag: { text: "undo: release", tone: "warn" } }, s: { tag: { text: "last · no undo", tone: "plain" } } },
          edges: [e("o", "p2", { label: "1 create" }), e("p2", "i", { label: "2 charge" }), e("i", "s", { label: "3 reserve" })] }),
        { see: "Each service now carries its undo on a tag: cancel the order, refund the card, release the stock. The edges are numbered in order. Shipping, last, has no undo and runs only once everything else has succeeded." }],
      ["concept", "Something fails", "Out of stock: undo the earlier steps, refund the card and cancel the order.",
        W(base, { nodes: { i: { state: "down", tag: { text: "out of stock", tone: "bad" } } }, edges: [e("o", "p2"), e("p2", "i"), e("i", "s", "off")], flows: [f(["o", "p2", "i"], "fail", 0.6), f(["i", "p2", "o"], "write", 0.6)], panel: p("Undo", "replay", "refund card", "cancel order") }), [["Charged", "refunded", "good"]],
        { see: "Inventory fails (red). Undo actions (purple) travel back: Payments refunds the card, then Orders marks the order cancelled. Shipping is never called.",
          tip: "Put risky steps early and hard-to-undo steps (like shipping) last." }],
      ["concept", "Orchestration", "One coordinator tells each service what to do next and runs the undos if something fails.",
        W(base, { nodes: { orc: n(5.25, 0.8, "pipeline", "Orchestrator") }, edges: [e("orc", "o"), e("orc", "p2"), e("orc", "i"), e("orc", "s")],
          flows: [f(["orc", "p2"], "req", 0.8, { back: true }), f(["orc", "i"], "req", 0.8, { back: true })] }),
        { see: "The services no longer call each other. The Orchestrator calls each one (orange) and records every reply, so the whole saga's state lives in one place.",
          tip: "Temporal, AWS Step Functions and Camunda are popular orchestrators." }],
      ["concept", "Choreography", "No coordinator: each service reacts to the previous one's event and publishes its own.",
        W(base, { edges: [e("o", "p2", "async"), e("p2", "i", "async"), e("i", "s", "async")],
          panel: p("Events", "workflow", "OrderCreated → Payments", "PaymentDone → Inventory", "StockReserved → Shipping") }),
        { see: "The links are dashed: services don't call each other, they listen. Payments hears OrderCreated, does its job, and announces PaymentDone for the next one.",
          tip: "Choreography is simple for 3 steps and confusing at 10. Past that, an orchestrator is easier to follow." }],
      ["tradeoff", "Things to watch", "Others can see half-finished work, and undo steps can fail too.",
        W(base, { panel: p("Pitfalls", "alert", "! order shows \"pending\" a while", "! refunds can fail: retry", "~ every step idempotent", "~ log each step's state") }),
        { see: "During the saga, Orders already shows the order as pending even though payment isn't done. That's the price of having no single transaction.",
          tip: "Interview tip: when a design spans services, say \"saga with compensations\" and name what each undo does." }],
    ], "Advanced");
  }

  // ================================================================ SECURITY
  {
    const base = {
      nodes: { u: n(0, 3, "browser", "Browser"), a: n(4, 3, "auth", "Login service"), d: n(8, 3, "db", "Users") },
      edges: [e("u", "a"), e("a", "d")], flows: [f(["u", "a", "d"], "req", 1, { back: true })],
    };
    const sess = W(base, { nodes: { app: n(4, 5.4, "server", "App"), ss: n(8, 5.4, "cache", "Sessions") }, edges: [...base.edges, e("u", "app"), e("app", "ss")],
      flows: [f(["u", "app", "ss"], "req", 1.5, { back: true })] });
    BP.L("authentication", "Proving who you are.", [
      ["context", "Logging in", "Ana sends her email and password. The server checks them and hands back proof she can reuse.",
        W(base, { panel: p("Login", "key", "1 POST /login over HTTPS", "2 look up Ana's record", "3 check the password", "~ 4 send back proof") }),
        { see: "The browser's request (orange) reaches the Login service, which reads Ana's record from Users and replies (teal) with something to show on future requests.",
          tip: "Authentication is \"who are you?\". Authorization, the next lesson, is \"what may you do?\"." }],
      ["concept", "Hash passwords", "Never store passwords. Store a slow hash and compare hashes at login.",
        W(base, { nodes: { d: { tag: { text: "$argon2id$…", tone: "good" } } }, panel: p("Stored", "lock", "! hunter2", "~ $argon2id$v=19$…") }), [["Fast hash guesses/s", "10 billion", "bad"], ["Argon2 guesses/s", "about 10", "good"]],
        { see: "The Users table now holds only a hash. At login, the service hashes what Ana typed and compares. If the database leaks, attackers get hashes, not passwords.",
          tip: "Use argon2, bcrypt or scrypt. They are slow on purpose; fast hashes like SHA-256 let attackers try billions of guesses per second." }],
      ["concept", "Add a salt", "Mix a random value into each user's hash, so the same password never gives the same hash.",
        W(base, { panel: p("Salted", "hash", "ana  hunter2 + s1 → 9f2…", "ben  hunter2 + s7 → c41…", "~ same password, new hash") }),
        { see: "Ana and Ben chose the same password, yet their stored hashes differ because each has its own random salt. An attacker can't crack them all with one precomputed table.",
          tip: "Good hashing libraries create and store the salt for you, inside the hash string." }],
      ["concept", "Sessions", "After login the server stores a session and gives the browser a random id in a cookie.",
        W(sess, { panel: p("Session", "key", "Cookie: sid=7f3a…", "sid 7f3a → user 81", "~ logout = delete the row") }),
        { see: "On each request the browser sends its cookie to the App (orange), which looks the id up in the Sessions store (teal back). Deleting that row logs Ana out everywhere at once.",
          tip: "Mark session cookies HttpOnly and Secure so page scripts can't read them and they only travel over HTTPS." }],
      ["concept", "Tokens", "Or the server signs a token holding the user id and expiry. Any server can check it without a lookup.",
        W(sess, { nodes: { ss: null, app: { tag: { text: "checks signature", tone: "good" } } }, edges: [...base.edges, e("u", "app")], flows: [f(["u", "app"], "token", 1.5, { back: true })],
          panel: p("JWT", "key", "header.payload.signature", "{ sub: 81, exp: 15 min }", "~ verify, no database call") }),
        { see: "The Sessions store is gone. The browser sends a signed token (violet dots) and the App checks the signature with a key, so no shared store is needed.",
          tip: "A JWT is signed, not encrypted: anyone can read it. Never put secrets inside." }],
      ["tradeoff", "Sessions or tokens?", "Sessions are easy to cancel. Tokens scale without a shared store but are hard to revoke early.",
        W(sess, { panel: p("Compare", "split", "~ session: instant logout", "! session: needs a store", "~ token: no lookup", "! token: valid until expiry") }),
        { see: "The sessions picture is back for comparison. The store is one extra hop per request, but it gives you a kill switch for a stolen login.",
          tip: "A common mix: a 15-minute access token plus a long-lived refresh token kept on the server, so you can still revoke." }],
      ["concept", "Sign in with Google", "Let a trusted provider check the password, then hand your app a signed ID.",
        W(base, { nodes: { g: n(4, 0.6, "auth", "Google") }, edges: [e("u", "g"), e("u", "a"), e("a", "g", "async")], flows: [f(["u", "g"], "req", 0.8, { back: true }), f(["a", "g"], "event", 0.5, { back: true })], panel: p("OpenID Connect", "globe", "1 redirect to Google", "2 back with a code", "~ 3 swap code for an ID token") }),
        { see: "The browser goes to Google to log in, then returns with a one-time code. Your Login service swaps that code with Google (blue) for a signed ID token saying who the user is.",
          tip: "You never see the user's Google password, and Google handles its security, including 2-step checks." }],
      ["concept", "Second factor", "A stolen password isn't enough with a code from the user's phone.",
        W(base, { nodes: { ph: n(0, 5.4, "phone", "Authenticator") }, edges: [...base.edges, e("ph", "u", "async")], panel: p("MFA", "shield", "something you know", "+ something you have", "~ passkeys: both in one") }),
        { see: "An authenticator app on Ana's phone shows a code that changes every 30 seconds. Login needs both her password and that code, so a leaked password alone can't get in.",
          tip: "SMS codes can be stolen by SIM swapping. Authenticator apps, security keys and passkeys are safer." }],
    ]);
  }
  {
    const base = {
      nodes: { ana: n(0, 1.4, "user", "Ana", "editor"), bob: n(0, 4.6, "user", "Bob", "viewer"), a: n(4, 3, "service", "Docs API"), d: n(8, 3, "doc", "Q3 plan") },
      edges: [e("ana", "a"), e("bob", "a"), e("a", "d")],
      flows: [f(["ana", "a", "d"], "write", 1), f(["bob", "a"], "fail", 1)],
    };
    BP.L("authorization", "Deciding what each user may do.", [
      ["concept", "Who may do what", "Ana can edit the document. Bob is refused with 403.", base, [["Ana", "allowed", "good"], ["Bob", "403", "bad"]],
        { see: "Both are logged in. Ana's edit (purple) reaches the document; Bob's (red) is stopped at the Docs API, because a viewer may read but not edit.",
          tip: "401 means \"we don't know who you are\". 403 means \"we know, and the answer is no\"." }],
      ["concept", "Roles", "Give permissions to roles, and roles to people.",
        W(base, { nodes: { a: { at: [3.4, 3], tag: { text: "checks role", tone: "plain" } }, d: { at: [6.2, 3] } },
          viz: [{ type: "table", box: [7.8, 0.8, 13, 6.4], title: "Role → permissions", cols: ["Read", "Edit", "Delete"], rows: [
            { label: "admin", cells: [{ t: "yes", tone: "good" }, { t: "yes", tone: "good" }, { t: "yes", tone: "good" }] },
            { label: "editor (Ana)", cells: [{ t: "yes", tone: "good" }, { t: "yes", tone: "good" }, { t: "no", tone: "bad" }], hi: true },
            { label: "viewer (Bob)", cells: [{ t: "yes", tone: "good" }, { t: "no", tone: "bad" }, { t: "no", tone: "bad" }] }] }] }),
        { see: "The table maps each role to what it may do. Ana is an editor, so edit is allowed; Bob is a viewer, so his edit is refused. The API checks the role, not the person, so adding a new editor is one assignment rather than ten permission changes.",
          tip: "Roles are simple but tend to multiply (\"editor-EU-no-delete\"). When that happens, look at attributes or relationships." }],
      ["concept", "Rules on attributes", "Decide from facts about the user and the resource.",
        W(base, { nodes: { a: { at: [3.4, 3], tag: { text: "compares facts", tone: "plain" } }, d: { at: [6.2, 3] } },
          viz: [{ type: "table", box: [7.8, 0.8, 13, 6.4], title: "Facts the rule reads", cols: ["Ana", "Bob", "Q3 plan"], rows: [
            { label: "team", cells: [{ t: "finance", tone: "good" }, { t: "sales", tone: "bad" }, { t: "finance", tone: "good" }] },
            { label: "status", cells: ["—", "—", "draft"] },
            { label: "may edit?", cells: [{ t: "allow", tone: "good" }, { t: "deny", tone: "bad" }, "—"], hi: true }] }],
          panel: p("ABAC", "filter", "allow edit if", "user.team == doc.team", "~ and doc.status != locked") }),
        { see: "The table holds the facts the API compares. Ana and the Q3 plan are both in finance and the plan is a draft, so Ana may edit; Bob is in sales, so he is denied. One rule covers thousands of documents without assigning anything by hand." }],
      ["concept", "Rules on relationships", "Share like Google Docs: access comes from links between users, folders and files.",
        W(base, { nodes: { fo: n(8, 5.6, "doc", "Finance folder", "", { icon: "layers" }), d: { tag: { text: "Ana: editor", tone: "good" } }, bob: { tag: { text: "folder viewer", tone: "good" } } },
          edges: [e("ana", "a"), e("bob", "a"), e("a", "d"), e("d", "fo", { label: "parent", style: "async" }), e("bob", "fo", { label: "viewer", style: "async" })],
          flows: [f(["ana", "a", "d"], "write", 1), f(["bob", "a", "d"], "req", 0.8, { back: true })] }),
        { see: "A Finance folder appears under the document, linked as its parent. Bob is linked to the folder as a viewer, so the API follows bob → folder → Q3 plan and lets him read (orange out, teal back), while Ana is a direct editor.",
          tip: "Google's Zanzibar paper started this style. OpenFGA and SpiceDB are open-source versions." }],
      ["concept", "Check on the server", "Hiding a button isn't security. Every API call checks permissions.",
        W(base, { nodes: { bob: { tag: { text: "script, no UI", tone: "bad" } }, a: { tag: { text: "403 · checked here", tone: "good" } } },
          edges: [e("ana", "a"), e("bob", "a", { label: "PUT /docs/81" }), e("a", "d")],
          flows: [f(["ana", "a", "d"], "write", 1), f(["bob", "a"], "fail", 1.5)], panel: p("Rule", "shield", "! hidden button ≠ protected", "~ check in the API, every time") }),
        { see: "Bob skips the app's UI and sends PUT /docs/81 straight to the API with a script (red dots). The Docs API, tagged 403, refuses it there, which is the only place the check counts." }],
      ["problem", "Changing the id", "Bob edits the URL from /docs/81 to /docs/82 and reads someone else's file.",
        W(base, { edges: [e("ana", "a"), e("bob", "a"), e("a", "d", "cut")], nodes: { d: { label: "Doc 82", tag: { text: "not Bob's", tone: "bad" } } }, flows: [f(["bob", "a"], "fail", 1)],
          panel: p("Fix", "shield", "! logged in ≠ allowed", "~ load doc 82", "~ is Bob allowed on it?", "~ no → 404 or 403") }),
        { see: "The API caught it: it checked Bob against document 82 itself, not just that he was logged in, so the link is cut. Skipping this check is one of the most common real bugs.",
          tip: "This bug is called IDOR or broken object-level authorization. It tops the OWASP API security list." }],
      ["insight", "Least privilege", "Give each person and service only the access it needs, and review it.",
        W(base, { panel: p("Habits", "check", "~ default deny", "~ short-lived admin access", "~ log every refusal") }),
        { see: "Ana edits, Bob reads, and nothing else is allowed by default. If Bob's account is stolen, the damage is limited to what a viewer can do." }],
    ]);
  }
  {
    const base = {
      nodes: { u: n(0, 3, "browser", "Browser"), a: n(4, 3, "server", "App"), d: n(8, 3, "db", "Database") },
      edges: [e("u", "a", { label: "TLS" }), e("a", "d", { label: "TLS" })], flows: [f(["u", "a", "d"], "req", 1, { back: true })],
    };
    BP.L("encryption", "Keep data unreadable to anyone without the key.", [
      ["concept", "In transit", "TLS encrypts data moving between machines, including inside your own network.", base,
        { see: "Both links are labelled TLS: requests (orange) and replies (teal) are scrambled on the wire. Someone on the same café Wi-Fi sees only noise.",
          tip: "\"Zero trust\" means encrypting internal traffic too, not trusting it just because it's inside the data centre." }],
      ["concept", "Two kinds of key", "Symmetric: one shared key, very fast. Asymmetric: a public key locks, only the private key unlocks.",
        W(base, { viz: [{ type: "table", box: [0, 4.3, 9, 6.6], cols: ["Speed", "Keys", "Used for"], rows: [
            { label: "Symmetric · AES", cells: [{ t: "fast", tone: "good" }, "1 shared", "all the data"], hi: true },
            { label: "Asymmetric · RSA", cells: [{ t: "slow", tone: "warn" }, "public + private", "agree a key"] }] }] }),
        { see: "Below the connection, a table compares the two tools that protect it. Asymmetric keys (slow, a public and a private key) solve how to agree on a secret with a stranger; a fast shared AES key then encrypts all the data." }],
      ["concept", "The TLS handshake", "The browser checks the site's certificate, then both sides agree on a fresh shared key.",
        W(base, { nodes: { a: { tag: { text: "cert: shop.com", tone: "good" } } }, flows: [f(["u", "a"], "event", 1, { back: true })],
          panel: p("Handshake", "shield", "1 hello + certificate", "2 browser trusts the CA?", "3 agree on a session key", "~ 4 AES for the rest") }),
        { see: "Before any data moves, a few messages (blue) go back and forth. The certificate proves the server really is shop.com, and the key exchange produces a key only these two know.",
          tip: "TLS 1.3 does this in one round trip, which is why HTTPS costs so little today." }],
      ["concept", "At rest", "Encrypt disks and backups so a stolen drive is useless.",
        W(base, { nodes: { d: { tag: { text: "encrypted", icon: "lock", tone: "good" } } } }),
        { see: "The database's files are encrypted on disk. The database decrypts as it reads, so the app sees normal data while a copied disk or backup shows only noise.",
          tip: "Cloud databases usually turn this on by default. It protects against stolen hardware, not against a hacked app." }],
      ["concept", "Keys live elsewhere", "Keep keys in a key service, not next to the data, and rotate them.",
        W(base, { nodes: { k: n(8, 5.4, "secret", "Key service", "KMS") }, edges: [...base.edges, e("d", "k", "async")], flows: [...base.flows, f(["d", "k"], "event", 0.4, { back: true })],
          panel: p("Envelope", "lock", "data key encrypts rows", "master key wraps data key", "~ master never leaves KMS") }),
        { see: "The database asks the Key service (blue) to unwrap its data key when needed. The master key never leaves the KMS, so stealing the database alone gets you nothing.",
          tip: "This is envelope encryption, used by AWS KMS and Google Cloud KMS. Rotating the master key doesn't require re-encrypting all your data." }],
      ["concept", "End-to-end", "Only Ana's and Ben's phones hold the keys. The server just passes along scrambled messages.",
        { nodes: { a: n(0, 3, "phone", "Ana"), s: n(4, 3, "server", "Chat server", "", { tag: { text: "sees gibberish", tone: "good" } }), b: n(8, 3, "phone", "Ben") },
          edges: [e("a", "s"), e("s", "b")], flows: [f(["a", "s", "b"], "write", 1)] },
        { see: "Ana's phone encrypts with Ben's public key before sending. The chat server stores and forwards the message (purple) but can't read it; only Ben's phone can.",
          tip: "WhatsApp and Signal use the Signal protocol for this. The trade-off: the server can't search or scan messages." }],
      ["insight", "Hash or encrypt?", "Encryption can be reversed with the key. Hashing can't, so use it for passwords.",
        W(base, { panel: p("Which", "key", "encrypt → you need it back", "hash → you only compare") }),
        { see: "Card numbers you must send to a bank are encrypted, because you need them back. Passwords are hashed, because you only ever compare.",
          tip: "Never invent your own crypto. Use well-known libraries such as libsodium or your platform's built-ins." }],
    ]);
  }

  // ================================================================ DELIVERY
  {
    const base = {
      nodes: { c: n(0, 3, "file", "Your change"), u: n(3, 3, "worker", "Unit tests", "2,000 · 20 s"), i: n(6, 3, "worker", "Integration", "200 · 3 min"), e2: n(9, 3, "browser", "End-to-end", "20 · 10 min") },
      edges: [e("c", "u"), e("u", "i"), e("i", "e2")], flows: [f(["c", "u", "i", "e2"], "event", 0.8)],
    };
    BP.L("testing", "Which tests to write, and how many.", [
      ["concept", "The test pyramid", "Many fast small tests, fewer slow big ones.", W(base, { panel: p("Pyramid", "layers", "unit          many, ms each", "integration   some, seconds", "end-to-end    few, minutes") }),
        { see: "Your change (blue dot) passes three gates in turn. The numbers under each show the shape: 2,000 quick unit tests, 200 integration tests, 20 slow end-to-end tests.",
          tip: "If most of your tests are end-to-end, you have an \"ice-cream cone\": slow, flaky and expensive." }],
      ["concept", "Unit tests", "Test one function with no network or database. Run them on every save.", W(base, { nodes: { i: { state: "idle" }, e2: { state: "idle" } }, flows: [f(["c", "u"], "event", 3)] }),
        { see: "Only the Unit tests box is active, and dots flow fast: each test takes milliseconds, so you get an answer before you've finished reading the code.",
          tip: "A good unit test checks behaviour (\"₹499 with 10% off costs ₹449\"), not internal details, so it survives refactoring." }],
      ["concept", "Fakes for slow parts", "Swap a real payment API for a fake that answers instantly and predictably.",
        W(base, { nodes: { i: { state: "idle" }, e2: { state: "idle" }, fk: n(3, 5.4, "payment", "Fake payments", "always approves") }, edges: [...base.edges, e("u", "fk")], flows: [f(["c", "u"], "event", 3), f(["u", "fk"], "req", 2, { back: true })] }),
        { see: "The unit tests call Fake payments (orange out, teal back) instead of the real provider. It never times out and can be told to decline, so you can test the failure path too." }],
      ["concept", "Integration tests", "Test your code with a real database or queue.", W(base, { nodes: { u: { state: "idle" }, e2: { state: "idle" }, d: n(6, 5.4, "db", "Test DB") }, edges: [...base.edges, e("i", "d")], flows: [f(["i", "d"], "req", 1, { back: true })] }),
        { see: "Now the Integration box talks to a real Test DB. These tests catch problems fakes hide: a wrong SQL query, a missing index, a bad migration.",
          tip: "Testcontainers can start a throwaway Postgres or Kafka in Docker for each test run." }],
      ["concept", "End-to-end tests", "Click through the real app like a user. Keep only the most important paths.", W(base, { nodes: { u: { state: "idle" }, i: { state: "idle" } } }),
        { see: "Only the End-to-end box is active. A real browser signs up, adds to cart and pays, exactly as a customer would, which is slow but proves the pieces fit.",
          tip: "Playwright and Cypress are popular tools. Cover sign-up, login and checkout; leave the rest to faster tests." }],
      ["problem", "Flaky tests", "A test fails 1 run in 20 with no code change. Soon people ignore all failures.",
        W(base, { nodes: { e2: { state: "warn", tag: { text: "fails 1 in 20", tone: "warn" } } }, flows: [f(["c", "u", "i", "e2"], "event", 0.8), f(["i", "e2"], "fail", 0.3)],
          panel: p("Usual causes", "alert", "! fixed sleeps, timing", "! tests sharing data", "~ wait for events, not time", "~ quarantine, then fix") }),
        { see: "Most runs pass, but now and then a red dot fails at End-to-end with nothing changed. A test that lies sometimes teaches the team to ignore red.",
          tip: "Google has reported that about 1 in 7 of its tests showed some flakiness. Track flaky tests like bugs." }],
      ["insight", "Production is the final test", "Release gradually and watch metrics.", base,
        { see: "Every gate passed. Even so, real users will do things no test imagined, so a careful rollout with good monitoring is the last safety net." }],
    ]);
  }
  {
    const pipe = {
      nodes: { dev: n(0, 3, "user", "Developer"), g: n(2.8, 3, "file", "Git push"), ci: n(5.6, 3, "pipeline", "CI", "build + test"), r: n(8.4, 3, "registry", "Image registry") },
      edges: [e("dev", "g"), e("g", "ci"), e("ci", "r")], flows: [f(["dev", "g", "ci", "r"], "event", 0.8)],
    };
    const prod = {
      nodes: { u: n(0, 3, "users", "Users"), lb: n(3.5, 3, "lb", "Load balancer"), old: n(7, 1.4, "server", "Version 1", "", { count: 3 }), nw: n(7, 4.6, "server", "Version 2", "canary") },
      edges: [e("u", "lb"), e("lb", "old"), e("lb", "nw")], flows: [f(["u", "lb", "old"], "req", 2.5, { back: true }), f(["u", "lb", "nw"], "req", 0.4, { back: true })],
    };
    BP.L("cicd", "From git push to production, safely and often.", [
      ["concept", "Every push is built and tested", "CI builds the code, runs the tests and stores a ready-to-ship image.", pipe,
        { see: "A push (blue dot) travels from the developer through CI, which compiles, runs tests and packages a container image into the registry. A failed test stops it there.",
          tip: "Keep CI under about 10 minutes. Slow pipelines make people batch changes, and big batches are riskier." }],
      ["concept", "Deploy automatically", "Passing builds go to staging, then production, with no manual steps.",
        W(pipe, { nodes: { st: n(8.4, 5.4, "server", "Staging") }, edges: [...pipe.edges, e("r", "st")], flows: [...pipe.flows, f(["r", "st"], "event", 0.5)] }),
        { see: "The image now flows on to a Staging copy of the site. The same image, unchanged, is what later goes to production, so what you tested is what you ship.",
          tip: "Real examples: GitHub Actions, GitLab CI, Jenkins, Argo CD." }],
      ["concept", "Blue-green", "Run the new version beside the old one, then switch all traffic at once. Rollback is switching back.",
        W(prod, { nodes: { old: { label: "Blue · v1" }, nw: { label: "Green · v2", sub: "ready, idle", count: 3, state: "idle" } }, flows: [f(["u", "lb", "old"], "req", 2.5, { back: true })],
          panel: p("Switch", "split", "green warmed up and tested", "~ flip balancer → green", "~ trouble? flip back") }),
        { see: "Two full copies exist. All users still go to Blue while Green sits ready; one change at the load balancer moves everyone across in seconds.",
          tip: "A rolling deploy is the cheaper cousin: replace servers a few at a time. No spare fleet, but rollback is slower." }],
      ["concept", "Canary release", "Send 5% of traffic to the new version first and compare its numbers.", prod, [["On new version", "5%"]],
        { see: "Most requests still go to Version 1; a thin stream reaches the single Version 2 canary. If its errors and latency match the old version, the share grows step by step." }],
      ["problem", "Bad release", "Errors rise on the canary. Roll back automatically; most users never noticed.",
        W(prod, { nodes: { nw: { state: "hot", tag: { text: "errors ↑", tone: "bad" } } }, flows: [f(["u", "lb", "old"], "req", 2.5, { back: true }), f(["u", "lb", "nw"], "fail", 0.4)] }), [["Users affected", "5%", "warn"]],
        { see: "Requests to the canary now fail (red) and it's running hot. Because only 5% of users went there, the rollback limits damage to a few minutes for a few people.",
          tip: "Interview tip: when asked how to release safely, say canary plus automatic rollback on error rate and latency." }],
      ["concept", "Feature flags", "Ship code switched off, then turn it on for some users without a deploy.",
        W(prod, { panel: p("Flag", "filter", "new_checkout: on for 10%", "~ off instantly if needed") }),
        { see: "The servers are unchanged; the switch is in a config service the code checks. Deploying code and releasing a feature become two separate decisions.",
          tip: "Delete flags once a feature is fully launched. Old flags pile up into confusing dead code." }],
      ["tradeoff", "Database changes", "Old and new code run together during a rollout, so schema changes must work with both.",
        W(prod, { nodes: { d: n(10.5, 3, "db", "Database") }, edges: [...prod.edges, e("old", "d"), e("nw", "d")], flows: [...prod.flows, f(["old", "d"], "req", 1, { back: true }), f(["nw", "d"], "req", 0.4, { back: true })],
          panel: p("Expand, then contract", "list", "1 add the new column", "2 ship code using both", "3 backfill old rows", "~ 4 drop old column later") }),
        { see: "Version 1 and Version 2 share one database. If v2 renamed a column outright, every v1 server would start failing mid-rollout, so changes go in small backward-compatible steps.",
          tip: "Never rename or drop a column in the same release that stops using it. Rollback needs the old shape to still exist." }],
    ]);
  }
})();
