/* Math for AI (probability, statistics, information): quiz questions and cheatsheets */
(() => {
  const { T, L } = BP.DATA;
  BP.DATA.Q["mathb"] = [
    { l: "math-probability", q: "An agent finishes a task only if all 4 independent steps succeed, each with chance 0.9. What's the chance it finishes?", o: ["0.9", "About 0.66", "3.6", "0.4"], a: 1, e: "For independent events you multiply: 0.9 × 0.9 × 0.9 × 0.9 ≈ 0.66." },
    { l: "math-probability", q: "Ad A pays ₹40 per click with click chance 0.05. Ad B pays ₹8 with chance 0.3. Which has the higher expected value per showing?", o: ["Ad A (₹2.00)", "They're equal", "Ad B (₹2.40)", "Can't tell without more data"], a: 2, e: "Expected value is payoff × chance: A = 40 × 0.05 = ₹2.00, B = 8 × 0.3 = ₹2.40." },
    { l: "math-bayes", q: "A disease affects 1% of people. A test catches 90% of cases but flags 9% of healthy people. You test positive. Roughly how likely are you to be sick?", o: ["About 90%", "About 50%", "About 99%", "About 9%"], a: 3, e: "Of 1,000 people, 9 sick test positive but so do 89 healthy ones, so only 9 of 98 positives are sick." },
    { l: "math-bayes", q: "Why is Naive Bayes called \"naive\"?", o: ["It assumes features are independent given the class", "It ignores the prior", "It only works on two classes", "It never updates its probabilities"], a: 0, e: "It multiplies each word's likelihood as if words were independent, which is rarely true but often good enough." },
    { l: "math-distributions", q: "A classifier outputs logits [2.0, 1.0, 0.1]. What does softmax guarantee about its output?", o: ["The largest value becomes exactly 1", "All values are positive and sum to 1", "The values are evenly spread", "The ranking of classes may change"], a: 1, e: "Softmax exponentiates and divides by the total, so outputs are positive, sum to 1 and keep the logits' order." },
    { l: "math-distributions", q: "In a normal distribution, roughly what share of values lie within 2 standard deviations of the mean?", o: ["68%", "50%", "95%", "99.7%"], a: 2, e: "The 68-95-99.7 rule: 68% within 1σ, 95% within 2σ, 99.7% within 3σ." },
    { l: "math-statistics", q: "Response times are 20, 25, 25, 30 and 400 ms. Which number best describes a typical request?", o: ["The mean, 100 ms", "The maximum, 400 ms", "The variance", "The median, 25 ms"], a: 3, e: "One outlier drags the mean to 100 ms; the median ignores how extreme the outlier is and stays at 25 ms." },
    { l: "math-statistics", q: "Why standardise features with z-scores before training?", o: ["It puts features on a comparable scale so no feature dominates by units alone", "It removes all outliers", "It makes features independent", "It turns correlation into causation"], a: 0, e: "z = (x − mean) / σ makes age and income comparable, which also helps gradient descent converge." },
    { l: "math-hypothesis", q: "An A/B test reports p = 0.03. What does that mean?", o: ["There's a 3% chance B is better", "If there were no real difference, a gap this big would appear about 3% of the time", "B is 3% better than A", "97% of users prefer B"], a: 1, e: "A p-value is the chance of data this extreme under the null hypothesis, not the chance the hypothesis is true." },
    { l: "math-hypothesis", q: "A team checks its A/B test every day and stops as soon as p < 0.05. What's the problem?", o: ["Nothing, it's faster", "The p-value becomes too large", "The false-win rate climbs well above 5%", "The sample becomes biased toward A"], a: 2, e: "Each peek is another chance for noise to cross 0.05, so stopping early inflates false positives." },
    { l: "math-information", q: "The true class is \"cat\". Model X gives cat 0.5; model Y gives cat 0.01. What are their cross-entropy losses?", o: ["Both about 0.5", "X ≈ 4.6, Y ≈ 0.69", "Both are 1, since both are wrong", "X ≈ 0.69, Y ≈ 4.6"], a: 3, e: "Loss is −ln q(true): −ln 0.5 ≈ 0.69 and −ln 0.01 ≈ 4.6, so confident mistakes cost far more." },
    { l: "math-information", q: "Which coin has the highest entropy?", o: ["A fair 50/50 coin", "A 90/10 coin", "A two-headed coin", "They're all equal"], a: 0, e: "Entropy measures uncertainty and peaks when outcomes are equally likely: 1 bit for a fair coin." },
  ];
  BP.DATA.SHEETS.push(
    { g: "Machine learning", t: "Probability & statistics for ML", i: "chart", b: T([
      ["P(not A)", "1 − P(A)"],
      ["P(A and B)", "P(A) · P(B) if independent"],
      ["P(A or B)", "P(A) + P(B) − P(A and B)"],
      ["P(A | B)", "P(A and B) / P(B)"],
      ["Bayes", "P(B | A) · P(A) / P(B)"],
      ["Expected value", "Σ value × probability"],
      ["Variance / σ", "mean of (x − μ)², σ = √variance"],
      ["z-score", "(x − μ) / σ"],
      ["Normal rule", "68 / 95 / 99.7% within 1 / 2 / 3σ"],
      ["Standard error", "σ / √n (4× data → ½ error)"],
      ["Entropy", "H = −Σ p log p"],
      ["Cross-entropy loss", "−ln q(true class)"],
    ], ["Idea", "Formula"]) },
  );
})();
