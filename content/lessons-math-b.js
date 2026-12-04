/* Math for AI, part B: probability, Bayes, distributions, statistics, hypothesis tests, information. */
(() => {
  const { n, e, f, p } = BP.S, W = BP.S.with;
  const v = (c, r, label, sub, x) => n(c, r, "object", label, sub, x);   // a value / outcome
  const tg = (text, tone = "plain") => ({ text, tone });

  // ---------------------------------------------------------------- shared picture helpers
  const F = [0.6, 0.8, 12.4, 6.4], L = [0, 0.8, 6.3, 6.4], R = [6.9, 0.8, 13, 6.4];
  const L3 = [0, 0.8, 4.1, 6.4], M3 = [4.45, 0.8, 8.55, 6.4], R3 = [8.9, 0.8, 13, 6.4];
  const rng = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const gauss = (m, s) => (x) => Math.exp(-((x - m) ** 2) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI));
  const bars = (box, title, items, x = {}) => ({ type: "bars", box, title, items, ...x });
  const pair = (box, title, a, b, x = {}) => bars(box, title, [{ label: "spam", v: a, tone: "rose" }, { label: "ok", v: b, tone: "green" }], { max: 1, fmt: 2, ...x });

  // ================================================================ PROBABILITY
  // two dice as a 7 × 7 table: header row/col = faces, each cell = the sum
  const SUM = [["+", 1, 2, 3, 4, 5, 6], ...rng(1, 6).map((a) => [a, ...rng(1, 6).map((b) => a + b)])];
  const dice = (box, paint = () => null, x = {}) => ({ type: "grid", box, title: "die 1 ↓    die 2 →", vals: SUM,
    colors: SUM.map((row, r) => row.map((_, c) => (r === 0 || c === 0 ? "slate" : paint(r, c)))), ...x });

  BP.L("math-probability", "Probability is counting: what fraction of the possible outcomes give the result you care about.", [
    ["context", "Models speak in chances", "A spam filter never knows for sure. It says 97% spam, 3% not. The chances of all the outcomes add up to 1.",
      { viz: [bars([3, 0.8, 10, 6.4], "spam filter output for one email", [{ label: "spam", v: 0.97, tone: "rose" }, { label: "not spam", v: 0.03, tone: "green" }], { max: 1, fmt: 2 })] },
      { see: "Two bars: the filter's belief that this email is spam (0.97) and that it isn't (0.03). Together they make exactly 1.",
        tip: "Every classifier, from spam filters to image models to LLMs, outputs probabilities. Reading them well is the first skill." }],
    ["concept", "The sample space", "Roll two dice. Each has 6 faces, so there are 6 × 6 = 36 equally likely pairs. Each pair has chance 1/36.",
      { viz: [dice([3.2, 0.8, 9.8, 6.4])] },
      { see: "Each white cell is one outcome: die 1 picks the row, die 2 the column, and the number is their sum. 36 cells, each with chance 1/36.",
        tip: "Listing the sample space first is the safest way to solve any probability puzzle. Most mistakes come from miscounting it." }],
    ["concept", "An event is a set of cells", "The event \"sum = 7\" is 6 of the 36 cells. P(sum = 7) = 6/36 = 1/6 ≈ 0.17, the most likely sum.",
      { viz: [dice(L, (r, c) => (r + c === 7 ? "orange" : null)),
        bars(R, "ways to make each sum (of 36)", rng(2, 12).map((s) => ({ label: String(s), v: 6 - Math.abs(s - 7) })), { hi: 5 })] },
      { see: "Left: the six orange cells where the dice add to 7 run along a diagonal. Right: counting cells for every sum gives a triangle that peaks at 7 (6 ways). 2 and 12 have 1 way each.",
        tip: "Probability = matching cells ÷ all cells, but only when every cell is equally likely. With loaded dice you add each cell's own chance instead." }],
    ["concept", "OR: add, then subtract the overlap", "P(a 6 on die 1 or die 2) = 6/36 + 6/36 − 1/36 = 11/36. The (6, 6) cell is in both, so plain adding counts it twice.",
      { viz: [dice(L, (r, c) => (r === 6 && c === 6 ? "violet" : r === 6 ? "orange" : c === 6 ? "blue" : null)),
        bars(R, "cells out of 36", [{ label: "die 1 = 6", v: 6, tone: "orange" }, { label: "die 2 = 6", v: 6, tone: "blue" }, { label: "both", v: 1, tone: "violet" }, { label: "either", v: 11, tone: "green" }])] },
      { see: "Orange row: die 1 shows 6. Blue column: die 2 shows 6. The purple corner (6, 6) belongs to both. Counting the coloured cells gives 11, not 12.",
        tip: "The rule is P(A or B) = P(A) + P(B) − P(A and B). If A and B can't both happen, the last term is 0 and you just add." }],
    ["concept", "AND: count the overlap", "A = die 1 even (18 cells). B = die 2 is 5 or 6 (12 cells). Both: 6 cells, so P(A and B) = 6/36 = 1/6. That equals ½ × ⅓.",
      { viz: [dice(L, (r, c) => (r % 2 === 0 && c >= 5 ? "violet" : r % 2 === 0 ? "orange" : c >= 5 ? "blue" : null)),
        bars(R, "chances", [{ label: "P(A)", v: 0.5, note: "18/36", tone: "orange" }, { label: "P(B)", v: 1 / 3, note: "12/36", tone: "blue" },
          { label: "P(A and B)", v: 1 / 6, note: "6/36", tone: "violet" }, { label: "½ × ⅓", v: 1 / 6, note: "0.17", tone: "violet" }])] },
      { see: "Orange cells are in A only, blue in B only, purple in both. The purple cells form 3 rows × 2 columns, which is exactly why multiplying ½ by ⅓ works.",
        tip: "Agents feel the product rule hard: a 5-step task with 90% success per step finishes only 0.9⁵ ≈ 59% of the time." }],
    ["concept", "Independence", "Knowing die 1 = 6 lifts the chance of a sum of 10 or more from 6/36 to 3/6. When one fact changes another's chance, they are dependent.",
      { viz: [dice(L, (r, c) => (r + c >= 10 ? "rose" : null), { boxes: [{ r0: 6, c0: 1, r1: 6, c1: 6, tone: "orange" }] }),
        bars(R, "P(sum ≥ 10)", [{ label: "overall", v: 1 / 6, note: "6/36 = 0.17" }, { label: "if die 1 = 6", v: 0.5, note: "3/6 = 0.50", tone: "rose" }], { max: 0.6 })] },
      { see: "Rose cells have a sum of 10 or more: 6 of 36. Inside the orange-outlined row (die 1 = 6), 3 of 6 are rose. The bars compare the two chances: knowing the first die tripled the odds.",
        tip: "In the last step, knowing A left B unchanged: P(B | A) = 6/18 = ⅓ = P(B). That's the test for independence. Spam filters work because words and spam are not independent." }],
    ["fix", "The complement trick", "P(at least one 6) = 1 − P(no 6) = 1 − 25/36 = 11/36. Same trick at scale: 100 LLM calls that each fail 1% → 1 − 0.99¹⁰⁰ = 0.63.",
      { viz: [dice(L, (r, c) => (r === 6 || c === 6 ? "rose" : "green")),
        { type: "plot", box: R, title: "P(at least one failure)", x: [0, 300], y: [0, 1], xt: [0, 100, 200, 300], yt: [0, 0.5, 1], xlabel: "LLM calls (1% fail each)",
          fns: [{ f: (x) => 1 - 0.99 ** x, tone: "rose", area: true }], pts: [{ x: 100, y: 1 - 0.99 ** 100, label: "100 calls → 0.63", tone: "rose" }] }] },
      { see: "Left: the 25 green cells contain no 6, so the 11 rose cells are everything else. Right: the same 1 − (chance of none) for LLM calls. By 100 calls, a failure is more likely than not.",
        tip: "That's why retries matter at scale: rare failures become near-certain once you do something often enough." }],
    ["insight", "Expected value", "Expected value = Σ value × chance. One die: (1 + 2 + … + 6) × 1/6 = 3.5. Ad A pays ₹50 at 2% clicks = ₹1.00 a view; Ad B pays ₹10 at 15% = ₹1.50, so B wins.",
      { viz: [bars(L, "face × 1/6 (adds up to 3.5)", rng(1, 6).map((k) => ({ label: String(k), v: k / 6 })), { fmt: 2 }),
        bars(R, "expected ₹ per view", [{ label: "A: ₹50 × 2%", v: 1, note: "₹1.00" }, { label: "B: ₹10 × 15%", v: 1.5, note: "₹1.50", tone: "green" }], { max: 1.8 })] },
      { see: "Left: each face's value times its 1/6 chance; the six bars add to 3.5, the long-run average roll. Right: the same sum for two ads. B pays less per click but earns more per view.",
        tip: "Training a model minimises an expected value too: the average loss over the data." }],
  ], "Beginner");

  // ================================================================ BAYES
  // 100 emails: 30 spam (rose); the 25 with "free" are the 5 × 5 box, 20 of them spam
  const SPAM = (r, c) => (r < 5 && c < 4) || (r >= 5 && c < 2), FREE = (r, c) => r < 5 && c < 5;
  const emails = (paint, x = {}) => ({ type: "grid", box: [0, 1.1, 6.3, 6.4], vals: rng(0, 9).map(() => rng(0, 9).map(() => "")),
    colors: rng(0, 9).map((r) => rng(0, 9).map((c) => paint(r, c))), boxes: [{ r0: 0, c0: 0, r1: 4, c1: 4, tone: "orange", label: "has “free”" }], ...x });
  // 100 people: row 0 sick (10); test + = cols 0–8 of rows 0 and 1
  const SICK = (r) => r === 0, POS = (r, c) => r < 2 && c < 9;
  const people = (paint) => ({ type: "grid", box: [0, 1.1, 6.3, 6.4], vals: rng(0, 9).map((r) => rng(0, 9).map((c) => (POS(r, c) ? "+" : "−"))),
    colors: rng(0, 9).map((r) => rng(0, 9).map((c) => paint(r, c))) });
  const B5 = [[0, 0.8, 2.4, 6.4], [2.65, 0.8, 5.05, 6.4], [5.3, 0.8, 7.7, 6.4], [7.95, 0.8, 10.35, 6.4], [10.6, 0.8, 13, 6.4]];
  const sh = (box, title, a, b) => bars(box, title, [{ label: "sick", v: a, tone: "rose" }, { label: "healthy", v: b, tone: "green" }], { max: 1, fmt: 2 });

  BP.L("math-bayes", "How new evidence should change a belief, and why rare things fool almost everyone.", [
    ["context", "Evidence changes the odds", "30 of 100 emails are spam. But 20 of the 25 emails containing \"free\" are spam. Knowing one fact moved the chance from 0.30 to 0.80.",
      { viz: [emails((r, c) => (SPAM(r, c) ? "rose" : null)),
        bars(R, "chance this email is spam", [{ label: "P(spam)", v: 0.3 }, { label: "P(spam | “free”)", v: 0.8, tone: "rose" }], { max: 1, fmt: 2 })] },
      { see: "Each cell is an email; the 30 rose ones are spam. The orange box holds the 25 that contain \"free\", and 20 of them are rose. The bars compare the chance before and after you know about \"free\".",
        tip: "P(A | B) reads \"A given B\": the chance of A once you know B is true." }],
    ["concept", "Shrink the world", "For P(spam | free), ignore every email outside the box. Inside, 20 of 25 are spam: 0.80. Flip it and P(free | spam) = 20/30 = 0.67, a different number.",
      { viz: [emails((r, c) => (!FREE(r, c) ? null : SPAM(r, c) ? "rose" : "green")),
        bars(R, "same 20 emails, different worlds", [{ label: "P(spam | free)", v: 0.8, note: "20/25 = 0.80", tone: "rose" }, { label: "P(free | spam)", v: 2 / 3, note: "20/30 = 0.67", tone: "violet" }], { max: 1 })] },
      { see: "Only the 25 boxed emails keep a colour: 20 rose spam and 5 green normal. The rest are out of the picture. The bars show that \"spam given free\" and \"free given spam\" divide by different totals.",
        tip: "P(A | B) = P(A and B) / P(B). Mixing up P(A | B) and P(B | A) is the most common probability mistake, in courtrooms as well as code." }],
    ["concept", "A test on 100 people", "10 of 100 people are sick. The test catches 9 of the 10 sick (90%) and wrongly flags 9 of the 90 healthy (10%).",
      { viz: [people((r) => (SICK(r) ? "rose" : null)),
        { type: "table", box: R, cols: ["Test +", "Test −", "Total"], rows: [
          { label: "Sick", cells: [{ t: "9", tone: "rose" }, "1", "10"] }, { label: "Healthy", cells: [{ t: "9", tone: "blue" }, "81", "90"] }, { label: "Total", cells: ["18", "82", "100"] }] }] },
      { see: "Rose cells are the 10 sick people; the sign in each cell is their test result. The sick row is almost all +, but 9 healthy people in the next row are + too. The table counts each group.",
        tip: "Drawing the problem with whole people instead of percentages makes Bayes questions almost easy." }],
    ["problem", "The surprising answer", "You test positive. Count the + cells: 18. Only 9 are sick, so P(sick | +) = 9/18 = 50%. A 90%-accurate test, and the answer is a coin flip.",
      { viz: [people((r, c) => (!POS(r, c) ? null : SICK(r) ? "rose" : "blue")),
        bars(R, "the 18 people who tested +", [{ label: "sick", v: 9, tone: "rose" }, { label: "healthy", v: 9, tone: "blue" }], { max: 12 })] },
      [["Positive tests", "18"], ["Actually sick", "9", "bad"], ["P(sick | +)", "50%", "bad"]],
      { see: "Only people who tested + keep a colour: 9 rose (sick) and 9 blue (healthy but flagged). Healthy people outnumber sick 9 to 1, so their 10% false alarms equal all the true catches.",
        tip: "Most doctors in surveys guess around 90% for questions like this. Thinking in counts fixes it." }],
    ["concept", "Bayes' theorem", "Bayes does the counting in one line: posterior = likelihood × prior ÷ P(evidence). Here 0.9 × 0.1 ÷ 0.18 = 0.5.",
      { viz: [sh(L3, "prior", 0.1, 0.9), sh(M3, "likelihood of +", 0.9, 0.1), sh(R3, "posterior after +", 0.5, 0.5)],
        panel: p("P(A|B) = P(B|A)·P(A) / P(B)", "braces", "P(+) = .9×.1 + .1×.9 = 0.18", "sick:    .9 × .1 = 0.09", "healthy: .1 × .9 = 0.09", "~ 0.09 / 0.18 = 0.50") },
      { see: "Left: before the test, 10% are sick. Middle: how likely a + is for each group. Right: multiply each pair and rescale so they sum to 1. Both products are 0.09, so the posterior is 50/50.",
        tip: "P(+), the evidence, adds both ways of testing positive: sick and caught, or healthy and wrongly flagged." }],
    ["problem", "Base rates rule", "Same test, rarer disease. If only 1% are sick, a + means just an 8% chance of being sick. The rarer the condition, the more false alarms swamp real cases.",
      { viz: [{ type: "plot", box: F, x: [0, 50], y: [0, 100], xt: [0, 10, 20, 30, 40, 50], yt: [0, 25, 50, 75, 100], xlabel: "% of people sick (base rate)", ylabel: "P(sick | +) in %",
        fns: [{ f: (x) => (90 * x) / (0.9 * x + 0.1 * (100 - x)), tone: "rose" }],
        pts: [{ x: 1, y: 8.3, label: "1% sick → 8%", tone: "rose" }, { x: 10, y: 50, label: "10% sick → 50%", left: true }, { x: 30, y: 79.4, label: "30% sick → 79%", left: true }] }] },
      { see: "The curve is P(sick | +) for every base rate, with the test fixed at 90% caught and 10% false alarms. At 10% sick it's 50%, but at 1% it falls to 8%.",
        tip: "Fraud is the same story: a 99%-accurate model on fraud that's 1 in 10,000 raises about 100 false alarms per real fraud. Look at precision, not accuracy." }],
    ["concept", "Naive Bayes", "Naive Bayes multiplies the prior by each word's chance in spam and in normal mail, as if words were independent. For \"free winner meeting\": 95% spam.",
      { viz: [pair(B5[0], "prior", 0.3, 0.7), pair(B5[1], "× “free”", 0.67, 0.07), pair(B5[2], "× “winner”", 0.2, 0.01), pair(B5[3], "× “meeting”", 0.05, 0.2), pair(B5[4], "= posterior", 0.95, 0.05)],
        panel: p("Score each class", "braces", "spam .3×.67×.20×.05 = .0020", "ok   .7×.07×.01×.20 = .0001", "~ .0020 / .0021 ≈ 95% spam") },
      { see: "Each pair of bars is one factor: the prior, then how often each word appears in spam (rose) vs normal mail (green). \"winner\" is 20× likelier in spam; \"meeting\" leans normal. Multiplied out, spam wins 95 to 5.",
        tip: "\"Naive\" is the independence assumption. It's wrong (\"free\" and \"winner\" go together), but the ranking of classes is often still right." }],
    ["insight", "Update as you go", "Today's posterior is tomorrow's prior. Each new + from an independent test moves the belief: 10% → 50% → 90% → 99%.",
      { viz: [bars(F, "P(sick) after each positive test", [{ label: "before", v: 0.1 }, { label: "1st +", v: 0.5 }, { label: "2nd +", v: 0.9 }, { label: "3rd +", v: 0.988, note: "0.99" }], { max: 1, fmt: 2, tone: "rose" })],
        panel: p("Second test", "refresh", ".5×.9 / (.5×.9 + .5×.1)", "~ = .45 / .50 = 0.90") },
      { see: "Each bar is the belief after one more positive result, fed back in as the next prior. Two positives make illness likely; three make it nearly certain.",
        tip: "Bayesian thinking in one line: hold beliefs as probabilities and update them with every piece of evidence." }],
  ], "Intermediate");

  // ================================================================ DISTRIBUTIONS
  const choose = (n, k) => rng(1, k).reduce((a, i) => (a * (n - k + i)) / i, 1);
  const fact = (k) => rng(1, k).reduce((a, i) => a * i, 1);
  const N70 = gauss(70, 10), EXP3 = (t) => 3 * Math.exp(-3 * t);
  const bell = (fns, x = {}) => ({ type: "plot", box: F, x: [30, 110], y: [0, 0.045], xt: [30, 40, 50, 60, 70, 80, 90, 100, 110], xlabel: "exam score", fns, ...x });

  BP.L("math-distributions", "The shapes chance takes: which outcomes are likely, and the shapes ML models assume.", [
    ["context", "Where the chances go", "A distribution lists every outcome with its chance, and the chances add up to 1. An LLM produces one for every next word.",
      { viz: [bars([3, 0.8, 10, 6.4], "“The cat sat on the …”", [{ label: "mat", v: 0.6 }, { label: "sofa", v: 0.3 }, { label: "roof", v: 0.1 }], { max: 1, fmt: 2, hi: 0, tone: "violet" })] },
      { see: "Three candidate next words with their chances: 0.60 + 0.30 + 0.10 = 1. Sampling would pick \"mat\" 6 times in 10.",
        tip: "Temperature and top-p sampling are just ways of reshaping this distribution before picking a word." }],
    ["concept", "Bernoulli and binomial", "One yes/no trial is a Bernoulli: a click with p = 0.2. Count the clicks from 10 users and you get a binomial. Most likely: 2 clicks (0.30), which is n × p.",
      { viz: [bars([0, 0.8, 4.3, 6.4], "one user: Bernoulli(0.2)", [{ label: "click", v: 0.2, tone: "orange" }, { label: "no click", v: 0.8, tone: "slate" }], { max: 1, fmt: 2 }),
        bars([4.8, 0.8, 13, 6.4], "clicks from 10 users: Binomial(10, 0.2)", rng(0, 6).map((k) => ({ label: String(k), v: choose(10, k) * 0.2 ** k * 0.8 ** (10 - k) })), { fmt: 2, hi: 2 })] },
      { see: "Left: one user, two outcomes. Right: the chance of each click count from 10 users, P(k) = C(10, k) · 0.2ᵏ · 0.8¹⁰⁻ᵏ. The peak is at 2; 6 or more clicks is under 1%.",
        tip: "Logistic regression outputs the p of a Bernoulli: one yes/no chance per example." }],
    ["concept", "Poisson: counts per hour", "Events at a steady average rate give a Poisson. With 3 support tickets an hour on average, P(k) = e⁻³ · 3ᵏ / k!. P(0) = 0.05 and P(3) = 0.22.",
      { viz: [bars(F, "tickets in one hour (average λ = 3)", rng(0, 8).map((k) => ({ label: String(k), v: (Math.exp(-3) * 3 ** k) / fact(k) })), { fmt: 2, hi: 3, tone: "teal" })] },
      { see: "Each bar is the chance of exactly k tickets in an hour. It peaks at 2 and 3 (0.22 each) and has a long right tail: 7 or more happens about 3% of the time.",
        tip: "Server requests, typos per page and clicks per minute are all roughly Poisson. Its mean and variance are both λ." }],
    ["concept", "Uniform: all equal", "Uniform means every outcome is equally likely. A die gives each face 1/6. For a random number from 0 to 1, a range's chance is its width: P(0.2 to 0.5) = 0.3.",
      { viz: [bars(L, "fair die: each face 1/6", rng(1, 6).map((k) => ({ label: String(k), v: 1 / 6 })), { max: 0.3, fmt: 2, tone: "blue" }),
        { type: "plot", box: R, title: "random number from 0 to 1", x: [-0.2, 1.2], y: [0, 1.4], xt: [0, 0.2, 0.5, 1], yt: [0, 1],
          fns: [{ f: (x) => (x >= 0 && x <= 1 ? 1 : 0), tone: "slate" }, { f: () => 1, from: 0.2, to: 0.5, tone: "orange", area: true, label: "area 0.3", lx: 0.22 }] }] },
      { see: "Left: six equal bars. Right: a flat density of height 1 from 0 to 1. For continuous values, chance is area: the orange strip is 0.3 wide × 1 high = 0.3. One exact value has chance 0.",
        tip: "ML uses uniform randomness everywhere: shuffling data, random train/test splits and some weight initialisations." }],
    ["concept", "The normal bell curve", "Add up many small random effects and you get a bell. Two numbers set it: the mean μ (centre) and standard deviation σ (width). Here μ = 70.",
      { viz: [bell([{ f: N70, tone: "teal", area: true, label: "σ = 10", lx: 84 }, { f: gauss(70, 5), tone: "violet", dash: true, label: "σ = 5", lx: 76 }],
        { y: [0, 0.085], vlines: [{ x: 70, label: "μ = 70" }] })] },
      { see: "Two bells, both centred on 70. The teal one (σ = 10) spreads exam scores from about 50 to 90; the dashed one (σ = 5) packs them into 60–80. Each encloses an area of exactly 1.",
        tip: "Heights, measurement noise and averages of many samples all look roughly normal. That's why it's everywhere." }],
    ["concept", "The 68-95-99.7 rule", "In any normal curve, 68% of values fall within 1σ of the mean, 95% within 2σ and 99.7% within 3σ. With μ = 70 and σ = 10, 68% of scores land in 60–80.",
      { viz: [bell([{ f: N70, tone: "slate" }, { f: N70, from: 50, to: 90, tone: "teal", area: true, label: "95% in 50–90", lx: 86 }, { f: N70, from: 60, to: 80, tone: "teal", area: true, label: "68% in 60–80", lx: 75 }],
        { vlines: [{ x: 60, label: "−1σ" }, { x: 80, label: "+1σ" }, { x: 50, label: "−2σ" }, { x: 90, label: "+2σ" }] })] },
      { see: "The darker middle band, 60 to 80, holds 68% of the area. The full shaded band, 50 to 90, holds 95%. Only 2.5% of scores sit beyond each end of it.",
        tip: "A value 3σ out happens about 3 times in 1,000. Anomaly detectors often flag anything beyond that." }],
    ["concept", "Exponential: waiting times", "If tickets arrive 3 an hour, the wait for the next one is exponential, averaging 1/3 hour = 20 min. P(wait > 30 min) = e⁻¹·⁵ = 0.22.",
      { viz: [{ type: "plot", box: F, x: [0, 2], y: [0, 3.2], xt: [0, 0.5, 1, 1.5, 2], yt: [0, 1, 2, 3], xlabel: "hours until the next ticket", ylabel: "density",
        fns: [{ f: EXP3, tone: "violet", label: "3e⁻³ᵗ", lx: 0.06 }, { f: EXP3, from: 0.5, to: 2, tone: "amber", area: true, label: "wait > 30 min: 0.22", lx: 0.62 }],
        vlines: [{ x: 1 / 3, label: "mean 20 min" }] }] },
      { see: "The curve is the density of the waiting time. Short waits are the most common and long ones fade fast. The amber tail past half an hour holds 22% of the area.",
        tip: "Poisson counts events per hour; exponential measures the gap between them. Same process, two views." }],
    ["concept", "Sampling fills the shape", "Sampling means drawing values at random from a distribution. 20 draws from N(70, 10) look lumpy; 1,000 draws trace the bell, with 683 (68%) between 60 and 80.",
      { viz: [bars(L, "20 draws", [30, 40, 50, 60, 70, 80, 90, 100].map((b, i) => ({ label: String(b), v: [0, 1, 4, 5, 7, 2, 1, 0][i] })), { tone: "teal" }),
        bars(R, "1,000 draws", [30, 40, 50, 60, 70, 80, 90, 100].map((b, i) => ({ label: String(b), v: [2, 22, 131, 347, 336, 139, 21, 2][i] })), { tone: "teal" })] },
      { see: "Both charts count draws in 10-point bins, labelled by each bin's start. With 20 draws the shape is rough; with 1,000 it matches the bell from the last steps.",
        tip: "np.random.normal(70, 10, 1000) does exactly this. Data augmentation and dropout are sampling too." }],
    ["insight", "Pick the right shape", "Choosing an output distribution is choosing an assumption, and it decides your output layer and loss.",
      { viz: [{ type: "table", box: F, cols: ["Distribution", "Output layer", "Loss"], rows: [
        { label: "Yes / no", cells: ["Bernoulli", "sigmoid", "binary CE"] }, { label: "One of K", cells: ["categorical", "softmax", "cross-entropy"], hi: true },
        { label: "A number", cells: ["normal", "linear", "MSE"] }, { label: "A count", cells: ["Poisson", "exp (rate)", "Poisson NLL"] }] }] },
      { see: "Each row is a kind of target. Reading across gives the distribution the model assumes, the last layer that produces it, and the loss that follows. LLMs live in the highlighted row.",
        tip: "Mean squared error is what you get if you assume normal noise; cross-entropy is what you get for categories." }],
  ], "Intermediate");

  // ================================================================ STATISTICS
  // 100 response times in 10 ms bins starting at 10 ms
  const H = [8, 30, 25, 15, 9, 6, 4, 2, 1];
  const histF = (x) => (x >= 10 && x < 100 ? H[Math.floor((x - 10) / 10)] : 0);
  const hist = (x = {}) => ({ type: "plot", box: F, x: [0, 110], y: [0, 35], xt: [0, 20, 40, 60, 80, 100], yt: [0, 10, 20, 30], xlabel: "response time (ms)", ylabel: "requests",
    fns: [{ f: histF, tone: "teal", area: true }], ...x });
  const dots = (xs) => xs.map((x, i) => ({ x, y: xs.slice(0, i).filter((z) => z === x).length + 1 }));
  const Q = [[0, 10], [8, 20], [38, 30], [63, 40], [78, 50], [87, 60], [93, 70], [97, 80], [99, 90], [100, 100]];
  const quant = (q) => { for (let i = 1; i < Q.length; i++) if (q <= Q[i][0]) { const [a, b] = Q[i - 1], [c, d] = Q[i]; return b + ((q - a) / (c - a)) * (d - b); } return 100; };
  const sc = (box, title, pts, c) => ({ type: "plot", box, title, x: [0, 10], y: [0, 10], scatter: pts.map(([x, y]) => ({ x, y, c })) });
  const R90 = [[3.5, 5.2], [4.7, 5.2], [2.8, 3.2], [7.2, 7.9], [3.8, 3.9], [6.6, 7.3], [4.8, 4.6], [6.3, 6.2], [6.9, 7], [4.4, 4.8], [4.7, 4.1], [3.7, 3.8], [4.1, 2.7], [6.4, 6.7], [5.2, 5], [7.2, 6.8], [5.9, 6.3], [4.6, 4.2], [5.1, 5.1], [4, 4.8], [7.4, 6.7], [3.8, 3.3], [6.4, 7.2], [4.8, 4.5]];
  const R00 = [[5.6, 6.9], [6.7, 3.5], [2.4, 1.8], [6.7, 4.4], [2.6, 3.7], [4.9, 1.4], [7.5, 2.7], [5.3, 4.7], [6.8, 3.9], [6.3, 5.7], [5.3, 5.4], [2.9, 4.5], [6.3, 5.1], [4.6, 7.4], [8.3, 5.6], [7.1, 2.7], [6.6, 5], [2.2, 5.2], [4.1, 6.4], [2.9, 6], [5.3, 3.2], [3.2, 3.5], [4.9, 5.1], [4.7, 4.3]];
  const RN8 = [[5, 6], [3.9, 6.9], [2.6, 5.9], [4.9, 5.4], [4.7, 5.9], [3.1, 6.9], [2.6, 5.9], [3, 7.1], [6.6, 4.7], [8.6, 2.1], [7, 4.6], [3.3, 8.3], [1.2, 7.1], [6.2, 4.2], [3.3, 5.6], [2.3, 5.9], [7, 1.7], [4.8, 5.2], [4.7, 5.2], [5, 4.8], [3.7, 5.2], [4.5, 4.2], [5.6, 3.8], [5.6, 4]];
  const HOT = [[6.9, 7.4, 1], [1, 2.4, 0], [6.4, 6.5, 1], [3.4, 1.9, 0], [6.2, 5.6, 1], [3, 3.3, 0], [6.5, 5.6, 1], [2.1, 4, 0], [6.9, 5.1, 1], [4.2, 3, 0], [6.6, 6.8, 1], [2.7, 3.7, 0],
    [7.7, 6.7, 1], [3.6, 4.1, 0], [7.2, 7.5, 1], [4, 5, 0], [4.2, 7.3, 1], [0.8, 2, 0], [6.4, 6.1, 1], [1.6, 1.9, 0], [6.8, 4.9, 1], [2.1, 3.8, 0], [8.1, 5.4, 1], [4.1, 3.5, 0]];

  BP.L("math-statistics", "A few numbers that describe a whole pile of data: its centre, spread, tails and relationships.", [
    ["context", "Summarise a pile", "Nobody reads 100 numbers, let alone a million. A handful of summaries describe the pile: where the centre is, how spread out it is, and how bad the tail gets.",
      { viz: [hist({ title: "100 requests" })] },
      { see: "A histogram of 100 response times in 10 ms bins. Most land between 20 and 40 ms, but a thin tail stretches out to 100 ms.",
        tip: "Always plot the data first. Very different datasets can share the same mean and standard deviation." }],
    ["concept", "Mean, median, mode", "Five response times: 20, 25, 25, 30, 40 ms. Mean = 140 / 5 = 28. Median, the middle value when sorted, = 25. Mode, the most common, = 25.",
      { viz: [{ type: "plot", box: F, x: [15, 45], y: [0, 3.2], xt: [15, 20, 25, 30, 35, 40, 45], xlabel: "response time (ms)",
        scatter: dots([20, 25, 30, 40]).map((d) => ({ ...d, r: 10 })), pts: [{ x: 25, y: 2, label: "mode 25 (twice)", tone: "violet", r: 10 }],
        vlines: [{ x: 25, label: "median 25", tone: "green" }, { x: 28, label: "mean 28", tone: "orange" }] }] },
      { see: "Each ball is one request. The green line marks the median and the orange line the mean, the balance point. The stacked pair at 25 is the mode." }],
    ["problem", "One outlier", "Swap 40 for one slow 400 ms request. The mean jumps from 28 to 100 ms, above four of the five values. The median stays at 25.",
      { viz: [{ type: "plot", box: F, x: [0, 420], y: [0, 3.2], xt: [0, 100, 200, 300, 400], xlabel: "response time (ms)",
        scatter: dots([20, 25, 25, 30]).map((d) => ({ ...d, r: 10 })), pts: [{ x: 400, y: 1, label: "outlier 400", tone: "rose", r: 10, left: true }],
        vlines: [{ x: 25, label: "median 25", tone: "green" }, { x: 100, label: "mean 100", tone: "rose" }] }] },
      [["Mean", "28 → 100 ms", "bad"], ["Median", "25 → 25 ms", "good"]],
      { see: "The four normal requests are squashed at the left and one ball sits far right. The mean line is dragged out toward it; the median line hasn't moved.",
        tip: "Salaries and house prices are reported as medians for this reason. In ML, outliers also drag mean-squared-error fits." }],
    ["concept", "Skew in real data", "Real latency has a long right tail. The busiest bin is 20–30 ms (the mode), the median is about 35 ms and the mean about 39 ms: the slow tail pulls the mean right.",
      { viz: [hist({ vlines: [{ x: 25, label: "mode 25", tone: "violet" }, { x: 34.8, tone: "green" }, { x: 38.7, label: "mean 39", tone: "orange" }],
        pts: [{ x: 34.8, y: 25, label: "median 35", tone: "green", left: true }] })] },
      { see: "The same 100 requests as step 1. The three centre lines don't agree: half the requests are faster than 35 ms, but the few slow ones lift the mean to 39.",
        tip: "When mean > median, the data leans right. That's typical for latency, prices and token counts." }],
    ["concept", "Variance and std dev", "Variance is the average squared distance from the mean: (64 + 9 + 9 + 4 + 144) / 5 = 46. Its square root, σ = 6.8 ms, is the standard deviation, back in ms.",
      { viz: [{ type: "plot", box: F, x: [15, 45], y: [0, 6.5], xt: [15, 20, 25, 30, 35, 40, 45], xlabel: "response time (ms)",
        fns: [{ f: () => 6, from: 28 - 6.8, to: 28 + 6.8, tone: "violet", area: true, label: "mean ± 1σ", lx: 30.5 }], vlines: [{ x: 28, label: "mean 28", tone: "orange" }],
        arrows: [[20, 1], [25, 2], [25, 3], [30, 4], [40, 5]].map(([x, y]) => ({ from: [28, y], to: [x, y], tone: "slate" })),
        pts: [{ x: 20, y: 1, label: "d² = 64", left: true }, { x: 25, y: 2, label: "d² = 9", left: true }, { x: 25, y: 3, label: "d² = 9", left: true },
          { x: 30, y: 4, label: "d² = 4" }, { x: 40, y: 5, label: "d² = 144", tone: "rose", left: true }] }] },
      { see: "Each arrow runs from the mean (28) to one value; its label is the squared distance. The 40 ms request alone gives 144 of the 230. The shaded band is one σ either side of the mean.",
        tip: "Squaring is why variance is so sensitive to outliers, and why MSE loss punishes big errors much more than small ones." }],
    ["concept", "Percentiles and p99", "Sort the 100 times. p50 (the 50th) is about 35 ms, p90 is 65 ms, and p99, the time only 1 in 100 requests exceeds, is 90 ms: 2.6× the median.",
      { viz: [{ type: "plot", box: F, x: [0, 100], y: [0, 110], xt: [0, 25, 50, 75, 90, 99], yt: [0, 35, 65, 90], xlabel: "percentile (requests sorted fastest → slowest)", ylabel: "ms",
        fns: [{ f: quant, tone: "teal", area: true }],
        pts: [{ x: 50, y: 34.8, label: "p50 = 35 ms", tone: "green", left: true }, { x: 90, y: 65, label: "p90 = 65 ms", tone: "amber", left: true }, { x: 99, y: 90, label: "p99 = 90 ms", tone: "rose", left: true }] }] },
      [["p50", "35 ms", "good"], ["p99", "90 ms", "bad"]],
      { see: "The curve is every request sorted from fastest to slowest. It climbs gently through the middle, then shoots up in the last 10%: that's the tail users feel.",
        tip: "Model-serving SLOs are written in p95/p99. A page that makes 100 calls almost always hits someone's p99." }],
    ["concept", "Correlation", "Correlation r runs from −1 to +1 and measures how tightly two things move together along a straight line. Study hours vs exam score: r ≈ 0.9.",
      { viz: [sc(L3, "r = 0.9", R90, 0), sc(M3, "r = 0", R00, 4), sc(R3, "r = −0.8", RN8, 1)] },
      { see: "Each panel has 24 points. Left: they rise together (r = 0.9). Middle: a shapeless cloud (r = 0). Right: one goes up as the other goes down (r = −0.8).",
        tip: "r only measures straight-line links. A perfect U-shape can have r = 0." }],
    ["problem", "Not causation", "Ice cream sales and sunburns correlate (r = 0.8), but neither causes the other. Hot weather drives both.",
      { viz: [{ type: "plot", box: F, title: "one dot per day · orange = hot, blue = cool", x: [0, 10], y: [0, 10], xlabel: "ice cream sales", ylabel: "sunburns",
        scatter: HOT.map(([x, y, c]) => ({ x, y, c })) }] },
      { see: "Hot days (orange) sit top-right with high sales and many sunburns; cool days (blue) sit bottom-left. The link runs through the weather, so banning ice cream won't prevent sunburn.",
        tip: "Models learn correlations too. One skin-cancer model learned that a ruler in the photo meant \"cancer\", because doctors photograph worrying spots next to rulers." }],
    ["fix", "Normalise with z-scores", "z = (x − mean) / σ counts standard deviations from average. Age 45 (mean 35, σ 10) → z = 1.0. Income ₹9L (mean ₹6L, σ ₹2L) → z = 1.5.",
      { viz: [bars(L, "raw values", [{ label: "age", v: 45, note: "45" }, { label: "income", v: 900000, note: "₹9,00,000", tone: "amber" }]),
        bars(R, "z-scores", [{ label: "age", v: 1, note: "z = 1.0" }, { label: "income", v: 1.5, note: "z = 1.5", tone: "amber" }], { max: 2 })] },
      { see: "Left: raw income is 20,000× bigger than age, so age's bar barely shows. Right: after standardising, both are small comparable numbers. This person is further above average in income than in age.",
        tip: "Gradient descent converges much faster on standardised features. Compute the mean and σ on training data only, then reuse them." }],
  ], "Beginner");

  // ================================================================ HYPOTHESIS TESTS
  const SAMPLE = [[0, 3], [0, 14], [1, 8], [1, 17], [2, 1], [2, 11], [3, 6], [3, 15], [4, 9], [4, 19], [5, 2], [5, 13], [6, 7], [6, 17], [7, 0], [7, 10], [8, 5], [8, 15], [9, 3], [9, 12]];
  const CLICKED = [0, 3, 5, 8, 10, 13, 15, 18];
  const EST = [40.2, 38.9, 41.5, 39.4, 42.1, 37.8, 40.8, 43.5, 39.9, 41.0, 38.3, 40.5, 39.1, 42.6, 40.0, 38.7, 41.8, 39.6, 37.4, 40.9];
  const SE = 0.617, NULL = gauss(0, SE);
  const nullPlot = (box, fns, x = {}) => ({ type: "plot", box, x: [-2.5, 2.5], y: [0, 0.72], xt: [-2, -1, 0, 1, 2], xlabel: "gap B − A in points, if H₀ is true",
    fns: [{ f: NULL, tone: "slate" }, ...fns], ...x });

  BP.L("math-hypothesis", "How to learn about everyone from a sample, and how to tell a real effect from luck in an A/B test.", [
    ["context", "Population vs sample", "We can't ask every user, so we ask a random sample and use it to estimate everyone. 8 of these 20 sampled users clicked: an estimate of 40%.",
      { viz: [{ type: "grid", box: F, title: "200 users · we only see the 20 we sampled", vals: rng(0, 9).map(() => rng(0, 19).map(() => "")),
        colors: rng(0, 9).map((r) => rng(0, 19).map((c) => { const k = SAMPLE.findIndex(([a, b]) => a === r && b === c); return k < 0 ? null : CLICKED.includes(k) ? "orange" : "blue"; })) }] },
      { see: "Each cell is a user; the blank ones were never asked. The 20 coloured cells are the random sample: orange clicked, blue didn't. The estimate is 8 / 20 = 40%.",
        tip: "Random matters most. 1,000 random users beat 100,000 who all signed up last week." }],
    ["concept", "Samples wobble", "Run the same survey of 1,000 users eight times and you get eight answers, from 38.4% to 42.2%. None is wrong: each is the truth plus random noise.",
      { viz: [{ type: "plot", box: F, x: [0.5, 9.2], y: [36, 44], xt: rng(1, 8), yt: [36, 38, 40, 42, 44], xlabel: "survey of 1,000 users, repeated", ylabel: "% clicked",
        hlines: [{ y: 40, label: "true rate 40%", tone: "green" }],
        pts: [39.1, 41.6, 40.3, 38.4, 40.9, 39.7, 42.2, 40.0].map((y, i) => ({ x: i + 1, y, tone: "blue", label: y === 38.4 || y === 42.2 ? y + "%" : "" })) }] },
      { see: "Each ball is one survey's estimate. They scatter around the green line, the true 40%, all within about 2 points of it.",
        tip: "Your test-set accuracy wobbles the same way. A different 1,000 test examples would give a slightly different score." }],
    ["concept", "The sampling distribution", "Repeat a survey many times and the estimates form a bell around the truth. Its width, the standard error √(p(1−p)/n), is 4.9 points at n = 100 and 1.55 at n = 1,000.",
      { viz: [{ type: "plot", box: F, x: [25, 55], y: [0, 0.28], xt: [25, 30, 35, 40, 45, 50, 55], xlabel: "estimated click rate (%)",
        fns: [{ f: gauss(40, 1.55), tone: "teal", area: true, label: "n = 1,000: SE 1.55", lx: 41.6 }, { f: gauss(40, 4.9), tone: "amber", dash: true, label: "n = 100: SE 4.9", lx: 46 }],
        vlines: [{ x: 40, label: "true 40%", tone: "green" }] }] },
      { see: "Both bells are centred on the true 40%. The dashed one is for surveys of 100 users and is wide; the shaded one is for 1,000 users and about 3× narrower (√10).",
        tip: "This is the central limit theorem: averages of random samples are close to normal even when single values are lopsided." }],
    ["concept", "Confidence intervals", "Report an estimate with its wobble: 40% ± 3 points, which is ±1.96 standard errors. Build that interval from 20 different samples and about 19 cover the true rate.",
      { viz: [{ type: "plot", box: F, x: [33, 48], y: [0, 22], xt: [34, 37, 40, 43, 46], xlabel: "click rate (%) · each line is one sample's 95% interval",
        fns: EST.map((m, i) => ({ f: (x) => (Math.abs(x - m) <= 3.04 ? i + 1 : NaN), tone: Math.abs(m - 40) <= 3.04 ? "green" : "rose" })),
        scatter: EST.map((m, i) => ({ x: m, y: i + 1, c: 5, r: 5 })), vlines: [{ x: 40, label: "true 40%", tone: "green" }] }] },
      { see: "Each line is one sample's interval with its estimate as a dot. 19 green lines cross the true 40%. The one rose line comes from a sample that landed at 43.5% and misses it.",
        tip: "Strictly, \"95%\" describes the method: 95 of 100 intervals built this way contain the truth." }],
    ["tradeoff", "Sample size vs precision", "Interval width shrinks with √n. 1,000 users give ±3.0 points; 4× as many, 4,000, only halve it to ±1.5.",
      { viz: [{ type: "plot", box: F, x: [0, 10000], y: [0, 10], xt: [0, 2500, 5000, 7500, 10000], yt: [0, 1.5, 3, 6, 9], xlabel: "users in the sample", ylabel: "± points (95%)",
        fns: [{ f: (x) => 196 * Math.sqrt(0.24 / x), tone: "violet" }],
        pts: [{ x: 1000, y: 3.04, label: "1,000 users: ±3.0" }, { x: 4000, y: 1.52, label: "4,000 users: ±1.5" }] }] },
      { see: "The curve falls steeply at first, then flattens: each extra user buys less precision. Getting from ±1.5 down to ±0.75 would need 16,000 users.",
        tip: "Decide the sample size before the test from the smallest effect you care about. Halving the detectable effect costs 4× the traffic." }],
    ["concept", "The null hypothesis", "Button B converts 11.3% vs A's 10.0%. The null hypothesis H₀ says they're truly equal. If so, gaps beyond ±1.21 points would appear only 5% of the time.",
      { viz: [bars([0, 0.8, 4.4, 6.4], "5,000 users each", [{ label: "A", v: 10, tone: "slate" }, { label: "B", v: 11.3, tone: "orange" }], { fmt: 1, unit: "%", max: 13 }),
        nullPlot([4.9, 0.8, 13, 6.4], [{ f: NULL, from: -2.5, to: -1.21, tone: "rose", area: true }, { f: NULL, from: 1.21, to: 2.5, tone: "rose", area: true, label: "reject: 5%", lx: 1.75 }],
          { vlines: [{ x: 1.3, label: "seen +1.3", tone: "orange" }] })] },
      { see: "Left: the two conversion rates. Right: the gaps pure luck would produce if H₀ were true, a bell around 0 with SE 0.62 points. The rose tails are the rejection region; our +1.3 (orange line) lands just inside.",
        tip: "The test never proves B is better. It only asks whether \"no difference\" is still believable." }],
    ["concept", "The p-value", "The p-value is the chance of a gap at least this big if H₀ were true: about 0.018 in each tail, 0.035 in total. That's under 0.05, so we reject H₀.",
      { viz: [nullPlot(F, [{ f: NULL, from: -2.5, to: -1.3, tone: "amber", area: true }, { f: NULL, from: 1.3, to: 2.5, tone: "amber", area: true, label: "p = 0.035", lx: 1.6 }],
        { vlines: [{ x: -1.3, label: "−1.3", tone: "orange" }, { x: 1.3, label: "+1.3", tone: "orange" }] })] },
      [["p-value", "0.035"], ["Threshold", "0.05"], ["Verdict", "significant", "good"]],
      { see: "The same null bell, now shading every gap at least as far from 0 as our +1.3, on both sides. That amber area, 3.5% of the total, is the p-value.",
        tip: "A p-value is not the chance that B is better. It's the chance of data this extreme if B weren't better." }],
    ["tradeoff", "Two ways to be wrong", "A Type I error is a false alarm: shipping a dud. With α = 0.05 it happens 5% of the time when nothing is there. A Type II error misses a real effect; tests are usually sized to keep that at 20%.",
      { viz: [{ type: "table", box: [1, 1.2, 12, 6], title: "truth ↓    your decision →", cols: ["Reject H₀", "Keep H₀"], rows: [
        { label: "No real effect", cells: [{ t: "Type I: 5%", tone: "bad" }, { t: "Correct: 95%", tone: "good" }] },
        { label: "Real effect", cells: [{ t: "Correct: 80%", tone: "good" }, { t: "Type II: 20%", tone: "warn" }] }] }] },
      { see: "Rows are the truth, columns your decision. The green cells are right; the red and amber corners are the two ways a test can fool you. 80% is the test's power.",
        tip: "Lowering α to cut false alarms raises Type II misses unless you add more users. You can only shrink both with more data." }],
    ["problem", "Peeking", "Checking every day and stopping at the first p < 0.05 turns noise into wins. Here p dips to 0.04 on day 5, then drifts back to 0.38 by day 14.",
      { viz: [{ type: "plot", box: F, x: [0.5, 14.5], y: [0, 0.7], xt: [1, 5, 10, 14], yt: [0, 0.2, 0.4, 0.6], xlabel: "day of the test", ylabel: "p-value",
        hlines: [{ y: 0.05, label: "0.05", tone: "rose" }],
        path: { pts: [[1, 0.62], [2, 0.3], [3, 0.18], [4, 0.09], [5, 0.04], [6, 0.07], [7, 0.12], [8, 0.16], [9, 0.21], [10, 0.25], [11, 0.31], [12, 0.29], [13, 0.35], [14, 0.38]], tone: "orange" },
        pts: [{ x: 5, y: 0.04, tone: "rose" }, { x: 14, y: 0.38, label: "day 14: 0.38", tone: "slate", left: true }] },
        { type: "text", at: [5, 5.86], text: "day 5: p = 0.04 → stop?", size: 13, tone: "rose", anchor: "start" }] },
      [["One planned look", "5% false wins"], ["10 peeks", "≈ 19% false wins", "bad"]],
      { see: "The ball traces the p-value day by day. It briefly ducks under the red 0.05 line on day 5; a team that stops there ships an effect the full test shows isn't real.",
        tip: "Fix the sample size before starting, or use a sequential test built for peeking. Testing 20 metrics has the same problem: one will \"win\" by luck." }],
  ], "Intermediate");

  // ================================================================ INFORMATION THEORY
  const Hb = (x) => (x <= 0 || x >= 1 ? 0 : -(x * Math.log2(x) + (1 - x) * Math.log2(1 - x)));
  const nll = (q) => -Math.log(q);
  const lossPlot = (x = {}) => ({ type: "plot", box: F, x: [0, 1], y: [0, 5], xt: [0, 0.2, 0.5, 0.9, 1], yt: [0, 1, 2, 3, 4, 5], xlabel: "q = model's chance for the true class", ylabel: "loss −ln q", ...x });
  const cls = (box, title, vs, x = {}) => bars(box, title, ["cat", "dog", "fox", "owl"].slice(0, vs.length).map((label, i) => ({ label, v: vs[i] })), { max: 1, fmt: 2, ...x });

  BP.L("math-information", "Measuring surprise and uncertainty, and why cross-entropy is the loss nearly every classifier trains on.", [
    ["concept", "Surprise is information", "Rare events tell you more. Information = −log₂ p bits: a coin flip gives 1 bit, rolling a six 2.6 bits, a 1-in-1,024 event 10 bits.",
      { viz: [bars(L, "surprise = −log₂ p", [{ label: "heads", v: 1 }, { label: "a six", v: Math.log2(6) }, { label: "ace of ♠", v: Math.log2(52) }, { label: "1 in 1,024", v: 10, tone: "rose" }], { fmt: 1, unit: " bits", tone: "violet" }),
        { type: "plot", box: R, x: [0, 1], y: [0, 7], xt: [0, 0.5, 1], yt: [0, 1, 2.6, 5.7], xlabel: "probability p", fns: [{ f: (x) => -Math.log2(x), tone: "violet" }],
          pts: [{ x: 0.5, y: 1, label: "½ → 1 bit" }, { x: 1 / 6, y: Math.log2(6), label: "⅙ → 2.6 bits" }, { x: 1 / 52, y: Math.log2(52), label: "1/52 → 5.7 bits" }] }] },
      { see: "Left: surprise for four events, from common to rare. Right: the −log₂ p curve they sit on (1-in-1,024 is off the top). Each halving of p adds exactly one bit.",
        tip: "\"The sun rose\" carries almost no information. \"It snowed in Chennai\" carries a lot." }],
    ["concept", "Entropy: average surprise", "Entropy H = −Σ p log₂ p is the average surprise of a source. For a coin it peaks at 1 bit when fair and falls to 0 when the result is certain. A 90/10 coin: 0.47 bits.",
      { viz: [{ type: "plot", box: F, x: [0, 1], y: [0, 1.15], xt: [0, 0.1, 0.5, 0.9, 1], yt: [0, 0.47, 1], xlabel: "coin's chance of heads", ylabel: "entropy (bits)",
        fns: [{ f: Hb, tone: "teal", area: true }],
        pts: [{ x: 0.5, y: 1, label: "fair: 1 bit" }, { x: 0.9, y: Hb(0.9), label: "90/10: 0.47 bits", left: true }, { x: 1, y: 0, label: "two-headed: 0", left: true, tone: "green" }] }] },
      { see: "The curve is the entropy of a coin for every bias. It's highest at 0.5, where you can't guess at all, and drops to 0 at either end, where there's nothing left to learn.",
        tip: "A classifier whose output has high entropy is unsure. Active learning sends exactly those examples to humans to label." }],
    ["concept", "More outcomes, more uncertainty", "With 4 equally likely classes, H = log₂ 4 = 2 bits, the most possible. A confident 0.7 / 0.1 / 0.1 / 0.1 prediction has H = 1.36 bits.",
      { viz: [cls(L, "unsure: H = 2 bits", [0.25, 0.25, 0.25, 0.25], { tone: "amber" }), cls(R, "confident: H = 1.36 bits", [0.7, 0.1, 0.1, 0.1], { tone: "teal", hi: 0 })] },
      { see: "Two predictions over the same four classes. The flat one is maximally unsure. The peaked one has committed to \"cat\" and carries less uncertainty.",
        tip: "Entropy of n equally likely outcomes is log₂ n. A 50,000-word vocabulary maxes out at about 15.6 bits." }],
    ["concept", "Entropy picks splits", "Decision trees ask the question that cuts entropy most. Splitting 5 spam + 5 ok on \"free\" leaves two groups of 0.72 bits each: a gain of 1.0 − 0.72 = 0.28 bits.",
      { viz: [pair(L3, "all 10: H = 1.0", 5, 5, { max: 5, fmt: 0 }), pair(M3, "has “free”: H = 0.72", 4, 1, { max: 5, fmt: 0 }), pair(R3, "no “free”: H = 0.72", 1, 4, { max: 5, fmt: 0 })] },
      [["Before split", "1.0 bits"], ["After split", "0.72 bits"], ["Information gain", "0.28 bits", "good"]],
      { see: "Left: a 50/50 pile, as uncertain as a fair coin. Middle and right: after asking about \"free\", each side is 4 to 1, so it's easier to guess. The drop in entropy is the information gain.",
        tip: "Random forests and gradient-boosted trees (XGBoost, LightGBM) use this idea or close cousins like Gini impurity." }],
    ["concept", "Cross-entropy", "Cross-entropy scores predicted chances q against the truth p: H(p, q) = −Σ p ln q. With one true class only its term survives: −ln 0.7 = 0.36.",
      { viz: [cls(L, "truth p: it's a cat", [1, 0, 0], { tone: "green" }), cls(R, "model q · loss = −ln 0.7 = 0.36", [0.7, 0.2, 0.1], { tone: "violet", hi: 0 })] },
      { see: "Left: the truth puts all its weight on cat. Right: the model gives cat 0.7. Dog and fox have 0 weight in p, so they drop out; the loss is −ln of the cat bar alone.",
        tip: "ML uses natural log (units called nats) instead of log₂. Same idea, different unit." }],
    ["concept", "Watching loss fall", "Training nudges q(cat) up. As it climbs from 0.2 to 0.5 to 0.9 to 0.99, the loss falls 1.61 → 0.69 → 0.11 → 0.01.",
      { viz: [lossPlot({ fns: [{ f: nll, tone: "violet" }], path: { pts: [0.2, 0.5, 0.9, 0.99].map((q) => [q, nll(q)]), tone: "green" },
        pts: [{ x: 0.2, y: nll(0.2), label: "start: q = 0.2, loss 1.61" }, { x: 0.5, y: nll(0.5), label: "q = 0.5, loss 0.69", tone: "green" }] })] },
      { see: "The curve is −ln q for every chance the model could give the true class. The ball steps right as training sharpens the prediction, sliding down to almost zero loss.",
        tip: "A loss of ln K at the start (1.10 for 3 classes) means the model is guessing uniformly. It's a handy sanity check." }],
    ["problem", "Confident and wrong", "Log-loss explodes as the true class's chance nears 0. Unsure (0.5) costs 0.69, leaning wrong (0.1) costs 2.30, confidently wrong (0.01) costs 4.61. Certain and wrong is infinite.",
      { viz: [lossPlot({ fns: [{ f: nll, tone: "violet" }, { f: nll, from: 0, to: 0.1, tone: "rose", area: "only" }],
        pts: [{ x: 0.5, y: nll(0.5), label: "q = 0.5 → 0.69", tone: "green" }, { x: 0.1, y: nll(0.1), label: "q = 0.1 → 2.30", tone: "amber" }, { x: 0.01, y: nll(0.01), label: "q = 0.01 → 4.61", tone: "rose" }] })] },
      { see: "The same −ln q curve, read from the other side. The rose zone near zero is where the model was sure of the wrong answer; the loss there climbs without limit.",
        tip: "Accuracy can't tell 0.49 from 0.01 if both are wrong; log-loss can. That's why it trains calibrated models." }],
    ["concept", "KL divergence", "KL(p ‖ q) = cross-entropy − entropy: the extra cost of using q when the truth is p. For a fair coin modelled as 90/10: 1.20 − 0.69 = 0.51 nats. It's 0 only when q = p.",
      { viz: [bars([0, 0.8, 7.4, 6.4], "true p (green) vs model q (violet)", [{ label: "heads · p", v: 0.5, tone: "green" }, { label: "heads · q", v: 0.9, tone: "violet" },
          { label: "tails · p", v: 0.5, tone: "green" }, { label: "tails · q", v: 0.1, tone: "violet" }], { max: 1, fmt: 1 }),
        bars([7.9, 0.8, 13, 6.4], "cost per flip (nats)", [{ label: "H(p, q)", v: 1.204 }, { label: "H(p)", v: Math.log(2) }, { label: "KL", v: 0.511, tone: "rose" }], { fmt: 2, tone: "slate" })] },
      { see: "Left: the true coin is fair, but the model thinks heads is 90% likely. Right: coding flips with the model's q costs 1.20 nats each; the best possible is 0.69. The gap, 0.51, is the KL divergence.",
        tip: "KL isn't symmetric: KL(p ‖ q) ≠ KL(q ‖ p). RLHF adds a KL penalty to keep a tuned model close to its base model." }],
    ["insight", "Why classifiers use it", "Softmax plus cross-entropy has the simplest gradient on the logits: q − p, prediction minus truth. Here [−0.3, 0.2, 0.1]: push cat up, dog and fox down.",
      { viz: [{ type: "heat", box: [2, 0.9, 11, 6.2], rows: ["q model", "p truth", "q − p"], cols: ["cat", "dog", "fox"], vals: [[0.7, 0.2, 0.1], [1, 0, 0], [-0.3, 0.2, 0.1]], fmt: 1, max: 1, hi: [[2, 0]] }] },
      { see: "Top row: the model's chances. Middle: the truth. Bottom: their difference, which is exactly the gradient. Blue (negative) means raise that score; the biggest mistake gets the biggest push.",
        tip: "PyTorch's nn.CrossEntropyLoss expects raw logits and applies log-softmax itself. Adding your own softmax first is a classic bug." }],
  ], "Intermediate");
})();
