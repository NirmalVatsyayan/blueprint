/* Code Design Patterns · Architecture Patterns. */
(() => {
  const { n, e, f, p } = BP.S, W = BP.S.with;
  const code = (title, ...lines) => p(title, "code", ...lines);

  // ================================================================ CODE DESIGN PATTERNS
  {
    const ocp = {
      nodes: { c: n(0, 3.2, "app", "Checkout"), i: n(3.5, 3.2, "iface", "PaymentMethod"), a: n(7, 1, "class", "Card"), b: n(7, 3.2, "class", "UPI"), w: n(7, 5.4, "class", "Wallet", "new · no edits") },
      edges: [e("c", "i"), e("i", "a"), e("i", "b"), e("i", "w")], flows: [f(["c", "i", "w"], "req", 0.8, { back: true })],
    };
    const dip = {
      nodes: { s: n(0, 3, "class", "OrderService"), i: n(3.5, 3, "iface", "Repository"), m: n(7, 1.4, "db", "MySqlRepo"), t: n(7, 4.6, "cache", "InMemoryRepo", "for tests") },
      edges: [e("s", "i"), e("i", "m"), e("i", "t", "async")], flows: [f(["s", "i", "m"], "req", 0.8, { back: true })],
    };
    BP.L("solid", "Five rules that keep code easy to change.", [
      ["problem", "One class does everything", "OrderManager prices orders, saves them and sends emails. Any change risks breaking the rest.", {
        nodes: { o: n(3.5, 3, "class", "OrderManager", "price · save · email", { state: "warn", tag: { text: "3 reasons to change", tone: "bad" } }), d: n(7.5, 1.4, "db", "Database"), m: n(7.5, 4.6, "mail", "Email") },
        edges: [e("o", "d"), e("o", "m")], flows: [f(["o", "d"], "write", 0.8), f(["o", "m"], "event", 0.8)] },
        { see: "OrderManager sits in the middle with lines to the Database and the Email service. The red tag counts its reasons to change: pricing rules, storage and email wording. A tweak to an email means retesting checkout.",
          tip: "Smell: a class named Manager, Helper or Utils, or a file over 1,000 lines, usually has several jobs." }],
      ["fix", "S — single responsibility", "Split it so each class has one job and one reason to change.", {
        nodes: { c: n(0, 3.2, "app", "Checkout"), pr: n(3.5, 1, "class", "Pricing"), rp: n(3.5, 3.2, "class", "OrderRepo"), ml: n(3.5, 5.4, "class", "Mailer"), d: n(7, 3.2, "db", "Database"), m: n(7, 5.4, "mail", "Email") },
        edges: [e("c", "pr"), e("c", "rp"), e("c", "ml"), e("rp", "d"), e("ml", "m")], flows: [f(["c", "pr"], "req", 0.8, { back: true }), f(["c", "rp", "d"], "write", 0.8), f(["c", "ml", "m"], "event", 0.8)] },
        { see: "Checkout now calls three small classes. Pricing answers back, OrderRepo writes to the Database (purple) and Mailer sends to Email (blue). Each box changes for one reason only.",
          tip: "Interview tip: define S as 'one reason to change', meaning one group of people who would ask for changes. It doesn't mean 'one method'." }],
      ["problem", "O — before: the if-chain", "Checkout checks the payment type in a long if/else. Adding Wallet means editing and retesting Checkout.",
        W(ocp, { nodes: { i: null, c: { tag: { text: "if card… elif upi…", tone: "warn" } }, w: { sub: "", state: "warn", tag: { text: "edit Checkout", tone: "bad" } } },
          edges: [e("c", "a"), e("c", "b"), e("c", "w")], flows: [f(["c", "w"], "req", 0.8, { back: true })],
          panel: code("Before", "pay(type, amt):", "  if type == \"card\": …", "  elif type == \"upi\": …", "! elif type == \"wallet\": …") }),
        { see: "Checkout draws its own line to every payment class. The panel shows why: one function that checks the type. Wallet's red tag says the price of adding it: you must open Checkout again." }],
      ["fix", "O — open for extension", "Add a new payment method as a new class. Checkout never changes.",
        W(ocp, { panel: code("After", "interface PaymentMethod", "  pay(amt)", "class Wallet implements …", "~ checkout: method.pay(amt)") }),
        { see: "Checkout now talks only to the PaymentMethod interface (purple puzzle). Card, UPI and Wallet plug in underneath. The dots go to Wallet, the new class, and Checkout's code didn't change.",
          tip: "Real world: Java's Comparator or VS Code extensions. New behaviour arrives as new code, not edits to the core." }],
      ["problem", "L — keep the promise", "ReadOnlyStore claims to be a Storage but throws on save(). Code that trusted Storage breaks.", {
        nodes: { c: n(0, 3, "app", "Uploader"), i: n(3.5, 3, "iface", "Storage", "save() · load()"), s: n(7, 1.4, "class", "S3Store"), r: n(7, 4.6, "class", "ReadOnlyStore", "", { state: "hot", tag: { text: "save() throws", tone: "bad" } }) },
        edges: [e("c", "i"), e("i", "s"), e("i", "r")], flows: [f(["c", "i", "s"], "write", 0.8), f(["c", "i", "r"], "fail", 0.8)] },
        { see: "Uploader trusts the Storage interface. Calls through S3Store work (purple). The same call through ReadOnlyStore turns red because save() throws, so the subtype broke a promise the interface made.",
          tip: "Test: if the caller needs 'if (x instanceof ReadOnlyStore)', the subtype doesn't really fit. The classic example is Square extending Rectangle." }],
      ["concept", "I — small interfaces", "Don't force classes to implement methods they can't support. Split big interfaces into small ones.", {
        nodes: { p1: n(0, 1.4, "iface", "Printable"), p2: n(0, 4.6, "iface", "Scannable"), b: n(4, 1.4, "class", "BasicPrinter", "print only"), o: n(4, 4.6, "class", "OfficeMachine", "print + scan") },
        edges: [e("p1", "b"), e("p1", "o"), e("p2", "o")], flows: [],
        panel: code("Small interfaces", "Printable { print() }", "Scannable { scan() }", "~ Office: both", "~ Basic: Printable only") },
        { see: "Two small interfaces sit on the left. BasicPrinter connects only to Printable, while OfficeMachine connects to both. Nobody has to write a fake scan() that throws." }],
      ["problem", "D — before: hard-wired", "OrderService builds its own MySqlRepo. Tests now need a real MySQL, and changing databases means editing the service.",
        W(dip, { nodes: { i: null, s: { tag: { text: "new MySqlRepo()", tone: "bad" } }, t: { state: "idle", tag: { text: "can't plug in", tone: "bad" } } },
          edges: [e("s", "m"), e("s", "t", "off")], flows: [f(["s", "m"], "req", 0.8, { back: true })], panel: code("Before", "class OrderService:", "  repo = new MySqlRepo()", "! tests need real MySQL") }),
        { see: "OrderService has a solid line straight to MySqlRepo because it creates it itself. InMemoryRepo is greyed out and disconnected: there's no way to hand it in." }],
      ["fix", "D — depend on abstractions", "OrderService needs \"a repository\", not MySQL. Pass the real one in production and a fake one in tests.",
        W(dip, { panel: code("After", "class OrderService:", "  init(repo: Repository)", "~ prod: MySqlRepo()", "~ test: InMemoryRepo()") }),
        { see: "OrderService now points only at the Repository interface. In production MySqlRepo is plugged in (dots), and the dashed line to InMemoryRepo is the swap used in tests. Both sides depend on the interface in the middle.",
          tip: "Spring, NestJS and ASP.NET wire this up for you. The Dependency Injection lesson shows how." }],
    ]);
  }

  {
    const fac = {
      nodes: { c: n(0, 3, "app", "Checkout"), fa: n(3.5, 3, "class", "PaymentFactory", "create(type)", { icon: "cog" }), a: n(7, 1.4, "object", "Card"), b: n(7, 4.6, "object", "UPI") },
      edges: [e("c", "fa"), e("fa", "a"), e("fa", "b")], flows: [f(["c", "fa", "b"], "req", 0.8, { back: true })],
    };
    BP.L("creational", "Factory, Builder, Singleton and friends: ways to create objects.", [
      ["problem", "`new` scattered everywhere", "Every caller decides which class to create, so adding a type means editing them all.",
        W(fac, { nodes: { fa: null, c: { tag: { text: "if card… elif upi…", tone: "warn" } } }, edges: [e("c", "a"), e("c", "b")], flows: [f(["c", "a"], "req", 0.6), f(["c", "b"], "req", 0.6)] }),
        { see: "Checkout draws lines straight to Card and UPI and picks the class itself (amber tag). Copy that if/else into ten callers and adding Wallet means ten edits.",
          tip: "Smell: the same switch on a type string that creates objects shows up in many files." }],
      ["fix", "Factory", "One place decides which object to build. Callers just ask for \"a payment for upi\".",
        W(fac, { panel: code("Factory", "create(type):", "  \"card\" → new Card()", "  \"upi\"  → new UPI()", "~ create(\"upi\").pay(499)") }),
        { see: "Checkout asks PaymentFactory for a payment and the dots travel to UPI and back. Only the factory knows the concrete classes, so a new type is one change in one place.",
          tip: "Real world: Java's Calendar.getInstance() and Python's logging.getLogger() hand you an object without you naming its class." }],
      ["concept", "Abstract Factory", "A factory for a family of matching objects — every part of a dark theme comes from one DarkTheme factory.", {
        nodes: { c: n(0, 3, "app", "App"), i: n(3.5, 3, "iface", "ThemeFactory"), l: n(7, 1.4, "class", "LightTheme", "button · menu"), d: n(7, 4.6, "class", "DarkTheme", "button · menu") },
        edges: [e("c", "i"), e("i", "l"), e("i", "d")], flows: [f(["c", "i", "d"], "req", 0.8, { back: true })],
        panel: code("Abstract Factory", "f = DarkTheme()", "btn  = f.button()", "menu = f.menu()", "~ parts always match") },
        { see: "App only knows the ThemeFactory interface. It picks DarkTheme once, and every button and menu that comes back is dark. Light and dark parts can never get mixed." }],
      ["concept", "Builder", "Build a complex object step by step, then call build().", {
        nodes: { c: n(0, 3, "app", "Report page"), b: n(3.5, 3, "class", "QueryBuilder", "", { icon: "hammer" }), o: n(7, 3, "doc", "SQL query") },
        edges: [e("c", "b"), e("b", "o")], flows: [f(["c", "b", "o"], "write", 0.8)],
        panel: code("Builder", "new QueryBuilder()", ".select(\"name\")", ".where(\"age > 18\")", "~ .limit(10).build()") },
        { see: "Report page calls QueryBuilder one step at a time. Only build() writes out the finished SQL query (purple dot), so nobody ever holds a half-built object.",
          tip: "Smell: a long constructor like new Pizza(true, false, true, null, 2). OkHttp's Request.Builder and Lombok's @Builder fix exactly this." }],
      ["tradeoff", "Singleton", "Exactly one shared instance, like app config. Handy, but it's a hidden global that makes testing harder.", {
        nodes: { a: n(0, 1, "class", "Billing"), b: n(0, 3.2, "class", "Search"), c: n(0, 5.4, "class", "Email"), s: n(4, 3.2, "object", "Config", "the only one", { tag: { text: "global state", tone: "warn" } }) },
        edges: [e("a", "s"), e("b", "s"), e("c", "s")], flows: [f(["a", "s"], "req", 0.5, { back: true }), f(["b", "s"], "req", 0.5, { back: true }), f(["c", "s"], "req", 0.5, { back: true })],
        panel: code("Singleton", "class Config:", "  static instance", "  get() → instance", "! any code can reach it") },
        { see: "Billing, Search and Email all reach the same Config box, and there is only one. Access is easy, but the amber tag is the catch: each class depends on it without saying so.",
          tip: "Interview tip: create one instance at startup and pass it in (dependency injection). You keep 'only one', and tests can swap in a fake." }],
      ["concept", "Prototype", "Copy a ready-made object instead of building one from scratch.", {
        nodes: { t: n(0, 3, "doc", "Invoice template"), a: n(4, 1.4, "doc", "Invoice #81", "clone + edit"), b: n(4, 4.6, "doc", "Invoice #82", "clone + edit") },
        edges: [e("t", "a"), e("t", "b")], flows: [f(["t", "a"], "write", 0.6), f(["t", "b"], "write", 0.6)],
        panel: code("Prototype", "inv = template.clone()", "inv.number = 82", "~ copy, then edit", "! deep or shallow copy?") },
        { see: "The invoice template on the left is copied twice (purple dots). Each copy gets its own number and edits, and nothing is rebuilt from scratch." }],
      ["insight", "Which one when", "Many types behind one call: Factory. Matching sets: Abstract Factory. Many options: Builder. One shared thing: Singleton. Cheap copies: Prototype.",
        W(fac, { panel: p("Pick by pain", "list", "which class? → Factory", "matching set → Abstract", "many options → Builder", "one shared → Singleton", "~ else: plain new") }),
        { see: "Back to the factory picture, the one most code needs. The panel maps each pain to the pattern that removes it.",
          tip: "Start with plain 'new'. Add a creational pattern only when one of these pains actually shows up." }],
    ]);
  }

  {
    BP.L("structural", "Adapter, Facade, Decorator, Proxy, Composite, Bridge, Flyweight: ways to fit objects together.", [
      ["concept", "Adapter", "Wrap an awkward API so it fits the interface your code expects.", {
        nodes: { c: n(0, 3, "app", "Checkout", "pay(₹)"), a: n(3.5, 3, "class", "VendorAdapter", "", { icon: "puzzle" }), v: n(7, 3, "tool", "Vendor SDK", "charge_cents()") },
        edges: [e("c", "a"), e("a", "v")], flows: [f(["c", "a", "v"], "req", 0.8, { back: true })],
        panel: code("Adapter", "pay(rupees):", "  cents = rupees * 100", "  sdk.charge_cents(cents)", "~ pay(499) → 49900") },
        { see: "Checkout speaks pay(₹) but the Vendor SDK only understands charge_cents(). The adapter sits between them and translates each call, so the dots pass through it both ways.",
          tip: "Real world: SLF4J adapts many Java loggers to one API. Wrapping a vendor SDK also makes it easy to switch vendors later." }],
      ["concept", "Facade", "One simple front door over a messy set of parts.", {
        nodes: { c: n(0, 3, "app", "Shop app"), fa: n(3.5, 3, "class", "OrderFacade", "placeOrder()"), a: n(7, 0.8, "service", "Inventory"), b: n(7, 3, "payment", "Payments"), d: n(7, 5.2, "service", "Shipping") },
        edges: [e("c", "fa"), e("fa", "a"), e("fa", "b"), e("fa", "d")], flows: [f(["c", "fa"], "req", 0.8, { back: true }), f(["fa", "a"], "event", 0.6), f(["fa", "b"], "event", 0.6), f(["fa", "d"], "event", 0.6)],
        panel: code("Facade", "placeOrder(cart):", "  inventory.reserve(cart)", "  payments.charge(cart)", "  shipping.book(cart)") },
        { see: "The shop app makes one call to OrderFacade. The facade then fans out three calls (blue) to Inventory, Payments and Shipping, and the app never learns their order or details." }],
      ["concept", "Decorator", "Wrap an object to add behaviour — logging, caching — without changing it. Wrappers stack.", {
        nodes: { c: n(0, 3, "app", "Caller"), l: n(2.8, 3, "class", "Logging", "wraps"), k: n(5.6, 3, "class", "Caching", "wraps"), r: n(8.4, 3, "class", "UserRepo"), d: n(11.2, 3, "db", "Database") },
        edges: [e("c", "l"), e("l", "k"), e("k", "r"), e("r", "d")], flows: [f(["c", "l", "k", "r", "d"], "req", 0.8, { back: true })],
        panel: code("Decorator", "repo = UserRepo(db)", "repo = Caching(repo)", "repo = Logging(repo)", "~ same get(id) for caller") },
        { see: "A call passes through Logging, then Caching, then reaches UserRepo and the database. Each wrapper has the same interface as the thing inside, so they stack in any order.",
          tip: "Real world: Java's new BufferedReader(new FileReader(f)), and Python's @decorators on functions." }],
      ["concept", "Proxy", "A stand-in that controls access: load lazily, cache, check permissions, or call a remote object.", {
        nodes: { c: n(0, 3, "app", "Gallery"), px: n(3.5, 3, "class", "ImageProxy", "loads on first view", { icon: "eye" }), o: n(7, 3, "file", "Big image", "40 MB", { state: "idle" }) },
        edges: [e("c", "px"), e("px", "o", "async")], flows: [f(["c", "px"], "req", 0.8, { back: true })],
        panel: code("Proxy", "show():", "  if !img: img = load()", "  img.show()", "~ 40 MB only when viewed") },
        { see: "Gallery talks to ImageProxy, which looks exactly like an image. The real 40 MB file stays grey on a dashed line until someone actually views it.",
          tip: "Real world: ORMs like Hibernate return proxies that load data lazily, and gRPC client stubs are proxies for remote objects." }],
      ["concept", "Composite", "Treat one item and a group the same way — a folder's size() adds up everything inside it.", {
        nodes: { r: n(0, 3.2, "object", "Folder", "size() = 9 MB", { icon: "layers" }), a: n(3.5, 1, "file", "a.txt", "1 MB"), s: n(3.5, 3.2, "object", "Folder", "size() = 6 MB", { icon: "layers" }), b: n(3.5, 5.4, "file", "b.png", "2 MB"), c: n(7, 3.2, "file", "c.mp4", "6 MB") },
        edges: [e("r", "a"), e("r", "s"), e("r", "b"), e("s", "c")], flows: [f(["c", "s", "r"], "event", 0.6)],
        panel: code("Composite", "File.size(): bytes", "Folder.size():", "  sum(k.size() for kids)", "~ caller: root.size()") },
        { see: "The root folder holds two files and a sub-folder. Sizes flow up (blue) from c.mp4 to its folder and on to the root: 1 + 6 + 2 = 9 MB. The caller never checks which is a file and which is a folder." }],
      ["concept", "Bridge", "Keep two dimensions separate. Shapes use a Renderer, so 3 shapes × 3 renderers is 6 classes, not 9.", {
        nodes: { a: n(0, 1.4, "class", "Circle"), b: n(0, 4.6, "class", "Square"), i: n(3.5, 3, "iface", "Renderer"), s: n(7, 1.4, "class", "SVG"), k: n(7, 4.6, "class", "Canvas") },
        edges: [e("a", "i"), e("b", "i"), e("i", "s"), e("i", "k")], flows: [f(["a", "i", "s"], "req", 0.6), f(["b", "i", "k"], "req", 0.6)],
        panel: code("Bridge", "class Circle(Shape):", "  draw(): r.circle(x, y)", "Circle(r = SVG())", "~ add either side freely") },
        { see: "Shapes sit on the left and renderers on the right, joined through one Renderer interface. Adding a shape or a renderer means one new class, not a new class for every pairing.",
          tip: "Real world: JDBC is a bridge. Your code uses one API and each database ships a driver for it." }],
      ["concept", "Flyweight", "Share the heavy, common part. 10,000 trees point to one model and each stores only its position.", {
        nodes: { a: n(0, 1, "object", "Tree #1", "x, y"), b: n(0, 3.2, "object", "Tree #2", "x, y"), c: n(0, 5.4, "object", "Tree #10,000", "x, y"), m: n(4, 3.2, "data", "Shared model", "mesh + texture") },
        edges: [e("a", "m"), e("b", "m"), e("c", "m")], flows: [],
        panel: code("Flyweight", "model = cache[\"oak\"]", "Tree(x, y, model)", "~ heavy part shared", "# each tree: just x, y") }, [["Memory", "2 GB → 20 MB", "good"]],
        { see: "Three of the 10,000 trees are shown. Each stores only x and y and points at the single shared model, which is why memory drops from 2 GB to 20 MB." }],
      ["insight", "Look-alikes", "Adapter, Decorator, Proxy and Facade all wrap something. Ask what the wrapper is for.", {
        nodes: { c: n(0, 3, "app", "Your code"), w: n(3.5, 3, "class", "Wrapper", "", { icon: "puzzle" }), t: n(7, 3, "object", "Wrapped thing") },
        edges: [e("c", "w"), e("w", "t")], flows: [f(["c", "w", "t"], "req", 0.8, { back: true })],
        panel: p("Why wrap?", "puzzle", "Adapter → new interface", "Decorator → add behaviour", "Proxy → control access", "Facade → simpler front") },
        { see: "One caller, one wrapper, one wrapped object: all four patterns look like this picture. Only the wrapper's job differs, as the panel lists.",
          tip: "Interview tip: 'Decorator vs Proxy' is a common question. Same shape, different intent: one adds behaviour, the other controls access." }],
    ], "Intermediate");
  }

  {
    const strat = {
      nodes: { c: n(0, 3.2, "app", "Cart"), i: n(3.5, 3.2, "iface", "ShippingCost"), a: n(7, 1, "class", "Standard"), b: n(7, 3.2, "class", "Express"), d: n(7, 5.4, "class", "Free", "orders > ₹999") },
      edges: [e("c", "i"), e("i", "a"), e("i", "b"), e("i", "d")], flows: [f(["c", "i", "b"], "req", 0.8, { back: true })],
    };
    BP.L("behavioral", "Strategy, Observer, Command, State and Template Method: ways objects share work.", [
      ["problem", "If-chains everywhere", "Cart works out shipping with if standard… elif express… elif free. Every new rule edits the same function.",
        W(strat, { nodes: { i: null, c: { tag: { text: "if/elif × 3", tone: "warn" } } }, edges: [e("c", "a"), e("c", "b"), e("c", "d")], flows: [f(["c", "b"], "req", 0.8, { back: true })],
          panel: code("Before", "cost(cart, mode):", "  if mode == \"std\": …", "  elif mode == \"exp\": …", "! elif … keeps growing") }),
        { see: "Cart draws its own line to every shipping rule. The amber tag marks the growing if-chain, so each new rule means editing and retesting Cart.",
          tip: "Smell: the same switch on a 'type' or 'mode' string appears in several places." }],
      ["concept", "Strategy", "Swap an algorithm at runtime. Shipping cost uses Standard, Express or Free without if-chains.",
        W(strat, { panel: code("Strategy", "interface ShippingCost", "  calc(cart)", "cart.ship = Express()", "~ cart.ship.calc(cart)") }),
        { see: "Cart now only knows the ShippingCost interface (purple). Standard, Express and Free plug in underneath, and the dots show Express chosen right now. Swap it at runtime without touching Cart.",
          tip: "Real world: the comparator you pass to sort(), or Passport.js 'strategies' for each login method." }],
      ["concept", "Observer", "Objects subscribe to a subject and get told when it changes.", {
        nodes: { s: n(0, 3.2, "object", "Stock price", "", { icon: "trend" }), a: n(4, 1, "monitor", "Chart"), b: n(4, 3.2, "app", "Price alert"), c: n(4, 5.4, "file", "Audit log") },
        edges: [e("s", "a", "async"), e("s", "b", "async"), e("s", "c", "async")], flows: [f(["s", "a"], "event", 1), f(["s", "b"], "event", 1), f(["s", "c"], "event", 1)],
        panel: code("Observer", "price.subscribe(chart)", "price.subscribe(alert)", "price.set(812)", "~ → each one is notified") },
        { see: "The stock price pushes an event (blue) to Chart, Price alert and Audit log at the same time. The price doesn't know or care what each one does with it.",
          tip: "Real world: addEventListener in the browser and RxJS. A common bug is forgetting to unsubscribe, which leaks memory." }],
      ["concept", "Command", "Turn an action into an object. Now it can be queued, logged or undone.", {
        nodes: { ed: n(0, 3, "app", "Editor"), c: n(3.5, 3, "object", "BoldCommand", "do() · undo()"), d: n(7, 3, "doc", "Document"), h: n(3.5, 5.4, "queue", "Undo stack") },
        edges: [e("ed", "c"), e("c", "d"), e("c", "h", "async")], flows: [f(["ed", "c", "d"], "write", 0.8), f(["c", "h"], "event", 0.6)],
        panel: code("Command", "cmd = Bold(doc, range)", "cmd.do()", "undo.push(cmd)", "~ Ctrl+Z: undo.pop().undo()") },
        { see: "The editor wraps 'make bold' in a BoldCommand object. It changes the Document (purple) and is also pushed onto the Undo stack (blue), so Ctrl+Z can pop it and call undo()." }],
      ["concept", "State", "An object's behaviour depends on its state. Each state is its own class, so no giant switch.", {
        nodes: { a: n(0, 3, "object", "Placed"), b: n(3.5, 3, "object", "Paid"), c: n(7, 3, "object", "Shipped") },
        edges: [e("a", "b", { label: "pay()" }), e("b", "c", { label: "ship()" })], flows: [f(["a", "b", "c"], "event", 0.6)],
        panel: code("State", "order.cancel()", "  → state.cancel(order)", "~ Placed: refund nothing", "~ Paid: refund", "! Shipped: not allowed") },
        { see: "An order moves Placed → Paid → Shipped along the labelled arrows. Each box is a class with its own cancel(), so the order just asks its current state what to do.",
          tip: "Smell: the same switch on status repeated in many methods. Libraries like XState make the states explicit." }],
      ["concept", "Template Method", "A base class fixes the steps; subclasses fill in the parts that differ.", {
        nodes: { b: n(3.5, 1, "class", "Exporter", "open → write → close"), c: n(1.5, 4.6, "class", "CsvExporter", "write()"), j: n(5.5, 4.6, "class", "JsonExporter", "write()") },
        edges: [e("b", "c"), e("b", "j")], flows: [],
        panel: code("Template Method", "export():", "  open(); write(); close()", "CsvExporter.write(): …", "~ order fixed in base") },
        { see: "Exporter at the top fixes the order: open, write, close. CsvExporter and JsonExporter below fill in only write(), so no subclass can skip closing the file." }],
      ["insight", "Strategy vs State", "Same shape, different driver. The caller picks a strategy; a state object picks the next state itself.",
        W(strat, { panel: p("Who switches?", "refresh", "Strategy → the caller", "State → the object itself", "~ both replace if-chains") }),
        { see: "This is the Strategy picture again: Cart chose Express. With State, the switch would come from inside, like an order moving itself from Paid to Shipped.",
          tip: "Interview tip: draw both as the same class diagram, then explain who triggers the switch." }],
    ], "Intermediate");
  }

  {
    const chain = {
      nodes: { r: n(0, 3, "browser", "Request"), a: n(2.8, 3, "auth", "Auth"), l: n(5.6, 3, "limiter", "Rate limit"), v: n(8.4, 3, "class", "Validate", "", { icon: "check" }), h: n(11.2, 3, "class", "Handler") },
      edges: [e("r", "a"), e("a", "l"), e("l", "v"), e("v", "h")], flows: [f(["r", "a", "l", "v", "h"], "req", 0.8, { back: true })],
    };
    BP.L("behavioral-2", "Chain of Responsibility, Iterator, Mediator, Memento, Visitor and Interpreter.", [
      ["concept", "Chain of Responsibility", "Pass a request along a line of handlers. Each one handles it or passes it on — like web middleware.",
        W(chain, { panel: code("Chain", "handle(req):", "  if !ok(req): return 401", "  next.handle(req)", "~ app.use(auth)") }),
        { see: "A request walks left to right through Auth, Rate limit and Validate before reaching the Handler. Any link can stop it early (bad token, too many calls) or pass it on.",
          tip: "Real world: Express and Koa middleware, servlet filters, and DOM event bubbling." }],
      ["concept", "Iterator", "Walk any collection with next(), without knowing if it's a list, a tree or a database cursor.", {
        nodes: { c: n(0, 3.2, "app", "Report"), i: n(3.5, 3.2, "iface", "Iterator", "next()"), a: n(7, 1, "data", "List"), b: n(7, 3.2, "object", "Tree", "", { icon: "network" }), d: n(7, 5.4, "db", "DB cursor") },
        edges: [e("c", "i"), e("i", "a"), e("i", "b"), e("i", "d")], flows: [f(["c", "i", "b"], "req", 0.8, { back: true })],
        panel: code("Iterator", "it = items.iterator()", "while it.hasNext():", "  use(it.next())", "~ same loop, any source") },
        { see: "Report asks the Iterator for the next item, and right now it's walking the Tree (dots). The same loop would work for the List or the DB cursor, because all three hide behind next()." }],
      ["concept", "Mediator", "Parts talk through one hub instead of to each other, so they stay independent.", {
        nodes: { a: n(0, 1, "user", "Ana"), b: n(0, 5.4, "user", "Ben"), m: n(3.5, 3.2, "class", "ChatRoom", "mediator", { icon: "message" }), c: n(7, 1, "user", "Chen"), d: n(7, 5.4, "user", "Dee") },
        edges: [e("a", "m"), e("b", "m"), e("c", "m"), e("d", "m")], flows: [f(["a", "m", "c"], "event", 0.8), f(["d", "m", "b"], "event", 0.8)],
        panel: code("Mediator", "room.send(ana, \"hi\")", "  for u in room.users:", "    u.receive(\"hi\")", "~ users never call users") },
        { see: "Ana, Ben, Chen and Dee each connect only to the ChatRoom. Ana's message goes to the room and on to Chen, and Dee's reaches Ben the same way. Nobody holds a reference to anyone else.",
          tip: "Watch out: a mediator can grow into a god object. Air-traffic control is the classic real-life example." }],
      ["concept", "Memento", "Save a snapshot of an object's state so you can restore it later, without exposing its insides.", {
        nodes: { ed: n(0, 3, "app", "Editor"), s: n(3.5, 3, "object", "Snapshot", "opaque"), h: n(7, 3, "store", "History") },
        edges: [e("ed", "s"), e("s", "h")], flows: [f(["ed", "s", "h"], "write", 0.6), f(["h", "s", "ed"], "event", 0.4)],
        panel: code("Memento", "snap = editor.save()", "history.push(snap)", "# later:", "~ editor.restore(snap)") },
        { see: "The editor saves a snapshot into History (purple). To undo, a snapshot travels back (blue) and the editor restores itself. History can store it but can't look inside." }],
      ["concept", "Visitor", "Add new operations to a set of classes without editing them. Each visitor is one operation.", {
        nodes: { a: n(0, 1.4, "object", "Circle"), b: n(0, 4.6, "object", "Square"), v: n(4, 1.4, "class", "AreaVisitor"), x: n(4, 4.6, "class", "SvgExporter") },
        edges: [e("v", "a"), e("v", "b"), e("x", "a"), e("x", "b")], flows: [f(["v", "a"], "req", 0.5), f(["x", "b"], "req", 0.5)],
        panel: code("Visitor", "shape.accept(v)", "Circle.accept(v):", "  v.visitCircle(this)", "~ new operation = new visitor") },
        { see: "Circle and Square on the left never change. Each visitor on the right is one operation, area or SVG export, and it visits every kind of shape.",
          tip: "Real world: compilers and linters walk syntax trees with visitors (Babel plugins, ESLint rules). The cost: adding a new shape means updating every visitor." }],
      ["concept", "Interpreter", "Turn a tiny language into objects you can evaluate — like rules a user types.", {
        nodes: { t: n(0, 3, "doc", "Rule", "price > 100 AND in_stock"), pa: n(3.5, 3, "class", "Parser"), tr: n(7, 3, "object", "Rule tree", "", { icon: "network" }), r: n(10.5, 3, "object", "true", "", { icon: "check" }) },
        edges: [e("t", "pa"), e("pa", "tr"), e("tr", "r")], flows: [f(["t", "pa", "tr", "r"], "event", 0.8)],
        panel: code("Interpreter", "And(", "  Gt(price, 100),", "  Var(in_stock))", "~ .eval(item) → true") },
        { see: "The typed rule goes into a Parser, which builds a tree of small objects. Evaluating that tree against an item gives true." }],
      ["insight", "Pick by the question", "Who handles it? Chain. How do I walk it? Iterator. Who talks to whom? Mediator. Can I go back? Memento. New operation? Visitor.",
        W(chain, { panel: p("Cheat sheet", "list", "who handles? → Chain", "walk items? → Iterator", "many talkers? → Mediator", "undo? → Memento", "new op? → Visitor") }),
        { see: "The middleware chain from step 1 is the one you'll meet most often in real code. The panel maps each question to the pattern that answers it.",
          tip: "Patterns are shared words: saying 'this is a chain' in a code review replaces a paragraph of explanation." }],
    ], "Advanced");
  }

  {
    const hard = {
      nodes: { s: n(0, 3, "class", "OrderService", "", { tag: { text: "new MySqlRepo()", tone: "bad" } }), d: n(4, 1.4, "db", "MySQL"), m: n(4, 4.6, "mail", "SMTP") },
      edges: [e("s", "d"), e("s", "m")], flows: [f(["s", "d"], "req", 0.8, { back: true }), f(["s", "m"], "event", 0.6)],
      panel: code("Before", "class OrderService:", "  repo = new MySqlRepo()", "  mail = new SmtpMailer()"),
    };
    const inj = {
      nodes: { w: n(0, 3, "app", "main()", "wires it up", { icon: "workflow" }), r: n(3.5, 1.4, "db", "MySqlRepo"), m: n(3.5, 4.6, "mail", "SmtpMailer"), s: n(7, 3, "class", "OrderService", "(repo, mailer)") },
      edges: [e("w", "r"), e("w", "m"), e("r", "s"), e("m", "s")], flows: [f(["w", "r", "s"], "event", 0.6), f(["w", "m", "s"], "event", 0.6)],
    };
    const box = { w: { label: "DI container", icon: "package" } };
    BP.L("di", "Give objects what they need instead of letting them build it.", [
      ["problem", "Classes build their own dependencies", "OrderService creates its own MySQL and SMTP clients. You can't test it without a real database and mail server.", hard, [["Test speed", "slow", "bad"]],
        { see: "OrderService has solid lines to MySQL and SMTP because it builds both itself (red tag). To test a single method you need both servers running.",
          tip: "Smell: 'new' of a database, HTTP or mail client inside business logic." }],
      ["fix", "Pass them in", "Ask for dependencies in the constructor. One place — main() — builds and connects everything.",
        W(inj, { panel: code("Pass them in", "class OrderService:", "  init(repo, mailer)", "# main():", "~ OrderService(MySqlRepo(),", "~   SmtpMailer())") }),
        { see: "main() builds MySqlRepo and SmtpMailer first, then hands both to OrderService (dots flow right). The service only uses what it is given.",
          tip: "Prefer constructor injection: every dependency is visible in one place and the object is never half-built." }],
      ["concept", "Swap fakes in tests", "Tests pass an in-memory repo and a fake mailer. Fast and no network.",
        W(inj, { nodes: { w: { label: "Test" }, r: { kind: "cache", label: "InMemoryRepo" }, m: { kind: "file", label: "FakeMailer" } },
          panel: code("Test", "r = InMemoryRepo()", "m = FakeMailer()", "svc = OrderService(r, m)", "~ assert m.sent == 1") }), [["Test speed", "5 ms", "good"]],
        { see: "Same wiring, different parts: the test builds an InMemoryRepo and a FakeMailer and passes them in. Nothing leaves the process, so the test runs in milliseconds." }],
      ["concept", "Containers", "In big apps a DI container builds the object graph for you from registrations.",
        W(inj, { nodes: box, panel: p("Examples", "package", "Spring · .NET · NestJS", "~ or just plain constructors") }),
        { see: "main() is replaced by a DI container. You register 'Repository → MySqlRepo' once, and it builds and connects the whole graph whenever an OrderService is needed." }],
      ["concept", "Lifetimes", "Containers also decide how long each object lives: one for the whole app, one per request, or a new one every time.",
        W(inj, { nodes: { ...box, r: { tag: { text: "one per app", tone: "plain" } }, s: { tag: { text: "per request", tone: "plain" } } },
          panel: p("Lifetimes", "clock", "singleton → one per app", "scoped → one per request", "transient → new each time", "! scoped inside singleton") }),
        { see: "The container now tags each object with a lifetime. The repo, which holds a connection pool, is shared by the whole app, while a fresh OrderService is built for each request.",
          tip: "Classic bug: a singleton holding a per-request object keeps the first user's data around for everyone after." }],
      ["tradeoff", "Don't overdo it", "Inject things that touch the outside world or change in tests. Plain helpers can just be called.", inj,
        { see: "This is the plain wiring from step 2, and it's often enough. Only the repo and the mailer were injected, because they reach outside the process.",
          tip: "Rule of thumb: inject anything with I/O, time or randomness (DB, HTTP, clock). Call pure helpers like formatPrice() directly." }],
    ]);
  }

  BP.L("anti-patterns", "Common traps, and why patterns are a tool, not a goal.", [
    ["problem", "God object", "One class knows and does everything. Every change touches it, and every merge conflicts in it.", {
      nodes: { g: n(4, 3, "class", "AppManager", "4,000 lines", { state: "hot", tag: { text: "touches everything", tone: "bad" } }), a: n(0, 1.4, "app", "UI"), b: n(0, 4.6, "service", "Jobs"), d: n(8, 1.4, "db", "Database"), m: n(8, 4.6, "mail", "Email") },
      edges: [e("a", "g"), e("b", "g"), e("g", "d"), e("g", "m")], flows: [f(["a", "g", "d"], "req", 1, { back: true }), f(["b", "g", "m"], "event", 1)] },
      { see: "AppManager glows red in the middle, with UI, Jobs, Database and Email all wired through it. Every feature passes through this one 4,000-line class." }],
    ["problem", "Hidden globals", "Singletons and global state let any code change anything. Bugs depend on the order things ran.", {
      nodes: { a: n(0, 1, "class", "Billing"), b: n(0, 3.2, "class", "Search"), c: n(0, 5.4, "class", "Tests"), s: n(4, 3.2, "object", "Global state", "", { state: "warn", tag: { text: "who changed this?", tone: "bad" } }) },
      edges: [e("a", "s"), e("b", "s"), e("c", "s")], flows: [f(["a", "s"], "write", 0.6), f(["b", "s"], "write", 0.6), f(["c", "s"], "write", 0.6)] },
      { see: "Billing, Search and even the Tests all write (purple) to the same global state. When a value is wrong, the tag asks the real question: who changed it?",
        tip: "Smell: tests pass one at a time but fail when run together. Shared state is leaking between them." }],
    ["problem", "Pattern overload", "Four layers of factories and builders to create one object with one implementation.", {
      nodes: { a: n(0, 3, "class", "FactoryProvider"), b: n(2.8, 3, "class", "FactoryFactory"), c: n(5.6, 3, "class", "Builder"), d: n(8.4, 3, "object", "Greeting", "", { tag: { text: "says \"hi\"", tone: "warn" } }) },
      edges: [e("a", "b"), e("b", "c"), e("c", "d")], flows: [f(["a", "b", "c", "d"], "slow", 0.6)] },
      { see: "Four boxes in a row with slow dots crawling through, and the result just says 'hi'. Each layer is one more file to read for no gain." }],
    ["problem", "Shotgun surgery", "Adding one field, a phone number, means edits in six classes across the codebase. The knowledge is scattered.", {
      nodes: { x: n(0, 3.2, "note", "New field", "phone number"), a: n(3.5, 1, "class", "Form"), b: n(3.5, 3.2, "class", "Validator"), c: n(3.5, 5.4, "class", "OrderDTO"),
        d: n(7, 1, "class", "Mapper"), g: n(7, 3.2, "db", "Migration"), m: n(7, 5.4, "mail", "Email template") },
      edges: [e("x", "a"), e("x", "b"), e("x", "c"), e("a", "d"), e("b", "g"), e("c", "m")],
      flows: [f(["x", "a", "d"], "write", 0.6), f(["x", "b", "g"], "write", 0.6), f(["x", "c", "m"], "write", 0.6)] }, [["Classes edited", "6", "bad"]],
      { see: "One small change on the left fans out to six classes, each needing an edit (purple dots). Miss one and you ship a bug.",
        tip: "It's the opposite of the god object. Fix it by keeping code that changes together in one place, for example one folder per feature." }],
    ["problem", "Tangled dependencies", "Modules import each other in a circle, so nothing can change or be tested alone.", {
      nodes: { a: n(0, 1.4, "class", "Orders"), b: n(4, 1.4, "class", "Billing"), c: n(2, 4.6, "class", "Users") },
      edges: [e("a", "b", "cut"), e("b", "c", "cut"), e("c", "a", "cut")], flows: [f(["a", "b", "c", "a"], "fail", 0.6)] },
      { see: "Orders imports Billing, Billing imports Users and Users imports Orders: a circle. The red dots never escape it, so no module can be built or tested alone.",
        tip: "Fix: move the shared piece into its own module, or flip one link with an interface. Tools like madge (JS) or ArchUnit (Java) catch cycles in CI." }],
    ["insight", "Rule of three", "Write it plainly. When the same pain shows up the third time, reach for the pattern that fixes it.", {
      nodes: { a: n(0, 3, "doc", "Simple code"), b: n(4, 3, "class", "Same pain × 3", "", { state: "warn" }), c: n(8, 3, "iface", "Pattern") },
      edges: [e("a", "b"), e("b", "c")], flows: [f(["a", "b", "c"], "event", 0.6)] },
      { see: "Start with simple code on the left. Only when the same pain appears a third time (amber) do you move to a pattern, and by then you know which one fits.",
        tip: "Interview tip: when asked which pattern you'd use, name the problem first. Naming the pain beats naming the pattern." }],
  ]);

  // ================================================================ ARCHITECTURE PATTERNS
  {
    const lay = {
      nodes: { u: n(0, 3, "browser", "UI"), b: n(3, 3, "layer", "Business logic"), d: n(6, 3, "layer", "Data access"), db: n(9, 3, "db", "Database") },
      edges: [e("u", "b"), e("b", "d"), e("d", "db")], flows: [f(["u", "b", "d", "db"], "req", 1, { back: true })],
    };
    BP.L("layered", "Stack the code in layers; each talks only to the one below.", [
      ["concept", "Layers", "UI, business logic, data access. Each layer has one kind of job.", lay,
        { see: "A request flows from the UI to Business logic to Data access and down to the Database, and the answer comes back the same way. Each layer only knows the one directly below it." }],
      ["concept", "One request, layer by layer", "For POST /orders the controller reads JSON, the service checks stock and price, the repository runs the INSERT.",
        W(lay, { nodes: { u: { sub: "controller", tag: { text: "JSON in, 201 out", tone: "plain" } }, b: { sub: "service", tag: { text: "check stock, price", tone: "plain" } },
          d: { sub: "repository", tag: { text: "INSERT INTO orders", tone: "plain" } }, db: { tag: { text: "1 new row", tone: "good" } } } }),
        { see: "The same four boxes, each tagged with its part of one 'place order' request: the controller parses JSON and returns 201, the service checks stock and price, the repository runs the INSERT.",
          tip: "Rule of thumb: if a controller has an if-statement about business rules, move it into the service." }],
      ["problem", "Skipping layers", "The UI queries the database directly. Rules get duplicated and the layers stop meaning anything.",
        W(lay, { edges: [...lay.edges, e("u", "db", "cut")], nodes: { u: { tag: { text: "SELECT * …", tone: "bad" } } } }),
        { see: "A red line now runs straight from the UI to the Database, skipping the middle. Any rule in Business logic, like a discount, is bypassed, so the two paths can disagree.",
          tip: "Some teams allow 'relaxed' layering for read-only reports. Make that a deliberate choice, not an accident." }],
      ["concept", "MVC", "Controller takes input, Model holds data and rules, View shows it.", {
        nodes: { u: n(0, 3, "browser", "Browser"), c: n(3.5, 3, "class", "Controller"), m: n(7, 1.4, "object", "Model", "data + rules"), v: n(7, 4.6, "app", "View") },
        edges: [e("u", "c"), e("c", "m"), e("c", "v"), e("v", "u", "async")], flows: [f(["u", "c", "m"], "req", 0.8, { back: true }), f(["c", "v", "u"], "event", 0.8)] },
        { see: "Input from the Browser goes to the Controller, which updates the Model and picks a View. The View is sent back to the browser (blue)." }],
      ["concept", "By layer or by feature", "Folders by layer scatter one feature everywhere. Folders by feature keep orders/ and users/ whole, each with its own layers.", {
        nodes: { u: n(0, 3, "browser", "UI"), o: n(4, 1.4, "layer", "orders/", "api · logic · repo"), s: n(4, 4.6, "layer", "users/", "api · logic · repo"), db: n(8, 3, "db", "Database") },
        edges: [e("u", "o"), e("u", "s"), e("o", "db"), e("s", "db")], flows: [f(["u", "o", "db"], "req", 0.8, { back: true }), f(["u", "s", "db"], "req", 0.5, { back: true })],
        panel: p("Folders", "list", "# by layer:", "controllers/ services/ …", "~ by feature:", "~ orders/ users/ billing/") },
        { see: "Each feature box holds its own small stack of layers and talks to the shared Database. A change to orders touches only orders/.",
          tip: "Also called 'vertical slices'. It's a common first step before splitting a monolith into services." }],
      ["tradeoff", "Simple, until it isn't", "Great to start. In big apps a change often ripples through every layer.", lay,
        { see: "Back to the plain stack. Adding one field to a screen often means editing the UI, the logic, the data access and the schema: four layers for one change.",
          tip: "Interview tip: layered is a sensible default. Say what would make you move on, such as rich rules (hexagonal) or very different read and write loads (CQRS)." }],
    ]);
  }
  {
    const hex = {
      nodes: { h: n(0, 1.4, "browser", "HTTP adapter"), t: n(0, 4.6, "file", "Test adapter"), pi: n(3.5, 3, "iface", "In port", "PlaceOrder"),
        c: n(7, 3, "class", "Domain core", "rules only", { icon: "target" }), po: n(10.5, 3, "iface", "Out port", "OrderStore"), d: n(14, 1.4, "db", "Postgres adapter"), m: n(14, 4.6, "cache", "In-memory adapter") },
      edges: [e("h", "pi"), e("t", "pi"), e("pi", "c"), e("c", "po"), e("po", "d"), e("po", "m", "async")],
      flows: [f(["h", "pi", "c", "po", "d"], "req", 0.8, { back: true })],
    };
    BP.L("hexagonal", "Keep business rules in the middle and plug the outside world in.", [
      ["concept", "Core in the middle", "The domain core holds the rules and knows nothing about web frameworks or databases.", W(hex, { nodes: { h: null, t: null, d: null, m: null, pi: null, po: null }, edges: [], flows: [] }),
        { see: "Only the domain core is on the stage. It holds rules like 'an order needs at least one item' and imports no web framework or database driver.",
          tip: "Test: can the core's unit tests run on a laptop with the network off? If yes, it's truly isolated." }],
      ["concept", "Ports and adapters", "Ports are interfaces the core owns. Adapters connect them to HTTP, databases, queues.", hex,
        { see: "The left side drives the app: HTTP and Test adapters call the PlaceOrder in-port. On the right the core calls the OrderStore out-port, which Postgres or in-memory adapters fulfil. The dots cross the whole hexagon and come back.",
          tip: "Interview tip: ports speak the core's language (saveOrder), not the tool's (INSERT)." }],
      ["concept", "A port in code", "The core declares the interface it needs. The Postgres adapter implements it, outside the core.",
        W(hex, { nodes: { h: { state: "idle" }, t: { state: "idle" }, pi: { state: "idle" }, m: { state: "idle" },
            po: { tag: { text: "owned by the core", tone: "good" } }, d: { sub: "PgOrderStore", tag: { text: "implements it", tone: "plain" } } },
          edges: [e("h", "pi", "off"), e("t", "pi", "off"), e("pi", "c", "off"), e("c", "po"), e("po", "d"), e("po", "m", "off")], flows: [f(["c", "po", "d"], "req", 0.8, { back: true })],
          panel: code("Out port", "# in the core:", "interface OrderStore", "  save(order)", "# outside:", "~ PgOrderStore implements it") }),
        { see: "Only the right half is lit: the core, the OrderStore port it owns, and the Postgres adapter that implements it (PgOrderStore). The adapter depends on the core, never the other way.",
          tip: "Smell: domain classes full of database annotations or SQL. The database has leaked into the core." }],
      ["concept", "Swap an adapter", "Tests drive the same core through a test adapter and an in-memory store.",
        W(hex, { edges: [e("h", "pi", "off"), e("t", "pi"), e("pi", "c"), e("c", "po"), e("po", "d", "off"), e("po", "m")], flows: [f(["t", "pi", "c", "po", "m"], "req", 0.8, { back: true })] }),
        { see: "HTTP and Postgres are switched off (dotted lines). The Test adapter drives the very same core, which now saves to the in-memory adapter: no server and no database." }],
      ["concept", "Clean Architecture", "Same idea in rings: entities, use cases, adapters, frameworks. Dependencies always point inward.",
        W(hex, { nodes: { c: { sub: "entities + use cases" }, h: { tag: { text: "outer ring", tone: "plain" } }, d: { tag: { text: "outer ring", tone: "plain" } } },
          zones: [{ around: ["pi", "c", "po"], label: "inner rings: no frameworks", tone: "good" }], panel: p("Rings, inside out", "target", "entities", "use cases", "adapters", "~ frameworks · DB · UI") }),
        { see: "A zone marks the inner rings: the ports and the core, which holds entities and use cases. Adapters such as HTTP and Postgres sit in the outer ring, and every dependency points inward.",
          tip: "Hexagonal, Onion and Clean Architecture are the same idea with different names. In interviews, explain 'dependencies point inward' rather than arguing names." }],
      ["tradeoff", "Worth it for long-lived domains", "More files and interfaces up front. Pays off when rules are complex and tech changes.",
        W(hex, { nodes: { pi: { tag: { text: "+1 interface", tone: "warn" } }, po: { tag: { text: "+1 interface", tone: "warn" } }, m: { tag: { text: "+1 adapter", tone: "warn" } }, c: { tag: { text: "rules live for years", tone: "good" } } } }),
        { see: "Seven boxes for what a layered app does with four. The amber tags mark the extra interfaces and adapter; the green core is what they protect, worth it when its rules are rich and long-lived." }],
    ], "Intermediate");
  }
  {
    const ev = {
      nodes: { o: n(0, 3.2, "service", "Orders"), t: n(3.5, 3.2, "stream", "OrderPlaced", "event"), a: n(7, 1, "service", "Inventory"), b: n(7, 3.2, "mail", "Email"), c: n(7, 5.4, "service", "Analytics") },
      edges: [e("o", "t"), e("t", "a", "async"), e("t", "b", "async"), e("t", "c", "async")],
      flows: [f(["o", "t"], "write", 0.8), f(["t", "a"], "event", 0.8), f(["t", "b"], "event", 0.8), f(["t", "c"], "event", 0.8)],
    };
    const reg = { r: n(3.5, 5.6, "registry", "Schema registry") };
    BP.L("event-driven", "Services announce facts; others react on their own.", [
      ["concept", "Facts, not commands", "Orders says \"an order was placed\". It doesn't tell anyone what to do about it.", ev,
        { see: "Orders writes one OrderPlaced event to the stream (purple). Inventory, Email and Analytics each pick it up on their own along the dashed lines. Orders doesn't even know they exist.",
          tip: "Name events in the past tense: OrderPlaced, PaymentFailed. A name like SendEmail is a command in disguise." }],
      ["concept", "Notification or full state", "A thin event says \"order 81 changed\" — listeners call back. A fat event carries the data, so no call back.",
        W(ev, { nodes: { t: { sub: "{ id: 81 }", tag: { text: "thin event", tone: "plain" } }, o: { state: "hot", tag: { text: "3 extra reads", tone: "warn" } } },
          viz: [{ type: "table", box: [9.4, 0.8, 13, 6.4], cols: ["Thin", "Fat"], rows: [
            { label: "Carries", cells: ["id only", "id, items, total"] },
            { label: "Call back?", cells: [{ t: "yes", tone: "bad" }, { t: "no", tone: "good" }] },
            { label: "Size", cells: [{ t: "tiny", tone: "good" }, "bigger"] },
            { label: "Data", cells: [{ t: "always fresh", tone: "good" }, { t: "as of send", tone: "warn" }] }] }] }),
        { see: "The stream now carries a thin event, just { id: 81 }, so every listener calls Orders back and Orders turns hot. The table compares thin and fat events." }],
      ["concept", "What an event looks like", "Each event has an id, a type, a version, a time and the data. The id lets consumers drop duplicates.",
        W(ev, { nodes: { t: { sub: "evt_81" } },
          viz: [{ type: "table", box: [9.4, 0.8, 13, 6.4], title: "One OrderPlaced event", cols: ["Value"], rows: [
            { label: "id", cells: ["evt_81"], hi: true }, { label: "type", cells: ["OrderPlaced"] }, { label: "version", cells: ["1"] },
            { label: "at", cells: ["2026-03-01 10:02Z"] }, { label: "data", cells: ["orderId, total"] }] }] }),
        { see: "The event on the stream is a small record, laid out in the table: id, type, version, time and data. Every consumer reads the same envelope; the type and version tell it how to read the data.",
          tip: "CloudEvents is an open standard for these envelope fields, so tools from different vendors can read each other's events." }],
      ["concept", "Choreography", "No central boss: each service reacts to events and emits its own.",
        W(ev, { nodes: { s: n(10.5, 1, "stream", "StockReserved") }, edges: [...ev.edges, e("a", "s")], flows: [...ev.flows, f(["a", "s"], "write", 0.6)] }),
        { see: "Inventory reacts to OrderPlaced and emits its own StockReserved event (top right). No service is in charge; the flow emerges from who listens to what.",
          tip: "The opposite is orchestration, where one coordinator tells each service what to do. The Sagas lesson compares both." }],
      ["problem", "Harder to follow", "No single place shows the whole flow, and data is only eventually consistent.",
        W(ev, { nodes: { c: { state: "warn", tag: { text: "5 s behind", tone: "warn" } } } }),
        { see: "Analytics turns amber: it's 5 seconds behind the others. Each consumer runs at its own speed, so for a while different services see different truths." }],
      ["fix", "Contracts and tracing", "Version event schemas in a registry and trace events across services.",
        W(ev, { nodes: reg, edges: [...ev.edges, e("t", "r", "async")] }),
        { see: "A schema registry joins below the stream. Producers register each event's shape and consumers check against it, so a breaking change is caught before deploy." }],
      ["concept", "Evolving a schema", "Add fields, never rename or remove them. For a breaking change, publish v2 next to v1 until every consumer has moved.",
        W(ev, { nodes: { ...reg, b: { tag: { text: "reads v1", tone: "plain" } }, a: { tag: { text: "reads v2", tone: "good" } } }, edges: [...ev.edges, e("t", "r", "async")],
          panel: p("v1 → v2", "refresh", "~ add currency: \"INR\"", "! rename total → amount", "# breaking? emit v1 + v2", "~ retire v1 when unused") }),
        { see: "Email still reads v1 while Inventory has moved to v2 (tags). The registry knows both shapes. Adding a field is safe for old readers; renaming one silently breaks them.",
          tip: "Avro and Protobuf schema registries can reject incompatible changes automatically at publish time." }],
    ], "Intermediate");
  }
  {
    const cq = {
      nodes: { u: n(0, 3.2, "users", "Users"), w: n(3.5, 1, "service", "Command side", "writes"), r: n(3.5, 5.4, "service", "Query side", "reads"),
        wd: n(7, 1, "db", "Write DB"), pj: n(10.5, 3.2, "worker", "Projector"), rd: n(7, 5.4, "db", "Read DB", "shaped for screens") },
      edges: [e("u", "w"), e("u", "r"), e("w", "wd"), e("wd", "pj", "async"), e("pj", "rd"), e("r", "rd")],
      flows: [f(["u", "w", "wd"], "write", 0.6), f(["wd", "pj", "rd"], "event", 0.6), f(["u", "r", "rd"], "req", 1.6, { back: true })],
    };
    const es = {
      nodes: { c: n(0, 3, "app", "Account"), l: n(4, 3, "stream", "Event log", "append only"), s: n(8, 3, "object", "Balance ₹700", "", { icon: "dollar" }) },
      edges: [e("c", "l"), e("l", "s")], flows: [f(["c", "l"], "write", 0.6), f(["l", "s"], "event", 0.6)],
      panel: p("Events", "list", "+1000 deposited", "−500 withdrawn", "+200 deposited", "~ = 700"),
    };
    BP.L("cqrs-es", "Separate writing from reading, and store what happened instead of just the result.", [
      ["concept", "CQRS", "Commands go to a write model; queries read from a separate model built for fast reads.", cq,
        { see: "Users send writes (purple) to the Command side, which saves to the Write DB. A Projector copies each change into a Read DB shaped for screens. Reads, the busiest path, never touch the Write DB.",
          tip: "Real world: orders stored in Postgres while product search is served from Elasticsearch is CQRS in practice." }],
      ["concept", "Why split", "Reads often outnumber writes 100 to 1 and want different shapes. Scale and tune each side alone.",
        W(cq, { nodes: { w: { tag: { text: "100 writes/s", tone: "plain" } }, r: { count: 6, tag: { text: "10,000 reads/s", tone: "good" } }, rd: { count: 3, sub: "3 replicas" } } }), [["Reads : writes", "100 : 1"]],
        { see: "Reads outnumber writes 100 to 1, so the Query side runs as 6 copies and the Read DB as 3 replicas, while the Command side stays one node writing to one Write DB.",
          tip: "You can do CQRS with one database and two models. Separate stores are an option, not the definition." }],
      ["problem", "Read your own write", "The read side lags. Ana posts a comment, refreshes, and it isn't there yet.",
        W(cq, { nodes: { rd: { state: "warn", tag: { text: "200 ms behind", tone: "warn" } } } }), [["Projector lag", "200 ms", "warn"]],
        { see: "The Projector is still copying Ana's comment into the Read DB (amber). Her next read goes to the Read DB and misses it.",
          tip: "Common fixes: show the user's own write from the command's response, or read from the write side for a few seconds after they write." }],
      ["concept", "Event sourcing", "Store every change as an event. Current state is the sum of the events.", es,
        { see: "Every action on the Account is appended to the Event log and never overwritten. Reading the events in order (panel) gives the balance: 1000 − 500 + 200 = ₹700." }],
      ["concept", "Replay", "Rebuild any read model by replaying events. Full audit history comes free.",
        W(cq, { nodes: { wd: { kind: "stream", label: "Event log" }, pj: { tag: { text: "replaying", tone: "plain" } } } }),
        { see: "The Write DB is now an Event log. The Projector replays it from the start (tag) and rebuilds the Read DB, which helps after a bug or when adding a new screen.",
          tip: "Projectors must be deterministic: no calls to now() or random() while replaying, or the rebuild won't match." }],
      ["concept", "Snapshots", "An account with 2 million events is slow to load. Save a snapshot every 1,000 events and replay only the newer ones.",
        W(es, { nodes: { k: n(4, 5.4, "store", "Snapshot", "at event 1,999,000") }, edges: [e("c", "l"), e("l", "s"), e("k", "s", "async")],
          flows: [f(["k", "s"], "event", 0.8), f(["l", "s"], "event", 0.3)],
          panel: code("Load account", "state = latest snapshot", "for ev in events after it:", "  state.apply(ev)", "~ ≤ 1,000 events, not 2M") }), [["Events replayed", "2M → ≤1k", "good"]],
        { see: "A Snapshot box joins below the log. Loading starts from the snapshot (dots from below), then applies only the few events in the log that came after it." }],
      ["tradeoff", "Use where it pays", "More moving parts and eventual consistency. Worth it for audit-heavy domains like money and orders.", cq,
        { see: "The full CQRS picture once more: two models, two databases, a projector and lag between them. All of that is real work to run and debug.",
          tip: "Interview tip: don't propose event sourcing for simple CRUD. Name the need first, such as an audit trail or replaying history into new views." }],
    ], "Advanced");
  }
  {
    const gw = {
      nodes: { u: n(0, 3.2, "users", "Clients"), g: n(3.5, 3.2, "gateway", "API gateway"), a: n(7, 1, "service", "Users"), b: n(7, 3.2, "service", "Orders"), c: n(7, 5.4, "service", "Search") },
      edges: [e("u", "g"), e("g", "a"), e("g", "b"), e("g", "c")], flows: [f(["u", "g", "a"], "req", 0.6, { back: true }), f(["u", "g", "b"], "req", 0.6, { back: true }), f(["u", "g", "c"], "req", 0.6, { back: true })],
    };
    BP.L("service-patterns", "Common shapes around services: gateways, per-client backends, sidecars and meshes.", [
      ["concept", "API gateway", "One entry point for all clients. It handles auth, rate limits and routing.", gw,
        { see: "Every client call enters the API gateway, which checks auth and rate limits, then routes to Users, Orders or Search. The services behind it stay simple.",
          tip: "Real world: Kong, AWS API Gateway and Envoy. Keep business logic out of the gateway or it becomes a bottleneck." }],
      ["concept", "Backend for frontend", "Give web and mobile their own small backend, each shaped for its screens.", {
        nodes: { w: n(0, 1.4, "browser", "Web"), m: n(0, 4.6, "phone", "Mobile"), bw: n(3.5, 1.4, "gateway", "Web BFF"), bm: n(3.5, 4.6, "gateway", "Mobile BFF"), a: n(7, 1.4, "service", "Orders"), b: n(7, 4.6, "service", "Users") },
        edges: [e("w", "bw"), e("m", "bm"), e("bw", "a"), e("bw", "b"), e("bm", "a"), e("bm", "b")],
        flows: [f(["w", "bw", "a"], "req", 0.6, { back: true }), f(["m", "bm", "b"], "req", 0.6, { back: true })] },
        { see: "Web and Mobile each have their own BFF. Both BFFs call the same Orders and Users services but shape the answer for their screen, so mobile gets fewer fields.",
          tip: "Usually the frontend team owns its BFF, so it can change the API without waiting on other teams." }],
      ["concept", "Sidecar", "A helper process runs next to each service and handles logging, TLS or proxying, in any language.", {
        nodes: { s: n(0, 3, "service", "Payments", "any language"), sc: n(3.5, 3, "worker", "Sidecar", "TLS · logs · retries"), o: n(7, 3, "service", "Other services") },
        edges: [e("s", "sc"), e("sc", "o")], flows: [f(["s", "sc", "o"], "req", 0.8, { back: true })] },
        { see: "Payments sends its calls to the sidecar running beside it. The sidecar adds TLS, logs and retries on the way to other services, so Payments' own code stays simple." }],
      ["concept", "Service mesh", "Sidecars everywhere plus a control plane: mutual TLS, retries and traffic splits without code changes.", {
        nodes: { a: n(0, 1.4, "service", "Orders"), b: n(0, 4.6, "service", "Payments"), sa: n(3, 1.4, "worker", "Proxy"), sb: n(3, 4.6, "worker", "Proxy"), cp: n(6.5, 3, "monitor", "Control plane") },
        edges: [e("a", "sa"), e("b", "sb"), e("sa", "sb", { label: "mTLS" }), e("cp", "sa", "async"), e("cp", "sb", "async")],
        flows: [f(["a", "sa", "sb", "b"], "req", 0.8, { back: true }), f(["cp", "sa"], "event", 0.3), f(["cp", "sb"], "event", 0.3)] },
        { see: "Orders and Payments never talk directly; their proxies do, over mutual TLS. The Control plane pushes config to every proxy: retries, timeouts and who may call whom.",
          tip: "Real world: Istio and Linkerd. Worth it with dozens of services, heavy for five." }],
      ["concept", "Ambassador", "A local proxy for outgoing calls to an outside API: retries, keys and monitoring in one place.", {
        nodes: { s: n(0, 3, "service", "Your service"), am: n(3.5, 3, "worker", "Ambassador"), x: n(7, 3, "cloud", "Partner API") },
        edges: [e("s", "am"), e("am", "x")], flows: [f(["s", "am", "x"], "req", 0.8, { back: true })] },
        { see: "Your service calls a local ambassador, which talks to the Partner API with the right key, retries and metrics. Switch partners and only the ambassador changes." }],
      ["insight", "Pick by the problem", "Many clients, one door: gateway. Different screens: BFF. Plumbing per service: sidecar. Plumbing across many services: mesh.",
        W(gw, { panel: p("Pick", "list", "one front door → gateway", "per-screen API → BFF", "helper per service → sidecar", "fleet-wide rules → mesh") }),
        { see: "Back to the gateway, which almost every system has. The panel maps each need to its pattern; most teams add them in roughly this order as they grow.",
          tip: "Gateway and BFF are often combined: one gateway in front that routes to a BFF per client." }],
    ], "Intermediate");
  }
  {
    const dual = {
      nodes: { s: n(0, 3, "service", "Orders"), d: n(4, 1.4, "db", "Orders DB"), q: n(4, 4.6, "stream", "Event bus") },
      edges: [e("s", "d"), e("s", "q")], flows: [f(["s", "d"], "write", 0.6), f(["s", "q"], "fail", 0.6)],
    };
    const outbox = {
      nodes: { s: n(0, 3, "service", "Orders"), d: n(3.5, 3, "db", "Orders DB", "order + outbox row"), r: n(7, 3, "worker", "Relay"), q: n(10.5, 3, "stream", "Event bus") },
      edges: [e("s", "d"), e("d", "r", "async"), e("r", "q")], flows: [f(["s", "d"], "write", 0.6), f(["d", "r", "q"], "event", 0.6)],
    };
    BP.L("data-patterns", "Keep the database and the events in step.", [
      ["context", "Each service owns its data", "Orders and Billing each own a database. They share changes by sending events, not by reading each other's tables.", {
        nodes: { o: n(0, 1.4, "service", "Orders"), od: n(0, 4.6, "db", "Orders DB"), q: n(4, 3, "stream", "Event bus"), b: n(8, 1.4, "service", "Billing"), bd: n(8, 4.6, "db", "Billing DB") },
        edges: [e("o", "od"), e("o", "q"), e("q", "b", "async"), e("b", "bd"), e("od", "bd", "cut")],
        flows: [f(["o", "od"], "write", 0.6), f(["o", "q", "b"], "event", 0.6), f(["b", "bd"], "write", 0.6)] },
        { see: "Orders writes to its own database and also announces changes on the Event bus. Billing listens and keeps its own copy. The red cut line means nobody reaches into another team's tables.",
          tip: "A shared database feels easy but couples teams: one schema change can break someone else's service." }],
      ["problem", "The dual write", "Save the order, then publish the event. Crash between the two and the event is lost.",
        W(dual, { nodes: { q: { state: "down", tag: { text: "never sent", tone: "bad" } } } }),
        { see: "Orders saves to its database (purple), then tries to publish to the Event bus, and the red dots fail. The database says the order exists, but nobody else ever hears about it.",
          tip: "Retries alone can't fix this: if the process crashes between the two writes, the retry never runs." }],
      ["fix", "Transactional outbox", "Write the order and an outbox row in one transaction. A relay publishes the outbox later.",
        W(outbox, { panel: code("One transaction", "BEGIN", "INSERT INTO orders …", "INSERT INTO outbox …", "~ COMMIT -- both or neither") }),
        { see: "Orders writes the order and an outbox row together, so both exist or neither does. The Relay reads new outbox rows and publishes them to the Event bus (blue), marking each one sent.",
          tip: "The relay can be a small polling job or CDC on the outbox table. Debezium has an outbox router built in." }],
      ["concept", "Change data capture", "Read the database's own change log and stream every change to search, caches and the warehouse.", {
        nodes: { d: n(0, 3.2, "db", "Database", "change log"), c: n(3.5, 3.2, "worker", "CDC", "e.g. Debezium"), s: n(7, 3.2, "stream", "Change stream"), a: n(10.5, 1, "search", "Search"), b: n(10.5, 3.2, "cache", "Cache"), w: n(10.5, 5.4, "data", "Warehouse") },
        edges: [e("d", "c"), e("c", "s"), e("s", "a", "async"), e("s", "b", "async"), e("s", "w", "async")],
        flows: [f(["d", "c", "s"], "event", 0.8), f(["s", "a"], "event", 0.6), f(["s", "b"], "event", 0.6), f(["s", "w"], "event", 0.6)] },
        { see: "The database's own change log feeds a CDC tool, which streams every insert and update. Search, Cache and the Warehouse stay in sync without the app writing to any of them." }],
      ["concept", "Idempotent consumers", "Events can arrive twice. Consumers remember event IDs they've handled and skip repeats.",
        W(outbox, { nodes: { c: n(14, 3, "service", "Billing", "seen: #81, #82") }, edges: [...outbox.edges, e("q", "c")], flows: [...outbox.flows, f(["q", "c"], "event", 0.6)],
          panel: code("Consumer", "if seen(ev.id): return", "charge(ev)", "mark_seen(ev.id)", "~ in one transaction") }),
        { see: "Billing joins at the end of the outbox pipeline. It remembers the event ids it has handled (sub-label), so when #81 arrives a second time, it is skipped.",
          tip: "Kafka, SQS and RabbitMQ usually deliver at least once. Assume duplicates and design for them." }],
      ["insight", "The reliable default", "Outbox when your code emits events. CDC when many systems mirror one database. Idempotent consumers, always.", outbox,
        { see: "The outbox pipeline again, the safe way to publish events. CDC and idempotent consumers complete it; multi-step workflows across services are covered in the Sagas lesson.",
          tip: "Interview tip: whenever you draw 'save, then publish', say 'outbox' out loud. Interviewers listen for it." }],
    ], "Advanced");
  }
  {
    const base = {
      nodes: { u: n(0, 3.2, "users", "Traffic"), s: n(3.5, 3.2, "server", "App", "", { util: 0.5 }), a: n(7, 1, "service", "Search"), b: n(7, 3.2, "payment", "Payments"), c: n(7, 5.4, "service", "Reviews") },
      edges: [e("u", "s"), e("s", "a"), e("s", "b"), e("s", "c")],
      flows: [f(["u", "s", "a"], "req", 0.6, { back: true }), f(["u", "s", "b"], "req", 0.6, { back: true }), f(["u", "s", "c"], "req", 0.6, { back: true })],
    };
    BP.L("resilience-patterns", "Contain failures so one bad part can't sink the ship.", [
      ["problem", "One slow dependency takes all", "Reviews is slow. Its calls hold every thread, so checkout fails too.",
        W(base, { nodes: { s: { util: 1, state: "hot" }, c: { state: "warn", tag: { text: "8 s", tone: "bad" } } }, flows: [f(["u", "s", "c"], "slow", 2), f(["u", "s", "b"], "fail", 0.6)] }), [["Checkout", "failing", "bad"]],
        { see: "Traffic reaches the App, which calls Search, Payments and Reviews. Reviews takes 8 s (slow dots), every thread ends up waiting on it so the App goes red, and Payments calls start failing.",
          tip: "Most cascading outages start this way: not with a crash, but with one slow dependency." }],
      ["fix", "Timeouts first", "Never wait forever. Give each call a timeout shorter than users will tolerate, like 300 ms for reviews.",
        W(base, { nodes: { c: { state: "warn", tag: { text: "timeout 300 ms", tone: "warn" } } }, flows: [f(["u", "s", "a"], "req", 0.6, { back: true }), f(["u", "s", "b"], "req", 0.6, { back: true }), f(["u", "s", "c"], "fail", 0.4)] }), [["Worst wait", "8 s → 0.3 s", "good"]],
        { see: "Reviews is still slow, but the App gives up after 300 ms (red dots end early). Threads come back quickly, so Search and Payments keep working.",
          tip: "Timeouts, retries and circuit breakers have their own lessons in the reliability module. This one is about containing damage." }],
      ["fix", "Bulkheads", "Give each dependency its own small pool. Reviews can only exhaust its own.",
        W(base, { nodes: { c: { state: "warn", tag: { text: "pool full", tone: "warn" } } }, panel: p("Thread pools", "layers", "search    20", "payments  40", "~ reviews   10") }), [["Checkout", "fine", "good"]],
        { see: "Each dependency gets its own thread pool (panel). Reviews fills its 10 threads, but Payments still has 40 of its own, so checkout is fine.",
          tip: "Named after the walls inside a ship: one compartment floods and the ship still floats. Resilience4j offers bulkheads in Java." }],
      ["concept", "Load shedding", "When overloaded, reject low-priority work fast (429) to keep the important paths alive.",
        W(base, { nodes: { s: { util: 0.9, state: "warn" }, c: { state: "idle", tag: { text: "shed", tone: "plain" } } }, edges: [e("u", "s"), e("s", "a"), e("s", "b"), e("s", "c", "off")], flows: [f(["u", "s", "b"], "req", 1.5, { back: true }), f(["u", "s", "a"], "req", 0.8, { back: true })] }),
        { see: "The App is nearly full (amber). Reviews traffic is switched off (dotted line), so Payments and Search get all the capacity.",
          tip: "Shed by priority: drop recommendations first and payments last. Answer 429 or 503 fast so clients back off." }],
      ["concept", "Backpressure", "A full queue tells producers to slow down instead of growing until it crashes.", {
        nodes: { p1: n(0, 3, "service", "Producer"), q: n(3.5, 3, "queue", "Bounded queue", "", { tag: { text: "full — slow down", tone: "warn" } }), w: n(7, 3, "worker", "Consumer") },
        edges: [e("p1", "q"), e("q", "w")], flows: [f(["p1", "q"], "slow", 0.6), f(["q", "w"], "event", 1)] },
        { see: "The bounded queue is full, so the Producer is told to slow down (slow dots). The Consumer keeps working at its own pace and nothing runs out of memory." }],
      ["concept", "Degrade gracefully", "Show cached or partial results — a page without reviews beats an error page.",
        W(base, { nodes: { c: { state: "down" } }, edges: [e("u", "s"), e("s", "a"), e("s", "b"), e("s", "c", "cut")], flows: [f(["u", "s", "b"], "req", 1, { back: true }), f(["u", "s", "a"], "req", 0.8, { back: true })] }),
        { see: "Reviews is down (cut line), but the page still renders with search and payments working. The user simply doesn't see reviews for a while." }],
      ["insight", "Layer them", "No single pattern is enough. Real systems combine timeouts, bulkheads, shedding, backpressure and fallbacks.",
        W(base, { panel: p("Defence in depth", "shield", "timeout every call", "bulkhead per dependency", "shed low-priority load", "~ degrade, don't error") }),
        { see: "Everything is healthy again. The panel lists the defences in the order a request meets them, and most real systems use all of them at once.",
          tip: "Test them on purpose: chaos tools like Chaos Monkey kill a dependency so you can watch the fallbacks work." }],
    ], "Advanced");
  }
  {
    const st = (moved) => ({
      nodes: { u: n(0, 3, "users", "Users"), px: n(3.5, 3, "gateway", "Routing proxy"), m: n(7, 1.4, "server", "Old monolith", moved ? `${moved} routes left` : "everything", { state: moved === 0 ? "idle" : "ok" }), nw: n(7, 4.6, "service", "New services") },
      edges: [e("u", "px"), e("px", "m", moved === 0 ? "off" : undefined), e("px", "nw")],
      flows: moved === 0 ? [f(["u", "px", "nw"], "req", 2, { back: true })] : [f(["u", "px", "m"], "req", moved ? 1.2 : 2, { back: true }), f(["u", "px", "nw"], "req", moved ? 1 : 0.2, { back: true })],
    });
    BP.L("strangler", "Replace an old system piece by piece, never all at once.", [
      ["problem", "The big rewrite", "Rewriting everything at once takes years and launches with surprises.", {
        nodes: { u: n(0, 3, "users", "Users"), m: n(4, 3, "server", "Old monolith", "", { state: "warn" }), nw: n(8, 3, "service", "Rewrite", "2 years…", { state: "idle" }) },
        edges: [e("u", "m"), e("m", "nw", "off")], flows: [f(["u", "m"], "req", 1.5, { back: true })] },
        { see: "Users still hit the old monolith while the rewrite sits idle on the right for two years. The old system keeps changing meanwhile, so the rewrite chases a moving target.",
          tip: "Interview tip: when asked how to modernise a legacy system, 'strangle it route by route' is almost always a better answer than 'rewrite it'." }],
      ["fix", "Put a proxy in front", "All traffic goes through a routing layer you control.", W(st(), { nodes: { nw: null }, edges: [e("u", "px"), e("px", "m")], flows: [f(["u", "px", "m"], "req", 2, { back: true })] }),
        { see: "A routing proxy now sits between users and the monolith. For now it passes everything straight through, but you control where each URL goes." }],
      ["concept", "Move one route at a time", "Build one feature in a new service and switch just that route.", st(), [["Routes moved", "1 of 40"]],
        { see: "One route now goes to New services (the thinner stream of dots) while the rest still reach the monolith. If the new route misbehaves, flip it back in the proxy.",
          tip: "Start with a route that's valuable but low risk, like search or a read-only page." }],
      ["concept", "Shadow and compare", "Before switching a route, copy real traffic to the new service too. Compare answers while users still get the old one.",
        W(st(), { nodes: { nw: { tag: { text: "99.8% match", tone: "good" } } }, edges: [e("u", "px"), e("px", "m"), e("px", "nw", "async")],
          flows: [f(["u", "px", "m"], "req", 1.2, { back: true }), f(["px", "nw"], "event", 0.6)] }),
        { see: "The proxy sends each request to the monolith and returns its answer, while a copy goes to New services along the dashed line. Comparing the two shows a 99.8% match before anyone relies on it.",
          tip: "GitHub's Scientist library does this inside code: run old and new, compare results, return the old one." }],
      ["concept", "Translate at the border", "An anti-corruption layer converts old data shapes so new code stays clean.",
        W(st(18), { nodes: { ac: n(10.5, 3, "class", "Anti-corruption layer", "", { icon: "refresh" }) }, edges: [e("u", "px"), e("px", "m"), e("px", "nw"), e("nw", "ac"), e("ac", "m", "async")] }), [["Routes moved", "22 of 40"]],
        { see: "More than half the routes have moved. New services reach the old monolith only through the anti-corruption layer, which turns its messy data into clean new shapes.",
          tip: "Smell it prevents: new code full of old column names like CUST_NM_2." }],
      ["tradeoff", "Data is the hard part", "Routes move easily; shared tables don't. Keep old and new databases in sync until every route has moved.",
        W(st(18), { nodes: { od: n(10.5, 1.4, "db", "Old DB"), nd: n(10.5, 4.6, "db", "New DB") }, edges: [e("u", "px"), e("px", "m"), e("px", "nw"), e("m", "od"), e("nw", "nd"), e("od", "nd", "async")],
          flows: [...st(18).flows, f(["od", "nd"], "event", 0.5)] }), [["Routes moved", "22 of 40"]],
        { see: "Each side now has its own database. Changes flow from the Old DB to the New DB (dashed line) so both stay correct while routes keep moving.",
          tip: "Change data capture, from the Data Patterns lesson, is a common way to keep the two in sync during the move." }],
      ["concept", "Retire the old system", "When nothing routes to it, switch it off.", st(0), [["Routes moved", "40 of 40", "good"]],
        { see: "All 40 routes go to New services and the monolith sits idle with its line switched off. Now delete it, the step teams most often forget." }],
    ], "Intermediate");
  }
})();
