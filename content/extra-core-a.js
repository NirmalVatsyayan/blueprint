/* Core (A): quiz questions and cheatsheets */
(() => {
  const { T, L } = BP.DATA;
  BP.DATA.Q["corea"] = [
    { l: "networking-basics", q: "A multiplayer game sends player positions 30 times a second. Which transport fits best?", o: ["TCP, so every update arrives", "UDP, because a late update is useless anyway", "HTTP/1.1 with keep-alive", "SMTP"], a: 1, e: "A newer position replaces the old one 33 ms later, so waiting to resend a lost packet only adds lag." },
    { l: "networking-basics", q: "What does a port number identify?", o: ["The machine on the network", "The router path a packet takes", "The program on a machine that should get the data", "The size of each packet"], a: 2, e: "The IP address finds the machine; the port (443, 5432, 22…) picks the program listening on it." },
    { l: "dns", q: "You plan to move your site to a new IP tomorrow. What should you do today?", o: ["Raise the DNS TTL to one week", "Lower the DNS TTL, e.g. to 60 seconds", "Delete the A record", "Add an MX record"], a: 1, e: "Caches keep an answer until its TTL runs out, so a short TTL lets the new IP spread in minutes." },
    { l: "dns", q: "Which server holds the real IP address for shop.example.com?", o: ["A root server", "The .com TLD server", "Your browser's cache", "example.com's authoritative server"], a: 3, e: "Root and TLD servers only point the way; the authoritative server for the domain holds its records." },
    { l: "http-versions", q: "What problem does HTTP/2 multiplexing solve?", o: ["Requests on one connection waiting behind a slow one", "Lost packets stalling all streams", "Certificates expiring", "DNS lookups being slow"], a: 0, e: "HTTP/2 interleaves frames from many streams on one connection, so no request waits for another at the HTTP level." },
    { l: "http-versions", q: "Why does HTTP/3 run on QUIC over UDP instead of TCP?", o: ["UDP is encrypted by default", "So one lost packet stalls only its own stream, not every stream", "UDP packets are bigger", "Browsers can't open TCP connections"], a: 1, e: "TCP delivers bytes strictly in order; QUIC recovers losses per stream and also builds TLS into its one-round-trip setup." },
    { l: "tls", q: "Why does TLS use both asymmetric and symmetric keys?", o: ["Asymmetric keys are faster for bulk data", "Symmetric keys can't encrypt text", "Asymmetric keys safely agree a secret; fast symmetric keys then encrypt the data", "It's required by DNS"], a: 2, e: "Public-key maths is slow, so it's only used in the handshake to set up a shared key like AES for the traffic." },
    { l: "tls", q: "What is mutual TLS (mTLS)?", o: ["TLS with two certificates on the server", "Both client and server present certificates and verify each other", "Running TLS twice for extra safety", "TLS without a certificate authority"], a: 1, e: "In mTLS the client proves its identity too, which is how services in a mesh authenticate each other." },
    { l: "proxies", q: "A company routes all staff web traffic through one server that blocks some sites. What is it?", o: ["A reverse proxy", "A load balancer", "A CDN", "A forward proxy"], a: 3, e: "A forward proxy acts for clients; a reverse proxy acts for servers." },
    { l: "proxies", q: "Which is NOT a typical job of a reverse proxy like nginx?", o: ["TLS termination", "Compressing responses", "Running the app's business logic", "Routing /api and /img to different services"], a: 2, e: "The proxy handles the shared plumbing so app servers only need to run the app's own code." },
    { l: "autoscaling", q: "Your fleet keeps adding and removing a server every few minutes. What helps most?", o: ["A cooldown and a wide gap between scale-out and scale-in thresholds", "Removing the load balancer", "Scaling on memory instead of CPU", "Setting max = min"], a: 0, e: "Flapping comes from thresholds that are too close; a gap and a wait after each change keep the fleet steady." },
    { l: "autoscaling", q: "Traffic spikes every evening at 8 pm, and new servers take 3 minutes to boot. What's the best approach?", o: ["Scale only on CPU", "Scheduled or predictive scaling ahead of 8 pm", "Turn off autoscaling", "Lower the maximum fleet size"], a: 1, e: "Reacting to CPU arrives minutes late; scaling before a known peak means servers are warm when it hits." },
    { l: "sql-nosql", q: "Which need most strongly points to a relational database?", o: ["Storing a cache of session tokens", "Moving money between accounts with all-or-nothing updates", "Writing millions of sensor readings per second", "Finding friends of friends"], a: 1, e: "ACID transactions guarantee both sides of a transfer change together or not at all." },
    { l: "sql-nosql", q: "What does the E in BASE stand for?", o: ["Encrypted", "Exactly-once", "Eventually consistent", "Elastic"], a: 2, e: "BASE systems stay available and let replicas catch up shortly after a write." },
    { l: "data-modeling", q: "How do you model a many-to-many relationship like orders and products in SQL?", o: ["Add a join table with one row per order–product pair", "Store a comma-separated list of product ids in orders", "Put order_id in the products table", "Use two databases"], a: 0, e: "A join table like order_items links them cleanly and can carry extras such as quantity and price paid." },
    { l: "data-modeling", q: "When designing a DynamoDB-style NoSQL table, what should you do first?", o: ["Normalize every entity into its own table", "Pick the number of shards", "Draw the full ER diagram and add joins", "List the access patterns (queries) the app needs"], a: 3, e: "NoSQL keys are designed so each query is one read, so the queries must be known up front." },
    { l: "search-engines", q: "What does an inverted index map?", o: ["Each document to its words", "Each word to the documents that contain it", "Each user to their searches", "Each shard to its replica"], a: 1, e: "Like a book's index, it lets a search jump straight from a word to the matching documents." },
    { l: "search-engines", q: "What's the safest way to keep Elasticsearch in sync with Postgres?", o: ["Have the app write to both", "Re-index everything every minute", "Change data capture from the database log into an indexer", "Query Postgres with LIKE instead"], a: 2, e: "CDC reads every committed change from the log, so the index can't silently miss a write like dual writes can." },
    { l: "delivery-semantics", q: "A queue delivers at-least-once. What must the consumer do to avoid double charges?", o: ["Ack before processing", "Be idempotent, e.g. dedupe by a unique message id", "Use a bigger queue", "Process messages in parallel"], a: 1, e: "At-least-once means duplicates happen; recording processed ids with the work makes repeats harmless." },
    { l: "delivery-semantics", q: "A consumer acks a message as soon as it receives it, then crashes before processing. What guarantee is that?", o: ["Exactly-once", "At-least-once", "At-most-once", "Ordered delivery"], a: 2, e: "The broker thinks it's done and won't redeliver, so the message is lost." },
    { l: "stream-processing", q: "What does a watermark tell a stream processor?", o: ["That it has probably seen all events up to a certain event time", "How much memory is left", "The newest Kafka offset", "Which user sent the event"], a: 0, e: "When the watermark passes a window's end, the window can be closed and its result sent." },
    { l: "stream-processing", q: "Which window groups a user's clicks until they've been inactive for 30 minutes?", o: ["Tumbling", "Sliding", "Hopping", "Session"], a: 3, e: "Session windows have no fixed length; they close after a gap of inactivity." },
  ];
  BP.DATA.SHEETS.push(
    { g: "System design", t: "Networking essentials", i: "network", b: T([
      ["IP", "Address of a machine; packets hop router to router"],
      ["Port", "Picks the program: 443 HTTPS, 5432 Postgres, 22 SSH"],
      ["TCP", "Handshake, ordered, resends lost packets"],
      ["UDP", "No setup, no resend; calls, games, DNS"],
      ["DNS", "Name → IP; cached for the record's TTL"],
      ["HTTP/1.1", "Keep-alive; one request at a time per connection"],
      ["HTTP/2", "Many streams on one TCP connection"],
      ["HTTP/3", "QUIC on UDP; no cross-stream stalls"],
      ["TLS 1.3", "1 round trip; encrypts, verifies the site"],
      ["Reverse proxy", "TLS, compression, caching, routing for servers"],
    ], ["Term", "In one line"]) },
    { g: "System design", t: "Picking a database", i: "database", b: T([
      ["Relational (Postgres)", "Joins, transactions, money", "Hard to shard"],
      ["Document (MongoDB)", "Whole objects as JSON", "Weak cross-doc joins"],
      ["Key-value (Redis, DynamoDB)", "Fast lookups by key", "Few query shapes"],
      ["Wide-column (Cassandra)", "Huge write volume by key", "Model per query"],
      ["Graph (Neo4j)", "Many-hop relationships", "Niche, harder to scale"],
      ["Search (Elasticsearch)", "Full-text, ranking", "A copy, not the truth"],
    ], ["Type", "Great for", "Watch out"]) },
  );
})();
