/* NLP deep dive · MLOps deep dive. */
(() => {
  const { n, e, f, p } = BP.S, W = BP.S.with;
  const v = (c, r, label, sub, x) => n(c, r, "object", label, sub, x);   // a word / value
  const S = (see, tip) => (tip ? { see, tip } : { see });

  // ================================================================ NLP
  // Real pictures for the NLP lessons: token chips, heatmaps, plots and bars instead of boxes.
  const NV = { F: [0.4, 0.8, 12.6, 6.4], L: [0, 0.8, 6.3, 6.4], R: [6.9, 0.8, 13, 6.4] };
  const NT = (c, r, text, o = {}) => ({ type: "text", at: [c, r], text, ...o });
  const SQ = (box, items, o = {}) => ({ type: "seq", box, items, ...o });
  const BR = (box, title, items, o = {}) => ({ type: "bars", box, title, items, ...o });
  {
    const raw = ["The", "cats", "are", "running", "!"];
    const low = [{ t: "the", tone: "teal", hi: true }, "cats", "are", "running"];
    const idf = [["movie", 0, "df 3", "slate"], ["good", 0.41, "df 2", "blue"], ["fun", 1.1, "df 1", "orange"], ["boring", 1.1, "df 1", "orange"]];
    BP.L("text-preprocessing", "Turning messy text into clean tokens and numbers a model can use.", [
      ["context", "Models need numbers", "A model can't read letters. We cut the text into tokens and replace each token with its number in a vocabulary.", {
        viz: [SQ([0.4, 0.8, 12.6, 2.4], [{ t: "The cats are running!" }], { title: "raw text", w: 300 }),
          SQ([0.4, 2.6, 12.6, 4.2], raw, { title: "5 tokens", tone: "teal" }),
          SQ([0.4, 4.6, 12.6, 6.2], ["12", "873", "41", "2290", "5"], { title: "token IDs: what the model actually gets", tone: "blue" })] },
        S("Top: the sentence as typed. Middle: cut on spaces and punctuation into 5 tokens. Bottom: each token swapped for its row number in the vocabulary, 12, 873, 41, 2290 and 5. Only that bottom row ever reaches the model.",
          "Every choice here (case, punctuation, how you split) changes what the model can learn.")],
      ["concept", "Lowercase and strip punctuation", "Older pipelines first lowercase everything and drop punctuation. 'The', 'THE' and 'the' collapse into one token.", {
        viz: [SQ([0.4, 0.8, 12.6, 2.4], raw, { title: "before: 5 tokens" }),
          SQ([0.4, 2.8, 12.6, 4.4], low, { title: "after: 4 tokens" }),
          NT(6.5, 5.4, "The → the,  ! removed", { size: 20, tone: "teal" })] },
        S("The first row is the raw tokens. In the second row 'The' has become 'the' (outlined) and the '!' token is gone. Three spellings of the same word now share one vocabulary slot, so the model sees more examples of each.")],
      ["concept", "Drop stop words", "Very common words like 'the' and 'are' carry little meaning on their own. Classic pipelines throw them away.", {
        viz: [SQ([0.4, 0.8, 12.6, 2.6], [{ t: "the", tone: "slate", sub: "stop word" }, "cats", { t: "are", tone: "slate", sub: "stop word" }, "running"], { title: "after lowercasing: 4 tokens" }),
          SQ([0.4, 2.8, 12.6, 4.0], ["cats", "running"], { title: "after stop words: 2 tokens", tone: "teal" }),
          BR([1.5, 4.2, 11.5, 6.5], "share of all English words (about 18% in total)", [["the", 7], ["of", 3.6], ["and", 2.9], ["to", 2.6], ["a", 2.3]].map(([label, v]) => ({ label, v, tone: "slate" })), { unit: "%" })] },
        S("Top: the two grey words are on the stop-word list. Middle: only 'cats' and 'running' are left. Bottom: why it shrinks text so much. Just five words, led by 'the' at about 7%, make up roughly 18% of everything written in English.",
          "Careful: many stop-word lists include 'not'. Drop it and 'not good' becomes 'good', which wrecks sentiment analysis.")],
      ["concept", "Stemming vs lemmatization", "Both shrink a word to a base form. A stemmer chops endings by rule; a lemmatizer looks the word up in a dictionary.", {
        viz: [SQ([0.4, 0.8, 12.6, 2.2], [{ t: "cats → cat", tone: "teal" }, { t: "running → run", tone: "teal" }], { w: 220 }),
          { type: "table", box: [1.5, 2.6, 11.5, 6.4], cols: ["stemmer", "lemmatizer"], rows: [
            { label: "running", cells: ["run", "run"] }, { label: "cats", cells: ["cat", "cat"] },
            { label: "studies", cells: [{ t: "studi", tone: "warn" }, { t: "study", tone: "good" }], hi: true }, { label: "better", cells: [{ t: "better", tone: "warn" }, { t: "good", tone: "good" }] }] }] },
        S("Top: our two words cut down to 'cat' and 'run'. The table compares the two tools. They agree on easy words, but on 'studies' the stemmer leaves 'studi', which isn't a word, while the lemmatizer returns 'study'. Only the lemmatizer knows 'better' comes from 'good'.",
          "Stemming (e.g. the Porter stemmer) is fast and fine for search. Lemmatization is slower and needs to know if a word is a noun or a verb.")],
      ["concept", "Bag of words", "Count how often each vocabulary word appears and ignore order. Adding word pairs (bigrams) keeps a little order back.", {
        viz: [SQ([0, 0.8, 6.3, 2.4], ["good", "movie"], { title: "review 1" }),
          SQ([0, 2.8, 6.3, 4.4], ["movie", "not", "good"], { title: "review 2" }),
          { type: "heat", box: [6.9, 0.8, 13, 4.6], rows: ["R1", "R2"], cols: ["good", "movie", "not", "not good"], vals: [[1, 1, 0, 0], [1, 1, 1, 1]], fmt: 0, max: 1, tone: "teal", hi: [[1, 3]], title: "counts per review" },
          NT(6.5, 5.6, "each review becomes one row of counts: R1 = [1, 1, 0, 0], R2 = [1, 1, 1, 1]", { size: 15 })] },
        S("Left: two short reviews. Right: each becomes a row of counts, one column per vocabulary entry. The word columns alone make them look almost alike; the outlined bigram column 'not good' is what tells them apart.")],
      ["concept", "TF-IDF", "Weight each word by how often it appears in this review, times how rare it is across all reviews: idf = ln(N / df).", {
        viz: [SQ([0, 0.8, 6.3, 2.5], ["good", "movie"], { title: "review 1" }), SQ([0, 2.6, 6.3, 4.3], ["good", "fun", "movie"], { title: "review 2" }),
          SQ([0, 4.4, 6.3, 6.1], ["boring", "movie"], { title: "review 3" }),
          BR(NV.R, "idf = ln(3 / reviews with the word)", idf.map(([label, v, note, tone]) => ({ label, v, tone, note: v.toFixed(2) + "  (" + note + ")" })), { max: 1.2 })] },
        S("Three reviews on the left. On the right, each word's rarity weight: 'movie' is in all 3, so ln(3/3) = 0 and it tells you nothing. 'good' is in 2 (0.41). 'fun' and 'boring' are in just 1, so they get the most weight (1.10).",
          "TF-IDF plus logistic regression is still a strong, cheap baseline for text classification. Try it before reaching for a big model.")],
      ["concept", "Subwords with BPE", "A word vocabulary maps unseen words like 'unbelievable' to [UNK]. Byte-pair encoding starts from letters and keeps merging the most common pair.", {
        viz: [SQ([0.2, 0.8, 12.8, 2.3], "unbelievable".split(""), { title: "start: 12 letters" }),
          SQ([0.2, 2.5, 12.8, 4.0], [{ t: "un", tone: "orange" }, "b", "e", "l", "i", "e", "v", { t: "able", tone: "orange" }], { title: "after 4 merges: 8 pieces" }),
          SQ([0.2, 4.2, 12.8, 6.3], [{ t: "un", sub: "id 403" }, { t: "believ", sub: "id 31207" }, { t: "able", sub: "id 540" }], { title: "after 9 merges: 3 known pieces", tone: "orange" })] },
        S("Each row is the same word after more merges. Merges learned from lots of text glue 'u'+'n' and 'a'+'b'+'l'+'e' first because they are so common, then build 'believ'. The word ends as 3 pieces the model knows, each with its own ID, so nothing becomes [UNK].",
          "GPT-style models use BPE with 50k–200k tokens. In English one token is about ¾ of a word, which is why prices are quoted per token.")],
      ["tradeoff", "Vocabulary size vs length", "A small vocabulary makes texts long. A huge one makes the embedding table huge and still misses rare words.", {
        viz: [BR(NV.L, "vocabulary size", [["bytes", 256, "256"], ["BPE 32k", 32000, "32k"], ["BPE 200k", 200000, "200k"], ["words", 500000, "500k"]].map(([label, v, note]) => ({ label, v, note, tone: "violet" }))),
          BR(NV.R, "tokens for a 1,000-word page", [["bytes", 5600, "5,600"], ["BPE 32k", 1400, "1,400"], ["BPE 200k", 1250, "1,250"], ["words", 1000, "1,000 + [UNK]"]].map(([label, v, note]) => ({ label, v, note, tone: "teal" })), { hi: 1 })] },
        S("Left: how many entries each scheme needs. Right: how many tokens the same 1,000-word page turns into. Raw bytes need only 256 entries but give 5,600 tokens; whole words give 1,000 tokens but need 500k entries and still hit unknown words. BPE sits in the sweet spot.",
          "A 200k vocabulary with 4,096-number vectors is an 819M-parameter embedding table on its own.")],
      ["insight", "Match steps to the model", "Modern LLMs use only a subword tokenizer and keep case and punctuation. Classic cleaning still helps search and small models.", {
        viz: [{ type: "table", box: NV.F, cols: ["lowercase", "stop words", "stem", "tokenizer"], rows: [
          { label: "LLM", cells: [{ t: "no", tone: "slate" }, { t: "no", tone: "slate" }, { t: "no", tone: "slate" }, { t: "BPE", tone: "good" }], hi: true },
          { label: "Search (BM25)", cells: [{ t: "yes", tone: "teal" }, { t: "yes", tone: "teal" }, { t: "yes", tone: "teal" }, "words"] },
          { label: "TF-IDF model", cells: [{ t: "yes", tone: "teal" }, { t: "yes", tone: "teal" }, { t: "often", tone: "warn" }, "words"] }] }] },
        S("Each row is a kind of system, each column a step from this lesson. The outlined LLM row skips all the cleaning and only runs a BPE tokenizer: big models learn meaning from case and punctuation themselves, so stripping them throws information away.")],
    ]);
  }

  {
    const P = (x, y, label, tone, left) => ({ x, y, label, tone, left });
    const senses = [P(1.4, 7.6, "river", "teal"), P(2.6, 8.6, "shore", "teal"), P(1.2, 6.2, "water", "teal"), P(8.3, 2.4, "loan", "blue"), P(8.9, 3.6, "money", "blue"), P(7.3, 1.4, "cash", "blue")];
    const two = [SQ([0, 0.8, 6.3, 2.6], ["he", "sat", "by", "the", "river", { t: "bank", hi: true, tone: "orange" }], { title: "sentence 1" }),
      SQ([0, 3.0, 6.3, 4.8], ["the", { t: "bank", hi: true, tone: "orange" }, "gave", "a", "loan"], { title: "sentence 2" })];
    const map = (pts, extra = {}) => ({ type: "plot", box: NV.R, x: [0, 10], y: [0, 10], xlabel: "embedding dim 1", ylabel: "dim 2", pts: [...senses, ...pts], ...extra });
    BP.L("word-embeddings", "Giving every word a list of numbers so that similar words sit close together.", [
      ["problem", "One-hot vectors", "Give each word its own slot in a 50,000-long list. Then 'cat' is exactly as far from 'dog' as from 'car'.", {
        viz: [{ type: "heat", box: NV.L, rows: ["cat", "dog", "car"], cols: ["a", "car", "cat", "dog", "…", "zoo"], vals: [[0, 0, 1, 0, 0, 0], [0, 0, 0, 1, 0, 0], [0, 1, 0, 0, 0, 0]], fmt: 0, max: 1, tone: "slate", title: "one-hot: 50,000 slots, one 1" },
          { type: "heat", box: NV.R, rows: ["cat", "dog", "car"], cols: ["cat", "dog", "car"], vals: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], fmt: 0, max: 1, tone: "rose", hi: [[0, 1], [0, 2]], title: "dot product of each pair" }] },
        [["Vector length", "50,000", "bad"], ["cat · dog", "0", "bad"]],
        S("Left: each word is a row of zeros with a single 1 in its own column. Right: multiply any two different rows and you get 0. The outlined cells show cat·dog and cat·car are both 0, so the model can't see that cats and dogs are alike.")],
      ["concept", "Dense vectors", "Instead give each word a short list of real numbers. Words with similar meanings get similar lists, and cosine similarity measures how alike they are.", {
        viz: [{ type: "heat", box: NV.L, rows: ["cat", "dog", "car"], cols: ["d1", "d2", "d3"], vals: [[0.8, 0.1, 0.6], [0.7, 0.2, 0.6], [-0.5, 0.9, 0]], fmt: 1, max: 1, tone: "teal", title: "3 numbers per word" },
          { type: "heat", box: NV.R, rows: ["cat", "dog", "car"], cols: ["cat", "dog", "car"], vals: [[1, 0.99, -0.3], [0.99, 1, -0.18], [-0.3, -0.18, 1]], fmt: 2, max: 1, tone: "violet", hi: [[0, 1]], title: "cosine similarity" }] },
        S("Left: each word is now just three numbers (blue cells are negative). Right: cosine similarity of every pair. 'cat' and 'dog' point almost the same way (0.99, outlined) while 'car' points away from both (−0.30 and −0.18).",
          "Real embeddings use 100–4,096 numbers. Nobody picks the values by hand; training finds them.")],
      ["concept", "Similar words cluster", "Squash 300-number vectors down to 2 for a picture, and words with related meanings land in the same neighbourhood.", {
        viz: [{ type: "plot", box: [1.5, 0.8, 11.5, 6.4], x: [0, 10], y: [0, 10], xlabel: "dim 1 (after squashing 300 → 2)", ylabel: "dim 2",
          pts: [P(1.5, 8.2, "cat", "green"), P(2.8, 7.2, "dog", "green"), P(1.3, 6.4, "horse", "green"), P(7.6, 8.4, "apple", "orange"), P(8.6, 7.2, "banana", "orange"), P(7.2, 6.6, "mango", "orange"),
            P(4.6, 2.4, "car", "blue"), P(5.8, 1.4, "bus", "blue"), P(6.2, 3.0, "truck", "blue")] }] },
        S("Nine words from a trained model, squashed to two dimensions. Animals sit top left, fruit top right and vehicles at the bottom. Nothing told the model these groups exist; it found them from the text alone.")],
      ["concept", "Judge a word by its neighbours", "Words used in the same places mean similar things. Slide a window over text and pair each center word with the words around it.", {
        viz: [SQ([0.2, 0.8, 12.8, 3.6], [{ t: "the", tone: "blue", sub: "context" }, { t: "cat", tone: "blue", sub: "context" }, { t: "sat", tone: "orange", hi: true, sub: "center" }, { t: "on", tone: "blue", sub: "context" }, { t: "the", tone: "blue", sub: "context" }, { t: "mat", tone: "slate", sub: "outside" }],
            { arcs: [0, 1, 3, 4].map((b) => ({ a: 2, b, w: 0.5, tone: "blue" })) }),
          SQ([0.2, 4.0, 12.8, 5.6], ["(sat, the)", "(sat, cat)", "(sat, on)", "(sat, the)"], { title: "4 training pairs from this window", w: 150, tone: "teal" }),
          NT(6.5, 6.2, "then slide one word right and repeat, over billions of words", { size: 15 })] },
        S("The window is 2 words each side of the center word 'sat' (outlined). The arcs link it to its 4 context words; 'mat' is outside the window. Each link becomes one training pair, shown in the second row.")],
      ["concept", "word2vec: skip-gram", "A tiny network takes the center word and tries to predict its neighbours. The hidden layer it learns along the way is the word's vector.", {
        viz: [{ type: "net", box: NV.F, layers: [5, 3, 5], ins: ["the", "cat", "sat", "on", "mat"], outs: ["the 0.10", "cat 0.38", "sat 0.02", "on 0.41", "mat 0.09"],
          names: ["one-hot input", "300 hidden = the vector", "softmax over vocab"], hot: [[0, 2], [1, 0], [1, 1], [1, 2], [2, 1], [2, 3]], pulse: "fwd" }] },
        S("Input 'sat' (lit) fires through the hidden layer to a probability for every vocabulary word. The two neighbours 'cat' (0.38) and 'on' (0.41) are lit: training pushes their scores up. Afterwards we throw the output away and keep the hidden weights as the vectors.",
          "Skip-gram does better on rare words. Its twin, CBOW, predicts the center word from its neighbours and trains faster.")],
      ["concept", "GloVe: count, then compress", "GloVe first counts how often every pair of words appears together, then squeezes that huge table into short vectors.", {
        viz: [{ type: "heat", box: NV.L, rows: ["ice", "steam"], cols: ["solid", "gas", "water", "fashion"], vals: [[190, 7, 300, 2], [9, 160, 280, 2]], fmt: 0, tone: "teal", title: "times seen near each word" },
          BR(NV.R, "ratio ice ÷ steam", [["solid", 21, "21", "teal"], ["gas", 0.04, "0.04", "rose"], ["water", 1.1, "1.1", "slate"], ["fashion", 1, "1.0", "slate"]].map(([label, v, note, tone]) => ({ label, v, note, tone })))] },
        S("Left: a small corner of the count table. Right: dividing the two rows shows where meaning lives. 'solid' is 21 times more common near 'ice', 'gas' far more common near 'steam', while 'water' and 'fashion' sit near 1 and say nothing. GloVe learns vectors whose dot products match the log of these counts.")],
      ["insight", "Vector arithmetic", "Directions in the space mean something. king − man + woman lands nearest to queen.", {
        viz: [{ type: "plot", box: [1.5, 0.8, 11.5, 6.4], x: [-0.2, 1.2], y: [-0.1, 1.1], xt: [0, 0.5, 1], yt: [0, 0.5, 1], xlabel: "dim: male", ylabel: "dim: royal",
          pts: [P(0.8, 0.9, "king [0.8, 0.9]", "orange"), P(0.8, 0.1, "man [0.8, 0.1]", "blue"), P(0.1, 0.1, "woman [0.1, 0.1]", "blue", true), P(0.1, 0.9, "queen [0.1, 0.9]", "green", true)],
          arrows: [{ from: [0.74, 0.1], to: [0.16, 0.1], tone: "blue" }, { from: [0.74, 0.9], to: [0.16, 0.9], tone: "orange" }] },
          NT(6.5, 3.7, "same arrow:  − man + woman", { size: 17, tone: "violet" })] },
        S("Four words drawn with two made-up dimensions, 'male' and 'royal'. The blue arrow goes from man to woman; the orange arrow from king is the same move and lands on queen. In numbers: [0.8, 0.9] − [0.8, 0.1] + [0.1, 0.1] = [0.1, 0.9].",
          "The same trick shows bias: doctor − man + woman can land near 'nurse'. Embeddings copy the patterns in their training text.")],
      ["problem", "One vector per word", "A lookup table gives 'bank' a single vector, whether it's a river bank or a money bank.", {
        viz: [...two, NT(3.15, 5.6, "both look up the same row", { size: 16, tone: "rose" }), map([P(5, 5, "bank (one vector)", "rose")])] },
        S("Left: two sentences that use 'bank' in different senses. Right: a static table such as word2vec has one point for 'bank', stuck halfway between the river words and the money words. The model can't tell the two meanings apart.")],
      ["fix", "Contextual embeddings", "Models like BERT read the whole sentence, so each use of a word gets its own vector.", {
        viz: [...two, NT(3.15, 5.6, "an encoder reads each whole sentence", { size: 16, tone: "green" }),
          map([P(5, 5, "", "slate"), P(2.9, 6.4, "bank₁", "orange"), P(6.6, 3.2, "bank₂", "orange")], { arrows: [{ from: [5, 5], to: [3.15, 6.25], tone: "slate" }, { from: [5, 5], to: [6.4, 3.4], tone: "slate" }] })] },
        S("Same two sentences, but now an encoder reads every word around 'bank'. The one shared point (grey) splits in two (arrows): bank₁ moves next to 'river' and 'shore', bank₂ next to 'money' and 'loan'.",
          "Today's embedding APIs and every LLM work this way. Static word2vec vectors are still handy when you need something tiny and fast.")],
    ], "Intermediate");
  }

  {
    const ctx = [[0.2], [-0.5], [0.7], [0.1]];
    const enc = (box, o = {}) => SQ(box, ["I", "love", "tea"], { chain: true, pulse: true, tone: "teal", ...o });
    const dec = (box, o = {}) => SQ(box, ["Ich", "liebe", "Tee"], { chain: true, pulse: true, tone: "violet", ...o });
    const quality = (x) => 27 - 14 / (1 + Math.exp(-(x - 35) / 6));
    BP.L("seq2seq", "Reading one sequence and writing another, as in translation.", [
      ["context", "Sequence in, sequence out", "Translation, summaries and replies all turn one sequence into another, often of a different length.", {
        viz: [enc([0.2, 2.2, 5.3, 3.8], { title: "encoder reads" }), { type: "grid", box: [5.6, 1.6, 7.3, 4.6], vals: ctx, fmt: 1, shade: true, tone: "orange", title: "context" },
          dec([7.6, 2.2, 12.8, 3.8], { title: "decoder writes" }), NT(6.5, 5.6, "English in → a vector of numbers → German out", { size: 17 })] },
        S("English words enter the encoder on the left and German comes out of the decoder on the right. In between sits the context vector, here 4 numbers (real models use 512 or more). The moving dots show each side working one word at a time.")],
      ["concept", "The encoder", "The encoder reads one word at a time and updates a hidden state h. The last one, h3, becomes the context vector.", {
        viz: [enc([0.4, 0.8, 12.6, 2.6], { items: [{ t: "I", sub: "→ h1" }, { t: "love", sub: "→ h2" }, { t: "tea", sub: "→ h3" }] }),
          { type: "heat", box: [1.5, 3.0, 11.5, 6.4], rows: ["h1", "h2", "h3 = context"], cols: ["d1", "d2", "d3", "d4"], vals: [[0.1, -0.3, 0.2, 0], [0.4, -0.1, 0.5, 0.2], [0.2, -0.5, 0.7, 0.1]], fmt: 1, max: 1, tone: "orange", hi: [[2, 0], [2, 1], [2, 2], [2, 3]] }] },
        S("Top: the encoder steps through 'I', 'love', 'tea'. Bottom: the hidden state after each word, one row per step (blue cells are negative). The outlined last row, [0.2, −0.5, 0.7, 0.1], is handed to the decoder as the context.")],
      ["concept", "The decoder", "The decoder starts from the context and writes one word at a time, feeding each word back in to choose the next.", {
        viz: [{ type: "grid", box: [0.2, 1.6, 1.8, 4.8], vals: ctx, fmt: 1, shade: true, tone: "orange", title: "context" },
          SQ([2.2, 0.8, 12.8, 2.6], ["<start>", "Ich", "liebe", "Tee"], { title: "input at each step", tone: "slate" }),
          SQ([2.2, 3.4, 12.8, 5.2], ["Ich", "liebe", "Tee", "<end>"], { title: "output at each step", tone: "violet", chain: true, pulse: true }),
          NT(7.5, 6.0, "each output becomes the next input", { size: 16, tone: "violet" })] },
        S("Read each column top to bottom: given '<start>' the decoder writes 'Ich'; given 'Ich' it writes 'liebe'; and so on until it writes '<end>'. The context vector on the left feeds every step.",
          "This is the same one-token-at-a-time loop that chat models use today.")],
      ["problem", "The bottleneck", "A 50-word sentence must squeeze through the same fixed-size vector as a 10-word one. Long inputs lose detail and quality drops.", {
        viz: [SQ([0.2, 0.8, 9.4, 2.4], ["The", "treaty", "…", "46 words", "…", "in", "1992"], { chain: true, pulse: true, tone: "teal" }),
          { type: "grid", box: [9.8, 0.8, 12.8, 2.6], vals: [ctx.map((r) => r[0])], fmt: 1, shade: true, tone: "rose", title: "same 4 numbers" },
          { type: "plot", box: [0.6, 3.0, 12.4, 6.4], x: [0, 60], y: [0, 30], xt: [10, 20, 30, 40, 50, 60], yt: [0, 10, 20, 30], xlabel: "sentence length (words)", ylabel: "BLEU",
            fns: [{ f: quality, tone: "rose", label: "fixed context vector", lx: 22 }], pts: [{ x: 10, y: quality(10), label: "27", tone: "green" }, { x: 50, y: quality(50), label: "14", tone: "rose" }] }] },
        [["10-word input", "BLEU 27", "good"], ["50-word input", "BLEU 14", "bad"]],
        S("Top: a 50-word sentence still ends in the same 4-number context. Bottom: translation quality (BLEU) against sentence length. It holds near 27 for short sentences and falls to about 14 at 50 words, because early words fade before the decoder starts.")],
      ["fix", "Add attention", "At every output step the decoder looks back at all input words and decides which matter now. 'the black cat' → 'le chat noir' swaps the word order.", {
        viz: [{ type: "heat", box: NV.L, rows: ["le", "chat", "noir"], cols: ["the", "black", "cat"], vals: [[0.85, 0.05, 0.1], [0.05, 0.1, 0.85], [0.05, 0.88, 0.07]], fmt: 2, max: 1, tone: "violet", hi: [[0, 0], [1, 2], [2, 1]], title: "attention while writing each word" },
          { type: "plot", box: NV.R, x: [0, 60], y: [0, 30], xt: [10, 30, 50], yt: [0, 10, 20, 30], xlabel: "sentence length (words)",
            fns: [{ f: quality, tone: "rose", dash: true, label: "no attention", lx: 40 }, { f: (x) => 28 - 0.03 * x, tone: "green", label: "attention", lx: 20 }] }] },
        S("Left: each row is one French word being written, each column an English word it can look at. Writing 'chat' puts 0.85 on 'cat'; writing 'noir' puts 0.88 on 'black', so the reordering is handled. Right: with attention, quality no longer falls off for long sentences.",
          "Attention was added to seq2seq in 2014–15. The Transformer (2017) kept attention and removed the RNN.")],
      ["concept", "Teacher forcing", "During training, feed the decoder the correct previous word, not its own guess, so one early mistake doesn't spoil the rest.", {
        viz: [SQ([0.2, 0.8, 12.8, 3.0], ["<start>", "Ich", { t: "mag", tone: "rose", sub: "wrong guess" }, { t: "Kaffee", tone: "rose", sub: "follows the mistake" }], { title: "free running: own guesses fed back", chain: true }),
          SQ([0.2, 3.6, 12.8, 5.8], ["<start>", "Ich", { t: "liebe", tone: "green", sub: "true word fed in" }, { t: "Tee", tone: "green" }], { title: "teacher forcing: true words fed back", chain: true, pulse: true })] },
        S("Top: the model guesses 'mag' at step 2, feeds that back in, and the error snowballs into 'Kaffee'. Bottom: during training the true word 'liebe' is fed in instead, so step 3 still learns from a correct start.",
          "The catch, called exposure bias: at test time there is no teacher, so the model never practised recovering from its own mistakes.")],
      ["concept", "Beam search", "Greedy decoding grabs the single best next word. Beam search keeps the top k partial sentences and picks the best whole one.", {
        viz: [{ type: "table", box: NV.F, title: "beam k = 2: keep the 2 best after every word", cols: ["first word", "next word", "total"], rows: [
          { label: "Tee …", cells: ["0.45  (greedy)", "× 0.30", { t: "0.135", tone: "bad" }] },
          { label: "Ich liebe", cells: ["0.40", "× 0.80", { t: "0.32", tone: "good" }], hi: true },
          { label: "Ich mag", cells: ["0.40", "× 0.15", "0.06"] },
          { label: "Mir …", cells: [{ t: "0.10", tone: "slate" }, { t: "dropped", tone: "slate" }, { t: "—", tone: "slate" }] }] }] },
        S("Each row is a candidate start. Greedy takes 'Tee' because 0.45 is the best first word, and ends with 0.45 × 0.30 = 0.135. Beam search also kept 'Ich' (0.40) and finds 'Ich liebe' at 0.40 × 0.80 = 0.32, the best whole sentence.",
          "Beams of 4–10 are common in translation. Chat models usually sample instead, because beams make text bland.")],
      ["insight", "Transformers took over", "The encoder–decoder shape stayed. Transformers swapped the RNNs for attention, so the encoder reads all words at once.", {
        viz: [SQ([0.2, 0.8, 12.8, 3.4], ["I", "love", "tea"], { title: "encoder: every word sees every word, in parallel", tone: "teal",
            arcs: [{ a: 0, b: 1, w: 0.5 }, { a: 1, b: 2, w: 0.8 }, { a: 0, b: 2, w: 0.3 }] }),
          SQ([0.2, 3.9, 12.8, 5.5], ["<start>", "Ich", "liebe", "Tee"], { title: "decoder: still writes one word at a time", tone: "violet", chain: true, pulse: true }),
          NT(6.5, 6.2, "still encoder–decoder: the 2017 Transformer, T5, BART, Whisper", { size: 15 })] },
        S("Top: no chain any more. Self-attention links every pair of input words at once (arcs), which keeps GPUs busy. Bottom: the decoder still writes word by word, now attending to the encoder's output.")],
    ], "Intermediate");
  }

  {
    const tk = ["The", "cat", "sat", "on", "mat"];
    const mask = (box, vals, title, tone) => ({ type: "heat", box, rows: tk, cols: tk, vals, title, tone, fmt: 0, max: 1 });
    BP.L("bert-gpt", "The three Transformer families and what each one is good at.", [
      ["context", "One design, three shapes", "All three use the same Transformer blocks. They differ in which half they keep and what they're trained to predict.", {
        viz: [{ type: "table", box: NV.F, cols: ["reads", "trained to", "example"], rows: [
          { label: "Encoder-only", cells: [{ t: "both sides", tone: "teal" }, "fill blanks", "BERT"] },
          { label: "Encoder–decoder", cells: [{ t: "input, then out", tone: "orange" }, "fill spans", "T5, BART"] },
          { label: "Decoder-only", cells: [{ t: "left only", tone: "violet" }, "next token", "GPT, Llama"] }] }] },
        S("One row per family. BERT keeps only the encoder and sees the whole sentence; GPT keeps only the decoder and sees just the words before; T5 keeps both halves. The rest of this lesson shows what each column means.")],
      ["concept", "BERT: fill in the blank", "BERT hides about 15% of the words and learns to guess them, using words on both sides of each gap.", {
        viz: [SQ([0.2, 0.8, 12.8, 3.4], ["The", { t: "[MASK]", tone: "orange", hi: true }, "sat", "on", "the", "mat"], { arcs: [0, 2, 3, 5].map((b) => ({ a: 1, b, w: 0.5, tone: "teal" })) }),
          BR([2, 3.8, 11, 6.4], "BERT's guess for [MASK]", [["cat", 0.71], ["dog", 0.18], ["man", 0.04], ["kid", 0.03]].map(([label, v]) => ({ label, v, tone: "teal" })), { hi: 0, max: 1, fmt: 2 })] },
        S("The gap reads from both sides (arcs go left to 'The' and right to 'sat', 'on' and 'mat'). Below, BERT's probabilities for the hidden word: 'cat' wins with 0.71. Seeing 'sat on the mat' after the gap is what makes 'cat' likely.",
          "BERT base has 110M parameters, tiny next to today's LLMs, so it runs fast even on a CPU.")],
      ["concept", "GPT: predict the next word", "GPT only sees the words to the left and guesses what comes next. Repeat that and it writes text.", {
        viz: [SQ([0.2, 0.8, 12.8, 3.4], ["The", "cat", "sat", "on", "the", { t: "?", tone: "orange", hi: true }], { arcs: [0, 1, 2, 3, 4].map((b) => ({ a: 5, b, w: 0.4, tone: "violet" })) }),
          BR([2, 3.8, 11, 6.4], "GPT's guess for the next token", [["mat", 0.41], ["floor", 0.22], ["sofa", 0.12], ["bed", 0.08]].map(([label, v]) => ({ label, v, tone: "violet" })), { hi: 0, max: 1, fmt: 2 })] },
        S("Now the blank is at the end and every arc points left: there is nothing to the right yet. GPT picks 'mat' (0.41), appends it, and goes again. Since any text works as training data this way, GPT can learn from huge amounts of raw web text.")],
      ["concept", "Who can see whom", "The difference is one mask inside attention. BERT's is all ones. GPT's hides every future token, so it can't peek at the answer.", {
        viz: [mask(NV.L, tk.map(() => [1, 1, 1, 1, 1]), "BERT: bidirectional (25 links)", "teal"),
          mask(NV.R, tk.map((_, r) => tk.map((_, c) => (c <= r ? 1 : 0))), "GPT: causal (15 links)", "violet")] },
        S("Each row is a token asking, each column a token it may look at. Left: every cell is 1, so 'cat' can use 'mat'. Right: the upper triangle is 0, so 'cat' sees only 'The' and itself. That lower triangle is what lets GPT train on every position at once without cheating.")],
      ["concept", "T5: text in, text out", "T5 frames every task as rewriting text: an encoder reads the input, a decoder writes the answer. The task name is part of the input.", {
        viz: [{ type: "table", box: NV.F, cols: ["input text", "output text"], rows: [
          { label: "translate", cells: ["translate en→de: tea", { t: "Tee", tone: "orange" }] },
          { label: "summarize", cells: ["summarize: <article>", { t: "a 3-line summary", tone: "orange" }] },
          { label: "sentiment", cells: ["sst2: so boring", { t: "negative", tone: "orange" }] },
          { label: "grammar", cells: ["cola: cat the sat", { t: "unacceptable", tone: "orange" }] }] }] },
        S("Four different jobs, one model. The prefix at the start of the input ('translate en→de:', 'summarize:') tells it which job to do, and even labels like 'negative' come back as written words.")],
      ["tradeoff", "What each is good at", "Encoders understand, decoders generate, and encoder–decoders transform one text into another.", {
        viz: [{ type: "table", box: NV.F, cols: ["BERT", "T5", "GPT"], rows: [
          { label: "classify", cells: [{ t: "best", tone: "good" }, { t: "ok", tone: "warn" }, { t: "ok", tone: "warn" }] },
          { label: "search vectors", cells: [{ t: "best", tone: "good" }, { t: "ok", tone: "warn" }, { t: "ok", tone: "warn" }] },
          { label: "translate", cells: [{ t: "poor", tone: "bad" }, { t: "best", tone: "good" }, { t: "good", tone: "good" }] },
          { label: "chat, code", cells: [{ t: "poor", tone: "bad" }, { t: "ok", tone: "warn" }, { t: "best", tone: "good" }] }] }] },
        S("Rows are jobs, columns are families. BERT-style encoders win on labels and search vectors, T5 on input-to-output rewriting, and GPT-style decoders on open-ended writing. The biggest models today are all in the GPT column.",
          "Interview line: 'BERT is bidirectional, so it is great at understanding but awkward at generating left to right.'")],
      ["concept", "Fine-tuning a head", "Put a small new layer on top of BERT's [CLS] vector and train on a few thousand labelled examples.", {
        viz: [SQ([0.2, 0.8, 12.8, 2.6], [{ t: "[CLS]", tone: "orange", hi: true, sub: "768 numbers" }, "loved", "every", "minute", "[SEP]"]),
          { type: "net", box: [0.4, 3.0, 7.4, 6.4], layers: [6, 2], names: ["[CLS] vector", "new head"], outs: ["pos 0.94", "neg 0.06"], hot: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [1, 0]], pulse: "fwd" },
          BR([8, 3.0, 13, 6.4], "test accuracy", [{ label: "TF-IDF", v: 86, tone: "slate" }, { label: "BERT + head", v: 93, tone: "orange" }], { unit: "%", max: 100, hi: 1 })] },
        [["Labelled reviews", "5,000"], ["Training", "20 min, 1 GPU", "good"], ["Per call", "5 ms", "good"]],
        S("Top: BERT reads the review and its special [CLS] token sums up the whole sentence in 768 numbers. Bottom left: a tiny new layer turns that into positive 0.94 / negative 0.06. Right: after training on 5,000 reviews it scores 93%, against 86% for TF-IDF.")],
      ["concept", "Prompting", "With a big GPT-style model, skip training. Describe the task and show a few examples in the prompt.", {
        viz: [SQ([0.2, 0.8, 12.8, 2.6], ["Label the sentiment.", "great film → pos", "dull plot → neg", "loved it →"], { title: "the whole prompt (few-shot)", w: 250, tone: "violet" }),
          BR([2.5, 3.0, 10.5, 6.4], "next token after 'loved it →'", [{ label: "pos", v: 0.92, tone: "violet" }, { label: "neg", v: 0.06, tone: "slate" }, { label: "other", v: 0.02, tone: "slate" }], { hi: 0, max: 1, fmt: 2 })] },
        [["Setup", "minutes", "good"], ["Per call", "~500 ms", "warn"]],
        S("Top: an instruction, two worked examples and the new review, all in one prompt; no weights change. Bottom: the model's next token is 'pos' with 0.92, because it copies the pattern of the examples.",
          "Start with prompting to test an idea quickly. Fine-tune once you know the task, need lower cost, or want steadier output.")],
    ], "Intermediate");
  }

  {
    const toks = ["Ana", "flew", "to", "New", "Delhi", "on", "Monday"];
    BP.L("nlp-tasks", "The everyday language tasks, and how each is done today.", [
      ["context", "A handful of tasks", "Most language work fits a few task types. Knowing the type tells you what the output looks like.", {
        viz: [{ type: "table", box: NV.F, cols: ["input", "output"], rows: [
          { label: "classify", cells: ["a review", { t: "one label", tone: "teal" }] },
          { label: "NER", cells: ["a sentence", { t: "a tag per word", tone: "orange" }] },
          { label: "QA", cells: ["question + passage", { t: "a span or answer", tone: "violet" }] },
          { label: "summarize", cells: ["1,200 words", { t: "3 sentences", tone: "blue" }] },
          { label: "translate", cells: ["English", { t: "German", tone: "green" }] }] }] },
        S("One row per task. The input is always text; what comes out (one label, one tag per word, a span, or brand-new text) defines the task and how you measure it.")],
      ["concept", "Classification", "Give the whole text one label. Sentiment analysis is the classic case: positive, negative or neutral.", {
        viz: [SQ([0.2, 0.8, 12.8, 2.4], ["late", "and", "the", "food", "was", "cold"], { title: "review" }),
          BR([2, 2.8, 11, 6.4], "sentiment", [{ label: "negative", v: 0.94, tone: "rose" }, { label: "neutral", v: 0.04, tone: "slate" }, { label: "positive", v: 0.02, tone: "green" }], { hi: 0, max: 1, fmt: 2 })] },
        S("The whole review goes in and one probability per label comes out; 'negative' wins with 0.94. Spam filters, support-ticket routing and topic tagging all work the same way.")],
      ["concept", "Named entity recognition", "Tag each word that names a person, place, date or similar. The output is one label per token.", {
        viz: [SQ([0.2, 1.2, 12.8, 3.2], toks.map((t, k) => ({ t, sub: ["B-PER", "O", "O", "B-LOC", "I-LOC", "O", "B-DATE"][k], tone: [ "orange", "slate", "slate", "teal", "teal", "slate", "violet"][k] }))),
          NT(6.5, 4.4, "B = begins a name   ·   I = inside a name   ·   O = not a name", { size: 16 }),
          NT(6.5, 5.3, "'New Delhi' is two tokens, one place: B-LOC then I-LOC", { size: 16, tone: "teal" })] },
        S("Every token gets a tag underneath. 'Ana' is a person, 'New Delhi' a place spread over two tokens, 'Monday' a date, and the grey words are 'O', not part of any name.",
          "NER is how apps pull names, amounts and dates out of emails, invoices and medical notes.")],
      ["concept", "Question answering", "Extractive QA points to the answer inside a passage: the model scores every token as a possible start and end.", {
        viz: [NT(6.5, 1.0, "Q: When did Ana fly to New Delhi?", { size: 17, tone: "violet" }),
          SQ([0.2, 1.4, 12.8, 2.8], toks.map((t, k) => (k >= 5 ? { t, tone: "violet", hi: true } : t))),
          BR(NV.L.map((v, i) => (i === 1 ? 3.1 : v)), "start score", toks.map((label, k) => ({ label, v: [0.02, 0.02, 0.01, 0.06, 0.02, 0.7, 0.17][k], tone: "violet" })), { hi: 5, max: 1, fmt: 2 }),
          BR(NV.R.map((v, i) => (i === 1 ? 3.1 : v)), "end score", toks.map((label, k) => ({ label, v: [0.01, 0.01, 0.01, 0.02, 0.07, 0.02, 0.86][k], tone: "violet" })), { hi: 6, max: 1, fmt: 2 })] },
        S("The passage is split into tokens. Left: how likely each token is to start the answer; 'on' wins with 0.70. Right: how likely each is to end it; 'Monday' wins with 0.86. The answer is the outlined span 'on Monday', copied straight from the text.",
          "Extractive answers can't be invented, which makes them safer. Generative QA writes the answer instead; RAG systems are generative QA with a retrieval step in front.")],
      ["concept", "Summarization", "Extractive summaries copy the key sentences. Abstractive summaries rewrite the ideas in new, shorter words.", {
        viz: [BR(NV.L, "length in words", [{ label: "article", v: 1200, note: "1,200", tone: "slate" }, { label: "extractive", v: 70, note: "70", tone: "teal" }, { label: "abstractive", v: 45, note: "45", tone: "violet" }]),
          { type: "table", box: NV.R, cols: ["extractive", "abstractive"], rows: [
            { label: "copies text", cells: [{ t: "yes", tone: "good" }, "no"] }, { label: "reads well", cells: [{ t: "choppy", tone: "warn" }, { t: "yes", tone: "good" }] },
            { label: "adds facts", cells: [{ t: "never", tone: "good" }, { t: "sometimes", tone: "bad" }] }] }] },
        S("Left: a 1,200-word article shrinks to 3 sentences either way, about 70 words when copied and 45 when rewritten. Right: the catch. Rewritten summaries read better, but the model can slip in details the article never said.")],
      ["concept", "Translation", "Turn text in one language into another. Word order and length can change, so the output is generated, not tagged word by word.", {
        viz: [SQ([0, 0.8, 6.3, 2.4], ["I", "miss", "you"], { title: "English", tone: "teal" }), SQ([0, 2.8, 6.3, 4.4], ["Tu", "me", "manques"], { title: "French", tone: "violet" }),
          NT(3.15, 5.4, "the subject and object swap places", { size: 15 }),
          { type: "heat", box: NV.R, rows: ["Tu", "me", "manques"], cols: ["I", "miss", "you"], vals: [[0.04, 0.06, 0.9], [0.86, 0.08, 0.06], [0.05, 0.9, 0.05]], fmt: 2, max: 1, tone: "violet", hi: [[0, 2], [1, 0], [2, 1]], title: "which English word each French word used" }] },
        S("Left: 'I miss you' becomes 'Tu me manques', literally 'you are missing to me'. Right: the decoder's attention. 'Tu' draws on 'you' (0.90) and 'me' on 'I' (0.86), so the order is reversed, not copied.")],
      ["insight", "Today: every task is a prompt", "With an LLM, you describe the task in the prompt and ask for a fixed output format, such as JSON.", {
        viz: [SQ([0.2, 0.8, 12.8, 2.6], ["Classify the review.", "Reply as JSON.", "late and the food was cold"], { title: "prompt", w: 300, tone: "violet" }),
          SQ([0.2, 3.0, 12.8, 4.8], [{ t: "{\"sentiment\": \"neg\"}", tone: "green" }], { title: "LLM reply", w: 300 }),
          NT(6.5, 5.8, "same model: change the instruction, get NER, QA or a summary", { size: 16 })] },
        S("Top: the task, the format and the text all go into one prompt. Middle: the answer comes back as JSON that code can read directly. No task-specific model, and no training.")],
      ["tradeoff", "When small models win", "At a million calls a day, a small fine-tuned model is far faster and cheaper than an LLM for one fixed task.", {
        viz: [BR(NV.L, "time per call", [{ label: "fine-tuned BERT", v: 5, note: "5 ms", tone: "green" }, { label: "LLM API", v: 500, note: "500 ms", tone: "amber" }]),
          BR(NV.R, "cost for 1M tickets a day", [{ label: "fine-tuned BERT", v: 50, note: "$50", tone: "green" }, { label: "LLM API", v: 1500, note: "$1,500", tone: "amber" }])] },
        S("Same million support tickets, two ways. Left: the small model answers in 5 ms against 500 ms. Right: it costs about $50 a day against $1,500, roughly 30 times less.",
          "A common pattern: let an LLM label a few thousand examples, then fine-tune a small model on those labels.")],
    ]);
  }

  {
    const loss = (x) => 1.85 + 1.6 / Math.sqrt(x + 0.08);
    const scale = (x) => 1.7 + 2.2 * Math.pow(10, -0.15 * (x - 20));
    const score = (x) => 0.3 + 0.6 * (1 - Math.exp(-x / 300));
    const real = (x) => 0.3 + 0.5 * (1 - Math.exp(-x / 250)) - 0.0000006 * Math.max(0, x - 500) ** 2;
    BP.L("llm-training", "How a chat model is made: pretraining, fine-tuning and learning from preferences.", [
      ["context", "Three stages", "First learn language from the web, then learn to follow instructions, then learn which answers people prefer.", {
        viz: [SQ([0.2, 0.8, 12.8, 2.8], [{ t: "web text", sub: "15T tokens" }, { t: "pretrain", sub: "next token", tone: "orange" }, { t: "SFT", sub: "~100k demos", tone: "teal" }, { t: "preferences", sub: "A vs B", tone: "violet" }, { t: "assistant", tone: "green" }], { chain: true, pulse: true, w: 150 }),
          BR([1.5, 3.2, 11.5, 6.4], "share of training compute (rough)", [{ label: "pretrain", v: 98, tone: "orange" }, { label: "SFT", v: 1, tone: "teal" }, { label: "preferences", v: 1, tone: "violet" }], { unit: "%", max: 100 })] },
        S("Top: each stage starts from the weights the previous one produced. Bottom: almost all the compute, around 98%, goes into pretraining. The later stages are small, but they turn a text predictor into an assistant.")],
      ["concept", "What goes in", "Pretraining data is a mix: mostly filtered web pages, plus code, books, papers and maths. The mix shapes what the model is good at.", {
        viz: [BR(NV.F, "an example pretraining mix (share of tokens)", [["web", 67], ["code", 12], ["books", 8], ["papers", 5], ["Wikipedia", 4], ["maths", 4]].map(([label, v], k) => ({ label, v, tone: ["blue", "teal", "orange", "violet", "slate", "green"][k] })), { unit: "%" })] },
        S("Each bar is a share of the 15T training tokens. Web text dominates at 67%, but labs up-weight code (12%) and maths because they teach step-by-step reasoning. Filtering out spam and duplicates matters as much as size.")],
      ["concept", "Pretraining", "Predict the next token across trillions of tokens. The loss falls fast at first, then slowly for a very long time.", {
        viz: [{ type: "plot", box: NV.F, x: [0, 15], y: [0, 8], xt: [0, 5, 10, 15], yt: [0, 2, 4, 6, 8], xlabel: "tokens seen (trillions)", ylabel: "loss",
          fns: [{ f: loss, tone: "orange", area: true }], pts: [{ x: 15, y: loss(15), label: "2.3 after 15T", tone: "orange", left: true }] }] },
        [["Model", "8B params"], ["Compute 6·N·D", "≈ 7 × 10²³ ops", "warn"], ["Cost", "$ millions", "warn"]],
        S("The curve is the next-token loss as training goes on. It drops steeply in the first trillion tokens and is still creeping down at 15T, ending near 2.3. That run costs about 6 × 8B × 15T ≈ 7 × 10²³ operations.",
          "Rule of thumb: each token costs about six operations per parameter (two forward, four backward).")],
      ["concept", "Scaling laws", "Loss falls in a smooth, predictable curve as compute grows. Labs fit this curve on small runs before paying for the big one.", {
        viz: [{ type: "plot", box: NV.F, x: [20, 25], y: [1.5, 4], xt: [20, 21, 22, 23, 24, 25], yt: [2, 3, 4], xlabel: "compute: 10^x operations", ylabel: "loss",
          fns: [{ f: scale, tone: "violet", label: "bigger model + more data" , lx: 21.2 }],
          pts: [{ x: 21, y: scale(21), tone: "slate" }, { x: 22, y: scale(22), tone: "slate" }, { x: 23.86, y: scale(23.86), label: "8B, 15T: 2.3", tone: "orange" }] }] },
        [["Chinchilla optimum", "~20 tokens / param"], ["Our 8B model", "1,875 tokens / param", "warn"]],
        S("Each tenfold step in compute buys a predictable drop in loss. The grey dots are cheap trial runs; the orange dot is our 8B model at 7 × 10²³ operations, landing near 2.3 as the curve predicted.",
          "Many models now train far past 20 tokens per parameter. It costs more up front but gives a smaller model that is cheaper to run.")],
      ["problem", "Base models only continue", "A pretrained model copies the style of web pages. Ask it a question and it may just write more questions.", {
        viz: [SQ([0.2, 0.8, 12.8, 2.4], [{ t: "Capital of France?", tone: "blue" }, { t: "Capital of Spain?", tone: "rose" }, { t: "Capital of Italy?", tone: "rose" }], { title: "prompt, then what the base model writes", w: 230 }),
          BR([1.5, 2.8, 11.5, 6.4], "next token after 'Capital of France?'", [{ label: "Capital", v: 0.46, tone: "rose" }, { label: "Paris", v: 0.21, tone: "green" }, { label: "What", v: 0.09, tone: "slate" }, { label: "The", v: 0.06, tone: "slate" }], { hi: 0, max: 1, fmt: 2 })] },
        S("Top: the base model continues the prompt with more quiz questions. Bottom: it does know the answer, 'Paris' gets 0.21, but on the web a list of questions is usually followed by another question (0.46).")],
      ["concept", "Supervised fine-tuning", "Train on prompts paired with ideal answers written by people. The model learns the format of a helpful reply.", {
        viz: [{ type: "table", box: [0.6, 0.8, 12.4, 4.0], cols: ["ideal answer"], rows: [
          { label: "Capital of France?", cells: [{ t: "Paris.", tone: "teal" }] }, { label: "tea → German", cells: [{ t: "Tee", tone: "teal" }] },
          { label: "Fix: pritn('hi')", cells: [{ t: "print('hi')", tone: "teal" }] }] },
          SQ([0.2, 4.3, 12.8, 6.3], [...["Capital", "of", "France", "?"].map((t) => ({ t, tone: "slate", sub: "no loss" })), { t: "Paris", tone: "orange", sub: "loss" }, { t: ".", tone: "orange", sub: "loss" }], { title: "loss counts only on the answer tokens" })] },
        S("Top: three of the roughly 100k hand-written demonstrations. Bottom: it is the same next-token training as before, but only the answer tokens (orange) count towards the loss, so the model learns to answer rather than to ask.",
          "This is also called instruction tuning. Quality beats quantity: a few thousand excellent examples can do a lot.")],
      ["concept", "Learn a reward model", "Show people two answers and ask which is better. A reward model learns to give the chosen one a higher score.", {
        viz: [SQ([0, 0.8, 6.3, 2.4], ["The", "capital", "is", "Paris."], { title: "answer A (people chose)", tone: "green" }),
          SQ([0, 2.8, 6.3, 4.4], ["Maybe", "Lyon?"], { title: "answer B", tone: "rose" }),
          NT(3.15, 5.4, "loss = −ln σ(0.8 − 0.3) = 0.47", { size: 16, tone: "violet" }),
          BR(NV.R, "reward model score", [{ label: "A", v: 0.8, tone: "green" }, { label: "B", v: 0.3, tone: "rose" }], { max: 1, fmt: 1 })] },
        S("Left: two answers to 'Capital of France?'; raters picked A. Right: the reward model scores A 0.8 and B 0.3. Its loss, −ln σ(0.8 − 0.3) = 0.47, shrinks as the gap between chosen and rejected grows.",
          "Comparing two answers is much easier and more consistent for people than writing a perfect answer themselves.")],
      ["concept", "RLHF with PPO", "The model writes answers, the reward model scores them, and PPO nudges the weights towards higher scores. Push too far and it games the score.", {
        viz: [{ type: "plot", box: NV.F, x: [0, 1000], y: [0, 1], xt: [0, 200, 400, 600, 800, 1000], yt: [0, 0.5, 1], xlabel: "PPO steps", ylabel: "score",
          fns: [{ f: score, tone: "violet", label: "reward model score", lx: 820 }, { f: real, tone: "green", label: "real quality (people)", lx: 820 }],
          vlines: [{ x: 600, label: "KL leash: stop near here", tone: "rose" }] }] },
        S("Both lines rise at first: the model really is getting better. After about 600 steps the reward-model score keeps climbing while real quality, judged by people, starts to fall: the model has found quirks that fool the scorer. A KL penalty keeps it close to the SFT model to stop this.",
          "Safety tuning uses the same tools: red-team prompts and good refusals, while making sure harmless questions like 'how to kill a process' still get answered.")],
      ["concept", "DPO: skip the reward model", "Direct Preference Optimization trains straight on the A-vs-B pairs: raise the chance of the chosen answer, lower the rejected one.", {
        viz: [BR(NV.L, "probability of each answer", [{ label: "chosen, before", v: 0.3, tone: "slate" }, { label: "chosen, after", v: 0.55, tone: "green" }, { label: "rejected, before", v: 0.35, tone: "slate" }, { label: "rejected, after", v: 0.1, tone: "rose" }], { max: 0.6, fmt: 2 }),
          { type: "table", box: NV.R, cols: ["PPO", "DPO"], rows: [
            { label: "models in memory", cells: [{ t: "4", tone: "warn" }, { t: "2", tone: "good" }] }, { label: "reward model", cells: ["trained", { t: "none", tone: "good" }] },
            { label: "RL loop", cells: ["yes", { t: "no", tone: "good" }] }] }] },
        S("Left: after DPO the chosen answer's probability rises from 0.30 to 0.55 and the rejected one's falls from 0.35 to 0.10. Right: PPO juggles 4 models (policy, reference, reward, value); DPO needs only the policy and a frozen reference, with one simple loss.")],
    ], "Advanced");
  }

  {
    const surprise = [["the", 0.5], ["cat", 0.25], ["sat", 0.5], ["down", 0.25]];
    const g = (t) => ({ t, tone: "green" }), r = (t) => ({ t, tone: "rose" }), s = (t) => ({ t, tone: "slate" });
    BP.L("nlp-eval", "How to measure a language model, and where each measure fools you.", [
      ["context", "Many right answers", "'The film was great' and 'I loved this movie' are both correct, yet share no words. Grading text is much harder than grading a number.", {
        viz: [SQ([0, 0.8, 6.3, 2.4], ["The", "film", "was", "great"], { title: "reference", tone: "teal" }), SQ(NV.R.map((v, i) => (i === 3 ? 2.4 : v)), ["I", "loved", "this", "movie"], { title: "model output", tone: "violet" }),
          { type: "table", box: [0.6, 2.8, 12.4, 6.4], cols: ["what it checks", "cost"], rows: [
            { label: "perplexity", cells: ["fit to real text", { t: "free", tone: "good" }] }, { label: "word overlap", cells: ["shared n-grams", { t: "free", tone: "good" }] },
            { label: "people", cells: ["real quality", { t: "$1–5 / vote", tone: "bad" }] }, { label: "LLM judge", cells: ["a rubric grade", { t: "~$0.01 / vote", tone: "warn" }] },
            { label: "benchmarks", cells: ["fixed test sets", { t: "free", tone: "good" }] }] }] },
        S("Top: a reference and a model output that mean the same thing with zero shared words. Bottom: the five main ways to score text, which this lesson walks through one by one.")],
      ["concept", "Perplexity", "How surprised the model is by real text. Average the surprise −ln p over the tokens, then take e to that power. Lower is better.", {
        viz: [SQ([0.4, 0.8, 12.6, 2.6], surprise.map(([t, p]) => ({ t, sub: "p = " + p.toFixed(2) }))),
          BR([0.4, 2.9, 12.6, 6.4], "surprise = −ln p", surprise.map(([label, p]) => ({ label, v: -Math.log(p), tone: p < 0.5 ? "amber" : "teal" })), { fmt: 2, max: 1.6, ref: { v: 1.04, label: "average 1.04 → e^1.04 ≈ 2.8", tone: "violet" } })] },
        [["Perplexity", "2.8", "good"]],
        S("Top: the probability the model gave each word before seeing it. Bottom: its surprise, 0.69 for the likely words and 1.39 for the less likely ones. The average is 1.04, and e^1.04 ≈ 2.8: on average the model was torn between about three words.",
          "Only compare perplexity between models with the same tokenizer and test text. It also says nothing about whether answers are helpful.")],
      ["concept", "BLEU: n-gram precision", "BLEU counts how many of the output's words, pairs, triples and 4-word runs also appear in a human reference. It suits translation.", {
        viz: [SQ([0.2, 0.8, 12.8, 2.2], ["the", "cat", "is", "on", "the", "mat"], { title: "reference", tone: "teal" }),
          SQ([0.2, 2.4, 12.8, 3.8], [g("the"), g("cat"), r("sat"), g("on"), g("the"), g("mat")], { title: "candidate: 5 of 6 words match" }),
          BR([1.5, 4.0, 11.5, 6.4], "share of n-grams that match", [["1-gram", 0.83, "5/6"], ["2-gram", 0.6, "3/5"], ["3-gram", 0.25, "1/4"], ["4-gram", 0, "0/3"]].map(([label, v, f]) => ({ label, v, note: v.toFixed(2) + "  (" + f + ")", tone: "teal" })), { max: 1 })] },
        S("Green words also appear in the reference; 'sat' doesn't. Single words match 5 of 6, but every longer run that crosses 'sat' fails, so pairs score 3/5, triples 1/4 and 4-word runs 0/3. BLEU takes the geometric mean, so √(0.83 × 0.60) ≈ 0.71 for BLEU-2.",
          "Without smoothing, one n-gram level at zero makes sentence-level BLEU zero. That's why BLEU is reported over a whole test set.")],
      ["concept", "ROUGE: n-gram recall", "ROUGE asks the opposite question: how much of the reference did the output cover? It suits summaries.", {
        viz: [SQ([0.2, 0.8, 12.8, 2.2], [s("police"), g("arrested"), g("two"), g("men"), s("on"), s("friday")], { title: "reference summary (6 words)" }),
          SQ([0.2, 2.4, 12.8, 3.8], [g("two"), g("men"), s("were"), g("arrested")], { title: "model summary (4 words): 3 shared" }),
          BR([1.5, 4.0, 11.5, 6.4], "ROUGE-1", [{ label: "recall 3/6", v: 0.5, tone: "violet" }, { label: "precision 3/4", v: 0.75, tone: "slate" }, { label: "F1", v: 0.6, tone: "teal" }], { max: 1, fmt: 2, hi: 0 })] },
        S("Green words are shared. The model covers 3 of the 6 reference words, so ROUGE-1 recall is 0.50; 3 of its own 4 words are in the reference, so precision is 0.75; F1 combines them to 0.60. 'Police' and 'friday' were missed.")],
      ["problem", "Overlap misses meaning", "Same meaning with different words scores low. Opposite meaning with the same words scores high.", {
        viz: [SQ([0, 0.8, 8.4, 2.2], ["the", "film", "was", "great"], { title: "reference", tone: "teal" }),
          SQ([0, 2.6, 8.4, 4.0], [g("the"), s("movie"), g("was"), s("superb")], { title: "A: same meaning, 2 of 4 match" }),
          SQ([0, 4.4, 8.4, 5.8], [g("the"), g("film"), g("was"), r("not"), g("great")], { title: "B: opposite meaning, 4 of 5 match" }),
          BR([8.8, 0.8, 13, 6.4], "1-gram match", [{ label: "A", v: 0.5, tone: "rose", note: "0.50" }, { label: "B", v: 0.8, tone: "rose", note: "0.80" }], { max: 1 })] },
        S("Answer A says the same thing as the reference but only 'the' and 'was' match, scoring 0.50. Answer B says the opposite, yet 4 of its 5 words match and it scores 0.80. Both mistakes happen because the score counts words, not meaning.",
          "BLEU is still handy for tracking one system over time. Don't use it to compare different kinds of systems.")],
      ["concept", "Human evaluation", "Show people two answers side by side and ask which is better. Thousands of votes add up to an Elo rating, like chess.", {
        viz: [{ type: "table", box: NV.L, cols: ["Elo"], rows: [{ label: "model A", cells: [{ t: "1,250", tone: "good" }], hi: true }, { label: "model B", cells: ["1,180"] }, { label: "model C", cells: ["1,100"] }] },
          BR(NV.R, "how often the first model wins", [{ label: "A vs B", v: 60 }, { label: "B vs C", v: 61 }, { label: "A vs C", v: 70 }].map((x) => ({ ...x, tone: "blue" })), { unit: "%", max: 100, ref: { v: 50, label: "coin flip", tone: "slate" } })] },
        [["Cost", "$1–5 per vote", "warn"], ["Speed", "days", "bad"]],
        S("Left: ratings built from votes. Right: what the gaps mean. A 70-point gap (A over B) means A wins about 60% of the time; the 150-point gap between A and C means about 70%. It's the gold standard, but slow and expensive.",
          "Public arenas such as LMArena rank chat models from millions of anonymous side-by-side votes.")],
      ["concept", "LLM as judge", "Ask a strong model to grade answers against a rubric. It's fast and cheap, but it has biases you must measure.", {
        viz: [{ type: "heat", box: NV.L, rows: ["human: A", "human: B"], cols: ["judge: A", "judge: B"], vals: [[420, 80], [120, 380]], fmt: 0, tone: "teal", hi: [[0, 0], [1, 1]], title: "1,000 pairs: agree on 800" },
          BR(NV.R, "judge picks answer A when it is shown…", [{ label: "first", v: 62, tone: "rose" }, { label: "second", v: 48, tone: "slate" }], { unit: "%", max: 100 })] },
        [["Cost", "~$0.01 per vote", "good"], ["Agrees with people", "80%", "warn"]],
        S("Left: the judge's verdicts against people's on 1,000 pairs. The outlined diagonal is agreement, 420 + 380 = 800, so 80%. Right: the same pairs with the order swapped. Answer A wins 62% when shown first but 48% when shown second: a position bias.",
          "Always grade both orders and average. Judges also tend to prefer longer answers and answers in their own style.")],
      ["concept", "Benchmarks", "Fixed test sets give one comparable number per skill: general knowledge, maths, code, hard science.", {
        viz: [{ type: "table", box: NV.F, cols: ["tests", "questions", "score"], rows: [
          { label: "MMLU", cells: ["57 subjects", "14,042", { t: "86%", tone: "good" }] }, { label: "GSM8K", cells: ["school maths", "1,319", { t: "92%", tone: "good" }] },
          { label: "HumanEval", cells: ["Python code", "164", { t: "88%", tone: "good" }] }, { label: "GPQA", cells: ["PhD science", "448", { t: "51%", tone: "warn" }], hi: true }] }] },
        S("One row per benchmark with one model's scores. The first three are close to full marks, so they no longer separate top models well; the outlined GPQA row is still hard at 51%.",
          "Old benchmarks saturate. Newer, harder ones include MMLU-Pro, GPQA and SWE-bench.")],
      ["problem", "Contamination", "If test questions leak into the training data, the model has seen the answers. Scores go up without real skill.", {
        viz: [SQ([0.2, 0.8, 12.8, 2.4], ["A", "farmer", "has", "17", "sheep", "and", "buys", "5", "more", "…"].map((t) => ({ t, tone: "rose" })), { title: "a test question found word for word in the web crawl" }),
          BR([0.6, 2.8, 12.4, 6.4], "same model: public test vs a fresh look-alike", [{ label: "MMLU public", v: 86, tone: "rose" }, { label: "MMLU fresh", v: 74, tone: "teal" }, { label: "GSM8K public", v: 92, tone: "rose" }, { label: "GSM8K fresh", v: 81, tone: "teal" }], { unit: "%", max: 100 })] },
        S("Top: a benchmark question that also sits on a web page, so it was trained on. Bottom: the same model scores 86% on public MMLU but 74% on freshly written questions of the same kind, and 92% vs 81% on maths. The gap is memory, not skill.",
          "Defences: search the training data for long n-gram matches with the test set, keep private held-out sets, and favour benchmarks with fresh questions.")],
    ], "Intermediate");
  }

  // ================================================================ MLOPS
  {
    const base = {
      nodes: { src: n(0, 3.2, "stream", "Events", "orders, clicks"), fp: n(3.2, 3.2, "pipeline", "Feature pipeline"), off: n(6.4, 1.2, "db", "Offline store", "full history"), on: n(6.4, 5.2, "cache", "Online store", "latest values"), tr: n(9.6, 1.2, "gpu", "Training"), sv: n(9.6, 5.2, "server", "Serving") },
      edges: [e("src", "fp"), e("fp", "off"), e("fp", "on"), e("off", "tr"), e("on", "sv")],
      flows: [f(["src", "fp", "off", "tr"], "event", 0.7), f(["src", "fp", "on", "sv"], "event", 0.7)],
    };
    const pit = {
      nodes: { lb: n(0, 3.2, "doc", "Label", "fraud on Mar 3"), f1: v(3.5, 1.2, "orders_7d", "Mar 1: 3"), f2: v(3.5, 5.2, "orders_7d", "Mar 10: 9", { state: "hot", tag: { text: "from the future", tone: "bad" } }), j: n(7, 3.2, "class", "Join", "", { icon: "filter" }), r: n(10.5, 3.2, "data", "Training row") },
      edges: [e("lb", "j"), e("f1", "j", "off"), e("f2", "j"), e("j", "r")], flows: [f(["f2", "j", "r"], "fail", 0.7), f(["lb", "j"], "event", 0.7)],
    };
    BP.L("feature-stores", "One place to define features, so training and serving use the same numbers.", [
      ["problem", "Two versions of a feature", "Training computes 'orders in last 7 days' in SQL; the live app computes it again in Java. The numbers quietly disagree.", {
        nodes: { src: n(0, 3.2, "stream", "Events"), nb: n(3.2, 1.2, "class", "SQL in notebook", "", { tag: { text: "orders_7d = 5", tone: "plain" } }), jv: n(3.2, 5.2, "class", "Java in app", "", { tag: { text: "orders_7d = 4", tone: "bad" } }), tr: n(6.4, 1.2, "gpu", "Training"), sv: n(6.4, 5.2, "server", "Serving") },
        edges: [e("src", "nb"), e("src", "jv"), e("nb", "tr"), e("jv", "sv")], flows: [f(["src", "nb", "tr"], "event", 0.6), f(["src", "jv", "sv"], "event", 0.6)] },
        S("The same events feed two separate pieces of code. One counts 5 orders and the other counts 4 (maybe a time-zone difference), so the model is served numbers it never saw in training.")],
      ["concept", "Define once, store twice", "A feature store keeps one definition and writes the results to two places: an offline store for training and an online store for serving.",
        W(base, { panel: p("One definition", "code", "orders_7d =", "  count(orders, 7 days)", "  per user_id", "~ used by train and serve") }),
        S("Events go through a single feature pipeline, then split. The top path fills the history used for training; the bottom path keeps the latest values for live requests.",
          "Popular choices: Feast (open source), Tecton, Databricks and SageMaker Feature Store.")],
      ["concept", "Offline store", "Keeps every past value with a timestamp, often months or years of it, in a warehouse. Training jobs read it in bulk.",
        W(base, { nodes: { off: { sub: "warehouse, Parquet" }, on: { state: "idle" }, sv: { state: "idle" } }, flows: [f(["src", "fp", "off", "tr"], "event", 1)],
          panel: p("History", "database", "user  date    orders_7d", "u42   Mar 1   3", "u42   Mar 8   5", "u42   Mar 15  2") }),
        S("Only the top path is active now. The offline store holds one row per user per point in time, so you can rebuild what any feature looked like on any past date.",
          "Never overwrite old values in the offline store. Without the history you can't build honest training sets.")],
      ["concept", "Online store", "Keeps only the latest value per key in a fast store like Redis. Serving looks up a user's features in milliseconds.",
        W(base, { nodes: { on: { sub: "Redis / DynamoDB" }, off: { state: "idle" }, tr: { state: "idle" } }, flows: [f(["src", "fp", "on"], "event", 0.8), f(["sv", "on"], "req", 1.5, { back: true })] }),
        [["Lookup", "< 10 ms", "good"], ["Rows", "1 per user", "good"]],
        S("Now the bottom path is busy. When a request arrives, the server sends a user id to the online store (orange dots) and gets back that user's current feature values.")],
      ["problem", "Leaking the future", "A careless join attaches today's feature value to last week's label. The model trains on information it could never have had.", pit,
        [["Offline AUC", "0.95", "warn"], ["Live AUC", "0.70", "bad"]],
        S("The label is from March 3, but the join grabs the feature value from March 10, after the fraud happened (red dots). The model looks brilliant in testing and then fails in production.")],
      ["fix", "Point-in-time joins", "For each label, take the latest feature value from at or before the label's time, never after.",
        W(pit, { nodes: { f1: { tag: { text: "latest ≤ Mar 3", tone: "good" } }, f2: { state: "idle", tag: null } }, edges: [e("lb", "j"), e("f1", "j"), e("f2", "j", "off"), e("j", "r")],
          flows: [f(["f1", "j", "r"], "event", 0.7), f(["lb", "j"], "event", 0.7)] }),
        [["Offline AUC", "0.81", "good"], ["Live AUC", "0.80", "good"]],
        S("The join now picks the March 1 value, the newest one that existed on March 3. Offline and live scores now match, because training sees only what serving would have seen.",
          "Feature stores do this 'as-of' join for you. It is one of the main reasons to use one.")],
      ["problem", "Training/serving skew", "Even with one store, the values at serving time can differ from training: stale updates, different defaults, or a code change.",
        W(base, { nodes: { sv: { state: "warn", tag: { text: "skew: 4 vs 5", tone: "bad" } }, on: { state: "warn" } },
          panel: p("Common causes", "alert", "! online value is stale", "! missing → 0 vs null", "! hand-written serving code", "~ log served features and", "~ compare with offline") }),
        S("The serving path is in warning: what it reads differs from what training read. The fix in the panel is to log every feature value you actually served and compare it with the offline store regularly.")],
      ["insight", "When you need one", "Feature stores shine when many models share features or need fresh values. One model with a nightly batch job may not need one yet.",
        W(base, { nodes: { tr: { count: 3, label: "Models" } }, panel: p("Worth it when", "check", "~ many models share features", "~ live, fresh features", "~ leakage has bitten you", "# else: shared SQL is fine") }),
        S("Training now stands for several models all drawing on the same stores, which is where shared definitions pay off. For a single simple model, a well-tested SQL view may be enough.")],
    ], "Intermediate");
  }

  {
    const base = {
      nodes: { d: n(0, 1.2, "data", "New data", "daily snapshot"), va: n(3.2, 1.2, "class", "Validate", "", { icon: "check" }), tr: n(6.4, 1.2, "gpu", "Train"), ev: n(9.6, 1.2, "monitor", "Evaluate"), rg: n(9.6, 4.6, "registry", "Model registry"), sv: n(12.8, 4.6, "server", "Serving"), or: n(3.2, 4.6, "scheduler", "Orchestrator", "Airflow") },
      edges: [e("d", "va"), e("va", "tr"), e("tr", "ev"), e("ev", "rg"), e("rg", "sv"), e("or", "va", "async")],
      flows: [f(["d", "va", "tr", "ev", "rg", "sv"], "event", 0.7)],
    };
    BP.L("training-pipelines", "Turning a one-off notebook into an automatic, repeatable training run.", [
      ["problem", "The notebook problem", "A model trained by hand in a notebook can't be rebuilt. Nobody knows exactly which data, code or settings made it.", {
        nodes: { u: n(0, 3.2, "user", "Ana's laptop", "notebook"), m: n(3.5, 3.2, "file", "model_final2.pkl", "", { state: "warn", tag: { text: "which data, code?", tone: "bad" } }), sv: n(7, 3.2, "server", "Serving") },
        edges: [e("u", "m"), e("m", "sv")], flows: [f(["u", "m", "sv"], "slow", 0.5)] },
        S("A model file goes straight from one laptop to production (slow yellow dots). If it misbehaves, nobody can rebuild it or say what changed since the last one.")],
      ["concept", "A pipeline of steps", "Break the work into steps that run the same way every time: validate, train, evaluate, register, deploy.", base,
        S("Fresh data moves left to right through each step, and an orchestrator below starts the run. Every step is code in version control, not clicks in a notebook.",
          "Rule of thumb: if you have trained a model by hand twice, automate it.")],
      ["concept", "Validate the data first", "Check the schema, missing values and ranges before training. Bad data should stop the run, not produce a bad model.",
        W(base, { nodes: { va: { state: "warn", tag: { text: "price: 40% null", tone: "bad" } }, tr: { state: "idle" }, ev: { state: "idle" }, rg: { state: "idle" }, sv: { state: "idle" } }, flows: [f(["d", "va"], "fail", 0.8)],
          panel: p("Checks", "check", "columns and types match", "nulls < 1%", "price between 1 and 100k", "! fail → stop and alert") }),
        [["Run", "stopped", "warn"]],
        S("Today's data failed a check: 40% of prices are empty (red dots), probably an upstream bug. The run stops at the first step, so the model in production stays safe.",
          "Tools: Great Expectations, Pandera, TensorFlow Data Validation.")],
      ["concept", "Train and log", "Training runs with settings from a config file, and every run logs its parameters, metrics and output files.",
        W(base, { nodes: { tr: { util: 0.9 } }, flows: [f(["d", "va", "tr"], "event", 1)],
          panel: p("Logged per run", "list", "lr = 0.05, depth = 8", "loss curve, AUC", "data snapshot id", "~ MLflow, Weights & Biases") }),
        S("Clean data reaches the training step, which is busy (the bar under it). Everything about the run is recorded, so two runs can be compared side by side later.")],
      ["concept", "Evaluation gate", "The new model must beat the one in production on held-out data, and must not get worse for any important group.",
        W(base, { nodes: { ev: { tag: { text: "0.912 > 0.905", tone: "good" } } }, panel: p("Gate", "target", "~ AUC 0.912 vs 0.905", "~ every slice within 1%", "~ latency < 20 ms", "! any fail → don't ship") }),
        S("The evaluate step compares the new model with the current one. Only if every check passes does the run continue to the registry; otherwise the old model stays live.",
          "Check slices like country, device or new users. An overall gain can hide a big drop for a small group.")],
      ["concept", "Model registry", "The registry stores every model version with its lineage: which data, which code, which metrics, and which stage it's in.",
        W(base, { nodes: { rg: { tag: { text: "v13 · staging", tone: "plain" } } }, panel: p("v13", "package", "data: snap 2026-11-30", "code: commit a1b2c3", "AUC: 0.912", "stage: staging → prod") }),
        S("The approved model lands in the registry as version 13. Serving asks the registry for 'the production model', so promoting or rolling back is just changing a label.")],
      ["concept", "Reproducible runs", "Pin everything that affects the result. Rerun the same version and you get the same model.",
        W(base, { panel: p("Pin these", "lock", "data snapshot", "code commit", "random seed", "library versions (Docker)", "~ rerun → same model") }),
        [["Debug time", "hours, not weeks", "good"]],
        S("The whole pipeline is the same, but each input is now pinned. When a model behaves oddly, you can rebuild it exactly and find what changed.")],
      ["concept", "Orchestration", "An orchestrator runs the steps in order on a schedule, retries failures, and skips steps whose inputs haven't changed.",
        W(base, { nodes: { or: { sub: "Airflow · daily 02:00" } }, edges: [...base.edges.slice(0, 5), e("or", "va"), e("or", "tr", "async")],
          flows: [f(["or", "va", "tr", "ev", "rg", "sv"], "event", 0.8)], panel: p("Orchestrators", "workflow", "Airflow: DAG of tasks", "Kubeflow: on Kubernetes", "also Dagster, Prefect", "~ retries, caching, alerts") }),
        S("The orchestrator now starts the run at 2 a.m. and hands work to each step in turn. If training crashes, it retries; if data hasn't changed, it can skip ahead.")],
    ], "Intermediate");
  }

  {
    const online = {
      nodes: { u: n(0, 3.2, "user", "User"), api: n(3.2, 3.2, "server", "API"), ms: n(6.4, 3.2, "model", "Model server"), fs: n(3.2, 5.6, "cache", "Feature store") },
      edges: [e("u", "api"), e("api", "ms"), e("api", "fs")], flows: [f(["u", "api", "ms"], "req", 1.2, { back: true }), f(["api", "fs"], "req", 1, { back: true })],
    };
    BP.L("model-serving", "Getting predictions to users: batch, online, streaming and on device.", [
      ["concept", "Batch inference", "Score everyone on a schedule and save the results. The app just reads the saved score.", {
        nodes: { s: n(0, 3.2, "scheduler", "Nightly job", "02:00"), m: n(3.2, 3.2, "model", "Model"), t: n(6.4, 3.2, "db", "Scores table", "10M users"), a: n(9.6, 3.2, "app", "App", "reads score") },
        edges: [e("s", "m"), e("m", "t"), e("t", "a")], flows: [f(["s", "m", "t"], "write", 1.5), f(["t", "a"], "req", 0.6)] },
        [["Freshness", "up to 24 h", "warn"], ["Cost", "low", "good"]],
        S("Once a night the job runs the model over all 10 million users and writes the scores to a table (purple dots). During the day the app only does a fast table lookup.",
          "Good for 'recommended for you' emails or churn scores, where yesterday's answer is fine.")],
      ["concept", "Online inference", "Score each request as it arrives, using fresh features. The user waits for the answer.", online,
        [["Latency", "~50 ms", "good"]],
        S("A user request goes to the API, which fetches features and calls the model server, and the answer comes back (dots go both ways). Results reflect what the user did a second ago.")],
      ["concept", "Streaming inference", "Score events as they flow through a stream, with no user waiting. Fraud checks on each payment work this way.", {
        nodes: { s: n(0, 3.2, "stream", "Payments", "Kafka"), w: n(3.2, 3.2, "worker", "Stream job"), m: n(6.4, 3.2, "model", "Model"), a: n(9.6, 3.2, "monitor", "Fraud alerts") },
        edges: [e("s", "w"), e("w", "m"), e("m", "a")], flows: [f(["s", "w", "m", "a"], "event", 2)] },
        [["Delay", "< 1 s", "good"]],
        S("Payment events pour off a stream, a stream job scores each one, and suspicious ones become alerts. Nobody waits on a page, but results arrive within a second.")],
      ["problem", "The latency budget", "A 100 ms p99 budget has to cover the network, feature lookups and the model. A slow model eats it all.",
        W(online, { nodes: { ms: { state: "warn", util: 0.85 } }, panel: p("p99 budget: 100 ms", "timer", "network     10 ms", "features    20 ms", "model       60 ms", "~ spare       10 ms") }),
        [["p99", "90 ms", "warn"]],
        S("The model server is the busiest part, taking 60 of the 100 ms. Shrinking it (a smaller model, quantization, caching) is usually where the time is won.")],
      ["fix", "Dynamic batching", "Wait a few milliseconds to group requests, then run them through the GPU together. Throughput jumps; each request waits a little.",
        W(online, { nodes: { u: { label: "Users", count: 3 }, ms: { kind: "gpu", tag: { text: "batch of 32", tone: "good" }, util: 0.7 } }, flows: [f(["u", "api", "ms"], "req", 3, { back: true }), f(["api", "fs"], "req", 2, { back: true })] }),
        [["Throughput", "~10×", "good"], ["Extra wait", "≤ 5 ms", "warn"]],
        S("Many users now send requests at once. The server collects up to 32 of them, or whatever arrives within 5 ms, and runs them in one GPU pass, which costs about the same as running one.")],
      ["concept", "Model servers", "Ready-made servers handle loading versions, batching, GPU sharing and metrics, so you don't write them yourself.",
        W(online, { panel: p("Model servers", "server", "Triton, TorchServe", "TF Serving, BentoML", "vLLM for LLMs", "~ batching, versions, metrics") }),
        S("The model server in the middle is usually one of these off-the-shelf tools. Your code calls it over HTTP or gRPC like any other service.",
          "LLMs use special servers like vLLM that batch token by token, because answers finish at different lengths.")],
      ["concept", "Shadow and canary", "Shadow: the new model sees a copy of real traffic, but its answers are thrown away. Canary: it serves a small slice of real users.", {
        nodes: { r: n(0, 3.2, "lb", "Router"), v1: n(3.5, 1.2, "server", "Model v1", "95% of users"), v2: n(3.5, 5.2, "server", "Model v2", "5% canary", { tag: { text: "watch errors", tone: "warn" } }), v3: n(7, 3.2, "server", "Model v3", "shadow copy", { state: "idle" }) },
        edges: [e("r", "v1"), e("r", "v2"), e("r", "v3", "async")], flows: [f(["r", "v1"], "req", 1.5, { back: true }), f(["r", "v2"], "req", 0.4, { back: true }), f(["r", "v3"], "event", 0.6)] },
        S("Most traffic goes to v1. v2 is a canary on 5% of users and will grow to 25%, then 100%, if its metrics hold. v3 only receives copies (dashed line), so its mistakes can't hurt anyone.",
          "Shadow first to catch crashes and slowness, then canary to measure real user impact.")],
      ["tradeoff", "On the edge", "Run the model on the phone itself: instant, private, works offline. But it must be small and updates arrive slowly.", {
        nodes: { ph: n(0, 3.2, "phone", "Phone"), m: n(3.2, 3.2, "model", "On-device model", "4-bit, 40 MB"), c: n(7.6, 3.2, "server", "Cloud model", "updates only", { state: "idle" }) },
        edges: [e("ph", "m"), e("m", "c", "off")], flows: [f(["ph", "m"], "req", 2, { back: true })] },
        [["Latency", "~10 ms", "good"], ["Network", "not needed", "good"], ["Model size", "small", "warn"]],
        S("The phone talks only to the model stored on it; the cloud is idle and only sends new versions now and then. Keyboard suggestions and photo search on phones often work this way.",
          "Quantization (storing weights as 8 or 4 bits) and distillation are how big models are shrunk to fit.")],
    ], "Intermediate");
  }

  {
    const base = {
      nodes: { in: n(0, 3.2, "stream", "Live inputs"), m: n(3.2, 3.2, "model", "Fraud model"), pr: n(6.4, 3.2, "data", "Predictions"), lb: n(9.6, 3.2, "doc", "Labels", "arrive later"), mo: n(6.4, 5.6, "monitor", "Monitoring") },
      edges: [e("in", "m"), e("m", "pr"), e("pr", "lb"), e("pr", "mo", "async"), e("lb", "mo", "async")],
      flows: [f(["in", "m", "pr", "lb"], "event", 0.8), f(["pr", "mo"], "event", 0.6)],
    };
    BP.L("ml-monitoring", "Spotting when a live model quietly gets worse, and what to do about it.", [
      ["problem", "Models fail silently", "A broken server throws errors. A stale model keeps returning answers with no errors at all; they're just wrong.",
        W(base, { nodes: { m: { state: "warn", tag: { text: "no errors", tone: "plain" } } } }),
        [["HTTP errors", "0", "good"], ["Accuracy", "91% → 74%", "bad"]],
        S("Everything looks healthy: inputs flow, predictions come out, there are no errors. Yet accuracy has fallen sharply, and normal service monitoring would never notice.")],
      ["concept", "Data drift", "The inputs stop looking like the training data. Compare live feature distributions with the training ones.",
        W(base, { nodes: { in: { state: "warn", tag: { text: "basket ₹450 → ₹900", tone: "warn" } } }, flows: [f(["in", "m", "pr", "lb"], "event", 0.8), f(["in", "mo"], "event", 0.6)],
          edges: [...base.edges, e("in", "mo", "async")], panel: p("PSI (drift score)", "chart", "< 0.1     stable", "0.1–0.2   keep an eye", "! > 0.2   drifted", "today: 0.31") }),
        [["PSI", "0.31", "bad"]],
        S("Live inputs now also feed the monitor. During a festival sale the average basket doubled, far from anything in training, and the drift score (PSI) crosses the 0.2 line.",
          "PSI and the KS test are the usual drift scores. Track them per feature, and start with the most important features.")],
      ["concept", "Prediction drift", "Watch what the model outputs. If the share of 'fraud' calls jumps from 1% to 6%, something changed, even before labels arrive.",
        W(base, { nodes: { pr: { state: "warn", tag: { text: "fraud 1% → 6%", tone: "warn" } } } }),
        S("The predictions box is flagged: the model suddenly calls six times more payments fraud. It could be a real attack or a broken input, but either way it needs a look today.",
          "Prediction drift is the cheapest signal to watch: it needs no labels and works for any model.")],
      ["concept", "Concept drift", "The inputs look normal, but the right answer has changed. The rules the model learned no longer hold.",
        W(base, { nodes: { m: { state: "warn", tag: { text: "old rules", tone: "bad" } } }, panel: p("Example", "refresh", "before: big grocery order", "  = unusual → risky", "2020: everyone bulk-buys", "! same input, new answer") }),
        S("Nothing about the inputs looks odd, so the model is the one flagged. Behaviour changed (as in 2020, when bulk grocery buying suddenly became normal), so the old patterns now give wrong answers.")],
      ["problem", "Delayed labels", "You often learn the true answer weeks later. A chargeback can take 30 to 60 days to show a payment was fraud.",
        W(base, { nodes: { lb: { state: "warn", tag: { text: "+45 days", tone: "warn" } } }, flows: [f(["in", "m", "pr"], "event", 0.8), f(["pr", "lb"], "slow", 0.3), f(["pr", "mo"], "event", 0.6)],
          panel: p("Meanwhile, watch", "eye", "~ input drift", "~ prediction drift", "~ quick proxies: disputes,", "~   support tickets") }),
        S("The yellow dots crawl to the labels box because real outcomes arrive about 45 days late. Until then, drift scores and fast proxy signals are your early warning.")],
      ["concept", "Alerts that matter", "Alert on drift and on live metrics, per important slice, with thresholds that page someone only when action is needed.",
        W(base, { nodes: { mo: { state: "hot", tag: { text: "PSI 0.31 > 0.2", tone: "bad" } } }, panel: p("Alert rules", "alert", "PSI > 0.2 on a top feature", "fraud rate × 3 in 1 hour", "AUC drop > 2 points", "# else: dashboard only") }),
        S("The monitor is now alarming because a rule fired. Only a few rules wake people up; everything else goes to a dashboard, so alerts aren't ignored.",
          "Too many alerts is as bad as none. If an alert never leads to action, delete it.")],
      ["fix", "Retraining triggers", "Retrain on a schedule, when drift crosses a line, or when live accuracy drops. Each new model still passes the evaluation gate.",
        W(base, { nodes: { rt: n(9.6, 5.6, "pipeline", "Retrain") }, edges: [...base.edges, e("mo", "rt"), e("rt", "m", "async")], flows: [f(["in", "m", "pr", "lb"], "event", 0.8), f(["mo", "rt"], "event", 0.6), f(["rt", "m"], "write", 0.5)],
          panel: p("Triggers", "refresh", "schedule: every week", "drift: PSI > 0.2", "accuracy: AUC −2 points", "~ new model must pass gate") }),
        [["Accuracy", "74% → 89%", "good"]],
        S("The monitor now starts a retraining pipeline, and the new model is pushed back into service (purple dots). Accuracy recovers because the model has learned from recent data.")],
    ], "Intermediate");
  }

  {
    const base = {
      nodes: { us: n(0, 3.2, "users", "Users", "100k / day"), sp: n(3.2, 3.2, "lb", "Splitter", "hash(user_id)"), a: n(6.4, 1.2, "server", "A: current", "50%"), b: n(6.4, 5.2, "server", "B: new ranker", "50%"), an: n(9.6, 3.2, "monitor", "Analysis") },
      edges: [e("us", "sp"), e("sp", "a"), e("sp", "b"), e("a", "an"), e("b", "an")],
      flows: [f(["us", "sp", "a", "an"], "req", 0.8), f(["us", "sp", "b", "an"], "req", 0.8)],
    };
    BP.L("ab-testing", "Proving a new model helps real users, not just a test set.", [
      ["context", "Offline wins aren't enough", "A new ranker scores higher on last month's data. Only live users can show whether it actually sells more.",
        W(base, { panel: p("Offline vs online", "split", "offline: AUC 0.80 → 0.82", "online: more sales?", "! not the same question") }),
        S("Users are split between the current model (A) and the new one (B), and an analysis step compares the results. This is a controlled experiment, the only fair way to measure cause and effect.")],
      ["concept", "Start with a hypothesis", "Write down, before starting, what should change, by how much, and which single metric decides it.",
        W(base, { nodes: { a: { tag: { text: "add-to-cart 10.0%", tone: "plain" } }, b: { tag: { text: "goal: 10.5%", tone: "good" } }, an: { sub: "1 main metric", tag: { text: "written first", tone: "good" } } },
          panel: p("Hypothesis", "target", "B raises add-to-cart rate", "from 10.0% to 10.5%", "decide on 1 main metric", "! before seeing any data") }),
        S("The plan is now pinned to the picture: A's add-to-cart rate is 10.0%, B's goal is 10.5%, and the analysis is fixed on that one main metric before any data arrives.",
          "Choosing the metric after seeing the results is called p-hacking. With enough metrics, something always looks like a win by luck.")],
      ["concept", "The randomization unit", "Split by user, not by request, so each person always sees the same version. Hashing the user id does this.",
        W(base, { nodes: { sp: { tag: { text: "user keeps a side", tone: "good" } } }, panel: p("Assignment", "hash", "bucket = hash(id) % 100", "0–49 → A", "50–99 → B", "! per request: flip-flops") }),
        S("The splitter hashes each user id into one of 100 buckets, so Ana lands in B every single visit. Splitting per request would show her a different ranking each time and blur the result.",
          "When users affect each other, as in marketplaces or social apps, split by city or by time window instead.")],
      ["concept", "Metrics and guardrails", "One main metric decides the winner. Guardrail metrics make sure you didn't break something else along the way.",
        W(base, { nodes: { an: { tag: { text: "1 main + guardrails", tone: "plain" } } }, panel: p("What to track", "list", "main: add-to-cart rate", "guard: p99 latency", "guard: revenue per user", "guard: complaints") }),
        S("The analysis now tracks one main metric plus several guardrails. A ranker that lifts add-to-cart but makes pages 300 ms slower or cuts revenue should not ship.")],
      ["concept", "How many users?", "Small lifts need large samples. To detect 10.0% → 10.5%, you need about 58,000 users in each group.",
        W(base, { panel: p("Rule of thumb", "chart", "n ≈ 16 · p(1−p) / δ²", "= 16 · 0.09 / 0.005²", "≈ 57,600 per group", "# 5% false win, 80% power") }),
        [["Baseline", "10.0%"], ["Lift to detect", "+0.5 points"], ["Users per group", "~58,000", "warn"]],
        S("The formula in the panel uses the baseline rate p and the change δ you care about. With 100k users a day split two ways, this test needs a bit over a day of traffic; a smaller lift would need far more.")],
      ["concept", "Is it significant?", "The p-value says how likely a gap this big would be if B were really no better. Below 0.05 usually counts as a win.",
        W(base, { nodes: { a: { tag: { text: "10.0%", tone: "plain" } }, b: { tag: { text: "10.6%", tone: "good" } }, an: { tag: { text: "p = 0.01", tone: "good" } } },
          panel: p("Don't peek", "alert", "! stopping the first time", "!   p < 0.05 inflates", "!   false wins", "~ fix the length up front") }),
        S("B shows 10.6% against A's 10.0%, and the analysis gives p = 0.01, so luck alone is unlikely. The panel warns about checking every hour and stopping at the first good-looking moment.")],
      ["problem", "Novelty effect", "Users click new things just because they're new. The early lift can fade as the novelty wears off.",
        W(base, { nodes: { b: { state: "warn", tag: { text: "wk1 +8% → wk3 +1%", tone: "warn" } } } }),
        [["Week 1", "+8%", "warn"], ["Week 3", "+1%", "good"]],
        S("B's lift shrinks from 8% to 1% over three weeks: people were curious, not converted. Run tests for at least one or two full weeks and plot the effect over time.",
          "The opposite also happens: users may resist a change at first (change aversion) and warm up later.")],
      ["tradeoff", "Interleaving and bandits", "Interleaving mixes A's and B's results in one list and needs far fewer users. Bandits shift traffic to the winner as they learn.",
        W(base, { nodes: { a: { sub: "20%" }, b: { sub: "80%", tag: { text: "winning: 80%", tone: "good" } } }, flows: [f(["us", "sp", "a", "an"], "req", 0.3), f(["us", "sp", "b", "an"], "req", 1.4)],
          panel: p("Two shortcuts", "split", "interleave: one list, A+B", "  whose items get clicks?", "bandit: move traffic", "  towards the winner") }),
        S("The split is no longer fixed at 50/50: a bandit has moved 80% of traffic to B because it's winning, so fewer users see the worse model. The cost is a less clean answer about how much better B really is.",
          "Netflix and search engines use interleaving to compare rankers quickly. Bandits suit short-lived choices like headlines.")],
    ], "Intermediate");
  }
})();
